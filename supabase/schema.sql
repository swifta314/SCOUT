-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE user_role AS ENUM ('athlete', 'coach');
CREATE TYPE division_type AS ENUM ('D1', 'D2', 'D3', 'NAIA', 'JUCO');
CREATE TYPE event_category AS ENUM ('sprints', 'middle_distance', 'long_distance', 'hurdles', 'jumps', 'throws', 'multi');
CREATE TYPE school_size AS ENUM ('small', 'medium', 'large');

-- Profiles table (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Athletes table
CREATE TABLE athletes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  grad_year INTEGER NOT NULL,
  high_school TEXT,
  city TEXT,
  state TEXT,
  gpa DECIMAL(3,2),
  sat_score INTEGER,
  act_score INTEGER,
  preferred_divisions division_type[],
  preferred_locations TEXT[],
  preferred_school_size school_size[],
  video_links TEXT[],
  bio TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Athlete PRs (Personal Records)
CREATE TABLE athlete_prs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  athlete_id UUID REFERENCES athletes(id) ON DELETE CASCADE,
  event_name TEXT NOT NULL,
  event_category event_category NOT NULL,
  performance TEXT NOT NULL, -- stored as string to handle various formats (times, distances, heights)
  performance_numeric DECIMAL(10,2), -- for sorting/filtering (converted to common unit)
  meet_name TEXT,
  meet_date DATE,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Coaches table
CREATE TABLE coaches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  school_name TEXT NOT NULL,
  division division_type NOT NULL,
  city TEXT,
  state TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Programs table
CREATE TABLE programs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_name TEXT NOT NULL,
  division division_type NOT NULL,
  head_coach_name TEXT,
  assistant_coaches TEXT[],
  city TEXT,
  state TEXT,
  school_size school_size,
  team_culture TEXT,
  facilities_description TEXT,
  website_url TEXT,
  recruiting_standards JSONB, -- stores event-specific standards
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Recruiting boards (coaches save athletes)
CREATE TABLE recruiting_boards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coach_id UUID REFERENCES coaches(id) ON DELETE CASCADE,
  athlete_id UUID REFERENCES athletes(id) ON DELETE CASCADE,
  notes TEXT,
  priority INTEGER DEFAULT 0,
  status TEXT DEFAULT 'watching', -- watching, contacted, offered, committed
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(coach_id, athlete_id)
);

-- Saved programs (athletes save programs)
CREATE TABLE saved_programs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  athlete_id UUID REFERENCES athletes(id) ON DELETE CASCADE,
  program_id UUID REFERENCES programs(id) ON DELETE CASCADE,
  notes TEXT,
  match_score INTEGER, -- 0-100
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(athlete_id, program_id)
);

-- Indexes for performance
CREATE INDEX idx_athletes_profile_id ON athletes(profile_id);
CREATE INDEX idx_athletes_grad_year ON athletes(grad_year);
CREATE INDEX idx_athletes_state ON athletes(state);
CREATE INDEX idx_athlete_prs_athlete_id ON athlete_prs(athlete_id);
CREATE INDEX idx_athlete_prs_event_category ON athlete_prs(event_category);
CREATE INDEX idx_athlete_prs_performance_numeric ON athlete_prs(performance_numeric);
CREATE INDEX idx_coaches_profile_id ON coaches(profile_id);
CREATE INDEX idx_programs_division ON programs(division);
CREATE INDEX idx_programs_state ON programs(state);
CREATE INDEX idx_recruiting_boards_coach_id ON recruiting_boards(coach_id);
CREATE INDEX idx_recruiting_boards_athlete_id ON recruiting_boards(athlete_id);
CREATE INDEX idx_saved_programs_athlete_id ON saved_programs(athlete_id);

-- Row Level Security (RLS) Policies

-- Profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Athletes
ALTER TABLE athletes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Athletes can view own data" ON athletes
  FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "Coaches can view all athletes" ON athletes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'coach'
    )
  );

CREATE POLICY "Athletes can update own data" ON athletes
  FOR ALL USING (profile_id = auth.uid());

-- Athlete PRs
ALTER TABLE athlete_prs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Athletes can manage own PRs" ON athlete_prs
  FOR ALL USING (
    athlete_id IN (
      SELECT id FROM athletes WHERE profile_id = auth.uid()
    )
  );

CREATE POLICY "Coaches can view all PRs" ON athlete_prs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'coach'
    )
  );

-- Coaches
ALTER TABLE coaches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Coaches can view own data" ON coaches
  FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "Athletes can view all coaches" ON coaches
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'athlete'
    )
  );

CREATE POLICY "Coaches can update own data" ON coaches
  FOR ALL USING (profile_id = auth.uid());

-- Programs
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view programs" ON programs
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Coaches can manage programs" ON programs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'coach'
    )
  );

-- Recruiting boards
ALTER TABLE recruiting_boards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Coaches can manage own recruiting boards" ON recruiting_boards
  FOR ALL USING (
    coach_id IN (
      SELECT id FROM coaches WHERE profile_id = auth.uid()
    )
  );

-- Saved programs
ALTER TABLE saved_programs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Athletes can manage own saved programs" ON saved_programs
  FOR ALL USING (
    athlete_id IN (
      SELECT id FROM athletes WHERE profile_id = auth.uid()
    )
  );

-- Functions for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_athletes_updated_at BEFORE UPDATE ON athletes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_athlete_prs_updated_at BEFORE UPDATE ON athlete_prs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_coaches_updated_at BEFORE UPDATE ON coaches
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_programs_updated_at BEFORE UPDATE ON programs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recruiting_boards_updated_at BEFORE UPDATE ON recruiting_boards
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_saved_programs_updated_at BEFORE UPDATE ON saved_programs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
