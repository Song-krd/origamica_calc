  async function openNotepadCalculator() {
    showView('notepad');
    if (!state.notepadMeta) await loadNotepadMeta();
  }

  async function loadNotepadMeta() {
    const result = $('#notepadResult');
    if (result) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=notepad' });
      state.notepadMeta = data.meta;
      renderNotepadMeta(data.meta);
      window.setTimeout(() => scheduleNotepadRecalc(), 0);
      if (result) result.innerHTML = '<div class="card result-empty"><strong>Блокноты готовы к расчёту.</strong><span>Заполните параметры и нажмите «Рассчитать стоимость».</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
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

  function updateNotepadFormat() {
    const meta = state.notepadMeta;
    if (!meta) return;
    const row = (meta.formats || []).find(x => x.id === $('#notepadFormat').value);
    $('#notepadCustomSize').classList.toggle('hidden', !row?.custom);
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
    const coverSheets = Math.ceil((quantity * 2) / pieces);
    const blockSheets = Math.ceil((quantity * pages) / pieces);
    const total = coverSheets + blockSheets;
    box.innerHTML = `<strong>Раскладка:</strong> ${formatInt(pieces)} стр. на SRA3 · <strong>обложка/подложка:</strong> ${formatInt(coverSheets)} лист. · <strong>блок:</strong> ${formatInt(blockSheets)} лист. · <strong>всего:</strong> ${formatInt(total)} лист. SRA3`;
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
    const root = $('#notepadResult');
    if (!root) return;
    const s = result.selection || {};
    const serviceNames = s.post_processing || [];
    // 2.5.35: only administrators receive production cost in the summary.
    const notepadAside = $('#view-notepad .v2-shared-aside');
    if (notepadAside) {
      let costBox = notepadAside.querySelector('.notepad-side-cost');
      if (!costBox) {
        costBox = document.createElement('div');
        costBox.className = 'notepad-side-cost';
        const summary = $('#notepadSummaryBar');
        summary?.querySelector('.calc-summary-info')?.appendChild(costBox);
      }
      const adminCost = state.admin && result.admin ? result.admin.cost : null;
      costBox.hidden = !adminCost;
      costBox.innerHTML = adminCost ? `<div class="notepad-side-cost-title">Себестоимость</div>
        <strong>${formatMoney(adminCost.total)} ₽</strong>
        <span>${formatMoney(actualAdminUnitPrice(adminCost.total, result.quantity))} ₽ / шт.</span>
        <small>Фактический тираж: ${formatInt(result.quantity)} шт.</small>` : '';
      notepadAside.classList.toggle('notepad-has-cost', !!adminCost);
    }
    if (!state.admin || !result.admin) {
      root.innerHTML = `
        <div class="card quote-card">
          <div class="eyebrow">Коммерческое предложение</div>
          <h2>Блокнот ${escapeHtml(result.format.label)}</h2>
          ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.')}
          <div class="quote-grid">
            <div><span>Формат</span><strong>${escapeHtml(result.format.label)}</strong></div>
            <div><span>Тираж</span><strong>${formatInt(result.quantity)} шт.</strong></div>
            <div><span>Листов в блокноте</span><strong>${formatInt(result.pages)}</strong></div>
            <div><span>Брошюровка</span><strong>${escapeHtml(notepadOrientationLabel(s.orientation))}</strong></div>
            <div><span>Обложка / подложка</span><strong>${escapeHtml(s.cover_paper)}, ${escapeHtml(printTypeLabel(s.cover_print))}</strong></div>
            <div><span>Блок</span><strong>${escapeHtml(s.block_paper)}, ${escapeHtml(printTypeLabel(s.block_print))}</strong></div>
            <div><span>Пружина</span><strong>${escapeHtml(s.binding)}</strong></div>
            <div><span>Срок производства</span><strong>${escapeHtml(result.production_time?.label || 'уточняйте')}</strong></div>
          </div>
          ${(s.cover_lamination || serviceNames.length) ? `<div class="quote-options">
            ${s.cover_lamination ? `<div><span>Ламинация обложки</span><strong>${escapeHtml(s.cover_lamination)}</strong></div>` : ''}
            ${serviceNames.length ? `<div><span>Постпечатная обработка</span><strong>${serviceNames.map(escapeHtml).join(', ')}</strong></div>` : ''}
          </div>` : ''}
          ${copyTemplateButtonHtml('notepad','notepadCopyBtn')}
        </div>`;
      bindCopyTemplateControl('notepad','notepadCopyBtn',result,notepadCopyContext,notepadFallbackText);
      return;
    }

    const a = result.admin;
    const coverLam = a.cover?.lamination;
    root.innerHTML = `
      <div class="card admin-result-card">
        <div class="result-head"><div><div class="eyebrow">Администратор</div><h2>Детальный расчёт блокнота</h2></div>${adminClientPriceHtml(result)}</div>
        <div class="result-stats">
          <div><span>Себестоимость</span><strong>${formatMoney(a.cost.total)} ₽</strong>${adminUnitCostHtml(a.cost.total, result.quantity)}</div>
          <div><span>Наценка</span><strong>${formatMoney(a.pricing.markup_total)} ₽</strong><small>${a.pricing.applied_markup_percentage}%</small></div>
          <div><span>Чистая прибыль</span><strong>${formatMoney(a.pricing.profit)} ₽</strong><small>налог ${a.pricing.tax_rate_percentage}%: ${formatMoney(a.pricing.tax)} ₽</small></div>
        </div>

        <div class="admin-columns">
          <div>
            <h3 class="admin-column-heading">Расходы и себестоимость</h3>
            <div class="notepad-cost-table-scroll"><table class="notepad-cost-table"><thead><tr><th>Операция</th><th>Расчёт / тариф</th><th>Сумма</th></tr></thead><tbody>
              ${notepadCostRow('Обложка/подложка · бумага', `${formatInt(a.cover.paper.sheets)} лист. × ${formatMoney(a.cover.paper.price_per_sheet)} ₽`, a.cover.paper.cost)}
              ${notepadCostRow(`Обложка/подложка · печать ${a.cover.print.type}`, `${a.cover.print.description} · ${formatMoney(a.cover.print.price_per_sheet)} ₽/лист`, a.cover.print.cost)}
              ${coverLam ? notepadCostRow(`Обложка · ${coverLam.name}`, coverLam.description, coverLam.cost) : ''}
              ${notepadCostRow('Блок · бумага', `${formatInt(a.block.paper.sheets)} лист. × ${formatMoney(a.block.paper.price_per_sheet)} ₽`, a.block.paper.cost)}
              ${notepadCostRow(`Блок · печать ${a.block.print.type}`, `${a.block.print.description} · ${formatMoney(a.block.print.price_per_sheet)} ₽/лист`, a.block.print.cost)}
              ${notepadCostRow(a.binding.name, a.binding.description, a.binding.cost)}
              ${(a.post_processing || []).map(x => notepadCostRow(x.name, x.description, x.cost)).join('')}
              ${notepadCostRow('Итого себестоимость', `${formatInt(result.sheets.total)} лист. SRA3`, a.cost.total, true)}
            </tbody></table></div>
          </div>
          <div>
            <h3 class="admin-column-heading">Продажа, наценки и прибыль</h3>
            <div class="notepad-finance-kpis">
              <div><span>Себестоимость</span><strong>${formatMoney(a.cost.total)} ₽</strong><small>${formatMoney(actualAdminUnitPrice(a.cost.total, result.quantity))} ₽ / шт.</small></div>
              <div><span>Наценка</span><strong>${formatMoney(a.pricing.markup_total)} ₽</strong><small>${a.pricing.applied_markup_percentage}% основная</small></div>
              <div><span>Чистая прибыль</span><strong>${formatMoney(a.pricing.profit)} ₽</strong><small>Налог ${a.pricing.tax_rate_percentage}%: ${formatMoney(a.pricing.tax)} ₽</small></div>
            </div>
            <div class="detail-table">
              ${detailRow('База наценки', 'вся производственная себестоимость блокнота', a.pricing.markup_base)}
              ${detailRow('Цена до округления', '', a.pricing.raw_selling_price)}
              ${detailRow('Округление', '', a.pricing.rounding)}
              ${detailRow(`Налог ${a.pricing.tax_rate_percentage}%`, '', a.pricing.tax)}
              ${detailRow('Цена реализации', '', a.pricing.selling_price, true)}
            </div>
          </div>
        </div>

        <div class="markup-control">
          <div><strong>Основная наценка</strong><span>По конфигурации: ${a.pricing.default_markup_percentage}%</span></div>
          <div class="markup-slider-row"><input id="notepadMarkupSlider" type="range" min="0" max="200" step="1" value="${a.pricing.applied_markup_percentage}"><input id="notepadMarkupNumber" type="number" min="0" max="300" step="1" value="${a.pricing.applied_markup_percentage}"><span>%</span><button id="notepadMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div>
        </div>
      </div>`;
    bindNotepadAdminResult(result);
  }

  function notepadCostRow(name, description, value, strong = false) {
    return `<tr class="${strong ? 'total' : ''}"><th scope="row">${escapeHtml(name)}</th><td>${escapeHtml(description || '')}</td><td>${formatMoney(value)} ₽</td></tr>`;
  }

  function bindNotepadAdminResult(result) { bindAdminResult(CALCULATORS.notepad, result, notepadCopyContext, notepadFallbackText, { sliderCap:200 }); }

  function notepadCopyContext(result) {
    const s=result.selection||{}; const postpress=(s.post_processing||[]).join(', '); return {title:'Блокнот',format:result.format.label,quantity:`${formatInt(result.quantity)} шт.`,pages:formatInt(result.pages),cover:`${s.cover_paper}, ${printTypeLabel(s.cover_print)}`,cover_lamination:s.cover_lamination?`Ламинация обложки: ${s.cover_lamination}`:'',block:`${s.block_paper}, ${printTypeLabel(s.block_print)}`,binding:s.binding||'',binding_side:notepadOrientationLabel(s.orientation),postpress,postpress_plain:postpress,services:postpress,services_plain:postpress,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }
  function notepadFallbackText(result){const c=notepadCopyContext(result);return [`${c.title} ${c.format}`,`Тираж: ${c.quantity}`,`Количество листов: ${c.pages}`,`Обложка/подложка: ${c.cover}`,c.cover_lamination,`Блок: ${c.block}`,`Пружина: ${c.binding}`,`Брошюровка: ${c.binding_side}`,c.services,`Срок производства: ${c.lead_time}`,`Стоимость: ${c.total}`,`Цена за шт.: ${c.unit_price}`].filter(Boolean).join('\n');}


