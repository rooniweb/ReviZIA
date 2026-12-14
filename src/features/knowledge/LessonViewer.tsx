import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Check, Copy, Pencil, Eye, Sparkles, Download } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import MarkdownView from "@/features/workspace/MarkdownView";
import { KnowledgeResource } from "./demoCatalog";
import { buildLesson, saveLesson, lessonToMarkdown, LessonDoc } from "./lessonContent";

interface Props {
  resource: KnowledgeResource | null;
  lang: "fr" | "en";
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

const LessonViewer = ({ resource, lang, open, onOpenChange }: Props) => {
  const fr = lang === "fr";
  const [doc, setDoc] = useState<LessonDoc | null>(null);
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!resource) return;
    setDoc(
      buildLesson({
        id: resource.id,
        title: resource.title,
        subject: resource.subject,
        author: resource.author,
        lang,
      }),
    );
    setActive(0);
    setEditing(false);
  }, [resource, lang]);

  const chapter = doc?.chapters[active];
  const md = useMemo(() => (doc ? lessonToMarkdown(doc) : ""), [doc]);

  const update = (body: string) => {
    if (!doc || !resource) return;
    const next = {
      ...doc,
      chapters: doc.chapters.map((c, i) => (i === active ? { ...c, body } : c)),
    };
    setDoc(next);
    saveLesson(resource.id, next);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl p-0 gap-0 h-[86vh] overflow-hidden">
        <DialogHeader className="border-b px-4 py-2.5">
          <DialogTitle className="flex flex-wrap items-center gap-2 text-sm">
            <BookOpen className="h-4 w-4 text-primary" />
            <span className="truncate">{resource?.title}</span>
            <span className="text-[11px] font-normal text-muted-foreground">
              · {resource?.author}
            </span>
            <div className="ml-auto flex items-center gap-1.5">
              <Button
                size="sm"
                variant={editing ? "default" : "outline"}
                className="h-7 text-[11px]"
                onClick={() => setEditing((v) => !v)}
              >
                {editing ? <Eye className="mr-1 h-3 w-3" /> : <Pencil className="mr-1 h-3 w-3" />}
                {editing ? (fr ? "Lecture" : "Read") : fr ? "Éditer" : "Edit"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-[11px]"
                onClick={() => {
                  navigator.clipboard.writeText(md);
                  toast.success(fr ? "Cours copié (Markdown/LaTeX)" : "Lesson copied");
                }}
              >
                <Copy className="mr-1 h-3 w-3" />
                {fr ? "Copier" : "Copy"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-[11px]"
                onClick={() => {
                  const blob = new Blob([md], { type: "text/markdown" });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = `${resource?.title ?? "cours"}.md`;
                  a.click();
                  URL.revokeObjectURL(a.href);
                }}
              >
                <Download className="mr-1 h-3 w-3" />
                .md
              </Button>
              {resource && (
                <Button asChild size="sm" className="h-7 text-[11px]">
                  <Link to={`/student/workspace?subject=${resource.subject}`}>
                    <Sparkles className="mr-1 h-3 w-3" />
                    {fr ? "Étudier" : "Study"}
                  </Link>
                </Button>
              )}
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="grid h-[calc(86vh-3.25rem)] grid-cols-1 md:grid-cols-[220px_1fr]">
          {/* Sommaire */}
          <aside className="hidden border-r bg-muted/30 md:block">
            <ScrollArea className="h-full">
              <nav className="space-y-0.5 p-2">
                <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {fr ? "Chapitres" : "Chapters"}
                </p>
                {doc?.chapters.map((c, i) => (
                  <button
                    key={c.id}
                    onClick={() => setActive(i)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                      i === active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <span className="truncate">{c.title}</span>
                    {i === active && <Check className="ml-auto h-3 w-3 shrink-0" />}
                  </button>
                ))}
              </nav>
            </ScrollArea>
          </aside>

          <section className="min-w-0 overflow-hidden">
            <div className="flex gap-1 overflow-x-auto border-b p-2 md:hidden">
              {doc?.chapters.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setActive(i)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${
                    i === active ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  {c.title.split(" ")[0]}
                </button>
              ))}
            </div>
            <ScrollArea className="h-[calc(100%-0px)] md:h-full">
              <div className="p-5">
                <h2 className="mb-3 font-display text-lg font-bold">{chapter?.title}</h2>
                {editing ? (
                  <Textarea
                    value={chapter?.body ?? ""}
                    onChange={(e) => update(e.target.value)}
                    className="min-h-[52vh] font-mono text-xs"
                  />
                ) : (
                  <MarkdownView>{chapter?.body ?? ""}</MarkdownView>
                )}
              </div>
            </ScrollArea>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LessonViewer;
