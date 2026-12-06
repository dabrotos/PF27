export const FORMAT_LABELS: Record<string, string> = {
  car_audio: 'Автозвук и тюнинг',
  tuning_expo: 'Выставка',
  city_quest: 'Городской квест',
  quiz: 'Квиз',
  sport: 'Спорт / автоспорт',
};

export const METRIC_LABELS: Record<string, string> = {
  db: 'Децибелы (дБ)',
  points: 'Баллы',
  time: 'Время (сек)',
  vote: 'Голосование (баллы)',
};

export const APP_STATUS_LABELS: Record<string, string> = {
  draft: 'Черновик',
  submitted: 'Подана',
  accepted: 'Принята',
  rejected: 'Отклонена',
};

export const ROLE_LABELS: Record<string, string> = {
  participant: 'Участник',
  captain: 'Капитан команды',
  judge: 'Судья / секретарь',
  event_admin: 'Администратор мероприятия',
  observer: 'Наблюдатель',
  owner: 'Владелец портала',
};

export const FIELD_TYPE_LABELS: Record<string, string> = {
  text: 'Текст',
  number: 'Число',
  select: 'Выбор из списка',
  multiselect: 'Множественный выбор',
  date: 'Дата',
  phone: 'Телефон (с кодом страны)',
  license_plate: 'Госномер авто',
  checkbox: 'Флажок (да/нет)',
  radio: 'Переключатель',
};

export const ruDictionary = {
  brand: 'PlaceFest',
  nav: {
    catalog: 'Каталог',
    standings: 'Таблицы',
    cabinet: 'Кабинет',
    organizer: 'Организация',
    judging: 'Судейство',
    analytics: 'Аналитика',
    admin: 'Портал',
  },
  auth: {
    login: 'Войти',
    register: 'Регистрация',
    logout: 'Выйти',
    reset: 'Сброс пароля',
  },
};

export function formatDateRu(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}
