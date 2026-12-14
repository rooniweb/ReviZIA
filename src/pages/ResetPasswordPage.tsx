import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { GraduationCap, Loader2 } from "lucide-react";

const ResetPasswordPage = () => {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Check for recovery token in URL hash
    const hash = window.location.hash;
    if (hash.includes("type=recovery")) {
      setReady(true);
    }
  }, []);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast({
        title: lang === "fr" ? "Mot de passe trop court" : "Password too short",
        description: lang === "fr" ? "6 caractères minimum" : "6 characters minimum",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast({ title: lang === "fr" ? "Erreur" : "Error", description: error.message, variant: "destructive" });
    } else {
      toast({
        title: lang === "fr" ? "Mot de passe mis à jour" : "Password updated",
        description: lang === "fr" ? "Vous pouvez maintenant vous connecter." : "You can now sign in.",
      });
      navigate("/auth");
    }
  };

  return (
    <div className="min-h-screen bg-hero flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="h-12 w-12 rounded-xl bg-gradient-gold flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="h-7 w-7 text-foreground" />
          </div>
          <h1 className="font-display font-bold text-3xl text-primary-foreground">RéviZIA</h1>
        </div>
        <div className="bg-card rounded-2xl shadow-elevated p-8">
          <h2 className="font-display font-bold text-xl mb-6 text-center">
            {lang === "fr" ? "Nouveau mot de passe" : "New Password"}
          </h2>
          {ready ? (
            <form onSubmit={handleReset} className="space-y-4">
              <div className="space-y-2">
                <Label>{lang === "fr" ? "Nouveau mot de passe" : "New password"}</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {lang === "fr" ? "Mettre à jour" : "Update Password"}
              </Button>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground text-center">
              {lang === "fr" ? "Lien invalide ou expiré." : "Invalid or expired link."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
