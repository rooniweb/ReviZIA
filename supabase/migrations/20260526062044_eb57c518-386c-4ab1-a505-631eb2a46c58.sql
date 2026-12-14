
DO $$
DECLARE
  uid uuid := '612d49a3-5e81-47b8-8963-2e545f0c64ab';
  s1 uuid; s2 uuid; s3 uuid; s4 uuid;
BEGIN
  INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'admin') ON CONFLICT DO NOTHING;

  INSERT INTO public.schools (name, code, type, city, region, address, is_verified, verified_at, verified_by, created_by)
  VALUES ('Lycée Seydina Limamoulaye', 'SCH-LSL001', 'lycee', 'Guédiawaye', 'Dakar', 'Route de Malika', true, now(), uid, uid)
  RETURNING id INTO s1;

  INSERT INTO public.schools (name, code, type, city, region, address, is_verified, verified_at, verified_by, created_by)
  VALUES ('Lycée Blaise Diagne', 'SCH-LBD002', 'lycee', 'Dakar', 'Dakar', 'Avenue Malick Sy', true, now(), uid, uid)
  RETURNING id INTO s2;

  INSERT INTO public.schools (name, code, type, city, region, address, is_verified, verified_at, verified_by, created_by)
  VALUES ('Lycée Sergent Malamine Camara', 'SCH-LSM003', 'lycee', 'Saint-Louis', 'Saint-Louis', 'Quartier Sor', true, now(), uid, uid)
  RETURNING id INTO s3;

  INSERT INTO public.schools (name, code, type, city, region, address, is_verified, created_by)
  VALUES ('Collège Sacré-Cœur', 'SCH-CSC004', 'college', 'Thiès', 'Thiès', 'Centre-ville', false, uid)
  RETURNING id INTO s4;

  INSERT INTO public.school_admins (school_id, user_id, title) VALUES (s1, uid, 'proviseur');
  INSERT INTO public.school_admins (school_id, user_id, title) VALUES (s2, uid, 'censeur');

  INSERT INTO public.classes (level, serie, groupe, name, school, school_id, invite_code, created_by) VALUES
    ('Terminale','S2','A','Terminale S2 A','Lycée Seydina Limamoulaye',s1,'TS2A01',uid),
    ('Terminale','S2','B','Terminale S2 B','Lycée Seydina Limamoulaye',s1,'TS2B02',uid),
    ('Terminale','S1',NULL,'Terminale S1','Lycée Seydina Limamoulaye',s1,'TS1003',uid),
    ('Terminale','L1',NULL,'Terminale L1','Lycée Seydina Limamoulaye',s1,'TL1004',uid),
    ('Première','S2','A','Première S2 A','Lycée Seydina Limamoulaye',s1,'PS2A05',uid),
    ('Terminale','S3',NULL,'Terminale S3','Lycée Blaise Diagne',s2,'TS3006',uid),
    ('Première','L',NULL,'Première L','Lycée Blaise Diagne',s2,'PL0007',uid),
    ('Seconde',NULL,NULL,'Seconde','Lycée Blaise Diagne',s2,'SEC008',uid),
    ('Terminale','S2','A','Terminale S2 A','Lycée Sergent Malamine Camara',s3,'TS2A09',uid),
    ('Terminale','ES',NULL,'Terminale ES','Lycée Sergent Malamine Camara',s3,'TES010',uid);

  UPDATE public.profiles SET school_id = s1, school = 'Lycée Seydina Limamoulaye' WHERE user_id = uid;
END $$;
