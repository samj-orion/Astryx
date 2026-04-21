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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      club_members: {
        Row: {
          created_at: string
          id: string
          member_id: string
          name: string
          password: string | null
          role: string
          password_hash: string | null
          can_write_post: boolean
          can_manage_events: boolean
          can_take_attendance: boolean
        }
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          name: string
          password?: string | null
          password_hash?: string | null
          role?: string
          can_write_post?: boolean
          can_manage_events?: boolean
          can_take_attendance?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          name?: string
          password?: string | null
          password_hash?: string | null
          role?: string
          can_write_post?: boolean
          can_manage_events?: boolean
          can_take_attendance?: boolean
        }
        Relationships: []
      }
      applications: {
        Row: {
          id: string
          name: string
          email: string
          phone: string | null
          college: string | null
          branch: string | null
          year: string | null
          experience: string | null
          interests: string[] | null
          dob: string | null
          why_join: string | null
          github_url: string | null
          linkedin_url: string | null
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          email: string
          phone?: string | null
          college?: string | null
          branch?: string | null
          year?: string | null
          experience?: string | null
          interests?: string[] | null
          dob?: string | null
          why_join?: string | null
          github_url?: string | null
          linkedin_url?: string | null
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          email?: string
          phone?: string | null
          college?: string | null
          branch?: string | null
          year?: string | null
          experience?: string | null
          interests?: string[] | null
          dob?: string | null
          why_join?: string | null
          github_url?: string | null
          linkedin_url?: string | null
          status?: string
          created_at?: string
        }
        Relationships: []
      }
      hackathon_registrations: {
        Row: {
          created_at: string
          id: string
          registration_id: string | null
          team_name: string
          team_size: number
          l_name: string
          l_email: string
          l_phone: string
          l_college: string
          m2_name: string | null
          m2_email: string | null
          m2_phone: string | null
          m2_college: string | null
          m3_name: string | null
          m3_email: string | null
          m3_phone: string | null
          m3_college: string | null
          m4_name: string | null
          m4_email: string | null
          m4_phone: string | null
          m4_college: string | null
          status: string
          score: number
          password: string | null
          problem_statement: string | null
          project_link: string | null
          rank_number: number | null
          notification: string | null
          payment_ref: string | null
          payment_slip_url: string | null
          l_present: boolean | null
          m2_present: boolean | null
          m3_present: boolean | null
          m4_present: boolean | null
          event_id: string | null
          dynamic_data: Json | null
        }
        Insert: {
          created_at?: string
          id?: string
          registration_id?: string | null
          team_name: string
          team_size: number
          l_name: string
          l_email: string
          l_phone: string
          l_college: string
          m2_name?: string | null
          m2_email?: string | null
          m2_phone?: string | null
          m2_college?: string | null
          m3_name?: string | null
          m3_email?: string | null
          m3_phone?: string | null
          m3_college?: string | null
          m4_name?: string | null
          m4_email?: string | null
          m4_phone?: string | null
          m4_college?: string | null
          status?: string
          score?: number
          password?: string | null
          problem_statement?: string | null
          project_link?: string | null
          rank_number?: number | null
          notification?: string | null
          payment_ref?: string | null
          payment_slip_url?: string | null
          l_present?: boolean | null
          m2_present?: boolean | null
          m3_present?: boolean | null
          m4_present?: boolean | null
          event_id?: string | null
          dynamic_data?: Json | null
        }
        Update: {
          created_at?: string
          id?: string
          registration_id?: string | null
          team_name?: string
          team_size?: number
          l_name?: string
          l_email?: string
          l_phone?: string
          l_college?: string
          m2_name?: string | null
          m2_email?: string | null
          m2_phone?: string | null
          m2_college?: string | null
          m3_name?: string | null
          m3_email?: string | null
          m3_phone?: string | null
          m3_college?: string | null
          m4_name?: string | null
          m4_email?: string | null
          m4_phone?: string | null
          m4_college?: string | null
          status?: string
          score?: number
          password?: string | null
          problem_statement?: string | null
          project_link?: string | null
          rank_number?: number | null
          notification?: string | null
          payment_ref?: string | null
          payment_slip_url?: string | null
          l_present?: boolean | null
          m2_present?: boolean | null
          m3_present?: boolean | null
          m4_present?: boolean | null
          event_id?: string | null
          dynamic_data?: Json | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          id: string
          target_id: string | null
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          target_id?: string | null
          content: string
          created_at?: string
        }
        Update: {
          id?: string
          target_id?: string | null
          content?: string
          created_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          id: string
          sender_id: string
          receiver_id: string
          content: string
          created_at: string
          is_read: boolean
        }
        Insert: {
          id?: string
          sender_id: string
          receiver_id: string
          content: string
          created_at?: string
          is_read?: boolean
        }
        Update: {
          id?: string
          sender_id?: string
          receiver_id?: string
          content?: string
          created_at?: string
          is_read?: boolean
        }
        Relationships: []
      }
      posts: {
        Row: {
          id: string
          title: string
          content: string
          author_name: string
          cover_emoji: string | null
          summary: string | null
          tags: string | null
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          content: string
          author_name: string
          cover_emoji?: string | null
          summary?: string | null
          tags?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          content?: string
          author_name?: string
          cover_emoji?: string | null
          summary?: string | null
          tags?: string | null
          created_at?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          id: string
          title: string
          date: string
          location: string
          category: string
          description: string | null
          register_url: string | null
          created_at: string
          sort_date: string | null
        }
        Insert: {
          id?: string
          title: string
          date: string
          location: string
          category: string
          description?: string | null
          register_url?: string | null
          created_at?: string
          sort_date?: string | null
        }
        Update: {
          id?: string
          title?: string
          date?: string
          location?: string
          category?: string
          description?: string | null
          register_url?: string | null
          created_at?: string
          sort_date?: string | null
        }
        Relationships: []
      }
      member_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read: boolean
          receiver_id: string
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          read?: boolean
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read?: boolean
          receiver_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "member_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_id"]
          },
        ]
      }
      member_projects: {
        Row: {
          created_at: string
          description: string | null
          id: string
          member_id: string
          tags: string[] | null
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          member_id: string
          tags?: string[] | null
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          member_id?: string
          tags?: string[] | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_projects_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_id"]
          },
        ]
      }
      member_tasks: {
        Row: {
          assigned_by: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          member_id: string
          priority: string
          status: string
          title: string
        }
        Insert: {
          assigned_by?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          member_id: string
          priority?: string
          status?: string
          title: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          member_id?: string
          priority?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_tasks_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      hackathon_settings: {
        Row: {
          id: string
          event_name: string
          event_date: string
          event_location: string
          min_team_size: number
          max_team_size: number
          registration_fee: string
          qr_code_url: string | null
          banner_url: string | null
          registration_open: boolean
          updated_at: string
          event_description: string | null
        }
        Insert: {
          id?: string
          event_name?: string
          event_date?: string
          event_location?: string
          min_team_size?: number
          max_team_size?: number
          registration_fee?: string
          qr_code_url?: string | null
          banner_url?: string | null
          registration_open?: boolean
          updated_at?: string
          event_description?: string | null
        }
        Update: {
          id?: string
          event_name?: string
          event_date?: string
          event_location?: string
          min_team_size?: number
          max_team_size?: number
          registration_fee?: string
          qr_code_url?: string | null
          banner_url?: string | null
          registration_open?: boolean
          updated_at?: string
          event_description?: string | null
        }
        Relationships: []
      }
      hackathon_events: {
        Row: {
          id: string
          slug: string
          title: string
          description: string | null
          banner_url: string | null
          qr_code_url: string | null
          registration_fee: string | null
          form_config: Json
          is_active: boolean
          created_at: string
          event_date: string | null
          event_location: string | null
        }
        Insert: {
          id?: string
          slug: string
          title: string
          description?: string | null
          banner_url?: string | null
          qr_code_url?: string | null
          registration_fee?: string | null
          form_config: Json
          is_active?: boolean
          created_at?: string
          event_date?: string | null
          event_location?: string | null
        }
        Update: {
          id?: string
          slug?: string
          title?: string
          description?: string | null
          banner_url?: string | null
          qr_code_url?: string | null
          registration_fee?: string | null
          form_config?: Json
          is_active?: boolean
          created_at?: string
          event_date?: string | null
          event_location?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      verify_member_password: {
        Args: { _member_id: string; _password: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
    },
  },
} as const
