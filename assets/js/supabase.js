import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm';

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

export function translateAuthError(error) {
  const raw = String(error?.message || error || '').trim();
  const low = raw.toLowerCase();
  if (low.includes('invalid login credentials')) return 'Неверная почта или пароль.';
  if (low.includes('email not confirmed')) return 'Почта ещё не подтверждена — откройте ссылку из письма.';
  if (low.includes('user already registered') || low.includes('already been registered')) {
    return 'Аккаунт с этой почтой уже существует. Попробуйте войти.';
  }
  if (low.includes('password should be at least') || low.includes('weak password')) {
    return 'Пароль должен быть не короче 6 символов.';
  }
  if (low.includes('unable to validate email') || low.includes('invalid email')) {
    return 'Проверьте адрес электронной почты.';
  }
  if (low.includes('rate limit') || low.includes('too many requests') || low.includes('security purposes')) {
    return 'Слишком много попыток. Подождите немного и попробуйте снова.';
  }
  if (low.includes('same password') || low.includes('different from the old password')) {
    return 'Новый пароль должен отличаться от старого.';
  }
  if (low.includes('network') || low.includes('failed to fetch')) {
    return 'Нет связи с сервером. Проверьте интернет.';
  }
  return raw || 'Не удалось выполнить запрос.';
}

