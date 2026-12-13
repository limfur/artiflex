import { h } from '../utils.js';
import { icon } from '../icons.js';

export const FONT_LABELS = {
  manrope: 'Manrope',
  unbounded: 'Unbounded',
  space: 'Space Grotesk',
  mono: 'JetBrains Mono',
  serif: 'Source Serif'
};

const TONE_ICONS = { note: 'info', tip: 'sparkles', warn: 'alert-triangle' };

export function applyDraftTheme(el, draft) {
  el.classList.add(`draft-font-${draft.font || 'manrope'}`);
  el.style.setProperty('--draft-accent', draft.accent || '#8b5cf6');
  return el;
}

export function renderDraftContent(draft, options = {}) {
  const wrap = applyDraftTheme(h('div', { class: 'draft-content' }), draft);
  const blocks = Number.isInteger(options.limit) ? draft.blocks.slice(0, options.limit) : draft.blocks;
  if (!blocks.length) {
    wrap.appendChild(h('p', { class: 'draft-placeholder' }, 'Пока пусто. Добавьте блок слева — текст, схему или статистику.'));
    return wrap;
  }
  blocks.forEach((block) => {
    const el = renderDraftBlock(block);
    if (el) wrap.appendChild(el);
  });
  return wrap;
}

export function safeImageSrc(value) {
  const src = String(value || '').trim();
  if (!src) return '';
  if (/^data:image\/(png|jpe?g|gif|webp|avif);/i.test(src)) return src;
  if (/^https?:\/\//i.test(src)) return src;
  if (/^assets\/[\w./-]+$/i.test(src)) return src;
  return '';
}

export function renderDraftBlock(block) {
  switch (block.type) {
    case 'text':
      if (!block.text) return null;
      return h('p', { class: 'draft-text' }, block.text);
    case 'heading':
      if (!block.text) return null;
      return h('h2', { class: 'draft-heading' }, block.text);
    case 'quote':
      if (!block.text) return null;
      return h(
        'blockquote',
        { class: 'draft-quote' },
        h('p', {}, block.text),
        block.cite ? h('cite', {}, block.cite) : null
      );
    case 'callout': {
      if (!block.text && !block.title) return null;
      return h(
        'div',
        { class: `draft-callout draft-callout-${block.tone || 'note'}` },
        h('span', { class: 'draft-callout-icon' }, icon(TONE_ICONS[block.tone] || 'info', { size: 17 })),
        h(
          'div',
          {},
          block.title ? h('strong', {}, block.title) : null,
          block.text ? h('p', {}, block.text) : null
        )
      );
    }
    case 'image': {
      const src = safeImageSrc(block.src);
      if (!src) return h('p', { class: 'draft-placeholder' }, 'Добавьте картинку: ссылка или файл из галереи.');
      return h(
        'figure',
        { class: `draft-image draft-image-${block.fit || 'wide'}` },
        h('img', { src, alt: block.alt || block.caption || '', loading: 'lazy', decoding: 'async' }),
        block.caption ? h('figcaption', {}, block.caption) : null
      );
    }
    case 'stats': {
      if (!block.items.length) return h('p', { class: 'draft-placeholder' }, 'Добавьте показатели: значение | подпись');
      return h(
        'div',
        { class: 'draft-stats' },
        block.items.map((item) =>
          h('div', { class: 'draft-stat' }, h('strong', {}, item.value || '—'), h('span', {}, item.label))
        )
      );
    }
    case 'chart': {
      if (!block.items.length) return h('p', { class: 'draft-placeholder' }, 'Добавьте данные диаграммы: подпись | число');
      const max = Math.max(1, ...block.items.map((item) => item.value));
      return h(
        'figure',
        { class: 'draft-chart' },
        h(
          'div',
          { class: 'draft-chart-bars' },
          block.items.map((item) =>
            h(
              'div',
              { class: 'draft-bar' },
              h('span', { class: 'draft-bar-label' }, item.label),
              h('span', { class: 'draft-bar-track' }, h('span', { class: 'draft-bar-fill', style: { width: `${Math.round((item.value / max) * 100)}%` } })),
              h('span', { class: 'draft-bar-value mono-note' }, String(item.value))
            )
          )
        ),
        block.caption ? h('figcaption', {}, block.caption) : null
      );
    }
    case 'mindmap': {
      if (!block.branches.length) return h('p', { class: 'draft-placeholder' }, 'Добавьте центральную идею и ветки');
      return renderMindmap(block);
    }
    case 'flow': {
      if (!block.steps.length) return h('p', { class: 'draft-placeholder' }, 'Добавьте шаги процесса');
      return h(
        'ol',
        { class: 'draft-flow' },
        block.steps.map((step, index) =>
          h(
            'li',
            { class: 'draft-flow-step' },
            h('span', { class: 'draft-flow-num mono-note' }, String(index + 1).padStart(2, '0')),
            h('span', { class: 'draft-flow-text' }, step)
          )
        )
      );
    }
    case 'sticker':
      if (!block.text) return null;
      return h(
        'div',
        { class: 'draft-sticker-wrap' },
        h('span', { class: `draft-sticker draft-sticker-${block.tone || 'accent'}` }, block.text)
      );
    case 'checklist':
      if (!block.items.length) return h('p', { class: 'draft-placeholder' }, 'Добавьте пункты чек-листа');
      return h(
        'div',
        { class: 'draft-checklist' },
        block.title ? h('strong', { class: 'draft-checklist-title' }, block.title) : null,
        block.items.map((item) =>
          h('div', { class: 'draft-check-row' }, h('span', { class: 'draft-check-box' }, icon('check', { size: 12 })), h('span', {}, item))
        )
      );
    default:
      return null;
  }
}

function renderMindmap(block) {
  const wrap = h('div', { class: 'draft-mindmap' });
  const branches = block.branches.slice(0, 8);
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'draft-mindmap-lines');
  svg.setAttribute('aria-hidden', 'true');
  branches.forEach((branch, index) => {
    const angle = -Math.PI / 2 + (index / branches.length) * Math.PI * 2;
    const x = 50 + Math.cos(angle) * 36;
    const y = 50 + Math.sin(angle) * 34;
    const line = document.createElementNS(svgNS, 'line');
    line.setAttribute('x1', '50');
    line.setAttribute('y1', '50');
    line.setAttribute('x2', String(x));
    line.setAttribute('y2', String(y));
    svg.appendChild(line);
    const node = h('span', { class: 'draft-mindmap-node' }, branch);
    node.style.left = `${x}%`;
    node.style.top = `${y}%`;
    wrap.appendChild(node);
  });
  wrap.prepend(svg);
  wrap.appendChild(h('span', { class: 'draft-mindmap-center' }, block.center || 'Идея'));
  return wrap;
}
