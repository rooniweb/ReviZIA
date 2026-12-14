import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Box, Layers, Info, RotateCcw, ZoomIn, EyeOff, RefreshCw, Camera, Download, Heart, Lightbulb, Sparkles, Microscope, GitCompare, MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import Stage3D from "./Stage3D";
import type { SvtLesson, SvtSection } from "./svtProgram";


type ViewMode = "model" | "layers" | "info";

interface Props {
  lesson: SvtLesson;
  section: SvtSection;
  sectionId: string;
  onSectionChange: (id: string) => void;
  showRight?: boolean;
}

const LessonStudio = ({ lesson, section, sectionId, onSectionChange, showRight = true }: Props) => {
  const [viewMode, setViewMode] = useState<ViewMode>("layers");
  const [crossSection, setCrossSection] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [favorite, setFavorite] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);

  const hotspots = section.hotspots ?? [];
  const hotspot = hotspots.find((h) => h.id === activeHotspotId) ?? hotspots[0];
  const meta = section.meta ?? {};
  const microscopy = section.microscopy ?? [];

  return (
    <div className={`grid grid-cols-1 ${showRight ? "xl:grid-cols-[minmax(0,1fr)_300px]" : ""} gap-4 min-w-0`}>
      {/* CENTER */}
      <div className="space-y-3 min-w-0">
        {/* Lesson title + section pills */}
        <div>
          <h2 className="font-display text-3xl italic font-bold text-primary leading-tight">
            {lesson.title}
          </h2>
          {lesson.subtitle && (
            <p className="text-sm text-accent italic flex items-center gap-1.5">
              {lesson.subtitle} <Sparkles className="h-3 w-3" />
            </p>
          )}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {lesson.sections.map((sec) => {
              const active = sec.id === sectionId;
              return (
                <button
                  key={sec.id}
                  onClick={() => onSectionChange(sec.id)}
                  className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                    active ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted bg-card"
                  }`}
                >
                  {sec.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage card */}
        <Card className="overflow-hidden">
          {/* View mode floating */}
          <div className="px-4 py-2 flex items-center justify-between border-b bg-cream/40">
            <span className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase">View mode</span>
            <div className="flex items-center gap-3">
              <div className="inline-flex rounded-lg border bg-background p-1 gap-1">
                {[
                  { k: "model" as ViewMode, Icon: Box },
                  { k: "layers" as ViewMode, Icon: Layers },
                  { k: "info" as ViewMode, Icon: Info },
                ].map(({ k, Icon }) => (
                  <button
                    key={k}
                    onClick={() => setViewMode(k)}
                    className={`p-1.5 rounded-md transition-colors ${
                      viewMode === k ? "bg-accent text-accent-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"
                    }`}
                    aria-label={k}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Coupe</span>
                <Switch checked={crossSection} onCheckedChange={setCrossSection} />
              </div>
            </div>
          </div>

          {/* Stage */}
          <div className="relative aspect-[16/10] bg-gradient-to-br from-secondary via-cream to-secondary overflow-hidden">
            {section.model_glb_url ? (
              <div className="absolute inset-0">
                <Stage3D src={section.model_glb_url} alt={section.title} />
              </div>
            ) : section.stage_url ? (
              <img
                src={section.stage_url}
                alt={section.title}
                className="absolute inset-0 w-full h-full object-contain p-6 select-none"
                draggable={false}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground gap-2">
                <Microscope className="h-10 w-10 opacity-50" />
                <span className="text-xs italic">Visuel à venir</span>
              </div>
            )}


            {showLabels &&
              hotspots.map((h) => {
                const active = h.id === (hotspot?.id ?? "");
                return (
                  <button
                    key={h.id}
                    onClick={() => setActiveHotspotId(h.id)}
                    style={{ left: `${h.x_pct}%`, top: `${h.y_pct}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 group"
                  >
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full transition-all ${
                      active
                        ? "bg-accent text-accent-foreground scale-110 shadow-gold"
                        : "bg-primary/90 text-primary-foreground hover:scale-110"
                    }`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    </span>
                    <span className={`absolute left-1/2 -translate-x-1/2 mt-1.5 whitespace-nowrap px-2 py-0.5 rounded-md text-[10px] bg-card border shadow-sm transition-opacity ${
                      active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    }`}>
                      {h.label}
                    </span>
                  </button>
                );
              })}

            {section.notes && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute left-4 bottom-4 max-w-[240px] bg-cream/95 border border-accent/40 rounded-lg p-2.5 shadow-md"
              >
                <div className="flex items-start gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-snug text-foreground/90">{section.notes}</p>
                </div>
              </motion.div>
            )}
          </div>

          {/* Toolbar */}
          <div className="px-3 py-2 border-t bg-muted/30 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-0.5">
              {[
                { Icon: RotateCcw, label: "Rotation" },
                { Icon: ZoomIn, label: "Zoom" },
                { Icon: EyeOff, label: "Étiquettes", action: () => setShowLabels((v) => !v) },
                { Icon: RefreshCw, label: "Réinit.", action: () => setActiveHotspotId(null) },
              ].map(({ Icon, label, action }) => (
                <Button key={label} variant="ghost" size="sm" className="h-7 px-2 gap-1 text-[11px]" onClick={action}>
                  <Icon className="h-3 w-3" /> {label}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-7 gap-1 text-[11px]">
                <Camera className="h-3 w-3" /> Capture
              </Button>
              <Button variant="outline" size="sm" className="h-7 gap-1 text-[11px]">
                <Download className="h-3 w-3" /> Export
              </Button>
            </div>
          </div>
        </Card>

        {/* Bottom row */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,260px)] gap-3">
          {microscopy.length > 0 && (
            <Card className="p-3">
              <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
                <Microscope className="h-3 w-3" /> Vue microscopique
              </div>
              <div className="grid grid-cols-4 gap-2">
                {microscopy.slice(0, 4).map((m) => (
                  <div key={m.id} className="space-y-1">
                    <div className="aspect-square rounded-md overflow-hidden bg-muted border">
                      <img src={m.url} alt={m.caption} className="w-full h-full object-cover" />
                    </div>
                    <div className="text-[9px] text-muted-foreground text-center line-clamp-1">{m.caption}</div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {section.compare && (
            <Card className="p-3">
              <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
                <GitCompare className="h-3 w-3" /> Comparer
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 text-center p-2 rounded-md bg-secondary/60">
                  <div className="text-xs font-semibold">{section.compare.left}</div>
                </div>
                <div className="h-6 w-6 rounded-full bg-accent text-accent-foreground flex items-center justify-center text-[10px] font-bold">VS</div>
                <div className="flex-1 text-center p-2 rounded-md bg-secondary/60">
                  <div className="text-xs font-semibold">{section.compare.right}</div>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="w-full mt-2 h-7 text-[11px]">
                Ouvrir
              </Button>
            </Card>
          )}
        </div>
      </div>

      {/* RIGHT */}
      {showRight && (
      <div className="space-y-3">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-display font-bold tracking-widest text-accent uppercase">Détails</span>
            <button onClick={() => setFavorite((v) => !v)} className="text-muted-foreground hover:text-accent transition-colors">
              <Heart className={`h-4 w-4 ${favorite ? "fill-accent text-accent" : ""}`} />
            </button>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={hotspot?.id ?? section.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex gap-3 items-start"
            >
              <div className="h-12 w-12 rounded-lg bg-gradient-card border flex items-center justify-center text-xl shrink-0">
                {lesson.emoji}
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-lg italic font-bold text-primary leading-tight">{hotspot?.label ?? section.title}</h3>
                <p className="text-[11px] text-accent italic line-clamp-2">{hotspot?.description ?? section.summary}</p>
              </div>
            </motion.div>
          </AnimatePresence>
          {Object.keys(meta).length > 0 && (
            <div className="mt-4 space-y-2">
              {Object.entries(meta).map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-semibold text-right text-foreground/90">{v}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <div className="text-[10px] font-display font-bold tracking-widest text-accent uppercase mb-2">Notes biologiques</div>
          <p className="text-xs leading-relaxed text-foreground/80">{section.notes ?? section.summary}</p>
          {section.fun_fact && (
            <p className="mt-3 pt-3 border-t border-accent/30 text-[11px] italic text-accent flex items-start gap-1.5">
              <Sparkles className="h-3 w-3 shrink-0 mt-0.5" />
              <span><strong>Fun fact :</strong> {section.fun_fact}</span>
            </p>
          )}
        </Card>

        <Card className="p-4">
          <div className="text-[10px] font-display font-bold tracking-widest text-accent uppercase mb-2 flex items-center gap-1.5">
            <MapPin className="h-3 w-3" /> Où ça se trouve
          </div>
          <div className="flex items-center justify-center py-3 text-3xl">
            {lesson.emoji}
          </div>
          <p className="text-[10px] text-muted-foreground text-center italic">
            {lesson.title}
          </p>
        </Card>
      </div>
      )}
    </div>
  );
};

export default LessonStudio;

