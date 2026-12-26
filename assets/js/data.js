export const topics = [
  {
    id: 'print',
    name: 'Печать и крафт',
    short: 'Печать',
    description: 'Препресс, акрил, стикеры, зины и упаковка — от макета до приёмки тиража.',
    subtopics: ['Препресс', 'Акрил и брелоки', 'Стикеры', 'Зины и артбуки', 'Упаковка']
  },
  {
    id: 'money',
    name: 'Коммерция',
    short: 'Деньги',
    description: 'Ставка, договоры, налоги, сложные заказчики и портфолио для студий.',
    subtopics: ['Ставка и смета', 'Договоры и NDA', 'Налоги', 'Заказчики', 'Портфолио']
  },
  {
    id: 'software',
    name: 'Софт и пайплайн',
    short: 'Софт',
    description: 'Photoshop, Procreate, Blender, планшеты и экспорт без сюрпризов.',
    subtopics: ['Photoshop', 'Procreate', 'Blender', 'Планшеты', 'Экспорт']
  },
  {
    id: 'craft',
    name: 'Рисунок и стиль',
    short: 'Рисунок',
    description: 'Цвет, свет, анатомия, персонажи и композиция — прикладные разборы.',
    subtopics: ['Цвет и свет', 'Анатомия', 'Персонажи', 'Композиция', 'Материалы']
  },
  {
    id: 'practice',
    name: 'Практика',
    short: 'Практика',
    description: 'Выгорание, время, критика и устойчивость в профессии.',
    subtopics: ['Выгорание', 'Время', 'Критика', 'Тренды']
  }
];

export const roleSuggestions = [
  'Аниматор',
  'Иллюстратор',
  'Мерч-дизайнер',
  'Дизайнер мерча',
  'Мерчедел',
  '2D-художник',
  '3D-художник',
  'Графический дизайнер',
  'Моушн-дизайнер',
  'Колорист',
  'Полиграфист',
  'Препресс-инженер',
  'Юрист для креаторов'
];

export const authors = [];

export const materials = [];

export const packs = [];

export const tasks = [
  {
    icon: 'printer',
    title: 'Подготовить файл к печати',
    text: 'Вылеты, TAC, профиль и проверка до отправки.',
    query: 'препресс',
    accent: 'violet'
  },
  {
    icon: 'package',
    title: 'Найти фабрику',
    text: 'MOQ, белая подложка и логистика из Китая.',
    query: 'акрил',
    accent: 'orange'
  },
  {
    icon: 'calculator',
    title: 'Посчитать ставку',
    text: 'Формула чистой стоимости часа с налогами.',
    query: 'ставка',
    accent: 'green'
  },
  {
    icon: 'file-text',
    title: 'Оформить договор',
    text: 'Семь пунктов, права и границы правок.',
    query: 'договор',
    accent: 'gold'
  },
  {
    icon: 'tablet',
    title: 'Настроить экспорт',
    text: 'Procreate и Photoshop без сюрпризов.',
    query: 'экспорт',
    accent: 'blue'
  },
  {
    icon: 'battery',
    title: 'Вернуться к работе',
    text: 'Протокол на 72 часа после арт-блока.',
    query: 'выгорание',
    accent: 'rose'
  }
];

export const principles = [
  {
    title: 'С источниками',
    text: 'У материала есть автор и ссылки на источники. Мы не публикуем «полезные советы» без происхождения.'
  },
  {
    title: 'Применимо',
    text: 'Каждый материал заканчивается файлом, таблицей, формулой или чек-листом, который можно использовать сегодня.'
  },
  {
    title: 'Обновляется',
    text: 'Требования фабрик и налоги меняются. Материалы имеют версии и журнал изменений, а не устаревают молча.'
  }
];

export const materialById = (id) => materials.find((m) => m.id === id);
export const authorById = (id) => authors.find((a) => a.id === id);
export const packById = (id) => packs.find((p) => p.id === id);
export const topicById = (id) => topics.find((t) => t.id === id);
export const authorMaterials = (id) => materials.filter((m) => m.authorId === id);
export const packMaterials = (pack) => pack.materialIds.map(materialById).filter(Boolean);
export const materialsInTopic = (id) => materials.filter((m) => m.topic === id);
export const materialsInSubtopic = (subtopic) => materials.filter((m) => m.subtopic === subtopic);
export const featuredMaterials = () => [
  materialById('cmyk-bleed'),
  materialById('acrylic-1688'),
  materialById('pricing-hour')
].filter(Boolean);
