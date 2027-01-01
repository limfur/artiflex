import { h, clear, clamp, trapFocus } from '../utils.js';
import { icon } from '../icons.js';
import { logoSvg } from '../art.js';
import { store } from '../store.js';
import { topics } from '../data.js';
import { showToast } from './toast.js';
import { supabase, translateAuthError } from '../supabase.js';

const LEVELS = [
  { value: 'База', label: 'База', hint: 'Начать с основ' },
  { value: 'Средний', label: 'Средний', hint: 'Есть практика' },
  { value: 'Профи', label: 'Профи', hint: 'Нужны детали' }
];

const TOUR_STEPS = [
  {
    title: 'Это Artiflex',
    text: 'Библиотека технических знаний для художников. Здесь не учат рисовать: здесь считают ставку, готовят файлы к печати, проверяют договоры и собирают мерч.',
    targets: []
  },
  {
    title: 'Поиск',
    text: 'Ищет по названиям, темам, авторам и содержимому статей. Ctrl или ⌘ K открывают палитру с любой страницы.',
    targets: ["[data-tour='search']", '.sidebar-search', '.search-trigger', "[data-nav='search']"]
  },
  {
    title: 'Каталог',
    text: 'Пять направлений: печать, коммерция, софт, рисунок и практика. Внутри — фильтры по темам, уровню и цене.',
    targets: ["[data-tour='catalog']", "[data-nav='catalog']"]
  },
  {
    title: 'Личное',
    text: 'Закладки, личные паки и заметки синхронизируются через аккаунт. В статье выделяйте текст маркером, линером или цитатой и оставляйте примечания.',
    targets: ["[data-tour='profile']", "[data-nav='profile']", "[data-tour='bookmarks']", "[data-nav='bookmarks']"]
  },
  {
    title: 'Студия',
    text: 'Соберите свой материал: текст, статистика, диаграммы, майндмапы, стикеры и картинки. Выберите шрифт, цвет и бесплатную часть статьи.',
    targets: ["[data-tour='studio']", "[data-nav='studio']"]
  },
  {
    title: 'Настройки',
    text: 'Здесь меняется валюта — цены пересчитываются по курсу — и предпочтения, которые поднимают нужные темы на главной. Обучение можно повторить. На телефоне настройки открываются из меню.',
    targets: ["[data-tour='settings']", "[data-nav='settings']", "[data-tour='menu']"]
  }
];

let flow = null;
let tour = null;

const topicIcon = (id) =>
  ({
    print: 'printer',
    money: 'wallet',
    software: 'tablet',
    craft: 'palette',
    practice: 'battery'
  })[id] || 'grid';

export function initOnboarding() {
  if (store.settings.onboarded) return;
  startOnboarding();
}

export function startOnboarding() {
  closeFlow();
  closeTour();
  const settings = store.settings;
  const profile = store.profile;
  const state = {
    step: 0,
    topics: new Set(settings.topics),
    level: settings.level || 'База'
  };

  const root = h('div', {
    class: 'onboard-root',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'onboard-title'
  });
  const card = h('div', { class: 'onboard-card' });
  const body = h('div', { class: 'onboard-body' });
  const steps = h(
    'div',
    { class: 'onboard-steps' },
    ['Регистрация', 'Интересы', 'Обучение'].map((label, index) =>
      h(
        'span',
        { class: `onboard-step${index === 0 ? ' is-active' : ''}` },
        h('span', { class: 'onboard-step-num mono-note' }, `0${index + 1}`),
        label
      )
    )
  );

  const aside = h(
    'aside',
    { class: 'onboard-aside' },
    h('a', { class: 'brand onboard-brand', href: '#/', 'aria-label': 'Artiflex' }, h('span', { class: 'brand-mark', html: logoSvg(36) })),
    h('span', { class: 'kicker onboard-kicker' }, 'Artiflex · версия 7'),
    h('h2', {}, 'Знания, которые окупаются.'),
    h(
      'p',
      {},
      'Регламенты, расчёты, договоры и производство — в одном месте, с авторами и источниками.'
    ),
    h(
      'ul',
      { class: 'onboard-points' },
      [
        ['sparkles', 'Препресс, мерч и деньги'],
        ['highlighter', 'Пометки и заметки в статьях'],
        ['layout', 'Студия материалов и картинки'],
        ['wallet', 'Цены в рублях и других валютах']
      ].map(([name, label]) => h('li', {}, icon(name, { size: 15 }), h('span', {}, label)))
    ),
    steps,
    h('span', { class: 'onboard-aside-note mono-note' }, 'после входа · данные синхронизируются')
  );

  function paintSteps() {
    steps.querySelectorAll('.onboard-step').forEach((el, index) => {
      el.classList.toggle('is-active', index === state.step);
      el.classList.toggle('is-done', index < state.step);
    });
  }

  function paintRegistration(authMode = 'signup') {
    state.step = 0;
    paintSteps();
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const nameInput = textField('Как вас зовут', profile.name === 'Ваш профиль' ? '' : profile.name, 'Имя или псевдоним', 40);
    const handleInput = textField('Ник', profile.handle === 'you' ? '' : profile.handle, 'nickname', 24, '@');
    const roleInput = textField('Роль', profile.role === 'Художник · демо' ? '' : profile.role, 'Например: иллюстратор и мерчедел', 60);
    const emailInput = textField('Почта', '', 'you@example.com', 120);
    emailInput.input.type = 'email';
    emailInput.input.autocomplete = 'email';
    const passwordInput = textField('Пароль', '', authMode === 'signup' ? 'Минимум 6 символов' : 'Ваш пароль', 72);
    passwordInput.input.type = 'password';
    passwordInput.input.autocomplete = authMode === 'signup' ? 'new-password' : 'current-password';
    const error = h('p', { class: 'onboard-error', hidden: '' }, 'Заполните имя, почту и пароль.');
    const notice = h('p', { class: 'onboard-notice', hidden: '' });

    const submitText =
      authMode === 'login' ? 'Войти' : authMode === 'forgot' ? 'Отправить ссылку' : 'Создать аккаунт';
    const submit = h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, submitText, icon('arrow-right', { size: 16 }));
    const switchBtn = h(
      'button',
      {
        class: 'onboard-skip onboard-switch',
        type: 'button',
        onclick: () => paintRegistration(authMode === 'signup' ? 'login' : 'signup')
      },
      authMode === 'signup' ? 'Уже есть аккаунт? Войти' : 'Создать новый аккаунт'
    );
    const forgotBtn =
      authMode === 'login'
        ? h(
            'button',
            {
              class: 'onboard-skip',
              type: 'button',
              onclick: () => paintRegistration('forgot')
            },
            'Забыли пароль?'
          )
        : null;
    const skip = h(
      'button',
      { class: 'onboard-skip', type: 'button' },
      'Продолжить без аккаунта'
    );

    const heading =
      authMode === 'login' ? 'С возвращением' : authMode === 'forgot' ? 'Сброс пароля' : 'Начнём с профиля';
    const lead =
      authMode === 'login'
        ? 'Войдите, чтобы загрузить закладки, заметки и черновики из вашего аккаунта.'
        : authMode === 'forgot'
          ? 'Укажите почту от аккаунта — отправим ссылку для смены пароля.'
          : 'Создайте аккаунт, чтобы закладки, заметки и черновики синхронизировались между устройствами.';

    const form = h(
      'form',
      { class: 'onboard-form' },
      h('span', { class: 'kicker' }, 'Шаг 1 из 3'),
      h('h1', { class: 'onboard-title', id: 'onboard-title' }, heading),
      h('p', { class: 'onboard-lead' }, lead),
      authMode === 'signup' ? nameInput.field : null,
      authMode === 'signup' ? handleInput.field : null,
      authMode === 'signup' ? roleInput.field : null,
      emailInput.field,
      authMode !== 'forgot' ? passwordInput.field : null,
      error,
      notice,
      h('div', { class: 'onboard-actions' }, submit),
      h('div', { class: 'onboard-links' }, switchBtn, forgotBtn, skip),
      h(
        'p',
        { class: 'onboard-note mono-note' },
        'Войдите в этот аккаунт на другом устройстве, чтобы увидеть свои данные.'
      )
    );

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      error.hidden = true;
      notice.hidden = true;
      const name = nameInput.input.value.trim();
      const email = emailInput.input.value.trim();
      const password = passwordInput.input.value;

      if (authMode === 'forgot') {
        if (!email) {
          error.hidden = false;
          error.textContent = 'Введите адрес электронной почты.';
          emailInput.input.focus();
          return;
        }
        submit.disabled = true;
        submit.textContent = 'Отправляем…';
        try {
          const { error: authError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
          if (authError) throw authError;
          notice.hidden = false;
          notice.textContent = `Если аккаунт ${email} существует, на него отправлена ссылка для сброса пароля.`;
          showToast('Ссылка отправлена на почту', { tone: 'success' });
        } catch (authError) {
          error.hidden = false;
          error.textContent = translateAuthError(authError);
        } finally {
          submit.disabled = false;
          submit.replaceChildren(document.createTextNode(submitText), icon('arrow-right', { size: 16 }));
        }
        return;
      }

      if (authMode === 'login') {
        if (!email || password.length < 6) {
          error.hidden = false;
          error.textContent = 'Введите почту и пароль (минимум 6 символов).';
          (!email ? emailInput.input : passwordInput.input).focus();
          return;
        }
        submit.disabled = true;
        submit.textContent = 'Входим…';
        try {
          const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
          if (authError) throw authError;
          closeFlow();
          showToast('Вход выполнен — синхронизируем данные…', { tone: 'success' });
        } catch (authError) {
          error.hidden = false;
          error.textContent = translateAuthError(authError);
        } finally {
          submit.disabled = false;
          submit.replaceChildren(document.createTextNode(submitText), icon('arrow-right', { size: 16 }));
        }
        return;
      }

      if (name.length < 2 || !email || password.length < 6) {
        error.hidden = false;
        error.textContent = 'Введите имя, корректную почту и пароль минимум из 6 символов.';
        (name.length < 2 ? nameInput.input : !email ? emailInput.input : passwordInput.input).focus();
        return;
      }
      submit.disabled = true;
      submit.textContent = 'Создаём аккаунт…';
      try {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              name,
              handle: handleInput.input.value,
              role: roleInput.input.value
            }
          }
        });
        if (authError) throw authError;
        store.updateProfile({ name, handle: handleInput.input.value, role: roleInput.input.value });
        store.updateSettings({ registered: true });
        if (data.session) {
          showToast(`Аккаунт «${email}» создан`, { tone: 'success' });
        } else {
          showToast('Аккаунт создан — подтвердите почту по ссылке', { tone: 'success' });
        }
        paintPreferences();
      } catch (authError) {
        error.hidden = false;
        error.textContent = translateAuthError(authError);
      } finally {
        submit.disabled = false;
        submit.replaceChildren(document.createTextNode(submitText), icon('arrow-right', { size: 16 }));
      }
    });
    skip.addEventListener('click', () => {
      store.updateSettings({ registered: false });
      paintPreferences();
    });

    body.replaceChildren(form);
    body.scrollTop = 0;
    const focusTarget = authMode === 'signup' ? nameInput.input : emailInput.input;
    requestAnimationFrame(() => focusTarget.focus({ preventScroll: true }));
  }

  function paintPreferences() {
    state.step = 1;
    paintSteps();
    const topicGrid = h(
      'div',
      { class: 'onboard-topics' },
      topics.map((topic) => {
        const active = state.topics.has(topic.id);
        const button = h(
          'button',
          {
            class: `onboard-topic${active ? ' is-active' : ''}`,
            type: 'button',
            'aria-pressed': String(active)
          },
          h('span', { class: 'onboard-topic-icon' }, icon(topicIcon(topic.id), { size: 18 })),
          h('span', { class: 'onboard-topic-text' }, h('strong', {}, topic.name), h('small', {}, topic.description))
        );
        button.addEventListener('click', () => {
          if (state.topics.has(topic.id)) state.topics.delete(topic.id);
          else state.topics.add(topic.id);
          const on = state.topics.has(topic.id);
          button.classList.toggle('is-active', on);
          button.setAttribute('aria-pressed', String(on));
        });
        return button;
      })
    );

    const levelWrap = h('div', { class: 'onboard-levels' });
    LEVELS.forEach((item) => {
      const button = h(
        'button',
        {
          class: `onboard-level${state.level === item.value ? ' is-active' : ''}`,
          type: 'button',
          'aria-pressed': String(state.level === item.value)
        },
        h('strong', {}, item.label),
        h('span', {}, item.hint)
      );
      button.addEventListener('click', () => {
        state.level = item.value;
        levelWrap.querySelectorAll('button').forEach((el) => {
          const on = el === button;
          el.classList.toggle('is-active', on);
          el.setAttribute('aria-pressed', String(on));
        });
      });
      levelWrap.appendChild(button);
    });

    const back = h(
      'button',
      { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => paintRegistration('signup') },
      icon('arrow-left', { size: 15 }),
      'Назад'
    );
    const skip = h(
      'button',
      { class: 'onboard-skip', type: 'button', onclick: finishPreferences },
      'Пропустить'
    );
    const next = h(
      'button',
      {
        class: 'btn btn-primary',
        type: 'button',
        onclick: () => {
          store.updateSettings({ topics: Array.from(state.topics), level: state.level });
          finishPreferences();
        }
      },
      'Дальше: обучение',
      icon('arrow-right', { size: 16 })
    );

    const form = h(
      'div',
      { class: 'onboard-form onboard-form-wide' },
      h('span', { class: 'kicker' }, 'Шаг 2 из 3'),
      h('h1', { class: 'onboard-title', id: 'onboard-title' }, 'Что вам ближе?'),
      h(
        'p',
        { class: 'onboard-lead' },
        'Выберите темы — они поднимутся выше на главной. Пропустите, если хотите сначала осмотреться: всё меняется в настройках.'
      ),
      topicGrid,
      h(
        'div',
        { class: 'onboard-level-block' },
        h('span', { class: 'onboard-label' }, 'Ваш уровень'),
        levelWrap
      ),
      h(
        'div',
        { class: 'onboard-footer' },
        h('div', { class: 'onboard-footer-left' }, back, skip),
        next
      )
    );

    body.replaceChildren(form);
    body.scrollTop = 0;
    requestAnimationFrame(() => form.querySelector('.onboard-topic')?.focus({ preventScroll: true }));
  }

  function finishPreferences() {
    closeFlow();
    startTour({ force: true });
  }

  card.append(aside, body);
  root.appendChild(card);
  document.body.appendChild(root);
  document.documentElement.classList.add('is-locked');
  paintRegistration();

  const releaseFocus = trapFocus(card);
  const onKey = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (state.step === 0) {
        store.updateSettings({ registered: false });
        paintPreferences();
      } else {
        finishPreferences();
      }
    }
  };
  document.addEventListener('keydown', onKey);

  flow = {
    close() {
      document.removeEventListener('keydown', onKey);
      releaseFocus();
      root.remove();
      document.documentElement.classList.remove('is-locked');
      flow = null;
    }
  };
}

