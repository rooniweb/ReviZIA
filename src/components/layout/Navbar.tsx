import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { GraduationCap, Menu, X, Globe } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const isLanding = location.pathname === "/";
  const { lang, toggleLang } = useLanguage();
  const tr = translations.nav;

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-colors ${isLanding ? "bg-green-dark/80 backdrop-blur-xl border-b border-primary-foreground/10" : "bg-card/95 backdrop-blur-xl border-b"}`}>
      <div className="container flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-gradient-gold flex items-center justify-center">
            <GraduationCap className="h-5 w-5 text-foreground" />
          </div>
          <span className={`font-display font-bold text-xl ${isLanding ? "text-primary-foreground" : "text-foreground"}`}>
            RéviZIA
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          {isLanding && (
            <>
              <a href="#features" className="text-sm text-primary-foreground/70 hover:text-primary-foreground transition-colors">{t(tr.features, lang)}</a>
              <a href="#premium" className="text-sm text-primary-foreground/70 hover:text-primary-foreground transition-colors">{t(tr.premium, lang)}</a>
            </>
          )}
          <Link to="/student">
            <Button variant={isLanding ? "hero" : "outline"} size="sm">{t(tr.student, lang)}</Button>
          </Link>
          <Link to="/teacher">
            <Button variant={isLanding ? "hero" : "outline"} size="sm">{t(tr.teacher, lang)}</Button>
          </Link>
          <Link to="/admin">
            <Button variant={isLanding ? "hero" : "outline"} size="sm">{t(tr.admin, lang)}</Button>
          </Link>
          <Link to="/auth">
            <Button variant="gold" size="sm">{t(tr.startFree, lang)}</Button>
          </Link>

          {/* Language Toggle */}
          <button
            onClick={toggleLang}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
              isLanding
                ? "border-primary-foreground/30 text-primary-foreground bg-primary-foreground/10 hover:bg-primary-foreground/20"
                : "border-border text-foreground bg-secondary hover:bg-accent"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            {lang === "fr" ? "EN" : "FR"}
          </button>
        </div>

        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={toggleLang}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all border ${
              isLanding
                ? "border-primary-foreground/30 text-primary-foreground bg-primary-foreground/10"
                : "border-border text-foreground bg-secondary"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            {lang === "fr" ? "EN" : "FR"}
          </button>
          <button onClick={() => setOpen(!open)}>
            {open
              ? <X className={isLanding ? "text-primary-foreground" : "text-foreground"} />
              : <Menu className={isLanding ? "text-primary-foreground" : "text-foreground"} />
            }
          </button>
        </div>
      </div>

      {open && (
        <div className={`md:hidden border-t p-4 space-y-3 ${isLanding ? "bg-green-dark/95 border-primary-foreground/10" : "bg-card border-border"}`}>
          <Link to="/student" className="block" onClick={() => setOpen(false)}>
            <Button variant={isLanding ? "hero" : "outline"} className="w-full">{t(tr.studentDashboard, lang)}</Button>
          </Link>
          <Link to="/teacher" className="block" onClick={() => setOpen(false)}>
            <Button variant={isLanding ? "hero" : "outline"} className="w-full">{t(tr.teacherDashboard, lang)}</Button>
          </Link>
          <Link to="/admin" className="block" onClick={() => setOpen(false)}>
            <Button variant={isLanding ? "hero" : "outline"} className="w-full">{t(tr.adminDashboard, lang)}</Button>
          </Link>
          <Link to="/auth" className="block" onClick={() => setOpen(false)}>
            <Button variant="gold" className="w-full">{t(tr.startFree, lang)}</Button>
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
