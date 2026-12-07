  // ───────── Предложение из нескольких позиций ─────────
  // Черновик живёт в sessionStorage (переживает переходы между калькуляторами и перезагрузку
  // страницы, но не закрытие вкладки). Цены и тексты считает сервер: здесь только список
  // позиций и сумма целых копеек для показа. Перед сохранением сервер пересчитывает всё сам.
  const PROPOSAL_KEY = 'calc-proposal-draft-v1';
  const PROPOSAL_MAX_ITEMS = 30;
  const proposal = {
    items: [], title: '', comment: '', basedOn: null, dirty: false, mode: 'manager', editingUid: null,
    requestKey: '', busy: false, check: null, diff: null, pendingConfirm: false, errors: [], currentVersion: 0, configVersion: 0,
  };

  const newUid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  function newRequestKey() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
  }
  const proposalMode = () => (state.admin ? 'admin' : 'manager');
  const cents = value => Math.round(Number(value || 0) * 100);
  const proposalTotalCents = () => proposal.items.reduce((sum, item) => sum + cents(item.selling_price), 0);

  // Предложение изменилось: его нужно сохранить заново, прежний ключ повтора больше не годится.
  function markProposalChanged() {
    proposal.dirty = true;
    proposal.requestKey = '';
  }

  function proposalPersist() {
    try {
      if (!proposal.items.length && !proposal.comment && !proposal.title) { window.sessionStorage.removeItem(PROPOSAL_KEY); return; }
      const { items, title, comment, basedOn, dirty, mode, editingUid, configVersion } = proposal;
      window.sessionStorage.setItem(PROPOSAL_KEY, JSON.stringify({ v: 1, items: items.map(({ production_cost, ...item }) => item), title, comment, basedOn, dirty, mode, editingUid, configVersion }));
    } catch (_) { /* Хранилище недоступно: черновик остаётся только в памяти, предупреждение при закрытии сохраняется. */ }
  }

  function proposalRestore() {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(PROPOSAL_KEY) || 'null');
      if (!saved || saved.v !== 1 || !Array.isArray(saved.items)) return;
      Object.assign(proposal, {
        items: saved.items.filter(i => i && typeof i.module === 'string' && i.params && DIGITAL_MODULES.includes(i.module)).slice(0, PROPOSAL_MAX_ITEMS),
        title: String(saved.title || ''), comment: String(saved.comment || '').slice(0, COMMENT_MAX), basedOn: saved.basedOn || null,
        dirty: !!saved.dirty, mode: saved.mode === 'admin' ? 'admin' : 'manager', editingUid: saved.editingUid || null, configVersion: Number(saved.configVersion || 0),
      });
      proposal.currentVersion = Math.max(0, ...proposal.items.map(i => Number(i.config_version || 0)));
      if (proposal.items.length) flash(`Восстановлен черновик предложения: ${proposal.items.length} ${pluralItems(proposal.items.length)}${proposal.dirty ? ' (не сохранён в историю)' : ''}.`);
    } catch (_) { /* Повреждённый черновик пропускаем. */ }
  }

  function pluralItems(n) {
    const m10 = n % 10, m100 = n % 100;
    return m10 === 1 && m100 !== 11 ? 'позиция' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'позиции' : 'позиций';
  }

  // Последняя известная редакция прайса: если она новее, чем у позиций, нужен пересчёт.
  function noteConfigVersion(version) {
    const v = Number(version || 0);
    if (v > proposal.currentVersion) { proposal.currentVersion = v; renderProposal(); }
  }

  function touchProposal() {
    markProposalChanged(); proposal.pendingConfirm = false;
    proposalPersist();
  }

  function expectedPrices() {
    return { total: proposalTotalCents() / 100, config_version: proposal.configVersion || proposal.currentVersion, items: proposal.items.map(i => Number(i.selling_price)) };
  }
  const payloadItems = withForm => proposal.items.map(i => ({ module: i.module, title: i.title, params: i.params, ...(withForm ? { form: i.form || null } : {}) }));

  // Серверные поля позиции (цены, срок, описание) заменяют локальные.
  function applyProposalView(view) {
    for (const row of view.items || []) {
      const item = proposal.items[row.index]; if (!item) continue;
      Object.assign(item, {
        params: row.params, quantity: row.quantity, calculation_quantity: row.calculation_quantity, quantity_adjusted: row.quantity_adjusted,
        selling_price: row.selling_price, unit_price: row.unit_price, production_time: row.production_time,
        production_cost: row.production_cost,
        delivery_included: row.delivery_included, description: row.description, config_version: row.config_version, title: item.title || row.title,
      });
    }
    if (view.config_version) { proposal.configVersion = view.config_version; noteConfigVersion(view.config_version); }
    proposal.mode = proposalMode();
  }

  // ── Отрисовка ──
  function itemRow(item, index) {
    const stale = proposal.currentVersion && item.config_version && item.config_version < proposal.currentVersion;
    const failed = proposal.errors.find(e => e.index === index);
    const editing = proposal.editingUid === item.uid;
    const facts = [
      state.admin ? `Себестоимость: ${item.production_cost == null ? 'нет данных' : moneyText(item.production_cost)}` : '',
      item.production_time ? `Срок: ${escapeHtml(item.production_time)}` : '',
      item.quantity_adjusted ? `<span class="ds-badge">Расчёт на ${formatInt(item.calculation_quantity)} шт.</span>` : '',
      item.delivery_included ? '<span class="ds-badge">Доставка включена</span>' : '',
      stale ? '<span class="ds-badge is-warn">Прайс обновлялся</span>' : '',
      editing ? '<span class="ds-badge is-accent">Редактируется</span>' : '',
    ].filter(Boolean).join(' ');
    return `<li class="proposal-item${failed ? ' is-error' : ''}" data-uid="${escapeHtml(item.uid)}">
      <div class="proposal-item-head">
        <span class="proposal-item-no" aria-hidden="true">${index + 1}</span>
        <input class="proposal-item-title" type="text" maxlength="120" value="${escapeHtml(item.title)}" aria-label="Название позиции ${index + 1}">
      </div>
      <p class="proposal-item-meta"><strong>${formatInt(item.quantity)} шт.</strong>${item.description ? ` · ${escapeHtml(item.description)}` : ''}</p>
      <div class="proposal-item-facts">${facts}</div>
      ${failed ? `<p class="proposal-item-error">${escapeHtml(failed.message)}</p>` : ''}
      <div class="proposal-item-foot">
        <div class="proposal-item-price"><strong>${moneyText(item.selling_price)}</strong>${item.unit_price !== null && item.unit_price !== undefined ? `<small>${moneyText(item.unit_price)} / шт.</small>` : ''}</div>
        <div class="proposal-item-actions">
          <button type="button" class="btn small secondary" data-pa="edit"${item.form ? '' : ' disabled title="Нет сохранённой формы — удалите и добавьте позицию заново"'}>Изменить</button>
          <button type="button" class="btn small ghost" data-pa="dup"${proposal.items.length >= PROPOSAL_MAX_ITEMS ? ' disabled' : ''}>Дублировать</button>
          <button type="button" class="btn small ghost is-danger-text" data-pa="del">Удалить</button>
        </div>
      </div></li>`;
  }

  function diffBannerHtml(diff) {
    const rows = (diff.items || []).map(c => `<li>${escapeHtml(c.title)}: ${c.was === null ? 'новая' : moneyText(c.was)} → <strong>${moneyText(c.now)}</strong></li>`).join('');
    const version = diff.config_version ? `<p>Редакция прайса: № ${diff.config_version.was} → № ${diff.config_version.now}.</p>` : '';
    const total = diff.total ? `<p>Итого: ${moneyText(diff.total.was)} → <strong>${moneyText(diff.total.now)}</strong> (${diff.total.now > diff.total.was ? '+' : '−'}${moneyText(Math.abs(diff.total.now - diff.total.was))}).</p>` : '';
    return `${version}${rows ? `<ul>${rows}</ul>` : ''}${total}`;
  }

  function renderProposalBanners() {
    const root = $('#proposalBanners'); if (!root) return;
    const out = [];
    if (proposal.basedOn) out.push(`<div class="proposal-banner is-info">Новая версия на основе предложения ${escapeHtml(proposal.basedOn.number)} (версия ${proposal.basedOn.version_no}). Исходное предложение в истории не изменится.</div>`);
    if (proposal.items.length && proposal.mode !== proposalMode()) out.push('<div class="proposal-banner is-warn">Цены посчитаны в другом режиме (менеджер/администратор). Нажмите «Пересчитать».</div>');
    const stale = proposal.currentVersion && proposal.items.some(i => i.config_version && i.config_version < proposal.currentVersion);
    if (stale) out.push(`<div class="proposal-banner is-warn"><strong>Требуется пересчёт.</strong> Прайс обновился (текущая редакция № ${proposal.currentVersion}), цены позиций посчитаны по старой. Нажмите «Пересчитать».</div>`);
    if (proposal.check?.changes && !proposal.diff) out.push(`<div class="proposal-banner is-warn"><strong>По текущему прайсу цены отличаются.</strong>${diffBannerHtml(proposal.check.changes)}<p>Нажмите «Пересчитать», чтобы обновить позиции.</p></div>`);
    if (proposal.check?.errors?.length && !proposal.errors.length) out.push(`<div class="proposal-banner is-error"><strong>Не все позиции рассчитываются сейчас:</strong> ${proposal.check.errors.map(e => escapeHtml(e.message)).join('; ')}</div>`);
    if (proposal.diff) out.push(`<div class="proposal-banner is-warn"><strong>Цены изменились.</strong>${diffBannerHtml(proposal.diff)}${proposal.pendingConfirm ? '<div class="proposal-banner-actions"><button type="button" class="btn small primary" id="proposalConfirmSave">Подтвердить и сохранить</button><button type="button" class="btn small ghost" id="proposalDismissDiff">Не сохранять</button></div>' : '<div class="proposal-banner-actions"><button type="button" class="btn small ghost" id="proposalDismissDiff">Понятно</button></div>'}</div>`);
    if (proposal.errors.length) out.push(`<div class="proposal-banner is-error"><strong>Предложение не сохранено как полное.</strong> Исправьте или удалите позиции с ошибкой.</div>`);
    if (proposal.editingUid) out.push('<div class="proposal-banner is-info">Позиция открыта для правки в калькуляторе. Сохраните её кнопкой «Сохранить позицию» — она заменит исходную.</div>');
    root.innerHTML = out.join('');
    $('#proposalConfirmSave')?.addEventListener('click', () => saveProposal(true));
    $('#proposalDismissDiff')?.addEventListener('click', () => { proposal.diff = null; proposal.pendingConfirm = false; renderProposal(); });
  }

  function syncProposalCounter() {
    const count = proposal.items.length, badge = $('#proposalCount');
    if (!badge) return;
    badge.hidden = !count; badge.textContent = String(count);
    $('#proposalToggle').setAttribute('aria-label', count ? `Предложение: ${count} ${pluralItems(count)}` : 'Предложение: позиций нет');
  }

  function syncEditBars() {
    const item = proposal.items.find(i => i.uid === proposal.editingUid);
    for (const dom of DIGITAL_MODULES) {
      const bar = $(`#${dom}EditBar`); if (!bar) continue;
      const active = !!item && item.module === dom;
      bar.hidden = !active;
      if (active) $(`#${dom}EditBarText`).textContent = `Правка позиции «${item.title}» из предложения`;
      const label = $(`#${dom}AddToProposalLabel`); if (label) label.textContent = active ? 'Сохранить позицию' : 'В предложение';
    }
  }

  function renderProposal() {
    syncProposalCounter();
    syncEditBars();
    for (const dom of DIGITAL_MODULES) syncProposalButton(dom);
    const dialog = $('#proposalDialog'); if (!dialog?.open) return;
    const list = $('#proposalItems');
    const focused = document.activeElement?.closest?.('.proposal-item')?.dataset.uid;
    list.innerHTML = proposal.items.map(itemRow).join('');
    $('#proposalEmpty').hidden = proposal.items.length > 0;
    $('#proposalSummary').hidden = !proposal.items.length;
    $('#proposalTotal').textContent = proposal.items.length ? moneyText(proposalTotalCents() / 100) : '—';
    const cost = $('#proposalCost');
    cost.hidden = !state.admin;
    if (state.admin) {
      cost.querySelector('strong').textContent = proposal.items.every(item => item.production_cost != null)
        ? moneyText(proposal.items.reduce((sum, item) => sum + cents(item.production_cost), 0) / 100)
        : 'Нет данных';
    }
    const delivery = proposal.items.map((i, n) => (i.delivery_included ? n + 1 : 0)).filter(Boolean);
    const note = $('#proposalDeliveryNote');
    note.hidden = delivery.length < 2;
    if (delivery.length >= 2) note.textContent = `Доставка включена в позиции ${delivery.join(', ')}: она учтена в каждой отдельно. Автоматически не удаляется — при необходимости уберите её в нужных позициях.`;
    if (document.activeElement !== $('#proposalNameInput')) $('#proposalNameInput').value = proposal.title;
    if (document.activeElement !== $('#proposalComment')) $('#proposalComment').value = proposal.comment;
    $('#proposalCommentCount').textContent = `${formatInt(proposal.comment.length)} / ${formatInt(COMMENT_MAX)}`;
    $('#proposalCommentFlag').hidden = !proposal.comment.trim();
    if (proposal.comment.trim()) $('#proposalCommentBox').open = true;
    const has = proposal.items.length > 0, busy = proposal.busy;
    $('#proposalCopy').disabled = !has || busy;
    $('#proposalSave').disabled = !has || busy || !!proposal.editingUid;
    $('#proposalPrint').disabled = !has || busy || !!proposal.editingUid;
    $('#proposalRecalc').disabled = !has || busy;
    $('#proposalReset').disabled = (!has && !proposal.comment && !proposal.title) || busy;
    for (const id of ['proposalCopy', 'proposalSave', 'proposalRecalc', 'proposalPrint']) $('#' + id).classList.toggle('is-busy', busy && document.activeElement?.id === id);
    $('#proposalSub').textContent = proposal.dirty && has ? 'Черновик не сохранён в историю.' : proposal.basedOn && has ? `Сохранено как ${proposal.basedOn.number}.` : 'Позиции из разных цифровых калькуляторов в одном документе.';
    renderProposalBanners();
    if (focused) $(`.proposal-item[data-uid="${CSS.escape(focused)}"] .proposal-item-title`)?.focus();
  }

  function syncProposalButton(dom) {
    const button = $(`#${dom}AddToProposal`); if (!button) return;
    button.disabled = proposal.busy || !window.CalculatorQuote.current(dom);
  }

  // ── Добавление и правка позиций ──
  function setProposalBusy(busy, activeId = '') {
    proposal.busy = busy;
    renderProposal();
    if (busy && activeId) $('#' + activeId)?.classList.add('is-busy');
  }

  async function addCurrentToProposal(dom, quantity = null) {
    if (proposal.busy) return;
    const editing = proposal.items.find(i => i.uid === proposal.editingUid && i.module === dom);
    if (!editing && proposal.items.length >= PROPOSAL_MAX_ITEMS) { flash(`В предложении может быть не больше ${PROPOSAL_MAX_ITEMS} позиций.`, 'error'); return; }
    if (!window.CalculatorQuote.current(dom)) { flash('Дождитесь актуального расчёта или исправьте поля формы.', 'error'); return; }
    const params = { ...acceptedParams(dom) };
    const form = snapshotForm(dom, quantity ? { [`#${dom}Quantity`]: String(quantity) } : {});
    if (quantity) params.quantity = quantity;
    setProposalBusy(true);
    try {
      const data = await api('proposal.calculate', { method: 'POST', body: { items: [{ module: dom, params, title: editing?.title || '' }] } });
      const view = data.proposal, row = view.items?.[0];
      if (!view.ok || !row) { flash(view.errors?.[0]?.message || 'Позицию не удалось рассчитать.', 'error'); return; }
      const item = { ...row, uid: editing?.uid || newUid(), form, title: editing?.title || row.title };
      delete item.index; delete item.product;
      if (editing) {
        proposal.items[proposal.items.indexOf(editing)] = item;
        proposal.editingUid = null;
        flash(`Позиция «${item.title}» обновлена: она заменила исходную.`);
      } else {
        proposal.items.push(item);
        flash(`«${item.title}» добавлено в предложение (${proposal.items.length}).`);
      }
      proposal.mode = proposalMode(); proposal.configVersion = view.config_version; proposal.errors = []; proposal.diff = null; proposal.check = null;
      noteConfigVersion(view.config_version);
      touchProposal();
    } catch (e) { flash(e.message, 'error'); }
    finally { setProposalBusy(false); }
  }

  // Снимок формы: нужен только чтобы вернуть значения в поля при правке позиции.
  function formControls(dom) {
    return $$('input, select, textarea', document.getElementById(`${dom}CalculatorForm`)).filter(el => !['button', 'submit', 'reset', 'file'].includes(el.type));
  }
  function controlKey(el) {
    if (el.id) return `#${el.id}`;
    const d = el.dataset;
    return `${el.classList[0] || el.tagName}|${d.service ?? d.panel ?? ''}|${el.type === 'checkbox' || el.type === 'radio' ? el.value : ''}`;
  }
  function snapshotForm(dom, overrides = {}) {
    return formControls(dom).map(el => {
      const key = controlKey(el);
      return [key, key in overrides ? overrides[key] : (el.type === 'checkbox' || el.type === 'radio' ? !!el.checked : el.value)];
    });
  }
  const fireControl = el => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  // Списки, чьи пункты зависят от выбора вне формы. Вариант бумаги листовой продукции
  // появляется только после выбора плотности (кнопки, их нет в снимке) — с 2.23.0 бумага
  // не подставляется сама. По сохранённому варианту восстанавливаются тип и плотность.
  const RESTORE_OPTIONS = {
    '#sheetPaperType': value => sheetPaperChoices(value),
  };

  // Зависимые списки (бумага от формата и т. п.) перестраиваются по ходу, поэтому проходов несколько.
  async function restoreForm(dom, snapshot) {
    for (let pass = 0; pass < 4; pass += 1) {
      const map = new Map(formControls(dom).map(el => [controlKey(el), el]));
      let changed = false;
      for (const [key, value] of snapshot) {
        const el = map.get(key); if (!el) continue;
        if (el.type === 'checkbox' || el.type === 'radio') {
          if (el.checked !== !!value) { el.checked = !!value; fireControl(el); changed = true; }
        } else {
          const text = String(value);
          const hasOption = () => [...el.options].some(o => o.value === text);
          if (el.tagName === 'SELECT' && !hasOption() && text !== '') RESTORE_OPTIONS[key]?.(text);
          if (el.tagName === 'SELECT' && !hasOption()) continue;
          if (el.value !== text) { el.value = text; fireControl(el); changed = true; }
        }
      }
      if (!changed) break;
      await sleep(0);
    }
  }

  const comparableParams = params => { const p = { ...params }; delete p.main_markup_percentage; delete p.assembly_enabled; return JSON.stringify(p, Object.keys(p).sort()); };

  async function editProposalItem(uid) {
    const item = proposal.items.find(i => i.uid === uid); if (!item) return;
    if (!item.form) { flash('У этой позиции нет сохранённой формы. Удалите её и добавьте заново.', 'error'); return; }
    closeProposalDialog();
    proposal.editingUid = uid; proposalPersist();
    await openModuleById(item.module);
    if (state.admin) state[`${item.module}MarkupOverride`] = item.params.main_markup_percentage ?? null;
    await restoreForm(item.module, item.form);
    syncEditBars(); renderProposal();
    window.setTimeout(() => {
      try {
        if (comparableParams(digitalParams(item.module)) !== comparableParams(item.params)) {
          flash('Не все значения удалось вернуть в форму. Проверьте поля перед сохранением позиции.', 'error');
        }
      } catch (_) { /* Форма ещё обновляется. */ }
    }, 900);
  }

  function cancelProposalEdit() { proposal.editingUid = null; proposalPersist(); renderProposal(); }

  // ── Запросы ──
  async function recalcProposal({ check = false } = {}) {
    if (!proposal.items.length || proposal.busy) return;
    if (!check) setProposalBusy(true, 'proposalRecalc');
    try {
      const items = [...proposal.items];
      const savedId = !proposal.dirty ? proposal.basedOn?.id : null;
      const needsCost = check && state.admin && items.some(item => item.production_cost == null);
      const unchanged = () => items.length === proposal.items.length
        && items.every((item, index) => item === proposal.items[index]);
      const data = await api('proposal.calculate', { method: 'POST', body: { items: payloadItems(false), title: proposal.title, expected: expectedPrices() } });
      const view = data.proposal;
      if (check) {
        proposal.check = { changes: view.changes, errors: view.errors };
        noteConfigVersion(view.config_version);
        if (needsCost && state.admin && unchanged()) {
          if (savedId && !proposal.dirty && proposal.basedOn?.id === savedId) {
            const { item } = await api('history.get', { query: `id=${savedId}` });
            if (state.admin && unchanged() && !proposal.dirty && proposal.basedOn?.id === savedId) {
              item.items.forEach((row, index) => { if (items[index]) items[index].production_cost = row.production_cost; });
            }
          } else if (!savedId && view.ok && !view.changes && proposal.mode === proposalMode()) {
            view.items.forEach(row => { items[row.index].production_cost = row.production_cost; });
          }
        }
        return;
      }
      proposal.errors = view.errors || []; proposal.check = null;
      if (!view.ok) { applyProposalView(view); flash('Часть позиций не рассчитана — смотрите отметки в списке.', 'error'); }
      else {
        applyProposalView(view);
        proposal.diff = view.changes; proposal.pendingConfirm = false;
        if (view.changes) markProposalChanged();
        flash(view.changes ? 'Цены обновлены — проверьте разницу.' : 'Цены актуальны, изменений нет.');
      }
      proposalPersist();
    } catch (e) { if (!check) flash(e.message, 'error'); }
    finally { if (!check) setProposalBusy(false); else renderProposal(); }
  }

  async function copyProposal() {
    if (!proposal.items.length || proposal.busy) return;
    setProposalBusy(true, 'proposalCopy');
    try {
      const data = await api('proposal.calculate', { method: 'POST', body: { items: payloadItems(false), title: proposal.title, expected: expectedPrices() } });
      const view = data.proposal;
      proposal.errors = view.errors || [];
      if (!view.ok) { flash('Копировать нельзя: часть позиций не рассчитана.', 'error'); return; }
      if (view.changes) {
        applyProposalView(view); proposal.diff = view.changes; proposal.pendingConfirm = false; markProposalChanged(); proposalPersist();
        flash('Цены изменились. Проверьте обновлённые суммы и нажмите «Копировать» ещё раз.', 'error');
        return;
      }
      const ok = await copyTextToClipboard(view.text);
      flash(ok ? `Предложение скопировано (${view.items.length} ${pluralItems(view.items.length)}, итог ${moneyText(view.total)}).${proposal.dirty ? ' В историю оно попадёт после «Сохранить в историю».' : ''}` : 'Не удалось скопировать. Разрешите доступ к буферу обмена.', ok ? 'success' : 'error');
    } catch (e) { flash(e.message, 'error'); }
    finally { setProposalBusy(false); }
  }

  async function saveProposal(confirmChanges = false, busyId = 'proposalSave') {
    if (!proposal.items.length || proposal.busy || proposal.editingUid) return false;
    if (!proposal.requestKey) proposal.requestKey = newRequestKey();
    setProposalBusy(true, busyId);
    try {
      const data = await api('proposal.save', { method: 'POST', body: {
        items: payloadItems(true), title: proposal.title, comment: proposal.comment, based_on_id: proposal.basedOn?.id || 0,
        request_key: proposal.requestKey, expected: expectedPrices(), confirm_changes: confirmChanges,
      } });
      const saved = data.saved;
      proposal.basedOn = { id: saved.id, number: saved.number, version_no: saved.version_no || 1 };
      proposal.dirty = false; proposal.diff = null; proposal.pendingConfirm = false; proposal.errors = []; proposal.requestKey = '';
      state.historyStale = true;
      flash(saved.reused ? `Такое предложение уже сохранено: ${saved.number}.` : `Предложение ${saved.number} сохранено в истории. Итог ${moneyText(saved.total)}.`);
      proposalPersist();
      return true;
    } catch (e) {
      const payload = e.payload || {};
      if (e.status === 409 && payload.changes) {
        applyProposalView(payload.preview); proposal.diff = payload.changes; proposal.pendingConfirm = true; markProposalChanged();
        proposalPersist();
        flash('Цены изменились с момента показа. Проверьте разницу и подтвердите сохранение.', 'error');
      } else if (payload.errors) {
        proposal.errors = payload.errors;
        flash('Предложение не сохранено: не все позиции удалось рассчитать.', 'error');
      } else {
        flash(e.message, 'error');
      }
      return false;
    } finally { setProposalBusy(false); }
  }

  // Печатная форма открывается только у сохранённого предложения: у документа должен быть номер,
  // а цены в нём — те, что записаны в историю. Черновик с изменениями сначала сохраняется.
  // Вкладка открывается сразу по нажатию (иначе её заблокирует браузер), адрес — после сохранения.
  function openProposalPrint(id, tab = null) {
    const url = `print.php?id=${encodeURIComponent(id)}&print=1`;
    if (tab && !tab.closed) { tab.location.href = url; return; }
    if (!window.open(url, '_blank')) flash('Браузер заблокировал новую вкладку. Разрешите всплывающие окна для этого сайта.', 'error');
  }
  async function printProposal() {
    if (!proposal.items.length || proposal.busy || proposal.editingUid) return;
    if (proposal.basedOn?.id && !proposal.dirty) { openProposalPrint(proposal.basedOn.id); return; }
    const tab = window.open('', '_blank');
    try { tab?.document.write('<!doctype html><meta charset="utf-8"><title>Готовим документ…</title><p style="font:15px system-ui,sans-serif;padding:24px;color:#4b5563">Сохраняем предложение и готовим документ…</p>'); } catch (_) { /* пустая вкладка */ }
    const ok = await saveProposal(false, 'proposalPrint');
    if (ok && proposal.basedOn?.id) openProposalPrint(proposal.basedOn.id, tab);
    else { tab?.close(); if (proposal.diff) flash('Цены изменились: проверьте разницу, подтвердите сохранение и нажмите «PDF / печать» ещё раз.', 'error'); }
  }

  function resetProposal(ask = true) {
    if (ask && proposal.items.length && !confirm(proposal.dirty ? 'Очистить предложение? Несохранённые позиции будут потеряны.' : 'Очистить текущий черновик? Сохранённое предложение в истории останется.')) return;
    Object.assign(proposal, { items: [], title: '', comment: '', basedOn: null, dirty: false, editingUid: null, requestKey: '', check: null, diff: null, pendingConfirm: false, errors: [], configVersion: 0 });
    proposalPersist(); renderProposal();
  }

  // Сохранённое предложение открывается как черновик новой версии: исходное остаётся нетронутым.
  function loadProposalFromHistory(item) {
    if (proposal.items.length && proposal.dirty && !confirm('В панели есть несохранённый черновик. Заменить его открытым предложением?')) return false;
    resetProposal(false);
    proposal.items = (item.items || []).map(row => ({
      uid: newUid(), module: row.module, title: row.title, params: row.params, form: row.form || null, quantity: row.quantity,
      calculation_quantity: row.calculation_quantity, quantity_adjusted: !!row.calculation_quantity && row.calculation_quantity !== row.quantity,
      selling_price: row.selling_price, unit_price: row.unit_price, production_time: row.production_time,
      production_cost: row.production_cost,
      delivery_included: row.delivery_included, description: row.description, config_version: row.config_version,
    }));
    proposal.title = item.title === 'Коммерческое предложение' ? '' : item.title;
    proposal.comment = item.comment || '';
    proposal.basedOn = { id: item.id, number: item.number, version_no: item.version_no };
    proposal.mode = item.mode; proposal.configVersion = item.config_version; proposal.dirty = false;
    proposal.currentVersion = Math.max(proposal.currentVersion, item.config_version);
    proposalPersist();
    return true;
  }

  // ── Диалог ──
  function openProposalDialog() {
    const dialog = $('#proposalDialog'); if (!dialog.open) dialog.showModal();
    $('#proposalToggle').setAttribute('aria-expanded', 'true');
    renderProposal();
    recalcProposal({ check: true });
  }
  function closeProposalDialog() { const dialog = $('#proposalDialog'); if (dialog?.open) dialog.close(); }

  function bindProposal() {
    $('#proposalToggle')?.addEventListener('click', openProposalDialog);
    $('#proposalClose')?.addEventListener('click', closeProposalDialog);
    $('#proposalDialog')?.addEventListener('close', () => { $('#proposalToggle').setAttribute('aria-expanded', 'false'); $('#proposalToggle').focus(); });
    $('#proposalDialog')?.addEventListener('click', e => { if (e.target === e.currentTarget) closeProposalDialog(); });
    $('#proposalCopy')?.addEventListener('click', copyProposal);
    $('#proposalSave')?.addEventListener('click', () => saveProposal(false));
    $('#proposalPrint')?.addEventListener('click', printProposal);
    $('#proposalRecalc')?.addEventListener('click', () => recalcProposal());
    $('#proposalReset')?.addEventListener('click', () => resetProposal());
    $('#proposalNameInput')?.addEventListener('input', e => { proposal.title = e.target.value.slice(0, 120); touchProposal(); renderProposalHeadOnly(); });
    $('#proposalComment')?.addEventListener('input', e => { proposal.comment = e.target.value.slice(0, COMMENT_MAX); touchProposal(); $('#proposalCommentCount').textContent = `${formatInt(proposal.comment.length)} / ${formatInt(COMMENT_MAX)}`; $('#proposalCommentFlag').hidden = !proposal.comment.trim(); });
    $('#proposalItems')?.addEventListener('click', e => {
      const button = e.target.closest('[data-pa]'); if (!button || button.disabled) return;
      const uid = button.closest('.proposal-item')?.dataset.uid, index = proposal.items.findIndex(i => i.uid === uid);
      if (index < 0) return;
      const action = button.dataset.pa, item = proposal.items[index];
      if (action === 'edit') editProposalItem(uid);
      else if (action === 'dup' && proposal.items.length < PROPOSAL_MAX_ITEMS) {
        const copy = { ...item, uid: newUid(), title: `${item.title} (копия)`.slice(0, 120), form: item.form ? item.form.map(pair => [...pair]) : null };
        proposal.items.splice(index + 1, 0, copy); touchProposal(); renderProposal();
      } else if (action === 'del' && confirm(`Удалить позицию «${item.title}» из предложения?`)) {
        proposal.items.splice(index, 1);
        if (proposal.editingUid === uid) proposal.editingUid = null;
        proposal.errors = []; touchProposal(); renderProposal();
      }
    });
    $('#proposalItems')?.addEventListener('change', e => {
      if (!e.target.matches('.proposal-item-title')) return;
      const item = proposal.items.find(i => i.uid === e.target.closest('.proposal-item')?.dataset.uid); if (!item) return;
      const value = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!value) { e.target.value = item.title; return; }
      item.title = value; e.target.value = value; touchProposal(); syncEditBars();
    });
    for (const dom of DIGITAL_MODULES) {
      $(`#${dom}AddToProposal`)?.addEventListener('click', () => addCurrentToProposal(dom));
      $(`#${dom}EditCancel`)?.addEventListener('click', cancelProposalEdit);
    }
    window.addEventListener('beforeunload', e => { if (proposal.dirty && proposal.items.length) { e.preventDefault(); e.returnValue = ''; } });
  }

  function renderProposalHeadOnly() { $('#proposalSub').textContent = 'Черновик не сохранён в историю.'; }
