import { useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BookOpen, GraduationCap, Bell, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { useStudentClassList, useJoinClass } from "@/hooks/useClasses";

const StudentClasses = () => {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const tr = (fr: string, en: string) => (lang === "fr" ? fr : en);

  const { data: classes, isLoading } = useStudentClassList();
  const joinMut = useJoinClass();
  const [code, setCode] = useState("");

  const handleJoin = async () => {
    if (!code.trim()) return;
    try {
      await joinMut.mutateAsync(code.trim());
      toast({ title: tr("Classe rejointe !", "Joined class!") });
      setCode("");
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };

  return (
    <DashboardLayout role="student">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">{tr("Mes classes", "My classes")}</h1>
        <p className="text-sm text-muted-foreground">
          {tr("Rejoignez votre classe avec le code fourni par votre établissement.",
              "Join your class with the code provided by your school.")}
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader><CardTitle className="text-base">{tr("Rejoindre une classe", "Join a class")}</CardTitle></CardHeader>
        <CardContent className="flex gap-2">
          <Input
            placeholder={tr("Code à 6 caractères", "6-character code")}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
            className="font-mono uppercase"
          />
          <Button onClick={handleJoin} disabled={joinMut.isPending || !code.trim()}>
            {joinMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : tr("Rejoindre", "Join")}
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading && <p className="text-sm text-muted-foreground">{tr("Chargement…", "Loading…")}</p>}
        {(classes ?? []).length === 0 && !isLoading && (
          <Card className="md:col-span-2">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              {tr("Vous n'avez encore rejoint aucune classe.", "You haven't joined any class yet.")}
            </CardContent>
          </Card>
        )}
        {(classes ?? []).map((c) => (
          <Card key={c.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {c.level}{c.serie ? ` · ${c.serie}` : ""}{c.groupe ? ` · ${tr("Groupe", "Group")} ${c.groupe}` : ""}
                  </p>
                  {c.teachers.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {c.teachers.map((t, i) => (
                        <p key={i} className="text-xs text-muted-foreground flex items-center gap-1">
                          <GraduationCap className="h-3 w-3" /> {t}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
                {c.pending_assignments > 0 && (
                  <Badge variant="destructive" className="flex items-center gap-1">
                    <Bell className="h-3 w-3" /> {c.pending_assignments}
                  </Badge>
                )}
              </div>
              <div className="mt-3 pt-3 border-t flex items-center gap-2 text-xs text-muted-foreground">
                <BookOpen className="h-3 w-3" />
                {c.pending_assignments === 0
                  ? tr("Pas de devoir en attente", "No pending assignments")
                  : tr(`${c.pending_assignments} devoir(s) à faire`, `${c.pending_assignments} pending assignment(s)`)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default StudentClasses;
