import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Microscope, ExternalLink, Sparkles, Box, Layers, Wand2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/integrations/supabase/client";

const LABO_URL = (import.meta.env.VITE_LABO_URL as string | undefined) ?? "https://labo.revizia.app";

interface Props {
  role: "student" | "teacher";
  internalHref: string;
}

const LaboPasserelle = ({ role, internalHref }: Props) => {
  const { lang } = useLanguage();

  const openLabo = async () => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const refresh = data.session?.refresh_token;
    const params = new URLSearchParams();
    if (token) params.set("at", token);
    if (refresh) params.set("rt", refresh);
    params.set("role", role);
    window.location.href = `${LABO_URL}/auth/handoff#${params.toString()}`;
  };

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-10 w-10 rounded-xl bg-gradient-gold flex items-center justify-center shadow-gold">
          <Microscope className="h-5 w-5 text-foreground" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold text-primary">
            {lang === "fr" ? "Labo immersif" : "Immersive Lab"}
          </h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-accent" />
            {lang === "fr"
              ? "Le moteur 3D du Labo vit dans une application dédiée"
              : "The 3D Lab engine lives in a dedicated app"}
          </p>
        </div>
      </div>

      <Card className="mt-6 p-8 bg-gradient-to-br from-primary/5 via-background to-accent/10 border-primary/20">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div>
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-accent/20 text-accent-foreground mb-3">
              {lang === "fr" ? "Nouveau · projet dédié" : "New · dedicated app"}
            </span>
            <h2 className="font-display text-2xl font-bold text-primary leading-tight">
              {role === "student"
                ? lang === "fr"
                  ? "Plonge dans des leçons 3D interactives"
                  : "Dive into interactive 3D lessons"
                : lang === "fr"
                ? "Crée des chapitres immersifs pour ta classe"
                : "Build immersive chapters for your class"}
            </h2>
            <p className="text-sm text-muted-foreground mt-3">
              {lang === "fr"
                ? "Le Labo est un site dédié, optimisé pour Three.js / WebGL. Tu y accèdes avec ton compte RéviZIA — ton XP et ta progression continuent d'être synchronisés."
                : "The Lab is a dedicated site optimised for Three.js / WebGL. Sign in with your RéviZIA account — XP and progress stay in sync."}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <Button onClick={openLabo} size="lg" className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-elegant">
                {lang === "fr" ? "Ouvrir le Labo" : "Open the Lab"}
                <ExternalLink className="h-4 w-4" />
              </Button>
              <Link to={`${internalHref}?internal=1`}>
                <Button variant="outline" size="lg">
                  {lang === "fr" ? "Aperçu interne (démo)" : "Internal preview (demo)"}
                </Button>
              </Link>
            </div>
            <p className="text-[11px] text-muted-foreground mt-3">
              labo.revizia.app · {lang === "fr" ? "SSO via Supabase partagé" : "SSO via shared Supabase"}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Box, label: lang === "fr" ? "Modèles 3D" : "3D models" },
              { icon: Layers, label: lang === "fr" ? "Calques anatomiques" : "Anatomy layers" },
              { icon: Wand2, label: lang === "fr" ? "Éditeur visuel" : "Visual editor" },
              { icon: Sparkles, label: lang === "fr" ? "Briefing IA" : "AI briefing" },
            ].map((f, i) => (
              <div key={i} className="p-4 rounded-xl bg-card border flex flex-col items-start gap-2">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <f.icon className="h-4 w-4 text-primary" />
                </div>
                <span className="text-xs font-semibold">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default LaboPasserelle;
