import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Swords, Search, Globe, User, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

interface BotStudent {
  id: string;
  display_name: string;
  avatar_emoji: string;
  school: string;
  class_name: string;
  region: string;
  level: number;
  total_xp: number;
}

const getCountryFromRegion = (region: string) => {
  if (region.includes(" - ")) return region.split(" - ")[1];
  return "Sénégal";
};

const getFlagFromRegion = (region: string) => {
  if (region?.includes("Mali")) return "🇲🇱";
  if (region?.includes("Ghana")) return "🇬🇭";
  if (region?.includes("Guinée")) return "🇬🇳";
  if (region?.includes("Burkina")) return "🇧🇫";
  if (region?.includes("Côte d'Ivoire")) return "🇨🇮";
  if (region?.includes("Mauritanie")) return "🇲🇷";
  if (region?.includes("Nigéria")) return "🇳🇬";
  if (region?.includes("Gambie")) return "🇬🇲";
  return "🇸🇳";
};

interface OpponentSelectorProps {
  onSelectOpponent: (bot: BotStudent) => void;
  onRandomSearch: () => void;
  searching: boolean;
}

const OpponentSelector = ({ onSelectOpponent, onRandomSearch, searching }: OpponentSelectorProps) => {
  const { lang } = useLanguage();
  const tr = translations.battle;
  const [bots, setBots] = useState<BotStudent[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showList, setShowList] = useState(false);

  useEffect(() => {
    const fetchBots = async () => {
      const { data } = await supabase.from("bot_students").select("*").order("total_xp", { ascending: false });
      if (data) setBots(data as BotStudent[]);
    };
    fetchBots();
  }, []);

  const filtered = bots.filter((b) =>
    b.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.school.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.region.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Button variant="gold" size="lg" onClick={onRandomSearch} disabled={searching} className="w-full text-lg">
        <Search className="mr-2 h-5 w-5" />
        {searching ? t(tr.searching, lang) : t(tr.randomOpponent, lang)}
      </Button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t" /></div>
        <div className="relative flex justify-center"><span className="bg-background px-3 text-sm text-muted-foreground">{t(tr.orChoose, lang)}</span></div>
      </div>

      <Button variant="outline" size="lg" onClick={() => setShowList(!showList)} className="w-full">
        <Globe className="mr-2 h-5 w-5" />
        {showList ? t(tr.hideList, lang) : t(tr.chooseOpponent, lang)}
      </Button>

      {showList && (
        <div className="space-y-3 animate-slide-up">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t(tr.searchPlaceholder, lang)}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {filtered.map((bot) => {
              const country = getCountryFromRegion(bot.region);
              const flag = getFlagFromRegion(bot.region);

              return (
                <div
                  key={bot.id}
                  className="flex items-center gap-3 p-3 rounded-xl border bg-card hover:border-primary/30 hover:bg-secondary/50 transition-all cursor-pointer group"
                  onClick={() => onSelectOpponent(bot)}
                >
                  <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-xl shrink-0">
                    {flag}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-display font-semibold text-sm truncate">{bot.display_name}</p>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent/10 text-accent font-medium flex items-center gap-0.5">
                        {flag} {country}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{bot.school} · {bot.class_name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-display font-bold text-primary">{t(tr.level, lang)} {bot.level}</p>
                    <p className="text-[10px] text-muted-foreground">{bot.total_xp.toLocaleString()} XP</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link
                      to={`/student/player/${bot.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-muted-foreground hover:text-primary transition-colors p-1"
                      title={t(translations.rankings.viewProfile, lang)}
                    >
                      <User className="h-4 w-4" />
                    </Link>
                    <Swords className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default OpponentSelector;