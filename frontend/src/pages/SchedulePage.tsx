import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { scheduleApi } from '../api'
import { ApiError } from '../api/client'
import type { CalendarData, ScheduleEvent } from '../api/types'
import { ErrorMessage, Loading } from '../components/Status'
import { addDays, formatDayLong, formatTime, todayYmd, ymd } from '../utils/dates'
import { useAsync } from '../utils/useAsync'

const WEEK_HEAD = ['일', '월', '화', '수', '목', '금', '토']

/** 그 달 달력에 그릴 6주(42칸)의 첫날·마지막날 */
const gridRange = (year: number, month: number) => {
  const first = new Date(year, month - 1, 1)
  const start = ymd(new Date(year, month - 1, 1 - first.getDay())) // 첫 주 일요일
  return { start, end: addDays(start, 41) }
}

interface Form {
  id: number | null
  date: string
  endDate: string // 비우면 하루 일정
  time: string // HH:mm, 비우면 하루 종일
  title: string
  memo: string
}

const emptyForm = (date: string): Form => ({ id: null, date, endDate: '', time: '', title: '', memo: '' })

/** 일정의 마지막 날 (하루 일정이면 첫날) */
const lastDay = (e: ScheduleEvent) => e.endDate ?? e.date
const isMultiDay = (e: ScheduleEvent) => e.endDate != null && e.endDate > e.date

