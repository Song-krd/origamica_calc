  // Поставщик выбирается только у админа; пустое значение — автоподбор.
  function filmCurrentSupplier() {
    return state.admin ? ($('#filmSupplier')?.value || '') : '';
  }

  // Материалы показываем все; подсказки о поставщике — только админу.
  function filmMaterialRows() {
    const rows = state.filmMeta?.materials || [];
    if (!state.admin) return rows;
    const names = Object.fromEntries((state.filmMeta?.suppliers || []).map(x => [x.id, x.label]));
    const sid = filmCurrentSupplier();
    return rows.map(row => {
      const ids = Object.keys(row.by_supplier || {});
      let hint = '';
      if (sid && !ids.includes(sid)) hint = ` · нет у ${names[sid] || sid}`;
      else if (!sid && ids.length === 1) hint = ` · только ${names[ids[0]] || ids[0]}`;
      return hint ? { ...row, label: row.label + hint } : row;
    });
  }

  function filmContextRows(kind) {
    const material = wideCurrentMaterial('film');
    if (!material) return [];
    const sid = filmCurrentSupplier();
    if (sid && material.by_supplier?.[sid]) return material.by_supplier[sid][kind] || [];
    return material[kind] || [];
  }

  function renderFilmMeta(meta, previous = null) {
    renderExtraServices('film', meta, () => scheduleFilmRecalc());
    if (previous?.logistics) setExtraServices('film', previous.logistics);
    if (state.admin) fillSelect('#filmSupplier', meta.suppliers || [], previous?.supplier_id || '', 'Авто (по приоритету)');
    else $('#filmSupplier').innerHTML = '';
    $('#filmUrgent').checked = previous?.supplier_mode === 'urgent';
    renderWideSizeFields('film', meta, previous);
    populateFilmMaterials(previous?.material_id || '');
    populateFilmQualities(previous?.quality_id || '');
    populateFilmLaminations(previous?.services?.laminaciya_id || '');
    $('#filmRezka').checked = !!previous?.services?.rezka_pryamaya;
    $('#filmLakFolga').checked = !!previous?.services?.lak_folga;
    const ops = new Set((meta.operations || []).map(x => x.id));
    $('#filmRezkaRow')?.classList.toggle('hidden', !ops.has('rezka_pryamaya'));
    updateFilmLakVisibility();
  }

  function populateFilmMaterials(selected = '') {
    const rows = filmMaterialRows();
    const el = $('#filmMaterial'); if (!el) return;
    const current = selected || el.value;
    fillSelect('#filmMaterial', rows, current);
  }

  function populateFilmQualities(selected = '') {
    const rows = filmContextRows('qualities');
    const el = $('#filmQuality'); if (!el) return;
    const current = selected || el.value;
    fillSelect('#filmQuality', rows, current);
    updateFilmLakVisibility();
  }

  function populateFilmLaminations(selected = '') {
    const rows = filmContextRows('laminations');
    const current = selected || $('#filmLamination')?.value || '';
    fillSelect('#filmLamination', rows, current, 'Без ламинации');
  }

  function updateFilmContext() {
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
      supplier_mode: filmCurrentSupplier() ? 'manual' : ($('#filmUrgent')?.checked ? 'urgent' : 'auto_cheapest'),
      supplier_id: filmCurrentSupplier(),
      material_id: $('#filmMaterial')?.value || '',
      quality_id: $('#filmQuality')?.value || '',
      width_mm: Number($('#filmWidth')?.value || 0),
      height_mm: Number($('#filmHeight')?.value || 0),
      quantity: Number($('#filmQuantity')?.value || 0),
      services,
    };
    params.logistics = selectedExtraServices('film');
    if (state.admin && state.filmMarkupOverride !== null) params.main_markup_percentage = state.filmMarkupOverride;
    return params;
  }

  function scheduleFilmRecalc() { scheduleCalculation(CALCULATORS.film); }

  async function calculateFilm(showErrors = true) { return runCalculation(CALCULATORS.film, showErrors); }


  function filmPostAdminRows(items) {
    return (items || []).map(item => {
      let description = '';
      if (item.id === 'laminaciya') description = `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²`;
      else if (item.id === 'rezka_pryamaya') description = `${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`;
      else if (item.id === 'lak_folga') description = `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²`;
      else description = item.details || '';
      return [item.group_label || item.label || item.id, description, item.cost];
    });
  }

  function renderFilmResult(result) {
    renderCalcResult(CALCULATORS.film, result, wideModel(result, state.filmMeta, filmCopyContext, filmPostAdminRows));
  }

  function filmCopyContext(result){return commonWideCopyContext('Печать на плёнке',result);}


