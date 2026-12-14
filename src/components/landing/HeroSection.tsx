import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ArrowRight, GraduationCap, Building2 } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.15, duration: 0.6, ease: "easeOut" as const },
  }),
};

const HeroSection = () => {
  const { lang } = useLanguage();
  const tr = translations.hero;

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      <div className="absolute inset-0">
        <img src={heroBg} alt="Future of African education" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-hero opacity-85" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/50" />
      </div>

      <div className="container relative z-10 py-32">
        <motion.div initial="hidden" animate="visible" className="max-w-3xl">
          <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 mb-8">
            <span className="h-2 w-2 rounded-full bg-gold animate-pulse-gold" />
            <span className="text-sm font-medium text-gold-light">{t(tr.badge, lang)}</span>
          </motion.div>

          <motion.h1 variants={fadeUp} custom={1} className="text-4xl sm:text-5xl md:text-7xl break-words font-display font-bold text-primary-foreground leading-tight mb-6">
            {t(tr.titleStart, lang)}
            <span className="text-gradient-gold">{t(tr.titleHighlight, lang)}</span>
          </motion.h1>

          <motion.p variants={fadeUp} custom={2} className="text-lg md:text-xl text-primary-foreground/80 max-w-2xl mb-10 leading-relaxed">
            {t(tr.description, lang)}
          </motion.p>

          <motion.div variants={fadeUp} custom={3} className="flex flex-wrap gap-4">
            <Button variant="gold" size="lg" className="group">
              <GraduationCap className="mr-2 h-5 w-5" />
              {t(tr.startFree, lang)}
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button variant="hero" size="lg">
              <Building2 className="mr-2 h-5 w-5" />
              {t(tr.bringToSchool, lang)}
            </Button>
          </motion.div>

          <motion.div variants={fadeUp} custom={4} className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 sm:gap-8 text-primary-foreground/60 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-xl sm:text-2xl text-gold">5K+</span>
              <span>{t(tr.students, lang)}</span>
            </div>
            <div className="hidden sm:block h-8 w-px bg-primary-foreground/20" />
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-xl sm:text-2xl text-gold">120+</span>
              <span>{t(tr.schools, lang)}</span>
            </div>
            <div className="hidden sm:block h-8 w-px bg-primary-foreground/20" />
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-xl sm:text-2xl text-gold">98%</span>
              <span>{t(tr.passRate, lang)}</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
