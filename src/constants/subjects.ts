// Matières de Terminale au Sénégal (séries S, L, G)
export const TERMINALE_SUBJECTS = [
  { id: "mathematiques", fr: "Mathématiques", en: "Mathematics", emoji: "📐" },
  { id: "physique-chimie", fr: "Physique-Chimie", en: "Physics-Chemistry", emoji: "⚗️" },
  { id: "svt", fr: "Sciences de la Vie et de la Terre", en: "Life & Earth Sciences", emoji: "🧬" },
  { id: "philosophie", fr: "Philosophie", en: "Philosophy", emoji: "🤔" },
  { id: "francais", fr: "Français", en: "French", emoji: "📖" },
  { id: "anglais", fr: "Anglais", en: "English", emoji: "🇬🇧" },
  { id: "histoire-geo", fr: "Histoire-Géographie", en: "History-Geography", emoji: "🌍" },
  { id: "informatique", fr: "Informatique", en: "Computer Science", emoji: "💻" },
  { id: "economie", fr: "Sciences Économiques", en: "Economics", emoji: "📊" },
  { id: "comptabilite", fr: "Comptabilité-Gestion", en: "Accounting", emoji: "🧮" },
  { id: "espagnol", fr: "Espagnol", en: "Spanish", emoji: "🇪🇸" },
  { id: "arabe", fr: "Arabe", en: "Arabic", emoji: "🕌" },
  { id: "eps", fr: "Éducation Physique", en: "Physical Education", emoji: "🏃" },
  { id: "actualite", fr: "Culture Générale", en: "General Knowledge", emoji: "📰" },
] as const;

export type SubjectId = typeof TERMINALE_SUBJECTS[number]["id"];

export const getSubjectLabel = (id: string, lang: "fr" | "en"): string => {
  const subject = TERMINALE_SUBJECTS.find(s => s.id === id);
  return subject ? subject[lang] : id;
};

export const getSubjectEmoji = (id: string): string => {
  const subject = TERMINALE_SUBJECTS.find(s => s.id === id);
  return subject?.emoji || "📚";
};
