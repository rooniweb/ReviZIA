import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// We use `as any` casts because newly-created RPCs are not yet in the auto-generated types file.
const rpc = (name: string, args?: Record<string, unknown>) =>
  (supabase.rpc as any)(name, args ?? {});

export const useStudentOverview = (userId?: string) =>
  useQuery({
    queryKey: ["student-overview", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await rpc("get_student_overview");
      if (error) throw error;
      return (data?.[0] ?? null) as {
        total_xp: number;
        battles_played: number;
        battles_won: number;
        avg_score: number;
        documents_count: number;
        quizzes_count: number;
        streak_days: number;
      } | null;
    },
  });

export const useStudentWeekly = (userId?: string) =>
  useQuery({
    queryKey: ["student-weekly", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await rpc("get_student_weekly_stats");
      if (error) throw error;
      return (data ?? []) as Array<{
        day: string;
        day_label: string;
        battles_count: number;
        avg_score: number;
      }>;
    },
  });

export const useStudentSubjects = (userId?: string) =>
  useQuery({
    queryKey: ["student-subjects", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await rpc("get_student_subject_activity");
      if (error) throw error;
      return (data ?? []) as Array<{ subject: string; activity_count: number }>;
    },
  });

export const useStudentRecent = (userId?: string) =>
  useQuery({
    queryKey: ["student-recent", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await rpc("get_student_recent_activity", { _limit: 8 });
      if (error) throw error;
      return (data ?? []) as Array<{
        kind: string;
        title: string;
        score: number | null;
        occurred_at: string;
      }>;
    },
  });

export const useStudentMastery = (userId?: string) =>
  useQuery({
    queryKey: ["student-mastery", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await rpc("get_student_mastery_radar");
      if (error) throw error;
      return (data ?? []) as Array<{ subject: string; mastery: number; attempts: number }>;
    },
  });

export const useStudentTrends = (userId?: string, days = 30) =>
  useQuery({
    queryKey: ["student-trends", userId, days],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await rpc("get_student_learning_trends", { _days: days });
      if (error) throw error;
      return (data ?? []) as Array<{ day: string; avg_score: number; sessions: number }>;
    },
  });

export const useStudentRecommendations = (userId?: string) =>
  useQuery({
    queryKey: ["student-recommendations", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await rpc("get_student_recommendations", { _limit: 5 });
      if (error) throw error;
      return (data ?? []) as Array<{
        kind: string; subject: string; topic: string | null; reason: string; priority: number;
      }>;
    },
  });

export const useTeacherOverview = () =>
  useQuery({
    queryKey: ["teacher-overview"],
    queryFn: async () => {
      const { data, error } = await rpc("get_teacher_overview");
      if (error) throw error;
      return (data?.[0] ?? null) as {
        students_count: number;
        mcq_generated: number;
        course_notes_count: number;
        school_avg_score: number;
      } | null;
    },
  });

export const useTeacherClasses = () =>
  useQuery({
    queryKey: ["teacher-classes"],
    queryFn: async () => {
      const { data, error } = await rpc("get_teacher_class_performance");
      if (error) throw error;
      return (data ?? []) as Array<{
        class_name: string;
        students_count: number;
        avg_score: number;
      }>;
    },
  });

export const useTeacherEngagement = () =>
  useQuery({
    queryKey: ["teacher-engagement"],
    queryFn: async () => {
      const { data, error } = await rpc("get_teacher_weekly_engagement");
      if (error) throw error;
      return (data ?? []) as Array<{ week_label: string; active_students: number }>;
    },
  });

export const useTeacherSubjectHeatmap = () =>
  useQuery({
    queryKey: ["teacher-subject-heatmap"],
    queryFn: async () => {
      const { data, error } = await rpc("get_teacher_subject_heatmap");
      if (error) throw error;
      return (data ?? []) as Array<{
        subject: string; avg_mastery: number; students_count: number; weakness: number;
      }>;
    },
  });

export const useTeacherStudentProgress = (studentId?: string) =>
  useQuery({
    queryKey: ["teacher-student-progress", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await rpc("get_teacher_student_progress", { _student_id: studentId });
      if (error) throw error;
      return (data ?? []) as Array<{ day: string; avg_score: number; sessions: number }>;
    },
  });

export const useTeacherTopStudents = () =>
  useQuery({
    queryKey: ["teacher-top-students"],
    queryFn: async () => {
      const { data, error } = await rpc("get_teacher_top_students", { _limit: 5 });
      if (error) throw error;
      return (data ?? []) as Array<{
        user_id: string;
        display_name: string;
        class_name: string;
        total_xp: number;
        avg_score: number;
      }>;
    },
  });

// Admin
export const useAdminOverview = () =>
  useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const { data, error } = await rpc("get_admin_overview");
      if (error) throw error;
      return (data?.[0] ?? null) as {
        total_students: number;
        active_schools: number;
        avg_score: number;
        daily_active: number;
      } | null;
    },
  });

export const useAdminClassRanking = () =>
  useQuery({
    queryKey: ["admin-class-ranking"],
    queryFn: async () => {
      const { data, error } = await rpc("get_admin_class_ranking", { _limit: 10 });
      if (error) throw error;
      return (data ?? []) as Array<{ class_label: string; avg_score: number }>;
    },
  });

export const useAdminMonthly = () =>
  useQuery({
    queryKey: ["admin-monthly"],
    queryFn: async () => {
      const { data, error } = await rpc("get_admin_monthly_active");
      if (error) throw error;
      return (data ?? []) as Array<{ month_label: string; users: number }>;
    },
  });

export const useAdminSubjectHeatmap = () =>
  useQuery({
    queryKey: ["admin-subject-heatmap"],
    queryFn: async () => {
      const { data, error } = await rpc("get_admin_subject_heatmap");
      if (error) throw error;
      return (data ?? []) as Array<{ subject: string; avg_mastery: number; students_count: number }>;
    },
  });

export const useAdminTeacherActivity = () =>
  useQuery({
    queryKey: ["admin-teacher-activity"],
    queryFn: async () => {
      const { data, error } = await rpc("get_admin_teacher_activity", { _limit: 5 });
      if (error) throw error;
      return (data ?? []) as Array<{
        user_id: string;
        display_name: string;
        school: string;
        mcq_generated: number;
        course_notes_count: number;
      }>;
    },
  });

export const useAdminSchoolActivity = () =>
  useQuery({
    queryKey: ["admin-school-activity"],
    queryFn: async () => {
      const { data, error } = await rpc("get_admin_school_activity", { _limit: 8 });
      if (error) throw error;
      return (data ?? []) as Array<{
        school: string;
        students_count: number;
        active_7d: number;
        avg_score: number;
      }>;
    },
  });

export const useAdminDailyActive = (days = 14) =>
  useQuery({
    queryKey: ["admin-daily-active", days],
    queryFn: async () => {
      const { data, error } = await rpc("get_admin_daily_active", { _days: days });
      if (error) throw error;
      return (data ?? []) as Array<{ day: string; users: number }>;
    },
  });
