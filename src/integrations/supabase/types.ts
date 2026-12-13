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
      acoes_financeiras: {
        Row: {
          arrecadado: number
          congregacao_id: string | null
          created_at: string
          created_by: string | null
          data_prevista: string | null
          despesas: number
          id: string
          meta: number
          nome: string
          observacoes: string | null
          responsavel: string | null
        }
        ComputedFields: never
        Insert: {
          arrecadado?: number
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data_prevista?: string | null
          despesas?: number
          id?: string
          meta?: number
          nome: string
          observacoes?: string | null
          responsavel?: string | null
        }
        Update: {
          arrecadado?: number
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data_prevista?: string | null
          despesas?: number
          id?: string
          meta?: number
          nome?: string
          observacoes?: string | null
          responsavel?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "acoes_financeiras_congregacao_id_fkey"
            columns: ["congregacao_id"]
            isOneToOne: false
            referencedRelation: "congregacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      adolescentes: {
        Row: {
          batizado_aguas: string | null
          batizado_espirito_santo: string | null
          congregacao_id: string | null
          created_at: string
          created_by: string | null
          data_entrada: string | null
          id: string
          lider_id: string | null
          nascimento: string | null
          nome: string
          observacoes: string | null
          responsavel_nome: string | null
          responsavel_whatsapp: string | null
          situacao: string
        }
        ComputedFields: never
        Insert: {
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data_entrada?: string | null
          id?: string
          lider_id?: string | null
          nascimento?: string | null
          nome: string
          observacoes?: string | null
          situacao?: string
        }
        Update: {
          batizado_aguas?: string | null
          batizado_espirito_santo?: string | null
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data_entrada?: string | null
          id?: string
          lider_id?: string | null
          nascimento?: string | null
          nome?: string
          observacoes?: string | null
          responsavel_nome?: string | null
          responsavel_whatsapp?: string | null
          situacao?: string
        }
        Relationships: [
          {
            foreignKeyName: "adolescentes_congregacao_id_fkey"
            columns: ["congregacao_id"]
            isOneToOne: false
            referencedRelation: "congregacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adolescentes_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "lideres"
            referencedColumns: ["id"]
          },
        ]
      }
      atividades: {
        Row: {
          congregacao_id: string | null
          created_at: string
          created_by: string | null
          data: string
          descricao: string | null
          hora: string | null
          id: string
          realizada: boolean
          recorrencia: string
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data: string
          descricao?: string | null
          hora?: string | null
          id?: string
          realizada?: boolean
          recorrencia?: string
          tipo?: string
          titulo: string
        }
        Update: {
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          descricao?: string | null
          hora?: string | null
          id?: string
          realizada?: boolean
          recorrencia?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "atividades_congregacao_id_fkey"
            columns: ["congregacao_id"]
            isOneToOne: false
            referencedRelation: "congregacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria: {
        Row: {
          acao: string
          created_at: string
          dados: Json | null
          id: number
          registro_id: string | null
          tabela: string
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          dados?: Json | null
          id?: number
          registro_id?: string | null
          tabela: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          dados?: Json | null
          id?: number
          registro_id?: string | null
          tabela?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      congregacoes: {
        Row: {
          coordenador_id: string | null
          created_at: string
          created_by: string | null
          cultos: string | null
          endereco: string | null
          ensaios: string | null
          id: string
          nome: string
          observacoes: string | null
          pastor: string | null
          programacao_mensal: string | null
          projetos: string | null
          qtd_adolescentes: number
          qtd_auxiliares: number
          reunioes_adolescentes: string | null
          situacao: string
          trabalhos_evangelisticos: string | null
        }
        ComputedFields: never
        Insert: {
          coordenador_id?: string | null
          created_at?: string
          created_by?: string | null
          cultos?: string | null
          endereco?: string | null
          ensaios?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          pastor?: string | null
          programacao_mensal?: string | null
          projetos?: string | null
          qtd_adolescentes?: number
          qtd_auxiliares?: number
          reunioes_adolescentes?: string | null
          situacao?: string
          trabalhos_evangelisticos?: string | null
        }
        Update: {
          coordenador_id?: string | null
          created_at?: string
          created_by?: string | null
          cultos?: string | null
          endereco?: string | null
          ensaios?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          pastor?: string | null
          programacao_mensal?: string | null
          projetos?: string | null
          qtd_adolescentes?: number
          qtd_auxiliares?: number
          reunioes_adolescentes?: string | null
          situacao?: string
          trabalhos_evangelisticos?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "congregacoes_coordenador_id_fkey"
            columns: ["coordenador_id"]
            isOneToOne: false
            referencedRelation: "equipe"
            referencedColumns: ["id"]
          },
        ]
      }
      contagens: {
        Row: {
          congregacao_id: string
          created_at: string
          created_by: string | null
          data: string
          id: string
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          congregacao_id: string
          created_at?: string
          created_by?: string | null
          data?: string
          id?: string
          quantidade: number
        }
        Update: {
          congregacao_id?: string
          created_at?: string
          created_by?: string | null
          data?: string
          id?: string
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "contagens_congregacao_id_fkey"
            columns: ["congregacao_id"]
            isOneToOne: false
            referencedRelation: "congregacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      contatos: {
        Row: {
          assunto: string
          conversa: string | null
          created_at: string
          created_by: string | null
          data: string
          id: string
          lider_id: string
          meio: string
          respondeu: boolean
          responsavel: string | null
          resposta: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          assunto: string
          conversa?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          id?: string
          lider_id: string
          meio?: string
          respondeu?: boolean
          responsavel?: string | null
          resposta?: string | null
          status?: string
        }
        Update: {
          assunto?: string
          conversa?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          id?: string
          lider_id?: string
          meio?: string
          respondeu?: boolean
          responsavel?: string | null
          resposta?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "contatos_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "lideres"
            referencedColumns: ["id"]
          },
        ]
      }
      equipe: {
        Row: {
          area: string | null
          categoria: string
          created_at: string
          created_by: string | null
          foto_url: string | null
          funcao: string | null
          id: string
          nome: string
          responsabilidades: string | null
          status: string
          superior_id: string | null
          telefone: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          categoria?: string
          created_at?: string
          created_by?: string | null
          foto_url?: string | null
          funcao?: string | null
          id?: string
          nome: string
          responsabilidades?: string | null
          status?: string
          superior_id?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Update: {
          area?: string | null
          categoria?: string
          created_at?: string
          created_by?: string | null
          foto_url?: string | null
          funcao?: string | null
          id?: string
          nome?: string
          responsabilidades?: string | null
          status?: string
          superior_id?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipe_superior_id_fkey"
            columns: ["superior_id"]
            isOneToOne: false
            referencedRelation: "equipe"
            referencedColumns: ["id"]
          },
        ]
      }
      lideres: {
        Row: {
          congregacao_id: string | null
          created_at: string
          created_by: string | null
          data_inicio: string | null
          data_nascimento: string | null
          id: string
          nome: string
          observacoes: string | null
          pastor: string | null
          posicao: string
          qtd_adolescentes: number
          status: string
          telefone: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data_inicio?: string | null
          data_nascimento?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          pastor?: string | null
          posicao?: string
          qtd_adolescentes?: number
          status?: string
          telefone?: string | null
          whatsapp?: string | null
        }
        Update: {
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data_inicio?: string | null
          data_nascimento?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          pastor?: string | null
          posicao?: string
          qtd_adolescentes?: number
          status?: string
          telefone?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lideres_congregacao_id_fkey"
            columns: ["congregacao_id"]
            isOneToOne: false
            referencedRelation: "congregacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentos: {
        Row: {
          categoria: string | null
          comprovante_path: string | null
          congregacao_id: string | null
          created_at: string
          created_by: string | null
          data: string
          descricao: string
          forma_pagamento: string | null
          id: string
          observacoes: string | null
          responsavel: string | null
          situacao: string
          tipo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          comprovante_path?: string | null
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          descricao: string
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          responsavel?: string | null
          situacao?: string
          tipo: string
          valor?: number
        }
        Update: {
          categoria?: string | null
          comprovante_path?: string | null
          congregacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          descricao?: string
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          responsavel?: string | null
          situacao?: string
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "movimentos_congregacao_id_fkey"
            columns: ["congregacao_id"]
            isOneToOne: false
            referencedRelation: "congregacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      presencas: {
        Row: {
          created_at: string
          data_justificativa: string | null
          id: string
          justificativa: string | null
          lider_id: string
          registrado_por: string | null
          reuniao_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_justificativa?: string | null
          id?: string
          justificativa?: string | null
          lider_id: string
          registrado_por?: string | null
          reuniao_id: string
          status?: string
        }
        Update: {
          created_at?: string
          data_justificativa?: string | null
          id?: string
          justificativa?: string | null
          lider_id?: string
          registrado_por?: string | null
          reuniao_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "presencas_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "lideres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencas_reuniao_id_fkey"
            columns: ["reuniao_id"]
            isOneToOne: false
            referencedRelation: "reunioes"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nome: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          nome?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nome?: string | null
        }
        Relationships: []
      }
      reunioes: {
        Row: {
          created_at: string
          created_by: string | null
          data: string
          id: string
          local: string | null
          pauta: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data: string
          id?: string
          local?: string | null
          pauta?: string | null
          titulo: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: string
          id?: string
          local?: string | null
          pauta?: string | null
          titulo?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      vinculos_congregacao: {
        Row: {
          congregacao_id: string
          created_at: string
          lider_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          congregacao_id: string
          created_at?: string
          lider_id?: string | null
          user_id: string
        }
        Update: {
          congregacao_id?: string
          created_at?: string
          lider_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vinculos_congregacao_congregacao_id_fkey"
            columns: ["congregacao_id"]
            isOneToOne: false
            referencedRelation: "congregacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vinculos_congregacao_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "lideres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vinculos_congregacao_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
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
      can_finance: { Args: { _u: string }; Returns: boolean }
      can_see_cong: { Args: { _c: string; _u: string }; Returns: boolean }
      can_see_lider: { Args: { _l: string; _u: string }; Returns: boolean }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_general: { Args: { _u: string }; Returns: boolean }
      is_sector: { Args: { _u: string }; Returns: boolean }
      is_staff: { Args: { _u: string }; Returns: boolean }
      my_cong: { Args: { _u: string }; Returns: string }
      my_lider: { Args: { _u: string }; Returns: string }
    }
    Enums: {
      app_role:
        | "admin"
        | "coord_geral"
        | "coord_setorial"
        | "secretaria"
        | "tesouraria"
        | "equipe"
        | "colaborador"
        | "lider_cong"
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
        "coord_geral",
        "coord_setorial",
        "secretaria",
        "tesouraria",
        "equipe",
        "colaborador",
        "lider_cong",
      ],
    },
  },
} as const
