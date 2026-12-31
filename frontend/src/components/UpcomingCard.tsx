import { Link } from 'react-router'
import { scheduleApi } from '../api'
import { addDays, formatDayLong, formatTime, todayYmd } from '../utils/dates'
import { useAsync } from '../utils/useAsync'

/** 홈: 오늘부터 7일 동안의 일정과 지원 마감 (최대 5줄) */
export default function UpcomingCard() {
  const today = todayYmd()
  const until = addDays(today, 6)
  const cal = useAsync(() => scheduleApi.calendar(today, until), [today, until])
  if (!cal.data) return null

  const items = [
    ...cal.data.holidays.map((h) => ({
      key: `h${h.date}${h.name}`,
      date: h.date,
      sort: `${h.date} 00`,
      when: '공휴일',
      text: h.name,
      kind: 'holiday',
    })),
    ...cal.data.events.map((e) => ({
      key: `e${e.id}`,
      date: e.date,
      sort: `${e.date} ${e.time ?? '00'}`,
      when: formatTime(e.time),
      text: e.title,
      kind: 'event',
    })),
    ...cal.data.deadlines.map((d) => ({
      key: `d${d.applicationId}`,
      date: d.date,
      sort: `${d.date} 99`,
      when: '마감',
      text: `${d.company} 공고 마감`,
      kind: 'deadline',
    })),
  ].sort((a, b) => a.sort.localeCompare(b.sort))

  return (
    <section className="upcoming">
      <div className="upcoming-head">
        <h2>다가오는 일정</h2>
        <Link to="/schedule" className="link">
          달력 보기 ›
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="upcoming-empty">이번 주 일정이 없습니다.</p>
      ) : (
        <ul className="upcoming-list">
          {items.slice(0, 5).map((it) => (
            <li key={it.key} className={it.kind}>
              <span className="upcoming-day">{it.date === today ? '오늘' : formatDayLong(it.date)}</span>
              <span className="upcoming-when">{it.when}</span>
              <span className="upcoming-text">{it.text}</span>
            </li>
          ))}
          {items.length > 5 && <li className="upcoming-more">외 {items.length - 5}건</li>}
        </ul>
      )}
    </section>
  )
}
