import { h, plural, setMeta, formatDate } from '../utils.js';
import { icon } from '../icons.js';
import { avatarSvg, materialCoverSvg } from '../art.js';
import { store, PROFILE_ACCENTS, PROFILE_COVERS } from '../store.js';
import { materials, materialById, topicById } from '../data.js';
import { materialCard, emptyState } from '../ui/cards.js';
import { FONT_LABELS } from '../ui/blocks.js';
import { showToast } from '../ui/toast.js';
import { supabase, getSession, translateAuthError } from '../supabase.js';
import { flushCloudSync, getSyncStatus, retryCloudSync } from '../sync.js';

const accentNames = {
  '#8b5cf6': 'Фиолетовый',
  '#a78bfa': 'Лавандовый',
  '#7c3aed': 'Индиго',
  '#9333ea': 'Пурпурный',
  '#6d28d9': 'Тёмный фиолет'
};

const coverNames = {
  aurora: 'Сияние',
  grid: 'Сетка',
  rings: 'Кольца'
};

function checklistTotal(material) {
  return (material.blocks || [])
    .filter((block) => block.type === 'checklist')
    .reduce((sum, block) => sum + block.items.length, 0);
}

export function renderProfile(route = { query: {} }) {
  setMeta('Профиль', 'Профиль Artiflex: настройте имя, роль, аватар и обложку.');
  const profile = store.profile;
  const saved = store.bookmarks.map(materialById).filter(Boolean);
  const unlocked = store.unlocked.map(materialById).filter(Boolean);
  const progress = materials
    .map((material) => {
      const total = checklistTotal(material);
      if (!total) return null;
      const { done, percent } = store.checklistProgress(material.id, total);
      return done > 0 ? { material, total, done, percent } : null;
    })
    .filter(Boolean);
  const checkedTotal = progress.reduce((sum, item) => sum + item.done, 0);
  const myPacks = store.packs;
  const drafts = store.drafts;

  const page = h('div', { class: 'page page-profile' });
  const container = h('div', { class: 'container' });

  const hero = profileHero(profile, {
    saved: saved.length,
    unlocked: unlocked.length,
    checked: checkedTotal,
    packs: myPacks.length,
    notes: store.annotationsCount()
  });
  const editor = profileEditor(profile);
  container.append(hero, editor);
  container.append(authSection(route));

  container.appendChild(packsSection(myPacks));

  if (drafts.length) {
    container.appendChild(draftsSection(drafts));
  }

  if (saved.length) {
    container.appendChild(
      h(
        'section',
        { class: 'profile-section' },
        sectionHead('Закладки', 'Сохранённое', { href: '#/bookmarks', label: 'Все закладки' }),
        h('div', { class: 'material-grid material-grid-profile' }, saved.slice(0, 3).map((material) => materialCard(material)))
      )
    );
  }

  if (progress.length) {
    container.appendChild(
      h(
        'section',
        { class: 'profile-section' },
        sectionHead('Чек-листы', 'Прогресс', { href: '#/catalog', label: 'Продолжить' }),
        h(
          'div',
          { class: 'profile-progress-list' },
          progress.map(({ material, total, done, percent }) =>
            h(
              'a',
              { class: 'profile-progress-row', href: `#/material/${material.id}` },
              h(
                'span',
                { class: 'profile-progress-main' },
                h('strong', {}, material.title),
                h('span', {}, `${done} из ${total} · ${material.subtopic}`)
              ),
              h('span', { class: 'profile-progress-bar' }, h('span', { style: { width: `${percent}%` } })),
              h('span', { class: 'profile-progress-value mono-note' }, `${percent}%`)
            )
          )
        )
      )
    );
  }

  if (unlocked.length) {
    container.appendChild(
      h(
        'section',
        { class: 'profile-section' },
        sectionHead('Доступы', 'Открытые материалы'),
        h(
          'div',
          { class: 'unlocked-list' },
          unlocked.map((material) =>
            h(
              'div',
              { class: 'unlocked-row' },
              h('span', { class: 'unlocked-icon' }, icon('circle-check', { size: 17 })),
              h(
                'span',
                { class: 'unlocked-main' },
                h('a', { href: `#/material/${material.id}` }, material.title),
                h('span', {}, `${material.subtopic} · ${material.level}`)
              )
            )
          )
        ),
        h(
          'p',
          { class: 'unlocked-note' },
          'В демо доступ открывается на клиенте и синхронизируется с аккаунтом. В продакшене доступ должен проверяться на сервере.'
        )
      )
    );
  }

  if (!saved.length && !progress.length && !unlocked.length && !drafts.length && !myPacks.length) {
    container.appendChild(
      emptyState({
        icon: 'bookmark',
        title: 'Профиль пока пустой',
        text: 'Сохраняйте материалы, собирайте паки, размечайте статьи и создавайте черновики. Войдите, чтобы синхронизировать их между устройствами.',
        action: { href: '#/catalog', label: 'Открыть каталог' }
      })
    );
  }

  const editButton = hero.querySelector('[data-profile-edit]');
  editButton.addEventListener('click', () => {
    editor.hidden = false;
    editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  page.appendChild(container);
  return page;
}

function profileHero(profile, stats) {
  return h(
    'header',
    { class: 'profile-hero' },
    h(
      'div',
      { class: `profile-cover profile-cover-${profile.cover}` },
      h('span', { class: 'profile-cover-tag mono-note' }, 'Профиль Artiflex')
    ),
    h(
      'div',
      { class: 'profile-main' },
      h('span', { class: 'profile-avatar-lg', html: avatarSvg(profile) }),
      h(
        'div',
        { class: 'profile-info' },
        h('div', { class: 'profile-name-row' }, h('h1', {}, profile.name), h('span', { class: 'profile-badge' }, 'это вы')),
        h('span', { class: 'author-handle' }, `@${profile.handle}`),
        h('p', { class: 'profile-role' }, profile.role),
        h('p', { class: 'profile-bio' }, profile.bio),
        h(
          'span',
          { class: 'profile-place' },
          icon('info', { size: 14 }),
          profile.city
        )
      ),
      h(
        'div',
        { class: 'profile-actions' },
        h('button', { class: 'btn btn-primary', type: 'button', 'data-profile-edit': '' }, icon('pencil', { size: 15 }), 'Редактировать'),
        h('a', { class: 'btn btn-secondary', href: '#/studio' }, icon('layout', { size: 15 }), 'Студия'),
        h('a', { class: 'btn btn-ghost', href: '#/authors' }, 'Профили авторов', icon('arrow-right', { size: 15 }))
      )
    ),
    h(
      'div',
      { class: 'profile-stats' },
      stat(stats.saved, plural(stats.saved, ['закладка', 'закладки', 'закладок'])),
      stat(stats.packs, plural(stats.packs, ['пак', 'пака', 'паков'])),
      stat(stats.notes, plural(stats.notes, ['заметка', 'заметки', 'заметок'])),
      stat(stats.unlocked, plural(stats.unlocked, ['доступ', 'доступа', 'доступов'])),
      stat(stats.checked, plural(stats.checked, ['пункт отмечен', 'пункта отмечено', 'пунктов отмечено']))
    )
  );
}

function stat(value, label) {
  return h('span', { class: 'profile-stat' }, h('strong', {}, String(value)), h('span', {}, label));
}

function profileEditor(profile) {
  let accent = profile.accent;
  let cover = profile.cover;

  const nameInput = fieldInput({ name: 'name', value: profile.name, maxlength: 40, placeholder: 'Как вас зовут' });
  const handleInput = fieldInput({ name: 'handle', value: profile.handle, maxlength: 24, placeholder: 'nickname' });
  const roleInput = fieldInput({ name: 'role', value: profile.role, maxlength: 60, placeholder: 'Чем вы занимаетесь' });
  const cityInput = fieldInput({ name: 'city', value: profile.city, maxlength: 40, placeholder: 'Город' });
  const bioInput = h('textarea', {
    class: 'profile-input profile-textarea',
    name: 'bio',
    maxlength: 240,
    rows: 3,
    placeholder: 'Пара строк о себе'
  });
  bioInput.value = profile.bio;

  const accentWrap = h('div', { class: 'profile-swatches' });
  PROFILE_ACCENTS.forEach((color) => {
    const active = color === accent;
    const button = h('button', {
      class: `profile-swatch${active ? ' is-active' : ''}`,
      type: 'button',
      style: { background: color },
      'aria-pressed': String(active),
      'aria-label': accentNames[color],
      title: accentNames[color]
    });
    button.addEventListener('click', () => {
      accent = color;
      accentWrap.querySelectorAll('button').forEach((item) => {
        const on = item === button;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-pressed', String(on));
      });
    });
    accentWrap.appendChild(button);
  });

  const coverWrap = h('div', { class: 'profile-cover-options' });
  PROFILE_COVERS.forEach((key) => {
    const active = key === cover;
    const button = h('button', {
      class: `profile-cover-option profile-cover-${key}${active ? ' is-active' : ''}`,
      type: 'button',
      'aria-pressed': String(active),
      'aria-label': coverNames[key],
      title: coverNames[key]
    });
    button.addEventListener('click', () => {
      cover = key;
      coverWrap.querySelectorAll('button').forEach((item) => {
        const on = item === button;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-pressed', String(on));
      });
    });
    coverWrap.appendChild(button);
  });

  const form = h(
    'form',
    { class: 'profile-form' },
    field('Имя', nameInput),
    field('Ник', handleInput, '@'),
    field('Роль', roleInput),
    field('Город', cityInput),
    h('div', { class: 'profile-field profile-field-wide' }, h('label', {}, 'О себе'), bioInput),
    h(
      'div',
      { class: 'profile-field profile-field-wide' },
      h('label', {}, 'Цвет аватара'),
      accentWrap
    ),
    h(
      'div',
      { class: 'profile-field profile-field-wide' },
      h('label', {}, 'Обложка профиля'),
      coverWrap
    ),
    h(
      'div',
      { class: 'profile-form-actions profile-field-wide' },
      h('button', { class: 'btn btn-primary', type: 'submit' }, 'Сохранить'),
      h('button', { class: 'btn btn-ghost', type: 'button', 'data-profile-cancel': '' }, 'Отмена')
    )
  );

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    store.updateProfile({
      name: nameInput.value,
      handle: handleInput.value,
      role: roleInput.value,
      city: cityInput.value,
      bio: bioInput.value,
      accent,
      cover
    });
    showToast('Профиль обновлён', { tone: 'success' });
    window.dispatchEvent(new Event('artiflex:navigate'));
  });

  const section = h(
    'section',
    { class: 'profile-editor', id: 'profile-editor', hidden: true },
    h(
      'div',
      { class: 'profile-editor-head' },
      h('span', { class: 'kicker' }, 'Настройка'),
      h('h2', {}, 'Оформление профиля'),
      h('p', {}, 'После входа профиль и личные данные синхронизируются с аккаунтом.')
    ),
    form
  );

  section.querySelector('[data-profile-cancel]').addEventListener('click', () => {
    section.hidden = true;
  });

  return section;
}

