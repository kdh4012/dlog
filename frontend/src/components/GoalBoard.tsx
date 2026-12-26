import { useState, type DragEvent, type FormEvent, type KeyboardEvent } from 'react'
import { goalApi } from '../api'
import { ApiError } from '../api/client'
import type { Goal, GoalTodo } from '../api/types'
import { useAsync } from '../utils/useAsync'
import { ErrorMessage, Loading } from './Status'

/** 오늘의 연·월 (한국 시간) */
const nowYearMonth = () => {
  const [y, m] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit' })
    .format(new Date())
    .split('-')
  return { year: Number(y), month: Number(m) }
}

/** 연·월에 delta 개월을 더한다 */
const addMonths = (year: number, month: number, delta: number) => {
  const index = year * 12 + (month - 1) + delta
  return { year: Math.floor(index / 12), month: (index % 12) + 1 }
}

const errorText = (err: unknown) => (err instanceof ApiError ? err.detail : String(err))

interface RowProps {
  goal: Goal
  index: number
  isFirst: boolean
  isLast: boolean
  dragging: boolean
  dragOver: boolean
  onToggleDone: () => void
  onMove: (delta: -1 | 1) => void
  onChanged: () => void
  /** 세부 할 일이 바뀐 목표 (서버 응답) 로 목록의 해당 목표만 바꾼다 */
  onGoalUpdated: (goal: Goal) => void
  // 드래그 (데스크톱)
  onDragStart: () => void
  onDragOver: (e: DragEvent) => void
  onDrop: () => void
  onDragEnd: () => void
}

/** 세부 할 일 한 줄: 체크, 눌러서 수정(Enter 저장·Esc 취소), × 삭제 */
interface TodoRowProps {
  todo: GoalTodo
  isFirst: boolean
  isLast: boolean
  onUpdated: (g: Goal) => void
  onRemoved: () => void
  onMove: (delta: -1 | 1) => void
}

function TodoRow({ todo, isFirst, isLast, onUpdated, onRemoved, onMove }: TodoRowProps) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(todo.title)

  const run = async (call: () => Promise<Goal>) => {
    try {
      onUpdated(await call())
    } catch (err) {
      alert(errorText(err))
    }
  }

  const save = async () => {
    const next = title.trim()
    setEditing(false)
    if (!next || next === todo.title) {
      setTitle(todo.title)
      return
    }
    await run(() => goalApi.updateTodo(todo.id, next))
  }

  const handleDelete = async () => {
    try {
      await goalApi.removeTodo(todo.id)
      onRemoved()
    } catch (err) {
      alert(errorText(err))
    }
  }

  return (
    <li className={`goal-todo${todo.done ? ' done' : ''}`}>
      <button
        type="button"
        className="goal-todo-check"
        onClick={() => run(() => goalApi.setTodoDone(todo.id, !todo.done))}
        aria-pressed={todo.done}
        aria-label={todo.done ? '완료 취소' : '완료 표시'}
      >
        {todo.done ? '✓' : ''}
      </button>
      {editing ? (
        <input
          className="goal-todo-edit"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setTitle(todo.title)
              setEditing(false)
            }
          }}
          maxLength={200}
          autoFocus
          aria-label="할 일 수정"
        />
      ) : (
        <button type="button" className="goal-todo-title" onClick={() => setEditing(true)} title="눌러서 수정">
          {todo.title}
        </button>
      )}
      {/* 순서 변경 (데스크톱은 마우스를 올렸을 때만 보인다) */}
      <span className="goal-todo-move">
        <button type="button" onClick={() => onMove(-1)} disabled={isFirst} aria-label="할 일 위로">
          ▲
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={isLast} aria-label="할 일 아래로">
          ▼
        </button>
      </span>
      <button type="button" className="goal-todo-delete" onClick={handleDelete} aria-label="할 일 삭제" title="삭제">
        ×
      </button>
    </li>
  )
}

