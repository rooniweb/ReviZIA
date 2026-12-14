import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Trophy, Medal, Crown, Flame, Swords, School, MapPin, Globe, User } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";
import { translations, t } from "@/i18n/translations";

interface LeaderboardEntry {
  id: string;
  bot_id: string | null;
  display_name: string;
  school: string;
  class_name: string;
  region: string;
  total_xp: number;
  battles_won: number;
  battles_played: number;
  is_current_user: boolean;
}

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

const getCountryFromRegion = (region: string) => {
  if (region?.includes(" - ")) return region.split(" - ")[1];
  return "Sénégal";
};

const RankingsPage = () => {
  const { lang } = useLanguage();
  const tr = translations.rankings;
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    const { data } = await supabase
      .from("leaderboard_public" as any)
      .select("*")
      .order("total_xp", { ascending: false });
    if (data) setLeaderboard(data as unknown as LeaderboardEntry[]);
    setLoading(false);
  };

  const filterBy = (key: "class_name" | "school" | "region", value?: string) => {
    if (!value) return leaderboard;
    return leaderboard.filter((e) => e[key] === value);
  };

  const userEntry = leaderboard.find((e) => e.is_current_user);
  const userClass = userEntry?.class_name || "Terminale S";
  const userSchool = userEntry?.school || "Lycée Seydina Limamoulaye";
  const userRegion = userEntry?.region || "Dakar";

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="h-5 w-5 text-accent" />;
    if (rank === 2) return <Medal className="h-5 w-5 text-muted-foreground" />;
    if (rank === 3) return <Medal className="h-5 w-5 text-amber-700" />;
    return <span className="text-sm font-display font-bold text-muted-foreground w-5 text-center">{rank}</span>;
  };

  const isInternational = (region: string) => region?.includes(" - ");
  const internationalEntries = leaderboard.filter((e) => isInternational(e.region));

  const RankingList = ({ entries, showFlag = false }: { entries: LeaderboardEntry[]; showFlag?: boolean }) => (
    <div className="space-y-2">
      {entries.length === 0 && (
        <p className="text-center text-muted-foreground py-8">{t(tr.noData, lang)}</p>
      )}
      {entries.map((entry, idx) => {
        const isUser = entry.is_current_user;
        const rank = idx + 1;
        const winRate = entry.battles_played > 0 ? Math.round((entry.battles_won / entry.battles_played) * 100) : 0;
        const flag = getFlagFromRegion(entry.region);
        const country = getCountryFromRegion(entry.region);
        const profileLink = entry.bot_id ? `/student/player/${entry.bot_id}` : null;

        return (
          <div
            key={entry.id}
            className={`flex items-center gap-4 p-4 rounded-xl border transition-colors ${
              isUser ? "bg-primary/5 border-primary/30 ring-1 ring-primary/20" : rank <= 3 ? "bg-card shadow-card" : "bg-card/50"
            }`}
          >
            <div className="w-8 flex justify-center">{getRankIcon(rank)}</div>

            <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center font-display font-bold text-sm shrink-0">
              {showFlag ? (
                <span className="text-lg">{flag}</span>
              ) : entry.bot_id ? (
                <span className="text-lg">🤖</span>
              ) : (
                entry.display_name[0]?.toUpperCase()
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-display font-semibold text-sm truncate">
                  {entry.display_name}
                  {isUser && <span className="text-primary ml-1">{t(tr.you, lang)}</span>}
                </p>
                {showFlag && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent/10 text-accent font-medium shrink-0 flex items-center gap-1">
                    {flag} {country}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {entry.school} · {entry.class_name}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right hidden sm:block">
                <p className="text-xs text-muted-foreground">{entry.battles_won}W / {entry.battles_played}B</p>
                <p className="text-xs text-muted-foreground">{winRate}% {t(tr.win, lang)}</p>
              </div>
              <div className="text-right">
                <p className="font-display font-bold text-primary">{entry.total_xp?.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">XP</p>
              </div>
              {profileLink && (
                <Link to={profileLink} className="text-muted-foreground hover:text-primary transition-colors p-1" title={t(tr.viewProfile, lang)}>
                  <User className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  if (loading) {
    return (
      <DashboardLayout role="student">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="student">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-display text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-6 w-6 text-accent" /> {t(tr.title, lang)}
          </h2>
          <p className="text-sm text-muted-foreground">{t(tr.subtitle, lang)}</p>
        </div>
        {userEntry && (
          <div className="bg-card rounded-xl border p-4 shadow-card text-center">
            <p className="text-xs text-muted-foreground">{t(tr.yourPosition, lang)}</p>
            <p className="text-2xl font-display font-bold text-primary">
              #{leaderboard.findIndex((e) => e.is_current_user) + 1 || "—"}
            </p>
            <p className="text-xs text-muted-foreground">{userEntry.total_xp.toLocaleString()} XP</p>
          </div>
        )}
      </div>

      {leaderboard.length >= 3 && (
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[1, 0, 2].map((podiumIdx) => {
            const entry = leaderboard[podiumIdx];
            const rank = podiumIdx + 1;
            const isCenter = podiumIdx === 0;
            const flag = getFlagFromRegion(entry.region);
            return (
              <div
                key={entry.id}
                className={`bg-card rounded-xl border p-4 text-center shadow-card ${isCenter ? "ring-2 ring-accent/30 -mt-4" : ""}`}
              >
                <div className="mb-2">{getRankIcon(rank)}</div>
                <div className={`h-12 w-12 mx-auto rounded-full flex items-center justify-center font-display font-bold ${isCenter ? "bg-gradient-gold text-foreground" : "bg-secondary"}`}>
                  {flag}
                </div>
                <p className="font-display font-semibold text-sm mt-2 truncate">{entry.display_name}</p>
                <p className="text-xs text-muted-foreground truncate">{entry.school}</p>
                <p className="font-display font-bold text-primary mt-1">{entry.total_xp.toLocaleString()} XP</p>
              </div>
            );
          })}
        </div>
      )}

      <Tabs defaultValue="class" className="w-full">
        <TabsList className="mb-4 flex w-full justify-start gap-1 overflow-x-auto sm:grid sm:grid-cols-5 [&>*]:shrink-0">
          <TabsTrigger value="class" className="gap-1 text-xs sm:text-sm">
            <Swords className="h-3.5 w-3.5" /> {t(tr.class, lang)}
          </TabsTrigger>
          <TabsTrigger value="school" className="gap-1 text-xs sm:text-sm">
            <School className="h-3.5 w-3.5" /> {t(tr.school, lang)}
          </TabsTrigger>
          <TabsTrigger value="region" className="gap-1 text-xs sm:text-sm">
            <MapPin className="h-3.5 w-3.5" /> {t(tr.regional, lang)}
          </TabsTrigger>
          <TabsTrigger value="national" className="gap-1 text-xs sm:text-sm">
            <Globe className="h-3.5 w-3.5" /> {t(tr.national, lang)}
          </TabsTrigger>
          <TabsTrigger value="international" className="gap-1 text-xs sm:text-sm">
            <Globe className="h-3.5 w-3.5" /> {t(tr.international, lang)}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="class">
          <div className="mb-3 px-1">
            <p className="text-sm text-muted-foreground">{t(tr.classRanking, lang)} <span className="font-medium text-foreground">{userClass}</span></p>
          </div>
          <RankingList entries={filterBy("class_name", userClass)} />
        </TabsContent>

        <TabsContent value="school">
          <div className="mb-3 px-1">
            <p className="text-sm text-muted-foreground">{t(tr.schoolRanking, lang)} <span className="font-medium text-foreground">{userSchool}</span></p>
          </div>
          <RankingList entries={filterBy("school", userSchool)} />
        </TabsContent>

        <TabsContent value="region">
          <div className="mb-3 px-1">
            <p className="text-sm text-muted-foreground">{t(tr.regionalRanking, lang)} <span className="font-medium text-foreground">{userRegion}</span></p>
          </div>
          <RankingList entries={filterBy("region", userRegion)} />
        </TabsContent>

        <TabsContent value="national">
          <div className="mb-3 px-1">
            <p className="text-sm text-muted-foreground">{t(tr.nationalRanking, lang)}</p>
          </div>
          <RankingList entries={leaderboard} />
        </TabsContent>

        <TabsContent value="international">
          <div className="mb-3 px-1">
            <p className="text-sm text-muted-foreground">{t(tr.internationalRanking, lang)}</p>
          </div>
          <RankingList entries={internationalEntries} showFlag />
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default RankingsPage;