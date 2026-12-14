import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Swords, Timer, CheckCircle, XCircle, Star, ArrowRight, Trophy, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import OpponentSelector from "@/components/battle/OpponentSelector";
import { getRandomQuestions, type BattleQuestion } from "@/components/battle/BattleQuestions";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

interface BotStudent {
  id: string;
  display_name: string;
  avatar_emoji: string;
  school: string;
  class_name: string;
  level: number;
  total_xp: number;
}

type Phase = "matchmaking" | "battle" | "results";

const BattlePage = () => {
  const { user, profile } = useAuth();
  const { lang } = useLanguage();
  const tr = translations.battle;
  const [searchParams] = useSearchParams();
  const [phase, setPhase] = useState<Phase>("matchmaking");
  const [opponent, setOpponent] = useState<BotStudent | null>(null);
  const [searching, setSearching] = useState(false);
  const [questions, setQuestions] = useState<BattleQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [playerScore, setPlayerScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [botAnswered, setBotAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [xpEarned, setXpEarned] = useState(0);
  const [subjectStats, setSubjectStats] = useState<Record<string, { correct: number; total: number }>>({});
  const [battleStartedAt, setBattleStartedAt] = useState<number>(Date.now());

  useEffect(() => {
    const opponentId = searchParams.get("opponent");
    if (opponentId) selectOpponentById(opponentId);
  }, [searchParams]);

  const selectOpponentById = async (id: string) => {
    const { data } = await supabase.from("bot_students").select("*").eq("id", id).maybeSingle();
    if (data) {
      setOpponent(data as BotStudent);
      startBattle();
    }
  };

  const startBattle = () => {
    setQuestions(getRandomQuestions(5));
    setPhase("battle");
  };

  const q = questions[currentQ];

  const findOpponent = async () => {
    setSearching(true);
    await new Promise((r) => setTimeout(r, 2500));
    const { data } = await supabase.from("bot_students").select("*");
    if (data && data.length > 0) {
      const randomBot = data[Math.floor(Math.random() * data.length)] as BotStudent;
      setOpponent(randomBot);
      await new Promise((r) => setTimeout(r, 1000));
      setSearching(false);
      setQuestions(getRandomQuestions(5));
      setPhase("battle");
    }
  };

  const handleSelectOpponent = (bot: BotStudent) => {
    setOpponent(bot);
    setQuestions(getRandomQuestions(5));
    setPhase("battle");
  };

  useEffect(() => {
    if (phase !== "battle" || answered || !q) return;
    if (timeLeft <= 0) { handleAnswer(-1); return; }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, phase, answered, q]);

  useEffect(() => {
    if (phase === "battle" && currentQ === 0) setBattleStartedAt(Date.now());
  }, [phase, currentQ]);

  useEffect(() => {
    if (phase !== "battle" || botAnswered) return;
    const botDelay = 3000 + Math.random() * 7000;
    const timer = setTimeout(() => {
      if (Math.random() < 0.65) setBotScore((s) => s + 1);
      setBotAnswered(true);
    }, botDelay);
    return () => clearTimeout(timer);
  }, [currentQ, phase, botAnswered]);

  const handleAnswer = (idx: number) => {
    if (answered || !q) return;
    setSelected(idx);
    setAnswered(true);
    const isCorrect = idx === q.correct;
    if (isCorrect) setPlayerScore((s) => s + 1);
    const subj = q.subject || "Général";
    setSubjectStats((prev) => {
      const cur = prev[subj] ?? { correct: 0, total: 0 };
      return { ...prev, [subj]: { correct: cur.correct + (isCorrect ? 1 : 0), total: cur.total + 1 } };
    });
  };

  const handleNext = async () => {
    if (currentQ < questions.length - 1) {
      setCurrentQ((c) => c + 1);
      setSelected(null);
      setAnswered(false);
      setBotAnswered(false);
      setTimeLeft(15);
    } else {
      const won = playerScore >= botScore;
      const earnedXp = won ? 50 + playerScore * 10 : playerScore * 5;
      setXpEarned(earnedXp);

      if (user) {
        const { error: rpcError } = await supabase.rpc("record_battle_result", {
          _opponent_bot_id: opponent?.id ?? null,
          _player_score: playerScore,
          _opponent_score: botScore,
          _total_questions: questions.length,
          _xp_earned: earnedXp,
        });
        if (rpcError) console.error("record_battle_result failed:", rpcError);

        // Record a learning session per subject to feed mastery & trends
        const durationTotal = Math.max(0, Math.round((Date.now() - battleStartedAt) / 1000));
        const entries = Object.entries(subjectStats);
        const perSubjectDuration = entries.length > 0 ? Math.round(durationTotal / entries.length) : 0;
        await Promise.all(
          entries.map(([subject, s]) => {
            const score = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
            return supabase.rpc("record_learning_session", {
              _kind: "battle",
              _subject: subject,
              _topic: null,
              _score: score,
              _duration_seconds: perSubjectDuration,
              _payload: { correct: s.correct, total: s.total, opponent_bot_id: opponent?.id ?? null },
            });
          })
        );
      }
      setPhase("results");
    }
  };

  const resetBattle = () => {
    setPhase("matchmaking"); setOpponent(null); setCurrentQ(0);
    setSelected(null); setAnswered(false); setPlayerScore(0);
    setBotScore(0); setBotAnswered(false); setTimeLeft(15);
    setXpEarned(0); setQuestions([]); setSubjectStats({});
    setBattleStartedAt(Date.now());
  };

  if (phase === "matchmaking") {
    return (
      <DashboardLayout role="student">
        <div className="max-w-lg mx-auto text-center py-12">
          <div className="h-20 w-20 rounded-full bg-gradient-gold mx-auto mb-6 flex items-center justify-center animate-pulse">
            <Swords className="h-10 w-10 text-foreground" />
          </div>
          <h2 className="font-display text-3xl font-bold mb-2">{t(tr.title, lang)}</h2>
          <p className="text-muted-foreground mb-8">{t(tr.subtitle, lang)}</p>

          {searching && opponent && (
            <div className="bg-card rounded-xl border p-6 shadow-card animate-slide-up mb-6">
              <p className="text-sm text-muted-foreground mb-2">{t(tr.opponentFound, lang)}</p>
              <div className="flex items-center justify-center gap-3">
                <span className="text-3xl">{opponent.avatar_emoji}</span>
                <div className="text-left">
                  <p className="font-display font-bold">{opponent.display_name}</p>
                  <p className="text-xs text-muted-foreground">{opponent.school} · {t(tr.level, lang)} {opponent.level}</p>
                </div>
              </div>
            </div>
          )}

          <OpponentSelector onSelectOpponent={handleSelectOpponent} onRandomSearch={findOpponent} searching={searching} />

          <div className="mt-8">
            <Link to="/student/rankings">
              <Button variant="outline" size="lg">
                <Trophy className="mr-2 h-5 w-5" /> {t(tr.viewRankings, lang)}
              </Button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (phase === "results") {
    const won = playerScore > botScore;
    const draw = playerScore === botScore;
    return (
      <DashboardLayout role="student">
        <div className="max-w-lg mx-auto text-center py-12">
          <div className={`h-20 w-20 rounded-full mx-auto mb-6 flex items-center justify-center ${won ? "bg-gradient-gold" : draw ? "bg-gradient-blue" : "bg-secondary"}`}>
            {won ? <Trophy className="h-10 w-10 text-foreground" /> : draw ? <Swords className="h-10 w-10 text-foreground" /> : <XCircle className="h-10 w-10 text-muted-foreground" />}
          </div>
          <h2 className="font-display text-3xl font-bold mb-2">
            {won ? t(tr.victory, lang) : draw ? t(tr.draw, lang) : t(tr.defeat, lang)}
          </h2>
          <p className="text-muted-foreground mb-6">
            {won ? t(tr.victoryMsg, lang) : draw ? t(tr.drawMsg, lang) : t(tr.defeatMsg, lang)}
          </p>

          <div className="bg-card rounded-xl border p-6 shadow-card mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="text-center flex-1">
                <p className="text-sm text-muted-foreground">{t(tr.you, lang)}</p>
                <p className="text-3xl font-display font-bold text-primary">{playerScore}</p>
              </div>
              <div className="text-2xl font-display font-bold text-muted-foreground">VS</div>
              <div className="text-center flex-1">
                <p className="text-sm text-muted-foreground">{opponent?.display_name}</p>
                <p className="text-3xl font-display font-bold text-accent">{botScore}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-card rounded-xl border p-4">
              <p className="text-2xl font-display font-bold text-primary">{Math.round((playerScore / questions.length) * 100)}%</p>
              <p className="text-xs text-muted-foreground">{t(tr.accuracy, lang)}</p>
            </div>
            <div className="bg-card rounded-xl border p-4">
              <p className="text-2xl font-display font-bold text-accent">+{xpEarned}</p>
              <p className="text-xs text-muted-foreground">{t(tr.xpEarned, lang)}</p>
            </div>
            <div className="bg-card rounded-xl border p-4">
              <p className="text-2xl font-display font-bold">{questions.length}</p>
              <p className="text-xs text-muted-foreground">{t(tr.questions, lang)}</p>
            </div>
          </div>

          <div className="flex gap-3 justify-center">
            <Button variant="default" size="lg" onClick={resetBattle}>
              <Swords className="mr-2 h-4 w-4" /> {t(tr.newBattle, lang)}
            </Button>
            <Link to="/student/rankings">
              <Button variant="outline" size="lg">
                <Trophy className="mr-2 h-4 w-4" /> {t(translations.rankings.title, lang)}
              </Button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!q) return null;

  return (
    <DashboardLayout role="student">
      <div className="bg-card rounded-xl border p-4 mb-6 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
              {profile?.display_name?.[0]?.toUpperCase() || "T"}
            </div>
            <div>
              <p className="font-display font-semibold text-sm">{profile?.display_name || t(tr.you, lang)}</p>
              <p className="text-2xl font-display font-bold text-primary">{playerScore}</p>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <div className={`text-lg font-display font-bold ${timeLeft <= 5 ? "text-destructive animate-pulse" : "text-muted-foreground"}`}>
              <Timer className="h-4 w-4 inline mr-1" />{timeLeft}s
            </div>
            <span className="text-xs text-muted-foreground">Q{currentQ + 1}/{questions.length}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-display font-semibold text-sm">{opponent?.display_name}</p>
              <p className="text-2xl font-display font-bold text-accent">{botScore}</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center text-xl">
              {opponent?.avatar_emoji}
            </div>
          </div>
        </div>
        <Progress value={((currentQ + 1) / questions.length) * 100} className="h-1.5 mt-3" />
      </div>

      <div className="max-w-2xl mx-auto">
        <div className="bg-card rounded-xl border p-8 shadow-card mb-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary font-medium">{q.subject}</span>
            {botAnswered && <span className="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent font-medium">⚡ {opponent?.display_name} {t(tr.answered, lang)}</span>}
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
                <button key={i} onClick={() => handleAnswer(i)} className={classes} disabled={answered}>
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

        {answered && (
          <div className="flex justify-end">
            <Button variant="default" size="lg" onClick={handleNext} className="group">
              {currentQ < questions.length - 1 ? t(tr.nextQuestion, lang) : t(tr.seeResults, lang)}
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default BattlePage;