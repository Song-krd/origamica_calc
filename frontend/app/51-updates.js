  let githubChecking = false, githubInstalling = false;

  function renderGitHubUpdates(data) {
    const status = $('#githubUpdateStatus'), info = $('#githubReleaseInfo');
    const badge = $('#updateAvailableBadge');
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
      <details class="github-changelog" open><summary>Что изменилось в ${escapeHtml(release.version)}</summary><pre></pre></details>
      ${data.intermediate ? '<details class="github-latest-changelog"><summary>Изменения последней версии</summary><pre></pre></details>' : ''}`;
    // Release notes are untrusted text; never render GitHub Markdown as HTML.
    info.querySelector('.github-changelog pre').textContent = release.notes || 'Описание изменений не опубликовано.';
    const latest = info.querySelector('.github-latest-changelog pre');
    if (latest) latest.textContent = data.latest_notes || 'Описание изменений не опубликовано.';
    $('#installGitHubUpdateBtn')?.addEventListener('click', () => installGitHubUpdate(release.version));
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
