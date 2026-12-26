import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://uwbllidiumxavlluknuf.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_KmhGq9v5MW2cHZEj2gTyhQ_wFTuhJ-3';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}${window.location.pathname}`
    }
  });
  if (error) throw error;
}

export function authErrorMessage(error) {
  const message = String(error?.message || '');
  const normalized = message.toLowerCase();
  if (normalized.includes('email not confirmed')) {
    return 'Подтверди почту по ссылке из письма. Проверь также папку «Спам».';
  }
  if (normalized.includes('invalid login credentials')) {
    return 'Почта или пароль не подходят. Проверь данные или создай аккаунт.';
  }
  if (normalized.includes('provider is not enabled') || normalized.includes('unsupported provider')) {
    return 'Вход через Google ещё не включён в настройках проекта.';
  }
  return message || 'Не удалось выполнить действие. Попробуй ещё раз.';
}

