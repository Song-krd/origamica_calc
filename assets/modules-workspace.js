(() => {
  'use strict';

  // Presentation adapter: reuse the existing submit and copy handlers. Never
  // recalculate money, change selected options, or expose purchasing totals.
  const moneyText = text => {
    const match = String(text || '').match(/[-−]?\d[\d\s\u00a0\u202f]*(?:[,.]\d+)?\s*(?:₽|руб\.?)/i);
    return match ? match[0].replace(/\s+/g, ' ').trim() : '';
  };

  const readResult = result => {
    const priceNode = result.querySelector('.quote-price, .result-final');
    if (!priceNode) return null;
    const total = moneyText(priceNode.textContent);
    if (!total) return null;
    const card = priceNode.closest('.quote-card, .admin-result-card') || result;
    // Preserve the displayed unit: wide-format quotes may use m² rather than
    // pieces. Do not derive or recalculate a unit price from quantity/area.
    const adminUnit = card.querySelector('.result-final > small');
    const managerUnit = card.querySelector('.quote-unit > strong');
    let unit = '';
    if (adminUnit && moneyText(adminUnit.textContent)) {
      unit = adminUnit.textContent.replace(/\s+/g, ' ').trim();
    } else if (managerUnit) {
      const amount = moneyText(managerUnit.textContent);
      const label = card.querySelector('.quote-unit > span')?.textContent || '';
      const measure = label.match(/(?:за|\/)\s*(м[²2]|шт\.?|лист(?:\.|а)?|экз\.?)/iu);
      if (amount) unit = measure ? `${amount} / ${measure[1]}` : `За единицу: ${amount}`;
    }
    return { priceNode, card, total, unit };
  };

  const mount = prefix => {
    const form = document.getElementById(prefix + 'CalculatorForm');
    const result = document.getElementById(prefix + 'Result');
    const primary = document.getElementById(prefix + 'CalculateBtn');
    const bar = document.getElementById(prefix + 'SummaryBar');
    if (!form || !result || !primary || !bar) return;

    const total = document.getElementById(prefix + 'SummaryTotal');
    const unit = document.getElementById(prefix + 'SummaryUnit');
    const status = document.getElementById(prefix + 'SummaryStatus');
    const calculate = document.getElementById(prefix + 'SummaryCalculate');
    const copy = document.getElementById(prefix + 'SummaryCopy');
    const details = document.getElementById(prefix + 'SummaryDetails');

    let scheduled = false;


    const setText = (node, value) => { if (node.textContent !== value) node.textContent = value; };
    const sync = () => {
      scheduled = false;
      const quote = readResult(result);
      const stale = !!quote && !window.CalculatorQuote.current(prefix);
      bar.dataset.stale = String(stale);
      setText(total, quote?.total || '—');
      setText(unit, quote?.unit || '');
      setText(status, !quote ? 'Заполните параметры и рассчитайте стоимость' : stale
        ? 'Параметры изменены — пересчитайте стоимость'
        : 'Расчёт актуален');
      copy.disabled = !window.CalculatorQuote.canCopy(prefix, 'client') || primary.disabled;
      calculate.disabled = primary.disabled;
      details.hidden = !quote;
    };
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(sync);
    };

    form.addEventListener('input', () => schedule());
    form.addEventListener('change', () => schedule());
    form.addEventListener('reset', () => schedule());
    calculate.addEventListener('click', () => {
      if (!primary.disabled) primary.click();
    });
    copy.addEventListener('click', () => {
      // Recheck at click time, including edits made before the next animation frame.
      sync();
      if (!copy.disabled) window.CalculatorQuote.copy(prefix, 'client');
    });
    new MutationObserver(schedule).observe(result, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['disabled']
    });
    new MutationObserver(() => schedule()).observe(primary, {
      attributes: true, attributeFilter: ['disabled']
    });
    sync();
    bar.hidden = false;
    // Keep the original submit control for the existing app.js handlers and
    // Enter-key submission. Hide its whole row only after the sticky actions
    // are initialized, so a failed adapter still leaves a usable form.
    const originalActions = primary.closest('.calculator-actions');
    if (originalActions) originalActions.hidden = true;
  };

  const start = () => ['calendar', 'notepad', 'brochure', 'film', 'banner', 'other', 'stickers'].forEach(mount);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
