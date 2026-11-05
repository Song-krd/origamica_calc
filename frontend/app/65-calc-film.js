  async function openFilmCalculator() {
    showView('film');
    if (!state.filmMeta) await loadFilmMeta(false);
  }

  async function loadFilmMeta(preserve = false) {
    const result = $('#filmResult');
    const previous = preserve && state.filmMeta ? collectFilmParams() : null;
    if (result && !preserve) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=film' });
      state.filmMeta = data.meta;
      renderFilmMeta(data.meta, previous);
      window.setTimeout(() => scheduleFilmRecalc(), 0);
      if (state.filmHasCalculated && preserve) await calculateFilm(false);
      else if (result && !preserve) result.innerHTML = '<div class="card result-empty"><strong>Печать на плёнке готова к расчёту.</strong><span>Выберите материал, качество, размер и нажмите «Рассчитать стоимость».</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    }
  }

  function filmMaterialRows() {
    const meta = state.filmMeta || {};
    const rows = meta.materials || [];
    if (!state.admin || $('#filmSupplierMode')?.value !== 'manual') return rows;
    const sid = $('#filmSupplier')?.value || '';
    return rows.filter(row => !!row.by_supplier?.[sid]);
  }

  function filmCurrentMaterial() {
    const id = $('#filmMaterial')?.value || '';
    return (state.filmMeta?.materials || []).find(x => x.id === id) || null;
  }

  function filmContextRows(kind) {
    const material = filmCurrentMaterial();
    if (!material) return [];
    if (state.admin && $('#filmSupplierMode')?.value === 'manual') {
      const sid = $('#filmSupplier')?.value || '';
      return material.by_supplier?.[sid]?.[kind] || [];
    }
    return material[kind] || [];
  }

  function fillFilmSelect(selector, rows, selected = '', empty = null) {
    const el = $(selector); if (!el) return;
    const options = [];
    if (empty !== null) options.push(`<option value="">${escapeHtml(empty)}</option>`);
    options.push(...rows.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`));
    el.innerHTML = options.join('');
    if (rows.some(x => x.id === selected)) el.value = selected;
    else if (rows[0] && empty === null) el.value = rows[0].id;
    else if (empty !== null) el.value = '';
  }

  function renderFilmMeta(meta, previous = null) {
    const d = meta.defaults || {}, limits = meta.limits || {};
    if (state.admin) {
      fillFilmSelect('#filmSupplierMode', meta.supplier_modes || [], previous?.supplier_mode || d.supplier_mode || 'auto_cheapest');
      fillFilmSelect('#filmSupplier', meta.suppliers || [], previous?.supplier_id || '');
    } else {
      $('#filmSupplierMode').innerHTML = '<option value="auto_cheapest">Авто</option>';
      $('#filmSupplier').innerHTML = '';
    }
    $('#filmWidth').min = limits.min_width_mm ?? 1; $('#filmWidth').max = limits.max_width_mm ?? 100000;
    $('#filmHeight').min = limits.min_height_mm ?? 1; $('#filmHeight').max = limits.max_height_mm ?? 100000;
    $('#filmQuantity').max = limits.max_quantity ?? 10000;
    $('#filmWidth').value = String(previous?.width_mm ?? d.width_mm ?? 1000);
    $('#filmHeight').value = String(previous?.height_mm ?? d.height_mm ?? 1000);
    $('#filmQuantity').value = String(previous?.quantity ?? d.quantity ?? 1);
    updateFilmSupplierVisibility();
    populateFilmMaterials(previous?.material_id || '');
    populateFilmQualities(previous?.quality_id || '');
    populateFilmLaminations(previous?.services?.laminaciya_id || '');
    $('#filmRezka').checked = !!previous?.services?.rezka_pryamaya;
    $('#filmLakFolga').checked = !!previous?.services?.lak_folga;
    const ops = new Set((meta.operations || []).map(x => x.id));
    $('#filmRezkaRow')?.classList.toggle('hidden', !ops.has('rezka_pryamaya'));
    updateFilmLakVisibility();
  }

  function updateFilmSupplierVisibility() {
    const manual = state.admin && $('#filmSupplierMode')?.value === 'manual';
    $('#filmSupplierRow')?.classList.toggle('hidden', !manual);
  }

  function populateFilmMaterials(selected = '') {
    const rows = filmMaterialRows();
    const el = $('#filmMaterial'); if (!el) return;
    const current = selected || el.value;
    fillFilmSelect('#filmMaterial', rows, current);
  }

  function populateFilmQualities(selected = '') {
    const rows = filmContextRows('qualities');
    const el = $('#filmQuality'); if (!el) return;
    const current = selected || el.value;
    fillFilmSelect('#filmQuality', rows, current);
    updateFilmLakVisibility();
  }

  function populateFilmLaminations(selected = '') {
    const rows = filmContextRows('laminations');
    const current = selected || $('#filmLamination')?.value || '';
    fillFilmSelect('#filmLamination', rows, current, 'Без ламинации');
  }

  function updateFilmContext() {
    updateFilmSupplierVisibility();
    const oldMaterial = $('#filmMaterial')?.value || '';
    populateFilmMaterials(oldMaterial);
    populateFilmQualities();
    populateFilmLaminations();
    updateFilmLakVisibility();
  }

  function updateFilmLakVisibility() {
    const hasOp = (state.filmMeta?.operations || []).some(x => x.id === 'lak_folga');
    const allowed = hasOp && $('#filmMaterial')?.value === 'plenka_white' && $('#filmQuality')?.value === 'uv';
    $('#filmLakRow')?.classList.toggle('hidden', !allowed);
    if (!allowed && $('#filmLakFolga')) $('#filmLakFolga').checked = false;
  }

  function collectFilmParams() {
    const services = {
      rezka_pryamaya: !!$('#filmRezka')?.checked,
      laminaciya_id: $('#filmLamination')?.value || '',
      lak_folga: !!$('#filmLakFolga')?.checked,
    };
    const params = {
      supplier_mode: state.admin ? ($('#filmSupplierMode')?.value || 'auto_cheapest') : 'auto_cheapest',
      supplier_id: state.admin && $('#filmSupplierMode')?.value === 'manual' ? ($('#filmSupplier')?.value || '') : '',
      material_id: $('#filmMaterial')?.value || '',
      quality_id: $('#filmQuality')?.value || '',
      width_mm: Number($('#filmWidth')?.value || 0),
      height_mm: Number($('#filmHeight')?.value || 0),
      quantity: Number($('#filmQuantity')?.value || 0),
      services,
    };
    if (state.admin && state.filmMarkupOverride !== null) params.main_markup_percentage = state.filmMarkupOverride;
    return params;
  }

  function scheduleFilmRecalc() { scheduleCalculation(CALCULATORS.film); }

  async function calculateFilm(showErrors = true) { return runCalculation(CALCULATORS.film, showErrors); }

  function filmPostText(items) { return widePostText(items); }

  function filmPostAdminRows(items) {
    return (items || []).map(item => {
      let description = '';
      if (item.id === 'laminaciya') description = `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²`;
      else if (item.id === 'rezka_pryamaya') description = `${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`;
      else if (item.id === 'lak_folga') description = `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²`;
      else description = item.details || '';
      return detailRow(item.group_label || item.label || item.id, description, item.cost);
    }).join('');
  }

  function renderFilmResult(result) {
    const root = $('#filmResult'); if (!root) return;
    const s = result.selection || {};
    if (!state.admin || !result.admin) {
      root.innerHTML = `<div class="card quote-card">
        <div class="eyebrow">Коммерческое предложение</div>
        <h2>Печать на плёнке</h2>
        ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.')}
        <div class="quote-grid">
          <div><span>Материал</span><strong>${escapeHtml(s.material)}</strong></div>
          <div><span>Качество</span><strong>${escapeHtml(s.quality)}</strong></div>
          <div><span>Размер</span><strong>${formatInt(s.width_mm)}×${formatInt(s.height_mm)} мм</strong></div>
          <div><span>Тираж</span><strong>${formatInt(s.quantity)} шт.</strong></div>
          <div><span>Срок</span><strong>${formatMoney(result.lead_time_days).replace(',00','')} дн.</strong></div>
          <div><span>Постобработка</span><strong>${filmPostText(s.post_processing)}</strong></div>
        </div>
        ${copyTemplateButtonHtml('film','filmCopyBtn')}
      </div>`;
      bindCopyTemplateControl('film','filmCopyBtn',result,filmCopyContext,filmFallbackText);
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
          ${filmPostAdminRows(c.postprocessing)}
          ${detailRow('Итого себестоимость', `рулон ${formatInt(layout.roll_width_mm)} мм · подача ${formatInt(layout.feed_length_mm)} мм`, costs.supplier_cost, true)}
        </div></div>
        <div><h3>Финансовая сводка</h3><div class="detail-table">
          ${detailRow('Цена до округления', '', costs.manager_price_raw)}
          ${detailRow('Налог', '', costs.tax)}
          ${detailRow('Цена реализации', '', costs.manager_price, true)}
        </div></div>
      </div>
      ${candidates.length > 1 ? `<h3>Сравнение предложений</h3><div class="table-wrap"><table><thead><tr><th>Поставщик</th><th>Рулон</th><th>Срок</th><th>Себестоимость</th><th>Цена клиенту</th></tr></thead><tbody>${candidates.map(x => `<tr><td>${escapeHtml(x.supplier?.name || '')}</td><td>${formatInt(x.layout?.roll_width_mm)} мм</td><td>${formatMoney(x.supplier?.lead_time_days).replace(',00','')} дн.</td><td>${formatMoney(x.costs?.supplier_cost)} ₽</td><td><strong>${formatMoney(x.costs?.manager_price)} ₽</strong></td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="markup-control"><div><strong>Наценка</strong><span>По конфигурации: ${formatMoney(costs.default_markup_percent).replace(',00','')}%</span></div><div class="markup-slider-row"><input id="filmMarkupSlider" type="range" min="${Number(state.filmMeta?.markup_slider?.min ?? 0)}" max="${Number(state.filmMeta?.markup_slider?.max ?? 150)}" step="${Number(state.filmMeta?.markup_slider?.step ?? 1)}" value="${Number(costs.markup_percent || 0)}"><input id="filmMarkupNumber" type="number" min="0" max="300" step="1" value="${Number(costs.markup_percent || 0)}"><span>%</span><button id="filmMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div></div>
      ${copyTemplateButtonHtml('film','filmCopyBtn')}
    </div>`;
    bindFilmAdminResult(result);
  }

  function bindFilmAdminResult(result) { bindAdminResult(CALCULATORS.film, result, filmCopyContext, filmFallbackText); }

  function filmCopyContext(result){return commonWideCopyContext('Печать на плёнке',result);}
  function filmFallbackText(result) { return wideFallbackText(filmCopyContext(result)); }


