/* ============================================================
   Елена — колорист. Пошаговый AI-подбор услуги.
   ============================================================ */

(function () {
  'use strict';

  var app = document.getElementById('assistant-app');
  if (!app) {
    return;
  }

  var quiz = document.getElementById('assistant-quiz');
  var questionEl = document.getElementById('assistant-question');
  var optionsEl = document.getElementById('assistant-options');
  var nextBtn = document.getElementById('assistant-next');
  var backBtn = document.getElementById('assistant-back');
  var stepLabel = document.getElementById('assistant-step-label');
  var progress = app.querySelector('.assistant__progress');
  var progressBar = document.getElementById('assistant-progress-bar');
  var result = document.getElementById('assistant-result');
  var resultTitle = document.getElementById('assistant-result-title');
  var resultWhy = document.getElementById('assistant-result-why');
  var resultMeta = document.getElementById('assistant-result-meta');
  var resultImg = document.getElementById('assistant-result-img');
  var resultLink = document.getElementById('assistant-result-link');
  var restartBtn = document.getElementById('assistant-restart');

  if (!quiz || !questionEl || !optionsEl || !nextBtn || !backBtn || !stepLabel || !progress || !progressBar || !result || !resultTitle || !resultWhy || !resultMeta || !resultImg || !resultLink || !restartBtn) {
    return;
  }

  var questions = [
    {
      key: 'goal',
      text: 'Что хочется изменить?',
      options: [
        { value: 'refresh', label: 'Освежить оттенок' },
        { value: 'dimension', label: 'Добавить объём и рельеф' },
        { value: 'lighter', label: 'Стать светлее' },
        { value: 'accent', label: 'Сделать цветной акцент' }
      ]
    },
    {
      key: 'hair',
      text: 'Какие волосы сейчас?',
      options: [
        { value: 'natural', label: 'Натуральные' },
        { value: 'dark', label: 'Окрашенные в тёмный' },
        { value: 'blonde', label: 'Уже блонд' },
        { value: 'damaged', label: 'Осветлённые, нужен уход' }
      ]
    },
    {
      key: 'time',
      text: 'Сколько времени готовы выделить?',
      options: [
        { value: 'short', label: 'До 2 часов' },
        { value: 'medium', label: '2–4 часа' },
        { value: 'long', label: '4–6 часов' }
      ]
    }
  ];

  var services = {
    airtouch: {
      title: 'AirTouch',
      url: 'services/airtouch.html',
      img: 'images/works/airtouch-1.jpg',
      alt: 'AirTouch — реальная работа Елены',
      time: '4–5 часов',
      price: 'от 7 000 ₽'
    },
    melirovanie: {
      title: 'Мелирование',
      url: 'services/melirovanie.html',
      img: 'images/works/melirovanie-srednee-1.jpg',
      alt: 'Мелирование — реальная работа Елены',
      time: '3–4 часа',
      price: 'от 5 000 ₽'
    },
    toning: {
      title: 'Тонирование',
      url: 'services/tonirovanie.html',
      img: 'images/works/okrashivanie-korney-1.jpg',
      alt: 'Окрашивание корней и тонирование — реальная работа Елены',
      time: '1,5–2 часа',
      price: 'от 3 000 ₽'
    },
    hidden: {
      title: 'Скрытое окрашивание',
      url: 'services/skrytoe-okrashivanie.html',
      img: 'images/works/skrytoe-1.jpg',
      alt: 'Скрытое окрашивание — реальная работа Елены',
      time: '2,5–3 часа',
      price: 'от 4 500 ₽'
    }
  };

  var reasons = {
    airtouch: 'Вы хотите объём и мягкий переход — AirTouch даст воздушную растяжку цвета без резких границ.',
    melirovanie: 'Вы хотите стать светлее и добавить рельеф — мелирование создаст естественные блики и глубину.',
    toning: 'Вам нужно освежить оттенок без глубокого вмешательства — тонирование вернёт блеск и уберёт желтизну.',
    hidden: 'Вы хотите цветной акцент без тотального окрашивания — скрытое окрашивание оставит верхние пряди привычными.'
  };

  var answers = {};
  var step = 0;

  function currentQuestion() {
    return questions[step];
  }

  function renderOptions() {
    var question = currentQuestion();

    questionEl.textContent = question.text;
    optionsEl.innerHTML = '';

    question.options.forEach(function (option) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'assistant__option';
      button.textContent = option.label;
      button.setAttribute('aria-pressed', answers[question.key] === option.value ? 'true' : 'false');

      button.addEventListener('click', function () {
        answers[question.key] = option.value;
        Array.prototype.forEach.call(optionsEl.children, function (item, index) {
          item.setAttribute('aria-pressed', question.options[index].value === option.value ? 'true' : 'false');
        });
        nextBtn.disabled = false;
      });

      optionsEl.appendChild(button);
    });

    nextBtn.disabled = !answers[question.key];
    nextBtn.textContent = step === questions.length - 1 ? 'Показать результат' : 'Далее';
    backBtn.hidden = step === 0;
    stepLabel.textContent = 'Шаг ' + (step + 1) + ' из ' + questions.length;
    progress.setAttribute('aria-valuenow', String(step + 1));
    progressBar.style.width = ((step + 1) / questions.length * 100) + '%';
  }

  function recommend() {
    if (answers.goal === 'accent') {
      return 'hidden';
    }
    if (answers.goal === 'lighter') {
      return 'melirovanie';
    }
    if (answers.goal === 'dimension') {
      return 'airtouch';
    }
    return 'toning';
  }

  function getNotes(id) {
    var notes = [];

    if (id === 'airtouch' && answers.hair === 'damaged') {
      notes.push('Сначала оценим состояние волос — возможно, понадобится подготовка.');
    }
    if (id === 'airtouch' && answers.time === 'short') {
      notes.push('На AirTouch нужно 4–5 часов — лучше выбрать день свободнее.');
    }
    if (id === 'melirovanie' && answers.hair === 'dark') {
      notes.push('На тёмной базе может понадобиться подготовка и тонирование.');
    }
    if (id === 'melirovanie' && answers.time === 'short') {
      notes.push('Мелирование занимает 3–4 часа.');
    }
    if (id === 'hidden' && answers.hair === 'dark') {
      notes.push('Для яркого акцента на тёмной базе может понадобиться осветление.');
    }
    if (id === 'hidden' && answers.time === 'short') {
      notes.push('На скрытое окрашивание нужно 2,5–3 часа.');
    }
    if (id === 'toning' && answers.hair === 'blonde') {
      notes.push('Тонирование поддержит оттенок между осветлениями.');
    }

    return notes;
  }

  function showResult() {
    var id = recommend();
    var service = services[id];

    quiz.hidden = true;
    result.hidden = false;

    resultTitle.textContent = service.title;
    resultWhy.textContent = [reasons[id]].concat(getNotes(id)).join(' ');
    resultMeta.textContent = service.time + ' · ' + service.price;
    resultImg.src = service.img;
    resultImg.alt = service.alt;
    resultLink.href = service.url;

    stepLabel.textContent = 'Готово';
    progress.setAttribute('aria-valuenow', '3');
    progressBar.style.width = '100%';
    result.focus();
  }

  function restart() {
    answers = {};
    step = 0;
    result.hidden = true;
    quiz.hidden = false;
    renderOptions();
    questionEl.focus();
  }

  nextBtn.addEventListener('click', function () {
    if (!answers[currentQuestion().key]) {
      return;
    }

    if (step < questions.length - 1) {
      step += 1;
      renderOptions();
      questionEl.focus();
    } else {
      showResult();
    }
  });

  backBtn.addEventListener('click', function () {
    if (step === 0) {
      return;
    }
    step -= 1;
    renderOptions();
    questionEl.focus();
  });

  restartBtn.addEventListener('click', restart);

  quiz.hidden = false;
  renderOptions();
})();
