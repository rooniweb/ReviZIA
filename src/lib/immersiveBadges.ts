import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type ImmersiveBadgeType =
  | "first_quiz"        // premier quiz réussi (score > 0)
  | "explorer"          // tous les hotspots trouvés
  | "speedrunner"       // speedrun < 45s
  | "tour_complete"     // visite guidée terminée
  | "perfect_quiz";     // 100% au quiz

const LABELS: Record<ImmersiveBadgeType, { emoji: string; name: string }> = {
  first_quiz:     { emoji: "🎯", name: "Premier défi" },
  explorer:       { emoji: "🗺️", name: "Explorateur" },
  speedrunner:    { emoji: "⚡", name: "Vif comme l'éclair" },
  tour_complete:  { emoji: "🎧", name: "Élève attentif" },
  perfect_quiz:   { emoji: "🏆", name: "Sans-faute" },
};

/**
 * Awards a badge (idempotent via unique constraint). Shows a toast on first unlock.
 */
export async function awardBadge(
  chapterId: string,
  badgeType: ImmersiveBadgeType,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  try {
    const { data, error } = await supabase.rpc("award_immersive_badge", {
      _chapter_id: chapterId,
      _badge_type: badgeType,
      _metadata: metadata as never,
    });
    if (error) { console.warn("[badge] rpc failed:", error.message); return; }
    if (data === true) {
      const b = LABELS[badgeType];
      toast.success(`${b.emoji} Badge débloqué : ${b.name}`);
    }
  } catch (e) {
    console.warn("[badge] failed:", e);
  }
}

export interface UserBadge {
  chapter_id: string;
  badge_type: ImmersiveBadgeType;
  metadata: Record<string, unknown>;
  earned_at: string;
}

export async function fetchUserBadges(userId: string): Promise<UserBadge[]> {
  const { data, error } = await supabase
    .from("immersive_badges")
    .select("chapter_id, badge_type, metadata, earned_at")
    .eq("user_id", userId)
    .order("earned_at", { ascending: false });
  if (error) { console.warn("[badge] fetch failed:", error.message); return []; }
  return (data ?? []) as UserBadge[];
}

export function badgeLabel(type: ImmersiveBadgeType) {
  return LABELS[type] ?? { emoji: "🎖️", name: type };
}
