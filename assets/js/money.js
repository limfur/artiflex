import { store } from './store.js';

export const CURRENCIES = {
  RUB: { code: 'RUB', symbol: '₽', label: 'Рубли', hint: '1 ₽ ≈ 6,25 ₸', perKzt: 0.16, step: 10 },
  KZT: { code: 'KZT', symbol: '₸', label: 'Тенге', hint: 'базовая валюта библиотеки', perKzt: 1, step: 10 },
  USD: { code: 'USD', symbol: '$', label: 'Доллары', hint: '1 $ ≈ 500 ₸', perKzt: 0.002, step: 1 },
  EUR: { code: 'EUR', symbol: '€', label: 'Евро', hint: '1 € ≈ 556 ₸', perKzt: 0.0018, step: 1 }
};

export const CURRENCY_CODES = Object.keys(CURRENCIES);

export function currentCurrency() {
  return CURRENCIES[store.settings.currency] || CURRENCIES.RUB;
}

export function convertAmount(amount, from = 'KZT', to = store.settings.currency) {
  const source = CURRENCIES[from] || CURRENCIES.KZT;
  const target = CURRENCIES[to] || CURRENCIES.RUB;
  const kzt = Number(amount || 0) / source.perKzt;
  return kzt * target.perKzt;
}

export function formatMoneyFrom(amount, base = 'KZT') {
  if (!amount || Number(amount) <= 0) return 'Бесплатно';
  const currency = currentCurrency();
  const converted = convertAmount(amount, base, currency.code);
  const step = currency.step || 1;
  const rounded = Math.max(step, Math.round(converted / step) * step);
  return `${rounded.toLocaleString('ru-RU').replace(/\s/g, '\u00A0')}\u00A0${currency.symbol}`;
}

export function formatMoney(amountKzt) {
  return formatMoneyFrom(amountKzt, 'KZT');
}

export function currencySymbol() {
  return currentCurrency().symbol;
}

export function rateSummary() {
  return '1 ₽ ≈ 6,25 ₸ · 1 $ ≈ 500 ₸ · 1 € ≈ 556 ₸';
}
