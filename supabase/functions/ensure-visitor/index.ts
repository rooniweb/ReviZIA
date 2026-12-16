import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

// Public bootstrap for exactly one shared demo account. No caller-supplied identity,
// roles, password resets, account listing, or private information are permitted.
const EMAIL = "visiteur@revizia.demo";
const PASSWORD = "ReviziaVisiteur2026!";

const reply = (status: number, body: object) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });
  if (new URL(req.url).search) return reply(400, { error: "No parameters accepted" });
  const text = await req.text();
  if (text.trim() !== "" && text.trim() !== "{}") return reply(400, { error: "No parameters accepted" });

  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return reply(503, { error: "Visitor setup unavailable" });

  try {
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await admin.auth.admin.createUser({
      email: EMAIL,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: "Visiteur RéviZIA" },
      app_metadata: { shared_visitor: true },
    });
    // Unique email makes retries/concurrent calls safe. Never alter an existing user.
    if (error && error.code !== "email_exists" && error.code !== "user_already_exists") {
      return reply(503, { error: "Visitor setup unavailable" });
    }
    return reply(200, { ok: true });
  } catch {
    return reply(503, { error: "Visitor setup unavailable" });
  }
});