import { createSupabaseClient } from '@/lib/supabase/client'
import { AthleteWithPRs, Program, EventCategory } from '@/lib/types/database'

// Parse natural language queries for athletes
export async function searchAthletes(params: {
  event?: string
  maxTime?: number
  minTime?: number
  gradYear?: number
  state?: string
  region?: string
  minGPA?: number
  limit?: number
}): Promise<AthleteWithPRs[]> {
  const supabase = createSupabaseClient()

  // Start with base query
  let query = supabase
    .from('athletes')
    .select(`
      *,
      prs:athlete_prs(*)
    `)

  // Apply filters
  if (params.gradYear) {
    query = query.eq('grad_year', params.gradYear)
  }

  if (params.state) {
    query = query.eq('state', params.state)
  }

  if (params.minGPA) {
    query = query.gte('gpa', params.minGPA)
  }

  // Limit results
  query = query.limit(params.limit || 50)

  const { data: athletes, error } = await query

  if (error) {
    console.error('Error fetching athletes:', error)
    return []
  }

  if (!athletes) return []

  // Filter by event and times if specified
  let results = athletes.filter(athlete => {
    if (!athlete.prs || athlete.prs.length === 0) return false

    // If event is specified, check if athlete has that event
    if (params.event) {
      const hasEvent = athlete.prs.some((pr: any) =>
        pr.event_name.toLowerCase().includes(params.event!.toLowerCase())
      )
      if (!hasEvent) return false

      // If time constraints are specified, check them
      if (params.maxTime !== undefined || params.minTime !== undefined) {
        const relevantPRs = athlete.prs.filter((pr: any) =>
          pr.event_name.toLowerCase().includes(params.event!.toLowerCase())
        )

        const meetsTimeRequirement = relevantPRs.some((pr: any) => {
          const time = pr.performance_numeric
          if (!time) return false

          if (params.maxTime !== undefined && time > params.maxTime) return false
          if (params.minTime !== undefined && time < params.minTime) return false

          return true
        })

        if (!meetsTimeRequirement) return false
      }
    }

    return true
  })

  // Sort by best performance
  results.sort((a, b) => {
    const aBest = Math.min(...a.prs.map((pr: any) => pr.performance_numeric || Infinity))
    const bBest = Math.min(...b.prs.map((pr: any) => pr.performance_numeric || Infinity))
    return aBest - bBest
  })

  return results
}

// Get program recommendations for an athlete
export async function getRecommendedPrograms(
  athleteId: string,
  preferences?: {
    divisions?: string[]
    locations?: string[]
    schoolSizes?: string[]
  }
): Promise<Program[]> {
  const supabase = createSupabaseClient()

  let query = supabase.from('programs').select('*')

  // Apply division filter if specified
  if (preferences?.divisions && preferences.divisions.length > 0) {
    query = query.in('division', preferences.divisions)
  }

  // Apply school size filter if specified
  if (preferences?.schoolSizes && preferences.schoolSizes.length > 0) {
    query = query.in('school_size', preferences.schoolSizes)
  }

  const { data: programs, error } = await query

  if (error) {
    console.error('Error fetching programs:', error)
    return []
  }

  return programs || []
}

// Compare multiple athletes side by side
export async function compareAthletes(athleteIds: string[]): Promise<{
  athletes: AthleteWithPRs[]
  comparison: string
}> {
  const supabase = createSupabaseClient()

  const { data: athletes } = await supabase
    .from('athletes')
    .select(`
      *,
      prs:athlete_prs(*)
    `)
    .in('id', athleteIds)

  if (!athletes || athletes.length === 0) {
    return {
      athletes: [],
      comparison: 'No athletes found for comparison.',
    }
  }

  // Build comparison summary
  let comparison = `Comparing ${athletes.length} athletes:\n\n`

  athletes.forEach((athlete: any, index: number) => {
    comparison += `${index + 1}. ${athlete.first_name} ${athlete.last_name} (Class of ${athlete.grad_year})\n`
    comparison += `   School: ${athlete.high_school || 'N/A'}\n`
    comparison += `   GPA: ${athlete.gpa || 'N/A'}\n`

    if (athlete.prs && athlete.prs.length > 0) {
      comparison += `   Top PRs:\n`
      athlete.prs.slice(0, 3).forEach((pr: any) => {
        comparison += `   - ${pr.event_name}: ${pr.performance}\n`
      })
    }
    comparison += '\n'
  })

  return {
    athletes: athletes as AthleteWithPRs[],
    comparison,
  }
}

