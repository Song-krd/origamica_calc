  async function loadVersions() {
    try {
      const data = await api('config.versions');
      state.versions = data;
      setPriceBadge(priceDateLabel(data.active?.published_at));
      renderVersionSelectors(data);
      renderVersionsTable(data);
      if (state.currentView === 'config') {
        await loadConfigDocument();
        await loadConfigDiff();
      }
    } catch (e) { flash(e.message, 'error'); }
  }

  function renderVersionSelectors(data) {
    const select = $('#configEditorVersion');
    if (!select) return;
    const previous = select.value;
    const rows = [data.draft, data.active].filter(Boolean);
    select.innerHTML = rows.map(v => `<option value="${v.id}" data-status="${v.status}">${v.status === 'draft' ? 'Черновик' : 'Опубликовано'} · редакция № ${v.version_no}</option>`).join('');
    // В разделе конфигурации существующий черновик всегда является рабочей версией.
    // Это исключает случайное переключение обратно на опубликованную версию после сохранения.
    if (state.currentView === 'config' && data.draft) select.value = String(data.draft.id);
    else if (rows.some(v => String(v.id) === previous)) select.value = previous;
    else if (data.draft) select.value = String(data.draft.id);
    else if (data.active) select.value = String(data.active.id);
    const selected = rows.find(v => String(v.id) === select.value) || rows[0];
    if ($('#saveConfigBtn')) $('#saveConfigBtn').disabled = !selected;
    for (const id of ['publishConfigBtn','refreshConfigDiffBtn']) $('#'+id).hidden = !data.draft;
    $('#configSaveHint').hidden = !data.draft;
    $('#configSaveHint').textContent = data.draft ? 'Открыт черновик прежней версии. Опубликуйте его после проверки или удалите в разделе «Версии».' : 'После сохранения новая редакция применяется в расчётах. Предыдущая доступна в разделе «Версии».';

    const summary = $('#configVersionSummary');
    if (summary) {
      summary.classList.toggle('is-draft', !!data.draft);
      summary.innerHTML = data.draft
        ? `Открыт черновик — редакция № ${data.draft.version_no}. В расчётах пока действует опубликованная редакция № ${data.active?.version_no ?? '—'}.`
        : `В расчётах действует редакция № ${data.active?.version_no ?? '—'}. ${escapeHtml(priceDateLabel(data.active?.published_at))}.`;
    }

  }

  function renderVersionsTable(data) {
    const root = $('#versionsTable');
    if (!root) return;
    const statusLabel = { published:'Действует', draft:'Черновик', archived:'В архиве' };
    root.innerHTML = data.versions.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Редакция</th><th>Статус</th><th>Дата</th><th class="is-wide">Комментарий</th><th class="is-actions"><span class="config-visually-hidden">Действия</span></th></tr></thead><tbody>
      ${data.versions.map(v => `<tr>
        <td class="is-num"><strong>№ ${v.version_no}</strong></td>
        <td><span class="admin-status is-${escapeHtml(v.status)}">${escapeHtml(statusLabel[v.status] || v.status)}</span></td>
        <td class="is-num">${escapeHtml(adminDateTime(v.published_at || v.created_at))}</td>
        <td class="is-wide">${escapeHtml(v.note || '')}</td>
        <td class="is-actions">${versionActions(v)}</td>
      </tr>`).join('')}
    </tbody></table></div>` : '<div class="admin-empty">Редакций пока нет.</div>';
    $$('[data-publish]', root).forEach(b => b.addEventListener('click', () => publishDraft(Number(b.dataset.publish))));
    $$('[data-discard]', root).forEach(b => b.addEventListener('click', () => discardDraft(Number(b.dataset.discard))));
    $$('[data-rollback]', root).forEach(b => b.addEventListener('click', () => rollbackConfig(Number(b.dataset.rollback), b.dataset.version)));
  }

  function versionActions(v) {
    if (v.status === 'draft') return `<div class="admin-row-actions"><button class="btn small secondary is-danger-text" data-discard="${v.id}">Удалить черновик</button><button class="btn small primary" data-publish="${v.id}">Опубликовать</button></div>`;
    if (v.status === 'archived') return `<div class="admin-row-actions"><button class="btn small secondary" data-rollback="${v.id}" data-version="${v.version_no}">Вернуть эту редакцию</button></div>`;
    return '';
  }

  async function publishDraft(id) {
    let count = 0, summary = '';
    try {
      const diff = await api('config.diff', { query:`target_id=${id}` });
      count = Number(diff.diff?.count || 0);
      summary = String(diff.summary || '');
    } catch (_) {}
    const note = prompt(`Опубликовать черновик? Изменений: ${count}.\n\nКомментарий к версии (заполнен автоматически, можно изменить):`, summary || 'Обновление цен и настроек');
    if (note === null) return;
    try {
      const d = await api('config.publish', { method:'POST', body:{ id, note } });
      flash(`Настройки опубликованы (редакция № ${d.published.version_no}).`);
      state.sheetMeta = null;
      clearSheetAccess();
      if (state.currentView === 'sheet') await loadSheetMeta();
      await refreshStatus();
      await loadVersions();
      await loadConfigDocument(true);
      await loadConfigDiff();
    } catch (e) { flash(e.message, 'error'); }
  }

  async function discardDraft(id) {
    if (!confirm('Удалить черновик? Опубликованные версии не затрагиваются.')) return;
    try {
      await api('config.discard_draft', { method:'POST', body:{ id } });
      flash('Черновик удалён.');
      await loadVersions();
      await loadConfigDocument(true);
      await loadConfigDiff();
    } catch (e) { flash(e.message, 'error'); }
  }

  async function rollbackConfig(id, version) {
    if (!confirm(`Восстановить настройки из редакции № ${version}?`)) return;
    const note = prompt('Комментарий к откату:', `Восстановление редакции № ${version}`);
    if (note === null) return;
    try {
      const d = await api('config.rollback', { method:'POST', body:{ source_id:id, note } });
      flash(`Восстановленные настройки опубликованы (редакция № ${d.published.version_no}).`);
      state.sheetMeta = null;
      clearSheetAccess();
      if (state.currentView === 'sheet') await loadSheetMeta();
      await refreshStatus();
      await loadVersions();
      await loadConfigDocument(true);
      await loadConfigDiff();
    } catch (e) { flash(e.message, 'error'); }
  }

