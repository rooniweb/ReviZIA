import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const rpc = (name: string, args?: Record<string, unknown>) =>
  (supabase.rpc as any)(name, args ?? {});

// ----- Types -----
export type AdminClassRow = {
  id: string; name: string;
  level: string; serie: string | null; groupe: string | null;
  school: string | null; invite_code: string; is_active: boolean;
  teachers_count: number; students_count: number; created_at: string;
};

export type TeacherClassRow = {
  id: string; name: string;
  level: string; serie: string | null; groupe: string | null;
  school: string | null; invite_code: string; is_active: boolean;
  my_subjects: string[];
  students_count: number; assignments_count: number; created_at: string;
};

export type StudentClassRow = {
  id: string; name: string;
  level: string; serie: string | null; groupe: string | null;
  teachers: string[]; joined_at: string; pending_assignments: number;
};

export type ClassMemberRow = {
  student_id: string; display_name: string; joined_at: string;
  total_xp: number; avg_score: number; sessions_14d: number;
};

export type AssignmentStatsRow = {
  assignment_id: string; title: string; subject: string | null; kind: string;
  due_at: string | null; mine: boolean;
  submissions_count: number; students_count: number; avg_score: number;
};

export type ClassTeacherRow = {
  id: string; teacher_id: string; display_name: string;
  subject: string; assigned_at: string;
};

export type TeacherSearchRow = { user_id: string; display_name: string; school: string };

// ----- ADMIN -----
export const useAdminClassList = () =>
  useQuery({
    queryKey: ["admin-class-list"],
    queryFn: async () => {
      const { data, error } = await rpc("admin_list_classes");
      if (error) throw error;
      return (data ?? []) as AdminClassRow[];
    },
  });

export const useAdminClassTeachers = (classId?: string) =>
  useQuery({
    queryKey: ["admin-class-teachers", classId],
    enabled: !!classId,
    queryFn: async () => {
      const { data, error } = await rpc("admin_class_teachers", { _class_id: classId });
      if (error) throw error;
      return (data ?? []) as ClassTeacherRow[];
    },
  });

export const useAdminSearchTeachers = (q: string) =>
  useQuery({
    queryKey: ["admin-search-teachers", q],
    queryFn: async () => {
      const { data, error } = await rpc("admin_search_teachers", { _q: q });
      if (error) throw error;
      return (data ?? []) as TeacherSearchRow[];
    },
  });

export const useAdminCreateClass = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { level: string; serie?: string | null; groupe?: string | null; school?: string | null }) => {
      const { data, error } = await rpc("admin_create_class", {
        _level: v.level, _serie: v.serie ?? null, _groupe: v.groupe ?? null, _school: v.school ?? null,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-class-list"] }),
  });
};

export const useAdminRegenCode = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (classId: string) => {
      const { data, error } = await rpc("admin_regenerate_class_code", { _class_id: classId });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-class-list"] }),
  });
};

export const useAdminAssignTeacher = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { classId: string; teacherId: string; subject: string }) => {
      const { data, error } = await rpc("admin_assign_teacher", {
        _class_id: v.classId, _teacher_id: v.teacherId, _subject: v.subject,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["admin-class-teachers", v.classId] });
      qc.invalidateQueries({ queryKey: ["admin-class-list"] });
    },
  });
};

export const useAdminRemoveTeacher = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (linkId: string) => {
      const { error } = await rpc("admin_remove_teacher", { _link_id: linkId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-class-teachers"] });
      qc.invalidateQueries({ queryKey: ["admin-class-list"] });
    },
  });
};

// ----- TEACHER -----
export const useTeacherClassList = () =>
  useQuery({
    queryKey: ["teacher-class-list"],
    queryFn: async () => {
      const { data, error } = await rpc("teacher_list_classes");
      if (error) throw error;
      return (data ?? []) as TeacherClassRow[];
    },
  });

export const useClassMembers = (classId?: string) =>
  useQuery({
    queryKey: ["class-members", classId],
    enabled: !!classId,
    queryFn: async () => {
      const { data, error } = await rpc("teacher_class_detail", { _class_id: classId });
      if (error) throw error;
      return (data ?? []) as ClassMemberRow[];
    },
  });

export const useClassAssignments = (classId?: string) =>
  useQuery({
    queryKey: ["class-assignments", classId],
    enabled: !!classId,
    queryFn: async () => {
      const { data, error } = await rpc("teacher_assignment_stats", { _class_id: classId });
      if (error) throw error;
      return (data ?? []) as AssignmentStatsRow[];
    },
  });

export const useCreateAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      classId: string; title: string; description?: string;
      subject?: string; kind?: string; dueAt?: string | null;
    }) => {
      const { data, error } = await rpc("teacher_create_assignment", {
        _class_id: vars.classId, _title: vars.title,
        _description: vars.description ?? null, _subject: vars.subject ?? null,
        _kind: vars.kind ?? "quiz", _payload: {}, _due_at: vars.dueAt ?? null,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["class-assignments", vars.classId] });
      qc.invalidateQueries({ queryKey: ["teacher-class-list"] });
    },
  });
};

// ----- STUDENT -----
export const useStudentClassList = () =>
  useQuery({
    queryKey: ["student-class-list"],
    queryFn: async () => {
      const { data, error } = await rpc("student_list_classes");
      if (error) throw error;
      return (data ?? []) as StudentClassRow[];
    },
  });

export const useJoinClass = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await rpc("student_join_class", { _code: code });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["student-class-list"] }),
  });
};

// ----- ASSIGNMENT SUBMISSIONS -----
export type StudentAssignmentRow = {
  assignment_id: string;
  class_id: string;
  class_name: string;
  title: string;
  description: string | null;
  subject: string | null;
  kind: string;
  due_at: string | null;
  submission_status: "pending" | "submitted" | "graded";
  my_score: number | null;
  submitted_at: string | null;
};

export type SubmissionRow = {
  submission_id: string | null;
  student_id: string;
  display_name: string;
  status: "pending" | "submitted" | "graded";
  score: number | null;
  submitted_at: string | null;
};

export const useStudentAssignments = (classId?: string) =>
  useQuery({
    queryKey: ["student-assignments", classId ?? "all"],
    queryFn: async () => {
      const { data, error } = await rpc("student_list_assignments", { _class_id: classId ?? null });
      if (error) throw error;
      return (data ?? []) as StudentAssignmentRow[];
    },
  });

export const useSubmitAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { assignmentId: string; score?: number | null; payload?: Record<string, unknown> }) => {
      const { data, error } = await rpc("student_submit_assignment", {
        _assignment_id: v.assignmentId,
        _score: v.score ?? null,
        _payload: (v.payload ?? {}) as never,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["student-assignments"] });
      qc.invalidateQueries({ queryKey: ["student-class-list"] });
    },
  });
};

export const useTeacherSubmissions = (assignmentId?: string) =>
  useQuery({
    queryKey: ["teacher-submissions", assignmentId],
    enabled: !!assignmentId,
    queryFn: async () => {
      const { data, error } = await rpc("teacher_list_submissions", { _assignment_id: assignmentId });
      if (error) throw error;
      return (data ?? []) as SubmissionRow[];
    },
  });

export const useGradeSubmission = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { submissionId: string; score: number; status?: string; assignmentId?: string }) => {
      const { data, error } = await rpc("teacher_grade_submission", {
        _submission_id: v.submissionId,
        _score: v.score,
        _status: v.status ?? "graded",
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["teacher-submissions", v.assignmentId] });
      qc.invalidateQueries({ queryKey: ["class-assignments"] });
    },
  });
};

