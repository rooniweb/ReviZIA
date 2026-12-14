import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Library, ArrowRight, Sparkles } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/LanguageContext";
import { TERMINALE_SUBJECTS } from "@/constants/subjects";
import { SCOPES, countsFor, progressFor, DEMO_RESOURCES } from "@/features/knowledge/demoCatalog";
import ResourceCard from "@/features/knowledge/ResourceCard";

/** Motif bento : tailles alternées pour un rythme visuel. */
const SPANS = [
  "md:col-span-2 md:row-span-2",
  "md:col-span-1",
  "md:col-span-1",
  "md:col-span-2",
  "md:col-span-1",
  "md:col-span-1",
  "md:col-span-1",
  "md:col-span-2",
];

const KnowledgeHub = () => {
  const { lang } = useLanguage();
  const [query, setQuery] = useState("");

  const subjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TERMINALE_SUBJECTS.filter((s) => !q || s[lang].toLowerCase().includes(q));
  }, [query, lang]);

  const recent = useMemo(
    () =>
      [...DEMO_RESOURCES]
        .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt))
        .slice(0, 4),
    [],
  );

  return (
    <DashboardLayout role="student">
      <div className="space-y-8">
        {/* Héros */}
        <section className="relative overflow-hidden rounded-2xl border bg-gradient-card p-6 sm:p-8 shadow-card">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gradient-gold opacity-20 blur-2xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Library className="h-3.5 w-3.5" />
                {lang === "fr" ? "Banque de connaissances" : "Knowledge bank"}
              </span>
              <h1 className="font-display text-2xl font-bold sm:text-3xl">
                {lang === "fr"
                  ? "Toutes tes ressources, module par module"
                  : "All your resources, module by module"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {lang === "fr"
                  ? "Base nationale, ressources de ton établissement, cours de tes professeurs et ta bibliothèque personnelle — réunis dans un seul catalogue."
                  : "National library, school resources, teacher lessons and your personal library — in one catalogue."}
              </p>
            </div>
            <div className="w-full max-w-sm">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={lang === "fr" ? "Rechercher un module…" : "Search a module…"}
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SCOPES.map((s) => (
              <div key={s.id} className="rounded-xl border bg-card/70 p-3">
                <div className="text-lg">{s.emoji}</div>
                <div className="mt-1 text-sm font-semibold">{s[lang]}</div>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                  {lang === "fr" ? s.descFr : s.descEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Reprendre */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">
              {lang === "fr" ? "Reprendre là où tu t'es arrêté" : "Pick up where you left off"}
            </h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/student/workspace">
                <Sparkles className="mr-1.5 h-4 w-4" />
                {lang === "fr" ? "Espace de travail" : "Workspace"}
              </Link>
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {recent.map((r) => (
              <ResourceCard key={r.id} resource={r} lang={lang} />
            ))}
          </div>
        </section>

        {/* Bento des modules */}
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold">
            {lang === "fr" ? "Tes modules" : "Your modules"}
          </h2>
          <div className="grid auto-rows-[132px] grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
            {subjects.map((s, i) => {
              const counts = countsFor(s.id);
              const progress = progressFor(s.id);
              const large = SPANS[i % SPANS.length].includes("row-span-2");
              return (
                <Link
                  key={s.id}
                  to={`/student/knowledge/${s.id}`}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-4 shadow-card transition-all hover:-translate-y-1 hover:shadow-elevated ${SPANS[i % SPANS.length]}`}
                >
                  <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary/5 transition-transform group-hover:scale-150" />
                  <div className="relative flex items-start justify-between">
                    <span className={large ? "text-4xl" : "text-2xl"}>{s.emoji}</span>
                    <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 text-primary transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                  </div>
                  <div className="relative space-y-2">
                    <h3 className={`font-display font-bold leading-tight ${large ? "text-xl" : "text-sm"}`}>
                      {s[lang]}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {counts.total} {lang === "fr" ? "ressources" : "resources"} ·{" "}
                      {counts.teacher} {lang === "fr" ? "du prof" : "from teacher"}
                    </p>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-gradient-gold" style={{ width: `${progress}%` }} />
                    </div>
                    {large && (
                      <p className="text-xs text-muted-foreground">
                        {lang === "fr"
                          ? `Progression ${progress}% · base nationale, établissement, professeur et personnelle`
                          : `Progress ${progress}% · national, school, teacher and personal libraries`}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

export default KnowledgeHub;
