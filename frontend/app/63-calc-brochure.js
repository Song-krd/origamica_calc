  async function openBrochureCalculator() {
    showView('brochure');
    if (!state.brochureMeta) await loadBrochureMeta();
  }

  async function loadBrochureMeta() {
    setQuoteStatus('brochure', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=brochure' });
      state.brochureMeta = data.meta;
      renderBrochureMeta(data.meta);
      window.setTimeout(() => scheduleBrochureRecalc(), 0);
    } catch (e) {
      setQuoteStatus('brochure', 'error', `Не удалось загрузить настройки: ${e.message}`);
    }
  }

  function brochureSelect(selector, rows, selected = '', emptyLabel = null) {
    const el = $(selector); if (!el) return;
    const values = Array.isArray(rows) ? rows : [];
    const out = [];
    if (emptyLabel !== null) out.push(`<option value="">${escapeHtml(emptyLabel)}</option>`);
    out.push(...values.map(v => {
      const value = typeof v === 'string' ? v : v.id;
      const label = typeof v === 'string' ? v : (v.label ?? v.id);
      return `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`;
    }));
    el.innerHTML = out.join('');
    if (selected && values.some(v => (typeof v === 'string' ? v : v.id) === selected)) el.value = selected;
  }

  function renderBrochureMeta(meta) {
    // Все обязательные поля начинают пустыми: значения выбирает пользователь.
    brochureSelect('#brochureFormat', meta.formats || [], '', EMPTY_CHOICE);
    brochureSelect('#brochureBindingSide', meta.binding_sides || [], '', EMPTY_CHOICE);
    brochureSelect('#brochureBinding', meta.bindings || [], '', EMPTY_CHOICE);

    const order = ['4+0','4+4','1+0','1+1'];
    const prints = [...(meta.print_types || [])].sort((a,b) => {
      const ai=order.indexOf(a), bi=order.indexOf(b); return (ai<0?999:ai)-(bi<0?999:bi);
    });
    brochureSelect('#brochureBlockPrint', prints.map(t => ({id:t,label:printTypeLabel(t)})), '', EMPTY_CHOICE);
    brochureSelect('#brochureCoverPrint', prints.map(t => ({id:t,label:printTypeLabel(t)})), '', EMPTY_CHOICE);
    brochureSelect('#brochureBlockLamination', meta.laminations || [], '', 'Без ламинации');
    brochureSelect('#brochureCoverLamination', meta.laminations || [], '', 'Без ламинации');

    $('#brochureQuantity').value = '';
    $('#brochureTotalPages').value = '';

    $('#brochureServices').innerHTML = (meta.services || []).map((x, i) => `
      <div class="option-row service-row">
        <label class="check-label simple"><input class="brochure-service-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>
        ${x.input_required ? `<label class="count-label"><input class="brochure-service-count" data-service="${escapeHtml(x.id)}" type="number" min="1" ${x.max_count ? `max="${Number(x.max_count)}"` : ''} step="1" value="${Number(x.default_count || 1)}"><span>${escapeHtml(x.unit || 'шт')}</span></label>` : ''}
      </div>`).join('') || '<div class="muted">Нет доступных доп. услуг.</div>';
    $('#brochureLogistics').innerHTML = (meta.logistics || []).map(x => `<label class="check-label option-row simple"><input class="brochure-logistic-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>`).join('') || '<div class="muted">Нет дополнительных услуг.</div>';

    $$('.brochure-service-check,.brochure-logistic-check').forEach(el => el.addEventListener('change', scheduleBrochureRecalc));
    $$('.brochure-service-count').forEach(el => el.addEventListener('input', scheduleBrochureRecalc));
    updateBrochureFormat();
    updateBrochureCover();
    updateBrochureAssemblyVisibility();
    updateBrochureLayoutInfo();
  }

  function brochureCustomLayout(width, height) {
    const area = state.brochureMeta?.printable_area || {};
    const pw=Number(area.width || 312), ph=Number(area.height || 440), bleed=Number(area.bleed || 2);
    const w=Number(width||0)+bleed*2, h=Number(height||0)+bleed*2;
    if (w<=0 || h<=0) return {pieces:0,orientation:'horizontal'};
    const normal=Math.floor(pw/w)*Math.floor(ph/h), rotated=Math.floor(pw/h)*Math.floor(ph/w);
    return {pieces:Math.max(normal,rotated),orientation:normal>=rotated?'horizontal':'rotated'};
  }

  function brochureIsSingleSided(type) { return type === '4+0' || type === '1+0'; }
  function brochureBindingKind() {
    const id=$('#brochureBinding')?.value || '';
    return (state.brochureMeta?.bindings || []).find(x => x.id === id)?.kind || 'none';
  }

  function updateBrochureFormat() {
    const meta=state.brochureMeta; if (!meta) return;
    const row=(meta.formats || []).find(x => x.id === $('#brochureFormat').value);
    $('#brochureCustomSize')?.classList.toggle('hidden', !row?.custom);
    const currentBlock=$('#brochureBlockPaper').value;
    const currentCover=$('#brochureCoverPaper').value;
    const allowed=row?.allowed_papers?.length ? row.allowed_papers : (meta.papers || []);
    brochureSelect('#brochureBlockPaper', allowed, allowed.includes(currentBlock) ? currentBlock : '', EMPTY_CHOICE);
    brochureSelect('#brochureCoverPaper', allowed, allowed.includes(currentCover) ? currentCover : '', EMPTY_CHOICE);
    updateBrochureLayoutInfo(); scheduleBrochureRecalc();
  }

  function updateBrochureCover() {
    const enabled=!!$('#brochureHasCover')?.checked;
    $('#brochureCoverSettings')?.classList.toggle('hidden', !enabled);
    updateBrochurePagesRules();
    updateBrochureLayoutInfo(); scheduleBrochureRecalc();
  }

  function updateBrochurePagesRules() {
    const input=$('#brochureTotalPages'), hint=$('#brochurePagesHint');
    if (!input) return;
    const staple=brochureBindingKind()==='staple';
    const cover=!!$('#brochureHasCover')?.checked;
    // Скоба: тетрадный разворот = 4 полосы. Пружина и без скрепления: лист = 2 полосы (8 листов = 16 полос).
    const step=staple?4:2, min=staple?(cover?8:4):(cover?6:2);
    input.step=String(step);
    input.min=String(min);
    if (input.value!=='') {
      const next=snapToMultiple(input.value,step,min,Number(input.max)||Infinity);
      if (String(next)!==input.value) input.value=String(next);
    }
    if (hint) hint.textContent=staple
      ? 'Для скобы общее количество полос должно быть кратно 4. Если включена отдельная обложка и подложка, её 4 полосы входят в общее количество.'
      : 'Количество полос кратно 2: один лист — две полосы (8 листов = 16 полос). При отдельной обложке 4 полосы относятся к обложке, остальные — к блоку.';
  }

  function updateBrochureAssemblyVisibility() {
    const kind=brochureBindingKind();
    const relevant=kind==='spring' || kind==='staple';
    const checkbox=$('#brochureAssemblyEnabled');
    if (!state.admin && checkbox) checkbox.checked=true;
    $('#brochureAssemblyManagerNote')?.classList.toggle('hidden', state.admin || !relevant);
    $('#brochureAssemblyAdminRow')?.classList.toggle('hidden', !state.admin || !relevant);
    updateBrochurePagesRules();
    updateBrochureLayoutInfo();
  }

  function brochurePreviewData() {
    const meta=state.brochureMeta; if (!meta) return null;
    const format=$('#brochureFormat').value;
    const row=(meta.formats || []).find(x => x.id===format);
    let width=Number(row?.width||0), height=Number(row?.height||0);
    if (row?.custom) { width=Number($('#brochureWidth').value||0); height=Number($('#brochureHeight').value||0); }
    const q=Math.max(0,Number($('#brochureQuantity').value||0));
    const requestedTotal=Math.max(0,Number($('#brochureTotalPages').value||0));
    const hasCover=!!$('#brochureHasCover').checked;
    const coverPages=hasCover?4:0;
    const requested=Math.max(0,requestedTotal-coverPages);
    const kind=brochureBindingKind(), blockPrint=$('#brochureBlockPrint').value, coverPrint=$('#brochureCoverPrint').value;
    const divisor=kind==='staple'?4:1;
    const pages=requested;
    const invalidStaplePages=kind==='staple' && requestedTotal % 4 !== 0;
    const side=$('#brochureBindingSide').value || 'long';
    const spread=side==='short'?{width,height:height*2}:{width:width*2,height};
    const pageLayout=brochureCustomLayout(width,height), spreadLayout=brochureCustomLayout(spread.width,spread.height);
    const isStaple=kind==='staple';
    let coverUnits=hasCover?(isStaple?1:(brochureIsSingleSided(coverPrint)?2:1)):0;
    let blockUnits=isStaple?Math.ceil(pages/4):(brochureIsSingleSided(blockPrint)?pages:Math.ceil(pages/2));
    let blockPieces=isStaple?spreadLayout.pieces:pageLayout.pieces, coverPieces=isStaple?spreadLayout.pieces:pageLayout.pieces;
    let blockSheets=blockPieces>0?Math.ceil(blockUnits*q/blockPieces):0;
    let coverSheets=hasCover&&coverPieces>0?Math.ceil(coverUnits*q/coverPieces):0;
    let combined=false;
    if (!isStaple && hasCover && $('#brochureBlockPaper').value === $('#brochureCoverPaper').value && blockPrint===coverPrint && pageLayout.pieces>0) {
      const combinedPages=pages+2, units=brochureIsSingleSided(blockPrint)?combinedPages:Math.ceil(combinedPages/2);
      blockSheets=Math.ceil(units*q/pageLayout.pieces); coverSheets=0; combined=true;
    }
    return {width,height,q,requestedTotal,requested,pages,totalPages:pages+coverPages,coverPages,divisor,spread,pageLayout,spreadLayout,isStaple,invalidStaplePages,blockSheets,coverSheets,total:blockSheets+coverSheets,combined};
  }

  function updateBrochureLayoutInfo() {
    const box=$('#brochureLayoutInfo'); if (!box) return;
    const d=brochurePreviewData();
    if (!d || !d.width || !d.height || !d.q || !d.requestedTotal) { box.innerHTML='Укажите формат, тираж и общее количество страниц.'; return; }
    if (d.coverPages && d.requestedTotal <= d.coverPages) { box.innerHTML='<strong>Внимание:</strong> при отдельной обложке общее количество страниц должно быть больше 4.'; return; }
    if (d.invalidStaplePages) { box.innerHTML='<strong>Внимание:</strong> для брошюры на скобе количество полос должно быть кратно 4.'; return; }
    if (!d.pageLayout.pieces || !d.spreadLayout.pieces) {
      box.innerHTML=`<strong>Внимание:</strong> размер не проходит в печатное поле. Закрытый ${formatInt(d.width)}×${formatInt(d.height)} мм, раскрытый ${formatInt(d.spread.width)}×${formatInt(d.spread.height)} мм.`; return;
    }
    const adjust=` · всего страниц: ${formatInt(d.requestedTotal)}${d.coverPages?` (блок ${formatInt(d.pages)} + обложка ${formatInt(d.coverPages)})`:''}`;
    const mode=d.isStaple?`скоба, ${formatInt(d.spreadLayout.pieces)} разворота на SRA3`:`пружина/листовая сборка, ${formatInt(d.pageLayout.pieces)} закрытых листа на SRA3`;
    const combine=d.combined?' · обложка/подложка объединены с блоком по бумаге и печати':'';
    box.innerHTML=`<strong>Раскладка:</strong> ${mode}${adjust}<br><strong>SRA3:</strong> блок ${formatInt(d.blockSheets)}, обложка/подложка ${formatInt(d.coverSheets)}, всего ${formatInt(d.total)}${combine}`;
  }

  function collectBrochureParams() {
    const services=$$('.brochure-service-check:checked').map(cb => {
      const count=$(`.brochure-service-count[data-service="${cssEscape(cb.value)}"]`);
      return {name:cb.value,count:Math.max(1,Number(count?.value||1))};
    });
    const params={
      format:$('#brochureFormat').value,
      quantity:Number($('#brochureQuantity').value||0),
      total_pages:Number($('#brochureTotalPages').value||0),
      binding_side:$('#brochureBindingSide').value,
      binding:$('#brochureBinding').value,
      block_paper:$('#brochureBlockPaper').value,
      block_print:$('#brochureBlockPrint').value,
      block_lamination:$('#brochureBlockLamination').value,
      has_cover:!!$('#brochureHasCover').checked,
      cover_paper:$('#brochureCoverPaper').value,
      cover_print:$('#brochureCoverPrint').value,
      cover_lamination:$('#brochureCoverLamination').value,
      post_processing:services,
      logistics:$$('.brochure-logistic-check:checked').map(x=>x.value),
      assembly_enabled:state.admin ? !!$('#brochureAssemblyEnabled').checked : true,
    };
    if ($('#brochureFormat').value==='Кастомный') { params.width=Number($('#brochureWidth').value||0); params.height=Number($('#brochureHeight').value||0); }
    if (state.admin && state.brochureMarkupOverride!==null) params.main_markup_percentage=state.brochureMarkupOverride;
    return params;
  }

  function brochureMissing(p) {
    return !p.format || !p.quantity || !p.total_pages || !p.binding_side || !p.binding || !p.block_paper || !p.block_print
      || (p.has_cover && (!p.cover_paper || !p.cover_print))
      || (p.format === 'Кастомный' && (!p.width || !p.height));
  }

  function scheduleBrochureRecalc() { scheduleCalculation(CALCULATORS.brochure); }

  async function calculateBrochure(showErrors = true) { return runCalculation(CALCULATORS.brochure, showErrors); }

  function brochureSideLabel(v){return v==='short'?'По короткой стороне':'По длинной стороне';}

  function renderBrochureResult(result) {
    const s = result.selection || {}, services = s.post_processing || [], log = s.logistics || [];
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      notes: ['Без распределения логистики на единицу',
        result.page_adjusted ? `Введено ${formatInt(result.requested_total_pages)} стр.; по технологии рассчитано ${formatInt(result.calculation_total_pages)} стр.${result.cover_page_count ? ` (блок ${formatInt(result.calculation_block_pages)} + обложка ${formatInt(result.cover_page_count)})` : ''}` : ''],
      params: [['Формат', result.format.label], ['Тираж', `${formatInt(result.quantity)} шт.`],
        ['Всего полос', `${formatInt(result.requested_total_pages)}${result.cover_page_count ? ` (блок ${formatInt(result.calculation_block_pages)} + обложка ${formatInt(result.cover_page_count)})` : ''}`],
        ['Скрепление', s.binding || 'Без скрепления'], ['Сторона', brochureSideLabel(s.binding_side)],
        ['Блок', `${s.block_paper}, ${printTypeLabel(s.block_print)}`], ['Ламинация блока', s.block_lamination || ''],
        ['Обложка', s.has_cover ? `${s.cover_paper}, ${printTypeLabel(s.cover_print)}` : 'Без отдельной обложки'], ['Ламинация обложки', s.cover_lamination || ''],
        ['Доп. услуги', services.map(x => `${x.name}${Number(x.count) > 1 ? ` × ${formatInt(x.count)}` : ''}`).join(', ')],
        ['Сборка', result.assembly_enabled ? 'Включена' : ''], ['Дополнительно', log.join(', ')],
        ['SRA3', `${formatInt(result.sheets.total)} лист.`], ['Срок производства', result.production_time?.label || 'уточняйте']],
      copy: brochureCopyContext,
    };
    if (result.admin) {
      const a = result.admin, p = a.pricing, blockLam = a.block?.lamination, coverLam = a.cover?.lamination;
      const coverSeparate = a.cover.enabled && !a.cover.combined_with_block;
      model.admin = {
        kpis: [['Себестоимость', a.cost.total, unitCostText(a.cost.total, result.quantity)], ['Наценка', p.markup_total, `${p.applied_markup_percentage}%`],
          ['Чистая прибыль', p.profit, `налог ${p.tax_rate_percentage}%: ${moneyText(p.tax)}`]],
        costs: [
          { title: 'Блок', rows: [
            ['Бумага', `${formatInt(a.block.paper.sheets)} лист. × ${moneyText(a.block.paper.price_per_sheet)}`, a.block.paper.cost],
            [`Печать ${a.block.print.type}`, `${a.block.print.description} · ${moneyText(a.block.print.price_per_sheet)}/лист`, a.block.print.cost],
            ...(blockLam ? [[blockLam.name, blockLam.description, blockLam.cost]] : [])] },
          { title: 'Обложка / подложка', rows: [
            ...(coverSeparate ? [['Бумага', `${formatInt(a.cover.paper.sheets)} лист. × ${moneyText(a.cover.paper.price_per_sheet)}`, a.cover.paper.cost],
              [`Печать ${a.cover.print.type}`, `${a.cover.print.description} · ${moneyText(a.cover.print.price_per_sheet)}/лист`, a.cover.print.cost]] : []),
            ...(a.cover.enabled && a.cover.combined_with_block ? [['Бумага и печать', 'объединены с блоком', 0]] : []),
            ...(coverLam ? [[coverLam.name, coverLam.description, coverLam.cost]] : [])] },
          { title: 'Скрепление и сборка', rows: [
            ...(a.binding ? [[a.binding.name, a.binding.description, a.binding.cost]] : []),
            ...(a.assembly.enabled ? [[`Сборка +${a.assembly.rate_percentage}%`, `база ${moneyText(a.assembly.base)}`, a.assembly.cost]] : [])] },
          { title: 'Доп. услуги и логистика', rows: [...(a.post_processing || []).map(x => [x.name, x.description, x.cost]), ...(a.logistics || []).map(x => [x.name, x.description, x.cost])] }],
        costTotal: ['Итого себестоимость', `${formatInt(result.sheets.total)} лист. SRA3`, a.cost.total],
        sales: [['База наценки', 'вся производственная себестоимость, включая сборку; без логистики', p.markup_base], ['Цена до округления', '', p.raw_selling_price],
          ['Округление', '', p.rounding], [`Налог ${p.tax_rate_percentage}%`, '', p.tax]],
        salesTotal: ['Цена реализации', '', p.selling_price],
        markup: { label: 'Основная наценка', value: p.applied_markup_percentage, def: p.default_markup_percentage, max: 200 },
      };
    }
    renderCalcResult(CALCULATORS.brochure, result, model);
  }

  function brochureCopyContext(result){
    const s=result.selection||{}; const postpress=(s.post_processing||[]).map(x=>x.name).join(', '); const additionalServices=(s.logistics||[]).join(', '); return {title:'Брошюра',format:result.format.label,quantity:`${formatInt(result.quantity)} шт.`,spread_size:`${result.layout.spread.width}×${result.layout.spread.height} мм`,total_pages:formatInt(result.requested_total_pages),block_pages:formatInt(result.calculation_block_pages),cover_pages:result.cover_page_count?formatInt(result.cover_page_count):'',block:`${s.block_paper}, ${printTypeLabel(s.block_print)}`,block_lamination:s.block_lamination?`Ламинация блока: ${s.block_lamination}`:'',binding:s.binding||'без скрепления',binding_side:brochureSideLabel(s.binding_side),cover:s.has_cover?`Обложка/подложка: ${s.cover_paper}, ${printTypeLabel(s.cover_print)}`:'Обложка/подложка: без отдельной обложки и подложки',cover_lamination:s.cover_lamination?`Ламинация обложки: ${s.cover_lamination}`:'',postpress,postpress_plain:postpress,services:postpress,services_plain:postpress,assembly:result.assembly_enabled?'Сборка: включена':'',additional_services:additionalServices,additional_services_plain:additionalServices,logistics:additionalServices,logistics_plain:additionalServices,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }

