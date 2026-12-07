  // ───────── Calculation history ─────────
  const historyModuleLabel = id => id === 'proposal' ? 'Предложение' : (COPY_TEMPLATE_MODULES[id]?.label || id);
  const historyKindLabel = item => item.kind === 'proposal' ? `Предложение · ${item.items_count} ${pluralItems(item.items_count)}${item.version_no > 1 ? ` · версия ${item.version_no}` : ''}` : historyModuleLabel(item.module);
  const historyMoney = value => value === null || value === undefined ? '—' : `${formatMoney(value)} ₽`;
  let historySearchTimer = null;

  // Подсветка найденных слов: сервер присылает основы (terms), «е» и «ё» не различаются.
  function historyHighlight(text, terms) {
    const value = String(text ?? '');
    const words = (terms || []).filter(Boolean).sort((a, b) => b.length - a.length);
    if (!words.length || !value) return escapeHtml(value);
    const pattern = words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[её]/giu, '[её]')).join('|');
    let re;
    try { re = new RegExp(`(${pattern})`, 'giu'); } catch (_) { return escapeHtml(value); }
    return value.split(re).map((part, i) => (i % 2 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part))).join('');
  }

  async function loadHistory(page = 1) {
    const root = $('#historyTable');
    if (!root) return;
    const select = $('#historyModule');
    if (select && select.options.length <= 1) {
      select.insertAdjacentHTML('beforeend', `<option value="proposal">Предложения</option>` + Object.entries(COPY_TEMPLATE_MODULES).map(([id, m]) => `<option value="${escapeHtml(id)}">${escapeHtml(m.label)}</option>`).join(''));
    }
    const q = $('#historySearch')?.value.trim() || '';
    const module = select?.value || '';
    const mine = state.adminAuthenticated && $('#historyMine')?.checked ? '&mine=1' : '';
    const dateFrom = $('#historyFrom')?.value || '', dateTo = $('#historyTo')?.value || '';
    $('#historyPeriodReset').hidden = !dateFrom && !dateTo;
    const showAuthor = state.adminAuthenticated;
    const requestId = state.historyRequestId = (state.historyRequestId || 0) + 1;
    try {
      const data = await api('history.list', { query:`page=${page}&q=${encodeURIComponent(q)}&module=${encodeURIComponent(module)}${mine}&from=${encodeURIComponent(dateFrom)}&to=${encodeURIComponent(dateTo)}` });
      const terms = data.terms || [];
      const hl = text => historyHighlight(text, terms);
      if (requestId !== state.historyRequestId) return;
      state.historyPage = data.page; state.historyPages = data.pages; state.historyStale = false;
      root.innerHTML = data.items.length ? `<div class="admin-table-wrap"><table class="admin-table history-table"><thead><tr><th>№</th><th>Когда</th><th>Калькулятор</th><th class="is-wide">Что считали</th><th class="is-num">Сумма</th><th>Прайс</th></tr></thead><tbody>${data.items.map(item => `<tr data-history-id="${item.id}" tabindex="0" title="Открыть расчёт ${escapeHtml(item.number)}">
          <td class="is-num"><strong>${item.id}</strong></td>
          <td class="is-num">${escapeHtml(adminDateTime(item.created_at))}${showAuthor ? `<small class="history-comment-preview" title="Кто считал">${hl(item.author || '—')}</small>` : ''}</td>
          <td>${escapeHtml(historyKindLabel(item))}</td>
          <td class="is-wide">${hl(item.summary)}${item.has_comment ? `<small class="history-comment-preview" title="Комментарий">Комментарий: ${hl(item.comment_preview)}</small>` : ''}${item.match ? `<small class="history-match" title="Где найдено">${hl(item.match)}</small>` : ''}</td>
          <td class="is-num"><strong>${historyMoney(item.selling_price)}</strong>${item.profit != null ? `<small class="history-comment-preview">Прибыль: ${historyMoney(item.profit)}</small>` : ''}</td>
          <td>${item.prices_updated_since ? `<span class="admin-status is-warn" title="После этого расчёта публиковались новые редакции прайса">Обновлялся</span>` : '<span class="admin-status is-ok">Тот же</span>'}</td>
        </tr>`).join('')}</tbody></table></div>`
        : `<div class="admin-empty">${q || module || dateFrom || dateTo ? '<strong>Ничего не найдено</strong><span>Уберите лишние слова, измените период или выберите другой калькулятор.</span>' : '<strong>Расчётов пока нет</strong><span>Посчитайте заказ в любом калькуляторе и скопируйте текст для клиента — расчёт появится здесь с номером.</span>'}</div>`;
      const from = data.total ? (data.page - 1) * 50 + 1 : 0, to = Math.min(data.total, data.page * 50);
      $('#historyPager').hidden = data.pages <= 1;
      $('#historyPagerText').textContent = `${from}–${to} из ${data.total}`;
      $('#historyPrev').disabled = data.page <= 1;
      $('#historyNext').disabled = data.page >= data.pages;
      $$('[data-history-id]', root).forEach(row => {
        const open = () => openHistoryItem(Number(row.dataset.historyId));
        row.addEventListener('click', open);
        row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
    } catch (e) {
      if (requestId === state.historyRequestId) root.innerHTML = `<div class="admin-empty"><strong>Историю не удалось загрузить</strong><span>${escapeHtml(e.message)}</span></div>`;
    }
  }

  async function openHistoryItem(id) {
    const dialog = $('#historyDialog');
    try {
      const { item } = await api('history.get', { query:`id=${id}` });
      state.historyItem = item;
      const isProposal = item.kind === 'proposal';
      $('#historyDialogTitle').textContent = `${isProposal ? 'Предложение' : 'Расчёт'} ${item.number}`;
      $('#historyDialogMeta').textContent = `${historyKindLabel(item)}, ${adminDateTime(item.created_at)}`;
      $('#historyDialogFacts').innerHTML = [
        [isProposal ? 'Итого по предложению' : 'Сумма для клиента', historyMoney(item.selling_price)],
        ...(isProposal && Object.hasOwn(item, 'profit') ? [['Фактическая прибыль', item.profit == null ? 'Нет данных' : historyMoney(item.profit)]] : []),
        ...(isProposal && Object.hasOwn(item, 'production_cost') ? [['Себестоимость производства', item.production_cost == null ? 'Нет данных' : historyMoney(item.production_cost)]] : []),
        ...(isProposal && item.based_on_id ? [['Основано на', `предложение № ${item.based_on_id}`]] : []),
        ['Редакция прайса', `№ ${item.config_version}${item.prices_updated_since ? ' (с тех пор обновлялся)' : ''}`],
        ['Посчитано в режиме', item.mode === 'admin' ? 'Администратор' : 'Менеджер'],
      ].map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
      $('#historyDialogText').textContent = item.copied_text;
      // Комментарий внутренний: показываем только как текст, без разметки.
      $('#historyComment').hidden = !item.comment;
      $('#historyCommentText').textContent = item.comment || '';
      const itemsBox = $('#historyItems');
      itemsBox.hidden = !isProposal;
      itemsBox.replaceChildren();
      if (isProposal) {
        itemsBox.innerHTML = `<strong>Позиции</strong><ol>${(item.items || []).map(row => `<li><span>${escapeHtml(row.title)} — ${formatInt(row.quantity)} шт.</span><b>${historyMoney(row.selling_price)}</b>${Object.hasOwn(row, 'production_cost') ? `<small>Себестоимость: ${row.production_cost == null ? 'нет данных' : historyMoney(row.production_cost)}</small>` : ''}${row.description ? `<small>${escapeHtml(row.description)}</small>` : ''}${row.delivery_included ? '<small>Доставка включена</small>' : ''}</li>`).join('')}</ol>`;
      }
      $('#historyReopen').hidden = !isProposal;
      $('#historyPrint').hidden = !isProposal;
      $('#historyCompare').hidden = true;
      $('#historyRecalc').disabled = false;
      $('#historyDelete').classList.toggle('hidden', !state.admin);
      if (!dialog.open) dialog.showModal();
    } catch (e) { flash(e.message, 'error'); }
  }

  async function compareHistoryItem() {
    const item = state.historyItem; if (!item) return;
    const box = $('#historyCompare'), button = $('#historyRecalc');
    button.disabled = true;
    try {
      const { comparison:c } = await api('history.recalculate', { query:`id=${item.id}` });
      const diff = c.difference;
      const verdict = diff === null ? 'Сравнить суммы не получилось.'
        : diff === 0 ? 'Цена не изменилась.'
        : `${diff > 0 ? 'Дороже' : 'Дешевле'} на ${historyMoney(Math.abs(diff))} (${c.selling_price_then ? `${diff > 0 ? '+' : '−'}${Math.abs(diff / c.selling_price_then * 100).toFixed(1).replace('.', ',')} %` : ''}).`;
      box.className = `history-compare ${diff ? 'is-changed' : 'is-same'}`;
      const changed = (c.changed_items || []).map(x => `${x.title}: ${x.then === null ? '—' : historyMoney(x.then)} → ${historyMoney(x.now)}`);
      box.innerHTML = `<strong>Сейчас: ${historyMoney(c.selling_price_now)}</strong><span>${escapeHtml(verdict)} Расчёт повторён с теми же параметрами по редакции прайса №\u00a0${c.config_version_now}. Сохранённая запись не изменилась.</span>${changed.length ? `<span>Изменились позиции: ${escapeHtml(changed.join('; '))}</span>` : ''}`;
      box.hidden = false;
    } catch (e) {
      box.className = 'history-compare is-error';
      box.innerHTML = `<strong>Пересчитать не удалось</strong><span>${escapeHtml(e.message)}</span>`;
      box.hidden = false;
    } finally { button.disabled = false; }
  }

  function bindHistory() {
    $('#historyFilters')?.addEventListener('submit', e => { e.preventDefault(); loadHistory(1); });
    $('#historySearch')?.addEventListener('input', () => { window.clearTimeout(historySearchTimer); historySearchTimer = window.setTimeout(() => loadHistory(1), 300); });
    $('#historyModule')?.addEventListener('change', () => loadHistory(1));
    $('#historyMine')?.addEventListener('change', () => loadHistory(1));
    $('#historyFrom')?.addEventListener('change', () => loadHistory(1));
    $('#historyTo')?.addEventListener('change', () => loadHistory(1));
    $('#historyPeriodReset')?.addEventListener('click', () => { $('#historyFrom').value = ''; $('#historyTo').value = ''; loadHistory(1); });
    $('#historyPrev')?.addEventListener('click', () => loadHistory((state.historyPage || 1) - 1));
    $('#historyNext')?.addEventListener('click', () => loadHistory((state.historyPage || 1) + 1));
    $('#historyDialogClose')?.addEventListener('click', () => $('#historyDialog').close());
    $('#historyRecalc')?.addEventListener('click', compareHistoryItem);
    $('#historyPrint')?.addEventListener('click', () => { const item = state.historyItem; if (item?.kind === 'proposal') openProposalPrint(item.id); });
    $('#historyReopen')?.addEventListener('click', () => {
      const item = state.historyItem; if (!item || item.kind !== 'proposal') return;
      if (!loadProposalFromHistory(item)) return;
      $('#historyDialog').close();
      openProposalDialog();
      flash(`Предложение ${item.number} открыто как черновик новой версии.`);
    });
    $('#historyCopy')?.addEventListener('click', async () => {
      const item = state.historyItem; if (!item) return;
      const copied = await copyTextToClipboard(item.copied_text);
      flash(copied ? `Текст ${item.kind === 'proposal' ? 'предложения' : 'расчёта'} ${item.number} скопирован.` : 'Не удалось скопировать. Разрешите доступ к буферу обмена.', copied ? 'success' : 'error');
    });
    $('#historyDelete')?.addEventListener('click', async () => {
      const item = state.historyItem; if (!item || !state.admin) return;
      if (!confirm(`Удалить расчёт ${item.number} из истории? Это нельзя отменить.`)) return;
      try { await api('history.delete', { method:'POST', body:{ id:item.id } }); $('#historyDialog').close(); flash(`Расчёт ${item.number} удалён из истории.`); loadHistory(state.historyPage || 1); }
      catch (e) { flash(e.message, 'error'); }
    });
  }

