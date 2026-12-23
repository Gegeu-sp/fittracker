import { supabase } from "@/integrations/supabase/client";

export async function getAppSetting(key: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data?.value ?? null;
}

export async function upsertAppSetting(key: string, value: string): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error("Usuário não autenticado para salvar configuração.");
  }

  const { error } = await supabase.from("app_settings").upsert(
    {
      user_id: user.id,
      key,
      value,
    },
    { onConflict: "user_id,key" },
  );

  if (error) {
    throw error;
  }
}
