import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type School = {
  id: string;
  name: string;
  code: string;
  type: string;
  city: string | null;
  region: string | null;
  is_verified: boolean;
  admins_count?: number;
  classes_count?: number;
  created_at?: string;
  title?: string;
};

export const useMySchools = () =>
  useQuery({
    queryKey: ["my-schools"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_schools");
      if (error) throw error;
      return data as School[];
    },
  });

export const useAdminListSchools = (onlyPending = false) =>
  useQuery({
    queryKey: ["admin-schools", onlyPending],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_list_schools", { _only_pending: onlyPending });
      if (error) throw error;
      return data as School[];
    },
  });

export const useAdminCreateSchool = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { name: string; type?: string; city?: string; region?: string; address?: string; proviseur_id?: string; proviseur_title?: string }) => {
      const { data, error } = await supabase.rpc("admin_create_school", {
        _name: args.name,
        _type: args.type ?? "lycee",
        _city: args.city ?? null,
        _region: args.region ?? null,
        _address: args.address ?? null,
        _proviseur_id: args.proviseur_id ?? null,
        _proviseur_title: args.proviseur_title ?? "proviseur",
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-schools"] }),
  });
};

export const useAdminVerifySchool = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { school_id: string; approve: boolean }) => {
      const { error } = await supabase.rpc("admin_verify_school", { _school_id: args.school_id, _approve: args.approve });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-schools"] }),
  });
};

export const useRegisterSchool = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { name: string; type?: string; city?: string; region?: string; address?: string; title?: string }) => {
      const { data, error } = await supabase.rpc("register_school_request", {
        _name: args.name,
        _type: args.type ?? "lycee",
        _city: args.city ?? null,
        _region: args.region ?? null,
        _address: args.address ?? null,
        _title: args.title ?? "proviseur",
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-schools"] }),
  });
};

export const useSchoolAdminClasses = (schoolId?: string) =>
  useQuery({
    queryKey: ["school-classes", schoolId],
    enabled: !!schoolId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("school_admin_list_classes", { _school_id: schoolId! });
      if (error) throw error;
      return data as any[];
    },
  });

export const useSchoolAdminCreateClass = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { school_id: string; level: string; serie?: string | null; groupe?: string | null }) => {
      const { data, error } = await supabase.rpc("school_admin_create_class", {
        _school_id: args.school_id,
        _level: args.level,
        _serie: args.serie ?? null,
        _groupe: args.groupe ?? null,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ["school-classes", v.school_id] }),
  });
};

export const useSchoolSearchTeachers = (schoolId?: string, q = "") =>
  useQuery({
    queryKey: ["school-teachers", schoolId, q],
    enabled: !!schoolId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("school_admin_search_teachers", { _school_id: schoolId!, _q: q });
      if (error) throw error;
      return data as { user_id: string; display_name: string }[];
    },
  });

export const useUserRoles = () =>
  useQuery({
    queryKey: ["user-roles"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u?.user) return [] as string[];
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id);
      if (error) throw error;
      return (data ?? []).map((r: any) => r.role as string);
    },
  });
