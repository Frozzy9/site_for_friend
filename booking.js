/* ============================================================
   Елена — колорист. Онлайн-запись.
   ============================================================ */

(function () {
  'use strict';

  var cfg = window.BOOKING_CONFIG || {};
  var services = cfg.services || [];
  var workingDays = cfg.workingDays || [2, 3, 4, 5, 6];
  var query = new URLSearchParams(window.location.search);
  var apiBase = String(query.get('api') || cfg.apiBase || '').replace(/\/+$/, '');

  var form = document.getElementById('booking-form');
  if (!form) {
    return;
  }

  var serviceSelect = document.getElementById('booking-service');
  var datesEl = document.getElementById('booking-dates');
  var timesEl = document.getElementById('booking-times');
  var statusEl = document.getElementById('booking-status');
  var summaryEl = document.getElementById('booking-summary');
  var nameInput = document.getElementById('booking-name');
  var phoneInput = document.getElementById('booking-phone');
  var commentInput = document.getElementById('booking-comment');
  var consentInput = document.getElementById('booking-consent');
  var websiteInput = document.getElementById('booking-website');
  var submitButton = document.getElementById('booking-submit');
  var successEl = document.getElementById('booking-success');
  var successText = document.getElementById('booking-success-text');
  var resetButton = document.getElementById('booking-reset');

  var state = {
    service: '',
    date: '',
    slot: null,
    loading: false,
    requestId: 0
  };

  var dateFormatter = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Europe/Moscow'
  });

  var longDateFormatter = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Moscow'
  });

  function getService(id) {
    for (var i = 0; i < services.length; i += 1) {
      if (services[i].id === id) {
        return services[i];
      }
    }
    return null;
  }

  function isoDate(date) {
    var year = date.getFullYear();
    var month = String(date.getMonth() + 1).padStart(2, '0');
    var day = String(date.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  function today() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function isWorkingDay(date) {
    return workingDays.indexOf(date.getDay()) !== -1;
  }

  function nextWorkingDate() {
    var current = today();
    var now = new Date();
    var close = new Date(current);
    close.setHours(20, 0, 0, 0);
    var earliest = new Date(now.getTime() + 120 * 60 * 1000);

    if (!(isWorkingDay(current) && earliest < close)) {
      current.setDate(current.getDate() + 1);
    }

    for (var i = 0; i < 21; i += 1) {
      if (isWorkingDay(current)) {
        return current;
      }
      current.setDate(current.getDate() + 1);
    }
    return today();
  }

  function formatTime(value) {
    var date = new Date(value);
    return date.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Moscow'
    });
  }

  function formatSlotDate(value) {
    var date = new Date(value);
    return longDateFormatter.format(date);
  }

  function setStatus(message, type) {
    if (!statusEl) {
      return;
    }
    statusEl.textContent = message || '';
    statusEl.className = 'booking-status' + (type ? ' is-' + type : '');
    statusEl.hidden = !message;
  }

  function setLoading(isLoading) {
    state.loading = isLoading;
    if (submitButton) {
      submitButton.disabled = isLoading;
      submitButton.textContent = isLoading ? 'Отправляем…' : 'Записаться';
    }
  }

  function selectedService() {
    return getService(state.service) || services[0];
  }

  function updateSummary() {
    if (!summaryEl) {
      return;
    }

    var service = selectedService();
    if (!state.date || !service) {
      summaryEl.textContent = 'Выберите услугу, дату и время.';
      return;
    }

    var date = new Date(state.date + 'T12:00:00+03:00');
    var text = service.title + ' · ' + longDateFormatter.format(date);
    if (state.slot) {
      text += ', ' + formatTime(state.slot.start) + '–' + formatTime(state.slot.end);
    } else {
      text += ' · время не выбрано';
    }
    summaryEl.textContent = text;
  }

  function renderServices() {
    if (!serviceSelect) {
      return;
    }

    services.forEach(function (service) {
      var option = document.createElement('option');
      option.value = service.id;
      option.textContent = service.title + ' · ' + Math.round(service.duration / 60) + ' ч';
      serviceSelect.appendChild(option);
    });

    var requested = query.get('service');
    var initial = getService(requested) ? requested : services[0].id;
    serviceSelect.value = initial;
    state.service = initial;
  }

  function renderDates() {
    if (!datesEl) {
      return;
    }

    datesEl.innerHTML = '';
    var start = today();

    for (var i = 0; i < (cfg.horizonDays || 14); i += 1) {
      var date = new Date(start);
      date.setDate(start.getDate() + i);
      var button = document.createElement('button');
      var closed = !isWorkingDay(date);

      button.type = 'button';
      button.className = 'booking-date' + (closed ? ' is-closed' : '');
      button.dataset.date = isoDate(date);
      button.disabled = closed;
      button.setAttribute('aria-pressed', state.date === button.dataset.date ? 'true' : 'false');
      button.innerHTML =
        '<span class="booking-date__weekday">' + dateFormatter.format(date).replace(',', '').split(' ')[0] + '</span>' +
        '<span class="booking-date__day">' + date.getDate() + '</span>' +
        '<span class="booking-date__month">' +
        new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(date).replace('.', '') +
        '</span>';

      if (closed) {
        button.title = 'В этот день запись не ведётся';
      }

      datesEl.appendChild(button);
    }
  }


  function renderTimes(slots, message) {
    if (!timesEl) {
      return;
    }

    timesEl.innerHTML = '';
    state.slot = null;
    updateSummary();

    if (!slots || !slots.length) {
      var empty = document.createElement('p');
      empty.className = 'booking-times__empty';
      empty.textContent = message || 'На эту дату свободных окон нет. Выберите другую дату.';
      timesEl.appendChild(empty);
      return;
    }

    slots.forEach(function (slot) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'booking-time';
      button.dataset.start = slot.start;
      button.dataset.end = slot.end;
      button.textContent = formatTime(slot.start);
      button.setAttribute('aria-pressed', 'false');
      timesEl.appendChild(button);
    });
  }

  function loadSlots() {
    if (!state.service || !state.date || !apiBase) {
      return;
    }

    var requestId = state.requestId + 1;
    state.requestId = requestId;
    state.slot = null;
    updateSummary();
    setStatus('Загружаем свободные окна…', 'info');

    if (timesEl) {
      timesEl.innerHTML = '<p class="booking-times__empty">Загружаем…</p>';
    }

    var url = apiBase + '/api/slots?service=' + encodeURIComponent(state.service) +
      '&date=' + encodeURIComponent(state.date);

    fetch(url, { method: 'GET', credentials: 'omit' })
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) {
            throw new Error(data.detail || 'Не удалось загрузить расписание');
          }
          return data;
        });
      })
      .then(function (data) {
        if (requestId !== state.requestId) {
          return;
        }
        var message = data.closed
          ? data.reason || 'В этот день запись не ведётся.'
          : 'На эту дату свободных окон нет. Выберите другую дату.';
        renderTimes(data.slots, message);
        if (!data.closed && data.slots && data.slots.length) {
          setStatus('');
        } else {
          setStatus(message, 'info');
        }
      })
      .catch(function (error) {
        if (requestId !== state.requestId) {
          return;
        }
        renderTimes([], 'Не удалось загрузить свободные окна.');
        setStatus(error.message || 'Не удалось загрузить расписание.', 'error');
      });
  }

  function chooseDate(dateValue) {
    state.date = dateValue;
    Array.prototype.forEach.call(datesEl.querySelectorAll('.booking-date'), function (button) {
      button.setAttribute('aria-pressed', button.dataset.date === dateValue ? 'true' : 'false');
    });
    loadSlots();
  }

  function chooseService(serviceId) {
    state.service = serviceId;
    loadSlots();
  }

  function chooseTime(button) {
    state.slot = {
      start: button.dataset.start,
      end: button.dataset.end
    };
    Array.prototype.forEach.call(timesEl.querySelectorAll('.booking-time'), function (item) {
      item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
    });
    updateSummary();
    setStatus('');
  }

  function normalizePhone(value) {
    var digits = value.replace(/\D/g, '');
    if (digits.length === 10) {
      return '+7' + digits;
    }
    if (digits.length === 11 && digits.charAt(0) === '8') {
      return '+7' + digits.slice(1);
    }
    return value.trim();
  }

  function validateForm() {
    var name = nameInput ? nameInput.value.trim() : '';
    var phone = phoneInput ? normalizePhone(phoneInput.value) : '';
    var digits = phone.replace(/\D/g, '');

    if (!state.slot) {
      return 'Выберите свободное время.';
    }
    if (name.length < 2) {
      return 'Укажите имя.';
    }
    if (digits.length !== 11 || digits.charAt(0) !== '7') {
      return 'Укажите российский номер телефона.';
    }
    if (!consentInput || !consentInput.checked) {
      return 'Подтвердите согласие на обработку персональных данных.';
    }
    return '';
  }

  function showError(message) {
    setStatus(message, 'error');
    if (statusEl) {
      statusEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function showSuccess(data) {
    if (!successEl) {
      return;
    }
    form.hidden = true;
    successEl.hidden = false;
    if (successText) {
      successText.textContent = data.message || 'Заявка отправлена. Елена подтвердит запись.';
    }
    var idEl = document.getElementById('booking-success-id');
    if (idEl) {
      idEl.textContent = data.id ? 'Номер заявки: ' + data.id : '';
    }
    successEl.focus();
  }

  function resetForm() {
    if (!successEl) {
      return;
    }
    successEl.hidden = true;
    form.hidden = false;
    form.reset();
    state.slot = null;
    if (consentInput) {
      consentInput.checked = false;
    }
    serviceSelect.value = state.service;
    chooseDate(isoDate(nextWorkingDate()));
    setStatus('');
    updateSummary();
  }

  function submitBooking(event) {
    event.preventDefault();
    setStatus('');

    if (!apiBase) {
      showError('Адрес API не настроен. Позвоните или напишите Елене.');
      return;
    }

    if (apiBase.indexOf('YOUR-PROJECT') !== -1) {
      showError('Онлайн-запись ещё подключается. Позвоните или напишите Елене.');
      return;
    }

    var validationError = validateForm();
    if (validationError) {
      showError(validationError);
      return;
    }

    setLoading(true);

    var payload = {
      name: nameInput.value.trim(),
      phone: normalizePhone(phoneInput.value),
      service: state.service,
      start: state.slot.start,
      consent: !!consentInput.checked,
      comment: commentInput ? commentInput.value.trim() : '',
      website: websiteInput ? websiteInput.value : ''
    };

    fetch(apiBase + '/api/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) {
            var error = new Error(data.detail || 'Не удалось отправить заявку');
            error.status = response.status;
            throw error;
          }
          return data;
        });
      })
      .then(function (data) {
        showSuccess(data);
      })
      .catch(function (error) {
        var message = error.message || 'Не удалось отправить заявку.';
        if (error.status === 409) {
          message = 'Это время только что заняли. Выберите другое.';
          loadSlots();
        }
        showError(message);
      })
      .then(function () {
        setLoading(false);
      });
  }

  function init() {
    if (!services.length) {
      setStatus('Список услуг временно недоступен.', 'error');
      return;
    }

    renderServices();

    if (datesEl) {
      datesEl.addEventListener('click', function (event) {
        var button = event.target.closest('.booking-date');
        if (button && !button.disabled) {
          chooseDate(button.dataset.date);
        }
      });
    }

    if (timesEl) {
      timesEl.addEventListener('click', function (event) {
        var button = event.target.closest('.booking-time');
        if (button) {
          chooseTime(button);
        }
      });
    }

    if (serviceSelect) {
      serviceSelect.addEventListener('change', function () {
        chooseService(serviceSelect.value);
      });
    }

    form.addEventListener('submit', submitBooking);
    if (resetButton) {
      resetButton.addEventListener('click', resetForm);
    }

    var initialDate = isoDate(nextWorkingDate());
    state.date = initialDate;
    renderDates();
    chooseDate(initialDate);
  }

  init();
})();

