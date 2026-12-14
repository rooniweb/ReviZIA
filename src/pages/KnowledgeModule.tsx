import { useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Search,
  Upload,
  Target,
  StickyNote,
  Ticket,
  Library,
  Sparkles,
  Clock,
  CheckCircle2,
  CircleDot,
  Plus,
  Camera,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { TERMINALE_SUBJECTS, getSubjectLabel, getSubjectEmoji } from "@/constants/subjects";
import {
  SCOPES,
  ResourceScope,
  ResourceKind,
  resourcesFor,
  progressFor,
  KIND_LABEL,
  KnowledgeResource,
} from "@/features/knowledge/demoCatalog";
import {
  notesFor,
  ticketsFor,
  objectivesFor,
  TICKET_LABEL,
  STATUS_LABEL,
} from "@/features/knowledge/moduleUniverse";
import ResourceCard from "@/features/knowledge/ResourceCard";
import ProgramGauge from "@/features/knowledge/ProgramGauge";
import TicketThread from "@/features/knowledge/TicketThread";
import LessonViewer from "@/features/knowledge/LessonViewer";
import OcrLessonStudio from "@/features/knowledge/OcrLessonStudio";
import {
  useAddKnowledgeResources,
  useKnowledgeResources,
} from "@/hooks/useKnowledgeResources";

const KINDS: ResourceKind[] = ["pdf", "doc", "image", "audio", "note"];

const KnowledgeModule = () => {
  const { subjectId = "" } = useParams();
  const { lang } = useLanguage();
  const fr = lang === "fr";
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<ResourceKind | "all">("all");
  const [scope, setScope] = useState<ResourceScope | "all">("all");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [lesson, setLesson] = useState<KnowledgeResource | null>(null);
  const [thread, setThread] = useState<{ key: string; title: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exists = TERMINALE_SUBJECTS.some((s) => s.id === subjectId);
  const label = getSubjectLabel(subjectId, lang);
  const base = useMemo(() => resourcesFor(subjectId), [subjectId]);
  const { data: stored = [] } = useKnowledgeResources(subjectId);
  const addResources = useAddKnowledgeResources();
  const all = useMemo(() => [...stored, ...base], [stored, base]);

  const notes = useMemo(() => notesFor(subjectId, label), [subjectId, label]);
  const tickets = useMemo(() => ticketsFor(subjectId, label), [subjectId, label]);
  const objectives = useMemo(() => objectivesFor(subjectId, label), [subjectId, label]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (r) =>
        (kind === "all" || r.kind === kind) &&
        (scope === "all" || r.scope === scope) &&
        (!q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)),
    );
  }, [all, query, kind, scope]);

  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const rows = Array.from(files).map((f) => ({
      subject: subjectId,
      scope: "personal" as ResourceScope,
      kind: (f.type.includes("pdf")
        ? "pdf"
        : f.type.startsWith("image")
          ? "image"
          : f.type.startsWith("audio")
            ? "audio"
            : "doc") as ResourceKind,
      title: f.name.replace(/\.[^.]+$/, ""),
      description: fr ? "Document ajouté à ta base personnelle." : "Added to your personal library.",
      author: fr ? "Moi" : "Me",
      minutes: Math.max(2, Math.round(f.size / 120000)),
    }));
    setUploadOpen(false);
    addResources.mutate(rows, {
      onSuccess: () =>
        toast.success(
          fr
            ? `${rows.length} document(s) ajouté(s) à ${label}`
            : `${rows.length} document(s) added to ${label}`,
        ),
      onError: (e: unknown) =>
        toast.error(e instanceof Error ? e.message : fr ? "Échec de l'ajout." : "Upload failed."),
    });
  };

  if (!exists) {
    return (
      <DashboardLayout role="student">
        <div className="rounded-xl border bg-card p-8 text-center">
          <p className="text-sm text-muted-foreground">
            {fr ? "Module introuvable." : "Module not found."}
          </p>
          <Button asChild className="mt-4" variant="secondary">
            <Link to="/student/knowledge">{fr ? "Retour au catalogue" : "Back to catalogue"}</Link>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const progress = progressFor(subjectId);
  const openTickets = tickets.filter((t) => t.status !== "done").length;

  return (
    <DashboardLayout role="student">
      <div className="space-y-6">
        <Link
          to="/student/knowledge"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {fr ? "Catalogue" : "Catalogue"}
        </Link>

        {/* En-tête univers */}
        <header className="relative overflow-hidden rounded-2xl border bg-gradient-card p-6 shadow-card">
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-gold opacity-20 blur-2xl" />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <span className="text-4xl">{getSubjectEmoji(subjectId)}</span>
              <div>
                <h1 className="font-display text-2xl font-bold">{label}</h1>
                <p className="text-sm text-muted-foreground">
                  {all.length} {fr ? "ressources" : "resources"} · {notes.length}{" "}
                  {fr ? "notes" : "notes"} · {openTickets} {fr ? "en attente" : "pending"}
                </p>
                <div className="mt-2 h-1.5 w-48 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-gold"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setUploadOpen(true)}>
                <Upload className="mr-1.5 h-4 w-4" />
                {fr ? "Charger un document" : "Upload a document"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setStudioOpen(true)}>
                <Camera className="mr-1.5 h-4 w-4" />
                {fr ? "Studio leçon (photo)" : "Lesson studio (photo)"}
              </Button>
              <Button asChild size="sm">
                <Link to={`/student/workspace?subject=${subjectId}`}>
                  <Sparkles className="mr-1.5 h-4 w-4" />
                  {fr ? "Travailler ce module" : "Study this module"}
                </Link>
              </Button>
            </div>
          </div>

          {/* Compteurs par base */}
          <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SCOPES.map((s) => (
              <button
                key={s.id}
                onClick={() => setScope(s.id)}
                className="rounded-xl border bg-card/70 p-2.5 text-left transition-colors hover:bg-card"
              >
                <div className="text-base">{s.emoji}</div>
                <div className="mt-0.5 text-xs font-semibold">{s[lang]}</div>
                <div className="text-[11px] text-muted-foreground">
                  {all.filter((r) => r.scope === s.id).length}{" "}
                  {fr ? "documents" : "documents"}
                </div>
              </button>
            ))}
          </div>
        </header>

        <div className="flex gap-4">
        <Tabs defaultValue="resources" className="min-w-0 flex-1 space-y-5">
          <TabsList className="flex w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="resources" className="gap-1.5 text-xs">
              <Library className="h-3.5 w-3.5" />
              {fr ? "Ressources" : "Resources"}
            </TabsTrigger>
            <TabsTrigger value="notes" className="gap-1.5 text-xs">
              <StickyNote className="h-3.5 w-3.5" />
              {fr ? "Notes de cours" : "Course notes"}
            </TabsTrigger>
            <TabsTrigger value="tickets" className="gap-1.5 text-xs">
              <Ticket className="h-3.5 w-3.5" />
              {fr ? "Tickets" : "Tickets"}
              {openTickets > 0 && (
                <span className="ml-1 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">
                  {openTickets}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="goals" className="gap-1.5 text-xs">
              <Target className="h-3.5 w-3.5" />
              {fr ? "Objectifs" : "Goals"}
            </TabsTrigger>
          </TabsList>

          {/* RESSOURCES */}
          <TabsContent value="resources" className="space-y-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setScope("all")}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${scope === "all" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                >
                  {fr ? "Toutes les bases" : "All libraries"}
                </button>
                {SCOPES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setScope(s.id)}
                    className={`rounded-full border px-3 py-1 text-xs transition-colors ${scope === s.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                  >
                    {s.emoji} {s[lang]}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setKind("all")}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${kind === "all" ? "bg-accent text-accent-foreground" : "hover:bg-muted"}`}
                  >
                    {fr ? "Tous types" : "All types"}
                  </button>
                  {KINDS.map((k) => (
                    <button
                      key={k}
                      onClick={() => setKind(k)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${kind === k ? "bg-accent text-accent-foreground" : "hover:bg-muted"}`}
                    >
                      {KIND_LABEL[k][lang]}
                    </button>
                  ))}
                </div>
                <div className="relative w-44">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={fr ? "Rechercher…" : "Search…"}
                    className="h-8 pl-8 text-xs"
                  />
                </div>
              </div>
            </div>

            {SCOPES.map((s) => {
              const items = filtered.filter((r) => r.scope === s.id);
              if (!items.length) return null;
              return (
                <section key={s.id} className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <h2 className="font-display text-base font-bold">
                        {s.emoji} {s[lang]}
                      </h2>
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        {fr ? s.descFr : s.descEn}
                      </span>
                    </div>
                    {s.id === "personal" && (
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-[11px]"
                          onClick={() => setStudioOpen(true)}
                        >
                          <Camera className="mr-1 h-3 w-3" />
                          {fr ? "Studio photo" : "Photo studio"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-[11px]"
                          onClick={() => setUploadOpen(true)}
                        >
                          <Plus className="mr-1 h-3 w-3" />
                          {fr ? "Ajouter" : "Add"}
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {items.map((r) => (
                      <ResourceCard key={r.id} resource={r} lang={lang} onOpen={setLesson} />
                    ))}
                  </div>
                </section>
              );
            })}

            {!filtered.length && (
              <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
                {fr ? "Aucune ressource pour ces filtres." : "No resource for these filters."}
              </div>
            )}
          </TabsContent>

          {/* NOTES */}
          <TabsContent value="notes" className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {notes.map((n) => (
                <article
                  key={n.id}
                  className="group flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-elevated"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold leading-snug">{n.title}</h3>
                    <StickyNote className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </div>
                  <p className="line-clamp-3 text-xs text-muted-foreground">{n.excerpt}</p>
                  <div className="flex flex-wrap gap-1">
                    {n.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-2 text-[11px] text-muted-foreground">
                    <span>{n.author}</span>
                    <span>
                      {new Date(n.date).toLocaleDateString(fr ? "fr-FR" : "en-GB", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>
                  <Button asChild size="sm" variant="secondary" className="h-7 text-[11px]">
                    <Link to={`/student/workspace?subject=${subjectId}`}>
                      <Sparkles className="mr-1 h-3 w-3" />
                      {fr ? "Approfondir avec ZIA" : "Dig in with ZIA"}
                    </Link>
                  </Button>
                </article>
              ))}
            </div>
          </TabsContent>

          {/* TICKETS */}
          <TabsContent value="tickets" className="space-y-2">
            {tickets.map((t) => {
              const meta = TICKET_LABEL[t.kind];
              const Icon =
                t.status === "done" ? CheckCircle2 : t.status === "progress" ? CircleDot : Clock;
              return (
                <div
                  key={t.id}
                  className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-card sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-lg">{meta.emoji}</span>
                    <div>
                      <p className="text-sm font-semibold leading-snug">{t.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {meta[lang]} · {t.from}
                        {t.due &&
                          ` · ${fr ? "échéance" : "due"} ${new Date(t.due).toLocaleDateString(
                            fr ? "fr-FR" : "en-GB",
                            { day: "numeric", month: "short" },
                          )}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${
                        t.status === "done"
                          ? "bg-primary/10 text-primary"
                          : t.status === "progress"
                            ? "bg-accent/20 text-accent-foreground"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {STATUS_LABEL[t.status][lang]}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px]"
                      onClick={() => setThread({ key: t.id, title: t.title })}
                    >
                      {fr ? "Discuter" : "Discuss"}
                    </Button>
                    <Button asChild size="sm" variant="ghost" className="h-7 text-[11px]">
                      <Link to="/student/assignments">{fr ? "Ouvrir" : "Open"}</Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </TabsContent>

          {/* OBJECTIFS */}
          <TabsContent value="goals" className="space-y-3">
            <div className="grid gap-3 md:grid-cols-3">
              {objectives.map((o) => (
                <div key={o.id} className="space-y-3 rounded-xl border bg-card p-4 shadow-card">
                  <div className="flex items-start gap-2">
                    <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p className="text-sm font-semibold leading-snug">{o.label}</p>
                  </div>
                  <Progress value={o.progress} className="h-2" />
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{o.progress}%</span>
                    <span>
                      {fr ? "d'ici le" : "by"}{" "}
                      {new Date(o.deadline).toLocaleDateString(fr ? "fr-FR" : "en-GB", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <div className="hidden lg:block">
          <ProgramGauge subject={subjectId} label={label} lang={lang} />
        </div>
        </div>
      </div>

      {/* Upload */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {fr ? `Charger dans ${label}` : `Upload to ${label}`}
            </DialogTitle>
            <DialogDescription>
              {fr
                ? "PDF, images, audio ou documents — ils rejoignent ta base personnelle de ce module."
                : "PDF, images, audio or documents — they join your personal library for this module."}
            </DialogDescription>
          </DialogHeader>
          <button
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFiles(e.dataTransfer.files);
            }}
            className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors hover:border-primary hover:bg-muted/40"
          >
            <Upload className="h-6 w-6 text-muted-foreground" />
            <span className="text-sm font-medium">
              {fr ? "Glisse tes fichiers ici" : "Drop your files here"}
            </span>
            <span className="text-xs text-muted-foreground">
              {fr ? "ou clique pour parcourir" : "or click to browse"}
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setUploadOpen(false)}>
              {fr ? "Fermer" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {thread && (
        <TicketThread
          open={!!thread}
          onOpenChange={(v) => !v && setThread(null)}
          ticketKey={thread.key}
          subject={subjectId}
          title={thread.title}
          lang={lang}
        />
      )}

      <LessonViewer
        resource={lesson}
        lang={lang}
        open={!!lesson}
        onOpenChange={(v) => !v && setLesson(null)}
      />

      <OcrLessonStudio
        open={studioOpen}
        onOpenChange={setStudioOpen}
        subject={subjectId}
        subjectLabel={label}
        lang={lang}
      />
    </DashboardLayout>
  );
};

export default KnowledgeModule;
