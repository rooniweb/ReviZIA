import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import LaboPasserelle from "@/features/immersive/LaboPasserelle";
import LaboShell from "@/features/immersive/LaboShell";
import LessonStudio from "@/features/immersive/LessonStudio";
import StudentBadge from "@/features/immersive/StudentBadge";
import { useStudentInfo } from "@/features/immersive/useStudentInfo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, Swords, BarChart3, BookOpen, ChevronRight, Brain } from "lucide-react";
import { TERMINALE_SUBJECTS } from "@/constants/subjects";
import { SVT_TS2_PROGRAM, getChapter } from "@/features/immersive/svtProgram";
import { SVT_4E_PROGRAM, getChapter4e } from "@/features/immersive/svt4eProgram";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/i18n/LanguageContext";


const ImmersiveIndex = () => {
  const { lang } = useLanguage();
  const [params, setParams] = useSearchParams();
  const student = useStudentInfo();
  const laboUrl = import.meta.env.VITE_LABO_URL as string | undefined;
  const showPasserelle = params.get("passerelle") === "1" || (!!laboUrl && params.get("internal") !== "1");

  if (showPasserelle) {
    return (
      <DashboardLayout role="student">
        <LaboPasserelle role="student" internalHref="/student/immersive" />
      </DashboardLayout>
    );
  }

  const subjectId = params.get("subject");
  const setSubject = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set("subject", id);
    else next.delete("subject");
    next.set("internal", "1");
    next.delete("chapter");
    next.delete("lesson");
    setParams(next, { replace: true });
  };

  // Step 1 — Subject picker
  if (!subjectId) {
    return (
      <LaboShell role="student" exitTo="/student">
        <div className="p-6 sm:p-10 max-w-5xl mx-auto">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-primary">
                {lang === "fr" ? "Choisis ta matière" : "Pick your subject"}
              </h1>
              <p className="text-xs text-muted-foreground">
                {lang === "fr" ? "Entre dans le labo immersif" : "Enter the immersive lab"}
              </p>
            </div>
            <StudentBadge s={student} />

          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {TERMINALE_SUBJECTS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSubject(s.id)}
                className="group p-4 rounded-xl border bg-card hover:border-accent hover:shadow-gold transition-all text-left"
              >
                <div className="text-3xl mb-2">{s.emoji}</div>
                <div className="font-semibold text-sm text-primary line-clamp-2 leading-tight">{s[lang]}</div>
                <div className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                  {s.id === "svt" ? (
                    <><Sparkles className="h-3 w-3 text-accent" />{lang === "fr" ? "Prêt" : "Ready"}</>
                  ) : (
                    <span>{lang === "fr" ? "Bientôt" : "Soon"}</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </LaboShell>
    );
  }

  // Step 2 — Labo (only SVT seeded for now)
  return (
    <LaboShell role="student" exitTo="/student/immersive?internal=1">
      <SubjectLab subjectId={subjectId} setSubject={setSubject} />
    </LaboShell>
  );
};

const useUserLevel = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-class-level", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("class_members")
        .select("classes(level)")
        .eq("student_id", user!.id)
        .limit(1)
        .maybeSingle();
      const level = (data as any)?.classes?.level as string | undefined;
      return level ?? null;
    },
  });
};

