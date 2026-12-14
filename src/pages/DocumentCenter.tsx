import DashboardLayout from "@/components/layout/DashboardLayout";
import { Upload, FileText, Image, Mic, Brain, BookOpen, Zap, Headphones, MapPin, MessageSquare, Loader2, X, ChevronLeft, Plus, StickyNote, Volume2, Pause, Play, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";
import ReactMarkdown from "react-markdown";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TERMINALE_SUBJECTS, getSubjectLabel, getSubjectEmoji } from "@/constants/subjects";
import RecommendedResources from "@/components/knowledge/RecommendedResources";
import { recordLearningSession } from "@/lib/learningSession";

// Types
interface Document {
  id: string;
  title: string;
  file_path: string;
  file_type: string;
  file_size: number | null;
  extracted_text: string | null;
  page_count: number | null;
  created_at: string;
  metadata?: { subject?: string | null; topic?: string | null } | null;
}

interface FlashCard {
  front: string;
  back: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface MindMapNode {
  title: string;
  children?: MindMapNode[];
}

interface DialogueLine {
  speaker: "A" | "B";
  text: string;
}

type AIView = "actions" | "summary" | "quiz" | "flashcards" | "mindmap" | "chat" | "notes" | "podcast";

const uploadTypes = [
  { icon: FileText, label: "PDF", accept: ".pdf", fileType: "pdf" },
  { icon: FileText, label: "Text", accept: ".txt", fileType: "text" },
  { icon: FileText, label: "DOCX", accept: ".doc,.docx,.pptx", fileType: "docx" },
  { icon: Image, label: "Image", accept: ".png,.jpg,.jpeg,.webp", fileType: "image" },
  { icon: Mic, label: "Audio", accept: ".mp3,.wav,.m4a", fileType: "audio" },
];

const DocumentCenter = () => {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [uploading, setUploading] = useState(false);
  const [aiView, setAiView] = useState<AIView>("actions");
  const [aiLoading, setAiLoading] = useState(false);
  const [filterSubject, setFilterSubject] = useState<string>("all");
  const [courseNotes, setCourseNotes] = useState<{ id: string; title: string; subject: string | null; created_at: string }[]>([]);

  // AI results state
  const [summary, setSummary] = useState("");
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [flashcards, setFlashcards] = useState<FlashCard[]>([]);
  const [currentCard, setCurrentCard] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [mindmap, setMindmap] = useState<MindMapNode | null>(null);
  const [chatMessages, setChatMessages] = useState<{ role: string; content: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatStartedAtRef = useRef<number | null>(null);
  const chatRecordedRef = useRef(false);

  // Notes state
  const [noteDialog, setNoteDialog] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteSubject, setNoteSubject] = useState("");

  // Podcast state
  const [podcastDialogue, setPodcastDialogue] = useState<DialogueLine[]>([]);
  const [podcastAudioChunks, setPodcastAudioChunks] = useState<string[]>([]);
  const [podcastPlaying, setPodcastPlaying] = useState(false);
  const [podcastCurrentLine, setPodcastCurrentLine] = useState(-1);
  const [podcastProgress, setPodcastProgress] = useState(0);
  const podcastAudioRef = useRef<HTMLAudioElement | null>(null);
  const podcastRecordedRef = useRef(false);
  const podcastPlayedSecondsRef = useRef(0);

  // TTS state
  const [ttsPlayingIdx, setTtsPlayingIdx] = useState<number | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);

  const [seeding, setSeeding] = useState(false);

  // Seed knowledge base on first load
  const seedKnowledgeBase = useCallback(async () => {
    if (!user || seeding) return;
    setSeeding(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/seed-knowledge-base`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );
      if (resp.ok) {
        const result = await resp.json();
        if (result.seeded > 0) {
          toast({
            title: lang === "fr" ? "Base de connaissances initialisée !" : "Knowledge base seeded!",
            description: lang === "fr"
              ? `${result.seeded} fiches de synthèse ajoutées pour tes matières`
              : `${result.seeded} synthesis sheets added for your subjects`,
          });
          // Reload notes
          const { data: notes } = await supabase
            .from("course_notes")
            .select("id, title, subject, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false });
          if (notes) setCourseNotes(notes);
        }
      }
    } catch (e) {
      console.error("Seed error:", e);
    } finally {
      setSeeding(false);
    }
  }, [user, seeding, lang, toast]);

  // Reset chat analytics tracking when switching documents
  useEffect(() => {
    chatStartedAtRef.current = null;
    chatRecordedRef.current = false;
  }, [selectedDoc?.id]);

  // Load documents and notes from Supabase
  useEffect(() => {
    if (!user) return;
    const loadDocs = async () => {
      const [{ data: docs }, { data: notes }] = await Promise.all([
        supabase.from("documents").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("course_notes").select("id, title, subject, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (docs) setDocuments(docs as unknown as Document[]);
      if (notes) {
        setCourseNotes(notes);
        // Auto-seed if no notes exist
        if (notes.length === 0) {
          seedKnowledgeBase();
        }
      }
    };
    loadDocs();
  }, [user]);

  // File upload handler
  const handleFileUpload = useCallback(async (file: File, fileType: string) => {
    if (!user) return;
    setUploading(true);
    try {
      const filePath = `${user.id}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(filePath, file);
      if (uploadError) throw uploadError;

      const formData = new FormData();
      formData.append("file", file);
      formData.append("fileType", fileType);

      const extractResponse = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/extract-text`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: formData,
        }
      );

      let extractedText = "";
      let pageCount = 1;
      if (extractResponse.ok) {
        const result = await extractResponse.json();
        extractedText = (result.text || "").replace(/\u0000/g, "");
        pageCount = result.pageCount || 1;
      }

      const { data: newDoc, error: dbError } = await supabase
        .from("documents")
        .insert({
          user_id: user.id,
          title: file.name,
          file_path: filePath,
          file_type: fileType as any,
          file_size: file.size,
          extracted_text: extractedText,
          page_count: pageCount,
        })
        .select()
        .single();

      if (dbError) throw dbError;

      setDocuments(prev => [newDoc as unknown as Document, ...prev]);
      setSelectedDoc(newDoc as unknown as Document);
      setAiView("actions");

      toast({
        title: lang === "fr" ? "Document ajouté !" : "Document added!",
        description: lang === "fr"
          ? `${file.name} a été analysé avec succès.`
          : `${file.name} was analyzed successfully.`,
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: lang === "fr" ? "Erreur" : "Error",
        description: lang === "fr"
          ? "Échec de l'analyse du document."
          : "Document analysis failed.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  }, [lang, toast, user]);

  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    let fileType = "text";
    if (ext === "pdf") fileType = "pdf";
    else if (["png", "jpg", "jpeg", "webp"].includes(ext || "")) fileType = "image";
    else if (["mp3", "wav", "m4a"].includes(ext || "")) fileType = "audio";
    else if (["doc", "docx", "pptx"].includes(ext || "")) fileType = "docx";
    handleFileUpload(file, fileType);
  }, [handleFileUpload]);

  const handleFileSelect = useCallback((accept: string, fileType: string) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) handleFileUpload(file, fileType);
    };
    input.click();
  }, [handleFileUpload]);

  // Load saved podcast from DB
  const loadSavedPodcast = useCallback(async (documentId: string): Promise<boolean> => {
    if (!user) return false;
    const { data } = await supabase
      .from("ai_generations")
      .select("content")
      .eq("user_id", user.id)
      .eq("document_id", documentId)
      .eq("type", "podcast")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    if (data?.content) {
      const content = data.content as { dialogue?: DialogueLine[]; audioChunks?: string[] };
      if (content.dialogue && content.audioChunks) {
        setPodcastDialogue(content.dialogue);
        setPodcastAudioChunks(content.audioChunks);
        setPodcastPlaying(false);
        setPodcastCurrentLine(-1);
        setPodcastProgress(0);
        podcastRecordedRef.current = false;
        podcastPlayedSecondsRef.current = 0;
        return true;
      }
    }
    return false;
  }, [user]);

  // Save podcast to DB (upsert: delete old then insert)
  const savePodcast = useCallback(async (documentId: string, dialogue: DialogueLine[], audioChunks: string[]) => {
    if (!user) return;
    // Delete existing podcast for this document
    await supabase
      .from("ai_generations")
      .delete()
      .eq("user_id", user.id)
      .eq("document_id", documentId)
      .eq("type", "podcast");
    // Insert new
    await supabase.from("ai_generations").insert({
      user_id: user.id,
      document_id: documentId,
      title: `Podcast — ${selectedDoc?.title || "Document"}`,
      type: "podcast",
      content: { dialogue, audioChunks } as any,
    });
  }, [user, selectedDoc]);

  // Generate podcast (fresh)
  const generatePodcast = useCallback(async () => {
    if (!selectedDoc?.extracted_text || !user) return;
    setAiLoading(true);
    setAiView("podcast");
    setPodcastDialogue([]);
    setPodcastAudioChunks([]);
    setPodcastPlaying(false);
    setPodcastCurrentLine(-1);
    setPodcastProgress(0);
    podcastRecordedRef.current = false;
    podcastPlayedSecondsRef.current = 0;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-podcast`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            text: selectedDoc.extracted_text.slice(0, 10000),
            documentTitle: selectedDoc.title,
            language: lang,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Podcast generation failed" }));
        throw new Error(errorData.error || `Podcast failed: ${response.status}`);
      }

      const result = await response.json();
      const dialogue = result.dialogue || [];
      const audioChunks = result.audioChunks || [];
      setPodcastDialogue(dialogue);
      setPodcastAudioChunks(audioChunks);

      // Save to DB
      await savePodcast(selectedDoc.id, dialogue, audioChunks);
      toast({ title: lang === "fr" ? "Podcast sauvegardé !" : "Podcast saved!" });
    } catch (error) {
      console.error("Podcast error:", error);
      toast({ title: lang === "fr" ? "Erreur IA" : "AI Error", description: String(error), variant: "destructive" });
      setAiView("actions");
    } finally {
      setAiLoading(false);
    }
  }, [selectedDoc, user, lang, toast, savePodcast]);

  // AI action handler
  const handleAIAction = useCallback(async (action: string) => {
    if (!selectedDoc?.extracted_text) {
      toast({
        title: lang === "fr" ? "Texte manquant" : "Missing text",
        description: lang === "fr"
          ? "Aucun texte extrait de ce document."
          : "No text extracted from this document.",
        variant: "destructive",
      });
      return;
    }

    setAiLoading(true);
    setAiView(action as AIView);

    try {
      if (action === "podcast") {
        // Try loading saved podcast first
        const loaded = await loadSavedPodcast(selectedDoc.id);
        if (loaded) {
          setAiLoading(false);
          return;
        }
        // No saved podcast, generate fresh
        setAiLoading(false);
        await generatePodcast();
        return;
      } else if (action === "summary") {
        setSummary("");
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-document`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            },
            body: JSON.stringify({
              action: "summary",
              text: selectedDoc.extracted_text.slice(0, 10000),
              language: lang,
            }),
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: "Summary failed" }));
          throw new Error(errorData.error || `Summary failed: ${response.status}`);
        }

        const data = await response.json();
        setSummary(data.content || "(Pas de résumé)");
        // Analytics: passive consumption — no score, duration not measurable here
        recordLearningSession({
          kind: "summary",
          subject: selectedDoc.metadata?.subject ?? null,
          topic: selectedDoc.metadata?.topic ?? selectedDoc.title,
          score: null,
          durationSeconds: 0,
          payload: { document_id: selectedDoc.id },
        });
      } else {
        // Non-streaming: quiz, flashcards, mindmap
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-document`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            },
            body: JSON.stringify({
              action,
              text: selectedDoc.extracted_text.slice(0, 10000),
              documentTitle: selectedDoc.title,
              language: lang,
            }),
          }
        );

        if (!response.ok) throw new Error(`${action} generation failed`);
        const result = await response.json();

        if (action === "quiz") {
          setQuizQuestions(result.questions || []);
          setQuizAnswers({});
          setQuizSubmitted(false);
        } else if (action === "flashcards") {
          setFlashcards(result.flashcards || []);
          setCurrentCard(0);
          setCardFlipped(false);
          // Analytics: no "connues" tracking yet → score=null
          recordLearningSession({
            kind: "flashcards",
            subject: selectedDoc.metadata?.subject ?? null,
            topic: selectedDoc.metadata?.topic ?? selectedDoc.title,
            score: null,
            durationSeconds: 0,
            payload: { document_id: selectedDoc.id, count: (result.flashcards || []).length },
          });
        } else if (action === "mindmap") {
          setMindmap(result);
        }
      }
    } catch (error) {
      console.error("AI action error:", error);
      toast({
        title: lang === "fr" ? "Erreur IA" : "AI Error",
        description: String(error),
        variant: "destructive",
      });
      setAiView("actions");
    } finally {
      setAiLoading(false);
    }
  }, [selectedDoc, lang, toast, loadSavedPodcast, generatePodcast]);

  // Chat handler
  const handleChat = useCallback(async () => {
    if (!chatInput.trim() || !selectedDoc?.extracted_text) return;
    if (chatStartedAtRef.current === null) chatStartedAtRef.current = Date.now();
    const userMsg = { role: "user", content: chatInput };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const contextMsg = `Document: "${selectedDoc.title}"\n\nContent:\n${selectedDoc.extracted_text.slice(0, 8000)}\n\nUser question: ${chatInput}`;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-document`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            action: "chat",
            text: contextMsg,
            documentTitle: selectedDoc.title,
            language: lang,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Chat failed" }));
        throw new Error(errorData.error || `Chat failed: ${response.status}`);
      }

      const data = await response.json();
      const assistantText = data.content || "(Pas de réponse)";
      setChatMessages(prev => {
        const next = [...prev, { role: "assistant", content: assistantText }];
        // Fire once after a meaningful exchange (≥ 3 assistant replies)
        const assistantCount = next.filter(m => m.role === "assistant").length;
        if (!chatRecordedRef.current && assistantCount >= 3 && selectedDoc) {
          chatRecordedRef.current = true;
          const startedAt = chatStartedAtRef.current ?? Date.now();
          recordLearningSession({
            kind: "chat",
            subject: selectedDoc.metadata?.subject ?? null,
            topic: selectedDoc.metadata?.topic ?? selectedDoc.title,
            score: null,
            durationSeconds: Math.round((Date.now() - startedAt) / 1000),
            payload: { document_id: selectedDoc.id, exchanges: assistantCount },
          });
        }
        return next;
      });
    } catch (error) {
      console.error("Chat error:", error);
      toast({ title: "Error", description: String(error), variant: "destructive" });
    } finally {
      setChatLoading(false);
    }
  }, [chatInput, chatMessages, selectedDoc, lang, toast]);

  // Save note handler
  const handleSaveNote = useCallback(async () => {
    if (!noteTitle.trim() || !user) return;
    try {
      const { error } = await supabase.from("course_notes").insert({
        user_id: user.id,
        title: noteTitle,
        content: noteContent,
        subject: noteSubject || null,
        document_id: selectedDoc?.id || null,
      });
      if (error) throw error;
      toast({
        title: lang === "fr" ? "Note sauvegardée !" : "Note saved!",
      });
    } catch (e) {
      toast({ title: lang === "fr" ? "Erreur" : "Error", description: String(e), variant: "destructive" });
    }
    setNoteDialog(false);
    setNoteTitle("");
    setNoteContent("");
    setNoteSubject("");
  }, [noteTitle, noteContent, noteSubject, selectedDoc, user, lang, toast]);

  // Podcast playback
  const playPodcast = useCallback(async () => {
    if (podcastAudioChunks.length === 0) return;

    if (podcastPlaying) {
      // Pause
      podcastAudioRef.current?.pause();
      setPodcastPlaying(false);
      return;
    }

    setPodcastPlaying(true);
    const startFrom = podcastCurrentLine < 0 ? 0 : podcastCurrentLine;

    for (let i = startFrom; i < podcastAudioChunks.length; i++) {
      setPodcastCurrentLine(i);
      setPodcastProgress(((i + 1) / podcastAudioChunks.length) * 100);

      const audioUrl = `data:audio/mpeg;base64,${podcastAudioChunks[i]}`;
      const audio = new Audio(audioUrl);
      podcastAudioRef.current = audio;

      await new Promise<void>((resolve, reject) => {
        audio.onended = () => {
          if (Number.isFinite(audio.duration)) {
            podcastPlayedSecondsRef.current += audio.duration;
          }
          resolve();
        };
        audio.onerror = () => reject(new Error("Audio playback error"));
        audio.play().catch(reject);
      });

      // Analytics: fire once when ≥80% listened
      if (
        !podcastRecordedRef.current &&
        selectedDoc &&
        (i + 1) / podcastAudioChunks.length >= 0.8
      ) {
        podcastRecordedRef.current = true;
        recordLearningSession({
          kind: "podcast",
          subject: selectedDoc.metadata?.subject ?? null,
          topic: selectedDoc.metadata?.topic ?? selectedDoc.title,
          score: null,
          durationSeconds: Math.round(podcastPlayedSecondsRef.current),
          payload: { document_id: selectedDoc.id, chunks_played: i + 1, total_chunks: podcastAudioChunks.length },
        });
      }
    }

    setPodcastPlaying(false);
    setPodcastCurrentLine(-1);
    setPodcastProgress(100);
  }, [podcastAudioChunks, podcastPlaying, podcastCurrentLine, selectedDoc]);

  // TTS for chat messages
  const handleTTS = useCallback(async (text: string, msgIdx: number) => {
    if (ttsPlayingIdx === msgIdx) {
      // Stop current
      ttsAudioRef.current?.pause();
      setTtsPlayingIdx(null);
      return;
    }

    setTtsPlayingIdx(msgIdx);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/elevenlabs-tts`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ text: text.slice(0, 5000) }),
        }
      );

      if (!response.ok) throw new Error(`TTS failed: ${response.status}`);

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      ttsAudioRef.current = audio;
      audio.onended = () => setTtsPlayingIdx(null);
      await audio.play();
    } catch (error) {
      console.error("TTS error:", error);
      toast({ title: "TTS Error", description: String(error), variant: "destructive" });
      setTtsPlayingIdx(null);
    }
  }, [ttsPlayingIdx, toast]);

  // AI Actions list
  const aiActions = [
    { icon: Brain, label: lang === "fr" ? "Chat IA" : "AI Chat", action: "chat", color: "bg-primary/10 text-primary" },
    { icon: BookOpen, label: lang === "fr" ? "Résumé" : "Summary", action: "summary", color: "bg-blue-accent/10 text-blue-accent" },
    { icon: Zap, label: "Flashcards", action: "flashcards", color: "bg-accent/20 text-accent-foreground" },
    { icon: Brain, label: "Quiz", action: "quiz", color: "bg-green-light/10 text-green-light" },
    { icon: MapPin, label: lang === "fr" ? "Carte mentale" : "Mind Map", action: "mindmap", color: "bg-primary/10 text-primary" },
    { icon: Headphones, label: "Podcast", action: "podcast", color: "bg-primary/10 text-primary" },
    { icon: StickyNote, label: "Notes", action: "notes", color: "bg-accent/20 text-accent-foreground" },
  ];

  // Render Mind Map
  const renderMindMapNode = (node: MindMapNode, depth = 0) => (
    <div key={node.title} className={`${depth > 0 ? "ml-6 border-l-2 border-primary/20 pl-4" : ""}`}>
      <div className={`inline-block px-3 py-1.5 rounded-lg text-sm font-medium mb-2 ${depth === 0 ? "bg-primary text-primary-foreground text-base" : depth === 1 ? "bg-primary/10 text-primary" : "bg-secondary text-foreground"}`}>
        {node.title}
      </div>
      {node.children?.map(child => renderMindMapNode(child, depth + 1))}
    </div>
  );

  return (
    <DashboardLayout role="student">
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left column: Upload & Library */}
        <div className="lg:col-span-1 space-y-6">
          {/* Upload Zone */}
          <div className="bg-card rounded-xl border p-6 shadow-card">
            <h3 className="font-display font-semibold text-lg mb-4">
              {lang === "fr" ? "Charger un document" : "Upload Document"}
            </h3>
            <div
              className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleFileDrop}
              onClick={() => handleFileSelect(".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg,.webp", "pdf")}
            >
              {uploading ? (
                <Loader2 className="h-10 w-10 mx-auto mb-3 text-primary animate-spin" />
              ) : (
                <Upload className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
              )}
              <p className="text-sm font-medium mb-1">
                {uploading
                  ? (lang === "fr" ? "Analyse en cours..." : "Analyzing...")
                  : (lang === "fr" ? "Glissez vos fichiers ici" : "Drop files here or click")}
              </p>
              <p className="text-xs text-muted-foreground">PDF, DOC, Images, Audio</p>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4">
              {uploadTypes.map((type) => (
                <button
                  key={type.label}
                  onClick={() => handleFileSelect(type.accept, type.fileType)}
                  disabled={uploading}
                  className="flex items-center gap-2 p-2.5 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors text-sm disabled:opacity-50"
                >
                  <type.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs">{type.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Add Note Button */}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setNoteDialog(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            {lang === "fr" ? "Ajouter une note de cours" : "Add course note"}
          </Button>

          {/* Document Library */}
          <div className="bg-card rounded-xl border p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-lg">
                {lang === "fr" ? "Bibliothèque" : "Library"}
              </h3>
            </div>
            {/* Subject Filter */}
            <Select value={filterSubject} onValueChange={setFilterSubject}>
              <SelectTrigger className="mb-3">
                <SelectValue placeholder={lang === "fr" ? "Filtrer par matière" : "Filter by subject"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{lang === "fr" ? "📚 Toutes les matières" : "📚 All subjects"}</SelectItem>
                {TERMINALE_SUBJECTS.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.emoji} {s[lang]}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Notes section */}
            {courseNotes.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                  {lang === "fr" ? "Notes de cours" : "Course Notes"}
                </p>
                <div className="space-y-1.5">
                  {courseNotes
                    .filter(n => filterSubject === "all" || n.subject === filterSubject)
                    .map(note => (
                      <div key={note.id} className="p-2.5 rounded-lg bg-secondary text-left text-sm">
                        <p className="font-medium truncate">{note.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {note.subject ? `${getSubjectEmoji(note.subject)} ${getSubjectLabel(note.subject, lang)}` : ""} · {new Date(note.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Documents */}
            <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
              {lang === "fr" ? "Documents" : "Documents"}
            </p>
            {documents.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                {lang === "fr" ? "Aucun document. Chargez-en un !" : "No documents yet. Upload one!"}
              </p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => { setSelectedDoc(doc); setAiView("actions"); }}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedDoc?.id === doc.id
                        ? "bg-primary/10 border border-primary/20"
                        : "bg-secondary hover:bg-secondary/80"
                    }`}
                  >
                    <p className="text-sm font-medium truncate">{doc.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {doc.file_type.toUpperCase()} · {doc.page_count || 1} page(s) · {new Date(doc.created_at).toLocaleDateString()}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Content & AI */}
        <div className="lg:col-span-2 space-y-6">
          {/* Seed button */}
          {courseNotes.length === 0 && (
            <div className="bg-gradient-to-r from-primary/10 to-accent/10 rounded-xl border border-primary/20 p-6 text-center">
              <h3 className="font-display font-bold text-lg mb-2">
                {lang === "fr" ? "🚀 Initialiser ta base de connaissances" : "🚀 Initialize your knowledge base"}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {lang === "fr"
                  ? "Reçois des fiches de synthèse pour les 14 matières de Terminale"
                  : "Get synthesis sheets for all 14 Terminale subjects"}
              </p>
              <Button onClick={seedKnowledgeBase} disabled={seeding}>
                {seeding ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
                {seeding
                  ? (lang === "fr" ? "Chargement..." : "Loading...")
                  : (lang === "fr" ? "Générer les fiches" : "Generate sheets")}
              </Button>
            </div>
          )}

          {/* Recommended Resources */}
          <RecommendedResources />

          {selectedDoc ? (
            <>
              {/* Document Info */}
              <div className="bg-card rounded-xl border p-6 shadow-card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display font-semibold text-lg truncate">{selectedDoc.title}</h3>
                  {selectedDoc.extracted_text && (
                    <span className="text-xs bg-green-light/10 text-green-light px-2 py-1 rounded-full">
                      {lang === "fr" ? "Texte extrait" : "Text extracted"}
                    </span>
                  )}
                </div>
                <div className="bg-secondary rounded-lg p-4 max-h-[200px] overflow-y-auto">
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {selectedDoc.extracted_text
                      ? selectedDoc.extracted_text.slice(0, 1000) + (selectedDoc.extracted_text.length > 1000 ? "..." : "")
                      : (lang === "fr" ? "Aucun texte extrait." : "No text extracted.")}
                  </p>
                </div>
              </div>

              {/* AI Section */}
              <div className="bg-card rounded-xl border p-6 shadow-card">
                {aiView !== "actions" && (
                  <button onClick={() => setAiView("actions")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
                    <ChevronLeft className="h-4 w-4" />
                    {lang === "fr" ? "Retour aux actions" : "Back to actions"}
                  </button>
                )}

                {/* Actions Grid */}
                {aiView === "actions" && (
                  <>
                    <h3 className="font-display font-semibold text-lg mb-4">
                      {lang === "fr" ? "Actions IA" : "AI Actions"}
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {aiActions.map((action) => (
                        <button
                          key={action.action}
                          onClick={() => action.action === "notes" ? setNoteDialog(true) : handleAIAction(action.action)}
                          disabled={aiLoading}
                          className="p-4 rounded-xl bg-secondary hover:shadow-card-hover transition-all text-center group hover:-translate-y-0.5 disabled:opacity-50"
                        >
                          <div className={`h-10 w-10 rounded-lg ${action.color} flex items-center justify-center mx-auto mb-2`}>
                            <action.icon className="h-5 w-5" />
                          </div>
                          <p className="text-sm font-medium">{action.label}</p>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {/* Loading */}
                {aiLoading && aiView !== "actions" && (
                  <div className="flex flex-col items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                    <p className="text-sm text-muted-foreground">
                      {aiView === "podcast"
                        ? (lang === "fr" ? "Génération du podcast... (cela peut prendre 1-2 min)" : "Generating podcast... (this may take 1-2 min)")
                        : (lang === "fr" ? "Génération en cours..." : "Generating...")}
                    </p>
                  </div>
                )}

                {/* Summary View */}
                {aiView === "summary" && summary && (
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <h3 className="font-display font-semibold text-lg mb-4">
                      {lang === "fr" ? "Résumé" : "Summary"}
                    </h3>
                    <ReactMarkdown>{summary}</ReactMarkdown>
                  </div>
                )}

                {/* Quiz View */}
                {aiView === "quiz" && quizQuestions.length > 0 && !aiLoading && (
                  <div>
                    <h3 className="font-display font-semibold text-lg mb-4">Quiz</h3>
                    <div className="space-y-6">
                      {quizQuestions.map((q, qi) => (
                        <div key={qi} className="bg-secondary rounded-xl p-4">
                          <p className="font-medium text-sm mb-3">{qi + 1}. {q.question}</p>
                          <div className="space-y-2">
                            {q.options.map((opt, oi) => {
                              const selected = quizAnswers[qi] === oi;
                              const isCorrect = q.correct === oi;
                              let optClasses = "p-2.5 rounded-lg text-sm cursor-pointer transition-colors border ";
                              if (quizSubmitted) {
                                if (isCorrect) optClasses += "bg-green-light/10 border-green-light text-foreground";
                                else if (selected && !isCorrect) optClasses += "bg-destructive/10 border-destructive text-foreground";
                                else optClasses += "border-transparent text-muted-foreground";
                              } else {
                                optClasses += selected ? "bg-primary/10 border-primary" : "bg-card border-transparent hover:border-border";
                              }
                              return (
                                <button
                                  key={oi}
                                  className={`w-full text-left ${optClasses}`}
                                  onClick={() => !quizSubmitted && setQuizAnswers(prev => ({ ...prev, [qi]: oi }))}
                                  disabled={quizSubmitted}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {quizSubmitted && (
                            <p className="text-xs text-muted-foreground mt-2 italic">{q.explanation}</p>
                          )}
                        </div>
                      ))}
                    </div>
                    {!quizSubmitted ? (
                      <Button
                        className="mt-4 w-full"
                        onClick={() => setQuizSubmitted(true)}
                        disabled={Object.keys(quizAnswers).length < quizQuestions.length}
                      >
                        {lang === "fr" ? "Soumettre" : "Submit"}
                      </Button>
                    ) : (
                      <div className="mt-4 p-4 bg-secondary rounded-xl text-center">
                        <p className="font-display font-bold text-2xl text-primary">
                          {quizQuestions.filter((q, i) => quizAnswers[i] === q.correct).length}/{quizQuestions.length}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {lang === "fr" ? "Réponses correctes" : "Correct answers"}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Flashcards View */}
                {aiView === "flashcards" && flashcards.length > 0 && !aiLoading && (
                  <div>
                    <h3 className="font-display font-semibold text-lg mb-4">Flashcards</h3>
                    <div className="text-center">
                      <button
                        onClick={() => setCardFlipped(!cardFlipped)}
                        className="w-full min-h-[200px] bg-secondary rounded-xl p-8 transition-all hover:shadow-card-hover cursor-pointer"
                      >
                        <p className="text-xs text-muted-foreground mb-2">
                          {cardFlipped ? (lang === "fr" ? "Réponse" : "Answer") : (lang === "fr" ? "Question" : "Question")}
                        </p>
                        <p className="text-lg font-medium">
                          {cardFlipped ? flashcards[currentCard]?.back : flashcards[currentCard]?.front}
                        </p>
                        <p className="text-xs text-muted-foreground mt-4">
                          {lang === "fr" ? "Cliquez pour retourner" : "Click to flip"}
                        </p>
                      </button>
                      <div className="flex items-center justify-between mt-4">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentCard === 0}
                          onClick={() => { setCurrentCard(prev => prev - 1); setCardFlipped(false); }}
                        >
                          ←
                        </Button>
                        <span className="text-sm text-muted-foreground">
                          {currentCard + 1} / {flashcards.length}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentCard === flashcards.length - 1}
                          onClick={() => { setCurrentCard(prev => prev + 1); setCardFlipped(false); }}
                        >
                          →
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Mind Map View */}
                {aiView === "mindmap" && mindmap && !aiLoading && (
                  <div>
                    <h3 className="font-display font-semibold text-lg mb-4">
                      {lang === "fr" ? "Carte mentale" : "Mind Map"}
                    </h3>
                    <div className="space-y-2 overflow-x-auto">
                      {renderMindMapNode(mindmap)}
                    </div>
                  </div>
                )}

                {/* Podcast View */}
                {aiView === "podcast" && podcastDialogue.length > 0 && !aiLoading && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-display font-semibold text-lg">
                        <Headphones className="inline h-5 w-5 mr-2" />
                        Podcast
                      </h3>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={generatePodcast}
                        disabled={aiLoading}
                      >
                        {lang === "fr" ? "🔄 Régénérer" : "🔄 Regenerate"}
                      </Button>
                    </div>

                    {/* Player Controls */}
                    <div className="bg-secondary rounded-xl p-4 mb-4">
                      <div className="flex items-center gap-3 mb-3">
                        <Button
                          size="sm"
                          onClick={playPodcast}
                          className="rounded-full h-10 w-10 p-0"
                        >
                          {podcastPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </Button>
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {selectedDoc?.title} — Podcast
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {podcastDialogue.length} {lang === "fr" ? "échanges" : "exchanges"}
                          </p>
                        </div>
                      </div>
                      <Progress value={podcastProgress} className="h-1.5" />
                    </div>

                    {/* Dialogue Transcript */}
                    <div className="space-y-3 max-h-[400px] overflow-y-auto">
                      {podcastDialogue.map((line, i) => (
                        <div
                          key={i}
                          className={`flex gap-3 p-3 rounded-lg transition-colors ${
                            podcastCurrentLine === i ? "bg-primary/10 border border-primary/20" : "bg-secondary/50"
                          }`}
                        >
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            line.speaker === "A"
                              ? "bg-primary text-primary-foreground"
                              : "bg-accent text-accent-foreground"
                          }`}>
                            {line.speaker === "A" ? "🎙️" : "💬"}
                          </div>
                          <p className="text-sm leading-relaxed">{line.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Chat View */}
                {aiView === "chat" && (
                  <div>
                    <h3 className="font-display font-semibold text-lg mb-4">
                      {lang === "fr" ? "Chat IA" : "AI Chat"}
                    </h3>
                    <div className="space-y-3 max-h-[400px] overflow-y-auto mb-4">
                      {chatMessages.length === 0 && !aiLoading && (
                        <p className="text-sm text-muted-foreground text-center py-8">
                          {lang === "fr"
                            ? "Posez une question sur votre document..."
                            : "Ask a question about your document..."}
                        </p>
                      )}
                      {chatMessages.map((msg, i) => (
                        <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[80%] p-3 rounded-xl text-sm ${
                            msg.role === "user"
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary"
                          }`}>
                            {msg.role === "assistant" ? (
                              <div>
                                <div className="prose prose-sm dark:prose-invert max-w-none">
                                  <ReactMarkdown>{msg.content || "..."}</ReactMarkdown>
                                </div>
                                {/* TTS button */}
                                <button
                                  onClick={() => handleTTS(msg.content, i)}
                                  className="mt-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                                  title={lang === "fr" ? "Écouter" : "Listen"}
                                >
                                  {ttsPlayingIdx === i ? (
                                    <>
                                      <Pause className="h-3 w-3" />
                                      {lang === "fr" ? "Arrêter" : "Stop"}
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="h-3 w-3" />
                                      {lang === "fr" ? "Écouter" : "Listen"}
                                    </>
                                  )}
                                </button>
                              </div>
                            ) : (
                              msg.content
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleChat()}
                        placeholder={lang === "fr" ? "Posez votre question..." : "Ask your question..."}
                        disabled={chatLoading}
                      />
                      <Button onClick={handleChat} disabled={chatLoading || !chatInput.trim()}>
                        {chatLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "→"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-card rounded-xl border p-12 shadow-card text-center">
              <FileText className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
              <h3 className="font-display font-semibold text-xl mb-2">
                {lang === "fr" ? "Sélectionnez un document" : "Select a document"}
              </h3>
              <p className="text-muted-foreground">
                {lang === "fr"
                  ? "Chargez un document ou sélectionnez-en un pour commencer."
                  : "Upload a document or select one to get started."}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Note Dialog */}
      <Dialog open={noteDialog} onOpenChange={setNoteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {lang === "fr" ? "Ajouter une note de cours" : "Add course note"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder={lang === "fr" ? "Titre de la note" : "Note title"}
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
            />
            <Select value={noteSubject} onValueChange={setNoteSubject}>
              <SelectTrigger>
                <SelectValue placeholder={lang === "fr" ? "Matière" : "Subject"} />
              </SelectTrigger>
              <SelectContent>
                {TERMINALE_SUBJECTS.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.emoji} {s[lang]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Textarea
              placeholder={lang === "fr" ? "Contenu de la note..." : "Note content..."}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              rows={6}
            />
            <Button onClick={handleSaveNote} className="w-full" disabled={!noteTitle.trim()}>
              {lang === "fr" ? "Sauvegarder" : "Save"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default DocumentCenter;
