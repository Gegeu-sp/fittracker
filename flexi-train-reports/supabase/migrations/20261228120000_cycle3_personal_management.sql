-- Migração Ciclo 3: Gestão Completa do Personal
-- Inclui: student_assessments, scheduled_sessions, student_plans, student_payments, student_share_links,
--         bucket privado assessment-photos e RPC segura get_public_student_portal (SECURITY DEFINER).
-- Idempotente e sem alterações nas 7 tabelas existentes.

-- =====================================================================
-- 1. public.student_assessments (F2 - Avaliação Física)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.student_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  data_avaliacao DATE NOT NULL DEFAULT CURRENT_DATE,
  peso_kg NUMERIC(6,2) NOT NULL CHECK (peso_kg > 0 AND peso_kg <= 400),
  altura_cm NUMERIC(5,1) CHECK (altura_cm IS NULL OR (altura_cm >= 50 AND altura_cm <= 260)),
  percentual_gordura NUMERIC(5,2) CHECK (percentual_gordura IS NULL OR (percentual_gordura >= 1 AND percentual_gordura <= 70)),
  torax_cm NUMERIC(5,1),
  cintura_cm NUMERIC(5,1),
  abdomen_cm NUMERIC(5,1),
  quadril_cm NUMERIC(5,1),
  braco_dir_cm NUMERIC(5,1),
  braco_esq_cm NUMERIC(5,1),
  coxa_dir_cm NUMERIC(5,1),
  coxa_esq_cm NUMERIC(5,1),
  panturrilha_dir_cm NUMERIC(5,1),
  panturrilha_esq_cm NUMERIC(5,1),
  foto_frente_path TEXT,
  foto_lado_path TEXT,
  foto_costas_path TEXT,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_assessments_user_id
  ON public.student_assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_student_assessments_aluno_data
  ON public.student_assessments(aluno_id, data_avaliacao DESC);

ALTER TABLE public.student_assessments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_assessments_select_own" ON public.student_assessments;
DROP POLICY IF EXISTS "student_assessments_insert_own" ON public.student_assessments;
DROP POLICY IF EXISTS "student_assessments_update_own" ON public.student_assessments;
DROP POLICY IF EXISTS "student_assessments_delete_own" ON public.student_assessments;

CREATE POLICY "student_assessments_select_own"
ON public.student_assessments FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "student_assessments_insert_own"
ON public.student_assessments FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
);

CREATE POLICY "student_assessments_update_own"
ON public.student_assessments FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
);

CREATE POLICY "student_assessments_delete_own"
ON public.student_assessments FOR DELETE TO authenticated
USING ((select auth.uid()) = user_id);

-- =====================================================================
-- 2. public.scheduled_sessions (F3 - Agenda e Controle de Presença)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.scheduled_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  data_aula DATE NOT NULL,
  hora_inicio TEXT NOT NULL CHECK (hora_inicio ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  duracao_min INTEGER NOT NULL DEFAULT 60 CHECK (duracao_min >= 15 AND duracao_min <= 240),
  foco_divisao TEXT,
  status TEXT NOT NULL DEFAULT 'agendada' CHECK (status IN ('agendada', 'presente', 'falta', 'remarcada')),
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scheduled_sessions_user_data
  ON public.scheduled_sessions(user_id, data_aula ASC, hora_inicio ASC);
CREATE INDEX IF NOT EXISTS idx_scheduled_sessions_aluno_id
  ON public.scheduled_sessions(aluno_id);

ALTER TABLE public.scheduled_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "scheduled_sessions_select_own" ON public.scheduled_sessions;
DROP POLICY IF EXISTS "scheduled_sessions_insert_own" ON public.scheduled_sessions;
DROP POLICY IF EXISTS "scheduled_sessions_update_own" ON public.scheduled_sessions;
DROP POLICY IF EXISTS "scheduled_sessions_delete_own" ON public.scheduled_sessions;

CREATE POLICY "scheduled_sessions_select_own"
ON public.scheduled_sessions FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "scheduled_sessions_insert_own"
ON public.scheduled_sessions FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
);

