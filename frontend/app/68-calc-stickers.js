  async function openStickerCalculator() {
    showView('stickers');
    if (!state.stickerMeta) await loadStickerMeta(false);
  }

  async function loadStickerMeta(preserve = false) {
    const result = $('#stickersResult');
    const previous = preserve && state.stickerMeta ? collectStickerParams() : null;
    if (result && !preserve) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=stickers' });
      state.stickerMeta = data.meta;
      renderStickerMeta(data.meta, previous);
      window.setTimeout(() => scheduleStickerRecalc(), 0);
      if (state.stickerHasCalculated && preserve) await calculateStickers(false);
      else if (result && !preserve) result.innerHTML = '<div class="card result-empty"><strong>Стикеры готовы к расчёту.</strong><span>Выберите материал, качество, режим расчёта и размер стикера.</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    }
  }

  function stickerCurrentMaterial() {
    const id = $('#stickersMaterial')?.value || '';
    return (state.stickerMeta?.materials || []).find(x => x.id === id) || null;
  }

  function populateStickerMaterials(selected = '') {
    const rows = state.stickerMeta?.materials || [];
    const el = $('#stickersMaterial'); if (!el) return;
    const current = selected || el.value;
    el.innerHTML = rows.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('');
    if (rows.some(x => x.id === current)) el.value = current;
    else if (rows[0]) el.value = rows[0].id;
  }

  function populateStickerQualities(selected = '') {
    const material = stickerCurrentMaterial();
    const rows = material?.qualities || [];
    const el = $('#stickersQuality'); if (!el) return;
    const current = selected || el.value;
    el.innerHTML = rows.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('');
    if (rows.some(x => x.id === current)) el.value = current;
    else if (rows[0]) el.value = rows[0].id;
    updateStickerExtraVisibility();
  }

  function renderStickerMeta(meta, previous = null) {
    const d = meta.defaults || {};
    populateStickerMaterials(previous?.material_id || '');
    populateStickerQualities(previous?.quality_id || d.quality_id || '');
    $('#stickersMode').value = previous?.calculation_mode || d.calculation_mode || 'area';
    $('#stickersArea').min = String(d.min_area_m2 ?? 0.5);
    $('#stickersArea').step = String(d.area_step_m2 ?? 0.1);
    $('#stickersArea').value = String(previous?.print_area_m2 ?? d.print_area_m2 ?? 1);
    $('#stickersRequiredQuantity').value = String(previous?.required_quantity ?? d.required_quantity ?? 100);
    $('#stickersWidth').value = String(previous?.sticker_width_mm ?? d.sticker_width_mm ?? 50);
    $('#stickersHeight').value = String(previous?.sticker_height_mm ?? d.sticker_height_mm ?? 50);
    $('#stickersExtraLamination').checked = !!previous?.extra_lamination;
    $('#stickersLakFolga').checked = !!previous?.lak_folga;
    updateStickerModeVisibility();
    updateStickerExtraVisibility();
    updateStickerLayoutPreview();
  }

  function stickerOption(id) {
    return (state.stickerMeta?.extra_options || []).find(x => x.id === id) || null;
  }

  function stickerOptionAllowed(option, materialId, qualityId) {
    if (!option) return false;
    if (Array.isArray(option.materials) && option.materials.length && !option.materials.includes(materialId)) return false;
    if (Array.isArray(option.qualities) && option.qualities.length && !option.qualities.includes(qualityId)) return false;
    if (option.quality_prefix && !String(qualityId).startsWith(String(option.quality_prefix))) return false;
    return true;
  }

  function updateStickerExtraVisibility() {
    const material = $('#stickersMaterial')?.value || '';
    const quality = $('#stickersQuality')?.value || '';
    const lam = stickerOption('extra_lamination');
    const lak = stickerOption('lak_folga');
    const lamAllowed = stickerOptionAllowed(lam, material, quality);
    const lakAllowed = stickerOptionAllowed(lak, material, quality);
    $('#stickersLaminationRow')?.classList.toggle('hidden', !lamAllowed);
    $('#stickersLaminationHint')?.classList.toggle('hidden', !lamAllowed);
    $('#stickersLakRow')?.classList.toggle('hidden', !lakAllowed);
    $('#stickersLakHint')?.classList.toggle('hidden', !lakAllowed);
    if (!lamAllowed && $('#stickersExtraLamination')) $('#stickersExtraLamination').checked = false;
    if (!lakAllowed && $('#stickersLakFolga')) $('#stickersLakFolga').checked = false;

    const limit = Number(state.stickerMeta?.defaults?.small_sticker_limit_mm ?? 20);
    const width = Number($('#stickersWidth')?.value || 0);
    const height = Number($('#stickersHeight')?.value || 0);
    const small = width > 0 && height > 0 && (width < limit || height < limit);
    $('#stickersSmallHint')?.classList.toggle('hidden', !small);
    if (small && $('#stickersSmallHint')) $('#stickersSmallHint').textContent = `Мелкий стикер: одна из сторон меньше ${formatMoney(limit).replace(',00','')} мм. Доплата добавится автоматически.`;
  }

  function updateStickerModeVisibility() {
    const mode = $('#stickersMode')?.value || 'area';
    $('#stickersAreaRow')?.classList.toggle('hidden', mode !== 'area');
    $('#stickersQuantityRow')?.classList.toggle('hidden', mode !== 'quantity');
  }

  function stickerRoundAreaUp(area) {
    const d = state.stickerMeta?.defaults || {};
    const min = Number(d.min_area_m2 ?? 0.5);
    const step = Number(d.area_step_m2 ?? 0.1) || 0.1;
    const source = Math.max(min, Number(area || min));
    return Math.ceil((source - 1e-9) / step) * step;
  }

  function stickerGridByArea(roll, feed, width, height, gap, rotated) {
    const cellWidth = width + gap;
    const cellHeight = height + gap;
    const columns = Math.max(0, Math.floor(((roll - gap) + 0.0001) / cellWidth));
    const rows = Math.max(0, Math.floor(((feed - gap) + 0.0001) / cellHeight));
    return { rotated, cell_width_mm:cellWidth, cell_height_mm:cellHeight, sticker_draw_width_mm:width, sticker_draw_height_mm:height, columns, rows, count:columns * rows };
  }

  function stickerGridByQuantity(roll, width, height, gap, required, rotated) {
    const cellWidth = width + gap;
    const cellHeight = height + gap;
    const columns = Math.max(0, Math.floor(((roll - gap) + 0.0001) / cellWidth));
    const rows = columns > 0 ? Math.ceil(required / columns) : 0;
    const feed = rows > 0 ? rows * height + (rows + 1) * gap : 0;
    return { rotated, cell_width_mm:cellWidth, cell_height_mm:cellHeight, sticker_draw_width_mm:width, sticker_draw_height_mm:height, columns, rows, count:columns * rows, feed_length_mm:feed, raw_area_m2:roll * feed / 1000000 };
  }

  function finalizeStickerQuantityLayout(layout, opts) {
    const rawArea = Number(layout.raw_area_m2 || 0);
    const area = stickerRoundAreaUp(Math.max(opts.minArea, rawArea));
    const feed = area * 1000000 / opts.roll;
    const paidRows = layout.columns > 0 ? Math.floor((feed + 0.0001) / Math.max(0.0001, layout.cell_height_mm)) : 0;
    const rows = Math.max(layout.rows || 0, paidRows);
    return { ...layout, area_m2:area, raw_area_m2:rawArea, raw_feed_length_mm:layout.feed_length_mm || 0, raw_rows:layout.rows || 0, min_area_applied:rawArea < opts.minArea, feed_length_mm:feed, rows, count:layout.columns * rows };
  }

  function currentStickerLayout() {
    const d = state.stickerMeta?.defaults || {};
    const mode = $('#stickersMode')?.value || 'area';
    const roll = Number(d.roll_width_mm ?? 1000);
    const gap = Number(d.sticker_gap_mm ?? 2.5);
    const minArea = Number(d.min_area_m2 ?? 0.5);
    const width = Math.max(1, Number($('#stickersWidth')?.value || d.sticker_width_mm || 50));
    const height = Math.max(1, Number($('#stickersHeight')?.value || d.sticker_height_mm || 50));
    if (mode === 'quantity') {
      const required = Math.max(1, Math.ceil(Number($('#stickersRequiredQuantity')?.value || d.required_quantity || 100)));
      const opts = { roll, gap, minArea, required };
      const normal = finalizeStickerQuantityLayout(stickerGridByQuantity(roll,width,height,gap,required,false), opts);
      const rotated = finalizeStickerQuantityLayout(stickerGridByQuantity(roll,height,width,gap,required,true), opts);
      const candidates = [normal,rotated].filter(x => x.columns > 0 && x.rows > 0).sort((a,b) => a.area_m2-b.area_m2 || b.count-a.count || a.raw_area_m2-b.raw_area_m2 || Number(a.rotated)-Number(b.rotated));
      const best = candidates[0] || normal;
      return { ...best, mode:'quantity', mode_label:'По количеству', min_area_m2:minArea, roll_width_mm:roll, sticker_width_mm:width, sticker_height_mm:height, gap_mm:gap, requested_quantity:required, extra_quantity:Math.max(0,(best.count||0)-required) };
    }
    const rawArea = Number($('#stickersArea')?.value || d.print_area_m2 || 1);
    const area = stickerRoundAreaUp(Math.max(minArea, rawArea));
    const feed = area * 1000000 / roll;
    const normal = stickerGridByArea(roll,feed,width,height,gap,false);
    const rotated = stickerGridByArea(roll,feed,height,width,gap,true);
    const best = rotated.count > normal.count ? rotated : normal;
    return { ...best, mode:'area', mode_label:'По площади', input_area_m2:Math.max(minArea,rawArea), area_m2:area, min_area_m2:minArea, min_area_applied:rawArea < minArea, roll_width_mm:roll, feed_length_mm:feed, sticker_width_mm:width, sticker_height_mm:height, gap_mm:gap, requested_quantity:null, extra_quantity:0 };
  }

  function updateStickerLayoutPreview() {
    const root = $('#stickersLayoutPreview'); if (!root || !state.stickerMeta) return;
    updateStickerModeVisibility();
    updateStickerExtraVisibility();
    const l = currentStickerLayout();
    const countText = l.mode === 'quantity'
      ? `Нужно ${formatInt(l.requested_quantity)} шт. · получится ${formatInt(l.count)} шт.${l.extra_quantity ? ` · добор +${formatInt(l.extra_quantity)} шт.` : ''}`
      : `На площади получится примерно ${formatInt(l.count)} шт.`;
    root.innerHTML = `
      <div class="form-section-title">Раскладка</div>
      <div class="sticker-preview-grid">
        <div><span>Оплачиваемая площадь</span><strong>${formatMoney(l.area_m2)} м²</strong></div>
        <div><span>Полотно</span><strong>${formatInt(l.roll_width_mm)}×${formatInt(l.feed_length_mm)} мм</strong></div>
        <div><span>Раскладка</span><strong>${formatInt(l.columns)} × ${formatInt(l.rows)}</strong></div>
        <div><span>Стикеров</span><strong>${formatInt(l.count)} шт.</strong></div>
      </div>
      <div class="hint">${escapeHtml(countText)} · ${l.rotated ? 'макет повернут для лучшей раскладки' : 'без поворота'}${l.min_area_applied ? ' · применён минимум 0,5 м²' : ''}.</div>`;
  }

  function collectStickerParams() {
    const params = {
      material_id: $('#stickersMaterial')?.value || '',
      quality_id: $('#stickersQuality')?.value || '',
      calculation_mode: $('#stickersMode')?.value || 'area',
      print_area_m2: Number($('#stickersArea')?.value || 0),
      required_quantity: Number($('#stickersRequiredQuantity')?.value || 0),
      sticker_width_mm: Number($('#stickersWidth')?.value || 0),
      sticker_height_mm: Number($('#stickersHeight')?.value || 0),
      extra_lamination: !!$('#stickersExtraLamination')?.checked,
      lak_folga: !!$('#stickersLakFolga')?.checked,
    };
    if (state.admin && state.stickerMarkupOverride !== null) params.main_markup_percentage = state.stickerMarkupOverride;
    return params;
  }

  function scheduleStickerRecalc() { scheduleCalculation(CALCULATORS.stickers); }

  async function calculateStickers(showErrors = true) { return runCalculation(CALCULATORS.stickers, showErrors); }

  function stickerExtrasText(items) {
    return (items || []).length ? items.map(x => escapeHtml(x.label || x.id)).join(', ') : 'Без дополнительных условий';
  }

  function renderStickerResult(result) {
    const root = $('#stickersResult'); if (!root) return;
    const s = result.selection || {}, l = result.layout || {};
    if (!state.admin || !result.admin) {
      root.innerHTML = `<div class="card quote-card">
        <div class="eyebrow">Коммерческое предложение</div>
        <h2>Печать стикеров</h2>
        ${quotePricingHtml(result.selling_price, result.price_per_sticker, 'стикер', 'по фактической раскладке')}
        <div class="quote-grid">
          <div><span>Материал</span><strong>${escapeHtml(s.material)}</strong></div>
          <div><span>Качество</span><strong>${escapeHtml(s.quality)}</strong></div>
          <div><span>Площадь</span><strong>${formatMoney(s.area_m2)} м²</strong></div>
          <div><span>Размер стикера</span><strong>${formatMoney(s.sticker_width_mm).replace(',00','')}×${formatMoney(s.sticker_height_mm).replace(',00','')} мм</strong></div>
          <div><span>Раскладка</span><strong>${formatInt(l.columns)} × ${formatInt(l.rows)} · ${formatInt(s.count)} шт.</strong></div>
          <div><span>Срок</span><strong>${formatMoney(result.lead_time_days).replace(',00','')} дн.</strong></div>
          ${s.requested_quantity ? `<div><span>Требуется</span><strong>${formatInt(s.requested_quantity)} шт.</strong></div>` : ''}
          <div><span>Дополнительно</span><strong>${stickerExtrasText(s.extras)}</strong></div>
        </div>
        ${copyTemplateButtonHtml('stickers','stickersCopyBtn')}
      </div>`;
      bindCopyTemplateControl('stickers','stickersCopyBtn',result,stickerCopyContext,stickerFallbackText);
      return;
    }

    const a = result.admin || {}, costs = a.costs || {}, q = a.quality || {}, supplier = a.supplier || {};
    const extraRows = (a.extras || []).map(item => detailRow(item.label || item.id, `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²${item.details ? ` · ${item.details}` : ''}`, item.cost)).join('');
    root.innerHTML = `<div class="card admin-result-card">
      <div class="result-head"><div><div class="eyebrow">Администратор · Стикеры</div><h2>${escapeHtml(s.material)} · ${escapeHtml(s.quality)}</h2><div class="muted">${escapeHtml(supplier.name || '')} · срок ${formatMoney(supplier.lead_time_days).replace(',00','')} дн.</div></div>${adminClientPriceHtml(result, result.price_per_sticker, 'стикер')}</div>
      <div class="result-stats">
        <div><span>Себестоимость</span><strong>${formatMoney(costs.supplier_cost)} ₽</strong>${adminUnitCostHtml(costs.supplier_cost, s.count, 'стикер')}</div>
        <div><span>Наценка</span><strong>${formatMoney(costs.markup_amount)} ₽</strong><small>${formatMoney(costs.markup_percent).replace(',00','')}%</small></div>
        <div><span>Площадь / тираж</span><strong>${formatMoney(s.area_m2)} м²</strong><small>${formatInt(s.count)} стикеров</small></div>
        <div><span>Чистая прибыль</span><strong>${formatMoney(costs.profit)} ₽</strong><small>налог ${formatMoney(Number(costs.tax_rate || 0) * 100).replace(',00','')}%</small></div>
      </div>
      <div class="admin-columns">
        <div><h3>Детализация себестоимости</h3><div class="detail-table">
          ${detailRow('Печать', `${formatMoney(s.area_m2)} м² × ${formatMoney(q.price_m2)} ₽/м²`, costs.print_cost)}
          ${extraRows}
          ${detailRow('Итого себестоимость', `полотно ${formatInt(l.roll_width_mm)} мм · подача ${formatInt(l.feed_length_mm)} мм`, costs.supplier_cost, true)}
        </div></div>
        <div><h3>Финансовая сводка</h3><div class="detail-table">
          ${detailRow('Цена до округления', '', costs.manager_price_raw)}
          ${detailRow('Налог', '', costs.tax)}
          ${detailRow('Цена реализации', '', costs.manager_price, true)}
        </div></div>
      </div>
      <div class="card sticker-admin-layout">
        <h3>Раскладка</h3>
        <div class="sticker-preview-grid">
          <div><span>Полотно</span><strong>${formatInt(l.roll_width_mm)}×${formatInt(l.feed_length_mm)} мм</strong></div>
          <div><span>Ячейка</span><strong>${formatMoney(l.cell_width_mm).replace(',00','')}×${formatMoney(l.cell_height_mm).replace(',00','')} мм</strong></div>
          <div><span>Ряды</span><strong>${formatInt(l.columns)} × ${formatInt(l.rows)}</strong></div>
          <div><span>Итого</span><strong>${formatInt(l.count)} шт.</strong></div>
        </div>
      </div>
      <div class="markup-control"><div><strong>Наценка</strong><span>По конфигурации: ${formatMoney(costs.default_markup_percent).replace(',00','')}%</span></div><div class="markup-slider-row"><input id="stickersMarkupSlider" type="range" min="${Number(state.stickerMeta?.markup_slider?.min ?? 0)}" max="${Number(state.stickerMeta?.markup_slider?.max ?? 150)}" step="${Number(state.stickerMeta?.markup_slider?.step ?? 1)}" value="${Number(costs.markup_percent || 0)}"><input id="stickersMarkupNumber" type="number" min="0" max="300" step="1" value="${Number(costs.markup_percent || 0)}"><span>%</span><button id="stickersMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div></div>
      ${copyTemplateButtonHtml('stickers','stickersCopyBtn')}
    </div>`;
    bindStickerAdminResult(result);
  }

  function bindStickerAdminResult(result) { bindAdminResult(CALCULATORS.stickers, result, stickerCopyContext, stickerFallbackText); }

  function stickerCopyContext(result){const s=result.selection||{},l=result.layout||{};return {title:'Печать стикеров',material:s.material||'',quality:s.quality||'',sticker_size:`${s.sticker_width_mm}×${s.sticker_height_mm} мм`,area:`${s.area_m2} м²`,requested_quantity:s.requested_quantity?`Нужно: ${s.requested_quantity} шт.`:'',layout_count:`${s.count} шт. (${l.columns} × ${l.rows})`,extras:(s.extras||[]).length?(s.extras||[]).map(x=>x.label||x.id).join(', '):'без дополнительных условий',lead_time:`${result.lead_time_days} дн.`,total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_sticker)} ₽`};}
  function stickerFallbackText(result){const c=stickerCopyContext(result);return [c.title,`Материал: ${c.material}`,`Качество: ${c.quality}`,`Размер стикера: ${c.sticker_size}`,`Площадь: ${c.area}`,c.requested_quantity,`По раскладке: ${c.layout_count}`,`Дополнительно: ${c.extras}`,`Срок: ${c.lead_time}`,`Стоимость: ${c.total}`,`Цена за стикер: ${c.unit_price}`].filter(Boolean).join('\n');}

