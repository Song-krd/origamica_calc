  async function loadBackups() {
    try {
      const data = await api('backup.list');
      const root = $('#backupsTable');
      const typeLabel = { manual:'Вручную', safety_backup:'Перед восстановлением', pre_update:'Перед обновлением', update:'Перед обновлением', uploaded:'Загружена из файла' };
      root.innerHTML = data.backups.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Создана</th><th>Причина</th><th>Состав</th><th class="is-wide">Версия приложения и прайса</th><th class="is-num">Размер</th><th class="is-actions"><span class="config-visually-hidden">Действия</span></th></tr></thead><tbody>
      ${data.backups.map(b => `<tr><td class="is-num">${escapeHtml(adminDateTime(b.created_at))}</td><td>${escapeHtml(typeLabel[b.backup_type] || b.backup_type)}</td><td>${b.backup_scope === 'full' ? 'Файлы и база' : 'Только база'}</td><td class="is-wide">${escapeHtml(b.app_version)}, редакция прайса № ${escapeHtml(b.config_version ?? '—')}${b.schema_version ? `, схема ${escapeHtml(b.schema_version)}` : ''}</td><td class="is-num">${prettyBytes(b.size_bytes)}</td><td class="is-actions"><div class="admin-row-actions"><a class="btn small secondary" href="api.php?action=backup.download&id=${b.id}">Скачать</a><button class="btn small secondary is-danger-text" data-restore="${b.id}">Восстановить</button><button class="btn small secondary is-danger-text" data-delete-backup="${b.id}">Удалить</button></div></td></tr>`).join('')}
      </tbody></table></div>` : '<div class="admin-empty"><strong>Резервных копий пока нет</strong><span>Создайте первую копию перед тем, как менять цены или обновлять систему.</span></div>';
      $$('[data-restore]', root).forEach(b => b.addEventListener('click', () => restoreBackup(Number(b.dataset.restore))));
      $$('[data-delete-backup]', root).forEach(b => b.addEventListener('click', () => deleteBackup(Number(b.dataset.deleteBackup))));
    } catch (e) { flash(e.message, 'error'); }
  }
  async function createBackup() {
    try { const d = await api('backup.create', { method:'POST', body:{} }); flash(`Резервная копия создана: ${d.backup.file_name}`); await loadBackups(); }
    catch (e) { flash(e.message, 'error'); }
  }
  async function deleteBackup(id) {
    if (!confirm('Удалить эту резервную копию? Файл будет удалён с сервера, вернуть его нельзя.')) return;
    try { await api('backup.delete', { method:'POST', body:{ id } }); flash('Резервная копия удалена.'); await loadBackups(); }
    catch (e) { flash(e.message, 'error'); }
  }
  async function pruneBackups() {
    const raw = prompt('Удалить резервные копии старше скольких дней? Три самые новые копии останутся в любом случае.', '30');
    if (raw === null) return;
    const days = Math.floor(Number(raw));
    if (!Number.isFinite(days) || days < 1) { flash('Укажите число дней, не меньше 1.', 'error'); return; }
    if (!confirm(`Удалить все резервные копии старше ${days} дн.? Это нельзя отменить.`)) return;
    try {
      const d = await api('backup.prune', { method:'POST', body:{ older_than_days:days } });
      flash(d.deleted ? `Удалено резервных копий: ${d.deleted}.` : 'Старых резервных копий нет.');
      await loadBackups(); await loadSystemDiagnostics(false);
    } catch (e) { flash(e.message, 'error'); }
  }
  async function clearHistory() {
    if (!confirm('Очистить всю историю расчётов и предложений? Это нельзя отменить.')) return;
    try {
      const d = await api('history.clear', { method:'POST', body:{ older_than_days:0 } });
      flash(d.deleted ? `История очищена, удалено записей: ${d.deleted}.` : 'История уже пуста.');
      state.historyStale = true;
      if (state.currentView === 'history') await loadHistory(1);
    } catch (e) { flash(e.message, 'error'); }
  }
  async function loadRetention() {
    try {
      const d = await api('system.retention');
      if ($('#retentionHistoryDays')) $('#retentionHistoryDays').value = d.retention.history_days;
      if ($('#retentionBackupDays')) $('#retentionBackupDays').value = d.retention.backup_days;
    } catch (e) { flash(e.message, 'error'); }
  }
  async function restoreBackup(id) {
    if (!confirm('Восстановить эту резервную копию? Файлы приложения и база данных вернутся к состоянию на момент копии. Перед этим система сохранит копию текущего состояния.')) return;
    try { await api('backup.restore', { method:'POST', body:{ id } }); flash('Резервная копия восстановлена.'); await refreshStatus(); await loadBackups(); }
    catch (e) { flash(e.message, 'error'); }
  }


  function systemDetailRow(label, value, extra = '') {
    return `<div class="system-detail-row"><dt>${escapeHtml(label)}</dt><dd><span>${escapeHtml(value ?? '—')}</span>${extra ? `<small>${escapeHtml(extra)}</small>` : ''}</dd></div>`;
  }

  function adminDateTime(value) {
    const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    return m ? `${m[3]}.${m[2]}.${m[1]}, ${m[4]}:${m[5]}` : String(value || '—');
  }

  const AUDIT_LABELS = {
    login:'Вход', logout:'Выход', login_failed:'Неверный логин или пароль', password_changed:'Сменён свой пароль', user_created:'Добавлен пользователь', user_updated:'Изменён пользователь', backup_offsite_ok:'Копия выгружена на WebDAV', backup_offsite_failed:'Ошибка выгрузки копии на WebDAV',
    admin_login:'Вход администратора', admin_login_failed:'Неверный пароль администратора', admin_login_remembered:'Вход администратора по сохранённой сессии', admin_logout:'Выход администратора',
    admin_password_changed:'Сменён пароль администратора', backup_archive_uploaded:'Загружен архив резервной копии', backup_created:'Создана резервная копия', backup_deleted:'Удалена резервная копия', history_cleared:'Очищена история расчётов', retention_settings_changed:'Изменены сроки автоудаления', retention_cleanup:'Автоматическая очистка старых данных', backup_restored:'Восстановлена резервная копия',
    backup_uploaded_restored:'Восстановлено из загруженного архива', branding_changed:'Изменено оформление', config_document_saved:'Сохранены настройки прайса', config_draft_created:'Создан черновик прайса',
    config_draft_discarded:'Удалён черновик прайса', config_imported:'Импортирована конфигурация', config_published:'Опубликована редакция прайса', config_rollback:'Возврат к прежней редакции прайса',
    favicon_changed:'Загружен значок сайта', favicon_removed:'Удалён значок сайта', print_settings_changed:'Изменена печатная форма предложения', print_logo_changed:'Загружен логотип печатной формы', print_logo_removed:'Удалён логотип печатной формы', mode_switched:'Переключён режим', site_access_login:'Вход сотрудника по паролю доступа',
    site_access_login_failed:'Неверный пароль доступа', site_access_settings_changed:'Изменены настройки доступа', update_applied:'Установлено обновление', login_blocked:'Попытка входа во время блокировки', login_locked:'Вход временно закрыт после неверных паролей', calculation_saved:'Расчёт сохранён в истории'
  };
  const AUDIT_ACTORS = { admin:'Администратор', manager:'Менеджер', system:'Система' };
  const auditActor = e => e.user_name ? `${e.user_name}` : (AUDIT_ACTORS[e.actor] || e.actor);

  function systemCheckLabel(status) {
    return status === 'ok' ? 'В порядке' : (status === 'warn' ? 'Внимание' : 'Ошибка');
  }

  // Служебные файлы не должны отдаваться по HTTP: на Apache их закрывает .htaccess, на nginx нужны свои правила.
  async function probeExposedPaths() {
    const paths = ['storage/.htaccess', 'app/.htaccess', 'tests/.htaccess', 'database/seeds/system.json', 'docs/README.md'];
    const exposed = [];
    await Promise.all(paths.map(async path => {
      try {
        const res = await fetch(path, { cache: 'no-store', credentials: 'omit' });
        if (res.ok) exposed.push(path);
      } catch (e) { /* сеть недоступна — не считаем файл открытым */ }
    }));
    return exposed.length ? [{ level: 'error', text: `Служебные файлы доступны по HTTP: ${exposed.join(', ')}. Закройте каталоги storage, app, database, tests, docs в настройках веб-сервера.` }] : [];
  }

  async function loadSystemDiagnostics(showFlash = false) {
    const button = $('#runSystemCheckBtn');
    if (button) { button.disabled = true; button.textContent = 'Проверка…'; }
    try {
      const data = await api('system.diagnostics');
      const d = data.diagnostics || {};
      const o = d.overview || {};
      const env = d.environment || {};
      const db = d.database || {};
      const storage = d.storage || {};
      const sec = d.security || {};
      const lastBackup = o.last_backup || null;
      const lastRelease = o.last_release || null;

      if ($('#systemVersionDetails')) $('#systemVersionDetails').innerHTML = [
        systemDetailRow('Приложение', o.app_version || '—'),
        systemDetailRow('Схема БД', String(o.schema_version ?? '—')),
        systemDetailRow('Опубликованные настройки', o.config_active ? `Редакция № ${o.config_active}` : '—'),
        systemDetailRow('Черновик настроек', o.config_draft ? `Редакция № ${o.config_draft}` : 'Нет', o.config_draft_created_at ? `Создан ${adminDateTime(o.config_draft_created_at)}` : ''),
        systemDetailRow('Последний релиз', lastRelease?.version || '—', lastRelease?.installed_at ? `Установлен ${adminDateTime(lastRelease.installed_at)}` : ''),
      ].join('');

      if ($('#systemEnvironmentDetails')) $('#systemEnvironmentDetails').innerHTML = [
        systemDetailRow('PHP', env.php_version || '—'),
        systemDetailRow('SAPI', env.sapi || '—'),
        systemDetailRow('Веб-сервер', env.server_software || '—'),
        systemDetailRow('Часовой пояс', env.timezone || '—'),
        systemDetailRow('memory_limit', env.memory_limit || '—'),
        systemDetailRow('upload_max_filesize', env.upload_max_filesize || '—'),
        systemDetailRow('post_max_size', env.post_max_size || '—'),
        systemDetailRow('max_execution_time', env.max_execution_time || '—'),
      ].join('');

      if ($('#systemDatabaseDetails')) $('#systemDatabaseDetails').innerHTML = [
        systemDetailRow('Состояние', 'Подключено'),
        systemDetailRow('Сервер', db.server_version || db.driver || '—'),
        systemDetailRow('База', db.name || '—'),
        systemDetailRow('Префикс', db.prefix || '—'),
        systemDetailRow('Размер', db.size_bytes == null ? '—' : prettyBytes(db.size_bytes)),
        systemDetailRow('Миграции', String(db.migration_count ?? 0), db.last_migration ? `${db.last_migration.migration} · ${db.last_migration.applied_at}` : ''),
      ].join('');

      const paths = storage.paths || {};
      if ($('#systemStorageDetails')) $('#systemStorageDetails').innerHTML = [
        systemDetailRow('Свободно на диске', storage.disk_free_bytes == null ? '—' : prettyBytes(storage.disk_free_bytes)),
        systemDetailRow('Резервные копии', `${storage.backup_count ?? 0} шт., ${prettyBytes(storage.backup_total_bytes || 0)}`, lastBackup ? `Последняя: ${adminDateTime(lastBackup.created_at)}` : 'Копий пока нет'),
        ...Object.entries(paths).map(([path, meta]) => systemDetailRow(path, `${meta?.writable ? 'Запись доступна' : 'Нет доступа на запись'}, ${prettyBytes(meta?.size_bytes || 0)}`)),
      ].join('');

      if ($('#systemSecurityDetails')) $('#systemSecurityDetails').innerHTML = [
        systemDetailRow('Активных пользователей', sec.active_users ?? '—'),
        systemDetailRow('Сессия администратора', `${sec.admin_session_hours ?? '—'} ч.`),
        systemDetailRow('HTTPS', sec.https ? 'Включён' : 'Не определён'),
        systemDetailRow('Блокировка установщика', sec.install_lock ? 'Включена' : 'Нет — установщик открыт'),
      ].join('');

      const checks = Array.isArray(d.checks) ? d.checks : [];
      if ($('#systemChecks')) $('#systemChecks').innerHTML = checks.map(ch => `<div class="system-check-row is-${escapeHtml(ch.status || 'error')}"><span class="admin-status is-${escapeHtml(ch.status || 'error')}">${systemCheckLabel(ch.status)}</span><div><strong>${escapeHtml(ch.label || '')}</strong>${ch.hint ? `<small>${escapeHtml(ch.hint)}</small>` : ''}</div><span class="system-check-value">${escapeHtml(ch.value || '')}</span></div>`).join('') || '<div class="admin-empty">Нет данных проверки.</div>';
      const errors = checks.filter(x => x.status === 'error').length;
      const warns = checks.filter(x => x.status === 'warn').length;
      const summary = $('#systemCheckSummary');
      if (summary) {
        summary.textContent = errors ? `Ошибок: ${errors}` : (warns ? `Предупреждений: ${warns}` : 'Всё в порядке');
        summary.className = `admin-status ${errors ? 'is-error' : (warns ? 'is-warn' : 'is-ok')}`;
      }

      const recs = Array.isArray(d.recommendations) ? [...d.recommendations] : [];
      recs.push(...await probeExposedPaths());
      if ($('#systemRecommendations')) $('#systemRecommendations').innerHTML = recs.length ? `<section class="admin-card system-attention" aria-labelledby="systemAttentionTitle"><div class="admin-card-head"><h2 id="systemAttentionTitle">Требует внимания</h2></div><ul class="system-attention-list">${recs.map(r => `<li class="is-${escapeHtml(r.level || 'info')}">${escapeHtml(r.text || '')}</li>`).join('')}</ul></section>` : '';
      if (showFlash) flash(errors ? `Проверка завершена: ${errors} ошибок.` : (warns ? `Проверка завершена: ${warns} предупреждений.` : 'Проверка системы завершена: всё в порядке.'), errors ? 'error' : 'success');
    } catch (e) {
      if (showFlash) flash(e.message, 'error');
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Проверить снова'; }
    }
  }

  // ───────── Пользователи ─────────
  const USER_ROLES = { manager:'Менеджер', admin:'Администратор' };

  async function loadUsers() {
    const root = $('#usersList');
    if (!root) return;
    try {
      const { users } = await api('users.list');
      state.users = users;
      root.innerHTML = users.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Имя</th><th>Логин</th><th>Роль</th><th>Последний вход</th><th>Статус</th><th class="is-actions"></th></tr></thead><tbody>${users.map(u => `<tr>
          <td><strong>${escapeHtml(u.name)}</strong></td><td>${escapeHtml(u.login)}</td><td>${escapeHtml(USER_ROLES[u.role] || u.role)}</td>
          <td class="is-num">${u.last_login_at ? escapeHtml(adminDateTime(u.last_login_at)) : '—'}</td>
          <td>${u.is_active ? '<span class="admin-status is-ok">Активен</span>' : '<span class="admin-status is-archived">Отключён</span>'}</td>
          <td class="is-actions"><button class="btn small secondary" type="button" data-user-edit="${u.id}">Изменить</button></td>
        </tr>`).join('')}</tbody></table></div>` : '<div class="admin-empty">Пользователей нет.</div>';
    } catch (e) { root.innerHTML = `<div class="admin-empty">${escapeHtml(e.message)}</div>`; }
  }

  function openUserForm(user = null) {
    const form = $('#userForm');
    form.reset();
    form.elements.id.value = user ? user.id : 0;
    form.elements.login.value = user ? user.login : '';
    form.elements.login.disabled = !!user;
    form.elements.name.value = user ? user.name : '';
    form.elements.role.value = user ? user.role : 'manager';
    form.elements.is_active.checked = user ? !!user.is_active : true;
    form.elements.password.required = !user;
    form.elements.password_confirm.required = !user;
    form.hidden = false;
    (user ? form.elements.name : form.elements.login).focus();
  }

  function bindUsers() {
    $('#userAddButton')?.addEventListener('click', () => openUserForm());
    $('#userFormCancel')?.addEventListener('click', () => { $('#userForm').hidden = true; });
    $('#usersList')?.addEventListener('click', e => {
      const id = Number(e.target.closest('[data-user-edit]')?.dataset.userEdit || 0);
      if (id) openUserForm((state.users || []).find(u => u.id === id) || null);
    });
    $('#userForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.currentTarget;
      const body = Object.fromEntries(new FormData(form).entries());
      body.id = Number(form.elements.id.value) || 0;
      body.is_active = form.elements.is_active.checked;
      try {
        await api('users.save', { method:'POST', body });
        form.hidden = true;
        flash(body.id ? 'Пользователь сохранён.' : 'Пользователь добавлен.');
        await loadUsers();
        if (body.id === state.user?.id) await refreshStatus();
      } catch (err) { flash(err.message, 'error'); }
    });
  }

  async function loadSystem() {
    try {
      const status = await api('status');
      const s = status.system;
      await loadUsers();
      const b = s.branding || {};
      if ($('#brandingTitle')) $('#brandingTitle').value = b.title || '';
      if ($('#brandingSubtitle')) $('#brandingSubtitle').value = b.subtitle || '';
      if ($('#brandingTheme')) $('#brandingTheme').value = b.theme || 'light';
      if ($('#brandingAccent')) $('#brandingAccent').value = b.accent || 'blue';
      document.documentElement.dataset.theme = b.theme || 'light';
      document.documentElement.dataset.accent = b.accent || 'blue';
      window.CalculatorV2Theme?.apply();
      if ($('#faviconPreview')) $('#faviconPreview').innerHTML = b.favicon ? `<img src="${escapeHtml(b.favicon)}" alt="Favicon">` : 'C2';
      await loadPrintSettings();
      await loadSystemDiagnostics(false);
      await loadRetention();
      const audit = await api('audit.list', { query:'limit=50' });
      $('#auditList').innerHTML = audit.events.length ? `<div class="admin-table-wrap"><table class="admin-table audit-table"><thead><tr><th>Когда</th><th>Кто</th><th>Событие</th><th>IP / страна</th><th>Устройство / браузер</th></tr></thead><tbody>${audit.events.map(e => {
        const client = e.client;
        const network = client?.network === 'local' ? 'Локальная / служебная сеть' : 'Страна не определена';
        const country = /^[A-Z]{2}$/.test(client?.country_code || '') ? client.country_code : '';
        let countryName = country;
        if (country && typeof Intl.DisplayNames === 'function') countryName = new Intl.DisplayNames(['ru'], {type:'region'}).of(country);
        const flag = country ? String.fromCodePoint(...[...country].map(c => 127397 + c.charCodeAt(0))) : (client?.network === 'local' ? '🏠' : '🌐');
        const device = client?.device || 'Не записывалось';
        const software = client ? [client.os, client.browser].filter(Boolean).join(' · ') : '';
        return `<tr><td class="is-num">${escapeHtml(adminDateTime(e.created_at))}</td><td>${escapeHtml(auditActor(e))}</td><td>${escapeHtml(AUDIT_LABELS[e.action] || e.action)}</td><td><span title="${escapeHtml(countryName || network)}">${flag}</span> ${escapeHtml(client?.ip || '—')}<small class="audit-client-note">${escapeHtml(client ? (countryName || network) : 'Не записывалось')}</small></td><td class="audit-client-device" title="${escapeHtml(client?.user_agent || '')}">${escapeHtml(device)}${software ? `<small class="audit-client-note">${escapeHtml(software)}</small>` : ''}</td></tr>`;
      }).join('')}</tbody></table></div>` : '<div class="admin-empty">Событий пока нет.</div>';
    } catch (e) { flash(e.message, 'error'); }
  }

  // Печатная форма предложения: реквизиты, примечание и логотип (только администратор).
  function renderPrintSettings(p = {}) {
    if (!$('#printSettingsForm')) return;
    $('#printCompany').value = p.company || '';
    $('#printDetails').value = p.details || '';
    $('#printFooter').value = p.footer || '';
    $('#printLogoPreview').innerHTML = p.logo ? `<img src="${escapeHtml(p.logo)}" alt="Логотип">` : 'Лого';
    $('#removePrintLogoBtn').disabled = !p.logo;
  }
  async function loadPrintSettings() {
    if (!$('#printSettingsForm') || !state.admin) return;
    try { renderPrintSettings((await api('system.print_settings')).print); }
    catch (e) { flash(e.message, 'error'); }
  }

  async function refreshStatus() {
    const data = await api('status');
    state.csrf = data.csrf;
    state.admin = !!data.access.is_admin;
    state.adminAuthenticated = !!data.access.admin_authenticated;
    state.user = data.access.user || null;
    state.system = data.system;
    state.modules = data.modules;
    await loadCopyTemplates(true);
    setPriceBadge(priceDateLabel(data.system.config_published_at));
    applyAccess(); renderModules(data.modules); renderHomeDashboard();
  }


