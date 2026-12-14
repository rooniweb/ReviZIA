
-- Add more international bot students from West Africa
INSERT INTO bot_students (display_name, avatar_emoji, school, class_name, region, level, total_xp, battles_won, battles_played)
VALUES 
  ('Aminata Konaté', '🇲🇱', 'Lycée Ba Aminata Diallo de Bamako', 'Terminale S', 'Bamako - Mali', 12, 3400, 28, 40),
  ('Kofi Mensah', '🇬🇭', 'Achimota School', 'Terminale S', 'Accra - Ghana', 15, 4600, 38, 55),
  ('Aboubacar Camara', '🇬🇳', 'Lycée Donka', 'Terminale S', 'Conakry - Guinée', 10, 2800, 22, 35),
  ('Fatoumata Traoré', '🇧🇫', 'Lycée Philippe Zinda Kaboré', 'Terminale S', 'Ouagadougou - Burkina Faso', 11, 3100, 25, 38),
  ('Adjoua Kouamé', '🇨🇮', 'Lycée Classique d''Abidjan', 'Terminale S', 'Abidjan - Côte d''Ivoire', 14, 4200, 35, 50),
  ('Moussa Diarra', '🇲🇷', 'Lycée National de Nouakchott', 'Terminale S', 'Nouakchott - Mauritanie', 9, 2400, 18, 30),
  ('Blessing Okafor', '🇳🇬', 'King''s College Lagos', 'Terminale S', 'Lagos - Nigéria', 16, 5000, 42, 60),
  ('Awa Ndiaye', '🇬🇲', 'Gambia Senior Secondary School', 'Terminale S', 'Banjul - Gambie', 7, 1800, 12, 22);

-- Add all international bots to leaderboard
INSERT INTO leaderboard (bot_id, display_name, school, class_name, region, total_xp, battles_won, battles_played)
SELECT id, display_name, school, class_name, region, total_xp, battles_won, battles_played
FROM bot_students 
WHERE region LIKE '%-%' 
AND id NOT IN (SELECT bot_id FROM leaderboard WHERE bot_id IS NOT NULL);