function authSection(route = { query: {} }) {
  const header = () =>
    h(
      'div',
      { class: 'section-head section-head-tight' },
      h('div', {}, h('span', { class: 'kicker' }, 'Аккаунт'), h('h2', {}, 'Supabase'))
    );

  const section = h('section', { class: 'profile-section profile-auth' }, header());

  const initialStatus = getSyncStatus();
  const syncStatus = h(
    'p',
    { class: 'profile-auth-status', 'data-sync-status': '', 'data-state': initialStatus.state },
    initialStatus.message
  );
  const retryBtn = h(
    'button',
    {
      class: 'btn btn-secondary btn-sm',
      type: 'button',
      'data-sync-retry': '',
      hidden: initialStatus.state !== 'error',
      onclick: async () => {
        retryBtn.disabled = true;
        try {
          await retryCloudSync();
        } finally {
          retryBtn.disabled = false;
        }
      }
    },
    icon('refresh', { size: 14 }),
    'Повторить'
  );
  const statusRow = h('div', { class: 'profile-auth-status-row' }, syncStatus, retryBtn);
  section.appendChild(statusRow);

  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  let mode = route && route.query && route.query.mode === 'reset' ? 'reset' : 'login';

  function buildGuestForm() {
    const tabs = h(
      'div',
      { class: 'profile-auth-tabs', role: 'tablist', 'aria-label': 'Способ входа' },
      [
        ['login', 'Вход'],
        ['signup', 'Регистрация'],
        ['forgot', 'Сброс пароля']
      ].map(([key, label]) =>
        h(
          'button',
          {
            class: `profile-auth-tab${mode === key ? ' is-active' : ''}`,
            type: 'button',
            role: 'tab',
            'aria-selected': String(mode === key),
            onclick: () => {
              mode = key;
              paintSession(null);
            }
          },
          label
        )
      )
    );

    const name = h('input', {
      class: 'profile-input',
      type: 'text',
      maxlength: '40',
      placeholder: 'Как вас зовут',
      autocomplete: 'name'
    });
    const email = h('input', {
      class: 'profile-input',
      type: 'email',
      placeholder: 'you@example.com',
      autocomplete: 'email'
    });
    const password = h('input', {
      class: 'profile-input',
      type: 'password',
      placeholder: mode === 'signup' ? 'Минимум 6 символов' : 'Пароль',
      autocomplete: mode === 'signup' ? 'new-password' : 'current-password'
    });
    const error = h('p', { class: 'profile-auth-error', hidden: '' });
    const notice = h('p', { class: 'profile-auth-notice', hidden: '' });
    const submitLabel =
      mode === 'signup' ? 'Создать аккаунт' : mode === 'forgot' ? 'Отправить ссылку' : 'Войти';
    const submit = h('button', { class: 'btn btn-primary', type: 'submit' }, submitLabel);

    const form = h('form', { class: 'profile-auth-form' });
    if (mode === 'signup') {
      form.appendChild(h('label', { class: 'profile-auth-wide' }, h('span', {}, 'Имя'), name));
    }
    form.appendChild(h('label', { class: mode === 'forgot' ? 'profile-auth-wide' : '' }, h('span', {}, 'Почта'), email));
    if (mode !== 'forgot') {
      form.appendChild(h('label', {}, h('span', {}, 'Пароль'), password));
    }
    form.append(error, notice, submit);

    if (mode === 'login') {
      form.appendChild(
        h(
          'button',
          {
            class: 'profile-auth-link',
            type: 'button',
            onclick: () => {
              mode = 'forgot';
              paintSession(null);
            }
          },
          'Забыли пароль?'
        )
      );
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      error.hidden = true;
      notice.hidden = true;
      const emailValue = email.value.trim();
      const passwordValue = password.value;
      const nameValue = name.value.trim();

      if (!emailValue) {
        error.hidden = false;
        error.textContent = 'Введите адрес электронной почты.';
        email.focus();
        return;
      }
      if (mode !== 'forgot' && passwordValue.length < 6) {
        error.hidden = false;
        error.textContent = 'Пароль должен быть не короче 6 символов.';
        password.focus();
        return;
      }
      if (mode === 'signup' && nameValue.length < 2) {
        error.hidden = false;
        error.textContent = 'Введите имя (минимум 2 символа).';
        name.focus();
        return;
      }

      submit.disabled = true;
      try {
        if (mode === 'login') {
          const { data, error: authError } = await supabase.auth.signInWithPassword({
            email: emailValue,
            password: passwordValue
          });
          if (authError) throw authError;
          showToast('Вход выполнен', { tone: 'success' });
          paintSession(data.session);
        } else if (mode === 'signup') {
          const { data, error: authError } = await supabase.auth.signUp({
            email: emailValue,
            password: passwordValue,
            options: {
              emailRedirectTo: redirectTo,
              data: { name: nameValue }
            }
          });
          if (authError) throw authError;
          store.updateProfile({ name: nameValue });
          store.updateSettings({ registered: true });
          if (data.session) {
            showToast(`Аккаунт «${emailValue}» создан`, { tone: 'success' });
            paintSession(data.session);
          } else {
            notice.hidden = false;
            notice.textContent = `Письмо с подтверждением отправлено на ${emailValue}. Откройте ссылку, а затем войдите.`;
            showToast('Проверьте почту для подтверждения аккаунта', { tone: 'success' });
          }
        } else {
          const { error: authError } = await supabase.auth.resetPasswordForEmail(emailValue, { redirectTo });
          if (authError) throw authError;
          notice.hidden = false;
          notice.textContent = `Если аккаунт ${emailValue} существует, на него отправлена ссылка для сброса пароля.`;
          showToast('Ссылка для сброса пароля отправлена', { tone: 'success' });
        }
      } catch (authError) {
        error.hidden = false;
        error.textContent = translateAuthError(authError);
      } finally {
        submit.disabled = false;
      }
    });

    return h('div', { class: 'profile-auth-guest' }, tabs, form);
  }

  function buildResetForm(session) {
    const password = h('input', {
      class: 'profile-input',
      type: 'password',
      placeholder: 'Минимум 6 символов',
      autocomplete: 'new-password'
    });
    const confirm = h('input', {
      class: 'profile-input',
      type: 'password',
      placeholder: 'Повторите пароль',
      autocomplete: 'new-password'
    });
    const error = h('p', { class: 'profile-auth-error', hidden: '' });
    const submit = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Сохранить новый пароль');
    const cancel = h(
      'button',
      {
        class: 'btn btn-ghost',
        type: 'button',
        onclick: () => {
          mode = 'login';
          window.history.replaceState(null, '', '#/profile');
          paintSession(session);
        }
      },
      'Отмена'
    );
    const form = h(
      'form',
      { class: 'profile-auth-form' },
      h('p', { class: 'profile-auth-wide profile-auth-hint' }, 'Придумайте новый пароль для вашего аккаунта.'),
      h('label', {}, h('span', {}, 'Новый пароль'), password),
      h('label', {}, h('span', {}, 'Повторите пароль'), confirm),
      error,
      h('div', { class: 'profile-auth-actions profile-auth-wide' }, submit, cancel)
    );
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      error.hidden = true;
      if (password.value.length < 6) {
        error.hidden = false;
        error.textContent = 'Пароль должен быть не короче 6 символов.';
        password.focus();
        return;
      }
      if (password.value !== confirm.value) {
        error.hidden = false;
        error.textContent = 'Пароли не совпадают.';
        confirm.focus();
        return;
      }
      submit.disabled = true;
      try {
        const { error: updateError } = await supabase.auth.updateUser({ password: password.value });
        if (updateError) throw updateError;
        mode = 'login';
        window.history.replaceState(null, '', '#/profile');
        showToast('Пароль обновлён', { tone: 'success' });
        paintSession(session);
      } catch (updateError) {
        error.hidden = false;
        error.textContent = translateAuthError(updateError);
      } finally {
        submit.disabled = false;
      }
    });
    return form;
  }

  function paintSession(session) {
    const status = getSyncStatus();
    syncStatus.textContent = status.message;
    syncStatus.dataset.state = status.state;
    retryBtn.hidden = status.state !== 'error';

    section.replaceChildren(header());
    if (!session) {
      section.append(statusRow, buildGuestForm());
      return;
    }
    const emailAddress = session.user.email || 'Аккаунт Supabase';
    const logout = h('button', { class: 'btn btn-ghost', type: 'button' }, 'Выйти');
    logout.addEventListener('click', async () => {
      logout.disabled = true;
      try {
        try {
          await flushCloudSync();
        } catch (syncError) {
          showToast(`Последние изменения не синхронизированы: ${syncError.message}`, { tone: 'warn' });
        }
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) throw signOutError;
        mode = 'login';
        showToast('Вы вышли из аккаунта', { tone: 'success' });
        paintSession(null);
      } catch (signOutError) {
        logout.disabled = false;
        showToast(`Не удалось выйти: ${translateAuthError(signOutError)}`, { tone: 'warn' });
      }
    });
    section.append(
      h(
        'div',
        { class: 'profile-auth-session' },
        h('span', { class: 'profile-auth-email' }, emailAddress),
        h('span', { class: 'profile-auth-state' }, 'Аккаунт подключён'),
        logout
      ),
      statusRow
    );
    if (mode === 'reset') {
      section.appendChild(buildResetForm(session));
    }
  }

  getSession()
    .then(paintSession)
    .catch(() => paintSession(null));

  return section;
}

