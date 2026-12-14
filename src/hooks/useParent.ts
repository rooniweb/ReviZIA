import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const rpc = (name: string, args?: Record<string, unknown>) =>
  (supabase.rpc as any)(name, args ?? {});

export type ParentChild = {
  child_id: string;
  display_name: string;
  school: string;
  status: "pending" | "accepted" | "rejected";
  linked_at: string | null;
  total_xp: number;
  battles_played: number;
  avg_score: number;
  unread_alerts: number;
};

export type ChildAlert = {
  id: string;
  child_id: string;
  child_name: string;
  type: "weak_subject" | "inactivity" | "streak_broken" | "exam_risk" | "low_engagement";
  severity: "info" | "warn" | "critical";
  payload: Record<string, any>;
  read_at: string | null;
  created_at: string;
};

export const useParentChildren = () =>
  useQuery({
    queryKey: ["parent-children"],
    queryFn: async () => {
      const { data, error } = await rpc("get_parent_children");
      if (error) throw error;
      return (data ?? []) as ParentChild[];
    },
  });

export const useParentAlerts = (childId?: string) =>
  useQuery({
    queryKey: ["parent-alerts", childId ?? "all"],
    queryFn: async () => {
      const { data, error } = await rpc("get_parent_alerts", { _child: childId ?? null, _limit: 50 });
      if (error) throw error;
      return (data ?? []) as ChildAlert[];
    },
  });

export const useComputeAlerts = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await rpc("compute_child_alerts");
      if (error) throw error;
      return data as number;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["parent-alerts"] });
      qc.invalidateQueries({ queryKey: ["parent-children"] });
    },
  });
};

export const useMarkAlertRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await rpc("mark_alert_read", { _alert_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["parent-alerts"] });
      qc.invalidateQueries({ queryKey: ["parent-children"] });
    },
  });
};

export const useRedeemCode = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await rpc("parent_redeem_code", { _code: code });
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["parent-children"] }),
  });
};

// Student side
export const useGenerateInviteCode = () =>
  useMutation({
    mutationFn: async () => {
      const { data, error } = await rpc("generate_child_invite_code");
      if (error) throw error;
      return data as string;
    },
  });

export const useChildPendingLinks = (userId?: string) =>
  useQuery({
    queryKey: ["child-pending-links", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("parent_child_links" as any)
        .select("id, parent_id, status, created_at")
        .eq("child_id", userId!)
        .eq("status", "pending")
        .not("parent_id", "is", null);
      if (error) throw error;
      return data ?? [];
    },
  });

export const useRespondLink = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, accept }: { id: string; accept: boolean }) => {
      const { error } = await rpc("child_respond_link", { _link_id: id, _accept: accept });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["child-pending-links"] }),
  });
};

/** Subscribe to realtime new child_alerts for the current parent. */
export const useAlertsRealtime = (parentId?: string) => {
  const qc = useQueryClient();
  useEffect(() => {
    if (!parentId) return;
    const channel = supabase
      .channel(`alerts-${parentId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "child_alerts", filter: `parent_id=eq.${parentId}` },
        (payload) => {
          const row = payload.new as any;
          toast(
            row.severity === "critical"
              ? "⚠️ Alerte critique sur votre enfant"
              : "🔔 Nouvelle alerte sur votre enfant",
            { description: alertDescription(row) }
          );
          qc.invalidateQueries({ queryKey: ["parent-alerts"] });
          qc.invalidateQueries({ queryKey: ["parent-children"] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [parentId, qc]);
};

export const alertDescription = (a: { type: string; payload: any }) => {
  switch (a.type) {
    case "inactivity":
      return `Aucune activité depuis ${a.payload?.days ?? "plusieurs"} jours.`;
    case "exam_risk":
      return a.payload?.reason === "dropping"
        ? `Baisse de ${a.payload.avg_prev - a.payload.avg_14d} pts (14j).`
        : `Moyenne récente : ${a.payload?.avg_14d ?? "?"}% — risque d'échec.`;
    case "weak_subject":
      return `Matière faible : ${a.payload?.subject} (moyenne ${a.payload?.avg ?? "?"}%).`;
    case "streak_broken":
      return `Série de ${a.payload?.previous_streak_days ?? ""} jours rompue.`;
    case "low_engagement":
      return `Seulement ${a.payload?.sessions_14d ?? 0} sessions sur 14 jours.`;
    default:
      return "";
  }
};

export const alertLabel = (type: string) => {
  switch (type) {
    case "inactivity": return "Inactivité";
    case "exam_risk": return "Risque d'échec";
    case "weak_subject": return "Matière faible";
    case "streak_broken": return "Série rompue";
    case "low_engagement": return "Faible engagement";
    default: return type;
  }
};
