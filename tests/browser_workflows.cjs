/* Run against a clean disposable install with Playwright available locally. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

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

const { CALC_TEST_URL: url, CALC_TEST_PASSWORD: password, CHROME_PATH: executablePath } = process.env;
if (!url || !password || process.env.CALC_DISPOSABLE_TEST !== '1') {
  throw new Error('Set CALC_DISPOSABLE_TEST=1, CALC_TEST_URL and CALC_TEST_PASSWORD for a disposable installation.');
}

async function copiedText(page, button) {
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await button.click();
  for (let attempt = 0; attempt < 50; attempt++) {
    const text = await page.evaluate(() => navigator.clipboard.readText());
    if (text) return text;
    await page.waitForTimeout(100);
  }
  throw new Error('Copy did not reach the clipboard.');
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

const DIGITAL_EMPTY_START = new Set(['sheet','notepad','brochure','calendar']);

async function changePrice(page, value) {
  const input = page.locator('#configStructuredEditor input[data-config-input=number]:not(:disabled)').first();
  await input.fill(value);
  await input.dispatchEvent('change');
  return input;
}

async function savePrice(page) {
  const response = page.waitForResponse(r => r.url().includes('action=config.apply_document'));
  await page.locator('#saveConfigBtn').click();
  return (await response).status();
}

async function openConfig(page) {
  await page.locator('.nav-item[data-view=config]').click();
  await page.locator('#configStructuredEditor input').first().waitFor({state:'attached'});
}

(async () => {
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  try {
    const context = await browser.newContext({permissions:['clipboard-read','clipboard-write']});
    const external = [];
    await context.route('**/*', route => {
      if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    const page = await context.newPage();
    await page.goto(url);
    await loginAs(page, MANAGER_LOGIN, MANAGER_PASSWORD);
    for (const mode of ['manager', 'admin']) {
      if (mode === 'admin') {
        await loginAs(page, 'admin', password);
      }
      for (const id of ['sheet','notepad','brochure','calendar','film','banner','other','stickers']) {
        await page.locator(`[data-open-module="${id}"]`).click();
        const copy = page.locator(`#${id}SummaryCopy`);
        if (DIGITAL_EMPTY_START.has(id)) {
          await page.locator(`#view-${id}`).waitFor({ state: 'visible' });
          await page.waitForFunction(id => document.querySelector(`#view-${id} form select option`), id);
          await fillCalculator(page, id);
          await page.waitForFunction(id => document.getElementById(id + 'Quote')?.dataset.state === 'ok' && !document.getElementById(id + 'SummaryCopy').disabled, id, { timeout: 20000 });
        }
        if (id === 'film') {
          await page.waitForFunction(() => !filmSummaryCopy.disabled);
          for (const q of ['100','500','100']) {
            await page.locator('#filmQuantity').fill(q);
            await page.locator('#filmQuantity').dispatchEvent('change');
          }
          await page.waitForFunction(() => filmSummaryStatus.textContent === 'Расчёт актуален' && !filmSummaryCopy.disabled);
        }
        const text = await copiedText(page, copy);
        const price = await page.locator(`#${id}SummaryTotal`).innerText();
        assert.ok(text.replace(/\s/g, '').includes(price.replace(/\s/g, '')), id);
        if (id === 'film') assert.match(text, /100\s*шт/);
        if (mode === 'admin') {
          const purchase = `#view-${id} .v2-purchase-copy`;
          await copiedText(page, page.locator(purchase));
        }
      }
    }
    await openConfig(page);
    assert.equal(await page.locator('#publishConfigBtn').isVisible(), false);
    const second = await context.newPage();
    await second.goto(url); // тот же контекст — та же сессия администратора
    await openConfig(second);

    await changePrice(page, '71');
    const local = await changePrice(second, '73');
    assert.equal(await savePrice(page), 200);
    assert.equal(await savePrice(second), 409);
    await second.locator('#configConflict').waitFor();
    assert.equal(await local.inputValue(), '73');
    assert.match(await second.locator('#configConflict pre').innerText(), /71/);
    // Finish on the tab that saved successfully. Keep the conflicting tab intact.
    await page.locator('[data-config-section=calendar]').click();
    for (const key of ['miniQuarterly','miniThreeInOne','flipA3']) {
      await page.locator('#settingsCalendarType').selectOption(key);
      await page.locator('[data-calendar-group=components]').click();
      assert.ok(await page.locator('.settings-table tbody tr').count() > 0);
    }
    await page.locator('[data-config-section=deadlines]').click();
    await page.locator('#settingsDeadlineModule').selectOption('calendar');
    const bound = i => page.locator('[data-path="' + encodeURIComponent(JSON.stringify(['PRODUCTION_TIMES','calendar','base',i])) + '"]');
    await bound(1).fill('9');
    await bound(0).fill('7');
    assert.equal(await savePrice(page), 200);
    await page.waitForFunction(() => !document.querySelector('#view-config').inert);
    // Календарь открывается с пустой формой: расчёт уходит после заполнения полей.
    await page.locator('[data-open-module=calendar]').click();
    await page.locator('#view-calendar').waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('#view-calendar form select option'));
    const calculated = page.waitForResponse(r => r.url().includes('action=calculator.calculate') && r.request().postData()?.includes('"calendar"'));
    await fillCalculator(page, 'calendar');
    const {result} = await (await calculated).json();
    assert.deepEqual([result.production_time.min_days, result.production_time.max_days], [7,9]);
    await page.locator('.nav-item[data-view=system]').click();
    for (const tab of ['overview','checks','access','branding','events']) {
      await page.locator('[data-system-tab='+tab+']').click();
      assert.equal(await page.locator('[data-system-panel]:visible').count(), 1);
    }
    assert.deepEqual(external, []);
    console.log('Browser workflows OK');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
