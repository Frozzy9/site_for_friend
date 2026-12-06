/* Настройки страницы записи.
   apiBase замените на адрес API после деплоя на Bothost.
   Токен Telegram здесь не хранится и не должен храниться. */

(function () {
  'use strict';

  var isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

  window.BOOKING_CONFIG = {
    apiBase: isLocal ? 'http://127.0.0.1:8000' : 'https://YOUR-PROJECT.bothost.tech',
    telegramUrl: 'https://t.me/elena_color',
    phone: '+7 915 578-98-09',
    phoneHref: 'tel:+79155789809',
    horizonDays: 14,
    workingDays: [2, 3, 4, 5, 6],
    services: [
      { id: 'airtouch', title: 'AirTouch', duration: 300 },
      { id: 'melirovanie', title: 'Мелирование', duration: 240 },
      { id: 'tonirovanie', title: 'Тонирование', duration: 120 },
      { id: 'skrytoe-okrashivanie', title: 'Скрытое окрашивание', duration: 180 }
    ]
  };
})();
