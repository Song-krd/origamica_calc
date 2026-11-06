  // Лазерная гравировка: собственное производство. Цена строится по времени у станка
  // (площадь × заполнение / производительность режима + рез + руки), не как наценка на
  // закупку. Форма и блок результата — те же общие компоненты, что у остальных модулей.
  async function openLaserCalculator() {
    showView('laser');
    if (!state.laserMeta) await loadLaserMeta(false);
  }

  async function loadLaserMeta(preserve = false) {
    const previous = preserve && state.laserMeta ? collectLaserParams() : null;
    if (!preserve) setQuoteStatus('laser', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=laser' });
      state.laserMeta = data.meta;
      renderLaserMeta(data.meta, previous);
      window.setTimeout(() => scheduleLaserRecalc(), 0);
      if (state.laserHasCalculated && preserve) await calculateLaser(false);
    } catch (e) {
      setQuoteStatus('laser', 'error', `Не удалось загрузить настройки: ${e.message}`);
    }
  }

  function renderLaserMeta(meta, previous = null) {
    renderExtraServices('laser', meta, () => scheduleLaserRecalc());
    if (previous?.logistics) setExtraServices('laser', previous.logistics);
    const d = meta.defaults || {}, limits = meta.limits || {};
    fillFilmSelect('#laserMaterial', meta.materials || [], previous?.material_id || '', EMPTY_CHOICE);
    fillFilmSelect('#laserRegime', meta.regimes || [], previous?.regime_id || '', EMPTY_CHOICE);
    fillFilmSelect('#laserFill', meta.fill_levels || [], previous?.fill_id || '', EMPTY_CHOICE);
    const w = $('#laserWidth'), h = $('#laserHeight'), q = $('#laserQuantity');
    if (w) { w.min = limits.min_width_mm ?? 1; w.max = limits.max_width_mm ?? 2000; w.value = String(previous?.width_mm ?? d.width_mm ?? 70); }
    if (h) { h.min = limits.min_height_mm ?? 1; h.max = limits.max_height_mm ?? 2000; h.value = String(previous?.height_mm ?? d.height_mm ?? 30); }
    if (q) { q.max = limits.max_quantity ?? 100000; q.value = String(previous?.quantity ?? d.quantity ?? 1); }
    const frame = $('#laserFrame'); if (frame) frame.checked = !!previous?.frame;
    const frameLabel = $('#laserFrameLabel'); if (frameLabel && meta.frame_label) frameLabel.textContent = meta.frame_label;
  }

  function collectLaserParams() {
    return {
      material_id: $('#laserMaterial')?.value || '',
      regime_id: $('#laserRegime')?.value || '',
      fill_id: $('#laserFill')?.value || '',
      width_mm: Number($('#laserWidth')?.value || 0),
      height_mm: Number($('#laserHeight')?.value || 0),
      quantity: Number($('#laserQuantity')?.value || 0),
      frame: !!$('#laserFrame')?.checked,
      logistics: selectedExtraServices('laser'),
    };
  }

  function laserMissing(p) {
    return !p.material_id || !p.regime_id || !p.fill_id || !(p.width_mm > 0) || !(p.height_mm > 0) || !(p.quantity > 0);
  }

  function scheduleLaserRecalc() { scheduleCalculation(CALCULATORS.laser); }

  async function calculateLaser(showErrors = true) { return runCalculation(CALCULATORS.laser, showErrors); }

  function laserCopyContext(result) {
    const s = result.selection || {};
    return {
      title: 'Лазерная гравировка',
      material: s.material || '',
      size: (s.width_mm && s.height_mm) ? `${formatInt(s.width_mm)}×${formatInt(s.height_mm)} мм` : '',
      fill: s.fill || '',
      regime: s.regime || '',
      quantity: s.quantity ? `${formatInt(s.quantity)} шт.` : '',
      frame: s.frame ? 'С рамкой по периметру' : '',
      additional_services: extraServicesPriced(result),
      additional_services_plain: extraServicesPlain(result),
      total: `${formatMoney(result.selling_price)} ₽`,
      unit_price: `${formatMoney(result.price_per_piece)} ₽`,
    };
  }

  function laserModel(result) {
    const s = result.selection || {};
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      params: [
        ['Материал', s.material],
        ['Размер', (s.width_mm && s.height_mm) ? `${formatInt(s.width_mm)} × ${formatInt(s.height_mm)} мм` : ''],
        ['Заполнение', s.fill],
        ['Режим', s.regime],
        ['Рамка по периметру', s.frame ? 'да' : 'нет'],
        ['Тираж', s.quantity ? `${formatInt(s.quantity)} шт.` : ''],
        ['Доп. услуги', extraServicesPriced(result)],
      ],
      copy: laserCopyContext,
    };
    if (!result.admin) return model;
    const a = result.admin || {}, dim = a.dimensions || {}, cost = a.cost || {}, pr = a.pricing || {};
    const qty = s.quantity || 0;
    const hourly = pr.hourly_rate || 0;
    const salesRows = [
      ['Материал', '', pr.material],
      ['База (приладка, минимум)', '', pr.base_fee],
      ['Время работы', `${formatMoney(dim.full_minutes)} мин × ${formatMoney(hourly)} ₽/час × ${formatInt(qty)}`, pr.time_amount],
    ];
    if (pr.min_order_applied) {
      const diff = Number(pr.raw_selling_price || 0) - (Number(pr.material || 0) + Number(pr.base_fee || 0) + Number(pr.time_amount || 0));
      if (diff > 0) salesRows.push(['Добор до минимума заказа', '', diff]);
    }
    salesRows.push(['Округление', '', pr.rounding]);
    if (Number(pr.logistics || 0) > 0) salesRows.push(['Доп. услуги', 'по себестоимости, без наценки', pr.logistics]);
    salesRows.push(['Налог', '', pr.tax]);
    const engraveNote = s.frame ? `гравировка с рамкой (+${formatMoney(dim.frame_markup_percent)} %)` : 'гравировка';
    model.notes = [`Машинное время ${formatMoney(dim.machine_minutes)} мин: ${engraveNote} ${formatMoney(dim.engrave_minutes)} + накладное ${formatMoney(dim.overhead_minutes)} + рез контура ${formatMoney(dim.cut_minutes)}; с руками ${formatMoney(dim.full_minutes)} мин.`];
    model.admin = {
      kpis: [
        ['Себестоимость', cost.total, unitCostText(cost.total, qty)],
        ['Оплата времени и прибыль', pr.labour_profit, `ставка ${formatMoney(hourly)} ₽/час`],
        ['Налог', pr.tax, percentText(pr.tax_rate_percentage)],
      ],
      costs: [{ title: 'Материал и станок', rows: [
        ['Материал', `${formatMoney(dim.area_cm2)} см² заготовки (с отходом)`, cost.material],
        ['Машинное время', `${formatMoney(dim.machine_minutes)} мин × станко-час`, cost.machine],
      ] }, { title: 'Доп. услуги', rows: (a.logistics || []).map(x => [x.name, x.description, x.cost]) }],
      costTotal: ['Итого себестоимость', `гравируемая зона ${formatMoney(dim.engrave_area_cm2)} см²`, cost.total],
      sales: salesRows,
      salesTotal: ['Цена реализации', '', pr.selling_price],
    };
    return model;
  }

  function renderLaserResult(result) {
    renderCalcResult(CALCULATORS.laser, result, laserModel(result));
  }