function closeFlow() {
  if (flow) flow.close();
}

function textField(label, value, placeholder, maxlength, prefix) {
  const input = h('input', {
    class: 'onboard-input',
    type: 'text',
    value,
    placeholder,
    maxlength: String(maxlength),
    autocomplete: 'off'
  });
  const field = h(
    'label',
    { class: 'onboard-field' },
    h('span', { class: 'onboard-field-label' }, label),
    h(
      'span',
      { class: `onboard-control${prefix ? ' has-prefix' : ''}` },
      prefix ? h('span', { class: 'onboard-prefix' }, prefix) : null,
      input
    )
  );
  return { field, input };
}

export function startTour(options = {}) {
  closeTour();
  if (!options.force && store.settings.tutorialDone) return;

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = h('div', { class: 'tour-root', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tour-title' });
  const hole = h('div', { class: 'tour-hole', 'aria-hidden': 'true' });
  const progress = h('span', { class: 'tour-progress mono-note' });
  const title = h('h2', { class: 'tour-title', id: 'tour-title' });
  const text = h('p', { class: 'tour-text' });
  const dots = h('div', { class: 'tour-dots', 'aria-hidden': 'true' });
  const skip = h('button', { class: 'tour-skip', type: 'button' }, 'Пропустить');
  const next = h('button', { class: 'btn btn-primary btn-sm tour-next', type: 'button' });
  const srText = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const card = h(
    'div',
    { class: 'tour-card', tabindex: '-1' },
    h('div', { class: 'tour-head' }, progress, iconsBadge()),
    title,
    text,
    h('div', { class: 'tour-foot' }, skip, dots, next),
    srText
  );
  root.append(hole, card);
  document.body.appendChild(root);
  document.documentElement.classList.add('is-locked');

  const state = { index: 0, timer: 0, typing: false, stepText: '' };

  function current() {
    return TOUR_STEPS[state.index];
  }

  function paintDots() {
    clear(dots);
    TOUR_STEPS.forEach((_, index) => {
      dots.appendChild(h('span', { class: `tour-dot${index === state.index ? ' is-active' : ''}${index < state.index ? ' is-done' : ''}` }));
    });
  }

  function completeTyping() {
    clearInterval(state.timer);
    state.typing = false;
    text.textContent = state.stepText;
    srText.textContent = state.stepText;
  }

  function typeText(value) {
    state.stepText = value;
    clearInterval(state.timer);
    text.textContent = '';
    text.style.minHeight = '0px';
    text.textContent = value;
    const height = text.offsetHeight;
    text.style.minHeight = `${height}px`;
    text.textContent = '';
    srText.textContent = value;
    if (reduceMotion) {
      text.textContent = value;
      state.typing = false;
      return;
    }
    state.typing = true;
    let i = 0;
    state.timer = setInterval(() => {
      i += 1;
      text.textContent = value.slice(0, i);
      if (i >= value.length) {
        clearInterval(state.timer);
        state.typing = false;
      }
    }, 16);
  }

  function showStep() {
    const step = current();
    progress.textContent = `${String(state.index + 1).padStart(2, '0')} / ${String(TOUR_STEPS.length).padStart(2, '0')}`;
    title.textContent = step.title;
    next.innerHTML = '';
    next.append(
      document.createTextNode(state.index === TOUR_STEPS.length - 1 ? 'Готово' : 'Далее'),
      icon('arrow-right', { size: 14 })
    );
    text.style.minHeight = '0px';
    paintDots();
    typeText(step.text);
    position();
    requestAnimationFrame(() => {
      card.focus({ preventScroll: true });
      position();
    });
  }

  function visibleTarget() {
    const step = current();
    for (const selector of step.targets || []) {
      const nodes = document.querySelectorAll(selector);
      for (const node of nodes) {
        const rect = node.getBoundingClientRect();
        const style = window.getComputedStyle(node);
        if (
          rect.width > 8 &&
          rect.height > 8 &&
          rect.bottom > 8 &&
          rect.top < window.innerHeight - 8 &&
          style.visibility !== 'hidden' &&
          style.display !== 'none'
        ) {
          return node;
        }
      }
    }
    return null;
  }

  function position() {
    const target = visibleTarget();
    const cardWidth = card.offsetWidth || 340;
    const cardHeight = card.offsetHeight || 220;
    if (!target) {
      root.classList.add('is-center');
      hole.hidden = true;
      card.style.left = '';
      card.style.top = '';
      return;
    }
    root.classList.remove('is-center');
    hole.hidden = false;
    const rect = target.getBoundingClientRect();
    const pad = 7;
    hole.style.left = `${rect.left - pad}px`;
    hole.style.top = `${rect.top - pad}px`;
    hole.style.width = `${rect.width + pad * 2}px`;
    hole.style.height = `${rect.height + pad * 2}px`;

    const gap = 16;
    let left = rect.left + rect.width / 2 - cardWidth / 2;
    left = clamp(left, 12, window.innerWidth - cardWidth - 12);
    let top = rect.bottom + gap;
    if (top + cardHeight > window.innerHeight - 12) top = rect.top - cardHeight - gap;
    if (top < 12) top = window.innerHeight - cardHeight - 12;
    card.style.left = `${left}px`;
    card.style.top = `${clamp(top, 12, window.innerHeight - cardHeight - 12)}px`;
  }

  function finish() {
    closeTour();
    store.updateSettings({ onboarded: true, tutorialDone: true });
    showToast('Обучение завершено — вы всегда можете повторить его в настройках', { tone: 'success' });
  }

  function advance() {
    if (state.typing) {
      completeTyping();
      return;
    }
    if (state.index >= TOUR_STEPS.length - 1) {
      finish();
      return;
    }
    state.index += 1;
    showStep();
  }

  next.addEventListener('click', advance);
  skip.addEventListener('click', finish);
  const onResize = () => position();
  const onScroll = () => position();
  const onKey = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      finish();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      advance();
    }
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('keydown', onKey);
  const releaseFocus = trapFocus(card);

  tour = {
    close() {
      clearInterval(state.timer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('keydown', onKey);
      releaseFocus();
      root.remove();
      document.documentElement.classList.remove('is-locked');
      tour = null;
    }
  };

  showStep();
}

export function closeTour() {
  if (tour) tour.close();
}

function iconsBadge() {
  return h(
    'span',
    { class: 'tour-badge', 'aria-hidden': 'true' },
    icon('sparkles', { size: 14 }),
    'подсказка'
  );
}
