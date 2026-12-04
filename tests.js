/* ==========================================================================
   tests.js — модульні перевірки (Unit Assertions) на нативному console.assert().
   Підключається в <head> після основного скрипта з атрибутом defer.

   Тестуються лише чисті функції з window.CatalogLogic:
   вони не читають DOM, не пишуть у localStorage і не змінюють вигляд сторінки.
   Якщо перевірка не пройдена, у Console з'явиться «Assertion failed: …»,
   а робота скрипта не зупиниться.
   ========================================================================== */

function runUnitTests() {
  'use strict';

  const logic = window.CatalogLogic;
  if (!logic) {
    console.error('tests.js: window.CatalogLogic не знайдено — основний скрипт не завантажився.');
    return;
  }
  const { isValidState, validateEmail, filterCourses, MAX_EMAIL_LENGTH } = logic;

  let total = 0;
  let failed = 0;
  const check = (condition, message) => {
    total += 1;
    if (!condition) failed += 1;
    console.assert(condition, message);
  };

  /* ---------- validateEmail ---------- */

  check(validateEmail('name@example.com').valid === true,
    'validateEmail: коректна адреса має бути валідною');
  check(validateEmail('  name@example.com  ').valid === true,
    'validateEmail: пробіли навколо адреси мають обрізатися');
  check(validateEmail('').valid === false,
    'validateEmail: порожній рядок має бути невалідним');
  check(validateEmail('     ').valid === false,
    'validateEmail: рядок лише з пробілів має бути невалідним');
  check(validateEmail('name.example.com').valid === false,
    'validateEmail: адреса без @ має бути невалідною');
  check(validateEmail('name@example').valid === false,
    'validateEmail: адреса без домену верхнього рівня має бути невалідною');
  check(validateEmail('<img src=x onerror=alert(1)>').valid === false,
    'validateEmail: HTML-рядок не є адресою');

  // Граничні та некоректні типи даних
  const atLimit = 'a'.repeat(MAX_EMAIL_LENGTH - '@example.com'.length) + '@example.com';
  check(atLimit.length === MAX_EMAIL_LENGTH && validateEmail(atLimit).valid === true,
    'validateEmail: адреса рівно максимальної довжини має бути валідною');
  check(validateEmail(atLimit + 'a').valid === false,
    'validateEmail: адреса довша за максимум має бути невалідною');
  check(validateEmail(null).valid === false && validateEmail(undefined).valid === false,
    'validateEmail: null та undefined мають бути невалідними');
  check(validateEmail(42).valid === false,
    'validateEmail: число замість рядка має бути невалідним');

  // Повідомлення для користувача
  check(validateEmail('').message !== '' && validateEmail('name@example.com').message === '',
    'validateEmail: повідомлення про помилку є лише для невалідних значень');

  /* ---------- filterCourses ---------- */

  const sample = [
    { id: 1, category: 'Frontend', title: 'JavaScript для початківців' },
    { id: 2, category: 'Дизайн', title: 'Основи UI/UX дизайну' },
    { id: 3, category: 'Frontend', title: 'Адаптивна верстка на CSS' }
  ];

  check(filterCourses(sample, '').length === 3,
    'filterCourses: порожній запит повертає всі елементи');
  check(filterCourses(sample, '    ').length === 3,
    'filterCourses: запит лише з пробілів повертає всі елементи');
  check(filterCourses(sample, 'javascript').length === 1,
    'filterCourses: пошук за назвою не залежить від регістру');
  check(filterCourses(sample, 'FRONTEND').length === 2,
    'filterCourses: пошук за категорією повертає всі курси категорії');
  check(filterCourses(sample, 'немає такого').length === 0,
    'filterCourses: якщо збігів немає — порожній масив');
  check(filterCourses(sample, '<h1>Test</h1>').length === 0,
    'filterCourses: HTML у запиті сприймається як звичайний текст');
  check(filterCourses(sample, 'Ш'.repeat(260)).length === 0,
    'filterCourses: наддовгий запит не ламає фільтр');
  check(filterCourses(null, 'a').length === 0 && filterCourses(undefined, '').length === 0,
    'filterCourses: не масив замість списку → порожній масив');
  check(filterCourses(sample, undefined).length === 3 && filterCourses(sample, null).length === 3,
    'filterCourses: undefined/null замість запиту трактуються як порожній запит');

  const copy = filterCourses(sample, '');
  check(copy !== sample && copy.length === sample.length && sample.length === 3,
    'filterCourses: повертає копію, початковий масив не змінюється');

  /* ---------- isValidState ---------- */

  ['loading', 'content', 'empty', 'error'].forEach((name) => {
    check(isValidState(name) === true, `isValidState: «${name}» має бути валідним станом`);
  });
  check(isValidState('') === false && isValidState('   ') === false,
    'isValidState: порожній рядок і пробіли — не стан');
  check(isValidState('LOADING') === false,
    'isValidState: перевірка чутлива до регістру');
  check(isValidState('toString') === false && isValidState('constructor') === false,
    'isValidState: службові назви об’єктів — не стани');
  check(isValidState(null) === false && isValidState(undefined) === false && isValidState(0) === false,
    'isValidState: null, undefined і число — не стани');

  console.info(`Unit tests: виконано ${total} перевірок, не пройдено ${failed}.`);
}

runUnitTests();
