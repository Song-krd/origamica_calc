  async function openBannerCalculator() {
    showView('banner');
    if (!state.bannerMeta) await loadBannerMeta(false);
  }

  async function loadBannerMeta(preserve = false) {
    const result = $('#bannerResult');
    const previous = preserve && state.bannerMeta ? collectBannerParams() : null;
    if (result && !preserve) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=banner' });
      state.bannerMeta = data.meta;
      renderBannerMeta(data.meta, previous);
      window.setTimeout(() => scheduleBannerRecalc(), 0);
      if (state.bannerHasCalculated && preserve) await calculateBanner(false);
      else if (result && !preserve) result.innerHTML = '<div class="card result-empty"><strong>Баннеры готовы к расчёту.</strong><span>Выберите материал, качество, размер и постобработку.</span></div>';
    } catch (e) { if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`; }
  }

  function bannerMaterialRows() {
    const rows = state.bannerMeta?.materials || [];
    if (!state.admin || $('#bannerSupplierMode')?.value !== 'manual') return rows;
    const sid = $('#bannerSupplier')?.value || '';
    return rows.filter(row => !!row.by_supplier?.[sid]);
  }

  function bannerCurrentMaterial() {
    const id = $('#bannerMaterial')?.value || '';
    return (state.bannerMeta?.materials || []).find(x => x.id === id) || null;
  }

  function bannerQualityRows() {
    const material = bannerCurrentMaterial(); if (!material) return [];
    if (state.admin && $('#bannerSupplierMode')?.value === 'manual') return material.by_supplier?.[$('#bannerSupplier')?.value || '']?.qualities || [];
    return material.qualities || [];
  }

  function renderBannerMeta(meta, previous = null) {
    const d = meta.defaults || {}, limits = meta.limits || {};
    if (state.admin) {
      fillFilmSelect('#bannerSupplierMode', meta.supplier_modes || [], previous?.supplier_mode || d.supplier_mode || 'auto_cheapest');
      fillFilmSelect('#bannerSupplier', meta.suppliers || [], previous?.supplier_id || '');
    } else {
      $('#bannerSupplierMode').innerHTML = '<option value="auto_cheapest">Авто</option>';
      $('#bannerSupplier').innerHTML = '';
    }
    $('#bannerWidth').min = limits.min_width_mm ?? 1; $('#bannerWidth').max = limits.max_width_mm ?? 100000;
    $('#bannerHeight').min = limits.min_height_mm ?? 1; $('#bannerHeight').max = limits.max_height_mm ?? 100000;
    $('#bannerQuantity').max = limits.max_quantity ?? 10000;
    $('#bannerWidth').value = String(previous?.width_mm ?? d.width_mm ?? 1000);
    $('#bannerHeight').value = String(previous?.height_mm ?? d.height_mm ?? 1000);
    $('#bannerQuantity').value = String(previous?.quantity ?? d.quantity ?? 1);
    populateBannerMaterials(previous?.material_id || '');
    populateBannerQualities(previous?.quality_id || '');
    const services = previous?.services || {};
    $('#bannerRezka').checked = !!services.rezka_pryamaya;
    $('#bannerSkleyka').checked = !!services.skleyka_image;
    $('#bannerLuvers').checked = !!services.luvers;
    $('#bannerLuversMode').value = Number(services.luvers_manual || 0) > 0 ? 'manual_count' : ((Number(services.luvers_step || meta.luvers_step_mm) !== Number(meta.luvers_step_mm)) ? 'custom_step' : 'default_step');
    $('#bannerLuversStep').value = String(services.luvers_step || meta.luvers_step_mm || 300);
    $('#bannerLuversManual').value = String(services.luvers_manual || 0);
    $$('.banner-prokleyka-side').forEach(el => { el.checked = (services.prokleyka_sides || []).includes(el.value); });
    const ops = new Set((meta.operations || []).map(x => x.id));
    $('#bannerRezkaRow')?.classList.toggle('hidden', !ops.has('rezka_pryamaya'));
    $('#bannerSkleykaRow')?.classList.toggle('hidden', !ops.has('skleyka_image'));
    $('#bannerProkleykaRow')?.classList.toggle('hidden', !ops.has('prokleyka'));
    $('#bannerLuversRow')?.classList.toggle('hidden', !ops.has('luvers'));
    updateBannerContext(); updateBannerLuversVisibility();
  }

  function populateBannerMaterials(selected = '') {
    const rows = bannerMaterialRows();
    fillFilmSelect('#bannerMaterial', rows, selected || $('#bannerMaterial')?.value || '');
  }
  function populateBannerQualities(selected = '') { fillFilmSelect('#bannerQuality', bannerQualityRows(), selected || $('#bannerQuality')?.value || ''); }
  function updateBannerContext() {
    const manual = state.admin && $('#bannerSupplierMode')?.value === 'manual';
    $('#bannerSupplierRow')?.classList.toggle('hidden', !manual);
    populateBannerMaterials(); populateBannerQualities();
  }
  function updateBannerLuversVisibility() {
    const enabled = !!$('#bannerLuvers')?.checked;
    $('#bannerLuversControls')?.classList.toggle('hidden', !enabled);
    const mode = $('#bannerLuversMode')?.value || 'default_step';
    $('#bannerLuversStepRow')?.classList.toggle('hidden', !enabled || mode !== 'custom_step');
    $('#bannerLuversManualRow')?.classList.toggle('hidden', !enabled || mode !== 'manual_count');
  }

  function collectBannerParams() {
    const luvers = !!$('#bannerLuvers')?.checked, mode = $('#bannerLuversMode')?.value || 'default_step';
    const services = {
      rezka_pryamaya: !!$('#bannerRezka')?.checked,
      skleyka_image: !!$('#bannerSkleyka')?.checked,
      prokleyka_sides: $$('.banner-prokleyka-side:checked').map(x => x.value),
      luvers,
      luvers_step: luvers && mode === 'custom_step' ? Number($('#bannerLuversStep')?.value || state.bannerMeta?.luvers_step_mm || 300) : Number(state.bannerMeta?.luvers_step_mm || 300),
      luvers_manual: luvers && mode === 'manual_count' ? Number($('#bannerLuversManual')?.value || 0) : 0,
    };
    const params = {
      supplier_mode: state.admin ? ($('#bannerSupplierMode')?.value || 'auto_cheapest') : 'auto_cheapest',
      supplier_id: state.admin && $('#bannerSupplierMode')?.value === 'manual' ? ($('#bannerSupplier')?.value || '') : '',
      material_id: $('#bannerMaterial')?.value || '', quality_id: $('#bannerQuality')?.value || '',
      width_mm: Number($('#bannerWidth')?.value || 0), height_mm: Number($('#bannerHeight')?.value || 0), quantity: Number($('#bannerQuantity')?.value || 0), services,
    };
    if (state.admin && state.bannerMarkupOverride !== null) params.main_markup_percentage = state.bannerMarkupOverride;
    return params;
  }
  function scheduleBannerRecalc() { scheduleCalculation(CALCULATORS.banner); }
  async function calculateBanner(showErrors = true) { return runCalculation(CALCULATORS.banner, showErrors); }
  function bannerPostText(items) { return widePostText(items); }
  function bannerPostAdminRows(items) {
    return (items||[]).map(item=>{
      let description='';
      if(item.id==='rezka_pryamaya'||item.id==='prokleyka'||item.id==='skleyka_image') description=`${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`;
      else if(item.id==='luvers') description=`${formatInt(item.count)} шт. × ${formatMoney(item.price_per_item)} ₽${item.details ? ' · '+escapeHtml(item.details) : ''}`;
      else description=item.details||'';
      return detailRow(item.group_label||item.label||item.id, description, item.cost);
    }).join('');
  }
  function renderBannerResult(result) {
    const root=$('#bannerResult'); if(!root)return; const s=result.selection||{};
    if(!state.admin||!result.admin){ root.innerHTML=`<div class="card quote-card"><div class="eyebrow">Коммерческое предложение</div><h2>Баннеры</h2>${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.')}<div class="quote-grid"><div><span>Материал</span><strong>${escapeHtml(s.material)}</strong></div><div><span>Качество</span><strong>${escapeHtml(s.quality)}</strong></div><div><span>Размер</span><strong>${formatInt(s.width_mm)}×${formatInt(s.height_mm)} мм</strong></div><div><span>Тираж</span><strong>${formatInt(s.quantity)} шт.</strong></div><div><span>Срок</span><strong>${formatMoney(result.lead_time_days).replace(',00','')} дн.</strong></div><div><span>Постобработка</span><strong>${bannerPostText(s.post_processing)}</strong></div></div>${copyTemplateButtonHtml('banner','bannerCopyBtn')}</div>`; bindCopyTemplateControl('banner','bannerCopyBtn',result,bannerCopyContext,bannerFallbackText); return; }
    const a=result.admin||{},c=a.selected||{},costs=c.costs||{},layout=c.layout||{},areas=c.areas||{},supplier=c.supplier||{},candidates=a.candidates||[];
    root.innerHTML=`<div class="card admin-result-card"><div class="result-head"><div><div class="eyebrow">Администратор · WideformatCore</div><h2>${escapeHtml(s.material)} · ${escapeHtml(s.quality)}</h2><div class="muted">${escapeHtml(supplier.name||'')} · срок ${formatMoney(supplier.lead_time_days).replace(',00','')} дн.</div></div>${adminClientPriceHtml(result)}</div><div class="result-stats"><div><span>Себестоимость</span><strong>${formatMoney(costs.supplier_cost)} ₽</strong>${adminUnitCostHtml(costs.supplier_cost, s.quantity)}</div><div><span>Наценка</span><strong>${formatMoney(costs.markup_amount)} ₽</strong><small>${formatMoney(costs.markup_percent).replace(',00','')}%</small></div><div><span>Рулон</span><strong>${formatInt(layout.roll_width_mm)} мм</strong><small>${layout.paneling ? `${formatInt(layout.panel_count)} полотна` : (layout.rotated?'с поворотом':'без поворота')}</small></div><div><span>Чистая прибыль</span><strong>${formatMoney(costs.profit)} ₽</strong><small>налог ${formatMoney(Number(costs.tax_rate||0)*100).replace(',00','')}%</small></div></div><div class="admin-columns"><div><h3>Детализация себестоимости</h3><div class="detail-table">${detailRow('Печать',`${formatMoney(areas.print_area_m2)} м² × ${formatMoney(c.quality?.price_m2)} ₽/м²`,costs.print_cost)}${Number(areas.waste_area_m2||0)>0?detailRow('Перерасход полотна',`${formatMoney(areas.waste_area_m2)} м²`,costs.waste_cost):''}${bannerPostAdminRows(c.postprocessing)}${detailRow('Итого себестоимость',`рулон ${formatInt(layout.roll_width_mm)} мм · подача ${formatInt(layout.feed_length_mm)} мм`,costs.supplier_cost,true)}</div></div><div><h3>Финансовая сводка</h3><div class="detail-table">${detailRow('Цена до округления','',costs.manager_price_raw)}${detailRow('Налог','',costs.tax)}${detailRow('Цена реализации','',costs.manager_price,true)}</div></div></div>${candidates.length>1?`<h3>Сравнение предложений</h3><div class="table-wrap"><table><thead><tr><th>Поставщик</th><th>Рулон</th><th>Срок</th><th>Себестоимость</th><th>Цена клиенту</th></tr></thead><tbody>${candidates.map(x=>`<tr><td>${escapeHtml(x.supplier?.name||'')}</td><td>${formatInt(x.layout?.roll_width_mm)} мм</td><td>${formatMoney(x.supplier?.lead_time_days).replace(',00','')} дн.</td><td>${formatMoney(x.costs?.supplier_cost)} ₽</td><td><strong>${formatMoney(x.costs?.manager_price)} ₽</strong></td></tr>`).join('')}</tbody></table></div>`:''}<div class="markup-control"><div><strong>Наценка</strong><span>По конфигурации: ${formatMoney(costs.default_markup_percent).replace(',00','')}%</span></div><div class="markup-slider-row"><input id="bannerMarkupSlider" type="range" min="${Number(state.bannerMeta?.markup_slider?.min??0)}" max="${Number(state.bannerMeta?.markup_slider?.max??150)}" step="${Number(state.bannerMeta?.markup_slider?.step??1)}" value="${Number(costs.markup_percent||0)}"><input id="bannerMarkupNumber" type="number" min="0" max="300" step="1" value="${Number(costs.markup_percent||0)}"><span>%</span><button id="bannerMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div></div>${copyTemplateButtonHtml('banner','bannerCopyBtn')}</div>`;
    bindBannerAdminResult(result);
  }
  function bindBannerAdminResult(result) { bindAdminResult(CALCULATORS.banner, result, bannerCopyContext, bannerFallbackText); }
  function bannerCopyContext(result){return commonWideCopyContext('Баннеры',result);}
  function bannerFallbackText(result) { return wideFallbackText(bannerCopyContext(result)); }


