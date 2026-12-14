import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRegisterSchool } from "@/hooks/useSchools";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { School } from "lucide-react";

export const SchoolRegistrationDialog = ({ trigger }: { trigger?: React.ReactNode }) => {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const tr = (fr: string, en: string) => (lang === "fr" ? fr : en);
  const mut = useRegisterSchool();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("lycee");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [title, setTitle] = useState("proviseur");

  const submit = async () => {
    if (!name.trim()) return;
    try {
      await mut.mutateAsync({ name, type, city, region, title });
      toast({
        title: tr("Demande envoyée", "Request submitted"),
        description: tr("Votre établissement sera activé après validation par RéviZIA.", "Your school will be activated after RéviZIA validation."),
      });
      setOpen(false); setName(""); setCity(""); setRegion("");
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline">
            <School className="h-4 w-4 mr-2" />
            {tr("Inscrire mon établissement", "Register my school")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{tr("Inscription d'un établissement", "School registration")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">{tr("Nom de l'établissement", "School name")} *</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Lycée Seydina Limamoulaye" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{tr("Type", "Type")}</label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="lycee">{tr("Lycée", "High school")}</SelectItem>
                  <SelectItem value="college">{tr("Collège", "Middle school")}</SelectItem>
                  <SelectItem value="autre">{tr("Autre", "Other")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{tr("Votre fonction", "Your title")}</label>
              <Select value={title} onValueChange={setTitle}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="proviseur">{tr("Proviseur", "Principal")}</SelectItem>
                  <SelectItem value="censeur">{tr("Censeur", "Vice-principal")}</SelectItem>
                  <SelectItem value="responsable_pedagogique">{tr("Responsable pédagogique", "Pedagogical lead")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{tr("Ville", "City")}</label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Dakar" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{tr("Région", "Region")}</label>
              <Input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Dakar" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {tr("Votre demande sera examinée par l'équipe RéviZIA. Vous serez notifié à l'activation.",
                "Your request will be reviewed by RéviZIA. You'll be notified upon activation.")}
          </p>
          <Button onClick={submit} disabled={mut.isPending || !name.trim()} className="w-full">
            {mut.isPending ? tr("Envoi…", "Sending…") : tr("Envoyer la demande", "Send request")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
