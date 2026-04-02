export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          wallet: number;
          tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
          streak_days: number;
          total_study_time: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          wallet?: number;
          tier?: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
          streak_days?: number;
          total_study_time?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          wallet?: number;
          tier?: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
          streak_days?: number;
          total_study_time?: number;
          updated_at?: string;
        };
      };
      courses: {
        Row: {
          id: string;
          title: string;
          description: string;
          subject: string;
          difficulty: 'easy' | 'medium' | 'hard';
          content: Json;
          estimated_time: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          subject: string;
          difficulty: 'easy' | 'medium' | 'hard';
          content: Json;
          estimated_time: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          subject?: string;
          difficulty?: 'easy' | 'medium' | 'hard';
          content?: Json;
          estimated_time?: number;
        };
      };
      study_sessions: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          start_time: string;
          end_time: string | null;
          engagement_score: number;
          scroll_percentage: number;
          active_time: number;
          checkpoint_completed: number;
          quiz_score: number | null;
          lai_score: number | null;
          completed: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          start_time?: string;
          end_time?: string | null;
          engagement_score?: number;
          scroll_percentage?: number;
          active_time?: number;
          checkpoint_completed?: number;
          quiz_score?: number | null;
          lai_score?: number | null;
          completed?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          course_id?: string;
          end_time?: string | null;
          engagement_score?: number;
          scroll_percentage?: number;
          active_time?: number;
          checkpoint_completed?: number;
          quiz_score?: number | null;
          lai_score?: number | null;
          completed?: boolean;
        };
      };
      questions: {
        Row: {
          id: string;
          course_id: string;
          question: string;
          options: Json;
          correct_answer: string;
          difficulty: 'easy' | 'medium' | 'hard';
          subject: string;
          tags: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          question: string;
          options: Json;
          correct_answer: string;
          difficulty: 'easy' | 'medium' | 'hard';
          subject: string;
          tags?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          question?: string;
          options?: Json;
          correct_answer?: string;
          difficulty?: 'easy' | 'medium' | 'hard';
          subject?: string;
          tags?: string[];
        };
      };
      quiz_attempts: {
        Row: {
          id: string;
          user_id: string;
          session_id: string;
          question_id: string;
          user_answer: string;
          is_correct: boolean;
          time_taken: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_id: string;
          question_id: string;
          user_answer: string;
          is_correct: boolean;
          time_taken: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_id?: string;
          question_id?: string;
          user_answer?: string;
          is_correct?: boolean;
          time_taken?: number;
        };
      };
      leaderboard: {
        Row: {
          id: string;
          user_id: string;
          global_rank: number;
          weekly_rank: number;
          total_lai_score: number;
          weekly_lai_score: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          global_rank?: number;
          weekly_rank?: number;
          total_lai_score?: number;
          weekly_lai_score?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          global_rank?: number;
          weekly_rank?: number;
          total_lai_score?: number;
          weekly_lai_score?: number;
          updated_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}
