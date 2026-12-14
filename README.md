# RéviZIA — Plateforme éducative intelligente pour les élèves africains

> 🇫🇷 RéviZIA aide les élèves du collège et du lycée à réviser avec l'IA : fiches de cours, quiz adaptés à leur niveau, tuteur conversationnel, podcasts de révision et labo de sciences en 3D. Enseignants, parents et établissements suivent les progrès depuis leurs propres tableaux de bord.
>
> 🇬🇧 RéviZIA helps African middle- and high-school students revise with AI: course sheets, level-adapted quizzes, a conversational tutor, revision podcasts and a 3D science lab. Teachers, parents and schools follow progress from their own dashboards.

**Application en ligne :** https://revizia-africas-future-learn.lovable.app/

Projet incubé au programme LabIN de Sonatel.

---

## Architecture

![Architecture de RéviZIA](docs/schema-architecture.svg)

<sub>Schéma modifiable : ouvrir <code>docs/schema-architecture.excalidraw</code> sur <a href="https://excalidraw.com">excalidraw.com</a>.</sub>

---

## Fonctionnalités

| Espace | Ce qui est disponible |
|---|---|
| **Élève** | Espace de révision avec tuteur IA, bibliothèque de connaissances par matière, quiz, défis entre élèves (battles), classement, devoirs de classe, labo immersif |
| **Enseignant** | Gestion des classes (code d'accès, liste d'élèves), devoirs avec échéance, suivi d'engagement et des matières faibles, édition des chapitres du labo |
| **Parent** | Liaison au compte de l'enfant, alertes et suivi des progrès |
| **Établissement** | Inscription de l'école, gestion des enseignants et des classes |
| **Administrateur** | Indicateurs d'activité (DAU/MAU), activité par école, carte nationale de maîtrise, comptes de test |

## Services serveur (Edge Functions)

| Fonction | Rôle |
|---|---|
| `workspace-chat` | Tuteur de révision conversationnel, avec recherche web légère sur les termes clés |
| `zia-lab-chat` | Assistant contextuel du labo immersif |
| `process-document` · `extract-text` | Ingestion des cours importés et extraction du texte |
| `generate-podcast` | Podcast de révision à deux voix |
| `elevenlabs-tts` · `workspace-stt` | Synthèse vocale et transcription audio |
| `workspace-image` | Génération d'illustrations pédagogiques |
| `seed-knowledge-base` · `seed-moustapha` | Fiches de synthèse du programme et compte élève de démonstration |

## Stack technique

| Couche | Technologies |
|---|---|
| Front-end | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix), TanStack Query, Framer Motion |
| 3D | Three.js, React Three Fiber, Drei, modèles GLB compressés (Draco, textures WebP) |
| Back-end | Supabase : PostgreSQL, Row Level Security, Auth, Storage, Edge Functions (Deno) |
| IA | LLM Gemini (texte et image), transcription audio, ElevenLabs (voix) |
| Qualité | ESLint, Vitest |

## Démarrer en local

```sh
npm install
cp .env.example .env   # renseigner l'URL et la clé publique du projet Supabase
npm run dev            # http://localhost:8080
npm test
```

Les Edge Functions se déploient avec la CLI Supabase (`supabase functions deploy`) ; leurs secrets (`ELEVENLABS_API_KEY`, clé de la passerelle LLM) se configurent côté Supabase, jamais dans le dépôt.

## État d'avancement

Le suivi produit est tenu à jour dans `docs/` :

- [`docs/PRODUCT_STATUS.md`](docs/PRODUCT_STATUS.md) — ce qui est livré, partiel ou manquant, module par module
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — jalons et critères d'acceptation
- [`docs/MASTER_TODO.md`](docs/MASTER_TODO.md) — backlog priorisé
- [`docs/KNOWLEDGE_HUB.md`](docs/KNOWLEDGE_HUB.md) — refonte de la bibliothèque de connaissances

En résumé : site public, espaces enseignant et administrateur, analytics réels et gestion de classes livrés ; espaces élève et parent partiellement livrés ; labo immersif en cours (V2).

## Version précédente

Le premier prototype (Python, Streamlit, quiz générés par Gemini) est conservé dans la branche [`streamlit-v1`](../../tree/streamlit-v1).

## Auteur

Arona Ben Cherif Diatta — Ingénieur IA · [Portfolio](https://arona-diatta-ia.vercel.app/) · [LinkedIn](https://linkedin.com/in/arona-diatta-b76541140)
