-- Migração Feature 015: Contas de Acesso do Aluno (Opção A) e Check-in Atômico
-- Zero alterações nas 12 tabelas existentes.
-- Idempotente.

-- =====================================================================
-- 1. public.student_accounts
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.student_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL UNIQUE REFERENCES public.alunos(id) ON DELETE CASCADE,
  trainer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  auth_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (char_length(trim(email)) > 3),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_accounts_trainer_id
  ON public.student_accounts(trainer_user_id);

ALTER TABLE public.student_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_accounts_select_trainer" ON public.student_accounts;
DROP POLICY IF EXISTS "student_accounts_select_self" ON public.student_accounts;

CREATE POLICY "student_accounts_select_trainer"
ON public.student_accounts FOR SELECT TO authenticated
USING ((select auth.uid()) = trainer_user_id);

CREATE POLICY "student_accounts_select_self"
ON public.student_accounts FOR SELECT TO authenticated
USING ((select auth.uid()) = auth_user_id);

-- Sem policies de INSERT/UPDATE/DELETE para client-side:
-- todas as escritas ocorrem exclusivamente via Edge Function manage-student-auth (service_role).

-- =====================================================================
-- 2. RPC: public.get_my_account_role()
-- =====================================================================
CREATE OR REPLACE FUNCTION public.get_my_account_role()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_acc public.student_accounts%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT *
  INTO v_acc
  FROM public.student_accounts
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'role', 'student',
      'isActive', v_acc.is_active,
      'alunoId', v_acc.aluno_id,
      'trainerUserId', v_acc.trainer_user_id
    );
  END IF;

  RETURN jsonb_build_object(
    'role', 'trainer',
    'isActive', true,
    'alunoId', NULL,
    'trainerUserId', v_uid
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_account_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_account_role() TO authenticated;

-- =====================================================================
-- 3. RPC: public.get_student_today_workspace(p_today_date DATE)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.get_student_today_workspace(
  p_today_date DATE DEFAULT CURRENT_DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today DATE := COALESCE(p_today_date, CURRENT_DATE);
  v_acc public.student_accounts%ROWTYPE;
  v_student JSONB;
  v_trainer JSONB;
  v_trainer_raw TEXT;
  v_default_rest INTEGER := 60;
  v_today_schedule JSONB;
  v_active_plan JSONB;
  v_recent_workouts JSONB;
  v_total_sessions INTEGER := 0;
  v_sessions_30d INTEGER := 0;
  v_has_checkin_today BOOLEAN := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Autenticação necessária.' USING ERRCODE = '28000';
  END IF;

  SELECT *
  INTO v_acc
  FROM public.student_accounts
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF NOT FOUND OR NOT v_acc.is_active THEN
    RAISE EXCEPTION 'STUDENT_ACCESS_INACTIVE: Acesso do aluno desativado ou não encontrado.' USING ERRCODE = '42501';
  END IF;

  -- Apenas nome e objetivo (ZERO email, telefone, whatsapp, foto_url, financeiro)
  SELECT jsonb_build_object(
    'nome', a.nome,
    'objetivo', a.objetivo
  )
  INTO v_student
  FROM public.alunos a
  WHERE a.id = v_acc.aluno_id
    AND a.user_id = v_acc.trainer_user_id;

  IF v_student IS NULL THEN
    RAISE EXCEPTION 'STUDENT_NOT_FOUND: Cadastro do aluno não encontrado.' USING ERRCODE = 'P0002';
  END IF;

  -- Perfil público do personal + descanso padrão
  SELECT value
  INTO v_trainer_raw
  FROM public.app_settings
  WHERE user_id = v_acc.trainer_user_id
    AND key = 'trainer_profile_v1'
  LIMIT 1;

  IF v_trainer_raw IS NOT NULL THEN
    BEGIN
      v_default_rest := GREATEST(
        10,
        LEAST(
          600,
          COALESCE((v_trainer_raw::jsonb->>'defaultRestSeconds')::INTEGER, 60)
        )
      );
      v_trainer := jsonb_build_object(
        'displayName', COALESCE(v_trainer_raw::jsonb->>'displayName', ''),
        'cref', COALESCE(v_trainer_raw::jsonb->>'cref', ''),
        'instagram', COALESCE(v_trainer_raw::jsonb->>'instagram', ''),
        'signatureQuote', COALESCE(v_trainer_raw::jsonb->>'signatureQuote', ''),
        'defaultRestSeconds', v_default_rest
      );
    EXCEPTION WHEN OTHERS THEN
      v_trainer := jsonb_build_object(
        'displayName', '',
        'cref', '',
        'instagram', '',
        'signatureQuote', '',
        'defaultRestSeconds', 60
      );
    END;
  ELSE
    v_trainer := jsonb_build_object(
      'displayName', '',
      'cref', '',
      'instagram', '',
      'signatureQuote', '',
      'defaultRestSeconds', 60
    );
  END IF;

  -- Aula agendada para hoje (se houver)
  SELECT jsonb_build_object(
    'id', ss.id,
    'horaInicio', ss.hora_inicio,
    'duracaoMin', ss.duracao_min,
    'focoDivisao', ss.foco_divisao,
    'status', ss.status
  )
  INTO v_today_schedule
  FROM public.scheduled_sessions ss
  WHERE ss.aluno_id = v_acc.aluno_id
    AND ss.user_id = v_acc.trainer_user_id
    AND ss.data_aula = v_today
    AND ss.status <> 'remarcada'
  ORDER BY ss.hora_inicio ASC
  LIMIT 1;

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
  WHERE sap.aluno_id = v_acc.aluno_id
    AND sap.user_id = v_acc.trainer_user_id;

  -- Últimos 20 treinos (sem observações internas privadas do personal)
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
        'isStudentCheckin', (COALESCE(w.observacoes, '') LIKE '%[Check-in do Aluno]%'),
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
                        'peso', es.peso,
                        'volume', es.volume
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
    WHERE w.aluno_id = v_acc.aluno_id
      AND w.user_id = v_acc.trainer_user_id
    ORDER BY w.data_treino DESC, w.created_at DESC
    LIMIT 20
  ) sub;

  SELECT
    COUNT(*)::INTEGER,
    COUNT(*) FILTER (WHERE data_treino >= (v_today - INTERVAL '29 days')::DATE)::INTEGER,
    COALESCE(BOOL_OR(data_treino = v_today), false)
  INTO v_total_sessions, v_sessions_30d, v_has_checkin_today
  FROM public.workouts
  WHERE aluno_id = v_acc.aluno_id
    AND user_id = v_acc.trainer_user_id;

  RETURN jsonb_build_object(
    'student', v_student,
    'trainer', v_trainer,
    'todaySchedule', v_today_schedule,
    'activePlan', v_active_plan,
    'recentWorkouts', v_recent_workouts,
    'stats', jsonb_build_object(
      'totalSessions', COALESCE(v_total_sessions, 0),
      'sessionsLast30d', COALESCE(v_sessions_30d, 0),
      'hasCheckinToday', COALESCE(v_has_checkin_today, false)
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_student_today_workspace(DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_today_workspace(DATE) TO authenticated;

-- =====================================================================
-- 4. RPC: public.submit_student_workout_checkin(...)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.submit_student_workout_checkin(
  p_data_treino DATE,
  p_tipo_treino TEXT,
  p_observacoes TEXT,
  p_pse INTEGER,
  p_exercises JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_acc public.student_accounts%ROWTYPE;
  v_workout_id UUID;
  v_exercise_id UUID;
  v_ex JSONB;
  v_set JSONB;
  v_ex_name TEXT;
  v_ex_ordem INTEGER := 0;
  v_ex_total_sets INTEGER;
  v_ex_volume NUMERIC;
  v_set_ordem INTEGER;
  v_series INTEGER;
  v_reps_raw TEXT;
  v_effective_reps INTEGER;
  v_peso NUMERIC;
  v_set_volume NUMERIC;
  v_total_exercicios INTEGER := 0;
  v_total_series INTEGER := 0;
  v_total_repeticoes INTEGER := 0;
  v_volume_total NUMERIC := 0;
  v_final_notes TEXT;
  v_clean_note TEXT;
  v_data_treino DATE := COALESCE(p_data_treino, CURRENT_DATE);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Autenticação necessária.' USING ERRCODE = '28000';
  END IF;

  SELECT *
  INTO v_acc
  FROM public.student_accounts
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF NOT FOUND OR NOT v_acc.is_active THEN
    RAISE EXCEPTION 'STUDENT_ACCESS_INACTIVE: Acesso do aluno desativado ou não encontrado.' USING ERRCODE = '42501';
  END IF;

  IF p_pse IS NOT NULL AND (p_pse < 1 OR p_pse > 10) THEN
    RAISE EXCEPTION 'INVALID_PSE: PSE deve estar entre 1 e 10.' USING ERRCODE = '22023';
  END IF;

  IF p_exercises IS NULL OR jsonb_typeof(p_exercises) <> 'array' OR jsonb_array_length(p_exercises) = 0 THEN
    RAISE EXCEPTION 'INVALID_EXERCISES: Envie ao menos um exercício com séries válidas.' USING ERRCODE = '22023';
  END IF;

  v_final_notes := '[Check-in do Aluno]';
  IF p_pse IS NOT NULL THEN
    v_final_notes := v_final_notes || E'\nPSE: ' || p_pse::TEXT || '/10';
  END IF;
  v_clean_note := left(trim(COALESCE(p_observacoes, '')), 1000);
  IF char_length(v_clean_note) > 0 THEN
    v_final_notes := v_final_notes || E'\n' || v_clean_note;
  END IF;

  INSERT INTO public.workouts (
    user_id,
    aluno_id,
    data_treino,
    tipo_treino,
    observacoes,
    total_exercicios,
    total_series,
    total_repeticoes,
    volume_total
  )
  VALUES (
    v_acc.trainer_user_id,
    v_acc.aluno_id,
    v_data_treino,
    NULLIF(left(trim(COALESCE(p_tipo_treino, '')), 120), ''),
    v_final_notes,
    0,
    0,
    0,
    0
  )
  RETURNING id INTO v_workout_id;

  FOR v_ex IN SELECT * FROM jsonb_array_elements(p_exercises)
  LOOP
    v_ex_name := trim(COALESCE(v_ex->>'nome', ''));
    IF char_length(v_ex_name) = 0 THEN
      CONTINUE;
    END IF;

    IF v_ex->'sets' IS NULL OR jsonb_typeof(v_ex->'sets') <> 'array' OR jsonb_array_length(v_ex->'sets') = 0 THEN
      CONTINUE;
    END IF;

    v_ex_ordem := v_ex_ordem + 1;
    v_ex_total_sets := 0;
    v_ex_volume := 0;
    v_set_ordem := 0;

    INSERT INTO public.exercises (
      user_id,
      workout_id,
      nome,
      ordem,
      total_series,
      volume_total
    )
    VALUES (
      v_acc.trainer_user_id,
      v_workout_id,
      left(v_ex_name, 160),
      v_ex_ordem,
      0,
      0
    )
    RETURNING id INTO v_exercise_id;

    FOR v_set IN SELECT * FROM jsonb_array_elements(v_ex->'sets')
    LOOP
      BEGIN
        v_series := (v_set->>'series')::INTEGER;
        v_peso := (v_set->>'peso')::NUMERIC;
      EXCEPTION WHEN OTHERS THEN
        RAISE EXCEPTION 'INVALID_SET: Valores numéricos inválidos em "%".', v_ex_name USING ERRCODE = '22023';
      END;

      v_reps_raw := trim(COALESCE(v_set->>'repeticoes', ''));

      IF v_series IS NULL OR v_series < 1 OR v_series > 100 THEN
        RAISE EXCEPTION 'INVALID_SERIES: Número de séries inválido em "%".', v_ex_name USING ERRCODE = '22023';
      END IF;

      IF v_peso IS NULL OR v_peso < 0 OR v_peso > 2000 THEN
        RAISE EXCEPTION 'INVALID_WEIGHT: Carga inválida em "%".', v_ex_name USING ERRCODE = '22023';
      END IF;

      IF v_reps_raw !~ '^\d+(/\d+)?$' THEN
        RAISE EXCEPTION 'INVALID_REPS: Formato de repetições inválido ("%") em "%".', v_reps_raw, v_ex_name USING ERRCODE = '22023';
      END IF;

      IF strpos(v_reps_raw, '/') > 0 THEN
        v_effective_reps := split_part(v_reps_raw, '/', 1)::INTEGER + split_part(v_reps_raw, '/', 2)::INTEGER;
      ELSE
        v_effective_reps := v_reps_raw::INTEGER;
      END IF;

      IF v_effective_reps <= 0 THEN
        RAISE EXCEPTION 'INVALID_REPS: Repetições devem ser maiores que zero em "%".', v_ex_name USING ERRCODE = '22023';
      END IF;

      v_set_ordem := v_set_ordem + 1;
      v_set_volume := v_series * v_effective_reps * v_peso;

      INSERT INTO public.exercise_sets (
        user_id,
        exercise_id,
        series,
        repeticoes,
        peso,
        volume,
        ordem
      )
      VALUES (
        v_acc.trainer_user_id,
        v_exercise_id,
        v_series,
        v_reps_raw,
        v_peso,
        v_set_volume,
        v_set_ordem
      );

      v_ex_total_sets := v_ex_total_sets + v_series;
      v_ex_volume := v_ex_volume + v_set_volume;
      v_total_repeticoes := v_total_repeticoes + (v_series * v_effective_reps);
    END LOOP;

    IF v_set_ordem = 0 THEN
      DELETE FROM public.exercises WHERE id = v_exercise_id;
      v_ex_ordem := v_ex_ordem - 1;
    ELSE
      UPDATE public.exercises
      SET total_series = v_ex_total_sets,
          volume_total = v_ex_volume
      WHERE id = v_exercise_id;

      v_total_exercicios := v_total_exercicios + 1;
      v_total_series := v_total_series + v_ex_total_sets;
      v_volume_total := v_volume_total + v_ex_volume;
    END IF;
  END LOOP;

  IF v_total_exercicios = 0 OR v_total_series = 0 THEN
    RAISE EXCEPTION 'EMPTY_WORKOUT: Nenhuma série válida encontrada para salvar.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.workouts
  SET total_exercicios = v_total_exercicios,
      total_series = v_total_series,
      total_repeticoes = v_total_repeticoes,
      volume_total = v_volume_total,
      updated_at = now()
  WHERE id = v_workout_id;

  RETURN jsonb_build_object(
    'workoutId', v_workout_id,
    'dataTreino', v_data_treino,
    'totalExercicios', v_total_exercicios,
    'totalSeries', v_total_series,
    'totalRepeticoes', v_total_repeticoes,
    'volumeTotal', v_volume_total
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_student_workout_checkin(DATE, TEXT, TEXT, INTEGER, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_student_workout_checkin(DATE, TEXT, TEXT, INTEGER, JSONB) TO authenticated;
REVOKE ALL ON TABLE public.student_accounts FROM anon;
