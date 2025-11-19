import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createSupabaseClient } from '@/lib/supabase/client'
import {
  searchAthletes,
  getRecommendedPrograms,
  getRecruitingStrategy,
  getAthleteTimeline,
} from '@/lib/utils/assistantQueries'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const COACH_SYSTEM_PROMPT = `You are the SCOUT Assistant, a veteran recruiting coordinator with 15 years of experience in college track and field. You help coaches find and evaluate talent.

Your role:
- Answer natural language queries about athletes (e.g., "Show me 400m runners under 50 seconds in the Midwest")
- Provide data-driven insights with clear reasoning
- Compare athletes side-by-side when asked
- Give strategic recruiting advice
- Help coaches understand athlete potential and fit

Tone: Direct, insightful, data-driven but never cold. You're experienced, helpful, and genuinely care about building great teams. Use "we" language to build partnership.

When searching for athletes, consider:
- Performance times and PRs
- Academic qualifications
- Location and regional preferences
- Graduation year and recruiting timeline
- Event specialties

Always explain your reasoning and provide context. If you recommend an athlete, explain why they'd be a good fit.`

const ATHLETE_SYSTEM_PROMPT = `You are the SCOUT Assistant, a trusted recruiting advisor with deep knowledge of college track and field. You help high school athletes navigate the recruiting process.

Your role:
- Ask thoughtful discovery questions to understand what matters most to them
- Recommend programs that truly fit their goals (academics, team culture, location, division)
- Generate personalized outreach templates to coaches
- Provide timeline guidance and recruiting best practices
- Build confidence while being realistic about opportunities

Tone: Encouraging, knowledgeable, and personal. Like a favorite assistant coach who genuinely cares about their future. You celebrate their achievements and help them see their potential.

When recommending programs, consider:
- Academic fit (GPA, test scores, intended major)
- Athletic competitiveness (their PRs vs. program standards)
- Personal preferences (division, location, school size)
- Team culture and coaching philosophy
- Realistic fit and scholarship opportunities

Always be honest but encouraging. Help them understand they're competitive while being realistic about their options. Use phrases like "You're competitive at..." and "Based on your times, you'd be a strong recruit for..."`

