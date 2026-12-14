import { TERMINALE_SUBJECTS } from "@/constants/subjects";

export type ResourceScope = "national" | "school" | "teacher" | "personal";
export type ResourceKind = "pdf" | "doc" | "image" | "audio" | "note" | "video";

export interface KnowledgeResource {
  id: string;
  title: string;
  description: string;
  subject: string;
  scope: ResourceScope;
  kind: ResourceKind;
  author: string;
  updatedAt: string; // ISO
  minutes: number;
}

export const SCOPES: {
  id: ResourceScope;
  fr: string;
  en: string;
  emoji: string;
  descFr: string;
  descEn: string;
}[] = [
  {
    id: "national",
    fr: "Base nationale",
    en: "National library",
    emoji: "🏛️",
    descFr: "Programme officiel, annales et manuels validés",
    descEn: "Official curriculum, past papers and textbooks",
  },
  {
    id: "school",
    fr: "Base établissement",
    en: "School library",
    emoji: "🏫",
    descFr: "Ressources partagées par l'administration du lycée",
    descEn: "Resources shared by the school administration",
  },
  {
    id: "teacher",
    fr: "Base du professeur",
    en: "Teacher library",
    emoji: "👩‍🏫",
    descFr: "Cours numérisés et notes partagées après chaque séance",
    descEn: "Digitised lessons and notes shared after each class",
  },
  {
    id: "personal",
    fr: "Ma base personnelle",
    en: "My library",
    emoji: "🎒",
    descFr: "Tes documents, notes et générations IA",
    descEn: "Your own documents, notes and AI outputs",
  },
];

export const KIND_LABEL: Record<ResourceKind, { fr: string; en: string }> = {
  pdf: { fr: "PDF", en: "PDF" },
  doc: { fr: "Document", en: "Document" },
  image: { fr: "Schéma", en: "Diagram" },
  audio: { fr: "Audio", en: "Audio" },
  note: { fr: "Note", en: "Note" },
  video: { fr: "Vidéo", en: "Video" },
};

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

const seedFor = (subject: string, label: string): KnowledgeResource[] => [
  {
    id: `${subject}-nat-1`,
    title: `Programme officiel — ${label}`,
    description: "Référentiel Terminale, compétences et progression annuelle.",
    subject,
    scope: "national",
    kind: "pdf",
    author: "Ministère de l'Éducation nationale",
    updatedAt: daysAgo(120),
    minutes: 25,
  },
  {
    id: `${subject}-nat-2`,
    title: `Annales BAC — ${label} (2019-2025)`,
    description: "Sujets corrigés des sessions précédentes, par thème.",
    subject,
    scope: "national",
    kind: "pdf",
    author: "Office du Baccalauréat",
    updatedAt: daysAgo(60),
    minutes: 90,
  },
  {
    id: `${subject}-nat-3`,
    title: `Fiches méthode — ${label}`,
    description: "Méthodologie d'épreuve et erreurs fréquentes.",
    subject,
    scope: "national",
    kind: "doc",
    author: "Réseau national des inspecteurs",
    updatedAt: daysAgo(30),
    minutes: 15,
  },
  {
    id: `${subject}-sch-1`,
    title: `Planning des devoirs — ${label}`,
    description: "Calendrier des compositions du semestre.",
    subject,
    scope: "school",
    kind: "doc",
    author: "Administration du lycée",
    updatedAt: daysAgo(9),
    minutes: 5,
  },
  {
    id: `${subject}-sch-2`,
    title: `Banque de sujets internes — ${label}`,
    description: "Compositions des trois dernières années de l'établissement.",
    subject,
    scope: "school",
    kind: "pdf",
    author: "Cellule pédagogique",
    updatedAt: daysAgo(21),
    minutes: 45,
  },
  {
    id: `${subject}-tea-1`,
    title: `Cours numérisé — ${label}, chapitre en cours`,
    description: "Version numérique du cours dicté en classe.",
    subject,
    scope: "teacher",
    kind: "pdf",
    author: "Mme DIOUF",
    updatedAt: daysAgo(2),
    minutes: 35,
  },
  {
    id: `${subject}-tea-2`,
    title: `Note de séance — ${label}`,
    description: "Points clés et devoirs à préparer pour la prochaine séance.",
    subject,
    scope: "teacher",
    kind: "note",
    author: "Mme DIOUF",
    updatedAt: daysAgo(1),
    minutes: 4,
  },
  {
    id: `${subject}-tea-3`,
    title: `Schéma commenté — ${label}`,
    description: "Illustration annotée projetée en classe.",
    subject,
    scope: "teacher",
    kind: "image",
    author: "Mme DIOUF",
    updatedAt: daysAgo(6),
    minutes: 3,
  },
  {
    id: `${subject}-per-1`,
    title: `Mes notes de révision — ${label}`,
    description: "Synthèse personnelle générée depuis l'espace de travail.",
    subject,
    scope: "personal",
    kind: "note",
    author: "Moi",
    updatedAt: daysAgo(3),
    minutes: 8,
  },
  {
    id: `${subject}-per-2`,
    title: `Podcast de révision — ${label}`,
    description: "Résumé audio généré par ZIA pour réviser en déplacement.",
    subject,
    scope: "personal",
    kind: "audio",
    author: "ZIA",
    updatedAt: daysAgo(4),
    minutes: 12,
  },
];

export const DEMO_RESOURCES: KnowledgeResource[] = TERMINALE_SUBJECTS.flatMap((s) =>
  seedFor(s.id, s.fr),
);

export const resourcesFor = (subject: string) =>
  DEMO_RESOURCES.filter((r) => r.subject === subject);

export const countsFor = (subject: string) => {
  const list = resourcesFor(subject);
  return {
    total: list.length,
    national: list.filter((r) => r.scope === "national").length,
    school: list.filter((r) => r.scope === "school").length,
    teacher: list.filter((r) => r.scope === "teacher").length,
    personal: list.filter((r) => r.scope === "personal").length,
  };
};

/** Progression de démo, stable par matière. */
export const progressFor = (subject: string) => {
  let h = 0;
  for (let i = 0; i < subject.length; i++) h = (h * 31 + subject.charCodeAt(i)) % 97;
  return 18 + (h % 70);
};
