  function clearAdminOverrides() {
    state.sheetMarkupOverride = null;
    state.notepadMarkupOverride = null;
    state.brochureMarkupOverride = null;
    state.calendarMarkupOverride = null;
    state.filmMarkupOverride = null;
    state.bannerMarkupOverride = null;
    state.otherMarkupOverride = null;
    state.stickerMarkupOverride = null;
  }

  async function switchAccessMode(mode) {
    if (!state.adminAuthenticated) return;
    try {
      const data = await api('auth.switch_mode', { method:'POST', body:{ mode } });
      state.admin = !!data.access?.is_admin;
      state.adminAuthenticated = !!data.access?.admin_authenticated;
      if (!state.admin) clearAdminOverrides();
      closeModeMenu(true);
      applyAccess();
      flash(state.admin ? 'Режим администратора включён.' : 'Режим менеджера включён. Вход администратора сохранён.');
    } catch (e) {
      flash(e.message, 'error');
    }
  }

  function systemTab(tab) {
    for (const panel of $$('[data-system-panel]')) panel.hidden = panel.dataset.systemPanel !== tab;
    for (const btn of $$('[data-system-tab]')) btn.setAttribute('aria-pressed', String(btn.dataset.systemTab === tab));
  }

  function bind() {
    bindHistory();
    bindComments();
    bindCompare();
    bindProposal();
    window.addEventListener('beforeunload', e => { if (configDirty()) { e.preventDefault(); e.returnValue = ''; } });
    for (const btn of $$('[data-system-tab]')) btn.addEventListener('click', () => systemTab(btn.dataset.systemTab));
    $('#view-home')?.addEventListener('click', event => {
      const moduleButton = event.target.closest('[data-home-module]');
      if (moduleButton) { openModuleById(moduleButton.dataset.homeModule); return; }
      const viewButton = event.target.closest('[data-home-view]');
      if (viewButton && state.admin) showView(viewButton.dataset.homeView);
    });
    $$('.nav-item').forEach(b => b.addEventListener('click', () => showView(b.dataset.view)));
    renderIcons();
    // Плашка пользователя: меню с режимом (для администратора), сменой пароля и выходом.
    $('#accessButton').addEventListener('click', () => { if ($('#modeMenu').hidden) openModeMenu(); else closeModeMenu(); });
    $('#modeMenu').addEventListener('keydown', e => {
      const items = $$('#modeMenu .ds-menu-item').filter(item => !item.closest('[hidden]'));
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      } else if (e.key === 'Escape') { e.preventDefault(); closeModeMenu(true); }
      else if (e.key === 'Tab') closeModeMenu();
    });
    document.addEventListener('click', e => { if (!e.target.closest('.mode-control')) closeModeMenu(); });
    $('#switchToManager')?.addEventListener('click', () => { if (!state.admin) return closeModeMenu(true); switchAccessMode('manager'); });
    $('#switchToAdmin')?.addEventListener('click', () => { if (state.admin) return closeModeMenu(true); switchAccessMode('admin'); });
    $('#adminLogoutButton')?.addEventListener('click', async () => {
      try {
        await api('auth.logout', { method:'POST', body:{} });
        clearAdminOverrides();
        location.reload();
      } catch (e) { flash(e.message, 'error'); }
    });
    // Мобильное меню.
    $('#navToggle').addEventListener('click', () => $('#appSidebar').classList.contains('is-open') ? closeSidebar(true) : openSidebar());
    $('#sidebarBackdrop').addEventListener('click', () => closeSidebar(true));
    $('#navClose').addEventListener('click', () => closeSidebar(true));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#appSidebar').classList.contains('is-open')) closeSidebar(true); });
    $('#sidebarModules').addEventListener('click', e => { if (e.target.closest('[data-open-module]')) closeSidebar(); });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', e => { if (e.matches) closeSidebar(); });
    const closePasswordModal = () => { $('#passwordModal').classList.add('hidden'); $('#passwordForm').reset(); };
    $('#changePasswordButton')?.addEventListener('click', () => {
      closeModeMenu();
      $('#passwordForm').elements.username.value = state.user?.login || '';
      $('#passwordModal').classList.remove('hidden');
      $('#passwordForm').elements.current_password.focus();
    });
    $('#passwordModalClose').addEventListener('click', closePasswordModal);
    $('#passwordModal').addEventListener('click', e => { if (e.target.id === 'passwordModal') closePasswordModal(); });
    $('#passwordModal').addEventListener('keydown', e => { if (e.key === 'Escape') closePasswordModal(); });
    bindUsers();
    $('#sheetCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateSheet(true); });
    $('#sheetFormat')?.addEventListener('change', updateSheetFormat);
    bindSheetWorkspace();

    // Блок цены: одни и те же кнопки у всех калькуляторов. Копируется только актуальный расчёт.
    for (const [dom, module] of Object.entries(QUOTE_MODULES)) {
      const copyClient = () => window.CalculatorQuote.copy(module, 'client');
      quoteEl(dom, 'SummaryCopy')?.addEventListener('click', copyClient);
      quoteEl(dom, 'MobileCopy')?.addEventListener('click', copyClient);
      quoteEl(dom, 'SummaryPurchase')?.addEventListener('click', () => window.CalculatorQuote.copy(module, 'supplier'));
      quoteEl(dom, 'SummaryRetry')?.addEventListener('click', () => {
        if (dom === 'sheet') return state.sheetMeta ? calculateSheet(true) : loadSheetMeta();
        const calc = CALCULATORS[dom];
        return state[`${calc.key}Meta`] ? calc.calculate(true) : openModuleById(dom);
      });
    }
    // Universal autosave-independent automatic pricing: all form changes trigger
    // existing module scheduler. Calculations are performed on the PHP backend.
    const autoSchedulers = {
      notepad: scheduleNotepadRecalc, brochure: scheduleBrochureRecalc,
      calendar: scheduleCalendarRecalc, film: scheduleFilmRecalc,
      banner: scheduleBannerRecalc, other: scheduleOtherRecalc,
      stickers: scheduleStickerRecalc, laser: scheduleLaserRecalc,
    };
    Object.entries(autoSchedulers).forEach(([id, schedule]) => {
      const form = document.getElementById(id + 'CalculatorForm');
      if (!form) return;
      form.addEventListener('input', event => {
        if (event.target.matches('input[type="number"],input[type="text"],input[type="range"]')) schedule();
      });
      form.addEventListener('change', () => {
        // Leaving a numeric input can emit change after its input event was already priced.
        if (!window.CalculatorQuote.current(id)) schedule();
      });
    });
    $('#notepadCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateNotepad(true); });
    $('#notepadFormat')?.addEventListener('change', updateNotepadFormat);
    $('#notepadPages')?.addEventListener('change', () => { normalizeNotepadPages(); updateNotepadSheetInfo(); scheduleNotepadRecalc(); });
    ['#notepadWidth','#notepadHeight'].forEach(sel => $(sel)?.addEventListener('change', () => { normalizeNotepadPages(); updateNotepadSheetInfo(); scheduleNotepadRecalc(); }));
    $('#brochureTotalPages')?.addEventListener('change', () => { updateBrochurePagesRules(); updateBrochureLayoutInfo(); scheduleBrochureRecalc(); });
    ['#notepadQuantity','#notepadPages','#notepadWidth','#notepadHeight'].forEach(sel => $(sel)?.addEventListener('input', scheduleNotepadRecalc));
    ['#notepadOrientation','#notepadBinding','#notepadCoverPaper','#notepadCoverPrint','#notepadCoverLamination','#notepadBlockPaper','#notepadBlockPrint'].forEach(sel => $(sel)?.addEventListener('change', scheduleNotepadRecalc));
    $('#brochureCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateBrochure(true); });
    $('#brochureFormat')?.addEventListener('change', updateBrochureFormat);
    $('#brochureHasCover')?.addEventListener('change', updateBrochureCover);
    $('#brochureBinding')?.addEventListener('change', () => { updateBrochureAssemblyVisibility(); scheduleBrochureRecalc(); });
    $('#brochureAssemblyEnabled')?.addEventListener('change', scheduleBrochureRecalc);
    ['#brochureQuantity','#brochureTotalPages','#brochureWidth','#brochureHeight'].forEach(sel => $(sel)?.addEventListener('input', scheduleBrochureRecalc));
    ['#brochureBindingSide','#brochureBlockPaper','#brochureBlockPrint','#brochureBlockLamination','#brochureCoverPaper','#brochureCoverPrint','#brochureCoverLamination'].forEach(sel => $(sel)?.addEventListener('change', scheduleBrochureRecalc));
    $('#calendarCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateCalendar(true); });
    $('#calendarProductType')?.addEventListener('change', updateCalendarProductSections);
    $('#calendarQuantity')?.addEventListener('input', scheduleCalendarRecalc);
    $('#calendarQuarterlyBlockType')?.addEventListener('change', updateCalendarQuarterlyBlock);
    $('#calendarMini3BlockType')?.addEventListener('change', updateCalendarMini3Block);
    $('#calendarMini3BackingMode')?.addEventListener('change', updateCalendarMini3Backing);
    $('#calendarFlipHasCover')?.addEventListener('change', updateCalendarFlipCover);
    $('#calendarAssemblyEnabled')?.addEventListener('change', scheduleCalendarRecalc);
    $('#filmCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateFilm(true); });
    $('#filmUrgent')?.addEventListener('change', scheduleFilmRecalc);
    $('#filmSupplier')?.addEventListener('change', () => { updateFilmContext(); scheduleFilmRecalc(); });
    $('#filmMaterial')?.addEventListener('change', () => { populateFilmQualities(); populateFilmLaminations(); updateFilmLakVisibility(); scheduleFilmRecalc(); });
    $('#filmQuality')?.addEventListener('change', () => { updateFilmLakVisibility(); scheduleFilmRecalc(); });
    ['#filmWidth','#filmHeight','#filmQuantity'].forEach(sel => $(sel)?.addEventListener('input', scheduleFilmRecalc));
    ['#filmRezka','#filmLamination','#filmLakFolga'].forEach(sel => $(sel)?.addEventListener('change', scheduleFilmRecalc));
    $('#bannerCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateBanner(true); });
    $('#bannerSupplierMode')?.addEventListener('change', () => { updateBannerContext(); scheduleBannerRecalc(); });
    $('#bannerSupplier')?.addEventListener('change', () => { updateBannerContext(); scheduleBannerRecalc(); });
    $('#bannerMaterial')?.addEventListener('change', () => { populateBannerQualities(); scheduleBannerRecalc(); });
    $('#bannerQuality')?.addEventListener('change', scheduleBannerRecalc);
    ['#bannerWidth','#bannerHeight','#bannerQuantity','#bannerLuversStep','#bannerLuversManual'].forEach(sel => $(sel)?.addEventListener('input', scheduleBannerRecalc));
    ['#bannerRezka','#bannerSkleyka'].forEach(sel => $(sel)?.addEventListener('change', scheduleBannerRecalc));
    $$('.banner-prokleyka-side').forEach(el => el.addEventListener('change', scheduleBannerRecalc));
    $('#bannerLuvers')?.addEventListener('change', () => { updateBannerLuversVisibility(); scheduleBannerRecalc(); });
    $('#bannerLuversMode')?.addEventListener('change', () => { updateBannerLuversVisibility(); scheduleBannerRecalc(); });
    $('#bannerProkleykaPerimeter')?.addEventListener('click', () => { const rows=$$('.banner-prokleyka-side'); const all=rows.length&&rows.every(x=>x.checked); rows.forEach(x=>x.checked=!all); scheduleBannerRecalc(); });
    $('#otherCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateOther(true); });
    $('#otherSupplierMode')?.addEventListener('change', () => { updateOtherContext(); scheduleOtherRecalc(); });
    $('#otherSupplier')?.addEventListener('change', () => { updateOtherContext(); scheduleOtherRecalc(); });
    $('#otherMaterial')?.addEventListener('change', () => { populateOtherQualities(); scheduleOtherRecalc(); });
    $('#otherQuality')?.addEventListener('change', scheduleOtherRecalc);
    ['#otherWidth','#otherHeight','#otherQuantity'].forEach(sel => $(sel)?.addEventListener('input', scheduleOtherRecalc));
    $('#otherRezka')?.addEventListener('change', scheduleOtherRecalc);
    $('#stickersCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateStickers(true); });
    $('#stickersMaterial')?.addEventListener('change', () => { populateStickerQualities(); updateStickerExtraVisibility(); scheduleStickerRecalc(); });
    $('#stickersQuality')?.addEventListener('change', () => { updateStickerExtraVisibility(); scheduleStickerRecalc(); });
    $('#stickersMode')?.addEventListener('change', scheduleStickerRecalc);
    ['#stickersArea','#stickersRequiredQuantity','#stickersWidth','#stickersHeight'].forEach(sel => $(sel)?.addEventListener('input', scheduleStickerRecalc));
    ['#stickersExtraLamination','#stickersLakFolga'].forEach(sel => $(sel)?.addEventListener('change', scheduleStickerRecalc));
    $('#laserCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateLaser(true); });
    ['#laserMaterial','#laserRegime','#laserFill'].forEach(sel => $(sel)?.addEventListener('change', scheduleLaserRecalc));
    ['#laserWidth','#laserHeight','#laserQuantity'].forEach(sel => $(sel)?.addEventListener('input', scheduleLaserRecalc));
    $('#laserFrame')?.addEventListener('change', scheduleLaserRecalc);
    [
      '#calendarQuarterlyHeaderPaper','#calendarQuarterlyHeaderPrint','#calendarQuarterlyHeaderLamination','#calendarQuarterlyBlockStock','#calendarQuarterlyBlockPricingMode','#calendarQuarterlyBlockPaper','#calendarQuarterlyBlockBackground','#calendarQuarterlyHanger',
      '#calendarMini3HeaderPaper','#calendarMini3HeaderPrint','#calendarMini3HeaderLamination','#calendarMini3BackingPaper','#calendarMini3BackingPrint','#calendarMini3BackingLamination','#calendarMini3BlockStock','#calendarMini3BlockPricingMode','#calendarMini3BlockPaper','#calendarMini3Cursor',
      '#calendarFlipBlockPaper','#calendarFlipCoverPaper','#calendarFlipCoverLamination'
    ].forEach(sel => {
      const el = $(sel); if (!el) return;
      el.addEventListener(el.matches('input[type=number]') ? 'input' : 'change', scheduleCalendarRecalc);
    });

    $('#configEditorVersion').addEventListener('change', async () => {
      state.configEditorData = null;
      state.configEditorOriginal = null;
      state.configEditorScope = '';
      $('#configEditor').value=''; $('#configScope').innerHTML=''; $('#configSearch').value='';
      $('#configStructuredEditor').innerHTML='<div class="result-empty"><strong>Загрузка конфигурации…</strong></div>';
      await loadConfigDocument(true);
      await loadConfigDiff();
    });
    $('#configScope').addEventListener('change', async () => { state.configEditorData=null; state.configEditorOriginal=null; $('#configSearch').value=''; await loadConfigDocument(); });
    $('#configSearch').addEventListener('input', configApplySearch);
    $('#loadConfigBtn').addEventListener('click', () => loadConfigDocument());
    $('#reloadConflict').addEventListener('click', () => {
      if (confirm('Загрузить сохранённый раздел и заменить правки этой вкладки?')) loadVersions();
    });
    $('#saveConfigBtn').addEventListener('click', saveConfigDocument);
    $('#discardConfigBtn')?.addEventListener('click', discardConfigChanges);
    $('#refreshConfigDiffBtn').addEventListener('click', async () => { $('#configDiffCard')?.classList.remove('hidden'); await loadConfigDiff(); $('#configDiffCard')?.scrollIntoView({behavior:'smooth',block:'start'}); });
    $('#closeConfigDiffBtn')?.addEventListener('click', () => $('#configDiffCard')?.classList.add('hidden'));
    $('#publishConfigBtn')?.addEventListener('click', () => { const draft=state.versions?.draft; if (draft) publishDraft(Number(draft.id)); else flash('Сначала создайте черновик.', 'error'); });
    $$('[data-config-scope]').forEach(btn => btn.addEventListener('click', async () => {
      const scope = btn.dataset.configScope || 'digital';
      if (scope === state.configEditorScope) return;
      const select = $('#configScope');
      if (select?.options.length && ![...select.options].some(o => o.value === scope)) {
        flash(`Раздела «${configScopeLabel(scope)}» нет в этой версии прайса. Установите обновление: миграция добавит его автоматически.`, 'error');
        return;
      }
      if (configDirty() && !confirm('Перейти в другой раздел и сбросить несохранённые изменения?')) return;
      $$('[data-config-scope]').forEach(x => x.classList.toggle('active', x === btn));
      if (select) select.value = scope;
      state.configUiSection = CONFIG_UI_SECTIONS[scope]?.[0]?.[0] || '';
      state.configEditorData=null; state.configEditorOriginal=null; $('#configSearch').value='';
      await loadConfigDocument();
    }));
    $('#configEditor')?.addEventListener('change', () => {
      if (!state.configEditorEditable) return;
      try { state.configEditorData = JSON.parse($('#configEditor').value); renderStructuredConfig(); configMarkDirty(); }
      catch (e) { flash('Некорректный JSON: ' + e.message, 'error'); }
    });
    $('#createBackupBtn').addEventListener('click', createBackup);
    for (const input of $$('.admin-file input[type=file]')) input.addEventListener('change', () => {
      const name = input.closest('.admin-file')?.querySelector('.admin-file-name');
      if (!name) return;
      const file = input.files?.[0];
      name.textContent = file ? `${file.name} (${prettyBytes(file.size)})` : name.dataset.empty || '';
      name.classList.toggle('has-file', !!file);
    });
    $('#runSystemCheckBtn')?.addEventListener('click', () => { systemTab('checks'); loadSystemDiagnostics(true); });
    $('#backupRestoreUploadForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const file = $('#backupRestoreArchive')?.files?.[0];
      if (!file) return;
      if (!confirm(`Восстановить проект из архива ${file.name}? Файлы приложения и база данных будут заменены содержимым архива. Перед этим система сохранит копию текущего состояния.`)) return;
      const fd = new FormData(); fd.append('backup', file);
      const submit = e.currentTarget.querySelector('button[type=submit]');
      if (submit) { submit.disabled = true; submit.textContent = 'Восстановление…'; }
      try {
        const d = await api('backup.restore_upload', { method:'POST', body:fd });
        alert(`Восстановление завершено из ${d.restored?.file_name || file.name}. Страница будет перезагружена.`);
        location.reload();
      } catch (err) {
        flash(err.message, 'error');
        if (submit) { submit.disabled = false; submit.textContent = 'Восстановить'; }
      }
    });
    bindGitHubUpdates();
    $('#updateForm').addEventListener('submit', async e => {
      e.preventDefault();
      const file = $('#updatePackage').files[0]; if (!file) return;
      if (!confirm(`Установить пакет ${file.name}? Перед установкой система создаст резервную копию.`)) return;
      const fd = new FormData(); fd.append('package', file);
      try { const d = await api('update.apply', { method:'POST', body:fd }); flash(`Обновление до ${d.update.version} установлено.`); setTimeout(() => location.reload(), 900); }
      catch (err) { flash(err.message, 'error'); }
    });
    $('#brandingTheme')?.addEventListener('change', e => {
      document.documentElement.dataset.theme = e.currentTarget.value || 'light';
      window.CalculatorV2Theme?.apply();
    });
    $('#brandingAccent')?.addEventListener('change', e => {
      document.documentElement.dataset.accent = e.currentTarget.value || 'blue';
      window.CalculatorV2Theme?.apply();
    });

    $('#historyClearBtn')?.addEventListener('click', clearHistory);
    $('#clearHistoryBtn')?.addEventListener('click', clearHistory);
    $('#pruneBackupsBtn')?.addEventListener('click', pruneBackups);
    $('#retentionForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const body = { history_days:Math.floor(Number($('#retentionHistoryDays').value) || 0), backup_days:Math.floor(Number($('#retentionBackupDays').value) || 0) };
      try {
        await api('system.save_retention', { method:'POST', body });
        flash(body.history_days || body.backup_days ? 'Сроки автоудаления сохранены.' : 'Автоудаление отключено.');
        await loadRetention();
      } catch (err) { flash(err.message, 'error'); }
    });
    $('#brandingForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.currentTarget).entries());
      try {
        await api('system.save_branding', { method:'POST', body });
        flash('Оформление сохранено. Страница будет обновлена.');
        window.setTimeout(()=>location.reload(), 650);
      } catch (err) { flash(err.message, 'error'); }
    });
    $('#faviconInput')?.addEventListener('change', async e => {
      const file=e.currentTarget.files?.[0]; if(!file) return;
      const fd=new FormData(); fd.append('favicon',file);
      try { await api('system.upload_favicon',{method:'POST',body:fd}); flash('Favicon обновлён.'); window.setTimeout(()=>location.reload(),650); }
      catch(err){ flash(err.message,'error'); }
      finally { e.currentTarget.value=''; }
    });
    $('#removeFaviconBtn')?.addEventListener('click', async () => {
      try { await api('system.remove_favicon',{method:'POST',body:{}}); flash('Favicon удалён.'); window.setTimeout(()=>location.reload(),650); }
      catch(err){ flash(err.message,'error'); }
    });
    $('#printSettingsForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.currentTarget).entries());
      try { renderPrintSettings((await api('system.save_print_settings', { method:'POST', body })).print); flash('Печатная форма сохранена.'); }
      catch (err) { flash(err.message, 'error'); }
    });
    $('#printLogoInput')?.addEventListener('change', async e => {
      const input = e.currentTarget, file = input.files?.[0]; if (!file) return;
      const fd = new FormData(); fd.append('logo', file);
      try { renderPrintSettings((await api('system.upload_print_logo', { method:'POST', body:fd })).print); flash('Логотип загружен.'); }
      catch (err) { flash(err.message, 'error'); }
      finally { input.value = ''; }
    });
    $('#removePrintLogoBtn')?.addEventListener('click', async () => {
      try { renderPrintSettings((await api('system.remove_print_logo', { method:'POST', body:{} })).print); flash('Логотип удалён.'); }
      catch (err) { flash(err.message, 'error'); }
    });
    $('#passwordForm').addEventListener('submit', async e => {
      e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget).entries());
      delete body.username;
      try { await api('account.change_password', { method:'POST', body }); closePasswordModal(); flash('Пароль изменён.'); }
      catch (err) { flash(err.message, 'error'); }
    });
  }


  document.addEventListener('DOMContentLoaded', async () => {
    bind();
    try { await refreshStatus(); proposalRestore(); renderProposal(); if (new URLSearchParams(location.search).get('installed') === '1') flash('Установка завершена. Импортирована первая версия конфигурации.'); }
    catch (e) { flash(e.message, 'error'); }
  });
})();
