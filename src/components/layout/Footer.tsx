import { GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

const Footer = () => {
  const { lang } = useLanguage();
  const tr = translations.footer;

  return (
    <footer className="bg-green-dark text-primary-foreground py-16">
      <div className="container">
        <div className="grid md:grid-cols-4 gap-8 mb-12">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-9 w-9 rounded-lg bg-gradient-gold flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-foreground" />
              </div>
              <span className="font-display font-bold text-xl">RéviZIA</span>
            </div>
            <p className="text-primary-foreground/60 text-sm leading-relaxed">{t(tr.description, lang)}</p>
          </div>
          <div>
            <h4 className="font-display font-semibold mb-4">{t(tr.platform, lang)}</h4>
            <div className="space-y-2 text-sm text-primary-foreground/60">
              <Link to="/student" className="block hover:text-primary-foreground transition-colors">{t(tr.studentSpace, lang)}</Link>
              <Link to="/teacher" className="block hover:text-primary-foreground transition-colors">{t(tr.teacherDashboard, lang)}</Link>
              <Link to="/admin" className="block hover:text-primary-foreground transition-colors">{t(tr.adminDashboard, lang)}</Link>
            </div>
          </div>
          <div>
            <h4 className="font-display font-semibold mb-4">{t(tr.resources, lang)}</h4>
            <div className="space-y-2 text-sm text-primary-foreground/60">
              <a href="#" className="block hover:text-primary-foreground transition-colors">{t(tr.documentation, lang)}</a>
              <a href="#" className="block hover:text-primary-foreground transition-colors">{t(tr.apiReference, lang)}</a>
              <a href="#" className="block hover:text-primary-foreground transition-colors">{t(tr.helpCenter, lang)}</a>
            </div>
          </div>
          <div>
            <h4 className="font-display font-semibold mb-4">{t(tr.company, lang)}</h4>
            <div className="space-y-2 text-sm text-primary-foreground/60">
              <a href="#" className="block hover:text-primary-foreground transition-colors">{t(tr.about, lang)}</a>
              <a href="#" className="block hover:text-primary-foreground transition-colors">{t(tr.careers, lang)}</a>
              <a href="#" className="block hover:text-primary-foreground transition-colors">{t(tr.contact, lang)}</a>
            </div>
          </div>
        </div>
        <div className="border-t border-primary-foreground/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-primary-foreground/40">
          <p>{t(tr.copyright, lang)}</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-primary-foreground transition-colors">{t(tr.privacy, lang)}</a>
            <a href="#" className="hover:text-primary-foreground transition-colors">{t(tr.terms, lang)}</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
