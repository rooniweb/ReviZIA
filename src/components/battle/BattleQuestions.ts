export interface BattleQuestion {
  question: string;
  options: string[];
  correct: number;
  subject: string;
}

export const battleQuestions: BattleQuestion[] = [
  // Mathématiques
  {
    question: "Quelle est la dérivée de f(x) = 3x² + 2x ?",
    options: ["6x + 2", "6x", "3x + 2", "6x² + 2"],
    correct: 0,
    subject: "Mathématiques",
  },
  {
    question: "Quelle est la limite de (sin x)/x quand x tend vers 0 ?",
    options: ["0", "1", "∞", "Indéterminée"],
    correct: 1,
    subject: "Mathématiques",
  },
  {
    question: "Combien vaut la somme des angles d'un triangle ?",
    options: ["90°", "180°", "270°", "360°"],
    correct: 1,
    subject: "Mathématiques",
  },
  // Géographie
  {
    question: "Quelle est la capitale du Sénégal ?",
    options: ["Saint-Louis", "Thiès", "Dakar", "Ziguinchor"],
    correct: 2,
    subject: "Géographie",
  },
  {
    question: "Quel est le plus long fleuve d'Afrique ?",
    options: ["Le Congo", "Le Niger", "Le Nil", "Le Zambèze"],
    correct: 2,
    subject: "Géographie",
  },
  // Littérature
  {
    question: "Qui a écrit 'Les Bouts de bois de Dieu' ?",
    options: ["Léopold Sédar Senghor", "Ousmane Sembène", "Mariama Bâ", "Cheikh Anta Diop"],
    correct: 1,
    subject: "Littérature",
  },
  {
    question: "Qui a écrit 'Une si longue lettre' ?",
    options: ["Aminata Sow Fall", "Mariama Bâ", "Ken Bugul", "Fatou Diome"],
    correct: 1,
    subject: "Littérature",
  },
  // Physique
  {
    question: "Quelle est la formule de la force ?",
    options: ["F = m/a", "F = m × a", "F = m + a", "F = a/m"],
    correct: 1,
    subject: "Physique",
  },
  {
    question: "Quelle est la vitesse de la lumière dans le vide ?",
    options: ["300 000 m/s", "3 000 000 m/s", "300 000 000 m/s", "30 000 000 m/s"],
    correct: 2,
    subject: "Physique",
  },
  // Histoire
  {
    question: "En quelle année le Sénégal a-t-il obtenu son indépendance ?",
    options: ["1958", "1960", "1962", "1956"],
    correct: 1,
    subject: "Histoire",
  },
  {
    question: "Qui a été le premier président du Ghana ?",
    options: ["Jerry Rawlings", "Kwame Nkrumah", "John Kufuor", "Kofi Busia"],
    correct: 1,
    subject: "Histoire",
  },
  // Actualité mondiale
  {
    question: "Quel pays accueille le siège de l'Union Africaine ?",
    options: ["Kenya", "Afrique du Sud", "Éthiopie", "Nigéria"],
    correct: 2,
    subject: "Actualité mondiale",
  },
  {
    question: "Combien de pays font partie de la CEDEAO ?",
    options: ["12", "15", "17", "20"],
    correct: 1,
    subject: "Actualité mondiale",
  },
  {
    question: "Quel est le principal gaz responsable de l'effet de serre ?",
    options: ["L'oxygène", "Le méthane", "Le dioxyde de carbone", "L'azote"],
    correct: 2,
    subject: "Actualité mondiale",
  },
  {
    question: "Quel pays africain est le plus grand producteur de pétrole ?",
    options: ["Angola", "Algérie", "Nigéria", "Libye"],
    correct: 2,
    subject: "Actualité mondiale",
  },
  {
    question: "En quelle année les Objectifs de Développement Durable (ODD) ont-ils été adoptés par l'ONU ?",
    options: ["2010", "2012", "2015", "2020"],
    correct: 2,
    subject: "Actualité mondiale",
  },
  {
    question: "Quelle organisation internationale s'occupe de la santé mondiale ?",
    options: ["UNESCO", "UNICEF", "OMS", "FAO"],
    correct: 2,
    subject: "Actualité mondiale",
  },
  {
    question: "Quel pays a le plus grand PIB en Afrique de l'Ouest ?",
    options: ["Ghana", "Sénégal", "Côte d'Ivoire", "Nigéria"],
    correct: 3,
    subject: "Actualité mondiale",
  },
  {
    question: "Quelle monnaie est utilisée par la plupart des pays d'Afrique de l'Ouest francophone ?",
    options: ["Le Naira", "Le Cedi", "Le Franc CFA", "Le Dalasi"],
    correct: 2,
    subject: "Actualité mondiale",
  },
  // Sciences
  {
    question: "Quelle est la formule chimique de l'eau ?",
    options: ["CO₂", "H₂O", "NaCl", "O₂"],
    correct: 1,
    subject: "Sciences",
  },
  {
    question: "Quel organe du corps humain produit l'insuline ?",
    options: ["Le foie", "Le pancréas", "Les reins", "L'estomac"],
    correct: 1,
    subject: "Sciences",
  },
];

/** Returns a random subset of n questions from the pool */
export const getRandomQuestions = (n: number = 5): BattleQuestion[] => {
  const shuffled = [...battleQuestions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
};
