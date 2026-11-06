  async function openCalendarCalculator() {
    showView('calendar');
    if (!state.calendarMeta) await loadCalendarMeta();
  }

  async function loadCalendarMeta() {
    setQuoteStatus('calendar', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=calendar' });
      state.calendarMeta = data.meta;
      renderCalendarMeta(data.meta);
      window.setTimeout(() => scheduleCalendarRecalc(), 0);
    } catch (e) {
      setQuoteStatus('calendar', 'error', `Не удалось загрузить настройки: ${e.message}`);
    }
  }

  function fillCalendarSelect(selector, values, selected = '', emptyLabel = null) {
    const el = $(selector);
    if (!el) return;
    const rows = Array.isArray(values) ? values : [];
    const options = [];
    if (emptyLabel !== null) options.push(`<option value="">${escapeHtml(emptyLabel)}</option>`);
    options.push(...rows.map(v => {
      const value = typeof v === 'string' ? v : v.id;
      const label = typeof v === 'string' ? v : (v.label ?? v.id);
      return `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`;
    }));
    el.innerHTML = options.join('');
    if (selected && rows.some(v => (typeof v === 'string' ? v : v.id) === selected)) el.value = selected;
  }

  function renderCalendarMeta(meta) {
    // Все обязательные поля начинают пустыми: значения выбирает пользователь.
    fillCalendarSelect('#calendarProductType', meta.product_types || [], '', EMPTY_CHOICE);
    $('#calendarQuantity').value = '';

    const papers = meta.papers || [];
    const printOrder = ['4+0','4+4','1+0','1+1'];
    const prints = [...(meta.print_types || [])].sort((a,b) => {
      const ai = printOrder.indexOf(a), bi = printOrder.indexOf(b);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
    const laminations = meta.laminations || [];

    [
      '#calendarQuarterlyHeaderPaper','#calendarMini3HeaderPaper','#calendarMini3BackingPaper',
      '#calendarFlipBlockPaper','#calendarFlipCoverPaper'
    ].forEach(sel => fillCalendarSelect(sel, papers, '', EMPTY_CHOICE));
    ['#calendarQuarterlyHeaderPrint','#calendarMini3HeaderPrint','#calendarMini3BackingPrint'].forEach(sel => fillCalendarSelect(sel, prints.map(t => ({id:t,label:printTypeLabel(t)})), '', EMPTY_CHOICE));
    ['#calendarQuarterlyHeaderLamination','#calendarMini3HeaderLamination','#calendarMini3BackingLamination','#calendarFlipCoverLamination'].forEach(sel => fillCalendarSelect(sel, laminations, '', 'Без ламинации'));

    const qSpec = meta.specs?.quarterly || {};
    const qBlockPapers = qSpec.individual_blocks?.allowed_papers || [];
    fillCalendarSelect('#calendarQuarterlyBlockPaper', qBlockPapers, '', EMPTY_CHOICE);
    const panelRoot = $('#calendarQuarterlyPanels');
    const adFields = qSpec.ad_fields || [];
    const blank = qSpec.blank_backing || { width:155, height:297 };
    panelRoot.innerHTML = [0,1,2].map(i => {
      const ad = adFields[i] || { name:`Рекламное поле ${i+1}`, width:i===2?200:210, height:297 };
      return `<div class="calendar-inner-panel calendar-panel" data-calendar-panel="${i}">
        <div class="calendar-panel-head"><strong>${escapeHtml(ad.name || `Рекламное поле ${i+1}`)}</strong><span id="calendarPanelSize${i}" class="calendar-size">${formatInt(ad.width)}×${formatInt(ad.height)} мм</span></div>
        <div class="form-grid two">
          <label>Тип
            <select class="calendar-panel-mode" data-panel="${i}">${emptyOption()}<option value="ad">Рекламное поле</option><option value="blank">Пустая подложка</option></select>
          </label>
          <label>Бумага<select class="calendar-panel-paper" data-panel="${i}">${emptyOption()}${papers.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('')}</select></label>
        </div>
        <div class="form-grid two calendar-panel-print" data-panel="${i}">
          <label>Печать<select class="calendar-panel-print-type" data-panel="${i}">${emptyOption()}${prints.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(printTypeLabel(t))}</option>`).join('')}</select></label>
          <label>Ламинация<select class="calendar-panel-lamination" data-panel="${i}"><option value="">Без ламинации</option>${laminations.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('')}</select></label>
        </div>
        <div class="hint">С рекламой: ${formatInt(ad.width)}×${formatInt(ad.height)} мм. Без рекламы: ${formatInt(blank.width)}×${formatInt(blank.height)} мм, только бумага.</div>
      </div>`;
    }).join('');

    $$('.calendar-panel-mode').forEach(el => { el.value = ''; });
    const qStep = qSpec.standard_blocks?.purchase_step || 50;
    $('#calendarQuarterlyStockHint').textContent = `1 комплект = ${qSpec.standard_blocks?.blocks_per_set || 3} блока. Закупка готовых комплектов кратно ${qStep}.`;

    const mSpec = meta.specs?.mini3 || {};
    const mBlockPapers = mSpec.individual_blocks?.allowed_papers || [];
    fillCalendarSelect('#calendarMini3BlockPaper', mBlockPapers, '', EMPTY_CHOICE);
    $('#calendarMini3StockHint').textContent = `Готовые блоки закупаются кратно ${mSpec.standard_blocks?.purchase_step || 50} комплектам.`;
    $('#calendarMini3BlockHint').textContent = `${mSpec.individual_blocks?.pages_per_calendar || 12} страниц ${mSpec.individual_blocks?.width || 297}×${mSpec.individual_blocks?.height || 207} мм; ${mSpec.individual_blocks?.pieces_per_sheet || 2} страницы на SRA3.`;

    $('#calendarLogistics').innerHTML = (meta.logistics || []).map(x => `<label class="check-label option-row simple"><input class="calendar-logistic-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>`).join('') || '<div class="muted option-row">Нет дополнительных услуг.</div>';

    $$('.calendar-panel-mode').forEach(el => el.addEventListener('change', () => { updateCalendarQuarterlyPanels(); scheduleCalendarRecalc(); }));
    $$('.calendar-panel-paper,.calendar-panel-print-type,.calendar-panel-lamination').forEach(el => el.addEventListener('change', scheduleCalendarRecalc));
    $$('.calendar-logistic-check').forEach(el => el.addEventListener('change', scheduleCalendarRecalc));

    updateCalendarProductSections();
    updateCalendarQuarterlyBlock();
    updateCalendarQuarterlyPanels();
    updateCalendarMini3Backing();
    updateCalendarMini3Block();
    updateCalendarFlipCover();
  }

  function updateCalendarProductSections() {
    const type = $('#calendarProductType')?.value || '';
    $('#calendarQuarterlySection')?.classList.toggle('hidden', type !== 'mini-quarterly-3-blocks');
    $('#calendarMini3Section')?.classList.toggle('hidden', type !== 'mini-3-in-1');
    $('#calendarFlipSection')?.classList.toggle('hidden', type !== 'flip-a3-rigel');
    const row = (state.calendarMeta?.product_types || []).find(x => x.id === type);
    if ($('#calendarProductHint')) $('#calendarProductHint').textContent = row?.hint || '';
    scheduleCalendarRecalc();
  }

  function updateCalendarQuarterlyPanels() {
    const spec = state.calendarMeta?.specs?.quarterly || {};
    const blank = spec.blank_backing || { width:155, height:297 };
    const ads = spec.ad_fields || [];
    $$('.calendar-panel-mode').forEach(mode => {
      const i = Number(mode.dataset.panel || 0);
      const ad = ads[i] || { width:i===2?200:210, height:297 };
      const isAd = mode.value === 'ad';
      $(`.calendar-panel-print[data-panel="${i}"]`)?.classList.toggle('hidden', !isAd);
      const size = $(`#calendarPanelSize${i}`);
      if (size) size.textContent = isAd ? `${ad.width}×${ad.height} мм` : `${blank.width}×${blank.height} мм`;
    });
  }

  function updateCalendarQuarterlyBlock() {
    const type = $('#calendarQuarterlyBlockType')?.value;
    $('#calendarQuarterlyStandardBlock')?.classList.toggle('hidden', type !== 'standard');
    $('#calendarQuarterlyIndividualBlock')?.classList.toggle('hidden', type !== 'individual');
    scheduleCalendarRecalc();
  }

  function updateCalendarMini3Backing() {
    const isAd = $('#calendarMini3BackingMode')?.value === 'ad';
    $('#calendarMini3BackingPrintSettings')?.classList.toggle('hidden', !isAd);
    const spec = state.calendarMeta?.specs?.mini3?.backing || {};
    const d = isAd ? (spec.ad || {width:297,height:265}) : (spec.blank || {width:297,height:210});
    if ($('#calendarMini3BackingHint')) $('#calendarMini3BackingHint').textContent = !$('#calendarMini3BackingMode')?.value ? '' : isAd ? `Рекламная подложка ${d.width}×${d.height} мм.` : `Пустая подложка ${d.width}×${d.height} мм — считается только бумага.`;
    scheduleCalendarRecalc();
  }

  function updateCalendarMini3Block() {
    const type = $('#calendarMini3BlockType')?.value;
    $('#calendarMini3StandardBlock')?.classList.toggle('hidden', type !== 'standard');
    $('#calendarMini3IndividualBlock')?.classList.toggle('hidden', type !== 'individual');
    scheduleCalendarRecalc();
  }

  function updateCalendarFlipCover() {
    const enabled = !!$('#calendarFlipHasCover')?.checked;
    $('#calendarFlipCoverSettings')?.classList.toggle('hidden', !enabled);
    scheduleCalendarRecalc();
  }

  function collectCalendarParams() {
    const type = $('#calendarProductType').value;
    const common = {
      product_type: type,
      quantity: Number($('#calendarQuantity').value || 0),
      assembly_enabled: state.admin ? !!$('#calendarAssemblyEnabled').checked : true,
      logistics: $$('.calendar-logistic-check:checked').map(x => x.value),
    };
    if (state.admin && state.calendarMarkupOverride !== null) common.main_markup_percentage = state.calendarMarkupOverride;

    if (type === 'mini-quarterly-3-blocks') {
      common.header_paper = $('#calendarQuarterlyHeaderPaper').value;
      common.header_print = $('#calendarQuarterlyHeaderPrint').value;
      common.header_lamination = $('#calendarQuarterlyHeaderLamination').value;
      common.panels = [0,1,2].map(i => {
        const mode = $(`.calendar-panel-mode[data-panel="${i}"]`).value;
        return {
          mode,
          paper: $(`.calendar-panel-paper[data-panel="${i}"]`).value,
          print: mode === 'ad' ? $(`.calendar-panel-print-type[data-panel="${i}"]`).value : '0+0',
          lamination: mode === 'ad' ? $(`.calendar-panel-lamination[data-panel="${i}"]`).value : '',
        };
      });
      common.block_type = $('#calendarQuarterlyBlockType').value;
      common.block_stock = Number($('#calendarQuarterlyBlockStock').value || 0);
      common.block_pricing_mode = $('#calendarQuarterlyBlockPricingMode').value;
      common.block_paper = $('#calendarQuarterlyBlockPaper').value;
      common.block_background = $('#calendarQuarterlyBlockBackground').value;
      common.hanger_type = $('#calendarQuarterlyHanger').value;
    } else if (type === 'mini-3-in-1') {
      common.header_paper = $('#calendarMini3HeaderPaper').value;
      common.header_print = $('#calendarMini3HeaderPrint').value;
      common.header_lamination = $('#calendarMini3HeaderLamination').value;
      common.backing_mode = $('#calendarMini3BackingMode').value;
      common.backing_paper = $('#calendarMini3BackingPaper').value;
      common.backing_print = common.backing_mode === 'ad' ? $('#calendarMini3BackingPrint').value : '0+0';
      common.backing_lamination = common.backing_mode === 'ad' ? $('#calendarMini3BackingLamination').value : '';
      common.block_type = $('#calendarMini3BlockType').value;
      common.block_stock = Number($('#calendarMini3BlockStock').value || 0);
      common.block_pricing_mode = $('#calendarMini3BlockPricingMode').value;
      common.block_paper = $('#calendarMini3BlockPaper').value;
      common.cursor_enabled = !!$('#calendarMini3Cursor').checked;
    } else {
      common.block_paper = $('#calendarFlipBlockPaper').value;
      common.has_cover = !!$('#calendarFlipHasCover').checked;
      common.cover_paper = common.has_cover ? $('#calendarFlipCoverPaper').value : '';
      common.cover_lamination = common.has_cover ? $('#calendarFlipCoverLamination').value : '';
    }
    return common;
  }

  function calendarMissing(p) {
    if (!p.product_type || !p.quantity) return true;
    const blockMissing = () => p.block_type === 'standard' ? !p.block_pricing_mode : (p.block_type === 'individual' ? !p.block_paper : true);
    if (p.product_type === 'mini-quarterly-3-blocks') {
      return !p.header_paper || !p.header_print || !p.hanger_type
        || (p.panels || []).some(x => !x.mode || !x.paper || (x.mode === 'ad' && !x.print))
        || blockMissing() || (p.block_type === 'individual' && !p.block_background);
    }
    if (p.product_type === 'mini-3-in-1') {
      return !p.header_paper || !p.header_print || !p.backing_mode || !p.backing_paper || (p.backing_mode === 'ad' && !p.backing_print)
        || blockMissing();
    }
    return !p.block_paper || (p.has_cover && !p.cover_paper);
  }

  function scheduleCalendarRecalc() { scheduleCalculation(CALCULATORS.calendar); }

  async function calculateCalendar(showErrors = true) { return runCalculation(CALCULATORS.calendar, showErrors); }

  // Состав календаря для блока «Параметры заказа» — по виду изделия.
  function calendarParams(result) {
    const s = result.selection || {}, extra = (s.logistics || []).join(', ');
    const lam = x => x ? `, ${x}` : '';
    if (result.product_type === 'flip-a3-rigel') {
      return [['Блок', `12 листов А3, ${s.block_paper}, ${printTypeLabel(s.print_type || '4+0')}`],
        ['Обложка', s.has_cover ? `${s.cover_paper}, ${printTypeLabel('4+0')}${lam(s.cover_lamination)}` : 'Без обложки'],
        ['Комплектующие', 'Пружина А3 + ригель'], ['Дополнительно', extra]];
    }
    const h = s.header || {}, blocks = s.blocks || {};
    if (result.product_type === 'mini-3-in-1') {
      const b = s.backing || {};
      return [['Шапка', `${h.paper}, ${printTypeLabel(h.print)}${lam(h.lamination)}`],
        ['Подложка', b.mode === 'ad' ? `Рекламная ${b.width}×${b.height} мм, ${b.paper}, ${printTypeLabel(b.print)}` : `Пустая ${b.width}×${b.height} мм, ${b.paper}`],
        ['Блок', blocks.type === 'standard' ? 'Готовый, 12 страниц' : `Индивидуальный, ${blocks.paper}, 12 страниц`],
        ['Комплектующие', `1 пружина · 1 люверс${s.cursor_enabled ? ' · 1 курсор' : ''}`], ['Дополнительно', extra]];
    }
    return [['Шапка', `${h.paper}, ${printTypeLabel(h.print)}${lam(h.lamination)}`],
      ...(s.panels || []).map((p, i) => [`Подложка ${i + 1}`, p.mode === 'ad' ? `Рекламная ${p.width}×${p.height} мм, ${p.paper}, ${printTypeLabel(p.print)}${lam(p.lamination)}` : `Пустая ${p.width}×${p.height} мм, ${p.paper}`]),
      ['Календарные блоки', blocks.type === 'standard' ? 'Готовый комплект из 3 блоков' : `Индивидуальные, ${blocks.paper}, ${blocks.background === 'filled' ? 'фон с заливкой' : 'белый фон'}`],
      ['Комплектующие', `1 курсор · 3 пружины · ${s.hanger_label || 'без подвеса'}`], ['Дополнительно', extra]];
  }

  function renderCalendarResult(result) {
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      notes: ['Без распределения логистики на единицу'],
      params: [['Изделие', result.title], ['Тираж', `${formatInt(result.quantity)} шт.`], ...calendarParams(result),
        ['Сборка', result.selection?.assembly_enabled ? 'Включена' : 'Не включена'], ['Срок производства', result.production_time?.label || 'уточняйте'],
        ['Редакция прайса', `№ ${result.config_version}`]],
      copy: calendarCopyContext,
    };
    if (result.admin) {
      const a = result.admin, p = a.pricing;
      // Строки расчёта сгруппированы по категориям, как их отдаёт сервер.
      // Наценки и сборка в себестоимость не входят — их расшифровка идёт отдельно, после продажи.
      const groups = new Map(), markups = [];
      for (const x of a.breakdown || []) {
        if (/^Наценка/iu.test(String(x.category || ''))) { markups.push([x.name, x.description, x.amount]); continue; }
        if (!groups.has(x.category)) groups.set(x.category, []);
        groups.get(x.category).push([x.name, x.description, x.amount]);
      }
      model.admin = {
        kpis: [['Себестоимость', a.cost.total, unitCostText(a.cost.total, result.quantity)], ['Наценка', p.markup_total, `${p.applied_markup_percentage}% на печатную часть`],
          ['Чистая прибыль', p.profit, `налог ${p.tax_rate_percentage}%: ${moneyText(p.tax)}`]],
        costs: [...groups].map(([title, rows]) => ({ title, rows })),
        costTotal: ['Итого себестоимость', 'без торговых наценок и сборки', a.cost.total],
        sales: [['Печатная часть — база наценки', 'бумага + печать + ламинация', p.markup_base],
          ...(p.standard_blocks_markup > 0 ? [['Наценка готовых блоков', '', p.standard_blocks_markup]] : []),
          ...(p.components_markup > 0 ? [['Наценка комплектующих', '', p.components_markup]] : []),
          ...(p.assembly_charge > 0 ? [[`Сборка ${p.assembly_markup_percentage}%`, `база ${moneyText(p.assembly_base)}`, p.assembly_charge]] : []),
          ['Цена до округления', '', p.raw_selling_price], ['Округление', '', p.rounding], [`Налог ${p.tax_rate_percentage}%`, '', p.tax]],
        salesTotal: ['Цена реализации', '', p.selling_price],
        extra: markups.length ? [{ title: 'Расшифровка наценок и сборки', html: calcTableHtml(['Статья', 'Пояснение', 'Сумма'], [{ rows: markups }]) }] : [],
        markup: { label: 'Основная наценка печатной части', value: p.applied_markup_percentage, def: p.default_markup_percentage, max: 200 },
      };
    }
    renderCalcResult(CALCULATORS.calendar, result, model);
  }

  function calendarCopyLines(result) {
    const s = result.selection || {};
    const lines = [result.title, `Тираж: ${formatInt(result.quantity)} шт.`];
    if (result.product_type === 'flip-a3-rigel') {
      lines.push(`Блок: 12 листов А3, ${s.block_paper}, ${printTypeLabel(s.print_type || '4+0')}`);
      lines.push(s.has_cover ? `Обложка: ${s.cover_paper}, ${printTypeLabel('4+0')}${s.cover_lamination ? `, ${s.cover_lamination}` : ''}` : 'Обложка: без обложки');
      lines.push('Пружина А3: 1 шт. на календарь', 'Ригель: 1 шт. на календарь');
    } else if (result.product_type === 'mini-3-in-1') {
      lines.push(`Шапка: ${s.header?.paper}, ${printTypeLabel(s.header?.print)}${s.header?.lamination ? `, ${s.header.lamination}` : ''}`);
      lines.push(s.backing?.mode === 'ad' ? `Подложка: рекламная ${s.backing.width}×${s.backing.height} мм, ${s.backing.paper}, ${printTypeLabel(s.backing.print)}` : `Подложка: пустая ${s.backing?.width}×${s.backing?.height} мм, ${s.backing?.paper}, без печати`);
      lines.push(s.blocks?.type === 'standard' ? 'Календарный блок: готовый, 12 страниц' : `Календарный блок: индивидуальный, ${s.blocks?.paper}, 12 страниц 297×207 мм, ${printTypeLabel('4+0')}`);
      lines.push('Пружина: 1 шт. на календарь', 'Люверс: 1 шт. на календарь', `Курсор: ${s.cursor_enabled ? '1 шт. на календарь' : 'без курсора'}`);
    } else {
      lines.push(`Шапка: ${s.header?.paper}, ${printTypeLabel(s.header?.print)}${s.header?.lamination ? `, ${s.header.lamination}` : ''}`);
      (s.panels || []).forEach((p,i) => lines.push(p.mode === 'ad' ? `Рекламное поле ${i+1}: ${p.width}×${p.height} мм, ${p.paper}, ${printTypeLabel(p.print)}${p.lamination ? `, ${p.lamination}` : ''}` : `Подложка ${i+1}: пустая ${p.width}×${p.height} мм, ${p.paper}, без печати`));
      lines.push(s.blocks?.type === 'standard' ? 'Календарные блоки: готовый комплект из 3 блоков' : `Календарные блоки: индивидуальные, ${s.blocks?.paper}, 36 страниц, ${s.blocks?.background === 'filled' ? 'фон с заливкой' : 'белый фон'}`);
      lines.push('Курсор: 1 шт. на календарь', 'Пружины: 3 шт. на календарь', `Подвес: ${s.hanger_label || 'Без подвеса'}`);
    }
    if (s.assembly_enabled) lines.push('Сборка: включена');
    if ((s.logistics || []).length) lines.push(`Дополнительно: ${s.logistics.join(', ')}`);
    lines.push(`Срок производства: ${result.production_time?.label || 'уточняйте'}`, `Стоимость: ${formatMoney(result.selling_price)} ₽`, `Цена за шт.: ${formatMoney(result.price_per_piece)} ₽`);
    return lines;
  }

  function calendarCopyContext(result) {
    const s=result.selection||{};
    const all=calendarCopyLines(result);
    const detailLines=all.slice(2,-3).filter(x=>!String(x).startsWith('Сборка:')&&!String(x).startsWith('Дополнительно:'));
    const additionalServices=(s.logistics||[]).join(', '); return {title:result.title||'Календарь',quantity:`${formatInt(result.quantity)} шт.`,details:detailLines.join('\n'),assembly:s.assembly_enabled?'Сборка: включена':'',additional_services:additionalServices,logistics:additionalServices,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }


