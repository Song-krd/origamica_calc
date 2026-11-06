  async function openSheetCalculator() {
    showView('sheet');
    if (!state.sheetMeta) await loadSheetMeta();
    else scheduleSheetRecalc();
  }

  async function loadSheetMeta() {
    setQuoteStatus('sheet', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=sheet' });
      state.sheetMeta = data.meta;
      renderSheetMeta(data.meta);
      scheduleSheetRecalc();
    } catch (e) {
      setQuoteStatus('sheet', 'error', `Не удалось загрузить настройки: ${e.message}`);
    }
  }

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(String(value));
    return String(value).replace(/["\\]/g, '\\$&');
  }

  function collectSheetParams() {
    const post = [];
    const lamination = $('#sheetLamination').value;
    if (lamination) post.push({ name:lamination, count:1 });
    $$('.sheet-service-check:checked').forEach(cb => {
      const input = $(`.sheet-service-count[data-service="${cssEscape(cb.value)}"]`);
      post.push({ name:cb.value, count:Math.max(1, Number(input?.value || 1)) });
    });
    const params = {
      format: $('#sheetFormat').value,
      quantity: Number($('#sheetQuantity').value || 0),
      print_type: $('#sheetPrintType').value,
      paper_type: $('#sheetPaperType').value,
      post_processing: post,
      logistics: $$('.sheet-logistic-check:checked').map(x => x.value),
    };
    if ($('#sheetFormat').value === 'Кастомный') {
      params.width = Number($('#sheetWidth').value || 0);
      params.height = Number($('#sheetHeight').value || 0);
    }
    if (state.admin && state.sheetMarkupOverride !== null) params.main_markup_percentage = state.sheetMarkupOverride;
    return params;
  }

  function sheetChoices(id, choices, selected, onSelect) {
    const root = $('#' + id);
    if (!root) return;
    root.innerHTML = choices.map(c => {
      const selectedNow = String(c.id) === String(selected);
      const classNames = ['sheet-choice'];
      if (c.stacked || c.meta) classNames.push('sheet-choice-stacked');
      if (c.className) classNames.push(c.className);
      const main = `<span class="sheet-choice-main">${escapeHtml(c.label)}</span>`;
      const meta = c.meta ? `<small class="sheet-choice-meta">${escapeHtml(c.meta)}</small>` : '';
      return `<button type="button" class="${classNames.join(' ')}" data-value="${escapeHtml(c.id)}" aria-pressed="${selectedNow}">${main}${meta}</button>`;
    }).join('');
    $$('button', root).forEach(button => button.addEventListener('click', () => onSelect(button.dataset.value)));
  }

  function sheetSelectValue(id, value) {
    const input = $('#' + id);
    input.value = String(value);
    input.dispatchEvent(new Event('change', {bubbles:true}));
    syncSheetChoices();
  }

  function syncSheetChoices() {
    const map = [['sheetFormatChoices', $('#sheetFormat')?.value], ['sheetQuantityChoices', $('#sheetQuantity')?.value], ['sheetLaminationChoices', $('#sheetLamination')?.value]];
    for (const [id, selected] of map) $$('#' + id + ' .sheet-choice').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.value === String(selected))));
  }

  function renderSheetMeta(meta) {
    $('#sheetFormat').innerHTML = emptyOption('Выберите формат') + (meta.formats || []).map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.custom ? 'Произвольный' : f.label)}${!f.custom && f.width && f.height ? ` (${Number(f.width)} × ${Number(f.height)})` : ''}</option>`).join('');
    $('#sheetFormat').value = '';
    const order = ['4+0','4+4','1+0','1+1','0+0'];
    const types = [...(meta.print_types || [])].sort((a,b) => order.indexOf(a) - order.indexOf(b));
    $('#sheetPrintType').innerHTML = emptyOption() + types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    $('#sheetPrintType').value = '';
    const laminations = (meta.post_processing || []).filter(x => x.group === 'lamination');
    $('#sheetLamination').innerHTML = `<option value="">Без ламинации</option>${laminations.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('')}`;
    sheetChoices('sheetLaminationChoices', [{id:'',label:'Без ламинации'}, ...laminations], '', value => sheetSelectValue('sheetLamination',value));
    sheetChoices('sheetQuantityChoices', (meta.quantity_presets || []).map(q => ({id:q,label:formatInt(q)})), $('#sheetQuantity').value, value => sheetSelectValue('sheetQuantity',value));
    const groups = new Map();
    for (const x of (meta.post_processing || []).filter(x => x.group !== 'lamination')) {
      const title = /бигов|перфорац/iu.test(x.label) ? 'Сгибы и разделение' : /отверст|люверс/iu.test(x.label) ? 'Отверстия и крепление' : 'Дополнительная обработка';
      if (!groups.has(title)) groups.set(title, []);
      groups.get(title).push(x);
    }
    $('#sheetServices').innerHTML = [...groups].map(([title, items]) => `<section class="sheet-service-group"><h3>${escapeHtml(title)}</h3>${items.map(x => `<div class="option-row"><label class="check-label"><input class="sheet-service-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>${x.input_required ? `<label class="count-label" hidden>${escapeHtml(x.unit || 'шт')} / изделие<input class="sheet-service-count" data-service="${escapeHtml(x.id)}" type="number" min="1" step="1" ${x.max_count ? `max="${Number(x.max_count)}"` : ''} value="${Number(x.default_count || 1)}" required disabled></label>` : ''}</div>`).join('')}</section>`).join('') || '<div class="muted">Нет доступных услуг.</div>';
    $('#sheetLogistics').innerHTML = (meta.logistics || []).map(x => `<label class="check-label option-row simple"><input class="sheet-logistic-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>`).join('') || '<div class="muted">Нет доступных услуг.</div>';
    $$('.sheet-service-check').forEach(cb => cb.addEventListener('change', () => {
      const count = $(`.sheet-service-count[data-service="${cssEscape(cb.value)}"]`);
      if (count) { count.disabled = !cb.checked; count.closest('label').hidden = !cb.checked; }
    }));
    $('#view-sheet').classList.add('sheet-enhanced');
    updateSheetFormat();
  }

  function sheetPaperChoices(preferred = $('#sheetPaperType').value, groupId = null, density = undefined) {
    const meta = state.sheetMeta;
    if (!meta) return;
    const format = (meta.formats || []).find(f => f.id === $('#sheetFormat').value);
    const allowed = format?.allowed_papers?.length ? format.allowed_papers : meta.papers || [];
    const catalog = (meta.paper_catalog || []).filter(p => allowed.includes(p.id));
    // Бумага не подставляется сама: выбранная ранее остаётся, только пока она доступна для формата.
    let chosen = catalog.find(p => p.id === preferred);
    const group = catalog.some(p => p.group === groupId) ? groupId : chosen?.group;
    const members = group ? catalog.filter(p => p.group === group) : [];
    if (chosen && !members.includes(chosen)) chosen = undefined;
    const weightKnown = density !== undefined && members.some(p => String(p.density ?? '') === String(density));
    const weight = weightKnown ? density : (chosen ? chosen.density ?? '' : undefined);
    const variants = weight === undefined ? [] : members.filter(p => String(p.density ?? '') === String(weight));
    if (!chosen && variants.length) chosen = variants[0];
    const groups = (meta.paper_groups || []).filter(g => catalog.some(p => p.group === g.id));
    $('#sheetPaperGroup').innerHTML = emptyOption() + groups.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.label)}</option>`).join('');
    $('#sheetPaperGroup').value = group || '';
    const weights = [...new Set(members.map(p => p.density ?? ''))].sort((a,b) => a === '' ? 1 : b === '' ? -1 : Number(a)-Number(b));
    sheetChoices('sheetDensityChoices', weights.map(w => ({id:w,label:w === '' ? 'Без указанной плотности' : `${w} г/м²`})), weight, value => {
      sheetPaperChoices($('#sheetPaperType').value, $('#sheetPaperGroup').value, value);
      $('#sheetPaperType').dispatchEvent(new Event('change', {bubbles:true}));
    });
    $('#sheetPaperType').innerHTML = variants.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.label)}</option>`).join('');
    if (variants.some(p => p.id === chosen?.id)) $('#sheetPaperType').value = chosen.id;
    $('#sheetPaperVariant').hidden = variants.length <= 1;
    $('#sheetPaperGroup').required = true;
    $('#sheetPaperType').required = true;
  }

  function updateSheetQuantityMultiplicity(pieces) {
    const label = $('#sheetQuantityLabel');
    if (!label) return;
    const count = Number(pieces);
    label.textContent = Number.isInteger(count) && count > 1
      ? `Тираж, шт. (Раскладка кратно ${formatInt(count)} шт.)`
      : 'Тираж, шт.';
  }

  function updateSheetFormat() {
    const meta = state.sheetMeta;
    if (!meta) return;
    const row = (meta.formats || []).find(f => f.id === $('#sheetFormat').value);
    $('#sheetCustomSize').classList.toggle('hidden', !row?.custom);
    ['#sheetWidth','#sheetHeight'].forEach(id => { $(id).required = !!row?.custom; $(id).disabled = !row?.custom; });
    sheetChoices('sheetFormatChoices', (meta.formats || []).map(f => ({
      id: f.id,
      label: f.custom ? 'Произвольный' : f.label,
      meta: !f.custom && f.width && f.height ? `${f.width} × ${f.height}` : '',
      stacked: true,
      className: 'sheet-format-choice',
    })), row?.id, value => sheetSelectValue('sheetFormat',value));
    sheetPaperChoices();
    // For custom sizes the authoritative layout comes from the PHP calculation.
    // Never retain the multiplicity of the previously selected preset.
    updateSheetQuantityMultiplicity(row?.custom ? null : row?.pieces);
  }

  function sheetSignature() { return JSON.stringify([collectSheetParams(), state.admin]); }
  function sheetResultIsCurrent() {
    return !!state.sheetLastResult && !state.sheetBusy && state.sheetResultSignature === sheetSignature();
  }

  // Статус блока цены: «Пересчитываем…» — ожидание, «Расчёт актуален» — готово, остальное — ошибка.
  function setSheetStatus(message, busy = false) {
    state.sheetBusy = busy;
    $('#sheetResult')?.setAttribute('aria-busy', String(busy));
    const tone = message === QUOTE_STATUS.ok ? 'ok' : message === QUOTE_STATUS.idle ? 'idle' : busy && message === QUOTE_STATUS.busy ? 'busy' : 'error';
    setQuoteStatus('sheet', tone, message);
  }

  function scheduleSheetRecalc(event) {
    if (!state.sheetMeta || (event?.type === 'change' && sheetResultIsCurrent())) return;
    window.clearTimeout(state.sheetRecalcTimer);
    state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    setSheetStatus('Пересчитываем…', true);
    if (!$('#sheetCalculatorForm').checkValidity()) {
      if (state.sheetLastResult) setSheetStatus('Заполните обязательные поля заказа. Предыдущая сумма неактуальна.', true);
      else setSheetStatus(QUOTE_STATUS.idle, false);
      return;
    }
    const delay = event?.type === 'input' ? 400 : 0;
    state.sheetRecalcTimer = window.setTimeout(() => calculateSheet(false), delay);
  }

  async function calculateSheet(showErrors = true) {
    if (!state.sheetMeta) return;
    window.clearTimeout(state.sheetRecalcTimer);
    const id = state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    if (!$('#sheetCalculatorForm').checkValidity()) {
      setSheetStatus('Укажите корректные значения в полях заказа. Предыдущая сумма неактуальна.', true);
      if (showErrors) {
        const invalid = $('#sheetCalculatorForm').querySelector(':invalid');
        if (invalid?.classList.contains('sheet-native-control')) $('#sheetSummaryStatus').textContent = 'Выберите формат или тип ламинации из доступных вариантов.';
        else $('#sheetCalculatorForm').reportValidity();
      }
      return;
    }
    const params = collectSheetParams();
    const signature = sheetSignature();
    state.sheetLastParams = params;
    state.sheetAbort = new AbortController();
    setSheetStatus('Пересчитываем…', true);
    try {
      const data = await api('calculator.calculate', {method:'POST',body:{module:'sheet',params},signal:state.sheetAbort.signal});
      if (id !== state.sheetRequestId || signature !== sheetSignature()) return;
      state.sheetLastResult = data.result;
      state.sheetResultSignature = signature;
      state.sheetHasCalculated = true;
      state.sheetBusy = false;
      accepted.set('sheet', { signature, result: data.result });
      renderSheetResult(data.result);
      setSheetStatus(QUOTE_STATUS.ok, false);
    } catch (e) {
      if (id !== state.sheetRequestId || signature !== sheetSignature() || e.name === 'AbortError') return;
      setSheetStatus(`Не удалось пересчитать: ${e.message}. Предыдущая сумма неактуальна.`, true);
      if (showErrors) flash(e.message, 'error');
    }
  }

  function clearSheetAccess() {
    state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    window.clearTimeout(state.sheetRecalcTimer);
    state.sheetLastResult = null;
    state.sheetResultSignature = null;
    state.sheetMarkupOverride = null;
    accepted.delete('sheet');
    clearQuote('sheet');
    if (state.sheetMeta) setSheetStatus('Параметры обновлены. Ожидаем расчёт.', true);
  }

  function bindSheetWorkspace() {
    $('#sheetPaperGroup')?.addEventListener('change', () => { sheetPaperChoices($('#sheetPaperType').value, $('#sheetPaperGroup').value); scheduleSheetRecalc(); });
    $('#sheetCalculatorForm')?.addEventListener('input', syncSheetChoices);
    $('#sheetCalculatorForm')?.addEventListener('change', syncSheetChoices);
    $('#sheetCalculatorForm')?.addEventListener('input', event => {
      if ($('#sheetFormat')?.value === 'Кастомный' && (event.target.id === 'sheetWidth' || event.target.id === 'sheetHeight')) {
        updateSheetQuantityMultiplicity(null);
      }
      if (event.target.type === 'number') scheduleSheetRecalc(event);
    });
    $('#sheetCalculatorForm')?.addEventListener('change', event => {
      // Number fields use the input debounce; presets dispatch change explicitly.
      if (event.target.type === 'number' && event.isTrusted) return;
      scheduleSheetRecalc(event);
    });
    $('#sheetCalculatorForm')?.addEventListener('reset', () => window.setTimeout(() => { updateSheetFormat(); scheduleSheetRecalc(); },0));
  }

  const SHEET_CALC = { module:'sheet', dom:'sheet', key:'sheet', calculate:s => calculateSheet(s) };

  function renderSheetResult(result) {
    // Для произвольного формата сервер сообщает фактическое число изделий на листе.
    if ($('#sheetFormat')?.value === 'Кастомный') updateSheetQuantityMultiplicity(result.format?.pieces_per_sheet);
    const s = result.selection || {}, lamination = sheetLaminationInfo(result);
    const items = (s.post_processing || []).filter(x => x.name !== lamination.id);
    const logistics = result.logistics_details || [];
    const required = Number(result.requested_quantity || s.quantity || state.sheetLastParams?.quantity || 0);
    const actual = Number(result.calculation_quantity || required);
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      notes: [result.quantity_adjusted ? `Рассчитано на ${formatInt(actual)} шт. по производственной кратности; клиенту — ${formatInt(required)} шт.` : '',
        'Без распределения логистики на единицу'],
      params: [['Формат', result.format.label], ['Тираж', `${formatInt(required)} шт.`], ['Бумага', s.paper_type], ['Печать', printTypeLabel(s.print_type)],
        ['Ламинация', lamination.id ? lamination.label : 'Без ламинации'],
        ['Постпечатная обработка', items.map(x => `${x.name}${Number(x.count) > 1 ? ` × ${formatInt(x.count)}` : ''}${Number.isFinite(Number(x.client_price)) ? ` — ${moneyText(x.client_price)}` : ''}`).join(', ')],
        ['Доп. услуги', logistics.length ? logistics.map(x => `${x.name} — ${moneyText(x.client_price)}`).join(', ') : (s.logistics || []).join(', ')],
        ['Срок производства', result.production_time?.label || 'уточняйте']],
      copy: sheetCopyContext,
    };
    if (result.admin) {
      const a = result.admin, p = a.pricing;
      model.admin = {
        kpis: [['Себестоимость', a.cost.total, `${unitCostText(a.cost.total, actual)} · тираж ${formatInt(actual)} шт.`], ['Наценка', p.markup_total, `${p.applied_markup_percentage}% основная`],
          ['Чистая прибыль', p.profit, `налог ${p.tax_rate_percentage}%: ${moneyText(p.tax)}`]],
        costs: [
          { title: 'Материалы и печать', rows: [['Бумага', `${formatInt(a.paper.sheets)} лист. × ${moneyText(a.paper.price_per_sheet)}`, a.cost.paper],
            [`Печать ${a.print.type}`, `${formatInt(a.print.range_sheets)} лист., диапазон ${a.print.range_key} · ${moneyText(a.print.price_per_sheet)}/лист`, a.cost.print]] },
          { title: 'Постпечатная обработка', rows: a.post_processing.map(x => [x.name, x.description, x.cost]) },
          { title: 'Доп. услуги', rows: a.logistics.map(x => [x.name, x.description, x.cost]) }],
        costTotal: ['Итого себестоимость', '', a.cost.total],
        sales: [['База основной наценки', 'бумага + печать + ламинация', p.markup_base],
          ...(a.cost.additional_services > 0 ? [['Наценка доп. услуг 50%', '', p.additional_services_markup]] : []),
          ['Цена до округления', '', p.raw_selling_price], ['Округление', '', p.rounding], [`Налог ${p.tax_rate_percentage}%`, '', p.tax]],
        salesTotal: ['Цена реализации', '', p.selling_price],
        markup: { label: 'Основная наценка', value: p.applied_markup_percentage, def: p.default_markup_percentage, max: 200 },
        markupOptions: { recalc: () => scheduleSheetRecalc() },
      };
    }
    renderCalcResult(SHEET_CALC, result, model);
  }

  function sheetLaminationInfo(result) {
    const selectedId = String(state.sheetLastParams?.post_processing?.find(x =>
      (state.sheetMeta?.post_processing || []).some(p => p.id === x.name && p.group === 'lamination')
    )?.name || '');
    const entry = (state.sheetMeta?.post_processing || []).find(x => x.group === 'lamination' && x.id === selectedId);
    // Lamination is still calculated by the PHP post-processing engine.
    return { id: selectedId, label: entry?.label || selectedId };
  }

  function sheetCopyContext(result) {
    const lamination = sheetLaminationInfo(result);
    const serviceItems = (result.selection.post_processing || []).filter(x => x.name !== lamination.id);
    const servicesPlain = serviceItems.map(x=>`${x.name}${Number(x.count)>1?` × ${x.count}`:''}`).join(', ');
    const servicesPriced = serviceItems.map(x=>{
      const qty = Number(x.count)>1 ? ` × ${x.count}` : '';
      const price = Number.isFinite(Number(x.client_price)) ? ` — ${formatMoney(x.client_price)} ₽` : '';
      return `${x.name}${qty}${price}`;
    }).join(', ');
    const logisticsNames = result.selection.logistics || [];
    const logisticsDetails = result.logistics_details || [];
    const logisticsPlain = logisticsNames.join(', ');
    const logisticsPriced = logisticsDetails.length
      ? logisticsDetails.map(x=>`${x.name} — ${formatMoney(x.client_price)} ₽`).join(', ')
      : logisticsPlain;
    const print = printTypeParts(result.selection.print_type);
    return {title:'Листовая продукция',format:(() => { const label = String(result.format?.label || ''); const match = label.match(/^\s*Кастомный\s*\(([^)]+)\)\s*$/iu); return match ? match[1].trim() : label; })(),quantity:`${formatInt(result.requested_quantity)} шт.`,production_quantity:`${formatInt(result.calculation_quantity || result.requested_quantity)} шт.`,print_type:printTypeLabel(result.selection.print_type),print_code:print.code,print_sides:print.sides,print_color:print.color,print_description:print.description,paper:result.selection.paper_type,lamination:lamination.id ? lamination.label : '',postpress:servicesPriced,postpress_plain:servicesPlain,additional_services:logisticsPriced,additional_services_plain:logisticsPlain,services:servicesPriced,services_plain:servicesPlain,logistics:logisticsPriced,logistics_plain:logisticsPlain,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }


