import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { School, Plus, Loader2, Users, GraduationCap, Copy, Check } from "lucide-react";
import { useMySchools, useSchoolAdminClasses, useSchoolAdminCreateClass } from "@/hooks/useSchools";
import { SchoolRegistrationDialog } from "@/components/schools/SchoolRegistrationDialog";
import { LEVELS, SERIES, GROUPS, composeClassName } from "@/constants/levels";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";

const SchoolAdminDashboard = () => {
  const { lang } = useLanguage();
  const tr = (fr: string, en: string) => (lang === "fr" ? fr : en);
  const { toast } = useToast();
  const { data: schools, isLoading } = useMySchools();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    if (!selectedId && schools?.length) setSelectedId(schools.find((s) => s.is_verified)?.id ?? schools[0].id);
  }, [schools, selectedId]);

  const selected = (schools ?? []).find((s) => s.id === selectedId);
  const { data: classes } = useSchoolAdminClasses(selected?.is_verified ? selected.id : undefined);
  const createMut = useSchoolAdminCreateClass();

  const [openCreate, setOpenCreate] = useState(false);
  const [cLevel, setCLevel] = useState("Terminale");
  const [cSerie, setCSerie] = useState("");
  const [cGroupe, setCGroupe] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopied(code);
    toast({ title: tr("Code copié", "Copied") });
    setTimeout(() => setCopied(null), 1500);
  };

  const handleCreate = async () => {
    if (!selected || !cLevel) return;
    try {
      await createMut.mutateAsync({ school_id: selected.id, level: cLevel, serie: cSerie || null, groupe: cGroupe || null });
      toast({ title: tr("Classe créée", "Class created"), description: composeClassName(cLevel, cSerie, cGroupe) });
      setOpenCreate(false); setCSerie(""); setCGroupe("");
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };

  if (isLoading) {
    return <DashboardLayout role="school_admin"><div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></DashboardLayout>;
  }

  if (!schools || schools.length === 0) {
    return (
      <DashboardLayout role="school_admin">
        <Card><CardContent className="py-16 text-center space-y-4">
          <School className="h-16 w-16 mx-auto text-muted-foreground" />
          <h2 className="font-display text-xl font-bold">{tr("Aucun établissement", "No school yet")}</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {tr("Inscrivez votre établissement pour commencer à gérer vos classes, enseignants et élèves.",
                "Register your school to start managing your classes, teachers and students.")}
          </p>
          <SchoolRegistrationDialog />
        </CardContent></Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="school_admin">
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{tr("Mon établissement", "My school")}</h1>
          <p className="text-sm text-muted-foreground">
            {tr("Gérez vos classes et enseignants.", "Manage your classes and teachers.")}
          </p>
        </div>
        <div className="flex gap-2">
          {schools.length > 1 && (
            <Select value={selectedId ?? ""} onValueChange={setSelectedId}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                {schools.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <SchoolRegistrationDialog />
        </div>
      </div>

      {selected && (
        <>
          <Card className="mb-6">
            <CardContent className="py-4 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <School className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <div className="font-semibold">{selected.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {selected.title} · {selected.city ?? "—"} · <span className="font-mono">{selected.code}</span>
                  </div>
                </div>
              </div>
              {selected.is_verified ? (
                <Badge className="bg-emerald-600">{tr("Validé", "Verified")}</Badge>
              ) : (
                <Badge variant="outline" className="border-amber-500 text-amber-600">
                  {tr("En attente de validation par RéviZIA", "Awaiting RéviZIA approval")}
                </Badge>
              )}
            </CardContent>
          </Card>

          {!selected.is_verified ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">
              {tr("Vous pourrez gérer vos classes dès que votre établissement aura été validé.",
                  "You will be able to manage classes once your school is approved.")}
            </CardContent></Card>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />{tr("Classes", "Classes")} ({classes?.length ?? 0})
                </h2>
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
                          <SelectContent>{LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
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
                      <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                        <span className="text-muted-foreground">{tr("Aperçu :", "Preview:")}</span>{" "}
                        <span className="font-semibold">{composeClassName(cLevel, cSerie, cGroupe)}</span>
                      </div>
                      <Button onClick={handleCreate} disabled={createMut.isPending} className="w-full">
                        {createMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : tr("Créer", "Create")}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(classes ?? []).map((c: any) => (
                  <Card key={c.id}>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">{c.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Users className="h-3 w-3" />{c.students_count} {tr("élèves", "students")}</span>
                        <span>{c.teachers_count} {tr("profs", "teachers")}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="text-xs bg-muted px-2 py-1 rounded flex-1">{c.invite_code}</code>
                        <Button size="icon" variant="ghost" onClick={() => copyCode(c.invite_code)}>
                          {copied === c.invite_code ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {(classes ?? []).length === 0 && (
                  <Card className="col-span-full"><CardContent className="py-12 text-center text-muted-foreground">
                    {tr("Aucune classe créée.", "No class yet.")}
                  </CardContent></Card>
                )}
              </div>
            </>
          )}
        </>
      )}
    </DashboardLayout>
  );
};

export default SchoolAdminDashboard;
