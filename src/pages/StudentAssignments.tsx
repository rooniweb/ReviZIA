import { useMemo, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Calendar, Loader2, CheckCircle2, Clock, Award, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { getSubjectLabel } from "@/constants/subjects";
import {
  useStudentAssignments,
  useSubmitAssignment,
  type StudentAssignmentRow,
} from "@/hooks/useClasses";


const statusVariant = (s: StudentAssignmentRow["submission_status"]) =>
  s === "graded" ? "default" : s === "submitted" ? "secondary" : "destructive";

const StudentAssignments = () => {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const tr = (fr: string, en: string) => (lang === "fr" ? fr : en);

  const { data, isLoading } = useStudentAssignments();
  const submitMut = useSubmitAssignment();

  const grouped = useMemo(() => {
    const map = new Map<string, { className: string; items: StudentAssignmentRow[] }>();
    (data ?? []).forEach((a) => {
      const g = map.get(a.class_id) ?? { className: a.class_name, items: [] };
      g.items.push(a);
      map.set(a.class_id, g);
    });
    return Array.from(map.entries());
  }, [data]);

  const [openId, setOpenId] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");

  const close = () => { setOpenId(null); setAnswer(""); };

  const handleSubmit = async (a: StudentAssignmentRow) => {
    try {
      const isQuiz = a.kind === "quiz";
      const payload: Record<string, unknown> = isQuiz
        ? { submitted_via: "student-app" }
        : { answer };
      // For non-quiz manual submissions, score remains null (teacher will grade).
      // For quiz auto-submission here we also leave score null — true scoring
      // happens in the dedicated quiz flow.
      await submitMut.mutateAsync({ assignmentId: a.assignment_id, score: null, payload });
      toast({ title: tr("Devoir envoyé", "Assignment submitted") });
      close();
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };


  return (
    <DashboardLayout role="student">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">{tr("Mes devoirs", "My assignments")}</h1>
        <p className="text-sm text-muted-foreground">
          {tr("Retrouvez tous les devoirs de vos classes, leur échéance et leur statut.",
              "Find all your class assignments, their deadlines and status.")}
        </p>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">{tr("Chargement…", "Loading…")}</p>}

      {!isLoading && grouped.length === 0 && (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">
          {tr("Aucun devoir pour l'instant.", "No assignments yet.")}
        </CardContent></Card>
      )}

      <div className="space-y-6">
        {grouped.map(([classId, g]) => (
          <Card key={classId}>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                {g.className}
                <Badge variant="outline" className="ml-2 text-xs">{g.items.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {g.items.map((a) => {
                const overdue = a.due_at && new Date(a.due_at) < new Date() && a.submission_status === "pending";
                return (
                  <div key={a.assignment_id} className="p-3 rounded-md border flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium">{a.title}</p>
                        <Badge variant={statusVariant(a.submission_status)} className="text-xs flex items-center gap-1">
                          {a.submission_status === "graded" && <Award className="h-3 w-3" />}
                          {a.submission_status === "submitted" && <CheckCircle2 className="h-3 w-3" />}
                          {a.submission_status === "pending" && <Clock className="h-3 w-3" />}
                          {tr(
                            a.submission_status === "graded" ? "Noté" : a.submission_status === "submitted" ? "Rendu" : "À faire",
                            a.submission_status === "graded" ? "Graded" : a.submission_status === "submitted" ? "Submitted" : "To do",
                          )}
                        </Badge>
                        <Badge variant="outline" className="text-xs">{a.kind}</Badge>
                        {a.subject && <Badge variant="secondary" className="text-xs">{getSubjectLabel(a.subject, lang)}</Badge>}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                        {a.due_at && (
                          <span className={`flex items-center gap-1 ${overdue ? "text-destructive" : ""}`}>
                            <Calendar className="h-3 w-3" />
                            {new Date(a.due_at).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US")}
                            {overdue && ` · ${tr("en retard", "overdue")}`}
                          </span>
                        )}
                        {a.submission_status === "graded" && a.my_score !== null && (
                          <span className="font-semibold text-primary">{a.my_score}/100</span>
                        )}
                        {a.submitted_at && (
                          <span>
                            {tr("rendu le", "submitted on")} {new Date(a.submitted_at).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US")}
                          </span>
                        )}
                      </div>
                      {a.description && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{a.description}</p>
                      )}
                    </div>
                    {a.submission_status === "pending" && (
                      <Dialog open={openId === a.assignment_id} onOpenChange={(o) => (o ? setOpenId(a.assignment_id) : close())}>
                        <DialogTrigger asChild>
                          <Button size="sm">{tr("Rendre le devoir", "Submit")}</Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader><DialogTitle>{a.title}</DialogTitle></DialogHeader>
                          <div className="space-y-3">
                            {a.description && <p className="text-sm text-muted-foreground">{a.description}</p>}
                            {a.kind !== "quiz" && (
                              <Textarea
                                placeholder={tr("Votre réponse (optionnel)", "Your answer (optional)")}
                                value={answer}
                                onChange={(e) => setAnswer(e.target.value)}
                                rows={5}
                              />
                            )}
                            <Button
                              onClick={() => handleSubmit(a)}
                              disabled={submitMut.isPending}
                              className="w-full"
                            >
                              {submitMut.isPending
                                ? <Loader2 className="h-4 w-4 animate-spin" />
                                : tr("Envoyer", "Send")}
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default StudentAssignments;
