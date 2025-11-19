# SCOUT - Track & Field Recruiting Platform

SCOUT is a modern web application that connects high school track and field athletes with college programs. Built with Next.js, TypeScript, Tailwind CSS, and Supabase.

## Features

### Coach Interface
- **Advanced Search & Filtering**: Search athletes by event type, performance times, grad year, location, and GPA
- **Athlete Profile Cards**: View comprehensive athlete profiles with PRs, academics, and video links
- **Recruiting Board**: Save athletes to your recruiting board for easy tracking
- **CSV Export**: Export your recruiting list with athlete details and performances
- **AI SCOUT Assistant**: Chat with an AI recruiting coordinator that can:
  - Answer natural language queries ("Show me 400m runners under 50 seconds in the Midwest")
  - Provide data-driven athlete recommendations with reasoning
  - Give strategic recruiting advice and timeline guidance
  - Compare athletes side-by-side
  - Offer division-specific recruiting best practices

### Athlete Interface
- **Multi-Step Onboarding**: Easy-to-use flow to input PRs, academics, and preferences
- **Smart Matching**: Algorithm-based program matching with 0-100 fit scores
- **Program Discovery**: Browse programs with detailed information and match reasoning
- **Contact Templates**: Generate personalized email templates for reaching out to coaches
- **Save Programs**: Keep track of programs you're interested in
- **AI SCOUT Assistant**: Chat with an AI recruiting advisor that can:
  - Ask discovery questions to understand your priorities
  - Recommend programs based on your profile and preferences
  - Generate personalized outreach emails to coaches
  - Provide timeline guidance based on your graduation year
  - Offer confidence-building advice and realistic assessments

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth (Email + Google OAuth)
- **AI**: Anthropic Claude API (Claude 3.5 Sonnet)
- **Icons**: Lucide React
- **Font**: Inter (Google Fonts)

## Design System

### Color Palette
- **Primary Navy**: #0A1F44 - Professional, trustworthy foundation
- **Accent Orange**: #FF6B35 - Energy, action, call-to-actions
- **Data Highlight Cyan**: #00D9FF - Performance metrics, key data points
- **Success Green**: #00C48C - Achievements, positive indicators
- **Background**: #F8FAFB - Clean, professional workspace

### Components
- **Dashboard Cards**: Hover states with subtle shadows and cyan accents
- **Progress Indicators**: Color-coded match scores (green = excellent, cyan = strong, orange = good)
- **Profile Cards**: Image placeholders, stat layouts, micro-interactions
- **Modal Overlays**: Smooth animations, detailed athlete/program views
- **Tabbed Navigation**: Clean switching between board/search/messages
- **CTA Buttons**: Scale animations, gradient shadows on hover
- **Chat Interface**: Bubble design with role-specific colors

### Typography
- **Font**: Inter (all weights)
- **Headings**: Bold, tight tracking for impact
- **Body**: Regular weight, comfortable reading

### Aesthetic
- Professional, athletic, future-forward
- Nike meets LinkedIn - confident but not corporate
- Data-driven with human touch
- **Fully Responsive**: Mobile, tablet, desktop optimized

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- A Supabase account and project
- An Anthropic API key (for AI Assistant features)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd SCOUT
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
ANTHROPIC_API_KEY=your_anthropic_api_key
```

Get your Anthropic API key from: https://console.anthropic.com/

4. Set up the Supabase database:
   - Go to your Supabase project dashboard
   - Navigate to the SQL Editor
   - Copy and paste the contents of `supabase/schema.sql`
   - Run the SQL to create all tables, indexes, and RLS policies

5. (Optional) Seed sample program data:
   - Navigate to the SQL Editor in Supabase
   - Run the contents of `supabase/seed.sql` to add sample programs

6. Configure Google OAuth (optional):
   - In Supabase Dashboard: Authentication > Providers > Google
   - Enable Google provider
   - Add your Google Client ID and Secret
   - Add authorized redirect URI: `https://your-project.supabase.co/auth/v1/callback`

### Running the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## Database Schema

