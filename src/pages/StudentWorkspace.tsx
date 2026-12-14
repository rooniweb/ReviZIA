import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import LaboShell from "@/features/immersive/LaboShell";
import MarkdownView from "@/features/workspace/MarkdownView";
import { NoteBody } from "@/features/workspace/StudioViewers";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { TERMINALE_SUBJECTS, getSubjectEmoji, getSubjectLabel } from "@/constants/subjects";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { useIsMobile } from "@/hooks/use-mobile";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  FileText, Upload, Send, Sparkles, ListChecks, Map, HelpCircle, StickyNote, Loader2,
  Plus, Trash2, BookOpen, MessageSquare, PanelLeftClose, PanelLeftOpen, PanelRightClose,
  PanelRightOpen, Mic, Square, Globe, Image as ImageIcon, Presentation, Layers, Brain,
  BookMarked, FileStack, Clock, Podcast, Copy, Volume2, Wand2, ChevronDown, Link2, Check, FileType2,
  Droplet, Droplets,

} from "lucide-react";

type DocRow = { id: string; title: string; file_type: string; created_at: string; subject: string | null };
type Note = { id: string; title: string; content: string; kind: string; created_at: string; subject: string | null };
type Citation = { index: number; id: string; title: string; kind: "doc" | "web"; url: string | null };
type Msg = { role: "user" | "assistant"; content: string; citations?: Citation[]; image?: string };
type Thread = {
  id: string; title: string; subject: string | null;
  messages: Msg[]; source_doc_ids: string[]; updated_at: string;
};

const SUBJECT_ALL = "__all__";

type DocGroupKey = "pdf" | "image" | "doc" | "text" | "audio" | "other";

const DOC_GROUPS: Record<DocGroupKey, { fr: string; en: string; icon: any; tile: string }> = {
  pdf: { fr: "PDF", en: "PDF", icon: FileType2, tile: "bg-destructive/10 text-destructive" },
  image: { fr: "Images", en: "Images", icon: ImageIcon, tile: "bg-accent/20 text-accent-foreground" },
  doc: { fr: "Documents", en: "Documents", icon: FileText, tile: "bg-primary/10 text-primary" },
  text: { fr: "Textes & notes", en: "Text & notes", icon: StickyNote, tile: "bg-muted text-muted-foreground" },
  audio: { fr: "Audio", en: "Audio", icon: Podcast, tile: "bg-secondary text-secondary-foreground" },
  other: { fr: "Autres", en: "Other", icon: FileStack, tile: "bg-muted text-muted-foreground" },
};

const GROUP_ORDER: DocGroupKey[] = ["pdf", "doc", "image", "text", "audio", "other"];

const docGroupOf = (ft: string): DocGroupKey => {
  const f = (ft || "").toLowerCase();
  if (f.includes("pdf")) return "pdf";
  if (["image", "img", "png", "jpg", "jpeg", "webp"].some((x) => f.includes(x))) return "image";
  if (["doc", "docx", "odt", "ppt", "pptx"].some((x) => f.includes(x))) return "doc";
  if (["txt", "md", "text"].some((x) => f.includes(x))) return "text";
  if (["audio", "mp3", "wav", "m4a"].some((x) => f.includes(x))) return "audio";
  return "other";
};


type ToolKey =
  | "summary" | "faq" | "plan" | "mindmap" | "slides" | "flashcards"
  | "quiz" | "glossary" | "briefing" | "timeline" | "report" | "podcast";

