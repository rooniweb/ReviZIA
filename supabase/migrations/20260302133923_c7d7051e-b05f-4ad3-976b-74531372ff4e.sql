
-- Bot students table
CREATE TABLE public.bot_students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL,
  avatar_emoji TEXT DEFAULT '🤖',
  school TEXT NOT NULL,
  class_name TEXT NOT NULL,
  region TEXT NOT NULL,
  level INT DEFAULT 1,
  total_xp INT DEFAULT 0,
  battles_won INT DEFAULT 0,
  battles_played INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.bot_students ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view bots" ON public.bot_students FOR SELECT USING (true);

-- Battles table
CREATE TABLE public.battles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL,
  opponent_bot_id UUID REFERENCES public.bot_students(id),
  player_score INT DEFAULT 0,
  opponent_score INT DEFAULT 0,
  total_questions INT DEFAULT 5,
  xp_earned INT DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'in_progress',
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

ALTER TABLE public.battles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own battles" ON public.battles FOR SELECT USING (auth.uid() = player_id);
CREATE POLICY "Users can insert their own battles" ON public.battles FOR INSERT WITH CHECK (auth.uid() = player_id);
CREATE POLICY "Users can update their own battles" ON public.battles FOR UPDATE USING (auth.uid() = player_id);

-- Leaderboard table (combines real users + bots)
CREATE TABLE public.leaderboard (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  bot_id UUID REFERENCES public.bot_students(id),
  display_name TEXT NOT NULL,
  school TEXT DEFAULT 'Lycée Seydina Limamoulaye',
  class_name TEXT DEFAULT 'Terminale S',
  region TEXT DEFAULT 'Dakar',
  total_xp INT DEFAULT 0,
  battles_won INT DEFAULT 0,
  battles_played INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT user_or_bot CHECK (user_id IS NOT NULL OR bot_id IS NOT NULL)
);

ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view leaderboard" ON public.leaderboard FOR SELECT USING (true);
CREATE POLICY "Users can upsert their own entry" ON public.leaderboard FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own entry" ON public.leaderboard FOR UPDATE USING (auth.uid() = user_id);

-- Seed bot students (diverse Senegalese schools and regions)
INSERT INTO public.bot_students (display_name, avatar_emoji, school, class_name, region, level, total_xp, battles_won, battles_played) VALUES
('Amadou Diallo', '👨‍🎓', 'Lycée Seydina Limamoulaye', 'Terminale S', 'Dakar', 15, 4200, 38, 52),
('Fatou Sow', '👩‍🎓', 'Lycée Seydina Limamoulaye', 'Terminale S', 'Dakar', 18, 5800, 55, 68),
('Moussa Ndiaye', '🧑‍💻', 'Lycée Seydina Limamoulaye', 'Terminale S', 'Dakar', 12, 3100, 28, 45),
('Aïssatou Ba', '👩‍🔬', 'Lycée Seydina Limamoulaye', 'Première S', 'Dakar', 10, 2600, 22, 35),
('Ibrahima Fall', '🎯', 'Lycée Seydina Limamoulaye', 'Première S', 'Dakar', 8, 1900, 15, 28),
('Mariama Diop', '🌟', 'Lycée John F. Kennedy', 'Terminale S', 'Dakar', 20, 6500, 62, 75),
('Ousmane Sarr', '🏆', 'Lycée John F. Kennedy', 'Terminale S', 'Dakar', 16, 4800, 42, 58),
('Khady Mbaye', '💡', 'Lycée John F. Kennedy', 'Terminale L', 'Dakar', 14, 3800, 32, 48),
('Cheikh Sy', '📚', 'Lycée Demba Diop', 'Terminale S', 'Thiès', 17, 5200, 48, 62),
('Aminata Gueye', '🔥', 'Lycée Demba Diop', 'Terminale S', 'Thiès', 13, 3500, 30, 42),
('Papa Diouf', '⚡', 'Lycée Djignabo', 'Terminale S', 'Ziguinchor', 11, 2800, 25, 38),
('Ndèye Fatou Kane', '🎓', 'Lycée Djignabo', 'Première S', 'Ziguinchor', 9, 2200, 18, 30),
('Mamadou Bah', '🧠', 'Lycée Charles de Gaulle', 'Terminale S', 'Saint-Louis', 19, 6100, 58, 72),
('Sokhna Dieng', '✨', 'Lycée Charles de Gaulle', 'Terminale L', 'Saint-Louis', 14, 3700, 33, 46),
('Abdou Khadre Faye', '🚀', 'Lycée Abdoulaye Sadji', 'Terminale S', 'Kaolack', 10, 2500, 20, 32);

-- Seed leaderboard from bots
INSERT INTO public.leaderboard (bot_id, display_name, school, class_name, region, total_xp, battles_won, battles_played)
SELECT id, display_name, school, class_name, region, total_xp, battles_won, battles_played
FROM public.bot_students;
