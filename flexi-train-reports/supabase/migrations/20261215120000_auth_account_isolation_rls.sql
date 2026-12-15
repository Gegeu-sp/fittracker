-- Migração: Isolamento estrito de dados e Storage por usuário autenticado (user_id + RLS)
-- Projeto: FitTracker Pro

-- 1. Adicionar coluna user_id com DEFAULT auth.uid() e CASCADE nas 5 tabelas do app
ALTER TABLE public.alunos
  ADD COLUMN IF NOT EXISTS user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.workouts
  ADD COLUMN IF NOT EXISTS user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.exercises
  ADD COLUMN IF NOT EXISTS user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.exercise_sets
  ADD COLUMN IF NOT EXISTS user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. Backfill idempotente dos registros legados exclusivamente para a primeira conta proprietária original
DO $$
DECLARE
  v_owner_id UUID;
BEGIN
  SELECT id INTO v_owner_id
  FROM auth.users
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_owner_id IS NOT NULL THEN
    UPDATE public.alunos SET user_id = v_owner_id WHERE user_id IS NULL;
    UPDATE public.workouts SET user_id = v_owner_id WHERE user_id IS NULL;
    UPDATE public.exercises SET user_id = v_owner_id WHERE user_id IS NULL;
    UPDATE public.exercise_sets SET user_id = v_owner_id WHERE user_id IS NULL;
    UPDATE public.app_settings SET user_id = v_owner_id WHERE user_id IS NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.alunos WHERE user_id IS NULL) THEN
    ALTER TABLE public.alunos ALTER COLUMN user_id SET NOT NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.workouts WHERE user_id IS NULL) THEN
    ALTER TABLE public.workouts ALTER COLUMN user_id SET NOT NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.exercises WHERE user_id IS NULL) THEN
    ALTER TABLE public.exercises ALTER COLUMN user_id SET NOT NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.exercise_sets WHERE user_id IS NULL) THEN
    ALTER TABLE public.exercise_sets ALTER COLUMN user_id SET NOT NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.app_settings WHERE user_id IS NULL) THEN
    ALTER TABLE public.app_settings ALTER COLUMN user_id SET NOT NULL;
  END IF;
END $$;

-- 3. Ajustar unicidade de app_settings para escopo por usuário (user_id, key)
ALTER TABLE public.app_settings
  DROP CONSTRAINT IF EXISTS app_settings_key_key;

ALTER TABLE public.app_settings
  DROP CONSTRAINT IF EXISTS app_settings_pkey_key;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'app_settings_user_id_key_unique'
      AND conrelid = 'public.app_settings'::regclass
  ) THEN
    ALTER TABLE public.app_settings
      ADD CONSTRAINT app_settings_user_id_key_unique UNIQUE (user_id, key);
  END IF;
END $$;

-- 4. Índices de performance para queries filtradas por RLS
CREATE INDEX IF NOT EXISTS idx_alunos_user_id ON public.alunos(user_id);
CREATE INDEX IF NOT EXISTS idx_workouts_user_id ON public.workouts(user_id);
CREATE INDEX IF NOT EXISTS idx_workouts_user_data ON public.workouts(user_id, data_treino DESC);
CREATE INDEX IF NOT EXISTS idx_exercises_user_id ON public.exercises(user_id);
CREATE INDEX IF NOT EXISTS idx_exercise_sets_user_id ON public.exercise_sets(user_id);
CREATE INDEX IF NOT EXISTS idx_app_settings_user_id ON public.app_settings(user_id);

-- 5. Habilitar Row Level Security nas 5 tabelas do aplicativo
ALTER TABLE public.alunos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- 6. Remover políticas legadas permissivas (USING true) e eventuais políticas anteriores desta migração
DROP POLICY IF EXISTS "Permitir acesso de leitura a todos" ON public.alunos;
DROP POLICY IF EXISTS "Permitir inserção para todos" ON public.alunos;
DROP POLICY IF EXISTS "Permitir atualização para todos" ON public.alunos;
DROP POLICY IF EXISTS "Permitir exclusão para todos" ON public.alunos;
DROP POLICY IF EXISTS "alunos_select_own" ON public.alunos;
DROP POLICY IF EXISTS "alunos_insert_own" ON public.alunos;
DROP POLICY IF EXISTS "alunos_update_own" ON public.alunos;
DROP POLICY IF EXISTS "alunos_delete_own" ON public.alunos;

DROP POLICY IF EXISTS "Permitir acesso de leitura a todos workouts" ON public.workouts;
DROP POLICY IF EXISTS "Permitir inserção para todos workouts" ON public.workouts;
DROP POLICY IF EXISTS "Permitir atualização para todos workouts" ON public.workouts;
DROP POLICY IF EXISTS "Permitir exclusão para todos workouts" ON public.workouts;
DROP POLICY IF EXISTS "workouts_select_own" ON public.workouts;
DROP POLICY IF EXISTS "workouts_insert_own" ON public.workouts;
DROP POLICY IF EXISTS "workouts_update_own" ON public.workouts;
DROP POLICY IF EXISTS "workouts_delete_own" ON public.workouts;

