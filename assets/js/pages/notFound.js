import { h, setMeta } from '../utils.js';
import { icon } from '../icons.js';
import { openPalette } from '../ui/overlay.js';

export function renderNotFound() {
  setMeta('Страница не найдена');
  return h(
    'div',
    { class: 'page page-404' },
    h(
      'div',
      { class: 'container not-found' },
      h('span', { class: 'not-found-code mono-note' }, '404 / OFF CROP'),
      h('h1', {}, 'Страница ушла за вылеты.'),
      h(
        'p',
        {},
        'Такого адреса нет. Возможно, ссылка устарела или материал был перенесён. Вернитесь в библиотеку или найдите нужное поиском.'
      ),
      h(
        'div',
        { class: 'not-found-actions' },
        h('a', { class: 'btn btn-primary', href: '#/' }, 'На главную', icon('arrow-right', { size: 16 })),
        h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => openPalette() }, icon('search', { size: 16 }), 'Поиск'),
        h('a', { class: 'btn btn-ghost', href: '#/catalog' }, 'Каталог')
      ),
      h('div', { class: 'not-found-mark', 'aria-hidden': 'true' }, '404')
    )
  );
}
