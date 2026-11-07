/* Сравнение тиражей, предложение и комментарии в браузере.
 * Только для одноразовой установки: сценарий пишет в историю.
 * CALC_DISPOSABLE_TEST=1 CALC_TEST_URL=http://127.0.0.1:8099/index.php CHROME_PATH=/путь/к/chrome node tests/proposal_workflows.cjs */
const assert = require('node:assert/strict');

// С 2.30.0 вход всегда личный: менеджер — CALC_TEST_MANAGER_LOGIN / CALC_TEST_MANAGER_PASSWORD,
// администратор — логин admin и CALC_TEST_PASSWORD.
const MANAGER_LOGIN = process.env.CALC_TEST_MANAGER_LOGIN || 'manager';
const MANAGER_PASSWORD = process.env.CALC_TEST_MANAGER_PASSWORD || '';
async function loginAs(page, login, pass) {
  const status = await page.evaluate(async ([login, pass]) => {
    const reply = await fetch('api.php?action=access.login', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ login, password: pass }) });
    return reply.status;
  }, [login, pass]);
  if (status !== 200) throw new Error(`Login ${login} failed: ${status}`);
  await page.reload();
}

let chromium;
try { ({ chromium } = require('playwright-core')); } catch (_) { ({ chromium } = require('playwright')); }
const { CALC_TEST_URL: url, CALC_TEST_PASSWORD: password, CHROME_PATH: executablePath } = process.env;
if (!url || process.env.CALC_DISPOSABLE_TEST !== '1') {
  throw new Error('Set CALC_DISPOSABLE_TEST=1 and CALC_TEST_URL for a disposable installation.');
}

const money = text => Number(String(text).replace(/[^\d,]/g, '').replace(',', '.'));
const tag = Math.random().toString(36).slice(2, 7);

