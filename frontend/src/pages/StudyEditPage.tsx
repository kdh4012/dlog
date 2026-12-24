import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { studyApi } from '../api'
import { ApiError } from '../api/client'
import { INTERVIEW_STAGES, STUDY_CATEGORIES, type InterviewStage, type StudyCategory } from '../api/types'

interface Form {
  category: StudyCategory
  /** 면접 질문일 때만 의미가 있다 */
  stage: InterviewStage
  title: string
  content: string
  /** datetime-local 입력값 (yyyy-MM-ddTHH:mm) */
  registeredAt: string
}

/** 지금 시각을 datetime-local 형식(로컬 시간)으로 */
const nowLocal = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

const isCategory = (v: string | null): v is StudyCategory => v != null && v in STUDY_CATEGORIES
const isStage = (v: string | null): v is InterviewStage => v != null && v in INTERVIEW_STAGES

export default function StudyEditPage() {
  const params = useParams()
  const id = params.id ? Number(params.id) : null
  const [search] = useSearchParams()
  const navigate = useNavigate()
  // 새 카드는 목록에서 보고 있던 탭의 분류·구분으로 시작한다 (?category=...&stage=...)
  const [form, setForm] = useState<Form>(() => {
    const c = search.get('category')
    const st = search.get('stage')
    return {
      category: isCategory(c) ? c : 'NOTE',
      stage: isStage(st) ? st : 'TECH',
      title: '',
      content: '',
      registeredAt: nowLocal(),
    }
  })
  const [error, setError] = useState('')

  useEffect(() => {
    if (id == null) return
    studyApi
      .get(id)
      .then((c) =>
        setForm({
          category: c.category,
          stage: c.stage ?? 'TECH',
          title: c.title,
          content: c.content,
          registeredAt: c.registeredAt.slice(0, 16),
        }),
      )
      .catch((e: Error) => setError(e.message))
  }, [id])

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    // 초 단위는 :00 으로 맞춰 보낸다. 비워 두면 서버가 저장 시각으로 채운다
    const body = {
      ...form,
      stage: form.category === 'INTERVIEW' ? form.stage : null,
      registeredAt: form.registeredAt ? `${form.registeredAt}:00` : null,
    }
    try {
      if (id == null) await studyApi.create(body)
      else await studyApi.update(id, body)
      navigate(form.category === 'INTERVIEW' ? `/study?category=INTERVIEW&stage=${form.stage}` : '/study?category=NOTE', {
        replace: true,
      })
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : String(err))
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h1>{id == null ? '학습 카드 추가' : '학습 카드 수정'}</h1>
      <div className="row">
        <label>
          분류
          <select value={form.category} onChange={(e) => set('category', e.target.value as StudyCategory)}>
            {(Object.keys(STUDY_CATEGORIES) as StudyCategory[]).map((k) => (
              <option key={k} value={k}>
                {STUDY_CATEGORIES[k]}
              </option>
            ))}
          </select>
        </label>
        {form.category === 'INTERVIEW' && (
          <label>
            면접 구분
            <select value={form.stage} onChange={(e) => set('stage', e.target.value as InterviewStage)}>
              {(Object.keys(INTERVIEW_STAGES) as InterviewStage[]).map((k) => (
                <option key={k} value={k}>
                  {INTERVIEW_STAGES[k]}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          등록일자
          <input type="datetime-local" value={form.registeredAt} onChange={(e) => set('registeredAt', e.target.value)} />
        </label>
      </div>
      <label>
        제목
        <input value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={500} required />
      </label>
      <label>
        내용
        <textarea value={form.content} onChange={(e) => set('content', e.target.value)} rows={18} required />
      </label>
      {error && <p className="error pre">{error}</p>}
      <div className="row end">
        <button type="button" className="secondary" onClick={() => navigate(-1)}>
          취소
        </button>
        <button type="submit">저장</button>
      </div>
    </form>
  )
}
