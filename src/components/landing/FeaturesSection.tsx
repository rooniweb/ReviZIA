import { motion } from "framer-motion";
import { Brain, BarChart3, Sparkles, Mic, FileText, Zap, Shield, Globe } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

const icons = [Brain, BarChart3, Sparkles, Mic, FileText, Zap, Shield, Globe];
const accents = ["primary", "blue-accent", "accent", "accent", "primary", "blue-accent", "primary", "accent"];

const accentColors: Record<string, string> = {
  primary: "bg-primary/10 text-primary",
  "blue-accent": "bg-blue-accent/10 text-blue-accent",
  accent: "bg-accent/20 text-accent-foreground",
};

const FeaturesSection = () => {
  const { lang } = useLanguage();
  const tr = translations.features;

  return (
    <section className="py-24">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-sm font-medium text-accent uppercase tracking-widest">{t(tr.badge, lang)}</span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold mt-3 mb-4">{t(tr.title, lang)}</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">{t(tr.description, lang)}</p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {tr.items.map((feature, i) => {
            const Icon = icons[i];
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="group bg-card rounded-xl p-6 shadow-card hover:shadow-card-hover transition-all border hover:-translate-y-1"
              >
                <div className={`h-12 w-12 rounded-lg flex items-center justify-center mb-4 ${accentColors[accents[i]]}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{t(feature.title, lang)}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{t(feature.description, lang)}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
