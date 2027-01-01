import { h, clear, setMeta, plural, formatDate } from '../utils.js';
import { icon } from '../icons.js';
import { store, DRAFT_FONTS, DRAFT_ACCENTS } from '../store.js';
import { topics, topicById } from '../data.js';
import { formatMoneyFrom } from '../money.js';
import { showToast } from '../ui/toast.js';
import { renderDraftContent, applyDraftTheme, safeImageSrc, FONT_LABELS } from '../ui/blocks.js';

const BLOCK_META = {
  text: { label: 'Текст', icon: 'file-text' },
  heading: { label: 'Заголовок', icon: 'type' },
  quote: { label: 'Цитата', icon: 'quote' },
  callout: { label: 'Врезка', icon: 'info' },
  image: { label: 'Картинка', icon: 'image' },
  stats: { label: 'Статистика', icon: 'bar-chart' },
  chart: { label: 'Диаграмма', icon: 'bar-chart' },
  mindmap: { label: 'Майндмап', icon: 'git-branch' },
  flow: { label: 'Схема', icon: 'arrow-right' },
  sticker: { label: 'Стикер', icon: 'smile' },
  checklist: { label: 'Чек-лист', icon: 'circle-check' }
};

const TYPE_ORDER = ['heading', 'text', 'quote', 'callout', 'image', 'stats', 'chart', 'mindmap', 'flow', 'sticker', 'checklist'];

function makeUid() {
  return `b-${Math.random().toString(36).slice(2, 9)}`;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image'));
    image.src = src;
  });
}

async function prepareImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('type');
  if (file.size > 8 * 1024 * 1024) throw new Error('size');
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('read'));
    reader.readAsDataURL(file);
  });
  const image = await loadImage(dataUrl);
  const draw = (width, quality) => {
    const scale = Math.min(1, width / image.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', quality);
  };
  let result = draw(1400, 0.84);
  if (result.length > 900000) result = draw(1100, 0.74);
  if (result.length > 950000) throw new Error('heavy');
  return result;
}

function newBlock(type) {
  const base = { uid: makeUid(), type };
  switch (type) {
    case 'heading':
      return { ...base, text: 'Новый раздел' };
    case 'text':
      return { ...base, text: '' };
    case 'quote':
      return { ...base, text: '', cite: '' };
    case 'callout':
      return { ...base, title: 'Важно', text: '', tone: 'note' };
    case 'image':
      return { ...base, src: '', alt: '', caption: '', fit: 'wide' };
    case 'stats':
      return { ...base, items: [{ value: '92%', label: 'Показатель' }] };
    case 'chart':
      return {
        ...base,
        caption: '',
        items: [
          { label: 'Первый', value: 12 },
          { label: 'Второй', value: 20 },
          { label: 'Третий', value: 16 }
        ]
      };
    case 'mindmap':
      return { ...base, center: 'Главная идея', branches: ['Ветка 1', 'Ветка 2', 'Ветка 3'] };
    case 'flow':
      return { ...base, steps: ['Шаг 1', 'Шаг 2', 'Шаг 3'] };
    case 'sticker':
      return { ...base, text: '🔥 Важно', tone: 'accent' };
    case 'checklist':
      return { ...base, title: 'Чек-лист', items: ['Пункт 1', 'Пункт 2'] };
    default:
      return null;
  }
}

export function renderStudio(route) {
  const id = route.query ? route.query.id : '';
  if (id) {
    const draft = store.draftById(id);
    if (draft) return renderEditor(draft);
  }
  return renderList();
}

