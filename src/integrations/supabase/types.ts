export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      applications: {
        Row: {
          branch: string
          college: string
          created_at: string
          email: string
          experience: string
          github_url: string
          id: string
          interests: string[]
          linkedin_url: string
          name: string
          phone: string
          status: string
          why_join: string
          year: string
          dob: string | null
        }
        Insert: {
          branch: string
          college: string
          created_at?: string
          email: string
          experience: string
          github_url: string
          id?: string
          interests: string[]
          linkedin_url: string
          name: string
          phone: string
          status?: string
          why_join: string
          year: string
          dob?: string | null
        }
        Update: {
          branch?: string
          college?: string
          created_at?: string
          email?: string
          experience?: string
          github_url?: string
          id?: string
          interests?: string[]
          linkedin_url?: string
          name?: string
          phone?: string
          status?: string
          why_join?: string
          year?: string
          dob?: string | null
        }
        Relationships: []
      }
      club_members: {
        Row: {
          can_manage_events: boolean | null
          can_take_attendance: boolean | null
          can_write_post: boolean | null
          created_at: string
          member_id: string
          name: string
          password_hash: string
          role: string
          category: string | null
          domain: string | null
          github_url: string | null
          linkedin_url: string | null
          image_url: string | null
          bio: string | null
          experience: string | null
          projects: string | null
          current_project: string | null
        }
        Insert: {
          can_manage_events?: boolean | null
          can_take_attendance?: boolean | null
          can_write_post?: boolean | null
          created_at?: string
          member_id: string
          name: string
          password_hash: string
          role: string
          category?: string | null
          domain?: string | null
          github_url?: string | null
          linkedin_url?: string | null
          image_url?: string | null
          bio?: string | null
          experience?: string | null
          projects?: string | null
          current_project?: string | null
        }
        Update: {
          can_manage_events?: boolean | null
          can_take_attendance?: boolean | null
          can_write_post?: boolean | null
          created_at?: string
          member_id?: string
          name?: string
          password_hash?: string
          role?: string
          category?: string | null
          domain?: string | null
          github_url?: string | null
          linkedin_url?: string | null
          image_url?: string | null
          bio?: string | null
          experience?: string | null
          projects?: string | null
          current_project?: string | null
        }
        Relationships: []
      }
      hackathon_events: {
        Row: {
          banner_url: string | null
          created_at: string
          description: string | null
          event_date: string | null
          event_location: string | null
          form_config: Json | null
          id: string
          is_active: boolean | null
          qr_code_url: string | null
          registration_fee: string | null
          slug: string
          title: string
        }
        Insert: {
          banner_url?: string | null
          created_at?: string
          description?: string | null
          event_date?: string | null
          event_location?: string | null
          form_config?: Json | null
          id?: string
          is_active?: boolean | null
          qr_code_url?: string | null
          registration_fee?: string | null
          slug: string
          title: string
        }
        Update: {
          banner_url?: string | null
          created_at?: string
          description?: string | null
          event_date?: string | null
          event_location?: string | null
          form_config?: Json | null
          id?: string
          is_active?: boolean | null
          qr_code_url?: string | null
          registration_fee?: string | null
          slug?: string
          title?: string
        }
        Relationships: []
      }
      hackathon_registrations: {
        Row: {
          created_at: string
          dynamic_data: Json | null
          event_id: string | null
          id: string
          l_college: string
          l_email: string
          l_name: string
          l_phone: string
          l_present: boolean | null
          m2_college: string | null
          m2_email: string | null
          m2_name: string | null
          m2_phone: string | null
          m2_present: boolean | null
          m3_college: string | null
          m3_email: string | null
          m3_name: string | null
          m3_phone: string | null
          m3_present: boolean | null
          m4_college: string | null
          m4_email: string | null
          m4_name: string | null
          m4_phone: string | null
          m4_present: boolean | null
          password: string
          payment_ref: string | null
          payment_slip_url: string | null
          registration_id: string
          rank_number: number | null
          score: number | null
          status: string
          team_name: string
          team_size: number
        }
        Insert: {
          created_at?: string
          dynamic_data?: Json | null
          event_id?: string | null
          id?: string
          l_college: string
          l_email: string
          l_name: string
          l_phone: string
          l_present?: boolean | null
          m2_college?: string | null
          m2_email?: string | null
          m2_name?: string | null
          m2_phone?: string | null
          m2_present?: boolean | null
          m3_college?: string | null
          m3_email?: string | null
          m3_name?: string | null
          m3_phone?: string | null
          m3_present?: boolean | null
          m4_college?: string | null
          m4_email?: string | null
          m4_name?: string | null
          m4_phone?: string | null
          m4_present?: boolean | null
          password: string
          payment_ref?: string | null
          payment_slip_url?: string | null
          registration_id: string
          rank_number?: number | null
          score?: number | null
          status?: string
          team_name: string
          team_size: number
        }
        Update: {
          created_at?: string
          dynamic_data?: Json | null
          event_id?: string | null
          id?: string
          l_college?: string
          l_email?: string
          l_name?: string
          l_phone?: string
          l_present?: boolean | null
          m2_college?: string | null
          m2_email?: string | null
          m2_name?: string | null
          m2_phone?: string | null
          m2_present?: boolean | null
          m3_college?: string | null
          m3_email?: string | null
          m3_name?: string | null
          m3_phone?: string | null
          m3_present?: boolean | null
          m4_college?: string | null
          m4_email?: string | null
          m4_name?: string | null
          m4_phone?: string | null
          m4_present?: boolean | null
          password?: string
          payment_ref?: string | null
          payment_slip_url?: string | null
          registration_id?: string
          rank_number?: number | null
          score?: number | null
          status?: string
          team_name?: string
          team_size?: number
        }
        Relationships: [
          {
            foreignKeyName: "hackathon_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hackathon_events"
            referencedColumns: ["id"]
          }
        ]
      }
      hackathon_settings: {
        Row: {
          banner_url: string | null
          event_date: string | null
          event_location: string | null
          event_name: string
          id: string
          max_team_size: number
          min_team_size: number
          qr_code_url: string | null
          registration_fee: string
          registration_open: boolean
        }
        Insert: {
          banner_url?: string | null
          event_date?: string | null
          event_location?: string | null
          event_name: string
          id: string
          max_team_size: number
          min_team_size: number
          qr_code_url?: string | null
          registration_fee: string
          registration_open: boolean
        }
        Update: {
          banner_url?: string | null
          event_date?: string | null
          event_location?: string | null
          event_name?: string
          id?: string
          max_team_size?: number
          min_team_size?: number
          qr_code_url?: string | null
          registration_fee?: string
          registration_open?: boolean
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      posts: {
        Row: {
          id: string
          created_at: string
          title: string
          content: string
          author_id: string | null
          author_name: string | null
          summary: string | null
          image_url: string | null
          tags: string[] | null
          status: string
        }
        Insert: {
          id?: string
          created_at?: string
          title: string
          content: string
          author_id?: string | null
          author_name?: string | null
          summary?: string | null
          image_url?: string | null
          tags?: string[] | null
          status?: string
        }
        Update: {
          id?: string
          created_at?: string
          title?: string
          content?: string
          author_id?: string | null
          author_name?: string | null
          summary?: string | null
          image_url?: string | null
          tags?: string[] | null
          status?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          id: string
          title: string
          description: string | null
          date: string | null
          location: string | null
          category: string | null
          image_url: string | null
          sort_date: string | null
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          date?: string | null
          location?: string | null
          category?: string | null
          image_url?: string | null
          sort_date?: string | null
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          date?: string | null
          location?: string | null
          category?: string | null
          image_url?: string | null
          sort_date?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          id: string
          created_at: string
          target_id: string | null
          content: string
          is_read: boolean
          type: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          target_id?: string | null
          content: string
          is_read?: boolean
          type?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          target_id?: string | null
          content?: string
          is_read?: boolean
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_id"]
          }
        ]
      }
      messages: {
        Row: {
          id: string
          created_at: string
          sender_id: string
          receiver_id: string
          content: string
          is_read: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          sender_id: string
          receiver_id: string
          content: string
          is_read?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          sender_id?: string
          receiver_id?: string
          content?: string
          is_read?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
