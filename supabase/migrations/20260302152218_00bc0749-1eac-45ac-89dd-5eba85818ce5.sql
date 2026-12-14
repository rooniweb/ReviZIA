
-- Update Roon's school to Lycée Sergent Malamine Camara
UPDATE profiles SET school = 'Lycée Sergent Malamine Camara' WHERE user_id = '612d49a3-5e81-47b8-8963-2e545f0c64ab';

-- Update leaderboard entry if exists
UPDATE leaderboard SET school = 'Lycée Sergent Malamine Camara' WHERE user_id = '612d49a3-5e81-47b8-8963-2e545f0c64ab';

-- Add Fatee, bot international from Mali
INSERT INTO bot_students (display_name, avatar_emoji, school, class_name, region, level, total_xp, battles_won, battles_played)
VALUES ('Fatee', '🇲🇱', 'Lycée Askia Mohamed de Bamako', 'Terminale S', 'Bamako - Mali', 8, 1200, 15, 22);

-- Add Fatee to leaderboard
INSERT INTO leaderboard (bot_id, display_name, school, class_name, region, total_xp, battles_won, battles_played)
SELECT id, 'Fatee', 'Lycée Askia Mohamed de Bamako', 'Terminale S', 'Bamako - Mali', 1200, 15, 22
FROM bot_students WHERE display_name = 'Fatee' AND school = 'Lycée Askia Mohamed de Bamako';
