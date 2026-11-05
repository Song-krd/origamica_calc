  function formatMoney(value) {
    return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));
  }

  function formatInt(value) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Number(value || 0));
  }

  function quotePricingHtml(total, unitPrice, unitLabel = 'шт.', note = '') {
    return `<div class="quote-pricing">
      <div class="quote-total"><span>Стоимость</span><strong class="quote-price">${formatMoney(total)} ₽</strong></div>
      <div class="quote-unit"><span>Цена за ${escapeHtml(unitLabel)}</span><strong>${formatMoney(unitPrice)} ₽</strong>${note ? `<small>${escapeHtml(note)}</small>` : ''}</div>
    </div>`;
  }

  function actualAdminUnitPrice(totalCost, quantity) {
    const q = Number(quantity || 0);
    return q > 0 ? Number(totalCost || 0) / q : 0;
  }

  function adminClientPriceHtml(result, unitValue = null, unitLabel = 'шт.') {
    const unit = unitValue === null ? Number(result?.price_per_piece || 0) : Number(unitValue || 0);
    return `<div class="result-final"><span>Клиентская цена</span><strong>${formatMoney(result?.selling_price)} ₽</strong>${unit > 0 ? `<small>${formatMoney(unit)} ₽ / ${escapeHtml(unitLabel)}</small>` : ''}</div>`;
  }

  function adminUnitCostHtml(totalCost, quantity, unitLabel = 'шт.') {
    const value = actualAdminUnitPrice(totalCost, quantity);
    return value > 0 ? `<small>${formatMoney(value)} ₽ / ${escapeHtml(unitLabel)} фактически</small>` : '';
  }

  // ───────── Общий каркас калькулятора ─────────
  // У калькуляторов одинаковый цикл: собрать параметры → запрос → принять только самый свежий
  // ответ → показать результат. Модуль описывает только своё: как собрать параметры,
  // как показать результат и (необязательно) дополнительную проверку перед запросом.
  // key — префикс полей в state (sticker…), dom — префикс id в разметке (stickers…).
  const CALCULATORS = {
    notepad:  { module:'notepad',  dom:'notepad',  key:'notepad',  calculate:s => calculateNotepad(s), collect:() => collectNotepadParams(),  render:r => renderNotepadResult(r),  before:() => { const copy = document.getElementById('notepadSummaryCopy'); if (copy) copy.disabled = true; updateNotepadSheetInfo(); } },
    brochure: { module:'brochure', dom:'brochure', key:'brochure', calculate:s => calculateBrochure(s), collect:() => collectBrochureParams(), render:r => renderBrochureResult(r), before:() => updateBrochureLayoutInfo(), validate:params => brochureBindingKind() === 'staple' && params.total_pages % 4 !== 0 ? 'Для брошюры на скобе количество полос должно быть кратно 4.' : '' },
    calendar: { module:'calendar', dom:'calendar', key:'calendar', calculate:s => calculateCalendar(s), collect:() => collectCalendarParams(), render:r => renderCalendarResult(r) },
    film:     { module:'film',     dom:'film',     key:'film',     calculate:s => calculateFilm(s), collect:() => collectFilmParams(),     render:r => renderFilmResult(r) },
    banner:   { module:'banner',   dom:'banner',   key:'banner',   calculate:s => calculateBanner(s), collect:() => collectBannerParams(),   render:r => renderBannerResult(r) },
    other:    { module:'other',    dom:'other',    key:'other',    calculate:s => calculateOther(s), collect:() => collectOtherParams(),    render:r => renderOtherResult(r) },
    stickers: { module:'stickers', dom:'stickers', key:'sticker',  calculate:s => calculateStickers(s), collect:() => collectStickerParams(),  render:r => renderStickerResult(r), before:() => updateStickerLayoutPreview() },
  };

  async function runCalculation(calc, showErrors = true) {
    const { module, dom, key } = calc;
    const requestId = state[`${key}AutoRequestId`] = (state[`${key}AutoRequestId`] || 0) + 1;
    const form = document.getElementById(`${dom}CalculatorForm`);
    if (form && !form.checkValidity()) return;

    if (!state[`${key}Meta`]) return;
    const params = calc.collect();
    const signature = calcSignature(module, params);
    state[`${key}LastParams`] = params;
    const invalid = calc.validate?.(params);
    if (invalid) {
      if (showErrors) flash(invalid, 'error');
      $(`#${dom}Result`).innerHTML = `<div class="alert alert-error">${escapeHtml(invalid)}</div>`;
      return;
    }
    const button = $(`#${dom}CalculateBtn`);
    if (button) { button.disabled = true; button.textContent = 'Считаем…'; }
    try {
      const data = await api('calculator.calculate', { method:'POST', body:{ module, params } });
      if (requestId !== state[`${key}AutoRequestId`] || signature !== calcSignature(module)) return;
      accepted.set(module, { signature, result: data.result });
      state[`${key}LastResult`] = data.result;
      state[`${key}HasCalculated`] = true;
      calc.render(data.result);
    } catch (e) {
      if (requestId !== state[`${key}AutoRequestId`]) return;
      if (showErrors) flash(e.message, 'error');
      $(`#${dom}Result`).innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Рассчитать стоимость'; }
    }
  }

  // Пересчёт после правки поля: старый результат сразу становится неактуальным,
  // запрос уходит через 320 мс тишины.
  function scheduleCalculation(calc) {
    calc.before?.();
    const { module, key } = calc;
    accepted.delete(module); state[`${key}AutoRequestId`] = (state[`${key}AutoRequestId`] || 0) + 1; window.clearTimeout(state[`${key}RecalcTimer`]);
    state[`${key}RecalcTimer`] = window.setTimeout(() => runCalculation(calc, false), 320);
  }

  // Ползунок и поле «Наценка» в режиме администратора.
  // sliderCap — верхняя граница ползунка; по умолчанию его атрибут max (или 150).
  function bindMarkupOverride(calc, { recalc = null, sliderCap = null } = {}) {
    const { dom, key } = calc;
    const slider = $(`#${dom}MarkupSlider`), number = $(`#${dom}MarkupNumber`);
    const later = recalc || (() => { window.clearTimeout(state[`${key}RecalcTimer`]); state[`${key}RecalcTimer`] = window.setTimeout(() => calc.calculate(false), 250); });
    const apply = value => {
      const safe = Math.min(300, Math.max(0, Number(value || 0)));
      state[`${key}MarkupOverride`] = safe;
      if (slider) slider.value = String(Math.min(sliderCap ?? Number(slider.max || 150), safe));
      if (number) number.value = String(safe);
      later();
    };
    slider?.addEventListener('input', () => { if (number) number.value = slider.value; });
    slider?.addEventListener('change', () => apply(slider.value));
    number?.addEventListener('change', () => apply(number.value));
    $(`#${dom}MarkupReset`)?.addEventListener('click', () => { state[`${key}MarkupOverride`] = null; calc.calculate(false); });
  }

  // Результат в режиме администратора: наценка + кнопки копирования (клиент и закупка).
  function bindAdminResult(calc, result, copyContext, fallbackText, options = {}) {
    bindMarkupOverride(calc, options);
    if (options.clientCopy !== false) bindCopyTemplateControl(calc.module, `${calc.dom}CopyBtn`, result, copyContext, fallbackText);
    bindAdminCopyViews(calc.module, result, copyContext, fallbackText);
  }

  // Широкий формат (плёнка, баннеры, прочее): общий текст и строки постобработки.
  function widePostText(items) {
    return (items || []).length ? items.map(x => escapeHtml(x.label || x.id)).join(', ') : 'Без постобработки';
  }

  function wideFallbackText(context) {
    const c = context;
    return [c.title,`Материал: ${c.material}`,`Качество: ${c.quality}`,`Размер: ${c.size}`,`Тираж: ${c.quantity}`,`Постобработка: ${c.postprocessing}`,`Срок: ${c.lead_time}`,`Стоимость: ${c.total}`,`Цена за шт.: ${c.unit_price}`].join('\n');
  }

