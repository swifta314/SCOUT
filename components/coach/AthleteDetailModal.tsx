import { AthleteWithPRs } from '@/lib/types/database'
import Modal from '@/components/ui/Modal'
import { MapPin, GraduationCap, Trophy, TrendingUp, Video, Star, Mail } from 'lucide-react'
import Button from '@/components/ui/Button'

interface AthleteDetailModalProps {
  athlete: AthleteWithPRs | null
  isOpen: boolean
  onClose: () => void
  isOnBoard: boolean
  onToggleBoard: (athleteId: string) => void
}

export default function AthleteDetailModal({
  athlete,
  isOpen,
  onClose,
  isOnBoard,
  onToggleBoard,
}: AthleteDetailModalProps) {
  if (!athlete) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-3xl font-bold text-navy-900 mb-2">
              {athlete.first_name} {athlete.last_name}
            </h2>
            <p className="text-lg font-semibold text-cyan-600">Class of {athlete.grad_year}</p>
          </div>
          <Button
            variant={isOnBoard ? 'primary' : 'outline'}
            size="md"
            icon={<Star className={`w-5 h-5 ${isOnBoard ? 'fill-current' : ''}`} />}
            onClick={() => onToggleBoard(athlete.id)}
          >
            {isOnBoard ? 'On Board' : 'Add to Board'}
          </Button>
        </div>

        {/* School & Location */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-navy-50 rounded-xl">
          {athlete.high_school && (
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white rounded-lg">
                <GraduationCap className="w-5 h-5 text-navy-600" />
              </div>
              <div>
                <p className="text-xs text-navy-600">High School</p>
                <p className="font-semibold text-navy-900">{athlete.high_school}</p>
              </div>
            </div>
          )}
          {athlete.city && athlete.state && (
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white rounded-lg">
                <MapPin className="w-5 h-5 text-navy-600" />
              </div>
              <div>
                <p className="text-xs text-navy-600">Location</p>
                <p className="font-semibold text-navy-900">
                  {athlete.city}, {athlete.state}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Academic Stats */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-success-500" />
            <h3 className="text-lg font-semibold text-navy-900">Academic Profile</h3>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {athlete.gpa && (
              <div className="p-4 bg-success-50 rounded-xl text-center">
                <p className="text-sm text-success-700 mb-1">GPA</p>
                <p className="text-2xl font-bold text-success-600">{athlete.gpa.toFixed(2)}</p>
              </div>
            )}
            {athlete.sat_score && (
              <div className="p-4 bg-cyan-50 rounded-xl text-center">
                <p className="text-sm text-cyan-700 mb-1">SAT</p>
                <p className="text-2xl font-bold text-cyan-600">{athlete.sat_score}</p>
              </div>
            )}
            {athlete.act_score && (
              <div className="p-4 bg-cyan-50 rounded-xl text-center">
                <p className="text-sm text-cyan-700 mb-1">ACT</p>
                <p className="text-2xl font-bold text-cyan-600">{athlete.act_score}</p>
              </div>
            )}
          </div>
        </div>

        {/* Personal Records */}
        {athlete.prs && athlete.prs.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Trophy className="w-5 h-5 text-orange-500" />
              <h3 className="text-lg font-semibold text-navy-900">Personal Records</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {athlete.prs.map((pr) => (
                <div
                  key={pr.id}
                  className="flex justify-between items-center p-3 bg-orange-50 rounded-lg border border-orange-200"
                >
                  <div>
                    <p className="font-semibold text-navy-900">{pr.event_name}</p>
                    {pr.meet_name && (
                      <p className="text-xs text-navy-600">{pr.meet_name}</p>
                    )}
                  </div>
                  <span className="text-xl font-bold text-orange-600">{pr.performance}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bio */}
        {athlete.bio && (
          <div>
            <h3 className="text-lg font-semibold text-navy-900 mb-2">About</h3>
            <p className="text-navy-700 leading-relaxed">{athlete.bio}</p>
          </div>
        )}

        {/* Preferences */}
        {athlete.preferred_divisions && athlete.preferred_divisions.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-navy-900 mb-2">Recruiting Preferences</h3>
            <div className="flex flex-wrap gap-2">
              {athlete.preferred_divisions.map((div) => (
                <span
                  key={div}
                  className="px-3 py-1.5 bg-navy-100 text-navy-700 rounded-full text-sm font-semibold"
                >
                  {div}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Video Links */}
        {athlete.video_links && athlete.video_links.length > 0 && (
          <div className="pt-4 border-t border-navy-200">
            <div className="flex gap-3">
              {athlete.video_links.map((link, index) => (
                <Button
                  key={index}
                  variant="cyan"
                  size="md"
                  icon={<Video className="w-4 h-4" />}
                  onClick={() => window.open(link, '_blank')}
                >
                  Video {index + 1}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t border-navy-200">
          <Button
            variant="success"
            size="lg"
            icon={<Mail className="w-5 h-5" />}
            className="flex-1"
          >
            Contact Athlete
          </Button>
          <Button variant="outline" size="lg" onClick={onClose} className="flex-1">
            Close
          </Button>
        </div>
      </div>
    </Modal>
  )
}
