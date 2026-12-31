/** 로컬 날짜를 yyyy-MM-dd 로 (toISOString 은 UTC 라 한국 새벽에 하루가 밀린다) */
export const ymd = (d: Date) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

/** 오늘 yyyy-MM-dd (로컬) */
export const todayYmd = () => ymd(new Date())

/** yyyy-MM-dd 에 n 일을 더한다 */
export const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split('-').map(Number)
  return ymd(new Date(y, m - 1, d + n))
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

/** 2026-12-31 → 12월 31일 (목) */
export const formatDayLong = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return `${m}월 ${d}일 (${WEEKDAYS[new Date(y, m - 1, d).getDay()]})`
}

/** HH:mm:ss → 오후 3:00 */
export const formatTime = (time: string | null) => {
  if (!time) return '종일'
  const [h, m] = time.split(':').map(Number)
  return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}`
}
