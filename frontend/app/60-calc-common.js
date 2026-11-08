  function formatMoney(value) {
    return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));
  }

  function formatInt(value) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Number(value || 0));
  }

  const moneyText = value => `${formatMoney(value)} ₽`;
  const percentText = value => `${formatMoney(value).replace(',00', '')}%`;
  const daysText = value => `${formatMoney(value).replace(',00', '')} дн.`;
  function unitCostText(totalCost, quantity, unitLabel = 'шт.') {
    const q = Number(quantity || 0);
    return q > 0 ? `${formatMoney(Number(totalCost || 0) / q)} ₽ / ${unitLabel}` : '';
  }

  // ───────── Общий блок результата ─────────
  // Калькулятор описывает результат данными, разметку строит renderCalcResult:
  //   справа — цена, цена за единицу, статус, кнопки копирования, параметры заказа;
  //   ниже   — карточка администратора: себестоимость, наценка, прибыль, ползунок наценки;
  //   под формой (#<dom>Result) — таблицы расходов и продажи (только администратору).
  // model = {
  //   total, unit: 'текст', notes: ['строка'], params: [[подпись, значение]],
  //   copy: contextBuilder,
  //   admin: { kpis: [[подпись, сумма, пояснение]], costs: [{ title, rows: [[операция, тариф, сумма]] }],
  //            costTotal: [подпись, пояснение, сумма], sales: [[…]], salesTotal: [подпись, пояснение, сумма],
  //            extra: [{ title, html }], markup: { label, value, def, min, max, step } }
  // }
  const QUOTE_STATUS = { idle:'Заполните параметры заказа', busy:'Пересчитываем…', ok:'Расчёт актуален' };

  // Начальное состояние калькуляторов цифровой печати — пустое: у обязательных списков
  // нет предвыбранного значения, расчёт начинается после заполнения всех полей.
  const EMPTY_CHOICE = 'Выберите…';
  function emptyOption(label = EMPTY_CHOICE) { return `<option value="">${escapeHtml(label)}</option>`; }
  // Варианты списка из строк или {id, label}: необязательный пустой пункт сверху; выбранное
  // значение сохраняется, если оно есть среди вариантов, иначе выбран первый пункт.
  function fillSelect(selector, rows, selected = '', emptyLabel = null) {
    const el = $(selector); if (!el) return;
    const list = Array.isArray(rows) ? rows : [];
    const id = row => typeof row === 'string' ? row : row.id;
    const label = row => typeof row === 'string' ? row : (row.label ?? row.id);
    el.innerHTML = (emptyLabel !== null ? emptyOption(emptyLabel) : '') + list.map(row => `<option value="${escapeHtml(id(row))}">${escapeHtml(label(row))}</option>`).join('');
    if (selected && list.some(row => id(row) === selected)) el.value = selected;
  }

  function quoteEl(dom, part) { return document.getElementById(dom + part); }

  // Названия незаполненных обязательных полей формы: видимые, доступные, пустые поля с
  // required, списки с пустым пунктом «Выберите…» и размеры кастомного формата.
  function missingFieldLabels(dom) {
    const form = document.getElementById(`${dom}CalculatorForm`);
    if (!form) return [];
    const names = [];
    for (const el of form.querySelectorAll('select, input:not([type=checkbox]):not([type=radio]):not([type=hidden])')) {
      if (el.disabled || el.value !== '' || el.closest('.hidden, [hidden]') || el.offsetParent === null) continue;
      const placeholder = el.tagName === 'SELECT' && el.options[0]?.value === '' && el.options[0].textContent.trim() === EMPTY_CHOICE;
      const custom = !!el.closest('[id$="CustomSize"]');
      if (!el.required && !placeholder && !custom) continue;
      const label = el.closest('label');
      const text = label ? [...label.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim() : '';
      const name = (text || el.getAttribute('aria-label') || '').replace(/[,:]\s*$/, '');
      if (name && !names.includes(name)) names.push(name);
    }
    return names;
  }

  function missingHint(dom) {
    const names = missingFieldLabels(dom);
    return names.length ? `Не заполнено: ${names.join(', ')}` : '';
  }

  function setQuoteStatus(dom, tone, text = QUOTE_STATUS[tone] || '') {
    const hint = tone === 'idle' && text === QUOTE_STATUS.idle ? missingHint(dom) : '';
    const quote = quoteEl(dom, 'Quote');
    if (quote) quote.dataset.state = tone;
    const status = quoteEl(dom, 'SummaryStatus');
    if (status) {
      status.textContent = hint || text;
      status.title = hint;
      status.className = `ds-badge has-dot calc-status ${tone === 'ok' ? 'is-ok' : tone === 'error' ? 'is-danger' : ''}`;
    }
    const retry = quoteEl(dom, 'SummaryRetry');
    if (retry) retry.hidden = tone !== 'error';
    const total = quoteEl(dom, 'SummaryTotal');
    if (total) {
      if (tone === 'ok') total.removeAttribute('aria-label');
      else total.setAttribute('aria-label', `${total.textContent}: цена неактуальна, ожидается пересчёт`);
    }
    syncQuote(dom);
    if (tone === 'ok' && DIGITAL_MODULES.includes(dom)) noteConfigVersion(accepted.get(dom)?.result?.config_version);
    compareOnQuote(dom);
  }

  // Кнопки копирования доступны только для актуального, принятого результата.
  function syncQuote(dom) {
    const module = dom;
    const canClient = window.CalculatorQuote.canCopy(module, 'client');
    const canSupplier = window.CalculatorQuote.canCopy(module, 'supplier');
    const idleHint = quoteEl(dom, 'Quote')?.dataset.state === 'idle' ? missingHint(dom) : '';
    for (const id of ['SummaryCopy', 'MobileCopy']) {
      const b = quoteEl(dom, id);
      if (!b) continue;
      b.disabled = !canClient;
      if (canClient || !idleHint) b.removeAttribute('title'); else b.title = idleHint;
    }
    if (DIGITAL_MODULES.includes(dom)) syncProposalButton(dom);
    const purchase = quoteEl(dom, 'SummaryPurchase');
    if (purchase) {
      const entry = accepted.get(module);
      purchase.hidden = !(state.admin && entry?.result?.admin);
      purchase.disabled = !canSupplier;
    }
  }

  function clearQuote(dom) {
    for (const [id, text] of [['SummaryTotal', '—'], ['SummaryUnit', ''], ['MobileTotal', '—']]) { const el = quoteEl(dom, id); if (el) el.textContent = text; }
    quoteEl(dom, 'SummaryNotes')?.replaceChildren();
    quoteEl(dom, 'Params')?.replaceChildren();
    const panel = quoteEl(dom, 'AdminPanel');
    if (panel) { panel.hidden = true; panel.replaceChildren(); }
    quoteEl(dom, 'Result')?.replaceChildren();
    setQuoteStatus(dom, 'idle');
  }

  function quoteParamsHtml(rows) {
    return (rows || []).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      .map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
  }

  function calcTableHtml(head, groups, total) {
    const body = groups.filter(g => g.rows?.length).map(g => `${g.title ? `<tr class="calc-table-group"><th colspan="3" scope="colgroup">${escapeHtml(g.title)}</th></tr>` : ''}${g.rows.map(([name, note, amount]) =>
      `<tr><th scope="row">${escapeHtml(name)}</th><td class="calc-table-note">${escapeHtml(note || '')}</td><td class="calc-table-amount">${moneyText(amount)}</td></tr>`).join('')}`).join('');
    const foot = total ? `<tfoot><tr><th scope="row">${escapeHtml(total[0])}</th><td class="calc-table-note">${escapeHtml(total[1] || '')}</td><td class="calc-table-amount">${moneyText(total[2])}</td></tr></tfoot>` : '';
    return `<div class="table-scroll"><table class="calc-table"><thead><tr>${head.map((h, i) => `<th scope="col"${i === 2 ? ' class="calc-table-amount"' : ''}>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody>${foot}</table></div>`;
  }

  function adminPanelHtml(dom, admin) {
    const m = admin.markup;
    return `<div class="ds-card-head"><h2>Наценка и прибыль</h2><span class="ds-badge">Администратор</span></div>
      <div class="ds-card-body calc-admin-body">
        <dl class="calc-kpis">${(admin.kpis || []).map(([k, v, note]) => `<div><dt>${escapeHtml(k)}${note ? `<small>${escapeHtml(note)}</small>` : ''}</dt><dd>${moneyText(v)}</dd></div>`).join('')}</dl>
        ${m ? `<div class="markup-control">
          <div class="markup-control-head"><label for="${dom}MarkupNumber">${escapeHtml(m.label || 'Наценка')}</label><span>по конфигурации ${percentText(m.def)}</span></div>
          <input id="${dom}MarkupSlider" type="range" min="${Number(m.min ?? 0)}" max="${Number(m.max ?? 200)}" step="${Number(m.step ?? 1)}" value="${Number(m.value || 0)}" aria-label="${escapeHtml(m.label || 'Наценка')}, ползунок">
          <div class="markup-control-row">
            <div class="markup-number"><input id="${dom}MarkupNumber" type="number" min="${Number(m.min ?? 0)}" max="${Number(m.limitMax ?? 300)}" step="${Number(m.step ?? 1)}" value="${Number(m.value || 0)}" inputmode="decimal"><span aria-hidden="true">%</span></div>
            <button id="${dom}MarkupReset" class="btn small ghost" type="button">По умолчанию</button>
          </div>
        </div>` : ''}
      </div>`;
  }

  function renderCalcResult(calc, result, model) {
    const { dom, module } = calc;
    const total = moneyText(model.total);
    quoteEl(dom, 'SummaryTotal').textContent = total;
    quoteEl(dom, 'SummaryUnit').textContent = model.unit || '';
    const mobile = quoteEl(dom, 'MobileTotal'); if (mobile) mobile.textContent = total;
    quoteEl(dom, 'SummaryNotes').innerHTML = (model.notes || []).filter(Boolean).map(n => `<p>${escapeHtml(n)}</p>`).join('');
    quoteEl(dom, 'Params').innerHTML = quoteParamsHtml(model.params);
    registerQuoteCopy(module, result, model.copy, 'client');

    const panel = quoteEl(dom, 'AdminPanel'), details = quoteEl(dom, 'Result');
    const admin = state.admin && result.admin ? model.admin : null;
    if (!admin) {
      panel.hidden = true; panel.replaceChildren(); details.replaceChildren();
    } else {
      panel.innerHTML = adminPanelHtml(dom, admin);
      panel.hidden = false;
      details.innerHTML = `<section class="ds-card calc-detail-card"><div class="ds-card-head"><h2>Расходы и себестоимость</h2><span class="ds-badge">Администратор</span></div>
          ${calcTableHtml(['Операция', 'Расчёт / тариф', 'Сумма'], admin.costs || [], admin.costTotal)}</section>
        <section class="ds-card calc-detail-card"><div class="ds-card-head"><h2>Продажа</h2></div>
          ${calcTableHtml(['Статья', 'Пояснение', 'Сумма'], [{ rows: admin.sales || [] }], admin.salesTotal)}</section>
        ${(admin.extra || []).map(x => `<section class="ds-card calc-detail-card"><div class="ds-card-head"><h2>${escapeHtml(x.title)}</h2></div>${x.html}</section>`).join('')}`;
      if (admin.markup) bindMarkupOverride(calc, { sliderCap: Number(admin.markup.max ?? 200), ...(admin.markupOptions || {}) });
      registerQuoteCopy(module, result, r => supplierCopyContext(module, r, model.copy), 'supplier');
    }
    setQuoteStatus(dom, 'ok');
  }

  function wideCandidatesHtml(candidates) {
    return `<div class="table-scroll"><table class="calc-table"><thead><tr><th scope="col">Поставщик</th><th scope="col">Рулон</th><th scope="col">Срок</th><th scope="col" class="calc-table-amount">Себестоимость</th><th scope="col" class="calc-table-amount">Цена клиенту</th></tr></thead><tbody>${candidates.map(x => `<tr><th scope="row">${escapeHtml(x.supplier?.name || '')}</th><td>${formatInt(x.layout?.roll_width_mm)} мм</td><td>${daysText(x.supplier?.lead_time_days)}</td><td class="calc-table-amount">${moneyText(x.costs?.supplier_cost)}</td><td class="calc-table-amount"><strong>${moneyText(x.costs?.manager_price)}</strong></td></tr>`).join('')}</tbody></table></div>`;
  }

  // ───────── Общий каркас калькулятора ─────────
  // У калькуляторов одинаковый цикл: собрать параметры → запрос → принять только самый свежий
  // ответ → показать результат. Модуль описывает только своё: как собрать параметры,
  // как показать результат и (необязательно) дополнительную проверку перед запросом.
  // key — префикс полей в state (sticker…), dom — префикс id в разметке (stickers…).
  const CALCULATORS = {
    notepad:  { module:'notepad',  dom:'notepad',  key:'notepad',  calculate:s => calculateNotepad(s), collect:() => collectNotepadParams(),  renderMeta:(m, p) => renderNotepadMeta(m, p),  missing:p => notepadMissing(p),  render:r => renderNotepadResult(r),  before:() => { const copy = document.getElementById('notepadSummaryCopy'); if (copy) copy.disabled = true; updateNotepadSheetInfo(); } },
    brochure: { module:'brochure', dom:'brochure', key:'brochure', calculate:s => calculateBrochure(s), collect:() => collectBrochureParams(), renderMeta:(m, p) => renderBrochureMeta(m, p), missing:p => brochureMissing(p), render:r => renderBrochureResult(r), before:() => updateBrochureLayoutInfo(), validate:params => brochureBindingKind() === 'staple' && params.total_pages % 4 !== 0 ? 'Для брошюры на скобе количество полос должно быть кратно 4.' : '' },
    calendar: { module:'calendar', dom:'calendar', key:'calendar', calculate:s => calculateCalendar(s), collect:() => collectCalendarParams(), renderMeta:(m, p) => renderCalendarMeta(m, p), missing:p => calendarMissing(p), render:r => renderCalendarResult(r) },
    film:     { module:'film',     dom:'film',     key:'film',     calculate:s => calculateFilm(s),     collect:() => collectFilmParams(),     renderMeta:(m, p) => renderFilmMeta(m, p),     render:r => renderFilmResult(r) },
    banner:   { module:'banner',   dom:'banner',   key:'banner',   calculate:s => calculateBanner(s),   collect:() => collectBannerParams(),   renderMeta:(m, p) => renderBannerMeta(m, p),   render:r => renderBannerResult(r) },
    other:    { module:'other',    dom:'other',    key:'other',    calculate:s => calculateOther(s),    collect:() => collectOtherParams(),    renderMeta:(m, p) => renderOtherMeta(m, p),    render:r => renderOtherResult(r) },
    stickers: { module:'stickers', dom:'stickers', key:'sticker',  calculate:s => calculateStickers(s), collect:() => collectStickerParams(),  renderMeta:(m, p) => renderStickerMeta(m, p),  render:r => renderStickerResult(r), before:() => updateStickerLayoutPreview() },
    laser:    { module:'laser',    dom:'laser',    key:'laser',    calculate:s => calculateLaser(s),    collect:() => collectLaserParams(),    renderMeta:(m, p) => renderLaserMeta(m, p),    missing:p => laserMissing(p),    render:r => renderLaserResult(r) },
  };

  async function openCalculator(calc) {
    showView(calc.dom);
    if (!state[`${calc.key}Meta`]) await loadCalcMeta(calc);
  }

  // Мета-данные формы с сервера. preserve — перезагрузка при смене режима (у администратора
  // и менеджера разные варианты): введённые значения переносятся в новую форму, а если расчёт
  // уже был, он повторяется.
  async function loadCalcMeta(calc, preserve = false) {
    const { module, dom, key } = calc;
    const previous = preserve && state[`${key}Meta`] ? calc.collect() : null;
    if (!preserve) setQuoteStatus(dom, 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:`module=${module}` });
      state[`${key}Meta`] = data.meta;
      calc.renderMeta(data.meta, previous);
      window.setTimeout(() => scheduleCalculation(calc), 0);
      if (preserve && state[`${key}HasCalculated`]) await runCalculation(calc, false);
    } catch (e) {
      setQuoteStatus(dom, 'error', `Не удалось загрузить настройки: ${e.message}`);
    }
  }

  async function runCalculation(calc, showErrors = true) {
    const { module, dom, key } = calc;
    const requestId = state[`${key}AutoRequestId`] = (state[`${key}AutoRequestId`] || 0) + 1;
    const form = document.getElementById(`${dom}CalculatorForm`);
    if (form && !form.checkValidity()) {
      // Пустые обязательные поля — это ожидание ввода, а не ошибка.
      const wrong = [...form.querySelectorAll('input:invalid, select:invalid, textarea:invalid')].some(el => !el.validity.valueMissing);
      if (wrong) setQuoteStatus(dom, 'error', 'Проверьте значения в полях формы'); else setQuoteStatus(dom, 'idle');
      return;
    }

    if (!state[`${key}Meta`]) return;
    const params = calc.collect();
    const signature = calcSignature(module, params);
    state[`${key}LastParams`] = params;
    if (calc.missing?.(params)) { setQuoteStatus(dom, 'idle'); return; }
    const invalid = calc.validate?.(params);
    if (invalid) {
      if (showErrors) flash(invalid, 'error');
      setQuoteStatus(dom, 'error', invalid);
      return;
    }
    setQuoteStatus(dom, 'busy');
    try {
      const data = await api('calculator.calculate', { method:'POST', body:{ module, params } });
      if (requestId !== state[`${key}AutoRequestId`] || signature !== calcSignature(module)) return;
      accepted.set(module, { signature, result: data.result });
      state[`${key}LastResult`] = data.result;
      state[`${key}HasCalculated`] = true;
      calc.render(data.result);
    } catch (e) {
      if (requestId !== state[`${key}AutoRequestId`]) return;
      if (showErrors) flash(e.message, 'error');
      setQuoteStatus(dom, 'error', `Не удалось рассчитать: ${e.message}`);
    }
  }

  // Пересчёт после правки поля: старый результат сразу становится неактуальным,
  // запрос уходит через 320 мс тишины.
  function scheduleCalculation(calc) {
    calc.before?.();
    const { module, key } = calc;
    accepted.delete(module); state[`${key}AutoRequestId`] = (state[`${key}AutoRequestId`] || 0) + 1; window.clearTimeout(state[`${key}RecalcTimer`]);
    setQuoteStatus(calc.dom, 'busy');
    state[`${key}RecalcTimer`] = window.setTimeout(() => runCalculation(calc, false), 320);
  }

  // Ползунок и поле «Наценка» в режиме администратора.
  // sliderCap — верхняя граница ползунка; по умолчанию его атрибут max (или 150).
  function bindMarkupOverride(calc, { recalc = null, sliderCap = null } = {}) {
    const { dom, key } = calc;
    const slider = $(`#${dom}MarkupSlider`), number = $(`#${dom}MarkupNumber`);
    const later = recalc || (() => { window.clearTimeout(state[`${key}RecalcTimer`]); state[`${key}RecalcTimer`] = window.setTimeout(() => calc.calculate(false), 250); });
    const apply = value => {
      const safe = Number(value);
      if (!Number.isFinite(safe) || !number?.checkValidity()) { number?.reportValidity(); return; }
      state[`${key}MarkupOverride`] = safe;
      if (slider) slider.value = String(Math.min(sliderCap ?? Number(slider.max || 150), safe));
      if (number) number.value = String(safe);
      later();
    };
    slider?.addEventListener('input', () => { if (number) number.value = slider.value; });
    slider?.addEventListener('change', () => apply(slider.value));
    number?.addEventListener('change', () => apply(number.value));
    $(`#${dom}MarkupReset`)?.addEventListener('click', () => { state[`${key}MarkupOverride`] = null; calc.calculate(false); });
  }

  // ───────── Доп. услуги из «Настроек системы» ─────────
  // Список приходит в meta.logistics (только услуги, отмеченные для модуля); выбор
  // отправляется в params.logistics. Блок формы скрыт, если услуг для модуля нет.
  function renderExtraServices(dom, meta, onChange) {
    const box = document.getElementById(`${dom}Logistics`);
    if (!box) return;
    const before = new Set(selectedExtraServices(dom));
    const list = meta?.logistics || [];
    box.innerHTML = list.map(x => `<label class="check-label option-row simple"><input class="extra-service-check" type="checkbox" data-extra-service="${escapeHtml(dom)}" value="${escapeHtml(x.id)}"${before.has(x.id) ? ' checked' : ''}><span>${escapeHtml(x.label)}</span></label>`).join('');
    document.getElementById(`${dom}ExtrasPanel`)?.classList.toggle('hidden', !list.length);
    $$(`[data-extra-service="${dom}"]`, box).forEach(el => el.addEventListener('change', onChange));
  }
  function selectedExtraServices(dom) {
    return $$(`[data-extra-service="${dom}"]:checked`).map(x => x.value);
  }
  function setExtraServices(dom, names) {
    const wanted = new Set(names || []);
    $$(`[data-extra-service="${dom}"]`).forEach(x => { x.checked = wanted.has(x.value); });
  }
  // «Доставка — 500,00 ₽, Дизайн-макет — 1 000,00 ₽» и то же без цен.
  function extraServicesPriced(result) {
    const details = result?.logistics_details || [];
    return details.length ? details.map(x => `${x.name} — ${moneyText(x.client_price)}`).join(', ') : (result?.selection?.logistics || []).join(', ');
  }
  function extraServicesPlain(result) { return (result?.selection?.logistics || []).join(', '); }

  // ───────── Широкий формат: общие части форм плёнки, баннеров, «Прочего» и стикеров ─────────
  const calcMeta = dom => state[`${CALCULATORS[dom].key}Meta`];
  // Поставщика вручную выбирает только администратор (режим manual); тогда в списках —
  // только материалы и качества этого поставщика. null — ручного выбора нет.
  function wideManualSupplier(dom) {
    return state.admin && $(`#${dom}SupplierMode`)?.value === 'manual' ? ($(`#${dom}Supplier`)?.value || '') : null;
  }
  function wideMaterialRows(dom) {
    const rows = calcMeta(dom)?.materials || [];
    const sid = wideManualSupplier(dom);
    return sid === null ? rows : rows.filter(row => !!row.by_supplier?.[sid]);
  }
  function wideCurrentMaterial(dom) {
    const id = $(`#${dom}Material`)?.value || '';
    return (calcMeta(dom)?.materials || []).find(x => x.id === id) || null;
  }
  function wideQualityRows(dom) {
    const material = wideCurrentMaterial(dom);
    if (!material) return [];
    const sid = wideManualSupplier(dom);
    return sid === null ? (material.qualities || []) : (material.by_supplier?.[sid]?.qualities || []);
  }
  // Режим подбора и поставщик (баннеры, «Прочее»): у менеджера — только автоподбор.
  function renderWideSupplierFields(dom, meta, previous) {
    if (state.admin) {
      fillSelect(`#${dom}SupplierMode`, meta.supplier_modes || [], previous?.supplier_mode || meta.defaults?.supplier_mode || 'auto_cheapest');
      fillSelect(`#${dom}Supplier`, meta.suppliers || [], previous?.supplier_id || '');
    } else {
      $(`#${dom}SupplierMode`).innerHTML = '<option value="auto_cheapest">Авто</option>';
      $(`#${dom}Supplier`).innerHTML = '';
    }
  }
  // Ширина, высота и тираж: пределы из прайса, значения — прежние или по умолчанию.
  function renderWideSizeFields(dom, meta, previous) {
    const d = meta.defaults || {}, limits = meta.limits || {};
    const width = $(`#${dom}Width`), height = $(`#${dom}Height`), quantity = $(`#${dom}Quantity`);
    width.min = limits.min_width_mm ?? 1; width.max = limits.max_width_mm ?? 100000;
    height.min = limits.min_height_mm ?? 1; height.max = limits.max_height_mm ?? 100000;
    quantity.max = limits.max_quantity ?? 10000;
    width.value = String(previous?.width_mm ?? d.width_mm ?? 1000);
    height.value = String(previous?.height_mm ?? d.height_mm ?? 1000);
    quantity.value = String(previous?.quantity ?? d.quantity ?? 1);
  }

  // Широкий формат (плёнка, баннеры, прочее): общий текст и строки постобработки.
  function widePostLabels(items) {
    return (items || []).length ? items.map(x => x.label || x.id).join(', ') : 'Без постобработки';
  }
  // postRows(items) → [[операция, тариф, сумма]] для постобработки.
  function wideModel(result, meta, copy, postRows) {
    const s = result.selection || {};
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      params: [['Материал', s.material], ['Качество', s.quality], ['Размер', `${formatInt(s.width_mm)} × ${formatInt(s.height_mm)} мм`],
        ['Тираж', `${formatInt(s.quantity)} шт.`], ['Постобработка', widePostLabels(s.post_processing)], ['Доп. услуги', extraServicesPriced(result)], ['Срок', daysText(result.lead_time_days)]],
      copy,
    };
    if (!result.admin) return model;
    const a = result.admin || {}, c = a.selected || {}, costs = c.costs || {}, layout = c.layout || {}, areas = c.areas || {}, supplier = c.supplier || {};
    const candidates = a.candidates || [];
    model.notes = [supplier.name ? `Поставщик: ${supplier.name} · срок ${daysText(supplier.lead_time_days)}` : ''];
    const extraCost = Number(costs.extra_services_cost || 0), totalCost = Number(costs.supplier_cost || 0) + extraCost;
    model.admin = {
      kpis: [['Себестоимость', totalCost, unitCostText(totalCost, s.quantity)], ['Наценка', costs.markup_amount, percentText(costs.markup_percent)],
        ['Чистая прибыль', costs.profit, `налог ${percentText(Number(costs.tax_rate || 0) * 100)}`]],
      costs: [{ title: 'Печать и материал', rows: [
        ['Печать', `${formatMoney(areas.print_area_m2)} м² × ${formatMoney(c.quality?.price_m2)} ₽/м²`, costs.print_cost],
        ...(Number(areas.waste_area_m2 || 0) > 0 ? [['Перерасход полотна', `${formatMoney(areas.waste_area_m2)} м²`, costs.waste_cost]] : []),
      ] }, { title: 'Постобработка', rows: postRows(c.postprocessing) }, { title: 'Доп. услуги', rows: (c.extra_services || []).map(x => [x.name, x.description, x.cost]) }],
      costTotal: ['Итого себестоимость', `рулон ${formatInt(layout.roll_width_mm)} мм · подача ${formatInt(layout.feed_length_mm)} мм${layout.paneling ? ` · ${formatInt(layout.panel_count)} полотна` : layout.rotated ? ' · с поворотом' : ''}`, totalCost],
      sales: [['Цена до округления', extraCost > 0 ? 'с доп. услугами по себестоимости' : '', costs.manager_price_raw], ['Налог', '', costs.tax]],
      salesTotal: ['Цена реализации', '', costs.manager_price],
      extra: candidates.length > 1 ? [{ title: 'Сравнение предложений', html: wideCandidatesHtml(candidates) }] : [],
      markup: { label: 'Наценка', value: costs.markup_percent, def: costs.default_markup_percent, min: meta?.markup_slider?.min ?? 0, max: meta?.markup_slider?.max ?? 150, limitMax: meta?.markup_slider?.max ?? 150, step: meta?.markup_slider?.step ?? 1 },
    };
    return model;
  }


