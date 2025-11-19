export type UserRole = 'athlete' | 'coach'
export type DivisionType = 'D1' | 'D2' | 'D3' | 'NAIA' | 'JUCO'
export type EventCategory = 'sprints' | 'middle_distance' | 'long_distance' | 'hurdles' | 'jumps' | 'throws' | 'multi'
export type SchoolSize = 'small' | 'medium' | 'large'

export interface Profile {
  id: string
  role: UserRole
  email: string
  created_at: string
  updated_at: string
}

export interface Athlete {
  id: string
  profile_id: string
  first_name: string
  last_name: string
  grad_year: number
  high_school?: string
  city?: string
  state?: string
  gpa?: number
  sat_score?: number
  act_score?: number
  preferred_divisions?: DivisionType[]
  preferred_locations?: string[]
  preferred_school_size?: SchoolSize[]
  video_links?: string[]
  bio?: string
  created_at: string
  updated_at: string
}

export interface AthletePR {
  id: string
  athlete_id: string
  event_name: string
  event_category: EventCategory
  performance: string
  performance_numeric?: number
  meet_name?: string
  meet_date?: string
  verified: boolean
  created_at: string
  updated_at: string
}

export interface Coach {
  id: string
  profile_id: string
  first_name: string
  last_name: string
  school_name: string
  division: DivisionType
  city?: string
  state?: string
  phone?: string
  created_at: string
  updated_at: string
}

export interface Program {
  id: string
  school_name: string
  division: DivisionType
  head_coach_name?: string
  assistant_coaches?: string[]
  city?: string
  state?: string
  school_size?: SchoolSize
  team_culture?: string
  facilities_description?: string
  website_url?: string
  recruiting_standards?: Record<string, any>
  created_at: string
  updated_at: string
}

export interface RecruitingBoard {
  id: string
  coach_id: string
  athlete_id: string
  notes?: string
  priority: number
  status: 'watching' | 'contacted' | 'offered' | 'committed'
  created_at: string
  updated_at: string
}

export interface SavedProgram {
  id: string
  athlete_id: string
  program_id: string
  notes?: string
  match_score?: number
  created_at: string
  updated_at: string
}

// Extended types with joined data
export interface AthleteWithPRs extends Athlete {
  prs: AthletePR[]
}

export interface ProgramWithMatch extends Program {
  match_score: number
  saved: boolean
}
