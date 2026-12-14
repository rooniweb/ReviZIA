/** Données de démo de « l'univers » d'un module : notes de cours, tickets, objectifs. */

export interface CourseNote {
  id: string;
  title: string;
  author: string;
  date: string;
  excerpt: string;
  tags: string[];
}

export interface ModuleTicket {
  id: string;
  title: string;
  kind: "question" | "devoir" | "correction" | "annonce";
  status: "open" | "progress" | "done";
  due?: string;
  from: string;
}

export interface ModuleObjective {
  id: string;
  label: string;
  progress: number;
  deadline: string;
}

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
  return h;
};

const fmt = (d: number) =>
  new Date(Date.now() + d * 86400000).toISOString();

export const notesFor = (subject: string, label: string): CourseNote[] => [
  {
    id: `${subject}-n1`,
    title: `Séance du jour — ${label}`,
    author: "Mme DIOUF",
    date: fmt(-1),
    excerpt:
      "Points clés dictés en classe, définitions à retenir et exercices d'application à préparer.",
    tags: ["cours", "à réviser"],
  },
  {
    id: `${subject}-n2`,
    title: `Synthèse du chapitre — ${label}`,
    author: "Moi",
    date: fmt(-4),
    excerpt: "Fiche personnelle générée depuis l'espace de travail, avec schéma de synthèse.",
    tags: ["fiche", "perso"],
  },
  {
    id: `${subject}-n3`,
    title: `Erreurs fréquentes — ${label}`,
    author: "ZIA",
    date: fmt(-7),
    excerpt: "Analyse de tes dernières évaluations : trois notions à consolider en priorité.",
    tags: ["IA", "remédiation"],
  },
];

export const ticketsFor = (subject: string, label: string): ModuleTicket[] => {
  const h = hash(subject);
  return [
    {
      id: `${subject}-t1`,
      title: `Devoir maison — ${label}`,
      kind: "devoir",
      status: "open",
      due: fmt(3 + (h % 5)),
      from: "Mme DIOUF",
    },
    {
      id: `${subject}-t2`,
      title: "Question posée en classe : reprise de l'exercice 4",
      kind: "question",
      status: "progress",
      from: "Moi",
    },
    {
      id: `${subject}-t3`,
      title: "Correction de la composition n°2 disponible",
      kind: "correction",
      status: "done",
      from: "Mme DIOUF",
    },
    {
      id: `${subject}-t4`,
      title: "Sortie pédagogique : autorisation à rendre",
      kind: "annonce",
      status: "open",
      due: fmt(6),
      from: "Administration",
    },
  ];
};

export const objectivesFor = (subject: string, label: string): ModuleObjective[] => {
  const h = hash(subject);
  return [
    {
      id: `${subject}-o1`,
      label: `Terminer le chapitre en cours de ${label}`,
      progress: 30 + (h % 60),
      deadline: fmt(7),
    },
    {
      id: `${subject}-o2`,
      label: "Réussir 3 quiz d'affilée au-dessus de 15/20",
      progress: 20 + (h % 50),
      deadline: fmt(14),
    },
    {
      id: `${subject}-o3`,
      label: "Traiter 2 annales BAC en conditions réelles",
      progress: 10 + (h % 40),
      deadline: fmt(21),
    },
  ];
};

export const TICKET_LABEL: Record<
  ModuleTicket["kind"],
  { fr: string; en: string; emoji: string }
> = {
  question: { fr: "Question", en: "Question", emoji: "❓" },
  devoir: { fr: "Devoir", en: "Assignment", emoji: "📝" },
  correction: { fr: "Correction", en: "Feedback", emoji: "✅" },
  annonce: { fr: "Annonce", en: "Announcement", emoji: "📢" },
};

export const STATUS_LABEL: Record<ModuleTicket["status"], { fr: string; en: string }> = {
  open: { fr: "À faire", en: "To do" },
  progress: { fr: "En cours", en: "In progress" },
  done: { fr: "Terminé", en: "Done" },
};

/** Progression du programme : leçons ordonnées avec avancement, pour la jauge latérale. */
export interface ProgramLesson {
  id: string;
  index: number;
  title: string;
  progress: number; // 0-100
}

const LESSON_TITLES = [
  "Introduction et prérequis",
  "Notions fondamentales",
  "Méthodes et démonstrations",
  "Applications guidées",
  "Approfondissement",
  "Étude de cas",
  "Exercices type BAC",
  "Synthèse et révisions",
];

export const programFor = (subject: string, label: string): ProgramLesson[] => {
  const h = hash(subject);
  const done = 2 + (h % 4); // leçons terminées
  return LESSON_TITLES.map((t, i) => ({
    id: `${subject}-l${i + 1}`,
    index: i + 1,
    title: `${t} — ${label.split(" ")[0]}`,
    progress: i < done ? 100 : i === done ? 20 + (h % 60) : 0,
  }));
};