CREATE POLICY "scheduled_sessions_update_own"
ON public.scheduled_sessions FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
);

CREATE POLICY "scheduled_sessions_delete_own"
ON public.scheduled_sessions FOR DELETE TO authenticated
USING ((select auth.uid()) = user_id);

-- =====================================================================
-- 3. public.student_plans (F5 - Planos Comerciais)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.student_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  aluno_id UUID NOT NULL UNIQUE REFERENCES public.alunos(id) ON DELETE CASCADE,
  nome_plano TEXT NOT NULL CHECK (char_length(trim(nome_plano)) > 0),
  periodicidade TEXT NOT NULL DEFAULT 'mensal' CHECK (periodicidade IN ('mensal', 'trimestral', 'semestral', 'pacote', 'personalizado')),
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos >= 0),
  dia_vencimento INTEGER NOT NULL CHECK (dia_vencimento >= 1 AND dia_vencimento <= 31),
  status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'pausado', 'cancelado')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_plans_user_id
  ON public.student_plans(user_id);

ALTER TABLE public.student_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_plans_select_own" ON public.student_plans;
DROP POLICY IF EXISTS "student_plans_insert_own" ON public.student_plans;
DROP POLICY IF EXISTS "student_plans_update_own" ON public.student_plans;
DROP POLICY IF EXISTS "student_plans_delete_own" ON public.student_plans;

CREATE POLICY "student_plans_select_own"
ON public.student_plans FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "student_plans_insert_own"
ON public.student_plans FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
);

CREATE POLICY "student_plans_update_own"
ON public.student_plans FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
);

CREATE POLICY "student_plans_delete_own"
ON public.student_plans FOR DELETE TO authenticated
USING ((select auth.uid()) = user_id);

-- =====================================================================
-- 4. public.student_payments (F5 - Mensalidades e Cobranças)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.student_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES public.student_plans(id) ON DELETE SET NULL,
  competencia TEXT NOT NULL CHECK (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  descricao TEXT NOT NULL,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos >= 0),
  data_vencimento DATE NOT NULL,
  data_pagamento DATE,
  forma_pagamento TEXT CHECK (forma_pagamento IS NULL OR forma_pagamento IN ('pix', 'dinheiro', 'cartao', 'transferencia', 'outra')),
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'pago', 'cancelado')),
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_payments_user_comp
  ON public.student_payments(user_id, competencia DESC);
CREATE INDEX IF NOT EXISTS idx_student_payments_aluno_id
  ON public.student_payments(aluno_id);
CREATE INDEX IF NOT EXISTS idx_student_payments_plan_id
  ON public.student_payments(plan_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_student_payments_unique_plan_competencia
  ON public.student_payments (aluno_id, competencia)
  WHERE plan_id IS NOT NULL AND status <> 'cancelado';

ALTER TABLE public.student_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_payments_select_own" ON public.student_payments;
DROP POLICY IF EXISTS "student_payments_insert_own" ON public.student_payments;
DROP POLICY IF EXISTS "student_payments_update_own" ON public.student_payments;
DROP POLICY IF EXISTS "student_payments_delete_own" ON public.student_payments;

CREATE POLICY "student_payments_select_own"
ON public.student_payments FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "student_payments_insert_own"
ON public.student_payments FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
  AND (
    plan_id IS NULL OR EXISTS (
      SELECT 1 FROM public.student_plans p
      WHERE p.id = plan_id AND p.user_id = (select auth.uid())
    )
  )
);

CREATE POLICY "student_payments_update_own"
ON public.student_payments FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
  AND (
    plan_id IS NULL OR EXISTS (
      SELECT 1 FROM public.student_plans p
      WHERE p.id = plan_id AND p.user_id = (select auth.uid())
    )
  )
);

CREATE POLICY "student_payments_delete_own"
ON public.student_payments FOR DELETE TO authenticated
USING ((select auth.uid()) = user_id);