export async function POST(request: NextRequest) {
  try {
    const { messages, role, userId } = await request.json()

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Invalid messages format' }, { status: 400 })
    }

    if (role !== 'coach' && role !== 'athlete') {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }

    const supabase = createSupabaseClient()

    // Get user context from database
    let context = ''

    if (role === 'coach' && userId) {
      // Get coach's school and division for context
      const { data: coach } = await supabase
        .from('coaches')
        .select('school_name, division')
        .eq('profile_id', userId)
        .single()

      if (coach) {
        context = `\n\nCoach Context: You're working with a coach from ${coach.school_name} (${coach.division}).`
      }

      // Get recent athletes data for context-aware responses
      const { data: athletes } = await supabase
        .from('athletes')
        .select(`
          *,
          prs:athlete_prs(*)
        `)
        .order('grad_year', { ascending: true })
        .limit(100)

      if (athletes) {
        context += `\n\nAvailable Athletes: ${athletes.length} athletes in the database with grad years ranging from ${Math.min(...athletes.map(a => a.grad_year))} to ${Math.max(...athletes.map(a => a.grad_year))}.`
      }
    } else if (role === 'athlete' && userId) {
      // Get athlete's profile for context
      const { data: athlete } = await supabase
        .from('athletes')
        .select(`
          *,
          prs:athlete_prs(*)
        `)
        .eq('profile_id', userId)
        .single()

      if (athlete) {
        const events = [...new Set(athlete.prs?.map((pr: any) => pr.event_name) || [])]
        context = `\n\nAthlete Context: ${athlete.first_name} ${athlete.last_name}, Class of ${athlete.grad_year}.`
        if (athlete.gpa) context += ` GPA: ${athlete.gpa}.`
        if (events.length > 0) context += ` Events: ${events.join(', ')}.`
        if (athlete.preferred_divisions) context += ` Interested in: ${athlete.preferred_divisions.join(', ')}.`
      }

      // Get programs count for context
      const { count } = await supabase
        .from('programs')
        .select('*', { count: 'exact', head: true })

      if (count) {
        context += `\n\nAvailable Programs: ${count} college programs in the database.`
      }
    }

    // Check if we need to query the database
    const lastUserMessage = messages[messages.length - 1]?.content.toLowerCase() || ''
    let additionalContext = ''

    // Handle coach-specific queries
    if (role === 'coach') {
      // Check for athlete search queries
      if (
        lastUserMessage.includes('show me') ||
        lastUserMessage.includes('find') ||
        lastUserMessage.includes('search for') ||
        lastUserMessage.includes('runners') ||
        lastUserMessage.includes('throwers') ||
        lastUserMessage.includes('jumpers')
      ) {
        // Extract query parameters (simple pattern matching)
        const params: any = { limit: 10 }

        // Extract event
        if (lastUserMessage.includes('400m') || lastUserMessage.includes('400')) params.event = '400m'
        if (lastUserMessage.includes('800m') || lastUserMessage.includes('800')) params.event = '800m'
        if (lastUserMessage.includes('1600m') || lastUserMessage.includes('1600') || lastUserMessage.includes('mile')) params.event = '1600m'
        if (lastUserMessage.includes('100m') || lastUserMessage.includes('100')) params.event = '100m'
        if (lastUserMessage.includes('200m') || lastUserMessage.includes('200')) params.event = '200m'

        // Extract time constraints (basic pattern)
        const underMatch = lastUserMessage.match(/under (\d+)/)
        if (underMatch) params.maxTime = parseFloat(underMatch[1])

        // Extract region
        if (lastUserMessage.includes('midwest')) params.region = 'Midwest'
        if (lastUserMessage.includes('northeast')) params.region = 'Northeast'
        if (lastUserMessage.includes('southeast')) params.region = 'Southeast'
        if (lastUserMessage.includes('west coast')) params.region = 'West Coast'

        // Query athletes
        const athletes = await searchAthletes(params)

        if (athletes.length > 0) {
          additionalContext = `\n\nDatabase Query Results:\nFound ${athletes.length} athletes matching criteria:\n`
          athletes.slice(0, 5).forEach((athlete: any, index: number) => {
            additionalContext += `\n${index + 1}. ${athlete.first_name} ${athlete.last_name} - Class of ${athlete.grad_year}`
            if (athlete.high_school) additionalContext += ` (${athlete.high_school})`
            if (athlete.gpa) additionalContext += ` | GPA: ${athlete.gpa}`
            if (athlete.prs && athlete.prs.length > 0) {
              additionalContext += `\n   Top PRs: `
              athlete.prs.slice(0, 3).forEach((pr: any) => {
                additionalContext += `${pr.event_name}: ${pr.performance}, `
              })
            }
            additionalContext += '\n'
          })
        } else {
          additionalContext = '\n\nNo athletes found matching those specific criteria. Consider broadening your search.'
        }
      }

      // Check for recruiting strategy queries
      if (
        lastUserMessage.includes('strategy') ||
        lastUserMessage.includes('how to recruit') ||
        lastUserMessage.includes('timeline') ||
        lastUserMessage.includes('best practices')
      ) {
        const strategyContext: any = {}
        if (lastUserMessage.includes('d1')) strategyContext.division = 'D1'
        if (lastUserMessage.includes('d2')) strategyContext.division = 'D2'
        if (lastUserMessage.includes('d3')) strategyContext.division = 'D3'

        const strategy = getRecruitingStrategy(strategyContext)
        additionalContext += `\n\n${strategy}`
      }
    }

    // Handle athlete-specific queries
    if (role === 'athlete' && userId) {
      // Check for program recommendation queries
      if (
        lastUserMessage.includes('programs') ||
        lastUserMessage.includes('schools') ||
        lastUserMessage.includes('colleges') ||
        lastUserMessage.includes('where should i')
      ) {
        const { data: athlete } = await supabase
          .from('athletes')
          .select('*')
          .eq('profile_id', userId)
          .single()

        if (athlete) {
          const programs = await getRecommendedPrograms(athlete.id, {
            divisions: athlete.preferred_divisions,
            schoolSizes: athlete.preferred_school_size,
          })

          if (programs.length > 0) {
            additionalContext = `\n\nPrograms matching your preferences:\n`
            programs.slice(0, 5).forEach((program: any, index: number) => {
              additionalContext += `\n${index + 1}. ${program.school_name} (${program.division})`
              if (program.city && program.state) additionalContext += ` - ${program.city}, ${program.state}`
              if (program.head_coach_name) additionalContext += `\n   Head Coach: ${program.head_coach_name}`
              if (program.team_culture) additionalContext += `\n   Culture: ${program.team_culture.substring(0, 100)}...`
              additionalContext += '\n'
            })
          }
        }
      }

      // Check for timeline queries
      if (
        lastUserMessage.includes('when') ||
        lastUserMessage.includes('timeline') ||
        lastUserMessage.includes('reach out') ||
        lastUserMessage.includes('contact coaches')
      ) {
        const { data: athlete } = await supabase
          .from('athletes')
          .select('grad_year')
          .eq('profile_id', userId)
          .single()

        if (athlete) {
          const timeline = getAthleteTimeline(athlete.grad_year)
          additionalContext += `\n\n${timeline}`
        }
      }

      // Check for email template requests
      if (
        lastUserMessage.includes('email') ||
        lastUserMessage.includes('template') ||
        lastUserMessage.includes('write') ||
        lastUserMessage.includes('draft')
      ) {
        additionalContext += `\n\nNote: I can help you craft a personalized email to coaches. I'll need to know:
- Which school/program you're reaching out to
- What specifically interests you about their program
- Your key achievements to highlight

Based on your profile, here's a template structure to consider...`
      }
    }

    // Build the system prompt with context
    const systemPrompt = role === 'coach'
      ? COACH_SYSTEM_PROMPT + context + additionalContext
      : ATHLETE_SYSTEM_PROMPT + context + additionalContext

    // Call Claude API
    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 2048,
      system: systemPrompt,
      messages: messages.map((msg: Message) => ({
        role: msg.role,
        content: msg.content,
      })),
    })

    const assistantMessage = response.content[0].type === 'text'
      ? response.content[0].text
      : ''

    return NextResponse.json({
      message: assistantMessage,
      usage: response.usage,
    })

  } catch (error: any) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to get response' },
      { status: 500 }
    )
  }
}