function renderList() {
  setMeta('Студия', 'Создавайте материалы Artiflex: текст, схемы, статистика и стикеры.');
  const drafts = store.drafts.sort((a, b) => b.updatedAt - a.updatedAt);
  const page = h('div', { class: 'page page-studio' });
  const container = h('div', { class: 'container' });

  const create = () => {
    const draft = store.createDraft();
    showToast('Материал создан', { tone: 'success' });
    window.location.hash = `#/studio?id=${draft.id}`;
  };

  container.append(
    h(
      'header',
      { class: 'studio-head' },
      h(
        'div',
        {},
        h('span', { class: 'kicker' }, 'Студия автора'),
        h('h1', {}, 'Соберите материал'),
        h(
          'p',
          { class: 'page-lead' },
          'Текст, врезки, картинки, майндмапы, диаграммы, статистика и стикеры. Выберите шрифт, цвет и условия доступа.'
        )
      ),
      h('button', { class: 'btn btn-primary btn-lg', type: 'button', onclick: create }, icon('plus', { size: 17 }), 'Новый материал')
    )
  );

  if (drafts.length) {
    container.appendChild(
      h(
        'div',
        { class: 'studio-grid' },
        drafts.map((draft) => {
          const topic = topicById(draft.topic);
          return h(
            'article',
            { class: 'studio-card' },
            h(
              'div',
              {
                class: 'studio-card-cover',
                style: { background: `linear-gradient(135deg, ${draft.accent}, color-mix(in srgb, ${draft.accent} 12%, #101014))` }
              },
              h('span', { class: 'studio-card-status mono-note' }, draft.status === 'published' ? 'Опубликован' : 'Черновик'),
              h('span', { class: 'studio-card-blocks mono-note' }, `${draft.blocks.length} ${plural(draft.blocks.length, ['блок', 'блока', 'блоков'])}`)
            ),
            h(
              'div',
              { class: 'studio-card-body' },
              h('span', { class: 'm-topic' }, topic ? topic.name : 'Материал'),
              h('h2', {}, draft.title),
              h('p', {}, draft.subtitle || 'Без подзаголовка'),
              h(
                'div',
                { class: 'studio-card-meta' },
                h('span', { class: 'mono-note' }, FONT_LABELS[draft.font] || draft.font),
                h('span', { class: 'meta-dot' }),
                h('span', {}, formatDate(new Date(draft.updatedAt).toISOString(), { short: true }))
              ),
              h(
                'div',
                { class: 'studio-card-actions' },
                h('a', { class: 'btn btn-secondary btn-sm', href: `#/studio?id=${draft.id}` }, icon('pencil', { size: 14 }), 'Редактировать'),
                h('a', { class: 'btn btn-ghost btn-sm', href: `#/draft/${draft.id}` }, 'Читать', icon('arrow-right', { size: 14 }))
              )
            )
          );
        })
      )
    );
  } else {
    container.appendChild(
      h(
        'div',
        { class: 'studio-empty' },
        h('span', { class: 'studio-empty-icon' }, icon('layout', { size: 28 })),
        h('h2', {}, 'Первый материал — за пять минут'),
        h(
          'p',
          {},
          'Начните с заголовка и пары абзацев. Потом добавьте майндмап процесса, диаграмму цифр и стикер-акцент. Черновики доступны на ваших устройствах после входа.'
        ),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: create }, icon('plus', { size: 16 }), 'Создать материал')
      )
    );
  }

  container.appendChild(
    h(
      'p',
      { class: 'studio-note' },
      'Демо-студия: черновики сохраняются локально и синхронизируются с аккаунтом, но не публикуются в общей библиотеке. В продакшене публикация и проверка прав выполняются на сервере.'
    )
  );

  page.appendChild(container);
  return page;
}

