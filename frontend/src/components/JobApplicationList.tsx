import { useState } from 'react'
import { Link } from 'react-router'
import { jobApplicationApi } from '../api'
import { APPLICATION_RESULTS, type ApplicationResult } from '../api/types'
import { ErrorMessage, Loading } from './Status'
import { useAsync } from '../utils/useAsync'

/** 결과 뱃지 색: 진행 중(파랑) · 합격(초록) · 탈락(빨강) · 취소(회색) */
const tone = (r: ApplicationResult) =>
  r === 'IN_PROGRESS' ? 'progress' : r === 'PASSED' ? 'pass' : r === 'WITHDRAWN' ? 'muted' : 'fail'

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

/** 이직 > 지원 현황: 한 줄에 회사·도메인·지원일·결과, 결과별 필터 */
export default function JobApplicationList() {
  const { data, error, loading } = useAsync(() => jobApplicationApi.list(), [])
  const [filter, setFilter] = useState<Filter>('ALL')
  const all = data ?? []
  const match = FILTERS.find(([f]) => f === filter)![2]
  const list = all.filter((a) => match(a.result))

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
              <span className="apply-date">{formatDate(a.appliedOn)}</span>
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
