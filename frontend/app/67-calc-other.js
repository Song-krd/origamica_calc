  async function openOtherCalculator() {
    showView('other');
    if (!state.otherMeta) await loadOtherMeta(false);
  }

  async function loadOtherMeta(preserve = false) {
    const previous = preserve && state.otherMeta ? collectOtherParams() : null;
    if (!preserve) setQuoteStatus('other', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=other' });
      state.otherMeta = data.meta;
      renderOtherMeta(data.meta, previous);
      window.setTimeout(() => scheduleOtherRecalc(), 0);
      if (state.otherHasCalculated && preserve) await calculateOther(false);
    } catch (e) {
      setQuoteStatus('other', 'error', `Не удалось загрузить настройки: ${e.message}`);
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
    renderExtraServices('other', meta, () => scheduleOtherRecalc());
    if (previous?.logistics) setExtraServices('other', previous.logistics);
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



