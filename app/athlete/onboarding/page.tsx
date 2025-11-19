'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { ChevronRight, ChevronLeft, Trophy, GraduationCap, Target, Check } from 'lucide-react'
import { DivisionType, SchoolSize, EventCategory } from '@/lib/types/database'

type OnboardingStep = 1 | 2 | 3 | 4

interface AthleteData {
  firstName: string
  lastName: string
  gradYear: number
  highSchool: string
  city: string
  state: string
  gpa: number | ''
  satScore: number | ''
  actScore: number | ''
}

interface PR {
  eventName: string
  eventCategory: EventCategory
  performance: string
  meetName: string
}

interface Preferences {
  divisions: DivisionType[]
  locations: string[]
  schoolSizes: SchoolSize[]
}

export default function AthleteOnboarding() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(1)
  const [loading, setLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  const [athleteData, setAthleteData] = useState<AthleteData>({
    firstName: '',
    lastName: '',
    gradYear: new Date().getFullYear() + 1,
    highSchool: '',
    city: '',
    state: '',
    gpa: '',
    satScore: '',
    actScore: '',
  })

  const [prs, setPrs] = useState<PR[]>([
    { eventName: '', eventCategory: 'sprints', performance: '', meetName: '' },
  ])

  const [preferences, setPreferences] = useState<Preferences>({
    divisions: [],
    locations: [],
    schoolSizes: [],
  })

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

    // Check if athlete profile already exists
    const { data: existingAthlete } = await supabase
      .from('athletes')
      .select('*')
      .eq('profile_id', session.user.id)
      .single()

    if (existingAthlete) {
      router.push('/athlete/matches')
    }
  }

  const addPR = () => {
    setPrs([...prs, { eventName: '', eventCategory: 'sprints', performance: '', meetName: '' }])
  }

  const removePR = (index: number) => {
    setPrs(prs.filter((_, i) => i !== index))
  }

  const updatePR = (index: number, field: keyof PR, value: string | EventCategory) => {
    const newPRs = [...prs]
    newPRs[index] = { ...newPRs[index], [field]: value }
    setPrs(newPRs)
  }

  const handleSubmit = async () => {
    if (!userId) return

    setLoading(true)
    try {
      // Create athlete profile
      const { data: athlete, error: athleteError } = await supabase
        .from('athletes')
        .insert([
          {
            profile_id: userId,
            first_name: athleteData.firstName,
            last_name: athleteData.lastName,
            grad_year: athleteData.gradYear,
            high_school: athleteData.highSchool,
            city: athleteData.city,
            state: athleteData.state,
            gpa: athleteData.gpa || null,
            sat_score: athleteData.satScore || null,
            act_score: athleteData.actScore || null,
            preferred_divisions: preferences.divisions,
            preferred_locations: preferences.locations,
            preferred_school_size: preferences.schoolSizes,
          },
        ])
        .select()
        .single()

      if (athleteError) throw athleteError

      // Insert PRs
      const validPRs = prs.filter(pr => pr.eventName && pr.performance)
      if (validPRs.length > 0) {
        const prInserts = validPRs.map(pr => ({
          athlete_id: athlete.id,
          event_name: pr.eventName,
          event_category: pr.eventCategory,
          performance: pr.performance,
          meet_name: pr.meetName || null,
          performance_numeric: parsePerformance(pr.performance, pr.eventCategory),
        }))

        const { error: prsError } = await supabase
          .from('athlete_prs')
          .insert(prInserts)

        if (prsError) throw prsError
      }

      router.push('/athlete/matches')
    } catch (error) {
      console.error('Error creating athlete profile:', error)
      alert('Error creating profile. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const parsePerformance = (performance: string, category: EventCategory): number => {
    // Simple conversion for sorting - more sophisticated logic would be needed for production
    const numericValue = parseFloat(performance.replace(/[^0-9.]/g, ''))
    return numericValue || 0
  }

  const canProceedStep = (step: OnboardingStep): boolean => {
    switch (step) {
      case 1:
        return !!(athleteData.firstName && athleteData.lastName && athleteData.gradYear)
      case 2:
        return prs.some(pr => pr.eventName && pr.performance)
      case 3:
        return preferences.divisions.length > 0
      case 4:
        return true
      default:
        return false
    }
  }

  const steps = [
    { number: 1, title: 'Basic Info', icon: GraduationCap },
    { number: 2, title: 'Personal Records', icon: Trophy },
    { number: 3, title: 'Preferences', icon: Target },
    { number: 4, title: 'Review', icon: Check },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-3">Welcome to SCOUT</h1>
          <p className="text-navy-300 text-lg">Let's build your recruiting profile</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-12">
          <div className="flex items-center justify-between max-w-2xl mx-auto">
            {steps.map((step, index) => {
              const Icon = step.icon
              const isActive = currentStep === step.number
              const isCompleted = currentStep > step.number

              return (
                <div key={step.number} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                        isCompleted
                          ? 'bg-orange-500'
                          : isActive
                          ? 'bg-orange-500'
                          : 'bg-navy-700'
                      }`}
                    >
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <span
                      className={`mt-2 text-sm font-medium ${
                        isActive ? 'text-orange-400' : isCompleted ? 'text-orange-400' : 'text-navy-400'
                      }`}
                    >
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`flex-1 h-1 mx-4 transition-colors ${
                        currentStep > step.number ? 'bg-orange-500' : 'bg-navy-700'
                      }`}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Content Card */}
        <div className="bg-navy-800/50 backdrop-blur-sm border border-navy-700 rounded-2xl p-8">
          {/* Step 1: Basic Info */}
          {currentStep === 1 && (
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">Tell us about yourself</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-2">
                    First Name *
                  </label>
                  <input
                    type="text"
                    value={athleteData.firstName}
                    onChange={(e) => setAthleteData({ ...athleteData, firstName: e.target.value })}
                    className="w-full px-4 py-3 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-2">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={athleteData.lastName}
                    onChange={(e) => setAthleteData({ ...athleteData, lastName: e.target.value })}
                    className="w-full px-4 py-3 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-2">
                    Graduation Year *
                  </label>
                  <input
                    type="number"
                    value={athleteData.gradYear}
                    onChange={(e) => setAthleteData({ ...athleteData, gradYear: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-2">
                    High School
                  </label>
                  <input
                    type="text"
                    value={athleteData.highSchool}
                    onChange={(e) => setAthleteData({ ...athleteData, highSchool: e.target.value })}
                    className="w-full px-4 py-3 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-2">City</label>
                  <input
                    type="text"
                    value={athleteData.city}
                    onChange={(e) => setAthleteData({ ...athleteData, city: e.target.value })}
                    className="w-full px-4 py-3 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-2">State</label>
                  <input
                    type="text"
                    value={athleteData.state}
                    onChange={(e) => setAthleteData({ ...athleteData, state: e.target.value })}
                    className="w-full px-4 py-3 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-2">GPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4.0"
                    value={athleteData.gpa}
                    onChange={(e) => setAthleteData({ ...athleteData, gpa: e.target.value ? parseFloat(e.target.value) : '' })}
                    className="w-full px-4 py-3 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-2">SAT Score</label>
                  <input
                    type="number"
                    value={athleteData.satScore}
                    onChange={(e) => setAthleteData({ ...athleteData, satScore: e.target.value ? parseInt(e.target.value) : '' })}
                    className="w-full px-4 py-3 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-2">ACT Score</label>
                  <input
                    type="number"
                    value={athleteData.actScore}
                    onChange={(e) => setAthleteData({ ...athleteData, actScore: e.target.value ? parseInt(e.target.value) : '' })}
                    className="w-full px-4 py-3 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Personal Records */}
          {currentStep === 2 && (
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">Your Personal Records</h2>
              <p className="text-navy-300 mb-6">Add your best performances to showcase your abilities</p>

              <div className="space-y-4">
                {prs.map((pr, index) => (
                  <div key={index} className="bg-navy-900/30 border border-navy-700 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-navy-300 mb-2">
                          Event Category
                        </label>
                        <select
                          value={pr.eventCategory}
                          onChange={(e) => updatePR(index, 'eventCategory', e.target.value as EventCategory)}
                          className="w-full px-3 py-2 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                        >
                          <option value="sprints">Sprints</option>
                          <option value="middle_distance">Middle Distance</option>
                          <option value="long_distance">Long Distance</option>
                          <option value="hurdles">Hurdles</option>
                          <option value="jumps">Jumps</option>
                          <option value="throws">Throws</option>
                          <option value="multi">Multi-Events</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-navy-300 mb-2">
                          Event Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., 100m, 800m, High Jump"
                          value={pr.eventName}
                          onChange={(e) => updatePR(index, 'eventName', e.target.value)}
                          className="w-full px-3 py-2 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-navy-300 mb-2">
                          Performance
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., 10.85, 6'2&quot;, 45'3&quot;"
                          value={pr.performance}
                          onChange={(e) => updatePR(index, 'performance', e.target.value)}
                          className="w-full px-3 py-2 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-navy-300 mb-2">
                          Meet Name
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Optional"
                            value={pr.meetName}
                            onChange={(e) => updatePR(index, 'meetName', e.target.value)}
                            className="flex-1 px-3 py-2 bg-navy-900/50 border border-navy-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                          />
                          {prs.length > 1 && (
                            <button
                              onClick={() => removePR(index)}
                              className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={addPR}
                className="mt-4 px-4 py-2 bg-navy-700 text-white rounded-lg hover:bg-navy-600 transition-colors"
              >
                + Add Another PR
              </button>
            </div>
          )}

          {/* Step 3: Preferences */}
          {currentStep === 3 && (
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">Your Preferences</h2>
              <p className="text-navy-300 mb-6">Help us find programs that match what you're looking for</p>

              <div className="space-y-6">
                {/* Division Preferences */}
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-3">
                    Preferred Divisions *
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {(['D1', 'D2', 'D3', 'NAIA', 'JUCO'] as DivisionType[]).map((div) => (
                      <button
                        key={div}
                        onClick={() => {
                          if (preferences.divisions.includes(div)) {
                            setPreferences({
                              ...preferences,
                              divisions: preferences.divisions.filter(d => d !== div),
                            })
                          } else {
                            setPreferences({
                              ...preferences,
                              divisions: [...preferences.divisions, div],
                            })
                          }
                        }}
                        className={`px-4 py-3 rounded-lg font-semibold transition-colors ${
                          preferences.divisions.includes(div)
                            ? 'bg-orange-500 text-white'
                            : 'bg-navy-900/50 border border-navy-700 text-navy-300 hover:border-orange-500'
                        }`}
                      >
                        {div}
                      </button>
                    ))}
                  </div>
                </div>

                {/* School Size Preferences */}
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-3">
                    Preferred School Size
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(['small', 'medium', 'large'] as SchoolSize[]).map((size) => (
                      <button
                        key={size}
                        onClick={() => {
                          if (preferences.schoolSizes.includes(size)) {
                            setPreferences({
                              ...preferences,
                              schoolSizes: preferences.schoolSizes.filter(s => s !== size),
                            })
                          } else {
                            setPreferences({
                              ...preferences,
                              schoolSizes: [...preferences.schoolSizes, size],
                            })
                          }
                        }}
                        className={`px-4 py-3 rounded-lg font-semibold transition-colors capitalize ${
                          preferences.schoolSizes.includes(size)
                            ? 'bg-orange-500 text-white'
                            : 'bg-navy-900/50 border border-navy-700 text-navy-300 hover:border-orange-500'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Location Preferences */}
                <div>
                  <label className="block text-sm font-medium text-navy-300 mb-3">
                    Preferred Regions (Optional)
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {['Northeast', 'Southeast', 'Midwest', 'Southwest', 'West Coast', 'Northwest'].map((region) => (
                      <button
                        key={region}
                        onClick={() => {
                          if (preferences.locations.includes(region)) {
                            setPreferences({
                              ...preferences,
                              locations: preferences.locations.filter(l => l !== region),
                            })
                          } else {
                            setPreferences({
                              ...preferences,
                              locations: [...preferences.locations, region],
                            })
                          }
                        }}
                        className={`px-4 py-3 rounded-lg font-semibold transition-colors ${
                          preferences.locations.includes(region)
                            ? 'bg-orange-500 text-white'
                            : 'bg-navy-900/50 border border-navy-700 text-navy-300 hover:border-orange-500'
                        }`}
                      >
                        {region}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Review */}
          {currentStep === 4 && (
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">Review Your Profile</h2>

              <div className="space-y-6">
                {/* Basic Info */}
                <div className="bg-navy-900/30 border border-navy-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Basic Information</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-navy-400">Name:</span>
                      <span className="text-white ml-2">{athleteData.firstName} {athleteData.lastName}</span>
                    </div>
                    <div>
                      <span className="text-navy-400">Class:</span>
                      <span className="text-white ml-2">{athleteData.gradYear}</span>
                    </div>
                    {athleteData.highSchool && (
                      <div>
                        <span className="text-navy-400">School:</span>
                        <span className="text-white ml-2">{athleteData.highSchool}</span>
                      </div>
                    )}
                    {athleteData.gpa && (
                      <div>
                        <span className="text-navy-400">GPA:</span>
                        <span className="text-white ml-2">{athleteData.gpa}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* PRs */}
                <div className="bg-navy-900/30 border border-navy-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Personal Records</h3>
                  <div className="space-y-2">
                    {prs.filter(pr => pr.eventName && pr.performance).map((pr, index) => (
                      <div key={index} className="flex justify-between text-sm">
                        <span className="text-navy-300">{pr.eventName}</span>
                        <span className="text-orange-400 font-semibold">{pr.performance}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Preferences */}
                <div className="bg-navy-900/30 border border-navy-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Preferences</h3>
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="text-navy-400">Divisions:</span>
                      <div className="mt-2 flex gap-2">
                        {preferences.divisions.map(div => (
                          <span key={div} className="px-3 py-1 bg-orange-500/20 text-orange-400 rounded-full">
                            {div}
                          </span>
                        ))}
                      </div>
                    </div>
                    {preferences.schoolSizes.length > 0 && (
                      <div>
                        <span className="text-navy-400">School Size:</span>
                        <div className="mt-2 flex gap-2">
                          {preferences.schoolSizes.map(size => (
                            <span key={size} className="px-3 py-1 bg-navy-700 text-navy-300 rounded-full capitalize">
                              {size}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8 pt-6 border-t border-navy-700">
            <button
              onClick={() => setCurrentStep(Math.max(1, currentStep - 1) as OnboardingStep)}
              disabled={currentStep === 1}
              className="flex items-center gap-2 px-6 py-3 bg-navy-700 text-white rounded-lg hover:bg-navy-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-5 h-5" />
              Back
            </button>

            {currentStep < 4 ? (
              <button
                onClick={() => setCurrentStep(Math.min(4, currentStep + 1) as OnboardingStep)}
                disabled={!canProceedStep(currentStep)}
                className="flex items-center gap-2 px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating Profile...' : 'Find Matches'}
                <Check className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
