  async function openOtherCalculator() {
    showView('other');
    if (!state.otherMeta) await loadOtherMeta(false);
  }

  async function loadOtherMeta(preserve = false) {
    const result = $('#otherResult');
    const previous = preserve && state.otherMeta ? collectOtherParams() : null;
    if (result && !preserve) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=other' });
      state.otherMeta = data.meta;
      renderOtherMeta(data.meta, previous);
      window.setTimeout(() => scheduleOtherRecalc(), 0);
      if (state.otherHasCalculated && preserve) await calculateOther(false);
      else if (result && !preserve) result.innerHTML = '<div class="card result-empty"><strong>Широкоформатные материалы готовы к расчёту.</strong><span>Выберите материал, качество, размер и нажмите «Рассчитать стоимость».</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    }
  }

  function otherMaterialRows() {
    const rows = state.otherMeta?.materials || [];
    if (!state.admin || $('#otherSupplierMode')?.value !== 'manual') return rows;
    const sid = $('#otherSupplier')?.value || '';
    return rows.filter(row => !!row.by_supplier?.[sid]);
  }

  function otherCurrentMaterial() {
    const id = $('#otherMaterial')?.value || '';
    return (state.otherMeta?.materials || []).find(x => x.id === id) || null;
  }

  function otherQualityRows() {
    const material = otherCurrentMaterial();
    if (!material) return [];
    if (state.admin && $('#otherSupplierMode')?.value === 'manual') {
      const sid = $('#otherSupplier')?.value || '';
      return material.by_supplier?.[sid]?.qualities || [];
    }
    return material.qualities || [];
  }

  function renderOtherMeta(meta, previous = null) {
    const d = meta.defaults || {}, limits = meta.limits || {};
    if (state.admin) {
      fillFilmSelect('#otherSupplierMode', meta.supplier_modes || [], previous?.supplier_mode || d.supplier_mode || 'auto_cheapest');
      fillFilmSelect('#otherSupplier', meta.suppliers || [], previous?.supplier_id || '');
    } else {
      $('#otherSupplierMode').innerHTML = '<option value="auto_cheapest">Авто</option>';
      $('#otherSupplier').innerHTML = '';
    }
    $('#otherWidth').min = limits.min_width_mm ?? 1; $('#otherWidth').max = limits.max_width_mm ?? 100000;
    $('#otherHeight').min = limits.min_height_mm ?? 1; $('#otherHeight').max = limits.max_height_mm ?? 100000;
    $('#otherQuantity').max = limits.max_quantity ?? 10000;
    $('#otherWidth').value = String(previous?.width_mm ?? d.width_mm ?? 1000);
    $('#otherHeight').value = String(previous?.height_mm ?? d.height_mm ?? 1000);
    $('#otherQuantity').value = String(previous?.quantity ?? d.quantity ?? 1);
    updateOtherSupplierVisibility();
    populateOtherMaterials(previous?.material_id || '');
    populateOtherQualities(previous?.quality_id || '');
    $('#otherRezka').checked = !!previous?.services?.rezka_pryamaya;
    const ops = new Set((meta.operations || []).map(x => x.id));
    $('#otherRezkaRow')?.classList.toggle('hidden', !ops.has('rezka_pryamaya'));
  }

  function updateOtherSupplierVisibility() {
    const manual = state.admin && $('#otherSupplierMode')?.value === 'manual';
    $('#otherSupplierRow')?.classList.toggle('hidden', !manual);
  }

  function populateOtherMaterials(selected = '') {
    const rows = otherMaterialRows();
    const el = $('#otherMaterial'); if (!el) return;
    fillFilmSelect('#otherMaterial', rows, selected || el.value);
  }

  function populateOtherQualities(selected = '') {
    const rows = otherQualityRows();
    const el = $('#otherQuality'); if (!el) return;
    fillFilmSelect('#otherQuality', rows, selected || el.value);
  }

  function updateOtherContext() {
    updateOtherSupplierVisibility();
    const oldMaterial = $('#otherMaterial')?.value || '';
    populateOtherMaterials(oldMaterial);
    populateOtherQualities();
  }

  function collectOtherParams() {
    const params = {
      supplier_mode: state.admin ? ($('#otherSupplierMode')?.value || 'auto_cheapest') : 'auto_cheapest',
      supplier_id: state.admin && $('#otherSupplierMode')?.value === 'manual' ? ($('#otherSupplier')?.value || '') : '',
      material_id: $('#otherMaterial')?.value || '',
      quality_id: $('#otherQuality')?.value || '',
      width_mm: Number($('#otherWidth')?.value || 0),
      height_mm: Number($('#otherHeight')?.value || 0),
      quantity: Number($('#otherQuantity')?.value || 0),
      services: { rezka_pryamaya: !!$('#otherRezka')?.checked },
    };
    if (state.admin && state.otherMarkupOverride !== null) params.main_markup_percentage = state.otherMarkupOverride;
    return params;
  }

  function scheduleOtherRecalc() { scheduleCalculation(CALCULATORS.other); }

  async function calculateOther(showErrors = true) { return runCalculation(CALCULATORS.other, showErrors); }

  function otherPostText(items) { return widePostText(items); }

  function otherPostAdminRows(items) {
    return (items || []).map(item => {
      const description = item.id === 'rezka_pryamaya'
        ? `${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`
        : (item.details || '');
      return detailRow(item.group_label || item.label || item.id, description, item.cost);
    }).join('');
  }

  function renderOtherResult(result) {
    const root = $('#otherResult'); if (!root) return;
    const s = result.selection || {};
    if (!state.admin || !result.admin) {
      root.innerHTML = `<div class="card quote-card">
        <div class="eyebrow">Коммерческое предложение</div>
        <h2>Прочее</h2>
        ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.')}
        <div class="quote-grid">
          <div><span>Материал</span><strong>${escapeHtml(s.material)}</strong></div>
          <div><span>Качество</span><strong>${escapeHtml(s.quality)}</strong></div>
          <div><span>Размер</span><strong>${formatInt(s.width_mm)}×${formatInt(s.height_mm)} мм</strong></div>
          <div><span>Тираж</span><strong>${formatInt(s.quantity)} шт.</strong></div>
          <div><span>Срок</span><strong>${formatMoney(result.lead_time_days).replace(',00','')} дн.</strong></div>
          <div><span>Постобработка</span><strong>${otherPostText(s.post_processing)}</strong></div>
        </div>
        ${copyTemplateButtonHtml('other','otherCopyBtn')}
      </div>`;
      bindCopyTemplateControl('other','otherCopyBtn',result,otherCopyContext,otherFallbackText);
      return;
    }

    const a = result.admin || {}, c = a.selected || {}, costs = c.costs || {}, layout = c.layout || {}, areas = c.areas || {}, supplier = c.supplier || {};
    const candidates = a.candidates || [];
    root.innerHTML = `<div class="card admin-result-card">
      <div class="result-head"><div><div class="eyebrow">Администратор · WideformatCore</div><h2>${escapeHtml(s.material)} · ${escapeHtml(s.quality)}</h2><div class="muted">${escapeHtml(supplier.name || '')} · срок ${formatMoney(supplier.lead_time_days).replace(',00','')} дн.</div></div>${adminClientPriceHtml(result)}</div>
      <div class="result-stats">
        <div><span>Себестоимость</span><strong>${formatMoney(costs.supplier_cost)} ₽</strong>${adminUnitCostHtml(costs.supplier_cost, s.quantity)}</div>
        <div><span>Наценка</span><strong>${formatMoney(costs.markup_amount)} ₽</strong><small>${formatMoney(costs.markup_percent).replace(',00','')}%</small></div>
        <div><span>Рулон</span><strong>${formatInt(layout.roll_width_mm)} мм</strong><small>${layout.rotated ? 'с поворотом' : 'без поворота'}</small></div>
        <div><span>Чистая прибыль</span><strong>${formatMoney(costs.profit)} ₽</strong><small>налог ${formatMoney(Number(costs.tax_rate || 0) * 100).replace(',00','')}%</small></div>
      </div>
      <div class="admin-columns">
        <div><h3>Детализация себестоимости</h3><div class="detail-table">
          ${detailRow('Печать', `${formatMoney(areas.print_area_m2)} м² × ${formatMoney(c.quality?.price_m2)} ₽/м²`, costs.print_cost)}
          ${Number(areas.waste_area_m2 || 0) > 0 ? detailRow('Перерасход полотна', `${formatMoney(areas.waste_area_m2)} м²`, costs.waste_cost) : ''}
          ${otherPostAdminRows(c.postprocessing)}
          ${detailRow('Итого себестоимость', `рулон ${formatInt(layout.roll_width_mm)} мм · подача ${formatInt(layout.feed_length_mm)} мм`, costs.supplier_cost, true)}
        </div></div>
        <div><h3>Финансовая сводка</h3><div class="detail-table">
          ${detailRow('Цена до округления', '', costs.manager_price_raw)}
          ${detailRow('Налог', '', costs.tax)}
          ${detailRow('Цена реализации', '', costs.manager_price, true)}
        </div></div>
      </div>
      ${candidates.length > 1 ? `<h3>Сравнение предложений</h3><div class="table-wrap"><table><thead><tr><th>Поставщик</th><th>Рулон</th><th>Срок</th><th>Себестоимость</th><th>Цена клиенту</th></tr></thead><tbody>${candidates.map(x => `<tr><td>${escapeHtml(x.supplier?.name || '')}</td><td>${formatInt(x.layout?.roll_width_mm)} мм</td><td>${formatMoney(x.supplier?.lead_time_days).replace(',00','')} дн.</td><td>${formatMoney(x.costs?.supplier_cost)} ₽</td><td><strong>${formatMoney(x.costs?.manager_price)} ₽</strong></td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="markup-control"><div><strong>Наценка</strong><span>По конфигурации: ${formatMoney(costs.default_markup_percent).replace(',00','')}%</span></div><div class="markup-slider-row"><input id="otherMarkupSlider" type="range" min="${Number(state.otherMeta?.markup_slider?.min ?? 0)}" max="${Number(state.otherMeta?.markup_slider?.max ?? 150)}" step="${Number(state.otherMeta?.markup_slider?.step ?? 1)}" value="${Number(costs.markup_percent || 0)}"><input id="otherMarkupNumber" type="number" min="0" max="300" step="1" value="${Number(costs.markup_percent || 0)}"><span>%</span><button id="otherMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div></div>
      ${copyTemplateButtonHtml('other','otherCopyBtn')}
    </div>`;
    bindOtherAdminResult(result);
  }

  function bindOtherAdminResult(result) { bindAdminResult(CALCULATORS.other, result, otherCopyContext, otherFallbackText); }

  function otherCopyContext(result){return commonWideCopyContext('Прочее',result);}
  function otherFallbackText(result) { return wideFallbackText(otherCopyContext(result)); }



