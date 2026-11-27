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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        Insert: {
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          notes: string | null
          seller_id: string
          shipping_address: string
          shipping_name: string
          shipping_phone: string
          status: Database["public"]["Enums"]["order_status"]
          total: number
          updated_at: string
        }
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          notes?: string | null
          seller_id: string
          shipping_address: string
          shipping_name: string
          shipping_phone: string
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          seller_id?: string
          shipping_address?: string
          shipping_name?: string
          shipping_phone?: string
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          created_at: string
          description: string | null
          district: string | null
          id: string
          image_url: string | null
          name: string
          price: number
          seller_id: string
          shg_id: string | null
          state: string | null
          status: Database["public"]["Enums"]["listing_status"]
          stock: number
          unit: string | null
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          district?: string | null
          id?: string
          image_url?: string | null
          name: string
          price: number
          seller_id: string
          shg_id?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["listing_status"]
          stock?: number
          unit?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          district?: string | null
          id?: string
          image_url?: string | null
          name?: string
          price?: number
          seller_id?: string
          shg_id?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["listing_status"]
          stock?: number
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_shg_id_fkey"
            columns: ["shg_id"]
            isOneToOne: false
            referencedRelation: "shgs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          business_name: string | null
          created_at: string
          district: string | null
          full_name: string
          id: string
          phone: string | null
          skills: string[]
          state: string | null
          updated_at: string
          village: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          business_name?: string | null
          created_at?: string
          district?: string | null
          full_name?: string
          id: string
          phone?: string | null
          skills?: string[]
          state?: string | null
          updated_at?: string
          village?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          business_name?: string | null
          created_at?: string
          district?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          skills?: string[]
          state?: string | null
          updated_at?: string
          village?: string | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          product_id: string
          rating: number
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          product_id: string
          rating: number
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          product_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          contact_phone: string | null
          created_at: string
          customer_id: string
          id: string
          message: string
          preferred_date: string | null
          provider_id: string
          service_id: string
          status: Database["public"]["Enums"]["request_status"]
        }
        Insert: {
          contact_phone?: string | null
          created_at?: string
          customer_id: string
          id?: string
          message: string
          preferred_date?: string | null
          provider_id: string
          service_id: string
          status?: Database["public"]["Enums"]["request_status"]
        }
        Update: {
          contact_phone?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          message?: string
          preferred_date?: string | null
          provider_id?: string
          service_id?: string
          status?: Database["public"]["Enums"]["request_status"]
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          availability: string | null
          category: string
          created_at: string
          description: string | null
          district: string | null
          id: string
          image_url: string | null
          provider_id: string
          rate: number | null
          rate_unit: string | null
          state: string | null
          status: Database["public"]["Enums"]["listing_status"]
          title: string
        }
        Insert: {
          availability?: string | null
          category: string
          created_at?: string
          description?: string | null
          district?: string | null
          id?: string
          image_url?: string | null
          provider_id: string
          rate?: number | null
          rate_unit?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["listing_status"]
          title: string
        }
        Update: {
          availability?: string | null
          category?: string
          created_at?: string
          description?: string | null
          district?: string | null
          id?: string
          image_url?: string | null
          provider_id?: string
          rate?: number | null
          rate_unit?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["listing_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shg_activities: {
        Row: {
          activity_date: string
          attendance: number | null
          created_at: string
          id: string
          kind: string
          notes: string | null
          recorded_by: string
          savings_amount: number | null
          shg_id: string
          title: string
        }
        Insert: {
          activity_date?: string
          attendance?: number | null
          created_at?: string
          id?: string
          kind?: string
          notes?: string | null
          recorded_by: string
          savings_amount?: number | null
          shg_id: string
          title: string
        }
        Update: {
          activity_date?: string
          attendance?: number | null
          created_at?: string
          id?: string
          kind?: string
          notes?: string | null
          recorded_by?: string
          savings_amount?: number | null
          shg_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "shg_activities_shg_id_fkey"
            columns: ["shg_id"]
            isOneToOne: false
            referencedRelation: "shgs"
            referencedColumns: ["id"]
          },
        ]
      }
      shg_members: {
        Row: {
          created_at: string
          id: string
          position: string | null
          shg_id: string
          status: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          position?: string | null
          shg_id: string
          status?: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: string | null
          shg_id?: string
          status?: Database["public"]["Enums"]["membership_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shg_members_shg_id_fkey"
            columns: ["shg_id"]
            isOneToOne: false
            referencedRelation: "shgs"
            referencedColumns: ["id"]
          },
        ]
      }
      shgs: {
        Row: {
          activities: string | null
          coordinator_id: string | null
          created_at: string
          created_by: string
          description: string | null
          district: string
          formed_on: string | null
          id: string
          name: string
          state: string
          status: Database["public"]["Enums"]["shg_status"]
          village: string | null
        }
        Insert: {
          activities?: string | null
          coordinator_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          district: string
          formed_on?: string | null
          id?: string
          name: string
          state: string
          status?: Database["public"]["Enums"]["shg_status"]
          village?: string | null
        }
        Update: {
          activities?: string | null
          coordinator_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          district?: string
          formed_on?: string | null
          id?: string
          name?: string
          state?: string
          status?: Database["public"]["Enums"]["shg_status"]
          village?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          scope_district: string | null
          scope_state: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          scope_district?: string | null
          scope_state?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          scope_district?: string | null
          scope_state?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_manage_shg: {
        Args: { _shg: string; _user: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_for: {
        Args: { _district: string; _state: string; _user_id: string }
        Returns: boolean
      }
      is_shg_member: { Args: { _shg: string; _user: string }; Returns: boolean }
      list_role_users: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: {
          district: string
          full_name: string
          id: string
          scope_district: string
          scope_state: string
          state: string
        }[]
      }
      managed_shgs: {
        Args: never
        Returns: {
          activities: string | null
          coordinator_id: string | null
          created_at: string
          created_by: string
          description: string | null
          district: string
          formed_on: string | null
          id: string
          name: string
          state: string
          status: Database["public"]["Enums"]["shg_status"]
          village: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "shgs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      my_profile: {
        Args: never
        Returns: {
          avatar_url: string | null
          bio: string | null
          business_name: string | null
          created_at: string
          district: string | null
          full_name: string
          id: string
          phone: string | null
          skills: string[]
          state: string | null
          updated_at: string
          village: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      place_order: {
        Args: {
          _address: string
          _items: Json
          _name: string
          _notes: string
          _phone: string
        }
        Returns: string[]
      }
      platform_stats: { Args: never; Returns: Json }
    }
    Enums: {
      app_role:
        | "member"
        | "buyer"
        | "coordinator"
        | "district_admin"
        | "state_admin"
        | "national_admin"
      listing_status: "draft" | "published" | "archived"
      membership_status: "pending" | "approved" | "rejected"
      order_status:
        | "placed"
        | "confirmed"
        | "shipped"
        | "delivered"
        | "cancelled"
      request_status: "new" | "accepted" | "declined" | "completed"
      shg_status: "pending" | "approved" | "rejected"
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
        "member",
        "buyer",
        "coordinator",
        "district_admin",
        "state_admin",
        "national_admin",
      ],
      listing_status: ["draft", "published", "archived"],
      membership_status: ["pending", "approved", "rejected"],
      order_status: [
        "placed",
        "confirmed",
        "shipped",
        "delivered",
        "cancelled",
      ],
      request_status: ["new", "accepted", "declined", "completed"],
      shg_status: ["pending", "approved", "rejected"],
    },
  },
} as const
