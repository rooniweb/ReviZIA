import { useMemo, useState } from "react";
import { Library, Loader2, Upload } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { useTeacherClassList } from "@/hooks/useClasses";
import { TERMINALE_SUBJECTS, getSubjectEmoji, getSubjectLabel } from "@/constants/subjects";
import {
  useAddKnowledgeResources,
  useKnowledgeResources,
} from "@/hooks/useKnowledgeResources";
import type { ResourceKind } from "@/features/knowledge/demoCatalog";
import ResourceCard from "@/features/knowledge/ResourceCard";

const KINDS: ResourceKind[] = ["pdf", "doc", "image", "audio", "note", "video"];

/** Dépôt de ressources par le professeur, rattaché à une classe et à une matière. */
const TeacherKnowledge = () => {
  const { lang } = useLanguage();
  const fr = lang === "fr";
  const { profile } = useAuth();
  const { data: classes = [] } = useTeacherClassList();
  const add = useAddKnowledgeResources();

  const [classId, setClassId] = useState<string>("");
  const [subject, setSubject] = useState<string>(TERMINALE_SUBJECTS[0].id);
  const [kind, setKind] = useState<ResourceKind>("pdf");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [minutes, setMinutes] = useState("10");

  const { data: published = [] } = useKnowledgeResources(subject);
  const mine = useMemo(() => published.filter((r) => r.scope === "teacher"), [published]);

  const submit = () => {
    if (!classId || !title.trim()) {
      toast.error(fr ? "Choisis une classe et un titre." : "Pick a class and a title.");
      return;
    }
    add.mutate(
      [
        {
          subject,
          scope: "teacher",
          kind,
          title: title.trim(),
          description: description.trim(),
          author: profile?.display_name || (fr ? "Professeur" : "Teacher"),
          file_url: fileUrl.trim() || null,
          minutes: Number(minutes) || 10,
          class_id: classId,
        },
      ],
      {
        onSuccess: () => {
          toast.success(fr ? "Ressource partagée à la classe." : "Resource shared with the class.");
          setTitle("");
          setDescription("");
          setFileUrl("");
        },
        onError: (e: unknown) =>
          toast.error(e instanceof Error ? e.message : fr ? "Échec du partage." : "Sharing failed."),
      },
    );
  };

  return (
    <DashboardLayout role="teacher">
      <div className="space-y-6">
        <header className="relative overflow-hidden rounded-2xl border bg-gradient-card p-6 shadow-card">
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-gold opacity-20 blur-2xl" />
          <div className="relative flex items-center gap-3">
            <Library className="h-6 w-6 text-primary" />
            <div>
              <h1 className="font-display text-2xl font-bold">
                {fr ? "Base du professeur" : "Teacher library"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {fr
                  ? "Partage un cours, une note de séance ou une correction avec une de tes classes."
                  : "Share a lesson, class note or feedback with one of your classes."}
              </p>
            </div>
          </div>
        </header>

        <section className="grid gap-4 rounded-2xl border bg-card p-5 shadow-card md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">{fr ? "Classe" : "Class"}</label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger>
                <SelectValue placeholder={fr ? "Choisir une classe" : "Choose a class"} />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">{fr ? "Matière" : "Subject"}</label>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TERMINALE_SUBJECTS.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.emoji} {s[lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">{fr ? "Titre" : "Title"}</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">{fr ? "Type" : "Type"}</label>
            <Select value={kind} onValueChange={(v) => setKind(v as ResourceKind)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {KINDS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {k.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-medium">{fr ? "Description" : "Description"}</label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                fr ? "Ce que les élèves doivent en retenir…" : "What students should take away…"
              }
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">{fr ? "Lien du fichier" : "File link"}</label>
            <Input value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://…" />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">
              {fr ? "Durée de lecture (min)" : "Reading time (min)"}
            </label>
            <Input
              type="number"
              min={1}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <Button onClick={submit} disabled={add.isPending}>
              {add.isPending ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-1.5 h-4 w-4" />
              )}
              {fr ? "Partager à la classe" : "Share with class"}
            </Button>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-base font-bold">
            {getSubjectEmoji(subject)}{" "}
            {fr ? "Déjà partagé en" : "Already shared in"} {getSubjectLabel(subject, lang)}
          </h2>
          {mine.length ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {mine.map((r) => (
                <ResourceCard key={r.id} resource={r} lang={lang} />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              {fr ? "Aucune ressource partagée pour cette matière." : "No resource shared yet."}
            </p>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};

export default TeacherKnowledge;
