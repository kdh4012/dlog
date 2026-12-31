import { http } from './client'
import type {
  CalendarData,
  ScheduleEvent,
  ScheduleEventRequest,
  JobApplication,
  JobApplicationRequest,
  Asset,
  AssetRequest,
  AssetHistoryPoint,
  AssetSummary,
  Diary,
  DiaryRequest,
  DiarySummary,
  Goal,
  GoldHolding,
  Ledger,
  LedgerItem,
  LedgerItemRequest,
  PageResponse,
  ResumeItem,
  ResumeItemRequest,
  Resolution,
  StudyCard,
  StudyCardRequest,
  StudyCategory,
  SyncStatus,
} from './types'

export const authApi = {
  login: (username: string, password: string) =>
    http.post<{ accessToken: string; expiresAt: string }>('/auth/login', { username, password }),
  me: () => http.get<{ username: string }>('/auth/me'),
}

export const resolutionApi = {
  get: () => http.get<Resolution>('/resolution'),
  /** 빈 문자열이면 지운다 */
  save: (content: string) => http.put<Resolution>('/resolution', { content }),
}

export const goalApi = {
  /** month 가 없으면 연간 목표, 있으면 그 달의 목표 */
  list: (year: number, month?: number) => http.get<Goal[]>(`/goals?year=${year}${month ? `&month=${month}` : ''}`),
  create: (year: number, title: string, month?: number) => http.post<Goal>('/goals', { year, month, title }),
  update: (id: number, title: string) => http.put<Goal>(`/goals/${id}`, { title }),
  setDone: (id: number, done: boolean) => http.patch<Goal>(`/goals/${id}/done`, { done }),
  /** 그 해(month 가 있으면 그 달) 목표 id 전체를 보여줄 순서대로 */
  reorder: (year: number, ids: number[], month?: number) => http.put<Goal[]>('/goals/order', { year, month, ids }),
  remove: (id: number) => http.delete(`/goals/${id}`),
  // 세부 할 일: 바뀐 목표 하나를 통째로 돌려준다
  addTodo: (goalId: number, title: string) => http.post<Goal>(`/goals/${goalId}/todos`, { title }),
  updateTodo: (todoId: number, title: string) => http.put<Goal>(`/goals/todos/${todoId}`, { title }),
  setTodoDone: (todoId: number, done: boolean) => http.patch<Goal>(`/goals/todos/${todoId}/done`, { done }),
  removeTodo: (todoId: number) => http.delete(`/goals/todos/${todoId}`),
  /** 그 목표의 할 일 id 전체를 보여줄 순서대로 */
  reorderTodos: (goalId: number, ids: number[]) => http.put<Goal>(`/goals/${goalId}/todos/order`, { ids }),
}

export const diaryApi = {
  /** 최근 날짜 순 */
  list: (page: number, size = 20) => http.get<PageResponse<DiarySummary>>(`/diary?page=${page}&size=${size}`),
  get: (id: number) => http.get<Diary>(`/diary/${id}`),
  create: (body: DiaryRequest) => http.post<Diary>('/diary', body),
  update: (id: number, body: DiaryRequest) => http.put<Diary>(`/diary/${id}`, body),
  remove: (id: number) => http.delete(`/diary/${id}`),
}

export const assetApi = {
  list: () => http.get<Asset[]>('/assets'),
  summary: () => http.get<AssetSummary>('/assets/summary'),
  create: (body: AssetRequest) => http.post<Asset>('/assets', body),
  update: (id: number, body: AssetRequest) => http.put<Asset>(`/assets/${id}`, body),
  remove: (id: number) => http.delete(`/assets/${id}`),
  syncStatuses: () => http.get<SyncStatus[]>('/assets/sync'),
  sync: () => http.post<SyncStatus[]>('/assets/sync', {}),
  /** 일별 총 자산 (오래된 날짜부터) */
  history: () => http.get<AssetHistoryPoint[]>('/assets/history'),
  gold: () => http.get<GoldHolding>('/assets/gold'),
  /** 보유량 0 이면 금 자산을 지운다 */
  saveGold: (grams: number, avgPrice: number) => http.put<GoldHolding>('/assets/gold', { grams, avgPrice }),
  memo: () => http.get<Resolution>('/assets/memo'),
  /** 빈 문자열이면 지운다 */
  saveMemo: (content: string) => http.put<Resolution>('/assets/memo', { content }),
}

export const ledgerApi = {
  /** 빈 달이면 서버가 이전 달 항목을 이월한 뒤 돌려준다 */
  get: (month: string) => http.get<Ledger>(`/ledger?month=${month}`),
  create: (body: LedgerItemRequest) => http.post<LedgerItem>('/ledger', body),
  update: (id: number, body: LedgerItemRequest) => http.put<LedgerItem>(`/ledger/${id}`, body),
  remove: (id: number) => http.delete(`/ledger/${id}`),
}


export const studyApi = {
  list: (category?: StudyCategory) => http.get<StudyCard[]>(category ? `/study-cards?category=${category}` : '/study-cards'),
  get: (id: number) => http.get<StudyCard>(`/study-cards/${id}`),
  create: (body: StudyCardRequest) => http.post<StudyCard>('/study-cards', body),
  update: (id: number, body: StudyCardRequest) => http.put<StudyCard>(`/study-cards/${id}`, body),
  remove: (id: number) => http.delete(`/study-cards/${id}`),
}

export const jobApplicationApi = {
  list: () => http.get<JobApplication[]>('/job-applications'),
  get: (id: number) => http.get<JobApplication>(`/job-applications/${id}`),
  create: (body: JobApplicationRequest) => http.post<JobApplication>('/job-applications', body),
  update: (id: number, body: JobApplicationRequest) => http.put<JobApplication>(`/job-applications/${id}`, body),
  remove: (id: number) => http.delete(`/job-applications/${id}`),
}

export const resumeApi = {
  list: () => http.get<ResumeItem[]>('/resume-items'),
  create: (body: ResumeItemRequest) => http.post<ResumeItem>('/resume-items', body),
  createAll: (items: ResumeItemRequest[]) => http.post<ResumeItem[]>('/resume-items/bulk', { items }),
  update: (id: number, body: ResumeItemRequest) => http.put<ResumeItem>(`/resume-items/${id}`, body),
  move: (id: number, direction: -1 | 1) => http.put<void>(`/resume-items/${id}/move?direction=${direction}`, null),
  remove: (id: number) => http.delete(`/resume-items/${id}`),
}

export const scheduleApi = {
  /** from~to (yyyy-MM-dd, 최대 62일) */
  calendar: (from: string, to: string) => http.get<CalendarData>(`/schedule?from=${from}&to=${to}`),
  create: (body: ScheduleEventRequest) => http.post<ScheduleEvent>('/schedule/events', body),
  update: (id: number, body: ScheduleEventRequest) => http.put<ScheduleEvent>(`/schedule/events/${id}`, body),
  remove: (id: number) => http.delete(`/schedule/events/${id}`),
}
