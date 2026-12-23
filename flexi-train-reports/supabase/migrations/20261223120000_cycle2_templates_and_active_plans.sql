-- Migração Ciclo 2: Modelos de Treino reutilizáveis e Fichas Ativas por Aluno
-- Projeto: FitTracker Pro
-- Idempotente e sem alterações nas 5 tabelas legadas (alunos, workouts, exercises, exercise_sets, app_settings)

-- 1. Tabela public.workout_templates
CREATE TABLE IF NOT EXISTS public.workout_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL CHECK (char_length(trim(nome)) > 0),
  categoria TEXT,
  descricao TEXT,
  workout_text TEXT NOT NULL,
  total_exercicios INTEGER NOT NULL DEFAULT 0,
  total_series INTEGER NOT NULL DEFAULT 0,
  total_repeticoes INTEGER NOT NULL DEFAULT 0,
  volume_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tabela public.student_active_plans
CREATE TABLE IF NOT EXISTS public.student_active_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES public.workout_templates(id) ON DELETE CASCADE,
  rotulo_divisao TEXT NOT NULL,
  ordem INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT student_active_plans_aluno_template_unique UNIQUE (aluno_id, template_id)
);

-- 3. Índices explícitos para FKs e queries filtradas por RLS
CREATE INDEX IF NOT EXISTS idx_workout_templates_user_id
  ON public.workout_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_workout_templates_user_updated
  ON public.workout_templates(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_active_plans_user_id
  ON public.student_active_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_student_active_plans_aluno_ordem
  ON public.student_active_plans(aluno_id, ordem ASC);
CREATE INDEX IF NOT EXISTS idx_student_active_plans_template_id
  ON public.student_active_plans(template_id);

-- 4. Habilitar Row Level Security
ALTER TABLE public.workout_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_active_plans ENABLE ROW LEVEL SECURITY;

-- 5. Políticas RLS estritas TO authenticated usando (select auth.uid()) = user_id

DROP POLICY IF EXISTS "workout_templates_select_own" ON public.workout_templates;
DROP POLICY IF EXISTS "workout_templates_insert_own" ON public.workout_templates;
DROP POLICY IF EXISTS "workout_templates_update_own" ON public.workout_templates;
DROP POLICY IF EXISTS "workout_templates_delete_own" ON public.workout_templates;

CREATE POLICY "workout_templates_select_own"
ON public.workout_templates FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "workout_templates_insert_own"
ON public.workout_templates FOR INSERT
TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "workout_templates_update_own"
ON public.workout_templates FOR UPDATE
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "workout_templates_delete_own"
ON public.workout_templates FOR DELETE
TO authenticated
USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "student_active_plans_select_own" ON public.student_active_plans;
DROP POLICY IF EXISTS "student_active_plans_insert_own" ON public.student_active_plans;
DROP POLICY IF EXISTS "student_active_plans_update_own" ON public.student_active_plans;
DROP POLICY IF EXISTS "student_active_plans_delete_own" ON public.student_active_plans;

CREATE POLICY "student_active_plans_select_own"
ON public.student_active_plans FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "student_active_plans_insert_own"
ON public.student_active_plans FOR INSERT
TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1
    FROM public.alunos a
    WHERE a.id = aluno_id
      AND a.user_id = (select auth.uid())
  )
  AND EXISTS (
    SELECT 1
    FROM public.workout_templates t
    WHERE t.id = template_id
      AND t.user_id = (select auth.uid())
  )
);

CREATE POLICY "student_active_plans_update_own"
ON public.student_active_plans FOR UPDATE
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1
    FROM public.alunos a
    WHERE a.id = aluno_id
      AND a.user_id = (select auth.uid())
  )
  AND EXISTS (
    SELECT 1
    FROM public.workout_templates t
    WHERE t.id = template_id
      AND t.user_id = (select auth.uid())
  )
);

CREATE POLICY "student_active_plans_delete_own"
ON public.student_active_plans FOR DELETE
TO authenticated
USING ((select auth.uid()) = user_id);
