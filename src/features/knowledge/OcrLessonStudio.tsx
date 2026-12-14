import { useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  Loader2,
  Trash2,
  Wand2,
  Save,
  GripVertical,
  Eye,
  Pencil,
  Plus,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import MarkdownView from "@/features/workspace/MarkdownView";
import { useAddKnowledgeResources } from "@/hooks/useKnowledgeResources";
import { LessonChapter } from "./lessonContent";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  subject: string;
  subjectLabel: string;
  lang: "fr" | "en";
}

type Shot = { id: string; name: string; url: string; text: string; status: "todo" | "busy" | "done" };

const uid = () => Math.random().toString(36).slice(2);

const OcrLessonStudio = ({ open, onOpenChange, subject, subjectLabel, lang }: Props) => {
  const fr = lang === "fr";
  const [shots, setShots] = useState<Shot[]>([]);
  const [title, setTitle] = useState("");
  const [chapters, setChapters] = useState<LessonChapter[]>([]);
  const [active, setActive] = useState(0);
  const [preview, setPreview] = useState(false);
  const [organizing, setOrganizing] = useState(false);
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const addResources = useAddKnowledgeResources();

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const next: Shot[] = Array.from(files).map((f) => ({
      id: uid(),
      name: f.name,
      url: URL.createObjectURL(f),
      text: "",
      status: "todo",
    }));
    setShots((s) => [...s, ...next]);
    // OCR séquentiel pour ne pas saturer la fonction
    for (let i = 0; i < next.length; i++) {
      const file = files[i];
      const id = next[i].id;
      setShots((s) => s.map((x) => (x.id === id ? { ...x, status: "busy" } : x)));
      try {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("fileType", "image");
        const { data, error } = await supabase.functions.invoke("extract-text", { body: fd });
        if (error) throw error;
        const text = (data as any)?.text ?? "";
        setShots((s) => s.map((x) => (x.id === id ? { ...x, text, status: "done" } : x)));
      } catch (e) {
        setShots((s) => s.map((x) => (x.id === id ? { ...x, status: "todo" } : x)));
        toast.error(fr ? "OCR impossible sur une photo." : "OCR failed on one photo.");
      }
    }
  };

  const rawText = shots.map((s) => s.text).filter(Boolean).join("\n\n");

  const organize = async () => {
    if (!rawText.trim()) {
      toast.error(fr ? "Ajoute d'abord des photos." : "Add photos first.");
      return;
    }
    setOrganizing(true);
    try {
      const { data, error } = await supabase.functions.invoke("workspace-chat", {
        body: {
          messages: [
            {
              role: "user",
              content: `Voici le texte OCR brut de mes photos de cours (${subjectLabel}). Réorganise-le en une leçon structurée en Markdown avec des titres "## " pour chaque chapitre, des listes, des tableaux si utile, et les formules en LaTeX ($...$ ou $$...$$). Ne rajoute pas de contenu inventé. Texte :\n\n${rawText.slice(0, 20000)}`,
            },
          ],
          mode: "chat",
          lang,
          subject,
          useWeb: false,
        },
      });
      if (error) throw error;
      const md: string = (data as any)?.content ?? (data as any)?.text ?? "";
      if (!md) throw new Error("empty");
      applyMarkdown(md);
      toast.success(fr ? "Leçon organisée par ZIA." : "Lesson organised by ZIA.");
    } catch {
      applyMarkdown(rawText);
      toast.message(fr ? "Texte brut inséré, organise-le à la main." : "Raw text inserted.");
    } finally {
      setOrganizing(false);
    }
  };

  const applyMarkdown = (md: string) => {
    const parts = md.split(/^##\s+/m).filter((p) => p.trim());
    const chs: LessonChapter[] =
      parts.length > 1
        ? parts.map((p) => {
            const [head, ...rest] = p.split("\n");
            return { id: uid(), title: head.trim(), body: rest.join("\n").trim() };
          })
        : [{ id: uid(), title: fr ? "Chapitre 1" : "Chapter 1", body: md.trim() }];
    setChapters(chs);
    setActive(0);
    if (!title) setTitle(`${subjectLabel} — ${fr ? "Ma leçon" : "My lesson"}`);
  };

  const save = () => {
    if (!chapters.length) {
      toast.error(fr ? "Rien à enregistrer." : "Nothing to save.");
      return;
    }
    addResources.mutate(
      [
        {
          subject,
          scope: "personal",
          kind: "note",
          title: title || `${subjectLabel} — ${fr ? "Ma leçon" : "My lesson"}`,
          description: fr
            ? `Leçon reconstituée depuis ${shots.length} photo(s) — ${chapters.length} chapitre(s).`
            : `Lesson rebuilt from ${shots.length} photo(s) — ${chapters.length} chapter(s).`,
          author: fr ? "Moi" : "Me",
          minutes: Math.max(3, chapters.length * 4),
        },
      ],
      {
        onSuccess: () => {
          toast.success(fr ? "Leçon ajoutée à ta base personnelle." : "Lesson saved to your library.");
          onOpenChange(false);
          setShots([]);
          setChapters([]);
        },
        onError: (e: unknown) =>
          toast.error(e instanceof Error ? e.message : fr ? "Échec." : "Failed."),
      },
    );
  };

  const busy = shots.some((s) => s.status === "busy");
  const chapter = chapters[active];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[88vh] gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b px-4 py-2.5">
          <DialogTitle className="text-sm">
            📸 {fr ? `Studio de leçon — ${subjectLabel}` : `Lesson studio — ${subjectLabel}`}
          </DialogTitle>
          <DialogDescription className="text-[11px]">
            {fr
              ? "Photographie ton cahier, l'OCR extrait le texte, puis organise ta leçon en chapitres."
              : "Snap your notebook, OCR extracts the text, then organise your lesson into chapters."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid h-[calc(88vh-4.75rem)] grid-cols-1 md:grid-cols-[260px_1fr]">
          {/* Colonne captures */}
          <aside className="flex min-h-0 flex-col border-r bg-muted/30">
            <div className="flex gap-1.5 p-2">
              <Button size="sm" className="h-8 flex-1 text-[11px]" onClick={() => camRef.current?.click()}>
                <Camera className="mr-1 h-3.5 w-3.5" />
                {fr ? "Photo" : "Camera"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 flex-1 text-[11px]"
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus className="mr-1 h-3.5 w-3.5" />
                {fr ? "Galerie" : "Gallery"}
              </Button>
            </div>
            <input
              ref={camRef}
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
            <ScrollArea className="min-h-0 flex-1">
              <div className="grid grid-cols-2 gap-2 p-2">
                {shots.map((s) => (
                  <div key={s.id} className="group relative overflow-hidden rounded-lg border bg-card">
                    <img src={s.url} alt={s.name} className="h-24 w-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-background/85 px-1.5 py-0.5 text-[10px]">
                      <span>
                        {s.status === "busy"
                          ? fr
                            ? "OCR…"
                            : "OCR…"
                          : s.status === "done"
                            ? `${s.text.length} ${fr ? "car." : "chars"}`
                            : "—"}
                      </span>
                      <button
                        onClick={() => setShots((x) => x.filter((y) => y.id !== s.id))}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    {s.status === "busy" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/50">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      </div>
                    )}
                  </div>
                ))}
                {!shots.length && (
                  <p className="col-span-2 p-4 text-center text-[11px] text-muted-foreground">
                    {fr ? "Aucune photo pour l'instant." : "No photo yet."}
                  </p>
                )}
              </div>
            </ScrollArea>
            <div className="border-t p-2">
              <Button
                size="sm"
                variant="secondary"
                className="h-8 w-full text-[11px]"
                disabled={busy || organizing || !rawText}
                onClick={organize}
              >
                {organizing ? (
                  <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="mr-1 h-3.5 w-3.5" />
                )}
                {fr ? "Organiser avec ZIA" : "Organise with ZIA"}
              </Button>
            </div>
          </aside>

          {/* Éditeur */}
          <section className="flex min-h-0 flex-col">
            <div className="flex items-center gap-2 border-b p-2">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={fr ? "Titre de la leçon" : "Lesson title"}
                className="h-8 text-xs"
              />
              <Button
                size="sm"
                variant="outline"
                className="h-8 shrink-0 text-[11px]"
                onClick={() => setPreview((v) => !v)}
              >
                {preview ? <Pencil className="mr-1 h-3.5 w-3.5" /> : <Eye className="mr-1 h-3.5 w-3.5" />}
                {preview ? (fr ? "Éditer" : "Edit") : fr ? "Aperçu" : "Preview"}
              </Button>
              <Button size="sm" className="h-8 shrink-0 text-[11px]" onClick={save} disabled={addResources.isPending}>
                <Save className="mr-1 h-3.5 w-3.5" />
                {fr ? "Enregistrer" : "Save"}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1 border-b p-2">
              {chapters.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setActive(i)}
                  className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] ${
                    i === active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <GripVertical className="h-3 w-3 opacity-50" />
                  {c.title.slice(0, 22) || `#${i + 1}`}
                </button>
              ))}
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-[11px]"
                onClick={() => {
                  setChapters((c) => [
                    ...c,
                    { id: uid(), title: `${fr ? "Chapitre" : "Chapter"} ${c.length + 1}`, body: "" },
                  ]);
                  setActive(chapters.length);
                }}
              >
                <Plus className="mr-1 h-3 w-3" />
                {fr ? "Chapitre" : "Chapter"}
              </Button>
            </div>

            <ScrollArea className="min-h-0 flex-1">
              <div className="space-y-2 p-3">
                {chapter ? (
                  <>
                    <div className="flex items-center gap-2">
                      <Input
                        value={chapter.title}
                        onChange={(e) =>
                          setChapters((cs) =>
                            cs.map((c, i) => (i === active ? { ...c, title: e.target.value } : c)),
                          )
                        }
                        className="h-8 text-xs font-semibold"
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 shrink-0"
                        onClick={() => {
                          setChapters((cs) => cs.filter((_, i) => i !== active));
                          setActive(0);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                    {preview ? (
                      <div className="rounded-lg border bg-card p-3">
                        <MarkdownView>{chapter.body}</MarkdownView>
                      </div>
                    ) : (
                      <Textarea
                        value={chapter.body}
                        onChange={(e) =>
                          setChapters((cs) =>
                            cs.map((c, i) => (i === active ? { ...c, body: e.target.value } : c)),
                          )
                        }
                        placeholder={
                          fr
                            ? "Rédige ton chapitre — Markdown et LaTeX ($x^2$) supportés."
                            : "Write your chapter — Markdown and LaTeX supported."
                        }
                        className="min-h-[46vh] font-mono text-xs"
                      />
                    )}
                  </>
                ) : (
                  <p className="p-8 text-center text-xs text-muted-foreground">
                    {fr
                      ? "Ajoute des photos puis clique sur « Organiser avec ZIA » pour créer tes chapitres."
                      : "Add photos then click “Organise with ZIA”."}
                  </p>
                )}
              </div>
            </ScrollArea>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OcrLessonStudio;
