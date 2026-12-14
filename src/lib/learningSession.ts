import { supabase } from "@/integrations/supabase/client";

export type LearningSessionKind =
  | "quiz"
  | "flashcards"
  | "summary"
  | "podcast"
  | "chat"
  | "battle"
  | "immersive";

export interface RecordLearningSessionArgs {
  kind: LearningSessionKind;
  subject?: string | null;
  topic?: string | null;
  score?: number | null;
  durationSeconds?: number;
  payload?: Record<string, unknown>;
}

/**
 * Fire-and-forget: feeds analytics via the `record_learning_session` RPC.
 * Never throws — UX must not be blocked nor see errors if logging fails.
 */
export function recordLearningSession(args: RecordLearningSessionArgs): void {
  const duration =
    typeof args.durationSeconds === "number" && args.durationSeconds > 0
      ? Math.min(7200, Math.round(args.durationSeconds))
      : 0;
  const score =
    typeof args.score === "number" && args.score >= 0 && args.score <= 100
      ? Math.round(args.score)
      : null;

  void supabase
    .rpc("record_learning_session", {
      _kind: args.kind,
      _subject: args.subject ?? null,
      _topic: args.topic ?? null,
      _score: score,
      _duration_seconds: duration,
      _payload: (args.payload ?? {}) as never,
    })
    .then(({ error }) => {
      if (error) console.warn("[learning-session] rpc failed:", error.message);
    });
}