### Core Tables

- **profiles**: User profiles (extends Supabase auth.users)
- **athletes**: Athlete-specific data and preferences
- **athlete_prs**: Personal records for athletes
- **coaches**: Coach profiles and school information
- **programs**: College track & field program details
- **recruiting_boards**: Coaches saving athletes for recruitment
- **saved_programs**: Athletes saving programs they're interested in

### Security

Row Level Security (RLS) is enabled on all tables with policies that ensure:
- Athletes can only view/edit their own data
- Coaches can view all athletes but only edit their own profile
- Both roles can view all programs
- Recruiting boards and saved programs are private to each user

## Project Structure

```
SCOUT/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts      # AI assistant API endpoint
│   ├── auth/                 # Authentication pages
│   ├── coach/
│   │   └── dashboard/        # Coach dashboard with search/filters
│   ├── athlete/
│   │   ├── onboarding/       # Multi-step athlete onboarding
│   │   └── matches/          # Program matches with scoring
│   ├── layout.tsx            # Root layout with Inter font
│   ├── page.tsx              # Homepage with role selection
│   └── globals.css           # Global styles
├── components/
│   └── ScoutAssistant.tsx    # AI chat component
├── lib/
│   ├── supabase/
│   │   └── client.ts         # Supabase client configuration
│   ├── types/
│   │   └── database.ts       # TypeScript type definitions
│   └── utils/
│       ├── matchAlgorithm.ts # Program matching logic
│       ├── assistantQueries.ts # AI database queries
│       └── cn.ts             # Utility functions
├── supabase/
│   ├── schema.sql            # Database schema
│   └── seed.sql              # Sample data
└── tailwind.config.ts        # Tailwind configuration with custom colors
```

## Key Features Implementation

### AI SCOUT Assistant

Powered by Anthropic's Claude 3.5 Sonnet, the SCOUT Assistant provides intelligent, context-aware guidance for both coaches and athletes.

**For Coaches:**
- Natural language athlete search ("Show me 400m runners under 50 seconds in the Midwest")
- Queries the database in real-time based on conversation
- Provides recruiting strategy advice tailored to division and timeline
- Offers data-driven insights with clear reasoning
- Tone: Direct, experienced, partnership-focused

**For Athletes:**
- Discovery-based conversations to understand priorities
- Timeline guidance personalized to graduation year
- Program recommendations based on profile and preferences
- Email template generation for coach outreach
- Confidence-building with realistic assessments
- Tone: Encouraging, knowledgeable, personal

**Technical Implementation:**
- API route at `/api/chat/route.ts` handles all assistant requests
- Parses natural language queries to extract search parameters
- Dynamically queries Supabase database based on user intent
- Injects query results into Claude's context for informed responses
- Role-specific system prompts ensure appropriate tone and capabilities

### Match Algorithm

The program matching algorithm (`lib/utils/matchAlgorithm.ts`) calculates fit scores based on:
- **Division Match (40 points)**: Preferred division alignment
- **Location Match (20 points)**: Geographic preferences
- **School Size Match (15 points)**: Campus size preferences
- **Performance Match (25 points)**: Competitive level based on PRs

Scores range from 0-100 with labels:
- 85-100: Excellent Match
- 70-84: Strong Match
- 55-69: Good Match
- 40-54: Possible Match
- 0-39: Limited Match

### Contact Template Generator

Athletes can generate personalized email templates that include:
- Subject line with grad year and event
- Personal introduction with location
- Athletic performances (top 4 PRs)
- Academic credentials (GPA, test scores)
- Program-specific messaging
- Professional closing

## Deployment

This app can be deployed to Vercel:

1. Push your code to GitHub
2. Import the repository in Vercel
3. Add environment variables (Supabase URL and anon key)
4. Deploy!

## Future Enhancements

- Video upload and hosting integration
- Advanced analytics for coaches
- Messaging system between coaches and athletes
- Event-specific recruiting standards comparison
- Mobile app (React Native)
- Notification system for new matches
- Calendar integration for official visits

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.
