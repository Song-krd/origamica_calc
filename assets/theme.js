/* Тема (светлая/тёмная) и акцентный цвет интерфейса.
   Читает data-theme и data-accent у <html>, ставит класс .dark (его использует Tailwind)
   и переменные --accent*. Подключается в <head> без defer, чтобы страница сразу
   рисовалась в нужной теме. Следит за изменением этих атрибутов (например, после
   сохранения «Оформления»). */
(() => {
  'use strict';

  const palettes = {
    blue:    {base:'#2563eb', hover:'#1d4ed8', soft:'#eff6ff', softDark:'#172554', ring:'#bfdbfe', ringDark:'#1e40af', text:'#1d4ed8', textDark:'#93c5fd'},
    emerald: {base:'#059669', hover:'#047857', soft:'#ecfdf5', softDark:'#022c22', ring:'#a7f3d0', ringDark:'#065f46', text:'#047857', textDark:'#6ee7b7'},
    violet:  {base:'#7c3aed', hover:'#6d28d9', soft:'#f5f3ff', softDark:'#2e1065', ring:'#ddd6fe', ringDark:'#5b21b6', text:'#6d28d9', textDark:'#c4b5fd'},
    orange:  {base:'#ea580c', hover:'#c2410c', soft:'#fff7ed', softDark:'#431407', ring:'#fed7aa', ringDark:'#9a3412', text:'#c2410c', textDark:'#fdba74'},
    red:     {base:'#dc2626', hover:'#b91c1c', soft:'#fef2f2', softDark:'#450a0a', ring:'#fecaca', ringDark:'#991b1b', text:'#b91c1c', textDark:'#fca5a5'}
  };

  const apply = () => {
    const html = document.documentElement;
    const requested = html.dataset.theme || 'light';
    const dark = requested === 'dark' || (requested === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    html.classList.toggle('dark', dark);
    html.style.colorScheme = dark ? 'dark' : 'light';
    const p = palettes[html.dataset.accent || 'blue'] || palettes.blue;
    html.style.setProperty('--accent', p.base);
    html.style.setProperty('--accent-hover', p.hover);
    html.style.setProperty('--accent-soft', dark ? p.softDark : p.soft);
    html.style.setProperty('--accent-ring', dark ? p.ringDark : p.ring);
    html.style.setProperty('--accent-text', dark ? p.textDark : p.text);
  };

  apply();
  new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
  window.CalculatorV2Theme = { apply };
})();
