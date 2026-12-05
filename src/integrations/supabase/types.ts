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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      cms_pages: {
        Row: {
          body: string
          content_type: string
          created_at: string
          excerpt: string
          id: string
          published: boolean
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          content_type?: string
          created_at?: string
          excerpt?: string
          id?: string
          published?: boolean
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          content_type?: string
          created_at?: string
          excerpt?: string
          id?: string
          published?: boolean
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_inquiries: {
        Row: {
          created_at: string
          email: string
          email_status: string
          id: string
          message: string
          name: string
          phone: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          email_status?: string
          id?: string
          message: string
          name: string
          phone?: string
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          email_status?: string
          id?: string
          message?: string
          name?: string
          phone?: string
          subject?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          expires_at: string | null
          free_shipping: boolean
          id: string
          max_uses: number | null
          min_order_amount: number
          used_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          free_shipping?: boolean
          id?: string
          max_uses?: number | null
          min_order_amount?: number
          used_count?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          free_shipping?: boolean
          id?: string
          max_uses?: number | null
          min_order_amount?: number
          used_count?: number
        }
        Relationships: []
      }
      orders: {
        Row: {
          address: string
          city: string
          created_at: string
          customer_name: string
          display_currency: string
          email: string
          gotra_note: string
          id: string
          items: NonNullable<Json>
          order_number: string
          payment_gateway_id: string
          payment_gateway_name: string
          payment_method: string
          payment_ref: string
          phone: string
          pin_code: string
          savings: number
          shipment: Json | null
          shipping_fee: number
          state: string
          status: string
          subtotal: number
          total_amount: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          city: string
          created_at?: string
          customer_name: string
          display_currency?: string
          email?: string
          gotra_note?: string
          id?: string
          items?: NonNullable<Json>
          order_number: string
          payment_gateway_id?: string
          payment_gateway_name?: string
          payment_method?: string
          payment_ref?: string
          phone: string
          pin_code: string
          savings?: number
          shipment?: Json | null
          shipping_fee?: number
          state?: string
          status?: string
          subtotal?: number
          total_amount?: number
          user_id?: string | null
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          customer_name?: string
          display_currency?: string
          email?: string
          gotra_note?: string
          id?: string
          items?: NonNullable<Json>
          order_number?: string
          payment_gateway_id?: string
          payment_gateway_name?: string
          payment_method?: string
          payment_ref?: string
          phone?: string
          pin_code?: string
          savings?: number
          shipment?: Json | null
          shipping_fee?: number
          state?: string
          status?: string
          subtotal?: number
          total_amount?: number
          user_id?: string | null
        }
        Relationships: []
      }
      product_notifications: {
        Row: {
          created_at: string
          email: string
          id: string
          notified_at: string | null
          product_id: string
          product_name: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          notified_at?: string | null
          product_id?: string
          product_name?: string
          type?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          notified_at?: string | null
          product_id?: string
          product_name?: string
          type?: string
        }
        Relationships: []
      }
      product_reviews: {
        Row: {
          comment: string
          created_at: string
          customer_email: string
          customer_name: string
          id: string
          product_id: string
          rating: number
          title: string
          user_id: string | null
          verified_devotee: boolean
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          customer_email?: string
          customer_name: string
          id?: string
          product_id: string
          rating?: number
          title?: string
          user_id?: string | null
          verified_devotee?: boolean
        }
        Update: {
          comment?: string
          created_at?: string
          customer_email?: string
          customer_name?: string
          id?: string
          product_id?: string
          rating?: number
          title?: string
          user_id?: string | null
          verified_devotee?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          badge: string
          category: string
          countdown_enabled: boolean
          countdown_ends_at: string
          countdown_label: string
          created_at: string
          description: string
          featured: boolean
          gallery_urls: NonNullable<Json>
          id: string
          image_url: string
          name: string
          origin: string
          prepaid_bonus_eligible: boolean
          regular_price: number
          ritual_note: string
          sale_price: number
          short_description: string
          sku: string
          slug: string
          status: string
          stock: number
          updated_at: string
          variants: NonNullable<Json>
          weight_or_size: string
        }
        ComputedFields: never
        Insert: {
          badge?: string
          category?: string
          countdown_enabled?: boolean
          countdown_ends_at?: string
          countdown_label?: string
          created_at?: string
          description?: string
          featured?: boolean
          gallery_urls?: NonNullable<Json>
          id: string
          image_url?: string
          name: string
          origin?: string
          prepaid_bonus_eligible?: boolean
          regular_price?: number
          ritual_note?: string
          sale_price?: number
          short_description?: string
          sku?: string
          slug: string
          status?: string
          stock?: number
          updated_at?: string
          variants?: NonNullable<Json>
          weight_or_size?: string
        }
        Update: {
          badge?: string
          category?: string
          countdown_enabled?: boolean
          countdown_ends_at?: string
          countdown_label?: string
          created_at?: string
          description?: string
          featured?: boolean
          gallery_urls?: NonNullable<Json>
          id?: string
          image_url?: string
          name?: string
          origin?: string
          prepaid_bonus_eligible?: boolean
          regular_price?: number
          ritual_note?: string
          sale_price?: number
          short_description?: string
          sku?: string
          slug?: string
          status?: string
          stock?: number
          updated_at?: string
          variants?: NonNullable<Json>
          weight_or_size?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          disabled: boolean
          email: string
          id: string
          name: string
          original_user_id: string | null
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          disabled?: boolean
          email: string
          id: string
          name?: string
          original_user_id?: string | null
          phone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          disabled?: boolean
          email?: string
          id?: string
          name?: string
          original_user_id?: string | null
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          brand_logo_url: string
          id: number
          reviews_enabled: boolean
          settings_json: NonNullable<Json>
          store_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_logo_url?: string
          id?: number
          reviews_enabled?: boolean
          settings_json?: NonNullable<Json>
          store_name?: string
          updated_at?: string
        }
        Update: {
          brand_logo_url?: string
          id?: number
          reviews_enabled?: boolean
          settings_json?: NonNullable<Json>
          store_name?: string
          updated_at?: string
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
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
