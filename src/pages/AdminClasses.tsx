import { useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, RefreshCw, Copy, Check, GraduationCap, ChevronRight, Loader2, Trash2, UserPlus, School } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { LEVELS, SERIES, GROUPS, composeClassName } from "@/constants/levels";
import { TERMINALE_SUBJECTS, getSubjectLabel } from "@/constants/subjects";
import {
  useAdminClassList, useAdminClassTeachers, useAdminCreateClass,
  useAdminRegenCode, useAdminAssignTeacher, useAdminRemoveTeacher,
  useAdminSearchTeachers,
} from "@/hooks/useClasses";

const AdminClasses = () => {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const tr = (fr: string, en: string) => (lang === "fr" ? fr : en);

  const { data: classes, isLoading } = useAdminClassList();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = (classes ?? []).find((c) => c.id === selectedId) ?? (classes ?? [])[0];
  const activeId = selected?.id;

  const { data: classTeachers } = useAdminClassTeachers(activeId);

  const createMut = useAdminCreateClass();
  const regenMut = useAdminRegenCode();
  const assignMut = useAdminAssignTeacher();
  const removeMut = useAdminRemoveTeacher();

  // Create class form
  const [openCreate, setOpenCreate] = useState(false);
  const [cLevel, setCLevel] = useState("Terminale");
  const [cSerie, setCSerie] = useState<string>("");
  const [cGroupe, setCGroupe] = useState<string>("");
  const [cSchool, setCSchool] = useState("");

  // Assign teacher form
  const [openAssign, setOpenAssign] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [pickedTeacher, setPickedTeacher] = useState<{ id: string; name: string } | null>(null);
  const [pickedSubject, setPickedSubject] = useState("");
  const { data: teacherResults } = useAdminSearchTeachers(searchQ);

  const [copied, setCopied] = useState<string | null>(null);
  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopied(code);
    toast({ title: tr("Code copié", "Code copied") });
    setTimeout(() => setCopied(null), 1800);
  };

  const previewName = composeClassName(cLevel, cSerie, cGroupe);

  const handleCreate = async () => {
    if (!cLevel) return;
    try {
      await createMut.mutateAsync({ level: cLevel, serie: cSerie || null, groupe: cGroupe || null, school: cSchool || null });
      toast({ title: tr("Classe créée", "Class created"), description: previewName });
      setOpenCreate(false); setCSerie(""); setCGroupe(""); setCSchool("");
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };

  const handleAssign = async () => {
    if (!activeId || !pickedTeacher || !pickedSubject) return;
    try {
      await assignMut.mutateAsync({ classId: activeId, teacherId: pickedTeacher.id, subject: pickedSubject });
      toast({ title: tr("Enseignant rattaché", "Teacher assigned") });
      setOpenAssign(false); setPickedTeacher(null); setPickedSubject(""); setSearchQ("");
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };

  return (
    <DashboardLayout role="admin">
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{tr("Gestion des classes", "Class management")}</h1>
          <p className="text-sm text-muted-foreground">
            {tr("Créez les classes, rattachez les enseignants par matière, gérez les codes d'inscription.",
                "Create classes, assign teachers per subject, manage invite codes.")}
          </p>
        </div>
        <Dialog open={openCreate} onOpenChange={setOpenCreate}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />{tr("Nouvelle classe", "New class")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{tr("Nouvelle classe", "New class")}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">{tr("Niveau", "Level")} *</label>
                <Select value={cLevel} onValueChange={setCLevel}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">{tr("Série", "Serie")}</label>
                  <Select value={cSerie || "_none"} onValueChange={(v) => setCSerie(v === "_none" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_none">—</SelectItem>
                      {SERIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">{tr("Groupe", "Group")}</label>
                  <Select value={cGroupe || "_none"} onValueChange={(v) => setCGroupe(v === "_none" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_none">—</SelectItem>
                      {GROUPS.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Input placeholder={tr("Établissement (optionnel)", "School (optional)")} value={cSchool} onChange={(e) => setCSchool(e.target.value)} />
              <div className="rounded-md bg-accent/50 px-3 py-2 text-sm">
                <span className="text-muted-foreground">{tr("Nom complet :", "Full name:")} </span>
                <span className="font-semibold">{previewName || "—"}</span>
              </div>
              <Button onClick={handleCreate} disabled={createMut.isPending || !cLevel} className="w-full">
                {createMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : tr("Créer la classe", "Create class")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* List */}
        <div className="lg:col-span-1 space-y-3">
          {isLoading && <p className="text-sm text-muted-foreground">{tr("Chargement…", "Loading…")}</p>}
          {(classes ?? []).length === 0 && !isLoading && (
            <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">
              {tr("Aucune classe. Créez la première !", "No classes yet. Create the first one!")}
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
                        <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><GraduationCap className="h-3 w-3" />{c.teachers_count}</span>
                          <span className="flex items-center gap-1"><Users className="h-3 w-3" />{c.students_count}</span>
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

        {/* Detail */}
        <div className="lg:col-span-2 space-y-6">
          {selected ? (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
                  <div>
                    <CardTitle className="text-lg">{selected.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      {selected.level}{selected.serie ? ` · ${selected.serie}` : ""}{selected.groupe ? ` · ${tr("Groupe", "Group")} ${selected.groupe}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="font-mono text-base px-3 py-1">{selected.invite_code}</Badge>
                    <Button size="icon" variant="outline" onClick={() => copyCode(selected.invite_code)} title={tr("Copier", "Copy")}>
                      {copied === selected.invite_code ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </Button>
                    <Button size="icon" variant="outline" onClick={async () => {
                      try { const code = await regenMut.mutateAsync(selected.id); toast({ title: tr(`Nouveau code: ${code}`, `New code: ${code}`) }); }
                      catch (e: any) { toast({ variant: "destructive", title: e.message ?? "Error" }); }
                    }} title={tr("Régénérer", "Regenerate")}>
                      <RefreshCw className={`h-4 w-4 ${regenMut.isPending ? "animate-spin" : ""}`} />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    {tr("Code à partager aux élèves pour rejoindre cette classe.", "Share this code with students to join the class.")}
                  </p>
                </CardContent>
              </Card>

              {/* Teachers assigned */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">{tr("Enseignants", "Teachers")} ({classTeachers?.length ?? 0})</CardTitle>
                  <Dialog open={openAssign} onOpenChange={setOpenAssign}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline"><UserPlus className="h-4 w-4 mr-1" />{tr("Rattacher", "Assign")}</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle>{tr("Rattacher un enseignant", "Assign a teacher")}</DialogTitle></DialogHeader>
                      <div className="space-y-3">
                        <Input placeholder={tr("Rechercher un enseignant…", "Search a teacher…")} value={searchQ} onChange={(e) => setSearchQ(e.target.value)} />
                        <div className="max-h-48 overflow-y-auto border rounded-md divide-y">
                          {(teacherResults ?? []).length === 0 && (
                            <p className="text-xs text-muted-foreground p-3 text-center">{tr("Aucun enseignant trouvé.", "No teachers found.")}</p>
                          )}
                          {(teacherResults ?? []).map((t) => (
                            <button key={t.user_id}
                              onClick={() => setPickedTeacher({ id: t.user_id, name: t.display_name })}
                              className={`w-full text-left p-2 text-sm hover:bg-accent/40 ${pickedTeacher?.id === t.user_id ? "bg-accent" : ""}`}>
                              <p className="font-medium">{t.display_name}</p>
                              <p className="text-xs text-muted-foreground">{t.school || "—"}</p>
                            </button>
                          ))}
                        </div>
                        <Select value={pickedSubject} onValueChange={setPickedSubject}>
                          <SelectTrigger><SelectValue placeholder={tr("Matière enseignée", "Subject taught")} /></SelectTrigger>
                          <SelectContent>
                            {TERMINALE_SUBJECTS.map((s) => (
                              <SelectItem key={s.id} value={s.id}>{getSubjectLabel(s.id, lang)}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button onClick={handleAssign} disabled={assignMut.isPending || !pickedTeacher || !pickedSubject} className="w-full">
                          {assignMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : tr("Rattacher", "Assign")}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {(classTeachers ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tr("Aucun enseignant rattaché.", "No teacher assigned.")}</p>
                  ) : (
                    <div className="space-y-2">
                      {classTeachers!.map((ct) => (
                        <div key={ct.id} className="flex items-center justify-between gap-3 p-2 rounded-md hover:bg-accent/40">
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{ct.display_name}</p>
                            <p className="text-xs text-muted-foreground">{getSubjectLabel(ct.subject, lang)}</p>
                          </div>
                          <Button size="icon" variant="ghost" onClick={async () => {
                            try { await removeMut.mutateAsync(ct.id); toast({ title: tr("Retiré", "Removed") }); }
                            catch (e: any) { toast({ variant: "destructive", title: e.message ?? "Error" }); }
                          }}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">{tr("Élèves", "Students")}</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {selected.students_count} {tr("élève(s) inscrit(s) via le code d'invitation.", "student(s) joined via the invite code.")}
                  </p>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">
              {tr("Sélectionnez une classe pour voir les détails.", "Select a class to see details.")}
            </CardContent></Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminClasses;
