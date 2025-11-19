import { Star, MapPin, Trophy, GraduationCap, Video } from 'lucide-react'
import { AthleteWithPRs } from '@/lib/types/database'
import DashboardCard from '@/components/ui/DashboardCard'

interface AthleteCardProps {
  athlete: AthleteWithPRs
  isOnBoard: boolean
  onToggleBoard: (athleteId: string) => void
  onClick?: () => void
}

export default function AthleteCard({
  athlete,
  isOnBoard,
  onToggleBoard,
  onClick,
}: AthleteCardProps) {
  return (
    <DashboardCard hover onClick={onClick} className="group">
      <div className="space-y-4">
        {/* Header with Star */}
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-navy-900 group-hover:text-orange-500 transition-colors mb-1">
              {athlete.first_name} {athlete.last_name}
            </h3>
            <p className="text-sm font-semibold text-cyan-600">Class of {athlete.grad_year}</p>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onToggleBoard(athlete.id)
            }}
            className={`p-2.5 rounded-xl transition-all ${
              isOnBoard
                ? 'bg-orange-100 text-orange-600 hover:bg-orange-200'
                : 'bg-navy-100 text-navy-400 hover:bg-navy-200'
            }`}
          >
            <Star className={`w-5 h-5 ${isOnBoard ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* School & Location */}
        {(athlete.high_school || (athlete.city && athlete.state)) && (
          <div className="space-y-1.5 text-sm text-navy-600">
            {athlete.high_school && (
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-navy-400" />
                <span>{athlete.high_school}</span>
              </div>
            )}
            {athlete.city && athlete.state && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-navy-400" />
                <span>{athlete.city}, {athlete.state}</span>
              </div>
            )}
          </div>
        )}

        {/* Academic Stats */}
        <div className="flex flex-wrap gap-2">
          {athlete.gpa && (
            <span className="px-3 py-1.5 bg-success-50 text-success-700 rounded-full text-sm font-semibold">
              {athlete.gpa.toFixed(2)} GPA
            </span>
          )}
          {athlete.sat_score && (
            <span className="px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-full text-sm font-semibold">
              {athlete.sat_score} SAT
            </span>
          )}
          {athlete.act_score && (
            <span className="px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-full text-sm font-semibold">
              {athlete.act_score} ACT
            </span>
          )}
        </div>

        {/* Personal Records */}
        {athlete.prs && athlete.prs.length > 0 && (
          <div className="pt-3 border-t border-navy-200">
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-4 h-4 text-orange-500" />
              <h4 className="text-sm font-semibold text-navy-700">Personal Records</h4>
            </div>
            <div className="space-y-1.5">
              {athlete.prs.slice(0, 3).map((pr) => (
                <div key={pr.id} className="flex justify-between items-center text-sm">
                  <span className="text-navy-600">{pr.event_name}</span>
                  <span className="font-bold text-orange-600">{pr.performance}</span>
                </div>
              ))}
              {athlete.prs.length > 3 && (
                <p className="text-xs text-navy-500 italic">+{athlete.prs.length - 3} more events</p>
              )}
            </div>
          </div>
        )}

        {/* Video Link */}
        {athlete.video_links && athlete.video_links.length > 0 && (
          <div className="pt-3 border-t border-navy-200">
            <a
              href={athlete.video_links[0]}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-2 text-sm text-cyan-600 hover:text-cyan-700 font-medium transition-colors"
            >
              <Video className="w-4 h-4" />
              View Performance Video →
            </a>
          </div>
        )}
      </div>
    </DashboardCard>
  )
}
