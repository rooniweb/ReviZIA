import { useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { School, CheckCircle2, XCircle, Plus, Loader2, MapPin } from "lucide-react";
import { useAdminListSchools, useAdminCreateSchool, useAdminVerifySchool } from "@/hooks/useSchools";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";

const SuperAdminSchools = () => {
  const { lang } = useLanguage();
  const tr = (fr: string, en: string) => (lang === "fr" ? fr : en);
  const { toast } = useToast();
  const [pendingOnly, setPendingOnly] = useState(false);
  const { data: schools, isLoading } = useAdminListSchools(pendingOnly);
  const createMut = useAdminCreateSchool();
  const verifyMut = useAdminVerifySchool();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("lycee");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");

  const create = async () => {
    if (!name.trim()) return;
    try {
      await createMut.mutateAsync({ name, type, city, region });
      toast({ title: tr("Établissement créé", "School created") });
      setOpen(false); setName(""); setCity(""); setRegion("");
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };

  const verify = async (id: string, approve: boolean) => {
    try {
      await verifyMut.mutateAsync({ school_id: id, approve });
      toast({ title: approve ? tr("Établissement validé", "School verified") : tr("Validation retirée", "Verification removed") });
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };

  return (
    <DashboardLayout role="admin">
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{tr("Établissements", "Schools")}</h1>
          <p className="text-sm text-muted-foreground">
            {tr("Validez les inscriptions et créez de nouveaux établissements.", "Approve registrations and create new schools.")}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPendingOnly((v) => !v)}>
            {pendingOnly ? tr("Tous", "All") : tr("En attente uniquement", "Pending only")}
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" />{tr("Nouvel établissement", "New school")}</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{tr("Nouvel établissement", "New school")}</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <Input placeholder={tr("Nom", "Name")} value={name} onChange={(e) => setName(e.target.value)} />
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lycee">{tr("Lycée", "High school")}</SelectItem>
                    <SelectItem value="college">{tr("Collège", "Middle school")}</SelectItem>
                    <SelectItem value="autre">{tr("Autre", "Other")}</SelectItem>
                  </SelectContent>
                </Select>
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder={tr("Ville", "City")} value={city} onChange={(e) => setCity(e.target.value)} />
                  <Input placeholder={tr("Région", "Region")} value={region} onChange={(e) => setRegion(e.target.value)} />
                </div>
                <Button onClick={create} disabled={createMut.isPending || !name.trim()} className="w-full">
                  {createMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : tr("Créer", "Create")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(schools ?? []).map((s) => (
            <Card key={s.id} className={s.is_verified ? "" : "border-amber-500/40"}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base truncate flex items-center gap-2">
                      <School className="h-4 w-4 text-primary shrink-0" />
                      {s.name}
                    </CardTitle>
                    <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3" />{[s.city, s.region].filter(Boolean).join(", ") || "—"}
                    </div>
                  </div>
                  {s.is_verified ? (
                    <Badge variant="default" className="bg-emerald-600">{tr("Validé", "Verified")}</Badge>
                  ) : (
                    <Badge variant="outline" className="border-amber-500 text-amber-600">{tr("En attente", "Pending")}</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span>{s.admins_count ?? 0} admin(s)</span>
                  <span>{s.classes_count ?? 0} {tr("classe(s)", "class(es)")}</span>
                  <span className="font-mono">{s.code}</span>
                </div>
                {!s.is_verified ? (
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={() => verify(s.id, true)}>
                      <CheckCircle2 className="h-4 w-4 mr-1" />{tr("Valider", "Approve")}
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => verify(s.id, false)}>
                    <XCircle className="h-4 w-4 mr-1" />{tr("Retirer", "Revoke")}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
          {(schools ?? []).length === 0 && (
            <Card className="col-span-full"><CardContent className="py-12 text-center text-muted-foreground">
              {tr("Aucun établissement.", "No school yet.")}
            </CardContent></Card>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};

export default SuperAdminSchools;
