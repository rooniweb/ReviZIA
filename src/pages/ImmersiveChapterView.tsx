import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Box, Layers, Info, RotateCcw, ZoomIn, EyeOff, RefreshCw,
  Camera, Download, Heart, Lightbulb, ChevronRight, Sparkles, Microscope, GitCompare, MapPin,
} from "lucide-react";
import LaboShell from "@/features/immersive/LaboShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getMockChapter } from "@/features/immersive/data";
import { TERMINALE_SUBJECTS, getSubjectEmoji } from "@/constants/subjects";
import type { ImmersiveStructure, ViewMode } from "@/features/immersive/types";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";

const ImmersiveChapterView = () => {
  const { subjectId = "", chapterId = "" } = useParams();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const chapter = useMemo(() => getMockChapter(chapterId), [chapterId]);
  const [activeStructureId, setActiveStructureId] = useState<string>(chapter?.structures[0]?.id ?? "");
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("layers");
  const [crossSection, setCrossSection] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [favorite, setFavorite] = useState(false);

  const structure: ImmersiveStructure | undefined =
    chapter?.structures.find((s) => s.id === activeStructureId) ?? chapter?.structures[0];
  const hotspot = structure?.hotspots.find((h) => h.id === activeHotspotId) ?? structure?.hotspots[0];

  useEffect(() => {
    if (!chapter) return;
    supabase.rpc("record_learning_session", {
      _kind: "immersive",
      _subject: chapter.subject_id,
      _topic: chapter.id,
      _score: null,
      _duration_seconds: 0,
      _payload: { title: chapter.title } as any,
    } as any).then(() => {});
  }, [chapter]);

  if (!chapter || !structure) {
    return (
      <LaboShell role="student" exitTo="/student/immersive?internal=1">
        <div className="p-8">
          <Link to="/student/immersive?internal=1" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" /> {lang === "fr" ? "Retour au labo" : "Back to lab"}
          </Link>
          <Card className="mt-6 p-12 text-center">
            <h2 className="font-display text-2xl font-bold">{lang === "fr" ? "Chapitre introuvable" : "Chapter not found"}</h2>
          </Card>
        </div>
      </LaboShell>
    );
  }

  const subjects = TERMINALE_SUBJECTS;

  return (
    <LaboShell role="student" exitTo="/student/immersive?internal=1">
      {/* Header */}
      <div className="px-4 sm:px-6 pt-4">
        <button
          onClick={() => navigate(-1)}
          className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {lang === "fr" ? "Labo immersif" : "Immersive Lab"}
        </button>
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-gradient-gold flex items-center justify-center text-2xl shrink-0 shadow-gold">
            {chapter.emoji}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-primary leading-tight">{chapter.title}</h1>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
              {chapter.subtitle}
              <Sparkles className="h-3.5 w-3.5 text-accent" />
            </p>
          </div>
        </div>
      </div>

      {/* Main 3-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_300px] gap-4 p-4 sm:p-6">
        {/* LEFT — Subject list */}
        <Card className="p-0 overflow-hidden h-fit lg:sticky lg:top-4">
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <span className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase">
              {lang === "fr" ? "Matières" : "Subjects"}
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <ScrollArea className="h-[480px]">
            <div className="p-2 space-y-0.5">
              {subjects.map((s) => {
                const active = s.id === chapter.subject_id;
                return (
                  <Link
                    key={s.id}
                    to={`/student/immersive?subject=${s.id}`}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      active
                        ? "bg-primary/10 border-l-2 border-accent text-primary font-semibold"
                        : "hover:bg-muted text-foreground/80"
                    }`}
                  >
                    <span className="text-xl">{s.emoji}</span>
                    <span className="line-clamp-2 leading-tight">{s[lang]}</span>
                    {active && <span className="ml-auto text-accent">★</span>}
                  </Link>
                );
              })}
            </div>
          </ScrollArea>
        </Card>

        {/* CENTER — Stage */}
        <div className="space-y-4 min-w-0">
          <Card className="overflow-hidden">
            <div className="px-5 py-3 flex items-baseline justify-between border-b">
              <div>
                <h2 className="font-display text-xl font-bold text-primary">{structure.name}</h2>
                <p className="text-xs text-muted-foreground italic">{structure.subtitle}</p>
              </div>
              {/* View mode floating */}
              <div className="hidden sm:flex items-center gap-3">
                <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase">
                  {lang === "fr" ? "Mode" : "View"}
                </div>
                <div className="inline-flex rounded-lg border bg-muted/40 p-1 gap-1">
                  {[
                    { k: "model" as ViewMode, Icon: Box },
                    { k: "layers" as ViewMode, Icon: Layers },
                    { k: "info" as ViewMode, Icon: Info },
                  ].map(({ k, Icon }) => (
                    <button
                      key={k}
                      onClick={() => setViewMode(k)}
                      className={`p-2 rounded-md transition-colors ${
                        viewMode === k ? "bg-accent text-accent-foreground shadow-sm" : "text-muted-foreground hover:bg-background"
                      }`}
                      aria-label={k}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{lang === "fr" ? "Coupe" : "Cross"}</span>
                  <Switch checked={crossSection} onCheckedChange={setCrossSection} />
                </div>
              </div>
            </div>

            {/* Stage */}
            <div className="relative aspect-[16/10] bg-gradient-to-br from-secondary via-cream to-secondary overflow-hidden">
              {structure.stage_url ? (
                <img
                  src={structure.stage_url}
                  alt={structure.name}
                  className="absolute inset-0 w-full h-full object-contain p-6 select-none"
                  draggable={false}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                  {lang === "fr" ? "Aucun visuel" : "No visual"}
                </div>
              )}

              {/* Hotspots */}
              {showLabels &&
                structure.hotspots.map((h) => {
                  const active = h.id === (hotspot?.id ?? "");
                  return (
                    <button
                      key={h.id}
                      onClick={() => setActiveHotspotId(h.id)}
                      style={{ left: `${h.x_pct}%`, top: `${h.y_pct}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 group"
                    >
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full transition-all ${
                        active
                          ? "bg-accent text-accent-foreground scale-110 shadow-gold"
                          : "bg-primary/90 text-primary-foreground hover:scale-110"
                      }`}>
                        <span className="h-2 w-2 rounded-full bg-current" />
                      </span>
                      <span className={`absolute left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap px-2 py-1 rounded-md text-xs bg-card border shadow-sm transition-opacity ${
                        active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}>
                        {h.label}
                      </span>
                    </button>
                  );
                })}

              {/* Floating note */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute left-4 bottom-4 max-w-[260px] bg-card/90 backdrop-blur-sm border border-accent/30 rounded-lg p-3 shadow-md"
              >
                <div className="flex items-start gap-2">
                  <Lightbulb className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                  <p className="text-xs leading-relaxed text-foreground/90">{structure.notes}</p>
                </div>
              </motion.div>
            </div>

            {/* Toolbar */}
            <div className="px-3 py-2.5 border-t bg-muted/30 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {[
                  { Icon: RotateCcw, label: lang === "fr" ? "Rotation" : "Rotate" },
                  { Icon: ZoomIn, label: "Zoom" },
                  { Icon: EyeOff, label: lang === "fr" ? "Étiquettes" : "Labels", action: () => setShowLabels((v) => !v) },
                  { Icon: RefreshCw, label: lang === "fr" ? "Réinitialiser" : "Reset", action: () => { setActiveHotspotId(null); } },
                ].map(({ Icon, label, action }) => (
                  <Button key={label} variant="ghost" size="sm" className="h-8 px-2.5 gap-1.5 text-xs" onClick={action}>
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </Button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                  <Camera className="h-3.5 w-3.5" /> {lang === "fr" ? "Capture" : "Screenshot"}
                </Button>
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
              </div>
            </div>
          </Card>

          {/* Bottom row: structure list + microscopy + compare */}
          <div className="grid grid-cols-1 md:grid-cols-[180px_minmax(0,1fr)_minmax(0,260px)] gap-4">
            {/* Structure quick switch */}
            <Card className="p-3">
              <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
                <Microscope className="h-3 w-3" /> {lang === "fr" ? "Structures" : "Structures"}
              </div>
              <div className="space-y-1.5">
                {chapter.structures.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => { setActiveStructureId(s.id); setActiveHotspotId(null); }}
                    className={`w-full flex items-center gap-2 text-left text-xs px-2 py-1.5 rounded-md transition-colors ${
                      s.id === structure.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${s.id === structure.id ? "bg-accent" : "bg-muted-foreground/40"}`} />
                    {s.name}
                  </button>
                ))}
              </div>
            </Card>

            {/* Microscopy gallery */}
            <Card className="p-3">
              <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
                <Microscope className="h-3 w-3" /> {lang === "fr" ? "Vue microscopique" : "Microscopic view"}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {structure.media.filter((m) => m.kind === "microscopy").slice(0, 4).map((m) => (
                  <div key={m.id} className="aspect-square rounded-md overflow-hidden bg-muted border">
                    <img src={m.url} alt={m.caption} className="w-full h-full object-cover" />
                  </div>
                ))}
                {Array.from({ length: Math.max(0, 4 - structure.media.filter((m) => m.kind === "microscopy").length) }).map((_, i) => (
                  <div key={`empty-${i}`} className="aspect-square rounded-md border-2 border-dashed border-border flex items-center justify-center text-muted-foreground text-xl">+</div>
                ))}
              </div>
            </Card>

            {/* Compare */}
            <Card className="p-3">
              <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
                <GitCompare className="h-3 w-3" /> {lang === "fr" ? "Comparer" : "Compare"}
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 text-center p-2 rounded-md bg-muted/60">
                  <div className="text-lg">{chapter.emoji}</div>
                  <div className="text-xs font-semibold">{structure.name}</div>
                </div>
                <div className="h-6 w-6 rounded-full bg-accent text-accent-foreground flex items-center justify-center text-[10px] font-bold">VS</div>
                <div className="flex-1 text-center p-2 rounded-md bg-muted/60">
                  <div className="text-lg">{getSubjectEmoji(chapter.subject_id)}</div>
                  <div className="text-xs font-semibold">{chapter.structures[1]?.name ?? "—"}</div>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="w-full mt-2 h-7 text-xs">
                {lang === "fr" ? "Ouvrir la comparaison" : "Open comparison"} <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </Card>
          </div>
        </div>

        {/* RIGHT — Details & Notes */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase">
                {lang === "fr" ? "Détails" : "Details"}
              </span>
              <button onClick={() => setFavorite((v) => !v)} className="text-muted-foreground hover:text-accent transition-colors">
                <Heart className={`h-4 w-4 ${favorite ? "fill-accent text-accent" : ""}`} />
              </button>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={hotspot?.id ?? "none"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex gap-3 items-start"
              >
                <div className="h-14 w-14 rounded-lg bg-gradient-card border flex items-center justify-center text-2xl shrink-0">
                  {chapter.emoji}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-primary leading-tight">{hotspot?.label ?? structure.name}</h3>
                  <p className="text-xs text-muted-foreground italic line-clamp-2">{hotspot?.description ?? structure.subtitle}</p>
                </div>
              </motion.div>
            </AnimatePresence>
            <div className="mt-4 space-y-2.5">
              {Object.entries(structure.meta).map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-muted-foreground text-xs">{k}</span>
                  <span className="font-semibold text-right text-foreground/90 text-xs">{v}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2">
              {lang === "fr" ? "Notes pédagogiques" : "Teaching notes"}
            </div>
            <p className="text-sm leading-relaxed text-foreground/80">{structure.notes}</p>
            {structure.fun_fact && (
              <div className="mt-3 pt-3 border-t border-accent/30">
                <p className="text-xs italic text-accent-foreground/80 flex items-start gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                  <span><strong className="text-accent font-semibold">{lang === "fr" ? "Le saviez-vous : " : "Did you know: "}</strong>{structure.fun_fact}</span>
                </p>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
              <MapPin className="h-3 w-3" /> {lang === "fr" ? "Où on le trouve" : "Where it occurs"}
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 h-24 rounded-md bg-gradient-card border flex items-center justify-center text-4xl opacity-60">
                🫀
              </div>
              <div className="h-px w-6 bg-border" />
              <div className="h-20 w-20 rounded-full bg-accent/10 border-2 border-accent flex items-center justify-center text-3xl">
                {chapter.emoji}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </LaboShell>
  );
};

export default ImmersiveChapterView;
