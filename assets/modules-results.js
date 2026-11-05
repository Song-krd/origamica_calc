(() => {
  'use strict';

  // Presentation only: retain the original result rows, amounts, form controls
  // and copy buttons. No money is parsed or recomputed in this module.
  const clean = text => String(text || '').replace(/\s+/g, ' ').trim();
  const rowParts = row => {
    const label = [...row.children].find(el => el.tagName === 'DIV');
    const title = label && [...label.children].find(el => el.tagName === 'STRONG');
    return { label, title, text: clean(title?.textContent) };
  };
  const category = text => {
    if (/^Наценка(?:\s|[·•:—-]|$)/iu.test(text)) return 'markup';
    if (/^Итого\s+себестоимость/iu.test(text)) return 'total';
    // Assembly can be a real production cost (e.g. brochures). Only explicit
    // "Наценка" rows move to sales; a percentage alone is not a markup signal.
    if (/^(?:Сборка|Скоба|Пружин|Скреплен|Брошюров|Перепл)/iu.test(text)) return 'binding';
    if (/^(?:Доп\.? услуги|Дополнительные услуги|Логистика|Доставка|Дизайн|Макет)/iu.test(text)) return 'services';
    if (/^(?:Постпечат|Постобработ|Ламинац|Резка|Бигов|Отверсти|Перфорац|Нумерац|Клеев|Скруглен|Люверс|Проклейк|Склейк|Лак|Фольг|Контурн|Плоттер)/iu.test(text)) return 'postpress';
    if (/^(?:Печатная часть|Бумага|Материал|Печать|Блок|Обложка|Подложка|Расход материала)/iu.test(text)) return 'print';
    return 'other';
  };

  const mount = moduleKey => {
    const result = document.getElementById(moduleKey + 'Result');
    if (!result) return;
    let selected = 'cost';
    let serial = 0;
    let scheduled = false;
    const layouts = new WeakMap();
    const expanded = new Map();
    const make = (tag, className, text) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const disclosure = (className, title, key, defaultOpen) => {
      const el = make('details', className);
      el.open = expanded.has(key) ? expanded.get(key) : defaultOpen;
      el.appendChild(make('summary', '', title));
      el.addEventListener('toggle', () => expanded.set(key, el.open));
      return el;
    };

    const describe = row => {
      const { label, text } = rowParts(row);
      if (!label || label.querySelector('.calc-row-details')) return;
      const notes = [...label.children].filter(el => el.tagName === 'SPAN' || el.tagName === 'SMALL');
      if (!notes.length) return;
      const details = disclosure('calc-row-details', 'Подробнее', `row:${text}`, false);
      const body = make('div', 'calc-row-description');
      // Move, never clone: any listeners or metadata on the source nodes survive.
      for (const note of notes) body.appendChild(note);
      details.appendChild(body);
      label.appendChild(details);
    };

    const groupCosts = (cost, sales) => {
      if (cost.querySelector('.calc-cost-groups')) return;
      const rows = [...cost.querySelectorAll('.detail-row')];
      if (!rows.length) return;
      const host = rows[0].parentElement;
      // Unknown markup stays untouched. In particular, do not put details into
      // a table/tbody or split nested independent lists across containers.
      if (!['DIV', 'SECTION'].includes(host.tagName) || rows.some(row => row.parentElement !== host)) return;
      const buckets = new Map(['print', 'binding', 'postpress', 'services', 'other', 'markup', 'total'].map(key => [key, []]));
      for (const row of rows) buckets.get(category(rowParts(row).text)).push(row);
      const groups = make('div', 'calc-cost-groups');
      host.insertBefore(groups, rows[0]);
      const names = { print:'Материалы и печать', binding:'Сборка и скрепление', postpress:'Постпечатная обработка', services:'Доп. услуги', other:'Прочие расходы' };
      for (const key of ['print', 'binding', 'postpress', 'services', 'other']) {
        if (!buckets.get(key).length) continue;
        if (true) {
          // Compact cost table for all modules. Transfer server-provided text and
          // amounts verbatim: no monetary calculations or parsing.
          const group = make('section', 'calc-cost-group sheet-cost-table-group');
          group.appendChild(make('h4', 'sheet-cost-table-title', names[key]));
          const scroll = make('div', 'sheet-cost-table-scroll');
          const table = make('table', 'sheet-cost-table');
          const head = make('thead');
          const heading = make('tr');
          for (const title of ['Операция', 'Расчёт / тариф', 'Сумма']) {
            const th = make('th', '', title);
            th.scope = 'col';
            heading.appendChild(th);
          }
          head.appendChild(heading);
          table.appendChild(head);
          const body = make('tbody');
          for (const row of buckets.get(key)) {
            const { label, title } = rowParts(row);
            const amount = [...row.children].find(el => el.tagName === 'B');
            const tr = make('tr');
            const nameCell = make('th', '', clean(title?.textContent));
            nameCell.scope = 'row';
            const tariffCell = make('td', 'sheet-cost-table-tariff');
            const notes = label ? [...label.children].filter(el => ['SPAN', 'SMALL'].includes(el.tagName)) : [];
            tariffCell.textContent = notes.map(el => clean(el.textContent)).filter(Boolean).join(' · ') || '—';
            const amountCell = make('td', 'sheet-cost-table-amount', clean(amount?.textContent));
            tr.append(nameCell, tariffCell, amountCell);
            body.appendChild(tr);
            row.remove();
          }
          table.appendChild(body);
          scroll.appendChild(table);
          group.appendChild(scroll);
          groups.appendChild(group);
        } else {
          const group = disclosure('calc-cost-group', names[key], `group:${key}`, true);
          const body = make('div', 'calc-cost-group-rows');
          for (const row of buckets.get(key)) {
            describe(row);
            body.appendChild(row);
          }
          group.appendChild(body);
          groups.appendChild(group);
        }
      }
      for (const row of buckets.get('total')) {
        row.classList.add('calc-cost-total');
        groups.appendChild(row);
      }
      // Keep every original markup row, separately from real costs. The sales
      // summary remains authoritative; this disclosure explains its components.
      const markups = buckets.get('markup');
      if (markups.length) {
        const old = sales.querySelector('.calc-markup-details');
        if (old) old.remove();
        const details = disclosure('calc-markup-details', 'Расшифровка наценок и сборки', 'group:markup', false);
        const body = make('div', 'calc-markup-rows');
        for (const row of markups) body.appendChild(row);
        details.appendChild(body);
        sales.appendChild(details);
      }
    };

    const tabsFor = (columns, cost, sales) => {
      let state = layouts.get(columns);
      if (state && state.nav.isConnected && state.cost === cost && state.sales === sales) return state;
      if (state?.nav.isConnected) state.nav.remove();
      const prefix = `calc-result-${moduleKey}-${++serial}`;
      const nav = make('div', 'calc-result-tabs');
      nav.setAttribute('role', 'tablist');
      nav.setAttribute('aria-label', 'Детализация расчёта');
      const panels = [cost, sales];
      const keys = ['cost', 'sales'];
      const names = ['Себестоимость', 'Продажа и прибыль'];
      const buttons = panels.map((panel, index) => {
        const button = make('button', 'calc-result-tab', names[index]);
        button.type = 'button';
        button.id = `${prefix}-tab-${keys[index]}`;
        if (!panel.id) panel.id = `${prefix}-panel-${keys[index]}`;
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', panel.id);
        panel.classList.add('calc-result-panel');
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', button.id);
        panel.tabIndex = 0;
        nav.appendChild(button);
        return button;
      });
      const activate = (key, focus = false) => {
        selected = key;
        buttons.forEach((button, index) => {
          const active = keys[index] === key;
          button.setAttribute('aria-selected', String(active));
          button.tabIndex = active ? 0 : -1;
          panels[index].hidden = !active;
          if (active && focus) button.focus();
        });
      };
      buttons.forEach((button, index) => button.addEventListener('click', () => activate(keys[index])));
      nav.addEventListener('keydown', event => {
        const current = buttons.indexOf(event.target);
        if (current < 0) return;
        let next;
        if (event.key === 'ArrowRight') next = (current + 1) % buttons.length;
        else if (event.key === 'ArrowLeft') next = (current + buttons.length - 1) % buttons.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = buttons.length - 1;
        else return;
        event.preventDefault();
        activate(keys[next], true);
      });
      columns.parentElement.insertBefore(nav, columns);
      columns.classList.add('calc-result-columns');
      activate(selected);
      state = { nav, cost, sales };
      layouts.set(columns, state);
      return state;
    };

    const enhance = () => {
      const columns = result.querySelector('.admin-columns');
      if (!columns) return; // Manager quotes keep their existing presentation.
      const card = columns.closest('.admin-result-card');
      if (!card) return;
      const panels = [...columns.children];
      if (panels.length !== 2) return;
      const [cost, sales] = panels;
      const costHeading = cost.querySelector('.admin-column-heading');
      const salesHeading = sales.querySelector('.admin-column-heading');
      if (!costHeading || !salesHeading || !/себестоимость|расходы/iu.test(costHeading.textContent) ||
          !/продажа|прибыль|наценки/iu.test(salesHeading.textContent)) return;
      if (moduleKey === 'sheet') {
        // Sheet uses a permanent two-column layout, not duplicate tabs.
        // Keep the existing server-rendered amounts, markup controls and inputs.
        columns.classList.add('calc-result-columns', 'sheet-financial-layout');
        cost.classList.add('sheet-financial-cost');
        sales.classList.add('sheet-financial-sidebar');
        cost.hidden = false;
        sales.hidden = false;
        const head = card.querySelector(':scope > .result-head');
        const stats = card.querySelector(':scope > .result-stats');
        if (head) sales.insertBefore(head, sales.firstChild);
        if (stats) {
          const heading = sales.querySelector(':scope > h3');
          if (heading) heading.remove();
          const reference = sales.querySelector(':scope > .detail-table');
          sales.insertBefore(stats, reference || null);
        }
        // The main "Ваш расчёт" panel already contains the selling price and copy actions.
        // Keep the three KPIs here; expose only extra financial breakdown below them.
        if (head) head.remove();
        sales.querySelectorAll('.admin-column-heading, .copy-template-control, #sheetCopyBtn').forEach(el => el.remove());
        // Tax is shown in the breakdown below, not twice in the KPI subtitle.
        const profitNote = stats?.querySelector(':scope > div:nth-child(3) > small');
        if (profitNote) profitNote.remove();
        sales.querySelectorAll('.detail-row').forEach(row => {
          if (/^(?:Цена реализации|Налог\s+\d+(?:[.,]\d+)?%|Цена до округления)$/iu.test(rowParts(row).text)) row.remove();
        });
      } else {
        // 2.5.26: display cost and sales side by side without tabs.
        columns.classList.add('calc-result-columns', 'unified-financial-columns');
        cost.classList.add('calc-result-panel');
        sales.classList.add('calc-result-panel');
        cost.hidden = false;
        sales.hidden = false;
      }
      groupCosts(cost, sales);
      for (const row of sales.querySelectorAll('.detail-row')) {
        if (/^Цена реализации$/iu.test(rowParts(row).text)) row.classList.add('calc-sale-total');
      }
      for (const control of card.querySelectorAll('.markup-control')) {
        if (!sales.contains(control)) sales.appendChild(control);
      }
    };

    const options = { subtree: true, childList: true };
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(run);
    });
    const run = () => {
      scheduled = false;
      observer.disconnect();
      try { enhance(); }
      finally { observer.observe(result, options); }
    };
    run();
  };

  const start = () => ['sheet', 'notepad', 'brochure', 'film', 'banner', 'other', 'stickers'].forEach(mount);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
