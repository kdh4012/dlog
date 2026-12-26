import { useState } from 'react'
import { Link } from 'react-router'
import { jobApplicationApi } from '../api'
import { APPLICATION_RESULTS, type ApplicationResult } from '../api/types'
import { ErrorMessage, Loading } from './Status'
import { useAsync } from '../utils/useAsync'

/** 결과 뱃지 색: 진행 중(파랑) · 합격(초록) · 탈락(빨강) · 취소(회색) */
const tone = (r: ApplicationResult) => (r === 'IN_PROGRESS' ? 'progress' : r === 'PASSED' ? 'pass' : r === 'WITHDRAWN' ? 'muted' : 'fail')

/** 위쪽 개수 칸 = 필터. 누르면 그 결과만 보인다 */
type Filter = 'ALL' | 'IN_PROGRESS' | 'FAILED' | 'PASSED'
const FILTERS: [Filter, string, (r: ApplicationResult) => boolean][] = [
  ['ALL', '전체', () => true],
  ['IN_PROGRESS', '진행 중', (r) => r === 'IN_PROGRESS'],
  ['FAILED', '탈락', (r) => r.startsWith('FAILED')],
  ['PASSED', '합격', (r) => r === 'PASSED'],
]

/** 2026-11-03 → 26.11.03 */
const formatDate = (d: string) => d.slice(2).replaceAll('-', '.')

/** 탈락·지원 취소는 끝난 지원이라 맨 아래로 */
const isClosed = (r: ApplicationResult) => r.startsWith('FAILED') || r === 'WITHDRAWN'

/** 이직 > 지원 현황: 한 줄에 회사·도메인·지원일·결과, 결과별 필터 */
export default function JobApplicationList() {
  const { data, error, loading } = useAsync(() => jobApplicationApi.list(), [])
  const [filter, setFilter] = useState<Filter>('ALL')
  const all = data ?? []
  const match = FILTERS.find(([f]) => f === filter)![2]
  // 진행 중·합격이 위, 탈락·취소가 아래. 같은 묶음 안에서는 지원일 최신순 (서버 순서 유지)
  const list = all
    .filter((a) => match(a.result))
    .map((a, i) => ({ a, i }))
    .sort((x, y) => Number(isClosed(x.a.result)) - Number(isClosed(y.a.result)) || x.i - y.i)
    .map(({ a }) => a)

  return (
    <>
      {data && all.length > 0 && (
        <div className="apply-filters" role="group" aria-label="결과 필터">
          {FILTERS.map(([f, label, pred]) => (
            <button
              key={f}
              type="button"
              className={`apply-filter${filter === f ? ' on' : ''}`}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {label} <b>{all.filter((a) => pred(a.result)).length}</b>
            </button>
          ))}
        </div>
      )}

      {loading && <Loading />}
      {error && <ErrorMessage error={error} />}

      <ul className="apply-list">
        {list.map((a) => (
          <li key={a.id}>
            <Link to={`/study/applications/${a.id}/edit`} className="apply-row" title={a.memo || undefined}>
              <span className="apply-company">{a.company}</span>
              <span className="apply-domain">{a.domain}</span>
              {/* 메모는 넓은 화면에서만 흐리게 한 줄 (전체는 마우스를 올리거나 눌러서) */}
              <span className="apply-memo">{a.memo.split('\n')[0]}</span>
              {/* 기간: 지원일 – 마감일. 세 칸을 고정 폭으로 둬서 줄끼리 날짜·구분선이 세로로 맞는다 */}
              <span className="apply-period" title={a.deadline ? '지원일 – 마감일' : '지원일'}>
                <span>{formatDate(a.appliedOn)}</span>
                <span className="apply-period-sep">{a.deadline ? '–' : ''}</span>
                <span className="apply-period-end">{a.deadline ? formatDate(a.deadline) : ''}</span>
              </span>
              <span className={`apply-badge ${tone(a.result)}`}>{APPLICATION_RESULTS[a.result]}</span>
            </Link>
          </li>
        ))}
      </ul>
      {data && all.length === 0 && <p className="empty">아직 지원 기록이 없습니다.</p>}
      {data && all.length > 0 && list.length === 0 && <p className="empty">해당하는 지원 기록이 없습니다.</p>}
    </>
  )
}
