(() => {
  'use strict';
  // Pure DOM reflow: never alter calculation parameters, pricing or permissions.
  const modules = ['notepad','brochure','calendar','film','banner','other','stickers'];
  function start() {
    for (const key of modules) {
      const view = document.getElementById(`view-${key}`);
      const layout = view?.querySelector(':scope > .calculator-layout');
      const form = layout?.querySelector(':scope > .calculator-form-card');
      const result = document.getElementById(`${key}Result`);
      const bar = document.getElementById(`${key}SummaryBar`);
      if (!view || !layout || !form || !result || !bar) continue;
      // Keep the stable result element and summary control IDs. Existing
      // MutationObservers and event listeners remain attached after relocation.
      view.classList.add('v2-shared-layout');
      layout.classList.add('v2-shared-main');
      const aside = document.createElement('div');
      aside.className = 'v2-shared-aside';
      aside.appendChild(bar);
      layout.appendChild(aside);
      // Calendars keep their summary outside the form grid. Relocate the existing
      // nodes, preserving their event listeners and element identities.
      layout.after(result);
      bar.classList.add('v2-shared-summary');
      const heading = document.createElement('h2');
      heading.className = 'v2-shared-heading';
      heading.textContent = 'Ваш расчёт';
      aside.prepend(heading);
      const label = bar.querySelector('.calc-summary-label, .calendar-summary-label');
      if (label) label.textContent = 'Стоимость для клиента';
      const selection = document.createElement('details');
      selection.className = 'v2-product-selection';
      selection.open = true;
      const summary = document.createElement('summary');
      summary.textContent = 'Параметры изделия';
      const rows = document.createElement('dl');
      selection.append(summary, rows);
      aside.insertBefore(selection, bar);
      const getFields = () => {
        const items = [];
        const inputs = form.querySelectorAll('input,select');
        for (const input of inputs) {
          if (input.disabled || input.type === 'hidden' || input.type === 'submit' || input.type === 'button') continue;
          if (input.closest('[hidden],.hidden') || input.offsetParent === null) continue;
          if ((input.type === 'checkbox' || input.type === 'radio') && !input.checked) continue;
          const label = input.closest('label') || (input.id && form.querySelector(`label[for="${CSS.escape(input.id)}"]`));
          let name = (label?.childNodes?.[0]?.textContent || label?.textContent || input.getAttribute('aria-label') || '').replace(/\s+/g,' ').trim();
          if (!name || name.length > 75) continue;
          let value = input.tagName === 'SELECT' ? input.selectedOptions[0]?.textContent : input.type === 'checkbox' ? 'Да' : input.value;
          value = String(value || '').replace(/\s+/g,' ').trim();
          if (!value || name === value) { if (!value) continue; }
          if (input.type === 'checkbox') { items.push([name, 'Выбрано']); continue; }
          if (input.type === 'range') continue;
          items.push([name, value]);
        }
        return items.slice(0,22);
      };
      const updateFields = () => {
        const fragment = document.createDocumentFragment();
        for (const [name,value] of getFields()) {
          const row = document.createElement('div');
          const dt = document.createElement('dt'); dt.textContent = name;
          const dd = document.createElement('dd'); dd.textContent = value;
          row.append(dt,dd); fragment.append(row);
        }
        rows.replaceChildren(fragment);
      };
      form.addEventListener('input', updateFields);
      form.addEventListener('change', updateFields);
      // Configuration renders options asynchronously, so refresh on DOM changes.
      let queued = false;
      new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; updateFields(); });
      }).observe(form, {childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled','class']});
      updateFields();
      new MutationObserver(updateFields).observe(view, {attributes:true,attributeFilter:['class','hidden']});
      const details = document.getElementById(`${key}SummaryDetails`);
      if (details) { details.hidden = true; details.setAttribute('aria-hidden', 'true'); }
      // Provide the administrator's existing purchase-copy action in the
      // sidebar, without duplicating or reimplementing its copy handler.
      const actions = bar.querySelector('.calc-summary-actions, .calendar-summary-actions');
      if (actions) {
        const purchase = document.createElement('button');
        purchase.type = 'button';
        purchase.className = 'btn secondary v2-purchase-copy';
        purchase.textContent = 'Скопировать закупку';
        purchase.hidden = true;
        actions.appendChild(purchase);
        const updatePurchase = () => {
          purchase.hidden = !result.querySelector('.admin-result-card');
          purchase.disabled = !window.CalculatorQuote.canCopy(key, 'supplier');
        };
        purchase.addEventListener('click', () => window.CalculatorQuote.copy(key, 'supplier'));
        const observer = new MutationObserver(updatePurchase);
        observer.observe(result, {childList:true,subtree:true});
        new MutationObserver(updatePurchase).observe(bar,{attributes:true,attributeFilter:['data-stale']});
        updatePurchase();
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
