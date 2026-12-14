import { useState, useMemo, useRef } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Timer, CheckCircle, XCircle, Star, Brain, ArrowRight, Trophy, Shuffle, ChevronLeft } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { TERMINALE_SUBJECTS, getSubjectLabel, getSubjectEmoji } from "@/constants/subjects";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface QuizQuestion {
  id: number;
  subject: string;
  topic: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  xp: number;
}

const allQuestions: QuizQuestion[] = [
  // Mathématiques
  { id: 1, subject: "mathematiques", topic: "Algèbre", question: "Résoudre : 2x² + 5x - 3 = 0", options: ["x = 1/2 ou x = -3", "x = -1/2 ou x = 3", "x = 1 ou x = -3", "x = 2 ou x = -1.5"], correct: 0, explanation: "En utilisant la formule quadratique : x = (-5 ± √(25 + 24)) / 4 = (-5 ± 7) / 4. Donc x = 1/2 ou x = -3.", xp: 25 },
  { id: 2, subject: "mathematiques", topic: "Analyse", question: "Quelle est la dérivée de f(x) = 3x² + 2x ?", options: ["6x + 2", "6x", "3x + 2", "6x² + 2"], correct: 0, explanation: "f'(x) = 6x + 2 en appliquant les règles de dérivation.", xp: 20 },
  { id: 3, subject: "mathematiques", topic: "Limites", question: "Quelle est la limite de (sin x)/x quand x tend vers 0 ?", options: ["0", "1", "∞", "Indéterminée"], correct: 1, explanation: "C'est une limite fondamentale : lim(x→0) sin(x)/x = 1.", xp: 25 },
  { id: 4, subject: "mathematiques", topic: "Géométrie", question: "Combien vaut la somme des angles d'un triangle ?", options: ["90°", "180°", "270°", "360°"], correct: 1, explanation: "La somme des angles d'un triangle est toujours 180°.", xp: 15 },
  { id: 5, subject: "mathematiques", topic: "Suites", question: "La suite définie par Uₙ = 2ⁿ est :", options: ["Arithmétique", "Géométrique de raison 2", "Constante", "Ni l'un ni l'autre"], correct: 1, explanation: "Uₙ₊₁/Uₙ = 2ⁿ⁺¹/2ⁿ = 2, c'est géométrique de raison 2.", xp: 20 },

  // Physique-Chimie
  { id: 6, subject: "physique-chimie", topic: "Mécanique", question: "Quelle est la formule de la force selon Newton ?", options: ["F = m/a", "F = m × a", "F = m + a", "F = a/m"], correct: 1, explanation: "La deuxième loi de Newton : F = m × a.", xp: 20 },
  { id: 7, subject: "physique-chimie", topic: "Optique", question: "Quelle est la vitesse de la lumière dans le vide ?", options: ["300 000 m/s", "3 000 000 m/s", "300 000 000 m/s", "30 000 000 m/s"], correct: 2, explanation: "c ≈ 3 × 10⁸ m/s = 300 000 000 m/s.", xp: 20 },
  { id: 8, subject: "physique-chimie", topic: "Chimie organique", question: "Quelle est la formule chimique de l'eau ?", options: ["CO₂", "H₂O", "NaCl", "O₂"], correct: 1, explanation: "L'eau est composée de 2 atomes d'hydrogène et 1 d'oxygène : H₂O.", xp: 15 },
  { id: 9, subject: "physique-chimie", topic: "Mécanique", question: "Une balle lancée vers le haut à 20 m/s. Hauteur max ? (g = 10 m/s²)", options: ["10 m", "20 m", "30 m", "40 m"], correct: 1, explanation: "v² = u² - 2gh, à la hauteur max v = 0 : h = u²/(2g) = 400/20 = 20 m.", xp: 30 },

  // SVT
  { id: 10, subject: "svt", topic: "Biologie", question: "Quel organe du corps humain produit l'insuline ?", options: ["Le foie", "Le pancréas", "Les reins", "L'estomac"], correct: 1, explanation: "L'insuline est produite par les cellules bêta des îlots de Langerhans du pancréas.", xp: 20 },
  { id: 11, subject: "svt", topic: "Génétique", question: "Combien de chromosomes possède une cellule humaine normale ?", options: ["23", "44", "46", "48"], correct: 2, explanation: "Les cellules humaines contiennent 46 chromosomes (23 paires).", xp: 20 },
  { id: 12, subject: "svt", topic: "Écologie", question: "Quel est le principal gaz responsable de l'effet de serre ?", options: ["L'oxygène", "Le méthane", "Le dioxyde de carbone", "L'azote"], correct: 2, explanation: "Le CO₂ est le principal gaz à effet de serre d'origine humaine.", xp: 20 },

  // Philosophie
  { id: 13, subject: "philosophie", topic: "Éthique", question: "Qui a dit 'Je pense, donc je suis' ?", options: ["Platon", "Descartes", "Kant", "Sartre"], correct: 1, explanation: "René Descartes dans le Discours de la méthode (1637).", xp: 20 },
  { id: 14, subject: "philosophie", topic: "Politique", question: "Quel philosophe a écrit 'Le Contrat Social' ?", options: ["Voltaire", "Montesquieu", "Jean-Jacques Rousseau", "Diderot"], correct: 2, explanation: "Rousseau a publié Du contrat social en 1762.", xp: 25 },
  { id: 15, subject: "philosophie", topic: "Négritude", question: "Qui est le fondateur de la Négritude avec Césaire et Damas ?", options: ["Cheikh Anta Diop", "Léopold Sédar Senghor", "Frantz Fanon", "Amadou Hampâté Bâ"], correct: 1, explanation: "Senghor, Césaire et Damas sont les trois pères fondateurs de la Négritude.", xp: 25 },

  // Français / Littérature
  { id: 16, subject: "francais", topic: "Littérature africaine", question: "Qui a écrit 'Une si longue lettre' ?", options: ["Aminata Sow Fall", "Mariama Bâ", "Ken Bugul", "Fatou Diome"], correct: 1, explanation: "'Une si longue lettre' est un roman épistolaire de Mariama Bâ (1979).", xp: 20 },
  { id: 17, subject: "francais", topic: "Littérature africaine", question: "Qui a écrit 'Les Bouts de bois de Dieu' ?", options: ["Léopold Sédar Senghor", "Ousmane Sembène", "Mariama Bâ", "Cheikh Anta Diop"], correct: 1, explanation: "Ousmane Sembène a publié Les Bouts de bois de Dieu en 1960.", xp: 20 },
  { id: 18, subject: "francais", topic: "Grammaire", question: "Quel est le temps de 'Il eut mangé' ?", options: ["Passé simple", "Passé antérieur", "Plus-que-parfait", "Imparfait"], correct: 1, explanation: "'Il eut mangé' est au passé antérieur de l'indicatif.", xp: 20 },

  // Histoire-Géographie
  { id: 19, subject: "histoire-geo", topic: "Histoire du Sénégal", question: "En quelle année le Sénégal a-t-il obtenu son indépendance ?", options: ["1958", "1960", "1962", "1956"], correct: 1, explanation: "Le Sénégal a obtenu son indépendance le 4 avril 1960.", xp: 20 },
  { id: 20, subject: "histoire-geo", topic: "Géographie", question: "Quelle est la capitale du Sénégal ?", options: ["Saint-Louis", "Thiès", "Dakar", "Ziguinchor"], correct: 2, explanation: "Dakar est la capitale et la plus grande ville du Sénégal.", xp: 15 },
  { id: 21, subject: "histoire-geo", topic: "Géographie", question: "Quel est le plus long fleuve d'Afrique ?", options: ["Le Congo", "Le Niger", "Le Nil", "Le Zambèze"], correct: 2, explanation: "Le Nil mesure environ 6 650 km, c'est le plus long fleuve d'Afrique.", xp: 20 },
  { id: 22, subject: "histoire-geo", topic: "Histoire", question: "Qui a été le premier président du Ghana ?", options: ["Jerry Rawlings", "Kwame Nkrumah", "John Kufuor", "Kofi Busia"], correct: 1, explanation: "Kwame Nkrumah fut le premier président du Ghana en 1960.", xp: 25 },

  // Anglais
  { id: 23, subject: "anglais", topic: "Grammar", question: "Choose the correct form: 'If I ___ rich, I would travel.'", options: ["am", "were", "was", "be"], correct: 1, explanation: "In the second conditional, we use 'were' for all subjects.", xp: 20 },
  { id: 24, subject: "anglais", topic: "Vocabulary", question: "What is the synonym of 'ubiquitous'?", options: ["Rare", "Omnipresent", "Hidden", "Ancient"], correct: 1, explanation: "'Ubiquitous' means present everywhere, i.e., omnipresent.", xp: 20 },

  // Culture Générale / Actualité
  { id: 25, subject: "actualite", topic: "Organisations", question: "Quel pays accueille le siège de l'Union Africaine ?", options: ["Kenya", "Afrique du Sud", "Éthiopie", "Nigéria"], correct: 2, explanation: "Le siège de l'UA est à Addis-Abeba, en Éthiopie.", xp: 20 },
  { id: 26, subject: "actualite", topic: "CEDEAO", question: "Combien de pays font partie de la CEDEAO ?", options: ["12", "15", "17", "20"], correct: 1, explanation: "La CEDEAO compte 15 États membres.", xp: 20 },
  { id: 27, subject: "actualite", topic: "Économie", question: "Quel pays a le plus grand PIB en Afrique de l'Ouest ?", options: ["Ghana", "Sénégal", "Côte d'Ivoire", "Nigéria"], correct: 3, explanation: "Le Nigéria a le PIB le plus élevé en Afrique de l'Ouest.", xp: 20 },
  { id: 28, subject: "actualite", topic: "Monnaie", question: "Quelle monnaie est utilisée en Afrique de l'Ouest francophone ?", options: ["Le Naira", "Le Cedi", "Le Franc CFA", "Le Dalasi"], correct: 2, explanation: "Le Franc CFA (XOF) est la monnaie commune.", xp: 15 },
  { id: 29, subject: "actualite", topic: "ODD", question: "En quelle année les ODD ont-ils été adoptés par l'ONU ?", options: ["2010", "2012", "2015", "2020"], correct: 2, explanation: "Les 17 Objectifs de Développement Durable ont été adoptés en 2015.", xp: 20 },

  // Informatique
  { id: 30, subject: "informatique", topic: "Algorithmique", question: "Quelle est la complexité d'un tri à bulles ?", options: ["O(n)", "O(n log n)", "O(n²)", "O(1)"], correct: 2, explanation: "Le tri à bulles a une complexité en O(n²) dans le pire cas.", xp: 30 },
  { id: 31, subject: "informatique", topic: "Bases", question: "1 octet = combien de bits ?", options: ["4", "8", "16", "32"], correct: 1, explanation: "1 octet (byte) = 8 bits.", xp: 15 },
];

