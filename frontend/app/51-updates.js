  let githubChecking = false, githubInstalling = false;

  function renderGitHubUpdates(data) {
    const status = $('#githubUpdateStatus'), info = $('#githubReleaseInfo');
    const badge = $('#updateAvailableBadge');
    renderTopbarUpdateNotice(data);
    if (!status || !info) return;
    badge.hidden = !data.available;
    $('#disconnectGitHubBtn').hidden = !data.configured;
    $('#githubConnection').open = !data.configured;
    info.hidden = !data.available;
    info.replaceChildren();
    if (!data.configured) { status.textContent = 'Подключите GitHub, чтобы проверять версии и устанавливать обновления.'; return; }
    if (!data.available) { status.textContent = data.message || `Установлена актуальная версия ${data.current_version}.`; return; }
    const release = data.release;
    status.textContent = `Есть новая версия ${data.latest_version}. Установлена ${data.current_version}.`;
    info.innerHTML = `${data.intermediate ? `<p class="hint">Обновления устанавливаются последовательно. Сначала ${escapeHtml(release.version)}, затем проверьте обновления ещё раз.</p>` : ''}
      <div class="github-release-actions"><button id="installGitHubUpdateBtn" class="btn primary" type="button" ${release.asset ? '' : 'disabled'}>Обновить до ${escapeHtml(release.version)}</button>
      <a class="btn ghost" href="${escapeHtml(release.url)}" target="_blank" rel="noopener noreferrer">Открыть релиз</a></div>
      ${!release.asset ? '<p class="hint">В этом релизе нет проверенного пакета для автоматической установки. Используйте ручную загрузку ниже.</p>' : ''}
      <details class="github-changelog" open><summary>Что изменилось в ${escapeHtml(release.version)}</summary><div class="release-notes"></div></details>
      ${data.intermediate ? '<details class="github-latest-changelog"><summary>Изменения последней версии</summary><div class="release-notes"></div></details>' : ''}`;
    // Release notes are untrusted: text is escaped first, then only a tiny Markdown subset is turned into tags.
    info.querySelector('.github-changelog .release-notes').innerHTML = renderReleaseNotes(release.notes);
    const latest = info.querySelector('.github-latest-changelog .release-notes');
    if (latest) latest.innerHTML = renderReleaseNotes(data.latest_notes);
    $('#installGitHubUpdateBtn')?.addEventListener('click', () => installGitHubUpdate(release.version));
  }

  // Плашка в шапке: администратор видит новую версию с любой страницы, клик ведёт в «Обновление».
  function renderTopbarUpdateNotice(data) {
    const notice = $('#topbarUpdateNotice');
    if (!notice) return;
    const show = !!(state.admin && data?.configured && data?.available);
    notice.hidden = !show;
    if (!show) return;
    const version = data.latest_version || data.release?.version || '';
    $('#topbarUpdateText').textContent = version ? `Доступна новая версия ${version}` : 'Доступна новая версия';
    $('#topbarUpdateShort').textContent = version ? `v${version}` : 'Обновление';
    notice.setAttribute('aria-label', `${$('#topbarUpdateText').textContent}. Открыть раздел «Обновление»`);
  }

  function renderReleaseNotes(text) {
    const src = String(text || '').trim();
    if (!src) return '<p>Описание изменений не опубликовано.</p>';
    const inline = line => escapeHtml(line)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    const out = []; let list = '', skip = false, fence = false, lastHeading = '', inTable = false;
    const close = () => { if (list) { out.push(`</${list}>`); list = ''; } };
    // Служебные разделы релиза (какой файл скачать, контрольные суммы) в окне обновления не нужны.
    const hidden = /^(какой файл скачать|контрольные суммы)/i;
    for (const raw of src.split(/\r?\n/)) {
      let line = raw.trim();
      let m;
      if (/^```/.test(line)) { fence = !fence; continue; }
      if (fence) continue;
      if (!line) { close(); inTable = false; continue; }
      if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
        close();
        const title = m[2].replace(/\*\*/g, '').trim();
        skip = hidden.test(title);
        if (skip || title.toLowerCase() === lastHeading) continue;
        lastHeading = title.toLowerCase();
        out.push(`<h4>${inline(m[2])}</h4>`);
        continue;
      }
      if (skip) continue;
      if (/^>\s?/.test(line)) { line = line.replace(/^>\s?/, ''); if (/^история конкретного выпуска/i.test(line)) continue; }
      lastHeading = '';
      if (/^\|/.test(line)) {
        if (!inTable) { inTable = true; continue; } // строка заголовков таблицы
        if (/^\|[\s:|-]+\|?$/.test(line)) continue;
        const cells = line.replace(/^\||\|$/g, '').split('|').map(x => x.trim());
        if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; }
        out.push(`<li>${cells.map(inline).join(' — ')}</li>`);
        continue;
      }
      if ((m = line.match(/^[-*+]\s+(.*)$/))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${inline(m[1])}</li>`); }
      else if ((m = line.match(/^\d+[.)]\s+(.*)$/))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${inline(m[1])}</li>`); }
      else { close(); out.push(`<p>${inline(line)}</p>`); }
    }
    close();
    return out.join('');
  }

  async function checkGitHubUpdates(force = false, quiet = false) {
    if (!state.admin || githubChecking || githubInstalling) return;
    if (quiet && state.githubCheckedAt && Date.now() - state.githubCheckedAt < 600000) return;
    githubChecking = true;
    const button = $('#checkGitHubUpdatesBtn');
    if (button) { button.disabled = true; button.textContent = 'Проверка…'; }
    try {
      const data = await api('update.check', {method:'POST', body:{force}});
      if (!state.admin) return;
      state.githubUpdates = data.updates;
      state.githubCheckedAt = Date.now();
      renderGitHubUpdates(data.updates);
    } catch (e) {
      if (state.admin) {
        $('#githubUpdateStatus').textContent = e.message;
        $('#githubReleaseInfo').hidden = true;
        $('#updateAvailableBadge').hidden = true;
        renderTopbarUpdateNotice(null);
        if (!quiet) flash(e.message, 'error');
      }
    } finally {
      githubChecking = false;
      if (button) { button.disabled = false; button.textContent = 'Проверить обновления'; }
    }
  }

  async function installGitHubUpdate(version) {
    if (githubInstalling || !state.admin) return;
    if (!confirm(`Обновить до ${version}? Перед установкой система создаст резервную копию файлов и базы данных.`)) return;
    githubInstalling = true;
    const controls = $$('#view-updates button, #view-updates input');
    const disabled = controls.map(el => el.disabled);
    controls.forEach(el => { el.disabled = true; });
    $('#githubUpdateStatus').textContent = 'Скачивание, проверка пакета и установка. Не закрывайте страницу…';
    try {
      const data = await api('update.github_apply', {method:'POST', body:{version}});
      flash(`Обновление до ${data.update.version} установлено.`);
      $('#githubUpdateStatus').textContent = `Установлена версия ${data.update.version}. Перезагрузка страницы…`;
      setTimeout(() => location.reload(), 900);
    } catch (e) {
      $('#githubUpdateStatus').textContent = e.message;
      flash(e.message, 'error');
      githubInstalling = false;
      controls.forEach((el,i) => { el.disabled = disabled[i]; });
    }
  }

  function bindGitHubUpdates() {
    $('#checkGitHubUpdatesBtn')?.addEventListener('click', () => checkGitHubUpdates(true));
    $('#topbarUpdateNotice')?.addEventListener('click', () => showView('updates'));
    // Открытая надолго вкладка тоже узнаёт о выпуске: тихая проверка раз в 30 минут.
    window.setInterval(() => { if (state.admin && !document.hidden) checkGitHubUpdates(false, true); }, 1800000);
    $('#githubTokenForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const input = $('#githubToken'), button = e.currentTarget.querySelector('[type=submit]');
      const token = input.value.trim();
      input.value = '';
      button.disabled = true;
      try {
        await api('update.github_token', {method:'POST',body:{token}});
        flash('GitHub подключён.');
        state.githubCheckedAt = 0;
        await checkGitHubUpdates(true);
      } catch (err) { flash(err.message, 'error'); }
      finally { button.disabled = false; }
    });
    $('#disconnectGitHubBtn')?.addEventListener('click', async () => {
      if (!confirm('Отключить GitHub и удалить сохранённый токен с этого сервера?')) return;
      try {
        await api('update.github_disconnect', {method:'POST',body:{}});
        state.githubCheckedAt = 0;
        await checkGitHubUpdates(true);
      } catch (err) { flash(err.message, 'error'); }
    });
  }
