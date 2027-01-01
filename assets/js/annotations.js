import { h, clear, clamp, formatDate } from './utils.js';
import { icon } from './icons.js';
import { store, ANNOT_COLORS } from './store.js';
import { showToast } from './ui/toast.js';

const STYLE_LABELS = { marker: 'Маркер', liner: 'Линер', quote: 'Цитата' };
const SIZE_LABELS = { s: 'S', m: 'M', l: 'L' };
const COLOR_NAMES = {
  '#facc15': 'Жёлтый',
  '#4ade80': 'Зелёный',
  '#f472b6': 'Розовый',
  '#60a5fa': 'Синий',
  '#a78bfa': 'Фиолетовый'
};

function makeId() {
  return `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function textNodes(block) {
  const nodes = [];
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.nodeValue ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  let node = walker.nextNode();
  while (node) {
    nodes.push(node);
    node = walker.nextNode();
  }
  return nodes;
}

function createMark(rec) {
  const mark = document.createElement('mark');
  mark.className = `annot annot-${rec.style} annot-size-${rec.size}`;
  mark.dataset.annot = rec.id;
  mark.style.setProperty('--annot-color', rec.color);
  if (rec.note) {
    mark.title = rec.note;
    mark.classList.add('annot-has-note');
  }
  return mark;
}

function wrapRange(block, start, end, rec) {
  if (!block || end <= start) return;
  const nodes = textNodes(block);
  let cursor = 0;
  nodes.forEach((node) => {
    const length = node.nodeValue.length;
    const nodeStart = cursor;
    const nodeEnd = cursor + length;
    cursor = nodeEnd;
    const from = Math.max(start, nodeStart);
    const to = Math.min(end, nodeEnd);
    if (to <= from) return;
    if (node.parentElement && node.parentElement.closest(`mark.annot[data-annot="${rec.id}"]`)) return;
    const localStart = from - nodeStart;
    const localEnd = to - nodeStart;
    let target = node;
    if (localStart > 0) target = target.splitText(localStart);
    if (localEnd - localStart < target.nodeValue.length) target.splitText(localEnd - localStart);
    const mark = createMark(rec);
    if (!target.parentNode) return;
    target.parentNode.insertBefore(mark, target);
    mark.appendChild(target);
  });
}

function offsetInBlock(block, node, offset, edge) {
  const full = (block.textContent || '').length;
  if (!block.contains(node)) {
    try {
      const probe = document.createRange();
      probe.selectNodeContents(block);
      const cmp = probe.comparePoint(node, offset);
      return cmp < 0 ? 0 : full;
    } catch {
      return edge === 'start' ? 0 : full;
    }
  }
  const range = document.createRange();
  range.selectNodeContents(block);
  try {
    range.setEnd(node, offset);
  } catch {
    return edge === 'start' ? 0 : full;
  }
  return range.toString().length;
}

function applyStored(prose, materialId) {
  const list = store.annotationsFor(materialId).slice().sort((a, b) => a.createdAt - b.createdAt);
  list.forEach((rec) => {
    const block = prose.querySelector(`[data-annot-block="${rec.block}"]`);
    if (block) wrapRange(block, rec.start, rec.end, rec);
  });
}

function unwrapById(prose, id) {
  prose.querySelectorAll(`mark.annot[data-annot="${id}"]`).forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    parent.removeChild(mark);
    parent.normalize();
  });
}

function restyleById(prose, id, color, note) {
  prose.querySelectorAll(`mark.annot[data-annot="${id}"]`).forEach((mark) => {
    if (color) mark.style.setProperty('--annot-color', color);
    if (note) {
      mark.title = note;
      mark.classList.add('annot-has-note');
    } else {
      mark.removeAttribute('title');
      mark.classList.remove('annot-has-note');
    }
  });
}

export function initAnnotations(page, material) {
  const prose = page.querySelector('.prose');
  if (!prose) return () => {};
  const materialId = material.id;
  applyStored(prose, materialId);

  let pending = null;
  let mode = 'marker';
  let size = 'm';
  let color = ANNOT_COLORS[0];
  let noteContext = null;
  let clearArmed = false;
  let clearTimer = 0;
  let hideTimer = 0;

  const toolbar = h('div', {
    class: 'annot-toolbar',
    hidden: '',
    role: 'toolbar',
    'aria-label': 'Разметка текста'
  });
  const notePanel = h('div', {
    class: 'annot-note',
    hidden: '',
    role: 'dialog',
    'aria-label': 'Заметка к тексту'
  });
  const drawer = buildDrawerShell();
  document.body.append(toolbar, notePanel, drawer);

  const notesButton = buildNotesButton();
  const actions = page.querySelector('.article-actions');
  if (actions) actions.appendChild(notesButton);

  function buildToolButton(opts) {
    const button = h(
      'button',
      {
        class: `annot-tool${opts.className ? ` ${opts.className}` : ''}`,
        type: 'button',
        title: opts.title || opts.label,
        'aria-label': opts.title || opts.label
      },
      opts.icon ? icon(opts.icon, { size: 15 }) : null,
      opts.label ? h('span', {}, opts.label) : null
    );
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', opts.onClick);
    return button;
  }

  function buildToolbar() {
    const modes = h(
      'div',
      { class: 'annot-group', role: 'group', 'aria-label': 'Инструмент' },
      buildToolButton({
        label: 'Маркер',
        icon: 'highlighter',
        className: 'annot-mode',
        onClick: () => {
          mode = 'marker';
          syncToolbar();
        }
      }),
      buildToolButton({
        label: 'Линер',
        icon: 'pencil',
        className: 'annot-mode',
        onClick: () => {
          mode = 'liner';
          syncToolbar();
        }
      })
    );
    const sizes = h(
      'div',
      { class: 'annot-group annot-sizes', role: 'group', 'aria-label': 'Толщина' },
      ['s', 'm', 'l'].map((key) =>
        buildToolButton({
          label: SIZE_LABELS[key],
          className: 'annot-size',
          title: `Толщина ${SIZE_LABELS[key]}`,
          onClick: () => {
            size = key;
            syncToolbar();
          }
        })
      )
    );
    const colors = h(
      'div',
      { class: 'annot-group annot-colors', role: 'group', 'aria-label': 'Цвет' },
      ANNOT_COLORS.map((value) =>
        buildToolButton({
          label: '',
          className: 'annot-color',
          title: COLOR_NAMES[value] || value,
          onClick: () => {
            color = value;
            commit(mode, { color, toast: 'Разметка добавлена' });
          }
        })
      )
    );
    colors.querySelectorAll('.annot-color').forEach((button, index) => {
      button.style.setProperty('--annot-color', ANNOT_COLORS[index]);
      button.dataset.color = ANNOT_COLORS[index];
    });
    const tools = h(
      'div',
      { class: 'annot-group annot-tools' },
      buildToolButton({
        label: 'Заметка',
        icon: 'message-square',
        title: 'Добавить заметку к выделению',
        onClick: () => openNoteForSelection()
      }),
      buildToolButton({
        label: 'Цитата',
        icon: 'quote',
        title: 'Сохранить цитату в заметки',
        onClick: () => {
          const quote = pending ? pending.quote : '';
          commit('quote', { openDrawer: true, toast: quote ? 'Цитата сохранена в заметки' : 'Цитата сохранена' });
        }
      })
    );
    toolbar.append(modes, sizes, colors, tools);
    return toolbar;
  }

  function syncToolbar() {
    toolbar.querySelectorAll('.annot-mode').forEach((button, index) => {
      button.classList.toggle('is-active', index === 0 ? mode === 'marker' : mode === 'liner');
      button.setAttribute('aria-pressed', String(index === 0 ? mode === 'marker' : mode === 'liner'));
    });
    toolbar.querySelectorAll('.annot-size').forEach((button, index) => {
      const key = ['s', 'm', 'l'][index];
      button.classList.toggle('is-active', key === size);
      button.setAttribute('aria-pressed', String(key === size));
    });
    toolbar.querySelectorAll('.annot-color').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.color === color);
    });
  }

  function showToolbar(rect) {
    toolbar.hidden = false;
    syncToolbar();
    const pad = 12;
    const width = toolbar.offsetWidth;
    const height = toolbar.offsetHeight;
    let left = rect.left + rect.width / 2 - width / 2;
    left = clamp(left, pad, Math.max(pad, window.innerWidth - width - pad));
    let top = rect.top - height - 10;
    if (top < pad) top = rect.bottom + 10;
    top = Math.min(top, window.innerHeight - height - pad);
    toolbar.style.left = `${Math.round(left)}px`;
    toolbar.style.top = `${Math.round(top)}px`;
  }

  function hideToolbar() {
    toolbar.hidden = true;
  }

  function hideNote() {
    notePanel.hidden = true;
    noteContext = null;
  }

  function hasOverlap(segments) {
    const existing = store.annotationsFor(materialId);
    return segments.some((seg) =>
      existing.some((item) => item.block === seg.block && seg.start < item.end && item.start < seg.end)
    );
  }

  function commit(style, opts = {}) {
    if (!pending) return;
    if (hasOverlap(pending.segments)) {
      showToast('Этот фрагмент уже размечен', { tone: 'warn' });
      hideToolbar();
      pending = null;
      return;
    }
    const id = makeId();
    const createdAt = Date.now();
    const records = pending.segments.map((seg) => ({
      id,
      block: seg.block,
      start: seg.start,
      end: seg.end,
      style,
      color: opts.color || color,
      size: opts.size || size,
      note: opts.note || '',
      text: pending.quote,
      createdAt
    }));
    store.addAnnotations(materialId, records);
    records.forEach((rec) => {
      const block = prose.querySelector(`[data-annot-block="${rec.block}"]`);
      wrapRange(block, rec.start, rec.end, rec);
    });
    pending = null;
    hideToolbar();
    hideNote();
    const selection = window.getSelection();
    if (selection) selection.removeAllRanges();
    refreshNotesButton();
    if (drawer.classList.contains('is-open')) paintDrawer();
    if (opts.openDrawer) openDrawer();
    showToast(opts.toast || 'Разметка добавлена', { tone: 'success' });
  }

  function captureSelection() {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      hideToolbar();
      return;
    }
    const range = selection.getRangeAt(0);
    if (!prose.contains(range.commonAncestorContainer)) {
      hideToolbar();
      return;
    }
    const segments = [];
    prose.querySelectorAll('[data-annot-block]').forEach((block) => {
      if (!range.intersectsNode(block)) return;
      const full = block.textContent || '';
      const start = clamp(offsetInBlock(block, range.startContainer, range.startOffset, 'start'), 0, full.length);
      const end = clamp(offsetInBlock(block, range.endContainer, range.endOffset, 'end'), 0, full.length);
      if (end > start) segments.push({ block: Number(block.dataset.annotBlock), start, end });
    });
    const quote = selection.toString().replace(/\s+/g, ' ').trim();
    if (!segments.length || quote.length < 2) {
      hideToolbar();
      return;
    }
    const rect = range.getBoundingClientRect();
    pending = { segments, quote: quote.slice(0, 400), rect };
    showToolbar(rect);
  }

  function openNoteForSelection() {
    if (!pending) return;
    noteContext = { kind: 'pending', rect: pending.rect };
    hideToolbar();
    paintNotePanel({
      quote: pending.quote,
      note: '',
      color,
      allowColors: true,
      onSave(note, nextColor) {
        color = nextColor;
        noteContext = null;
        notePanel.hidden = true;
        commit(mode, { color: nextColor, note, toast: 'Заметка сохранена' });
        openDrawer();
      }
    });
  }

  function openNoteForExisting(group, rect) {
    if (!group.length) return;
    const first = group[0];
    const id = first.id;
    noteContext = { kind: 'existing', id, rect };
    paintNotePanel({
      quote: first.text,
      note: first.note || '',
      color: first.color,
      allowColors: true,
      onSave(note, nextColor) {
        store.updateAnnotation(materialId, id, { note, color: nextColor });
        restyleById(prose, id, nextColor, note);
        notePanel.hidden = true;
        noteContext = null;
        paintDrawer();
        refreshNotesButton();
        showToast('Заметка обновлена', { tone: 'success' });
      },
      onDelete() {
        store.deleteAnnotation(materialId, id);
        unwrapById(prose, id);
        notePanel.hidden = true;
        noteContext = null;
        paintDrawer();
        refreshNotesButton();
        showToast('Разметка удалена', { tone: 'default' });
      }
    });
  }

  function paintNotePanel(opts) {
    clear(notePanel);
    const textarea = h('textarea', {
      class: 'annot-note-input',
      rows: 4,
      maxlength: 800,
      placeholder: 'Что важно запомнить? Заметка сохранится локально и синхронизируется с аккаунтом.'
    });
    textarea.value = opts.note || '';
    let selectedColor = opts.color || ANNOT_COLORS[0];

    const colors = h('div', { class: 'annot-note-colors' });
    if (opts.allowColors) {
      ANNOT_COLORS.forEach((value) => {
        const button = h('button', {
          class: `annot-note-color${value === selectedColor ? ' is-active' : ''}`,
          type: 'button',
          title: COLOR_NAMES[value] || value,
          'aria-label': COLOR_NAMES[value] || value
        });
        button.style.setProperty('--annot-color', value);
        button.addEventListener('click', () => {
          selectedColor = value;
          colors.querySelectorAll('button').forEach((item) => item.classList.toggle('is-active', item === button));
        });
        colors.appendChild(button);
      });
    }

    notePanel.append(
      h(
        'div',
        { class: 'annot-note-head' },
        h('span', { class: 'annot-note-kicker mono-note' }, opts.onDelete ? 'Разметка' : 'Новая заметка'),
        h(
          'button',
          {
            class: 'icon-btn',
            type: 'button',
            'aria-label': 'Закрыть заметку',
            onclick: () => {
              notePanel.hidden = true;
              noteContext = null;
            }
          },
          icon('x', { size: 16 })
        )
      ),
      h('blockquote', { class: 'annot-note-quote' }, `«${opts.quote}»`),
      colors,
      textarea,
      h(
        'div',
        { class: 'annot-note-actions' },
        h(
          'button',
          {
            class: 'btn btn-primary btn-sm',
            type: 'button',
            onclick: () => {
              opts.onSave(textarea.value.trim(), selectedColor);
            }
          },
          icon('save', { size: 14 }),
          'Сохранить'
        ),
        opts.onDelete
          ? h(
              'button',
              {
                class: 'btn btn-ghost btn-sm annot-note-delete',
                type: 'button',
                onclick: () => opts.onDelete()
              },
              icon('trash', { size: 14 }),
              'Удалить'
            )
          : h(
              'button',
              {
                class: 'btn btn-ghost btn-sm',
                type: 'button',
                onclick: () => {
                  notePanel.hidden = true;
                  noteContext = null;
                }
              },
              'Отмена'
            )
      )
    );
    notePanel.hidden = false;

    const rect = opts.rect || (noteContext && noteContext.rect) || { left: 120, right: 120, top: 120, bottom: 120, width: 0 };
    const width = 320;
    const pad = 12;
    let left = rect.left ?? 120;
    if (rect.width) left = rect.left + rect.width / 2 - width / 2;
    left = clamp(left, pad, Math.max(pad, window.innerWidth - width - pad));
    const height = notePanel.offsetHeight || 280;
    let top = (rect.bottom ?? 140) + 10;
    if (top + height > window.innerHeight - pad) top = Math.max(pad, (rect.top ?? 140) - height - 10);
    notePanel.style.left = `${Math.round(left)}px`;
    notePanel.style.top = `${Math.round(top)}px`;
    requestAnimationFrame(() => textarea.focus({ preventScroll: true }));
  }

  function buildDrawerShell() {
    const shell = h('aside', {
      class: 'annot-drawer',
      'aria-label': 'Заметки и цитаты',
      hidden: ''
    });
    const close = h(
      'button',
      {
        class: 'icon-btn annot-drawer-close',
        type: 'button',
        'aria-label': 'Закрыть заметки',
        onclick: () => hideDrawer()
      },
      icon('x', { size: 17 })
    );
    shell.append(
      h(
        'div',
        { class: 'annot-drawer-head' },
        h(
          'div',
          {},
          h('span', { class: 'kicker' }, 'Работа с текстом'),
          h('h2', {}, 'Заметки и цитаты')
        ),
        close
      ),
      h('div', { class: 'annot-drawer-body' }),
      h(
        'div',
        { class: 'annot-drawer-foot' },
        h('span', { class: 'annot-drawer-count mono-note' }, ''),
        h(
          'button',
          {
            class: 'annot-clear',
            type: 'button',
            onclick: () => {
              if (!clearArmed) {
                clearArmed = true;
                const button = drawer.querySelector('.annot-clear');
                button.textContent = 'Нажмите ещё раз';
                clearTimeout(clearTimer);
                clearTimer = setTimeout(() => {
                  clearArmed = false;
                  const el = drawer.querySelector('.annot-clear');
                  if (el) el.textContent = 'Очистить всё';
                }, 2600);
                return;
              }
              clearArmed = false;
              clearTimeout(clearTimer);
              store.clearAnnotations(materialId);
              prose.querySelectorAll('mark.annot').forEach((mark) => {
                const parent = mark.parentNode;
                if (!parent) return;
                while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
                parent.removeChild(mark);
                parent.normalize();
              });
              paintDrawer();
              refreshNotesButton();
              showToast('Все заметки удалены', { tone: 'default' });
            }
          },
          'Очистить всё'
        )
      )
    );
    return shell;
  }

  function paintDrawer() {
    const body = drawer.querySelector('.annot-drawer-body');
    const countEl = drawer.querySelector('.annot-drawer-count');
    const clearBtn = drawer.querySelector('.annot-clear');
    clear(body);
    const groups = store.annotationGroups(materialId).sort(
      (a, b) => Math.min(...b.map((item) => item.createdAt)) - Math.min(...a.map((item) => item.createdAt))
    );
    const total = groups.length;
    countEl.textContent = total ? `${total} ${total === 1 ? 'заметка' : total < 5 ? 'заметки' : 'заметок'}` : 'Пусто';
    clearBtn.hidden = total === 0;
    if (!groups.length) {
      body.appendChild(
        h(
          'div',
          { class: 'annot-drawer-empty' },
          h('span', { class: 'annot-drawer-empty-icon' }, icon('message-square', { size: 22 })),
          h('strong', {}, 'Пока нет заметок'),
          h('p', {}, 'Выделите текст в статье: маркер подсветит, линер подчеркнёт, а заметка сохранится в этот список.')
        )
      );
      return;
    }
    groups.forEach((group) => {
      const first = group[0];
      const note = group.find((item) => item.note);
      const item = h(
        'article',
        { class: 'annot-item', 'data-annot-id': first.id },
        h('span', { class: 'annot-item-color' }),
        h(
          'div',
          { class: 'annot-item-main' },
          h(
            'div',
            { class: 'annot-item-head' },
            h('span', { class: 'annot-item-style' }, `${STYLE_LABELS[first.style]} · ${SIZE_LABELS[first.size]}`),
            h('span', { class: 'annot-item-date mono-note' }, formatDate(new Date(first.createdAt).toISOString(), { short: true }))
          ),
          h('blockquote', { class: 'annot-item-quote' }, `«${first.text}»`),
          note
            ? h('p', { class: 'annot-item-note' }, note.note)
            : h('p', { class: 'annot-item-hint' }, 'Без комментария — откройте, чтобы добавить')
        ),
        h(
          'div',
          { class: 'annot-item-actions' },
          h(
            'button',
            {
              class: 'icon-btn icon-btn-sm',
              type: 'button',
              title: 'Перейти к тексту',
              'aria-label': 'Перейти к тексту',
              onclick: () => {
                const mark = prose.querySelector(`mark.annot[data-annot="${first.id}"]`);
                if (!mark) return;
                hideDrawer();
                mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
                mark.classList.add('annot-flash');
                setTimeout(() => mark.classList.remove('annot-flash'), 1600);
              }
            },
            icon('arrow-up-right', { size: 14 })
          ),
          h(
            'button',
            {
              class: 'icon-btn icon-btn-sm',
              type: 'button',
              title: 'Редактировать заметку',
              'aria-label': 'Редактировать заметку',
              onclick: () => openNoteForExisting(group, item.getBoundingClientRect())
            },
            icon('pencil', { size: 14 })
          ),
          h(
            'button',
            {
              class: 'icon-btn icon-btn-sm annot-item-delete',
              type: 'button',
              title: 'Удалить разметку',
              'aria-label': 'Удалить разметку',
              onclick: () => {
                store.deleteAnnotation(materialId, first.id);
                unwrapById(prose, first.id);
                paintDrawer();
                refreshNotesButton();
                showToast('Разметка удалена', { tone: 'default' });
              }
            },
            icon('trash', { size: 14 })
          )
        )
      );
      item.querySelector('.annot-item-color').style.setProperty('--annot-color', first.color);
      item.querySelector('.annot-item-main').addEventListener('click', () => {
        openNoteForExisting(group, item.getBoundingClientRect());
      });
      body.appendChild(item);
    });
  }

  function openDrawer() {
    drawer.hidden = false;
    paintDrawer();
    requestAnimationFrame(() => drawer.classList.add('is-open'));
  }

  function hideDrawer() {
    drawer.classList.remove('is-open');
    drawer.hidden = true;
  }

  function buildNotesButton() {
    const button = h(
      'button',
      {
        class: 'icon-btn annot-toggle',
        type: 'button',
        'aria-label': 'Заметки и цитаты',
        title: 'Заметки и цитаты'
      },
      icon('message-square', { size: 17 }),
      h('span', { class: 'annot-count', hidden: '' }, '0')
    );
    button.addEventListener('click', () => {
      if (drawer.classList.contains('is-open')) hideDrawer();
      else openDrawer();
    });
    return button;
  }

  function refreshNotesButton() {
    const count = store.annotationsCountFor(materialId);
    const badge = notesButton.querySelector('.annot-count');
    badge.textContent = String(count);
    badge.toggleAttribute('hidden', count === 0);
    notesButton.classList.toggle('is-active', count > 0);
  }

  buildToolbar();
  refreshNotesButton();

  const onMouseUp = (event) => {
    if (event.target.closest('.annot-toolbar, .annot-note, .annot-drawer')) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(captureSelection, 10);
  };
  const onKeyUp = (event) => {
    if (event.key === 'Shift' || event.shiftKey || event.key.startsWith('Arrow')) captureSelection();
  };
  const onScroll = () => {
    if (!toolbar.hidden) hideToolbar();
  };
  const onPointerDown = (event) => {
    const target = event.target;
    if (!target.closest('.annot-toolbar') && !target.closest('.annot-note')) {
      if (!toolbar.hidden) hideToolbar();
      if (!notePanel.hidden) hideNote();
    }
    if (drawer.classList.contains('is-open') && !target.closest('.annot-drawer') && !target.closest('.annot-toggle')) {
      hideDrawer();
    }
  };
  const onKeyDown = (event) => {
    if (event.key !== 'Escape') return;
    hideToolbar();
    hideNote();
    if (drawer.classList.contains('is-open')) hideDrawer();
  };
  const onMarkClick = (event) => {
    const mark = event.target.closest('mark.annot');
    if (!mark) return;
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;
    const id = mark.dataset.annot;
    const group = store.annotationsFor(materialId).filter((item) => item.id === id);
    if (!group.length) return;
    openNoteForExisting(group, mark.getBoundingClientRect());
  };

  prose.addEventListener('mouseup', onMouseUp);
  prose.addEventListener('keyup', onKeyUp);
  prose.addEventListener('click', onMarkClick);
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    prose.removeEventListener('mouseup', onMouseUp);
    prose.removeEventListener('keyup', onKeyUp);
    prose.removeEventListener('click', onMarkClick);
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('scroll', onScroll);
    clearTimeout(hideTimer);
    clearTimeout(clearTimer);
    toolbar.remove();
    notePanel.remove();
    drawer.remove();
  };
}
