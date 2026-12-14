import { motion } from "framer-motion";
import { AlertTriangle, BookX, TrendingDown, Users } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

const icons = [BookX, TrendingDown, Users, AlertTriangle];

const ProblemSection = () => {
  const { lang } = useLanguage();
  const tr = translations.problem;

  return (
    <section className="py-24 bg-secondary">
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
          {tr.items.map((problem, i) => {
            const Icon = icons[i];
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-card rounded-xl p-6 shadow-card hover:shadow-card-hover transition-shadow border"
              >
                <div className="h-12 w-12 rounded-lg bg-destructive/10 flex items-center justify-center mb-4">
                  <Icon className="h-6 w-6 text-destructive" />
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{t(problem.title, lang)}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{t(problem.description, lang)}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ProblemSection;
