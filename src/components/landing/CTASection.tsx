import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, GraduationCap, Building2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

const CTASection = () => {
  const { lang } = useLanguage();
  const tr = translations.cta;

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-hero" />
      <div className="container relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-primary-foreground mb-6">{t(tr.title, lang)}</h2>
          <p className="text-lg text-primary-foreground/80 max-w-2xl mx-auto mb-10">{t(tr.description, lang)}</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button variant="gold" size="lg" className="group">
              <GraduationCap className="mr-2 h-5 w-5" />
              {t(tr.startFree, lang)}
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button variant="hero" size="lg">
              <Building2 className="mr-2 h-5 w-5" />
              {t(tr.bringToSchool, lang)}
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CTASection;