const QuizPage = () => {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [xp, setXp] = useState(0);
  const [finished, setFinished] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const subjectStatsRef = useRef<Record<string, { correct: number; total: number; topic: string }>>({});
  const quizStartedAtRef = useRef<number>(Date.now());

  const questions = useMemo(() => {
    if (!quizStarted) return [];
    let pool = selectedSubject
      ? allQuestions.filter(q => q.subject === selectedSubject)
      : [...allQuestions];
    // Shuffle and pick up to 10
    const shuffled = pool.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(10, shuffled.length));
  }, [selectedSubject, quizStarted]);

  const q = questions[currentQ];

  const handleStartQuiz = (subjectId: string | null) => {
    setSelectedSubject(subjectId);
    setQuizStarted(true);
    setCurrentQ(0);
    setSelected(null);
    setAnswered(false);
    setScore(0);
    setXp(0);
    setFinished(false);
    subjectStatsRef.current = {};
    quizStartedAtRef.current = Date.now();
  };

  const handleAnswer = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    const isCorrect = idx === q.correct;
    if (isCorrect) {
      setScore(s => s + 1);
      setXp(x => x + q.xp);
    }
    const subj = q.subject;
    const cur = subjectStatsRef.current[subj] ?? { correct: 0, total: 0, topic: q.topic };
    subjectStatsRef.current[subj] = {
      correct: cur.correct + (isCorrect ? 1 : 0),
      total: cur.total + 1,
      topic: q.topic,
    };
  };

  const persistQuizSessions = async () => {
    if (!user) return;
    const entries = Object.entries(subjectStatsRef.current);
    const totalDuration = Math.max(0, Math.round((Date.now() - quizStartedAtRef.current) / 1000));
    const perDur = entries.length > 0 ? Math.round(totalDuration / entries.length) : 0;
    await Promise.all(entries.map(([subject, s]) => {
      const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
      return supabase.rpc("record_learning_session", {
        _kind: "quiz",
        _subject: subject,
        _topic: s.topic,
        _score: pct,
        _duration_seconds: perDur,
        _payload: { correct: s.correct, total: s.total, mode: selectedSubject ? "subject" : "random" },
      });
    }));
  };

  const handleNext = () => {
    if (currentQ < questions.length - 1) {
      setCurrentQ(c => c + 1);
      setSelected(null);
      setAnswered(false);
    } else {
      setFinished(true);
      void persistQuizSessions();
    }
  };

  const handleBack = () => {
    setQuizStarted(false);
    setSelectedSubject(null);
    setFinished(false);
  };

  // Subject selection screen
  if (!quizStarted) {
    return (
      <DashboardLayout role="student">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="font-display text-3xl font-bold mb-2">
              {lang === "fr" ? "Quiz par matière" : "Quiz by Subject"}
            </h2>
            <p className="text-muted-foreground">
              {lang === "fr"
                ? "Choisis une matière ou lance un quiz aléatoire sur toutes les matières !"
                : "Pick a subject or start a random quiz across all subjects!"}
            </p>
          </div>

          {/* Random quiz button */}
          <button
            onClick={() => handleStartQuiz(null)}
            className="w-full mb-6 p-5 rounded-xl bg-gradient-to-r from-primary to-primary/80 text-primary-foreground flex items-center justify-center gap-3 hover:opacity-90 transition-opacity shadow-lg"
          >
            <Shuffle className="h-6 w-6" />
            <div className="text-left">
              <p className="font-display font-bold text-lg">
                {lang === "fr" ? "Quiz Aléatoire" : "Random Quiz"}
              </p>
              <p className="text-sm opacity-80">
                {lang === "fr" ? "10 questions de toutes les matières" : "10 questions from all subjects"}
              </p>
            </div>
          </button>

          {/* Subject grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {TERMINALE_SUBJECTS.map(subject => {
              const count = allQuestions.filter(q => q.subject === subject.id).length;
              if (count === 0) return null;
              return (
                <button
                  key={subject.id}
                  onClick={() => handleStartQuiz(subject.id)}
                  className="p-4 rounded-xl bg-card border hover:border-primary/50 hover:shadow-card-hover transition-all text-left group hover:-translate-y-0.5"
                >
                  <span className="text-2xl mb-2 block">{subject.emoji}</span>
                  <p className="font-display font-semibold text-sm">{subject[lang]}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {count} question{count > 1 ? "s" : ""}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Results screen
  if (finished) {
    return (
      <DashboardLayout role="student">
        <div className="max-w-lg mx-auto text-center py-12">
          <div className="h-20 w-20 rounded-full bg-gradient-gold mx-auto mb-6 flex items-center justify-center animate-float">
            <Trophy className="h-10 w-10 text-foreground" />
          </div>
          <h2 className="font-display text-3xl font-bold mb-2">
            {lang === "fr" ? "Quiz Terminé !" : "Quiz Complete!"}
          </h2>
          <p className="text-muted-foreground mb-2">
            {selectedSubject
              ? `${getSubjectEmoji(selectedSubject)} ${getSubjectLabel(selectedSubject, lang)}`
              : (lang === "fr" ? "🎲 Toutes matières" : "🎲 All subjects")}
          </p>
          <p className="text-muted-foreground mb-6">
            {lang === "fr" ? `Tu as obtenu ${score}/${questions.length}` : `You scored ${score}/${questions.length}`}
          </p>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-card rounded-xl border p-4">
              <p className="text-2xl font-display font-bold text-primary">{Math.round((score / questions.length) * 100)}%</p>
              <p className="text-xs text-muted-foreground">{lang === "fr" ? "Précision" : "Accuracy"}</p>
            </div>
            <div className="bg-card rounded-xl border p-4">
              <p className="text-2xl font-display font-bold text-accent">+{xp}</p>
              <p className="text-xs text-muted-foreground">XP</p>
            </div>
            <div className="bg-card rounded-xl border p-4">
              <p className="text-2xl font-display font-bold text-primary">{questions.length}</p>
              <p className="text-xs text-muted-foreground">Questions</p>
            </div>
          </div>

          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={handleBack}>
              <ChevronLeft className="h-4 w-4 mr-1" />
              {lang === "fr" ? "Choisir une matière" : "Choose subject"}
            </Button>
            <Button onClick={() => handleStartQuiz(selectedSubject)}>
              {lang === "fr" ? "Recommencer" : "Try Again"}
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!q) return null;

  return (
    <DashboardLayout role="student">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button onClick={handleBack} className="text-muted-foreground hover:text-foreground">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-sm font-medium text-muted-foreground">
            Question {currentQ + 1}/{questions.length}
          </span>
          <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary font-medium">
            {getSubjectEmoji(q.subject)} {getSubjectLabel(q.subject, lang)} · {q.topic}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-accent">
            <Star className="h-4 w-4" />
            <span className="font-display font-bold">{xp} XP</span>
          </div>
        </div>
      </div>
      <Progress value={((currentQ + 1) / questions.length) * 100} className="h-2 mb-8" />

      {/* Question */}
      <div className="max-w-2xl mx-auto">
        <div className="bg-card rounded-xl border p-8 shadow-card mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="h-5 w-5 text-primary" />
            <span className="text-sm text-muted-foreground">+{q.xp} XP</span>
          </div>
          <h2 className="font-display text-xl font-semibold mb-6">{q.question}</h2>

          <div className="space-y-3">
            {q.options.map((opt, i) => {
              let classes = "w-full text-left p-4 rounded-xl border-2 transition-all ";
              if (!answered) {
                classes += selected === i ? "border-primary bg-primary/5" : "border-border hover:border-primary/30 hover:bg-secondary";
              } else if (i === q.correct) {
                classes += "border-green-light bg-green-light/10";
              } else if (i === selected) {
                classes += "border-destructive bg-destructive/10";
              } else {
                classes += "border-border opacity-50";
              }

              return (
                <button key={i} onClick={() => handleAnswer(i)} className={classes}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center font-display font-bold text-sm">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="text-sm font-medium">{opt}</span>
                    </div>
                    {answered && i === q.correct && <CheckCircle className="h-5 w-5 text-green-light" />}
                    {answered && i === selected && i !== q.correct && <XCircle className="h-5 w-5 text-destructive" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Explanation */}
        {answered && (
          <div className="bg-card rounded-xl border p-6 shadow-card mb-6 animate-slide-up">
            <h4 className="font-display font-semibold mb-2 flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              {lang === "fr" ? "Explication" : "Explanation"}
            </h4>
            <p className="text-sm text-muted-foreground leading-relaxed">{q.explanation}</p>
          </div>
        )}

        {answered && (
          <div className="flex justify-end">
            <Button variant="default" size="lg" onClick={handleNext} className="group">
              {currentQ < questions.length - 1
                ? (lang === "fr" ? "Question Suivante" : "Next Question")
                : (lang === "fr" ? "Voir Résultats" : "See Results")}
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default QuizPage;