-- =====================================================================
-- 5. public.student_share_links (F6 - Link Público Revogável)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.student_share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  aluno_id UUID NOT NULL UNIQUE REFERENCES public.alunos(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE CHECK (char_length(token) >= 16),
  is_active BOOLEAN NOT NULL DEFAULT true,
  show_assessment_summary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_share_links_user_id
  ON public.student_share_links(user_id);

ALTER TABLE public.student_share_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_share_links_select_own" ON public.student_share_links;
DROP POLICY IF EXISTS "student_share_links_insert_own" ON public.student_share_links;
DROP POLICY IF EXISTS "student_share_links_update_own" ON public.student_share_links;
DROP POLICY IF EXISTS "student_share_links_delete_own" ON public.student_share_links;

CREATE POLICY "student_share_links_select_own"
ON public.student_share_links FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "student_share_links_insert_own"
ON public.student_share_links FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
);

CREATE POLICY "student_share_links_update_own"
ON public.student_share_links FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.alunos a
    WHERE a.id = aluno_id AND a.user_id = (select auth.uid())
  )
);

CREATE POLICY "student_share_links_delete_own"
ON public.student_share_links FOR DELETE TO authenticated
USING ((select auth.uid()) = user_id);

-- =====================================================================
-- 6. Bucket privado assessment-photos (F2 - Fotos privadas)
-- =====================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('assessment-photos', 'assessment-photos', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "assessment_photos_select_own" ON storage.objects;
DROP POLICY IF EXISTS "assessment_photos_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "assessment_photos_update_own" ON storage.objects;
DROP POLICY IF EXISTS "assessment_photos_delete_own" ON storage.objects;

CREATE POLICY "assessment_photos_select_own"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'assessment-photos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "assessment_photos_insert_own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'assessment-photos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "assessment_photos_update_own"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'assessment-photos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
)
WITH CHECK (
  bucket_id = 'assessment-photos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "assessment_photos_delete_own"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'assessment-photos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

-- =====================================================================
-- 7. RPC SECURITY DEFINER whitelisted para Portal Público do Aluno (F6)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.get_public_student_portal(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_link public.student_share_links%ROWTYPE;
  v_student JSONB;
  v_trainer JSONB;
  v_active_plan JSONB;
  v_recent_workouts JSONB;
  v_total_sessions INTEGER;
  v_sessions_30d INTEGER;
  v_latest_assessment JSONB;
  v_trainer_raw TEXT;
BEGIN
  IF p_token IS NULL OR char_length(trim(p_token)) < 16 THEN
    RETURN NULL;
  END IF;

  SELECT *
  INTO v_link
  FROM public.student_share_links
  WHERE token = trim(p_token)
    AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Apenas nome e objetivo (ZERO email, telefone, whatsapp, foto_url)
  SELECT jsonb_build_object(
    'nome', a.nome,
    'objetivo', a.objetivo
  )
  INTO v_student
  FROM public.alunos a
  WHERE a.id = v_link.aluno_id
    AND a.user_id = v_link.user_id;

  IF v_student IS NULL THEN
    RETURN NULL;
  END IF;

  -- Perfil público do personal (somente campos de exibição)
  SELECT value
  INTO v_trainer_raw
  FROM public.app_settings
  WHERE user_id = v_link.user_id
    AND key = 'trainer_profile_v1'
  LIMIT 1;

  IF v_trainer_raw IS NOT NULL THEN
    BEGIN
      SELECT jsonb_build_object(
        'displayName', COALESCE(v_trainer_raw::jsonb->>'displayName', ''),
        'cref', COALESCE(v_trainer_raw::jsonb->>'cref', ''),
        'instagram', COALESCE(v_trainer_raw::jsonb->>'instagram', ''),
        'signatureQuote', COALESCE(v_trainer_raw::jsonb->>'signatureQuote', '')
      )
      INTO v_trainer;
    EXCEPTION WHEN OTHERS THEN
      v_trainer := jsonb_build_object('displayName', '', 'cref', '', 'instagram', '', 'signatureQuote', '');
    END;
  ELSE
    v_trainer := jsonb_build_object('displayName', '', 'cref', '', 'instagram', '', 'signatureQuote', '');
  END IF;

  -- Ficha Ativa ordenada
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'rotuloDivisao', sap.rotulo_divisao,
        'templateNome', wt.nome,
        'workoutText', wt.workout_text,
        'totalExercicios', wt.total_exercicios,
        'totalSeries', wt.total_series,
        'volumeTotal', wt.volume_total
      )
      ORDER BY sap.ordem ASC
    ),
    '[]'::jsonb
  )
  INTO v_active_plan
  FROM public.student_active_plans sap
  JOIN public.workout_templates wt ON wt.id = sap.template_id
  WHERE sap.aluno_id = v_link.aluno_id
    AND sap.user_id = v_link.user_id;

  -- Últimos 12 treinos (SEM observacoes internas)
  SELECT COALESCE(
    jsonb_agg(sub.item ORDER BY sub.data_treino DESC, sub.created_at DESC),
    '[]'::jsonb
  )
  INTO v_recent_workouts
  FROM (
    SELECT
      w.data_treino,
      w.created_at,
      jsonb_build_object(
        'id', w.id,
        'dataTreino', w.data_treino,
        'tipoTreino', w.tipo_treino,
        'totalExercicios', w.total_exercicios,
        'totalSeries', w.total_series,
        'totalRepeticoes', w.total_repeticoes,
        'volumeTotal', w.volume_total,
        'exercises', COALESCE(
          (
            SELECT jsonb_agg(
              jsonb_build_object(
                'nome', e.nome,
                'totalSeries', e.total_series,
                'volumeTotal', e.volume_total,
                'sets', COALESCE(
                  (
                    SELECT jsonb_agg(
                      jsonb_build_object(
                        'series', es.series,
                        'repeticoes', es.repeticoes,
                        'peso', es.peso
                      )
                      ORDER BY es.ordem ASC
                    )
                    FROM public.exercise_sets es
                    WHERE es.exercise_id = e.id
                  ),
                  '[]'::jsonb
                )
              )
              ORDER BY e.ordem ASC
            )
            FROM public.exercises e
            WHERE e.workout_id = w.id
          ),
          '[]'::jsonb
        )
      ) AS item
    FROM public.workouts w
    WHERE w.aluno_id = v_link.aluno_id
      AND w.user_id = v_link.user_id
    ORDER BY w.data_treino DESC, w.created_at DESC
    LIMIT 12
  ) sub;

  SELECT
    COUNT(*)::INTEGER,
    COUNT(*) FILTER (WHERE data_treino >= (CURRENT_DATE - INTERVAL '29 days')::DATE)::INTEGER
  INTO v_total_sessions, v_sessions_30d
  FROM public.workouts
  WHERE aluno_id = v_link.aluno_id
    AND user_id = v_link.user_id;

  -- Resumo numérico da última avaliação apenas se explicitamente autorizado (ZERO fotos e observações)
  IF v_link.show_assessment_summary THEN
    SELECT jsonb_build_object(
      'dataAvaliacao', sa.data_avaliacao,
      'pesoKg', sa.peso_kg,
      'alturaCm', sa.altura_cm,
      'imc', CASE
        WHEN sa.altura_cm IS NOT NULL AND sa.altura_cm > 0
          THEN ROUND((sa.peso_kg / POWER(sa.altura_cm / 100.0, 2))::NUMERIC, 1)
        ELSE NULL
      END,
      'percentualGordura', sa.percentual_gordura
    )
    INTO v_latest_assessment
    FROM public.student_assessments sa
    WHERE sa.aluno_id = v_link.aluno_id
      AND sa.user_id = v_link.user_id
    ORDER BY sa.data_avaliacao DESC, sa.created_at DESC
    LIMIT 1;
  ELSE
    v_latest_assessment := NULL;
  END IF;

  RETURN jsonb_build_object(
    'student', v_student,
    'trainer', v_trainer,
    'activePlan', v_active_plan,
    'recentWorkouts', v_recent_workouts,
    'stats', jsonb_build_object(
      'totalSessions', COALESCE(v_total_sessions, 0),
      'sessionsLast30d', COALESCE(v_sessions_30d, 0)
    ),
    'latestAssessment', v_latest_assessment
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_student_portal(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_student_portal(TEXT) TO anon, authenticated;