async function api(page, action, { method = 'GET', body, query = '' } = {}) {
  return page.evaluate(async ({ action, method, body, query }) => {
    const { csrf } = await (await fetch('api.php?action=auth.status')).json();
    const res = await fetch(`api.php?action=${action}${query}`, {
      method, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json() };
  }, { action, method, body, query });
}

// С 2.23.0 калькуляторы цифровой печати открываются с пустыми обязательными полями.
// Заполняет видимые пустые поля формы: в списке — первый настоящий пункт, в числе —
// подходящее значение. Повторяет, пока появляются новые поля (выбор бумаги открывает плотность).
async function fillCalculator(page, id) {
  for (let round = 0; round < 8; round++) {
    const changed = await page.evaluate(id => {
      const form = document.querySelector(`#view-${id} form`);
      if (!form) return 0;
      const visible = el => !!(el.offsetParent || el.getClientRects().length) && !el.disabled;
      let n = 0;
      for (const el of form.querySelectorAll('select')) {
        // «Без ламинации» и подобные пустые пункты — штатный выбор; заполняем только «Выберите…».
        const placeholder = el.options[0]?.value === '' && el.options[0].textContent.trim().startsWith('Выберите');
        if (!visible(el) || el.value !== '' || !(el.required || placeholder)) continue;
        const option = [...el.options].find(o => o.value !== '' && !o.disabled);
        if (!option) continue;
        el.value = option.value; n++;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      // Плотность бумаги в листовой продукции — кнопки, а не список.
      for (const group of form.querySelectorAll('#sheetDensityChoices')) {
        if (!visible(group) || group.querySelector('[aria-pressed=true]')) continue;
        const first = group.querySelector('button'); if (first) { first.click(); n++; }
      }
      for (const el of form.querySelectorAll('input[type=number]')) {
        if (!visible(el) || el.value !== '') continue;
        const name = (el.id || '').toLowerCase();
        const min = Number(el.min || 1), max = el.max ? Number(el.max) : Infinity;
        let value = /quantity|tirage|count/.test(name) ? 100 : /width|height/.test(name) ? 100 : /pages/.test(name) ? 24 : Math.max(min, 1);
        const step = Number(el.step) || 1;
        value = Math.min(max, Math.max(min, Math.ceil(value / step) * step));
        el.value = String(value); n++;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return n;
    }, id);
    if (!changed) break;
    await page.waitForTimeout(150);
  }
}

async function openCalc(page, id) {
  await page.evaluate(id => document.querySelector(`[data-open-module="${id}"]`).click(), id);
  await page.locator(`#view-${id}`).waitFor({ state: 'visible' });
  await page.waitForFunction(id => document.querySelector(`#view-${id} form select option`), id);
  await fillCalculator(page, id);
  await waitOk(page, id);
}
async function waitOk(page, id) {
  await page.waitForFunction(id => document.getElementById(id + 'Quote')?.dataset.state === 'ok' && document.getElementById(id + 'SummaryTotal').textContent.trim() !== '—', id, { timeout: 20000 });
}
const noHorizontalScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

(async () => {
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  const leaked = [];
  try {
    const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], viewport: { width: 1366, height: 900 } });
    const page = await context.newPage();
    page.on('response', async res => {
      const u = res.url();
      if (/action=(calculator\.compare|proposal\.|history\.get)/.test(u)) {
        const text = await res.text().catch(() => '');
        if (/"admin"|supplier_cost|"profit"|"cost"/.test(text)) leaked.push(u);
      }
    });
    const dialogs = [];
    page.on('dialog', d => { dialogs.push(d.type()); d.accept(); });
    await page.goto(url);
    await loginAs(page, MANAGER_LOGIN, MANAGER_PASSWORD);
    await page.waitForSelector('#sidebarModules [data-open-module]');

    // ── Листовая продукция: обычный быстрый расчёт не изменился ──
    await openCalc(page, 'sheet');
    const base = money(await page.locator('#sheetSummaryTotal').textContent());
    assert.ok(base > 0, 'обычный расчёт работает');
    assert.equal(await page.locator('#sheetCompare').isHidden(), true, 'сравнение скрыто, пока не нужно');
    assert.equal(await page.locator('#sheetCommentBox').evaluate(el => el.open), false, 'комментарий свёрнут');

    // ── Комментарий и история ──
    const phone = '+7 (999) 123-45-67';
    await page.locator('#sheetCommentBox summary').click();
    await page.locator('#sheetComment').fill(`Баракуда ${tag}\n${phone}`);
    assert.match(await page.locator('#sheetCommentCount').textContent(), /^\d+ \/ 1[\s ]000$/);
    await page.locator('#sheetSummaryCopy').click();
    await page.waitForSelector('.alert-success');
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(!copied.includes('Баракуда'), 'комментарий не попадает в текст для клиента');
    let found = await api(page, 'history.list', { query: `&q=${encodeURIComponent('9991234567')}` });
    assert.ok(found.data.items.some(i => i.comment_preview.startsWith('Баракуда')), 'поиск по телефону без символов');
    found = await api(page, 'history.list', { query: `&q=${encodeURIComponent(('БАРАКУДА ' + tag).toUpperCase())}` });
    assert.ok(found.data.items.length >= 1, 'поиск по комментарию без учёта регистра');
    await page.locator('#sheetComment').fill(`Другой комментарий ${tag}`);
    await page.locator('#sheetSummaryCopy').click();
    await page.waitForFunction(() => document.querySelector('.alert-success .flash-message')?.textContent.includes('сохранён'));
    found = await api(page, 'history.list', { query: `&q=${encodeURIComponent(tag)}` });
    assert.equal(found.data.items.length, 2, 'другой комментарий — отдельная запись, ничего не потеряно');
    await page.locator('#sheetCommentClear').click();

    // ── Сравнение тиражей ──
    await page.locator('#sheetCompareToggle').click();
    await page.locator('#sheetCompareResults .compare-card').first().waitFor();
    let cards = page.locator('#sheetCompareResults .compare-card');
    assert.equal(await cards.count(), 3, 'по умолчанию три тиража');
    const quantities = await page.locator('#sheetCompareInputs input').evaluateAll(els => els.map(e => Number(e.value)));
    assert.equal(new Set(quantities).size, 3);
    // Каждый вариант совпадает с отдельным расчётом
    const form = await page.evaluate(() => window.__calcParamsForTest?.());
    const baseParams = await page.evaluate(() => { const el = document.getElementById('sheetFormat'); return null; });
    for (let i = 0; i < 3; i++) {
      const shown = money(await cards.nth(i).locator('.compare-price').textContent());
      const single = await api(page, 'calculator.calculate', { method: 'POST', body: { module: 'sheet', params: { format: await page.inputValue('#sheetFormat'), quantity: quantities[i], print_type: await page.inputValue('#sheetPrintType'), paper_type: await page.inputValue('#sheetPaperType'), post_processing: [], logistics: [] } } });
      assert.equal(single.status, 200);
      assert.equal(shown, single.data.result.selling_price, `тираж ${quantities[i]}: как в отдельном расчёте`);
    }
    // Дубли и границы
    const inputs = page.locator('#sheetCompareInputs input');
    await inputs.nth(1).fill(String(quantities[0]));
    await page.locator('#sheetCompareRun').click();
    await page.waitForFunction(() => /минимум 2|объединены/.test(document.getElementById('sheetCompareNotice').textContent) || document.querySelectorAll('#sheetCompareResults .compare-card').length === 2);
    assert.equal(await page.locator('#sheetCompareResults .compare-card').count(), 2, 'дубли объединены');
    await inputs.first().fill('0');
    await page.locator('#sheetCompareRun').click();
    assert.match(await page.locator('#sheetCompareNotice').textContent(), /от 1 до/);
    await inputs.first().fill(String(quantities[0]));
    await page.locator('#sheetCompareAdd').click();
    await page.locator('#sheetCompareAdd').click();
    await page.locator('#sheetCompareAdd').click();
    assert.equal(await page.locator('#sheetCompareAdd').isDisabled(), true, 'не больше пяти тиражей');
    const last = page.locator('#sheetCompareInputs input');
    await last.nth(2).fill('300'); await last.nth(3).fill('400'); await last.nth(4).fill('750');
    await page.locator('#sheetCompareRun').click();
    await page.waitForFunction(() => document.querySelectorAll('#sheetCompareResults .compare-card').length === 5);
    // Копирование таблицы
    await page.locator('#sheetCompareCopy').click();
    const table = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(table, /Сравнение тиражей: Листовая продукция/);
    assert.match(table, /альтернативы/);
    assert.equal((table.match(/ шт\. — /g) || []).length, 5, 'все варианты в тексте');
    // Изменение параметров делает сравнение устаревшим и обновляет его
    const before = await page.locator('#sheetCompareResults').innerHTML();
    await page.locator('#sheetPrintType').selectOption('1+0');
    await page.locator('#sheetPrintType').dispatchEvent('change');
    await page.waitForFunction(() => document.getElementById('sheetCompareResults').classList.contains('is-stale') || document.getElementById('sheetCompareResults').classList.contains('is-loading'), null, { timeout: 5000 });
    assert.equal(await page.locator('#sheetCompareCopy').isDisabled(), true, 'устаревший результат копировать нельзя');
    await page.waitForFunction(() => !document.getElementById('sheetCompareResults').classList.contains('is-stale') && !document.getElementById('sheetCompareResults').classList.contains('is-loading'), null, { timeout: 15000 });
    assert.notEqual(await page.locator('#sheetCompareResults').innerHTML(), before, 'сравнение пересчитано для новых параметров');
    // Выбрать вариант
    await page.locator('#sheetCompareResults .compare-card').nth(2).locator('[data-cmp-action=select]').click();
    assert.equal(await page.inputValue('#sheetQuantity'), '300', 'выбранный тираж попал в форму');
    await waitOk(page, 'sheet');

    // ── Предложение ──
    await page.locator('#sheetCompareResults .compare-card').nth(4).locator('[data-cmp-action=add]').click();
    await page.waitForFunction(() => document.getElementById('proposalCount').textContent === '1');
    await openCalc(page, 'notepad');
    await page.locator('#notepadAddToProposal').click();
    await page.waitForFunction(() => document.getElementById('proposalCount').textContent === '2');
    await openCalc(page, 'sheet');
    await page.locator('#sheetAddToProposal').click();
    await page.waitForFunction(() => document.getElementById('proposalCount').textContent === '3');
    await page.locator('#proposalToggle').click();
    const rows = page.locator('#proposalItems .proposal-item');
    assert.equal(await rows.count(), 3);
    const prices = [];
    for (let i = 0; i < 3; i++) prices.push(money(await rows.nth(i).locator('.proposal-item-price strong').textContent()));
    const total = money(await page.locator('#proposalTotal').textContent());
    assert.equal(Math.round(total * 100), prices.reduce((s, p) => s + Math.round(p * 100), 0), 'итог — сумма цен позиций');
    // Переименование, дублирование, удаление
    await rows.nth(0).locator('.proposal-item-title').fill('Визитки');
    await rows.nth(0).locator('.proposal-item-title').dispatchEvent('change');
    await rows.nth(0).locator('[data-pa=dup]').click();
    assert.equal(await page.locator('#proposalItems .proposal-item').count(), 4);
    assert.match(await page.locator('#proposalItems .proposal-item-title').nth(1).inputValue(), /\(копия\)$/);
    await page.locator('#proposalItems .proposal-item').nth(1).locator('[data-pa=del]').click();
    assert.equal(await page.locator('#proposalItems .proposal-item').count(), 3);
    assert.ok(dialogs.includes('confirm'), 'удаление подтверждается');
    await page.locator('#proposalCommentBox summary').click();
    await page.locator('#proposalComment').fill(`КП ${tag} ${phone}`);
    // Перезагрузка: черновик восстанавливается
    await page.locator('#proposalClose').click();
    await page.reload();
    await page.waitForSelector('#sidebarModules [data-open-module]');
    await page.waitForFunction(() => document.getElementById('proposalCount').textContent === '3');
    // Правка позиции через калькулятор заменяет исходную
    await page.locator('#proposalToggle').click();
    const titleBefore = await page.locator('#proposalItems .proposal-item-title').first().inputValue();
    assert.equal(titleBefore, 'Визитки');
    await page.locator('#proposalItems .proposal-item').first().locator('[data-pa=edit]').click();
    await page.locator('#view-sheet').waitFor({ state: 'visible' });
    await page.waitForFunction(() => !document.getElementById('sheetEditBar').hidden);
    assert.equal(await page.inputValue('#sheetQuantity'), '750', 'форма восстановлена из позиции');
    await page.locator('#sheetQuantity').fill('1200');
    await page.locator('#sheetQuantity').dispatchEvent('input');
    await waitOk(page, 'sheet');
    assert.match(await page.locator('#sheetAddToProposalLabel').textContent(), /Сохранить позицию/);
    await page.locator('#sheetAddToProposal').click();
    await page.waitForFunction(() => document.getElementById('sheetEditBar').hidden);
    assert.equal(await page.locator('#proposalCount').textContent(), '3', 'позиция заменена, а не добавлена');
    await page.locator('#proposalToggle').click();
    assert.match(await page.locator('#proposalItems .proposal-item-meta').first().textContent(), /1[\s ]200/);
    // Копирование и сохранение
    await page.locator('#proposalCopy').click();
    await page.waitForFunction(() => document.querySelector('.alert-success .flash-message')?.textContent.includes('Предложение скопировано'));
    const text = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(text, /Итого по предложению/); assert.ok(!text.includes('КП ' + tag), 'комментарий не в тексте');
    // Двойной клик не создаёт две записи
    await page.locator('#proposalSave').dblclick();
    await page.waitForFunction(() => /сохранено в истории|уже сохранено/.test(document.querySelector('.alert .flash-message')?.textContent || ''));
    const saved = await api(page, 'history.list', { query: `&q=${encodeURIComponent(tag)}&module=proposal` });
    assert.equal(saved.data.items.length, 1, 'одна запись после двойного клика');
    const proposalId = saved.data.items[0].id;
    assert.equal(saved.data.items[0].items_count, 3);
    // Историю можно найти и открыть, создать новую версию
    await page.locator('#proposalClose').click();
    await page.locator('.nav-item[data-view=history]').click();
    await page.locator('#historySearch').fill('9991234567');
    await page.locator(`tr[data-history-id="${proposalId}"]`).waitFor();
    await page.locator(`tr[data-history-id="${proposalId}"]`).click();
    await page.locator('#historyDialog').waitFor({ state: 'visible' });
    assert.match(await page.locator('#historyCommentText').textContent(), new RegExp(tag));
    assert.equal(await page.locator('#historyItems li').count(), 3);
    await page.locator('#historyReopen').click();
    await page.locator('#proposalBanners .proposal-banner.is-info').first().waitFor();
    assert.match(await page.locator('#proposalBanners').textContent(), /Новая версия на основе/);
    await page.locator('#proposalItems .proposal-item').last().locator('[data-pa=del]').click();
    await page.locator('#proposalSave').click();
    await page.waitForFunction(() => /сохранено в истории/.test(document.querySelector('.alert .flash-message')?.textContent || ''));
    const versions = await api(page, 'history.list', { query: `&q=${encodeURIComponent(tag)}&module=proposal` });
    assert.equal(versions.data.items.length, 2, 'новая версия — отдельная запись');
    assert.equal((await api(page, 'history.get', { query: `&id=${proposalId}` })).data.item.items.length, 3, 'исходное предложение не изменилось');
    // Печатная форма (PDF через печать браузера): документ сохранённого предложения, те же позиции и итог.
    const printUrl = id => new URL(`print.php?id=${id}`, page.url()).href;
    const printPage = await context.newPage();
    assert.equal((await printPage.goto(printUrl(proposalId))).status(), 200, 'печатная форма открывается');
    assert.equal(await printPage.locator('tbody tr').count(), 3, 'в документе все позиции');
    const savedTotal = (await api(page, 'history.get', { query: `&id=${proposalId}` })).data.item.selling_price;
    assert.equal(money(await printPage.locator('tfoot .num').innerText()), savedTotal, 'итог документа — сохранённый итог');
    assert.ok(!(await printPage.content()).includes(`КП ${tag}`), 'внутренний комментарий не печатается');
    await printPage.close();
    await page.locator('#proposalClose').click();

    // ── Телефон ──
    const phonePage = await (await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage();
    await phonePage.goto(url);
    await loginAs(phonePage, MANAGER_LOGIN, MANAGER_PASSWORD);
    await phonePage.waitForSelector('#navToggle');
    await phonePage.locator('#navToggle').click();
    await openCalc(phonePage, 'sheet');
    await phonePage.locator('#sheetCompareToggle').click();
    await phonePage.locator('#sheetCompareResults .compare-card').first().waitFor();
    assert.ok(await noHorizontalScroll(phonePage), 'сравнение не ломает ширину страницы на телефоне');
    const cardWidths = await phonePage.locator('#sheetCompareResults .compare-card').evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
    assert.ok(cardWidths.every(w => w <= 390), 'карточки помещаются в экран');
    await phonePage.locator('#sheetCompareResults .compare-card').first().locator('[data-cmp-action=add]').click();
    await phonePage.waitForFunction(() => document.getElementById('proposalCount').textContent === '1');
    await phonePage.locator('#proposalToggle').click();
    assert.ok(await noHorizontalScroll(phonePage), 'панель предложения помещается на телефоне');
    const box = await phonePage.locator('#proposalDialog').boundingBox();
    assert.ok(box.width <= 390 && box.height <= 844, 'панель на весь экран телефона');
    await phonePage.locator('#proposalClose').click();


    // ── Администратор (если задан CALC_TEST_PASSWORD): сравнение и предложение без утечки себестоимости ──
    if (password) {
      const adminPage = await (await browser.newContext({ viewport: { width: 1366, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage();
      adminPage.on('response', async res => {
        if (/action=(calculator\.compare|proposal\.|history\.get)/.test(res.url())) {
          const text = await res.text().catch(() => '');
          if (/"admin"|supplier_cost|"profit"/.test(text)) leaked.push('admin-mode ' + res.url());
        }
      });
      await adminPage.goto(url);
      await loginAs(adminPage, 'admin', password);
      await adminPage.waitForSelector('#sidebarModules [data-open-module]');
      await openCalc(adminPage, 'sheet');
      assert.equal(await adminPage.locator('#sheetAdminPanel').isVisible(), true, 'карточка администратора на месте');
      await adminPage.locator('#sheetCompareToggle').click();
      await adminPage.locator('#sheetCompareResults .compare-card').first().waitFor();
      await adminPage.locator('#sheetCompareResults .compare-card').first().locator('[data-cmp-action=add]').click();
      await adminPage.waitForFunction(() => document.getElementById('proposalCount').textContent === '1');
      await adminPage.locator('#proposalToggle').click();
      await adminPage.locator('#proposalSave').click();
      await adminPage.waitForFunction(() => /сохранено в истории|уже сохранено/.test(document.querySelector('.alert .flash-message')?.textContent || ''));
      const adminProposal = (await api(adminPage, 'history.list', { query: '&module=proposal&mine=1' })).data.items[0];
      const foreign = await context.newPage();
      assert.equal((await foreign.goto(new URL(`print.php?id=${adminProposal.id}`, page.url()).href)).status(), 404, 'менеджер не печатает чужое предложение');
      await foreign.close();
    }

    assert.deepEqual(leaked, [], 'менеджер не получил закрытых финансовых данных: ' + leaked.join(', '));
    console.log('proposal workflows: ok');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
