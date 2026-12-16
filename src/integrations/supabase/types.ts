export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_generations: {
        Row: {
          audio_url: string | null
          content: NonNullable<Json>
          created_at: string
          document_id: string | null
          id: string
          title: string
          type: Database["public"]["Enums"]["generation_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          content?: NonNullable<Json>
          created_at?: string
          document_id?: string | null
          id?: string
          title: string
          type: Database["public"]["Enums"]["generation_type"]
          user_id: string
        }
        Update: {
          audio_url?: string | null
          content?: NonNullable<Json>
          created_at?: string
          document_id?: string | null
          id?: string
          title?: string
          type?: Database["public"]["Enums"]["generation_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_generations_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_submissions: {
        Row: {
          assignment_id: string
          id: string
          payload: NonNullable<Json>
          score: number | null
          status: string
          student_id: string
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          id?: string
          payload?: NonNullable<Json>
          score?: number | null
          status?: string
          student_id: string
          submitted_at?: string
        }
        Update: {
          assignment_id?: string
          id?: string
          payload?: NonNullable<Json>
          score?: number | null
          status?: string
          student_id?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          class_id: string
          created_at: string
          description: string | null
          due_at: string | null
          id: string
          kind: string
          payload: NonNullable<Json>
          subject: string | null
          teacher_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          subject?: string | null
          teacher_id: string
          title: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          subject?: string | null
          teacher_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      battles: {
        Row: {
          completed_at: string | null
          created_at: string | null
          id: string
          opponent_bot_id: string | null
          opponent_score: number | null
          player_id: string
          player_score: number | null
          status: string
          total_questions: number | null
          xp_earned: number | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          opponent_bot_id?: string | null
          opponent_score?: number | null
          player_id: string
          player_score?: number | null
          status?: string
          total_questions?: number | null
          xp_earned?: number | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          opponent_bot_id?: string | null
          opponent_score?: number | null
          player_id?: string
          player_score?: number | null
          status?: string
          total_questions?: number | null
          xp_earned?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "battles_opponent_bot_id_fkey"
            columns: ["opponent_bot_id"]
            isOneToOne: false
            referencedRelation: "bot_students"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_students: {
        Row: {
          avatar_emoji: string | null
          battles_played: number | null
          battles_won: number | null
          class_name: string
          created_at: string | null
          display_name: string
          id: string
          level: number | null
          region: string
          school: string
          total_xp: number | null
        }
        ComputedFields: never
        Insert: {
          avatar_emoji?: string | null
          battles_played?: number | null
          battles_won?: number | null
          class_name: string
          created_at?: string | null
          display_name: string
          id?: string
          level?: number | null
          region: string
          school: string
          total_xp?: number | null
        }
        Update: {
          avatar_emoji?: string | null
          battles_played?: number | null
          battles_won?: number | null
          class_name?: string
          created_at?: string | null
          display_name?: string
          id?: string
          level?: number | null
          region?: string
          school?: string
          total_xp?: number | null
        }
        Relationships: []
      }
      child_alerts: {
        Row: {
          alert_day: string | null
          child_id: string
          created_at: string
          id: string
          parent_id: string
          payload: NonNullable<Json>
          read_at: string | null
          severity: string
          type: string
        }
        ComputedFields: never
        Insert: {
          alert_day?: never
          child_id: string
          created_at?: string
          id?: string
          parent_id: string
          payload?: NonNullable<Json>
          read_at?: string | null
          severity?: string
          type: string
        }
        Update: {
          alert_day?: never
          child_id?: string
          created_at?: string
          id?: string
          parent_id?: string
          payload?: NonNullable<Json>
          read_at?: string | null
          severity?: string
          type?: string
        }
        Relationships: []
      }
      class_members: {
        Row: {
          class_id: string
          id: string
          joined_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          id?: string
          joined_at?: string
          student_id: string
        }
        Update: {
          class_id?: string
          id?: string
          joined_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_members_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_teachers: {
        Row: {
          assigned_at: string
          class_id: string
          id: string
          subject: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          class_id: string
          id?: string
          subject: string
          teacher_id: string
        }
        Update: {
          assigned_at?: string
          class_id?: string
          id?: string
          subject?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_teachers_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          created_at: string
          created_by: string
          groupe: string | null
          id: string
          invite_code: string
          is_active: boolean
          level: string
          name: string
          school: string | null
          school_id: string | null
          serie: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          groupe?: string | null
          id?: string
          invite_code: string
          is_active?: boolean
          level: string
          name: string
          school?: string | null
          school_id?: string | null
          serie?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          groupe?: string | null
          id?: string
          invite_code?: string
          is_active?: boolean
          level?: string
          name?: string
          school?: string | null
          school_id?: string | null
          serie?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      course_notes: {
        Row: {
          content: string
          created_at: string
          document_id: string | null
          id: string
          subject: string | null
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          document_id?: string | null
          id?: string
          subject?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          document_id?: string | null
          id?: string
          subject?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_notes_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          extracted_text: string | null
          file_path: string
          file_size: number | null
          file_type: Database["public"]["Enums"]["document_type"]
          id: string
          metadata: Json | null
          page_count: number | null
          subject: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extracted_text?: string | null
          file_path: string
          file_size?: number | null
          file_type?: Database["public"]["Enums"]["document_type"]
          id?: string
          metadata?: Json | null
          page_count?: number | null
          subject?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          extracted_text?: string | null
          file_path?: string
          file_size?: number | null
          file_type?: Database["public"]["Enums"]["document_type"]
          id?: string
          metadata?: Json | null
          page_count?: number | null
          subject?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      immersive_badges: {
        Row: {
          badge_type: string
          chapter_id: string
          earned_at: string
          id: string
          metadata: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_type: string
          chapter_id: string
          earned_at?: string
          id?: string
          metadata?: NonNullable<Json>
          user_id: string
        }
        Update: {
          badge_type?: string
          chapter_id?: string
          earned_at?: string
          id?: string
          metadata?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      knowledge_resources: {
        Row: {
          author: string
          class_id: string | null
          created_at: string
          description: string
          file_url: string | null
          id: string
          kind: string
          minutes: number
          owner_id: string
          school_id: string | null
          scope: string
          subject: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          class_id?: string | null
          created_at?: string
          description?: string
          file_url?: string | null
          id?: string
          kind?: string
          minutes?: number
          owner_id?: string
          school_id?: string | null
          scope: string
          subject: string
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          class_id?: string | null
          created_at?: string
          description?: string
          file_url?: string | null
          id?: string
          kind?: string
          minutes?: number
          owner_id?: string
          school_id?: string | null
          scope?: string
          subject?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_resources_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_resources_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_ticket_messages: {
        Row: {
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: string
          subject: string
          ticket_key: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          author_name?: string
          body: string
          created_at?: string
          id?: string
          subject: string
          ticket_key: string
        }
        Update: {
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          subject?: string
          ticket_key?: string
        }
        Relationships: []
      }
      lab_credit_transactions: {
        Row: {
          created_at: string
          delta: number
          generation_id: string | null
          id: string
          pack: string | null
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delta: number
          generation_id?: string | null
          id?: string
          pack?: string | null
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          delta?: number
          generation_id?: string | null
          id?: string
          pack?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      lab_credit_wallets: {
        Row: {
          balance: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lab_generations: {
        Row: {
          created_at: string
          credits_cost: number | null
          id: string
          latency_ms: number | null
          mode: string | null
          module_id: string | null
          output: Json | null
          params: Json | null
          subject: string | null
          tier: string
          topic: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits_cost?: number | null
          id?: string
          latency_ms?: number | null
          mode?: string | null
          module_id?: string | null
          output?: Json | null
          params?: Json | null
          subject?: string | null
          tier: string
          topic?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          credits_cost?: number | null
          id?: string
          latency_ms?: number | null
          mode?: string | null
          module_id?: string | null
          output?: Json | null
          params?: Json | null
          subject?: string | null
          tier?: string
          topic?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_generations_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "lab_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_modules: {
        Row: {
          author_id: string | null
          avg_rating: number
          consultations_count: number
          content: NonNullable<Json>
          created_at: string
          description: string | null
          id: string
          level: string | null
          mode: string
          origin: string
          published_at: string | null
          ratings_count: number
          status: string
          subject: string
          title: string
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          avg_rating?: number
          consultations_count?: number
          content?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          level?: string | null
          mode: string
          origin?: string
          published_at?: string | null
          ratings_count?: number
          status?: string
          subject: string
          title: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          avg_rating?: number
          consultations_count?: number
          content?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          level?: string | null
          mode?: string
          origin?: string
          published_at?: string | null
          ratings_count?: number
          status?: string
          subject?: string
          title?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      lab_royalty_ledger: {
        Row: {
          amount_fcfa: number
          author_id: string
          created_at: string
          generation_id: string | null
          id: string
          module_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_fcfa: number
          author_id: string
          created_at?: string
          generation_id?: string | null
          id?: string
          module_id?: string | null
        }
        Update: {
          amount_fcfa?: number
          author_id?: string
          created_at?: string
          generation_id?: string | null
          id?: string
          module_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_royalty_ledger_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "lab_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      leaderboard: {
        Row: {
          battles_played: number | null
          battles_won: number | null
          bot_id: string | null
          class_name: string | null
          display_name: string
          id: string
          region: string | null
          school: string | null
          total_xp: number | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          battles_played?: number | null
          battles_won?: number | null
          bot_id?: string | null
          class_name?: string | null
          display_name: string
          id?: string
          region?: string | null
          school?: string | null
          total_xp?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          battles_played?: number | null
          battles_won?: number | null
          bot_id?: string | null
          class_name?: string | null
          display_name?: string
          id?: string
          region?: string | null
          school?: string | null
          total_xp?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leaderboard_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bot_students"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_sessions: {
        Row: {
          duration_seconds: number | null
          id: string
          kind: string
          occurred_at: string
          payload: NonNullable<Json>
          score: number | null
          subject: string | null
          topic: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          duration_seconds?: number | null
          id?: string
          kind: string
          occurred_at?: string
          payload?: NonNullable<Json>
          score?: number | null
          subject?: string | null
          topic?: string | null
          user_id: string
        }
        Update: {
          duration_seconds?: number | null
          id?: string
          kind?: string
          occurred_at?: string
          payload?: NonNullable<Json>
          score?: number | null
          subject?: string | null
          topic?: string | null
          user_id?: string
        }
        Relationships: []
      }
      offers: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          params: NonNullable<Json>
          segment: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          params?: NonNullable<Json>
          segment: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          params?: NonNullable<Json>
          segment?: string
          updated_at?: string
        }
        Relationships: []
      }
      parent_child_links: {
        Row: {
          accepted_at: string | null
          child_id: string
          created_at: string
          id: string
          invite_code: string
          parent_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          child_id: string
          created_at?: string
          id?: string
          invite_code: string
          parent_id?: string | null
          status?: string
        }
        Update: {
          accepted_at?: string | null
          child_id?: string
          created_at?: string
          id?: string
          invite_code?: string
          parent_id?: string | null
          status?: string
        }
        Relationships: []
      }
      pricing_config: {
        Row: {
          category: string | null
          key: string
          label: string | null
          unit: string | null
          updated_at: string
          updated_by: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          key: string
          label?: string | null
          unit?: string | null
          updated_at?: string
          updated_by?: string | null
          value: number
        }
        Update: {
          category?: string | null
          key?: string
          label?: string | null
          unit?: string | null
          updated_at?: string
          updated_by?: string | null
          value?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          role: string
          school: string | null
          school_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          role?: string
          school?: string | null
          school_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          role?: string
          school?: string | null
          school_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_admins: {
        Row: {
          assigned_at: string
          id: string
          school_id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          id?: string
          school_id: string
          title?: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          id?: string
          school_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_admins_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          address: string | null
          city: string | null
          code: string
          created_at: string
          created_by: string | null
          id: string
          is_verified: boolean
          logo_url: string | null
          name: string
          region: string | null
          type: string
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_verified?: boolean
          logo_url?: string | null
          name: string
          region?: string | null
          type?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_verified?: boolean
          logo_url?: string | null
          name?: string
          region?: string | null
          type?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      student_mastery: {
        Row: {
          attempts: number
          created_at: string
          id: string
          last_score: number | null
          last_updated: string
          mastery_score: number
          subject: string
          topic: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          id?: string
          last_score?: number | null
          last_updated?: string
          mastery_score?: number
          subject: string
          topic?: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          id?: string
          last_score?: number | null
          last_updated?: string
          mastery_score?: number
          subject?: string
          topic?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workspace_conversations: {
        Row: {
          created_at: string
          id: string
          messages: NonNullable<Json>
          source_doc_ids: string[]
          subject: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          source_doc_ids?: string[]
          subject?: string | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          source_doc_ids?: string[]
          subject?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      workspace_notes: {
        Row: {
          content: string
          created_at: string
          id: string
          kind: string
          metadata: NonNullable<Json>
          source_doc_ids: string[]
          subject: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          source_doc_ids?: string[]
          subject?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          source_doc_ids?: string[]
          subject?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      leaderboard_public: {
        Row: {
          battles_played: number | null
          battles_won: number | null
          bot_id: string | null
          class_name: string | null
          display_name: string | null
          id: string | null
          is_current_user: boolean | null
          region: string | null
          school: string | null
          total_xp: number | null
        }
        ComputedFields: never
        Insert: {
          battles_played?: never
          battles_won?: never
          bot_id?: string | null
          class_name?: never
          display_name?: string | null
          id?: string | null
          is_current_user?: never
          region?: never
          school?: never
          total_xp?: never
        }
        Update: {
          battles_played?: never
          battles_won?: never
          bot_id?: string | null
          class_name?: never
          display_name?: string | null
          id?: string | null
          is_current_user?: never
          region?: never
          school?: never
          total_xp?: never
        }
        Relationships: [
          {
            foreignKeyName: "leaderboard_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bot_students"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _compose_class_name: {
        Args: { _groupe: string; _level: string; _serie: string }
        Returns: string
      }
      _compute_child_alerts_internal: {
        Args: { _parent: string }
        Returns: number
      }
      _gen_class_code: { Args: Record<PropertyKey, never>; Returns: string }
      _gen_school_code: { Args: Record<PropertyKey, never>; Returns: string }
      admin_assign_teacher: {
        Args: { _class_id: string; _subject: string; _teacher_id: string }
        Returns: string
      }
      admin_class_teachers: {
        Args: { _class_id: string }
        Returns: {
          assigned_at: string
          display_name: string
          id: string
          subject: string
          teacher_id: string
        }[]
      }
      admin_create_class: {
        Args: {
          _groupe?: string
          _level: string
          _school?: string
          _serie?: string
        }
        Returns: string
      }
      admin_create_school: {
        Args: {
          _address?: string
          _city?: string
          _name: string
          _proviseur_id?: string
          _proviseur_title?: string
          _region?: string
          _type?: string
        }
        Returns: string
      }
      admin_list_classes: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          groupe: string
          id: string
          invite_code: string
          is_active: boolean
          level: string
          name: string
          school: string
          serie: string
          students_count: number
          teachers_count: number
        }[]
      }
      admin_list_schools: {
        Args: { _only_pending?: boolean }
        Returns: {
          admins_count: number
          city: string
          classes_count: number
          code: string
          created_at: string
          id: string
          is_verified: boolean
          name: string
          region: string
          type: string
        }[]
      }
      admin_regenerate_class_code: {
        Args: { _class_id: string }
        Returns: string
      }
      admin_remove_teacher: { Args: { _link_id: string }; Returns: undefined }
      admin_search_teachers: {
        Args: { _q?: string }
        Returns: {
          display_name: string
          school: string
          user_id: string
        }[]
      }
      admin_verify_school: {
        Args: { _approve?: boolean; _school_id: string }
        Returns: undefined
      }
      award_immersive_badge: {
        Args: { _badge_type: string; _chapter_id: string; _metadata?: Json }
        Returns: boolean
      }
      child_respond_link: {
        Args: { _accept: boolean; _link_id: string }
        Returns: undefined
      }
      compute_child_alerts: { Args: { _parent?: string }; Returns: number }
      compute_child_alerts_for_all: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      generate_child_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_admin_class_ranking: {
        Args: { _limit?: number }
        Returns: {
          avg_score: number
          class_label: string
        }[]
      }
      get_admin_daily_active: {
        Args: { _days?: number }
        Returns: {
          day: string
          users: number
        }[]
      }
      get_admin_monthly_active: {
        Args: Record<PropertyKey, never>
        Returns: {
          month_label: string
          users: number
        }[]
      }
      get_admin_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_schools: number
          avg_score: number
          daily_active: number
          total_students: number
        }[]
      }
      get_admin_school_activity: {
        Args: { _limit?: number }
        Returns: {
          active_7d: number
          avg_score: number
          school: string
          students_count: number
        }[]
      }
      get_admin_subject_heatmap: {
        Args: Record<PropertyKey, never>
        Returns: {
          avg_mastery: number
          students_count: number
          subject: string
        }[]
      }
      get_admin_teacher_activity: {
        Args: { _limit?: number }
        Returns: {
          course_notes_count: number
          display_name: string
          mcq_generated: number
          school: string
          user_id: string
        }[]
      }
      get_parent_alerts: {
        Args: { _child?: string; _limit?: number }
        Returns: {
          child_id: string
          child_name: string
          created_at: string
          id: string
          payload: Json
          read_at: string
          severity: string
          type: string
        }[]
      }
      get_parent_children: {
        Args: Record<PropertyKey, never>
        Returns: {
          avg_score: number
          battles_played: number
          child_id: string
          display_name: string
          linked_at: string
          school: string
          status: string
          total_xp: number
          unread_alerts: number
        }[]
      }
      get_student_learning_trends: {
        Args: { _days?: number; _user_id?: string }
        Returns: {
          avg_score: number
          day: string
          sessions: number
        }[]
      }
      get_student_mastery_radar: {
        Args: { _user_id?: string }
        Returns: {
          attempts: number
          mastery: number
          subject: string
        }[]
      }
      get_student_overview: {
        Args: { _user_id?: string }
        Returns: {
          avg_score: number
          battles_played: number
          battles_won: number
          documents_count: number
          quizzes_count: number
          streak_days: number
          total_xp: number
        }[]
      }
      get_student_recent_activity: {
        Args: { _limit?: number; _user_id?: string }
        Returns: {
          kind: string
          occurred_at: string
          score: number
          title: string
        }[]
      }
      get_student_recommendations: {
        Args: { _limit?: number; _user_id?: string }
        Returns: {
          kind: string
          priority: number
          reason: string
          subject: string
          topic: string
        }[]
      }
      get_student_subject_activity: {
        Args: { _user_id?: string }
        Returns: {
          activity_count: number
          subject: string
        }[]
      }
      get_student_weekly_stats: {
        Args: { _user_id?: string }
        Returns: {
          avg_score: number
          battles_count: number
          day: string
          day_label: string
        }[]
      }
      get_teacher_class_performance: {
        Args: Record<PropertyKey, never>
        Returns: {
          avg_score: number
          class_name: string
          students_count: number
        }[]
      }
      get_teacher_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          course_notes_count: number
          mcq_generated: number
          school_avg_score: number
          students_count: number
        }[]
      }
      get_teacher_student_progress: {
        Args: { _student_id: string }
        Returns: {
          avg_score: number
          day: string
          sessions: number
        }[]
      }
      get_teacher_subject_heatmap: {
        Args: Record<PropertyKey, never>
        Returns: {
          avg_mastery: number
          students_count: number
          subject: string
          weakness: number
        }[]
      }
      get_teacher_top_students: {
        Args: { _limit?: number }
        Returns: {
          avg_score: number
          class_name: string
          display_name: string
          total_xp: number
          user_id: string
        }[]
      }
      get_teacher_weekly_engagement: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_students: number
          week_label: string
        }[]
      }
      has_parent_of: {
        Args: { _child: string; _parent: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_class_member: {
        Args: { _class_id: string; _user_id: string }
        Returns: boolean
      }
      is_class_teacher: {
        Args: { _class_id: string; _user_id: string }
        Returns: boolean
      }
      is_pricing_manager: { Args: { _uid: string }; Returns: boolean }
      is_school_admin: {
        Args: { _school_id: string; _user_id: string }
        Returns: boolean
      }
      lab_admin_review_module: {
        Args: { _approve: boolean; _module_id: string }
        Returns: undefined
      }
      lab_get_wallet: { Args: Record<PropertyKey, never>; Returns: number }
      lab_list_library: {
        Args: { _mode?: string; _subject?: string; _topic?: string }
        Returns: {
          author_id: string
          avg_rating: number
          consultations_count: number
          description: string
          id: string
          level: string
          mode: string
          origin: string
          published_at: string
          ratings_count: number
          subject: string
          title: string
          topic: string
        }[]
      }
      lab_record_consultation: {
        Args: { _module_id: string }
        Returns: undefined
      }
      lab_request_validation: {
        Args: { _module_id: string }
        Returns: undefined
      }
      lab_submit_module: {
        Args: {
          _content?: Json
          _description?: string
          _id?: string
          _level?: string
          _mode?: string
          _subject?: string
          _title?: string
          _topic?: string
        }
        Returns: string
      }
      mark_alert_read: { Args: { _alert_id: string }; Returns: undefined }
      my_schools: {
        Args: Record<PropertyKey, never>
        Returns: {
          city: string
          code: string
          id: string
          is_verified: boolean
          name: string
          region: string
          title: string
          type: string
        }[]
      }
      offer_delete: { Args: { _id: string }; Returns: undefined }
      offer_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          params: NonNullable<Json>
          segment: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "offers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      offer_simulate: {
        Args: { _offer_id: string; _scenario: Json }
        Returns: Json
      }
      offer_upsert: {
        Args: {
          _description?: string
          _id?: string
          _is_active?: boolean
          _name?: string
          _params?: Json
          _segment?: string
        }
        Returns: string
      }
      parent_redeem_code: { Args: { _code: string }; Returns: string }
      pricing_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: string | null
          key: string
          label: string | null
          unit: string | null
          updated_at: string
          updated_by: string | null
          value: number
        }[]
        SetofOptions: {
          from: "*"
          to: "pricing_config"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      pricing_set: {
        Args: { _key: string; _value: number }
        Returns: undefined
      }
      record_battle_result: {
        Args: {
          _opponent_bot_id: string
          _opponent_score: number
          _player_score: number
          _total_questions: number
          _xp_earned: number
        }
        Returns: string
      }
      record_learning_session: {
        Args: {
          _duration_seconds?: number
          _kind: string
          _payload?: Json
          _score?: number
          _subject?: string
          _topic?: string
        }
        Returns: string
      }
      register_school_request: {
        Args: {
          _address?: string
          _city?: string
          _name: string
          _region?: string
          _title?: string
          _type?: string
        }
        Returns: string
      }
      school_admin_attach_teacher: {
        Args: { _school_id: string; _teacher_id: string }
        Returns: undefined
      }
      school_admin_create_class: {
        Args: {
          _groupe?: string
          _level: string
          _school_id: string
          _serie?: string
        }
        Returns: string
      }
      school_admin_list_classes: {
        Args: { _school_id: string }
        Returns: {
          created_at: string
          groupe: string
          id: string
          invite_code: string
          is_active: boolean
          level: string
          name: string
          serie: string
          students_count: number
          teachers_count: number
        }[]
      }
      school_admin_search_teachers: {
        Args: { _q?: string; _school_id: string }
        Returns: {
          display_name: string
          user_id: string
        }[]
      }
      set_initial_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: undefined
      }
      student_join_class: { Args: { _code: string }; Returns: string }
      student_list_assignments: {
        Args: { _class_id?: string }
        Returns: {
          assignment_id: string
          class_id: string
          class_name: string
          description: string
          due_at: string
          kind: string
          my_score: number
          subject: string
          submission_status: string
          submitted_at: string
          title: string
        }[]
      }
      student_list_classes: {
        Args: Record<PropertyKey, never>
        Returns: {
          groupe: string
          id: string
          joined_at: string
          level: string
          name: string
          pending_assignments: number
          serie: string
          teachers: string[]
        }[]
      }
      student_submit_assignment: {
        Args: { _assignment_id: string; _payload?: Json; _score?: number }
        Returns: string
      }
      teacher_assignment_stats: {
        Args: { _class_id: string }
        Returns: {
          assignment_id: string
          avg_score: number
          due_at: string
          kind: string
          mine: boolean
          students_count: number
          subject: string
          submissions_count: number
          title: string
        }[]
      }
      teacher_class_detail: {
        Args: { _class_id: string }
        Returns: {
          avg_score: number
          display_name: string
          joined_at: string
          sessions_14d: number
          student_id: string
          total_xp: number
        }[]
      }
      teacher_create_assignment: {
        Args: {
          _class_id: string
          _description?: string
          _due_at?: string
          _kind?: string
          _payload?: Json
          _subject?: string
          _title: string
        }
        Returns: string
      }
      teacher_grade_submission: {
        Args: { _score: number; _status?: string; _submission_id: string }
        Returns: string
      }
      teacher_list_classes: {
        Args: Record<PropertyKey, never>
        Returns: {
          assignments_count: number
          created_at: string
          groupe: string
          id: string
          invite_code: string
          is_active: boolean
          level: string
          my_subjects: string[]
          name: string
          school: string
          serie: string
          students_count: number
        }[]
      }
      teacher_list_submissions: {
        Args: { _assignment_id: string }
        Returns: {
          display_name: string
          score: number
          status: string
          student_id: string
          submission_id: string
          submitted_at: string
        }[]
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "teacher"
        | "student"
        | "parent"
        | "school_admin"
        | "business_admin"
      document_type: "pdf" | "image" | "text" | "audio"
      generation_type:
        | "summary"
        | "quiz"
        | "flashcards"
        | "podcast"
        | "mindmap"
        | "chat"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "teacher",
        "student",
        "parent",
        "school_admin",
        "business_admin",
      ],
      document_type: ["pdf", "image", "text", "audio"],
      generation_type: [
        "summary",
        "quiz",
        "flashcards",
        "podcast",
        "mindmap",
        "chat",
      ],
    },
  },
} as const
