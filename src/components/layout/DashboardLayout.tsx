import { ReactNode, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, BookOpen, FileText, Brain, BarChart3,
  Trophy, Settings, LogOut, GraduationCap, Users, School, Globe, Swords, Menu, X, Bell, Heart, Sparkles, Microscope, NotebookPen, Library, PanelLeftClose, PanelLeftOpen
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";
import { useAuth } from "@/contexts/AuthContext";

interface DashboardLayoutProps {
  children: ReactNode;
  role: "student" | "teacher" | "admin" | "parent" | "school_admin";
}

const DashboardLayout = ({ children, role }: DashboardLayoutProps) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [railHidden, setRailHidden] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, toggleLang } = useLanguage();
  const { profile, signOut } = useAuth();
  const tr = translations.dashboard;

  const studentLinks = [
    { to: "/student", icon: LayoutDashboard, label: t(tr.dashboard, lang) },
    { to: "/student/workspace", icon: NotebookPen, label: lang === "fr" ? "Espace de travail" : "Workspace" },
    { to: "/student/knowledge", icon: Library, label: lang === "fr" ? "Base de connaissances" : "Knowledge base" },
    { to: "/student/documents", icon: FileText, label: t(tr.documents, lang) },
    { to: "/student/quiz", icon: Brain, label: t(tr.quiz, lang) },
    { to: "/student/battle", icon: Swords, label: lang === "fr" ? "Battle" : "Battle" },
    { to: "/student/immersive", icon: Microscope, label: lang === "fr" ? "Labo immersif" : "Immersive Lab" },
    { to: "/lab-sandbox", icon: Sparkles, label: lang === "fr" ? "↳ Sandbox" : "↳ Sandbox", indent: true },
    { to: "/student/classes", icon: School, label: lang === "fr" ? "Mes classes" : "My classes" },
    { to: "/student/assignments", icon: BookOpen, label: lang === "fr" ? "Mes devoirs" : "My assignments" },
    { to: "/student/rankings", icon: Trophy, label: lang === "fr" ? "Classement" : "Rankings" },
  ];

  const teacherLinks = [
    { to: "/teacher", icon: LayoutDashboard, label: t(tr.dashboard, lang) },
    { to: "/teacher/classes", icon: School, label: lang === "fr" ? "Mes classes" : "My classes" },
    { to: "/teacher/knowledge", icon: Library, label: lang === "fr" ? "Base du professeur" : "Teacher library" },
    { to: "/teacher/immersive", icon: Microscope, label: lang === "fr" ? "Labo immersif" : "Immersive Lab" },
    { to: "/teacher", icon: Brain, label: t(tr.assignments, lang) },
    { to: "/teacher", icon: BarChart3, label: t(tr.performance, lang) },
  ];


  const adminLinks = [
    { to: "/admin", icon: LayoutDashboard, label: t(tr.dashboard, lang) },
    { to: "/admin/schools", icon: School, label: lang === "fr" ? "Établissements" : "Schools" },
    { to: "/admin/classes", icon: GraduationCap, label: lang === "fr" ? "Classes" : "Classes" },
    { to: "/admin", icon: Users, label: t(tr.users, lang) },
    { to: "/admin", icon: BarChart3, label: t(tr.analytics, lang) },
  ];

  const schoolAdminLinks = [
    { to: "/school-admin", icon: LayoutDashboard, label: lang === "fr" ? "Mon établissement" : "My school" },
  ];

  const parentLinks = [
    { to: "/parent", icon: LayoutDashboard, label: t(tr.dashboard, lang) },
    { to: "/parent", icon: Heart, label: lang === "fr" ? "Mes enfants" : "My children" },
    { to: "/parent", icon: Bell, label: lang === "fr" ? "Alertes" : "Alerts" },
  ];

  const roleConfig = {
    student: { links: studentLinks, title: t(tr.studentSpace, lang) },
    teacher: { links: teacherLinks, title: t(tr.teacherDashboard, lang) },
    admin: { links: adminLinks, title: t(tr.adminDashboard, lang) },
    school_admin: { links: schoolAdminLinks, title: lang === "fr" ? "Espace Établissement" : "School Space" },
    parent: { links: parentLinks, title: lang === "fr" ? "Espace Parent" : "Parent Space" },
  };

  const config = roleConfig[role];

  return (
    <div className="min-h-screen flex bg-secondary">
      <aside
        className={`hidden lg:flex flex-col bg-sidebar text-sidebar-foreground overflow-hidden transition-all duration-300 ${
          railHidden ? "w-0" : "w-64"
        }`}
      >
        <div className="p-6 border-b border-sidebar-border">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-gradient-gold flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-foreground" />
            </div>
            <div>
              <span className="font-display font-bold text-lg">RéviZIA</span>
              <p className="text-xs text-sidebar-foreground/60">{config.title}</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {config.links.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.label}
                to={link.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                }`}
              >
                <link.icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border space-y-1">
          <button
            onClick={toggleLang}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 w-full"
          >
            <Globe className="h-4 w-4" />
            {lang === "fr" ? "English" : "Français"}
          </button>
          <button className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 w-full">
            <Settings className="h-4 w-4" />
            {t(tr.settings, lang)}
          </button>
          <button
            onClick={async () => { await signOut(); navigate("/"); }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 w-full"
          >
            <LogOut className="h-4 w-4" />
            {lang === "fr" ? "Déconnexion" : "Sign Out"}
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <header className="bg-card border-b px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md hover:bg-accent"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={() => setRailHidden((v) => !v)}
              aria-label={lang === "fr" ? "Masquer le menu" : "Toggle menu"}
              className="hidden lg:block p-1.5 rounded-md hover:bg-accent"
            >
              {railHidden ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            </button>
            <h1 className="font-display font-bold text-lg sm:text-xl">{config.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">{profile?.display_name}</span>
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold">
              {profile?.display_name?.[0]?.toUpperCase() || "U"}
            </div>
          </div>
        </header>
        <div className="p-4 sm:p-6">{children}</div>
      </main>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 flex flex-col bg-sidebar text-sidebar-foreground shadow-xl animate-in slide-in-from-left duration-300">
            <div className="p-6 border-b border-sidebar-border flex items-center justify-between">
              <Link to="/" className="flex items-center gap-2" onClick={() => setMobileOpen(false)}>
                <div className="h-9 w-9 rounded-lg bg-gradient-gold flex items-center justify-center">
                  <GraduationCap className="h-5 w-5 text-foreground" />
                </div>
                <div>
                  <span className="font-display font-bold text-lg">RéviZIA</span>
                  <p className="text-xs text-sidebar-foreground/60">{config.title}</p>
                </div>
              </Link>
              <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-md hover:bg-sidebar-accent">
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {config.links.map((link) => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.label}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                        : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                    }`}
                  >
                    <link.icon className="h-4 w-4" />
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-sidebar-border space-y-1">
              <button
                onClick={toggleLang}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 w-full"
              >
                <Globe className="h-4 w-4" />
                {lang === "fr" ? "English" : "Français"}
              </button>
              <button className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 w-full">
                <Settings className="h-4 w-4" />
                {t(tr.settings, lang)}
              </button>
              <button
                onClick={async () => { await signOut(); navigate("/"); }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 w-full"
              >
                <LogOut className="h-4 w-4" />
                {lang === "fr" ? "Déconnexion" : "Sign Out"}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default DashboardLayout;
