import { ExternalLink, GraduationCap } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const RESOURCES = [
  {
    name: "Sen Exercice",
    url: "https://senexercice.com",
    desc: { fr: "Exercices et corrigés du BAC sénégalais", en: "Exercises and solutions for the Senegalese BAC" },
    emoji: "📝",
  },
  {
    name: "Examen.sn",
    url: "https://examen.sn",
    desc: { fr: "Sujets d'examens officiels (BAC, BFEM)", en: "Official exam papers (BAC, BFEM)" },
    emoji: "📄",
  },
  {
    name: "MEN Sénégal",
    url: "https://www.education.sn",
    desc: { fr: "Ministère de l'Éducation nationale du Sénégal", en: "Senegal Ministry of Education" },
    emoji: "🏛️",
  },
  {
    name: "Espace Mathématique",
    url: "https://espacemaths.com",
    desc: { fr: "Cours et exercices de maths pour le lycée", en: "Math courses and exercises for high school" },
    emoji: "📐",
  },
  {
    name: "SchoolMouv Afrique",
    url: "https://www.schoolmouv.fr",
    desc: { fr: "Vidéos et fiches de révision toutes matières", en: "Revision videos and sheets for all subjects" },
    emoji: "🎬",
  },
  {
    name: "Cours Sénégal (YouTube)",
    url: "https://www.youtube.com/results?search_query=cours+terminale+sénégal",
    desc: { fr: "Chaînes YouTube éducatives sénégalaises", en: "Senegalese educational YouTube channels" },
    emoji: "▶️",
  },
  {
    name: "KhanAcademy (Français)",
    url: "https://fr.khanacademy.org",
    desc: { fr: "Cours gratuits en maths, sciences et plus", en: "Free courses in math, science and more" },
    emoji: "🎓",
  },
  {
    name: "Bibliothèque numérique UCAD",
    url: "https://bibnum.ucad.sn",
    desc: { fr: "Mémoires et thèses de l'Université Cheikh Anta Diop", en: "Theses from Cheikh Anta Diop University" },
    emoji: "📚",
  },
];

const RecommendedResources = () => {
  const { lang } = useLanguage();

  return (
    <div className="bg-card rounded-xl border p-6">
      <div className="flex items-center gap-2 mb-4">
        <GraduationCap className="h-5 w-5 text-primary" />
        <h3 className="font-display font-bold text-lg">
          {lang === "fr" ? "Ressources recommandées" : "Recommended Resources"}
        </h3>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        {lang === "fr"
          ? "Sites éducatifs officiels et reconnus pour préparer le BAC sénégalais"
          : "Official and recognized educational sites to prepare for the Senegalese BAC"}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {RESOURCES.map((r) => (
          <a
            key={r.name}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 p-3 rounded-lg border hover:border-primary/50 hover:bg-secondary/50 transition-all group"
          >
            <span className="text-xl">{r.emoji}</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm flex items-center gap-1">
                {r.name}
                <ExternalLink className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </p>
              <p className="text-xs text-muted-foreground">{r.desc[lang]}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};

export default RecommendedResources;