const SubjectLab = ({ subjectId, setSubject }: { subjectId: string; setSubject: (id: string | null) => void }) => {
  const { lang } = useLanguage();
  const subject = TERMINALE_SUBJECTS.find((s) => s.id === subjectId);
  const student = useStudentInfo();

  const { data: level } = useUserLevel();
  const is4e = level === "Quatrième";
  const program = is4e ? SVT_4E_PROGRAM : SVT_TS2_PROGRAM;
  const resolveChapter = (id: string) => (is4e ? getChapter4e(id) : getChapter(id));
  const programLabel = is4e
    ? lang === "fr" ? "Programme SVT — 4ème" : "SVT — 4th grade"
    : lang === "fr" ? "Programme SVT — Terminale S2" : "SVT — Terminale S2";

  const [chapterId, setChapterId] = useState(program[0].id);
  const chapter = useMemo(() => resolveChapter(chapterId) ?? program[0], [chapterId, is4e]);
  const [lessonId, setLessonId] = useState(chapter.lessons[0].id);
  const lesson = chapter.lessons.find((l) => l.id === lessonId) ?? chapter.lessons[0];
  const [sectionId, setSectionId] = useState(lesson.sections[0].id);
  const section = lesson.sections.find((s) => s.id === sectionId) ?? lesson.sections[0];

  // Realign state if user level resolves after mount and swaps the program.
  useEffect(() => {
    if (!program.find((c) => c.id === chapterId)) {
      const first = program[0];
      setChapterId(first.id);
      setLessonId(first.lessons[0].id);
      setSectionId(first.lessons[0].sections[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [is4e]);

  const selectChapter = (id: string) => {
    const c = resolveChapter(id);
    if (!c) return;
    setChapterId(id);
    setLessonId(c.lessons[0].id);
    setSectionId(c.lessons[0].sections[0].id);
  };

  const selectLesson = (id: string) => {
    const l = chapter.lessons.find((x) => x.id === id);
    if (!l) return;
    setLessonId(id);
    setSectionId(l.sections[0].id);
  };

  const isSvt = subjectId === "svt";

  return (
    <div className="p-4 sm:p-6 space-y-4">
      {/* Top bar: subject + student */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button onClick={() => setSubject(null)} className="text-xs text-muted-foreground hover:text-primary inline-flex items-center gap-1.5">
          <ChevronRight className="h-3 w-3 rotate-180" /> {lang === "fr" ? "Changer de matière" : "Change subject"}
        </button>
        <div className="flex items-center gap-2">
          <span className="text-2xl">{subject?.emoji}</span>
          <h1 className="font-display text-lg font-bold text-primary">{subject?.[lang]}</h1>
        </div>
        <StudentBadge s={student} />
      </div>

      {!isSvt ? (
        <Card className="p-10 text-center">
          <div className="text-4xl mb-2">🚧</div>
          <p className="text-sm text-muted-foreground">
            {lang === "fr" ? "Programme bientôt disponible." : "Program coming soon."}
          </p>
        </Card>
      ) : (
        <>
          {/* Chapter cards (horizontal scroll) */}
          <div>
            <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2">
              {programLabel}
            </div>
            <ScrollArea className="w-full whitespace-nowrap">
              <div className="flex gap-2 pb-2">
                {program.map((c) => {

                  const active = c.id === chapterId;
                  return (
                    <button
                      key={c.id}
                      onClick={() => selectChapter(c.id)}
                      className={`shrink-0 w-44 p-3 rounded-xl border text-left transition-all ${
                        active ? "border-accent bg-accent/10 shadow-gold" : "bg-card hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">{c.emoji}</span>
                        <span className="text-[9px] uppercase tracking-wider text-muted-foreground">{c.lessons.length} leçons</span>
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-1.5 truncate">{c.part}</div>
                      <div className="text-xs font-semibold text-primary truncate">{c.title}</div>
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          {/* 2-col: lessons sidebar + Studio */}
          <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-4">
            {/* LEFT — Lessons + actions */}
            <div className="space-y-3 lg:sticky lg:top-16 h-fit">
              <Card className="p-2">
                <div className="px-2 py-2 flex items-center gap-1.5 border-b mb-1">
                  <BookOpen className="h-3.5 w-3.5 text-accent" />
                  <span className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase">
                    {lang === "fr" ? "Leçons" : "Lessons"}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {chapter.lessons.map((l) => {
                    const active = l.id === lessonId;
                    return (
                      <button
                        key={l.id}
                        onClick={() => selectLesson(l.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-md text-xs transition-colors flex items-center gap-2 ${
                          active ? "bg-primary/10 border-l-2 border-accent text-primary font-semibold" : "hover:bg-muted"
                        }`}
                      >
                        <span className="text-base">{l.emoji}</span>
                        <span className="leading-tight flex-1 min-w-0">{l.title}</span>
                        {active && <span className="text-accent">★</span>}
                      </button>
                    );
                  })}
                </div>
              </Card>

              <Card className="p-3">
                <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2">
                  {lang === "fr" ? "Actions" : "Actions"}
                </div>
                <div className="space-y-1.5">
                  <Button size="sm" className="w-full justify-start gap-2 bg-accent text-accent-foreground hover:bg-accent/90 h-8 text-xs">
                    <Brain className="h-3.5 w-3.5" /> {lang === "fr" ? "Quiz du chapitre" : "Quiz"}
                  </Button>
                  <Button size="sm" variant="outline" className="w-full justify-start gap-2 h-8 text-xs">
                    <Swords className="h-3.5 w-3.5" /> {lang === "fr" ? "Challenger" : "Challenge"}
                  </Button>
                  <Button size="sm" variant="outline" className="w-full justify-start gap-2 h-8 text-xs">
                    <BarChart3 className="h-3.5 w-3.5" /> {lang === "fr" ? "Classement" : "Ranking"}
                  </Button>
                </div>
                <div className="mt-3 pt-3 border-t grid grid-cols-2 gap-2 text-center">
                  <div className="p-1.5 rounded-md bg-secondary">
                    <div className="text-sm font-bold text-accent">{student.xp}</div>
                    <div className="text-[9px] text-muted-foreground uppercase">XP</div>
                  </div>
                  <div className="p-1.5 rounded-md bg-secondary">
                    <div className="text-sm font-bold text-primary">#{student.rank}</div>
                    <div className="text-[9px] text-muted-foreground uppercase">{lang === "fr" ? "Rang" : "Rank"}</div>
                  </div>
                </div>
              </Card>
            </div>

            {/* CENTER+RIGHT — Studio */}
            <LessonStudio
              lesson={lesson}
              section={section}
              sectionId={sectionId}
              onSectionChange={setSectionId}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default ImmersiveIndex;
