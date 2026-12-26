import { h } from '../utils.js';
import { icon } from '../icons.js';
import { navigate } from '../router.js';
import { store } from '../store.js';
import { authErrorMessage, signInWithGoogle, supabase } from '../supabase.js';
import { closeOverlay, openOverlayPanel } from './overlay.js';

export function openAuthDialog(initialMode = 'register') {
  let mode = initialMode === 'login' ? 'login' : 'register';
  let phase = 'email';

  const email = h('input', {
    class: 'auth-panel-input',
    type: 'email',
    autocomplete: 'email',
    placeholder: 'you@example.com',
    'aria-label': 'Электронная почта',
    'data-autofocus': ''
  });
  const password = h('input', {
    class: 'auth-panel-input',
    type: 'password',
    autocomplete: 'new-password',
    placeholder: 'Минимум 6 символов',
    'aria-label': 'Пароль'
  });
  const title = h('h2', { class: 'auth-panel-title', id: 'auth-title' });
  const accountSwitch = h('button', { class: 'text-btn auth-panel-switch', type: 'button' });
  const close = h(
    'button',
    { class: 'icon-btn overlay-close', type: 'button', 'aria-label': 'Закрыть', onclick: closeOverlay },
    icon('x', { size: 18 })
  );
  const google = h('button', { class: 'btn btn-secondary auth-panel-google', type: 'button' }, 'Продолжить с Google');
  const emailSubmit = h('button', { class: 'btn btn-primary auth-panel-submit', type: 'submit' }, 'Продолжить');
  const passwordSubmit = h('button', { class: 'btn btn-primary auth-panel-submit', type: 'submit' });
  const back = h('button', { class: 'text-btn auth-panel-back', type: 'button' }, 'Изменить почту');
  const reset = h('button', { class: 'text-btn auth-panel-reset', type: 'button' }, 'Забыли пароль?');
  const emailForm = h(
    'form',
    { class: 'auth-panel-form' },
    h('label', { class: 'auth-panel-label' }, h('span', {}, 'Электронная почта'), email),
    emailSubmit
  );
  const emailSummary = h('p', { class: 'auth-panel-email' });
  const passwordForm = h(
    'form',
    { class: 'auth-panel-form', hidden: '' },
    emailSummary,
    h('label', { class: 'auth-panel-label' }, h('span', {}, 'Пароль'), password),
    h('div', { class: 'auth-panel-password-actions' }, back, reset),
    passwordSubmit
  );
  const error = h('p', { class: 'auth-panel-message auth-panel-error', hidden: '', 'aria-live': 'polite' });
  const notice = h('p', { class: 'auth-panel-message auth-panel-notice', hidden: '', 'aria-live': 'polite' });
  const panel = h(
    'section',
    {
      class: 'auth-panel',
      role: 'dialog',
      tabindex: '-1',
      'aria-modal': 'true',
      'aria-labelledby': 'auth-title'
    },
    h('div', { class: 'auth-panel-head' }, title, close),
    h('p', { class: 'auth-panel-account' }, accountSwitch),
    google,
    h('div', { class: 'auth-panel-divider' }, h('span', {}, 'или по почте')),
    emailForm,
    passwordForm,
    error,
    notice
  );

  function paint() {
    const registering = mode === 'register';
    title.textContent = phase === 'password'
      ? registering ? 'Придумайте пароль' : 'Введите пароль'
      : registering ? 'Создать аккаунт' : 'Войти';
    accountSwitch.textContent = registering ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Создать';
    password.placeholder = registering ? 'Минимум 6 символов' : 'Пароль';
    password.autocomplete = registering ? 'new-password' : 'current-password';
    passwordSubmit.textContent = registering ? 'Создать аккаунт' : 'Войти';
    emailForm.hidden = phase !== 'email';
    passwordForm.hidden = phase !== 'password';
    reset.hidden = !(phase === 'password' && !registering);
    error.hidden = true;
    notice.hidden = true;
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = false;
    notice.hidden = true;
  }

  function showNotice(message) {
    notice.textContent = message;
    notice.hidden = false;
    error.hidden = true;
  }

  accountSwitch.addEventListener('click', () => {
    mode = mode === 'register' ? 'login' : 'register';
    phase = 'email';
    password.value = '';
    paint();
    email.focus();
  });

  emailForm.addEventListener('submit', (event) => {
    event.preventDefault();
    email.value = email.value.trim();
    if (!email.value || !email.validity.valid) {
      showError('Введи корректный адрес электронной почты.');
      email.focus();
      return;
    }
    phase = 'password';
    emailSummary.textContent = email.value;
    paint();
    password.focus();
  });

  passwordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (mode === 'register' && password.value.length < 6) {
      showError('Пароль должен быть не короче 6 символов.');
      password.focus();
      return;
    }

    passwordSubmit.disabled = true;
    error.hidden = true;
    notice.hidden = true;
    try {
      const address = email.value.trim();
      const result = mode === 'register'
        ? await supabase.auth.signUp({
            email: address,
            password: password.value,
            options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` }
          })
        : await supabase.auth.signInWithPassword({ email: address, password: password.value });
      if (result.error) throw result.error;
      if (mode === 'register' && !result.data.session) {
        mode = 'login';
        phase = 'email';
        password.value = '';
        paint();
        showNotice('Аккаунт создан. Подтверди почту по ссылке из письма, затем войди.');
        return;
      }
      store.updateSettings({ registered: true });
      closeOverlay();
      if (window.location.hash === '#/profile') {
        window.dispatchEvent(new Event('artiflex:navigate'));
      } else {
        navigate('/profile');
      }
    } catch (authError) {
      showError(authErrorMessage(authError));
    } finally {
      passwordSubmit.disabled = false;
    }
  });

  back.addEventListener('click', () => {
    phase = 'email';
    password.value = '';
    paint();
    email.focus();
  });

  reset.addEventListener('click', async () => {
    reset.disabled = true;
    error.hidden = true;
    notice.hidden = true;
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.value.trim(), {
        redirectTo: `${window.location.origin}${window.location.pathname}`
      });
      if (resetError) throw resetError;
      showNotice('Если аккаунт с этой почтой существует, ссылка для сброса уже отправлена.');
    } catch (resetError) {
      showError(authErrorMessage(resetError));
    } finally {
      reset.disabled = false;
    }
  });

  google.addEventListener('click', async () => {
    google.disabled = true;
    error.hidden = true;
    notice.hidden = true;
    try {
      await signInWithGoogle();
    } catch (authError) {
      showError(authErrorMessage(authError));
    } finally {
      google.disabled = false;
    }
  });

  paint();
  openOverlayPanel(panel, email);
}
