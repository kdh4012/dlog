import { useAuth } from '../auth/AuthContext'
import GoalBoard from '../components/GoalBoard'
import ResolutionCard from '../components/ResolutionCard'
import UpcomingCard from '../components/UpcomingCard'

/** 홈: 나의 다짐 + 다가오는 일정 + 연도별·월별 목표 (둘 다 나만 보기라 로그인했을 때만 보인다) */
export default function HomePage() {
  const { isAdmin } = useAuth()
  if (!isAdmin) return null

  return (
    <>
      <ResolutionCard />
      <UpcomingCard />
      <GoalBoard />
      <GoalBoard monthly />
    </>
  )
}
