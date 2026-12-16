import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { GraduationCap, Loader2, Globe, Heart, Users } from "lucide-react";
import { VISITOR_ACCOUNT } from "@/lib/visitorAccount";

type Role = "student" | "teacher" | "parent";

const routeForRole = (role: string) =>
  role === "parent" ? "/parent" : role === "teacher" ? "/teacher" : role === "admin" ? "/admin" : "/student";

const AuthPage = () => {
  const { lang, toggleLang } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<Role>("student");
  const [loading, setLoading] = useState(false);

  const redirectByRole = async (userId: string) => {
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
    const roles = (data ?? []).map((r: any) => r.role);
    const primary = roles.find((r: string) => r !== "student") ?? roles[0] ?? "student";
    navigate(routeForRole(primary));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast({ title: lang === "fr" ? "Erreur" : "Error", description: error.message, variant: "destructive" });
    } else if (data.user) {
      await redirectByRole(data.user.id);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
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
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: window.location.origin,
      },
    });
    setLoading(false);
    if (error) {
      toast({ title: lang === "fr" ? "Erreur" : "Error", description: error.message, variant: "destructive" });
      return;
    }
    // If session is immediately available (email confirmation off), assign role and redirect.
    if (data.session && data.user) {
      if (role !== "student") {
        await (supabase.rpc as any)("set_initial_role", { _role: role });
      }
      navigate(routeForRole(role));
    } else {
      toast({
        title: lang === "fr" ? "Compte créé !" : "Account created!",
        description: lang === "fr" ? "Vérifiez votre email pour confirmer." : "Check your email to confirm.",
      });
      setMode("login");
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast({ title: lang === "fr" ? "Erreur" : "Error", description: error.message, variant: "destructive" });
    } else {
      toast({
        title: lang === "fr" ? "Email envoyé" : "Email sent",
        description: lang === "fr" ? "Vérifiez votre boîte de réception." : "Check your inbox.",
      });
      setMode("login");
    }
  };

  const roleOptions: { value: Role; label: string; icon: any }[] = [
    { value: "student", label: lang === "fr" ? "Élève" : "Student", icon: GraduationCap },
    { value: "teacher", label: lang === "fr" ? "Enseignant" : "Teacher", icon: Users },
    { value: "parent", label: lang === "fr" ? "Parent" : "Parent", icon: Heart },
  ];

  return (
    <div className="min-h-screen bg-hero flex items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <Button variant="ghost" size="sm" onClick={toggleLang} className="text-primary-foreground/80 hover:text-primary-foreground">
          <Globe className="h-4 w-4 mr-1" />
          {lang === "fr" ? "EN" : "FR"}
        </Button>
      </div>

      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <div className="h-12 w-12 rounded-xl bg-gradient-gold flex items-center justify-center">
              <GraduationCap className="h-7 w-7 text-foreground" />
            </div>
          </Link>
          <h1 className="font-display font-bold text-3xl text-primary-foreground">RéviZIA</h1>
          <p className="text-primary-foreground/70 text-sm mt-1">
            {lang === "fr" ? "Votre assistant d'apprentissage IA" : "Your AI learning assistant"}
          </p>
        </div>

        <div className="bg-card rounded-2xl shadow-elevated p-8">
          <h2 className="font-display font-bold text-xl mb-6 text-center">
            {mode === "login"
              ? (lang === "fr" ? "Connexion" : "Sign In")
              : mode === "signup"
              ? (lang === "fr" ? "Inscription" : "Sign Up")
              : (lang === "fr" ? "Mot de passe oublié" : "Forgot Password")}
          </h2>

          <form onSubmit={mode === "login" ? handleLogin : mode === "signup" ? handleSignup : handleForgotPassword} className="space-y-4">
            {mode === "signup" && (
              <>
                <div className="space-y-2">
                  <Label>{lang === "fr" ? "Je suis…" : "I am…"}</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {roleOptions.map(opt => {
                      const Icon = opt.icon;
                      const active = role === opt.value;
                      return (
                        <button
                          type="button"
                          key={opt.value}
                          onClick={() => setRole(opt.value)}
                          className={`p-3 rounded-lg border-2 transition-colors flex flex-col items-center gap-1 text-xs ${
                            active ? "border-primary bg-primary/5 text-primary font-semibold" : "border-border hover:border-primary/50"
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{lang === "fr" ? "Nom complet" : "Full name"}</Label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Amadou Diallo"
                    required
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
                required
              />
            </div>

            {mode !== "forgot" && (
              <div className="space-y-2">
                <Label>{lang === "fr" ? "Mot de passe" : "Password"}</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {mode === "login"
                ? (lang === "fr" ? "Se connecter" : "Sign In")
                : mode === "signup"
                ? (lang === "fr" ? "S'inscrire" : "Sign Up")
                : (lang === "fr" ? "Envoyer le lien" : "Send reset link")}
            </Button>
          </form>

          {mode === "login" && (
            <section aria-labelledby="visitor-title" className="mt-6 rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
              <div className="flex items-center gap-2 text-primary">
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h3 id="visitor-title" className="font-display font-semibold text-sm">
                  {lang === "fr" ? "Compte visiteur" : "Visitor account"}
                </h3>
              </div>
              <p className="text-xs text-muted-foreground">
                {lang === "fr" ? "Découvrez l’espace élève sans créer de compte." : "Explore the student space without creating an account."}
              </p>
              <dl className="space-y-2 text-xs">
                <div>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="font-mono font-medium break-all select-all">{VISITOR_ACCOUNT.email}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{lang === "fr" ? "Mot de passe" : "Password"}</dt>
                  <dd className="font-mono font-medium break-all select-all">{VISITOR_ACCOUNT.password}</dd>
                </div>
              </dl>
              <Button type="button" variant="outline" className="w-full border-primary/30 text-primary" disabled={loading} onClick={() => {
                setEmail(VISITOR_ACCOUNT.email);
                setPassword(VISITOR_ACCOUNT.password);
              }}>
                {lang === "fr" ? "Préremplir le compte visiteur" : "Fill in visitor credentials"}
              </Button>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {lang === "fr"
                  ? "Compte partagé : vos ajouts sont visibles par les autres visiteurs. N’y déposez aucune donnée personnelle."
                  : "Shared account: your additions are visible to other visitors. Do not upload any personal data."}
              </p>
            </section>
          )}

          <div className="mt-6 text-center space-y-2">
            {mode === "login" && (
              <>
                <button onClick={() => setMode("forgot")} className="text-sm text-primary hover:underline block mx-auto">
                  {lang === "fr" ? "Mot de passe oublié ?" : "Forgot password?"}
                </button>
                <p className="text-sm text-muted-foreground">
                  {lang === "fr" ? "Pas de compte ?" : "No account?"}
                  <button onClick={() => setMode("signup")} className="text-primary hover:underline ml-1 font-medium">
                    {lang === "fr" ? "S'inscrire" : "Sign Up"}
                  </button>
                </p>
              </>
            )}
            {(mode === "signup" || mode === "forgot") && (
              <p className="text-sm text-muted-foreground">
                <button onClick={() => setMode("login")} className="text-primary hover:underline font-medium">
                  {lang === "fr" ? "Retour à la connexion" : "Back to sign in"}
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
