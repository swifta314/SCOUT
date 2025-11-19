import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const role = requestUrl.searchParams.get('role') || 'athlete'

  if (code) {
    const supabase = createRouteHandlerClient({ cookies })
    await supabase.auth.exchangeCodeForSession(code)

    // Get the user
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      // Check if profile exists
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      // Create profile if it doesn't exist
      if (!existingProfile) {
        await supabase
          .from('profiles')
          .insert([
            {
              id: user.id,
              email: user.email!,
              role: role,
            },
          ])
      }
    }
  }

  // Redirect to appropriate dashboard
  if (role === 'coach') {
    return NextResponse.redirect(new URL('/coach/dashboard', request.url))
  } else {
    return NextResponse.redirect(new URL('/athlete/onboarding', request.url))
  }
}
