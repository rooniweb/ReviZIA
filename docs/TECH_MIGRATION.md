# RéviZIA — Migration technique Edge Functions → Backend Python

> Plan documentaire (aucun code à ce stade). Objectif : transition progressive et sans rupture.

---

## 1. Motivation

RéviZIA devient une plateforme **IA + analytics + adaptive learning lourde**. Les Edge Functions Deno actuelles touchent leurs limites :

- **CPU 2s max** : pipelines RAG, OCR multi-pages, embeddings batch impossibles
- **Pas de queue native** : retries / jobs nocturnes / pré-calculs analytics non gérés
- **Écosystème IA limité** : pas de LangChain mature, pas de tooling ML
- **Pas d'orchestration** : agents, workflows multi-step difficiles

Python (FastAPI + Celery + Redis) offre :

- Écosystème IA/ML de référence (LangChain, LiteLLM, scikit-learn, pandas)
- Jobs asynchrones robustes (Celery)
- Tests / typing / observabilité matures
- Hébergement scalable (Fly.io, Railway, Cloud Run, Render)

---

## 2. Architecture cible

```text
                   ┌────────────────────────────────┐
                   │  React (Vite + TS + Tailwind)  │
                   └────────────────┬───────────────┘
                                    │  JWT Supabase
                ┌───────────────────┴───────────────────┐
                │                                       │
                ▼                                       ▼
   ┌─────────────────────────┐         ┌──────────────────────────┐
   │  Supabase Edge (Deno)   │         │  FastAPI (Python)        │
   │  - auth callbacks       │         │  - jobs lourds IA        │
   │  - webhooks             │         │  - adaptive learning     │
   │  - ops < 2s             │         │  - mentor IA             │
   └────────────┬────────────┘         │  - analytics agrégés     │
                │                      └────────────┬─────────────┘
                │                                   │
                ▼                                   ▼
        ┌─────────────────────────────────────────────────┐
        │           Supabase Postgres (RLS)               │
        └─────────────────────────────────────────────────┘
                                    ▲
                                    │
                   ┌────────────────┴────────────────┐
                   │  Celery workers + Redis broker  │
                   │  (jobs nocturnes, retries)      │
                   └─────────────────────────────────┘
```

**Principes :**
- Frontend inchangé (REST JSON)
- JWT Supabase forwardé en `Authorization: Bearer`
- RLS conservée 100% côté Postgres (Python passe par PostgREST OU connexion directe avec `set_config('request.jwt.claims', ...)`)
- Service role key UNIQUEMENT côté Python (env), jamais frontend

---

## 3. Stratégie en 4 phases

### Phase 0 — Documentation & scaffold (actuel)
- Rédiger ce document
- Choisir hébergement (recommandation : **Fly.io** pour latence Afrique acceptable, ou **Cloud Run** pour scale-to-zero)
- Scaffold FastAPI dans repo séparé `revizia-backend-py`
- Définir contrat OpenAPI

### Phase 1 — Migration jobs lourds
Migration des Edge Functions qui frôlent la limite 2s :

| Edge Function actuelle | Endpoint Python cible | Priorité |
|---|---|---|
| `process-document` | `POST /documents/{id}/process` | Haute |
| `generate-podcast` | `POST /podcasts/generate` | Haute |
| `extract-text` (gros PDF) | `POST /ocr/extract` | Moyenne |
| `seed-knowledge-base` | Job Celery nocturne | Basse |
| `elevenlabs-tts` | `POST /tts/synthesize` | Moyenne |

### Phase 2 — Nouveaux endpoints natifs Python
- Adaptive learning engine (`/learning/recommendations`, `/learning/mastery`)
- Mentor IA conversationnel (`/mentor/chat`, `/mentor/memory`)
- Pipelines RAG sur curriculum

### Phase 3 — Analytics pré-calculés
- Jobs Celery nocturnes pour MAU/DAU, heatmaps, rankings
- Vues matérialisées Postgres rafraîchies par Python
- Suppression progressive des RPC analytics lourds

---

## 4. Edge Functions conservées définitivement

- Auth callbacks Supabase
- Webhooks (Stripe, paiements locaux)
- Petites opérations CRUD < 2s
- Tout ce qui bénéficie de la latence ultra-faible Deno

---

## 5. Contrat API

- **Style** : REST JSON (pas GraphQL, pas gRPC)
- **Auth** : `Authorization: Bearer <supabase_jwt>` → Python valide via JWKS Supabase
- **Erreurs** : `{ "error": { "code": "...", "message": "..." } }`
- **Pagination** : `?limit=&cursor=`
- **Versionning** : préfixe `/v1/`

---

## 6. Tableau de suivi migration

| Fonction Edge | Endpoint Python | Statut | Owner | Notes |
|---|---|---|---|---|
| extract-text | `/v1/ocr/extract` | ❌ todo | — | OCR lourd, à migrer |
| process-document | `/v1/documents/process` | ❌ todo | — | RAG + résumés |
| generate-podcast | `/v1/podcasts/generate` | ❌ todo | — | TTS long |
| elevenlabs-tts | `/v1/tts/synthesize` | ❌ todo | — | Court terme : garder Deno |
| seed-knowledge-base | Job Celery `seed_kb` | ❌ todo | — | Nocturne |

À mettre à jour à chaque migration.

---

## 7. Risques & mitigations

| Risque | Mitigation |
|---|---|
| Latence Afrique (Python hébergé US/EU) | Choisir région proche (Fly.io `jnb`, Cloud Run `europe-west`) |
| Bypass RLS si mauvaise config | Forcer JWT forwarding ; tests d'intégration RLS |
| Coût hébergement Python toujours-on | Scale-to-zero (Cloud Run) ou Fly machines auto-stop |
| Drift contrat API frontend ↔ backend | OpenAPI + types générés côté TS |
| Migration big-bang | Approche strangler : endpoint par endpoint, feature flag |

---

## 8. Décisions ouvertes

- [ ] Hébergement final (Fly / Cloud Run / Railway)
- [ ] Broker queue (Redis hosted vs Upstash)
- [ ] Observabilité (Sentry + Logflare vs Grafana Cloud)
- [ ] Stratégie déploiement (GitHub Actions, image Docker)
- [ ] Repo séparé ou monorepo
