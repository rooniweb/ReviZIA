import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type LabHotspot3D = {
  id: string;
  label: string;
  name: string;
  sub: string;
  desc: string;
  rows: [string, string][];
  /** 3D world position on the model. Fallback: normalized (x,y) percent for screen anchor. */
  pos3d?: [number, number, number];
  x?: number;
  y?: number;
  dot?: string;
};

export type LabQuiz = {
  q: string;
  choices: string[];
  answer: number;
  explain: string;
};

export type LabModuleContent = {
  slug: string;
  emoji: string;
  glb_url: string;
  scene_name: string;
  scene_sub: string;
  intro: string;
  notes: string;
  did_you_know: string;
  hotspots: LabHotspot3D[];
  quiz?: LabQuiz;
};

export type LabModule = {
  id: string;
  title: string;
  subject: string;
  level: string | null;
  topic: string | null;
  content: LabModuleContent;
};

export function useLabModule(slug: string) {
  return useQuery({
    queryKey: ["lab-module", slug],
    queryFn: async (): Promise<LabModule | null> => {
      const { data, error } = await supabase
        .from("lab_modules")
        .select("id, title, subject, level, topic, content")
        .eq("status", "published")
        .contains("content", { slug })
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return { ...data, content: data.content as unknown as LabModuleContent };
    },
    enabled: !!slug,
  });
}
