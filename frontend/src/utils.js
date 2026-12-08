export const PROJECT_STATUS_LABEL = {
  recruiting: 'Набор участников',
  team_assembled: 'Команда собрана',
  closed: 'Закрыт',
};

export const APP_STATUS_LABEL = {
  pending: 'Ожидает',
  accepted: 'Принята',
  rejected: 'Отклонена',
};

export function fmtDate(s) {
  if (!s) return '';
  try {
    return new Date(s).toLocaleString('ru-RU');
  } catch {
    return s;
  }
}
