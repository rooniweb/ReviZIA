import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useGenerateInviteCode, useChildPendingLinks, useRespondLink } from "@/hooks/useParent";
import { Users, Copy, Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

const ParentInviteCard = () => {
  const { user } = useAuth();
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const gen = useGenerateInviteCode();
  const { data: pending } = useChildPendingLinks(user?.id);
  const respond = useRespondLink();

  const generate = async () => {
    try {
      const c = await gen.mutateAsync();
      setCode(c);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const copy = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="bg-card rounded-xl border p-4 shadow-card">
      <div className="flex items-center gap-2 mb-3">
        <Users className="h-4 w-4 text-primary" />
        <h3 className="font-display font-semibold text-sm">Lier un parent</h3>
      </div>

      {pending && pending.length > 0 && (
        <div className="mb-3 p-3 rounded-lg bg-accent/10 border border-accent/30">
          <p className="text-xs font-medium mb-2">Demande de liaison en attente</p>
          {pending.map((p: any) => (
            <div key={p.id} className="flex gap-2">
              <Button size="sm" disabled={respond.isPending}
                onClick={() => respond.mutateAsync({ id: p.id, accept: true }).then(() => toast.success("Parent accepté"))}>
                <Check className="h-3 w-3 mr-1" /> Accepter
              </Button>
              <Button size="sm" variant="outline" disabled={respond.isPending}
                onClick={() => respond.mutateAsync({ id: p.id, accept: false })}>
                <X className="h-3 w-3 mr-1" /> Refuser
              </Button>
            </div>
          ))}
        </div>
      )}

      {!code ? (
        <Button size="sm" variant="outline" className="w-full" onClick={generate} disabled={gen.isPending}>
          {gen.isPending && <Loader2 className="h-3 w-3 mr-2 animate-spin" />}
          Générer un code parent
        </Button>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-secondary">
            <span className="font-mono text-xl tracking-widest font-bold">{code}</span>
            <Button size="sm" variant="ghost" onClick={copy}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Communiquez ce code à votre parent pour qu'il puisse suivre votre progression.
          </p>
        </div>
      )}
    </div>
  );
};

export default ParentInviteCard;
