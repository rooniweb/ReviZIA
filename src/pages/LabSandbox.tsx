import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import LaboPasserelle from "@/features/immersive/LaboPasserelle";
import LaboShell from "@/features/immersive/LaboShell";
import StudentBadge from "@/features/immersive/StudentBadge";
import Stage3D, { type Stage3DHandle } from "@/features/immersive/Stage3D";
import { useStudentInfo } from "@/features/immersive/useStudentInfo";
import { LAB_CHAPTERS, type LabChapter, type LabHotspot } from "@/features/immersive/labChapters";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sparkles, Send, Box, Layers, Info, RotateCcw, ZoomIn, ZoomOut, EyeOff, Eye, RefreshCw,
  Camera, Download, Heart, PanelLeftClose, PanelLeftOpen, PanelRightClose,
  PanelRightOpen, MapPin, Microscope, GitCompare, Plus, Swords, HelpCircle, Check, X,
  Volume2, VolumeX, Loader2, Mic, MicOff, Grid3x3, Maximize2, Minimize2, Target, Trophy,
  Play, Pause, SkipBack, SkipForward, Headphones, Zap,
} from "lucide-react";
import { TERMINALE_SUBJECTS } from "@/constants/subjects";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { recordLearningSession } from "@/lib/learningSession";
import { awardBadge } from "@/lib/immersiveBadges";
import { toast } from "sonner";