// Generate recruiting strategy advice
export function getRecruitingStrategy(context: {
  division?: string
  position?: string
  timeline?: string
}): string {
  const strategies = {
    timeline: {
      junior: `For juniors, focus on building your recruiting board now. Reach out to athletes during their spring season, attend key meets, and establish relationships early. This is when they're most receptive to interest.`,
      senior: `For seniors, you're in evaluation mode. Most will have made decisions, but keep an eye on uncommitted talent and potential transfers. Late bloomers can be great finds.`,
      sophomore: `It's early, but identify talent now. Watch their progression, note standout performances at major meets, and keep a running list. Don't recruit heavily yet, but gather intelligence.`,
    },
    division: {
      D1: `D1 recruiting is highly competitive. Focus on multi-year relationship building, campus visits, and showcasing your program's strengths. Academic support and post-collegiate opportunities matter.`,
      D2: `D2 offers a great balance. Emphasize the competitive environment with a focus on holistic development. Scholarship flexibility and smaller roster sizes can be selling points.`,
      D3: `D3 recruiting emphasizes academics and fit. Highlight your school's academic programs, team culture, and development opportunities. Financial aid packages are key since there are no athletic scholarships.`,
      NAIA: `NAIA offers flexibility in recruiting rules and scholarship division. Build personal relationships, emphasize your program's family atmosphere, and show how you develop athletes.`,
    },
  }

  let advice = '## Recruiting Strategy Insights\n\n'

  if (context.division && strategies.division[context.division as keyof typeof strategies.division]) {
    advice += strategies.division[context.division as keyof typeof strategies.division] + '\n\n'
  }

  if (context.timeline && strategies.timeline[context.timeline as keyof typeof strategies.timeline]) {
    advice += strategies.timeline[context.timeline as keyof typeof strategies.timeline] + '\n\n'
  }

  advice += `### Best Practices:\n`
  advice += `- Be authentic in your communication\n`
  advice += `- Show how athletes fit into your program's culture\n`
  advice += `- Follow up consistently but not excessively\n`
  advice += `- Highlight development success stories\n`
  advice += `- Be transparent about scholarship availability\n`

  return advice
}

// Generate recruiting timeline guidance for athletes
export function getAthleteTimeline(gradYear: number): string {
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1
  const gradeLevel = gradYear - currentYear

  let timeline = `## Your Recruiting Timeline (Class of ${gradYear})\n\n`

  if (gradeLevel <= 0) {
    timeline += `You're a senior or have graduated. If you haven't committed yet:\n\n`
    timeline += `- **NOW**: Reach out to coaches immediately if you haven't already\n`
    timeline += `- Contact programs with rolling admissions\n`
    timeline += `- Consider junior colleges or prep years if needed\n`
    timeline += `- Look for late roster spots or walk-on opportunities\n`
  } else if (gradeLevel === 1) {
    timeline += `You're a junior - prime recruiting time!\n\n`

    if (currentMonth >= 1 && currentMonth <= 3) {
      timeline += `**Winter/Spring (NOW)**:\n`
      timeline += `- Update your PRs after indoor season\n`
      timeline += `- Reach out to 10-15 target programs\n`
      timeline += `- Compete at major meets where college coaches attend\n`
      timeline += `- Schedule unofficial visits during spring break\n\n`
    } else if (currentMonth >= 4 && currentMonth <= 6) {
      timeline += `**Spring/Summer (NOW)**:\n`
      timeline += `- Perform well at conference and state championships\n`
      timeline += `- Follow up with coaches who've shown interest\n`
      timeline += `- Attend summer camps at target schools\n`
      timeline += `- Finalize your top 5-7 schools by summer's end\n\n`
    } else if (currentMonth >= 7 && currentMonth <= 9) {
      timeline += `**Summer/Fall (NOW)**:\n`
      timeline += `- Take unofficial visits to top choices\n`
      timeline += `- Have in-depth conversations with coaches\n`
      timeline += `- Prepare for official visits in the fall\n`
      timeline += `- Narrow down your final list\n\n`
    } else {
      timeline += `**Fall (NOW)**:\n`
      timeline += `- Take official visits (D1/D2 allowed)\n`
      timeline += `- Begin serious discussions about offers\n`
      timeline += `- Keep grades up for NCAA eligibility\n`
      timeline += `- Aim to make decision by early signing period\n\n`
    }

    timeline += `**Key Deadlines**:\n`
    timeline += `- Early Signing Period: November\n`
    timeline += `- Regular Signing Period: February-April\n`

  } else if (gradeLevel === 2) {
    timeline += `You're a sophomore - great time to start!\n\n`
    timeline += `**Right Now**:\n`
    timeline += `- Build your athletic and academic foundation\n`
    timeline += `- Create a list of 15-20 schools you're interested in\n`
    timeline += `- Compete well at key meets\n`
    timeline += `- Start email correspondence with coaches\n\n`

    timeline += `**This Year**:\n`
    timeline += `- Take the PSAT and start SAT/ACT prep\n`
    timeline += `- Attend camps at schools you're interested in\n`
    timeline += `- Follow college programs on social media\n`
    timeline += `- Update your PRs and highlight videos\n\n`

  } else {
    timeline += `You're a freshman or younger - you're ahead of the curve!\n\n`
    timeline += `**Focus Areas**:\n`
    timeline += `- Develop your athletic abilities\n`
    timeline += `- Maintain strong grades (GPA matters!)\n`
    timeline += `- Learn about different college divisions\n`
    timeline += `- Attend local meets and gain experience\n`
    timeline += `- Start thinking about what you want in a college\n\n`
  }

  return timeline
}
