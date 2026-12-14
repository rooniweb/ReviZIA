import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, LogOut, Microscope } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

interface LaboShellProps {
  children: ReactNode;
  exitTo: string;
  role?: "student" | "teacher";
  backTo?: string;
  onBack?: () => void;
  titleExtra?: ReactNode;
  rightExtra?: ReactNode;
}

/**
 * Full-screen shell for the internal Labo preview.
 * Compact header: [back] [logo] [title extra] ............ [right extra] [exit icon]
 */
const LaboShell = ({
  children,
  exitTo,
  role = "student",
  backTo,
  onBack,
  titleExtra,
  rightExtra,
}: LaboShellProps) => {
  const { lang } = useLanguage();
  const exitLabel = lang === "fr" ? "Quitter le labo" : "Exit lab";
  const backLabel = lang === "fr" ? "Retour" : "Back";

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col bg-secondary">
      <header className="shrink-0 z-30 bg-card/95 backdrop-blur border-b px-3 sm:px-4 h-11 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {backTo ? (
            <Link
              to={backTo}
              title={backLabel}
              className="h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          ) : onBack ? (
            <button
              onClick={onBack}
              title={backLabel}
              className="h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <div className="h-6 w-6 rounded-md bg-gradient-gold flex items-center justify-center shrink-0">
            <Microscope className="h-3.5 w-3.5 text-foreground" />
          </div>
          <div className="hidden sm:block font-display text-xs font-bold text-primary whitespace-nowrap">
            {lang === "fr" ? "Labo immersif" : "Immersive Lab"}
          </div>
          <span className="hidden sm:inline text-muted-foreground/40 text-xs">·</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider hidden sm:inline">
            {role}
          </span>
          {titleExtra && (
            <div className="flex items-center gap-2 min-w-0 overflow-x-auto pl-2 sm:border-l border-border/60 ml-1">
              {titleExtra}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 min-w-0">
          {rightExtra}
          <Link
            to={exitTo}
            title={exitLabel}
            aria-label={exitLabel}
            className="h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-md border hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>
      <div className="flex-1 min-h-0 overflow-auto">{children}</div>
    </div>
  );
};

export default LaboShell;
