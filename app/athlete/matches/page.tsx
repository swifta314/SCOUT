'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { AthleteWithPRs, Program } from '@/lib/types/database'
import { calculateProgramMatches, getMatchScoreLabel } from '@/lib/utils/matchAlgorithm'
import { Trophy, MapPin, Users, Star, Mail, LogOut, Sparkles, Building2, GraduationCap } from 'lucide-react'
import ScoutAssistant from '@/components/ScoutAssistant'

export default function AthleteMatches() {
  const router = useRouter()
  const [athlete, setAthlete] = useState<AthleteWithPRs | null>(null)
  const [programs, setPrograms] = useState<Program[]>([])
  const [matches, setMatches] = useState<any[]>([])
  const [savedPrograms, setSavedPrograms] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [showContactTemplate, setShowContactTemplate] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      router.push('/auth?role=athlete')
      return
    }

    setUserId(session.user.id)
    await loadAthleteAndMatches(session.user.id)
  }

  const loadAthleteAndMatches = async (userId: string) => {
    try {
      // Load athlete profile
      const { data: athleteData, error: athleteError } = await supabase
        .from('athletes')
        .select('*')
        .eq('profile_id', userId)
        .single()

      if (athleteError) {
        // Athlete hasn't completed onboarding
        router.push('/athlete/onboarding')
        return
      }

      // Load athlete PRs
      const { data: prs } = await supabase
        .from('athlete_prs')
        .select('*')
        .eq('athlete_id', athleteData.id)

      const athleteWithPRs: AthleteWithPRs = {
        ...athleteData,
        prs: prs || [],
      }
      setAthlete(athleteWithPRs)

      // Load all programs
      const { data: programsData } = await supabase
        .from('programs')
        .select('*')

      if (programsData) {
        setPrograms(programsData)
        const matchResults = calculateProgramMatches(athleteWithPRs, programsData)
        setMatches(matchResults)
      }

      // Load saved programs
      const { data: saved } = await supabase
        .from('saved_programs')
        .select('program_id')
        .eq('athlete_id', athleteData.id)

      if (saved) {
        setSavedPrograms(new Set(saved.map(s => s.program_id)))
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleSaveProgram = async (programId: string, matchScore: number) => {
    if (!athlete) return

    try {
      const isSaved = savedPrograms.has(programId)

      if (isSaved) {
        await supabase
          .from('saved_programs')
          .delete()
          .eq('athlete_id', athlete.id)
          .eq('program_id', programId)

        setSavedPrograms(prev => {
          const newSet = new Set(prev)
          newSet.delete(programId)
          return newSet
        })
      } else {
        await supabase
          .from('saved_programs')
          .insert([
            {
              athlete_id: athlete.id,
              program_id: programId,
              match_score: matchScore,
            },
          ])

        setSavedPrograms(prev => new Set([...prev, programId]))
      }
    } catch (error) {
      console.error('Error toggling save:', error)
    }
  }

  const generateContactTemplate = (program: Program) => {
    if (!athlete) return ''

    const template = `Subject: Prospective ${program.division} ${athlete.prs[0]?.event_name || 'Track & Field'} Athlete - Class of ${athlete.grad_year}

Dear Coach ${program.head_coach_name || '[Coach Name]'},

My name is ${athlete.first_name} ${athlete.last_name}, and I am a ${athlete.grad_year} graduate from ${athlete.high_school || '[High School]'}${athlete.city && athlete.state ? ` in ${athlete.city}, ${athlete.state}` : ''}. I am very interested in continuing my academic and athletic career at ${program.school_name}.

Athletic Background:
${athlete.prs.slice(0, 4).map(pr => `• ${pr.event_name}: ${pr.performance}${pr.meet_name ? ` (${pr.meet_name})` : ''}`).join('\n')}

Academic Profile:
${athlete.gpa ? `• GPA: ${athlete.gpa}` : ''}
${athlete.sat_score ? `• SAT: ${athlete.sat_score}` : ''}
${athlete.act_score ? `• ACT: ${athlete.act_score}` : ''}

I am impressed by ${program.school_name}'s track & field program${program.team_culture ? ` and particularly resonate with ${program.team_culture.toLowerCase()}` : ''}. I believe my work ethic, competitive performances, and academic achievements would make me a valuable addition to your team.

I would welcome the opportunity to discuss how I might contribute to your program. Please let me know if you need any additional information, including video footage of my performances.

Thank you for your time and consideration.

Best regards,
${athlete.first_name} ${athlete.last_name}
[Your Email]
[Your Phone Number]`

    return template
  }

  const copyContactTemplate = (program: Program) => {
    const template = generateContactTemplate(program)
    navigator.clipboard.writeText(template)
    setShowContactTemplate(program.id)
    setTimeout(() => setShowContactTemplate(null), 2000)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-navy-300 border-t-orange-500"></div>
          <p className="mt-4 text-navy-600">Finding your perfect matches...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-navy-50">
      {/* Header */}
      <header className="bg-navy-900 border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">SCOUT</h1>
              {athlete && (
                <p className="text-navy-300 text-sm mt-1">
                  Welcome back, {athlete.first_name}!
                </p>
              )}
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 bg-navy-800 text-white rounded-lg hover:bg-navy-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Inspirational Header */}
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl p-8 mb-8 text-white">
          <div className="flex items-center gap-3 mb-3">
            <Sparkles className="w-8 h-8" />
            <h2 className="text-3xl font-bold">Your Program Matches</h2>
          </div>
          <p className="text-orange-100 text-lg">
            You're competitive at the collegiate level! We've found {matches.length} programs that align with your goals and abilities.
          </p>
          {savedPrograms.size > 0 && (
            <p className="text-orange-100 mt-2">
              <Star className="w-4 h-4 inline mr-1" />
              You've saved {savedPrograms.size} program{savedPrograms.size !== 1 ? 's' : ''} to your list
            </p>
          )}
        </div>

        {/* Stats Overview */}
        {athlete && athlete.prs.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-navy-200 p-6 mb-8">
            <h3 className="text-lg font-semibold text-navy-900 mb-4">Your Top Performances</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {athlete.prs.slice(0, 4).map((pr) => (
                <div key={pr.id} className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-navy-600">{pr.event_name}</p>
                    <p className="font-semibold text-navy-900">{pr.performance}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Program Matches */}
        {matches.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-navy-200">
            <Building2 className="w-16 h-16 text-navy-300 mx-auto mb-4" />
            <p className="text-navy-600 text-lg">No programs available yet</p>
            <p className="text-navy-400 text-sm mt-2">Check back soon as we add more programs!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {matches.map((match) => {
              const { program, matchScore, matchReasons } = match
              const matchLabel = getMatchScoreLabel(matchScore)
              const isSaved = savedPrograms.has(program.id)

              return (
                <div
                  key={program.id}
                  className="bg-white rounded-xl border-2 border-navy-200 shadow-sm hover:shadow-md transition-all overflow-hidden"
                >
                  <div className="p-6">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-2xl font-bold text-navy-900">
                            {program.school_name}
                          </h3>
                          <span className="px-3 py-1 bg-navy-900 text-white text-sm font-semibold rounded-full">
                            {program.division}
                          </span>
                        </div>
                        {program.head_coach_name && (
                          <p className="text-navy-600">
                            Head Coach: {program.head_coach_name}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-4xl font-bold text-orange-600 mb-1">
                          {matchScore}
                        </div>
                        <div
                          className={`text-sm font-semibold ${
                            matchLabel.color === 'green'
                              ? 'text-green-600'
                              : matchLabel.color === 'blue'
                              ? 'text-blue-600'
                              : matchLabel.color === 'orange'
                              ? 'text-orange-600'
                              : matchLabel.color === 'yellow'
                              ? 'text-yellow-600'
                              : 'text-navy-400'
                          }`}
                        >
                          {matchLabel.label}
                        </div>
                      </div>
                    </div>

                    {/* Location & Details */}
                    <div className="flex flex-wrap gap-4 mb-4 text-sm text-navy-600">
                      {program.city && program.state && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {program.city}, {program.state}
                        </div>
                      )}
                      {program.school_size && (
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          <span className="capitalize">{program.school_size} campus</span>
                        </div>
                      )}
                      {program.division && (
                        <div className="flex items-center gap-2">
                          <GraduationCap className="w-4 h-4" />
                          NCAA {program.division}
                        </div>
                      )}
                    </div>

                    {/* Match Reasons */}
                    {matchReasons.length > 0 && (
                      <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-sm font-semibold text-green-900 mb-2">
                          Why this is a great fit:
                        </p>
                        <ul className="space-y-1">
                          {matchReasons.map((reason: string, index: number) => (
                            <li key={index} className="text-sm text-green-800 flex items-start">
                              <span className="text-green-600 mr-2">✓</span>
                              {reason}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Team Culture */}
                    {program.team_culture && (
                      <div className="mb-4">
                        <h4 className="text-sm font-semibold text-navy-700 mb-1">Team Culture</h4>
                        <p className="text-sm text-navy-600">{program.team_culture}</p>
                      </div>
                    )}

                    {/* Facilities */}
                    {program.facilities_description && (
                      <div className="mb-4">
                        <h4 className="text-sm font-semibold text-navy-700 mb-1">Facilities</h4>
                        <p className="text-sm text-navy-600">{program.facilities_description}</p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4 border-t border-navy-200">
                      <button
                        onClick={() => toggleSaveProgram(program.id, matchScore)}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold transition-colors ${
                          isSaved
                            ? 'bg-orange-100 text-orange-700 border-2 border-orange-300'
                            : 'bg-navy-100 text-navy-700 hover:bg-navy-200 border-2 border-transparent'
                        }`}
                      >
                        <Star className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                        {isSaved ? 'Saved' : 'Save Program'}
                      </button>

                      <button
                        onClick={() => copyContactTemplate(program)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-colors relative"
                      >
                        <Mail className="w-5 h-5" />
                        {showContactTemplate === program.id ? 'Copied!' : 'Get Contact Template'}
                      </button>

                      {program.website_url && (
                        <a
                          href={program.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-3 bg-navy-800 text-white rounded-lg font-semibold hover:bg-navy-700 transition-colors"
                        >
                          Visit Website →
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* SCOUT Assistant */}
      <ScoutAssistant role="athlete" userId={userId} />
    </div>
  )
}
