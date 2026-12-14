import { useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Copy, Loader2, RefreshCw, ExternalLink, GraduationCap, School } from "lucide-react";
import { Link } from "react-router-dom";

type SeedResult = {
  ok: boolean;
  credentials?: { email: string; password: string };
  userId?: string;
  schoolId?: string;
  classId?: string;
  className?: string;
  error?: string;
};

const TEST_ACCOUNTS = [
  {
    id: "moustapha",
    label: "Moustapha FALL",
    role: "Élève",
    level: "Quatrième A",
    school: "CEM Unité 19 des Parcelles Assainies (Dakar)",
    seedFn: "seed-moustapha",
    fallbackEmail: "moustapha.fall@revizia.demo",
    fallbackPassword: "MoustaphaFall4e!",
    notes: "Charge auto le programme SVT 4ème (8 chapitres, 3D uterus + cellule).",
  },
];

const AdminTestAccounts = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, SeedResult>>({});

  const runSeed = async (id: string, fn: string) => {
    setLoading(id);
    try {
      const { data, error } = await supabase.functions.invoke(fn, { body: {} });
      if (error) throw error;
      const res = data as SeedResult;
      setResults((r) => ({ ...r, [id]: res }));
      toast({ title: res.ok ? "Compte prêt" : "Erreur", description: res.className ?? res.error });
    } catch (e: any) {
      setResults((r) => ({ ...r, [id]: { ok: false, error: e.message } }));
      toast({ variant: "destructive", title: "Échec du seed", description: e.message });
    } finally {
      setLoading(null);
    }
  };

  const copy = (v: string) => {
    navigator.clipboard.writeText(v);
    toast({ title: "Copié", description: v });
  };

  return (
    <DashboardLayout role="admin">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Comptes de test</h1>
        <p className="text-sm text-muted-foreground">
          Provisionne et récupère les identifiants des élèves de démo pour vérifier les programmes.
        </p>
      </div>

      <div className="grid gap-4">
        {TEST_ACCOUNTS.map((acc) => {
          const res = results[acc.id];
          const creds = res?.credentials ?? { email: acc.fallbackEmail, password: acc.fallbackPassword };
          const isLoading = loading === acc.id;
          return (
            <Card key={acc.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-accent" /> {acc.label}
                    <Badge variant="secondary">{acc.role}</Badge>
                    <Badge>{acc.level}</Badge>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <School className="h-3 w-3" /> {acc.school}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">{acc.notes}</p>
                </div>
                <Button size="sm" onClick={() => runSeed(acc.id, acc.seedFn)} disabled={isLoading}>
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />}
                  {isLoading ? "Provisionnement…" : "Provisionner / Rafraîchir"}
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <CredRow label="Email" value={creds.email} onCopy={copy} />
                  <CredRow label="Mot de passe" value={creds.password} onCopy={copy} mono />
                </div>
                {res?.className && (
                  <div className="text-xs text-muted-foreground border-t pt-2">
                    Classe : <span className="font-medium text-foreground">{res.className}</span> ·
                    class_id: <code className="text-[10px]">{res.classId}</code>
                  </div>
                )}
                {res?.error && (
                  <div className="text-xs text-destructive border-t pt-2">Erreur : {res.error}</div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button asChild size="sm" variant="outline">
                    <Link to="/auth"><ExternalLink className="h-3 w-3 mr-1" /> Page connexion</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/student/immersive?subject=svt&internal=1">
                      <ExternalLink className="h-3 w-3 mr-1" /> Labo SVT
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground mt-6">
        Astuce : déconnecte-toi puis reconnecte-toi avec l'email/mdp ci-dessus pour voir le programme
        <strong> 4ème</strong> se charger automatiquement dans le labo immersif (routage basé sur le niveau de la classe).
      </p>
    </DashboardLayout>
  );
};

const CredRow = ({
  label,
  value,
  onCopy,
  mono,
}: {
  label: string;
  value: string;
  onCopy: (v: string) => void;
  mono?: boolean;
}) => (
  <div className="flex items-center justify-between gap-2 p-2 rounded-md border bg-muted/30">
    <div className="min-w-0">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-sm truncate ${mono ? "font-mono" : ""}`}>{value}</div>
    </div>
    <Button size="icon" variant="ghost" onClick={() => onCopy(value)}>
      <Copy className="h-4 w-4" />
    </Button>
  </div>
);

export default AdminTestAccounts;
