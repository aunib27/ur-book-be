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
    PostgrestVersion: "17.2"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      book_bookmarks: {
        Row: {
          created_at: string
          external_id: string | null
          id: string
          label: string
          location_label: string | null
          source: string
          user_book_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_id?: string | null
          id?: string
          label: string
          location_label?: string | null
          source?: string
          user_book_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          external_id?: string | null
          id?: string
          label?: string
          location_label?: string | null
          source?: string
          user_book_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_bookmarks_user_book_fk"
            columns: ["user_book_id", "user_id"]
            isOneToOne: false
            referencedRelation: "user_books"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      books: {
        Row: {
          authors: string[]
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          isbn_10: string | null
          isbn_13: string | null
          ol_edition_key: string | null
          ol_work_key: string | null
          page_count: number | null
          publication_year: number | null
          source: string
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authors?: string[]
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          isbn_10?: string | null
          isbn_13?: string | null
          ol_edition_key?: string | null
          ol_work_key?: string | null
          page_count?: number | null
          publication_year?: number | null
          source: string
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          authors?: string[]
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          isbn_10?: string | null
          isbn_13?: string | null
          ol_edition_key?: string | null
          ol_work_key?: string | null
          page_count?: number | null
          publication_year?: number | null
          source?: string
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "books_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      genres: {
        Row: {
          id: number
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          name: string
          slug: string
        }
        Update: {
          id?: never
          name?: string
          slug?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          timezone: string
          updated_at: string
          yearly_reading_goal: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          timezone?: string
          updated_at?: string
          yearly_reading_goal?: number | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          timezone?: string
          updated_at?: string
          yearly_reading_goal?: number | null
        }
        Relationships: []
      }
      quotes: {
        Row: {
          created_at: string
          external_id: string | null
          id: string
          note: string | null
          page_number: number | null
          quote_text: string
          section_title: string | null
          source: string
          updated_at: string
          user_book_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_id?: string | null
          id?: string
          note?: string | null
          page_number?: number | null
          quote_text: string
          section_title?: string | null
          source?: string
          updated_at?: string
          user_book_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          external_id?: string | null
          id?: string
          note?: string | null
          page_number?: number | null
          quote_text?: string
          section_title?: string | null
          source?: string
          updated_at?: string
          user_book_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotes_user_book_fk"
            columns: ["user_book_id", "user_id"]
            isOneToOne: false
            referencedRelation: "user_books"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      reading_logs: {
        Row: {
          created_at: string
          id: string
          logged_on: string
          page: number
          pages_read: number
          user_book_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          logged_on: string
          page: number
          pages_read: number
          user_book_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          logged_on?: string
          page?: number
          pages_read?: number
          user_book_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_logs_user_book_fk"
            columns: ["user_book_id", "user_id"]
            isOneToOne: false
            referencedRelation: "user_books"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      tags: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tags_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_book_tags: {
        Row: {
          tag_id: string
          user_book_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          tag_id: string
          user_book_id: string
          user_id?: string
        }
        Update: {
          tag_id?: string
          user_book_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_book_tags_tag_fk"
            columns: ["tag_id", "user_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "user_book_tags_user_book_fk"
            columns: ["user_book_id", "user_id"]
            isOneToOne: false
            referencedRelation: "user_books"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      user_books: {
        Row: {
          book_id: string
          created_at: string
          current_page: number
          external_id: string | null
          external_source: string | null
          finished_at: string | null
          genre_id: number | null
          id: string
          page_count_override: number | null
          progress_percent: number | null
          rating: number | null
          reaction: string | null
          review: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["reading_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          created_at?: string
          current_page?: number
          external_id?: string | null
          external_source?: string | null
          finished_at?: string | null
          genre_id?: number | null
          id?: string
          page_count_override?: number | null
          progress_percent?: number | null
          rating?: number | null
          reaction?: string | null
          review?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["reading_status"]
          updated_at?: string
          user_id?: string
        }
        Update: {
          book_id?: string
          created_at?: string
          current_page?: number
          external_id?: string | null
          external_source?: string | null
          finished_at?: string | null
          genre_id?: number | null
          id?: string
          page_count_override?: number | null
          progress_percent?: number | null
          rating?: number | null
          reaction?: string | null
          review?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["reading_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_books_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_books_genre_id_fkey"
            columns: ["genre_id"]
            isOneToOne: false
            referencedRelation: "genres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_books_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_own_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      import_lithium_book: { Args: { payload: Json }; Returns: Json }
      is_valid_timezone: { Args: { tz: string }; Returns: boolean }
    }
    Enums: {
      reading_status: "want_to_read" | "currently_reading" | "read" | "dnf"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      reading_status: ["want_to_read", "currently_reading", "read", "dnf"],
    },
  },
} as const