function fieldInput(attrs) {
  return h('input', { class: 'profile-input', type: 'text', autocomplete: 'off', ...attrs });
}

function field(label, input, prefix) {
  return h(
    'div',
    { class: 'profile-field' },
    h('label', {}, label),
    h('span', { class: `profile-control${prefix ? ' has-prefix' : ''}` }, prefix ? h('span', { class: 'profile-prefix' }, prefix) : null, input)
  );
}

function sectionHead(kicker, title, link) {
  return h(
    'div',
    { class: 'section-head section-head-tight' },
    h('div', {}, h('span', { class: 'kicker' }, kicker), h('h2', {}, title)),
    link ? h('a', { class: 'section-link', href: link.href }, link.label, icon('arrow-right', { size: 16 })) : null
  );
}

function refreshProfile() {
  const y = window.scrollY;
  window.dispatchEvent(new Event('artiflex:navigate'));
  requestAnimationFrame(() => window.scrollTo(0, y));
}

function packsSection(packs) {
  const input = h('input', {
    class: 'pack-create-input',
    type: 'text',
    maxlength: '40',
    placeholder: 'Например: «Печать», «Клиенты», «Мерч»',
    'aria-label': 'Название пака'
  });
  const form = h(
    'form',
    { class: 'pack-create', hidden: '' },
    input,
    h('button', { class: 'btn btn-primary btn-sm', type: 'submit' }, icon('plus', { size: 14 }), 'Создать'),
    h(
      'button',
      {
        class: 'btn btn-ghost btn-sm',
        type: 'button',
        onclick: () => {
          form.hidden = true;
          input.value = '';
        }
      },
      'Отмена'
    )
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const pack = store.createPack(input.value.trim() || 'Новый пак');
    showToast(`Пак «${pack.name}» создан`, { tone: 'success' });
    refreshProfile();
  });

  const showForm = () => {
    form.hidden = false;
    input.focus();
  };

  const section = h(
    'section',
    { class: 'profile-section profile-packs' },
    h(
      'div',
      { class: 'section-head section-head-tight' },
      h('div', {}, h('span', { class: 'kicker' }, 'Подборки'), h('h2', {}, 'Мои паки')),
      h(
        'div',
        { class: 'section-actions' },
        h('button', { class: 'btn btn-secondary btn-sm', type: 'button', onclick: showForm }, icon('plus', { size: 14 }), 'Создать пак'),
        h('a', { class: 'section-link', href: '#/catalog' }, 'Материалы', icon('arrow-right', { size: 16 }))
      )
    ),
    form
  );

  if (packs.length) {
    section.appendChild(h('div', { class: 'pack-mini-grid' }, packs.map((pack) => packMiniCard(pack))));
  } else {
    section.appendChild(
      h(
        'div',
        { class: 'pack-empty' },
        h('span', { class: 'pack-empty-icon' }, icon('folder-plus', { size: 22 })),
        h(
          'div',
          { class: 'pack-empty-text' },
          h('strong', {}, 'Паков пока нет'),
          h('p', {}, 'Соберите купленные материалы в подборки: «Печать», «Клиенты», «Мерч». Название можно менять.')
        ),
        h('button', { class: 'btn btn-secondary btn-sm', type: 'button', onclick: showForm }, 'Создать первый пак')
      )
    );
  }

  return section;
}

