  function renderBannerMeta(meta, previous = null) {
    renderExtraServices('banner', meta, () => scheduleBannerRecalc());
    if (previous?.logistics) setExtraServices('banner', previous.logistics);
    renderWideSupplierFields('banner', meta, previous);
    renderWideSizeFields('banner', meta, previous);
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
    const rows = wideMaterialRows('banner');
    fillSelect('#bannerMaterial', rows, selected || $('#bannerMaterial')?.value || '');
  }
  function populateBannerQualities(selected = '') { fillSelect('#bannerQuality', wideQualityRows('banner'), selected || $('#bannerQuality')?.value || ''); }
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


