import { Users, Star, TrendingUp, Target } from 'lucide-react'
import DashboardCard from '@/components/ui/DashboardCard'

interface StatsCardsProps {
  totalAthletes: number
  recruitingBoardCount: number
  avgGPA?: number
  topEvent?: string
}

export default function StatsCards({
  totalAthletes,
  recruitingBoardCount,
  avgGPA,
  topEvent,
}: StatsCardsProps) {
  const stats = [
    {
      title: 'Total Athletes',
      value: totalAthletes,
      icon: <Users className="w-6 h-6" />,
      color: 'cyan',
    },
    {
      title: 'Recruiting Board',
      value: recruitingBoardCount,
      icon: <Star className="w-6 h-6" />,
      color: 'orange',
    },
    {
      title: 'Avg GPA',
      value: avgGPA ? avgGPA.toFixed(2) : 'N/A',
      icon: <TrendingUp className="w-6 h-6" />,
      color: 'success',
    },
    {
      title: 'Top Event',
      value: topEvent || 'Various',
      icon: <Target className="w-6 h-6" />,
      color: 'navy',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => (
        <DashboardCard key={index} hover className="group">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-navy-600 mb-1">{stat.title}</p>
              <p className="text-3xl font-bold text-navy-900 group-hover:text-orange-500 transition-colors">
                {stat.value}
              </p>
            </div>
            <div className={`p-3 bg-${stat.color}-50 rounded-xl text-${stat.color}-500 group-hover:scale-110 transition-transform`}>
              {stat.icon}
            </div>
          </div>
        </DashboardCard>
      ))}
    </div>
  )
}
