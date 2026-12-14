# RéviZIA — Roadmap

> Jalons trimestriels alignés sur `MASTER_TODO.md`. Chaque jalon = objectif business + features + critères d'acceptation + dépendances.

---

## Jalon 1 — Gouvernance & Analytics réels (PARTIELLEMENT TERMINÉ)

**Objectif business :** stabiliser le pilotage produit et livrer des dashboards crédibles pour démos écoles.

**Features :**
- ✅ Documents `MASTER_TODO`, `PRODUCT_STATUS`, `TECH_MIGRATION`, `ROADMAP`
- ✅ Analytics réels élève (mastery radar, trends 30j, smart recommendations)
- ✅ Analytics réels enseignant (engagement hebdo, heatmap matières faibles, progression individuelle)
- ✅ Analytics réels admin (DAU/MAU, école activity, heatmap nationale mastery)
- 🔒 Leaked Password Protection activée (manuel Supabase)

**Critères d'acceptation :**
- ✅ Plus aucun chart mocké dans Student / Teacher / Admin dashboards
- ✅ Admin dashboard branché sur learning_sessions + student_mastery
- ✅ 4 docs vivants à jour
- 🔒 Warning leaked password supprimé (manuel)

---

## Jalon 2 — Gestion de classes + Adaptive Learning v1 (PARTIELLEMENT TERMINÉ)

**Objectif business :** transformer l'app en outil pédagogique réel pour enseignants, fidéliser les élèves via parcours personnalisé.

**Features :**
- ✅ Module classes (CRUD, code de rejoin, liste élèves + stats)
- ✅ Assignations (création, deadline, suivi complétion)
- ✅ Tables `student_mastery`, `learning_sessions`
- ✅ Algo mastery score (moyenne pondérée 70/30)
- ✅ Recommandations v1 (reinforce / discover)
- [ ] Algo v2 Bayesian / IRT + difficulté dynamique
- [ ] Plan de révision intelligent (J-N BAC)
- [ ] UI élève pour soumettre devoirs (RPC prête)

**Critères d'acceptation :**
- ✅ Enseignant peut créer une classe et y assigner un devoir
- ✅ Élève voit sur son dashboard les classes et devoirs en attente
- [ ] Élève voit "À réviser en priorité" basé sur mastery (recommandations v2)

**Dépendances :** ✅ Jalon 1 (analytics réels)

---

## Jalon 3 — Mentor IA + Emails parent + Pilote Python

**Objectif business :** rétention élève (coaching), engagement parent (push), valider l'architecture Python.

**Features :**
- Mentor IA persistant (memory, goals, daily tips)
- Emails parent alertes critiques (Resend/Sendgrid)
- Scaffold FastAPI + 1 endpoint pilote en production (probablement `adaptive learning`)
- Audit logs critiques

**Critères d'acceptation :**
- Mentor IA répond avec contexte sur 5+ échanges
- Parent reçoit email sur alerte `exam_risk: critical`
- Endpoint Python pilote sert 100% du trafic adaptive learning sans régression

**Dépendances :** Jalon 2 (adaptive learning v1)

---

## Jalon 4 — Teacher Economy + Battle V2

**Objectif business :** créer la marketplace pédagogique (acquisition virale via enseignants) et engagement compétitif.

**Features :**
- Marketplace contenus enseignants (publication, tags, recherche, likes, DL)
- Teacher score + ranking national + badges
- Profils publics enseignants
- Architecture wallet enseignant (sans payout)
- Battle V2 : matchmaking, ELO, saisons, revanche, rewards

**Critères d'acceptation :**
- 10+ enseignants publient au moins 1 contenu
- Top 100 ranking national affiché
- Battle utilise ELO et matchmaking équilibré

**Dépendances :** Jalon 2 (gestion classes)

---

## Jalon 5 — Paiements + Admin avancé

**Objectif business :** activer la monétisation et donner les outils de pilotage aux admins.

**Features :**
- Intégration Orange Money / Wave / Free Money
- Produits premium : Mentor IA illimité, Podcasts illimités, Analytics avancés, IA illimitée
- Wallet enseignant + payouts réels
- Admin : CRUD écoles, CRUD utilisateurs, modération, exports PDF/CSV

**Critères d'acceptation :**
- 1 paiement réel réussi sur chacun des 3 providers
- Admin peut exporter rapport mensuel CSV par école

**Dépendances :** Jalon 4 (teacher economy wallet)

---

## Jalon 6+ — Vision long terme

**Objectif business :** devenir l'infrastructure éducative nationale référence.

**Features :**
- Migration Python complète (toutes Edge Functions lourdes → FastAPI)
- PWA installable
- App mobile native
- Dashboard Ministère + analytics nationaux + cartographie éducative

**Critères d'acceptation :**
- 100% jobs IA lourds servis par Python
- PWA installée par 30%+ utilisateurs actifs
- 1 contrat Ministère / Inspection signé

**Dépendances :** Jalons 1→5 livrés

---

## Vue synthétique

```text
Q1 ─ Jalon 1  Gouvernance + Analytics réels
Q2 ─ Jalon 2  Classes + Adaptive Learning v1
Q3 ─ Jalon 3  Mentor IA + Emails parent + Pilote Python
Q4 ─ Jalon 4  Teacher Economy + Battle V2
Q5 ─ Jalon 5  Paiements + Admin avancé
Q6+ ─ Jalon 6  Python complet + PWA + Mobile + Ministère
```
