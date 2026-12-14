import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { composeClassName } from "@/constants/levels";
import type { StudentDemo } from "./StudentBadge";
import { DEMO_STUDENT } from "./StudentBadge";

export const useStudentInfo = (): StudentDemo => {
  const { user, profile } = useAuth();

  const { data } = useQuery({
    queryKey: ["student-info", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: cm } = await supabase
        .from("class_members")
        .select("classes(level, serie, groupe, school)")
        .eq("student_id", user!.id)
        .limit(1)
        .maybeSingle();
      const cls = (cm as any)?.classes;
      return {
        level: cls ? composeClassName(cls.level, cls.serie, cls.groupe) : null,
        school: cls?.school ?? null,
      };
    },
  });

  if (!user) return DEMO_STUDENT;

  return {
    name: profile?.display_name ?? user.email?.split("@")[0] ?? "Élève",
    level: data?.level ?? "—",
    school: data?.school ?? profile?.display_name ?? "—",
    teacher: "—",
    country: "🇸🇳 Sénégal",
    xp: DEMO_STUDENT.xp,
    rank: DEMO_STUDENT.rank,
  };
};
