  async function openNotepadCalculator() {
    showView('notepad');
    if (!state.notepadMeta) await loadNotepadMeta();
  }

  async function loadNotepadMeta() {
    setQuoteStatus('notepad', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=notepad' });
      state.notepadMeta = data.meta;
      renderNotepadMeta(data.meta);
      window.setTimeout(() => scheduleNotepadRecalc(), 0);
    } catch (e) {
      setQuoteStatus('notepad', 'error', `Не удалось загрузить настройки: ${e.message}`);
    }
  }

  function renderNotepadMeta(meta) {
    const defaults = meta.defaults || {};
    const format = $('#notepadFormat');
    format.innerHTML = (meta.formats || []).map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.label)}${f.width && f.height ? ` · ${f.width}×${f.height}` : ''}</option>`).join('');
    if ((meta.formats || []).some(f => f.id === defaults.format)) format.value = defaults.format;

    $('#notepadOrientation').innerHTML = (meta.orientations || []).map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('');
    if ((meta.orientations || []).some(x => x.id === defaults.orientation)) $('#notepadOrientation').value = defaults.orientation;

    $('#notepadBinding').innerHTML = (meta.bindings || []).map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('');
    if ((meta.bindings || []).some(x => x.id === defaults.binding)) $('#notepadBinding').value = defaults.binding;

    $('#notepadCoverPaper').innerHTML = (meta.cover_papers || []).map(x => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join('');
    if ((meta.cover_papers || []).includes(defaults.cover_paper)) $('#notepadCoverPaper').value = defaults.cover_paper;
    $('#notepadBlockPaper').innerHTML = (meta.block_papers || []).map(x => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join('');
    if ((meta.block_papers || []).includes(defaults.block_paper)) $('#notepadBlockPaper').value = defaults.block_paper;

    const order = ['4+0','4+4','1+0','1+1','0+0'];
    const types = [...(meta.print_types || [])].sort((a,b) => {
      const ai = order.indexOf(a), bi = order.indexOf(b);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
    const printOptions = types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(printTypeLabel(t))}</option>`).join('');
    $('#notepadCoverPrint').innerHTML = printOptions;
    $('#notepadBlockPrint').innerHTML = printOptions;
    if (types.includes(defaults.cover_print)) $('#notepadCoverPrint').value = defaults.cover_print;
    if (types.includes(defaults.block_print)) $('#notepadBlockPrint').value = defaults.block_print;

    $('#notepadCoverLamination').innerHTML = `<option value="">Без ламинации</option>${(meta.laminations || []).map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('')}`;

    $('#notepadServices').innerHTML = (meta.services || []).map(x => `
      <label class="check-label option-row simple"><input class="notepad-service-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>`).join('') || '<div class="muted">Нет доступных услуг.</div>';
    $$('.notepad-service-check').forEach(cb => cb.addEventListener('change', () => { updateNotepadSheetInfo(); scheduleNotepadRecalc(); }));

    $('#notepadQuantity').value = String(defaults.quantity ?? 1);
    $('#notepadPages').value = String(defaults.pages ?? 50);
    updateNotepadFormat();
  }

  function notepadCustomPieces() {
    const meta = state.notepadMeta;
    const width = Number($('#notepadWidth')?.value || 0);
    const height = Number($('#notepadHeight')?.value || 0);
    if (!meta || !width || !height) return 0;
    const area = meta.printable_area || {};
    const pw = Number(area.width || 312), ph = Number(area.height || 440), bleed = Number(area.bleed || 2);
    const w = width + bleed * 2, h = height + bleed * 2;
    if (w <= 0 || h <= 0) return 0;
    const normal = Math.floor(pw / w) * Math.floor(ph / h);
    const rotated = Math.floor(pw / h) * Math.floor(ph / w);
    return Math.max(normal, rotated);
  }

  function pluralRu(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  // Округляет значение до ближайшего кратного step (середина — вверх): 9→8, 10→12, 11→12.
  function snapToMultiple(value, step, min = step, max = Infinity) {
    if (!step || step < 1) return value;
    let v = Math.round(Number(value || 0) / step) * step;
    if (v < min) v = Math.ceil(min / step) * step;
    if (v > max) v = Math.floor(max / step) * step;
    return v;
  }

  function notepadPiecesPerSheet() {
    const meta = state.notepadMeta;
    if (!meta) return 0;
    const row = (meta.formats || []).find(x => x.id === $('#notepadFormat').value);
    return Number(row?.custom ? notepadCustomPieces() : (row?.pieces || 0));
  }

  // Количество листов блока кратно раскладке: шаг +/- и ручной ввод подстраиваются автоматически.
  function normalizeNotepadPages(snap = true) {
    const input = $('#notepadPages');
    const pieces = notepadPiecesPerSheet();
    if (!input || !pieces) return;
    input.step = String(pieces);
    input.min = String(pieces);
    const raw = input.value;
    if (snap && raw !== '') {
      const next = snapToMultiple(raw, pieces, pieces, Number(input.max) || Infinity);
      if (String(next) !== raw) input.value = String(next);
    }
  }

  function updateNotepadFormat() {
    const meta = state.notepadMeta;
    if (!meta) return;
    const row = (meta.formats || []).find(x => x.id === $('#notepadFormat').value);
    $('#notepadCustomSize').classList.toggle('hidden', !row?.custom);
    normalizeNotepadPages();
    updateNotepadSheetInfo();
    scheduleNotepadRecalc();
  }

  function updateNotepadSheetInfo() {
    const meta = state.notepadMeta;
    const box = $('#notepadSheetInfo');
    if (!meta || !box) return;
    const row = (meta.formats || []).find(x => x.id === $('#notepadFormat').value);
    let pieces = Number(row?.pieces || 0);
    if (row?.custom) pieces = notepadCustomPieces();
    const quantity = Math.max(0, Number($('#notepadQuantity').value || 0));
    const pages = Math.max(0, Number($('#notepadPages').value || 0));
    if (!pieces || !quantity || !pages) {
      box.innerHTML = 'Укажите формат, размеры, тираж и количество листов для расчёта раскладки.';
      return;
    }
    box.innerHTML = `<strong>Раскладка:</strong> ${formatInt(pieces)} ${pluralRu(pieces, 'лист', 'листа', 'листов')} на SRA3`;
  }

  function collectNotepadParams() {
    const params = {
      format: $('#notepadFormat').value,
      quantity: Number($('#notepadQuantity').value || 0),
      pages: Number($('#notepadPages').value || 0),
      orientation: $('#notepadOrientation').value,
      cover_paper: $('#notepadCoverPaper').value,
      cover_print: $('#notepadCoverPrint').value,
      cover_lamination: $('#notepadCoverLamination').value,
      block_paper: $('#notepadBlockPaper').value,
      block_print: $('#notepadBlockPrint').value,
      binding: $('#notepadBinding').value,
      post_processing: $$('.notepad-service-check:checked').map(x => x.value),
    };
    if ($('#notepadFormat').value === 'Кастомный') {
      params.width = Number($('#notepadWidth').value || 0);
      params.height = Number($('#notepadHeight').value || 0);
    }
    if (state.admin && state.notepadMarkupOverride !== null) params.main_markup_percentage = state.notepadMarkupOverride;
    return params;
  }

  function scheduleNotepadRecalc() { scheduleCalculation(CALCULATORS.notepad); }

  async function calculateNotepad(showErrors = true) { return runCalculation(CALCULATORS.notepad, showErrors); }

  function notepadOrientationLabel(value) {
    return value === 'short' ? 'По короткой стороне' : 'По длинной стороне';
  }

  function renderNotepadResult(result) {
    const s = result.selection || {};
    const services = s.post_processing || [];
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      params: [['Формат', result.format.label], ['Тираж', `${formatInt(result.quantity)} шт.`], ['Листов в блокноте', formatInt(result.pages)],
        ['Брошюровка', notepadOrientationLabel(s.orientation)], ['Обложка / подложка', `${s.cover_paper}, ${printTypeLabel(s.cover_print)}`],
        ['Ламинация обложки', s.cover_lamination || ''], ['Блок', `${s.block_paper}, ${printTypeLabel(s.block_print)}`], ['Пружина', s.binding],
        ['Постпечатная обработка', services.join(', ')], ['Срок производства', result.production_time?.label || 'уточняйте']],
      copy: notepadCopyContext,
    };
    if (result.admin) {
      const a = result.admin, p = a.pricing, coverLam = a.cover?.lamination;
      model.admin = {
        kpis: [['Себестоимость', a.cost.total, unitCostText(a.cost.total, result.quantity)], ['Наценка', p.markup_total, `${p.applied_markup_percentage}% основная`],
          ['Чистая прибыль', p.profit, `налог ${p.tax_rate_percentage}%: ${moneyText(p.tax)}`]],
        costs: [
          { title: 'Обложка / подложка', rows: [
            ['Бумага', `${formatInt(a.cover.paper.sheets)} лист. × ${moneyText(a.cover.paper.price_per_sheet)}`, a.cover.paper.cost],
            [`Печать ${a.cover.print.type}`, `${a.cover.print.description} · ${moneyText(a.cover.print.price_per_sheet)}/лист`, a.cover.print.cost],
            ...(coverLam ? [[coverLam.name, coverLam.description, coverLam.cost]] : [])] },
          { title: 'Блок', rows: [
            ['Бумага', `${formatInt(a.block.paper.sheets)} лист. × ${moneyText(a.block.paper.price_per_sheet)}`, a.block.paper.cost],
            [`Печать ${a.block.print.type}`, `${a.block.print.description} · ${moneyText(a.block.print.price_per_sheet)}/лист`, a.block.print.cost]] },
          { title: 'Сборка и обработка', rows: [[a.binding.name, a.binding.description, a.binding.cost], ...(a.post_processing || []).map(x => [x.name, x.description, x.cost])] }],
        costTotal: ['Итого себестоимость', `${formatInt(result.sheets.total)} лист. SRA3`, a.cost.total],
        sales: [['База наценки', 'вся производственная себестоимость блокнота', p.markup_base], ['Цена до округления', '', p.raw_selling_price],
          ['Округление', '', p.rounding], [`Налог ${p.tax_rate_percentage}%`, '', p.tax]],
        salesTotal: ['Цена реализации', '', p.selling_price],
        markup: { label: 'Основная наценка', value: p.applied_markup_percentage, def: p.default_markup_percentage, max: 200 },
      };
    }
    renderCalcResult(CALCULATORS.notepad, result, model);
  }

  function notepadCopyContext(result) {
    const s=result.selection||{}; const postpress=(s.post_processing||[]).join(', '); return {title:'Блокнот',format:result.format.label,quantity:`${formatInt(result.quantity)} шт.`,pages:formatInt(result.pages),cover:`${s.cover_paper}, ${printTypeLabel(s.cover_print)}`,cover_lamination:s.cover_lamination?`Ламинация обложки: ${s.cover_lamination}`:'',block:`${s.block_paper}, ${printTypeLabel(s.block_print)}`,binding:s.binding||'',binding_side:notepadOrientationLabel(s.orientation),postpress,postpress_plain:postpress,services:postpress,services_plain:postpress,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }


