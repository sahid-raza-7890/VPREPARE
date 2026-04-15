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
      profiles: {
        Row: {
          id: string;
          email: string;
          wallet: number;
          points: number;
          tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
          streak_days: number;
          streak: number;
          last_study_date: string | null;
          longest_streak: number;
          streak_freeze: number;
          kyc_verified: boolean;
          kyc_name: string | null;
          kyc_phone: string | null;
          display_name: string | null;
          total_study_time: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          wallet?: number;
          points?: number;
          tier?: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
          streak_days?: number;
          streak?: number;
          last_study_date?: string | null;
          longest_streak?: number;
          streak_freeze?: number;
          kyc_verified?: boolean;
          kyc_name?: string | null;
          kyc_phone?: string | null;
          display_name?: string | null;
          total_study_time?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          wallet?: number;
          points?: number;
          tier?: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
          streak_days?: number;
          streak?: number;
          last_study_date?: string | null;
          longest_streak?: number;
          streak_freeze?: number;
          kyc_verified?: boolean;
          kyc_name?: string | null;
          kyc_phone?: string | null;
          display_name?: string | null;
          total_study_time?: number;
          updated_at?: string;
        };
      };
      users: {
        Row: {
          id: string;
          email: string;
          wallet: number;
          points: number;
          tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
          streak_days: number;
          streak: number;
          last_study_date: string | null;
          longest_streak: number;
          streak_freeze: number;
          kyc_verified: boolean;
          kyc_name: string | null;
          kyc_phone: string | null;
          display_name: string | null;
          total_study_time: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          wallet?: number;
          points?: number;
          tier?: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
          streak_days?: number;
          streak?: number;
          last_study_date?: string | null;
          longest_streak?: number;
          streak_freeze?: number;
          kyc_verified?: boolean;
          kyc_name?: string | null;
          kyc_phone?: string | null;
          display_name?: string | null;
          total_study_time?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          wallet?: number;
          points?: number;
          tier?: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
          streak_days?: number;
          streak?: number;
          last_study_date?: string | null;
          longest_streak?: number;
          streak_freeze?: number;
          kyc_verified?: boolean;
          kyc_name?: string | null;
          kyc_phone?: string | null;
          display_name?: string | null;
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
          quiz_percentage: number | null;
          time_spent_sec: number;
          scroll_depth: number;
          tab_switches: number;
          lai_score: number | null;
          revision_day: number;
          expected_sec: number;
          subject_name: string | null;
          lesson_id: string | null;
          lesson_name: string | null;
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
          quiz_percentage?: number | null;
          time_spent_sec?: number;
          scroll_depth?: number;
          tab_switches?: number;
          lai_score?: number | null;
          revision_day?: number;
          expected_sec?: number;
          subject_name?: string | null;
          lesson_id?: string | null;
          lesson_name?: string | null;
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
          quiz_percentage?: number | null;
          time_spent_sec?: number;
          scroll_depth?: number;
          tab_switches?: number;
          lai_score?: number | null;
          revision_day?: number;
          expected_sec?: number;
          subject_name?: string | null;
          lesson_id?: string | null;
          lesson_name?: string | null;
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
      transactions: {
        Row: {
          id: string;
          user_id: string;
          type: 'earn' | 'redeem' | 'penalty' | 'bonus';
          category: string;
          points: number;
          rupees: number;
          description: string | null;
          status: 'pending' | 'completed' | 'failed';
          reference: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: 'earn' | 'redeem' | 'penalty' | 'bonus';
          category: string;
          points: number;
          rupees?: number;
          description?: string | null;
          status?: 'pending' | 'completed' | 'failed';
          reference?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: 'earn' | 'redeem' | 'penalty' | 'bonus';
          category?: string;
          points?: number;
          rupees?: number;
          description?: string | null;
          status?: 'pending' | 'completed' | 'failed';
          reference?: string | null;
          created_at?: string;
        };
      };
      revisions: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          lesson_name: string;
          due_date: string;
          day_num: number;
          completed: boolean;
          score: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          lesson_name: string;
          due_date: string;
          day_num: number;
          completed?: boolean;
          score?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lesson_id?: string;
          lesson_name?: string;
          due_date?: string;
          day_num?: number;
          completed?: boolean;
          score?: number | null;
          created_at?: string;
        };
      };
      ad_views: {
        Row: {
          id: string;
          user_id: string;
          ad_type: 'mandatory' | 'rewarded';
          viewed_at: string;
          pts_earned: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          ad_type: 'mandatory' | 'rewarded';
          viewed_at?: string;
          pts_earned?: number;
        };
        Update: {
          id?: string;
          user_id?: string;
          ad_type?: 'mandatory' | 'rewarded';
          viewed_at?: string;
          pts_earned?: number;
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
