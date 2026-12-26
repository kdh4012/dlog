import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { jobApplicationApi } from '../api'
import { ApiError } from '../api/client'
import { APPLICATION_RESULTS, type ApplicationResult, type JobApplicationRequest } from '../api/types'

/** 오늘 날짜 (로컬) yyyy-MM-dd */
const today = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

const LIST_URL = '/study?category=APPLY'

/** 지원 기록 추가·수정 (이직 > 지원 현황) */
export default function JobApplicationEditPage() {
  const params = useParams()
  const id = params.id ? Number(params.id) : null
  const navigate = useNavigate()
  const [form, setForm] = useState<JobApplicationRequest>({
    company: '',
    domain: '',
    appliedOn: today(),
    result: 'IN_PROGRESS',
    memo: '',
  })
  const [error, setError] = useState('')

  useEffect(() => {
    if (id == null) return
    jobApplicationApi
      .get(id)
      .then(({ company, domain, appliedOn, result, memo }) => setForm({ company, domain, appliedOn, result, memo }))
      .catch((e: Error) => setError(e.message))
  }, [id])

  const set = <K extends keyof JobApplicationRequest>(key: K, value: JobApplicationRequest[K]) => setForm((f) => ({ ...f, [key]: value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (id == null) await jobApplicationApi.create(form)
      else await jobApplicationApi.update(id, form)
      navigate(LIST_URL, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : String(err))
    }
  }

  const handleDelete = async () => {
    if (id == null || !confirm('이 지원 기록을 삭제할까요?')) return
    await jobApplicationApi.remove(id)
    navigate(LIST_URL, { replace: true })
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h1>{id == null ? '지원 기록 추가' : '지원 기록 수정'}</h1>
      <div className="row">
        <label>
          회사
          <input value={form.company} onChange={(e) => set('company', e.target.value)} maxLength={100} required />
        </label>
        <label>
          도메인
          <input
            value={form.domain}
            onChange={(e) => set('domain', e.target.value)}
            maxLength={100}
            placeholder="예) 반도체 MES, 핀테크"
            required
          />
        </label>
      </div>
      <div className="row">
        <label>
          지원일
          <input type="date" value={form.appliedOn} onChange={(e) => set('appliedOn', e.target.value)} required />
        </label>
        <label>
          결과
          <select value={form.result} onChange={(e) => set('result', e.target.value as ApplicationResult)}>
            {(Object.keys(APPLICATION_RESULTS) as ApplicationResult[]).map((k) => (
              <option key={k} value={k}>
                {APPLICATION_RESULTS[k]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        메모
        <textarea
          value={form.memo}
          onChange={(e) => set('memo', e.target.value)}
          rows={8}
          maxLength={2000}
          placeholder="면접 질문, 탈락 이유, 느낀 점 등"
        />
      </label>
      {error && <p className="error pre">{error}</p>}
      <div className="row end">
        {id != null && (
          <button type="button" className="secondary danger form-delete" onClick={handleDelete}>
            삭제
          </button>
        )}
        <button type="button" className="secondary" onClick={() => navigate(-1)}>
          취소
        </button>
        <button type="submit">저장</button>
      </div>
    </form>
  )
}
