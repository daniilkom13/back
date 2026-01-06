// Статусы объявлений
export enum ListingStatus {
  DRAFT = 'draft', // Черновик
  ACTIVE = 'active', // Активно для покупки
  SOLD = 'sold', // Продано
  RESERVED = 'reserved', // Зарезервировано
  EXPIRED = 'expired', // Истек срок
  BANNED = 'banned', // Заблокировано модератором
  DELETED = 'deleted', // Добавляем этот статус
}

// Типы доставки
export enum DeliveryType {
  AUTO = 'auto', // Автоматическая (данные сразу после оплаты)
  MANUAL = 'manual', // Ручная (продавец отправляет данные)
}
