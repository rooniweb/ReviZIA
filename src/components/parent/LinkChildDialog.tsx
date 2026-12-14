import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Loader2 } from "lucide-react";
import { useRedeemCode } from "@/hooks/useParent";
import { toast } from "sonner";

const LinkChildDialog = () => {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const redeem = useRedeemCode();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await redeem.mutateAsync(code.trim().toUpperCase());
      toast.success("Demande envoyée à l'élève pour validation");
      setOpen(false);
      setCode("");
    } catch (err: any) {
      toast.error(err.message ?? "Code invalide");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> Ajouter un enfant
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lier un enfant</DialogTitle>
          <DialogDescription>
            Demandez à votre enfant son code parent à 6 caractères (visible dans son tableau de bord).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ABC123"
            maxLength={6}
            className="text-center font-mono text-2xl tracking-widest"
            required
          />
          <Button type="submit" className="w-full" disabled={redeem.isPending || code.length !== 6}>
            {redeem.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Envoyer la demande
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default LinkChildDialog;
