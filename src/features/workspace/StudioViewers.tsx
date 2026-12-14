import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, RotateCw, CheckCircle2, XCircle } from "lucide-react";
import MarkdownView from "./MarkdownView";

export function tryParseJSON<T>(raw: string): T | null {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try { return JSON.parse(cleaned) as T; } catch { return null; }
}

type Slide = { title: string; bullets: string[]; notes?: string };

export const SlidesViewer = ({ raw }: { raw: string }) => {
  const data = tryParseJSON<{ title: string; slides: Slide[] }>(raw);
  const [i, setI] = useState(0);
  if (!data?.slides?.length) return <MarkdownView>{raw}</MarkdownView>;
  const s = data.slides[Math.min(i, data.slides.length - 1)];
  return (
    <div className="space-y-2">
      <div className="rounded-xl border bg-gradient-to-br from-primary/10 to-accent/5 p-5 min-h-[220px]">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{data.title}</div>
        <h3 className="font-display font-bold text-base mb-3">{s.title}</h3>
        <ul className="space-y-1.5 text-sm list-disc pl-5 marker:text-primary">
          {s.bullets?.map((b, k) => <li key={k}>{b}</li>)}
        </ul>
        {s.notes && <p className="mt-3 text-[11px] text-muted-foreground italic">{s.notes}</p>}
      </div>
      <div className="flex items-center justify-between">
        <Button size="sm" variant="outline" className="h-7 text-xs" disabled={i === 0} onClick={() => setI(i - 1)}>
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <span className="text-[11px] text-muted-foreground">{i + 1} / {data.slides.length}</span>
        <Button size="sm" variant="outline" className="h-7 text-xs" disabled={i >= data.slides.length - 1} onClick={() => setI(i + 1)}>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};

export const FlashcardsViewer = ({ raw }: { raw: string }) => {
  const data = tryParseJSON<{ cards: { front: string; back: string }[] }>(raw);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  if (!data?.cards?.length) return <MarkdownView>{raw}</MarkdownView>;
  const c = data.cards[Math.min(i, data.cards.length - 1)];
  return (
    <div className="space-y-2">
      <button
        onClick={() => setFlip((f) => !f)}
        className="w-full rounded-xl border p-6 min-h-[160px] text-center bg-card hover:bg-accent/30 transition-colors"
      >
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
          {flip ? "Réponse" : "Question"}
        </div>
        <div className="text-sm font-medium">{flip ? c.back : c.front}</div>
        <div className="mt-3 text-[10px] text-muted-foreground flex items-center justify-center gap-1">
          <RotateCw className="h-3 w-3" /> Cliquer pour retourner
        </div>
      </button>
      <div className="flex items-center justify-between">
        <Button size="sm" variant="outline" className="h-7" disabled={i === 0} onClick={() => { setI(i - 1); setFlip(false); }}>
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <span className="text-[11px] text-muted-foreground">{i + 1} / {data.cards.length}</span>
        <Button size="sm" variant="outline" className="h-7" disabled={i >= data.cards.length - 1} onClick={() => { setI(i + 1); setFlip(false); }}>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};

export const QuizViewer = ({ raw }: { raw: string }) => {
  const data = tryParseJSON<{ questions: { q: string; options: string[]; answer: number; explanation?: string }[] }>(raw);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  if (!data?.questions?.length) return <MarkdownView>{raw}</MarkdownView>;
  const score = data.questions.reduce((n, q, k) => n + (answers[k] === q.answer ? 1 : 0), 0);
  const done = Object.keys(answers).length === data.questions.length;
  return (
    <div className="space-y-3">
      {done && (
        <Badge className="text-xs">Score : {score} / {data.questions.length}</Badge>
      )}
      {data.questions.map((q, k) => (
        <div key={k} className="rounded-lg border p-3">
          <div className="text-xs font-medium mb-2">{k + 1}. {q.q}</div>
          <div className="space-y-1">
            {q.options.map((o, oi) => {
              const chosen = answers[k] === oi;
              const isRight = oi === q.answer;
              const show = answers[k] !== undefined;
              return (
                <button
                  key={oi}
                  onClick={() => setAnswers((a) => ({ ...a, [k]: oi }))}
                  className={`w-full text-left text-xs p-2 rounded-md border transition-colors flex items-center gap-2 ${
                    show && isRight ? "border-primary bg-primary/10"
                      : chosen ? "border-destructive bg-destructive/10"
                      : "hover:bg-accent"
                  }`}
                >
                  {show && isRight && <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />}
                  {show && chosen && !isRight && <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />}
                  <span>{o}</span>
                </button>
              );
            })}
          </div>
          {answers[k] !== undefined && q.explanation && (
            <p className="mt-2 text-[11px] text-muted-foreground">{q.explanation}</p>
          )}
        </div>
      ))}
    </div>
  );
};

export const NoteBody = ({ kind, content }: { kind: string; content: string }) => {
  if (kind === "slides") return <SlidesViewer raw={content} />;
  if (kind === "flashcards") return <FlashcardsViewer raw={content} />;
  if (kind === "quiz") return <QuizViewer raw={content} />;
  if (kind === "image") return <img src={content} alt="Schéma généré" className="rounded-lg border w-full" />;
  return <MarkdownView compact>{content}</MarkdownView>;
};
