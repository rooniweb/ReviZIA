# RéviZIA — Product Status

## Ajout du 15 décembre 2026 — Accès visiteur

Compte visiteur partagé créé et connexion réelle vérifiée vers `/student`. La page `/auth` affiche l’email et le mot de passe publics, avec un bouton de préremplissage. Un avertissement précise que les ajouts sont accessibles aux autres visiteurs et interdit le dépôt de données personnelles. Affichage mobile et tests du préremplissage vérifiés. Aucun compte personnel réutilisé, aucun rôle administrateur attribué.

> Vérité produit : ce qui fonctionne réellement, ce qui est partiel, ce qui manque.
> Légende : ✅ livré · ⚠️ partiel/mocké · ❌ manquant · 🔒 manuel hors code

Dernière mise à jour : 21 juillet 2026 — Pipeline assets 3D validé, 2 simulations Mode B prototypées, priorité stratégique = vertical slice Labo.

---

## 🧠 Immersive Learning Engine (Labo) — Status: ⚠️ V2 EN COURS

Module « Labo immersif » : leçons visuelles interactives multi-matières, éditables par les profs.
> Note : la V1 (UI mock générique avec 7 types d'expériences) a été **supprimée**. La V2 repart d'un layout unifié inspiré d'un studio d'anatomie cellulaire, fidèle à la charte RéviZIA (vert / or / crème / bleu).
> 🎯 Priorité produit actuelle : livrer une VERTICAL SLICE — 1 à 2 chapitres Labo complets et réellement peuplés (viewer 3D orbital R3F + GLB Draco + OrbitControls, contenu Supabase réel) avant toute extension en largeur. Objectif : résoudre le problème "cathédrale vide" (backend mature ~81 RPCs / 26 tables mais 0 document, 0 génération, 0 module Labo en production).

### ✅ Livré (V2 — 4 juin 2026)
- Page **élève** `/student/immersive/:subjectId/:chapterId` : layout 3 colonnes (matières / stage hotspots / détails+notes), microscopie, comparaison, fun fact
- Page **enseignant** `/teacher/immersive/:chapterId/edit` : édition métadonnées, structures, upload visuel (URL), placement de hotspots au clic, méta clés/valeurs, notes pédago, galerie microscopie
- Index `/student/immersive` et `/teacher/immersive`
- Migration Supabase : `immersive_chapters`, `immersive_structures`, `immersive_hotspots`, `immersive_media` + RLS par rôle/école + bucket storage `immersive`
- Entrée sidebar « Labo immersif » côté élève **et** prof (icône Microscope)
- Tracking ouverture chapitre via `record_learning_session` (kind=`immersive`)

### ✅ Préparé hors code (juin–juillet 2026)
- Pipeline d'optimisation GLB validé : gltf-transform (textureCompress WebP 1024px + draco()) → ~95% de réduction (ex. export Meshy 56 Mo → 2,76 Mo). À appliquer à TOUT asset avant déploiement (contrainte mobile bas de gamme / faible connectivité).
- 23 landmarks anatomiques calculés (surface-snapped) sur un écorché GLB Meshy, exportés en landmarks.json — prêts comme ancres de hotspots react-three-fiber.
- Simulation "Volcanisme" (4ème SVT) prototypée en HTML standalone complet (Two.js, volcan en coupe, sliders physiques, particules, quiz) — à porter en composant React.
- Animation "Métabolisme du sucre" prototypée en HTML standalone (Mode B procédural, organes en primitives géométriques, particules, jauge de glycémie, toggle nourri/à jeun) — à porter en composant React.
- Décision sourcing assets : anatomie = modèles pré-validés (Sketchfab / BioDigital Human), Meshy Image-to-3D réservé aux objets non-anatomiques. Standard de prompt image : fond blanc, sujet isolé, sans labels, style clay render.

### ⚠️ Partiel
- Contenu seed mocké (1 chapitre démo SVT « Cellule animale ») — fetch Supabase à brancher
- Sauvegarde côté éditeur en démo locale (`toast`) — persistance Supabase à brancher
- Upload visuel via URL uniquement (bucket prêt, picker UI à venir)

### ❌ Manquant
- Edge function `immersive-briefing` (Lovable AI gateway, structured output)
- 3D réel (Three.js / React-Three-Fiber)
- Narration ElevenLabs synchronisée hotspots
- Adaptive learning : ordre des chapitres recommandés via `student_mastery`
- Génération auto d'un chapitre immersif depuis un document uploadé


- Support 3D réel
- Narration IA, simulations interactives, adaptive learning
- Mode édition enseignant



---

## 🌐 Public — Status: ✅ COMPLET

- ✅ Landing page (Hero, Problème, Features, Premium, CTA)
- ✅ Navbar + Footer responsives
- ✅ i18n FR / EN via Context
- ✅ Auth page (sign up / sign in + sélecteur de rôle)
- ✅ Reset password
- ✅ ProtectedRoute → /auth
- ✅ 404

---

## 🎓 Élève — Status: ⚠️ PARTIAL

### ✅ Livré
- Dashboard stats (XP, battles, score moyen, docs, quizzes)
- Profil joueur (niveau, XP, streak)
- Upload documents PDF/images
- OCR extraction (`extract-text`)
- Traitement IA (`process-document`) : résumés, flashcards, mind maps
- Quiz IA personnalisés
- Chat document
- Podcasts IA (`generate-podcast` + ElevenLabs, cache `ai_generations`)
- Battle 1v1 PvBot avec sélection adversaire
- Leaderboard + profil joueur public
- XP & niveaux
- Invitation parent (code 6 chars)
- Base de connaissances curriculum (14 matières Terminale)

### ✅ Livré (ajouts)
- Radar **mastery** par matière (0-100), alimenté par battles + quiz
- Learning trends 30 j (line chart score quotidien)
- Smart recommendations v1 (mastery_low + never_practised)
- Tables `learning_sessions` et `student_mastery` + RPC dédiées

### ⚠️ Partiel
- Recent activity (limité à 8 items)
- Mastery au niveau topic encore en `_general_` (à enrichir avec chapitres réels)

### ❌ Manquant
- Plan de révision adaptatif (J-N BAC)
- Recommandations v2 (ordre révision, difficulté dynamique)
- Hook flashcards / résumés / podcasts / chat → record_learning_session

---

## 👨‍🏫 Enseignant — Status: ✅ ANALYTICS + CLASSES LIVRÉS

### ✅ Livré
- Dashboard basique (RPC `get_teacher_overview`)
- Génération QCM IA pré-examen
- Partage de supports de cours
- Vue agrégée performances (RPC `get_teacher_class_performance`)
- Top students (RPC `get_teacher_top_students`)
- Heatmap matières faibles basée sur `student_mastery`
- Engagement hebdo réel (battles + learning_sessions)
- Progression individuelle élève 30 j
- **Module Classes complet** : tables `classes`/`class_members`/`assignments`/`assignment_submissions`
- **Page `/teacher/classes`** : créer classe, code d'invitation, régénération, élèves, stats, devoirs
- **Page `/student/classes`** : rejoindre via code, voir devoirs en attente

### ❌ Manquant
- Page fiche élève dédiée `/teacher/students/:id`
- UI élève pour soumettre un devoir (RPC prête)
- Notation manuelle d'un devoir par l'enseignant

---

## 👪 Parent — Status: ⚠️ PARTIAL

### ✅ Livré
- Liaison parent-enfant via code 6 chars
- Dashboard stats (enfants, alertes, XP cumulé, moyenne 14j)
- 5 types d'alertes (inactivity, exam_risk, weak_subject, low_engagement, streak_broken)
- AlertCard avec sévérité
- Mark-as-read
- Mailto pré-rempli vers enseignant
- Realtime Supabase + toasts Sonner
- Cron quotidien `compute_child_alerts_for_all` 18h
- Liste enfants liés (accepté / pending)

### ⚠️ Partiel
- Courbes progression (moyenne 14j uniquement)

### ❌ Manquant
- Emails parent pour alertes critiques (todo `d56b9331`)
- Push notifications
- Historique long-terme
- Comparatif anonymisé classe/école
- Recommandations IA dédiées parents

---

## 🛡️ Admin — Status: ✅ ANALYTICS RÉELS LIVRÉS

### ✅ Livré (côté RPC)
- `get_admin_overview` (total students, écoles actives, avg score 30j, DAU)
- `get_admin_class_ranking`
- `get_admin_monthly_active` (learning_sessions ∪ battles)
- `get_admin_subject_heatmap` (maîtrise nationale par matière)
- `get_admin_teacher_activity`
- `get_admin_school_activity` (élèves, actifs 7j, score moyen 30j)
- `get_admin_daily_active` (DAU 14 jours)

### ⚠️ Partiel
- Rankings nationaux par école / région

### ❌ Manquant
- CRUD écoles
- CRUD utilisateurs
- Modération
- Exports PDF / CSV
- Rankings nationaux par région
- Dashboard Ministère

---

## 🏗️ Infrastructure — Status: ⚠️ SOLIDE MAIS À DURCIR

### ✅ Livré
- Auth Supabase + `app_role` enum (`student`, `teacher`, `parent`, `admin`)
- Table `user_roles` séparée
- RLS sur toutes les tables métier
- `has_role()` SECURITY DEFINER (anti-récursion)
- 5 Edge Functions : extract-text, process-document, generate-podcast, elevenlabs-tts, seed-knowledge-base
- Design system "African future-tech" (vert/or/crème/bleu)
- Framer Motion + Recharts
- i18n FR/EN

### 🔒 Manuel hors code
- Leaked Password Protection (à activer dans Supabase Dashboard → Auth → Email → HIBP)

### ❌ Manquant
- Rate limiting
- Audit logs
- Monitoring erreurs IA (Sentry / Logflare)
- Retry queues async
- Optimisation tokens IA (au-delà du cache `ai_generations`)
- Référentiel curriculum : 4 tables (`curriculum_subjects`, `curriculum_levels`, `curriculum_themes`, `curriculum_lessons`) + seed 52 leçons SVT collège (fascicules ADEM-Dakar) — migration SQL rédigée, non exécutée. Problème structurel : les champs subject/topic/level des tables métier sont en texte libre sans FK.

---

## 🚫 Hors périmètre actuel

- Messagerie parent ↔ enseignant (Jalon 2.5)
- App mobile native
- Paiements (P1)
- Backend Python (voir `TECH_MIGRATION.md`)
