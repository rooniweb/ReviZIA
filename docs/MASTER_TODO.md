# RéviZIA — Master TODO

## Accès visiteur — 15 décembre 2026
- [x] Compte visiteur partagé dédié avec rôle élève.
- [x] Identifiants visibles sur `/auth` et bouton de préremplissage.
- [x] Avertissement sur les données partagées, en français et en anglais.
- [x] Connexion réelle, tests du préremplissage et affichage mobile vérifiés.

> Source de vérité du backlog produit. Toujours consulter avant d'implémenter une feature.
> Légende : `[ ]` à faire · `[~]` en cours · `[x]` livré
> Dernière mise à jour : 21 juillet 2026 — Priorité P0 : vertical slice Labo (1-2 chapitres complets avec 3D réelle).

---

## P1 — Immersive Learning Engine (Labo) 🧠

> **Décision d'archi (10/06/2026)** : le Labo devient un **projet Lovable dédié** (`labo.revizia.app`) pour héberger la stack 3D lourde (Three.js / React-Three-Fiber) sans alourdir RéviZIA. Connexion au **même Supabase** (project ref `whpvifngcpnmjdnzvhad`), SSO via handoff de token sur sous-domaine. Dans RéviZIA, les routes `/student/immersive` et `/teacher/immersive` deviennent des **passerelles**.

### Sprint 10/06/2026 — Préparation extraction
- [x] Composant `LaboPasserelle` (CTA "Ouvrir le Labo" + handoff session via URL hash)
- [x] Index élève + index prof transformés en passerelles (fallback `?internal=1` pour démo)
- [x] Variable d'env `VITE_LABO_URL` (placeholder `https://labo.revizia.app`)
- [x] Docs mises à jour
- [ ] Création manuelle du projet Lovable « RéviZIA Labo » (remix → nettoyage)
- [ ] Connexion du projet dédié au Supabase partagé
- [ ] Configuration sous-domaine `labo.revizia.app` + redirect URLs Supabase Auth
- [ ] Route `/auth/handoff` dans le projet Labo (lit `#at=…&rt=…` → `supabase.auth.setSession`)
- [ ] Migration Supabase `immersive_chapters/structures/hotspots/media` + bucket (exécutée depuis le projet Labo)

### V2 — déjà bâti dans RéviZIA (accessible via `?internal=1`, à migrer vers le projet Labo)
- [x] Vue élève 3-col (hotspots, microscopie, comparaison, fun fact)
- [x] Éditeur prof (structures, hotspots, méta, notes)
- [x] Tracking `record_learning_session` (kind=`immersive`)

