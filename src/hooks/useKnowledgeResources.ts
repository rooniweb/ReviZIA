import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { KnowledgeResource, ResourceKind, ResourceScope } from "@/features/knowledge/demoCatalog";

export type KnowledgeRow = {
  id: string;
  owner_id: string;
  scope: ResourceScope;
  subject: string;
  kind: ResourceKind;
  title: string;
  description: string;
  author: string;
  file_url: string | null;
  minutes: number;
  class_id: string | null;
  school_id: string | null;
  created_at: string;
  updated_at: string;
};

const db = () => (supabase as any).from("knowledge_resources");

export const toResource = (r: KnowledgeRow): KnowledgeResource => ({
  id: r.id,
  title: r.title,
  description: r.description,
  subject: r.subject,
  scope: r.scope,
  kind: r.kind,
  author: r.author || "—",
  updatedAt: r.updated_at,
  minutes: r.minutes,
});

/** Ressources persistées pour un module (toutes bases confondues, filtrées par RLS). */
export const useKnowledgeResources = (subject?: string) =>
  useQuery({
    queryKey: ["knowledge-resources", subject ?? "all"],
    queryFn: async () => {
      let q = db().select("*").order("updated_at", { ascending: false });
      if (subject) q = q.eq("subject", subject);
      const { data, error } = await q;
      if (error) throw error;
      return ((data ?? []) as KnowledgeRow[]).map(toResource);
    },
  });

export type NewResource = {
  subject: string;
  scope: ResourceScope;
  kind: ResourceKind;
  title: string;
  description?: string;
  author?: string;
  file_url?: string | null;
  minutes?: number;
  class_id?: string | null;
  school_id?: string | null;
};

export const useAddKnowledgeResources = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rows: NewResource[]) => {
      const { data: auth } = await supabase.auth.getUser();
      const owner_id = auth.user?.id;
      if (!owner_id) throw new Error("not authenticated");
      const { error } = await db().insert(rows.map((r) => ({ ...r, owner_id })));
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["knowledge-resources"] }),
  });
};

/** Fil de discussion d'un ticket de module. */
export type TicketMessage = {
  id: string;
  ticket_key: string;
  subject: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
};

export const useTicketMessages = (ticketKey?: string) =>
  useQuery({
    queryKey: ["ticket-messages", ticketKey],
    enabled: !!ticketKey,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("knowledge_ticket_messages")
        .select("*")
        .eq("ticket_key", ticketKey)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as TicketMessage[];
    },
  });

export const usePostTicketMessage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { ticketKey: string; subject: string; body: string; authorName: string }) => {
      const { data: auth } = await supabase.auth.getUser();
      const author_id = auth.user?.id;
      if (!author_id) throw new Error("not authenticated");
      const { error } = await (supabase as any).from("knowledge_ticket_messages").insert({
        ticket_key: v.ticketKey,
        subject: v.subject,
        body: v.body,
        author_name: v.authorName,
        author_id,
      });
      if (error) throw error;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ["ticket-messages", v.ticketKey] }),
  });
};
