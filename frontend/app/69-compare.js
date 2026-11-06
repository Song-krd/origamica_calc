  // ───────── Комментарий для истории и сравнение тиражей (цифровая печать) ─────────
  // Цены сравнения считает сервер (calculator.compare): здесь только ввод тиражей и показ.
  // Варианты — альтернативы одного изделия, их стоимости не суммируются.
  const DIGITAL_DOMS = ['sheet', 'notepad', 'brochure', 'calendar'];
  const COMMENT_MAX = 1000;
  const COMPARE_MIN = 2, COMPARE_MAX = 5, COMPARE_QTY_MAX = 1000000;
  const compareState = {};
  const sleep = ms => new Promise(resolve => window.setTimeout(resolve, ms));

  // ── Комментарий ──
  function commentValue(dom) { return ($(`#${dom}Comment`)?.value || '').trim(); }

  function syncCommentUi(dom) {
    const field = $(`#${dom}Comment`); if (!field) return;
    const length = field.value.length;
    $(`#${dom}CommentCount`).textContent = `${formatInt(length)} / ${formatInt(COMMENT_MAX)}`;
    $(`#${dom}CommentFlag`).hidden = !field.value.trim();
    const clear = $(`#${dom}CommentClear`); if (clear) clear.hidden = !field.value;
    if (field.value.trim()) $(`#${dom}CommentBox`).open = true;
  }

  function bindComments() {
    for (const dom of Object.keys(QUOTE_MODULES)) {
      const field = $(`#${dom}Comment`); if (!field) continue;
      field.addEventListener('input', () => syncCommentUi(dom));
      $(`#${dom}CommentClear`)?.addEventListener('click', () => { field.value = ''; syncCommentUi(dom); field.focus(); });
      syncCommentUi(dom);
    }
  }

  // ── Общие помощники цифровых калькуляторов ──
  function digitalParams(module) { return module === 'sheet' ? collectSheetParams() : moduleParams[module](); }
  function currentQuantity(dom) { return Math.max(0, parseInt($(`#${dom}Quantity`)?.value || '0', 10) || 0); }
  function acceptedParams(module) { return state[HISTORY_PARAMS_KEY[module]]; }

  // ── Сравнение ──
  function cmpState(dom) {
    return compareState[dom] ||= { open: false, quantities: [], data: null, signature: '', stale: false, loading: false, reqId: 0, timer: null, notice: null, paramsText: '', changed: false };
  }

  // Подпись изделия без тиража: смена тиража сама по себе не делает сравнение устаревшим.
  function compareSignature(dom) {
    try { const params = { ...digitalParams(dom) }; delete params.quantity; return JSON.stringify([state.admin, params]); } catch (_) { return ''; }
  }

  function defaultCompareQuantities(dom) {
    const q = currentQuantity(dom) || 100;
    const valid = [...new Set([q, q * 2, q * 5, Math.ceil(q / 2)].filter(n => n >= 1 && n <= COMPARE_QTY_MAX))];
    return valid.slice(0, 3).map(String);
  }

  function parseCompareQuantities(raw) {
    const list = [];
    for (let i = 0; i < raw.length; i += 1) {
      const text = String(raw[i]).trim();
      if (!/^\d{1,9}$/.test(text) || Number(text) < 1 || Number(text) > COMPARE_QTY_MAX) {
        return { error: `Тираж ${i + 1}: укажите целое число от 1 до ${formatInt(COMPARE_QTY_MAX)}.` };
      }
      list.push(Number(text));
    }
    const unique = [...new Set(list)];
    if (unique.length < COMPARE_MIN) return { error: `Для сравнения нужно минимум ${COMPARE_MIN} разных тиража.` };
    if (unique.length > COMPARE_MAX) return { error: `Для сравнения можно указать не больше ${COMPARE_MAX} тиражей.` };
    return { list: unique, duplicates: list.length - unique.length };
  }

  function setCompareNotice(dom, text, tone = 'info') { cmpState(dom).notice = text ? { text, tone } : null; renderCompareNotice(dom); }
  function renderCompareNotice(dom) {
    const box = $(`#${dom}CompareNotice`); if (!box) return;
    const n = cmpState(dom).notice;
    box.className = `compare-notice${n ? ` is-${n.tone}` : ''}`;
    box.textContent = n ? n.text : '';
  }

  function renderCompareInputs(dom) {
    const s = cmpState(dom), root = $(`#${dom}CompareInputs`); if (!root) return;
    root.innerHTML = s.quantities.map((q, i) => `<div class="compare-input">
        <input type="number" inputmode="numeric" min="1" max="${COMPARE_QTY_MAX}" step="1" value="${escapeHtml(q)}" data-cmp-index="${i}" aria-label="Тираж ${i + 1}, шт.">
        <button type="button" class="icon-btn" data-cmp-remove="${i}" aria-label="Убрать тираж ${i + 1}"${s.quantities.length <= COMPARE_MIN ? ' disabled' : ''}>${icon('close', 16)}</button>
      </div>`).join('');
    $(`#${dom}CompareAdd`).disabled = s.quantities.length >= COMPARE_MAX;
  }

  function compareVariantCard(dom, v, bestUnit) {
    const s = cmpState(dom), locked = s.stale || s.loading;
    const q = formatInt(v.requested_quantity);
    if (!v.ok) {
      return `<article class="compare-card is-error"><h3>${q} шт.</h3><p class="compare-error">${escapeHtml(v.error || 'Не удалось рассчитать этот тираж.')}</p></article>`;
    }
    const selected = currentQuantity(dom) === v.requested_quantity;
    const badges = [
      v.quantity_adjusted ? `<span class="ds-badge">Расчёт на ${formatInt(v.calculation_quantity)} шт.</span>` : '',
      v.delivery_included ? '<span class="ds-badge">Доставка включена</span>' : '',
      bestUnit !== null && v.price_per_piece === bestUnit ? '<span class="ds-badge is-ok">Дешевле за шт.</span>' : '',
      selected ? '<span class="ds-badge is-accent">Выбран в форме</span>' : '',
    ].join('');
    const adjusted = v.quantity_adjusted
      ? `<div><dt>Запрошено</dt><dd>${q} шт.</dd></div><div><dt>Рассчитано на</dt><dd>${formatInt(v.calculation_quantity)} шт.</dd></div>` : '';
    const dis = locked ? ' disabled' : '';
    return `<article class="compare-card${selected ? ' is-selected' : ''}" data-q="${v.requested_quantity}">
      <h3>${q} шт.</h3>
      <p class="compare-price">${moneyText(v.selling_price)}</p>
      <dl>${adjusted}<div><dt>За единицу</dt><dd>${moneyText(v.price_per_piece)}</dd></div>
        <div><dt>Срок</dt><dd>${escapeHtml(v.production_time?.label || 'уточняйте')}</dd></div></dl>
      <div class="compare-badges">${badges}</div>
      <div class="compare-card-actions">
        <button type="button" class="btn small primary" data-cmp-action="select"${dis}>Выбрать</button>
        <button type="button" class="btn small secondary" data-cmp-action="copy"${dis}>Копировать</button>
        <button type="button" class="btn small secondary" data-cmp-action="add"${dis}>В предложение</button>
      </div></article>`;
  }

  function renderCompare(dom) {
    const s = cmpState(dom), panel = $(`#${dom}Compare`); if (!panel) return;
    panel.hidden = !s.open;
    $(`#${dom}CompareToggle`)?.setAttribute('aria-expanded', String(s.open));
    if (!s.open) return;
    renderCompareInputs(dom);
    const results = $(`#${dom}CompareResults`);
    const variants = s.data?.variants || [];
    const okUnits = variants.filter(v => v.ok).map(v => v.price_per_piece);
    const bestUnit = okUnits.length >= 2 ? Math.min(...okUnits) : null;
    results.classList.toggle('is-stale', s.stale);
    results.classList.toggle('is-loading', s.loading);
    results.setAttribute('aria-busy', String(s.loading));
    results.innerHTML = variants.length ? variants.map(v => compareVariantCard(dom, v, bestUnit)).join('')
      : `<p class="compare-empty">${s.loading ? 'Считаем варианты…' : 'Укажите тиражи и нажмите «Сравнить».'}</p>`;
    $(`#${dom}CompareCopy`).disabled = !variants.some(v => v.ok) || s.stale || s.loading;
    $(`#${dom}CompareRun`).disabled = s.loading;
    $(`#${dom}CompareRun`).classList.toggle('is-busy', s.loading);
    if (s.stale && !s.notice) s.notice = { text: 'Параметры изделия изменились — результаты устарели, пересчитываем.', tone: 'warn' };
    renderCompareNotice(dom);
  }

  function compareParamsText(dom) {
    if (!window.CalculatorQuote.current(dom)) return '';
    const rows = $$(`#${dom}Params > div`).map(row => [$('dt', row)?.textContent.trim(), $('dd', row)?.textContent.trim()])
      .filter(([k, v]) => k && v && k !== 'Тираж');
    return rows.length ? `Параметры: ${rows.map(([k, v]) => `${k}: ${v}`).join('; ')}` : '';
  }

  async function runCompare(dom) {
    const s = cmpState(dom);
    const parsed = parseCompareQuantities(s.quantities);
    if (parsed.error) { setCompareNotice(dom, parsed.error, 'error'); return; }
    const form = $(`#${dom}CalculatorForm`);
    if (!form.checkValidity()) { setCompareNotice(dom, 'Проверьте значения в полях формы: сравнение построить нельзя.', 'error'); return; }
    const reqId = s.reqId += 1;
    const params = digitalParams(dom), signature = compareSignature(dom);
    s.loading = true; s.changed = false; s.notice = null; renderCompare(dom);
    try {
      const data = await api('calculator.compare', { method: 'POST', body: { module: dom, params, quantities: parsed.list } });
      if (reqId !== s.reqId) return;
      s.loading = false;
      if (signature !== compareSignature(dom)) { s.stale = true; renderCompare(dom); scheduleCompareRefresh(dom); return; }
      s.data = data.comparison; s.signature = signature; s.stale = false;
      s.quantities = data.comparison.variants.map(v => String(v.requested_quantity));
      s.paramsText = compareParamsText(dom);
      noteConfigVersion(data.comparison.config_version);
      const failed = data.comparison.variants.filter(v => !v.ok).length;
      s.notice = failed ? { text: `Не рассчитано вариантов: ${failed}. Остальные показаны.`, tone: 'warn' }
        : parsed.duplicates ? { text: 'Одинаковые тиражи объединены.', tone: 'info' } : null;
      renderCompare(dom);
    } catch (e) {
      if (reqId !== s.reqId) return;
      s.loading = false; s.notice = { text: e.message, tone: 'error' }; renderCompare(dom);
    }
  }

  function scheduleCompareRefresh(dom) {
    const s = cmpState(dom);
    window.clearTimeout(s.timer);
    s.timer = window.setTimeout(() => {
      if (!s.open || !s.stale || s.loading) return;
      if (!$(`#${dom}CalculatorForm`).checkValidity()) return;
      runCompare(dom);
    }, 700);
  }

  // Вызывается при любой смене статуса расчёта калькулятора.
  function compareOnQuote(dom) {
    if (!DIGITAL_DOMS.includes(dom)) return;
    const s = cmpState(dom);
    if (!s.data) return;
    const stale = compareSignature(dom) !== s.signature;
    if (stale !== s.stale) { s.stale = stale; if (!stale && s.notice?.tone === 'warn') s.notice = null; if (s.open) renderCompare(dom); }
    if (stale && s.open) scheduleCompareRefresh(dom);
  }

  // Шаблон из «Конфигурация → Шаблоны копирования → Сравнение тиражей»; без него — встроенный.
  function compareTemplate() {
    const t = enabledCopyTemplates('compare', 'client')[0];
    return { template: t?.template || COPY_TEMPLATE_DEFAULT_COMPARE.template, item_template: t?.item_template || COPY_TEMPLATE_DEFAULT_COMPARE.item_template };
  }

  function compareTableText(dom) {
    const s = cmpState(dom);
    if (!s.data || s.stale) return '';
    const title = $(`#view-${dom} h1`)?.textContent.trim() || 'Изделие';
    const tpl = compareTemplate();
    const ok = s.data.variants.filter(v => v.ok);
    const bestUnit = ok.length ? Math.min(...ok.map(v => v.price_per_piece)) : null;
    const best = ok.find(v => v.price_per_piece === bestUnit);
    const now = new Date(), two = n => String(n).padStart(2, '0');
    const date = `${two(now.getDate())}.${two(now.getMonth() + 1)}.${now.getFullYear()}`;
    const lines = s.data.variants.map((v, i) => {
      if (!v.ok) return `${formatInt(v.requested_quantity)} шт. — не рассчитано: ${v.error}`;
      const notes = (v.quantity_adjusted ? `; рассчитано на ${formatInt(v.calculation_quantity)} шт.` : '')
        + (v.production_time?.label ? `; срок: ${v.production_time.label}` : '')
        + (v.delivery_included ? '; доставка включена' : '');
      return renderCopyTemplate(tpl.item_template, {
        n: String(i + 1), quantity: `${formatInt(v.requested_quantity)} шт.`, quantity_number: formatInt(v.requested_quantity),
        total: moneyText(v.selling_price), total_number: formatMoney(v.selling_price),
        unit_price: moneyText(v.price_per_piece), unit_price_number: formatMoney(v.price_per_piece),
        calculation_quantity: v.quantity_adjusted ? `${formatInt(v.calculation_quantity)} шт.` : '', lead_time: v.production_time?.label || '',
        delivery_note: v.delivery_included ? 'Доставка включена' : '', best_note: ok.length > 1 && v.price_per_piece === bestUnit ? 'Дешевле за шт.' : '', notes,
      });
    });
    return renderCopyTemplate(tpl.template, {
      title, params: s.paramsText || '', variants: lines.join('\n'), date, datetime: `${date} ${two(now.getHours())}:${two(now.getMinutes())}`,
      variants_count: String(s.data.variants.length), quantities: s.data.variants.map(v => formatInt(v.requested_quantity)).join(', '),
      min_total: ok.length ? moneyText(Math.min(...ok.map(v => v.selling_price))) : '', best_unit_price: bestUnit !== null ? moneyText(bestUnit) : '',
      best_unit_quantity: best ? `${formatInt(best.requested_quantity)} шт.` : '',
    });
  }

  function compareSelect(dom, quantity) {
    const input = $(`#${dom}Quantity`); if (!input) return;
    if (input.value !== String(quantity)) {
      input.value = String(quantity);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    renderCompare(dom);
  }

  async function waitForCopyableQuote(module, timeout = 12000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (window.CalculatorQuote.canCopy(module, 'client')) return true;
      await sleep(120);
    }
    return false;
  }

  async function compareCopyVariant(dom, quantity) {
    compareSelect(dom, quantity);
    if (!await waitForCopyableQuote(dom)) { flash('Расчёт для этого тиража пока не готов. Повторите через секунду.', 'error'); return; }
    window.CalculatorQuote.copy(dom, 'client');
  }

  function toggleCompare(dom, open = !cmpState(dom).open) {
    const s = cmpState(dom);
    s.open = open;
    if (open) {
      if (!s.quantities.length) s.quantities = defaultCompareQuantities(dom);
      renderCompare(dom);
      if (!s.data || s.stale) { if ($(`#${dom}CalculatorForm`).checkValidity()) runCompare(dom); }
      $(`#${dom}Compare`).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } else {
      renderCompare(dom);
      $(`#${dom}CompareToggle`)?.focus();
    }
  }

  function bindCompare() {
    for (const dom of DIGITAL_DOMS) {
      const s = cmpState(dom), panel = $(`#${dom}Compare`); if (!panel) continue;
      $(`#${dom}CompareToggle`)?.addEventListener('click', () => toggleCompare(dom));
      $(`#${dom}CompareClose`)?.addEventListener('click', () => toggleCompare(dom, false));
      $(`#${dom}CompareRun`)?.addEventListener('click', () => runCompare(dom));
      $(`#${dom}CompareAdd`)?.addEventListener('click', () => {
        if (s.quantities.length >= COMPARE_MAX) return;
        const last = Math.max(0, ...s.quantities.map(Number).filter(Number.isFinite));
        s.quantities.push(String(Math.min(COMPARE_QTY_MAX, Math.max(1, last * 2))));
        s.changed = true; setCompareNotice(dom, 'Список тиражей изменён — нажмите «Сравнить».', 'info'); renderCompare(dom);
        $$('input', $(`#${dom}CompareInputs`)).at(-1)?.focus();
      });
      $(`#${dom}CompareCopy`)?.addEventListener('click', async () => {
        try { await loadCopyTemplates(); } catch (_) { /* Встроенный шаблон. */ }
        const text = compareTableText(dom); if (!text) return;
        const ok = await copyTextToClipboard(text);
        flash(ok ? 'Сравнительная таблица скопирована.' : 'Не удалось скопировать. Разрешите доступ к буферу обмена.', ok ? 'success' : 'error');
      });
      $(`#${dom}CompareInputs`)?.addEventListener('input', e => {
        const i = Number(e.target.dataset.cmpIndex); if (!Number.isInteger(i)) return;
        s.quantities[i] = e.target.value; s.changed = true;
        if (s.notice?.tone !== 'info') setCompareNotice(dom, 'Список тиражей изменён — нажмите «Сравнить».', 'info');
      });
      $(`#${dom}CompareInputs`)?.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); runCompare(dom); } });
      $(`#${dom}CompareInputs`)?.addEventListener('click', e => {
        const button = e.target.closest('[data-cmp-remove]'); if (!button || s.quantities.length <= COMPARE_MIN) return;
        s.quantities.splice(Number(button.dataset.cmpRemove), 1);
        setCompareNotice(dom, 'Список тиражей изменён — нажмите «Сравнить».', 'info'); renderCompare(dom);
      });
      $(`#${dom}CompareResults`)?.addEventListener('click', e => {
        const button = e.target.closest('[data-cmp-action]'); if (!button || button.disabled) return;
        const q = Number(button.closest('[data-q]')?.dataset.q); if (!q) return;
        const action = button.dataset.cmpAction;
        if (action === 'select') compareSelect(dom, q);
        else if (action === 'copy') compareCopyVariant(dom, q);
        else if (action === 'add') addCurrentToProposal(dom, q);
      });
      // Тираж в форме поменялся: подсветка «Выбран в форме» обновляется без запросов.
      $(`#${dom}Quantity`)?.addEventListener('input', () => { if (s.open && s.data) renderCompare(dom); });
    }
  }
