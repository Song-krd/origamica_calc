<?php
declare(strict_types=1);

/*
 * Оформление интерфейса (кроме разделов администрирования): какие утилиты Tailwind получает
 * каждый элемент. Из этого списка tools/build-ui-css.php собирает assets/ui.css — так же, как
 * @apply в Tailwind, но без сборщика Node: объявления берутся из уже собранного assets/tailwind.css.
 *
 * Раньше то же самое делал во время работы assets/ui-tailwind.js, навешивая классы на каждый
 * элемент. Ключ — CSS-селектор, значение — утилиты через пробел. Порядок записей не важен:
 * при совпадении свойств побеждает утилита, которая стоит позже в tailwind.css (как и раньше).
 * Внутри .admin-view эти правила не действуют — админку оформляет assets/admin.css.
 */

return [
    // ───────── Элементы по тегу ─────────
    ['button', 'cursor-pointer font-semibold disabled:cursor-not-allowed disabled:opacity-50'],
    ['input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="range"]):not([type="color"]):not(.code-editor), select:not(.code-editor)', 'block w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-ring)] dark:border-slate-600 dark:bg-slate-700 dark:text-white dark:placeholder:text-slate-400'],
    ['textarea:not(.copy-template-textarea):not(.code-editor)', 'block min-h-28 w-full resize-y rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-ring)] dark:border-slate-600 dark:bg-slate-700 dark:text-white dark:placeholder:text-slate-400'],
    ['input[type="checkbox"]', 'size-4 shrink-0 rounded border border-slate-300 bg-slate-100 accent-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-ring)] dark:border-slate-600 dark:bg-slate-700'],
    ['input[type="radio"]', 'size-4 shrink-0 border border-slate-300 bg-slate-100 accent-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-ring)] dark:border-slate-600 dark:bg-slate-700'],
    ['input[type="file"]:not(.file-button *)', 'block w-full cursor-pointer rounded-lg border border-slate-300 bg-slate-50 text-sm text-slate-900 file:mr-4 file:border-0 file:border-r file:border-slate-300 file:bg-slate-100 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:file:border-slate-600 dark:file:bg-slate-800 dark:file:text-slate-200'],
    ['label:is(.check-label, .count-label, .remember-login-row, .system-toggle-row, .copy-template-check-row, .config-bool, .config-clean-switch, .banner-prokleyka-side, .brochure-logistic-check, .brochure-service-check, .calendar-logistic-check, .notepad-service-check, .sheet-logistic-check, .sheet-service-check, .config-choice)', 'flex-row'],
    ['label:not(:is(.check-label, .count-label, .remember-login-row, .system-toggle-row, .copy-template-check-row, .config-bool, .config-clean-switch, .banner-prokleyka-side, .brochure-logistic-check, .brochure-service-check, .calendar-logistic-check, .notepad-service-check, .sheet-logistic-check, .sheet-service-check, .config-choice))', 'flex flex-col gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200'],
    ['h1', 'text-3xl font-bold tracking-tight text-slate-950 dark:text-white'],
    ['h2', 'text-lg font-bold text-slate-950 dark:text-white'],
    ['h3', 'font-bold text-slate-950 dark:text-white'],
    ['table', 'w-full border-collapse text-left text-sm'],
    ['th', 'border-b border-slate-200 bg-slate-50 px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700 dark:border-slate-700 dark:bg-slate-700 dark:text-slate-300'],
    ['td', 'border-b border-slate-200 px-6 py-4 align-middle text-sm text-slate-700 dark:border-slate-700 dark:text-slate-200'],

    // ───────── Кнопки и состояния ─────────
    ['.btn', 'inline-flex items-center justify-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-medium text-center transition focus:outline-none focus:ring-4 focus:ring-[var(--accent-ring)]'],
    ['.primary', 'border-transparent bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'],
    ['.secondary', 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700'],
    ['.danger:not(.config-icon-btn)', 'border-transparent bg-rose-700 text-white hover:bg-rose-800 focus:ring-rose-300 dark:bg-rose-600 dark:hover:bg-rose-700 dark:focus:ring-rose-900'],
    ['.small', 'px-3 py-2 text-xs'],
    ['.wide', 'w-full'],
    ['.status', 'inline-flex rounded-full px-2.5 py-1 text-xs font-bold'],
    ['.published', 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'],
    ['.draft', 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'],
    ['.archived', 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'],
    ['.saved', 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'],
    ['.notice', 'rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300'],
    ['.info', 'rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent-text)]'],

    // ───────── Компоненты ─────────
    ['.muted', 'text-slate-500 dark:text-slate-400'],
    ['.card', 'rounded-lg border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800'],
    ['.toolbar', 'mb-4 flex flex-wrap items-end gap-3'],
    ['.stack-form', 'flex flex-col gap-5'],
    ['.result-empty', 'flex min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'],
    ['.admin-result-card', 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900'],
    ['.modal', 'fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm'],
    ['.modal-card', 'relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900'],
    ['.modal-close', 'absolute right-3 top-2 rounded-lg p-2 text-2xl leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white'],
    ['.remember-login-row', 'flex flex-row items-start gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700'],
    ['.alert', 'relative mb-4 rounded-xl border px-4 py-3 text-sm font-semibold'],
    ['.alert-error', 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200'],
    ['.flash-message', 'relative mb-4 rounded-xl border px-4 py-3 text-sm font-semibold shadow-sm'],
    ['.flash-close', 'absolute right-3 top-2 rounded-md p-1 text-current opacity-60 hover:opacity-100'],
    ['.table-wrap', 'overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800'],
    ['.access-gate-shell', 'grid min-h-screen place-items-center bg-slate-50 p-6 dark:bg-slate-950'],
    ['.access-gate-card', 'w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl dark:border-slate-800 dark:bg-slate-900'],
    ['.access-gate-brand', 'mb-6 border-b border-slate-200 pb-5 dark:border-slate-800'],
    ['.hint', 'text-xs leading-5 text-slate-500 dark:text-slate-400'],
    ['.installer-body', 'min-h-screen bg-slate-50 p-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100'],
    ['.installer-shell', 'mx-auto max-w-4xl'],
    ['.installer-card', 'rounded-2xl border border-slate-200 bg-white p-7 shadow-xl dark:border-slate-800 dark:bg-slate-900'],
    ['.brand-line', 'flex items-start justify-between gap-5 max-md:flex-col'],
    ['.version-pill', 'inline-flex rounded-full bg-[var(--accent-soft)] px-3 py-2 text-xs font-bold text-[var(--accent-text)]'],
    ['.requirements-grid', 'grid grid-cols-3 gap-3 max-md:grid-cols-1'],
    ['.requirement', 'flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-800'],
    ['.install-form', 'mt-6'],
    ['.ok', 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'],
    ['.bad', 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200'],
    ['.alert-success', 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'],

    // ───────── Вложенные элементы ─────────
    ['.file-button input[type="file"]', 'absolute inset-0 h-full w-full cursor-pointer opacity-0'],
    ['.stack-form > .form-grid', 'w-full'],
    ['.form-grid > label, .stack-form > label:not(.system-toggle-row):not(.remember-login-row)', 'min-w-0'],
    ['.system-toggle-row > span, .remember-login-row > span', 'flex min-w-0 flex-col gap-0.5'],
    ['.system-toggle-row small, .remember-login-row small', 'text-xs font-normal leading-5 text-slate-500 dark:text-slate-400'],
    ['.system-toggle-row strong, .remember-login-row strong', 'text-sm font-bold text-slate-800 dark:text-slate-100'],
];
