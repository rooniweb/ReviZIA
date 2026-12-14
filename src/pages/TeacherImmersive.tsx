import { Link, useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Microscope, Edit3, Eye, ArrowLeft } from "lucide-react";
import { MOCK_CHAPTERS } from "@/features/immersive/data";
import { useLanguage } from "@/i18n/LanguageContext";
import { getSubjectLabel } from "@/constants/subjects";
import LaboPasserelle from "@/features/immersive/LaboPasserelle";
import LaboShell from "@/features/immersive/LaboShell";

const TeacherImmersive = () => {
  const { lang } = useLanguage();
  const [params] = useSearchParams();
  const laboUrl = import.meta.env.VITE_LABO_URL as string | undefined;
  const showPasserelle = params.get("passerelle") === "1" || (!!laboUrl && params.get("internal") !== "1");

  if (showPasserelle) {
    return (
      <DashboardLayout role="teacher">
        <LaboPasserelle role="teacher" internalHref="/teacher/immersive" />
      </DashboardLayout>
    );
  }

  return (
    <LaboShell role="teacher" exitTo="/teacher">
      <div className="p-4 sm:p-8 max-w-6xl mx-auto">
        <Link to="/teacher/immersive" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary mb-3">
          <ArrowLeft className="h-3 w-3" /> {lang === "fr" ? "Retour passerelle" : "Back to gateway"}
        </Link>
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-gold flex items-center justify-center shadow-gold">
              <Microscope className="h-5 w-5 text-foreground" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold text-primary">
                {lang === "fr" ? "Mes chapitres immersifs — aperçu interne" : "My immersive chapters — internal"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {lang === "fr" ? "Démo locale en attendant l'extraction" : "Local demo pending extraction"}
              </p>
            </div>
          </div>
          <Link to="/teacher/immersive/new/edit">
            <Button className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4" /> {lang === "fr" ? "Nouveau chapitre" : "New chapter"}
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {MOCK_CHAPTERS.map((c) => (
            <Card key={c.id} className="p-5 flex flex-col">
              <div className="flex items-start justify-between">
                <div className="text-3xl">{c.emoji}</div>
                <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded ${
                  c.status === "published" ? "bg-primary/10 text-primary" : "bg-accent/20 text-accent-foreground"
                }`}>
                  {c.status === "published"
                    ? lang === "fr" ? "Publié" : "Published"
                    : lang === "fr" ? "Brouillon" : "Draft"}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-primary mt-3">{c.title}</h3>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{c.subtitle}</p>
              <div className="text-xs text-muted-foreground mt-2">
                {getSubjectLabel(c.subject_id, lang)} · {c.structures.length} {lang === "fr" ? "structures" : "structures"}
              </div>
              <div className="mt-auto pt-4 flex gap-2">
                <Link to={`/teacher/immersive/${c.id}/edit`} className="flex-1">
                  <Button variant="outline" size="sm" className="w-full gap-1.5">
                    <Edit3 className="h-3.5 w-3.5" /> {lang === "fr" ? "Éditer" : "Edit"}
                  </Button>
                </Link>
                <Link to={`/student/immersive/${c.subject_id}/${c.id}`}>
                  <Button variant="ghost" size="sm" className="gap-1.5">
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </LaboShell>
  );
};

export default TeacherImmersive;
