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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      alunos: {
        Row: {
          created_at: string
          email: string
          foto_url: string | null
          id: string
          nome: string
          objetivo: string | null
          status: string
          telefone: string | null
          updated_at: string
          user_id: string
          whatsapp: string | null
        }
        Insert: {
          created_at?: string
          email: string
          foto_url?: string | null
          id?: string
          nome: string
          objetivo?: string | null
          status?: string
          telefone?: string | null
          updated_at?: string
          user_id?: string
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          foto_url?: string | null
          id?: string
          nome?: string
          objetivo?: string | null
          status?: string
          telefone?: string | null
          updated_at?: string
          user_id?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          user_id: string
          value: string
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          user_id?: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          user_id?: string
          value?: string
        }
        Relationships: []
      }
      exercise_sets: {
        Row: {
          created_at: string
          exercise_id: string
          id: string
          ordem: number
          peso: number
          repeticoes: string
          series: number
          user_id: string
          volume: number
        }
        Insert: {
          created_at?: string
          exercise_id: string
          id?: string
          ordem?: number
          peso: number
          repeticoes: string
          series: number
          user_id?: string
          volume: number
        }
        Update: {
          created_at?: string
          exercise_id?: string
          id?: string
          ordem?: number
          peso?: number
          repeticoes?: string
          series?: number
          user_id?: string
          volume?: number
        }
        Relationships: [
          {
            foreignKeyName: "exercise_sets_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          created_at: string
          id: string
          nome: string
          ordem: number
          total_series: number
          user_id: string
          volume_total: number
          workout_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          total_series?: number
          user_id?: string
          volume_total?: number
          workout_id: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          total_series?: number
          user_id?: string
          volume_total?: number
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_sessions: {
        Row: {
          aluno_id: string
          created_at: string
          data_aula: string
          duracao_min: number
          foco_divisao: string | null
          hora_inicio: string
          id: string
          observacoes: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          aluno_id: string
          created_at?: string
          data_aula: string
          duracao_min?: number
          foco_divisao?: string | null
          hora_inicio: string
          id?: string
          observacoes?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          data_aula?: string
          duracao_min?: number
          foco_divisao?: string | null
          hora_inicio?: string
          id?: string
          observacoes?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_sessions_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      student_accounts: {
        Row: {
          aluno_id: string
          auth_user_id: string
          created_at: string
          email: string
          id: string
          is_active: boolean
          trainer_user_id: string
          updated_at: string
        }
        Insert: {
          aluno_id: string
          auth_user_id: string
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
          trainer_user_id: string
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          auth_user_id?: string
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          trainer_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_accounts_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      student_active_plans: {
        Row: {
          aluno_id: string
          created_at: string
          id: string
          ordem: number
          rotulo_divisao: string
          template_id: string
          user_id: string
        }
        Insert: {
          aluno_id: string
          created_at?: string
          id?: string
          ordem?: number
          rotulo_divisao: string
          template_id: string
          user_id?: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          id?: string
          ordem?: number
          rotulo_divisao?: string
          template_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_active_plans_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_active_plans_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "workout_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      student_assessments: {
        Row: {
          abdomen_cm: number | null
          altura_cm: number | null
          aluno_id: string
          braco_dir_cm: number | null
          braco_esq_cm: number | null
          cintura_cm: number | null
          coxa_dir_cm: number | null
          coxa_esq_cm: number | null
          created_at: string
          data_avaliacao: string
          foto_costas_path: string | null
          foto_frente_path: string | null
          foto_lado_path: string | null
          id: string
          observacoes: string | null
          panturrilha_dir_cm: number | null
          panturrilha_esq_cm: number | null
          percentual_gordura: number | null
          peso_kg: number
          quadril_cm: number | null
          torax_cm: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          abdomen_cm?: number | null
          altura_cm?: number | null
          aluno_id: string
          braco_dir_cm?: number | null
          braco_esq_cm?: number | null
          cintura_cm?: number | null
          coxa_dir_cm?: number | null
          coxa_esq_cm?: number | null
          created_at?: string
          data_avaliacao?: string
          foto_costas_path?: string | null
          foto_frente_path?: string | null
          foto_lado_path?: string | null
          id?: string
          observacoes?: string | null
          panturrilha_dir_cm?: number | null
          panturrilha_esq_cm?: number | null
          percentual_gordura?: number | null
          peso_kg: number
          quadril_cm?: number | null
          torax_cm?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          abdomen_cm?: number | null
          altura_cm?: number | null
          aluno_id?: string
          braco_dir_cm?: number | null
          braco_esq_cm?: number | null
          cintura_cm?: number | null
          coxa_dir_cm?: number | null
          coxa_esq_cm?: number | null
          created_at?: string
          data_avaliacao?: string
          foto_costas_path?: string | null
          foto_frente_path?: string | null
          foto_lado_path?: string | null
          id?: string
          observacoes?: string | null
          panturrilha_dir_cm?: number | null
          panturrilha_esq_cm?: number | null
          percentual_gordura?: number | null
          peso_kg?: number
          quadril_cm?: number | null
          torax_cm?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_assessments_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      student_payments: {
        Row: {
          aluno_id: string
          competencia: string
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          descricao: string
          forma_pagamento: string | null
          id: string
          observacoes: string | null
          plan_id: string | null
          status: string
          updated_at: string
          user_id: string
          valor_centavos: number
        }
        Insert: {
          aluno_id: string
          competencia: string
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          descricao: string
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          plan_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          valor_centavos: number
        }
        Update: {
          aluno_id?: string
          competencia?: string
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          descricao?: string
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          plan_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "student_payments_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "student_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      student_plans: {
        Row: {
          aluno_id: string
          created_at: string
          dia_vencimento: number
          id: string
          nome_plano: string
          periodicidade: string
          status: string
          updated_at: string
          user_id: string
          valor_centavos: number
        }
        Insert: {
          aluno_id: string
          created_at?: string
          dia_vencimento: number
          id?: string
          nome_plano: string
          periodicidade?: string
          status?: string
          updated_at?: string
          user_id?: string
          valor_centavos: number
        }
        Update: {
          aluno_id?: string
          created_at?: string
          dia_vencimento?: number
          id?: string
          nome_plano?: string
          periodicidade?: string
          status?: string
          updated_at?: string
          user_id?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "student_plans_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      student_share_links: {
        Row: {
          aluno_id: string
          created_at: string
          id: string
          is_active: boolean
          show_assessment_summary: boolean
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          aluno_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          show_assessment_summary?: boolean
          token: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          show_assessment_summary?: boolean
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_share_links_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_templates: {
        Row: {
          categoria: string | null
          created_at: string
          descricao: string | null
          id: string
          nome: string
          total_exercicios: number
          total_repeticoes: number
          total_series: number
          updated_at: string
          user_id: string
          volume_total: number
          workout_text: string
        }
        Insert: {
          categoria?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          total_exercicios?: number
          total_repeticoes?: number
          total_series?: number
          updated_at?: string
          user_id?: string
          volume_total?: number
          workout_text: string
        }
        Update: {
          categoria?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          total_exercicios?: number
          total_repeticoes?: number
          total_series?: number
          updated_at?: string
          user_id?: string
          volume_total?: number
          workout_text?: string
        }
        Relationships: []
      }
      workouts: {
        Row: {
          aluno_id: string
          created_at: string
          data_treino: string
          id: string
          observacoes: string | null
          tipo_treino: string | null
          total_exercicios: number
          total_repeticoes: number
          total_series: number
          updated_at: string
          user_id: string
          volume_total: number
        }
        Insert: {
          aluno_id: string
          created_at?: string
          data_treino?: string
          id?: string
          observacoes?: string | null
          tipo_treino?: string | null
          total_exercicios?: number
          total_repeticoes?: number
          total_series?: number
          updated_at?: string
          user_id?: string
          volume_total?: number
        }
        Update: {
          aluno_id?: string
          created_at?: string
          data_treino?: string
          id?: string
          observacoes?: string | null
          tipo_treino?: string | null
          total_exercicios?: number
          total_repeticoes?: number
          total_series?: number
          updated_at?: string
          user_id?: string
          volume_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "workouts_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_my_account_role: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_public_student_portal: {
        Args: { p_token: string }
        Returns: Json
      }
      get_student_today_workspace: {
        Args: { p_today_date?: string }
        Returns: Json
      }
      submit_student_workout_checkin: {
        Args: {
          p_data_treino: string
          p_exercises: Json
          p_observacoes: string | null
          p_pse: number | null
          p_tipo_treino: string | null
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
    Enums: {},
  },
} as const
