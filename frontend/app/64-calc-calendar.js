  async function openCalendarCalculator() {
    showView('calendar');
    if (!state.calendarMeta) await loadCalendarMeta();
  }

  async function loadCalendarMeta() {
    const result = $('#calendarResult');
    if (result) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=calendar' });
      state.calendarMeta = data.meta;
      renderCalendarMeta(data.meta);
      window.setTimeout(() => scheduleCalendarRecalc(), 0);
      if (result) result.innerHTML = '<div class="card result-empty"><strong>Календари готовы к расчёту.</strong><span>Выберите тип календаря и параметры заказа.</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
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
    const d = meta.defaults || {};
    fillCalendarSelect('#calendarProductType', meta.product_types || [], d.product_type || 'mini-quarterly-3-blocks');
    $('#calendarQuantity').value = String(d.quantity ?? 50);

    const papers = meta.papers || [];
    const printOrder = ['4+0','4+4','1+0','1+1'];
    const prints = [...(meta.print_types || [])].sort((a,b) => {
      const ai = printOrder.indexOf(a), bi = printOrder.indexOf(b);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
    const laminations = meta.laminations || [];
    const defaultPaper = d.paper || papers[0] || '';
    const defaultPrint = d.print_type || '4+0';

    [
      '#calendarQuarterlyHeaderPaper','#calendarMini3HeaderPaper','#calendarMini3BackingPaper',
      '#calendarFlipBlockPaper','#calendarFlipCoverPaper'
    ].forEach(sel => fillCalendarSelect(sel, papers, sel === '#calendarFlipBlockPaper' ? d.flip_block_paper : (sel === '#calendarFlipCoverPaper' ? d.flip_cover_paper : defaultPaper)));
    ['#calendarQuarterlyHeaderPrint','#calendarMini3HeaderPrint','#calendarMini3BackingPrint'].forEach(sel => fillCalendarSelect(sel, prints.map(t => ({id:t,label:printTypeLabel(t)})), defaultPrint));
    ['#calendarQuarterlyHeaderLamination','#calendarMini3HeaderLamination','#calendarMini3BackingLamination','#calendarFlipCoverLamination'].forEach(sel => fillCalendarSelect(sel, laminations, '', 'Без ламинации'));

    const qSpec = meta.specs?.quarterly || {};
    const qBlockPapers = qSpec.individual_blocks?.allowed_papers || [];
    fillCalendarSelect('#calendarQuarterlyBlockPaper', qBlockPapers, d.quarterly_block_paper || qBlockPapers[0] || '');
    const panelRoot = $('#calendarQuarterlyPanels');
    const adFields = qSpec.ad_fields || [];
    const blank = qSpec.blank_backing || { width:155, height:297 };
    panelRoot.innerHTML = [0,1,2].map(i => {
      const ad = adFields[i] || { name:`Рекламное поле ${i+1}`, width:i===2?200:210, height:297 };
      return `<div class="calendar-inner-panel calendar-panel" data-calendar-panel="${i}">
        <div class="calendar-panel-head"><strong>${escapeHtml(ad.name || `Рекламное поле ${i+1}`)}</strong><span id="calendarPanelSize${i}" class="calendar-size">${formatInt(ad.width)}×${formatInt(ad.height)} мм</span></div>
        <div class="form-grid two">
          <label>Тип
            <select class="calendar-panel-mode" data-panel="${i}"><option value="ad">Рекламное поле</option><option value="blank">Пустая подложка</option></select>
          </label>
          <label>Бумага<select class="calendar-panel-paper" data-panel="${i}">${papers.map(p => `<option value="${escapeHtml(p)}" ${p===defaultPaper?'selected':''}>${escapeHtml(p)}</option>`).join('')}</select></label>
        </div>
        <div class="form-grid two calendar-panel-print" data-panel="${i}">
          <label>Печать<select class="calendar-panel-print-type" data-panel="${i}">${prints.map(t => `<option value="${escapeHtml(t)}" ${t===defaultPrint?'selected':''}>${escapeHtml(printTypeLabel(t))}</option>`).join('')}</select></label>
          <label>Ламинация<select class="calendar-panel-lamination" data-panel="${i}"><option value="">Без ламинации</option>${laminations.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('')}</select></label>
        </div>
        <div class="hint">С рекламой: ${formatInt(ad.width)}×${formatInt(ad.height)} мм. Без рекламы: ${formatInt(blank.width)}×${formatInt(blank.height)} мм, только бумага.</div>
      </div>`;
    }).join('');

    const qStep = qSpec.standard_blocks?.purchase_step || 50;
    $('#calendarQuarterlyStockHint').textContent = `1 комплект = ${qSpec.standard_blocks?.blocks_per_set || 3} блока. Закупка готовых комплектов кратно ${qStep}.`;

    const mSpec = meta.specs?.mini3 || {};
    const mBlockPapers = mSpec.individual_blocks?.allowed_papers || [];
    fillCalendarSelect('#calendarMini3BlockPaper', mBlockPapers, d.mini3_block_paper || mBlockPapers[0] || '');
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
    const type = $('#calendarProductType')?.value || 'mini-quarterly-3-blocks';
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
    const individual = $('#calendarQuarterlyBlockType')?.value === 'individual';
    $('#calendarQuarterlyStandardBlock')?.classList.toggle('hidden', individual);
    $('#calendarQuarterlyIndividualBlock')?.classList.toggle('hidden', !individual);
    scheduleCalendarRecalc();
  }

  function updateCalendarMini3Backing() {
    const isAd = $('#calendarMini3BackingMode')?.value === 'ad';
    $('#calendarMini3BackingPrintSettings')?.classList.toggle('hidden', !isAd);
    const spec = state.calendarMeta?.specs?.mini3?.backing || {};
    const d = isAd ? (spec.ad || {width:297,height:265}) : (spec.blank || {width:297,height:210});
    if ($('#calendarMini3BackingHint')) $('#calendarMini3BackingHint').textContent = isAd ? `Рекламная подложка ${d.width}×${d.height} мм.` : `Пустая подложка ${d.width}×${d.height} мм — считается только бумага.`;
    scheduleCalendarRecalc();
  }

  function updateCalendarMini3Block() {
    const individual = $('#calendarMini3BlockType')?.value === 'individual';
    $('#calendarMini3StandardBlock')?.classList.toggle('hidden', individual);
    $('#calendarMini3IndividualBlock')?.classList.toggle('hidden', !individual);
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

  function scheduleCalendarRecalc() { scheduleCalculation(CALCULATORS.calendar); }

  async function calculateCalendar(showErrors = true) { return runCalculation(CALCULATORS.calendar, showErrors); }

  function calendarSummaryHtml(result) {
    const s = result.selection || {};
    if (result.product_type === 'flip-a3-rigel') {
      return `<div class="quote-options">
        <div><span>Блок</span><strong>12 листов А3, ${escapeHtml(s.block_paper)}, ${escapeHtml(printTypeLabel(s.print_type || '4+0'))}</strong></div>
        <div><span>Обложка</span><strong>${s.has_cover ? `${escapeHtml(s.cover_paper)}, ${escapeHtml(printTypeLabel('4+0'))}${s.cover_lamination ? `, ${escapeHtml(s.cover_lamination)}` : ''}` : 'Без обложки'}</strong></div>
        <div><span>Комплектующие</span><strong>Пружина А3 + ригель</strong></div>
        ${(s.logistics || []).length ? `<div><span>Дополнительно</span><strong>${s.logistics.map(escapeHtml).join(', ')}</strong></div>` : ''}
      </div>`;
    }
    if (result.product_type === 'mini-3-in-1') {
      const b = s.backing || {}, blocks = s.blocks || {}, h = s.header || {};
      return `<div class="quote-options">
        <div><span>Шапка</span><strong>${escapeHtml(h.paper)}, ${escapeHtml(printTypeLabel(h.print))}${h.lamination ? `, ${escapeHtml(h.lamination)}` : ''}</strong></div>
        <div><span>Подложка</span><strong>${b.mode === 'ad' ? `Рекламная ${b.width}×${b.height} мм, ${escapeHtml(b.paper)}, ${escapeHtml(printTypeLabel(b.print))}` : `Пустая ${b.width}×${b.height} мм, ${escapeHtml(b.paper)}`}</strong></div>
        <div><span>Блок</span><strong>${blocks.type === 'standard' ? 'Готовый, 12 страниц' : `Индивидуальный, ${escapeHtml(blocks.paper)}, 12 страниц`}</strong></div>
        <div><span>Комплектующие</span><strong>1 пружина · 1 люверс${s.cursor_enabled ? ' · 1 курсор' : ''}</strong></div>
        ${(s.logistics || []).length ? `<div><span>Дополнительно</span><strong>${s.logistics.map(escapeHtml).join(', ')}</strong></div>` : ''}
      </div>`;
    }
    const h = s.header || {}, blocks = s.blocks || {};
    return `<div class="quote-options">
      <div><span>Шапка</span><strong>${escapeHtml(h.paper)}, ${escapeHtml(printTypeLabel(h.print))}${h.lamination ? `, ${escapeHtml(h.lamination)}` : ''}</strong></div>
      ${(s.panels || []).map((p,i) => `<div><span>Подложка ${i+1}</span><strong>${p.mode === 'ad' ? `Рекламная ${p.width}×${p.height} мм, ${escapeHtml(p.paper)}, ${escapeHtml(printTypeLabel(p.print))}${p.lamination ? `, ${escapeHtml(p.lamination)}` : ''}` : `Пустая ${p.width}×${p.height} мм, ${escapeHtml(p.paper)}`}</strong></div>`).join('')}
      <div><span>Календарные блоки</span><strong>${blocks.type === 'standard' ? 'Готовый комплект из 3 блоков' : `Индивидуальные, ${escapeHtml(blocks.paper)}, ${blocks.background === 'filled' ? 'фон с заливкой' : 'белый фон'}`}</strong></div>
      <div><span>Комплектующие</span><strong>1 курсор · 3 пружины · ${escapeHtml(s.hanger_label || 'без подвеса')}</strong></div>
      ${(s.logistics || []).length ? `<div><span>Дополнительно</span><strong>${s.logistics.map(escapeHtml).join(', ')}</strong></div>` : ''}
    </div>`;
  }

  function renderCalendarResult(result) {
    const root = $('#calendarResult');
    if (!root) return;
    if (!state.admin || !result.admin) {
      root.innerHTML = `<div class="card quote-card">
        <div class="eyebrow">Коммерческое предложение</div>
        <h2>${escapeHtml(result.title)}</h2>
        ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.', 'без распределения логистики на единицу')}
        <div class="quote-grid">
          <div><span>Тираж</span><strong>${formatInt(result.quantity)} шт.</strong></div>
          <div><span>Сборка</span><strong>${result.selection?.assembly_enabled ? 'Включена' : 'Не включена'}</strong></div>
          <div><span>Срок производства</span><strong>${escapeHtml(result.production_time?.label || 'уточняйте')}</strong></div>
          <div><span>Редакция расчётных настроек</span><strong>№ ${escapeHtml(result.config_version)}</strong></div>
        </div>
        ${calendarSummaryHtml(result)}
        ${copyTemplateButtonHtml('calendar','calendarCopyBtn')}
      </div>`;
      bindCopyTemplateControl('calendar','calendarCopyBtn',result,calendarCopyContext,calendarFallbackText);
      return;
    }

    const a = result.admin;
    root.innerHTML = `<div class="card admin-result-card">
      <div class="result-head"><div><div class="eyebrow">Администратор</div><h2>${escapeHtml(result.title)}</h2></div>${adminClientPriceHtml(result)}</div>
      <div class="result-stats">
        <div><span>Себестоимость</span><strong>${formatMoney(a.cost.total)} ₽</strong>${adminUnitCostHtml(a.cost.total, result.quantity)}</div>
        <div><span>Наценка</span><strong>${formatMoney(a.pricing.markup_total)} ₽</strong><small>${a.pricing.applied_markup_percentage}% на печатную часть</small></div>
        <div><span>Чистая прибыль</span><strong>${formatMoney(a.pricing.profit)} ₽</strong><small>налог ${a.pricing.tax_rate_percentage}%: ${formatMoney(a.pricing.tax)} ₽</small></div>
      </div>

      <div class="admin-columns">
        <div>
          <h3>Состав расчёта</h3>
          <div class="detail-table">
            ${(a.breakdown || []).map(x => detailRow(`${x.category} · ${x.name}`, x.description, x.amount, false)).join('')}
            ${detailRow('Итого себестоимость', 'без торговых наценок и сборки', a.cost.total, true)}
          </div>
        </div>
        <div>
          <h3>Финансовая сводка</h3>
          <div class="detail-table">
            ${detailRow('Печатная часть — база наценки', 'бумага + печать + ламинация', a.pricing.markup_base)}
            ${a.pricing.standard_blocks_markup > 0 ? detailRow('Наценка готовых блоков', '', a.pricing.standard_blocks_markup) : ''}
            ${a.pricing.components_markup > 0 ? detailRow('Наценка комплектующих', '', a.pricing.components_markup) : ''}
            ${a.pricing.assembly_charge > 0 ? detailRow(`Сборка ${a.pricing.assembly_markup_percentage}%`, `база ${formatMoney(a.pricing.assembly_base)} ₽`, a.pricing.assembly_charge) : ''}
            ${detailRow('Цена до округления', '', a.pricing.raw_selling_price)}
            ${detailRow('Округление', '', a.pricing.rounding)}
            ${detailRow(`Налог ${a.pricing.tax_rate_percentage}%`, '', a.pricing.tax)}
            ${detailRow('Цена реализации', '', a.pricing.selling_price, true)}
          </div>
        </div>
      </div>

      <div class="markup-control">
        <div><strong>Основная наценка печатной части</strong><span>По конфигурации: ${a.pricing.default_markup_percentage}%</span></div>
        <div class="markup-slider-row"><input id="calendarMarkupSlider" type="range" min="0" max="200" step="1" value="${a.pricing.applied_markup_percentage}"><input id="calendarMarkupNumber" type="number" min="0" max="300" step="1" value="${a.pricing.applied_markup_percentage}"><span>%</span><button id="calendarMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div>
      </div>
      ${copyTemplateButtonHtml('calendar','calendarCopyBtn')}
    </div>`;
    bindCalendarAdminResult(result);
  }

  function bindCalendarAdminResult(result) { bindAdminResult(CALCULATORS.calendar, result, calendarCopyContext, calendarFallbackText, { sliderCap:200 }); }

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
  function calendarFallbackText(result) { return calendarCopyLines(result).join('\n'); }


