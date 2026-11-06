  async function openBannerCalculator() {
    showView('banner');
    if (!state.bannerMeta) await loadBannerMeta(false);
  }

  async function loadBannerMeta(preserve = false) {
    const previous = preserve && state.bannerMeta ? collectBannerParams() : null;
    if (!preserve) setQuoteStatus('banner', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=banner' });
      state.bannerMeta = data.meta;
      renderBannerMeta(data.meta, previous);
      window.setTimeout(() => scheduleBannerRecalc(), 0);
      if (state.bannerHasCalculated && preserve) await calculateBanner(false);
    } catch (e) { setQuoteStatus('banner', 'error', `Не удалось загрузить настройки: ${e.message}`); }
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
    renderExtraServices('banner', meta, () => scheduleBannerRecalc());
    if (previous?.logistics) setExtraServices('banner', previous.logistics);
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
    params.logistics = selectedExtraServices('banner');
    if (state.admin && state.bannerMarkupOverride !== null) params.main_markup_percentage = state.bannerMarkupOverride;
    return params;
  }
  function scheduleBannerRecalc() { scheduleCalculation(CALCULATORS.banner); }
  async function calculateBanner(showErrors = true) { return runCalculation(CALCULATORS.banner, showErrors); }
  function bannerPostAdminRows(items) {
    return (items||[]).map(item=>{
      let description='';
      if(item.id==='rezka_pryamaya'||item.id==='prokleyka'||item.id==='skleyka_image') description=`${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`;
      else if(item.id==='luvers') description=`${formatInt(item.count)} шт. × ${formatMoney(item.price_per_item)} ₽${item.details ? ' · '+item.details : ''}`;
      else description=item.details||'';
      return [item.group_label||item.label||item.id, description, item.cost];
    });
  }
  function renderBannerResult(result) {
    renderCalcResult(CALCULATORS.banner, result, wideModel(result, state.bannerMeta, bannerCopyContext, bannerPostAdminRows));
  }
  function bannerCopyContext(result){return commonWideCopyContext('Баннеры',result);}


