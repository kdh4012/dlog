import { Link } from 'react-router'
import { jobApplicationApi } from '../api'
import { APPLICATION_RESULTS, type ApplicationResult } from '../api/types'
import { ErrorMessage, Loading } from './Status'
import { useAsync } from '../utils/useAsync'

/** 결과 뱃지 색: 진행 중(파랑) · 합격(초록) · 탈락(빨강) · 취소(회색) */
const tone = (r: ApplicationResult) => (r === 'IN_PROGRESS' ? 'progress' : r === 'PASSED' ? 'pass' : r === 'WITHDRAWN' ? 'muted' : 'fail')

/** 2026-11-03 → 2026.11.03 */
const formatDate = (d: string) => d.replaceAll('-', '.')

/** 이직 > 지원 현황: 지원일 최신순 목록과 결과별 개수 */
export default function JobApplicationList() {
  const { data, error, loading } = useAsync(() => jobApplicationApi.list(), [])
  const list = data ?? []
  const count = (pred: (r: ApplicationResult) => boolean) => list.filter((a) => pred(a.result)).length

  return (
    <>
      {data && list.length > 0 && (
        <div className="apply-summary">
          <span>
            전체 <b>{list.length}</b>
          </span>
          <span>
            진행 중 <b>{count((r) => r === 'IN_PROGRESS')}</b>
          </span>
          <span>
            탈락 <b>{count((r) => r.startsWith('FAILED'))}</b>
          </span>
          <span>
            합격 <b>{count((r) => r === 'PASSED')}</b>
          </span>
        </div>
      )}

      {loading && <Loading />}
      {error && <ErrorMessage error={error} />}

      <ul className="apply-list">
        {list.map((a) => (
          <li key={a.id}>
            <Link to={`/study/applications/${a.id}/edit`} className="apply-item">
              <span className="apply-main">
                <span className="apply-company">{a.company}</span>
                <span className="apply-sub">
                  {a.position} · {formatDate(a.appliedOn)}
                </span>
                {a.memo && <span className="apply-memo">{a.memo.split('\n')[0]}</span>}
              </span>
              <span className={`apply-badge ${tone(a.result)}`}>{APPLICATION_RESULTS[a.result]}</span>
            </Link>
          </li>
        ))}
      </ul>
      {data && list.length === 0 && <p className="empty">아직 지원 기록이 없습니다.</p>}
    </>
  )
}
