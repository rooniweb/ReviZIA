import DashboardLayout from "@/components/layout/DashboardLayout";
import StatCard from "@/components/dashboard/StatCard";
import { Users, School, TrendingUp, Activity, BarChart3, BookOpen } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Cell } from "recharts";
import {
  useAdminOverview, useAdminClassRanking, useAdminMonthly,
  useAdminSubjectHeatmap, useAdminTeacherActivity,
  useAdminSchoolActivity, useAdminDailyActive,
} from "@/hooks/useAnalytics";
import { useLanguage } from "@/i18n/LanguageContext";
import { getSubjectLabel } from "@/constants/subjects";

const getBarColor = (score: number) => {
  if (score >= 80) return "hsl(152, 55%, 22%)";
  if (score >= 70) return "hsl(42, 78%, 55%)";
  return "hsl(0, 72%, 51%)";
};

const AdminDashboard = () => {
  const { lang } = useLanguage();
  const { data: overview, isLoading: lo } = useAdminOverview();
  const { data: classRanking } = useAdminClassRanking();
  const { data: monthly } = useAdminMonthly();
  const { data: subjects } = useAdminSubjectHeatmap();
  const { data: teachers } = useAdminTeacherActivity();
  const { data: schools } = useAdminSchoolActivity();
  const { data: daily } = useAdminDailyActive(14);

  const classData = (classRanking ?? []).map(c => ({ name: c.class_label, score: c.avg_score }));
  const monthData = (monthly ?? []).map(m => ({ month: m.month_label, users: m.users }));
  const dailyData = (daily ?? []).map(d => ({
    day: new Date(d.day).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "2-digit" }),
    users: d.users,
  }));
  const subjectData = (subjects ?? []).map(s => ({
    subject: getSubjectLabel(s.subject, lang),
    score: s.avg_mastery,
    students: s.students_count,
  }));

  return (
    <DashboardLayout role="admin">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title={lang === "fr" ? "Total Élèves" : "Total Students"} value={lo ? "…" : (overview?.total_students ?? 0).toLocaleString()} icon={<Users className="h-5 w-5" />} accent="primary" />
        <StatCard title={lang === "fr" ? "Écoles actives" : "Active Schools"} value={lo ? "…" : (overview?.active_schools ?? 0).toString()} icon={<School className="h-5 w-5" />} accent="gold" />
        <StatCard title={lang === "fr" ? "Score moyen" : "Avg. Performance"} value={lo ? "…" : `${overview?.avg_score ?? 0}%`} icon={<TrendingUp className="h-5 w-5" />} accent="blue" />
        <StatCard title={lang === "fr" ? "Actifs aujourd'hui" : "Daily Active"} value={lo ? "…" : (overview?.daily_active ?? 0).toString()} icon={<Activity className="h-5 w-5" />} accent="green" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            {lang === "fr" ? "Classement des classes" : "Class Ranking"}
          </h3>
          {classData.length === 0 ? (
            <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
              {lang === "fr" ? "Pas encore de données" : "No data yet"}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={classData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {classData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getBarColor(entry.score)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-accent" />
            {lang === "fr" ? "Utilisateurs actifs / mois" : "Monthly Active Users"}
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
              <Line type="monotone" dataKey="users" stroke="hsl(210, 70%, 50%)" strokeWidth={2} dot={{ fill: "hsl(210, 70%, 50%)" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-accent" />
            {lang === "fr" ? "Maîtrise nationale par matière" : "National Subject Mastery"}
          </h3>
          {subjectData.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {lang === "fr" ? "Aucune donnée de maîtrise disponible" : "No mastery data yet"}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {subjectData.map((s) => {
                const pct = Math.max(0, Math.min(100, s.score));
                const color = pct >= 70 ? "hsl(152, 55%, 22%)" : pct >= 50 ? "hsl(42, 78%, 55%)" : "hsl(0, 72%, 51%)";
                return (
                  <div key={s.subject} className="relative p-4 rounded-lg overflow-hidden" style={{
                    background: `linear-gradient(135deg, hsl(var(--primary)/0.12), hsl(var(--primary)/0.04))`,
                  }}>
                    <div className="absolute bottom-0 left-0 h-1 rounded-full" style={{ width: `${pct}%`, background: color }} />
                    <p className="text-sm font-medium truncate">{s.subject}</p>
                    <p className="text-2xl font-display font-bold text-primary">{s.score}%</p>
                    <p className="text-xs text-muted-foreground">{s.students} {lang === "fr" ? "élèves" : "students"}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            {lang === "fr" ? "Activité enseignants" : "Teacher Activity"}
          </h3>
          {(teachers ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {lang === "fr" ? "Aucun enseignant actif pour l'instant." : "No active teachers yet."}
            </p>
          ) : (
            <div className="space-y-3">
              {(teachers ?? []).map((t) => (
                <div key={t.user_id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                  <div>
                    <p className="text-sm font-medium">{t.display_name}</p>
                    <p className="text-xs text-muted-foreground">{t.school} · {t.mcq_generated} QCM · {t.course_notes_count} {lang === "fr" ? "supports" : "materials"}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display font-bold text-primary">{t.mcq_generated + t.course_notes_count}</p>
                    <p className="text-xs text-muted-foreground">{lang === "fr" ? "contributions" : "contributions"}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-green-accent" />
            {lang === "fr" ? "Utilisateurs actifs / jour (14 j)" : "Daily Active Users (14d)"}
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={10} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
              <Line type="monotone" dataKey="users" stroke="hsl(152, 55%, 30%)" strokeWidth={2} dot={{ fill: "hsl(152, 55%, 30%)", r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
            <School className="h-5 w-5 text-gold" />
            {lang === "fr" ? "Activité par école" : "School Activity"}
          </h3>
          {(schools ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {lang === "fr" ? "Aucune école active pour l'instant." : "No active schools yet."}
            </p>
          ) : (
            <div className="space-y-3">
              {(schools ?? []).map((s) => (
                <div key={s.school} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{s.school}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.students_count} {lang === "fr" ? "élèves" : "students"} · {s.active_7d} {lang === "fr" ? "actifs 7j" : "active 7d"}
                    </p>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p className="font-display font-bold text-primary">{s.avg_score}%</p>
                    <p className="text-xs text-muted-foreground">{lang === "fr" ? "moy. 30j" : "30d avg"}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
