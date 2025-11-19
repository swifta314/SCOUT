import { AthleteWithPRs, Program } from '@/lib/types/database'

interface MatchResult {
  program: Program
  matchScore: number
  matchReasons: string[]
}

export function calculateProgramMatches(
  athlete: AthleteWithPRs,
  programs: Program[]
): MatchResult[] {
  return programs.map(program => {
    let score = 0
    const reasons: string[] = []

    // Division match (40 points)
    if (athlete.preferred_divisions?.includes(program.division)) {
      score += 40
      reasons.push(`Matches your preferred ${program.division} division`)
    } else {
      score += 10 // Partial credit for having a division
    }

    // Location match (20 points)
    if (athlete.preferred_locations && athlete.preferred_locations.length > 0) {
      const programRegion = getRegionFromState(program.state)
      if (programRegion && athlete.preferred_locations.includes(programRegion)) {
        score += 20
        reasons.push(`Located in your preferred ${programRegion} region`)
      }
    } else {
      score += 10 // Neutral if no location preference
    }

    // School size match (15 points)
    if (athlete.preferred_school_size && program.school_size) {
      if (athlete.preferred_school_size.includes(program.school_size)) {
        score += 15
        reasons.push(`Matches your preferred ${program.school_size} school size`)
      }
    } else {
      score += 7 // Partial credit if no preference
    }

    // Performance competitiveness (25 points)
    const performanceMatch = calculatePerformanceMatch(athlete, program)
    score += performanceMatch.score
    if (performanceMatch.reason) {
      reasons.push(performanceMatch.reason)
    }

    // Ensure score is between 0-100
    score = Math.min(100, Math.max(0, score))

    return {
      program,
      matchScore: Math.round(score),
      matchReasons: reasons,
    }
  })
  .sort((a, b) => b.matchScore - a.matchScore) // Sort by match score descending
}

function getRegionFromState(state?: string): string | null {
  if (!state) return null

  const regionMap: Record<string, string> = {
    // Northeast
    'ME': 'Northeast', 'NH': 'Northeast', 'VT': 'Northeast', 'MA': 'Northeast',
    'RI': 'Northeast', 'CT': 'Northeast', 'NY': 'Northeast', 'NJ': 'Northeast',
    'PA': 'Northeast',
    // Southeast
    'MD': 'Southeast', 'DE': 'Southeast', 'VA': 'Southeast', 'WV': 'Southeast',
    'KY': 'Southeast', 'NC': 'Southeast', 'SC': 'Southeast', 'TN': 'Southeast',
    'GA': 'Southeast', 'FL': 'Southeast', 'AL': 'Southeast', 'MS': 'Southeast',
    'LA': 'Southeast', 'AR': 'Southeast',
    // Midwest
    'OH': 'Midwest', 'MI': 'Midwest', 'IN': 'Midwest', 'IL': 'Midwest',
    'WI': 'Midwest', 'MN': 'Midwest', 'IA': 'Midwest', 'MO': 'Midwest',
    'ND': 'Midwest', 'SD': 'Midwest', 'NE': 'Midwest', 'KS': 'Midwest',
    // Southwest
    'OK': 'Southwest', 'TX': 'Southwest', 'NM': 'Southwest', 'AZ': 'Southwest',
    // West Coast
    'CA': 'West Coast', 'OR': 'West Coast',
    // Northwest
    'WA': 'Northwest', 'ID': 'Northwest', 'MT': 'Northwest', 'WY': 'Northwest',
    'UT': 'Northwest', 'CO': 'Northwest', 'NV': 'Northwest',
  }

  return regionMap[state.toUpperCase()] || null
}

function calculatePerformanceMatch(
  athlete: AthleteWithPRs,
  program: Program
): { score: number; reason?: string } {
  // This is a simplified version - in production, you'd compare actual PRs
  // against program recruiting standards stored in program.recruiting_standards

  if (!athlete.prs || athlete.prs.length === 0) {
    return { score: 10 }
  }

  // Check if program has recruiting standards
  if (program.recruiting_standards) {
    // In a real implementation, compare athlete PRs to program standards
    // For now, give good scores to competitive athletes
    const athleteHasCompetitiveTimes = athlete.prs.length >= 2
    if (athleteHasCompetitiveTimes) {
      return {
        score: 25,
        reason: "You're competitive at this level based on your PRs",
      }
    }
  }

  // Default scoring based on having PRs
  if (athlete.prs.length >= 3) {
    return {
      score: 20,
      reason: "Your event profile aligns with this program",
    }
  } else if (athlete.prs.length >= 1) {
    return { score: 15 }
  }

  return { score: 10 }
}

export function getMatchScoreLabel(score: number): {
  label: string
  color: string
  description: string
} {
  if (score >= 85) {
    return {
      label: 'Excellent Match',
      color: 'green',
      description: 'This program aligns exceptionally well with your profile',
    }
  } else if (score >= 70) {
    return {
      label: 'Strong Match',
      color: 'blue',
      description: 'This program is a great fit for you',
    }
  } else if (score >= 55) {
    return {
      label: 'Good Match',
      color: 'orange',
      description: 'This program could be a solid option',
    }
  } else if (score >= 40) {
    return {
      label: 'Possible Match',
      color: 'yellow',
      description: 'This program has some alignment with your goals',
    }
  } else {
    return {
      label: 'Limited Match',
      color: 'gray',
      description: 'This program may not be the best fit',
    }
  }
}