DROP POLICY IF EXISTS "Permitir acesso de leitura a todos exercises" ON public.exercises;
DROP POLICY IF EXISTS "Permitir inserção para todos exercises" ON public.exercises;
DROP POLICY IF EXISTS "Permitir atualização para todos exercises" ON public.exercises;
DROP POLICY IF EXISTS "Permitir exclusão para todos exercises" ON public.exercises;
DROP POLICY IF EXISTS "exercises_select_own" ON public.exercises;
DROP POLICY IF EXISTS "exercises_insert_own" ON public.exercises;
DROP POLICY IF EXISTS "exercises_update_own" ON public.exercises;
DROP POLICY IF EXISTS "exercises_delete_own" ON public.exercises;

DROP POLICY IF EXISTS "Permitir acesso de leitura a todos exercise_sets" ON public.exercise_sets;
DROP POLICY IF EXISTS "Permitir inserção para todos exercise_sets" ON public.exercise_sets;
DROP POLICY IF EXISTS "Permitir atualização para todos exercise_sets" ON public.exercise_sets;
DROP POLICY IF EXISTS "Permitir exclusão para todos exercise_sets" ON public.exercise_sets;
DROP POLICY IF EXISTS "exercise_sets_select_own" ON public.exercise_sets;
DROP POLICY IF EXISTS "exercise_sets_insert_own" ON public.exercise_sets;
DROP POLICY IF EXISTS "exercise_sets_update_own" ON public.exercise_sets;
DROP POLICY IF EXISTS "exercise_sets_delete_own" ON public.exercise_sets;

DROP POLICY IF EXISTS "Permitir tudo na app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "app_settings_select_own" ON public.app_settings;
DROP POLICY IF EXISTS "app_settings_insert_own" ON public.app_settings;
DROP POLICY IF EXISTS "app_settings_update_own" ON public.app_settings;
DROP POLICY IF EXISTS "app_settings_delete_own" ON public.app_settings;

-- 7. Criar políticas RLS estritas TO authenticated usando (select auth.uid()) = user_id

-- public.alunos
CREATE POLICY "alunos_select_own"
ON public.alunos FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "alunos_insert_own"
ON public.alunos FOR INSERT
TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "alunos_update_own"
ON public.alunos FOR UPDATE
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "alunos_delete_own"
ON public.alunos FOR DELETE
TO authenticated
USING ((select auth.uid()) = user_id);

-- public.workouts (garantindo propriedade também no aluno pai)
CREATE POLICY "workouts_select_own"
ON public.workouts FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "workouts_insert_own"
ON public.workouts FOR INSERT
TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1
    FROM public.alunos a
    WHERE a.id = aluno_id
      AND a.user_id = (select auth.uid())
  )
);

CREATE POLICY "workouts_update_own"
ON public.workouts FOR UPDATE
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
);

CREATE POLICY "workouts_delete_own"
ON public.workouts FOR DELETE
TO authenticated
USING ((select auth.uid()) = user_id);

-- public.exercises (garantindo propriedade também no treino pai)
CREATE POLICY "exercises_select_own"
ON public.exercises FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "exercises_insert_own"
ON public.exercises FOR INSERT
TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1
    FROM public.workouts w
    WHERE w.id = workout_id
      AND w.user_id = (select auth.uid())
  )
);

CREATE POLICY "exercises_update_own"
ON public.exercises FOR UPDATE
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1
    FROM public.workouts w
    WHERE w.id = workout_id
      AND w.user_id = (select auth.uid())
  )
);

CREATE POLICY "exercises_delete_own"
ON public.exercises FOR DELETE
TO authenticated
USING ((select auth.uid()) = user_id);

-- public.exercise_sets (garantindo propriedade também no exercício pai)
CREATE POLICY "exercise_sets_select_own"
ON public.exercise_sets FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "exercise_sets_insert_own"
ON public.exercise_sets FOR INSERT
TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1
    FROM public.exercises e
    WHERE e.id = exercise_id
      AND e.user_id = (select auth.uid())
  )
);

CREATE POLICY "exercise_sets_update_own"
ON public.exercise_sets FOR UPDATE
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1
    FROM public.exercises e
    WHERE e.id = exercise_id
      AND e.user_id = (select auth.uid())
  )
);

CREATE POLICY "exercise_sets_delete_own"
ON public.exercise_sets FOR DELETE
TO authenticated
USING ((select auth.uid()) = user_id);

-- public.app_settings
CREATE POLICY "app_settings_select_own"
ON public.app_settings FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "app_settings_insert_own"
ON public.app_settings FOR INSERT
TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "app_settings_update_own"
ON public.app_settings FOR UPDATE
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "app_settings_delete_own"
ON public.app_settings FOR DELETE
TO authenticated
USING ((select auth.uid()) = user_id);

-- 8. Provisionamento e isolamento do Storage bucket privado 'avatars' ({user_id}/{arquivo})
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Avatars são públicos para visualização" ON storage.objects;
DROP POLICY IF EXISTS "Qualquer um pode fazer upload de avatares" ON storage.objects;
DROP POLICY IF EXISTS "Qualquer um pode atualizar avatares" ON storage.objects;
DROP POLICY IF EXISTS "Qualquer um pode deletar avatares" ON storage.objects;
DROP POLICY IF EXISTS "avatars_select_own" ON storage.objects;
DROP POLICY IF EXISTS "avatars_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "avatars_update_own" ON storage.objects;
DROP POLICY IF EXISTS "avatars_delete_own" ON storage.objects;

CREATE POLICY "avatars_select_own"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "avatars_insert_own"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "avatars_update_own"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
)
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "avatars_delete_own"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);
