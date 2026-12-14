import DashboardLayout from "@/components/layout/DashboardLayout";
import StatCard from "@/components/dashboard/StatCard";
import { Brain, Flame, Trophy, Star, BookOpen, Target, TrendingUp, FileText, Sparkles, Lightbulb } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  LineChart, Line
} from "recharts";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  useStudentOverview, useStudentWeekly, useStudentRecent,
  useStudentMastery, useStudentTrends, useStudentRecommendations
} from "@/hooks/useAnalytics";
import { getSubjectLabel, getSubjectEmoji } from "@/constants/subjects";
import ParentInviteCard from "@/components/student/ParentInviteCard";
import { Link } from "react-router-dom";

const XP_PER_LEVEL = 200;

const StudentDashboard = () => {
  const { user } = useAuth();
  const { lang } = useLanguage();

  const { data: overview, isLoading: lo } = useStudentOverview(user?.id);
  const { data: weekly } = useStudentWeekly(user?.id);
  const { data: recent } = useStudentRecent(user?.id);
  const { data: mastery } = useStudentMastery(user?.id);
  const { data: trends } = useStudentTrends(user?.id, 30);
  const { data: recommendations } = useStudentRecommendations(user?.id);

  const totalXp = overview?.total_xp ?? 0;
  const level = Math.max(1, Math.floor(totalXp / XP_PER_LEVEL) + 1);
  const xpInLevel = totalXp % XP_PER_LEVEL;
  const xpProgress = (xpInLevel / XP_PER_LEVEL) * 100;
  const streak = overview?.streak_days ?? 0;

  const weeklyChart = (weekly ?? []).map((d) => ({
    day: d.day_label?.trim() || d.day,
    score: d.avg_score,
    quizzes: d.battles_count,
  }));

  const radarData = (mastery ?? []).slice(0, 8).map((s) => ({
    subject: getSubjectLabel(s.subject, lang).slice(0, 14),
    A: s.mastery,
    attempts: s.attempts,
  }));

  const trendsChart = (trends ?? []).map((d) => ({
    date: new Date(d.day).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { day: "numeric", month: "short" }),
    score: d.avg_score,
    sessions: d.sessions,
  }));

  const reasonLabel = (kind: string, reason: string) => {
    if (lang === "fr") {
      if (reason === "mastery_low") return "Maîtrise faible — à renforcer";
      if (reason === "never_practised") return "Jamais pratiqué — à découvrir";
    } else {
      if (reason === "mastery_low") return "Low mastery — reinforce";
      if (reason === "never_practised") return "Never practised — discover";
    }
    return reason;
  };

  const fmtDate = (iso: string) => {
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 86400000;
    if (diff < 1) return lang === "fr" ? "Aujourd'hui" : "Today";
    if (diff < 2) return lang === "fr" ? "Hier" : "Yesterday";
    return d.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { day: "numeric", month: "short" });
  };

  const kindLabel = (kind: string) => {
    const map: Record<string, string> = {
      battle: lang === "fr" ? "Battle" : "Battle",
      quiz: lang === "fr" ? "Quiz IA" : "AI Quiz",
      summary: lang === "fr" ? "Résumé" : "Summary",
      flashcards: lang === "fr" ? "Flashcards" : "Flashcards",
      mindmap: lang === "fr" ? "Mind map" : "Mind map",
      podcast: lang === "fr" ? "Podcast" : "Podcast",
      chat: lang === "fr" ? "Chat" : "Chat",
    };
    return map[kind] ?? kind;
  };

  return (
    <DashboardLayout role="student">
      {/* XP Bar */}
      <div className="bg-card rounded-xl border p-4 mb-6 shadow-card">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-gold flex items-center justify-center">
              <span className="font-display font-bold text-sm">{level}</span>
            </div>
            <div>
              <p className="font-display font-semibold">
                {lang === "fr" ? `Niveau ${level} — Apprenant` : `Level ${level} — Scholar`}
              </p>
              <p className="text-xs text-muted-foreground">
                {xpInLevel} / {XP_PER_LEVEL} XP {lang === "fr" ? "vers le prochain niveau" : "to next level"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-accent" />
            <span className="font-display font-bold text-lg">{streak}</span>
            <span className="text-sm text-muted-foreground">
              {lang === "fr" ? "j. de série" : "day streak"}
            </span>
          </div>
        </div>
        <Progress value={xpProgress} className="h-2" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title={lang === "fr" ? "Total XP" : "Total XP"} value={lo ? "…" : totalXp.toLocaleString()} icon={<Star className="h-5 w-5" />} accent="gold" />
        <StatCard title={lang === "fr" ? "Battles jouées" : "Battles played"} value={lo ? "…" : (overview?.battles_played ?? 0).toString()} icon={<Trophy className="h-5 w-5" />} accent="primary" subtitle={`${overview?.battles_won ?? 0} ${lang === "fr" ? "gagnées" : "won"}`} />
        <StatCard title={lang === "fr" ? "Score moyen" : "Avg. Score"} value={lo ? "…" : `${overview?.avg_score ?? 0}%`} icon={<Target className="h-5 w-5" />} accent="blue" />
        <StatCard title={lang === "fr" ? "Documents" : "Documents"} value={lo ? "…" : (overview?.documents_count ?? 0).toString()} icon={<FileText className="h-5 w-5" />} accent="green" subtitle={`${overview?.quizzes_count ?? 0} quiz IA`} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Weekly Performance */}
        <div className="lg:col-span-2 bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4">
            {lang === "fr" ? "Performance des 7 derniers jours" : "Last 7 days performance"}
          </h3>
          {weeklyChart.length === 0 ? (
            <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
              {lang === "fr" ? "Aucune battle encore. Lance-toi !" : "No battles yet. Get started!"}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={weeklyChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                <Bar dataKey="score" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Mastery radar */}
        <div className="bg-card rounded-xl border p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-lg">
              {lang === "fr" ? "Maîtrise par matière" : "Mastery by subject"}
            </h3>
            <Sparkles className="h-4 w-4 text-accent" />
          </div>
          {radarData.length === 0 ? (
            <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground text-center px-4">
              {lang === "fr" ? "Joue quelques battles ou quiz pour révéler ta maîtrise." : "Play battles or quizzes to reveal your mastery."}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar dataKey="A" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.35} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Learning trends 30j + Smart recommendations */}
      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 bg-card rounded-xl border p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-lg">
              {lang === "fr" ? "Tendances d'apprentissage · 30 j" : "Learning trends · 30 d"}
            </h3>
            <TrendingUp className="h-4 w-4 text-primary" />
          </div>
          {trendsChart.every((d) => d.sessions === 0) ? (
            <div className="h-[260px] flex items-center justify-center text-sm text-muted-foreground text-center px-4">
              {lang === "fr" ? "Pas encore assez de sessions sur 30 jours." : "Not enough sessions over 30 days yet."}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trendsChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} interval="preserveStartEnd" />
                <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-card rounded-xl border p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-lg">
              {lang === "fr" ? "Recommandations IA" : "Smart recommendations"}
            </h3>
            <Lightbulb className="h-4 w-4 text-accent" />
          </div>
          {(recommendations ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {lang === "fr" ? "Continue à pratiquer — on prépare tes prochaines suggestions." : "Keep practising — we'll suggest next steps."}
            </p>
          ) : (
            <div className="space-y-3">
              {recommendations!.map((r, i) => (
                <Link key={i} to={`/quiz`} className="block p-3 rounded-lg bg-secondary hover:bg-secondary/70 transition">
                  <div className="flex items-start gap-2">
                    <span className="text-lg leading-none">{getSubjectEmoji(r.subject)}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{getSubjectLabel(r.subject, lang)}{r.topic ? ` · ${r.topic}` : ""}</p>
                      <p className="text-xs text-muted-foreground">{reasonLabel(r.kind, r.reason)}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent activity */}
      <div className="mt-6 bg-card rounded-xl border p-6 shadow-card">
        <h3 className="font-display font-semibold text-lg mb-4">
          {lang === "fr" ? "Activité récente" : "Recent activity"}
        </h3>
        {(recent ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {lang === "fr" ? "Pas encore d'activité. Importe un document ou lance une battle." : "No activity yet. Upload a document or start a battle."}
          </p>
        ) : (
          <div className="space-y-3">
            {(recent ?? []).map((item, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    {item.kind === "battle" ? <Trophy className="h-4 w-4 text-primary" /> : <Brain className="h-4 w-4 text-primary" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{kindLabel(item.kind)} — {item.title}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(item.occurred_at)}</p>
                  </div>
                </div>
                {item.score !== null && item.score !== undefined && (
                  <div className="flex items-center gap-2">
                    <span className={`font-display font-bold ${item.score >= 80 ? "text-primary" : item.score >= 60 ? "text-accent" : "text-destructive"}`}>
                      {item.score}%
                    </span>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 max-w-md">
        <ParentInviteCard />
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
