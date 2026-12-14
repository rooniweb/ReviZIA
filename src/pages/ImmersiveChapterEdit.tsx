import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Save, Trash2, Image as ImageIcon, Eye, Upload, MapPin, Sparkles, X } from "lucide-react";
import LaboShell from "@/features/immersive/LaboShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { TERMINALE_SUBJECTS } from "@/constants/subjects";
import { getMockChapter, MOCK_CHAPTERS } from "@/features/immersive/data";
import type { ImmersiveChapter, ImmersiveHotspot, ImmersiveStructure } from "@/features/immersive/types";
import { useLanguage } from "@/i18n/LanguageContext";

const blankStructure = (position: number): ImmersiveStructure => ({
  id: `tmp-${Date.now()}-${position}`,
  position,
  name: "Nouvelle structure",
  subtitle: "",
  stage_url: "",
  meta: {},
  notes: "",
  fun_fact: "",
  hotspots: [],
  media: [],
});

const ImmersiveChapterEdit = () => {
  const { chapterId = "new" } = useParams();
  const navigate = useNavigate();
  const { lang } = useLanguage();

  const initial = useMemo<ImmersiveChapter>(() => {
    const existing = getMockChapter(chapterId);
    if (existing) return JSON.parse(JSON.stringify(existing));
    return {
      id: `tmp-${Date.now()}`,
      subject_id: "svt",
      level: "Terminale",
      serie: "",
      title: "Nouveau chapitre immersif",
      subtitle: "",
      emoji: "🧪",
      status: "draft",
      structures: [blankStructure(0)],
    };
  }, [chapterId]);

  const [chapter, setChapter] = useState<ImmersiveChapter>(initial);
  const [activeId, setActiveId] = useState(chapter.structures[0]?.id);
  const [placingHotspot, setPlacingHotspot] = useState(false);

  const activeStructure = chapter.structures.find((s) => s.id === activeId) ?? chapter.structures[0];

  const update = (patch: Partial<ImmersiveChapter>) => setChapter((c) => ({ ...c, ...patch }));

  const updateStructure = (id: string, patch: Partial<ImmersiveStructure>) =>
    setChapter((c) => ({ ...c, structures: c.structures.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));

  const addStructure = () => {
    const next = blankStructure(chapter.structures.length);
    setChapter((c) => ({ ...c, structures: [...c.structures, next] }));
    setActiveId(next.id);
  };

  const removeStructure = (id: string) => {
    setChapter((c) => ({ ...c, structures: c.structures.filter((s) => s.id !== id) }));
    if (activeId === id) setActiveId(chapter.structures[0]?.id);
  };

  const onStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!placingHotspot || !activeStructure) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const newH: ImmersiveHotspot = {
      id: `h-${Date.now()}`,
      x_pct: Math.round(x * 10) / 10,
      y_pct: Math.round(y * 10) / 10,
      label: lang === "fr" ? "Nouveau repère" : "New marker",
    };
    updateStructure(activeStructure.id, { hotspots: [...activeStructure.hotspots, newH] });
    setPlacingHotspot(false);
  };

  const removeHotspot = (hid: string) => {
    if (!activeStructure) return;
    updateStructure(activeStructure.id, { hotspots: activeStructure.hotspots.filter((h) => h.id !== hid) });
  };

  const updateHotspot = (hid: string, patch: Partial<ImmersiveHotspot>) => {
    if (!activeStructure) return;
    updateStructure(activeStructure.id, {
      hotspots: activeStructure.hotspots.map((h) => (h.id === hid ? { ...h, ...patch } : h)),
    });
  };

  const updateMeta = (key: string, value: string) => {
    if (!activeStructure) return;
    updateStructure(activeStructure.id, { meta: { ...activeStructure.meta, [key]: value } });
  };
  const removeMetaKey = (key: string) => {
    if (!activeStructure) return;
    const next = { ...activeStructure.meta };
    delete next[key];
    updateStructure(activeStructure.id, { meta: next });
  };

  const handleSave = (publish?: boolean) => {
    // TODO: persist to Supabase once migration is approved.
    if (publish) update({ status: "published" });
    toast.success(
      lang === "fr"
        ? publish ? "Chapitre publié (démo locale)" : "Brouillon sauvegardé (démo locale)"
        : publish ? "Chapter published (local demo)" : "Draft saved (local demo)"
    );
  };

  const handlePreview = () => {
    // Inject into mock list so preview works
    const idx = MOCK_CHAPTERS.findIndex((c) => c.id === chapter.id);
    if (idx >= 0) MOCK_CHAPTERS[idx] = chapter;
    else MOCK_CHAPTERS.push(chapter);
    navigate(`/student/immersive/${chapter.subject_id}/${chapter.id}`);
  };

  if (!activeStructure) return null;

  return (
    <LaboShell role="teacher" exitTo="/teacher/immersive?internal=1">
      {/* Sticky header */}
      <div className="sticky top-0 z-10 bg-card/95 backdrop-blur border-b px-4 sm:px-6 py-3 flex items-center justify-between gap-2">
        <button onClick={() => navigate("/teacher/immersive")} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5">
          <ArrowLeft className="h-3.5 w-3.5" /> {lang === "fr" ? "Mes chapitres" : "My chapters"}
        </button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handlePreview} className="gap-1.5">
            <Eye className="h-4 w-4" /> {lang === "fr" ? "Aperçu élève" : "Preview"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleSave(false)} className="gap-1.5">
            <Save className="h-4 w-4" /> {lang === "fr" ? "Enregistrer" : "Save"}
          </Button>
          <Button size="sm" onClick={() => handleSave(true)} className="gap-1.5 bg-accent text-accent-foreground hover:bg-accent/90">
            <Sparkles className="h-4 w-4" /> {lang === "fr" ? "Publier" : "Publish"}
          </Button>
        </div>
      </div>

      {/* Chapter meta */}
      <div className="px-4 sm:px-6 pt-4">
        <Card className="p-4 grid grid-cols-1 md:grid-cols-[80px_minmax(0,1fr)_180px_140px] gap-3 items-end">
          <div>
            <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Emoji</Label>
            <Input value={chapter.emoji} maxLength={2} onChange={(e) => update({ emoji: e.target.value })} className="text-center text-2xl h-12" />
          </div>
          <div>
            <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{lang === "fr" ? "Titre" : "Title"}</Label>
            <Input value={chapter.title} onChange={(e) => update({ title: e.target.value })} placeholder={lang === "fr" ? "Titre du chapitre" : "Chapter title"} />
            <Input value={chapter.subtitle ?? ""} onChange={(e) => update({ subtitle: e.target.value })} placeholder={lang === "fr" ? "Sous-titre…" : "Subtitle…"} className="mt-2 text-sm" />
          </div>
          <div>
            <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{lang === "fr" ? "Matière" : "Subject"}</Label>
            <Select value={chapter.subject_id} onValueChange={(v) => update({ subject_id: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TERMINALE_SUBJECTS.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.emoji} {s[lang]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{lang === "fr" ? "Niveau / Série" : "Level / Track"}</Label>
            <div className="flex gap-1">
              <Input value={chapter.level} onChange={(e) => update({ level: e.target.value })} className="text-sm" />
              <Input value={chapter.serie ?? ""} onChange={(e) => update({ serie: e.target.value })} placeholder="S/L/G" className="text-sm w-16" />
            </div>
          </div>
        </Card>
      </div>

      {/* 3-col editor */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_320px] gap-4 p-4 sm:p-6">
        {/* LEFT — Structures list (editable) */}
        <Card className="p-3 h-fit">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase">
              {lang === "fr" ? "Structures" : "Structures"}
            </span>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={addStructure}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-1">
            {chapter.structures.map((s) => (
              <div
                key={s.id}
                className={`group flex items-center gap-2 px-2 py-2 rounded-md text-xs cursor-pointer ${
                  s.id === activeStructure.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
                onClick={() => setActiveId(s.id)}
              >
                <span className={`h-2 w-2 rounded-full ${s.id === activeStructure.id ? "bg-accent" : "bg-muted-foreground/40"}`} />
                <span className="flex-1 truncate">{s.name || "—"}</span>
                {chapter.structures.length > 1 && (
                  <button
                    onClick={(e) => { e.stopPropagation(); removeStructure(s.id); }}
                    className="opacity-0 group-hover:opacity-100 hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* CENTER — Stage editor */}
        <div className="space-y-4 min-w-0">
          <Card className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{lang === "fr" ? "Nom de la structure" : "Structure name"}</Label>
                <Input value={activeStructure.name} onChange={(e) => updateStructure(activeStructure.id, { name: e.target.value })} />
              </div>
              <div>
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{lang === "fr" ? "Sous-titre" : "Subtitle"}</Label>
                <Input value={activeStructure.subtitle ?? ""} onChange={(e) => updateStructure(activeStructure.id, { subtitle: e.target.value })} />
              </div>
            </div>
            <div className="mt-3">
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{lang === "fr" ? "URL du visuel principal" : "Stage visual URL"}</Label>
              <div className="flex gap-2">
                <Input value={activeStructure.stage_url ?? ""} onChange={(e) => updateStructure(activeStructure.id, { stage_url: e.target.value })} placeholder="https://…" />
                <Button variant="outline" size="sm" className="shrink-0 gap-1.5" disabled>
                  <Upload className="h-4 w-4" /> Upload
                </Button>
              </div>
            </div>
          </Card>

          {/* Stage with hotspot placement */}
          <Card className="overflow-hidden">
            <div className="px-4 py-2.5 border-b flex items-center justify-between bg-muted/30">
              <span className="text-xs text-muted-foreground">
                {placingHotspot
                  ? lang === "fr" ? "Clic sur l'image pour placer un repère" : "Click on image to place a marker"
                  : lang === "fr" ? "Mode édition visuel" : "Visual edit mode"}
              </span>
              <Button
                variant={placingHotspot ? "default" : "outline"}
                size="sm"
                onClick={() => setPlacingHotspot((v) => !v)}
                className="gap-1.5 h-7 text-xs"
              >
                <MapPin className="h-3.5 w-3.5" />
                {placingHotspot ? (lang === "fr" ? "Annuler" : "Cancel") : (lang === "fr" ? "Ajouter un repère" : "Add marker")}
              </Button>
            </div>
            <div
              className={`relative aspect-[16/10] bg-gradient-to-br from-secondary via-cream to-secondary ${placingHotspot ? "cursor-crosshair" : ""}`}
              onClick={onStageClick}
            >
              {activeStructure.stage_url ? (
                <img src={activeStructure.stage_url} alt="" className="absolute inset-0 w-full h-full object-contain p-6 pointer-events-none select-none" />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground gap-2">
                  <ImageIcon className="h-10 w-10" />
                  <span className="text-xs">{lang === "fr" ? "Ajoute une URL de visuel ci-dessus" : "Add a stage URL above"}</span>
                </div>
              )}
              {activeStructure.hotspots.map((h) => (
                <div
                  key={h.id}
                  style={{ left: `${h.x_pct}%`, top: `${h.y_pct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-gold">
                    <span className="h-2 w-2 rounded-full bg-current" />
                  </span>
                  <span className="absolute left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap px-2 py-1 rounded-md text-xs bg-card border shadow-sm">
                    {h.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Hotspot list */}
            <div className="p-3 border-t bg-muted/20">
              {activeStructure.hotspots.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-2">
                  {lang === "fr" ? "Aucun repère. Active le mode et clique sur l'image." : "No markers yet."}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {activeStructure.hotspots.map((h, i) => (
                    <div key={h.id} className="flex items-center gap-2 text-xs">
                      <span className="h-5 w-5 rounded-full bg-accent text-accent-foreground flex items-center justify-center text-[10px] font-bold shrink-0">
                        {i + 1}
                      </span>
                      <Input value={h.label} onChange={(e) => updateHotspot(h.id, { label: e.target.value })} className="h-7 text-xs" placeholder={lang === "fr" ? "Label" : "Label"} />
                      <Input value={h.description ?? ""} onChange={(e) => updateHotspot(h.id, { description: e.target.value })} className="h-7 text-xs flex-[2]" placeholder={lang === "fr" ? "Description courte…" : "Short description…"} />
                      <button onClick={() => removeHotspot(h.id)} className="text-muted-foreground hover:text-destructive p-1">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* RIGHT — Meta, Notes, Media */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase">
                {lang === "fr" ? "Détails (clé / valeur)" : "Details (key / value)"}
              </span>
              <Button
                variant="ghost" size="sm" className="h-7 w-7 p-0"
                onClick={() => updateMeta(`${lang === "fr" ? "Champ" : "Field"} ${Object.keys(activeStructure.meta).length + 1}`, "")}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-2">
              {Object.entries(activeStructure.meta).map(([k, v]) => (
                <div key={k} className="flex gap-1.5">
                  <Input
                    defaultValue={k}
                    onBlur={(e) => {
                      const newKey = e.target.value;
                      if (newKey && newKey !== k) {
                        const next = { ...activeStructure.meta };
                        delete next[k];
                        next[newKey] = v;
                        updateStructure(activeStructure.id, { meta: next });
                      }
                    }}
                    className="h-8 text-xs flex-1"
                  />
                  <Input value={v} onChange={(e) => updateMeta(k, e.target.value)} className="h-8 text-xs flex-1" />
                  <button onClick={() => removeMetaKey(k)} className="text-muted-foreground hover:text-destructive p-1">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {Object.keys(activeStructure.meta).length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-2">
                  {lang === "fr" ? "Aucun champ. Ajoute des paires comme « Fonction → … »." : "No fields yet."}
                </p>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <Label className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 block">
              {lang === "fr" ? "Notes pédagogiques" : "Teaching notes"}
            </Label>
            <Textarea
              value={activeStructure.notes ?? ""}
              onChange={(e) => updateStructure(activeStructure.id, { notes: e.target.value })}
              rows={5}
              placeholder={lang === "fr" ? "Explique cette structure aux élèves…" : "Explain this structure to students…"}
            />
            <Label className="text-[10px] uppercase tracking-wider text-accent mt-3 mb-1.5 block flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> {lang === "fr" ? "Fun fact" : "Fun fact"}
            </Label>
            <Input
              value={activeStructure.fun_fact ?? ""}
              onChange={(e) => updateStructure(activeStructure.id, { fun_fact: e.target.value })}
              placeholder={lang === "fr" ? "Une anecdote marquante…" : "A memorable fact…"}
            />
          </Card>

          <Card className="p-4">
            <Label className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2 block">
              {lang === "fr" ? "Galerie microscopie" : "Microscopy gallery"}
            </Label>
            <div className="grid grid-cols-4 gap-2">
              {activeStructure.media.filter((m) => m.kind === "microscopy").map((m) => (
                <div key={m.id} className="relative aspect-square rounded-md overflow-hidden border group">
                  <img src={m.url} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => updateStructure(activeStructure.id, { media: activeStructure.media.filter((mm) => mm.id !== m.id) })}
                    className="absolute top-1 right-1 bg-card/90 rounded-full p-0.5 opacity-0 group-hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <button
                className="aspect-square rounded-md border-2 border-dashed border-border flex items-center justify-center text-muted-foreground hover:border-accent hover:text-accent text-xl"
                onClick={() => {
                  const url = prompt(lang === "fr" ? "URL de l'image microscopique" : "Microscopy image URL");
                  if (url) updateStructure(activeStructure.id, {
                    media: [...activeStructure.media, { id: `m-${Date.now()}`, kind: "microscopy", url }],
                  });
                }}
              >
                +
              </button>
            </div>
          </Card>
        </div>
      </div>
    </LaboShell>
  );
};

export default ImmersiveChapterEdit;
