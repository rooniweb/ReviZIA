export type Language = "fr" | "en";

export const translations = {
  // Navbar
  nav: {
    features: { fr: "Fonctionnalités", en: "Features" },
    premium: { fr: "Premium", en: "Premium" },
    student: { fr: "Élève", en: "Student" },
    teacher: { fr: "Enseignant", en: "Teacher" },
    admin: { fr: "Admin", en: "Admin" },
    startFree: { fr: "Commencer", en: "Start Free" },
    studentDashboard: { fr: "Espace Élève", en: "Student Dashboard" },
    teacherDashboard: { fr: "Tableau Enseignant", en: "Teacher Dashboard" },
    adminDashboard: { fr: "Tableau Admin", en: "Admin Dashboard" },
  },

  // Hero
  hero: {
    badge: { fr: "Sénégal Vision 2050 · Infrastructure Éducative", en: "Senegal Vision 2050 · Education Infrastructure" },
    titleStart: { fr: "L'apprentissage par l'IA pour ", en: "AI-powered learning for the " },
    titleHighlight: { fr: "l'avenir de l'Afrique", en: "future of Africa" },
    description: {
      fr: "Une infrastructure éducative flexible conçue pour les lycées africains. Apprentissage IA personnalisé, analyses à l'échelle de l'école et fonctionnalités premium — en commençant par le Sénégal.",
      en: "A flexible educational infrastructure designed for African high schools. Personalized AI learning, school-wide analytics, and premium student features — starting with Senegal.",
    },
    startFree: { fr: "Commencer Gratuitement", en: "Start Free" },
    bringToSchool: { fr: "Apporter RéviZIA à votre École", en: "Bring RéviZIA to your School" },
    students: { fr: "Élèves", en: "Students" },
    schools: { fr: "Écoles", en: "Schools" },
    passRate: { fr: "Taux de réussite", en: "Pass rate" },
  },

  // Problem Section
  problem: {
    badge: { fr: "Le Défi", en: "The Challenge" },
    title: { fr: "La crise de la préparation aux examens", en: "The crisis in exam preparation" },
    description: {
      fr: "Les systèmes éducatifs africains font face à des défis systémiques nécessitant un nouveau type d'infrastructure.",
      en: "African education systems face systemic challenges that require a new kind of infrastructure.",
    },
    items: [
      {
        title: { fr: "Méthodes de préparation obsolètes", en: "Outdated Preparation Methods" },
        description: {
          fr: "Les élèves s'appuient sur la mémorisation passive sans accompagnement personnalisé ni feedback.",
          en: "Students rely on passive memorization with no personalized guidance or feedback loops.",
        },
      },
      {
        title: { fr: "Faible taux de réussite", en: "Low Pass Rates" },
        description: {
          fr: "Beaucoup d'élèves échouent aux examens nationaux faute d'outils d'étude structurés et adaptatifs.",
          en: "Many students fail national exams due to lack of structured, adaptive study tools.",
        },
      },
      {
        title: { fr: "Aucune visibilité à l'échelle de l'école", en: "No School-wide Visibility" },
        description: {
          fr: "Les enseignants et administrateurs manquent de données en temps réel sur la performance et l'engagement.",
          en: "Teachers and administrators lack real-time data on student performance and engagement.",
        },
      },
      {
        title: { fr: "Accès limité aux ressources de qualité", en: "Limited Access to Quality Resources" },
        description: {
          fr: "Le contenu éducatif premium est rare et inégalement réparti selon les régions.",
          en: "Premium educational content is scarce and unevenly distributed across regions.",
        },
      },
    ],
  },

  // Features Section
  features: {
    badge: { fr: "Fonctionnalités", en: "Platform Features" },
    title: { fr: "Tout ce dont les écoles ont besoin, en un seul endroit", en: "Everything schools need, in one place" },
    description: {
      fr: "Du tutorat IA personnalisé aux analyses à l'échelle de l'école — RéviZIA est une infrastructure éducative complète.",
      en: "From personalized AI tutoring to school-wide analytics — RéviZIA is a complete educational infrastructure.",
    },
    items: [
      { title: { fr: "Apprentissage IA personnalisé", en: "Personalized AI Learning" }, description: { fr: "Des parcours d'étude adaptatifs qui comprennent les forces et faiblesses de chaque élève.", en: "Adaptive study paths that understand each student's strengths and weaknesses." } },
      { title: { fr: "Analyses à l'échelle de l'école", en: "School-wide Analytics" }, description: { fr: "Tableaux de bord en temps réel pour les enseignants et administrateurs.", en: "Real-time dashboards for teachers and administrators to track performance." } },
      { title: { fr: "Intelligence Documentaire", en: "Document Intelligence" }, description: { fr: "Téléchargez un document et générez instantanément quiz, flashcards et résumés.", en: "Upload any document and instantly generate quizzes, flashcards, and summaries." } },
      { title: { fr: "Cours Podcast IA", en: "AI Podcast Lessons" }, description: { fr: "Transformez vos supports d'étude en leçons audio captivantes.", en: "Transform study materials into engaging audio lessons for on-the-go learning." } },
      { title: { fr: "Prédiction d'examen", en: "Exam Prediction" }, description: { fr: "Prédictions de performance par l'IA pour concentrer la préparation là où ça compte.", en: "AI-powered performance predictions to focus preparation where it matters most." } },
      { title: { fr: "Quiz gamifiés", en: "Gamified Quizzes" }, description: { fr: "Systèmes d'XP, séries et classements qui rendent l'étude addictive.", en: "XP systems, streaks, and leaderboards that make studying addictive." } },
      { title: { fr: "Niveau institutionnel", en: "Institutional Grade" }, description: { fr: "Conçu pour les écoles avec gestion des rôles, des classes et conformité.", en: "Built for schools with role-based access, class management, and compliance." } },
      { title: { fr: "Fait pour l'Afrique", en: "Made for Africa" }, description: { fr: "Conçu pour les environnements à faible bande passante avec des capacités hors ligne.", en: "Designed for low-bandwidth environments with offline-first capabilities." } },
    ],
  },

  // Premium Section
  premium: {
    badge: { fr: "Premium", en: "Premium" },
    titleStart: { fr: "Libérez tout votre ", en: "Unlock your full " },
    titleHighlight: { fr: "potentiel", en: "potential" },
    description: {
      fr: "Les élèves Premium accèdent à des fonctionnalités IA avancées qui améliorent considérablement la préparation aux examens.",
      en: "Premium students get access to advanced AI features that dramatically improve exam preparation and performance.",
    },
    features: [
      { fr: "Explications IA avancées avec raisonnement étape par étape", en: "Advanced AI explanations with step-by-step reasoning" },
      { fr: "Analyses de performance approfondies", en: "Deeper performance analytics & insights" },
      { fr: "Génération de plan d'apprentissage personnalisé", en: "Personalized learning plan generation" },
      { fr: "Génération de podcasts IA à partir des supports d'étude", en: "AI podcast generation from study materials" },
      { fr: "Prédiction de performance aux examens", en: "Exam performance prediction" },
      { fr: "Support prioritaire & accès anticipé aux nouvelles fonctionnalités", en: "Priority support & early access to features" },
    ],
    startTrial: { fr: "Essai Gratuit", en: "Start Free Trial" },
    cardTitle: { fr: "RéviZIA Premium", en: "RéviZIA Premium" },
    cardSubtitle: { fr: "Pour les élèves ambitieux", en: "For ambitious students" },
    aiStudyScore: { fr: "Score IA d'étude", en: "AI Study Score" },
    examReadiness: { fr: "Préparation examen", en: "Exam Readiness" },
    predictedGrade: { fr: "Note prédite", en: "Predicted Grade" },
    topicsMastered: { fr: "Sujets maîtrisés", en: "Topics Mastered" },
  },

  // CTA Section
  cta: {
    title: { fr: "Prêt à transformer l'éducation ?", en: "Ready to transform education?" },
    description: {
      fr: "Rejoignez des milliers d'élèves et d'écoles à travers le Sénégal construisant un avenir meilleur grâce à l'apprentissage par l'IA.",
      en: "Join thousands of students and schools across Senegal building a brighter future with AI-powered learning.",
    },
    startFree: { fr: "Commencer Gratuitement", en: "Start Free" },
    bringToSchool: { fr: "Apporter RéviZIA à votre École", en: "Bring RéviZIA to your School" },
  },

  // Footer
  footer: {
    description: {
      fr: "Infrastructure d'apprentissage par l'IA pour l'avenir de l'éducation africaine.",
      en: "AI-powered learning infrastructure for the future of African education.",
    },
    platform: { fr: "Plateforme", en: "Platform" },
    studentSpace: { fr: "Espace Élève", en: "Student Space" },
    teacherDashboard: { fr: "Tableau Enseignant", en: "Teacher Dashboard" },
    adminDashboard: { fr: "Tableau Admin", en: "Admin Dashboard" },
    resources: { fr: "Ressources", en: "Resources" },
    documentation: { fr: "Documentation", en: "Documentation" },
    apiReference: { fr: "Référence API", en: "API Reference" },
    helpCenter: { fr: "Centre d'aide", en: "Help Center" },
    company: { fr: "Entreprise", en: "Company" },
    about: { fr: "À propos", en: "About" },
    careers: { fr: "Carrières", en: "Careers" },
    contact: { fr: "Contact", en: "Contact" },
    copyright: { fr: "© 2025 RéviZIA. Sénégal Vision 2050.", en: "© 2025 RéviZIA. Senegal Vision 2050." },
    privacy: { fr: "Confidentialité", en: "Privacy" },
    terms: { fr: "Conditions", en: "Terms" },
  },

  // Rankings
  rankings: {
    title: { fr: "Classement", en: "Rankings" },
    subtitle: { fr: "Grimpe dans le classement en gagnant des Battles !", en: "Climb the rankings by winning Battles!" },
    yourPosition: { fr: "Ta position (Général)", en: "Your position (Overall)" },
    class: { fr: "Classe", en: "Class" },
    school: { fr: "École", en: "School" },
    regional: { fr: "Régional", en: "Regional" },
    national: { fr: "National", en: "National" },
    international: { fr: "🌍 Internat.", en: "🌍 Internat." },
    classRanking: { fr: "Classement de ta classe :", en: "Your class ranking:" },
    schoolRanking: { fr: "Classement de ton établissement :", en: "Your school ranking:" },
    regionalRanking: { fr: "Classement régional :", en: "Regional ranking:" },
    nationalRanking: { fr: "Classement général national", en: "National overall ranking" },
    internationalRanking: { fr: "🌍 Classement international — Élèves de la sous-région", en: "🌍 International ranking — Sub-region students" },
    noData: { fr: "Aucune donnée disponible", en: "No data available" },
    you: { fr: "(Toi)", en: "(You)" },
    win: { fr: "victoire", en: "win" },
    viewProfile: { fr: "Voir le profil", en: "View profile" },
  },

  // Battle
  battle: {
    title: { fr: "Battle Mode", en: "Battle Mode" },
    subtitle: { fr: "Affronte un adversaire en temps réel dans un duel de connaissances !", en: "Face an opponent in a real-time knowledge duel!" },
    randomOpponent: { fr: "Adversaire aléatoire", en: "Random opponent" },
    searching: { fr: "Recherche en cours...", en: "Searching..." },
    orChoose: { fr: "ou choisis ton adversaire", en: "or choose your opponent" },
    chooseOpponent: { fr: "Choisir un adversaire", en: "Choose an opponent" },
    hideList: { fr: "Masquer la liste", en: "Hide list" },
    searchPlaceholder: { fr: "Rechercher par nom, école, pays...", en: "Search by name, school, country..." },
    opponentFound: { fr: "Adversaire trouvé !", en: "Opponent found!" },
    level: { fr: "Niveau", en: "Level" },
    viewRankings: { fr: "Voir le Classement", en: "View Rankings" },
    victory: { fr: "Victoire ! 🎉", en: "Victory! 🎉" },
    draw: { fr: "Égalité !", en: "Draw!" },
    defeat: { fr: "Défaite 😔", en: "Defeat 😔" },
    victoryMsg: { fr: "Bravo, tu as dominé ce duel !", en: "Well done, you dominated this duel!" },
    drawMsg: { fr: "Match serré !", en: "Close match!" },
    defeatMsg: { fr: "Ne lâche rien, retente ta chance !", en: "Don't give up, try again!" },
    you: { fr: "Toi", en: "You" },
    accuracy: { fr: "Précision", en: "Accuracy" },
    xpEarned: { fr: "XP Gagnés", en: "XP Earned" },
    questions: { fr: "Questions", en: "Questions" },
    newBattle: { fr: "Nouveau Battle", en: "New Battle" },
    nextQuestion: { fr: "Question Suivante", en: "Next Question" },
    seeResults: { fr: "Voir Résultats", en: "See Results" },
    answered: { fr: "a répondu", en: "answered" },
    challenge: { fr: "Défier", en: "Challenge" },
  },

  // Player Profile
  playerProfile: {
    backToRankings: { fr: "Retour au classement", en: "Back to rankings" },
    notFound: { fr: "Joueur introuvable", en: "Player not found" },
    back: { fr: "Retour", en: "Back" },
    ranking: { fr: "Classement", en: "Ranking" },
    levelLabel: { fr: "Niveau", en: "Level" },
    battlesPlayed: { fr: "Battles joués", en: "Battles played" },
    victories: { fr: "Victoires", en: "Victories" },
    winRate: { fr: "Taux de victoire", en: "Win rate" },
    totalXP: { fr: "XP Total", en: "Total XP" },
    battleRecord: { fr: "Bilan des combats", en: "Battle Record" },
    wins: { fr: "Victoires", en: "Wins" },
    losses: { fr: "Défaites", en: "Losses" },
    challengePlayer: { fr: "Défier", en: "Challenge" },
    rankLegend: { fr: "Légende", en: "Legend" },
    rankMaster: { fr: "Maître", en: "Master" },
    rankExpert: { fr: "Expert", en: "Expert" },
    rankChallenger: { fr: "Challenger", en: "Challenger" },
    rankBeginner: { fr: "Débutant", en: "Beginner" },
  },

  // Dashboard Layout
  dashboard: {
    studentSpace: { fr: "Espace Élève", en: "Student Space" },
    teacherDashboard: { fr: "Tableau Enseignant", en: "Teacher Dashboard" },
    adminDashboard: { fr: "Tableau Admin", en: "Admin Dashboard" },
    dashboard: { fr: "Tableau de bord", en: "Dashboard" },
    documents: { fr: "Documents", en: "Documents" },
    quiz: { fr: "Quiz", en: "Quiz" },
    knowledgeBase: { fr: "Base de connaissances", en: "Knowledge Base" },
    analytics: { fr: "Analytique", en: "Analytics" },
    achievements: { fr: "Réalisations", en: "Achievements" },
    students: { fr: "Élèves", en: "Students" },
    assignments: { fr: "Devoirs", en: "Assignments" },
    performance: { fr: "Performance", en: "Performance" },
    schools: { fr: "Écoles", en: "Schools" },
    users: { fr: "Utilisateurs", en: "Users" },
    settings: { fr: "Paramètres", en: "Settings" },
    backToHome: { fr: "Retour à l'accueil", en: "Back to Home" },
  },
} as const;

export type TranslationKey = keyof typeof translations;

export function t(obj: { fr: string; en: string }, lang: Language): string {
  return obj[lang];
}
