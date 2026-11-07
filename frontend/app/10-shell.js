  function applyAccess() {
    $$('.admin-only').forEach(el => el.classList.toggle('hidden', !state.admin));
    // Плашка режима: гость — «Менеджер · Войти» (открывает вход), после входа — меню режима.
    const btn = $('#accessButton');
    // С 2.30.0 вход всегда личный: плашка показывает имя и открывает меню пользователя.
    btn.dataset.mode = state.admin ? 'admin' : 'manager';
    const userName = state.user?.name || 'Сотрудник';
    $('#accessButtonLabel').textContent = state.adminAuthenticated && !state.admin ? `${userName} · менеджер` : userName;
    $('#accessButtonAction').hidden = true;
    $('#accessButtonChevron').hidden = false;
    $('#modeMenuUser').textContent = state.user ? `${state.user.name} (${state.user.login})` : '';
    $('#modeMenuAdmin').hidden = !state.adminAuthenticated;
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-label', `${userName}${state.adminAuthenticated ? `, режим: ${state.admin ? 'администратор' : 'менеджер'}` : ''}. Открыть меню`);
    $('#switchToManager')?.setAttribute('aria-checked', String(!state.admin));
    $('#switchToAdmin')?.setAttribute('aria-checked', String(state.admin));
    if (!state.admin && ['config','versions','backups','updates','system'].includes(state.currentView)) showView('home');
    if (state.admin) checkGitHubUpdates(false, true);
    else {
      state.githubUpdates = null;
      state.githubCheckedAt = 0;
      $('#updateAvailableBadge')?.setAttribute('hidden', '');
      $('#topbarUpdateNotice')?.setAttribute('hidden', '');
      $('#githubReleaseInfo')?.replaceChildren();
    }
    clearSheetAccess();
    // При смене режима цифры администратора не должны оставаться на экране ни на миг.
    for (const dom of Object.keys(QUOTE_MODULES)) {
      if (dom === 'sheet') continue; // листовую продукцию сбрасывает clearSheetAccess
      if (!state.admin) {
        const panel = quoteEl(dom, 'AdminPanel');
        if (panel) { panel.hidden = true; panel.replaceChildren(); }
        quoteEl(dom, 'Result')?.replaceChildren();
      }
      syncQuote(dom);
    }
    if (!state.admin) state.notepadAutoRequestId = (state.notepadAutoRequestId || 0) + 1;
    if (state.currentView === 'sheet' && state.sheetMeta) scheduleSheetRecalc();
    if (state.currentView === 'notepad' && state.notepadHasCalculated && state.notepadLastParams) {
      window.clearTimeout(state.notepadRecalcTimer);
      state.notepadRecalcTimer = window.setTimeout(() => calculateNotepad(false), 30);
    }
    const brochureAssembly = $('#brochureAssemblyEnabled');
    if (!state.admin && brochureAssembly) brochureAssembly.checked = true;
    $('#brochureAssemblyManagerNote')?.classList.toggle('hidden', state.admin);
    if (state.brochureMeta) updateBrochureAssemblyVisibility();
    if (state.currentView === 'brochure' && state.brochureHasCalculated && state.brochureLastParams) {
      window.clearTimeout(state.brochureRecalcTimer);
      state.brochureRecalcTimer = window.setTimeout(() => calculateBrochure(false), 30);
    }
    const calendarAssembly = $('#calendarAssemblyEnabled');
    if (!state.admin && calendarAssembly) calendarAssembly.checked = true;
    $('#calendarAssemblyManagerNote')?.classList.toggle('hidden', state.admin);
    if (state.currentView === 'calendar' && state.calendarHasCalculated && state.calendarLastParams) {
      window.clearTimeout(state.calendarRecalcTimer);
      state.calendarRecalcTimer = window.setTimeout(() => calculateCalendar(false), 30);
    }
    if (state.currentView === 'film') {
      state.filmMeta = null;
      loadFilmMeta(true);
    }
    if (state.currentView === 'banner') {
      state.bannerMeta = null;
      loadBannerMeta(true);
    }
    if (state.currentView === 'other') {
      state.otherMeta = null;
      loadOtherMeta(true);
    }
    if (state.currentView === 'stickers') {
      state.stickerMeta = null;
      loadStickerMeta(true);
    }
    if (state.currentView === 'laser') {
      state.laserMeta = null;
      loadLaserMeta(true);
    }
    renderHomeDashboard();
    renderProposal();
  }

  // Recent navigation only. No prices, parameters or client details are persisted.
  const HOME_RECENT_KEY = 'calculator-v2-recent-modules';
  const HOME_MODULES = ['sheet','notepad','brochure','calendar','film','banner','other','stickers','laser'];
  const HOME_DESCRIPTIONS = {
    sheet:'Листовки, визитки и листовая печать', notepad:'Обложки, блоки и пружины',
    brochure:'Многостраничная полиграфия', calendar:'Настенные и квартальные календари',
    film:'Печать на плёнке', banner:'Баннерная продукция',
    other:'Другие широкоформатные изделия', stickers:'Наклейки и стикеры',
    laser:'Таблички, бейджи и шильды'
  };
  function homeCatalog() {
    const groups = state.modules?.groups || [];
    const supported = new Set(HOME_MODULES);
    return groups.flatMap(group => (group.modules || [])
      .filter(m => supported.has(m.id))
      .map(m => ({id:m.id,title:m.title,group:group.title})));
  }
  function homeRecentRead() {
    try {
      const value = JSON.parse(window.localStorage.getItem(HOME_RECENT_KEY) || '[]');
      return Array.isArray(value) ? value.filter(id => typeof id === 'string').slice(0,4) : [];
    } catch (_) { return []; }
  }
  function homeRecentSave(id) {
    if (!HOME_MODULES.includes(id)) return;
    try { window.localStorage.setItem(HOME_RECENT_KEY,JSON.stringify([id,...homeRecentRead().filter(x=>x!==id)].slice(0,4))); } catch (_) { /* Private browsing or storage blocked. */ }
  }
  function priceDateLabel(raw) {
    const match = typeof raw === 'string' ? raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T]|$)/) : null;
    return match ? `Прайс от ${match[3]}.${match[2]}.${match[1]}` : 'Дата прайса не указана';
  }

  function renderHomeDashboard() {
    const cards = $('#homeModuleCards');
    if (!cards) return;
    const catalog = homeCatalog();
    $('#homeModuleCount').textContent = String(catalog.length);
    const publishedAt = state.system?.config_published_at;
    const publishedDate = typeof publishedAt === 'string' ? publishedAt.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T]|$)/) : null;
    $('#homePriceDate').textContent = publishedDate ? `${publishedDate[3]}.${publishedDate[2]}.${publishedDate[1]}` : 'Не указана';
    $('#homeAccessMode').textContent = state.admin ? 'Администратор' : 'Менеджер';
    $('#homeAdminActions')?.classList.toggle('hidden', !state.admin);
    cards.innerHTML = catalog.map(m => `<button type="button" class="home-module" data-home-module="${escapeHtml(m.id)}">
      <span class="home-module-top"><span class="home-module-icon">${icon(m.id, 20)}</span><span class="home-module-arrow">${icon('arrowUpRight')}</span></span>
      <strong>${escapeHtml(m.title)}</strong><small>${escapeHtml(HOME_DESCRIPTIONS[m.id] || m.group)}</small></button>`).join('');
    const recent = homeRecentRead().map(id => catalog.find(m => m.id === id)).filter(Boolean);
    $('#homeRecentModules').innerHTML = recent.length ? recent.map(m => `<button type="button" class="home-recent-item" data-home-module="${escapeHtml(m.id)}">${icon(m.id)}<strong>${escapeHtml(m.title)}</strong>${icon('arrowUpRight', 16)}</button>`).join('')
      : '<p class="home-empty">Здесь появятся недавно открытые калькуляторы. История самих расчётов пока не сохраняется.</p>';
  }

  function openModuleById(id) {
    homeRecentSave(id);
    renderHomeDashboard();
    if (id === 'sheet') return openSheetCalculator();
    if (id === 'notepad') return openNotepadCalculator();
    if (id === 'brochure') return openBrochureCalculator();
    if (id === 'calendar') return openCalendarCalculator();
    if (id === 'film') return openFilmCalculator();
    if (id === 'banner') return openBannerCalculator();
    if (id === 'other') return openOtherCalculator();
    if (id === 'stickers') return openStickerCalculator();
    if (id === 'laser') return openLaserCalculator();
  }

  function renderModules(catalog) {
    const root = $('#sidebarModules');
    if (!root) return;
    const groups = catalog?.groups || [];
    const supported = new Set(['sheet','notepad','brochure','calendar','film','banner','other','stickers','laser']);
    root.innerHTML = groups.map(group => {
      const modules = (group.modules || []).filter(m => supported.has(m.id));
      if (!modules.length) return '';
      return `<div class="sidebar-module-group">
        <div class="sidebar-module-group-title">${escapeHtml(group.title)}</div>
        <div class="sidebar-module-list">${modules.map(m => `
          <button class="sidebar-module-item" data-open-module="${escapeHtml(m.id)}" type="button">
            ${icon(m.id)}<span class="sidebar-module-name">${escapeHtml(m.title)}</span>
          </button>`).join('')}</div>
      </div>`;
    }).join('');
    $$('[data-open-module]', root).forEach(b => b.addEventListener('click', () => openModuleById(b.dataset.openModule)));
    updateSidebarActiveModule();
  }

  function updateSidebarActiveModule() {
    const map = { sheet:'sheet', notepad:'notepad', brochure:'brochure', calendar:'calendar', film:'film', banner:'banner', other:'other', stickers:'stickers', laser:'laser' };
    const active = map[state.currentView] || '';
    $$('.sidebar-module-item').forEach(b => b.classList.toggle('active', b.dataset.openModule === active));
  }

  function showView(name) {
    if (state.configSaving) return;
    if (name !== state.currentView && configDirty() && !confirm('Покинуть конфигурацию и сбросить несохранённые изменения?')) return;
    state.currentView = name;
    closeSidebar();
    $$('.view').forEach(v => v.classList.add('hidden'));
    $(`#view-${name}`)?.classList.remove('hidden');
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    updateSidebarActiveModule();
    if (name === 'home') renderHomeDashboard();
    if (name === 'history') loadHistory(state.historyStale ? 1 : (state.historyPage || 1));
    if (state.admin) {
      if (name === 'config' || name === 'versions') loadVersions();
      if (name === 'backups') loadBackups();
      if (name === 'updates') checkGitHubUpdates();
      if (name === 'system') loadSystem();
    }
  }


  // Меню режима у плашки в шапке.
  function openModeMenu() {
    const menu = $('#modeMenu');
    menu.hidden = false;
    $('#accessButton').setAttribute('aria-expanded', 'true');
    (menu.querySelector('#modeMenuAdmin:not([hidden]) [aria-checked="true"]') || $('#changePasswordButton'))?.focus();
  }
  function closeModeMenu(returnFocus = false) {
    const menu = $('#modeMenu');
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    $('#accessButton')?.setAttribute('aria-expanded', 'false');
    if (returnFocus) $('#accessButton')?.focus();
  }

  // Боковое меню на планшете и телефоне выезжает слева.
  function openSidebar() {
    $('#appSidebar').classList.add('is-open');
    const backdrop = $('#sidebarBackdrop'); backdrop.hidden = false; backdrop.classList.add('is-open');
    $('#navToggle').setAttribute('aria-expanded', 'true');
    $('#navToggle').setAttribute('aria-label', 'Закрыть меню');
    ($('#appSidebar .nav-item.active, #appSidebar .sidebar-module-item.active') || $('#appSidebar .nav-item'))?.focus();
  }
  function closeSidebar(returnFocus = false) {
    const sidebar = $('#appSidebar');
    if (!sidebar?.classList.contains('is-open')) return;
    sidebar.classList.remove('is-open');
    const backdrop = $('#sidebarBackdrop'); backdrop.hidden = true; backdrop.classList.remove('is-open');
    $('#navToggle').setAttribute('aria-expanded', 'false');
    $('#navToggle').setAttribute('aria-label', 'Открыть меню');
    if (returnFocus) $('#navToggle').focus();
  }

  // Дата прайса показана в шапке и в мобильном меню.
  function setPriceBadge(text) {
    for (const el of $$('[data-price-badge]')) el.textContent = text;
  }
