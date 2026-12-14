import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Gauge } from "lucide-react";
import { programFor } from "@/features/knowledge/moduleUniverse";
import { cn } from "@/lib/utils";

interface Props {
  subject: string;
  label: string;
  lang: "fr" | "en";
  activeLessonId?: string;
  onSelect?: (lessonId: string) => void;
}

/** Jauge verticale « carburant » : position de la leçon dans le programme général. */
const ProgramGauge = ({ subject, label, lang, activeLessonId, onSelect }: Props) => {
  const fr = lang === "fr";
  const [open, setOpen] = useState(true);
  const lessons = useMemo(() => programFor(subject, label), [subject, label]);

  const global = Math.round(lessons.reduce((s, l) => s + l.progress, 0) / lessons.length);
  const currentIdx = Math.max(
    0,
    lessons.findIndex((l) => (activeLessonId ? l.id === activeLessonId : l.progress > 0 && l.progress < 100)),
  );
  const current = lessons[currentIdx] ?? lessons[0];

  return (
    <aside
      className={cn(
        "sticky top-4 flex shrink-0 flex-col gap-3 self-start transition-all duration-300",
        open ? "w-56" : "w-12",
      )}
    >
      <div className="flex items-center justify-between gap-2 rounded-xl border bg-card p-2 shadow-card">
        {open && (
          <span className="flex items-center gap-1.5 truncate text-xs font-semibold">
            <Gauge className="h-3.5 w-3.5 text-primary" />
            {fr ? "Programme" : "Program"}
          </span>
        )}
        <button
          onClick={() => setOpen((o) => !o)}
          aria-label={fr ? "Masquer la jauge" : "Toggle gauge"}
          className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {open ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
      </div>

      <div className="flex gap-2 rounded-xl border bg-card p-2 shadow-card">
        {/* Colonne jauge */}
        <div className="relative flex w-6 shrink-0 flex-col-reverse overflow-hidden rounded-full bg-muted">
          <div
            className="w-full rounded-full bg-gradient-gold transition-all duration-500"
            style={{ height: `${global}%` }}
          />
          <div className="absolute inset-0 flex flex-col-reverse">
            {lessons.map((l) => (
              <div key={l.id} className="flex-1 border-t border-background/70 first:border-t-0" />
            ))}
          </div>
          {/* Curseur leçon courante */}
          <div
            className="absolute left-0 h-0.5 w-full bg-primary"
            style={{ bottom: `${((currentIdx + 0.5) / lessons.length) * 100}%` }}
          />
        </div>

        {open ? (
          <ol className="flex w-full flex-col-reverse gap-1">
            {lessons.map((l, i) => {
              const isCurrent = i === currentIdx;
              return (
                <li key={l.id}>
                  <button
                    onClick={() => onSelect?.(l.id)}
                    title={l.title}
                    className={cn(
                      "flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] transition-colors",
                      isCurrent
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    <span className="w-3 shrink-0 tabular-nums">{l.index}</span>
                    <span className="truncate">{l.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <span className="w-full self-center text-center text-[10px] font-semibold text-muted-foreground [writing-mode:vertical-rl]">
            {global}%
          </span>
        )}
      </div>

      {open && (
        <div className="rounded-xl border bg-card p-3 shadow-card">
          <p className="text-[11px] text-muted-foreground">
            {fr ? "Leçon en cours" : "Current lesson"}
          </p>
          <p className="truncate text-xs font-semibold" title={current?.title}>
            {current?.title}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {fr
              ? `Leçon ${current?.index}/${lessons.length} · ${global}% du programme`
              : `Lesson ${current?.index}/${lessons.length} · ${global}% of program`}
          </p>
        </div>
      )}
    </aside>
  );
};

export default ProgramGauge;
