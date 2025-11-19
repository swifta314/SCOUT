'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Search, Filter, Download, Users, LogOut, Star } from 'lucide-react'
import { AthleteWithPRs, EventCategory, DivisionType } from '@/lib/types/database'
import ScoutAssistant from '@/components/ScoutAssistant'

export default function CoachDashboard() {
  const router = useRouter()
  const [athletes, setAthletes] = useState<AthleteWithPRs[]>([])
  const [filteredAthletes, setFilteredAthletes] = useState<AthleteWithPRs[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [recruitingBoard, setRecruitingBoard] = useState<Set<string>>(new Set())
  const [userId, setUserId] = useState<string | null>(null)

  // Filters
  const [eventFilter, setEventFilter] = useState<EventCategory | ''>('')
  const [gradYearFilter, setGradYearFilter] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const [minGPAFilter, setMinGPAFilter] = useState('')
  const [divisionFilter, setDivisionFilter] = useState<DivisionType | ''>('')

  useEffect(() => {
    checkAuth()
    loadAthletes()
    loadRecruitingBoard()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [athletes, searchTerm, eventFilter, gradYearFilter, stateFilter, minGPAFilter, divisionFilter])

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      router.push('/auth?role=coach')
    } else {
      setUserId(session.user.id)
    }
  }

  const loadAthletes = async () => {
    try {
      // Load athletes
      const { data: athletesData, error: athletesError } = await supabase
        .from('athletes')
        .select('*')
        .order('grad_year', { ascending: true })

      if (athletesError) throw athletesError

      // Load PRs for each athlete
      const athletesWithPRs = await Promise.all(
        (athletesData || []).map(async (athlete) => {
          const { data: prs } = await supabase
            .from('athlete_prs')
            .select('*')
            .eq('athlete_id', athlete.id)
            .order('performance_numeric', { ascending: true })

          return {
            ...athlete,
            prs: prs || [],
          }
        })
      )

      setAthletes(athletesWithPRs)
    } catch (error) {
      console.error('Error loading athletes:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadRecruitingBoard = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Get coach profile
      const { data: coach } = await supabase
        .from('coaches')
        .select('id')
        .eq('profile_id', user.id)
        .single()

      if (!coach) return

      // Load recruiting board
      const { data: board } = await supabase
        .from('recruiting_boards')
        .select('athlete_id')
        .eq('coach_id', coach.id)

      if (board) {
        setRecruitingBoard(new Set(board.map(b => b.athlete_id)))
      }
    } catch (error) {
      console.error('Error loading recruiting board:', error)
    }
  }

  const applyFilters = () => {
    let filtered = [...athletes]

    // Search term
    if (searchTerm) {
      filtered = filtered.filter(athlete =>
        `${athlete.first_name} ${athlete.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        athlete.high_school?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        athlete.city?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Event category filter
    if (eventFilter) {
      filtered = filtered.filter(athlete =>
        athlete.prs.some(pr => pr.event_category === eventFilter)
      )
    }

    // Graduation year filter
    if (gradYearFilter) {
      filtered = filtered.filter(athlete => athlete.grad_year === parseInt(gradYearFilter))
    }

    // State filter
    if (stateFilter) {
      filtered = filtered.filter(athlete => athlete.state === stateFilter)
    }

    // GPA filter
    if (minGPAFilter) {
      filtered = filtered.filter(athlete =>
        athlete.gpa && athlete.gpa >= parseFloat(minGPAFilter)
      )
    }

    // Division preference filter
    if (divisionFilter) {
      filtered = filtered.filter(athlete =>
        athlete.preferred_divisions?.includes(divisionFilter)
      )
    }

    setFilteredAthletes(filtered)
  }

  const toggleRecruitingBoard = async (athleteId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: coach } = await supabase
        .from('coaches')
        .select('id')
        .eq('profile_id', user.id)
        .single()

      if (!coach) return

      const isOnBoard = recruitingBoard.has(athleteId)

      if (isOnBoard) {
        await supabase
          .from('recruiting_boards')
          .delete()
          .eq('coach_id', coach.id)
          .eq('athlete_id', athleteId)

        setRecruitingBoard(prev => {
          const newSet = new Set(prev)
          newSet.delete(athleteId)
          return newSet
        })
      } else {
        await supabase
          .from('recruiting_boards')
          .insert([
            {
              coach_id: coach.id,
              athlete_id: athleteId,
            },
          ])

        setRecruitingBoard(prev => new Set([...prev, athleteId]))
      }
    } catch (error) {
      console.error('Error toggling recruiting board:', error)
    }
  }

  const exportToCSV = () => {
    const boardAthletes = filteredAthletes.filter(a => recruitingBoard.has(a.id))

    if (boardAthletes.length === 0) {
      alert('No athletes on recruiting board to export')
      return
    }

    const headers = ['Name', 'Grad Year', 'High School', 'Location', 'GPA', 'SAT', 'ACT', 'Events', 'Best Performances']
    const rows = boardAthletes.map(athlete => [
      `${athlete.first_name} ${athlete.last_name}`,
      athlete.grad_year,
      athlete.high_school || '',
      `${athlete.city || ''}, ${athlete.state || ''}`,
      athlete.gpa || '',
      athlete.sat_score || '',
      athlete.act_score || '',
      [...new Set(athlete.prs.map(pr => pr.event_name))].join('; '),
      athlete.prs.slice(0, 3).map(pr => `${pr.event_name}: ${pr.performance}`).join('; '),
    ])

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `recruiting-board-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const uniqueStates = Array.from(new Set(athletes.map(a => a.state).filter(Boolean))).sort()
  const uniqueGradYears = Array.from(new Set(athletes.map(a => a.grad_year))).sort()

  return (
    <div className="min-h-screen bg-navy-50">
      {/* Header */}
      <header className="bg-navy-900 border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-white">SCOUT</h1>
            <div className="flex items-center gap-4">
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
              >
                <Download className="w-4 h-4" />
                Export Board
              </button>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 px-4 py-2 bg-navy-800 text-white rounded-lg hover:bg-navy-700 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-200 p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <Filter className="w-5 h-5 text-navy-600" />
            <h2 className="text-lg font-semibold text-navy-900">Search & Filter Athletes</h2>
          </div>

          {/* Search Bar */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-navy-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, high school, or city..."
                className="w-full pl-10 pr-4 py-3 border border-navy-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Filter Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-navy-700 mb-1">Event</label>
              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value as EventCategory | '')}
                className="w-full px-3 py-2 border border-navy-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">All Events</option>
                <option value="sprints">Sprints</option>
                <option value="middle_distance">Middle Distance</option>
                <option value="long_distance">Long Distance</option>
                <option value="hurdles">Hurdles</option>
                <option value="jumps">Jumps</option>
                <option value="throws">Throws</option>
                <option value="multi">Multi</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-navy-700 mb-1">Grad Year</label>
              <select
                value={gradYearFilter}
                onChange={(e) => setGradYearFilter(e.target.value)}
                className="w-full px-3 py-2 border border-navy-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">All Years</option>
                {uniqueGradYears.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-navy-700 mb-1">State</label>
              <select
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                className="w-full px-3 py-2 border border-navy-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">All States</option>
                {uniqueStates.map(state => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-navy-700 mb-1">Min GPA</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="4.0"
                value={minGPAFilter}
                onChange={(e) => setMinGPAFilter(e.target.value)}
                placeholder="0.0"
                className="w-full px-3 py-2 border border-navy-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-navy-700 mb-1">Division</label>
              <select
                value={divisionFilter}
                onChange={(e) => setDivisionFilter(e.target.value as DivisionType | '')}
                className="w-full px-3 py-2 border border-navy-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">All Divisions</option>
                <option value="D1">D1</option>
                <option value="D2">D2</option>
                <option value="D3">D3</option>
                <option value="NAIA">NAIA</option>
                <option value="JUCO">JUCO</option>
              </select>
            </div>
          </div>

          {/* Results Count */}
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-navy-600">
              {filteredAthletes.length} athlete{filteredAthletes.length !== 1 ? 's' : ''} found
            </span>
            <span className="text-navy-600 flex items-center gap-2">
              <Star className="w-4 h-4 text-orange-500" />
              {recruitingBoard.size} on recruiting board
            </span>
          </div>
        </div>

        {/* Athletes Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-navy-300 border-t-orange-500"></div>
            <p className="mt-4 text-navy-600">Loading athletes...</p>
          </div>
        ) : filteredAthletes.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-navy-200">
            <Users className="w-16 h-16 text-navy-300 mx-auto mb-4" />
            <p className="text-navy-600 text-lg">No athletes found matching your filters</p>
            <p className="text-navy-400 text-sm mt-2">Try adjusting your search criteria</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAthletes.map((athlete) => (
              <div
                key={athlete.id}
                className="bg-white rounded-xl border border-navy-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
              >
                <div className="p-6">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-navy-900">
                        {athlete.first_name} {athlete.last_name}
                      </h3>
                      <p className="text-sm text-navy-600">Class of {athlete.grad_year}</p>
                    </div>
                    <button
                      onClick={() => toggleRecruitingBoard(athlete.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        recruitingBoard.has(athlete.id)
                          ? 'bg-orange-100 text-orange-600'
                          : 'bg-navy-100 text-navy-400 hover:bg-navy-200'
                      }`}
                    >
                      <Star className={`w-5 h-5 ${recruitingBoard.has(athlete.id) ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* School & Location */}
                  <div className="mb-4 text-sm text-navy-600">
                    {athlete.high_school && <p>{athlete.high_school}</p>}
                    {athlete.city && athlete.state && (
                      <p>{athlete.city}, {athlete.state}</p>
                    )}
                  </div>

                  {/* Academics */}
                  <div className="mb-4 flex gap-3 text-sm">
                    {athlete.gpa && (
                      <span className="px-3 py-1 bg-navy-100 text-navy-700 rounded-full font-medium">
                        {athlete.gpa.toFixed(2)} GPA
                      </span>
                    )}
                    {athlete.sat_score && (
                      <span className="px-3 py-1 bg-navy-100 text-navy-700 rounded-full font-medium">
                        {athlete.sat_score} SAT
                      </span>
                    )}
                  </div>

                  {/* PRs */}
                  {athlete.prs.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-navy-700 mb-2">Personal Records</h4>
                      <div className="space-y-1">
                        {athlete.prs.slice(0, 3).map((pr) => (
                          <div key={pr.id} className="flex justify-between text-sm">
                            <span className="text-navy-600">{pr.event_name}</span>
                            <span className="font-semibold text-orange-600">{pr.performance}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Video Links */}
                  {athlete.video_links && athlete.video_links.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-navy-200">
                      <a
                        href={athlete.video_links[0]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-orange-600 hover:text-orange-700 font-medium"
                      >
                        View Video →
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* SCOUT Assistant */}
      <ScoutAssistant role="coach" userId={userId} />
    </div>
  )
}
