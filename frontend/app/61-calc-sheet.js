  async function openSheetCalculator() {
    showView('sheet');
    if (!state.sheetMeta) await loadSheetMeta();
    else scheduleSheetRecalc();
  }

  async function loadSheetMeta() {
    const result = $('#sheetResult');
    if (result) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=sheet' });
      state.sheetMeta = data.meta;
      renderSheetMeta(data.meta);
      scheduleSheetRecalc();
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
      $('#sheetSummaryBar').hidden = false;
      $('#sheetSummaryStatus').textContent = `Не удалось загрузить настройки: ${e.message}`;
      $('#sheetSummaryCalculate').hidden = false;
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
    $('#sheetFormat').innerHTML = (meta.formats || []).map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.custom ? 'Произвольный' : f.label)}${!f.custom && f.width && f.height ? ` (${Number(f.width)} × ${Number(f.height)})` : ''}</option>`).join('');
    const order = ['4+0','4+4','1+0','1+1','0+0'];
    const types = [...(meta.print_types || [])].sort((a,b) => order.indexOf(a) - order.indexOf(b));
    $('#sheetPrintType').innerHTML = types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    if (types.includes('4+0')) $('#sheetPrintType').value = '4+0';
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
    let chosen = catalog.find(p => p.id === preferred) || catalog.find(p => p.id === format?.default_paper) || catalog[0];
    const group = catalog.some(p => p.group === groupId) ? groupId : chosen?.group;
    const members = catalog.filter(p => p.group === group);
    if (!members.includes(chosen)) chosen = members[0];
    const weight = members.some(p => String(p.density ?? '') === String(density)) ? density : chosen?.density ?? '';
    const variants = members.filter(p => String(p.density ?? '') === String(weight));
    const groups = (meta.paper_groups || []).filter(g => catalog.some(p => p.group === g.id));
    $('#sheetPaperGroup').innerHTML = groups.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.label)}</option>`).join('');
    $('#sheetPaperGroup').value = group || '';
    const weights = [...new Set(members.map(p => p.density ?? ''))].sort((a,b) => a === '' ? 1 : b === '' ? -1 : Number(a)-Number(b));
    sheetChoices('sheetDensityChoices', weights.map(w => ({id:w,label:w === '' ? 'Без указанной плотности' : `${w} г/м²`})), weight, value => {
      sheetPaperChoices($('#sheetPaperType').value, $('#sheetPaperGroup').value, value);
      $('#sheetPaperType').dispatchEvent(new Event('change', {bubbles:true}));
    });
    $('#sheetPaperType').innerHTML = variants.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.label)}</option>`).join('');
    if (variants.some(p => p.id === chosen?.id)) $('#sheetPaperType').value = chosen.id;
    $('#sheetPaperVariant').hidden = variants.length <= 1;
    $('#sheetPaperGroup').required = groups.length > 0;
    $('#sheetPaperType').required = variants.length > 0;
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

  function setSheetStatus(message, busy = false) {
    state.sheetBusy = busy;
    $('#sheetSummaryBar').hidden = false;
    $('#sheetSummaryBar').dataset.stale = sheetResultIsCurrent() ? 'false' : 'true';
    $('#sheetSummaryStatus').textContent = message;
    $('#sheetResult').setAttribute('aria-busy', String(busy));
    if (!sheetResultIsCurrent()) $('#sheetSummaryTotal').setAttribute('aria-label', 'Устаревшая цена, ожидается пересчёт');
    else $('#sheetSummaryTotal').removeAttribute('aria-label');
    if (!sheetResultIsCurrent()) $('#sheetSummaryTotal').setAttribute('aria-label', 'Устаревшая цена, ожидается пересчёт');
    else $('#sheetSummaryTotal').removeAttribute('aria-label');
    $('#sheetAdminPrice').dataset.stale = sheetResultIsCurrent() ? 'false' : 'true';
    $$('#sheetCopyActions button, #sheetResult .copy-template-control button, #sheetResult button[id$="CopyBtn"]').forEach(b => { b.disabled = !sheetResultIsCurrent(); });
  }

  function scheduleSheetRecalc(event) {
    if (!state.sheetMeta || (event?.type === 'change' && sheetResultIsCurrent())) return;
    window.clearTimeout(state.sheetRecalcTimer);
    state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    $('#sheetSummaryCalculate').hidden = true;
    setSheetStatus('Пересчитываем…', true);
    if (!$('#sheetCalculatorForm').checkValidity()) {
      setSheetStatus('Заполните обязательные поля заказа. Предыдущая сумма неактуальна.', true);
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
    $('#sheetSummaryCalculate').hidden = true;
    setSheetStatus('Пересчитываем…', true);
    try {
      const data = await api('calculator.calculate', {method:'POST',body:{module:'sheet',params},signal:state.sheetAbort.signal});
      if (id !== state.sheetRequestId || signature !== sheetSignature()) return;
      state.sheetLastResult = data.result;
      state.sheetResultSignature = signature;
      state.sheetHasCalculated = true;
      renderSheetResult(data.result);
      renderSheetPanel(data.result);
      setSheetStatus(data.result.quantity_adjusted ? `Производственный тираж: ${formatInt(data.result.calculation_quantity)} шт.` : 'Расчёт актуален', false);
    } catch (e) {
      if (id !== state.sheetRequestId || signature !== sheetSignature() || e.name === 'AbortError') return;
      setSheetStatus(`Не удалось пересчитать: ${e.message}. Предыдущая сумма неактуальна.`, true);
      $('#sheetSummaryCalculate').hidden = false;
      if (showErrors) flash(e.message, 'error');
    }
  }

  function renderSheetPanel(result) {
    // Server response includes actual pieces per sheet for arbitrary dimensions.
    // This is called only for the latest request after signature validation.
    if ($('#sheetFormat')?.value === 'Кастомный') {
      updateSheetQuantityMultiplicity(result.format?.pieces_per_sheet);
    }
    $('#sheetSummaryTotal').textContent = `${formatMoney(result.selling_price)} ₽`;
    $('#sheetSummaryUnit').textContent = `${formatMoney(result.price_per_piece)} ₽ / шт.`;
    const required = Number(result.requested_quantity || result.selection?.quantity || state.sheetLastParams?.quantity || 0);
    const actual = Number(result.calculation_quantity || required);
    $('#sheetRequiredQuantity').textContent = required > 0 ? `Требуемый тираж: ${formatInt(required)} шт.` : '';
    const admin = !!state.admin && !!result.admin;
    const adminPrice = $('#sheetAdminPrice');
    adminPrice.hidden = !admin;
    $('#sheetSummaryPrices').classList.toggle('has-admin-price', admin);
    if (admin) {
      const cost = Number(result.admin.cost?.total || 0);
      $('#sheetAdminTotal').textContent = `${formatMoney(cost)} ₽`;
      $('#sheetAdminUnit').textContent = actual > 0 ? `${formatMoney(cost / actual)} ₽ / шт.` : '';
      $('#sheetActualQuantity').textContent = actual > 0 ? `Фактический тираж: ${formatInt(actual)} шт.` : '';
    } else {
      $('#sheetAdminTotal').textContent = '—';
      $('#sheetAdminUnit').textContent = '';
      $('#sheetActualQuantity').textContent = '';
    }
    $('#sheetCopyActions').innerHTML = copyTemplateButtonHtml('sheet','sheetPanelClientCopy','client','Скопировать расчёт') + (admin ? copyTemplateButtonHtml('sheet','sheetPanelSupplierCopy','supplier','Скопировать закупку') : '');
    bindCopyTemplateControl('sheet','sheetPanelClientCopy',result,sheetCopyContext,sheetFallbackText,'client');
    if (admin) bindCopyTemplateControl('sheet','sheetPanelSupplierCopy',result,r => supplierCopyContext('sheet',r,sheetCopyContext),r => supplierFallbackText('sheet',r,sheetCopyContext),'supplier');
    $('#sheetFullDetails').hidden = !admin;
    $('#sheetFullDetails').open = admin;
  }

  function clearSheetAccess() {
    state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    window.clearTimeout(state.sheetRecalcTimer);
    state.sheetLastResult = null;
    state.sheetResultSignature = null;
    state.sheetMarkupOverride = null;
    $('#sheetResult')?.replaceChildren();
    $('#sheetCopyActions')?.replaceChildren();
    $('#sheetAdminPrice').hidden = true;
    $('#sheetSummaryPrices').classList.remove('has-admin-price');
    $('#sheetAdminTotal').textContent = '—';
    $('#sheetAdminUnit').textContent = '';
    $('#sheetActualQuantity').textContent = '';
    $('#sheetRequiredQuantity').textContent = '';
    if ($('#sheetFullDetails')) { $('#sheetFullDetails').hidden = true; $('#sheetFullDetails').open = false; }
    if ($('#sheetSummaryTotal')) $('#sheetSummaryTotal').textContent = '—';
    if ($('#sheetSummaryUnit')) $('#sheetSummaryUnit').textContent = '';
    if (state.sheetMeta) setSheetStatus('Параметры обновлены. Ожидаем расчёт.', true);
  }

  function bindSheetWorkspace() {
    $('#sheetSummaryCalculate')?.addEventListener('click', () => state.sheetMeta ? calculateSheet(true) : loadSheetMeta());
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
    $('#sheetCalculatorForm .calculator-actions').hidden = true;
    $('#sheetSummaryBar').hidden = false;
  }

  function renderSheetResult(result) {
    const root = $('#sheetResult');
    const qNotice = result.quantity_adjusted ? `<div class="notice info">Расчёт выполнен на <strong>${formatInt(result.calculation_quantity)} шт.</strong> по производственной кратности. Клиентский тираж: ${formatInt(result.requested_quantity)} шт.</div>` : '';
    if (!state.admin || !result.admin) {
      root.innerHTML = `
        <div class="card quote-card">
          <div class="eyebrow">Коммерческое предложение</div>
          <h2>${escapeHtml(result.title)}</h2>
          ${qNotice}
          ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.', 'без распределения логистики на единицу')}
          <div class="quote-grid">
            <div><span>Формат</span><strong>${escapeHtml(result.format.label)}</strong></div>
            <div><span>Тираж</span><strong>${formatInt(result.requested_quantity)} шт.</strong></div>
            <div><span>Печать</span><strong>${escapeHtml(printTypeLabel(result.selection.print_type))}</strong></div>
            <div><span>Бумага</span><strong>${escapeHtml(result.selection.paper_type)}</strong></div>
            <div><span>Срок производства</span><strong>${escapeHtml(result.production_time?.label || 'уточняйте')}</strong></div>
          </div>
          ${renderManagerOptions(result)}
        </div>`;
      return;
    }

    const a = result.admin;
    root.innerHTML = `
      <div class="card admin-result-card">
        <div class="result-head"><div><div class="eyebrow">Администратор</div><h2>Детальный расчёт</h2></div>${adminClientPriceHtml(result)}</div>
        ${qNotice}
        <div class="result-stats">
          <div><span>Себестоимость</span><strong>${formatMoney(a.cost.total)} ₽</strong>${adminUnitCostHtml(a.cost.total, result.calculation_quantity)}</div>
          <div><span>Наценка</span><strong>${formatMoney(a.pricing.markup_total)} ₽</strong><small>${a.pricing.applied_markup_percentage}% основная</small></div>
          <div><span>Чистая прибыль</span><strong>${formatMoney(a.pricing.profit)} ₽</strong><small>налог ${a.pricing.tax_rate_percentage}%: ${formatMoney(a.pricing.tax)} ₽</small></div>
        </div>

        <div class="admin-columns">
          <div>
            <h3>Себестоимость</h3>
            <div class="detail-table">
              ${detailRow('Бумага', `${formatInt(a.paper.sheets)} лист. × ${formatMoney(a.paper.price_per_sheet)} ₽`, a.cost.paper)}
              ${detailRow('Печать ' + a.print.type, `${formatInt(a.print.range_sheets)} лист., диапазон ${a.print.range_key} · ${formatMoney(a.print.price_per_sheet)} ₽/лист`, a.cost.print)}
              ${a.post_processing.map(x => detailRow(x.name, x.description, x.cost)).join('')}
              ${a.logistics.map(x => detailRow(x.name, x.description, x.cost)).join('')}
              ${detailRow('Итого себестоимость', '', a.cost.total, true)}
            </div>
          </div>
          <div>
            <h3>Финансовая сводка</h3>
            <div class="detail-table">
              ${detailRow('База основной наценки', 'бумага + печать + ламинация', a.pricing.markup_base)}
              ${a.cost.additional_services > 0 ? detailRow('Наценка доп. услуг 50%', '', a.pricing.additional_services_markup) : ''}
              ${detailRow('Цена до округления', '', a.pricing.raw_selling_price)}
              ${detailRow('Округление', '', a.pricing.rounding)}
              ${detailRow(`Налог ${a.pricing.tax_rate_percentage}%`, '', a.pricing.tax)}
              ${detailRow('Цена реализации', '', a.pricing.selling_price, true)}
            </div>
          </div>
        </div>

        <div class="markup-control">
          <div><strong>Основная наценка</strong><span>По конфигурации: ${a.pricing.default_markup_percentage}%</span></div>
          <div class="markup-slider-row"><input id="sheetMarkupSlider" type="range" min="0" max="200" step="1" value="${a.pricing.applied_markup_percentage}"><input id="sheetMarkupNumber" type="number" min="0" max="300" step="1" value="${a.pricing.applied_markup_percentage}"><span>%</span><button id="sheetMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div>
        </div>
      </div>`;
    bindSheetAdminResult(result);
  }

  function renderManagerOptions(result) {
    const lamination = sheetLaminationInfo(result);
    const items = (result.selection.post_processing || []).filter(x => x.name !== lamination.id);
    const logistics = result.logistics_details || [];
    const logisticsNames = result.selection.logistics || [];
    if (!items.length && !logisticsNames.length && !lamination.id) return '';
    const serviceText = items.map(x => {
      const qty = Number(x.count) > 1 ? ` × ${formatInt(x.count)}` : '';
      const price = Number.isFinite(Number(x.client_price)) ? ` — ${formatMoney(x.client_price)} ₽` : '';
      return `${escapeHtml(x.name)}${qty}${price}`;
    }).join(', ');
    const logisticsText = logistics.length
      ? logistics.map(x => `${escapeHtml(x.name)} — ${formatMoney(x.client_price)} ₽`).join(', ')
      : logisticsNames.map(escapeHtml).join(', ');
    return `<div class="quote-options">
      ${lamination.id ? `<div><span>Ламинация</span><strong>${escapeHtml(lamination.label)}</strong></div>` : ''}
      ${items.length ? `<div><span>Постпечатная обработка</span><strong>${serviceText}</strong></div>` : ''}
      ${logisticsNames.length ? `<div><span>Дополнительно</span><strong>${logisticsText}</strong></div>` : ''}
    </div>`;
  }

  function detailRow(name, description, value, strong = false) {
    return `<div class="detail-row ${strong ? 'total' : ''}"><div><strong>${escapeHtml(name)}</strong>${description ? `<span>${escapeHtml(description)}</span>` : ''}</div><b>${formatMoney(value)} ₽</b></div>`;
  }

  function bindSheetAdminResult(result) {
    // Keep the column headings required by modules-results.js, without copy controls.
    bindAdminResult({ module:'sheet', dom:'sheet', key:'sheet', calculate:s => calculateSheet(s) }, result, sheetCopyContext, sheetFallbackText, { recalc:() => scheduleSheetRecalc(), sliderCap:200, clientCopy:false });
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
  function sheetFallbackText(result) { const c=sheetCopyContext(result); return [`${c.title}: ${c.format}`,`Тираж: ${c.quantity}`,c.production_quantity?`Расчётный производственный тираж: ${c.production_quantity}`:'',`Печать: ${c.print_type}`,`Бумага: ${c.paper}`,c.lamination?`Ламинация: ${c.lamination}`:'',c.postpress?`Постпечатная обработка: ${c.postpress}`:'',c.additional_services?`Доп. услуги: ${c.additional_services}`:'',`Срок производства: ${c.lead_time}`,`Стоимость: ${c.total}`,`Цена за шт.: ${c.unit_price}`].filter(Boolean).join('\n'); }


