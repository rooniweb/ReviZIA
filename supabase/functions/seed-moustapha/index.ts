// Edge function one-shot : seed Moustapha FALL (élève démo 4ème)
// Idempotent — safe à re-runner.
// POST /functions/v1/seed-moustapha  (aucun body requis)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const EMAIL = "moustapha.fall@revizia.demo";
const PASSWORD = "MoustaphaFall4e!";
const DISPLAY_NAME = "Moustapha FALL";
const SCHOOL_NAME = "CEM Unité 19 des Parcelles Assainies";
const SCHOOL_CODE = "CEM-U19-PA";
const SCHOOL_CITY = "Dakar";
const CLASS_LEVEL = "Quatrième";
const CLASS_GROUPE = "A";
const CLASS_NAME = "Quatrième A";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // 1. School (idempotent by code)
    let schoolId: string;
    const { data: existingSchool } = await supabase
      .from("schools")
      .select("id")
      .eq("code", SCHOOL_CODE)
      .maybeSingle();

    if (existingSchool) {
      schoolId = existingSchool.id;
    } else {
      const { data: newSchool, error: schoolErr } = await supabase
        .from("schools")
        .insert({
          name: SCHOOL_NAME,
          code: SCHOOL_CODE,
          type: "college",
          city: SCHOOL_CITY,
          region: "Dakar",
          is_verified: true,
          verified_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (schoolErr) throw schoolErr;
      schoolId = newSchool.id;
    }

    // 2. Auth user (idempotent)
    let userId: string | undefined;
    const { data: list } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
    const existingUser = list?.users?.find((u) => u.email === EMAIL);

    if (existingUser) {
      userId = existingUser.id;
    } else {
      const { data: created, error: authErr } = await supabase.auth.admin.createUser({
        email: EMAIL,
        password: PASSWORD,
        email_confirm: true,
        user_metadata: { display_name: DISPLAY_NAME },
      });
      if (authErr) throw authErr;
      userId = created.user!.id;
    }

    // 3. Profile — ensure display_name, school
    await supabase
      .from("profiles")
      .update({ display_name: DISPLAY_NAME, school: SCHOOL_NAME, school_id: schoolId })
      .eq("user_id", userId);

    // ensure student role
    await supabase
      .from("user_roles")
      .upsert({ user_id: userId, role: "student" }, { onConflict: "user_id,role" });

    // 4. Class (idempotent — one 4ème A per school)
    let classId: string;
    const { data: existingClass } = await supabase
      .from("classes")
      .select("id")
      .eq("school_id", schoolId)
      .eq("level", CLASS_LEVEL)
      .eq("groupe", CLASS_GROUPE)
      .maybeSingle();

    if (existingClass) {
      classId = existingClass.id;
    } else {
      const inviteCode = "U19" + Math.random().toString(36).slice(2, 8).toUpperCase();
      const { data: newClass, error: classErr } = await supabase
        .from("classes")
        .insert({
          name: CLASS_NAME,
          level: CLASS_LEVEL,
          groupe: CLASS_GROUPE,
          school: SCHOOL_NAME,
          school_id: schoolId,
          invite_code: inviteCode,
          is_active: true,
          created_by: userId,
        })
        .select("id")
        .single();
      if (classErr) throw classErr;
      classId = newClass.id;
    }

    // 5. Class membership
    await supabase
      .from("class_members")
      .upsert({ class_id: classId, student_id: userId }, { onConflict: "class_id,student_id" });

    return new Response(
      JSON.stringify({
        ok: true,
        credentials: { email: EMAIL, password: PASSWORD },
        userId,
        schoolId,
        classId,
        className: CLASS_NAME,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