const StudentWorkspace = () => {
  const { user, profile } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const { threadId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSubject = searchParams.get("subject");
  const t = (fr: string, en: string) => (lang === "fr" ? fr : en);

  const [subject, setSubject] = useState<string>(
    urlSubject && TERMINALE_SUBJECTS.some((s) => s.id === urlSubject) ? urlSubject : SUBJECT_ALL,
  );
  useEffect(() => {
    if (urlSubject && TERMINALE_SUBJECTS.some((s) => s.id === urlSubject)) setSubject(urlSubject);
  }, [urlSubject]);
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState<Note[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [tool, setTool] = useState<ToolKey | "image" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [useWeb, setUseWeb] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [openNote, setOpenNote] = useState<Note | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const [transparentChat, setTransparentChat] = useState<boolean>(
    () => localStorage.getItem("ws-transparent-chat") === "1",
  );
  useEffect(() => {
    localStorage.setItem("ws-transparent-chat", transparentChat ? "1" : "0");
  }, [transparentChat]);


  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    const [d, n, c] = await Promise.all([
      supabase.from("documents").select("id,title,file_type,created_at,subject").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("workspace_notes").select("id,title,content,kind,created_at,subject").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("workspace_conversations").select("id,title,subject,messages,source_doc_ids,updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }),
    ]);
    setDocs((d.data as DocRow[]) ?? []);
    setNotes((n.data as Note[]) ?? []);
    setThreads(((c.data as any[]) ?? []).map((r) => ({ ...r, messages: (r.messages as Msg[]) ?? [] })));
  }, [user]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!threadId) { setMessages([]); return; }
    const th = threads.find((x) => x.id === threadId);
    if (th) {
      setMessages(th.messages);
      if (th.subject) setSubject(th.subject);
      setSelected(new Set(th.source_doc_ids));
    }
  }, [threadId, threads]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => { inputRef.current?.focus(); }, [threadId]);

  const firstName = (profile?.display_name || user?.email?.split("@")[0] || "").split(" ")[0];
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    const who = firstName ? ` ${firstName}` : "";
    if (lang === "fr") {
      if (h < 5) return `Encore debout${who} ? La nuit porte conseil 🌙`;
      if (h < 8) return `Debout de bonne heure${who} ! 🌅`;
      if (h < 12) return `Bonjour${who} ! Prêt à réviser ?`;
      if (h < 18) return `Bon après-midi${who} ! On avance ?`;
      if (h < 23) return `Bonsoir${who} ! Une dernière révision ?`;
      return `Couche-tard${who} ? Allons-y en douceur 🌙`;
    }
    if (h < 5) return `Still up${who}? Let's take it easy 🌙`;
    if (h < 8) return `Up early${who}! 🌅`;
    if (h < 12) return `Good morning${who}! Ready to study?`;
    if (h < 18) return `Good afternoon${who}! Let's keep going`;
    if (h < 23) return `Good evening${who}! One last review?`;
    return `Night owl${who}? Let's go gently 🌙`;
  }, [firstName, lang]);


  const activeSubject = subject === SUBJECT_ALL ? null : subject;
  const filteredDocs = useMemo(
    () => (activeSubject ? docs.filter((d) => d.subject === activeSubject) : docs), [docs, activeSubject]);
  const filteredNotes = useMemo(
    () => (activeSubject ? notes.filter((n) => n.subject === activeSubject) : notes), [notes, activeSubject]);
  const groupedNotes = useMemo(() => {
    const m: Record<string, Note[]> = {};
    filteredNotes.forEach((n) => {
      const k = n.kind || "note";
      (m[k] ||= []).push(n);
    });
    return Object.entries(m);
  }, [filteredNotes]);
  const filteredThreads = useMemo(
    () => (activeSubject ? threads.filter((c) => c.subject === activeSubject) : threads), [threads, activeSubject]);

  const groupedDocs = useMemo(() => {
    const acc: Partial<Record<DocGroupKey, DocRow[]>> = {};
    for (const d of filteredDocs) {
      const k = docGroupOf(d.file_type);
      (acc[k] ||= []).push(d);
    }
    return GROUP_ORDER.filter((k) => acc[k]?.length).map((k) => [k, acc[k]!] as [DocGroupKey, DocRow[]]);
  }, [filteredDocs]);
  /** Titre court façon ChatGPT : coupe au mot et ajoute "…" */
  const shortTitle = (s: string, max = 22) => {
    const txt = (s ?? "").trim();
    if (txt.length <= max) return txt;
    const cut = txt.slice(0, max);
    const sp = cut.lastIndexOf(" ");
    return (sp > max * 0.5 ? cut.slice(0, sp) : cut) + "…";
  };



  const toggle = (id: string) => setSelected((prev) => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const sourceIds = useMemo(() => Array.from(selected), [selected]);

  const ensureThread = async (firstUserMsg: string): Promise<string> => {
    if (threadId) return threadId;
    const { data, error } = await supabase.from("workspace_conversations").insert({
      user_id: user!.id,
      title: firstUserMsg.slice(0, 60),
      subject: activeSubject,
      source_doc_ids: sourceIds,
      messages: [] as any,
    }).select("id").single();
    if (error) throw error;
    navigate(`/student/workspace/${data!.id}`, { replace: true });
    return data!.id;
  };

  const persistThread = async (id: string, msgs: Msg[]) => {
    const { error } = await supabase.from("workspace_conversations").update({
      messages: msgs as any,
      source_doc_ids: sourceIds,
      subject: activeSubject,
      updated_at: new Date().toISOString(),
    }).eq("id", id);
    if (error) toast.error(error.message);
  };

  const callWorkspace = async (mode: string, msgs: Msg[]) => {
    const { data: sess } = await supabase.auth.getSession();
    const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/workspace-chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token}` },
      body: JSON.stringify({
        messages: msgs.map(({ role, content }) => ({ role, content })),
        sourceDocIds: sourceIds,
        mode, lang, subject: activeSubject, useWeb,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || "Erreur");
    return data as { answer: string; citations: Citation[]; autoSelected: boolean };
  };

  const send = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || sending) return;
    setInput("");
    const nextMsgs: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(nextMsgs);
    setSending(true);
    try {
      const id = await ensureThread(text);
      const { answer, citations } = await callWorkspace("chat", nextMsgs);
      const finalMsgs: Msg[] = [...nextMsgs, { role: "assistant", content: answer, citations }];
      setMessages(finalMsgs);
      await persistThread(id, finalMsgs);
      await load();
    } catch (e: any) {
      toast.error(e.message);
      setMessages((m) => [...m, { role: "assistant", content: `⚠️ ${e.message}` }]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const newThread = () => { setMessages([]); navigate("/student/workspace"); };

  const deleteThread = async (id: string) => {
    await supabase.from("workspace_conversations").delete().eq("id", id);
    if (id === threadId) newThread();
    setThreads((ts) => ts.filter((x) => x.id !== id));
  };

  const TOOLS: { k: ToolKey; icon: any; label: string; desc: string }[] = [
    { k: "summary", icon: FileText, label: t("Résumé structuré", "Structured summary"), desc: t("Titres + points clés", "Headings + key points") },
    { k: "briefing", icon: FileStack, label: t("Document de synthèse", "Briefing doc"), desc: t("Contexte, idées, citations", "Context, ideas, quotes") },
    { k: "faq", icon: HelpCircle, label: "FAQ", desc: t("8-12 questions/réponses", "8-12 Q&A") },
    { k: "plan", icon: ListChecks, label: t("Plan d'étude 7j", "7-day plan"), desc: t("Objectifs + mini-quiz", "Goals + quizzes") },
    { k: "mindmap", icon: Map, label: t("Carte mentale", "Mind map"), desc: t("Arborescence concept", "Concept tree") },
    { k: "slides", icon: Presentation, label: t("Présentation", "Slide deck"), desc: t("8-12 diapositives", "8-12 slides") },
    { k: "flashcards", icon: Layers, label: "Flashcards", desc: t("15 cartes recto/verso", "15 cards") },
    { k: "quiz", icon: Brain, label: t("Quiz interactif", "Interactive quiz"), desc: t("10 QCM notés", "10 graded MCQs") },
    { k: "glossary", icon: BookMarked, label: t("Glossaire", "Glossary"), desc: t("Termes clés", "Key terms") },
    { k: "timeline", icon: Clock, label: t("Chronologie", "Timeline"), desc: t("Étapes clés", "Key steps") },
    { k: "report", icon: BookOpen, label: t("Rapport détaillé", "Detailed report"), desc: t("Sections + tableaux", "Sections + tables") },
    { k: "podcast", icon: Podcast, label: t("Script de podcast", "Podcast script"), desc: t("Dialogue 2 voix", "2-voice dialogue") },
  ];

  const runTool = async (mode: ToolKey) => {
    setTool(mode);
    try {
      const { answer } = await callWorkspace(mode, [{ role: "user", content: t("Génère selon la tâche.", "Generate per the task.") }]);
      const label = TOOLS.find((x) => x.k === mode)!.label;
      const { error } = await supabase.from("workspace_notes").insert({
        user_id: user!.id,
        title: `${label} · ${new Date().toLocaleDateString()}`,
        content: answer,
        kind: mode,
        subject: activeSubject,
        source_doc_ids: sourceIds,
      });
      if (error) throw error;
      toast.success(t("Ajouté aux notes", "Added to notes"));
      await load();
      await supabase.rpc("record_learning_session", {
        _kind: `workspace_${mode}`, _subject: activeSubject, _topic: null,
        _score: null, _duration_seconds: 0, _payload: { sources: sourceIds.length } as any,
      });
    } catch (e: any) {
      toast.error(e.message);
    } finally { setTool(null); }
  };

  const buildImagePrompt = () => {
    const typed = input.trim();
    if (typed) return typed;
    const clean = (s: string) => s.replace(/[#*`>|_]/g, " ").replace(/\s+/g, " ").trim();
    const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content;
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")?.content;
    const ctx = [lastUser && clean(lastUser).slice(0, 220), lastAssistant && clean(lastAssistant).slice(0, 500)]
      .filter(Boolean).join(" — ");
    const subjPart = activeSubject ? `${getSubjectLabel(activeSubject, lang)} : ` : "";
    if (!ctx) {
      return subjPart + t("Schéma de synthèse du sujet étudié", "Summary diagram of the topic");
    }
    return t(
      `${subjPart}Schéma pédagogique illustrant ce qui vient d'être expliqué dans la discussion : ${ctx}`,
      `${subjPart}Educational diagram illustrating what was just explained in the conversation: ${ctx}`,
    );
  };

  const generateImage = async () => {
    const prompt = buildImagePrompt();
    setTool("image");

    try {
      const { data: sess } = await supabase.auth.getSession();
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/workspace-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token}` },
        body: JSON.stringify({ prompt, style: "schema" }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.image) throw new Error(data.error || t("Image non générée", "No image generated"));
      setInput("");
      const nextMsgs: Msg[] = [
        ...messages,
        { role: "user", content: `🖼️ ${prompt}` },
        { role: "assistant", content: t("Voici le schéma généré :", "Here is the generated diagram:"), image: data.image },
      ];
      setMessages(nextMsgs);
      const id = await ensureThread(prompt);
      await persistThread(id, nextMsgs);
      await supabase.from("workspace_notes").insert({
        user_id: user!.id, title: `🖼️ ${prompt.slice(0, 50)}`, content: data.image,
        kind: "image", subject: activeSubject, source_doc_ids: sourceIds,
      });
      await load();
    } catch (e: any) {
      toast.error(e.message);
    } finally { setTool(null); }
  };

  // ---- VOICE ----
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        if (blob.size < 2048) { toast.error(t("Enregistrement trop court.", "Recording too short.")); return; }
        setTranscribing(true);
        try {
          const fd = new FormData();
          fd.append("file", blob, "recording.webm");
          const { data: sess } = await supabase.auth.getSession();
          const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/workspace-stt`, {
            method: "POST",
            headers: { Authorization: `Bearer ${sess.session?.access_token}` },
            body: fd,
          });
          const data = await resp.json();
          if (!resp.ok) throw new Error(data.error);
          setInput((v) => (v ? `${v} ${data.text}` : data.text));
          inputRef.current?.focus();
        } catch (e: any) { toast.error(e.message); }
        finally { setTranscribing(false); }
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
    } catch {
      toast.error(t("Micro indisponible.", "Microphone unavailable."));
    }
  };

  const stopRecording = () => { recorderRef.current?.stop(); setRecording(false); };

  const speak = (idx: number, text: string) => {
    if (!("speechSynthesis" in window)) return;
    if (speakingIdx === idx) { window.speechSynthesis.cancel(); setSpeakingIdx(null); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[#*`>|_-]/g, "").slice(0, 4000));
    u.lang = lang === "fr" ? "fr-FR" : "en-US";
    u.onend = () => setSpeakingIdx(null);
    window.speechSynthesis.speak(u);
    setSpeakingIdx(idx);
  };

  const saveAsNote = async (content: string) => {
    await supabase.from("workspace_notes").insert({
      user_id: user!.id, title: `💬 ${content.slice(0, 50)}`, content,
      kind: "chat", subject: activeSubject, source_doc_ids: sourceIds,
    });
    toast.success(t("Enregistré dans les notes", "Saved to notes"));
    await load();
  };

  const upload = async (file: File) => {
    if (!user) return;
    setUploading(true);
    try {
      const path = `${user.id}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("documents").upload(path, file);
      if (upErr) throw upErr;
      const ext = file.name.split(".").pop()?.toLowerCase();
      const file_type = ext === "pdf" ? "pdf" : ext === "docx" ? "docx" : ext === "txt" || ext === "md" ? "txt" : "pdf";
      const { data: inserted, error: insErr } = await supabase.from("documents").insert({
        user_id: user.id, title: file.name, file_path: path, file_size: file.size,
        file_type: file_type as any, subject: activeSubject,
      }).select("id").single();
      if (insErr) throw insErr;
      const { data: sess } = await supabase.auth.getSession();
      fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/extract-text`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token}` },
        body: JSON.stringify({ documentId: inserted.id, filePath: path, fileType: file_type }),
      }).catch(() => {});
      toast.success(t("Source ajoutée. Extraction en cours…", "Source added. Extracting…"));
      await load();
    } catch (e: any) { toast.error(e.message); }
    finally { setUploading(false); }
  };

  const deleteNote = async (id: string) => {
    await supabase.from("workspace_notes").delete().eq("id", id);
    setNotes((n) => n.filter((x) => x.id !== id));
  };

  const isMobile = useIsMobile();
  const [mPane, setMPane] = useState<"sources" | "chat" | "studio">("chat");
  const leftVisible = isMobile ? mPane === "sources" : showLeft;
  const rightVisible = isMobile ? mPane === "studio" : showRight;
  const centerVisible = !isMobile || mPane === "chat";

  const switchSubject = (v: string) => {
    setSubject(v);
    setSelected(new Set());
    if (v === SUBJECT_ALL) {
      setSearchParams({}, { replace: true });
      if (threadId) navigate("/student/workspace");
      return;
    }
    // bascule directement dans l'espace dédié au module
    navigate(`/student/workspace?subject=${v}`, { replace: !threadId });
    setMessages([]);
  };

  const subjectSelector = (
    <div className="flex items-center gap-1">
      <Select value={subject} onValueChange={switchSubject}>
        <SelectTrigger className="h-7 text-xs w-[180px]"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={SUBJECT_ALL}><span className="text-xs">🗂️ {t("Toutes les matières", "All subjects")}</span></SelectItem>
          {TERMINALE_SUBJECTS.map((s) => (
            <SelectItem key={s.id} value={s.id}><span className="text-xs">{s.emoji} {s[lang]}</span></SelectItem>
          ))}
        </SelectContent>
      </Select>
      {subject !== SUBJECT_ALL && (
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-[11px]"
          onClick={() => navigate(`/student/knowledge/${subject}`)}
          title={t("Ouvrir l'univers du module", "Open module universe")}
        >
          {getSubjectEmoji(subject)} {t("Module", "Module")}
        </Button>
      )}
    </div>
  );

  const titleExtra = (
    <>
      <div className="h-5 w-5 rounded bg-primary/10 flex items-center justify-center">
        <MessageSquare className="h-3 w-3 text-primary" />
      </div>
      <span className="font-display text-xs font-semibold text-primary">{t("Espace de travail", "Workspace")}</span>
      <span className="text-muted-foreground/40 text-xs">·</span>
      {subjectSelector}
    </>
  );

  const rightExtra = (
    <>
      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={newThread}>
        <Plus className="h-3.5 w-3.5 mr-1" /> {t("Nouvelle", "New")}
      </Button>
      <Button size="icon" variant="ghost" className="hidden lg:inline-flex h-7 w-7" onClick={() => setShowLeft((s) => !s)} title={t("Panneaux gauche", "Left panels")}>
        {showLeft ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5" />}
      </Button>
      <Button size="icon" variant="ghost" className="hidden lg:inline-flex h-7 w-7" onClick={() => setShowRight((s) => !s)} title="Studio">
        {showRight ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
      </Button>
    </>
  );

  const suggestions = [
    t("Résume les points essentiels", "Summarize the key points"),
    t("Explique-moi ce chapitre simplement", "Explain this chapter simply"),
    t("Donne-moi 5 questions d'examen probables", "Give me 5 likely exam questions"),
    t("Quelles sont les erreurs fréquentes ?", "What are common mistakes?"),
  ];

  return (
    <LaboShell exitTo="/student" role="student" backTo="/student" titleExtra={titleExtra} rightExtra={rightExtra}>
      <TooltipProvider delayDuration={200}>
        <ResizablePanelGroup
          key={isMobile ? `m-${mPane}` : "desktop"}
          direction="horizontal"
          className={isMobile ? "h-[calc(100%-3.5rem)] p-2 gap-0" : "h-full p-2 gap-0"}
        >
          {/* LEFT : threads + sources */}
          {leftVisible && (
            <>
              <ResizablePanel defaultSize={isMobile ? 100 : 22} minSize={isMobile ? 100 : 16} maxSize={isMobile ? 100 : 28} className="lg:pr-2">
                <ResizablePanelGroup direction="vertical">
                  <ResizablePanel defaultSize={40} minSize={15}>
                    <Card className="flex flex-col overflow-hidden h-full">
                      <div className="p-2.5 border-b bg-gradient-to-br from-primary/5 to-transparent flex items-center gap-2">
                        <MessageSquare className="h-3.5 w-3.5 text-primary" />
                        <h2 className="font-display font-semibold text-xs flex-1">{t("Historique", "History")}</h2>
                        <Badge variant="secondary" className="text-[10px]">{filteredThreads.length}</Badge>
                      </div>
                      <ScrollArea className="flex-1 min-h-0">
                        <div className="p-2 space-y-1">
                          {filteredThreads.length === 0 && (
                            <div className="text-[11px] text-muted-foreground p-4 text-center">
                              {t("Aucune conversation.", "No conversation yet.")}
                            </div>
                          )}
                          {filteredThreads.map((th) => (
                            <div key={th.id} className={`group flex items-start gap-1 rounded-md text-xs transition-colors ${
                              th.id === threadId ? "bg-primary/10 border border-primary/30" : "hover:bg-accent border border-transparent"
                            }`}>
                              <button
                                onClick={() => navigate(`/student/workspace/${th.id}`)}
                                title={th.title}
                                className="flex-1 min-w-0 text-left p-2"
                              >
                                <div className="flex items-center gap-1 min-w-0">
                                  {th.subject && <span className="text-[10px] shrink-0">{getSubjectEmoji(th.subject)}</span>}
                                  <span className="block flex-1 min-w-0 truncate font-medium">{shortTitle(th.title)}</span>

                                </div>
                                <div className="text-[10px] text-muted-foreground mt-0.5 truncate">
                                  {new Date(th.updated_at).toLocaleDateString()} · {th.messages.length} msg
                                </div>
                              </button>
                              <button onClick={() => deleteThread(th.id)} className="opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 p-1 rounded m-1">
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </Card>
                  </ResizablePanel>
                  <ResizableHandle withHandle className="my-2" />
                  <ResizablePanel defaultSize={60} minSize={20}>
                    <Card className="flex flex-col overflow-hidden h-full">
                      <div className="p-2.5 border-b flex items-center justify-between bg-gradient-to-br from-primary/5 to-transparent">
                        <div className="flex items-center gap-2 min-w-0">
                          <BookOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                          <h2 className="font-display font-semibold text-xs">{t("Sources", "Sources")}</h2>
                          <Badge variant="secondary" className="text-[10px]">{selected.size}/{filteredDocs.length}</Badge>
                        </div>
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => fileRef.current?.click()} disabled={uploading}>
                          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                        </Button>
                        <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md" className="hidden"
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
                      </div>
                      <div className="px-2.5 py-1.5 border-b bg-muted/30 text-[10px] text-muted-foreground">
                        {selected.size === 0
                          ? t("Mode auto : ZIA cherche dans toute ta base et cite les sources.", "Auto mode: ZIA searches your whole base and cites sources.")
                          : t("Réponses limitées aux sources cochées.", "Answers limited to checked sources.")}
                      </div>
                      <ScrollArea className="flex-1 min-h-0">
                        <div className="p-2 space-y-3">
                          {filteredDocs.length === 0 && (
                            <div className="text-xs text-muted-foreground p-4 text-center">
                              <Upload className="h-6 w-6 mx-auto mb-2 opacity-40" />
                              {activeSubject
                                ? t("Aucun document pour cette matière", "No document for this subject")
                                : t("Ajoute des documents", "Add documents")}
                            </div>
                          )}
                          {groupedDocs.map(([gk, list]) => {
                            const g = DOC_GROUPS[gk];
                            const GIcon = g.icon;
                            return (
                              <div key={gk}>
                                <div className="flex items-center gap-1.5 px-1 pb-1.5">
                                  <GIcon className="h-3 w-3 text-muted-foreground" />
                                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                                    {t(g.fr, g.en)}
                                  </span>
                                  <Badge variant="secondary" className="text-[9px] h-4 px-1.5">{list.length}</Badge>
                                </div>
                                <div className="grid grid-cols-3 gap-1">
                                  {list.map((d) => (
                                    <button
                                      key={d.id}
                                      onClick={() => toggle(d.id)}
                                      title={`${d.title}${d.subject ? ` · ${getSubjectLabel(d.subject, lang)}` : ""}`}
                                      className={`relative text-left rounded-md border p-1 transition-colors ${
                                        selected.has(d.id) ? "border-primary bg-primary/10" : "hover:bg-accent"
                                      }`}
                                    >
                                      <div className={`h-7 rounded flex items-center justify-center mb-0.5 ${g.tile}`}>
                                        <GIcon className="h-3.5 w-3.5 opacity-70" />
                                      </div>
                                      <div className="text-[9px] font-medium leading-tight truncate">{shortTitle(d.title, 14)}</div>
                                      {selected.has(d.id) && (
                                        <span className="absolute top-0.5 right-0.5 h-3 w-3 rounded-full bg-primary flex items-center justify-center">
                                          <Check className="h-2 w-2 text-primary-foreground" />
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>

                              </div>
                            );
                          })}
                        </div>
                      </ScrollArea>

                      <div className="p-2 border-t bg-muted/30 flex gap-2">
                        <Button variant="outline" size="sm" className="flex-1 h-7 text-[11px]" onClick={() => setSelected(new Set(filteredDocs.map((d) => d.id)))}>
                          {t("Tout", "All")}
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1 h-7 text-[11px]" onClick={() => setSelected(new Set())}>
                          {t("Aucune (auto)", "None (auto)")}
                        </Button>
                      </div>
                    </Card>
                  </ResizablePanel>
                </ResizablePanelGroup>
              </ResizablePanel>
              {!isMobile && <ResizableHandle withHandle />}
            </>
          )}

          {/* CENTER : chat */}
          {centerVisible && (
          <ResizablePanel defaultSize={isMobile ? 100 : showRight ? 52 : 76} minSize={isMobile ? 100 : 30} className={!isMobile && showLeft ? "pl-2" : ""}>
            <Card className={`flex flex-col overflow-hidden h-full ${transparentChat ? "bg-transparent border-0 shadow-none" : ""}`}>
              <div className={`p-2.5 border-b flex items-center gap-2 ${transparentChat ? "bg-transparent" : "bg-gradient-to-br from-primary/5 to-transparent"}`}>
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <h2 className="font-display font-semibold text-xs">{t("Chat avec ZIA", "Chat with ZIA")}</h2>
                {activeSubject && (
                  <Badge variant="outline" className="text-[10px]">
                    {getSubjectEmoji(activeSubject)} {getSubjectLabel(activeSubject, lang)}
                  </Badge>
                )}
                {useWeb && <Badge className="text-[10px] gap-1"><Globe className="h-3 w-3" /> Web</Badge>}
                <span className="text-[11px] text-muted-foreground ml-auto">
                  {sourceIds.length > 0 ? `${sourceIds.length} ${t("source(s)", "source(s)")}` : t("Auto (toute la base)", "Auto (whole base)")}
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button size="icon" variant="ghost" className="h-6 w-6"
                      onClick={() => setTransparentChat((v) => !v)}>
                      {transparentChat ? <Droplet className="h-3.5 w-3.5 text-primary" /> : <Droplets className="h-3.5 w-3.5" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {transparentChat ? t("Fond opaque", "Opaque background") : t("Fond transparent", "Transparent background")}
                  </TooltipContent>
                </Tooltip>
              </div>

              <ScrollArea className="flex-1 min-h-0" ref={scrollRef as any}>
                <div className="p-4 space-y-5 max-w-3xl mx-auto w-full">
                  {messages.length === 0 && (
                    <div className="text-center py-10 space-y-4">
                      <div className="h-14 w-14 rounded-full bg-gradient-to-br from-primary to-accent mx-auto flex items-center justify-center">
                        <Sparkles className="h-7 w-7 text-primary-foreground" />
                      </div>
                      <h3 className="font-display font-semibold">
                        {greeting}
                      </h3>

                      <p className="text-sm text-muted-foreground max-w-md mx-auto">
                        {t("Pose une question : ZIA cherche automatiquement dans tes documents (et sur le web si activé) et cite ses sources.",
                          "Ask anything: ZIA searches your documents automatically (and the web if enabled) and cites its sources.")}
                      </p>
                      <div className="flex flex-wrap gap-2 justify-center pt-2">
                        {suggestions.map((s) => (
                          <button key={s} onClick={() => send(s)}
                            className="text-xs px-3 py-1.5 rounded-full border hover:border-primary hover:bg-primary/5 transition-colors">
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {messages.map((m, i) => (
                    <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                      {m.role === "user" ? (
                        <div className="max-w-[85%] rounded-2xl px-4 py-2.5 text-sm bg-primary text-primary-foreground">
                          {m.content}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                              <Sparkles className="h-3 w-3 text-primary-foreground" />
                            </div>
                            <span className="text-[11px] font-semibold text-muted-foreground">ZIA</span>
                          </div>
                          <MarkdownView>{m.content}</MarkdownView>
                          {m.image && <img src={m.image} alt={t("Schéma généré par l'IA", "AI generated diagram")} className="rounded-lg border w-full max-w-lg" />}
                          {!!m.citations?.length && (
                            <div className="pt-2 border-t border-border/60">
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">
                                {t("Sources", "Sources")}
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {m.citations.map((c) => (
                                  c.url ? (
                                    <a key={c.index} href={c.url} target="_blank" rel="noreferrer"
                                      className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-md border bg-card hover:border-primary transition-colors max-w-[240px]">
                                      <Link2 className="h-3 w-3 text-primary shrink-0" />
                                      <span className="font-mono text-[10px] text-primary">[{c.index}]</span>
                                      <span className="truncate">{c.title}</span>
                                    </a>
                                  ) : (
                                    <span key={c.index}
                                      className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-md border bg-card max-w-[240px]">
                                      <FileText className="h-3 w-3 text-primary shrink-0" />
                                      <span className="font-mono text-[10px] text-primary">[{c.index}]</span>
                                      <span className="truncate">{c.title}</span>
                                    </span>
                                  )
                                ))}
                              </div>
                            </div>
                          )}
                          <div className="flex items-center gap-1 pt-1">
                            <Button size="icon" variant="ghost" className="h-6 w-6" title={t("Copier", "Copy")}
                              onClick={() => { navigator.clipboard.writeText(m.content); setCopied(i); setTimeout(() => setCopied(null), 1500); }}>
                              {copied === i ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
                            </Button>
                            <Button size="icon" variant="ghost" className="h-6 w-6" title={t("Écouter", "Read aloud")}
                              onClick={() => speak(i, m.content)}>
                              <Volume2 className={`h-3 w-3 ${speakingIdx === i ? "text-primary animate-pulse" : ""}`} />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-6 w-6" title={t("Enregistrer en note", "Save as note")}
                              onClick={() => saveAsNote(m.content)}>
                              <StickyNote className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {(sending || tool === "image") && (
                    <div className="flex gap-2 items-center text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      {tool === "image" ? t("Génération de l'image…", "Generating image…") : t("ZIA analyse tes sources…", "ZIA is analyzing your sources…")}
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* COMPOSER + full toolbar */}
              <div className={`shrink-0 p-2.5 ${transparentChat ? "bg-transparent" : "bg-card"}`}>
                <div className={`max-w-3xl mx-auto rounded-xl border focus-within:border-primary transition-colors ${transparentChat ? "bg-transparent" : "bg-background"}`}>

                  <Textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                    placeholder={t("Pose ta question… ZIA cite ses sources", "Ask anything… ZIA cites its sources")}
                    rows={1}
                    className="min-h-[44px] max-h-40 resize-none border-0 focus-visible:ring-0 shadow-none bg-transparent"
                  />
                  <div className="flex items-center gap-1 px-2 pb-2 flex-wrap">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => fileRef.current?.click()} disabled={uploading}>
                          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("Ajouter une source", "Add source")}</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button size="icon" variant={recording ? "destructive" : "ghost"} className="h-7 w-7"
                          onClick={recording ? stopRecording : startRecording} disabled={transcribing}>
                          {transcribing ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            : recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{recording ? t("Arrêter la dictée", "Stop dictation") : t("Dicter", "Dictate")}</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button size="sm" variant={useWeb ? "default" : "ghost"} className="h-7 px-2 text-[11px]"
                          onClick={() => setUseWeb((w) => !w)}>
                          <Globe className="h-3.5 w-3.5 mr-1" /> Web
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("Recherche web + citations", "Web search + citations")}</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={generateImage} disabled={tool !== null}>
                          <ImageIcon className="h-3.5 w-3.5 mr-1" /> {t("Image", "Image")}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("Générer un schéma", "Generate a diagram")}</TooltipContent>
                    </Tooltip>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" disabled={tool !== null}>
                          <Wand2 className="h-3.5 w-3.5 mr-1" /> {t("Générer", "Generate")}
                          <ChevronDown className="h-3 w-3 ml-1" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-60 bg-popover z-50">
                        <DropdownMenuLabel className="text-xs">{t("Studio", "Studio")}</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {TOOLS.map(({ k, icon: Icon, label }) => (
                          <DropdownMenuItem key={k} onClick={() => runTool(k)} className="text-xs">
                            <Icon className="h-3.5 w-3.5 mr-2 text-primary" /> {label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <div className="ml-auto flex items-center gap-2">
                      {tool && tool !== "image" && (
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <Loader2 className="h-3 w-3 animate-spin" /> {t("Génération…", "Generating…")}
                        </span>
                      )}
                      <Button onClick={() => send()} disabled={sending || !input.trim()} size="icon" className="h-8 w-8">
                        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </ResizablePanel>
          )}

          {/* RIGHT : studio + notes */}
          {rightVisible && (
            <>
              {!isMobile && <ResizableHandle withHandle />}
              <ResizablePanel defaultSize={isMobile ? 100 : 22} minSize={isMobile ? 100 : 16} maxSize={isMobile ? 100 : 28} className="lg:pl-2">
                <Card className="flex flex-col overflow-hidden h-full">
                  <Tabs defaultValue="studio" className="flex-1 flex flex-col overflow-hidden">
                    <div className="p-2.5 border-b bg-gradient-to-br from-accent/10 to-transparent">
                      <TabsList className="grid grid-cols-2 h-8 w-full">
                        <TabsTrigger value="studio" className="text-xs"><Sparkles className="h-3 w-3 mr-1" /> Studio</TabsTrigger>
                        <TabsTrigger value="notes" className="text-xs"><StickyNote className="h-3 w-3 mr-1" /> {t("Notes", "Notes")} ({filteredNotes.length})</TabsTrigger>
                      </TabsList>
                    </div>

                    <TabsContent value="studio" className="flex-1 m-0 overflow-hidden">
                      <ScrollArea className="h-full">
                        <div className="p-2.5 space-y-1.5">
                          <p className="text-[11px] text-muted-foreground mb-1">
                            {t("Génère depuis tes sources (ou toute ta base si rien n'est coché)", "Generate from your sources (or the whole base)")}
                          </p>
                          {TOOLS.map(({ k, icon: Icon, label, desc }) => (
                            <button key={k} onClick={() => runTool(k)} disabled={tool !== null}
                              className="w-full text-left p-2.5 rounded-lg border hover:border-primary hover:bg-primary/5 transition-all disabled:opacity-50 group">
                              <div className="flex items-center gap-2">
                                <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 shrink-0">
                                  {tool === k ? <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> : <Icon className="h-3.5 w-3.5 text-primary" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-medium truncate">{label}</div>
                                  <div className="text-[10px] text-muted-foreground truncate">{desc}</div>
                                </div>
                              </div>
                            </button>
                          ))}
                          <button onClick={generateImage} disabled={tool !== null}
                            className="w-full text-left p-2.5 rounded-lg border hover:border-accent hover:bg-accent/10 transition-all disabled:opacity-50 group">
                            <div className="flex items-center gap-2">
                              <div className="h-7 w-7 rounded-md bg-accent/20 flex items-center justify-center shrink-0">
                                {tool === "image" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageIcon className="h-3.5 w-3.5 text-accent-foreground" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-medium">{t("Image de synthèse", "Synthetic image")}</div>
                                <div className="text-[10px] text-muted-foreground">{t("Schéma pédagogique IA", "AI teaching diagram")}</div>
                              </div>
                            </div>
                          </button>
                        </div>
                      </ScrollArea>
                    </TabsContent>

                    <TabsContent value="notes" className="flex-1 m-0 overflow-hidden">
                      <ScrollArea className="h-full">
                        <div className="p-2 space-y-2.5">
                          {filteredNotes.length === 0 && (
                            <div className="text-xs text-muted-foreground text-center py-8">
                              <StickyNote className="h-6 w-6 mx-auto mb-2 opacity-40" />
                              {t("Aucune note.", "No notes yet.")}
                            </div>
                          )}
                          {groupedNotes.map(([kind, list]) => (
                            <div key={kind}>
                              <div className="flex items-center gap-1.5 px-0.5 pb-1">
                                <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">{kind}</span>
                                <Badge variant="secondary" className="text-[9px] h-4 px-1.5">{list.length}</Badge>
                              </div>
                              <div className="space-y-1">
                                {list.map((n) => (
                                  <div key={n.id} className="group flex items-center gap-1 rounded-md border px-1.5 py-1 hover:border-primary transition-colors">
                                    <button
                                      className="flex-1 min-w-0 text-left flex items-center gap-1.5"
                                      title={`${n.subject ? `${getSubjectLabel(n.subject, lang)} — ` : ""}${n.title}`}
                                      onClick={() => setOpenNote(n)}
                                    >
                                      <span className="h-5 w-5 shrink-0 rounded bg-muted flex items-center justify-center text-[11px] leading-none">
                                        {n.subject ? getSubjectEmoji(n.subject) : "📝"}
                                      </span>
                                      <span className="block flex-1 min-w-0 truncate text-[11px] font-medium">{shortTitle(n.title, 20)}</span>
                                    </button>
                                    <button
                                      onClick={() => deleteNote(n.id)}
                                      className="shrink-0 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 p-0.5 rounded"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                ))}

                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </TabsContent>
                  </Tabs>
                </Card>
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>

        {isMobile && (
          <nav className="h-13 flex items-stretch gap-1 border-t bg-card px-2 py-1.5">
            {([
              { k: "sources" as const, icon: FileStack, label: t("Sources", "Sources") },
              { k: "chat" as const, icon: MessageSquare, label: t("Chat", "Chat") },
              { k: "studio" as const, icon: Sparkles, label: "Studio" },
            ]).map(({ k, icon: Icon, label }) => (
              <button
                key={k}
                onClick={() => setMPane(k)}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium transition-colors ${
                  mPane === k ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
        )}



        <Dialog open={!!openNote} onOpenChange={(o) => !o && setOpenNote(null)}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base font-display">{openNote?.title}</DialogTitle>
            </DialogHeader>
            {openNote && <NoteBody kind={openNote.kind} content={openNote.content} />}
          </DialogContent>
        </Dialog>
      </TooltipProvider>
    </LaboShell>
  );
};

export default StudentWorkspace;
