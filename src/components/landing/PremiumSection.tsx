import { motion } from "framer-motion";
import { Check, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

const PremiumSection = () => {
  const { lang } = useLanguage();
  const tr = translations.premium;

  return (
    <section className="py-24 bg-secondary">
      <div className="container">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <span className="text-sm font-medium text-accent uppercase tracking-widest">{t(tr.badge, lang)}</span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold mt-3 mb-4">
              {t(tr.titleStart, lang)}<span className="text-gradient-gold">{t(tr.titleHighlight, lang)}</span>
            </h2>
            <p className="text-muted-foreground text-lg mb-8 leading-relaxed">{t(tr.description, lang)}</p>
            <div className="space-y-4 mb-8">
              {tr.features.map((feature, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Check className="h-3.5 w-3.5 text-accent-foreground" />
                  </div>
                  <span className="text-foreground">{t(feature, lang)}</span>
                </div>
              ))}
            </div>
            <Button variant="gold" size="lg" className="group">
              <Crown className="mr-2 h-5 w-5" />
              {t(tr.startTrial, lang)}
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="bg-card rounded-2xl border shadow-elevated p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-10 w-10 rounded-full bg-gradient-gold flex items-center justify-center">
                  <Crown className="h-5 w-5 text-foreground" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg">{t(tr.cardTitle, lang)}</h3>
                  <p className="text-muted-foreground text-sm">{t(tr.cardSubtitle, lang)}</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                  <span className="text-sm">{t(tr.aiStudyScore, lang)}</span>
                  <span className="font-display font-bold text-primary">94/100</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                  <span className="text-sm">{t(tr.examReadiness, lang)}</span>
                  <span className="font-display font-bold text-primary">87%</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                  <span className="text-sm">{t(tr.predictedGrade, lang)}</span>
                  <span className="font-display font-bold text-accent">A</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                  <span className="text-sm">{t(tr.topicsMastered, lang)}</span>
                  <span className="font-display font-bold text-blue-accent">42/50</span>
                </div>
              </div>
            </div>
            <div className="pointer-events-none absolute -top-4 right-0 sm:-right-4 h-24 w-24 rounded-full bg-accent/10 animate-float" />
            <div className="pointer-events-none absolute -bottom-4 left-0 sm:-left-4 h-16 w-16 rounded-full bg-primary/10 animate-float" style={{ animationDelay: "2s" }} />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default PremiumSection;