function renderEditor(initialDraft) {
  const draft = initialDraft;
  setMeta(draft.title, 'Редактор материала в студии Artiflex.');
  const page = h('div', { class: 'page page-studio page-studio-editor' });
  const container = h('div', { class: 'container container-wide' });

  const statusEl = h('span', { class: 'studio-save-status' }, 'Сохранено локально');

  function persist() {
    const saved = store.updateDraft(draft.id, draft);
    if (saved) draft.updatedAt = saved.updatedAt;
    const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    statusEl.textContent = `Сохранено · ${time}`;
  }

  let previewRaf = 0;
  const previewFrame = h('div', { class: 'studio-preview-frame' });
  function paintPreview() {
    clear(previewFrame);
    const topic = topicById(draft.topic);
    const surface = applyDraftTheme(h('div', { class: 'studio-surface' }), draft);
    const cover = h(
      'div',
      { class: 'studio-surface-cover' },
      h('span', { class: 'mono-note' }, `ARTIFLEX / ${(topic ? topic.short : 'материал').toUpperCase()}`),
      h('span', { class: 'mono-note' }, draft.status === 'published' ? 'LOCAL / PUBLISHED' : 'LOCAL / DRAFT')
    );
    cover.style.background = `linear-gradient(120deg, ${draft.accent}, color-mix(in srgb, ${draft.accent} 10%, #101014))`;
    surface.append(
      cover,
      h(
        'div',
        { class: 'studio-surface-body' },
        h('span', { class: 'studio-surface-topic' }, topic ? topic.name : 'Материал'),
        h('h1', { class: 'studio-surface-title' }, draft.title || 'Без названия'),
        draft.subtitle ? h('p', { class: 'studio-surface-sub' }, draft.subtitle) : null,
        draft.paywall.freeBlocks > 0 && draft.paywall.price > 0
          ? h(
              'div',
              { class: 'studio-preview-paywall' },
              icon('lock', { size: 13 }),
              `после ${draft.paywall.freeBlocks} ${plural(draft.paywall.freeBlocks, ['блока', 'блоков', 'блоков'])} · ${formatMoneyFrom(draft.paywall.price, 'RUB')}`
            )
          : null,
        renderDraftContent(draft)
      )
    );
    previewFrame.appendChild(surface);
  }
  function schedulePreview() {
    if (previewRaf) return;
    previewRaf = requestAnimationFrame(() => {
      previewRaf = 0;
      paintPreview();
    });
  }
  function commit() {
    persist();
    schedulePreview();
  }

  const titleInput = h('input', {
    class: 'studio-title-input',
    type: 'text',
    maxlength: '80',
    value: draft.title,
    placeholder: 'Название материала',
    'aria-label': 'Название материала'
  });
  titleInput.addEventListener('input', () => {
    draft.title = titleInput.value;
    document.title = `${draft.title || 'Студия'} — Artiflex`;
    commit();
  });

  const subtitleInput = h('input', {
    class: 'studio-input',
    type: 'text',
    maxlength: '200',
    value: draft.subtitle,
    placeholder: 'Подзаголовок: что читатель получит',
    'aria-label': 'Подзаголовок'
  });
  subtitleInput.addEventListener('input', () => {
    draft.subtitle = subtitleInput.value;
    commit();
  });

  const topicSelect = h(
    'select',
    { class: 'studio-select', 'aria-label': 'Раздел' },
    topics.map((topic) => {
      const option = h('option', { value: topic.id }, topic.name);
      return option;
    })
  );
  topicSelect.value = topics.some((topic) => topic.id === draft.topic) ? draft.topic : topics[0].id;
  topicSelect.addEventListener('change', () => {
    draft.topic = topicSelect.value;
    commit();
  });

  const fontRow = h('div', { class: 'studio-fonts' });
  DRAFT_FONTS.forEach((font) => {
    const button = h(
      'button',
      {
        class: `studio-font studio-font-${font}${font === draft.font ? ' is-active' : ''}`,
        type: 'button',
        'aria-pressed': String(font === draft.font),
        title: FONT_LABELS[font]
      },
      FONT_LABELS[font]
    );
    button.addEventListener('click', () => {
      draft.font = font;
      fontRow.querySelectorAll('button').forEach((item) => {
        const on = item === button;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-pressed', String(on));
      });
      commit();
    });
    fontRow.appendChild(button);
  });

  const accentRow = h('div', { class: 'studio-accents' });
  DRAFT_ACCENTS.forEach((accent) => {
    const button = h('button', {
      class: `studio-accent${accent === draft.accent ? ' is-active' : ''}`,
      type: 'button',
      title: accent,
      'aria-label': `Цвет ${accent}`
    });
    button.style.background = accent;
    button.addEventListener('click', () => {
      draft.accent = accent;
      accentRow.querySelectorAll('button').forEach((item) => item.classList.toggle('is-active', item === button));
      commit();
    });
    accentRow.appendChild(button);
  });

  const paywallFree = h('input', {
    class: 'studio-input',
    type: 'number',
    min: '0',
    max: '60',
    step: '1',
    value: String(draft.paywall.freeBlocks || 0),
    'aria-label': 'Сколько блоков открыто бесплатно'
  });
  const paywallPrice = h('input', {
    class: 'studio-input',
    type: 'number',
    min: '0',
    max: '1000000',
    step: '10',
    value: String(draft.paywall.price || 0),
    'aria-label': 'Цена закрытой части в рублях'
  });
  const paywallHint = h('p', { class: 'studio-paywall-hint' });

  function paintPaywallHint() {
    const { freeBlocks, price } = draft.paywall;
    if (freeBlocks > 0 && price > 0) {
      paywallHint.textContent = `Бесплатно ${freeBlocks} ${plural(freeBlocks, ['блок', 'блока', 'блоков'])}, остальное — ${formatMoneyFrom(price, 'RUB')}.`;
    } else {
      paywallHint.textContent = 'Сейчас материал полностью бесплатный. Укажите цену и число бесплатных блоков, чтобы включить пейволл.';
    }
  }

  function syncPaywall() {
    draft.paywall = {
      freeBlocks: Math.max(0, Math.min(60, Math.floor(Number(paywallFree.value) || 0))),
      price: Math.max(0, Math.min(1000000, Math.floor(Number(paywallPrice.value) || 0)))
    };
    paintPaywallHint();
    commit();
  }

  paywallFree.addEventListener('input', syncPaywall);
  paywallPrice.addEventListener('input', syncPaywall);
  paintPaywallHint();

  const blockList = h('div', { class: 'studio-blocks' });
  const blockCount = h('span', { class: 'mono-note' });

  function paintBlockCount() {
    const total = draft.blocks.length;
    blockCount.textContent = `${total} ${plural(total, ['блок', 'блока', 'блоков'])}`;
  }

  function moveBlock(index, delta) {
    const to = index + delta;
    if (to < 0 || to >= draft.blocks.length) return;
    const [block] = draft.blocks.splice(index, 1);
    draft.blocks.splice(to, 0, block);
    persist();
    paintBlocks();
    schedulePreview();
  }

  function paintBlocks() {
    paintBlockCount();
    clear(blockList);
    if (!draft.blocks.length) {
      blockList.appendChild(
        h('p', { class: 'studio-blocks-empty' }, 'Пока нет блоков. Добавьте первый из палитры ниже.')
      );
    }
    draft.blocks.forEach((block, index) => {
      blockList.appendChild(blockEditor(block, index));
    });
  }

  function blockEditor(block, index) {
    const meta = BLOCK_META[block.type] || { label: block.type, icon: 'file-text' };
    const card = h('div', { class: 'studio-block' });
    const controls = h(
      'div',
      { class: 'studio-block-controls' },
      h(
        'button',
        {
          class: 'icon-btn icon-btn-sm',
          type: 'button',
          title: 'Выше',
          'aria-label': 'Переместить выше',
          disabled: index === 0,
          onclick: () => moveBlock(index, -1)
        },
        icon('arrow-up', { size: 14 })
      ),
      h(
        'button',
        {
          class: 'icon-btn icon-btn-sm',
          type: 'button',
          title: 'Ниже',
          'aria-label': 'Переместить ниже',
          disabled: index === draft.blocks.length - 1,
          onclick: () => moveBlock(index, 1)
        },
        icon('arrow-down', { size: 14 })
      ),
      h(
        'button',
        {
          class: 'icon-btn icon-btn-sm',
          type: 'button',
          title: 'Дублировать',
          'aria-label': 'Дублировать блок',
          onclick: () => {
            const copy = JSON.parse(JSON.stringify(block));
            copy.uid = makeUid();
            draft.blocks.splice(index + 1, 0, copy);
            persist();
            paintBlocks();
            schedulePreview();
          }
        },
        icon('copy', { size: 14 })
      ),
      h(
        'button',
        {
          class: 'icon-btn icon-btn-sm studio-block-delete',
          type: 'button',
          title: 'Удалить блок',
          'aria-label': 'Удалить блок',
          onclick: () => {
            draft.blocks.splice(index, 1);
            persist();
            paintBlocks();
            schedulePreview();
          }
        },
        icon('trash', { size: 14 })
      )
    );

    card.append(
      h(
        'div',
        { class: 'studio-block-head' },
        h('span', { class: 'studio-block-type' }, icon(meta.icon, { size: 14 }), meta.label),
        controls
      ),
      blockFields(block)
    );
    return card;
  }

  function field(label, control, wide = false) {
    return h(
      'label',
      { class: `studio-field${wide ? ' studio-field-wide' : ''}` },
      h('span', { class: 'studio-field-label' }, label),
      control
    );
  }

  function textInput(value, placeholder, onInput, attrs = {}) {
    const input = h('input', {
      class: 'studio-input',
      type: 'text',
      value,
      placeholder,
      ...attrs
    });
    input.addEventListener('input', () => onInput(input.value));
    return input;
  }

  function textArea(value, placeholder, onInput, rows = 4) {
    const area = h('textarea', { class: 'studio-textarea', rows: String(rows), placeholder });
    area.value = value;
    area.addEventListener('input', () => onInput(area.value));
    return area;
  }

  function toneSelect(value, onChange) {
    const select = h(
      'select',
      { class: 'studio-select' },
      h('option', { value: 'note' }, 'Заметка'),
      h('option', { value: 'tip' }, 'Совет'),
      h('option', { value: 'warn' }, 'Внимание')
    );
    select.value = value;
    select.addEventListener('change', () => onChange(select.value));
    return select;
  }

  function stickerToneSelect(value, onChange) {
    const select = h(
      'select',
      { class: 'studio-select' },
      h('option', { value: 'accent' }, 'Акцент'),
      h('option', { value: 'warm' }, 'Тёплый'),
      h('option', { value: 'cool' }, 'Холодный'),
      h('option', { value: 'mono' }, 'Моно')
    );
    select.value = value;
    select.addEventListener('change', () => onChange(select.value));
    return select;
  }

  function linesToArray(value) {
    return value
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }

  function blockFields(block) {
    const wrap = h('div', { class: 'studio-fields' });
    switch (block.type) {
      case 'text':
        wrap.appendChild(
          field(
            'Текст',
            textArea(block.text, 'Пишите как в книге: тезис, детали, вывод', (value) => {
              block.text = value;
              commit();
            }, 5),
            true
          )
        );
        break;
      case 'heading':
        wrap.appendChild(
          field(
            'Заголовок раздела',
            textInput(block.text, 'Например: «Проверка макета»', (value) => {
              block.text = value;
              commit();
            }, { maxlength: '160' }),
            true
          )
        );
        break;
      case 'quote':
        wrap.append(
          field(
            'Цитата',
            textArea(block.text, 'Сильная мысль или формулировка', (value) => {
              block.text = value;
              commit();
            }, 3),
            true
          ),
          field(
            'Источник',
            textInput(block.cite, 'Кто сказал / откуда', (value) => {
              block.cite = value;
              commit();
            }, { maxlength: '120' })
          )
        );
        break;
      case 'callout':
        wrap.append(
          field(
            'Заголовок',
            textInput(block.title, 'Важно', (value) => {
              block.title = value;
              commit();
            }, { maxlength: '120' })
          ),
          field('Тон', toneSelect(block.tone, (value) => {
            block.tone = value;
            commit();
          })),
          field(
            'Текст',
            textArea(block.text, 'Короткая врезка', (value) => {
              block.text = value;
              commit();
            }, 3),
            true
          )
        );
        break;
      case 'image': {
        const urlValue = /^data:/i.test(block.src) ? '' : block.src;
        const urlInput = textInput(
          urlValue,
          /^data:/i.test(block.src) ? 'Файл загружен — можно заменить ссылкой' : 'https://example.com/image.jpg',
          (value) => {
            block.src = value;
            commit();
          },
          { maxlength: '1000000' }
        );
        const fileInput = h('input', { class: 'sr-only', type: 'file', accept: 'image/*' });
        const pick = h(
          'label',
          { class: 'btn btn-secondary btn-sm studio-image-pick' },
          icon('image', { size: 15 }),
          'Загрузить файл',
          fileInput
        );
        const status = h(
          'span',
          { class: 'studio-image-status mono-note' },
          block.src ? 'картинка добавлена' : 'PNG, JPG или WebP до 8 МБ'
        );
        const preview = safeImageSrc(block.src)
          ? h('img', { class: 'studio-image-preview', src: safeImageSrc(block.src), alt: '' })
          : null;
        fileInput.addEventListener('change', async () => {
          const file = fileInput.files && fileInput.files[0];
          if (!file) return;
          status.textContent = 'Сжимаю…';
          try {
            const data = await prepareImage(file);
            block.src = data;
            block.alt = block.alt || file.name.replace(/\.[^.]+$/, '');
            persist();
            paintBlocks();
            schedulePreview();
            showToast('Картинка добавлена', { tone: 'success' });
          } catch {
            status.textContent = 'Не получилось: нужен файл до 8 МБ';
            showToast('Картинка слишком большая или повреждена', { tone: 'warn' });
          }
        });
        const fit = h(
          'select',
          { class: 'studio-select' },
          h('option', { value: 'wide' }, 'Широкая, 16:9'),
          h('option', { value: 'natural' }, 'По натуральной ширине')
        );
        fit.value = block.fit || 'wide';
        fit.addEventListener('change', () => {
          block.fit = fit.value;
          commit();
        });
        wrap.append(
          field('Ссылка на картинку', urlInput, true),
          h('div', { class: 'studio-image-row' }, pick, status, preview),
          field(
            'Подпись',
            textInput(block.caption, 'Что на картинке', (value) => {
              block.caption = value;
              commit();
            }, { maxlength: '160' })
          ),
          field(
            'Alt-текст',
            textInput(block.alt, 'Описание для доступности', (value) => {
              block.alt = value;
              commit();
            }, { maxlength: '140' })
          ),
          field('Кадрирование', fit)
        );
        break;
      }
      case 'stats':
        wrap.appendChild(
          field(
            'Показатели — по одному в строке: значение | подпись',
            textArea(
              block.items.map((item) => `${item.value} | ${item.label}`).join('\n'),
              '92% | Довольных клиентов\n3 дня | Средний срок',
              (value) => {
                block.items = linesToArray(value).map((line) => {
                  const [rawValue, ...rest] = line.split('|');
                  return { value: rawValue.trim().slice(0, 32), label: rest.join('|').trim().slice(0, 80) };
                });
                commit();
              },
              4
            ),
            true
          )
        );
        break;
      case 'chart':
        wrap.append(
          field(
            'Данные — по одному в строке: подпись | число',
            textArea(
              block.items.map((item) => `${item.label} | ${item.value}`).join('\n'),
              'Январь | 12\nФевраль | 20',
              (value) => {
                block.items = linesToArray(value).map((line) => {
                  const [label, rawValue] = line.split('|');
                  return { label: (label || '').trim().slice(0, 60), value: Math.max(0, Number((rawValue || '').trim()) || 0) };
                });
                commit();
              },
              4
            ),
            true
          ),
          field(
            'Подпись',
            textInput(block.caption, 'Что показывает диаграмма', (value) => {
              block.caption = value;
              commit();
            }, { maxlength: '160' }),
            true
          )
        );
        break;
      case 'mindmap':
        wrap.append(
          field(
            'Центр',
            textInput(block.center, 'Главная идея', (value) => {
              block.center = value;
              commit();
            }, { maxlength: '80' })
          ),
          field(
            'Ветки — по одной в строке',
            textArea(block.branches.join('\n'), 'Ветка 1\nВетка 2', (value) => {
              block.branches = linesToArray(value).slice(0, 8);
              commit();
            }, 4),
            true
          )
        );
        break;
      case 'flow':
        wrap.appendChild(
          field(
            'Шаги — по одному в строке',
            textArea(block.steps.join('\n'), 'Шаг 1\nШаг 2', (value) => {
              block.steps = linesToArray(value).slice(0, 8);
              commit();
            }, 4),
            true
          )
        );
        break;
      case 'sticker':
        wrap.append(
          field(
            'Текст стикера',
            textInput(block.text, '🔥 Важно', (value) => {
              block.text = value;
              commit();
            }, { maxlength: '60' })
          ),
          field('Тон', stickerToneSelect(block.tone, (value) => {
            block.tone = value;
            commit();
          }))
        );
        break;
      case 'checklist':
        wrap.append(
          field(
            'Заголовок',
            textInput(block.title, 'Чек-лист', (value) => {
              block.title = value;
              commit();
            }, { maxlength: '120' })
          ),
          field(
            'Пункты — по одному в строке',
            textArea(block.items.join('\n'), 'Пункт 1\nПункт 2', (value) => {
              block.items = linesToArray(value).slice(0, 16);
              commit();
            }, 4),
            true
          )
        );
        break;
      default:
        break;
    }
    return wrap;
  }

  const palette = h(
    'div',
    { class: 'studio-palette' },
    h('span', { class: 'studio-palette-label mono-note' }, 'Добавить блок'),
    h(
      'div',
      { class: 'studio-palette-grid' },
      TYPE_ORDER.map((type) => {
        const meta = BLOCK_META[type];
        return h(
          'button',
          {
            class: 'studio-palette-btn',
            type: 'button',
            onclick: () => {
              const block = newBlock(type);
              if (!block) return;
              draft.blocks.push(block);
              persist();
              paintBlocks();
              schedulePreview();
              const cards = blockList.querySelectorAll('.studio-block');
              if (cards.length) cards[cards.length - 1].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          },
          icon(meta.icon, { size: 15 }),
          meta.label
        );
      })
    )
  );

  const publishButton = h('button', { class: 'btn btn-secondary', type: 'button' });
  function paintPublish() {
    publishButton.innerHTML = '';
    const published = draft.status === 'published';
    publishButton.append(
      icon(published ? 'circle-check' : 'send', { size: 15 }),
      document.createTextNode(published ? 'Опубликован локально' : 'Опубликовать локально')
    );
    publishButton.classList.toggle('is-active', published);
    publishButton.setAttribute('aria-pressed', String(published));
  }
  publishButton.addEventListener('click', () => {
    draft.status = draft.status === 'published' ? 'draft' : 'published';
    persist();
    paintPublish();
    schedulePreview();
    showToast(
      draft.status === 'published' ? 'Материал отмечен как опубликованный локально' : 'Публикация снята',
      { tone: draft.status === 'published' ? 'success' : 'default' }
    );
  });

  const deleteButton = h(
    'button',
    { class: 'btn btn-ghost studio-delete', type: 'button' },
    icon('trash', { size: 15 }),
    'Удалить'
  );
  let deleteArmed = false;
  let deleteTimer = 0;
  deleteButton.addEventListener('click', () => {
    if (!deleteArmed) {
      deleteArmed = true;
      deleteButton.classList.add('is-armed');
      deleteButton.lastChild.textContent = 'Нажмите ещё раз';
      clearTimeout(deleteTimer);
      deleteTimer = setTimeout(() => {
        deleteArmed = false;
        deleteButton.classList.remove('is-armed');
        deleteButton.lastChild.textContent = 'Удалить';
      }, 2600);
      return;
    }
    clearTimeout(deleteTimer);
    store.deleteDraft(draft.id);
    showToast('Материал удалён', { tone: 'default' });
    window.location.hash = '#/studio';
  });

  const previewColumn = h(
    'aside',
    { class: 'studio-preview-col' },
    h(
      'div',
      { class: 'studio-preview-head' },
      h('div', {}, h('span', { class: 'kicker' }, 'Превью'), h('h2', {}, 'Как это увидят')),
      h('span', { class: 'studio-preview-font mono-note' }, FONT_LABELS[draft.font] || draft.font)
    ),
    previewFrame,
    h(
      'p',
      { class: 'studio-preview-note' },
      'Превью обновляется на лету. Черновики синхронизируются с аккаунтом.'
    )
  );

  container.append(
    h(
      'nav',
      { class: 'breadcrumbs', 'aria-label': 'Хлебные крошки' },
      h('a', { href: '#/studio' }, 'Студия'),
      icon('chevron-right', { size: 13 }),
      h('span', {}, draft.title || 'Материал')
    ),
    h(
      'div',
      { class: 'studio-editor-bar' },
      h('a', { class: 'studio-back', href: '#/studio' }, icon('arrow-left', { size: 16 }), 'Все материалы'),
      statusEl,
      h(
        'div',
        { class: 'studio-editor-actions' },
        h('a', { class: 'btn btn-ghost', href: `#/draft/${draft.id}` }, icon('eye', { size: 15 }), 'Читать'),
        publishButton,
        deleteButton
      )
    ),
    h(
      'div',
      { class: 'studio-editor' },
      h(
        'div',
        { class: 'studio-form' },
        h(
          'section',
          { class: 'studio-panel studio-panel-meta' },
          h('span', { class: 'studio-panel-label mono-note' }, 'Материал'),
          titleInput,
          subtitleInput,
          h(
            'div',
            { class: 'studio-meta-grid' },
            field('Раздел', topicSelect),
            h(
              'div',
              { class: 'studio-field studio-field-wide' },
              h('span', { class: 'studio-field-label' }, 'Шрифт'),
              fontRow
            ),
            h(
              'div',
              { class: 'studio-field studio-field-wide' },
              h('span', { class: 'studio-field-label' }, 'Акцент'),
              accentRow
            )
          ),
          h(
            'div',
            { class: 'studio-paywall' },
            h(
              'div',
              { class: 'studio-paywall-head' },
              h('span', { class: 'studio-paywall-icon' }, icon('lock', { size: 15 })),
              h(
                'div',
                {},
                h('strong', {}, 'Доступ и цена'),
                h('span', {}, 'Настройте, сколько блоков читатель видит бесплатно.')
              )
            ),
            h(
              'div',
              { class: 'studio-paywall-grid' },
              field('Цена, ₽', paywallPrice),
              field('Бесплатно до блока', paywallFree)
            ),
            paywallHint
          )
        ),
        h(
          'section',
          { class: 'studio-panel studio-panel-blocks' },
          h(
            'div',
            { class: 'studio-panel-head' },
            h('div', {}, h('span', { class: 'kicker' }, 'Контент'), h('h2', {}, 'Блоки материала')),
            blockCount
          ),
          blockList,
          palette
        )
      ),
      previewColumn
    )
  );

  paintPublish();
  paintBlocks();
  paintPreview();
  page.appendChild(container);
  return page;
}
