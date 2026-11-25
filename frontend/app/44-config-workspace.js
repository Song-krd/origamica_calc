  function renderConfigSectionNav() {
    const scope = state.configEditorScope || 'digital';
    const sections = CONFIG_UI_SECTIONS[scope] || [];
    if (!sections.some(([id]) => id === state.configUiSection)) state.configUiSection = sections[0]?.[0] || '';
    // One navigation tree: only the active scope shows its sections.
    let nav = null;
    $$('[data-scope-nav]').forEach(el => {
      const own = el.dataset.scopeNav === scope;
      el.hidden = !own;
      el.innerHTML = own ? sections.map(([id,label]) => `<button type="button" class="config-section-button ${id===state.configUiSection?'active':''}" data-config-section="${id}"${id===state.configUiSection?' aria-current="page"':''}>${escapeHtml(label)}</button>`).join('') : '';
      if (own) nav = el;
    });
    $$('[data-nav-group]').forEach(g => g.classList.toggle('is-open', g.dataset.navGroup === scope));
    const selected = sections.find(([id])=>id===state.configUiSection);
    if ($('#configCurrentSection')) $('#configCurrentSection').textContent = selected?.[1] || '';
    $$('[data-config-section]', nav || document).forEach(btn => btn.addEventListener('click', () => { state.configUiSection = btn.dataset.configSection || ''; renderStructuredConfig(); renderConfigSectionNav(); window.scrollTo({top:0}); }));
  }

  function configApplySearch() {
    const q = ($('#configSearch')?.value || '').trim().toLowerCase();
    $$('[data-config-search-text]', $('#configStructuredEditor') || document).forEach(el => {
      const own = (el.dataset.configSearchText || '').toLowerCase();
      const values = [...el.querySelectorAll('input,select,textarea')].map(input => input.value).join(' ');
      const text = `${own} ${el.textContent || ''} ${values}`.toLowerCase();
      el.hidden = !!q && !text.includes(q);
    });
    let empty = $('#configSearchEmpty');
    if (!empty) { empty = document.createElement('p'); empty.id = 'configSearchEmpty'; empty.textContent = 'Ничего не найдено в этом разделе.'; $('#configStructuredEditor')?.append(empty); }
    empty.hidden = !q || [...($('#configStructuredEditor')?.children || [])].some(el => el !== empty && !el.hidden && ((el.textContent || '').toLowerCase().includes(q) || [...el.querySelectorAll('input,select,textarea')].some(input => input.value.toLowerCase().includes(q))));
  }

  function renderStructuredConfig() {
    const root = $('#configStructuredEditor');
    if (!root) return;
    if (!state.configEditorData) { root.innerHTML = '<div class="result-empty"><strong>Конфигурация не загружена</strong></div>'; return; }
    const scope = state.configEditorScope;
    let html = '';
    if (scope === 'digital') {
      const renderers = {paper:renderDigitalPaper,sheet:renderSheetConfig,print:renderDigitalPrint,formats:renderDigitalFormats,postpress:()=>renderDigitalServices('POST_PROCESSING','Постпечатная обработка','Цены постпечатных операций и доступность в калькуляторах.'),markup:renderDigitalMarkup,notepad:renderNotepadConfig,calendar:renderDigitalCalendar,deadlines:renderDigitalDeadlines};
      html = (renderers[state.configUiSection] || renderDigitalPaper)();
    } else if (scope === 'wideformat') {
      const renderers = {suppliers:renderWideSuppliers,plenka:()=>renderWideMaterialModule('plenka'),banner:()=>renderWideMaterialModule('banner'),other:()=>renderWideMaterialModule('other'),stickers:()=>renderWideMaterialModule('stickers'),operations:renderWideOperations,technology:renderWideTechnology,deadlines:renderWideDeadlines};
      html = (renderers[state.configUiSection] || renderWideSuppliers)();
    } else if (scope === 'laser') {
      html = renderLaserConfig();
    } else if (scope === 'copy_templates') {
      html = renderCopyTemplateConfig();
    } else if (scope === 'system') {
      html = renderSystemConfig();
    } else {
      html = '<div class="notice info">Этот раздел доступен только через технический JSON.</div>';
    }
    root.innerHTML = html || '<div class="config-empty-search">В этом разделе нет параметров.</div>';
    root.querySelectorAll('.config-clean-field').forEach((field, index) => {
      const control = field.querySelector('input, select, textarea');
      const label = field.querySelector('.config-clean-label strong');
      if (control && label) {
        label.id = `config-field-label-${index}`;
        control.setAttribute('aria-labelledby', label.id);
      }
    });
    root.querySelectorAll('.config-table').forEach(table => {
      const headers = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
      table.querySelectorAll('tbody tr').forEach(row => {
        row.dataset.configSearchText = row.textContent + ' ' + [...row.querySelectorAll('input,select')].map(el=>el.value).join(' ');
        [...row.children].forEach((cell,index) => cell.querySelectorAll('input,select').forEach(el => {
          el.setAttribute('aria-label', `${headers[index] || 'Значение'} · ${row.firstElementChild?.textContent.trim() || row.querySelector('input')?.value || ''}`);
        }));
      });
    });
    bindStructuredConfigInputs();
    renderConfigSectionNav();
    configApplySearch();
    $('#settingsCalendarType')?.addEventListener('change',e=>{calendarSettings.type=e.target.value;renderStructuredConfig();});
    for (const btn of $$('[data-calendar-group]',root)) btn.addEventListener('click',()=>{calendarSettings.group=btn.dataset.calendarGroup;renderStructuredConfig();});
    $('#settingsDeadlineModule')?.addEventListener('change',e=>{deadlineModule=e.target.value;renderStructuredConfig();});
    $('#settingsDeadlineSupplier')?.addEventListener('change',e=>{deadlineSupplier=e.target.value;renderStructuredConfig();});
    bindDigitalConfigActions();
    bindWideConfigActions();
    bindFormatOrderEditor();
    bindPaperGroupOrderEditor();
    bindNumberChipsEditors();
    bindFormatPiecesHints();
    bindCopyTemplateConfigActions();
    bindLaserConfigActions();
    bindSystemConfigActions();
  }

  async function loadConfigDocument(forceScope = false) {
    const versionId = Number($('#configEditorVersion')?.value || 0);
    let scope = $('#configScope')?.value || '';
    if (!versionId) {
      state.configEditorData = null;
      renderStructuredConfig();
      return;
    }
    try {
      if (!scope || forceScope && !$('#configScope')?.options.length) {
        const probe = await api('config.document', { query:`version_id=${versionId}&scope=system` });
        const scopeOrder = ['digital','wideformat','laser','copy_templates','system','module_catalog'];
        const ordered = [...probe.scopes].sort((a,b) => scopeOrder.indexOf(a.scope) - scopeOrder.indexOf(b.scope));
        $('#configScope').innerHTML = ordered.map(s => `<option value="${escapeHtml(s.scope)}">${escapeHtml(configScopeLabel(s.scope))}</option>`).join('');
        scope = ordered.some(s => s.scope === 'digital') ? 'digital' : ordered[0]?.scope || '';
        $('#configScope').value = scope;
      }
      if (!scope) return;
      const data = await api('config.document', { query:`version_id=${versionId}&scope=${encodeURIComponent(scope)}` });
      if (!$('#configScope').options.length) $('#configScope').innerHTML = data.scopes.map(s => `<option value="${escapeHtml(s.scope)}">${escapeHtml(configScopeLabel(s.scope))}</option>`).join('');
      if ($('#configScope').value !== scope || Number($('#configEditorVersion').value) !== versionId) return;
      $('#configConflict').hidden = true;
      state.configEditorData = structuredClone(data.document.data);
      if (scope === 'wideformat') normalizeWideEditor(state.configEditorData);
      if (scope === 'copy_templates') normalizeCopyTemplatesEditor(state.configEditorData);
      if (scope === 'system') normalizeSystemEditor(state.configEditorData);
      state.configEditorOriginal = structuredClone(state.configEditorData);
      state.configEditorScope = scope;
      $$('[data-config-scope]').forEach(btn => btn.classList.toggle('active', btn.dataset.configScope === scope));
      state.configEditorChecksum = data.document.checksum || '';
      const status = $('#configEditorVersion').selectedOptions[0]?.dataset.status;
      state.configEditorEditable = ['published','draft'].includes(status);
      $('#saveConfigBtn').disabled = !state.configEditorEditable;
      $('#configEditor').value = JSON.stringify(state.configEditorData, null, 2);
      $('#configEditorMeta').textContent = `Раздел: ${configScopeLabel(scope)} · SHA-256: ${data.document.checksum} · обновлено ${data.document.updated_at}`;
      renderStructuredConfig();
      configMarkDirty();
    } catch (e) { flash(e.message, 'error'); }
  }

  function invalidatePriceCache() {
    accepted.clear();
    for (const key of ['sheet','notepad','brochure','calendar','film','banner','other','sticker','laser']) {
      state[key+'Meta'] = null;
      if (key !== 'sheet') state[key+'AutoRequestId'] = (state[key+'AutoRequestId'] || 0) + 1;
    }
    clearSheetAccess();
  }

  let configImportToken = '';
  function bindConfigImport() {
    const fileInput = $('#importConfigFile'), dialog = $('#configImportDialog');
    $('#importConfigBtn')?.addEventListener('click', () => {
      if (state.configSaving) return;
      if (state.configEditorData && JSON.stringify(state.configEditorData) !== JSON.stringify(state.configEditorOriginal)) {
        flash('Сначала сохраните изменения текущего раздела.', 'error');
        return;
      }
      fileInput.value = '';
      fileInput.click();
    });
    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) { flash('Максимальный размер — 8 МБ.', 'error'); return; }
      $('#importConfigBtn').disabled = true;
      try {
        const body = new FormData(); body.append('config_file', file);
        const result = await api('config.import_preview', {method:'POST',body});
        configImportToken = result.token;
        $('#configImportSummary').innerHTML = result.preview.scopes.map(row => `<li>${escapeHtml(configScopeLabel(row.scope))} — ${row.changed ? 'будет заменён' : 'без изменений'}</li>`).join('');
        $('#configImportError').textContent = '';
        dialog.showModal();
      } catch (error) { flash(error.message, 'error'); }
      finally { $('#importConfigBtn').disabled = false; }
    });
    $('#cancelConfigImport')?.addEventListener('click', () => dialog.close());
    dialog?.addEventListener('cancel', e => { if (state.configSaving) e.preventDefault(); });
    $('#applyConfigImport')?.addEventListener('click', async () => {
      if (state.configSaving) return;
      state.configSaving = true;
      $('#applyConfigImport').disabled = true;
      $('#cancelConfigImport').disabled = true;
      try {
        await api('config.import_apply', {method:'POST',body:{token:configImportToken}});
        location.reload();
      } catch (error) {
        $('#configImportError').textContent = error.message;
        state.configSaving = false;
        $('#applyConfigImport').disabled = false;
        $('#cancelConfigImport').disabled = false;
      }
    });
  }
  document.addEventListener('DOMContentLoaded', bindConfigImport);

  async function saveConfigDocument() {
    const versionId = Number($('#configEditorVersion')?.value || 0);
    const scope = $('#configScope')?.value || '';
    if (!state.configEditorEditable || state.configSaving) return;
    if (!state.configEditorData || !versionId || !scope) return;
    for (const control of $$('#configStructuredEditor input, #configStructuredEditor select, #configStructuredEditor textarea')) {
      if (!control.checkValidity()) { control.reportValidity(); return; }
    }
    state.configSaving = true;
    $('#view-config').inert = true;
    try {
      const legacyDraft = $('#configEditorVersion').selectedOptions[0]?.dataset.status === 'draft';
      await api(legacyDraft ? 'config.save_document' : 'config.apply_document', { method:'POST', body:{ version_id:versionId, scope, checksum:state.configEditorChecksum, data:state.configEditorData } });
      flash(legacyDraft ? 'Черновик сохранён.' : 'Прайс сохранён. Новые расчёты используют эту редакцию.');

      if (!legacyDraft) invalidatePriceCache();
      const versions = await api('config.versions');
      state.versions = versions;
      renderVersionSelectors(versions);
      setPriceBadge(priceDateLabel(versions.active?.published_at));
      const select = $('#configEditorVersion');
      if (select) select.value = String((versions.draft || versions.active).id);
      if ($('#configScope')) $('#configScope').value = scope;
      await loadConfigDocument();
      await loadConfigDiff();
    } catch (e) {
      if (e.status === 409 && e.payload?.changes) {
        const panel = $('#configConflict');
        panel.hidden = false;
        panel.querySelector('pre').textContent = e.payload.changes.map(ch =>
          ch.path + '\n  Сохранено: ' + JSON.stringify(ch.before) + '\n  В этой вкладке: ' + JSON.stringify(ch.after)
        ).join('\n\n') || 'Значения совпадают.';
        panel.scrollIntoView({block:'nearest'});
      }
      flash(e.message, 'error');
    } finally {
      state.configSaving = false;
      $('#view-config').inert = false;
    }
  }

  function formatConfigDiffValue(value) {
    if (value === null) return '—';
    if (typeof value === 'object') return escapeHtml(JSON.stringify(value));
    if (typeof value === 'boolean') return value ? 'Да' : 'Нет';
    return escapeHtml(String(value));
  }

  async function loadConfigDiff() {
    const root = $('#configDiffPanel');
    if (!root || !state.admin) return;
    const active = state.versions?.active;
    const draft = state.versions?.draft;
    if (!active || !draft) {
      root.innerHTML = '<div class="admin-empty">Черновика нет — сравнивать не с чем.</div>';
      return;
    }
    try {
      const data = await api('config.diff', { query:`base_id=${active.id}&target_id=${draft.id}` });
      const diff = data.diff || {count:0, changes:[]};
      const counts = diff.changes.reduce((acc, x) => { acc[x.type] = (acc[x.type] || 0) + 1; return acc; }, {});
      const typeLabel = { changed:'Изменено', added:'Добавлено', removed:'Удалено' };
      root.innerHTML = `<p class="config-diff-summary">Всего различий: ${diff.count}. Изменено ${counts.changed || 0}, добавлено ${counts.added || 0}, удалено ${counts.removed || 0}.</p>${diff.count ? `<div class="config-diff-list">${diff.changes.slice(0,300).map(ch => `<div class="config-diff-item is-${escapeHtml(ch.type)}"><div class="config-diff-scope">${escapeHtml(typeLabel[ch.type] || ch.type)} в разделе «${escapeHtml(configScopeLabel(ch.scope))}»</div><div class="config-diff-path">${escapeHtml(ch.path)}</div><div class="config-diff-values"><div class="config-diff-value before"><span>Было</span>${formatConfigDiffValue(ch.before)}</div><div class="config-diff-value after"><span>Стало</span>${formatConfigDiffValue(ch.after)}</div></div></div>`).join('')}</div>` : '<div class="admin-empty">Черновик совпадает с опубликованной конфигурацией.</div>'}`;
    } catch (e) { root.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`; }
  }