function packMiniCard(pack) {
  const list = pack.ids.map(materialById).filter(Boolean);
  return h(
    'a',
    { class: 'pack-mini', href: `#/pack/${pack.id}` },
    h(
      'div',
      { class: 'pack-mini-top' },
      h('strong', {}, pack.name),
      h('span', { class: 'mono-note' }, `${list.length} ${plural(list.length, ['материал', 'материала', 'материалов'])}`)
    ),
    h(
      'div',
      { class: 'pack-mini-covers' },
      list.length
        ? list.slice(0, 3).map((material) =>
            h('span', { class: 'pack-mini-cover', html: materialCoverSvg(material, topicById(material.topic)) })
          )
        : h('span', { class: 'pack-mini-empty' }, icon('package', { size: 22 }))
    ),
    h(
      'p',
      { class: 'pack-mini-titles' },
      list.length ? list.slice(0, 3).map((material) => material.title).join(' · ') : 'Пусто — добавьте материалы из статьи или каталога'
    ),
    h('span', { class: 'pack-mini-open' }, 'Открыть пак', icon('arrow-right', { size: 14 }))
  );
}

function draftsSection(drafts) {
  return h(
    'section',
    { class: 'profile-section' },
    sectionHead('Студия', 'Мои материалы', { href: '#/studio', label: 'Открыть студию' }),
    h('div', { class: 'draft-grid' }, drafts.map((draft) => draftCard(draft)))
  );
}

function draftCard(draft) {
  const topic = topicById(draft.topic);
  return h(
    'a',
    { class: 'draft-card', href: `#/studio?id=${draft.id}` },
    h(
      'div',
      {
        class: 'draft-card-cover',
        style: { background: `linear-gradient(135deg, ${draft.accent}, color-mix(in srgb, ${draft.accent} 18%, #101014))` }
      },
      h('span', { class: 'draft-card-status mono-note' }, draft.status === 'published' ? 'Опубликован' : 'Черновик'),
      h('span', { class: 'draft-card-font mono-note' }, FONT_LABELS[draft.font] || draft.font)
    ),
    h(
      'div',
      { class: 'draft-card-body' },
      h('span', { class: 'm-topic' }, topic ? topic.name : 'Материал'),
      h('h3', {}, draft.title),
      h('p', {}, draft.subtitle || 'Без подзаголовка'),
      h(
        'div',
        { class: 'draft-card-foot' },
        h('span', {}, `${draft.blocks.length} ${plural(draft.blocks.length, ['блок', 'блока', 'блоков'])}`),
        h('span', {}, formatDate(new Date(draft.updatedAt).toISOString(), { short: true }))
      )
    )
  );
}
