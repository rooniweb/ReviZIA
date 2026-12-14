# 🧪 Espace de travail (Workspace) — Feuille de route fonctionnelle

Suivi des fonctionnalités type NotebookLM / Perplexity pour `/student/workspace`.
Légende : ✅ livré · 🟡 partiel · ⬜ à faire

_Dernière mise à jour : 3 août 2026_

## 0. Évolutions récentes (juillet – août 2026)
- ✅ Layout plein écran `100dvh` : composer de question toujours visible, sans scroll
- ✅ Historique de conversations persistant + partition par matière
- ✅ Panneau Sources : filtrage strict par matière, regroupement par type, grille de miniatures compacte
- ✅ Notes : affichage par icône de matière, détails au survol, regroupement par type
- ✅ Troncature façon ChatGPT (`shortTitle`) sur historique et notes
- ✅ Panneaux latéraux contraints (`minSize` / `maxSize`) pour maximiser le studio central
- ✅ Rendu mathématique KaTeX (remark-math / rehype-katex, normalisation LaTeX, pipes de tableaux)
- ✅ Génération d'images contextualisée par la conversation (fin des prompts génériques)
- ✅ Mode chat transparent (préférence mémorisée) + suppression du liseré au-dessus du composer
- ✅ Accueil personnalisé selon l'heure et le prénom de l'élève
- 🟡 Prochain chantier : refonte de la base de connaissances → voir `docs/KNOWLEDGE_HUB.md`

## 1. Sources & base de connaissances
- ✅ Sélection multi-sources (documents de l'élève)
- ✅ Upload de fichiers (PDF, DOCX, TXT, MD) + extraction de texte
- ✅ Filtrage par matière (espace dédié par matière)
- ✅ **Auto-retrieval** : sans sélection, l'IA classe toute la base et cite les sources trouvées
- ✅ Recherche web (toggle) avec citations d'URL
- ⬜ Ajout d'une source par URL / YouTube (transcript)
- ⬜ Coller du texte brut comme source
- ⬜ Recherche plein texte dans les sources
- ⬜ Résumé automatique par source (aperçu au survol)

## 2. Chat
- ✅ Chat multi-tours persistant (threads, routes `/student/workspace/:threadId`)
- ✅ Citations `[n]` cliquables avec panneau de sources
- ✅ Mise en forme documentation (titres, tableaux, code, "À retenir")
- ✅ Dictée vocale (speech-to-text serveur)
- ✅ Lecture à voix haute des réponses (TTS)
- ✅ Copier / enregistrer une réponse en note
- ✅ Questions suggérées au démarrage
- ⬜ Streaming token par token
- ⬜ Régénérer / brancher (variantes de réponse)
- ⬜ Épingler des messages

## 3. Studio (génération)
- ✅ Résumé structuré
- ✅ FAQ
- ✅ Plan d'étude 7 jours
- ✅ Carte mentale
- ✅ Présentation (slides navigables)
- ✅ Flashcards (recto/verso)
- ✅ Quiz interactif noté
- ✅ Glossaire
- ✅ Document de synthèse (briefing)
- ✅ Chronologie
- ✅ Rapport détaillé
- ✅ Script de podcast
- ✅ Génération d'images / schémas pédagogiques
- ⬜ Podcast audio (TTS deux voix, ElevenLabs)
- ⬜ Export PDF / PPTX / Anki

## 4. Interface
- ✅ Plein écran (LaboShell), panneaux latéraux masquables
- ✅ Panneaux redimensionnables — le chat occupe tout l'espace libéré
- ✅ Barre d'outils complète autour du champ de question
- ⬜ Mode focus / plein écran lecture
- ⬜ Thème sombre dédié
- ⬜ Raccourcis clavier (⌘K)

## 5. Collaboration & analytics
- ✅ Journalisation des sessions d'apprentissage (`record_learning_session`)
- ⬜ Partage d'un espace avec la classe / le professeur
- ⬜ Notes collaboratives
- ⬜ Statistiques d'usage par matière
