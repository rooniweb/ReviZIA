import { useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, Copy, Check, BookOpen, Calendar, ChevronRight, Loader2, School } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { getSubjectLabel } from "@/constants/subjects";
import AssignmentSubmissionsDialog from "@/components/classes/AssignmentSubmissionsDialog";
import {
  useTeacherClassList, useClassMembers, useClassAssignments,
  useCreateAssignment,
} from "@/hooks/useClasses";

const TeacherClasses = () => {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const tr = (fr: string, en: string) => (lang === "fr" ? fr : en);

  const { data: classes, isLoading } = useTeacherClassList();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = (classes ?? []).find((c) => c.id === selectedId) ?? (classes ?? [])[0];
  const activeId = selected?.id;

  const { data: members } = useClassMembers(activeId);
  const { data: assignments } = useClassAssignments(activeId);

  const assignMut = useCreateAssignment();

  const [openAssign, setOpenAssign] = useState(false);
  const [aTitle, setATitle] = useState("");
  const [aDesc, setADesc] = useState("");
  const [aSubject, setASubject] = useState("");
  const [aKind, setAKind] = useState("quiz");
  const [aDue, setADue] = useState("");
  const [submissionsFor, setSubmissionsFor] = useState<{ id: string; title: string } | null>(null);

  const [copied, setCopied] = useState<string | null>(null);
  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopied(code);
    toast({ title: tr("Code copié", "Code copied") });
    setTimeout(() => setCopied(null), 1800);
  };

  const mySubjects = selected?.my_subjects ?? [];

  const handleAssign = async () => {
    if (!activeId || !aTitle.trim()) return;
    try {
      await assignMut.mutateAsync({
        classId: activeId, title: aTitle, description: aDesc || undefined,
        kind: aKind, dueAt: aDue ? new Date(aDue).toISOString() : null,
        subject: aSubject || mySubjects[0] || undefined,
      });
      toast({ title: tr("Devoir créé", "Assignment created") });
      setOpenAssign(false); setATitle(""); setADesc(""); setADue(""); setASubject("");
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };

  return (
    <DashboardLayout role="teacher">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">{tr("Mes classes", "My classes")}</h1>
        <p className="text-sm text-muted-foreground">
          {tr("Les classes sont créées par l'administration. Vous voyez ici les classes où vous enseignez.",
              "Classes are created by the administration. You see classes where you teach.")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-3">
          {isLoading && <p className="text-sm text-muted-foreground">{tr("Chargement…", "Loading…")}</p>}
          {(classes ?? []).length === 0 && !isLoading && (
            <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">
              {tr("Vous n'êtes rattaché à aucune classe pour le moment. Contactez l'administration.",
                  "You are not assigned to any class yet. Contact the administration.")}
            </CardContent></Card>
          )}
          {(classes ?? []).map((c) => {
            const isActive = c.id === activeId;
            return (
              <button key={c.id} onClick={() => setSelectedId(c.id)} className="w-full text-left">
                <Card className={`transition ${isActive ? "ring-2 ring-primary" : "hover:bg-accent/40"}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{c.name}</p>
                        {c.school && <p className="text-xs text-muted-foreground mt-0.5 truncate flex items-center gap-1">
                          <School className="h-3 w-3" />{c.school}
                        </p>}
                        <div className="flex flex-wrap gap-1 mt-2">
                          {c.my_subjects.map((s) => (
                            <Badge key={s} variant="secondary" className="text-xs">{getSubjectLabel(s, lang)}</Badge>
                          ))}
                        </div>
                        <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Users className="h-3 w-3" />{c.students_count}</span>
                          <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" />{c.assignments_count}</span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-2 space-y-6">
          {selected ? (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
                  <div>
                    <CardTitle className="text-lg">{selected.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      {mySubjects.length > 0
                        ? mySubjects.map((s) => getSubjectLabel(s, lang)).join(" · ")
                        : tr("Aucune matière assignée", "No subject assigned")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="font-mono text-base px-3 py-1">{selected.invite_code}</Badge>
                    <Button size="icon" variant="outline" onClick={() => copyCode(selected.invite_code)}>
                      {copied === selected.invite_code ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">{tr("Élèves", "Students")} ({members?.length ?? 0})</CardTitle></CardHeader>
                <CardContent>
                  {(members ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tr("Aucun élève n'a encore rejoint.", "No students have joined yet.")}</p>
                  ) : (
                    <div className="space-y-2">
                      {members!.map((m) => (
                        <div key={m.student_id} className="flex items-center justify-between gap-3 p-2 rounded-md hover:bg-accent/40">
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{m.display_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {m.total_xp} XP · {m.avg_score}% · {m.sessions_14d} {tr("sessions / 14j", "sessions / 14d")}
                            </p>
                          </div>
                          <Badge variant={m.avg_score >= 70 ? "default" : m.avg_score >= 50 ? "secondary" : "destructive"}>
                            {m.avg_score}%
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">{tr("Devoirs", "Assignments")} ({assignments?.length ?? 0})</CardTitle>
                  <Dialog open={openAssign} onOpenChange={setOpenAssign}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline" disabled={mySubjects.length === 0}>
                        <Plus className="h-4 w-4 mr-1" />{tr("Nouveau", "New")}
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle>{tr("Nouveau devoir", "New assignment")}</DialogTitle></DialogHeader>
                      <div className="space-y-3">
                        <Input placeholder={tr("Titre", "Title")} value={aTitle} onChange={(e) => setATitle(e.target.value)} />
                        <Textarea placeholder={tr("Description (optionnel)", "Description (optional)")} value={aDesc} onChange={(e) => setADesc(e.target.value)} />
                        {mySubjects.length > 1 && (
                          <Select value={aSubject || mySubjects[0]} onValueChange={setASubject}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {mySubjects.map((s) => (
                                <SelectItem key={s} value={s}>{getSubjectLabel(s, lang)}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        <Select value={aKind} onValueChange={setAKind}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="quiz">Quiz</SelectItem>
                            <SelectItem value="homework">{tr("Devoir maison", "Homework")}</SelectItem>
                            <SelectItem value="reading">{tr("Lecture", "Reading")}</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input type="datetime-local" value={aDue} onChange={(e) => setADue(e.target.value)} />
                        <Button onClick={handleAssign} disabled={assignMut.isPending || !aTitle.trim()} className="w-full">
                          {assignMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : tr("Créer", "Create")}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {(assignments ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tr("Aucun devoir.", "No assignments.")}</p>
                  ) : (
                    <div className="space-y-2">
                      {assignments!.map((a) => {
                        const pct = a.students_count > 0 ? Math.round((a.submissions_count / a.students_count) * 100) : 0;
                        return (
                          <button
                            key={a.assignment_id}
                            type="button"
                            onClick={() => setSubmissionsFor({ id: a.assignment_id, title: a.title })}
                            className="w-full text-left p-3 rounded-md border hover:bg-accent/40 transition"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{a.title}</p>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1 flex-wrap">
                                  <Badge variant="outline" className="text-xs">{a.kind}</Badge>
                                  {a.subject && <Badge variant="secondary" className="text-xs">{getSubjectLabel(a.subject, lang)}</Badge>}
                                  {!a.mine && <Badge variant="outline" className="text-xs">{tr("Autre enseignant", "Other teacher")}</Badge>}
                                  {a.due_at && (
                                    <span className="flex items-center gap-1">
                                      <Calendar className="h-3 w-3" />
                                      {new Date(a.due_at).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US")}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right text-xs">
                                <p className="font-semibold">{a.submissions_count}/{a.students_count}</p>
                                <p className="text-muted-foreground">{pct}% · {tr("moy.", "avg")} {a.avg_score}%</p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">
              {tr("Sélectionnez une classe.", "Select a class.")}
            </CardContent></Card>
          )}
        </div>
      </div>

      <AssignmentSubmissionsDialog
        assignmentId={submissionsFor?.id ?? null}
        assignmentTitle={submissionsFor?.title}
        open={!!submissionsFor}
        onOpenChange={(o) => { if (!o) setSubmissionsFor(null); }}
      />
    </DashboardLayout>
  );
};

export default TeacherClasses;
