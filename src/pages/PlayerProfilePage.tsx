import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { Trophy, Swords, Target, Zap, Star, ArrowLeft, Globe, School, MapPin, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

interface PlayerData {
  id: string;
  display_name: string;
  avatar_emoji: string | null;
  school: string;
  class_name: string;
  region: string;
  level: number;
  total_xp: number;
  battles_won: number;
  battles_played: number;
  is_bot: boolean;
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

const PlayerProfilePage = () => {
  const { id } = useParams<{ id: string }>();
  const { lang } = useLanguage();
  const tr = translations.playerProfile;
  const [player, setPlayer] = useState<PlayerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [rank, setRank] = useState<number>(0);

  const getRankTitle = (level: number) => {
    if (level >= 20) return { title: t(tr.rankLegend, lang), color: "text-accent" };
    if (level >= 15) return { title: t(tr.rankMaster, lang), color: "text-primary" };
    if (level >= 10) return { title: t(tr.rankExpert, lang), color: "text-blue-500" };
    if (level >= 5) return { title: t(tr.rankChallenger, lang), color: "text-green-500" };
    return { title: t(tr.rankBeginner, lang), color: "text-muted-foreground" };
  };

  useEffect(() => {
    if (id) fetchPlayer(id);
  }, [id]);

  const fetchPlayer = async (playerId: string) => {
    const { data: bot } = await supabase
      .from("bot_students")
      .select("*")
      .eq("id", playerId)
      .maybeSingle();

    if (bot) {
      setPlayer({
        id: bot.id,
        display_name: bot.display_name,
        avatar_emoji: bot.avatar_emoji,
        school: bot.school,
        class_name: bot.class_name,
        region: bot.region,
        level: bot.level || 1,
        total_xp: bot.total_xp || 0,
        battles_won: bot.battles_won || 0,
        battles_played: bot.battles_played || 0,
        is_bot: true,
      });
    }

    const { data: lb } = await supabase
      .from("leaderboard_public" as any)
      .select("*")
      .order("total_xp", { ascending: false });

    if (lb) {
      const idx = (lb as any[]).findIndex((e: any) => e.bot_id === playerId || e.id === playerId);
      setRank(idx >= 0 ? idx + 1 : 0);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <DashboardLayout role="student">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (!player) {
    return (
      <DashboardLayout role="student">
        <div className="text-center py-20">
          <p className="text-muted-foreground">{t(tr.notFound, lang)}</p>
          <Link to="/student/rankings">
            <Button variant="outline" className="mt-4"><ArrowLeft className="mr-2 h-4 w-4" /> {t(tr.back, lang)}</Button>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const winRate = player.battles_played > 0 ? Math.round((player.battles_won / player.battles_played) * 100) : 0;
  const xpProgress = ((player.total_xp % 500) / 500) * 100;
  const country = getCountryFromRegion(player.region);
  const flag = getFlagFromRegion(player.region);
  const rankInfo = getRankTitle(player.level);
  const losses = player.battles_played - player.battles_won;

  return (
    <DashboardLayout role="student">
      <Link to="/student/rankings" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
        <ArrowLeft className="h-4 w-4" /> {t(tr.backToRankings, lang)}
      </Link>

      {/* Hero Card */}
      <div className="relative bg-card rounded-2xl border overflow-hidden shadow-card mb-6">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
        <div className="relative p-8">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative">
              <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-5xl shadow-lg">
                {flag}
              </div>
              <div className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full bg-card border-2 border-accent flex items-center justify-center text-xs font-display font-bold">
                {player.level}
              </div>
            </div>

            <div className="text-center sm:text-left flex-1">
              <h1 className="font-display text-3xl font-bold">{player.display_name}</h1>
              <p className={`font-display font-semibold ${rankInfo.color} text-sm mt-1`}>
                <Star className="h-3.5 w-3.5 inline mr-1" />{rankInfo.title}
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">{flag} {country}</span>
                <span className="flex items-center gap-1"><School className="h-3.5 w-3.5" />{player.school}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{player.class_name}</span>
              </div>
            </div>

            {rank > 0 && (
              <div className="bg-gradient-to-br from-accent/20 to-accent/5 rounded-2xl p-5 text-center border border-accent/20">
                <Trophy className="h-6 w-6 text-accent mx-auto mb-1" />
                <p className="text-3xl font-display font-bold">#{rank}</p>
                <p className="text-xs text-muted-foreground">{t(tr.ranking, lang)}</p>
              </div>
            )}
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-muted-foreground">{t(tr.levelLabel, lang)} {player.level}</span>
              <span className="font-display font-bold text-primary">{player.total_xp.toLocaleString()} XP</span>
              <span className="text-muted-foreground">{t(tr.levelLabel, lang)} {player.level + 1}</span>
            </div>
            <Progress value={xpProgress} className="h-2.5" />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-card rounded-xl border p-5 text-center shadow-card">
          <Swords className="h-6 w-6 text-primary mx-auto mb-2" />
          <p className="text-2xl font-display font-bold">{player.battles_played}</p>
          <p className="text-xs text-muted-foreground">{t(tr.battlesPlayed, lang)}</p>
        </div>
        <div className="bg-card rounded-xl border p-5 text-center shadow-card">
          <Trophy className="h-6 w-6 text-accent mx-auto mb-2" />
          <p className="text-2xl font-display font-bold text-accent">{player.battles_won}</p>
          <p className="text-xs text-muted-foreground">{t(tr.victories, lang)}</p>
        </div>
        <div className="bg-card rounded-xl border p-5 text-center shadow-card">
          <Target className="h-6 w-6 text-primary mx-auto mb-2" />
          <p className="text-2xl font-display font-bold">{winRate}%</p>
          <p className="text-xs text-muted-foreground">{t(tr.winRate, lang)}</p>
        </div>
        <div className="bg-card rounded-xl border p-5 text-center shadow-card">
          <Zap className="h-6 w-6 text-accent mx-auto mb-2" />
          <p className="text-2xl font-display font-bold text-primary">{player.total_xp.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">{t(tr.totalXP, lang)}</p>
        </div>
      </div>

      {/* Battle Record */}
      <div className="bg-card rounded-xl border p-6 shadow-card mb-6">
        <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" /> {t(tr.battleRecord, lang)}
        </h3>
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-muted-foreground">{t(tr.wins, lang)}</span>
              <span className="font-medium text-accent">{player.battles_won}</span>
            </div>
            <div className="h-3 rounded-full bg-secondary overflow-hidden">
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${winRate}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-muted-foreground">{t(tr.losses, lang)}</span>
              <span className="font-medium text-destructive">{losses}</span>
            </div>
            <div className="h-3 rounded-full bg-secondary overflow-hidden">
              <div className="h-full rounded-full bg-destructive/60 transition-all" style={{ width: `${player.battles_played > 0 ? 100 - winRate : 0}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Action */}
      <div className="flex gap-3">
        <Link to={`/student/battle?opponent=${player.id}`}>
          <Button variant="default" size="lg">
            <Swords className="mr-2 h-4 w-4" /> {t(tr.challengePlayer, lang)} {player.display_name}
          </Button>
        </Link>
      </div>
    </DashboardLayout>
  );
};

export default PlayerProfilePage;