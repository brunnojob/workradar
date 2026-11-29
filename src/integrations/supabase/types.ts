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
      campanhas_copy: {
        Row: {
          canal: string
          criado_em: string
          cta: string | null
          headline: string | null
          id: string
          lead_id: string
          mensagem_gerada: string | null
        }
        Insert: {
          canal: string
          criado_em?: string
          cta?: string | null
          headline?: string | null
          id?: string
          lead_id: string
          mensagem_gerada?: string | null
        }
        Update: {
          canal?: string
          criado_em?: string
          cta?: string | null
          headline?: string | null
          id?: string
          lead_id?: string
          mensagem_gerada?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campanhas_copy_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_b2b"
            referencedColumns: ["id"]
          },
        ]
      }
      divulgacoes_diarias: {
        Row: {
          created_at: string
          dia: string
          id: string
          pecas: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          dia: string
          id?: string
          pecas: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          dia?: string
          id?: string
          pecas?: Json
          updated_at?: string
        }
        Relationships: []
      }
      historico_varreduras: {
        Row: {
          executado_em: string
          fonte_usada: string | null
          id: string
          raio_km: number | null
          regiao_alvo: string | null
          termo_busca: string | null
          total_captado: number | null
        }
        Insert: {
          executado_em?: string
          fonte_usada?: string | null
          id?: string
          raio_km?: number | null
          regiao_alvo?: string | null
          termo_busca?: string | null
          total_captado?: number | null
        }
        Update: {
          executado_em?: string
          fonte_usada?: string | null
          id?: string
          raio_km?: number | null
          regiao_alvo?: string | null
          termo_busca?: string | null
          total_captado?: number | null
        }
        Relationships: []
      }
      leads_b2b: {
        Row: {
          bairro: string | null
          cidade: string | null
          cnae_principal: string | null
          cnpj: string | null
          criado_em: string
          dados_receita: Json | null
          email_publico: string | null
          endereco: string | null
          fonte_dados: string | null
          fonte_ref: string | null
          frente_negocio: string | null
          id: string
          latitude: number | null
          longitude: number | null
          nome_fantasia: string | null
          razao_social: string | null
          score_aderencia: number | null
          segmento: string | null
          site: string | null
          status_funil: string
          telefone_publico: string | null
          uf: string | null
        }
        Insert: {
          bairro?: string | null
          cidade?: string | null
          cnae_principal?: string | null
          cnpj?: string | null
          criado_em?: string
          dados_receita?: Json | null
          email_publico?: string | null
          endereco?: string | null
          fonte_dados?: string | null
          fonte_ref?: string | null
          frente_negocio?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          nome_fantasia?: string | null
          razao_social?: string | null
          score_aderencia?: number | null
          segmento?: string | null
          site?: string | null
          status_funil?: string
          telefone_publico?: string | null
          uf?: string | null
        }
        Update: {
          bairro?: string | null
          cidade?: string | null
          cnae_principal?: string | null
          cnpj?: string | null
          criado_em?: string
          dados_receita?: Json | null
          email_publico?: string | null
          endereco?: string | null
          fonte_dados?: string | null
          fonte_ref?: string | null
          frente_negocio?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          nome_fantasia?: string | null
          razao_social?: string | null
          score_aderencia?: number | null
          segmento?: string | null
          site?: string | null
          status_funil?: string
          telefone_publico?: string | null
          uf?: string | null
        }
        Relationships: []
      }
      maps_sincronizacoes: {
        Row: {
          chave: string
          created_at: string
          resultado: Json | null
          updated_at: string
        }
        Insert: {
          chave: string
          created_at?: string
          resultado?: Json | null
          updated_at?: string
        }
        Update: {
          chave?: string
          created_at?: string
          resultado?: Json | null
          updated_at?: string
        }
        Relationships: []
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
    Enums: {},
  },
} as const
