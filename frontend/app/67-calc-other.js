  function renderOtherMeta(meta, previous = null) {
    renderExtraServices('other', meta, () => scheduleOtherRecalc());
    if (previous?.logistics) setExtraServices('other', previous.logistics);
    renderWideSupplierFields('other', meta, previous);
    renderWideSizeFields('other', meta, previous);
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
    const rows = wideMaterialRows('other');
    const el = $('#otherMaterial'); if (!el) return;
    fillSelect('#otherMaterial', rows, selected || el.value);
  }

  function populateOtherQualities(selected = '') {
    const rows = wideQualityRows('other');
    const el = $('#otherQuality'); if (!el) return;
    fillSelect('#otherQuality', rows, selected || el.value);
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
    params.logistics = selectedExtraServices('other');
    if (state.admin && state.otherMarkupOverride !== null) params.main_markup_percentage = state.otherMarkupOverride;
    return params;
  }

  function scheduleOtherRecalc() { scheduleCalculation(CALCULATORS.other); }

  async function calculateOther(showErrors = true) { return runCalculation(CALCULATORS.other, showErrors); }


  function otherPostAdminRows(items) {
    return (items || []).map(item => {
      const description = item.id === 'rezka_pryamaya'
        ? `${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`
        : (item.details || '');
      return [item.group_label || item.label || item.id, description, item.cost];
    });
  }

  function renderOtherResult(result) {
    renderCalcResult(CALCULATORS.other, result, wideModel(result, state.otherMeta, otherCopyContext, otherPostAdminRows));
  }

  function otherCopyContext(result){return commonWideCopyContext('Прочее',result);}



