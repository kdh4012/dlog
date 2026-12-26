import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { resumeApi } from '../api'
import { ApiError } from '../api/client'
import type { ResumeItem, ResumeItemRequest } from '../api/types'
import { parseBulk } from '../utils/resumeBulk'
import { useAsync } from '../utils/useAsync'
import { ErrorMessage, Loading } from './Status'

const errorText = (err: unknown) => (err instanceof ApiError ? err.detail : String(err))

const isImage = (value: string) => value.startsWith('data:image/')

const PHOTO_SECTION = '사진'

/** 복사: clipboard API 가 막힌 환경(http 등)에서는 textarea 선택 방식으로 대신한다 */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

/** 사진을 가로 최대 600px JPEG 로 줄여 data URL 로 만든다 (DB·요청 크기를 작게 유지) */
function toPhotoDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('사진을 읽지 못했습니다.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('이미지 파일이 아닙니다.'))
      img.onload = () => {
        const scale = Math.min(1, 600 / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.9))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

interface EditorProps {
  initial: ResumeItemRequest
  sections: string[]
  submitLabel: string
  onSubmit: (body: ResumeItemRequest) => Promise<void>
  onCancel: () => void
}

/** 항목 추가·수정 폼 */
function ItemEditor({ initial, sections, submitLabel, onSubmit, onCancel }: EditorProps) {
  const [form, setForm] = useState(initial)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSubmit(form)
    } catch (err) {
      alert(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="resume-editor" onSubmit={handleSubmit}>
      <div className="resume-editor-row">
        <input
          list="resume-sections"
          placeholder="구분 (예: 인적사항)"
          value={form.section}
          maxLength={50}
          required
          onChange={(e) => setForm({ ...form, section: e.target.value })}
        />
        <input
          placeholder="항목 (예: 생년월일)"
          value={form.label}
          maxLength={100}
          required
          onChange={(e) => setForm({ ...form, label: e.target.value })}
        />
      </div>
      {!isImage(form.value) && (
        <textarea rows={Math.min(12, Math.max(2, form.value.split('\n').length))} placeholder="값" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
      )}
      <datalist id="resume-sections">
        {sections.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <div className="resume-editor-actions">
        <button type="button" className="link" onClick={onCancel}>
          취소
        </button>
        <button type="submit" disabled={saving}>
          {submitLabel}
        </button>
      </div>
    </form>
  )
}

/** 이직 > 지원서 정보: 지원서에 옮겨 적는 개인 정보를 구분별로 보관하고 한 번에 복사한다 */
export default function ResumeInfo() {
  const { data, error, loading, reload } = useAsync(() => resumeApi.list(), [])
  const items = useMemo(() => data ?? [], [data])
  const [editingId, setEditingId] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const photoInput = useRef<HTMLInputElement>(null)

  // 구분은 처음 나온 순서대로 묶는다 (항목 순서 = 서버의 sortOrder)
  const groups = useMemo(() => {
    const map = new Map<string, ResumeItem[]>()
    for (const it of items) map.set(it.section, [...(map.get(it.section) ?? []), it])
    // 사진은 지원서 맨 위에 붙이는 경우가 많아 항상 먼저 보여 준다
    return [...map.entries()].sort(([a], [b]) => Number(b === PHOTO_SECTION) - Number(a === PHOTO_SECTION))
  }, [items])
  const sections = groups.map(([s]) => s)
  const bulkPreview = useMemo(() => parseBulk(bulkText), [bulkText])

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn()
      reload()
    } catch (err) {
      alert(errorText(err))
    }
  }

  const handleCopy = async (it: ResumeItem) => {
    await copyText(it.value)
    setCopiedId(it.id)
    setTimeout(() => setCopiedId((cur) => (cur === it.id ? null : cur)), 1200)
  }

  const handleDelete = (it: ResumeItem) => {
    if (!confirm(`'${it.label}' 항목을 삭제할까요?`)) return
    run(() => resumeApi.remove(it.id))
  }

  const handlePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    await run(async () => resumeApi.create({ section: PHOTO_SECTION, label: '증명사진', value: await toPhotoDataUrl(file) }))
  }

  const handleBulkSave = async () => {
    if (bulkPreview.length === 0) return
    await run(async () => {
      await resumeApi.createAll(bulkPreview)
      setBulkText('')
      setBulkOpen(false)
    })
  }

  return (
    <div className="resume">
      <div className="resume-tools">
        <button type="button" className="secondary" onClick={() => setBulkOpen((v) => !v)}>
          한 번에 붙여넣기
        </button>
        <button type="button" className="secondary" onClick={() => photoInput.current?.click()}>
          사진 추가
        </button>
        <button type="button" onClick={() => setAdding(true)}>
          항목 추가
        </button>
        <input ref={photoInput} type="file" accept="image/*" hidden onChange={handlePhoto} />
      </div>

      {bulkOpen && (
        <div className="resume-bulk">
          <p className="resume-hint">
            <code>## 구분</code> 아래에 <code>항목: 값</code>을 한 줄씩 적습니다. 여러 줄 값은 <code>### 항목</code> 다음 줄부터 적습니다.
          </p>
          <textarea
            rows={10}
            value={bulkText}
            placeholder={'## 인적사항\n이름: 홍길동\n생년월일: 1990.01.01\n\n## 경력 상세\n### 회사 경력 설명\n첫째 줄\n둘째 줄'}
            onChange={(e) => setBulkText(e.target.value)}
          />
          <div className="resume-editor-actions">
            <span className="resume-hint">{bulkPreview.length}개 항목</span>
            <button type="button" className="link" onClick={() => setBulkOpen(false)}>
              닫기
            </button>
            <button type="button" disabled={bulkPreview.length === 0} onClick={handleBulkSave}>
              저장
            </button>
          </div>
        </div>
      )}

      {adding && (
        <ItemEditor
          initial={{ section: sections[sections.length - 1] ?? '', label: '', value: '' }}
          sections={sections}
          submitLabel="추가"
          onCancel={() => setAdding(false)}
          onSubmit={async (body) => {
            await resumeApi.create(body)
            setAdding(false)
            reload()
          }}
        />
      )}

      {loading && <Loading />}
      {error && <ErrorMessage error={error} />}

      {groups.map(([section, list]) => (
        <section key={section} className="resume-group">
          <h3>{section}</h3>
          <ul className="resume-list">
            {list.map((it) => {
              const index = items.indexOf(it)
              return (
                <li key={it.id}>
                  {editingId === it.id ? (
                    <ItemEditor
                      initial={{ section: it.section, label: it.label, value: it.value }}
                      sections={sections}
                      submitLabel="저장"
                      onCancel={() => setEditingId(null)}
                      onSubmit={async (body) => {
                        await resumeApi.update(it.id, body)
                        setEditingId(null)
                        reload()
                      }}
                    />
                  ) : (
                    <div className="resume-row">
                      <span className="resume-label">{it.label}</span>
                      {isImage(it.value) ? (
                        <img className="resume-photo" src={it.value} alt={it.label} />
                      ) : (
                        <span className="resume-value">{it.value}</span>
                      )}
                      <span className="resume-actions">
                        {isImage(it.value) ? (
                          <a href={it.value} download={`${it.label}.jpg`}>
                            내려받기
                          </a>
                        ) : (
                          <button type="button" className="link" onClick={() => handleCopy(it)}>
                            {copiedId === it.id ? '복사됨' : '복사'}
                          </button>
                        )}
                        <button type="button" className="link" onClick={() => setEditingId(it.id)}>
                          수정
                        </button>
                        <button type="button" className="link" aria-label="위로" disabled={index === 0} onClick={() => run(() => resumeApi.move(it.id, -1))}>
                          ↑
                        </button>
                        <button
                          type="button"
                          className="link"
                          aria-label="아래로"
                          disabled={index === items.length - 1}
                          onClick={() => run(() => resumeApi.move(it.id, 1))}
                        >
                          ↓
                        </button>
                        <button type="button" className="link danger" onClick={() => handleDelete(it)}>
                          삭제
                        </button>
                      </span>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      {data && items.length === 0 && !bulkOpen && <p className="empty">아직 저장한 정보가 없습니다. '한 번에 붙여넣기'로 시작해 보세요.</p>}
    </div>
  )
}
