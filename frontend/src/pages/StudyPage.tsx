import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { studyApi } from '../api'
import { INTERVIEW_STAGES, STUDY_CATEGORIES, type InterviewStage, type StudyCard, type StudyCategory } from '../api/types'
import JobApplicationList from '../components/JobApplicationList'
import Markdown from '../components/Markdown'
import ResumeInfo from '../components/ResumeInfo'
import { ErrorMessage, Loading } from '../components/Status'
import { useAsync } from '../utils/useAsync'

const CATEGORY_KEYS = Object.keys(STUDY_CATEGORIES) as StudyCategory[]

/** 탭: 카드 분류(정리·면접 질문) + 지원 현황 + 지원서 정보 */
type ExtraTab = 'APPLY' | 'PROFILE'
type Tab = StudyCategory | ExtraTab
const EXTRA_TABS: Record<ExtraTab, string> = { APPLY: '지원 현황', PROFILE: '지원서 정보' }
const TABS: Tab[] = [...CATEGORY_KEYS, 'APPLY', 'PROFILE']
const isExtra = (t: Tab): t is ExtraTab => t in EXTRA_TABS
const tabLabel = (t: Tab) => (isExtra(t) ? EXTRA_TABS[t] : STUDY_CATEGORIES[t])

const STAGE_KEYS = Object.keys(INTERVIEW_STAGES) as InterviewStage[]

const isTab = (v: string | null): v is Tab => v != null && (v in EXTRA_TABS || v in STUDY_CATEGORIES)
const isStage = (v: string | null): v is InterviewStage => v != null && v in INTERVIEW_STAGES

/** 등록일자 최신순 (서버도 같은 순서로 주지만, 탭 전환 시에도 확실히 맞춘다) */
const byRecent = (a: StudyCard, b: StudyCard) => b.registeredAt.localeCompare(a.registeredAt) || b.id - a.id

/** 2026-12-24T14:05:00 → 2026.12.24 */
const formatDate = (iso: string) => iso.slice(0, 10).replaceAll('-', '.')

/** Fisher-Yates 셔플: 원본 배열은 건드리지 않는다 */
function shuffled<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export default function StudyPage() {
  const { data, error, loading, reload } = useAsync(() => studyApi.list(), [])
  const [search, setSearch] = useSearchParams()
  // 탭은 주소(?category=)에 두어 수정 후 돌아와도 같은 탭이 열린다. 기본은 정리
  const param = search.get('category')
  const filter: Tab = isTab(param) ? param : 'NOTE'
  // 면접 질문 탭 안의 구분 (?stage=). 기본은 기술면접
  const stageParam = search.get('stage')
  const stage: InterviewStage = isStage(stageParam) ? stageParam : 'TECH'
  // 펼친 카드
  const [opened, setOpened] = useState<Set<number>>(new Set())
  // 섞기를 누르면 id 순서를 기억해 두고 그 순서대로 보여 준다
  const [shuffleOrder, setShuffleOrder] = useState<number[] | null>(null)

  const cards = useMemo(() => {
    // 면접 질문은 구분(기술/최종)까지 맞는 카드만
    let list = (data ?? []).filter((c) => c.category === filter && (filter !== 'INTERVIEW' || (c.stage ?? 'TECH') === stage)).sort(byRecent)
    if (shuffleOrder) {
      const rank = new Map(shuffleOrder.map((id, i) => [id, i]))
      list = [...list].sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0))
    }
    return list
  }, [data, filter, stage, shuffleOrder])

  const countOf = (c: StudyCategory) => (data ?? []).filter((card) => card.category === c).length
  const stageCount = (st: InterviewStage) =>
    (data ?? []).filter((card) => card.category === 'INTERVIEW' && (card.stage ?? 'TECH') === st).length

  const toggle = (id: number) =>
    setOpened((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const changeFilter = (c: Tab) => {
    setSearch(c === 'INTERVIEW' ? { category: c, stage } : { category: c }, {
      replace: true,
    })
    setOpened(new Set())
    setShuffleOrder(null)
  }

  const changeStage = (st: InterviewStage) => {
    setSearch({ category: 'INTERVIEW', stage: st }, { replace: true })
    setOpened(new Set())
    setShuffleOrder(null)
  }

  const handleShuffle = () => {
    setShuffleOrder(shuffled((data ?? []).map((c) => c.id)))
    setOpened(new Set())
  }

  const handleDelete = async (id: number) => {
    if (!confirm('이 카드를 삭제할까요?')) return
    await studyApi.remove(id)
    reload()
  }

  return (
    <div className="study">
      <div className="section-head">
        <h1>이직</h1>
        {filter === 'PROFILE' ? null : filter === 'APPLY' ? (
          <div className="head-actions">
            <Link to="/study/applications/new" className="button">
              지원 추가
            </Link>
          </div>
        ) : (
          <div className="head-actions">
            {shuffleOrder && (
              <button type="button" className="link" onClick={() => setShuffleOrder(null)}>
                최신순
              </button>
            )}
            <button type="button" className="secondary" onClick={handleShuffle}>
              섞기
            </button>
            <Link
              to={filter === 'INTERVIEW' ? `/study/new?category=INTERVIEW&stage=${stage}` : '/study/new?category=NOTE'}
              className="button"
            >
              카드 추가
            </Link>
          </div>
        )}
      </div>

      <div className="study-bar">
        <div className="seg" role="group" aria-label="분류">
          {TABS.map((t) => (
            <button key={t} type="button" className={filter === t ? 'on' : ''} aria-pressed={filter === t} onClick={() => changeFilter(t)}>
              {tabLabel(t)} {!isExtra(t) && <span className="seg-count">{countOf(t)}</span>}
            </button>
          ))}
        </div>
      </div>

      {filter === 'INTERVIEW' && (
        <div className="study-stages" role="group" aria-label="면접 구분">
          {STAGE_KEYS.map((st) => (
            <button
              key={st}
              type="button"
              className={`stage-tab${stage === st ? ' on' : ''}`}
              aria-pressed={stage === st}
              onClick={() => changeStage(st)}
            >
              {INTERVIEW_STAGES[st]} <span className="seg-count">{stageCount(st)}</span>
            </button>
          ))}
        </div>
      )}

      {filter === 'PROFILE' ? (
        <ResumeInfo />
      ) : filter === 'APPLY' ? (
        <JobApplicationList />
      ) : (
        <>
          {loading && <Loading />}
          {error && <ErrorMessage error={error} />}

          <ul className="study-list">
            {cards.map((c) => {
              const open = opened.has(c.id)
              return (
                <li key={c.id} className={open ? 'open' : undefined}>
                  <button type="button" className="study-q" onClick={() => toggle(c.id)} aria-expanded={open}>
                    <span className="study-q-text">
                      <span className="study-q-title">{c.title}</span>
                      <span className="study-q-label">{formatDate(c.registeredAt)}</span>
                    </span>
                    <span className="study-chevron" aria-hidden="true" />
                  </button>
                  {open && (
                    <div className="study-a">
                      <Markdown>{c.content}</Markdown>
                      <div className="study-a-actions">
                        <Link to={`/study/${c.id}/edit`}>수정</Link>
                        <button type="button" className="link danger" onClick={() => handleDelete(c.id)}>
                          삭제
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {data && cards.length === 0 && <p className="empty">표시할 카드가 없습니다.</p>}
        </>
      )}
    </div>
  )
}
