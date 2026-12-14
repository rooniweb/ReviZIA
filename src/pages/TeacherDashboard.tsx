import { useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import StatCard from "@/components/dashboard/StatCard";
import { Users, TrendingUp, AlertTriangle, BookOpen, Brain, Upload, FileText, Loader2, Zap, Send } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { TERMINALE_SUBJECTS, getSubjectLabel } from "@/constants/subjects";
import {
  useTeacherOverview, useTeacherClasses, useTeacherEngagement, useTeacherTopStudents,
  useTeacherSubjectHeatmap,
} from "@/hooks/useAnalytics";




interface GeneratedQuestion {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

const TeacherDashboard = () => {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: overview, isLoading: lo } = useTeacherOverview();
  const { data: classes } = useTeacherClasses();
  const { data: engagement } = useTeacherEngagement();
  const { data: topStudentsData } = useTeacherTopStudents();
  const { data: heatmap } = useTeacherSubjectHeatmap();

  const classPerformance = (classes ?? []).map(c => ({
    name: c.class_name, avg: c.avg_score, students: c.students_count,
  }));
  const weeklyEngagement = (engagement ?? []).map(e => ({
    week: e.week_label, active: e.active_students,
  }));
  const weakTopics = (heatmap ?? [])
    .filter(h => h.avg_mastery < 70)
    .slice(0, 6)
    .map(h => ({
      topic: getSubjectLabel(h.subject, lang),
      class: `${h.students_count} ${lang === "fr" ? "élèves" : "students"}`,
      avgScore: h.avg_mastery,
      students: h.students_count,
    }));
  const topStudents = (topStudentsData ?? []).map(s => ({
    name: s.display_name, class: s.class_name, score: s.avg_score, xp: s.total_xp,
  }));


  // QCM generation state
  const [qcmDialog, setQcmDialog] = useState(false);
  const [qcmMode, setQcmMode] = useState<"topic" | "document">("topic");
  const [qcmSubject, setQcmSubject] = useState("");
  const [qcmTopic, setQcmTopic] = useState("");
  const [qcmCount, setQcmCount] = useState("10");
  const [qcmLoading, setQcmLoading] = useState(false);
  const [qcmQuestions, setQcmQuestions] = useState<GeneratedQuestion[]>([]);
  const [qcmDocText, setQcmDocText] = useState("");

  // Course upload state
  const [uploadDialog, setUploadDialog] = useState(false);
  const [uploadSubject, setUploadSubject] = useState("");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadContent, setUploadContent] = useState("");
  const [uploading, setUploading] = useState(false);

  const handleGenerateQCM = useCallback(async () => {
    if (!user) return;
    setQcmLoading(true);
    try {
      const text = qcmMode === "topic"
        ? `Matière: ${getSubjectLabel(qcmSubject, "fr")}. Thème: ${qcmTopic}. Génère ${qcmCount} questions QCM de niveau Terminale pour préparer les examens.`
        : qcmDocText.slice(0, 10000);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-document`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            action: "quiz",
            text,
            documentTitle: qcmMode === "topic" ? `QCM - ${qcmTopic}` : "QCM depuis document",
            language: lang,
          }),
        }
      );

      if (!response.ok) throw new Error("QCM generation failed");
      const result = await response.json();
      setQcmQuestions(result.questions || []);
      toast({ title: lang === "fr" ? "QCM généré !" : "MCQ generated!" });
    } catch (error) {
      console.error("QCM error:", error);
      toast({ title: lang === "fr" ? "Erreur" : "Error", description: String(error), variant: "destructive" });
    } finally {
      setQcmLoading(false);
    }
  }, [user, qcmMode, qcmSubject, qcmTopic, qcmCount, qcmDocText, lang, toast]);

  const handleUploadCourse = useCallback(async () => {
    if (!user || !uploadTitle.trim()) return;
    setUploading(true);
    try {
      const { error } = await supabase.from("course_notes").insert({
        user_id: user.id,
        title: uploadTitle,
        content: uploadContent,
        subject: uploadSubject || null,
        tags: ["cours-prof", "support-officiel"],
      });
      if (error) throw error;
      toast({ title: lang === "fr" ? "Support de cours partagé !" : "Course material shared!" });
      setUploadDialog(false);
      setUploadTitle("");
      setUploadContent("");
      setUploadSubject("");
    } catch (error) {
      toast({ title: lang === "fr" ? "Erreur" : "Error", description: String(error), variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }, [user, uploadTitle, uploadContent, uploadSubject, lang, toast]);

  return (
    <DashboardLayout role="teacher">
      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 mb-6">
        <Button onClick={() => setQcmDialog(true)} className="gap-2">
          <Brain className="h-4 w-4" />
          {lang === "fr" ? "Générer un QCM" : "Generate MCQ"}
        </Button>
        <Button variant="outline" onClick={() => setUploadDialog(true)} className="gap-2">
          <Upload className="h-4 w-4" />
          {lang === "fr" ? "Partager un support de cours" : "Share course material"}
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title={lang === "fr" ? "Total Élèves" : "Total Students"} value={lo ? "…" : (overview?.students_count ?? 0).toString()} icon={<Users className="h-5 w-5" />} accent="primary" />
        <StatCard title={lang === "fr" ? "Moy. Score école" : "School Avg. Score"} value={lo ? "…" : `${overview?.school_avg_score ?? 0}%`} icon={<TrendingUp className="h-5 w-5" />} accent="blue" />
        <StatCard title={lang === "fr" ? "Supports partagés" : "Course materials"} value={lo ? "…" : (overview?.course_notes_count ?? 0).toString()} icon={<AlertTriangle className="h-5 w-5" />} accent="gold" />
        <StatCard title={lang === "fr" ? "QCM générés" : "MCQs generated"} value={lo ? "…" : (overview?.mcq_generated ?? 0).toString()} icon={<Brain className="h-5 w-5" />} accent="green" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4">
            {lang === "fr" ? "Performance par classe" : "Class Performance"}
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={classPerformance}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
              <Bar dataKey="avg" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4">
            {lang === "fr" ? "Engagement hebdomadaire" : "Weekly Engagement Rate"}
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={weeklyEngagement}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="week" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
              <Line type="monotone" dataKey="active" stroke="hsl(var(--accent))" strokeWidth={2} dot={{ fill: "hsl(var(--accent))" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-accent" />
            {lang === "fr" ? "Sujets à renforcer" : "Topics Needing Attention"}
          </h3>
          <div className="space-y-3">
            {weakTopics.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {lang === "fr" ? "Pas encore de données mastery. Les élèves doivent jouer quelques battles/quiz pour faire apparaître les matières fragiles." : "No mastery data yet. Students need to complete battles/quizzes to surface weak subjects."}
              </p>
            ) : weakTopics.map((topic) => (
              <div key={topic.topic} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                <div>
                  <p className="text-sm font-medium">{topic.topic}</p>
                  <p className="text-xs text-muted-foreground">{topic.class} · {topic.students} {lang === "fr" ? "en difficulté" : "struggling"}</p>
                </div>
                <span className="font-display font-bold text-destructive">{topic.avgScore}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            {lang === "fr" ? "Meilleurs élèves" : "Top Performing Students"}
          </h3>
          <div className="space-y-3">
            {topStudents.map((student, i) => (
              <div key={student.name} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                <div className="flex items-center gap-3">
                  <span className="h-8 w-8 rounded-full bg-gradient-gold flex items-center justify-center font-display font-bold text-sm text-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{student.name}</p>
                    <p className="text-xs text-muted-foreground">{student.class || "—"} · {student.xp} XP</p>
                  </div>
                </div>
                <span className="font-display font-bold text-primary">{student.score}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* QCM Generation Dialog */}
      <Dialog open={qcmDialog} onOpenChange={setQcmDialog}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              {lang === "fr" ? "Générer un QCM pré-examen" : "Generate Pre-Exam MCQ"}
            </DialogTitle>
          </DialogHeader>

          {qcmQuestions.length === 0 ? (
            <div className="space-y-4">
              <Tabs value={qcmMode} onValueChange={(v) => setQcmMode(v as "topic" | "document")}>
                <TabsList className="w-full">
                  <TabsTrigger value="topic" className="flex-1">
                    {lang === "fr" ? "Par thème" : "By Topic"}
                  </TabsTrigger>
                  <TabsTrigger value="document" className="flex-1">
                    {lang === "fr" ? "Depuis un texte" : "From Text"}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="topic" className="space-y-4 mt-4">
                  <Select value={qcmSubject} onValueChange={setQcmSubject}>
                    <SelectTrigger>
                      <SelectValue placeholder={lang === "fr" ? "Choisir la matière" : "Choose subject"} />
                    </SelectTrigger>
                    <SelectContent>
                      {TERMINALE_SUBJECTS.map(s => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.emoji} {s[lang]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder={lang === "fr" ? "Thème du QCM (ex: Trigonométrie)" : "MCQ topic (e.g., Trigonometry)"}
                    value={qcmTopic}
                    onChange={e => setQcmTopic(e.target.value)}
                  />
                  <Select value={qcmCount} onValueChange={setQcmCount}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 questions</SelectItem>
                      <SelectItem value="10">10 questions</SelectItem>
                      <SelectItem value="15">15 questions</SelectItem>
                      <SelectItem value="20">20 questions</SelectItem>
                    </SelectContent>
                  </Select>
                </TabsContent>

                <TabsContent value="document" className="space-y-4 mt-4">
                  <Textarea
                    placeholder={lang === "fr" ? "Collez le contenu du cours ici..." : "Paste course content here..."}
                    value={qcmDocText}
                    onChange={e => setQcmDocText(e.target.value)}
                    rows={8}
                  />
                </TabsContent>
              </Tabs>

              <Button
                onClick={handleGenerateQCM}
                disabled={qcmLoading || (qcmMode === "topic" ? !qcmSubject || !qcmTopic : !qcmDocText.trim())}
                className="w-full gap-2"
              >
                {qcmLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                {qcmLoading
                  ? (lang === "fr" ? "Génération en cours..." : "Generating...")
                  : (lang === "fr" ? "Générer le QCM" : "Generate MCQ")}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="font-display font-semibold">
                  {qcmQuestions.length} questions {lang === "fr" ? "générées" : "generated"}
                </p>
                <Button variant="outline" size="sm" onClick={() => setQcmQuestions([])}>
                  {lang === "fr" ? "Régénérer" : "Regenerate"}
                </Button>
              </div>
              <div className="space-y-4 max-h-[400px] overflow-y-auto">
                {qcmQuestions.map((q, qi) => (
                  <div key={qi} className="bg-secondary rounded-xl p-4">
                    <p className="font-medium text-sm mb-2">{qi + 1}. {q.question}</p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className={`p-2 rounded-lg text-sm ${oi === q.correct ? "bg-green-light/10 border border-green-light text-foreground font-medium" : "bg-card"}`}>
                          {String.fromCharCode(65 + oi)}. {opt}
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 italic">{q.explanation}</p>
                  </div>
                ))}
              </div>
              <Button className="w-full gap-2">
                <Send className="h-4 w-4" />
                {lang === "fr" ? "Envoyer aux élèves" : "Send to students"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Course Upload Dialog */}
      <Dialog open={uploadDialog} onOpenChange={setUploadDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              {lang === "fr" ? "Partager un support de cours" : "Share Course Material"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={uploadSubject} onValueChange={setUploadSubject}>
              <SelectTrigger>
                <SelectValue placeholder={lang === "fr" ? "Matière" : "Subject"} />
              </SelectTrigger>
              <SelectContent>
                {TERMINALE_SUBJECTS.map(s => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.emoji} {s[lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder={lang === "fr" ? "Titre du support" : "Material title"}
              value={uploadTitle}
              onChange={e => setUploadTitle(e.target.value)}
            />
            <Textarea
              placeholder={lang === "fr" ? "Contenu du cours..." : "Course content..."}
              value={uploadContent}
              onChange={e => setUploadContent(e.target.value)}
              rows={8}
            />
            <Button onClick={handleUploadCourse} className="w-full" disabled={uploading || !uploadTitle.trim()}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              {lang === "fr" ? "Partager avec la classe" : "Share with class"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default TeacherDashboard;