/**
 * 목표 한 줄.
 * - 동그라미를 누르면 달성 표시 (번호 → ✓)
 * - 제목을 누르면 그 자리에서 수정 (Enter 저장, Esc 취소)
 * - 데스크톱은 끌어서, 모바일은 ▲▼ 로 순서 변경
 */
function GoalRow(p: RowProps) {
  const { goal } = p
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(goal.title)
  // 세부 할 일 입력칸 (+ 할 일 을 누르면 열린다)
  const [adding, setAdding] = useState(false)
  const [todoDraft, setTodoDraft] = useState('')
  // 세부 할 일 목록 접기/펼치기. 기본은 접힘
  const [expanded, setExpanded] = useState(false)
  const doneTodos = goal.todos.filter((t) => t.done).length

  /** 할 일을 한 칸 옮긴다: 바뀐 순서를 먼저 보여주고 저장, 실패하면 다시 불러온다 */
  const moveTodo = async (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= goal.todos.length) return
    const next = [...goal.todos]
    ;[next[index], next[target]] = [next[target], next[index]]
    p.onGoalUpdated({ ...goal, todos: next })
    try {
      p.onGoalUpdated(
        await goalApi.reorderTodos(
          goal.id,
          next.map((t) => t.id),
        ),
      )
    } catch (err) {
      alert(errorText(err))
      p.onChanged()
    }
  }

  const addTodo = async (e: FormEvent) => {
    e.preventDefault()
    const next = todoDraft.trim()
    if (!next) return
    try {
      p.onGoalUpdated(await goalApi.addTodo(goal.id, next))
      setTodoDraft('') // 이어서 계속 입력할 수 있게 칸은 열어 둔다
    } catch (err) {
      alert(errorText(err))
    }
  }

  const save = async () => {
    const next = title.trim()
    setEditing(false)
    if (!next || next === goal.title) {
      setTitle(goal.title)
      return
    }
    try {
      await goalApi.update(goal.id, next)
      p.onChanged()
    } catch (err) {
      setTitle(goal.title)
      alert(errorText(err))
    }
  }

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur() // blur 에서 저장
    if (e.key === 'Escape') {
      setTitle(goal.title)
      setEditing(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`'${goal.title}' 목표를 삭제할까요?`)) return
    await goalApi.remove(goal.id)
    p.onChanged()
  }

  const itemClasses = ['goal-item', p.dragging && 'dragging', p.dragOver && 'drag-over'].filter(Boolean).join(' ')

  return (
    <li
      className={itemClasses}
      draggable={!editing && !adding}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        p.onDragStart()
      }}
      onDragOver={p.onDragOver}
      onDrop={(e) => {
        e.preventDefault()
        p.onDrop()
      }}
      onDragEnd={p.onDragEnd}
    >
      <div className={`goal-row${goal.done ? ' done' : ''}`}>
        <span className="goal-handle" aria-hidden="true" title="끌어서 순서 변경">
          ⠿
        </span>
        <button
          type="button"
          className="goal-check"
          onClick={p.onToggleDone}
          aria-pressed={goal.done}
          aria-label={goal.done ? '달성 취소' : '달성 표시'}
          title={goal.done ? '달성 취소' : '달성 표시'}
        >
          {goal.done ? '✓' : p.index + 1}
        </button>
        {editing ? (
          <input
            className="goal-edit"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={save}
            onKeyDown={handleKey}
            maxLength={200}
            autoFocus
            aria-label="목표 수정"
          />
        ) : (
          <button type="button" className="goal-title" onClick={() => setEditing(true)} title="눌러서 수정">
            {goal.title}
          </button>
        )}
        {goal.todos.length > 0 && (
          <button
            type="button"
            className={`goal-todo-toggle${expanded ? ' open' : ''}`}
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            title={expanded ? '할 일 접기' : '할 일 펼치기'}
          >
            {doneTodos}/{goal.todos.length}
            <span className="chevron-sm" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="goal-todo-add"
          onClick={() => {
            // 할 일을 추가하려면 목록도 펼쳐 둔다
            setAdding((a) => !a)
            setExpanded(true)
          }}
          title="세부 할 일 추가"
        >
          + 할 일
        </button>
        <span className="goal-move">
          <button type="button" onClick={() => p.onMove(-1)} disabled={p.isFirst} aria-label="위로">
            ▲
          </button>
          <button type="button" onClick={() => p.onMove(1)} disabled={p.isLast} aria-label="아래로">
            ▼
          </button>
        </span>
        <button type="button" className="goal-delete" onClick={handleDelete} aria-label="삭제" title="삭제">
          ×
        </button>
      </div>

      {((expanded && goal.todos.length > 0) || adding) && (
        <ul className="goal-todos">
          {expanded &&
            goal.todos.map((t, i) => (
              <TodoRow
                key={t.id}
                todo={t}
                isFirst={i === 0}
                isLast={i === goal.todos.length - 1}
                onUpdated={p.onGoalUpdated}
                onRemoved={p.onChanged}
                onMove={(d) => moveTodo(i, d)}
              />
            ))}
          {adding && (
            <li className="goal-todo">
              <form className="goal-todo-form" onSubmit={addTodo}>
                <input
                  value={todoDraft}
                  onChange={(e) => setTodoDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Escape' && setAdding(false)}
                  placeholder="할 일 입력 후 Enter"
                  maxLength={200}
                  autoFocus
                  aria-label="새 할 일"
                />
                <button type="button" className="link" onClick={() => setAdding(false)}>
                  닫기
                </button>
              </form>
            </li>
          )}
        </ul>
      )}
    </li>
  )
}

/**
 * 홈 화면의 목표 목록.
 * - 기본: 연간 목표. 연도를 넘겨 지난 목표도 본다 (내년까지)
 * - monthly: 그 달의 목표. 달을 넘겨 본다 (다음 달까지)
 */
export default function GoalBoard({ monthly = false }: { monthly?: boolean }) {
  const now = nowYearMonth()
  const [period, setPeriod] = useState(now)
  const { year } = period
  // 연간 목표면 월을 보내지 않는다
  const month = monthly ? period.month : undefined
  const periodKey = `${year}-${month ?? ''}`
  const goals = useAsync(() => goalApi.list(year, month), [year, month])
  // 달성 체크·순서 변경을 서버 응답 전에 먼저 보여주기 위한 목록. null 이면 조회 결과 그대로
  const [local, setLocal] = useState<{ key: string; items: Goal[] } | null>(null)
  const [dragId, setDragId] = useState<number | null>(null)
  const [overId, setOverId] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  const list = local?.key === periodKey ? local.items : (goals.data ?? [])
  const doneCount = list.filter((g) => g.done).length
  const setItems = (items: Goal[]) => setLocal({ key: periodKey, items })

  const isCurrent = monthly ? year === now.year && period.month === now.month : year === now.year
  // 앞으로는 연간은 내년, 월간은 다음 달까지만
  const canNext = monthly ? year * 12 + period.month < now.year * 12 + now.month + 1 : year <= now.year
  const shift = (delta: number) => {
    setLocal(null)
    setPeriod(monthly ? addMonths(year, period.month, delta) : { year: year + delta, month: period.month })
  }
  const goCurrent = () => {
    setLocal(null)
    setPeriod(now)
  }

  const reload = () => {
    setLocal(null)
    goals.reload()
  }

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault()
    const title = draft.trim()
    if (!title) return
    try {
      await goalApi.create(year, title, month)
      setDraft('')
      setError('')
      reload()
    } catch (err) {
      setError(errorText(err))
    }
  }

  const toggleDone = async (goal: Goal) => {
    setItems(list.map((g) => (g.id === goal.id ? { ...g, done: !g.done } : g)))
    try {
      await goalApi.setDone(goal.id, !goal.done)
    } catch (err) {
      setError(errorText(err))
      reload()
    }
  }

  /** 새 순서를 바로 보여주고 저장. 실패하면 서버 목록으로 되돌린다 */
  const saveOrder = async (next: Goal[]) => {
    setItems(next)
    try {
      setItems(
        await goalApi.reorder(
          year,
          next.map((g) => g.id),
          month,
        ),
      )
    } catch (err) {
      setError(errorText(err))
      reload()
    }
  }

  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= list.length) return
    const next = [...list]
    ;[next[index], next[target]] = [next[target], next[index]]
    void saveOrder(next)
  }

  /** 끌던 목표를 놓은 줄 자리로 옮긴다 */
  const dropOn = (targetId: number) => {
    const sourceId = dragId
    setDragId(null)
    setOverId(null)
    if (sourceId === null || sourceId === targetId) return
    const source = list.find((g) => g.id === sourceId)
    const targetIndex = list.findIndex((g) => g.id === targetId)
    if (!source || targetIndex < 0) return
    const next = list.filter((g) => g.id !== sourceId)
    next.splice(targetIndex, 0, source)
    void saveOrder(next)
  }

  return (
    <section className={`goal-board${monthly ? ' monthly' : ''}`}>
      <div className="goal-head">
        <h2>{monthly ? `${year}년 ${period.month}월 목표` : `${year}년 목표`}</h2>
        <div className="goal-year-nav">
          <button type="button" className="secondary" onClick={() => shift(-1)} aria-label={monthly ? '이전 달' : '이전 해'}>
            ‹
          </button>
          {!isCurrent && (
            <button type="button" className="link" onClick={goCurrent}>
              {monthly ? '이번 달' : '올해'}
            </button>
          )}
          <button
            type="button"
            className="secondary"
            onClick={() => shift(1)}
            disabled={!canNext}
            aria-label={monthly ? '다음 달' : '다음 해'}
          >
            ›
          </button>
        </div>
      </div>

      {list.length > 0 && (
        <div className="goal-progress">
          <span>
            <strong>{doneCount}</strong> / {list.length} 달성
          </span>
          <span className="goal-progress-bar" aria-hidden="true">
            <span style={{ width: `${(doneCount / list.length) * 100}%` }} />
          </span>
        </div>
      )}

      {goals.loading && !goals.data && <Loading />}
      {goals.error && <ErrorMessage error={goals.error} />}

      <ol className="goal-list">
        {list.map((g, i) => (
          <GoalRow
            key={g.id}
            goal={g}
            index={i}
            isFirst={i === 0}
            isLast={i === list.length - 1}
            dragging={dragId === g.id}
            dragOver={overId === g.id && dragId !== g.id}
            onToggleDone={() => toggleDone(g)}
            onMove={(d) => move(i, d)}
            onChanged={reload}
            onGoalUpdated={(updated) => setItems(list.map((x) => (x.id === updated.id ? updated : x)))}
            onDragStart={() => setDragId(g.id)}
            onDragOver={(e) => {
              if (dragId === null) return
              e.preventDefault()
              setOverId(g.id)
            }}
            onDrop={() => dropOn(g.id)}
            onDragEnd={() => {
              setDragId(null)
              setOverId(null)
            }}
          />
        ))}
      </ol>
      {goals.data && list.length === 0 && <p className="goal-empty">아직 등록한 목표가 없습니다.</p>}

      <form className="goal-add" onSubmit={handleAdd}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={monthly ? '이번 달 목표 입력 후 Enter' : '새 목표 입력 후 Enter'}
          maxLength={200}
          aria-label="새 목표"
        />
        <button type="submit" disabled={!draft.trim()}>
          추가
        </button>
      </form>
      {error && <p className="error small">{error}</p>}
    </section>
  )
}
