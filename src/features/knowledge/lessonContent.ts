import { getSubjectLabel } from "@/constants/subjects";

export interface LessonChapter {
  id: string;
  title: string;
  body: string; // markdown + LaTeX
}

export interface LessonDoc {
  title: string;
  author: string;
  chapters: LessonChapter[];
}

const KEY = (id: string) => `revizia-lesson-${id}`;

const mathSample = (subject: string) => {
  if (subject === "mathematiques")
    return `On rappelle la définition de la dérivée :\n\n$$f'(a)=\\lim_{h\\to 0}\\frac{f(a+h)-f(a)}{h}$$\n\nExemple : si $f(x)=x^{3}-2x$, alors $f'(x)=3x^{2}-2$.`;
  if (subject === "physique-chimie")
    return `Deuxième loi de Newton :\n\n$$\\sum \\vec{F}=m\\,\\vec{a}$$\n\nÉnergie mécanique : $E_m = E_c + E_{pp} = \\tfrac{1}{2}mv^{2}+mgz$.`;
  if (subject === "svt")
    return `Bilan de la respiration cellulaire :\n\n$$C_6H_{12}O_6 + 6\\,O_2 \\rightarrow 6\\,CO_2 + 6\\,H_2O + \\text{énergie}$$`;
  return `Point clé à retenir, avec une notation formelle :\n\n$$\\text{Idée} = \\text{Problème} + \\text{Méthode} + \\text{Preuve}$$`;
};

/** Contenu de démonstration structuré en chapitres, avec support LaTeX. */
export const buildLesson = (opts: {
  id: string;
  title: string;
  subject: string;
  author: string;
  lang: "fr" | "en";
}): LessonDoc => {
  const { id, title, subject, author, lang } = opts;
  const stored = localStorage.getItem(KEY(id));
  if (stored) {
    try {
      return JSON.parse(stored) as LessonDoc;
    } catch {
      /* ignore */
    }
  }
  const label = getSubjectLabel(subject, lang);
  const fr = lang === "fr";
  return {
    title,
    author,
    chapters: [
      {
        id: "intro",
        title: fr ? "1. Introduction & objectifs" : "1. Introduction & goals",
        body: fr
          ? `## Pourquoi ce cours ?\n\nCe cours de **${label}** pose les bases nécessaires pour la suite du programme.\n\n### Objectifs\n- Comprendre les notions fondamentales\n- Savoir appliquer la méthode sur un exercice type\n- Réinvestir en devoir surveillé\n\n> Prends des notes dans la marge : chaque chapitre est ré-utilisable dans l'espace de travail.`
          : `## Why this lesson?\n\nThis **${label}** lesson lays the required foundations.\n\n### Goals\n- Understand core notions\n- Apply the method on a typical exercise\n- Reuse it during assessments`,
      },
      {
        id: "notions",
        title: fr ? "2. Notions clés" : "2. Key notions",
        body: `${mathSample(subject)}\n\n| ${fr ? "Notion" : "Notion"} | ${fr ? "Définition" : "Definition"} |\n| --- | --- |\n| A | ${fr ? "Première définition essentielle" : "First essential definition"} |\n| B | ${fr ? "Deuxième définition essentielle" : "Second essential definition"} |`,
      },
      {
        id: "methode",
        title: fr ? "3. Méthode pas à pas" : "3. Step-by-step method",
        body: fr
          ? `1. Lire l'énoncé et identifier les données.\n2. Écrire la relation utile.\n3. Isoler l'inconnue puis vérifier l'homogénéité.\n4. Conclure par une phrase.\n\n**Astuce :** vérifie toujours l'ordre de grandeur du résultat.`
          : `1. Read and identify data.\n2. Write the useful relation.\n3. Isolate the unknown and check units.\n4. Conclude with a sentence.`,
      },
      {
        id: "exercices",
        title: fr ? "4. Exercices d'application" : "4. Practice",
        body: fr
          ? `**Exercice 1.** Montrer que la propriété est vérifiée pour tout $n\\in\\mathbb{N}$.\n\n**Exercice 2.** Déterminer la valeur de $x$ telle que $2x+5=17$.\n\n**Exercice 3.** Rédiger une synthèse de 10 lignes du chapitre.`
          : `**Exercise 1.** Prove the property for all $n\\in\\mathbb{N}$.\n\n**Exercise 2.** Solve $2x+5=17$.`,
      },
      {
        id: "synthese",
        title: fr ? "5. Synthèse" : "5. Summary",
        body: fr
          ? `- L'essentiel tient en trois idées.\n- Les erreurs classiques viennent d'une mauvaise lecture de l'énoncé.\n- Révise avec les fiches et le quiz du module.`
          : `- Three core ideas.\n- Most mistakes come from misreading the statement.\n- Revise with the module quiz.`,
      },
    ],
  };
};

export const saveLesson = (id: string, doc: LessonDoc) =>
  localStorage.setItem(KEY(id), JSON.stringify(doc));

export const lessonToMarkdown = (doc: LessonDoc) =>
  `# ${doc.title}\n\n${doc.chapters.map((c) => `## ${c.title}\n\n${c.body}`).join("\n\n")}`;
