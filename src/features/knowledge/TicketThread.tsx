import { useState } from "react";
import { Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { usePostTicketMessage, useTicketMessages } from "@/hooks/useKnowledgeResources";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ticketKey: string;
  subject: string;
  title: string;
  lang: "fr" | "en";
}

/** Fil de discussion persistant attaché à un ticket de module. */
const TicketThread = ({ open, onOpenChange, ticketKey, subject, title, lang }: Props) => {
  const fr = lang === "fr";
  const { profile } = useAuth();
  const [body, setBody] = useState("");
  const { data: messages = [], isLoading } = useTicketMessages(open ? ticketKey : undefined);
  const post = usePostTicketMessage();

  const send = () => {
    const text = body.trim();
    if (!text) return;
    post.mutate(
      { ticketKey, subject, body: text, authorName: profile?.display_name || (fr ? "Moi" : "Me") },
      { onSuccess: () => setBody("") },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">{title}</DialogTitle>
          <DialogDescription>
            {fr
              ? "Échange avec ton professeur et ta classe autour de ce ticket."
              : "Discuss this ticket with your teacher and class."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {isLoading && (
            <p className="text-xs text-muted-foreground">{fr ? "Chargement…" : "Loading…"}</p>
          )}
          {!isLoading && !messages.length && (
            <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
              {fr ? "Aucun message pour l'instant." : "No message yet."}
            </p>
          )}
          {messages.map((m) => (
            <div key={m.id} className="rounded-lg border bg-card p-2.5">
              <div className="flex items-baseline justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">{m.author_name || "—"}</span>
                <span>
                  {new Date(m.created_at).toLocaleString(fr ? "fr-FR" : "en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm">{m.body}</p>
            </div>
          ))}
        </div>

        <div className="flex items-end gap-2">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            placeholder={fr ? "Écris un message…" : "Write a message…"}
            className="text-sm"
          />
          <Button size="icon" onClick={send} disabled={post.isPending || !body.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TicketThread;
