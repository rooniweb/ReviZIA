# 📚 Knowledge Hub — Refonte de la base de connaissances

_Créé le 3 août 2026 — proposition UI/UX + suivi_

## 1. Vision

Remplacer la « liste de documents » actuelle (`/student/documents`) par un **catalogue immersif type Netflix**, organisé **par module (matière)**, où chaque module agrège 4 niveaux de sources :

| Niveau | Nom | Source | Visibilité |
|---|---|---|---|
| 🏛️ | **Base nationale** | Ressources officielles (programme, annales, manuels) | Tous les élèves |
| 🏫 | **Base établissement** | Partagée par l'administration du lycée | Élèves de l'école |
| 👩‍🏫 | **Base du professeur** | Cours numérisés + notes partagées en fin de séance | Élèves de la classe |
| 🎒 | **Base personnelle** | Uploads, notes et générations de l'élève | Privé |

## 2. Architecture d'écrans

```text
/student/knowledge                Catalogue (héros + rangées par matière)
/student/knowledge/:subject       Module (4 étagères : nationale / école / prof / perso)
/student/knowledge/doc/:id        Lecteur document (aperçu + actions IA)
```

- **Catalogue** : bannière « Continuer là où tu t'es arrêté », puis une rangée horizontale scrollable par matière (14 matières Terminale / programme 4e).
- **Module** : en-tête matière (emoji, progression, nb de docs), filtres (type, niveau de source, récence), étagères par origine.
- **Carte document** : miniature typée (PDF / image / audio / note), badge d'origine coloré, durée de lecture estimée, hover = actions rapides (Ouvrir, Ajouter au workspace, Résumer, Quiz).
- **Passerelle Workspace** : toute carte peut être envoyée comme source dans `/student/workspace`.

## 3. Direction visuelle

Fidèle à la charte RéviZIA (vert profond, or, crème), mais registre « catalogue premium » :
- Rangées horizontales à défilement, cartes 16:9 avec dégradé vert→or au survol, élévation douce.
- Mode sombre optionnel pour l'immersion catalogue.
- Typo : Space Grotesk (titres de rangées), Plus Jakarta Sans (métadonnées).
- Micro-animations Framer Motion : scale au hover, apparition en cascade des rangées.

## 4. Backend prévu

- Table `knowledge_resources` : `scope` (`national` | `school` | `teacher` | `personal`), `subject`, `class_id`, `school_id`, `owner_id`, `document_id`, `title`, `description`, `cover_url`, `tags`.
- RLS : national → tous ; school → membres de l'école ; teacher → membres de la classe ; personal → propriétaire.
- RPC `knowledge_catalog(subject?)` renvoyant les étagères prêtes à afficher.
- Consommation par le Workspace (sélection multi-sources déjà en place).

## 5. Suivi

- ✅ Migration `knowledge_resources` (+ `knowledge_ticket_messages`) avec RLS et grants
- ✅ Page catalogue `/student/knowledge`
- ✅ Page module `/student/knowledge/:subject` (univers : ressources, notes, tickets, objectifs)
- ✅ Upload élève persisté en base (base personnelle)
- ✅ Fil de discussion par ticket (`TicketThread`)
- ✅ Dépôt côté prof par classe : `/teacher/knowledge`
- ✅ Jauge verticale de progression du programme (`ProgramGauge`) + menu latéral masquable
- ⬜ Lecteur document + actions IA
- ⬜ Dépôt côté administration (base établissement)
- ⬜ Bascule du menu élève de « Documents » vers « Base de connaissances »
