(() => {
  'use strict';

  // Read user-facing choices only. Prices and submit/copy behavior belong to
  // the existing modules-workspace adapter and the server calculation engine.
  const clean = text => String(text || '').replace(/\s+/g, ' ').trim();
  const selectedText = select => clean(select?.selectedOptions?.[0]?.textContent);
  const visible = node => !!node && !node.closest('[hidden], .hidden');

  const serviceChoices = container => {
    if (!container) return [];
    return Array.from(container.querySelectorAll('input[type="checkbox"]'))
      .filter(input => input.checked && !input.disabled && visible(input))
      .map(input => {
        const row = input.closest('.option-row');
        const label = input.labels?.[0] || input.closest('label');
        // Do not read the whole row: it may contain internal price metadata.
        const name = clean(label?.textContent || input.getAttribute('aria-label'));
        if (!name) return '';
        const count = row?.querySelector('input[type="number"]');
        const quantity = count && !count.disabled && visible(count) ? clean(count.value) : '';
        return quantity ? `${name} · количество: ${quantity}` : name;
      }).filter(Boolean);
  };

  const start = () => {
    const get = id => document.getElementById(id);
    const form = get('sheetCalculatorForm');
    const output = get('sheetOrderSelection');
    const view = get('view-sheet');
    const bar = get('sheetSummaryBar');
    if (!form || !output || !view || !bar) return;
    let signature = '';
    let queued = false;
    const make = (tag, text, className) => {
      const node = document.createElement(tag);
      if (text) node.textContent = text;
      if (className) node.className = className;
      return node;
    };
    const sync = () => {
      queued = false;
      const custom = get('sheetCustomSize');
      const width = clean(get('sheetWidth')?.value);
      const height = clean(get('sheetHeight')?.value);
      // Ignore the hidden view itself while preparing the initial summary.
      const customShown = custom && !custom.hidden && !custom.classList.contains('hidden');
      const format = selectedText(get('sheetFormat'));
      const rows = [
        ['Формат', customShown && width && height ? `${format || 'Свой размер'} · ${width} × ${height} мм` : format || 'Не выбран'],
        ['Тираж', clean(get('sheetQuantity')?.value) ? `${clean(get('sheetQuantity').value)} шт.` : 'Не указан'],
        ['Бумага', selectedText(get('sheetPaperType')) || 'Не выбрана'],
        ['Печать', selectedText(get('sheetPrintType')) || 'Не выбрана'],
        ['Ламинация', selectedText(get('sheetLamination')) || 'Без ламинации'],
      ];
      const finishing = serviceChoices(get('sheetServices'));
      const groups = [ ['Постпечатная обработка', finishing], ['Доп. услуги', serviceChoices(get('sheetLogistics'))] ];
      const next = JSON.stringify([rows, groups]);
      if (signature !== next) {
        signature = next;
        const fragment = document.createDocumentFragment();
        const dl = make('dl');
        rows.forEach(([label, value]) => {
          const line = make('div', '', 'sheet-order-line');
          line.append(make('dt', label), make('dd', value));
          dl.append(line);
        });
        fragment.append(dl);
        groups.filter(([, items]) => items.length).forEach(([title, items]) => {
          const group = make('section', '', 'sheet-order-group');
          const list = make('ul');
          items.forEach(item => list.append(make('li', item)));
          group.append(make('h3', title), list);
          fragment.append(group);
        });
        output.replaceChildren(fragment);
      }
      view.classList.toggle('sheet-actions-ready', !bar.hidden);
      const barHeight = bar.getBoundingClientRect().height;
      if (barHeight > 0) view.style.setProperty('--sheet-footer-height', `${Math.ceil(barHeight)}px`);
    };
    const schedule = () => {
      if (!queued) { queued = true; requestAnimationFrame(sync); }
    };
    ['input', 'change', 'reset'].forEach(type => form.addEventListener(type, schedule));
    // Config-driven options/labels can arrive after DOMContentLoaded.
    new MutationObserver(schedule).observe(form, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['class', 'hidden', 'disabled', 'selected', 'checked', 'value'],
    });
    new MutationObserver(schedule).observe(bar, { attributes: true, childList: true, subtree: true, characterData: true, attributeFilter: ['hidden', 'disabled'] });
    // Module switching changes visibility without changing any form value.
    let wasHidden = view.hidden || view.classList.contains('hidden');
    new MutationObserver(() => {
      const isHidden = view.hidden || view.classList.contains('hidden');
      if (wasHidden !== isHidden) { wasHidden = isHidden; schedule(); }
    }).observe(view, { attributes: true, attributeFilter: ['class', 'hidden'] });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(schedule).observe(bar);
    window.addEventListener('resize', schedule);
    sync();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