### V3 — Backlog (dans le projet Labo dédié)
- [x] Pipeline optimisation GLB (gltf-transform WebP + Draco, ~95% réduction) — validé, à intégrer au workflow assets
- [x] landmarks.json (23 ancres anatomiques) pour hotspots R3F — généré
- [x] Prototype HTML standalone simulation Volcanisme 4ème (Mode B)
- [x] Prototype HTML standalone Métabolisme du sucre (Mode B)
- [ ] Portage des 2 prototypes Mode B en composants React (projet Labo)
- [ ] Three.js / React-Three-Fiber (raison principale de l'extraction)
- [ ] Viewer 3D orbital : react-three-fiber + useGLTF + DRACOLoader + OrbitControls (via Drei)
- [ ] Vertical slice : 1-2 chapitres SVT entièrement peuplés (données Supabase réelles, plus de mocks)
- [ ] Lecture/sauvegarde Supabase (remplacer les mocks)
- [ ] Upload visuel via picker (bucket `immersive`)
- [ ] Edge function `immersive-briefing` (Lovable AI gateway)
- [ ] Simulations interactives (sliders optique, géom dynamique)
- [ ] Narration IA (ElevenLabs) synchronisée hotspots
- [ ] Adaptive learning via `student_mastery`
- [ ] Génération auto d'un chapitre immersif depuis un document uploadé
- [ ] Mode comparaison plein écran


---

## P0 — Critique

### Analytics réels (remplacer tous les mocks)
- [x] Élève : weekly performance chart (data réelle 7j)
- [x] Élève : radar mastery par matière (0-100, moyenne pondérée récente)
- [ ] Élève : mastery topics fine-grained par chapitre (au-delà de _general_)
- [x] Élève : learning trends 30 j (score quotidien)
- [x] Élève : smart recommendations basiques (mastery_low / never_practised)
- [ ] Élève : recommandations avancées (ordre de révision, J-N BAC)
- [x] Enseignant : moyenne école / classe (RPC `get_teacher_class_performance`)
- [x] Enseignant : engagement hebdo (battles + learning_sessions)
- [x] Enseignant : heatmap matières faibles (basée sur student_mastery)
- [x] Enseignant : top students par classe
- [x] Enseignant : progression individuelle élève (RPC `get_teacher_student_progress`)
- [x] Admin : MAU / DAU (basés sur learning_sessions ∪ battles)
- [x] Admin : activité écoles (volume, fréquence, score moyen)
- [x] Admin : activité enseignants (contenus, élèves touchés)
- [x] Admin : heatmap matières nationale (basée sur student_mastery)
- [ ] Admin : rankings nationaux par école / région
- [x] Tracking : table `learning_sessions` (kind, subject, topic, score, durée, payload)
- [x] Tracking : table `student_mastery` (moyenne pondérée par matière × topic)
- [x] Hook : battles + quiz statiques alimentent `record_learning_session`
- [ ] Hook : flashcards / résumés / podcasts / chat → record_learning_session
- [ ] Pré-calculs backend (vues matérialisées ou jobs)

### Gestion de classes enseignant
- [x] Schéma : `classes`, `class_members`, `assignments`, `assignment_submissions`
- [x] RLS : enseignant propriétaire, élève membre, admin global
- [x] Page `/teacher/classes` (liste + CRUD + détail intégré)
- [x] Vue détail classe (élèves, stats, devoirs)
- [x] Page `/student/classes` (liste + rejoindre via code)
- [x] Code de classe (génération + régénération + rejoindre)
- [x] Assignation devoirs avec deadline
- [x] Statistiques de complétion par assignation
- [ ] Page `/teacher/students/:id` (fiche individuelle dédiée)
- [ ] UI élève pour soumettre un devoir (RPC `student_submit_assignment` prête)

### Adaptive learning engine
- [x] Schéma : `student_mastery` (user_id, subject, topic, mastery_score 0-100, attempts)
- [x] Schéma : `learning_sessions` (kind, subject, topic, score, duration, payload)
- [ ] Schéma : `learning_recommendations` (queue priorisée persistée)
- [x] Algo v1 : moyenne pondérée 70/30 (passé / dernière session)
- [ ] Algo v2 : Bayesian / IRT léger avec confiance + difficulté dynamique
- [x] Recommandations v1 (reinforce / discover via RPC)
- [ ] Recommandations v2 : ordre de révision IA, quiz adaptatifs
- [ ] Plan de révision intelligent (J-7 → J-1 BAC)

### Référentiel curriculum (SVT)
- [ ] Exécuter la migration : `curriculum_subjects`, `curriculum_levels`, `curriculum_themes`, `curriculum_lessons`
- [ ] Seed des 52 leçons SVT collège (fascicules ADEM-Dakar)
- [ ] Relier progressivement les champs texte libre (subject/topic/level) des tables métier au référentiel

### Documentation migration Python
- [x] Créer `docs/TECH_MIGRATION.md`
- [ ] Inventaire complet des Edge Functions actuelles
- [ ] Choix hébergement Python (Fly / Railway / Cloud Run)
- [ ] Contrat API REST stabilisé

---

## P1 — Important

### Mentor IA persistant
- [ ] Schéma : `mentor_conversations`, `mentor_memory`, `study_goals`
- [ ] Mémoire conversationnelle long-terme
- [ ] Objectifs utilisateur (BAC, mention, matière cible)
- [ ] Conseils quotidiens push
- [ ] Coaching BAC (compte à rebours, milestones)
- [ ] Rappels de révision personnalisés

### Teacher economy
- [ ] Marketplace : publication contenus publics, tags, recherche, likes, téléchargements
- [ ] Contenus premium (paywall)
- [ ] Teacher score (engagement, progression élèves, ratings)
- [ ] Ranking national enseignants
- [ ] Badges & niveaux enseignants
- [ ] Profils publics enseignants
- [ ] Architecture wallet : `teacher_wallet`, `teacher_earnings`, `payouts`

### Battle System V2
- [ ] Matchmaking intelligent (par niveau / matière)
- [ ] ELO ranking
- [ ] Historique battles détaillé
- [ ] Revanche
- [ ] Saisons (reset trimestriel)
- [ ] Rewards saisonniers

### Gamification avancée
- [ ] Système de badges
- [ ] Achievements
- [ ] Missions quotidiennes
- [ ] Challenges hebdomadaires
- [ ] Récompenses saisonnières

### Paiements locaux
- [ ] Intégration Orange Money
- [ ] Intégration Wave
- [ ] Intégration Free Money
- [ ] Produits premium : Mentor IA, Podcasts illimités, Analytics avancés, IA illimitée
- [ ] Page billing + historique transactions

---

## P2 — Long terme

### Parent avancé
- [ ] Courbes progression enfant (XP, score, temps)
- [ ] Recommandations IA pour parents
- [ ] Emails alertes critiques (différé — voir todo `d56b9331`)
- [ ] Push notifications mobiles
- [ ] Historique long-terme (3+ mois)
- [ ] Comparatif anonymisé (classe / école)

### Admin avancé
- [ ] CRUD écoles
- [ ] CRUD utilisateurs (impersonation safe)
- [ ] Modération contenus
- [ ] Analytics nationaux (région, niveau, matière)
- [ ] Exports PDF / CSV

### Infrastructure
- [ ] Activer Leaked Password Protection (Supabase Auth)
- [ ] Rate limiting Edge Functions
- [ ] Audit logs (auth + actions critiques)
- [ ] Monitoring erreurs IA (Sentry / Logflare)
- [ ] Async queues (retry automatique)
- [ ] Optimisation tokens IA (cache + dédup)

---

## P3 — Vision long terme

- [ ] PWA installable
- [ ] App mobile native (React Native ou Flutter)
- [ ] Dashboard Ministère (analytics nationaux)
- [ ] Analytics régionales
- [ ] Cartographie éducative interactive
