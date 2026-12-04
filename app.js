/* ==========================================================================
   CatalogLogic — чисті функції (без звернень до DOM, localStorage та таймерів).
   Вони винесені окремо, щоб їх можна було перевірити модульними твердженнями
   у tests.js. Єдина глобальна назва — window.CatalogLogic.
   ========================================================================== */
window.CatalogLogic = (() => {
  'use strict';

  const STATE_NAMES = ['loading', 'content', 'empty', 'error'];
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const MAX_EMAIL_LENGTH = 254; // ліміт довжини адреси за RFC 5321

  /** Перевіряє назву стану екрана. Рядки на кшталт 'toString' — не стани. */
  const isValidState = (state) => STATE_NAMES.includes(state);

  /**
   * Перевіряє email. Повертає { valid, message }:
   * message порожнє, якщо значення коректне.
   */
  const validateEmail = (value) => {
    if (typeof value !== 'string') {
      return { valid: false, message: 'Некоректний тип даних: очікується рядок.' };
    }
    const text = value.trim();
    if (!text) {
      return { valid: false, message: 'Поле обов’язкове для заповнення.' };
    }
    if (text.length > MAX_EMAIL_LENGTH) {
      return { valid: false, message: `Адреса задовга: не більше ${MAX_EMAIL_LENGTH} символів.` };
    }
    if (!EMAIL_PATTERN.test(text)) {
      return { valid: false, message: 'Введіть коректну адресу, наприклад name@example.com' };
    }
    return { valid: true, message: '' };
  };

  /**
   * Фільтрує курси за назвою або категорією (без урахування регістру).
   * Порожній запит або лише пробіли — повертає всі елементи.
   * Вхідний масив не змінюється.
   */
  const filterCourses = (list, query) => {
    if (!Array.isArray(list)) return [];
    const q = String(query ?? '').trim().toLowerCase();
    if (!q) return list.slice();
    return list.filter((item) =>
      item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  };

  return Object.freeze({ isValidState, validateEmail, filterCourses, MAX_EMAIL_LENGTH });
})();

(() => {
  'use strict';

  /* ===================== Дані ===================== */

  const COURSES = [
    { id: 1, category: 'Frontend', title: 'JavaScript для початківців', text: 'Змінні, функції, DOM та події: перший інтерактивний застосунок.', hours: 24 },
    { id: 2, category: 'Дизайн', title: 'Основи UI/UX дизайну', text: 'Композиція, кольори, типографіка та базові принципи юзабіліті.', hours: 18 },
    { id: 3, category: 'Frontend', title: 'Адаптивна верстка на CSS', text: 'Flexbox, Grid та медіа-запити без жодного фреймворку.', hours: 20 },
    { id: 4, category: 'Дизайн', title: 'Дизайн-системи та токени', text: 'Як зібрати єдину мову інтерфейсу для дизайнерів і розробників.', hours: 12 },
    { id: 5, category: 'Backend', title: 'Java: багатопоточність', text: 'Потоки, життєвий цикл, синхронізація та пул потоків.', hours: 30 },
    { id: 6, category: 'Інструменти', title: 'Git та GitHub на практиці', text: 'Гілки, коміти, pull request-и та публікація сторінки на GitHub Pages.', hours: 10 }
  ];

  const LOAD_DELAY_MS = 1800;
  const THEME_KEY = 'pr6-theme';

  const STATE_LABELS = {
    loading: 'Завантаження…',
    content: 'Дані',
    empty: 'Порожній стан',
    error: 'Помилка'
  };

  /* ===================== Елементи DOM ===================== */

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const stateBlocks = $$('[data-state]');
  const switchButtons = $$('[data-switch]');
  const stateArea = $('#state-area');
  const stateLabel = $('#state-label');
  const counter = $('#counter');
  const courseList = $('#course-list');
  const filterInput = $('#filter-input');
  const refreshBtn = $('#refresh-btn');
  const retryBtn = $('#retry-btn');
  const emptyTitle = $('#empty-title');
  const emptyText = $('#empty-text');
  const emptyAction = $('#empty-action');

  /* ===================== Стан застосунку ===================== */

  let items = COURSES.slice();
  let query = '';
  let currentState = 'loading';
  let loadTimer = null;

  const { isValidState, validateEmail, filterCourses } = window.CatalogLogic;

  const getVisibleItems = () => filterCourses(items, query);

  /* ===================== Рендер списку карток ===================== */

  const createCard = (item) => {
    const card = document.createElement('li');
    card.className = 'card';

    const tag = document.createElement('span');
    tag.className = 'card__tag';
    tag.textContent = item.category;

    const title = document.createElement('h3');
    title.className = 'card__title';
    title.textContent = item.title;

    const text = document.createElement('p');
    text.className = 'card__text';
    text.textContent = item.text;

    const footer = document.createElement('div');
    footer.className = 'card__footer';

    const meta = document.createElement('span');
    meta.className = 'card__meta';
    meta.textContent = `${item.hours} год`;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn--danger btn--small';
    removeBtn.dataset.removeId = String(item.id);
    removeBtn.textContent = 'Видалити';
    removeBtn.setAttribute('aria-label', `Видалити курс «${item.title}»`);

    footer.append(meta, removeBtn);
    card.append(tag, title, text, footer);
    return card;
  };

  const renderList = () => {
    const visible = getVisibleItems();
    courseList.replaceChildren(...visible.map(createCard));
    counter.textContent = `· показано ${visible.length} з ${items.length}`;
  };

  /* ===================== Порожній стан: три сценарії ===================== */

  const updateEmptyView = () => {
    if (items.length === 0) {
      emptyTitle.textContent = 'Каталог порожній';
      emptyText.textContent = 'Ви видалили всі курси. Відновіть початковий список, щоб продовжити.';
      emptyAction.textContent = 'Відновити список';
    } else if (query.trim() && getVisibleItems().length === 0) {
      emptyTitle.textContent = 'Нічого не знайдено';
      emptyText.textContent = `За запитом «${query.trim()}» курсів немає. Спробуйте інше слово або скиньте фільтр.`;
      emptyAction.textContent = 'Скинути фільтр';
    } else {
      emptyTitle.textContent = 'Тут ще нічого немає';
      emptyText.textContent = 'У каталозі поки немає жодного курсу.';
      emptyAction.textContent = 'Додати перший курс';
    }
  };

  /* ===================== Ядро: renderState ===================== */

  const renderState = (stateName) => {
    if (!isValidState(stateName)) return;

    // Будь-яке явне перемикання скасовує відкладене «завантаження»
    window.clearTimeout(loadTimer);
    currentState = stateName;

    if (stateName === 'empty') updateEmptyView();

    stateBlocks.forEach((block) => {
      block.classList.toggle('is-hidden', block.dataset.state !== stateName);
    });

    switchButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.switch === stateName));
    });

    const isBusy = stateName === 'loading';
    stateArea.setAttribute('aria-busy', String(isBusy));
    stateLabel.textContent = STATE_LABELS[stateName];
    refreshBtn.disabled = isBusy;
    filterInput.disabled = stateName === 'loading' || stateName === 'error';
  };

  /**
   * Повертає фокус клавіатури на робочу область, коли елемент, що його мав,
   * сховано або вимкнено (інакше фокус «губиться» на <body>).
   */
  const focusStateArea = () => stateArea.focus({ preventScroll: true });

  /** Визначає, який стан показати після появи даних. */
  const resolveDataState = () => (getVisibleItems().length > 0 ? 'content' : 'empty');

  /** Імітація асинхронного запиту: loading → (1.8 с) → content. */
  const simulateLoad = () => {
    renderState('loading');
    loadTimer = window.setTimeout(() => {
      renderList();
      renderState(resolveDataState());
    }, LOAD_DELAY_MS);
  };

  /** Відновлює початкові дані та скидає фільтр. */
  const resetData = () => {
    items = COURSES.slice();
    query = '';
    filterInput.value = '';
    renderList();
    renderState('content');
  };

  /** Оновлює екран після змін даних (видалення, фільтрація). */
  const syncAfterChange = () => {
    renderList();
    if (currentState === 'content' || currentState === 'empty') {
      renderState(resolveDataState());
    }
  };

  /* ===================== Обробники подій ===================== */

  switchButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.switch;
      if (target === 'content') {
        // «Дані»: якщо список порожній або відфільтрований у нуль — відновлюємо
        if (getVisibleItems().length === 0) {
          resetData();
          return;
        }
        renderList();
      }
      renderState(target);
    });
  });

  refreshBtn.addEventListener('click', () => {
    simulateLoad();
    focusStateArea();
  });
  retryBtn.addEventListener('click', () => {
    simulateLoad();
    focusStateArea();
  });
  emptyAction.addEventListener('click', () => {
    resetData();
    focusStateArea();
  });

  filterInput.addEventListener('input', () => {
    query = filterInput.value;
    syncAfterChange();
  });

  courseList.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-remove-id]');
    if (!btn) return;
    const id = Number(btn.dataset.removeId);
    const removedIndex = Array.from(courseList.children).indexOf(btn.closest('li'));
    items = items.filter((item) => item.id !== id);
    syncAfterChange();

    // Картку з кнопкою видалено — переносимо фокус на сусідню кнопку «Видалити»
    const remaining = $$('[data-remove-id]', courseList);
    const next = remaining[Math.min(removedIndex, remaining.length - 1)];
    (next || (currentState === 'empty' ? emptyAction : filterInput)).focus();
  });

  /* ===================== Навігація між розділами ===================== */

  const viewSections = $$('[data-view]');
  const viewButtons = $$('[data-view-target]');

  const showView = (viewName) => {
    viewSections.forEach((section) => {
      section.classList.toggle('is-hidden', section.dataset.view !== viewName);
    });
    viewButtons.forEach((btn) => {
      if (btn.dataset.viewTarget === viewName) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  };

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => showView(btn.dataset.viewTarget));
  });

  /* ===================== Перемикач теми ===================== */

  const themeToggle = $('#theme-toggle');

  const readStoredTheme = () => {
    try {
      return window.localStorage.getItem(THEME_KEY);
    } catch (error) {
      return null;
    }
  };

  const storeTheme = (theme) => {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      /* сховище недоступне — тема просто не збережеться */
    }
  };

  const applyTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    const isDark = theme === 'dark';
    themeToggle.textContent = isDark ? 'Світла тема' : 'Темна тема';
  };

  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    storeTheme(next);
  });

  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(readStoredTheme() || (prefersDark ? 'dark' : 'light'));

  /* ===================== Жива форма у UI-Kit ===================== */

  const kitForm = $('#kit-form');
  const liveEmail = $('#live-email');
  const liveMsg = $('#live-email-msg');
  const liveStatus = $('#live-status');

  /** Читає поле, перевіряє чистою функцією та показує результат у DOM. */
  const validateEmailField = () => {
    const { valid, message } = validateEmail(liveEmail.value);
    liveEmail.setAttribute('aria-invalid', String(!valid));
    liveMsg.textContent = message;
    liveMsg.classList.toggle('is-hidden', valid);
    return valid;
  };

  liveEmail.addEventListener('blur', validateEmailField);
  liveEmail.addEventListener('input', () => {
    liveStatus.classList.add('is-hidden');
    if (liveEmail.getAttribute('aria-invalid') === 'true') validateEmailField();
  });

  kitForm.addEventListener('submit', (event) => {
    event.preventDefault();
    liveStatus.classList.toggle('is-hidden', !validateEmailField());
  });

  /* ===================== Старт ===================== */

  renderList();
  simulateLoad();
})();
