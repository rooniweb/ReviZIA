import { FileText, FileType2, Image as ImageIcon, Headphones, StickyNote, Video, BookOpen, MessageSquarePlus } from "lucide-react";
import { Link } from "react-router-dom";
import { KnowledgeResource, KIND_LABEL, ResourceKind } from "./demoCatalog";
import { Button } from "@/components/ui/button";

const KIND_ICON: Record<ResourceKind, typeof FileText> = {
  pdf: FileType2,
  doc: FileText,
  image: ImageIcon,
  audio: Headphones,
  note: StickyNote,
  video: Video,
};

interface Props {
  resource: KnowledgeResource;
  lang: "fr" | "en";
  compact?: boolean;
  onOpen?: (resource: KnowledgeResource) => void;
}

const ResourceCard = ({ resource, lang, compact, onOpen }: Props) => {
  const Icon = KIND_ICON[resource.kind];
  const date = new Date(resource.updatedAt).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "short",
  });

  return (
    <article
      onClick={() => onOpen?.(resource)}
      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-all hover:-translate-y-1 hover:shadow-elevated ${
        compact ? "" : "min-h-[164px]"
      }`}
    >
      <div className="relative h-16 bg-gradient-card">
        <div className="absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 bg-gradient-gold/10" />
        <div className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Icon className="h-4 w-4" />
        </div>
        <span className="absolute right-3 top-3 rounded-full border bg-background/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {KIND_LABEL[resource.kind][lang]}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug" title={resource.title}>
          {resource.title}
        </h3>
        <p className="line-clamp-2 text-xs text-muted-foreground">{resource.description}</p>
        <div className="mt-auto flex items-center justify-between pt-2 text-[11px] text-muted-foreground">
          <span className="truncate" title={resource.author}>{resource.author}</span>
          <span>{date} · {resource.minutes} min</span>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-full gap-1.5 border-t bg-card/95 p-2 backdrop-blur transition-transform group-hover:pointer-events-auto group-hover:translate-y-0">
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-[11px]"
          onClick={(e) => {
            e.stopPropagation();
            onOpen?.(resource);
          }}
        >
          <BookOpen className="mr-1 h-3 w-3" />
          {lang === "fr" ? "Ouvrir" : "Open"}
        </Button>
        <Button asChild size="sm" variant="secondary" className="h-7 flex-1 text-[11px]">
          <Link
            to={`/student/workspace?subject=${resource.subject}&resource=${resource.id}`}
            onClick={(e) => e.stopPropagation()}
          >
            <MessageSquarePlus className="mr-1 h-3 w-3" />
            {lang === "fr" ? "Étudier" : "Study"}
          </Link>
        </Button>
      </div>
    </article>
  );
};

export default ResourceCard;