/** 2027-01-25 → 1/25 */
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`

/**
 * 한 주(7일)에 걸친 기간 일정마다 줄(lane)을 정해, 같은 일정이 그 주 안에서 같은 높이로 이어지게 한다.
 * 먼저 시작하고 길게 가는 일정부터 비어 있는 가장 위 줄에 둔다.
 */
const assignLanes = (week: string[], multi: ScheduleEvent[]) => {
  const first = week[0]
  const last = week[6]
  const inWeek = multi
    .filter((e) => e.date <= last && lastDay(e) >= first)
    .sort((a, b) => a.date.localeCompare(b.date) || lastDay(b).localeCompare(lastDay(a)) || a.id - b.id)
  const laneEnds: string[] = [] // 줄마다 마지막으로 차지한 날
  const lanes = new Map<number, number>()
  for (const e of inWeek) {
    const start = e.date < first ? first : e.date
    let lane = laneEnds.findIndex((end) => end < start)
    if (lane < 0) lane = laneEnds.length
    laneEnds[lane] = lastDay(e) > last ? last : lastDay(e)
    lanes.set(e.id, lane)
  }
  return { inWeek, lanes, count: laneEnds.length }
}

/** 일정: 월간 달력 + 고른 날의 일정. 진행 중인 지원 마감일과 일기 쓴 날도 함께 보여준다 */
export default function SchedulePage() {
  const today = todayYmd()
  const [view, setView] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) }))
  const [selected, setSelected] = useState(today)
  const [form, setForm] = useState<Form | null>(null)
  const [error, setError] = useState('')

  const { start, end } = gridRange(view.year, view.month)
  const cal = useAsync(() => scheduleApi.calendar(start, end), [start, end])
  const data: CalendarData = cal.data ?? { events: [], deadlines: [], diaries: [], holidays: [] }

  // 그날에 걸친 모든 일정 (기간 일정 포함) / 칸 안에 라벨로 보일 하루 일정
  const eventsOn = (d: string) => data.events.filter((e) => e.date <= d && lastDay(e) >= d)
  const singleOn = (d: string) => data.events.filter((e) => !isMultiDay(e) && e.date === d)
  const multiEvents = data.events.filter(isMultiDay)
  const deadlinesOn = (d: string) => data.deadlines.filter((x) => x.date === d)
  const diaryOn = (d: string) => data.diaries.find((x) => x.date === d)
  const holidaysOn = (d: string) => data.holidays.filter((x) => x.date === d)

  const shiftMonth = (delta: number) => {
    const index = view.year * 12 + (view.month - 1) + delta
    setView({ year: Math.floor(index / 12), month: (index % 12) + 1 })
  }

  const goToday = () => {
    setView({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) })
    setSelected(today)
  }

  const pick = (d: string) => {
    setSelected(d)
    setForm(null)
    // 앞뒤 달 칸을 누르면 그 달로 넘어간다
    const [y, m] = d.split('-').map(Number)
    if (y !== view.year || m !== view.month) setView({ year: y, month: m })
  }

  const edit = (e: ScheduleEvent) =>
    setForm({ id: e.id, date: e.date, endDate: e.endDate ?? '', time: e.time ? e.time.slice(0, 5) : '', title: e.title, memo: e.memo })

  const save = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!form) return
    const body = {
      date: form.date,
      endDate: form.endDate && form.endDate > form.date ? form.endDate : null,
      time: form.time ? `${form.time}:00` : null,
      title: form.title,
      memo: form.memo,
    }
    try {
      if (form.id == null) await scheduleApi.create(body)
      else await scheduleApi.update(form.id, body)
      setSelected(form.date)
      setForm(null)
      setError('')
      cal.reload()
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : String(err))
    }
  }

  const remove = async () => {
    if (form?.id == null || !confirm('이 일정을 삭제할까요?')) return
    await scheduleApi.remove(form.id)
    setForm(null)
    cal.reload()
  }

  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  // 주마다 기간 일정의 줄 배치
  const weekLanes = Array.from({ length: 6 }, (_, w) => assignLanes(days.slice(w * 7, w * 7 + 7), multiEvents))
  const monthPrefix = `${view.year}-${String(view.month).padStart(2, '0')}`

  return (
    <div className="schedule">
      <div className="section-head">
        <h1>일정</h1>
        <div className="head-actions">
          <button type="button" className="button" onClick={() => setForm(emptyForm(selected))}>
            일정 추가
          </button>
        </div>
      </div>

      <div className="cal-nav">
        <button type="button" className="secondary" onClick={() => shiftMonth(-1)} aria-label="이전 달">
          ‹
        </button>
        <h2>
          {view.year}년 {view.month}월
        </h2>
        <button type="button" className="secondary" onClick={() => shiftMonth(1)} aria-label="다음 달">
          ›
        </button>
        <button type="button" className="link" onClick={goToday}>
          오늘
        </button>
      </div>

      {cal.error && <ErrorMessage error={cal.error} />}

      <div className="cal-grid" role="grid" aria-label={`${view.year}년 ${view.month}월`}>
        {WEEK_HEAD.map((w, i) => (
          <div key={w} className={`cal-head${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}`}>
            {w}
          </div>
        ))}
        {days.map((d, i) => {
          const evs = singleOn(d)
          const dls = deadlinesOn(d)
          const week = weekLanes[Math.floor(i / 7)]
          // 줄 순서대로: 그날에 걸친 기간 일정 막대, 없으면 빈 칸(다른 줄 높이 맞춤)
          const bars = Array.from({ length: week.count }, (_, lane) =>
            week.inWeek.find((e) => week.lanes.get(e.id) === lane && e.date <= d && lastDay(e) >= d),
          )
          const hols = holidaysOn(d)
          const labels = [
            ...hols.map((h) => ({ key: `h${h.name}`, text: h.name, kind: 'holiday' })),
            ...evs.map((e) => ({ key: `e${e.id}`, text: e.title, kind: 'event' })),
            ...dls.map((x) => ({ key: `d${x.applicationId}`, text: `${x.company} 마감`, kind: 'deadline' })),
          ]
          const classes = [
            'cal-day',
            !d.startsWith(monthPrefix) && 'other',
            d === today && 'today',
            d === selected && 'selected',
            (i % 7 === 0 || hols.length > 0) && 'sun',
            i % 7 === 6 && 'sat',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <button key={d} type="button" className={classes} onClick={() => pick(d)} aria-pressed={d === selected}>
              <span className="cal-num">
                {Number(d.slice(8))}
                {diaryOn(d) && <i className="cal-diary-dot" title="일기" />}
              </span>
              {/* 기간 일정: 칸을 넘어 한 줄로 이어지는 막대. 제목은 시작일(또는 그 주 첫날)에만 */}
              {bars.length > 0 && (
                <span className="cal-bars">
                  {bars.map((e, lane) =>
                    e ? (
                      <span
                        key={e.id}
                        className={`cal-bar${e.date === d ? ' start' : ''}${lastDay(e) === d ? ' end' : ''}`}
                        title={`${e.title} (${md(e.date)} ~ ${md(lastDay(e))})`}
                      >
                        {e.date === d || i % 7 === 0 ? e.title : ' '}
                      </span>
                    ) : (
                      <span key={`gap${lane}`} className="cal-bar gap" />
                    ),
                  )}
                </span>
              )}
              {/* 넓은 화면은 제목 2줄 + 더보기, 좁은 화면은 점만 */}
              <span className="cal-labels">
                {labels.slice(0, 2).map((l) => (
                  <span key={l.key} className={`cal-label ${l.kind}`}>
                    {l.text}
                  </span>
                ))}
                {labels.length > 2 && <span className="cal-more">+{labels.length - 2}</span>}
              </span>
              <span className="cal-dots" aria-hidden="true">
                {labels.slice(0, 3).map((l) => (
                  <i key={l.key} className={l.kind} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      {cal.loading && !cal.data && <Loading />}

      {/* 고른 날 */}
      <section className="cal-day-panel">
        <div className="cal-day-head">
          <h3>{formatDayLong(selected)}</h3>
          {!form && (
            <button type="button" className="link" onClick={() => setForm(emptyForm(selected))}>
              + 일정
            </button>
          )}
        </div>

        {form ? (
          <form className="cal-form" onSubmit={save}>
            <div className="row">
              <label>
                날짜
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              </label>
              <label>
                종료일 (기간 일정만)
                <input type="date" value={form.endDate} min={form.date} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </label>
              <label>
                시간 (비우면 종일)
                <input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
              </label>
            </div>
            <label>
              제목
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} required autoFocus />
            </label>
            <label>
              메모
              <textarea value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} maxLength={1000} rows={3} />
            </label>
            {error && <p className="error small">{error}</p>}
            <div className="row end">
              {form.id != null && (
                <button type="button" className="secondary danger form-delete" onClick={remove}>
                  삭제
                </button>
              )}
              <button type="button" className="secondary" onClick={() => setForm(null)}>
                취소
              </button>
              <button type="submit">저장</button>
            </div>
          </form>
        ) : (
          <ul className="cal-items">
            {holidaysOn(selected).map((h) => (
              <li key={`h${h.name}`}>
                <span className="cal-item holiday">
                  <span className="cal-item-time">공휴일</span>
                  <span className="cal-item-title">{h.name}</span>
                </span>
              </li>
            ))}
            {eventsOn(selected).map((e) => (
              <li key={e.id}>
                <button type="button" className="cal-item" onClick={() => edit(e)}>
                  <span className="cal-item-time">{isMultiDay(e) ? `${md(e.date)}~${md(lastDay(e))}` : formatTime(e.time)}</span>
                  <span className="cal-item-title">{e.title}</span>
                  {e.memo && <span className="cal-item-memo">{e.memo.split('\n')[0]}</span>}
                </button>
              </li>
            ))}
            {deadlinesOn(selected).map((x) => (
              <li key={`d${x.applicationId}`}>
                <Link to={`/study/applications/${x.applicationId}/edit`} className="cal-item deadline">
                  <span className="cal-item-time">마감</span>
                  <span className="cal-item-title">{x.company} 공고 마감</span>
                </Link>
              </li>
            ))}
            {diaryOn(selected) && (
              <li>
                <Link to={`/diary/${diaryOn(selected)!.diaryId}`} className="cal-item diary">
                  <span className="cal-item-time">일기</span>
                  <span className="cal-item-title">이날 쓴 일기 보기</span>
                </Link>
              </li>
            )}
            {holidaysOn(selected).length === 0 &&
              eventsOn(selected).length === 0 &&
              deadlinesOn(selected).length === 0 &&
              !diaryOn(selected) && <li className="cal-empty">일정이 없습니다.</li>}
          </ul>
        )}
      </section>
    </div>
  )
}
