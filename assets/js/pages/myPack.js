import { h, clear, setMeta, plural, normalize } from '../utils.js';
import { formatMoney } from '../money.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { materials, materialById, topicById } from '../data.js';
import { materialCard } from '../ui/cards.js';
import { showToast } from '../ui/toast.js';

export function renderMyPack(route) {
  let pack = store.packById(route.parts[1]);
  if (!pack) {
    setMeta('Пак не найден');
    return h(
      'div',
      { class: 'page page-my-pack' },
      h(
        'div',
        { class: 'container empty-state empty-state-page' },
        h('span', { class: 'empty-icon' }, icon('folder-plus', { size: 26 })),
        h('h1', {}, 'Пак не найден'),
        h('p', {}, 'Возможно, пак удалён. Откройте профиль и создайте новый.'),
        h('a', { class: 'btn btn-primary', href: '#/profile' }, 'В профиль')
      )
    );
  }

  setMeta(pack.name, `Личный пак «${pack.name}» в Artiflex.`);
  const page = h('div', { class: 'page page-my-pack' });
  const container = h('div', { class: 'container' });

  const countLabel = h('span', { class: 'mono-note' }, '');
  const titleEl = h('h1', {}, pack.name);
  const crumbEl = h('span', {}, pack.name);

  const grid = h('div', { class: 'material-grid pack-material-grid' });
  const empty = h(
    'div',
    { class: 'pack-page-empty', hidden: '' },
    h('span', { class: 'pack-empty-icon' }, icon('package', { size: 22 })),
    h('div', { class: 'pack-empty-text' }, h('strong', {}, 'Пак пока пуст'), h('p', {}, 'Добавьте материалы — они появятся здесь в том порядке, в котором вы их собираете.')),
    h('button', { class: 'btn btn-secondary btn-sm', type: 'button', onclick: () => openPicker() }, 'Добавить материалы')
  );

  const picker = h('section', { class: 'pack-picker', hidden: '' });
  const pickerList = h('div', { class: 'pack-picker-list' });
  const search = h('input', {
    class: 'pack-picker-input',
    type: 'text',
    placeholder: 'Поиск по названию, теме или тегу',
    'aria-label': 'Поиск материалов для пака'
  });
  const pickerCount = h('span', { class: 'mono-note' }, '');

  const addButton = h(
    'button',
    { class: 'btn btn-primary', type: 'button' },
    icon('plus', { size: 16 }),
    'Добавить материалы'
  );

  function syncPack() {
    pack = store.packById(pack.id) || pack;
  }

  function currentMaterials() {
    return pack.ids.map(materialById).filter(Boolean);
  }

  function paintGrid() {
    syncPack();
    const list = currentMaterials();
    countLabel.textContent = `${list.length} ${plural(list.length, ['материал', 'материала', 'материалов'])} · личный пак`;
    clear(grid);
    grid.hidden = !list.length;
    empty.hidden = list.length > 0;
    list.forEach((material) => {
      const card = materialCard(material, { cover: true });
      const remove = h(
        'button',
        {
          class: 'pack-remove',
          type: 'button',
          title: 'Убрать из пака',
          'aria-label': 'Убрать из пака',
          onclick: (event) => {
            event.preventDefault();
            event.stopPropagation();
            store.togglePackMaterial(pack.id, material.id);
            showToast(`«${material.title}» убран из пака`, { tone: 'default' });
            paintGrid();
            paintPicker();
          }
        },
        icon('x', { size: 14 })
      );
      const item = h('div', { class: 'pack-material-item' }, card, remove);
      grid.appendChild(item);
    });
  }

  function paintPicker() {
    syncPack();
    const query = normalize(search.value);
    const list = materials.filter((material) => {
      if (!query) return true;
      const haystack = normalize(
        [material.title, material.subtopic, topicById(material.topic)?.name || '', ...(material.tags || [])].join(' ')
      );
      return haystack.includes(query);
    });
    clear(pickerList);
    pickerCount.textContent = `${list.length} ${plural(list.length, ['материал', 'материала', 'материалов'])} в библиотеке`;
    if (!list.length) {
      pickerList.appendChild(h('p', { class: 'pack-picker-empty' }, 'Ничего не найдено. Попробуйте другой запрос.'));
      return;
    }
    list.forEach((material) => {
      const has = pack.ids.includes(material.id);
      const checkbox = h('input', { type: 'checkbox', class: 'pack-choice-input' });
      checkbox.checked = has;
      const topic = topicById(material.topic);
      const row = h(
        'label',
        { class: `pack-choice pack-choice-wide${has ? ' is-checked' : ''}` },
        checkbox,
        h('span', { class: 'pack-choice-box' }, icon('check', { size: 12 })),
        h(
          'span',
          { class: 'pack-choice-text' },
          h('strong', {}, material.title),
          h('span', {}, `${topic ? topic.short : ''} / ${material.subtopic} · ${material.level}`)
        ),
        h(
          'span',
          { class: 'pack-choice-price mono-note' },
          material.locked ? formatMoney(material.price) : 'Бесплатно'
        )
      );
      checkbox.addEventListener('change', () => {
        store.togglePackMaterial(pack.id, material.id);
        row.classList.toggle('is-checked', checkbox.checked);
        paintGrid();
      });
      pickerList.appendChild(row);
    });
  }

  function setPickerOpen(value) {
    picker.hidden = !value;
    if (value) {
      paintPicker();
      addButton.classList.add('is-active');
      requestAnimationFrame(() => search.focus({ preventScroll: true }));
    } else {
      addButton.classList.remove('is-active');
      search.value = '';
    }
  }

  function openPicker() {
    setPickerOpen(true);
    picker.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  addButton.addEventListener('click', () => setPickerOpen(picker.hidden));

  search.addEventListener('input', paintPicker);

  picker.append(
    h(
      'div',
      { class: 'pack-picker-head' },
      h('div', {}, h('span', { class: 'kicker' }, 'Библиотека'), h('h2', {}, 'Добавить материалы')),
      h(
        'button',
        { class: 'icon-btn', type: 'button', 'aria-label': 'Закрыть выбор', onclick: () => setPickerOpen(false) },
        icon('x', { size: 17 })
      )
    ),
    h('div', { class: 'pack-picker-search' }, icon('search', { size: 16 }), search, pickerCount),
    pickerList
  );

  const renameForm = h('form', { class: 'pack-rename', hidden: '' });
  const renameInput = h('input', {
    class: 'pack-rename-input',
    type: 'text',
    maxlength: '40',
    value: pack.name,
    'aria-label': 'Название пака'
  });
  renameForm.append(
    renameInput,
    h('button', { class: 'btn btn-primary btn-sm', type: 'submit' }, 'Сохранить'),
    h(
      'button',
      { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => (renameForm.hidden = true) },
      'Отмена'
    )
  );
  renameForm.addEventListener('submit', (event) => {
    event.preventDefault();
    store.renamePack(pack.id, renameInput.value);
    const updated = store.packById(pack.id);
    pack.name = updated.name;
    titleEl.textContent = updated.name;
    crumbEl.textContent = updated.name;
    renameForm.hidden = true;
    showToast('Название пака обновлено', { tone: 'success' });
  });

  const renameButton = h(
    'button',
    {
      class: 'btn btn-secondary',
      type: 'button',
      onclick: () => {
        renameForm.hidden = false;
        renameInput.value = pack.name;
        renameInput.focus();
        renameInput.select();
      }
    },
    icon('pencil', { size: 15 }),
    'Переименовать'
  );

  const deleteButton = h(
    'button',
    { class: 'btn btn-ghost pack-delete', type: 'button' },
    icon('trash', { size: 15 }),
    'Удалить пак'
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
        deleteButton.lastChild.textContent = 'Удалить пак';
      }, 2600);
      return;
    }
    clearTimeout(deleteTimer);
    store.deletePack(pack.id);
    showToast('Пак удалён', { tone: 'default' });
    window.location.hash = '#/profile';
  });

  container.append(
    h(
      'nav',
      { class: 'breadcrumbs', 'aria-label': 'Хлебные крошки' },
      h('a', { href: '#/profile' }, 'Профиль'),
      icon('chevron-right', { size: 13 }),
      crumbEl
    ),
    h(
      'header',
      { class: 'pack-page-head' },
      h(
        'div',
        { class: 'pack-page-copy' },
        h('span', { class: 'kicker' }, 'Личный пак'),
        titleEl,
        h('div', { class: 'pack-page-meta' }, countLabel),
        renameForm
      ),
      h('div', { class: 'pack-page-actions' }, addButton, renameButton, deleteButton)
    ),
    picker,
    grid,
    empty,
    h(
      'p',
      { class: 'pack-page-note' },
      'Пак — личная подборка. Без входа он хранится в этом браузере, а с аккаунтом синхронизируется между устройствами.'
    )
  );

  paintGrid();
  page.appendChild(container);
  return page;
}