const LabSandbox = () => {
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
    setParams(next, { replace: true });
  };

  if (!subjectId) {
    return (
      <LaboShell role="student" exitTo="/student" rightExtra={<StudentBadge s={student} compact />}>
        <div className="p-6 sm:p-10 max-w-5xl mx-auto">
          <div className="mb-5">
            <h1 className="font-display text-xl font-bold text-primary">
              {lang === "fr" ? "Choisis ta matière" : "Pick your subject"}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {lang === "fr" ? "Entre dans le labo immersif" : "Enter the immersive lab"}
            </p>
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

  return <SubjectLab subjectId={subjectId} setSubject={setSubject} student={student} />;
};

const SubjectLab = ({
  subjectId, setSubject, student,
}: {
  subjectId: string;
  setSubject: (id: string | null) => void;
  student: ReturnType<typeof useStudentInfo>;
}) => {
  const { lang } = useLanguage();
  const subject = TERMINALE_SUBJECTS.find((s) => s.id === subjectId);
  const isSvt = subjectId === "svt";

  const [chapterId, setChapterId] = useState<string>(
    LAB_CHAPTERS.find((c) => c.status === "active")!.id
  );
  const chapter = useMemo(
    () => LAB_CHAPTERS.find((c) => c.id === chapterId) ?? LAB_CHAPTERS[0],
    [chapterId]
  );

  const [activeId, setActiveId] = useState<string>(chapter.def);
  const active: LabHotspot | undefined =
    chapter.hotspots.find((h) => h.id === activeId) ?? chapter.hotspots[0];

  const [viewMode, setViewMode] = useState<"model" | "layers" | "info">("layers");
  // "Voir l'intérieur" = model transparency (see structures inside the organ)
  const [crossSection, setCrossSection] = useState(false);
  // Sprint : Éclatement — sépare les parties du modèle qui "volent" puis se
  // recollent. 0 = assemblé, 1 = éclaté au maximum.
  const [explode, setExplode] = useState(0);

  const [showLabels, setShowLabels] = useState(true);
  const [favorite, setFavorite] = useState(false);
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [showBottom, setShowBottom] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [microView, setMicroView] = useState<{ cap: string; img?: string; c1: string; c2: string } | null>(null);
  const stageRef = useRef<Stage3DHandle>(null);

  // === Quiz 3D interactif (Sprint 1) ================================
  // L'élève doit cliquer sur la bonne structure directement sur le modèle 3D.
  type QuizGame = {
    active: boolean;
    queue: string[];        // hotspots restants (ids)
    total: number;          // nombre total de questions
    index: number;          // 0-indexed question courante
    targetId: string | null;
    score: number;
    feedback: null | { ok: boolean; correctId: string; pickedId: string };
    done: boolean;
    speedrun: boolean;      // Sprint 7 : mode chronométré (tous les hotspots)
    startedAt: number | null;
    elapsedMs: number;      // rempli en fin de partie
  };
  const [quiz3d, setQuiz3d] = useState<QuizGame>({
    active: false, queue: [], total: 0, index: 0, targetId: null, score: 0, feedback: null, done: false,
    speedrun: false, startedAt: null, elapsedMs: 0,
  });
  // Tick pour l'affichage du chrono en speedrun
  const [nowTick, setNowTick] = useState(0);
  useEffect(() => {
    if (!quiz3d.active || !quiz3d.speedrun || quiz3d.done) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [quiz3d.active, quiz3d.speedrun, quiz3d.done]);
  const speakLine = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "fr-FR"; u.rate = 1;
      window.speechSynthesis.speak(u);
    } catch { /* noop */ }
  };
  const startQuiz3d = (opts: { speedrun?: boolean } = {}) => {
    if (chapter.hotspots.length < 2) {
      toast.info("Ce chapitre n'a pas assez de structures pour un quiz.");
      return;
    }
    const speedrun = !!opts.speedrun;
    const shuffled = [...chapter.hotspots].sort(() => Math.random() - 0.5).map((h) => h.id);
    const total = speedrun ? shuffled.length : Math.min(5, shuffled.length);
    const queue = shuffled.slice(0, total);
    const target = queue[0];
    setQuiz3d({
      active: true, queue, total, index: 0, targetId: target, score: 0, feedback: null, done: false,
      speedrun, startedAt: speedrun ? Date.now() : null, elapsedMs: 0,
    });
    setShowLabels(false);
    const label = chapter.hotspots.find((h) => h.id === target)?.label ?? "";
    if (speedrun) {
      toast.success(`⚡ Speedrun — ${total} structures à trouver !`);
      speakLine(`Speedrun. Trouve : ${label}`);
    } else {
      toast.success(`🎯 Défi 3D — Trouve : ${label}`);
      speakLine(`Trouve : ${label}`);
    }
  };
  const exitQuiz3d = () => {
    setQuiz3d({
      active: false, queue: [], total: 0, index: 0, targetId: null, score: 0, feedback: null, done: false,
      speedrun: false, startedAt: null, elapsedMs: 0,
    });
    setShowLabels(true);
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  };
  const nextQuiz3d = () => {
    setQuiz3d((prev) => {
      const nextIndex = prev.index + 1;
      if (nextIndex >= prev.total) {
        // Fin de partie : analytics + badges
        const elapsedMs = prev.startedAt ? Date.now() - prev.startedAt : 0;
        const scorePct = Math.round((prev.score / Math.max(1, prev.total)) * 100);
        recordLearningSession({
          kind: "immersive",
          subject: subjectId,
          topic: chapter.id,
          score: scorePct,
          payload: {
            mode: prev.speedrun ? "immersive_speedrun" : "immersive_quiz_3d",
            correct: prev.score,
            total: prev.total,
            elapsed_ms: elapsedMs,
          },
        });
        // Badges (fire-and-forget)
        if (prev.score > 0) void awardBadge(chapter.id, "first_quiz");
        if (prev.score === prev.total && prev.total >= 3) void awardBadge(chapter.id, "perfect_quiz");
        if (prev.speedrun) {
          if (prev.score === prev.total) void awardBadge(chapter.id, "explorer");
          if (prev.score === prev.total && elapsedMs > 0 && elapsedMs < 45000) {
            void awardBadge(chapter.id, "speedrunner", { elapsed_ms: elapsedMs });
          }
        }
        return { ...prev, done: true, feedback: null, targetId: null, elapsedMs };
      }
      const nextTarget = prev.queue[nextIndex];
      const label = chapter.hotspots.find((h) => h.id === nextTarget)?.label ?? "";
      setTimeout(() => speakLine(`Trouve : ${label}`), 150);
      return { ...prev, index: nextIndex, targetId: nextTarget, feedback: null };
    });
  };
  const answerQuiz3d = (pickedId: string) => {
    setQuiz3d((prev) => {
      if (!prev.active || prev.feedback || !prev.targetId) return prev;
      const ok = pickedId === prev.targetId;
      if (ok) toast.success("✅ Bravo !");
      else {
        const good = chapter.hotspots.find((h) => h.id === prev.targetId)?.label;
        toast.error(`❌ C'était : ${good}`);
      }
      return {
        ...prev,
        score: prev.score + (ok ? 1 : 0),
        feedback: { ok, correctId: prev.targetId, pickedId },
      };
    });
  };
  // En speedrun, enchaîner automatiquement 900ms après le feedback pour garder le rythme
  useEffect(() => {
    if (!quiz3d.active || !quiz3d.speedrun || !quiz3d.feedback || quiz3d.done) return;
    const id = window.setTimeout(() => nextQuiz3d(), 900);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line
  }, [quiz3d.feedback, quiz3d.speedrun, quiz3d.active, quiz3d.done]);
  // Réinitialiser le quiz en changeant de chapitre
  useEffect(() => { if (quiz3d.active) exitQuiz3d(); /* eslint-disable-next-line */ }, [chapter.id]);
  // === Fin quiz 3D ==================================================

  // === Visite guidée vocale (Sprint 2) ==============================
  type TourState = { active: boolean; index: number; paused: boolean };
  const [tour, setTour] = useState<TourState>({ active: false, index: 0, paused: false });
  const tourTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTourTimer = () => {
    if (tourTimerRef.current) { window.clearTimeout(tourTimerRef.current); tourTimerRef.current = null; }
  };
  const speakTourStep = (index: number) => {
    const h = chapter.hotspots[index];
    if (!h) return;
    // Focus caméra + surlignage
    setActiveId(h.id);
    stageRef.current?.focusHotspot(h.id, { zoomPct: 55, autoRotate: false });
    const text = `${h.label}. ${h.desc || h.sub || ""}`.trim();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "fr-FR"; u.rate = 1;
        const voices = window.speechSynthesis.getVoices();
        const fr = voices.find((v) => v.lang?.toLowerCase().startsWith("fr"));
        if (fr) u.voice = fr;
        u.onend = () => {
          // Enchaîner automatiquement si toujours actif et non en pause
          setTour((prev) => {
            if (!prev.active || prev.paused) return prev;
            const next = prev.index + 1;
            if (next >= chapter.hotspots.length) return { ...prev, active: false };
            tourTimerRef.current = setTimeout(() => speakTourStep(next), 400);
            return { ...prev, index: next };
          });
        };
        window.speechSynthesis.speak(u);
      } catch { /* noop */ }
    } else {
      // Fallback sans voix : avance après 6s
      tourTimerRef.current = setTimeout(() => {
        setTour((prev) => {
          if (!prev.active || prev.paused) return prev;
          const next = prev.index + 1;
          if (next >= chapter.hotspots.length) return { ...prev, active: false };
          speakTourStep(next);
          return { ...prev, index: next };
        });
      }, 6000);
    }
  };
  const startTour = () => {
    if (quiz3d.active) exitQuiz3d();
    clearTourTimer();
    setAutoRotate(false);
    setTour({ active: true, index: 0, paused: false });
    toast.success("🎧 Visite guidée démarrée");
    setTimeout(() => speakTourStep(0), 250);
  };
  const stopTour = () => {
    clearTourTimer();
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setTour({ active: false, index: 0, paused: false });
    stageRef.current?.reset();
  };
  const pauseTour = () => {
    clearTourTimer();
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setTour((p) => ({ ...p, paused: true }));
  };
  const resumeTour = () => {
    setTour((p) => ({ ...p, paused: false }));
    setTimeout(() => speakTourStep(tour.index), 100);
  };
  const nextTourStep = () => {
    clearTourTimer();
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    const next = Math.min(chapter.hotspots.length - 1, tour.index + 1);
    setTour((p) => ({ ...p, index: next, paused: false }));
    setTimeout(() => speakTourStep(next), 100);
  };
  const prevTourStep = () => {
    clearTourTimer();
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    const prev = Math.max(0, tour.index - 1);
    setTour((p) => ({ ...p, index: prev, paused: false }));
    setTimeout(() => speakTourStep(prev), 100);
  };
  // Nettoyage à la sortie / changement de chapitre
  useEffect(() => { return () => { clearTourTimer(); if (typeof window !== "undefined") window.speechSynthesis?.cancel(); }; }, []);
  useEffect(() => { if (tour.active) stopTour(); /* eslint-disable-next-line */ }, [chapter.id]);
  // Analytics à la fin de la visite (index passe au-delà du dernier)
  useEffect(() => {
    if (!tour.active && tour.index > 0) {
      recordLearningSession({
        kind: "immersive",
        subject: subjectId,
        topic: chapter.id,
        payload: { mode: "immersive_guided_tour", steps: chapter.hotspots.length },
      });
      // Badge : visite guidée terminée (index >= dernier hotspot)
      if (tour.index >= chapter.hotspots.length - 1) {
        void awardBadge(chapter.id, "tour_complete");
      }
    }
    // eslint-disable-next-line
  }, [tour.active]);
  // === Fin visite guidée =============================================


  // Auto-hide "Le saviez-vous" after a few seconds when chapter changes
  const [showDyk, setShowDyk] = useState(true);
  useEffect(() => {
    setShowDyk(true);
    const t = window.setTimeout(() => setShowDyk(false), 6000);
    return () => window.clearTimeout(t);
  }, [chapter.id]);

  // Bind "Voir l'intérieur" switch to the 3D model transparency.
  useEffect(() => {
    stageRef.current?.setTransparency(crossSection ? 0.32 : 1);
  }, [crossSection, chapter.id]);

  // Sync explode factor with the 3D stage. Reset on chapter change.
  useEffect(() => {
    stageRef.current?.setExplode(explode);
  }, [explode, chapter.id]);
  useEffect(() => { setExplode(0); }, [chapter.id]);


  // Voice → highlight: if a transcript mentions a hotspot label, select it.
  const highlightFromTranscript = (text: string) => {
    const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const t = norm(text);
    const match = chapter.hotspots.find((h) => t.includes(norm(h.label)) || t.includes(norm(h.name)));
    if (match) {
      setActiveId(match.id);
      toast.success(`🎯 ${match.label}`);
    }
  };


  const activeChapters = LAB_CHAPTERS.filter((c) => c.status === "active");
  const soonChapters = LAB_CHAPTERS.filter((c) => c.status === "soon");

  const selectChapter = (c: LabChapter) => {
    if (c.status === "soon") {
      toast.info(lang === "fr" ? "Bientôt disponible" : "Coming soon", {
        description: c.name,
      });
      return;
    }
    setChapterId(c.id);
    setActiveId(c.def);
  };

  const selectHotspot = (id: string) => {
    if (quiz3d.active && !quiz3d.done) { answerQuiz3d(id); return; }
    setActiveId(id);
  };
  const resetAll = () => {
    setActiveId(chapter.def);
    stageRef.current?.reset();
  };

  const handleRotate = () => {
    const on = stageRef.current?.toggleRotate();
    if (on === undefined) {
      setAutoRotate((v) => !v);
      toast(autoRotate ? "Rotation stoppée" : "Rotation activée");
    } else {
      setAutoRotate(on);
      toast(on ? "Rotation activée" : "Rotation stoppée");
    }
  };
  const handleZoomIn = () => { stageRef.current?.zoomIn(); toast("Zoom +"); };
  const handleZoomOut = () => { stageRef.current?.zoomOut(); toast("Zoom −"); };
  const handleScreenshot = () => {
    const dataUrl = stageRef.current?.screenshot();
    if (!dataUrl) { toast("Capture indisponible pour ce chapitre"); return; }
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${chapter.id}-labo.png`;
    a.click();
    toast.success("Capture enregistrée");
  };
  const handleExport = () => {
    const payload = {
      chapitre: chapter.name,
      matiere: subject?.fr ?? "SVT",
      genereLe: new Date().toISOString(),
      resume: (chapter.notes || "").replace(/<[^>]+>/g, ""),
      leSaviezVous: chapter.dyk,
      structures: chapter.hotspots.map((h) => ({
        nom: h.name, description: h.desc, infos: Object.fromEntries(h.rows),
      })),
      quizz: chapter.quiz ? { question: chapter.quiz.q, options: chapter.quiz.choices, reponse: chapter.quiz.choices[chapter.quiz.answer], explication: chapter.quiz.explain } : null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${chapter.id}-fiche.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Fiche d'étude exportée");
  };


  const viewExposure = viewMode === "layers" ? 1.35 : viewMode === "info" ? 0.85 : 1.05;

  const titleExtra = (
    <div className="flex items-center gap-1.5 min-w-0">
      <span className="text-lg leading-none">{subject?.emoji}</span>
      <span className="font-display text-xs font-semibold text-primary truncate max-w-[140px]">
        {subject?.[lang]}
      </span>
      <span className="text-muted-foreground">·</span>
      <Select value={chapter.id} onValueChange={(id) => {
        const c = LAB_CHAPTERS.find((x) => x.id === id);
        if (c) selectChapter(c);
      }}>
        <SelectTrigger className="h-7 w-[190px] text-[11px] px-2 border-border/60">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {activeChapters.map((c) => (
            <SelectItem key={c.id} value={c.id} className="text-[12px]">
              <span className="mr-1.5">{c.emoji}</span>{c.name}
            </SelectItem>
          ))}
          {soonChapters.length > 0 && (
            <div className="px-2 py-1 text-[9px] uppercase tracking-widest text-muted-foreground border-t mt-1">
              Bientôt
            </div>
          )}
          {soonChapters.map((c) => (
            <SelectItem key={c.id} value={c.id} disabled className="text-[12px] opacity-60">
              <span className="mr-1.5">{c.emoji}</span>{c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const rightExtra = (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => setQuizOpen(true)}
        className="h-7 px-2 text-[10.5px] inline-flex items-center gap-1 rounded-md border border-accent/40 bg-accent/10 text-accent hover:bg-accent/20 font-semibold"
        title="Quiz express"
      >
        <HelpCircle className="h-3 w-3" /> Quiz
      </button>
      <button
        onClick={() => setChallengeOpen(true)}
        className="h-7 px-2 text-[10.5px] inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 font-semibold"
        title="Défier un ami"
      >
        <Swords className="h-3 w-3" /> Défier
      </button>
      <div className="h-4 w-px bg-border mx-0.5" />
      <button
        onClick={() => setShowLeft((v) => !v)}
        title={showLeft ? "Masquer le menu" : "Afficher le menu"}
        className="h-7 w-7 hidden lg:inline-flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
      >
        {showLeft ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5" />}
      </button>
      <button
        onClick={() => setShowRight((v) => !v)}
        title={showRight ? "Masquer les détails" : "Afficher les détails"}
        className="h-7 w-7 hidden lg:inline-flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
      >
        {showRight ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
      </button>
      <StudentBadge s={student} />
    </div>
  );

  const gridCols = [
    showLeft ? "minmax(240px, 260px)" : null,
    "minmax(0,1fr)",
    showRight ? "minmax(260px, 300px)" : null,
  ].filter(Boolean).join(" ");



  return (
    <LaboShell
      role="student"
      exitTo="/student/immersive?internal=1"
      onBack={() => setSubject(null)}
      titleExtra={titleExtra}
      rightExtra={rightExtra}
    >
      <style>{`
        @keyframes labPulse {
          0%,100% { box-shadow: 0 0 0 0 hsl(var(--accent) / 0.55); }
          50%     { box-shadow: 0 0 0 10px hsl(var(--accent) / 0); }
        }
        .lab-hs-halo { animation: labPulse 2s ease-out infinite; }
        .lab-grid-bg {
          background-image:
            linear-gradient(to right, hsl(var(--primary) / 0.06) 1px, transparent 1px),
            linear-gradient(to bottom, hsl(var(--primary) / 0.06) 1px, transparent 1px);
          background-size: 40px 40px;
        }
        .mv-hs {
          background: transparent; border: none; padding: 0; cursor: pointer;
          width: 14px; height: 14px; display: block; position: relative;
          --mv-op: 1;
          opacity: var(--mv-op);
          transition: opacity .18s ease;
          will-change: transform, opacity;
        }
        /* model-viewer sets visible="false" when hotspot is behind geometry */
        .mv-hs[visible="false"] { --mv-op: 0.18; pointer-events: none; }
        .mv-hs[data-hidden="true"] { opacity: 0 !important; pointer-events: none; }
        /* En mode Défi 3D : les points restent cliquables mais on cache
           les étiquettes et les traits pour ne pas spoiler la réponse. */
        .mv-hs[data-quiz="true"] .mv-annot,
        .mv-hs[data-quiz="true"] .mv-leader { display: none !important; }
        .mv-hs .mv-dot {
          display: block; width: 14px; height: 14px;
          border-radius: 50%; background: hsl(var(--primary));
          border: 2px solid #fff;
          box-shadow: 0 2px 6px rgba(0,0,0,.35);
          transition: transform .15s ease, background .15s ease;
        }
        .mv-hs[data-active="true"] .mv-dot {
          background: hsl(var(--accent)); transform: scale(1.3);
          animation: labPulse 1.8s ease-out infinite;
        }
        .mv-hs:hover .mv-dot { transform: scale(1.25); }
        .mv-hs .mv-leader {
          position: absolute; left: 50%; top: 50%;
          width: 40px; height: 1px; background: hsl(var(--accent));
          transform-origin: 0 50%; transform: rotate(-35deg);
          pointer-events: none;
          opacity: .9;
        }
        .mv-hs .mv-leader::before {
          content: ""; position: absolute; left: 0; top: 50%;
          width: 4px; height: 4px; border-radius: 50%;
          background: hsl(var(--accent));
          transform: translate(-50%, -50%);
        }

        .mv-hs .mv-annot {
          position: absolute;
          left: calc(50% + 34px); top: calc(50% - 34px);
          white-space: nowrap; padding: 3px 8px;
          background: rgba(255,255,255,.95);
          border: 1px solid hsl(var(--accent));
          border-radius: 8px;
          font-size: 10.5px; font-weight: 600; color: hsl(var(--primary));
          box-shadow: 0 2px 8px rgba(0,0,0,.15);
          pointer-events: none;
        }
        .mv-hs[data-active="true"] .mv-annot {
          background: hsl(var(--accent)); color: hsl(var(--accent-foreground));
        }
      `}</style>

      {!isSvt ? (
        <div className="p-6">
          <div className="rounded-xl border bg-card p-10 text-center">
            <div className="text-4xl mb-2">🚧</div>
            <p className="text-sm text-muted-foreground">
              {lang === "fr" ? "Programme bientôt disponible." : "Program coming soon."}
            </p>
          </div>
        </div>
      ) : (
        <div
          className="lab-body grid gap-3 lg:gap-[18px] p-3 lg:p-[18px]"
          style={{ minHeight: "calc(100vh - 44px)" }}
        >
          {showLeft && !focusMode && <LeftColumn chapter={chapter} onSelect={selectChapter} onTranscript={highlightFromTranscript} />}

          <CenterColumn
            chapter={chapter}
            active={active}
            viewMode={viewMode}
            setViewMode={setViewMode}
            crossSection={crossSection}
            setCrossSection={setCrossSection}
            explode={explode}
            setExplode={setExplode}
            showLabels={showLabels}
            setShowLabels={setShowLabels}

            showGrid={showGrid}
            setShowGrid={setShowGrid}
            focusMode={focusMode}
            setFocusMode={setFocusMode}
            showBottom={showBottom}
            setShowBottom={setShowBottom}
            showDyk={showDyk}
            setShowDyk={setShowDyk}
            onHotspot={selectHotspot}
            onReset={resetAll}
            stageRef={stageRef}
            autoRotate={autoRotate}
            exposure={viewExposure}
            onRotate={handleRotate}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onScreenshot={handleScreenshot}
            onExport={handleExport}
            onOpenCompare={() => setCompareOpen(true)}
            onOpenMicro={(m) => setMicroView(m)}
            quiz3d={quiz3d}
            onStartQuiz3d={() => startQuiz3d()}
            onStartSpeedrun3d={() => startQuiz3d({ speedrun: true })}
            onExitQuiz3d={exitQuiz3d}
            onNextQuiz3d={nextQuiz3d}
            tour={tour}
            onStartTour={startTour}
            onStopTour={stopTour}
            onPauseTour={pauseTour}
            onResumeTour={resumeTour}
            onNextTour={nextTourStep}
            onPrevTour={prevTourStep}
          />



          {showRight && !focusMode && (
            <RightColumn
              chapter={chapter}
              active={active}

              favorite={favorite}
              setFavorite={setFavorite}
            />
          )}
        </div>
      )}
      <style>{`
        @media (min-width: 1024px) {
          .lab-body { grid-template-columns: ${focusMode ? "minmax(0,1fr)" : gridCols}; height: calc(100vh - 44px); min-height: 0; }
          .lab-body > * { min-height: 0; }
        }
        @media (max-width: 1023px) {
          .lab-body { grid-template-columns: 1fr; }
        }
      `}</style>

      <QuizDialog open={quizOpen} onOpenChange={setQuizOpen} chapter={chapter} />
      <ChallengeDialog open={challengeOpen} onOpenChange={setChallengeOpen} chapter={chapter} />
      <CompareDialog open={compareOpen} onOpenChange={setCompareOpen} chapter={chapter} />
      <MicroDialog view={microView} onClose={() => setMicroView(null)} />

    </LaboShell>
  );
};

/* ═══════════════════ LEFT ═══════════════════ */
const LeftColumn = ({
  chapter, onSelect, onTranscript,
}: { chapter: LabChapter; onSelect: (c: LabChapter) => void; onTranscript?: (text: string) => void }) => (
  <div className="grid grid-rows-[minmax(0,1fr)_auto] gap-[18px] min-h-0">
    <div className="rounded-[16px] border bg-card shadow-sm flex flex-col min-h-0 overflow-hidden">
      <div className="px-3 pt-3 pb-2 border-b">
        <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase">
          Chapitres · SVT
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-1.5">
        {LAB_CHAPTERS.map((c) => {
          const active = c.id === chapter.id;
          const status =
            c.status === "soon"
              ? "Bientôt"
              : active
              ? `En cours · ${c.hotspots.length} structures`
              : `Prêt · ${c.hotspots.length} structures`;
          return (
            <button
              key={c.id}
              onClick={() => onSelect(c)}
              className={`relative w-full text-left px-2 py-1.5 rounded-md flex items-center gap-2 transition-colors mb-0.5 ${
                active
                  ? "bg-gradient-to-r from-primary/10 to-transparent"
                  : "hover:bg-muted"
              } ${c.status === "soon" ? "opacity-60" : ""}`}
            >
              {active && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-accent" />
              )}
              <span className="h-[38px] w-[38px] rounded-md bg-secondary flex items-center justify-center text-xl shrink-0 overflow-hidden">
                {c.img ? (
                  <img src={c.img} alt="" width={38} height={38} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  c.emoji
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-primary truncate leading-tight">
                  {c.name}
                </span>
                <span className="block text-[11.5px] italic text-muted-foreground truncate">
                  {status}
                </span>
              </span>
              {active && <span className="text-accent text-sm">★</span>}
            </button>
          );
        })}
      </div>
    </div>

    <ZiaAssistantCard chapter={chapter} onTranscript={onTranscript} />
  </div>
);

/* ─────────── ZIA assistant + Text-to-Speech ─────────── */
const stripHtml = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

const ZiaAssistantCard = ({ chapter, onTranscript }: { chapter: LabChapter; onTranscript?: (text: string) => void }) => {
  const [input, setInput] = useState("");
  const [answer, setAnswer] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const recogRef = useRef<any>(null);

  useEffect(() => {
    setAnswer("");
    setInput("");
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setSpeaking(false);
    try { recogRef.current?.stop?.(); } catch {}
    setListening(false);
  }, [chapter.id]);

  const toggleListen = () => {
    const SR: any =
      (typeof window !== "undefined" && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));
    if (!SR) {
      toast("Reconnaissance vocale non supportée sur ce navigateur");
      return;
    }
    if (listening) {
      try { recogRef.current?.stop?.(); } catch {}
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = "fr-FR";
    rec.interimResults = true;
    rec.continuous = false;
    let finalTxt = "";
    rec.onresult = (e: any) => {
      let interim = "";
      let newlyFinal = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) { finalTxt += t; newlyFinal += t; }
        else interim += t;
      }
      setInput((finalTxt + interim).trim());
      if (newlyFinal.trim()) onTranscript?.(newlyFinal);
    };
    rec.onerror = () => { setListening(false); toast.error("Erreur micro"); };
    rec.onend = () => setListening(false);
    recogRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };


  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast("Synthèse vocale non supportée sur ce navigateur");
      return;
    }
    window.speechSynthesis.cancel();
    if (!text.trim()) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "fr-FR";
    u.rate = 1;
    u.pitch = 1;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    const voices = window.speechSynthesis.getVoices();
    const fr = voices.find((v) => v.lang?.toLowerCase().startsWith("fr"));
    if (fr) u.voice = fr;
    utterRef.current = u;
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const toggleSpeak = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = answer
      ? answer
      : `${chapter.name}. ${stripHtml(chapter.notes || chapter.ai || "")} ${stripHtml(chapter.dyk || "")}`;
    speak(text);
  };

  const ask = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setLoading(true);
    setAnswer("");
    try {
      const { data, error } = await supabase.functions.invoke("zia-lab-chat", {
        body: {
          question: q,
          chapterName: chapter.name,
          chapterNotes: stripHtml(chapter.notes || chapter.ai || ""),
          lang: "fr",
        },
      });
      if (error) throw error;
      const a = (data as any)?.answer ?? "";
      if (!a) throw new Error("Réponse vide");
      setAnswer(a);
      setInput("");
    } catch (e: any) {
      toast.error(e?.message || "ZIA n'a pas pu répondre");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="rounded-[16px] border p-3"
      style={{
        borderColor: "#CFE2F6",
        background: "linear-gradient(180deg, #FFFFFF 0%, #EEF5FD 100%)",
      }}
    >
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[10px] font-display font-bold tracking-widest uppercase" style={{ color: "#2A66B2" }}>
          Assistant IA
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleSpeak}
            title={speaking ? "Arrêter la lecture" : "Écouter l'explication"}
            className="h-6 w-6 rounded flex items-center justify-center hover:bg-white/70"
            style={{ color: "#2A66B2" }}
          >
            {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <span
            className="text-[9px] font-bold px-1.5 py-0.5 rounded"
            style={{ background: "#2A66B2", color: "#fff" }}
          >
            ZIA
          </span>
        </div>
      </div>
      <p
        className="text-[11.5px] leading-snug text-foreground/80 mb-2 max-h-[110px] overflow-y-auto"
        dangerouslySetInnerHTML={{ __html: answer || chapter.ai || "Sélectionne un chapitre pour commencer." }}
      />
      <div className="flex items-center gap-1.5">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={listening ? "Parle maintenant…" : `Pose une question sur ${chapter.name.toLowerCase()}…`}
          onKeyDown={(e) => e.key === "Enter" && ask()}
          disabled={loading}
          className="flex-1 min-w-0 h-8 px-2 text-[11px] rounded-md border bg-white outline-none focus:ring-2 focus:ring-[#2A66B2]/30 disabled:opacity-60"
          style={{ borderColor: "#CFE2F6" }}
        />
        <button
          onClick={toggleListen}
          disabled={loading}
          title={listening ? "Arrêter la dictée" : "Dicter la question"}
          className={`h-8 w-8 shrink-0 rounded-md flex items-center justify-center border transition-colors ${
            listening ? "bg-red-500 text-white border-red-500 animate-pulse" : "bg-white text-[#2A66B2] hover:bg-[#EEF5FD]"
          }`}
          style={!listening ? { borderColor: "#CFE2F6" } : undefined}
        >
          {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
        </button>
        <button
          onClick={ask}
          disabled={loading || !input.trim()}
          className="h-8 w-8 shrink-0 rounded-md flex items-center justify-center text-white disabled:opacity-50"
          style={{ background: "#2A66B2" }}
          title="Envoyer"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
};


/* ═══════════════════ CENTER ═══════════════════ */

// Map 2D hotspot (x%, y%) → 3D position estimate for model-viewer.
// Assumes model is roughly centered at origin. Coordinates in meters, best-effort.
const hotspotToWorld = (x: number, y: number) => {
  const wx = ((x - 50) / 50) * 0.55;   // horizontal
  const wy = ((50 - y) / 50) * 0.75;   // vertical (flip)
  const wz = 0.35;                     // pushed forward toward camera
  return `${wx.toFixed(3)} ${wy.toFixed(3)} ${wz.toFixed(3)}`;
};

type Quiz3DState = {
  active: boolean;
  queue: string[];
  total: number;
  index: number;
  targetId: string | null;
  score: number;
  feedback: null | { ok: boolean; correctId: string; pickedId: string };
  done: boolean;
  speedrun: boolean;
  startedAt: number | null;
  elapsedMs: number;
};

type TourStateProp = { active: boolean; index: number; paused: boolean };

const CenterColumn = ({
  chapter, active, viewMode, setViewMode, crossSection, setCrossSection, explode, setExplode,
  showLabels, setShowLabels, showGrid, setShowGrid, focusMode, setFocusMode,
  showBottom, setShowBottom, showDyk, setShowDyk, onHotspot, onReset,
  stageRef, autoRotate, exposure, onRotate, onZoomIn, onZoomOut, onScreenshot,
  onExport, onOpenCompare, onOpenMicro,
  quiz3d, onStartQuiz3d, onStartSpeedrun3d, onExitQuiz3d, onNextQuiz3d,
  tour, onStartTour, onStopTour, onPauseTour, onResumeTour, onNextTour, onPrevTour,
}: {
  chapter: LabChapter;
  active?: LabHotspot;
  viewMode: "model" | "layers" | "info";
  setViewMode: (v: "model" | "layers" | "info") => void;
  crossSection: boolean;
  setCrossSection: (v: boolean) => void;
  explode: number;
  setExplode: (v: number) => void;

  showLabels: boolean;
  setShowLabels: (v: boolean) => void;
  showGrid: boolean;
  setShowGrid: (v: boolean) => void;
  focusMode: boolean;
  setFocusMode: (v: boolean) => void;
  showBottom: boolean;
  setShowBottom: (v: boolean) => void;
  showDyk: boolean;
  setShowDyk: (v: boolean) => void;
  onHotspot: (id: string) => void;
  onReset: () => void;
  stageRef: React.RefObject<Stage3DHandle>;
  autoRotate: boolean;
  exposure: number;
  onRotate: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onScreenshot: () => void;
  onExport: () => void;
  onOpenCompare: () => void;
  onOpenMicro: (m: { cap: string; img?: string; c1: string; c2: string }) => void;
  quiz3d: Quiz3DState;
  onStartQuiz3d: () => void;
  onStartSpeedrun3d: () => void;
  onExitQuiz3d: () => void;
  onNextQuiz3d: () => void;
  tour: TourStateProp;
  onStartTour: () => void;
  onStopTour: () => void;
  onPauseTour: () => void;
  onResumeTour: () => void;
  onNextTour: () => void;
  onPrevTour: () => void;
}) => {
  const quizTargetLabel = quiz3d.targetId
    ? chapter.hotspots.find((h) => h.id === quiz3d.targetId)?.label
    : null;
  return (

  <div className={`grid gap-3 lg:gap-[18px] min-h-0 min-w-0 ${focusMode || !showBottom ? "grid-rows-[minmax(0,1fr)]" : "grid-rows-[minmax(320px,1fr)_auto] lg:grid-rows-[minmax(0,1fr)_170px]"}`}>
    {/* SCENE CARD */}
    <div className="rounded-[18px] border bg-card shadow-sm flex flex-col overflow-hidden min-h-0">
      <div className="px-4 pt-3 pb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-[19px] font-bold text-primary truncate leading-tight">
            {chapter.sceneName}
          </div>
          <div className="text-[12px] italic text-muted-foreground truncate">
            {chapter.sceneSub}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="inline-flex rounded-lg border bg-background p-0.5 gap-0.5">
            {[
              { k: "model" as const, Icon: Box, label: "Modèle" },
              { k: "layers" as const, Icon: Layers, label: "Couches" },
              { k: "info" as const, Icon: Info, label: "Info" },
            ].map(({ k, Icon, label }) => (
              <button
                key={k}
                onClick={() => setViewMode(k)}
                title={label}
                className={`p-1.5 rounded-md transition-all ${
                  viewMode === k
                    ? "bg-background ring-1 ring-accent text-primary"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5" title="Rend le modèle semi-transparent pour voir les structures internes">
            <span className="text-[11px] text-muted-foreground">Voir l'intérieur</span>
            <Switch checked={crossSection} onCheckedChange={setCrossSection} />
          </div>
          <div
            className="flex items-center gap-2 pl-2 border-l"
            title="Éclate les parties du modèle — glisse à droite pour les faire voler, à gauche pour les recoller"
          >
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Zap className="h-3 w-3 text-accent" />
              Éclater
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(explode * 100)}
              onChange={(e) => setExplode(Number(e.target.value) / 100)}
              className="w-20 h-1 accent-accent cursor-pointer"
            />
            {explode > 0 && (
              <button
                onClick={() => setExplode(0)}
                className="text-[10px] text-accent hover:underline"
                title="Recoller"
              >
                Recoller
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Stage */}
      <div
        className={`flex-1 mx-3 mb-3 relative rounded-[14px] overflow-hidden ${showGrid ? "lab-grid-bg" : ""} min-h-0`}
        style={{
          background:
            chapter.id === "globule-rouge"
              ? "radial-gradient(ellipse 90% 70% at 50% 40%, #FDF0F0 0%, #F7DADA 55%, #EAC7C9 100%)"
              : "radial-gradient(ellipse 90% 70% at 50% 35%, #FBF5E4 0%, #F1EAD6 55%, #DCE3E8 100%)",
        }}
      >
        <div
          className="absolute inset-x-0 bottom-0 h-1/3 pointer-events-none"
          style={{
            background:
              chapter.id === "globule-rouge"
                ? "radial-gradient(ellipse 60% 100% at 50% 100%, rgba(150,80,90,0.16) 0%, rgba(150,80,90,0) 70%)"
                : "radial-gradient(ellipse 60% 100% at 50% 100%, rgba(90,110,130,0.18) 0%, rgba(90,110,130,0) 70%)",
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow:
              chapter.id === "globule-rouge"
                ? "inset 0 0 80px rgba(160,90,95,0.08)"
                : "inset 0 0 80px rgba(120,110,80,0.08)",
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          {chapter.glb ? (
            <div className="w-full h-full">
              <Stage3D
                ref={stageRef}
                src={chapter.glb}
                alt={chapter.sceneName}
                autoRotate={autoRotate}
                exposure={exposure}
              >
                {chapter.hotspots.map((h) => {
                  const isActive = h.id === active?.id;
                  const isQuizTarget = quiz3d.active && quiz3d.feedback?.correctId === h.id;
                  const isQuizWrong = quiz3d.active && quiz3d.feedback && !quiz3d.feedback.ok && quiz3d.feedback.pickedId === h.id;
                  // Pendant le défi : on masque les étiquettes (spoiler) mais les
                  // points restent visibles et cliquables. Un feedback colore
                  // le bon (vert) et le mauvais (rouge).
                  const dotColor = isQuizTarget
                    ? "#16a34a"
                    : isQuizWrong
                    ? "#dc2626"
                    : isActive
                    ? "hsl(var(--accent))"
                    : h.dot;
                  return (
                    <button
                      key={h.id}
                      slot={`hotspot-${h.id}`}
                      data-position={h.pos3d ?? hotspotToWorld(h.x, h.y)}
                      data-normal="0 0 1"
                      data-visibility-attribute="visible"
                      {...(h.pos3d ? { "data-pos3d": h.pos3d } : { "data-nx": (h.x / 100).toString(), "data-ny": (h.y / 100).toString() })}
                      data-active={isActive ? "true" : "false"}
                      data-hidden={!quiz3d.active && !showLabels ? "true" : "false"}
                      data-quiz={quiz3d.active ? "true" : "false"}
                      className="mv-hs"
                      onClick={(e) => { e.stopPropagation(); onHotspot(h.id); }}
                      title={quiz3d.active ? "?" : h.label}
                    >
                      <span className="mv-dot" style={{ background: dotColor }} />
                      <span className="mv-leader" />
                      <span className="mv-annot">{h.label}</span>
                    </button>
                  );
                })}

              </Stage3D>
            </div>
          ) : (
            <>
              <OrganPlaceholder emoji={chapter.emoji} />
              {/* 2D hotspots with leader arrow — only for placeholder */}
              {chapter.hotspots.map((h) => {
                const isActive = h.id === active?.id;
                const flipX = h.x > 55;
                return (
                  <button
                    key={h.id}
                    onClick={() => onHotspot(h.id)}
                    style={{ left: `${h.x}%`, top: `${h.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 group transition-opacity ${
                      showLabels ? "opacity-100" : "opacity-0 pointer-events-none"
                    }`}
                  >
                    <span
                      className={`block rounded-full border-[2.5px] border-white transition-transform group-hover:scale-[1.18] ${
                        isActive ? "lab-hs-halo" : ""
                      }`}
                      style={{
                        width: isActive ? 22 : 16,
                        height: isActive ? 22 : 16,
                        background: isActive ? "hsl(var(--accent))" : h.dot,
                      }}
                    />
                    {/* Leader line + label */}
                    <span
                      className={`absolute top-1/2 h-[1.5px] bg-accent pointer-events-none ${
                        flipX ? "right-[10px] origin-right" : "left-[10px] origin-left"
                      }`}
                      style={{
                        width: 40,
                        transform: `rotate(${flipX ? 25 : -25}deg) translateY(-1px)`,
                      }}
                    />
                    <span
                      className={`absolute top-1/2 whitespace-nowrap px-2 py-0.5 rounded-md text-[10px] font-semibold border shadow-sm ${
                        isActive
                          ? "bg-accent text-accent-foreground border-accent"
                          : "bg-white/95 text-primary border-accent/60"
                      } ${flipX ? "right-[46px] -translate-y-[24px]" : "left-[46px] -translate-y-[24px]"}`}
                    >
                      {h.label}
                    </span>
                  </button>
                );
              })}
            </>
          )}
        </div>

        {/* Mode badge */}
        <div className="absolute top-3 left-3 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/80 backdrop-blur border">
          {viewMode === "model" ? "Modèle illustré" : viewMode === "layers" ? "Vue en couches" : "Mode info"}
        </div>

        {/* Visite guidée — panneau de contrôle */}
        {tour.active && (() => {
          const currentHs = chapter.hotspots[tour.index];
          const progress = ((tour.index + 1) / chapter.hotspots.length) * 100;
          return (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(92%,520px)]">
              <div className="rounded-2xl border-2 border-primary bg-white/95 backdrop-blur shadow-lg p-2.5 sm:p-3 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Headphones className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="text-[10px] font-display font-bold tracking-widest uppercase text-primary">
                      Visite guidée · {tour.index + 1}/{chapter.hotspots.length}
                    </span>
                  </div>
                  <button
                    onClick={onStopTour}
                    title="Quitter la visite"
                    className="h-5 w-5 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <p className="text-[13px] font-semibold text-primary leading-tight truncate">
                  {currentHs?.label}
                </p>
                {currentHs?.desc && (
                  <p className="text-[11px] text-foreground/70 leading-snug line-clamp-2 mt-0.5">
                    {currentHs.desc}
                  </p>
                )}
                <div className="mt-2 h-1 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-center gap-1.5">
                  <button
                    onClick={onPrevTour}
                    disabled={tour.index === 0}
                    className="h-7 w-7 rounded-full border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-primary"
                    title="Précédent"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={tour.paused ? onResumeTour : onPauseTour}
                    className="h-8 w-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center shadow"
                    title={tour.paused ? "Reprendre" : "Pause"}
                  >
                    {tour.paused ? <Play className="h-4 w-4 ml-0.5" /> : <Pause className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={onNextTour}
                    disabled={tour.index >= chapter.hotspots.length - 1}
                    className="h-7 w-7 rounded-full border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-primary"
                    title="Suivant"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Quiz 3D — HUD overlay */}
        {quiz3d.active && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-[min(92%,460px)]">
            <div className="rounded-2xl border-2 border-accent bg-white/95 backdrop-blur shadow-lg p-2.5 sm:p-3 animate-in fade-in slide-in-from-top-2">
              {quiz3d.done ? (
                <div className="text-center">
                  <div className="text-3xl mb-1">
                    {quiz3d.score === quiz3d.total ? "🏆" : quiz3d.score >= quiz3d.total / 2 ? "👏" : "💪"}
                  </div>
                  <div className="font-display font-bold text-primary text-[15px]">
                    {quiz3d.speedrun ? "Speedrun terminé" : "Défi terminé"} — {quiz3d.score}/{quiz3d.total}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    +{quiz3d.score * 5} XP{quiz3d.speedrun && quiz3d.elapsedMs > 0 ? ` · ⏱️ ${(quiz3d.elapsedMs / 1000).toFixed(1)}s` : ""} · progression enregistrée
                  </p>
                  <div className="flex items-center justify-center gap-1.5 mt-2">
                    <Button size="sm" onClick={quiz3d.speedrun ? onStartSpeedrun3d : onStartQuiz3d} className="h-7 text-[11px]">
                      <Trophy className="h-3 w-3 mr-1" /> Rejouer
                    </Button>
                    <Button size="sm" variant="outline" onClick={onExitQuiz3d} className="h-7 text-[11px]">
                      Fermer
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {quiz3d.speedrun ? <Zap className="h-3.5 w-3.5 text-orange-500 shrink-0" /> : <Target className="h-3.5 w-3.5 text-accent shrink-0" />}
                      <span className={`text-[10px] font-display font-bold tracking-widest uppercase ${quiz3d.speedrun ? "text-orange-500" : "text-accent"}`}>
                        {quiz3d.speedrun ? "Speedrun" : "Défi 3D"} · {quiz3d.index + 1}/{quiz3d.total}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {quiz3d.speedrun && quiz3d.startedAt && (
                        <span className="text-[11px] font-bold text-orange-600 tabular-nums">
                          ⏱️ {((Date.now() - quiz3d.startedAt) / 1000).toFixed(1)}s
                        </span>
                      )}
                      <span className="text-[11px] font-bold text-primary">
                        Score : {quiz3d.score}
                      </span>
                      <button
                        onClick={onExitQuiz3d}
                        title="Quitter le défi"
                        className="h-5 w-5 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  {quiz3d.feedback ? (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-1.5">
                        {quiz3d.feedback.ok ? (
                          <>
                            <Check className="h-4 w-4 text-green-600 shrink-0" />
                            <span className="text-[12px] font-semibold text-green-700 truncate">
                              Bravo ! C'était bien {quizTargetLabel}.
                            </span>
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4 text-red-600 shrink-0" />
                            <span className="text-[12px] font-semibold text-red-700 truncate">
                              Raté — la bonne réponse : {quizTargetLabel}.
                            </span>
                          </>
                        )}
                      </div>
                      <Button size="sm" onClick={onNextQuiz3d} className="h-7 text-[11px]">
                        Suivant →
                      </Button>
                    </div>
                  ) : (
                    <p className="text-[13px] font-medium text-primary leading-snug">
                      Clique sur <span className="text-accent font-bold">{quizTargetLabel}</span> sur le modèle 3D.
                    </p>
                  )}
                  {/* Barre de progression */}
                  <div className="mt-1.5 h-1 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-accent transition-all"
                      style={{ width: `${((quiz3d.index + (quiz3d.feedback ? 1 : 0)) / quiz3d.total) * 100}%` }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}



        {/* Le saviez-vous — auto-hide, dismissible */}
        {chapter.note && showDyk && (
          <div
            className="absolute bottom-3 left-3 max-w-[260px] px-3 py-2 pr-6 rounded-2xl bg-cream/95 border-2 shadow-sm animate-in fade-in slide-in-from-bottom-2"
            style={{ borderColor: "hsl(var(--accent) / 0.5)" }}
          >
            <button
              onClick={() => setShowDyk(false)}
              className="absolute top-1 right-1 h-4 w-4 rounded-full text-accent hover:bg-accent/10 flex items-center justify-center text-[11px] leading-none"
              title="Fermer"
            >×</button>
            <div className="text-[9px] font-display font-bold tracking-widest text-accent uppercase mb-0.5">
              Le saviez-vous
            </div>
            <div className="text-[11px] italic leading-snug text-foreground/85">{chapter.note}</div>
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="px-3 pb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-0.5">
          {[
            { Icon: RotateCcw, label: autoRotate ? "Stop rotation" : "Rotation", action: onRotate },
            { Icon: ZoomIn, label: "Zoom +", action: onZoomIn },
            { Icon: ZoomOut, label: "Zoom −", action: onZoomOut },
            {
              Icon: showLabels ? EyeOff : Eye,
              label: showLabels ? "Masquer étiquettes" : "Afficher étiquettes",
              action: () => setShowLabels(!showLabels),
            },
            {
              Icon: Grid3x3,
              label: showGrid ? "Masquer la grille" : "Afficher la grille",
              action: () => setShowGrid(!showGrid),
            },
            {
              Icon: focusMode ? Minimize2 : Maximize2,
              label: focusMode ? "Quitter le focus" : "Mode focus (plus d'espace)",
              action: () => setFocusMode(!focusMode),
            },
            {
              Icon: showBottom ? EyeOff : Eye,
              label: showBottom ? "Masquer les fiches" : "Afficher les fiches",
              action: () => setShowBottom(!showBottom),
            },
            { Icon: RefreshCw, label: "Réinitialiser", action: onReset },
            {
              Icon: MapPin,
              label: "Recaler les étiquettes",
              action: () => {
                stageRef.current?.recalibrateHotspots();
                toast.success("Étiquettes recalées sur la surface du modèle");
              },
            },
          ].map(({ Icon, label, action }) => (
            <button
              key={label}
              onClick={action}
              className="h-7 px-2 gap-1 text-[11px] inline-flex items-center rounded-md hover:bg-muted text-muted-foreground hover:text-primary"
              title={label}
            >
              <Icon className="h-3 w-3" /> <span className="hidden xl:inline">{label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={tour.active ? onStopTour : onStartTour}
            className={`h-7 px-2.5 text-[11px] inline-flex items-center gap-1 rounded-md font-semibold transition-colors ${
              tour.active
                ? "bg-red-500 text-white hover:bg-red-600"
                : "bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20"
            }`}
            title={tour.active ? "Arrêter la visite" : "Visite guidée vocale : ZIA t'explique chaque structure"}
          >
            <Headphones className="h-3 w-3" /> {tour.active ? "Stop visite" : "Visite guidée"}
          </button>
          <button
            onClick={quiz3d.active ? onExitQuiz3d : onStartQuiz3d}
            className={`h-7 px-2.5 text-[11px] inline-flex items-center gap-1 rounded-md font-semibold transition-colors ${
              quiz3d.active
                ? "bg-red-500 text-white hover:bg-red-600"
                : "bg-gradient-to-r from-accent to-accent/80 text-accent-foreground hover:opacity-90 shadow-sm"
            }`}
            title={quiz3d.active ? "Quitter le défi 3D" : "Lancer un défi : clique sur la bonne structure"}
          >
            <Target className="h-3 w-3" /> {quiz3d.active ? "Quitter défi" : "Défi 3D"}
          </button>
          {!quiz3d.active && (
            <button
              onClick={onStartSpeedrun3d}
              className="h-7 px-2.5 text-[11px] inline-flex items-center gap-1 rounded-md font-semibold bg-gradient-to-r from-yellow-500 to-orange-500 text-white hover:opacity-90 shadow-sm"
              title="Speedrun : trouve TOUTES les structures le plus vite possible"
            >
              <Zap className="h-3 w-3" /> Speedrun
            </button>
          )}

          <button
            onClick={onScreenshot}
            className="h-7 px-2.5 text-[11px] inline-flex items-center gap-1 rounded-md border hover:bg-muted"
          >
            <Camera className="h-3 w-3" /> Capture
          </button>
          <button
            onClick={onExport}
            className="h-7 px-2.5 text-[11px] inline-flex items-center gap-1 rounded-md bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
            title="Exporter la fiche d'étude (JSON)"
          >
            <Download className="h-3 w-3" /> Exporter
          </button>

        </div>

      </div>

    </div>

    {/* BOTTOM ROW */}
    {showBottom && !focusMode && (
      <div className="grid gap-3 lg:gap-[18px] min-h-0 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.15fr_1.15fr_1fr]">
        {/* Structures */}
      <div className="rounded-[16px] border bg-card shadow-sm p-3 flex flex-col min-h-0">
        <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2">
          Structures
        </div>
        <div className="flex flex-wrap gap-1.5 overflow-auto">
          {chapter.hotspots.map((h) => {
            const isActive = h.id === active?.id;
            return (
              <button
                key={h.id}
                onClick={() => onHotspot(h.id)}
                className={`px-2 py-1 rounded-full text-[11px] border inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background hover:bg-muted"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ background: h.dot }}
                />
                {h.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Micro */}
      <div className="rounded-[16px] border bg-card shadow-sm p-3 flex flex-col min-h-0">
        <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
          <Microscope className="h-3 w-3" /> Vue microscopique ×400
        </div>
        <div className="grid grid-cols-2 grid-rows-2 gap-1.5 flex-1">
          {chapter.micro.slice(0, 4).map((m, i) =>
            "add" in m ? (
              <button
                key={i}
                onClick={() => toast.info("Envoie une image microscopique depuis le Studio (bientôt)")}
                className="rounded-md border-2 border-dashed border-border/70 flex items-center justify-center text-muted-foreground hover:bg-muted text-[10px]"
                title="Ajouter une vue"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                key={i}
                onClick={() => onOpenMicro(m)}
                className="rounded-md relative overflow-hidden border group hover:ring-2 hover:ring-accent transition-all"
                style={m.img ? undefined : { background: `radial-gradient(circle at 35% 35%, ${m.c1}, ${m.c2})` }}
                title={`Agrandir · ${m.cap}`}
              >
                {m.img && (
                  <img
                    src={m.img}
                    alt={m.cap}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform"
                  />
                )}
                <span className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/70 to-transparent" />
                <span className="absolute bottom-1 left-1.5 text-[9px] text-white drop-shadow font-semibold">
                  {m.cap}
                </span>
              </button>
            )
          )}

        </div>
      </div>

      {/* Comparer */}
      <div className="rounded-[16px] border bg-card shadow-sm p-3 flex flex-col min-h-0">
        <div className="text-[10px] font-display font-bold tracking-widest text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
          <GitCompare className="h-3 w-3" /> Comparer
        </div>
        <div className="relative flex-1 flex items-stretch gap-1.5">
          <div className="flex-1 rounded-md bg-gradient-to-br from-secondary to-cream border flex items-end p-1.5 text-[9px] font-semibold text-primary/80">
            {chapter.compare[0]}
          </div>
          <div className="flex-1 rounded-md bg-gradient-to-br from-secondary to-cream border flex items-end p-1.5 text-[9px] font-semibold text-primary/80" style={{ filter: "saturate(1.4) hue-rotate(-15deg)" }}>
            {chapter.compare[1]}
          </div>
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-accent text-accent-foreground text-[9px] font-bold flex items-center justify-center border-2 border-white shadow">
            VS
          </span>
        </div>
        <button
          onClick={onOpenCompare}
          className="mt-1.5 h-6 rounded-md text-[10px] hover:bg-muted text-primary font-semibold"
        >
          Ouvrir la comparaison

        </button>
      </div>
    </div>
    )}
  </div>
  );
};


/* ═══════════════════ RIGHT ═══════════════════ */
const RightColumn = ({
  chapter, active, favorite, setFavorite,
}: {
  chapter: LabChapter;
  active?: LabHotspot;
  favorite: boolean;
  setFavorite: (v: boolean) => void;
}) => (
  <div className="grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[18px] min-h-0">
    {/* Détails */}
    <div className="rounded-[16px] border bg-card shadow-sm p-3">
      <div className="flex items-start justify-between mb-2">
        <div className="text-[10px] font-display font-bold tracking-widest text-accent uppercase">
          Détails de la structure
        </div>
        <button onClick={() => setFavorite(!favorite)} title="Favori" className="text-muted-foreground hover:text-pink-500 transition-colors">
          <Heart className={`h-4 w-4 ${favorite ? "fill-pink-500 text-pink-500" : ""}`} />
        </button>
      </div>
      {active && (
        <>
          <div className="flex gap-2.5 items-start">
            <div
              className="h-[58px] w-[58px] rounded-lg border shrink-0"
              style={{
                background: `radial-gradient(circle at 45% 45%, ${active.dot}, ${active.dot}55)`,
              }}
            >
              <div className="h-full w-full rounded-lg flex items-center justify-center text-2xl">
                {chapter.emoji}
              </div>
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-[21px] font-bold text-primary leading-tight">
                {active.name}
              </h3>
              <p className="text-[11px] italic text-accent">{active.sub}</p>
            </div>
          </div>
          <p className="mt-2 text-[11.5px] leading-snug text-foreground/85">
            {active.desc}
          </p>
          <div className="mt-2.5 space-y-1">
            {active.rows.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-2 text-[11px]">
                <span className="text-muted-foreground">{k}</span>
                <span className="flex-1 border-b border-dotted border-border/70 mx-1" />
                <span className="font-semibold text-foreground/90">{v}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>

    {/* Notes péda */}
    <div className="rounded-[16px] border bg-card shadow-sm p-3 flex flex-col min-h-0">
      <div className="text-[10px] font-display font-bold tracking-widest text-accent uppercase mb-2">
        Notes pédagogiques
      </div>
      <div
        className="text-[11.5px] leading-relaxed text-foreground/85"
        dangerouslySetInnerHTML={{ __html: chapter.notes }}
      />
      <div className="my-3 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
      <div className="text-[9px] font-display font-bold tracking-widest text-accent uppercase mb-1">
        Le saviez-vous
      </div>
      <p className="text-[11.5px] italic text-accent/90 leading-snug flex items-start gap-1.5">
        <Sparkles className="h-3 w-3 shrink-0 mt-0.5" /> {chapter.dyk}
      </p>
    </div>

    {/* Où on le trouve */}
    <div className="rounded-[16px] border bg-card shadow-sm p-3">
      <div className="text-[10px] font-display font-bold tracking-widest text-accent uppercase mb-2 flex items-center gap-1.5">
        <MapPin className="h-3 w-3" /> Où on le trouve
      </div>
      <div className="flex items-center gap-3">
        <div className="relative w-[64px] shrink-0">
          <svg viewBox="0 0 40 96" width="64" height="96" fill="hsl(var(--primary) / 0.18)">
            <ellipse cx="20" cy="9" rx="7" ry="8" />
            <path d="M12 18 h16 v22 q0 6 -4 6 h-8 q-4 0 -4 -6 z" />
            <path d="M13 46 h14 l-2 34 h-4 l-1 -22 h-0 l-1 22 h-4 z" />
            <path d="M11 20 l-4 22 h4 z M29 20 l4 22 h-4 z" />
          </svg>
          <span
            className="absolute left-1/2 -translate-x-1/2 h-3 w-3 rounded-full bg-accent border-2 border-white shadow"
            style={{ top: `${chapter.wherePin}%` }}
          />
        </div>
        <svg width="40" height="24" className="text-accent">
          <line x1="0" y1="12" x2="34" y2="12" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
          <polygon points="34,7 40,12 34,17" fill="currentColor" />
        </svg>

        <div
          className="h-[96px] w-[96px] rounded-full border-[3px] border-accent shadow-gold flex items-center justify-center text-4xl"
          style={{
            background: active
              ? `radial-gradient(circle at 45% 45%, ${active.dot}, ${active.dot}22)`
              : "hsl(var(--secondary))",
          }}
        >
          {chapter.emoji}
        </div>
      </div>
    </div>
  </div>
);

const OrganPlaceholder = ({ emoji }: { emoji: string }) => (
  <div className="flex flex-col items-center gap-3">
    <div className="text-[120px] leading-none drop-shadow-sm">{emoji}</div>
    <div className="text-[10px] text-muted-foreground italic">Modèle 2D — clique sur les points dorés</div>
  </div>
);

/* ═══════════════════ QUIZ DIALOG ═══════════════════ */
const QuizDialog = ({
  open, onOpenChange, chapter,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  chapter: LabChapter;
}) => {
  // Accept either a single quiz object ({ q, choices | options, answer, explain })
  // or an array of them. Normalize to an array with `options`.
  const raw = (chapter as any).quiz as
    | { q: string; choices?: string[]; options?: string[]; answer: number; explain?: string }
    | { q: string; choices?: string[]; options?: string[]; answer: number; explain?: string }[]
    | undefined;
  const quiz = raw
    ? (Array.isArray(raw) ? raw : [raw]).map((item) => ({
        q: item.q,
        options: item.options ?? item.choices ?? [],
        answer: item.answer,
        explain: item.explain,
      }))
    : [];
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const reset = () => { setIdx(0); setPicked(null); setScore(0); setDone(false); };

  if (quiz.length === 0) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quiz express — {chapter.name}</DialogTitle>
            <DialogDescription>Bientôt disponible pour ce chapitre.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  const q = quiz[idx];
  const isCorrect = picked !== null && picked === q.answer;

  const submit = () => {
    if (picked === null) return;
    if (isCorrect) setScore((s) => s + 1);
  };
  const next = () => {
    if (idx + 1 >= quiz.length) { setDone(true); return; }
    setIdx(idx + 1); setPicked(null);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-accent" />
            Quiz express — {chapter.name}
          </DialogTitle>
          <DialogDescription className="text-[11px]">
            Question {Math.min(idx + 1, quiz.length)} / {quiz.length}
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <div className="py-4 text-center">
            <div className="text-4xl mb-2">{score === quiz.length ? "🏆" : score >= quiz.length / 2 ? "👏" : "💪"}</div>
            <div className="font-display text-lg font-bold text-primary">
              {score} / {quiz.length}
            </div>
            <p className="text-[12px] text-muted-foreground mt-1">
              +{score * 5} XP · continue à explorer le labo !
            </p>
            <Button className="mt-4" onClick={() => { reset(); }}>Rejouer</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[13px] font-medium text-primary">{q.q}</p>
            <div className="grid gap-1.5">
              {q.options.map((opt, i) => {
                const showState = picked !== null;
                const isPicked = picked === i;
                const isRight = i === q.answer;
                return (
                  <button
                    key={i}
                    disabled={picked !== null}
                    onClick={() => setPicked(i)}
                    className={`text-left text-[12px] px-3 py-2 rounded-lg border transition-all flex items-center gap-2 ${
                      showState && isRight
                        ? "border-green-500 bg-green-50 text-green-800"
                        : showState && isPicked
                        ? "border-red-400 bg-red-50 text-red-800"
                        : isPicked
                        ? "border-accent bg-accent/10"
                        : "border-border hover:border-accent/60 hover:bg-muted"
                    }`}
                  >
                    {showState && isRight && <Check className="h-3.5 w-3.5 text-green-600" />}
                    {showState && isPicked && !isRight && <X className="h-3.5 w-3.5 text-red-600" />}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
            {picked !== null && q.explain && (
              <p className="text-[11px] italic text-muted-foreground border-l-2 border-accent pl-2">
                {q.explain}
              </p>
            )}
          </div>
        )}

        {!done && (
          <DialogFooter>
            {picked === null ? (
              <Button disabled variant="secondary">Choisis une réponse</Button>
            ) : (
              <Button onClick={() => { submit(); next(); }}>
                {idx + 1 >= quiz.length ? "Terminer" : "Suivante"}
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};

/* ═══════════════════ CHALLENGE (LIVE SIMULATED MATCH) ═══════════════════ */
const FRIENDS = [
  { name: "Aïcha N.", xp: 1240, avatar: "👩🏾", skill: 0.75 },
  { name: "Moustapha F.", xp: 1180, avatar: "🧑🏾", skill: 0.7 },
  { name: "Fatou D.", xp: 990, avatar: "👧🏾", skill: 0.6 },
  { name: "Ibrahima S.", xp: 870, avatar: "🧑🏽", skill: 0.55 },
];

const ChallengeDialog = ({
  open, onOpenChange, chapter,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  chapter: LabChapter;
}) => {
  type Phase = "pick" | "waiting" | "playing" | "done";
  const [phase, setPhase] = useState<Phase>("pick");
  const [opponent, setOpponent] = useState<typeof FRIENDS[number] | null>(null);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [me, setMe] = useState(0);
  const [them, setThem] = useState(0);
  const [oppAnswered, setOppAnswered] = useState<null | boolean>(null);
  const timerRef = useRef<number | null>(null);

  const quiz = chapter.quiz
    ? [chapter.quiz, chapter.quiz, chapter.quiz].slice(0, 3) // reuse if only one, mock 3 rounds
    : [];

  const reset = () => {
    setPhase("pick"); setOpponent(null); setIdx(0); setPicked(null);
    setMe(0); setThem(0); setOppAnswered(null);
    if (timerRef.current) window.clearTimeout(timerRef.current);
  };

  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);

  const startMatch = (op: typeof FRIENDS[number]) => {
    setOpponent(op);
    setPhase("waiting");
    timerRef.current = window.setTimeout(() => {
      toast.success(`${op.name} a accepté le défi !`);
      setPhase("playing");
    }, 1400);
  };

  const answer = (i: number) => {
    if (picked !== null || !opponent) return;
    setPicked(i);
    const q = quiz[idx];
    if (i === q.answer) setMe((s) => s + 10);
    // Opponent answers with random delay 500-1600ms
    const delay = 500 + Math.random() * 1100;
    timerRef.current = window.setTimeout(() => {
      const correct = Math.random() < opponent.skill;
      setOppAnswered(correct);
      if (correct) setThem((s) => s + 10);
    }, delay);
  };

  const next = () => {
    if (idx + 1 >= quiz.length) { setPhase("done"); return; }
    setIdx(idx + 1); setPicked(null); setOppAnswered(null);
  };

  const close = (v: boolean) => { onOpenChange(v); if (!v) reset(); };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Swords className="h-4 w-4 text-primary" /> Défi éclair — {chapter.name}
          </DialogTitle>
          <DialogDescription className="text-[11px]">
            {phase === "pick" && "Choisis ton adversaire pour un match en 3 questions."}
            {phase === "waiting" && `En attente de ${opponent?.name}…`}
            {phase === "playing" && `Round ${idx + 1} / ${quiz.length}`}
            {phase === "done" && "Match terminé"}
          </DialogDescription>
        </DialogHeader>

        {phase === "pick" && (
          <div className="grid gap-1.5">
            {FRIENDS.map((f) => (
              <button
                key={f.name}
                onClick={() => startMatch(f)}
                className="flex items-center justify-between px-3 py-2 rounded-lg border border-border hover:border-accent hover:bg-accent/5 text-[12px] transition-all"
              >
                <span className="flex items-center gap-2">
                  <span className="text-lg">{f.avatar}</span>
                  <span className="font-medium text-primary">{f.name}</span>
                </span>
                <span className="text-[10px] text-muted-foreground">{f.xp} XP · en ligne 🟢</span>
              </button>
            ))}
          </div>
        )}

        {phase === "waiting" && (
          <div className="py-8 flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-accent" />
            <div className="text-[12px] text-muted-foreground">
              Envoi du défi à <span className="font-semibold text-primary">{opponent?.name}</span>…
            </div>
          </div>
        )}

        {phase === "playing" && quiz[idx] && opponent && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5">
                <span className="h-6 w-6 rounded-full bg-accent/20 flex items-center justify-center">🎓</span>
                <span className="font-semibold text-primary">Toi</span>
                <span className="ml-1 px-1.5 py-0.5 rounded bg-accent text-accent-foreground font-bold">{me}</span>
              </span>
              <span className="text-muted-foreground">VS</span>
              <span className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-primary text-primary-foreground font-bold">{them}</span>
                <span className="font-semibold text-primary">{opponent.name}</span>
                <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">{opponent.avatar}</span>
              </span>
            </div>

            {oppAnswered === null && picked !== null && (
              <div className="text-[10px] italic text-muted-foreground flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin" /> {opponent.name} réfléchit…
              </div>
            )}
            {oppAnswered !== null && (
              <div className="text-[10px] text-muted-foreground">
                {opponent.name} : {oppAnswered ? "✅ correct" : "❌ raté"}
              </div>
            )}

            <p className="text-[13px] font-medium text-primary">{quiz[idx].q}</p>
            <div className="grid gap-1.5">
              {quiz[idx].choices.map((opt, i) => {
                const show = picked !== null;
                const isPicked = picked === i;
                const isRight = i === quiz[idx].answer;
                return (
                  <button
                    key={i}
                    disabled={picked !== null}
                    onClick={() => answer(i)}
                    className={`text-left text-[12px] px-3 py-2 rounded-lg border transition-all flex items-center gap-2 ${
                      show && isRight ? "border-green-500 bg-green-50 text-green-800"
                      : show && isPicked ? "border-red-400 bg-red-50 text-red-800"
                      : "border-border hover:border-accent/60 hover:bg-muted"
                    }`}
                  >
                    {show && isRight && <Check className="h-3.5 w-3.5 text-green-600" />}
                    {show && isPicked && !isRight && <X className="h-3.5 w-3.5 text-red-600" />}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {picked !== null && oppAnswered !== null && (
              <Button className="w-full" onClick={next}>
                {idx + 1 >= quiz.length ? "Voir le résultat" : "Round suivant"}
              </Button>
            )}
          </div>
        )}

        {phase === "done" && opponent && (
          <div className="py-4 text-center space-y-2">
            <div className="text-4xl">{me > them ? "🏆" : me === them ? "🤝" : "💪"}</div>
            <div className="font-display text-lg font-bold text-primary">
              {me > them ? "Victoire !" : me === them ? "Égalité" : "Défaite"}
            </div>
            <div className="text-[12px] text-muted-foreground">
              Toi <span className="font-bold text-primary">{me}</span> — <span className="font-bold text-primary">{them}</span> {opponent.name}
            </div>
            <div className="text-[11px] text-accent">+{me > them ? 30 : me === them ? 15 : 5} XP</div>
            <div className="flex gap-2 justify-center pt-2">
              <Button variant="outline" onClick={reset}>Rejouer</Button>
              <Button onClick={() => close(false)}>Fermer</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

/* ═══════════════════ COMPARE DIALOG ═══════════════════ */
const CompareDialog = ({
  open, onOpenChange, chapter,
}: { open: boolean; onOpenChange: (v: boolean) => void; chapter: LabChapter }) => {
  const details = chapter.compareDetails;
  return (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-accent" /> Comparaison — {chapter.name}
        </DialogTitle>
        <DialogDescription className="text-[11px]">
          {details?.intro ?? "Deux états comparés côte à côte."}
        </DialogDescription>
      </DialogHeader>

      {details ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {details.states.map((s, i) => (
              <div
                key={i}
                className="rounded-xl border p-3 bg-secondary/30"
                style={s.tint ? { borderColor: s.tint + "80" } : undefined}
              >
                <div
                  className="text-[10px] uppercase tracking-widest font-bold mb-1.5"
                  style={{ color: s.tint ?? "hsl(var(--accent))" }}
                >
                  État {i + 1}
                </div>
                <div
                  className="aspect-video rounded-lg border bg-gradient-to-br from-secondary to-cream flex items-center justify-center text-6xl mb-2 overflow-hidden"
                  style={s.tint ? { background: `linear-gradient(135deg, ${s.tint}22, ${s.tint}55)` } : undefined}
                >
                  {s.img ? (
                    <img src={s.img} alt={s.label} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span>{s.emoji ?? chapter.emoji}</span>
                  )}
                </div>
                <div className="text-[14px] font-semibold text-primary mb-2">{s.label}</div>
                <ul className="space-y-1">
                  {s.bullets.map((b, k) => (
                    <li key={k} className="text-[11.5px] text-muted-foreground flex items-start gap-1.5">
                      <span
                        className="mt-1 h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ background: s.tint ?? "hsl(var(--accent))" }}
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="rounded-xl border overflow-hidden mt-2">
            <div className="text-[10px] uppercase tracking-widest text-accent font-bold px-3 py-2 bg-secondary/50 border-b">
              Différences clés
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="bg-muted/40">
                    <th className="text-left px-3 py-1.5 font-semibold text-primary w-1/4">Critère</th>
                    <th className="text-left px-3 py-1.5 font-semibold text-primary">
                      {details.states[0]?.label}
                    </th>
                    <th className="text-left px-3 py-1.5 font-semibold text-primary">
                      {details.states[1]?.label}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {details.diffs.map(([attr, a, b], i) => (
                    <tr key={i} className="border-t">
                      <td className="px-3 py-1.5 font-medium text-primary/80">{attr}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">{a}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {chapter.compare.map((label, i) => (
            <div key={i} className="rounded-xl border p-3 bg-secondary/30">
              <div className="text-[10px] uppercase tracking-widest text-accent font-bold mb-1.5">
                État {i + 1}
              </div>
              <div className="aspect-square rounded-lg border bg-gradient-to-br from-secondary to-cream flex items-center justify-center text-6xl mb-2 overflow-hidden">
                {chapter.img ? (
                  <img
                    src={chapter.img}
                    alt={label}
                    loading="lazy"
                    className="h-full w-full object-cover"
                    style={i === 1 ? { filter: "saturate(1.4) hue-rotate(-15deg)" } : undefined}
                  />
                ) : (
                  <span>{chapter.emoji}</span>
                )}
              </div>
              <div className="text-[13px] font-semibold text-primary">{label}</div>
            </div>
          ))}
        </div>
      )}
    </DialogContent>
  </Dialog>
  );
};


/* ═══════════════════ MICRO DIALOG ═══════════════════ */
const MicroDialog = ({
  view, onClose,
}: { view: { cap: string; img?: string; c1: string; c2: string } | null; onClose: () => void }) => (
  <Dialog open={!!view} onOpenChange={(v) => !v && onClose()}>
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Microscope className="h-4 w-4 text-accent" /> {view?.cap}
        </DialogTitle>
        <DialogDescription className="text-[11px]">
          Vue microscopique · zoom ×400
        </DialogDescription>
      </DialogHeader>
      {view && (
        <div
          className="aspect-square rounded-xl border overflow-hidden relative"
          style={view.img ? undefined : { background: `radial-gradient(circle at 35% 35%, ${view.c1}, ${view.c2})` }}
        >
          {view.img && (
            <img src={view.img} alt={view.cap} loading="lazy" className="h-full w-full object-cover" />
          )}
          <div className="absolute bottom-2 left-2 text-[10px] px-2 py-0.5 rounded bg-black/60 text-white font-semibold">
            ×400
          </div>
        </div>
      )}
    </DialogContent>
  </Dialog>
);


export default LabSandbox;
