// СОБРАН ИЗ frontend/app/*.js командой php tools/build-assets.php — не править вручную.
(() => {
  'use strict';

  const state = { csrf: '', admin: false, adminAuthenticated: false, system: null, modules: null, versions: null, currentView: 'home', sheetMeta: null, sheetLastParams: null, sheetLastResult: null, sheetHasCalculated: false, sheetRecalcTimer: null, sheetMarkupOverride: null, notepadMeta: null, notepadLastParams: null, notepadLastResult: null, notepadHasCalculated: false, notepadRecalcTimer: null, notepadMarkupOverride: null, brochureMeta: null, brochureLastParams: null, brochureLastResult: null, brochureHasCalculated: false, brochureRecalcTimer: null, brochureMarkupOverride: null, calendarMeta: null, calendarLastParams: null, calendarLastResult: null, calendarHasCalculated: false, calendarRecalcTimer: null, calendarMarkupOverride: null, filmMeta: null, filmLastParams: null, filmLastResult: null, filmHasCalculated: false, filmRecalcTimer: null, filmMarkupOverride: null, bannerMeta: null, bannerLastParams: null, bannerLastResult: null, bannerHasCalculated: false, bannerRecalcTimer: null, bannerMarkupOverride: null, otherMeta: null, otherLastParams: null, otherLastResult: null, otherHasCalculated: false, otherRecalcTimer: null, otherMarkupOverride: null, stickerMeta: null, stickerLastParams: null, stickerLastResult: null, stickerHasCalculated: false, stickerRecalcTimer: null, stickerMarkupOverride: null };
  state.configEditorData = null;
  state.configEditorOriginal = null;
  state.configEditorEditable = false;
  state.configEditorScope = '';
  state.configEditorChecksum = '';
  state.copyTemplates = null;

  const CONFIG_SCOPE_LABELS = {
    digital: 'Цифровая печать',
    wideformat: 'Широкоформатная печать',
    system: 'Системные настройки',
    module_catalog: 'Каталог модулей',
    copy_templates: 'Шаблоны копирования'
  };

  const CONFIG_LABELS = {
    PRINTABLE_AREA:'Печатная область SRA3', width:'Ширина', height:'Высота', unit:'Единица', bleed:'Вылеты',
    TAX_RATE:'Налог', SERVICES:'Услуги', PRODUCT_FORMATS:'Форматы продукции', POST_PROCESSING:'Постпечатная обработка', LOGISTICS:'Доп. услуги',
    PRINT_PRICES:'Цветная печать', PRINT_COEFFICIENTS:'Коэффициенты печати', PAPER_TYPES:'Бумага', CALENDAR:'Календари', MARKUP_THRESHOLDS:'Градации наценки',
    assemblyMarkup:'Сборка', miniQuarterly:'Квартальный Мини', miniThreeInOne:'Мини 3 в одном', flipA3:'Перекидной А3',
    standardBlocks:'Готовые блоки', individualBlocks:'Индивидуальные блоки', components:'Комплектующие', cursor:'Курсор', spring:'Пружина', eyelet:'Люверс', rigel:'Ригель',
    cost:'Себестоимость', price:'Цена', markup:'Наценка', purchaseStep:'Кратность закупки', quantityPerCalendar:'Количество на календарь',
    suppliers:'Поставщики', operations:'Операции', price_profiles:'Профили цен', modules:'Модули', calculation:'Общие расчёты',
    tax_rate:'Налог', markup_thresholds:'Градации наценки', cost_round_step:'Округление себестоимости', selling_round_step:'Округление цены', round_step:'Шаг округления',
    enabled:'Включён', priority:'Приоритет', default_lead_time_days:'Срок по умолчанию', margin_percent:'Доп. маржа поставщика', comment:'Комментарий', name:'Название', short_name:'Короткое название',
    price_m2:'Цена за м²', price_by_supplier:'Цена по поставщикам', default_step_mm:'Шаг по умолчанию', reserve_mm:'Технологический запас', edge_offset_mm:'Отступ от края', affects_layout:'Влияет на раскладку',
    allowedPaperTypes:'Доступная бумага', printType:'Красочность', blockSheetsPerCalendar:'Листов блока на календарь', coverSheetsPerCalendar:'Листов обложки на календарь', blockWidth:'Ширина блока', blockHeight:'Высота блока', pagesPerSet:'Страниц в комплекте', white:'Белый фон', filled:'С заливкой', ad:'Рекламная подложка', blank:'Пустая подложка',
    piecesPerSheet:'На SRA3', piecesPerSheetByBackground:'На SRA3 по фону', pagesPerCalendar:'Страниц на календарь', sheetsPerBlock:'Листов в блоке', blocksPerCalendar:'Блоков на календарь', blocksPerSet:'Блоков в комплекте',
    adFields:'Рекламные поля', blankBacking:'Пустая подложка', backing:'Подложка', header:'Шапка', title:'Название',
    max:'До суммы', currency:'Валюта', quality:'Качество печати', material:'Материал',
    plenka_default:'Плёнка — стандартный профиль', banner_m2:'Баннеры — стандартный профиль', other_default:'Прочее — стандартный профиль', stickers_default:'Стикеры — стандартный профиль',
    laminaciya:'Ламинация', rezka_pryamaya:'Резка в размер', lak_folga:'Лак / фольга', prokleyka:'Проклейка края', skleyka_image:'Склейка по изображению', luvers:'Люверсы'
  };

  const COPY_TEMPLATE_MODULES = {
    sheet: { label:'Листовая продукция', vars:{
      title:'Название',format:'Формат',quantity:'Тираж',production_quantity:'Производственный тираж',
      print_type:'Печать — полное название',print_code:'Код печати (4+0)',print_sides:'Сторонность печати',print_color:'Цветность печати',print_description:'Описание печати без кода',
      paper:'Бумага',lamination:'Ламинация',postpress:'Постпечатная обработка с суммами',postpress_plain:'Постпечатная обработка без сумм',additional_services:'Доп. услуги с суммами',additional_services_plain:'Доп. услуги без сумм',
      lead_time:'Срок производства',total:'Стоимость',unit_price:'Цена за шт.'
    } },
    notepad: { label:'Блокноты', vars:{
      title:'Название',format:'Формат',quantity:'Тираж',pages:'Количество листов',cover:'Обложка / подложка',cover_lamination:'Ламинация обложки',block:'Блок',binding:'Пружина',binding_side:'Брошюровка',
      postpress:'Постпечатная обработка',postpress_plain:'Постпечатная обработка без цен',services:'Услуги',services_plain:'Услуги без цен',lead_time:'Срок производства',total:'Стоимость',unit_price:'Цена за шт.'
    } },
    brochure: { label:'Брошюры', vars:{
      title:'Название',format:'Формат',quantity:'Тираж',spread_size:'Раскрытый размер',total_pages:'Всего полос',block_pages:'Полос блока',cover_pages:'Полос обложки',block:'Блок',block_lamination:'Ламинация блока',cover:'Обложка / подложка',cover_lamination:'Ламинация обложки',binding:'Скрепление',binding_side:'Сторона брошюровки',
      postpress:'Постпечатная обработка',postpress_plain:'Постпечатная обработка без цен',services:'Услуги',services_plain:'Услуги без цен',assembly:'Сборка',additional_services:'Доп. услуги',additional_services_plain:'Доп. услуги без цен',logistics:'Доп. услуги (старое поле)',logistics_plain:'Доп. услуги без цен (старое поле)',lead_time:'Срок производства',total:'Стоимость',unit_price:'Цена за шт.'
    } },
    calendar: { label:'Календари', vars:{ title:'Название',quantity:'Тираж',details:'Состав календаря',assembly:'Сборка',additional_services:'Доп. услуги',logistics:'Доп. услуги (старое поле)',lead_time:'Срок производства',total:'Стоимость',unit_price:'Цена за шт.' } },
    film: { label:'Плёнка', vars:{ title:'Название',material:'Материал',quality:'Качество',size:'Размер',quantity:'Тираж',postprocessing:'Постобработка',lead_time:'Срок',total:'Стоимость',unit_price:'Цена за шт.' } },
    banner: { label:'Баннеры', vars:{ title:'Название',material:'Материал',quality:'Качество',size:'Размер',quantity:'Тираж',postprocessing:'Постобработка',lead_time:'Срок',total:'Стоимость',unit_price:'Цена за шт.' } },
    other: { label:'Прочее', vars:{ title:'Название',material:'Материал',quality:'Качество',size:'Размер',quantity:'Тираж',postprocessing:'Постобработка',lead_time:'Срок',total:'Стоимость',unit_price:'Цена за шт.' } },
    stickers: { label:'Стикеры', vars:{ title:'Название',material:'Материал',quality:'Качество',sticker_size:'Размер стикера',area:'Площадь',requested_quantity:'Запрошенное количество',layout_count:'По раскладке',extras:'Дополнительно',lead_time:'Срок',total:'Стоимость',unit_price:'Цена за стикер' } },
  };
  // Number in the calculation history; filled in when the client text is copied.
  for (const mod of Object.values(COPY_TEMPLATE_MODULES)) mod.vars.calc_number = 'Номер расчёта';

  const COPY_TEMPLATE_PURPOSES = { client:'Для клиента', supplier:'Закупка / себестоимость' };

  for (const meta of Object.values(COPY_TEMPLATE_MODULES)) {
    Object.assign(meta.vars, { supplier:'Поставщик', cost_details:'Состав себестоимости', cost_total:'Итого себестоимость', selling_total:'Цена реализации' });
  }

  function printTypeLabel(value) {
    const labels = {
      '4+0':'Односторонняя цветная (4+0)',
      '4+4':'Двухсторонняя цветная (4+4)',
      '1+0':'Односторонняя чёрно-белая (1+0)',
      '1+1':'Двухсторонняя чёрно-белая (1+1)',
      '0+0':'Без печати (0+0)'
    };
    return labels[String(value || '')] || String(value || '');
  }

  function printTypeParts(value) {
    const code = String(value || '');
    const map = {
      '4+0': { sides:'Односторонняя', color:'Цветная' },
      '4+4': { sides:'Двухсторонняя', color:'Цветная' },
      '1+0': { sides:'Односторонняя', color:'Чёрно-белая' },
      '1+1': { sides:'Двухсторонняя', color:'Чёрно-белая' },
      '0+0': { sides:'Без печати', color:'' }
    };
    const meta = map[code] || { sides:'', color:'' };
    const description = [meta.sides, meta.color].filter(Boolean).join(' ');
    return { code, sides:meta.sides, color:meta.color, description };
  }

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  async function api(action, options = {}) {
    const method = options.method || 'GET';
    const headers = { ...(options.headers || {}) };
    if (state.csrf && method !== 'GET') headers['X-CSRF-Token'] = state.csrf;
    let body = options.body;
    if (body && !(body instanceof FormData) && typeof body !== 'string') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const suffix = options.query ? '&' + options.query : '';
    const res = await fetch(`api.php?action=${encodeURIComponent(action)}${suffix}`, { method, headers, body, cache: 'no-store', signal: options.signal });
    const type = res.headers.get('content-type') || '';
    if (!type.includes('application/json')) {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    }
    const data = await res.json();
    if (!res.ok || data.ok === false) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), {status:res.status, payload:data});
    return data;
  }

  let flashTimer = null;
  function dismissFlash(immediate = false) {
    const el = $('#flash');
    const alert = $('.alert', el);
    if (!alert) return;
    window.clearTimeout(flashTimer);
    if (immediate) { el.replaceChildren(); return; }
    alert.classList.add('is-hiding');
    window.setTimeout(() => { if (alert.isConnected) el.replaceChildren(); }, 180);
  }

  function flash(message, type = 'success') {
    const el = $('#flash');
    window.clearTimeout(flashTimer);
    el.innerHTML = `<div class="alert alert-${type}" role="status"><span class="flash-message">${escapeHtml(message)}</span><button class="flash-close" type="button" aria-label="Закрыть уведомление">×</button><span class="flash-progress" aria-hidden="true"></span></div>`;
    const alert = $('.alert', el);
    $('.flash-close', el)?.addEventListener('click', () => dismissFlash());
    const timeout = type === 'error' ? 7000 : 4200;
    flashTimer = window.setTimeout(() => dismissFlash(), timeout);
    alert?.addEventListener('mouseenter', () => window.clearTimeout(flashTimer));
    alert?.addEventListener('mouseleave', () => { flashTimer = window.setTimeout(() => dismissFlash(), 1800); });
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));
  }

  async function copyTextToClipboard(text) {
    const value = String(text ?? '');
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch (_) {
        // Fall through to the textarea-based copy method.
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.setAttribute('aria-hidden', 'true');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
    textarea.remove();
    return copied;
  }

  async function copyCalculationText(text, saved = null) {
    const copied = await copyTextToClipboard(text);
    if (!copied) { flash('Не удалось скопировать расчёт. Разрешите доступ к буферу обмена.', 'error'); return; }
    if (saved?.failed) flash('Расчёт скопирован, но в историю не сохранён — проверьте связь с сервером.', 'error');
    else if (saved?.number) flash(`Расчёт ${saved.number} скопирован${saved.reused ? ' (уже есть в истории)' : ' и сохранён в истории'}.`);
    else flash('Расчёт скопирован.');
    if (saved?.number && !saved.reused) state.historyStale = true;
  }

  const HISTORY_PARAMS_KEY = { sheet:'sheetLastParams', notepad:'notepadLastParams', brochure:'brochureLastParams', calendar:'calendarLastParams', film:'filmLastParams', banner:'bannerLastParams', other:'otherLastParams', stickers:'stickerLastParams' };

  // Never blocks copying for long: after 3 s the text is copied without a number.
  async function saveCalculationToHistory(moduleId, text) {
    const params = state[HISTORY_PARAMS_KEY[moduleId]];
    if (!params) return null;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    try {
      const data = await api('history.save', { method:'POST', body:{ module:moduleId, params, text }, signal:controller.signal });
      return data.saved || null;
    } catch (_) {
      return { failed:true };
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function loadCopyTemplates(force = false) {
    if (state.copyTemplates && !force) return state.copyTemplates;
    try {
      const data = await api('copy.templates');
      state.copyTemplates = data.templates || { version:2, modules:{} };
    } catch (error) {
      state.copyTemplates = null;
      throw new Error('Не удалось загрузить сохранённые шаблоны копирования: ' + (error?.message || 'ошибка сервера'));
    }
    if (!state.copyTemplates?.modules) throw new Error('Сервер вернул некорректные настройки шаблонов.');
    return state.copyTemplates;
  }

  function copyTemplateModule(moduleId) {
    return state.copyTemplates?.modules?.[moduleId] || null;
  }

  function templatePurpose(template) {
    return String(template?.purpose || 'client') === 'supplier' ? 'supplier' : 'client';
  }

  function enabledCopyTemplates(moduleId, purpose = 'client') {
    const mod = copyTemplateModule(moduleId);
    return (mod?.templates || []).filter(t => t && t.enabled !== false && t.show_in_calculator !== false && templatePurpose(t) === purpose && String(t.template || '').trim() !== '');
  }

  function copyTemplateDefaultId(mod, purpose = 'client') {
    return purpose === 'supplier' ? String(mod?.supplier_default || '') : String(mod?.default || '');
  }

  function copyTemplateButtonHtml(moduleId, buttonId, purpose = 'client', label = 'Скопировать расчёт') {
    return `<button id="${buttonId}" class="btn secondary wide" type="button">${escapeHtml(label)}</button>`;
  }

  const moduleParams = {
    notepad: collectNotepadParams, brochure: collectBrochureParams, calendar: collectCalendarParams,
    film: collectFilmParams, banner: collectBannerParams, other: collectOtherParams, stickers: collectStickerParams
  };
  const accepted = new Map();
  function calcSignature(module, params = moduleParams[module]()) {
    return JSON.stringify([state.admin, params]);
  }
  function resultCurrent(module, result) {
    if (module === 'sheet') return sheetResultIsCurrent() && state.sheetLastResult === result;
    const quote = accepted.get(module);
    return !!quote && quote.result === result && quote.signature === calcSignature(module)
      && document.getElementById(module + 'CalculatorForm').checkValidity();
  }
  // The summary and the original result buttons use the same accepted result and copy handlers.
  window.CalculatorQuote = {
    current(module) {
      const quote = accepted.get(module);
      return !!quote && resultCurrent(module, quote.result);
    },
    canCopy(module, purpose) {
      return this.current(module) && !!accepted.get(module)?.[purpose] && (purpose !== 'supplier' || state.admin);
    },
    copy(module, purpose) {
      if (this.canCopy(module, purpose)) accepted.get(module)[purpose]();
    }
  };

  function bindCopyTemplateControl(moduleId, buttonId, result, contextBuilder, fallbackBuilder, purpose = 'client') {
    const button = $(`#${buttonId}`);
    if (!button) return;
    const control = button.closest('.copy-template-control');
    const doCopy = async templateId => {
      const allowed = () => resultCurrent(moduleId, result) && (purpose !== 'supplier' || state.admin && !!result.admin);
      if (!allowed()) return;
      try {
        // Refresh every time: a published draft must be used without a stale cached copy.
        await loadCopyTemplates(true);
        if (!allowed()) return;
        const mod = copyTemplateModule(moduleId);
        const templates = enabledCopyTemplates(moduleId, purpose);
        const defaultId = copyTemplateDefaultId(mod, purpose);
        const template = (templateId ? templates.find(t => String(t.id) === String(templateId)) : null)
          || templates.find(t => String(t.id) === defaultId) || templates[0];
        if (!template) throw new Error('Для этого модуля не найден активный сохранённый шаблон (' + (purpose === 'supplier' ? 'закупка' : 'клиент') + ').');
        // The saved text is authoritative: never inject lines or use generated fallbacks.
        const context = { calc_number:'', ...contextBuilder(result) };
        const raw = String(template.template || '');
        const unknown = [...new Set([...raw.matchAll(/\{([a-z0-9_]+)\}/gi)].map(match => match[1]))]
          .filter(key => !Object.prototype.hasOwnProperty.call(context, key));
        if (unknown.length) throw new Error('Неизвестные переменные шаблона: ' + unknown.map(key => '{' + key + '}').join(', '));
        let rendered = renderCopyTemplate(raw, context);
        if (!rendered.trim()) throw new Error('Сохранённый шаблон пуст после подстановки полей.');
        if (!allowed()) return;
        // Client texts go to the calculation history first, so the copied text can carry its number.
        const saved = purpose === 'client' ? await saveCalculationToHistory(moduleId, rendered) : null;
        if (saved?.number && raw.includes('{calc_number}')) rendered = renderCopyTemplate(raw, { ...context, calc_number: saved.number });
        await copyCalculationText(rendered, saved);
      } catch (error) {
        flash(error?.message || 'Ошибка копирования шаблона.', 'error');
      }
    };
    if (accepted.get(moduleId)?.result === result) accepted.get(moduleId)[purpose] = doCopy;
    button.addEventListener('click', () => doCopy());
    if (!control) return;
    const toggle = $('.copy-menu-toggle', control), menu = $('.copy-template-menu', control);
    toggle?.addEventListener('click', e => {
      e.stopPropagation();
      $$('.copy-template-menu:not(.hidden)').forEach(other => { if (other !== menu) other.classList.add('hidden'); });
      const open = menu?.classList.contains('hidden');
      menu?.classList.toggle('hidden', !open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    control.addEventListener('click', e => e.stopPropagation());
    $$('[data-copy-template-id]', control).forEach(item => item.addEventListener('click', () => {
      menu?.classList.add('hidden');
      toggle?.setAttribute('aria-expanded','false');
      doCopy(item.dataset.copyTemplateId || '');
    }));
    if (!state.copyMenuOutsideBound) {
      state.copyMenuOutsideBound = true;
      document.addEventListener('click', () => {
        $$('.copy-template-menu:not(.hidden)').forEach(openMenu => openMenu.classList.add('hidden'));
        $$('.copy-menu-toggle[aria-expanded="true"]').forEach(openToggle => openToggle.setAttribute('aria-expanded','false'));
      });
    }
  }

  function renderCopyTemplate(template, context) {
    const source = String(template || '').replace(/\r\n/g,'\n');
    const lines = source.split('\n');
    const rendered = [];
    for (const line of lines) {
      const vars = [...line.matchAll(/\{([a-z0-9_]+)\}/gi)].map(m=>m[1]);
      const isEmpty = k => context[k] === null || context[k] === undefined || String(context[k]).trim() === '';
      // A comma-separated list of fields can contain optional values. Remove
      // only the empty items, not the whole line with other useful fields.
      if (vars.length > 1 && line.includes(',')) {
        const parts = line.split(',').map(part => part.trim()).filter(part => {
          const keys = [...part.matchAll(/\{([a-z0-9_]+)\}/gi)].map(match => match[1]);
          return !keys.some(isEmpty);
        });
        if (!parts.length) continue;
        rendered.push(parts.join(', ').replace(/\{([a-z0-9_]+)\}/gi, (_, k) => String(context[k] ?? '')));
        continue;
      }
      // For an optional standalone field, preserve the previous behavior:
      // hide the whole line (including its label) when the value is absent.
      if (vars.some(isEmpty)) continue;
      rendered.push(line.replace(/\{([a-z0-9_]+)\}/gi, (_,k) => String(context[k] ?? '')));
    }
    return rendered.join('\n').replace(/\n{3,}/g,'\n\n').trim();
  }

  function commonWideCopyContext(title, result) {
    const s=result.selection||{};
    return {
      title, material:s.material||'', quality:s.quality||'', size:(s.width_mm&&s.height_mm)?`${s.width_mm}×${s.height_mm} мм`:'',
      quantity:s.quantity?`${formatInt(s.quantity)} шт.`:'', postprocessing:(s.post_processing||[]).length?(s.post_processing||[]).map(x=>x.label||x.id).join(', '):'',
      lead_time:result.lead_time_days?`${result.lead_time_days} дн.`:'', total:`${formatMoney(result.selling_price)} ₽`, unit_price:`${formatMoney(result.price_per_piece)} ₽`
    };
  }

  function supplierCostRows(moduleId, result) {
    const a = result?.admin || {};
    const rows = [];
    const push = (name, amount, description = '') => {
      const n = Number(amount || 0);
      if (!name || (!Number.isFinite(n) && amount !== 0)) return;
      rows.push({ name:String(name), amount:n, description:String(description || '') });
    };
    if (moduleId === 'sheet') {
      if (a.print) push(`Печать: ${printTypeLabel(a.print.type)}`, a.cost?.print, `диапазон ${a.print.range_key || ''}${a.print.price_per_sheet != null ? ` · ${formatMoney(a.print.price_per_sheet)} ₽/лист` : ''}`);
      if (a.paper) push(`Бумага: ${result.selection?.paper_type || ''}`, a.cost?.paper, `${formatInt(a.paper.sheets)} лист. × ${formatMoney(a.paper.price_per_sheet)} ₽`);
      (a.post_processing || []).forEach(x => push(x.name, x.cost, x.description));
      (a.logistics || []).forEach(x => push(x.name, x.cost, x.description));
    } else if (moduleId === 'notepad') {
      push('Обложка / подложка · бумага', a.cover?.paper?.cost, a.cover?.paper ? `${formatInt(a.cover.paper.sheets)} лист. × ${formatMoney(a.cover.paper.price_per_sheet)} ₽` : '');
      push(`Обложка / подложка · ${printTypeLabel(a.cover?.print?.type)}`, a.cover?.print?.cost, a.cover?.print?.description || '');
      if (a.cover?.lamination) push(a.cover.lamination.name, a.cover.lamination.cost, a.cover.lamination.description);
      push('Блок · бумага', a.block?.paper?.cost, a.block?.paper ? `${formatInt(a.block.paper.sheets)} лист. × ${formatMoney(a.block.paper.price_per_sheet)} ₽` : '');
      push(`Блок · ${printTypeLabel(a.block?.print?.type)}`, a.block?.print?.cost, a.block?.print?.description || '');
      if (a.binding) push(a.binding.name, a.binding.cost, a.binding.description);
      (a.post_processing || []).forEach(x => push(x.name, x.cost, x.description));
    } else if (moduleId === 'brochure') {
      push('Блок · бумага', a.block?.paper?.cost, a.block?.paper ? `${formatInt(a.block.paper.sheets)} лист. × ${formatMoney(a.block.paper.price_per_sheet)} ₽` : '');
      push(`Блок · ${printTypeLabel(a.block?.print?.type)}`, a.block?.print?.cost, a.block?.print?.description || '');
      if (a.block?.lamination) push(a.block.lamination.name, a.block.lamination.cost, a.block.lamination.description);
      if (a.cover?.enabled && !a.cover?.combined_with_block) {
        push('Обложка / подложка · бумага', a.cover?.paper?.cost, a.cover?.paper ? `${formatInt(a.cover.paper.sheets)} лист. × ${formatMoney(a.cover.paper.price_per_sheet)} ₽` : '');
        push(`Обложка / подложка · ${printTypeLabel(a.cover?.print?.type)}`, a.cover?.print?.cost, a.cover?.print?.description || '');
      }
      if (a.cover?.lamination) push(a.cover.lamination.name, a.cover.lamination.cost, a.cover.lamination.description);
      if (a.binding) push(a.binding.name, a.binding.cost, a.binding.description);
      (a.post_processing || []).forEach(x => push(x.name, x.cost, x.description));
      if (a.assembly?.enabled) push(`Сборка +${a.assembly.rate_percentage}%`, a.assembly.cost, `база ${formatMoney(a.assembly.base)} ₽`);
      (a.logistics || []).forEach(x => push(x.name, x.cost, x.description));
    } else if (moduleId === 'calendar') {
      (a.breakdown || []).forEach(x => push(`${x.category} · ${x.name}`, x.amount, x.description));
    } else if (moduleId === 'stickers') {
      const costs = a.costs || {}, q = a.quality || {};
      push('Печать', costs.print_cost, `${formatMoney(result.selection?.area_m2)} м² × ${formatMoney(q.price_m2)} ₽/м²`);
      (a.extras || []).forEach(x => push(x.label || x.id, x.cost, x.details || ''));
    } else {
      const c = a.selected || {}, costs = c.costs || {}, areas = c.areas || {};
      push('Печать', costs.print_cost, `${formatMoney(areas.print_area_m2)} м² × ${formatMoney(c.quality?.price_m2)} ₽/м²`);
      if (Number(costs.waste_cost || 0) > 0) push('Перерасход полотна', costs.waste_cost, `${formatMoney(areas.waste_area_m2)} м²`);
      (c.postprocessing || []).forEach(x => push(x.group_label || x.label || x.id, x.cost, x.details || ''));
    }
    return rows.filter(x => Number.isFinite(x.amount));
  }

  function supplierCopyContext(moduleId, result, clientContextBuilder) {
    const base = clientContextBuilder(result) || {};
    const rows = supplierCostRows(moduleId, result);
    const a = result?.admin || {};
    let total = a.cost?.total;
    let supplier = '';
    if (moduleId === 'stickers') { total = a.costs?.supplier_cost; supplier = a.supplier?.name || ''; }
    else if (['film','banner','other'].includes(moduleId)) { total = a.selected?.costs?.supplier_cost; supplier = a.selected?.supplier?.name || ''; }
    if (!Number.isFinite(Number(total))) total = rows.reduce((sum,x)=>sum+Number(x.amount||0),0);
    const costDetails = rows.map(x => `${x.name} – ${formatMoney(x.amount)} ₽${x.description ? ` (${x.description})` : ''}`).join('\n');
    return {
      ...base,
      print_type: base.print_type ? printTypeLabel(String(base.print_type).replace(/^Печать:\s*/i,'')) : base.print_type,
      supplier,
      cost_details: costDetails,
      cost_total: `${formatMoney(total)} ₽`,
      selling_total: base.total || ` ${formatMoney(result.selling_price)} ₽`
    };
  }

  function supplierFallbackText(moduleId, result, clientContextBuilder) {
    const c = supplierCopyContext(moduleId, result, clientContextBuilder);
    const rows = supplierCostRows(moduleId, result);
    const heading = (() => {
      if (moduleId === 'sheet') return `${c.title}: ${c.format}, ${c.quantity}`;
      if (moduleId === 'notepad' || moduleId === 'brochure') return `${c.title} ${c.format}, ${c.quantity}`;
      if (moduleId === 'calendar') return `${c.title}, ${c.quantity}`;
      return `${c.title}${c.size ? `: ${c.size}` : ''}${c.quantity ? `, ${c.quantity}` : ''}`;
    })();
    const lines = [heading];
    if (c.supplier) lines.push(`Поставщик: ${c.supplier}`);
    if (moduleId === 'sheet') {
      const print = rows.find(x=>x.name.startsWith('Печать:'));
      const paper = rows.find(x=>x.name.startsWith('Бумага:'));
      if (print) lines.push(`${print.name} – ${formatMoney(print.amount)} ₽${print.description ? ` (${print.description})` : ''}`);
      if (paper) lines.push(`${paper.name} – ${formatMoney(paper.amount)} ₽`);
      rows.filter(x=>x!==print && x!==paper).forEach(x=>lines.push(`${x.name} – ${formatMoney(x.amount)} ₽`));
    } else {
      rows.forEach(x => lines.push(`${x.name} – ${formatMoney(x.amount)} ₽${x.description ? ` (${x.description})` : ''}`));
    }
    lines.push(`Итого: ${c.cost_total}`);
    return lines.filter(Boolean).join('\n');
  }

  function bindAdminCopyViews(moduleId, result, clientContextBuilder, clientFallbackBuilder) {
    const rootId = moduleId === 'stickers' ? 'stickersResult' : `${moduleId}Result`;
    const root = $(`#${rootId}`);
    if (!root || !state.admin || !result?.admin) return;
    const old = root.querySelector(`#${moduleId === 'stickers' ? 'stickers' : moduleId}CopyBtn`);
    if (old) { const control = old.closest('.copy-template-control'); (control || old).remove(); }
    const cols = $$('.admin-columns > div', root);
    if (cols.length < 2) return;
    const supplierBtnId = `${moduleId}SupplierCopyBtn`;
    const clientBtnId = `${moduleId}ClientCopyBtn`;
    const installHeading = (col, title, buttonHtml) => {
      const oldH = $('h3', col);
      if (oldH) oldH.remove();
      const head = document.createElement('div');
      head.className = 'admin-column-heading';
      head.innerHTML = `<h3>${escapeHtml(title)}</h3>${buttonHtml}`;
      col.prepend(head);
    };
    if (moduleId === 'sheet') {
      // The result adapter requires .admin-column-heading to create cost tables
      // and the 2:1 layout. Copying lives only in the upper summary panel.
      installHeading(cols[0], 'Расходы и себестоимость', '');
      installHeading(cols[1], 'Продажа, наценки и прибыль', '');
      return;
    }
    installHeading(cols[0], 'Расходы и себестоимость', copyTemplateButtonHtml(moduleId, supplierBtnId, 'supplier', 'Скопировать закупку'));
    installHeading(cols[1], 'Продажа, наценки и прибыль', copyTemplateButtonHtml(moduleId, clientBtnId, 'client', 'Скопировать для клиента'));
    bindCopyTemplateControl(moduleId, supplierBtnId, result, r => supplierCopyContext(moduleId, r, clientContextBuilder), r => supplierFallbackText(moduleId, r, clientContextBuilder), 'supplier');
    bindCopyTemplateControl(moduleId, clientBtnId, result, clientContextBuilder, clientFallbackBuilder, 'client');
  }

  function prettyBytes(n) {
    n = Number(n || 0);
    if (n < 1024) return `${n} Б`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} КБ`;
    return `${(n / 1024 / 1024).toFixed(1)} МБ`;
  }

  // Иконки интерфейса (линейные, 24×24, цвет — currentColor). Единственный источник:
  // меню, главная и шапка берут их отсюда; в разметке — <span data-icon="имя"></span>.
  const ICON_PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v12h14V9"/><path d="M10 21v-6h4v6"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    sheet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    notepad: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 2v4M15 2v4M9 11h6M9 15h4"/>',
    brochure: '<path d="M12 6c-2-1.5-5-2-8-2v15c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v15"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5M16 4v5"/>',
    banner: '<rect x="2" y="6" width="20" height="11" rx="2"/><path d="M6 17v4M18 17v4"/><circle cx="5" cy="9" r=".5"/><circle cx="19" cy="9" r=".5"/>',
    other: '<path d="m12 3 9 9-9 9-9-9z"/>',
    stickers: '<path d="M15 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h7l8-8V6a3 3 0 0 0-3-3z"/><path d="M13 21v-5a3 3 0 0 1 3-3h5"/>',
    config: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    versions: '<path d="M6 3v12"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    backups: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    updates: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5M5 12h11"/>',
    login: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l5-5-5-5M15 12H4"/>',
  };
  function icon(name, size = 18) {
    const paths = ICON_PATHS[name];
    if (!paths) return '';
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
  }
  function renderIcons(root = document) {
    for (const el of root.querySelectorAll('[data-icon]')) {
      if (!el.firstElementChild) el.innerHTML = icon(el.dataset.icon, Number(el.dataset.iconSize) || 18);
    }
  }
  function applyAccess() {
    $$('.admin-only').forEach(el => el.classList.toggle('hidden', !state.admin));
    // Плашка режима: гость — «Менеджер · Войти» (открывает вход), после входа — меню режима.
    const btn = $('#accessButton');
    btn.dataset.mode = state.adminAuthenticated ? (state.admin ? 'admin' : 'manager') : 'guest';
    $('#accessButtonLabel').innerHTML = state.admin ? '<span class="mode-pill-long">Администратор</span><span class="mode-pill-short">Админ</span>' : 'Менеджер';
    $('#accessButtonAction').hidden = state.adminAuthenticated;
    $('#accessButtonChevron').hidden = !state.adminAuthenticated;
    btn.setAttribute('aria-haspopup', state.adminAuthenticated ? 'menu' : 'false');
    btn.setAttribute('aria-label', state.adminAuthenticated ? `Режим: ${state.admin ? 'администратор' : 'менеджер'}. Открыть меню режима` : 'Режим: менеджер. Войти как администратор');
    $('#switchToManager')?.setAttribute('aria-checked', String(!state.admin));
    $('#switchToAdmin')?.setAttribute('aria-checked', String(state.admin));
    if (!state.adminAuthenticated) closeModeMenu();
    if (!state.admin && ['config','versions','backups','updates','system'].includes(state.currentView)) showView('home');
    clearSheetAccess();
    // Never leave administrator-only notepad numbers visible during a role switch.
    if (!state.admin) {
      state.notepadAutoRequestId = (state.notepadAutoRequestId || 0) + 1;
      const panel = $('#view-notepad .v2-shared-aside');
      panel?.classList.remove('notepad-has-cost');
      const costBox = panel?.querySelector('.notepad-side-cost');
      if (costBox) { costBox.hidden = true; costBox.replaceChildren(); }
      $('#notepadResult')?.replaceChildren();
    }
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
    renderHomeDashboard();
  }

  // Recent navigation only. No prices, parameters or client details are persisted.
  const HOME_RECENT_KEY = 'calculator-v2-recent-modules';
  const HOME_MODULES = ['sheet','notepad','brochure','calendar','film','banner','other','stickers'];
  const HOME_DESCRIPTIONS = {
    sheet:'Листовки, визитки и листовая печать', notepad:'Обложки, блоки и пружины',
    brochure:'Многостраничная полиграфия', calendar:'Настенные и квартальные календари',
    film:'Печать на плёнке', banner:'Баннерная продукция',
    other:'Другие широкоформатные изделия', stickers:'Наклейки и стикеры'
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
  }

  function renderModules(catalog) {
    const root = $('#sidebarModules');
    if (!root) return;
    const groups = catalog?.groups || [];
    const supported = new Set(['sheet','notepad','brochure','calendar','film','banner','other','stickers']);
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
    const map = { sheet:'sheet', notepad:'notepad', brochure:'brochure', calendar:'calendar', film:'film', banner:'banner', other:'other', stickers:'stickers' };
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
      if (name === 'system') loadSystem();
    }
  }


  // Меню режима у плашки в шапке.
  function openModeMenu() {
    if (!state.adminAuthenticated) return;
    const menu = $('#modeMenu');
    menu.hidden = false;
    $('#accessButton').setAttribute('aria-expanded', 'true');
    (menu.querySelector('[aria-checked="true"]') || menu.querySelector('.ds-menu-item'))?.focus();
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
  // ───────── Calculation history ─────────
  const historyModuleLabel = id => COPY_TEMPLATE_MODULES[id]?.label || id;
  const historyMoney = value => value === null || value === undefined ? '—' : `${formatMoney(value)} ₽`;
  let historySearchTimer = null;

  async function loadHistory(page = 1) {
    const root = $('#historyTable');
    if (!root) return;
    const select = $('#historyModule');
    if (select && select.options.length <= 1) {
      select.insertAdjacentHTML('beforeend', Object.entries(COPY_TEMPLATE_MODULES).map(([id, m]) => `<option value="${escapeHtml(id)}">${escapeHtml(m.label)}</option>`).join(''));
    }
    const q = $('#historySearch')?.value.trim() || '';
    const module = select?.value || '';
    const requestId = state.historyRequestId = (state.historyRequestId || 0) + 1;
    try {
      const data = await api('history.list', { query:`page=${page}&q=${encodeURIComponent(q)}&module=${encodeURIComponent(module)}` });
      if (requestId !== state.historyRequestId) return;
      state.historyPage = data.page; state.historyPages = data.pages; state.historyStale = false;
      root.innerHTML = data.items.length ? `<div class="admin-table-wrap"><table class="admin-table history-table"><thead><tr><th>№</th><th>Когда</th><th>Калькулятор</th><th class="is-wide">Что считали</th><th class="is-num">Сумма</th><th>Прайс</th></tr></thead><tbody>${data.items.map(item => `<tr data-history-id="${item.id}" tabindex="0" title="Открыть расчёт ${escapeHtml(item.number)}">
          <td class="is-num"><strong>${item.id}</strong></td>
          <td class="is-num">${escapeHtml(adminDateTime(item.created_at))}</td>
          <td>${escapeHtml(historyModuleLabel(item.module))}</td>
          <td class="is-wide">${escapeHtml(item.summary)}</td>
          <td class="is-num"><strong>${historyMoney(item.selling_price)}</strong></td>
          <td>${item.prices_updated_since ? `<span class="admin-status is-warn" title="После этого расчёта публиковались новые редакции прайса">Обновлялся</span>` : '<span class="admin-status is-ok">Тот же</span>'}</td>
        </tr>`).join('')}</tbody></table></div>`
        : `<div class="admin-empty">${q || module ? '<strong>Ничего не найдено</strong><span>Измените запрос или выберите другой калькулятор.</span>' : '<strong>Расчётов пока нет</strong><span>Посчитайте заказ в любом калькуляторе и скопируйте текст для клиента — расчёт появится здесь с номером.</span>'}</div>`;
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
      $('#historyDialogTitle').textContent = `Расчёт ${item.number}`;
      $('#historyDialogMeta').textContent = `${historyModuleLabel(item.module)}, ${adminDateTime(item.created_at)}`;
      $('#historyDialogFacts').innerHTML = [
        ['Сумма для клиента', historyMoney(item.selling_price)],
        ['Редакция прайса', `№ ${item.config_version}${item.prices_updated_since ? ' (с тех пор обновлялся)' : ''}`],
        ['Посчитано в режиме', item.mode === 'admin' ? 'Администратор' : 'Менеджер'],
      ].map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
      $('#historyDialogText').textContent = item.copied_text;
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
      box.innerHTML = `<strong>Сейчас: ${historyMoney(c.selling_price_now)}</strong><span>${escapeHtml(verdict)} Расчёт повторён с теми же параметрами по редакции прайса №\u00a0${c.config_version_now}.</span>`;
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
    $('#historyPrev')?.addEventListener('click', () => loadHistory((state.historyPage || 1) - 1));
    $('#historyNext')?.addEventListener('click', () => loadHistory((state.historyPage || 1) + 1));
    $('#historyDialogClose')?.addEventListener('click', () => $('#historyDialog').close());
    $('#historyRecalc')?.addEventListener('click', compareHistoryItem);
    $('#historyCopy')?.addEventListener('click', async () => {
      const item = state.historyItem; if (!item) return;
      const copied = await copyTextToClipboard(item.copied_text);
      flash(copied ? `Текст расчёта ${item.number} скопирован.` : 'Не удалось скопировать. Разрешите доступ к буферу обмена.', copied ? 'success' : 'error');
    });
    $('#historyDelete')?.addEventListener('click', async () => {
      const item = state.historyItem; if (!item || !state.admin) return;
      if (!confirm(`Удалить расчёт ${item.number} из истории? Это нельзя отменить.`)) return;
      try { await api('history.delete', { method:'POST', body:{ id:item.id } }); $('#historyDialog').close(); flash(`Расчёт ${item.number} удалён из истории.`); loadHistory(state.historyPage || 1); }
      catch (e) { flash(e.message, 'error'); }
    });
  }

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
    let count = 0;
    try {
      const diff = await api('config.diff', { query:`target_id=${id}` });
      count = Number(diff.diff?.count || 0);
    } catch (_) {}
    const note = prompt(`Опубликовать черновик? Изменений: ${count}.\n\nКомментарий к версии:`, 'Обновление цен и настроек');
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

  function configScopeLabel(scope) {
    return CONFIG_SCOPE_LABELS[scope] || scope;
  }

  function configFieldLabel(key) {
    if (CONFIG_LABELS[key]) return CONFIG_LABELS[key];
    return String(key)
      .replace(/_/g, ' ')
      .replace(/([a-zа-я])([A-ZА-Я])/g, '$1 $2')
      .replace(/^./, c => c.toUpperCase());
  }

  function configPathString(path) {
    return path.map((p, i) => typeof p === 'number' ? `[${p}]` : `${i ? '.' : ''}${p}`).join('');
  }

  function configEncodePath(path) {
    return encodeURIComponent(JSON.stringify(path));
  }

  function configDecodePath(value) {
    try { return JSON.parse(decodeURIComponent(value)); } catch { return []; }
  }

  function configGet(path) {
    let cur = state.configEditorData;
    for (const part of path) cur = cur?.[part];
    return cur;
  }

  function configSet(path, value) {
    if (!path.length) {
      state.configEditorData = value;
      return;
    }
    let cur = state.configEditorData;
    for (let i = 0; i < path.length - 1; i++) {
      if (!cur[path[i]] || typeof cur[path[i]] !== 'object') cur[path[i]] = typeof path[i+1] === 'number' ? [] : {};
      cur = cur[path[i]];
    }
    cur[path[path.length - 1]] = value;
  }

  function configDelete(path) {
    if (!path.length) return;
    let cur = state.configEditorData;
    for (let i = 0; i < path.length - 1; i++) { cur = cur?.[path[i]]; if (!cur) return; }
    const last = path[path.length - 1];
    if (Array.isArray(cur)) cur.splice(Number(last), 1);
    else delete cur[last];
  }

  function configIsRatio(path, key) {
    if (['TAX_RATE','tax_rate','assemblyMarkup'].includes(String(key))) return true;
    if (String(key) === 'markup') return true;
    return false;
  }

  function configUnit(path, key) {
    const full = `${configPathString(path)}.${String(key)}`.toLowerCase();
    const k = String(key).toLowerCase();
    if (configIsRatio(path, key)) return '%';
    if (path.includes('PAPER_TYPES')) return '₽/лист';
    if (k === 'price_m2') return '₽/м²';
    if (k.includes('price') || k.includes('cost')) return '₽';
    if (k.endsWith('_mm') || ['width','height','bleed'].includes(k)) return 'мм';
    if (k.includes('lead_time_days')) return 'дн.';
    if (k.includes('quantity') || k.includes('pages') || k.includes('sheets') || k.includes('blocks')) return 'шт.';
    if (full.includes('roll_widths')) return 'мм';
    return '';
  }

  function configNumericMin(path, key) {
    const k = String(key).toLowerCase();
    if (k === 'priority') return null;
    if (configIsRatio(path, key)) return 0;
    if (/(price|cost|width|height|quantity|pages|sheets|blocks|step|reserve|offset|tax|markup|max)/.test(k)) return 0;
    return null;
  }

  function configPrimitiveArray(arr) {
    return arr.every(v => v === null || ['string','number','boolean'].includes(typeof v));
  }

  function configScalarObject(obj) {
    const values = Object.values(obj);
    return values.length > 0 && values.every(v => v === null || ['string','number','boolean'].includes(typeof v));
  }

  function configSearchMatches(value, path, query) {
    if (!query) return true;
    const q = query.toLowerCase();
    const key = path.length ? String(path[path.length - 1]) : '';
    if (`${configFieldLabel(key)} ${configPathString(path)} ${key}`.toLowerCase().includes(q)) return true;
    if (value === null || typeof value !== 'object') return String(value ?? '').toLowerCase().includes(q);
    if (Array.isArray(value)) return value.some((v, i) => configSearchMatches(v, [...path, i], q));
    return Object.entries(value).some(([k, v]) => configSearchMatches(v, [...path, k], q));
  }

  function configDefaultFrom(value) {
    if (Array.isArray(value)) return [];
    if (value && typeof value === 'object') {
      const out = {};
      Object.entries(value).forEach(([k, v]) => { out[k] = configDefaultFrom(v); });
      return out;
    }
    if (typeof value === 'number') return 0;
    if (typeof value === 'boolean') return false;
    if (typeof value === 'string') return '';
    return null;
  }

  function renderConfigScalar(value, path, key, editable) {
    const fullPath = [...path, key];
    const encoded = configEncodePath(fullPath);
    const label = configFieldLabel(key);
    const pathText = configPathString(fullPath);
    const unit = configUnit(path, key);
    const disabled = editable ? '' : ' disabled';
    let control = '';

    if (typeof value === 'boolean') {
      control = `<label class="config-bool"><input type="checkbox" data-config-input="bool" data-path="${encoded}" ${value ? 'checked' : ''}${disabled}><span>${value ? 'Да' : 'Нет'}</span></label>`;
    } else if (typeof value === 'number' || value === null && String(key) === 'max') {
      const ratio = configIsRatio(path, key);
      const display = value === null ? '' : (ratio ? Number(value) * 100 : value);
      const min = configNumericMin(path, key);
      control = `<div class="config-number-wrap"><input type="number" step="${ratio ? '0.1' : 'any'}" ${min !== null ? `min="${min}"` : ''} value="${escapeHtml(display)}" data-config-input="number" data-nullable="${value === null ? '1' : '0'}" data-ratio="${ratio ? '1' : '0'}" data-path="${encoded}"${disabled}>${unit ? `<span class="config-unit">${escapeHtml(unit)}</span>` : ''}</div>`;
    } else {
      control = `<input type="text" value="${escapeHtml(value ?? '')}" data-config-input="string" data-path="${encoded}"${disabled}>`;
    }

    return `<div class="config-field-row" data-config-searchable><div class="config-field-label"><strong>${escapeHtml(label)}</strong><span>${escapeHtml(pathText)}</span></div><div class="config-field-input">${control}</div></div>`;
  }

  function renderConfigScalarMap(obj, path, editable, query) {
    const rows = Object.entries(obj).filter(([k,v]) => configSearchMatches(v, [...path,k], query)).map(([k, v]) => {
      const encodedParent = configEncodePath(path);
      const valPath = configEncodePath([...path, k]);
      const unit = configUnit(path, k);
      const ratio = configIsRatio(path, k);
      const disabled = editable ? '' : ' disabled';
      let control;
      if (typeof v === 'boolean') {
        control = `<label class="config-bool"><input type="checkbox" data-config-input="bool" data-path="${valPath}" ${v ? 'checked' : ''}${disabled}><span>${v ? 'Да' : 'Нет'}</span></label>`;
      } else if (typeof v === 'number' || v === null) {
        const display = v === null ? '' : (ratio ? Number(v) * 100 : v);
        control = `<div class="config-number-wrap"><input type="number" step="${ratio ? '0.1':'any'}" value="${escapeHtml(display)}" data-config-input="number" data-nullable="${v === null ? '1':'0'}" data-ratio="${ratio ? '1':'0'}" data-path="${valPath}"${disabled}>${unit ? `<span class="config-unit">${escapeHtml(unit)}</span>`:''}</div>`;
      } else {
        control = `<input type="text" value="${escapeHtml(v ?? '')}" data-config-input="string" data-path="${valPath}"${disabled}>`;
      }
      return `<div class="config-object-entry" data-config-searchable><div class="config-object-entry-key">${escapeHtml(k)}</div><div class="config-field-input">${control}${editable ? `<button class="btn danger small" type="button" data-config-remove-key="${escapeHtml(k)}" data-parent-path="${encodedParent}" style="margin-top:6px">Удалить</button>`:''}</div></div>`;
    }).join('');
    return `<div class="config-object-map">${rows || '<div class="muted">Ничего не найдено.</div>'}${editable ? `<button class="btn secondary small" type="button" data-config-add-key data-parent-path="${configEncodePath(path)}">+ Добавить позицию</button>`:''}</div>`;
  }

  function renderConfigArray(arr, path, editable, query, depth) {
    if (configPrimitiveArray(arr)) {
      const encoded = configEncodePath(path);
      const value = arr.map(v => String(v ?? '')).join(', ');
      return `<div class="config-field-row" data-config-searchable><div class="config-field-label"><strong>${escapeHtml(configFieldLabel(path[path.length-1] ?? 'Список'))}</strong><span>${escapeHtml(configPathString(path))}</span></div><div class="config-field-input"><textarea rows="2" data-config-input="array" data-numeric-array="${options.numeric || path.at(-1) === 'roll_widths' ? '1' : '0'}" data-path="${encoded}"${editable ? '' : ' disabled'}>${escapeHtml(value)}</textarea><div class="hint">Значения через запятую.</div></div></div>`;
    }

    const items = arr.map((item, index) => {
      if (!configSearchMatches(item, [...path,index], query)) return '';
      const body = renderConfigNode(item, [...path,index], editable, query, depth + 1, `#${index + 1}`);
      return `<div class="config-array-item">${editable ? `<button class="btn danger small" type="button" data-config-remove-item data-path="${configEncodePath([...path,index])}">Удалить</button>`:''}${body}</div>`;
    }).join('');
    const sample = arr[0];
    return `<div class="config-array"><div class="config-array-head"><strong>${escapeHtml(configFieldLabel(path[path.length-1] ?? 'Список'))}</strong>${editable ? `<button class="btn secondary small" type="button" data-config-add-item data-path="${configEncodePath(path)}">+ Добавить</button>`:''}</div><div class="config-array-items">${items || '<div class="muted">Ничего не найдено.</div>'}</div></div>`;
  }

  function renderConfigNode(value, path, editable, query, depth = 0, forcedTitle = '') {
    if (value === null || typeof value !== 'object') {
      const parent = path.slice(0,-1);
      return renderConfigScalar(value, parent, path[path.length-1] ?? 'value', editable);
    }
    if (Array.isArray(value)) return renderConfigArray(value, path, editable, query, depth);

    if (configScalarObject(value) && depth > 0) return renderConfigScalarMap(value, path, editable, query);

    const key = path[path.length - 1] ?? state.configEditorScope;
    const title = forcedTitle || configFieldLabel(key);
    const entries = Object.entries(value).filter(([k,v]) => configSearchMatches(v, [...path,k], query));
    const body = entries.map(([k,v]) => {
      if (v !== null && typeof v === 'object') return renderConfigNode(v, [...path,k], editable, query, depth + 1);
      return renderConfigScalar(v, path, k, editable);
    }).join('');
    if (!body && query) return '';
    return `<details class="config-section" ${depth < 1 ? 'open' : ''} data-config-searchable><summary><span>${escapeHtml(title)}</span><span class="muted">${escapeHtml(configPathString(path))}</span></summary><div class="config-section-body">${body || '<div class="muted">Нет параметров.</div>'}</div></details>`;
  }

  function removePaperReferences(node, paperName, parentKey = '') {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      if (parentKey === 'allowedPaperTypes') {
        for (let i = node.length - 1; i >= 0; i--) if (node[i] === paperName) node.splice(i,1);
      } else node.forEach(item => removePaperReferences(item, paperName, parentKey));
      return;
    }
    Object.entries(node).forEach(([key,val]) => {
      if (key === 'defaultPaperType' && val === paperName) node[key] = null;
      else if (key === 'allowedPaperTypes' && Array.isArray(val)) node[key] = val.filter(x => x !== paperName);
      else removePaperReferences(val, paperName, key);
    });
  }

  function digitalConfigChanged() {
    renderStructuredConfig();
    configMarkDirty();
  }

  function bindDigitalConfigActions() {
    $$('[data-config-action]', $('#configStructuredEditor') || document).forEach(btn => btn.addEventListener('click', () => {
      if (!state.configEditorEditable) return;
      const action = btn.dataset.configAction;
      const key = btn.dataset.key || '';
      const digital = state.configEditorData || {};
      const services = state.configEditorScope === 'digital' ? (digital.SERVICES ||= {}) : {};
      const markupRoot = state.configEditorScope === 'wideformat' ? digital.calculation : digital;
      const markupKey = state.configEditorScope === 'wideformat' ? 'markup_thresholds' : 'MARKUP_THRESHOLDS';
      if (action === 'add-paper-group') {
        const label = (prompt('Название группы бумаги:') || '').trim();
        if (!label) return;
        digital.PAPER_GROUPS ||= {};
        const id = 'group_' + Date.now().toString(36);
        digital.PAPER_GROUPS[id] = {label, sortOrder: Object.keys(digital.PAPER_GROUPS).length * 10 + 10};
        digitalConfigChanged(); return;
      }
      if (action === 'delete-paper-group') {
        const used = Object.keys(digital.PAPER_TYPES || {}).some(name => digital.PAPER_DETAILS?.[name]?.group === key);
        if (used) { flash('Сначала перенесите бумаги этой группы в другую группу.', 'error'); return; }
        delete digital.PAPER_GROUPS?.[key];
        digitalConfigChanged(); return;
      }
      if (action === 'add-paper') {
        const name = (prompt('Название бумаги:') || '').trim();
        if (!name) return;
        digital.PAPER_TYPES ||= {};
        if (Object.prototype.hasOwnProperty.call(digital.PAPER_TYPES, name)) { flash('Такая бумага уже существует.', 'error'); return; }
        digital.PAPER_TYPES[name] = 0;
        digital.PAPER_DETAILS ||= {};
        digital.PAPER_DETAILS[name] = {group:Object.keys(digital.PAPER_GROUPS || {})[0] || 'other',density:null};
        digitalConfigChanged(); return;
      }
      if (action === 'delete-paper') {
        if (!key || !digital.PAPER_TYPES || !Object.prototype.hasOwnProperty.call(digital.PAPER_TYPES, key)) return;
        if (!confirm(`Удалить бумагу «${key}»? Она также будет удалена из связанных списков.`)) return;
        delete digital.PAPER_TYPES[key];
        delete digital.PAPER_DETAILS?.[key];
        removePaperReferences(digital, key);
        digitalConfigChanged(); return;
      }
      if (action === 'add-print-tier') {
        const tier = (prompt('Диапазон тиража, например 200-500 или >500:') || '').trim();
        if (!tier) return;
        digital.PRINT_PRICES ||= {};
        const modes = Object.keys(digital.PRINT_PRICES);
        if (!modes.length) { flash('Сначала добавьте тип печати.', 'error'); return; }
        if (modes.some(m => Object.prototype.hasOwnProperty.call(digital.PRINT_PRICES[m] || {}, tier))) { flash('Такой диапазон уже существует.', 'error'); return; }
        modes.forEach(m => { digital.PRINT_PRICES[m] ||= {}; digital.PRINT_PRICES[m][tier] = 0; });
        digitalConfigChanged(); return;
      }
      if (action === 'delete-print-tier') {
        if (!key || !confirm(`Удалить диапазон «${key}» из всех типов печати?`)) return;
        Object.values(digital.PRINT_PRICES || {}).forEach(mode => { if (mode && typeof mode === 'object') delete mode[key]; });
        digitalConfigChanged(); return;
      }
      if (action === 'add-print-mode') {
        const mode = (prompt('Название типа печати, например 4+0:') || '').trim();
        if (!mode) return;
        digital.PRINT_PRICES ||= {};
        if (Object.prototype.hasOwnProperty.call(digital.PRINT_PRICES, mode)) { flash('Такой тип печати уже существует.', 'error'); return; }
        const tiers = [...new Set(Object.values(digital.PRINT_PRICES).flatMap(v => Object.keys(v || {})))];
        digital.PRINT_PRICES[mode] = Object.fromEntries(tiers.map(t => [t,0]));
        digitalConfigChanged(); return;
      }
      if (action === 'delete-print-mode') {
        if (!key || !confirm(`Удалить тип печати «${key}» со всеми его ценами?`)) return;
        delete digital.PRINT_PRICES?.[key];
        digitalConfigChanged(); return;
      }
      if (action === 'add-format') {
        const name = (prompt('Название формата:') || '').trim();
        if (!name) return;
        services.PRODUCT_FORMATS ||= {};
        if (Object.prototype.hasOwnProperty.call(services.PRODUCT_FORMATS, name)) { flash('Такой формат уже существует.', 'error'); return; }
        const existing = Object.entries(services.PRODUCT_FORMATS)
          .filter(([formatName]) => formatName !== 'Кастомный')
          .map(([formatName, row], index) => formatOrderValue(formatName, row, index))
          .filter(Number.isFinite);
        const nextSortOrder = existing.length ? Math.ceil((Math.max(...existing) + 10) / 10) * 10 : 10;
        services.PRODUCT_FORMATS[name] = { pieces:1, minQuantity:1, width:null, height:null, unit:'mm', modules:['sheet'], defaultPaperType:null, allowedPaperTypes:Object.keys(digital.PAPER_TYPES || {}), sortOrder: nextSortOrder };
        digitalConfigChanged(); return;
      }
      if (action === 'delete-format') {
        if (!key || !confirm(`Удалить формат «${key}»?`)) return;
        delete services.PRODUCT_FORMATS?.[key];
        digitalConfigChanged(); return;
      }
      if (action === 'add-service') {
        const group = btn.dataset.group;
        const name = (prompt(group === 'LOGISTICS' ? 'Название услуги:' : 'Название постобработки:') || '').trim();
        if (!group || !name) return;
        services[group] ||= {};
        if (Object.prototype.hasOwnProperty.call(services[group], name)) { flash('Такая позиция уже существует.', 'error'); return; }
        services[group][name] = { price:0, modules:['sheet'], type: group === 'LOGISTICS' ? 'fixed' : 'per_piece', unit: group === 'LOGISTICS' ? 'заказ' : 'шт' };
        digitalConfigChanged(); return;
      }
      if (action === 'delete-service') {
        const [group,name] = key.split('::');
        if (!group || !name || !confirm(`Удалить позицию «${name}»?`)) return;
        delete services[group]?.[name];
        digitalConfigChanged(); return;
      }
      if (action === 'add-markup-tier') {
        markupRoot[markupKey] ||= [];
        markupRoot[markupKey].push({max:null,markup:0});
        digitalConfigChanged(); return;
      }
      if (action === 'delete-markup-tier') {
        const i = Number(key);
        if (!Number.isInteger(i) || !markupRoot[markupKey]?.[i]) return;
        if (!confirm('Удалить этот диапазон наценки?')) return;
        markupRoot[markupKey].splice(i,1);
        digitalConfigChanged();
      }
    }));
  }


  function configDirty() {
    return state.currentView === 'config' && state.configEditorData && JSON.stringify(state.configEditorData) !== JSON.stringify(state.configEditorOriginal);
  }

  // Counts changed leaf values between two config trees (added/removed keys count once each).
  function configChangeCount(a, b, limit = 999) {
    let count = 0;
    const walk = (x, y) => {
      if (count >= limit) return;
      const xo = x && typeof x === 'object', yo = y && typeof y === 'object';
      if (!xo || !yo || Array.isArray(x) !== Array.isArray(y)) { if (JSON.stringify(x) !== JSON.stringify(y)) count++; return; }
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
        if (!(k in x) || !(k in y)) { count++; continue; }
        walk(x[k], y[k]);
      }
    };
    walk(a, b);
    return count;
  }

  function ruPlural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    return m10 === 1 && m100 !== 11 ? one : (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many);
  }

  function configMarkDirty() {
    $('#configEditor').value = JSON.stringify(state.configEditorData, null, 2);
    const dirty = JSON.stringify(state.configEditorData) !== JSON.stringify(state.configEditorOriginal);
    const status = $('#configEditorStatus');
    if (status) {
      $('#saveConfigBtn').disabled = !state.configEditorEditable || !dirty;
      const n = dirty ? Math.max(1, configChangeCount(state.configEditorOriginal, state.configEditorData)) : 0;
      status.textContent = dirty ? `Не сохранено: ${n} ${ruPlural(n, 'изменение', 'изменения', 'изменений')}` : 'Изменений нет';
      status.classList.toggle('is-dirty', dirty);
      status.closest('.config-sticky-actions')?.classList.toggle('is-dirty', dirty);
    }
  }

  function bindStructuredConfigInputs() {
    $$('[data-config-input]').forEach(el => {
      const eventName = el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(eventName, () => {
        const path = configDecodePath(el.dataset.path || '');
        const kind = el.dataset.configInput;
        let value;
        if (kind === 'bool') {
          value = el.checked;
          const span = el.parentElement?.querySelector('span'); if (span) span.textContent = value ? 'Включено' : 'Выключено';
        } else if (kind === 'number') {
          if (el.value.trim() === '' && el.dataset.nullable === '1') value = null;
          else {
            value = Number(el.value);
            if (!Number.isFinite(value)) return;
            if (el.dataset.ratio === '1') value /= 100;
          }
        } else if (kind === 'array') {
          const old = configGet(path);
          const parts = el.value.split(',').map(x => x.trim()).filter(x => x !== '');
          const numeric = el.dataset.numericArray === '1' || Array.isArray(old) && old.length > 0 && old.every(x => typeof x === 'number');
          const boolean = Array.isArray(old) && old.length > 0 && old.every(x => typeof x === 'boolean');
          value = numeric ? parts.map(Number).filter(Number.isFinite) : boolean ? parts.map(x => /^(1|true|да)$/i.test(x)) : parts;
        } else value = el.value;
        if (state.configEditorScope === 'wideformat' && path.at(-1) === 'supplier_id' && configGet(path) !== value) {
          if (path.includes('variants')) {
            configDelete([...path.slice(0,-1),'offer_codes']);
            configDelete([...path.slice(0,-1),'offer_code_prefix']);
          } else if (path.includes('offers')) {
            const code=configGet([...path.slice(0,-1),'code']);
            if (wideCodeUsed(code) && !confirm('Смена поставщика удалит привязки этого предложения к прежним вариантам ламинации. Продолжить?')) { el.value=configGet(path); return; }
            removeWideCodes([code]);
          }
          configSet(path,value);
          renderStructuredConfig();
          configMarkDirty();
          return;
        }
        configSet(path, value);
        if (state.configEditorScope === 'wideformat' && path.at(-1) === 'roll_widths'  && path.includes('variants')) {
          configSet([...path.slice(0,-1),'roll_width_source'],value.length ? 'own' : 'print_layout');
        }
        configMarkDirty();
      });
    });

    $$('[data-config-multichoice]').forEach(el => el.addEventListener('change', () => {
      if (!state.configEditorEditable) return;
      const path = configDecodePath(el.dataset.path || '');
      const current = Array.isArray(configGet(path)) ? [...configGet(path)] : [];
      const value = el.value;
      const next = el.checked ? [...new Set([...current, value])] : current.filter(x => x !== value);
      configSet(path, next);
      el.closest('.config-choice')?.classList.toggle('active', el.checked);
      configMarkDirty();
    }));

    $$('[data-config-remove-item]').forEach(btn => btn.addEventListener('click', () => {
      if (!state.configEditorEditable) return;
      configDelete(configDecodePath(btn.dataset.path || ''));
      renderStructuredConfig(); configMarkDirty();
    }));

    $$('[data-config-add-item]').forEach(btn => btn.addEventListener('click', () => {
      if (!state.configEditorEditable) return;
      const path = configDecodePath(btn.dataset.path || '');
      const arr = configGet(path);
      if (!Array.isArray(arr)) return;
      const sample = arr.length ? arr[arr.length - 1] : {};
      arr.push(configDefaultFrom(sample));
      renderStructuredConfig(); configMarkDirty();
    }));

    $$('[data-config-remove-key]').forEach(btn => btn.addEventListener('click', () => {
      if (!state.configEditorEditable) return;
      const parent = configGet(configDecodePath(btn.dataset.parentPath || ''));
      const key = btn.dataset.configRemoveKey;
      if (!parent || typeof parent !== 'object' || !key) return;
      if (!confirm(`Удалить позицию «${key}»?`)) return;
      delete parent[key];
      renderStructuredConfig(); configMarkDirty();
    }));

    $$('[data-config-add-key]').forEach(btn => btn.addEventListener('click', () => {
      if (!state.configEditorEditable) return;
      const path = configDecodePath(btn.dataset.parentPath || '');
      const parent = configGet(path);
      if (!parent || typeof parent !== 'object' || Array.isArray(parent)) return;
      const key = prompt('Название новой позиции:');
      if (!key || Object.prototype.hasOwnProperty.call(parent, key)) return;
      const sample = Object.values(parent)[0];
      parent[key] = typeof sample === 'number' ? 0 : typeof sample === 'boolean' ? false : '';
      renderStructuredConfig(); configMarkDirty();
    }));
  }


  const CONFIG_UI_SECTIONS = {
    digital: [
      ['paper','Бумага'], ['sheet','Листовая продукция'], ['print','Цены печати'], ['formats','Форматы'], ['postpress','Постпечатная обработка'],
      ['logistics','Доп. услуги'], ['markup','Наценки'], ['calendar','Календари'], ['deadlines','Сроки изготовления']
    ],
    wideformat: [
      ['suppliers','Поставщики'], ['plenka','Плёнка'], ['banner','Баннеры'], ['other','Прочее'],
      ['stickers','Стикеры'], ['operations','Постобработка'], ['technology','Наценки и технология'], ['deadlines','Сроки изготовления']
    ],
    copy_templates: Object.entries(COPY_TEMPLATE_MODULES).map(([id,m]) => [id,m.label])
  };
  state.configUiSection = 'paper';

  function configDisplayNumber(value, ratio = false) {
    if (value === null || value === undefined || value === '') return '';
    const n = Number(value) * (ratio ? 100 : 1);
    if (!Number.isFinite(n)) return value;
    return String(Number(n.toFixed(6)));
  }

  function cleanConfigInput(path, options = {}) {
    const value = configGet(path);
    const editable = state.configEditorEditable;
    const encoded = configEncodePath(path);
    const disabled = editable ? '' : ' disabled';
    const kind = options.kind || (typeof value === 'boolean' ? 'bool' : typeof value === 'number' || value === null && options.numeric ? 'number' : Array.isArray(value) ? 'array' : 'string');
    const ratio = !!options.ratio;
    const unit = options.unit || '';
    if (kind === 'bool') {
      return `<label class="config-clean-switch"><input type="checkbox" data-config-input="bool" data-path="${encoded}" ${value ? 'checked' : ''}${disabled}><span>${value ? 'Включено' : 'Выключено'}</span></label>`;
    }
    if (kind === 'array') {
      return `<div class="config-number-wrap"><input type="text" value="${escapeHtml((value || []).join(', '))}" data-config-input="array" data-numeric-array="${options.numeric || path.at(-1) === 'roll_widths' ? '1' : '0'}" data-path="${encoded}"${disabled}>${unit ? `<span class="config-unit">${escapeHtml(unit)}</span>` : ''}</div>`;
    }
    if (kind === 'select') {
      const opts = (options.options || []).map(o => {
        const ov = typeof o === 'object' ? o.value : o;
        const ol = typeof o === 'object' ? o.label : o;
        return `<option value="${escapeHtml(ov)}" ${String(value) === String(ov) ? 'selected' : ''}>${escapeHtml(ol)}</option>`;
      }).join('');
      return `<select data-config-input="string" data-path="${encoded}"${disabled}>${opts}</select>`;
    }
    if (kind === 'number') {
      const min = Object.hasOwn(options, 'min') ? options.min : 0;
      return `<div class="config-number-wrap"><input type="number" ${!options.nullable && value !== null && value !== undefined ? 'required' : ''} step="${options.step || (ratio ? '0.1' : 'any')}" ${min === null ? '' : `min="${min}"`} value="${escapeHtml(configDisplayNumber(value, ratio))}" data-config-input="number" data-ratio="${ratio ? '1' : '0'}" data-nullable="${options.nullable ? '1':'0'}" data-path="${encoded}"${disabled}>${unit ? `<span class="config-unit">${escapeHtml(unit)}</span>` : ''}</div>`;
    }
    return `<input type="text" value="${escapeHtml(value ?? '')}" data-config-input="string" data-path="${encoded}"${disabled}>`;
  }

  function cleanField(label, path, options = {}) {
    const search = `${label} ${String(configGet(path) ?? '')}`.toLowerCase();
    return `<div class="config-clean-field" data-config-search-text="${escapeHtml(search)}"><div class="config-clean-label"><strong>${escapeHtml(label)}</strong></div><div>${cleanConfigInput(path, options)}</div>${options.help ? `<small class="hint">${escapeHtml(options.help)}</small>`:''}</div>`;
  }

  // A card's own actions (add a row, delete the group) always sit in its header, on the right.
  function cleanCard(title, body, subtitle = '', actions = '') {
    return `<section class="config-clean-card" data-config-search-text="${escapeHtml(`${title} ${subtitle}`.toLowerCase())}"><div class="config-clean-card-head"><div><h3>${escapeHtml(title)}</h3>${subtitle ? `<p>${escapeHtml(subtitle)}</p>`:''}</div>${actions ? `<div class="config-card-actions">${actions}</div>` : ''}</div><div class="config-clean-card-body">${body}</div></section>`;
  }

  const DIGITAL_MODULE_OPTIONS = [
    { id:'sheet', label:'Листовая продукция' },
    { id:'notepad', label:'Блокноты' },
    { id:'brochure', label:'Брошюры' }
  ];
  // Short labels for dense tables; the column header names the full meaning.
  const DIGITAL_MODULE_SHORT = [
    { id:'sheet', label:'Листовая' },
    { id:'notepad', label:'Блокноты' },
    { id:'brochure', label:'Брошюры' }
  ];

  const SERVICE_TYPE_OPTIONS = [
    { id:'per_sheet', label:'За лист SRA3' },
    { id:'per_piece', label:'За изделие' },
    { id:'per_corner', label:'За угол' },
    { id:'fixed', label:'За заказ' }
  ];

  function cleanMultiChoice(path, options, className = '') {
    const selected = Array.isArray(configGet(path)) ? configGet(path) : [];
    const encoded = configEncodePath(path);
    return `<div class="config-choice-grid ${className}">${options.map(o => {
      const item = typeof o === 'object' ? o : {id:o,label:o};
      const active = selected.includes(item.id);
      return `<label class="config-choice ${active ? 'active':''}"><input type="checkbox" data-config-multichoice="1" data-path="${encoded}" value="${escapeHtml(item.id)}" ${active ? 'checked':''} ${state.configEditorEditable ? '' : 'disabled'}><span>${escapeHtml(item.label)}</span></label>`;
    }).join('')}</div>`;
  }


  function paperPicker(path, variant = 'grid') {
    const papers = Object.keys(state.configEditorData?.PAPER_TYPES || {}).map(name => ({id:name,label:name}));
    return cleanMultiChoice(path, papers, variant === 'inline' ? 'paper-options inline-list' : 'paper-options');
  }

  function deleteButton(action, key, label = 'Удалить') {
    if (!state.configEditorEditable) return '';
    return `<button class="config-icon-btn danger" type="button" data-config-action="${escapeHtml(action)}" data-key="${escapeHtml(key)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label + ' · ' + key)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button>`;
  }

  function renderSheetConfig() {
    return cleanCard('Тираж', cleanField('Предустановленные тиражи', ['SHEET_OPTIONS','quantityPresets'], {kind:'array',help:'Положительные целые числа через запятую. Порядок сохраняется. Пустой список убирает кнопки тиража.'}));
  }

  function renderDigitalPaper() {
    const data = state.configEditorData || {};
    const groups = Object.entries(data.PAPER_GROUPS || {}).sort((a,b) => Number(a[1].sortOrder || 0) - Number(b[1].sortOrder || 0));
    const options = groups.map(([id,g]) => ({value:id,label:g.label}));
    const groupRows = groups.map(([id]) => [
      cleanConfigInput(['PAPER_GROUPS',id,'label']),
      cleanConfigInput(['PAPER_GROUPS',id,'sortOrder'],{kind:'number',step:1}),
      deleteButton('delete-paper-group',id,'Удалить пустую группу')
    ]);
    const paperRows = Object.keys(data.PAPER_TYPES || {}).map(name => [
      `<strong>${escapeHtml(name)}</strong>`,
      cleanConfigInput(['PAPER_TYPES',name],{kind:'number'}),
      cleanConfigInput(['PAPER_DETAILS',name,'group'],{kind:'select',options}),
      cleanConfigInput(['PAPER_DETAILS',name,'density'],{kind:'number',nullable:true,min:1}),
      deleteButton('delete-paper',name,'Удалить бумагу')
    ]);
    const addGroup = state.configEditorEditable ? '<button class="btn secondary small" type="button" data-config-action="add-paper-group">Добавить группу</button>' : '';
    const addPaper = state.configEditorEditable ? '<button class="btn secondary small" type="button" data-config-action="add-paper">Добавить бумагу</button>' : '';
    return cleanCard('Стоимость бумаги', settingsTable(['Бумага','SRA3, ₽/лист','Группа','Плотность, г/м²',''],paperRows), 'Цена одного листа SRA3. Плотность можно не указывать, если она неизвестна.', addPaper)
      + cleanCard('Группы бумаги', settingsTable(['Название','Порядок в списке',''],groupRows), 'Группы объединяют бумагу в выпадающих списках калькуляторов.', addGroup);
  }

  function renderDigitalPrint() {
    const prices = state.configEditorData?.PRINT_PRICES || {};
    const modes = Object.keys(prices);
    const tiers = [...new Set(modes.flatMap(m => Object.keys(prices[m] || {})))];
    const modeHeads = modes.map(m=>`<th><div class="config-th-with-action"><span>${escapeHtml(m)}</span>${deleteButton('delete-print-mode',m,'Удалить тип печати')}</div></th>`).join('');
    const rows = tiers.map(tier => `<tr data-config-search-text="${escapeHtml(tier.toLowerCase())}"><td><strong>${escapeHtml(tier.replace(/^>/,'Свыше '))}</strong></td>${modes.map(m => `<td>${cleanConfigInput(['PRINT_PRICES',m,tier],{kind:'number',unit:'₽'})}</td>`).join('')}<td class="config-actions-cell">${deleteButton('delete-print-tier',tier,'Удалить диапазон')}</td></tr>`).join('');
    const actions = state.configEditorEditable ? `<button class="btn secondary small" type="button" data-config-action="add-print-tier">Добавить диапазон</button><button class="btn secondary small" type="button" data-config-action="add-print-mode">Добавить тип печати</button>` : '';
    const coeffs = Object.keys(state.configEditorData?.PRINT_COEFFICIENTS || {}).map(k => cleanField(k, ['PRINT_COEFFICIENTS',k], {kind:'number',ratio:true,unit:'%'})).join('');
    return `${cleanCard('Цветная печать', `<div class="config-table-wrap"><table class="config-table"><thead><tr><th>Тираж листов</th>${modeHeads}<th aria-label="Действия"></th></tr></thead><tbody>${rows || `<tr><td colspan="${Math.max(2,modes.length+1)}" class="config-empty-row">Диапазоны цен не заданы.</td></tr>`}</tbody></table></div>`, 'Цена печати одного листа SRA3 в зависимости от тиража.', actions)}${cleanCard('Коэффициенты', `<div class="config-clean-grid">${coeffs}</div>`, 'Коэффициенты для однокрасочной и пустой печати')}${cleanCard('Налог', cleanField('Ставка налога', ['TAX_RATE'], {kind:'number',ratio:true,unit:'%'}))}`;
  }

  const DEFAULT_FORMAT_ORDER = ['A3','A4','A5','A6','A7','Визитка','Евро','Евро Визитка','Квадрат 200×200','Квадрат 200x200'];

  function formatOrderValue(name, row = {}, originalIndex = 0) {
    if (name === 'Кастомный') return 1000000000;
    const explicit = Number(row?.sortOrder ?? row?.sort_order);
    if (Number.isFinite(explicit) && explicit > 0) return explicit;
    const known = DEFAULT_FORMAT_ORDER.indexOf(name);
    if (known >= 0) return (known + 1) * 100;
    return 10000 + originalIndex;
  }

  function sortedFormatEntries(formats) {
    return Object.entries(formats || {})
      .map((entry, index) => ({entry, index, order: formatOrderValue(entry[0], entry[1], index)}))
      .sort((a,b) => a.order - b.order || a.index - b.index)
      .map(x => x.entry);
  }

  function renderFormatOrderEditor(formats) {
    const entries = sortedFormatEntries(formats);
    if (!entries.length) return '';
    const items = entries.map(([name, row]) => {
      const custom = name === 'Кастомный';
      const size = row?.width && row?.height ? `${row.width}×${row.height}` : '';
      return `<div class="config-order-item${custom ? ' is-fixed' : ''}" data-format-sort-item="${escapeHtml(name)}"${custom || !state.configEditorEditable ? ' title="Кастомный формат всегда стоит последним"' : ' draggable="true" title="Перетащите, чтобы изменить порядок"'}>
        ${custom ? '' : '<span class="config-order-grip" aria-hidden="true"></span>'}
        <strong>${escapeHtml(name)}</strong>
        ${size ? `<span class="config-order-size">${escapeHtml(size)}</span>` : ''}
      </div>`;
    }).join('');
    return cleanCard('Порядок в калькуляторах', `<div class="config-order-list" data-format-sort-list>${items}</div>`, state.configEditorEditable ? 'Перетащите форматы мышью. Так они будут идти в списках листовой продукции, блокнотов и брошюр. Кастомный формат всегда последний.' : 'Порядок форматов в списках калькуляторов.');
  }

  function bindFormatOrderEditor() {
    const list = $('[data-format-sort-list]');
    if (!list || !state.configEditorEditable) return;
    let dragged = null;
    $$('[data-format-sort-item]', list).forEach(item => {
      if (!item.draggable) return;
      item.addEventListener('dragstart', e => {
        dragged = item;
        item.classList.add('is-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', item.dataset.formatSortItem || '');
        }
      });
      item.addEventListener('dragend', () => {
        item.classList.remove('is-dragging');
        dragged = null;
      });
      item.addEventListener('dragover', e => {
        if (!dragged || dragged === item) return;
        e.preventDefault();
        const box = item.getBoundingClientRect();
        const before = e.clientX < box.left + box.width / 2;
        item.parentElement?.insertBefore(dragged, before ? item : item.nextSibling);
      });
      item.addEventListener('drop', e => {
        e.preventDefault();
        const formats = state.configEditorData?.SERVICES?.PRODUCT_FORMATS || {};
        const names = $$('[data-format-sort-item]', list)
          .map(el => el.dataset.formatSortItem)
          .filter(name => name && name !== 'Кастомный');
        names.forEach((name, index) => {
          if (formats[name]) formats[name].sortOrder = (index + 1) * 10;
        });
        if (formats['Кастомный']) formats['Кастомный'].sortOrder = 999999;
        configMarkDirty();
      });
    });
  }

  function renderDigitalFormats() {
    const formats = state.configEditorData?.SERVICES?.PRODUCT_FORMATS || {};
    const papers = Object.keys(state.configEditorData?.PAPER_TYPES || {});
    const cards = sortedFormatEntries(formats).map(([name,f]) => {
      const sizeText = f.width && f.height ? `${f.width} × ${f.height} мм` : 'Размер задаётся в калькуляторе';
      const body = `<div class="config-format-layout"><div class="config-clean-grid two">${cleanField('Ширина', ['SERVICES','PRODUCT_FORMATS',name,'width'], {kind:'number',unit:'мм',nullable:true})}${cleanField('Высота', ['SERVICES','PRODUCT_FORMATS',name,'height'], {kind:'number',unit:'мм',nullable:true})}${cleanField('Изделий на SRA3', ['SERVICES','PRODUCT_FORMATS',name,'pieces'], {kind:'number',unit:'шт.',nullable:true})}${cleanField('Минимальный тираж', ['SERVICES','PRODUCT_FORMATS',name,'minQuantity'], {kind:'number',unit:'шт.'})}${cleanField('Бумага по умолчанию', ['SERVICES','PRODUCT_FORMATS',name,'defaultPaperType'], {kind:'select',options:[{value:'',label:'— не задана —'},...papers]})}</div><div class="config-choice-section"><div class="config-choice-title">Доступные калькуляторы</div>${cleanMultiChoice(['SERVICES','PRODUCT_FORMATS',name,'modules'], DIGITAL_MODULE_OPTIONS, 'compact inline-list')}</div><div class="config-choice-section config-choice-section-wide"><div class="config-choice-title">Доступная бумага</div>${paperPicker(['SERVICES','PRODUCT_FORMATS',name,'allowedPaperTypes'], 'inline')}</div></div>`;
      const headAction = deleteButton('delete-format',name,'Удалить формат');
      return `<section class="config-clean-card config-format-card" data-config-search-text="${escapeHtml(name.toLowerCase())}"><div class="config-clean-card-head"><div><h3>${escapeHtml(name)}</h3><p>${escapeHtml(sizeText)}</p></div>${headAction}</div><div class="config-clean-card-body">${body}</div></section>`;
    }).join('');
    const area = `<div class="config-clean-grid three">${cleanField('Рабочая ширина SRA3', ['PRINTABLE_AREA','width'], {kind:'number',unit:'мм'})}${cleanField('Рабочая высота SRA3', ['PRINTABLE_AREA','height'], {kind:'number',unit:'мм'})}${cleanField('Вылеты', ['PRINTABLE_AREA','bleed'], {kind:'number',unit:'мм'})}</div>`;
    const add = state.configEditorEditable ? '<button class="btn secondary small" type="button" data-config-action="add-format">Добавить формат</button>' : '';
    return `${cleanCard('Печатная область SRA3', area, 'Рабочее поле листа, в которое раскладываются изделия.')}${renderFormatOrderEditor(formats)}<div class="config-clean-intro config-section-intro"><div><h3>Форматы продукции</h3><p>Размер, раскладка на лист, доступные калькуляторы и бумага.</p></div>${add}</div>${cards || '<div class="config-empty-row standalone">Форматов пока нет. Добавьте первый.</div>'}`;
  }

  function serviceTypeSelect(path) {
    const value = configGet(path) || 'per_piece';
    return cleanConfigInput(path,{kind:'select',options:SERVICE_TYPE_OPTIONS.map(x=>({value:x.id,label:x.label}))});
  }

  function renderDigitalServices(group, title, subtitle) {
    const items = state.configEditorData?.SERVICES?.[group] || {};
    const rows = Object.entries(items).map(([name,v]) => `<tr data-config-search-text="${escapeHtml(name.toLowerCase())}"><td class="config-service-name"><strong>${escapeHtml(name)}</strong></td><td class="config-service-price">${cleanConfigInput(['SERVICES',group,name,'price'],{kind:'number',unit:'₽'})}</td><td class="config-service-type">${serviceTypeSelect(['SERVICES',group,name,'type'])}</td><td class="config-service-unit">${cleanConfigInput(['SERVICES',group,name,'unit'])}</td><td class="config-service-modules-cell"><div class="config-service-modules">${cleanMultiChoice(['SERVICES',group,name,'modules'], DIGITAL_MODULE_SHORT, 'inline-list service-inline-list')}</div></td>${state.configEditorEditable ? `<td class="config-actions-cell">${deleteButton('delete-service',`${group}::${name}`,'Удалить услугу')}</td>`:''}</tr>`).join('');
    const cols = state.configEditorEditable ? 6 : 5;
    const empty = rows || `<tr><td colspan="${cols}" class="config-empty-row">Позиции пока не добавлены.</td></tr>`;
    const add = state.configEditorEditable ? `<button class="btn secondary small" type="button" data-config-action="add-service" data-group="${escapeHtml(group)}">Добавить позицию</button>` : '';
    const table = `<div class="config-table-wrap"><table class="config-table config-services-table"><thead><tr><th>Услуга</th><th>Цена</th><th>Как считать</th><th>Единица</th><th>Калькуляторы</th>${state.configEditorEditable ? '<th class="config-actions-head"></th>':''}</tr></thead><tbody>${empty}</tbody></table></div>`;
    return cleanCard('Позиции', table, subtitle, add);
  }

  function renderMarkupTable(path) {
    const rows = configGet(path) || [];
    return `<div class="config-table-wrap"><table class="config-table config-markup-table"><thead><tr><th>Себестоимость до</th><th>Наценка</th><th class="config-actions-head"></th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${cleanConfigInput([...path,i,'max'],{kind:'number',unit:'₽',nullable:true})}</td><td>${cleanConfigInput([...path,i,'markup'],{kind:'number',ratio:true,unit:'%'})}</td><td class="config-actions-cell">${deleteButton('delete-markup-tier',String(i),'Удалить диапазон')}</td></tr>`).join('')}</tbody></table></div><p class="hint">Пустое поле «Себестоимость до» в последней строке означает «и выше».</p>`;
  }
  const markupAddButton = () => state.configEditorEditable ? '<button class="btn secondary small" type="button" data-config-action="add-markup-tier">Добавить диапазон</button>' : '';

  function calendarLeafField(key, val, path) {
    const ratio = key === 'markup' || key === 'assemblyMarkup';
    if (key === 'allowedPaperTypes' && Array.isArray(val)) {
      return `<div class="calendar-config-wide"><div class="config-choice-title">${escapeHtml(configFieldLabel(key))}</div>${paperPicker(path, 'inline')}</div>`;
    }
    if (key === 'printType') {
      return cleanField(calendarObjectTitle(key), path, {kind:'select',options:['4+0','4+4','1+0','1+1','0+0']});
    }
    return cleanField(calendarObjectTitle(key), path, {kind: typeof val === 'number' || val === null ? 'number':'string', ratio, unit: ratio ? '%' : configUnit(path.slice(0,-1),key), nullable: val===null});
  }

  function calendarObjectTitle(key) {
    const custom = { white:'Белый фон', filled:'С заливкой', ad:'Рекламная', blank:'Пустая' };
    return custom[key] || configFieldLabel(key);
  }

  const calendarSettings = { type:'miniQuarterly', group:'layout' };
  let deadlineModule = 'sheet';
  let deadlineSupplier = '';
  function picker(label, id, choices, current) {
    return `<label class="settings-picker">${label}<select id="${id}">${choices.map(([key,title])=>`<option value="${escapeHtml(key)}" ${key===current?'selected':''}>${escapeHtml(title)}</option>`).join('')}</select></label>`;
  }
  function flatCalendarFields(obj, path, title = '') {
    const fields = [], groups = [];
    for (const [key,value] of Object.entries(obj)) {
      const next = [...path,key];
      if (value && typeof value === 'object' && key !== 'allowedPaperTypes') {
        groups.push(flatCalendarFields(value,next,calendarObjectTitle(key)));
      } else fields.push(calendarLeafField(key,value,next));
    }
    return (title ? `<h4>${escapeHtml(title)}</h4>` : '') + `<div class="calendar-fields">${fields.join('')}</div>` + groups.join('');
  }

  function settingsTable(headers, rows) {
    return `<div class="config-table-wrap"><table class="config-table settings-table"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function renderDigitalCalendar() {
    const cal = state.configEditorData.CALENDAR || {};
    const types = ['miniQuarterly','miniThreeInOne','flipA3'].filter(k=>cal[k]);
    if (!types.length) return 'Календари не настроены.';
    if (!types.includes(calendarSettings.type)) calendarSettings.type = types[0];
    const type = calendarSettings.type, data = cal[type], path = ['CALENDAR',type];
    const groups = [['layout','Конструкция'], ...(data.standardBlocks || data.individualBlocks ? [['blocks','Блоки']] : []), ['components','Комплектующие']];
    if (!groups.some(([k])=>k===calendarSettings.group)) calendarSettings.group='layout';
    const nav = `<div class="config-context">${picker('Вид календаря','settingsCalendarType',types.map(k=>[k,configFieldLabel(k)]),type)}`
      + `<nav class="settings-nav" aria-label="Группа параметров">${groups.map(([key,label])=>`<button type="button" data-calendar-group="${key}" aria-pressed="${key===calendarSettings.group}">${label}</button>`).join('')}</nav></div>`;
    let body='';
    if (calendarSettings.group==='components') {
      const rows=Object.entries(data.components || {}).map(([key,row])=>{
        const field = (k,opts={}) => k in row ? cleanConfigInput([...path,'components',key,k],{kind:'number',...opts}):'<span class="config-table-na">—</span>';
        return [escapeHtml(calendarObjectTitle(key)),field('cost'),field('markup',{ratio:true}),field('price'),field('quantityPerCalendar')];
      });
      body=cleanCard('Комплектующие',settingsTable(['Деталь','Закупка, ₽','Наценка, %','Цена, ₽','Шт./кал.'],rows));
    } else if (calendarSettings.group==='blocks') {
      for (const key of ['standardBlocks','individualBlocks']) if (data[key]) body+=cleanCard(calendarObjectTitle(key),flatCalendarFields(data[key],[...path,key]));
    } else {
      const {components,standardBlocks,individualBlocks,adFields,...rest}=data;
      body=cleanCard('Параметры изделия',flatCalendarFields(rest,path));
      if (Array.isArray(adFields)) body+=cleanCard('Рекламные поля',settingsTable(['Поле','Ширина, мм','Высота, мм'],adFields.map((row,i)=>['name','width','height'].map(key=>cleanConfigInput([...path,'adFields',i,key])))));
      body+=cleanCard('Все календари',cleanField('Наценка за сборку',['CALENDAR','assemblyMarkup'],{kind:'number',ratio:true,unit:'%'}));
    }
    return nav+body;
  }

  function renderDigitalDeadlines() {
    const path=['PRODUCTION_TIMES',deadlineModule], rule=configGet(path);
    const rows=[['base','Стандарт'],['lamination','С ламинацией'],['small','С обработкой · малый тираж'],['large','С обработкой · большой тираж']]
      .filter(([k])=>rule?.[k]).map(([k,label])=>[label,...[0,1].map(i=>cleanConfigInput([...path,k,i],{kind:'number',step:1}))]);
    const extra=rule?.operations ? cleanCard('Постпечатная обработка',`<div class="calendar-fields">${cleanField('Малый тираж до, шт.',[...path,'smallLimit'])}${cleanField('Увеличивать срок после, шт.',[...path,'growthStart'])}${cleanField('Добавлять день за каждые, шт.',[...path,'growthStep'])}</div>${cleanField('Операции через запятую',[...path,'operations'],{kind:'array'})}`) : '';
    return `<div class="config-context">${picker('Изделие','settingsDeadlineModule',[...DIGITAL_MODULE_OPTIONS.map(x=>[x.id,x.label]),['calendar','Календари']],deadlineModule)}</div>`
      + cleanCard('Срок изготовления',settingsTable(['Условие','От, раб. дн.','До, раб. дн.'],rows),'Для обработки применяется больший из подходящих сроков.')+extra;
  }

  function renderWideDeadlines() {
    const data=state.configEditorData, suppliers=Object.entries(data.suppliers || {});
    if (!suppliers.length) return 'Нет поставщиков.';
    if (!suppliers.some(([id])=>id===deadlineSupplier)) deadlineSupplier=suppliers[0][0];
    const rows=[];
    for (const [moduleId,module] of Object.entries(data.modules || {})) {
      for (const [materialId,material] of Object.entries(module.materials || {})) {
        (material.offers || []).forEach((offer,i)=>{
          if (offer.supplier_id!==deadlineSupplier || !offer.print) return;
          rows.push([escapeHtml(module.name || moduleId),escapeHtml(material.name || materialId),cleanConfigInput(['modules',moduleId,'materials',materialId,'offers',i,'print','lead_time_days'],{kind:'number',nullable:true})]);
        });
      }
    }
    return `<div class="config-context">${picker('Поставщик','settingsDeadlineSupplier',suppliers.map(([id,s])=>[id,s.name || id]),deadlineSupplier)}</div>`
      + cleanCard('Срок поставщика',cleanField('По умолчанию, дн.',['suppliers',deadlineSupplier,'default_lead_time_days'],{kind:'number'}))
      + cleanCard('Исключения по материалам',settingsTable(['Модуль','Материал','Срок, дн.'],rows),'Пустое поле использует срок поставщика.');
  }

  function normalizeWideEditor(data) {
    const maps=new Set(['suppliers','modules','materials','quality_labels','price_m2','waste_price_m2_by_quality','price_profiles','operations','price_by_supplier','laminaciya']);
    function visit(node) {
      if (!node || typeof node !== 'object') return;
      for (const [key,value] of Object.entries(node)) {
        if (maps.has(key) && Array.isArray(value) && value.length===0) node[key]={};
        visit(node[key]);
      }
    }
    visit(data);
    for (const [key,profile] of Object.entries(data.price_profiles || {})) if (Array.isArray(profile) && !profile.length) data.price_profiles[key]={};
    return data;
  }

  const wideSelection = { supplier:'', materials:{}, profile:'' };
  const wideId = prefix => prefix + '_' + Array.from(crypto.getRandomValues(new Uint32Array(4)), n=>n.toString(16).padStart(8,'0')).join('');
  const wideSupplierOptions = () => Object.entries(state.configEditorData?.suppliers || {}).map(([value,row])=>({value,label:row.name || value}));
  function wideButton(action, label, path = [], danger = false) {
    if (!state.configEditorEditable) return '';
    return `<button type="button" class="btn secondary small${danger ? ' wide-danger' : ''}" data-wide-action="${action}" data-wide-path="${configEncodePath(path)}">${escapeHtml(label)}</button>`;
  }
  function wideToolbar(label, id, entries, selected, actions) {
    return `<div class="wide-toolbar config-context">${entries.length ? picker(label,id,entries,selected) : `<p class="hint">${label}: список пуст.</p>`}<div class="wide-actions">${actions}</div></div>`;
  }
  function renderWideSuppliers() {
    const suppliers = state.configEditorData?.suppliers || {};
    if (!suppliers[wideSelection.supplier]) wideSelection.supplier = Object.keys(suppliers)[0] || '';
    const id = wideSelection.supplier, path=['suppliers',id];
    const toolbar = wideToolbar('Поставщик','wideSupplierPicker',Object.entries(suppliers).map(([k,v])=>[k,v.name + (v.enabled === false ? ' · выключен' : '')]),id,
      wideButton('add-supplier','Добавить поставщика') + (id ? wideButton('delete-supplier','Удалить',path,true) : ''));
    if (!id) return toolbar;
    return toolbar + cleanCard('Данные поставщика', `<div class="wide-fields">
      ${cleanField('Название', [...path,'name'])}${cleanField('Короткое название', [...path,'short_name'])}
      ${cleanField('Приоритет', [...path,'priority'],{kind:'number',step:1,help:'Меньшее число выбирается первым.'})}
      ${cleanField('Дополнительная маржа', [...path,'margin_percent'],{kind:'number',unit:'%'})}
      ${cleanField('Доступен в расчётах', [...path,'enabled'],{kind:'bool'})}
      ${cleanField('Комментарий', [...path,'comment'])}</div>`, 'Сроки задаются на вкладке «Сроки изготовления».');
  }
  function renderWideMaterialModule(moduleId) {
    const module=state.configEditorData.modules[moduleId], materials=module.materials || {};
    if (!materials[wideSelection.materials[moduleId]]) wideSelection.materials[moduleId]=Object.keys(materials)[0] || '';
    const id=wideSelection.materials[moduleId], path=['modules',moduleId,'materials',id], material=materials[id];
    const toolbar=wideToolbar('Материал','wideMaterialPicker',Object.entries(materials).map(([k,v])=>[k,v.name+(v.enabled===false?' · выключен':'')]),id,
      wideButton('add-material','Добавить материал',['modules',moduleId,'materials'])+(id ? wideButton('duplicate-material','Дублировать',path)+wideButton('delete-material','Удалить',path,true):''));
    if (!material) return toolbar;
    const main=cleanCard('Материал',`<div class="wide-fields">${cleanField('Название',[...path,'name'])}${cleanField('Группа',[...path,'group'])}${cleanField('Доступен в расчётах',[...path,'enabled'],{kind:'bool'})}</div>`);
    const offers=(material.offers || []).map((offer,i)=>{
      const op=[...path,'offers',i], prices=offer.print?.price_m2 || {}, labels=module.quality_labels || {};
      const rows=Object.keys(prices).map(q=>[escapeHtml(labels[q] || q),cleanConfigInput([...op,'print','price_m2',q],{kind:'number'}),cleanConfigInput([...op,'print','waste_price_m2_by_quality',q],{kind:'number',nullable:true}),wideButton('delete-quality','Удалить',[...op,'print','price_m2',q],true)]);
      const unused=Object.entries(labels).filter(([q])=>!Object.hasOwn(prices,q));
      const priceAdd=unused.length && state.configEditorEditable ? `<div class="wide-actions"><select class="config-add-select" aria-label="Добавить качество печати" data-wide-quality-path="${configEncodePath(op)}"><option value="">Добавить качество печати…</option>${unused.map(([q,name])=>`<option value="${escapeHtml(q)}">${escapeHtml(name)}</option>`).join('')}</select></div>`:'';
      return `<section class="config-clean-card wide-offer"><div class="config-clean-card-head"><h3>Предложение ${i+1}</h3>${wideButton('delete-offer','Удалить предложение',op,true)}</div><div class="config-clean-card-body">
        <div class="wide-fields">${cleanField('Поставщик',[...op,'supplier_id'],{kind:'select',options:[{value:'',label:'Выберите поставщика'},...wideSupplierOptions()]})}${cleanField('Название предложения',[...op,'name'])}${cleanField('Участвует в расчёте',[...op,'enabled'],{kind:'bool'})}</div>
        <div class="wide-subsection"><h4>Печать и раскладка</h4><div class="wide-fields">${cleanField('Ширины рулонов',[...op,'tech','roll_widths'],{kind:'array',unit:'мм',help:'Числа через запятую.'})}${cleanField('Боковой запас',[...op,'tech','side_margin_mm'],{kind:'number',unit:'мм'})}${cleanField('Стоимость перерасхода',[...op,'print','waste_price_m2'],{kind:'number',unit:'₽/м²'})}${moduleId==='stickers' ? cleanField('Рабочая ширина для стикеров',[...op,'tech','sticker_roll_width_mm'],{kind:'number',nullable:true,unit:'мм',help:'Пусто — ширина из общих параметров стикеров.'}) : ''}</div></div>
        <div class="wide-subsection"><h4>Цены по качеству печати</h4>${settingsTable(['Качество','Закупка, ₽/м²','Перерасход, ₽/м²',''],rows)}${priceAdd}<p class="hint">Пустой перерасход в строке использует общую стоимость предложения. Сроки — на отдельной вкладке.</p></div>
      </div></section>`;
    }).join('');
    const qualities=cleanCard('Справочник качества печати',settingsTable(['Название',''],Object.entries(module.quality_labels || {}).map(([q])=>[cleanConfigInput(['modules',moduleId,'quality_labels',q]),wideButton('remove-quality-label','Удалить',['modules',moduleId,'quality_labels',q],true)])),'Названия используются всеми материалами этого модуля.',wideButton('add-quality-label','Добавить качество',['modules',moduleId,'quality_labels']));
    const stickerDefaults=moduleId==='stickers' ? cleanCard('Общие параметры стикеров',`<div class="wide-fields">${[
      ['roll_width_mm','Рабочая ширина, мм'],['sticker_gap_mm','Зазор, мм'],['min_area_m2','Минимальная площадь, м²'],['extra_lamination_price_m2','Ламинация, ₽/м²'],['small_sticker_limit_mm','Порог мелкого стикера, мм'],['small_sticker_surcharge_m2','Доплата за мелкие, ₽/м²'],['lak_folga_price_m2','Лак / фольга, ₽/м²']
    ].map(([k,label])=>cleanField(label,['modules',moduleId,'defaults',k],{kind:'number'})).join('')}</div>`,'Тарифы дополнительных операций общие для поставщиков стикеров.') : '';
    return toolbar+main+`<div class="config-clean-intro"><div><h3>Предложения поставщиков</h3><p>Цены и условия печати этого материала у разных поставщиков.</p></div>${wideButton('add-offer','Добавить предложение',[...path,'offers'])}</div>`+(offers || '<p class="hint">Добавьте предложение, задайте цены и включите его для расчёта.</p>')+`<details class="wide-advanced"><summary>Качества печати${moduleId==='stickers'?' и общие параметры':''}</summary>${qualities}${stickerDefaults}</details>`;
  }
  function renderWideOperations() {
    const profiles=state.configEditorData.price_profiles || {};
    if (!profiles[wideSelection.profile]) wideSelection.profile=Object.keys(profiles)[0] || '';
    const id=wideSelection.profile, profile=profiles[id];
    const toolbar=wideToolbar('Профиль постобработки','wideProfilePicker',Object.keys(profiles).map(k=>[k,configFieldLabel(k)]),id,'');
    if (!profile) return toolbar;
    const blocks=Object.entries(profile).map(([opId,op])=>{
      const path=['price_profiles',id,opId];
      if (opId==='laminaciya') {
        return Object.entries(op).map(([group,row])=>{
          const vp=[...path,group,'variants'];
          const variants=(row.variants || []).map((v,i)=>{
            const p=[...vp,i];
            return [cleanConfigInput([...p,'name']),cleanConfigInput([...p,'supplier_id'],{kind:'select',options:wideSupplierOptions()}),cleanConfigInput([...p,'price_m2'],{kind:'number'}),cleanConfigInput([...p,'roll_widths'],{kind:'array'}),wideButton('delete-variant','Удалить',p,true)];
          });
          const restrictions=(row.variants || []).map((v,i)=>{
            const p=[...vp,i], choices=[];
            for (const mod of Object.values(state.configEditorData.modules || {})) for (const mat of Object.values(mod.materials || {})) for (const offer of mat.offers || []) {
              if (offer.supplier_id===v.supplier_id) choices.push({id:offer.code,label:`${mat.name} · ${offer.name || offer.code}`});
            }
            return `<div class="wide-subsection"><strong>${escapeHtml(v.name || 'Вариант '+(i+1))}</strong><p class="hint">Применять только к выбранным предложениям. Ничего не выбрано — ко всем предложениям поставщика.${v.offer_code_prefix ? ' Также действует ранее заданный префикс.' : ''}</p>${cleanMultiChoice([...p,'offer_codes'],choices,'inline-list')}${v.offer_code_prefix!==undefined ? cleanField('Префикс кода предложения',[...p,'offer_code_prefix']) : ''}</div>`;
          }).join('');
          return cleanCard(row.name || configFieldLabel(group),cleanField('Название вида ламинации',[...path,group,'name'])+settingsTable(['Вариант','Поставщик','₽/м²','Рулоны, мм',''],variants)+`<details class="wide-advanced"><summary>Ограничения по предложениям</summary>${restrictions}</details>`,'Пустые ширины рулонов берутся из раскладки печати.',wideButton('add-variant','Добавить вариант',vp)+wideButton('delete-lamination','Удалить вид',[...path,group],true));
        }).join('')+`<div class="config-add-block">${wideButton('add-lamination','Добавить вид ламинации',path)}</div>`;
      }
      const rows=Object.keys(op.price_by_supplier || {}).map(sid=>[escapeHtml(state.configEditorData.suppliers?.[sid]?.name || sid),cleanConfigInput([...path,'price_by_supplier',sid],{kind:'number'}),wideButton('delete-tariff','Удалить',[...path,'price_by_supplier',sid],true)]);
      const unused=wideSupplierOptions().filter(s=>!Object.hasOwn(op.price_by_supplier || {},s.value));
      const add=unused.length && state.configEditorEditable ? `<select class="config-add-select" aria-label="Добавить тариф поставщика" data-wide-tariff-path="${configEncodePath([...path,'price_by_supplier'])}"><option value="">Добавить поставщика…</option>${unused.map(s=>`<option value="${escapeHtml(s.value)}">${escapeHtml(s.label)}</option>`).join('')}</select>`:'';
      const fields=['default_step_mm','reserve_mm','edge_offset_mm','affects_layout','perimeter_base'].filter(k=>Object.hasOwn(op,k)).map(k=>cleanField(k==='perimeter_base'?'Размер для расчёта периметра':configFieldLabel(k),[...path,k], k==='perimeter_base'?{kind:'select',options:[{value:'order',label:'Размер заказа'},{value:'production',label:'Производственный размер'}]}:typeof op[k]==='boolean'?{kind:'bool'}:{kind:'number',unit:'мм'})).join('');
      return cleanCard(configFieldLabel(opId),settingsTable(['Поставщик',`Цена, ₽/${escapeHtml(state.configEditorData.operations?.[opId]?.unit || 'ед.')}`,''],rows)+(fields?`<div class="wide-subsection wide-fields">${fields}</div>`:''),'',add);
    }).join('');
    return toolbar+(blocks || '<p class="hint">Этот профиль не содержит операций. Доплаты стикеров настраиваются на вкладке «Стикеры».</p>');
  }
  function wideCodeUsed(code) {
    for (const profile of Object.values(state.configEditorData.price_profiles || {})) for (const op of Object.values(profile)) {
      for (const row of [op,...Object.values(op)]) if (Array.isArray(row?.variants) && row.variants.some(v=>v.offer_codes?.includes(code))) return true;
    }
    return false;
  }
  function removeWideCodes(codes) {
    for (const profile of Object.values(state.configEditorData.price_profiles || {})) for (const op of Object.values(profile)) {
      for (const row of [op,...Object.values(op)]) {
        if (!Array.isArray(row?.variants)) continue;
        row.variants=row.variants.filter(v=>{
          if (!Array.isArray(v.offer_codes) || !v.offer_codes.length) return true;
          v.offer_codes=v.offer_codes.filter(code=>!codes.includes(code));
          return v.offer_codes.length>0;
        });
      }
    }
  }
  function bindWideConfigActions() {
    if (state.configEditorScope!=='wideformat') return;
    const data=state.configEditorData, root=$('#configStructuredEditor');
    $('#wideSupplierPicker')?.addEventListener('change',e=>{wideSelection.supplier=e.target.value;renderStructuredConfig();});
    $('#wideMaterialPicker')?.addEventListener('change',e=>{wideSelection.materials[state.configUiSection]=e.target.value;renderStructuredConfig();});
    $('#wideProfilePicker')?.addEventListener('change',e=>{wideSelection.profile=e.target.value;renderStructuredConfig();});
    for (const el of $$('[data-wide-quality-path],[data-wide-tariff-path]',root)) el.addEventListener('change',()=>{
      if (!state.configEditorEditable || !el.value) return;
      const path=configDecodePath(el.dataset.wideQualityPath || el.dataset.wideTariffPath);
      if (el.dataset.wideQualityPath) configSet([...path,'print','price_m2',el.value],0);
      else configSet([...path,el.value],0);
      digitalConfigChanged();
    });
    for (const btn of $$('[data-wide-action]',root)) btn.addEventListener('click',()=>{
      if (!state.configEditorEditable) return;
      const action=btn.dataset.wideAction, path=configDecodePath(btn.dataset.widePath), item=configGet(path);
      if (action==='add-supplier') {
        const id=wideId('supplier');data.suppliers[id]={name:'Новый поставщик',short_name:'',enabled:false,priority:50,margin_percent:0,default_lead_time_days:3,comment:''};wideSelection.supplier=id;
      } else if (action==='delete-supplier') {
        if (!confirm(`Удалить «${item.name}», его предложения и тарифы постобработки? Изменения вступят в силу после сохранения.`)) return;
        const sid=path[1], codes=[];
        for (const module of Object.values(data.modules)) for (const material of Object.values(module.materials || {})) {
          material.offers=(material.offers || []).filter(o=>{if(o.supplier_id!==sid)return true;codes.push(o.code);return false;});
        }
        removeWideCodes(codes);
        for (const profile of Object.values(data.price_profiles)) for (const op of Object.values(profile)) {
          if(op.price_by_supplier)delete op.price_by_supplier[sid];
          for(const row of [op,...Object.values(op)]) if(Array.isArray(row?.variants))row.variants=row.variants.filter(v=>v.supplier_id!==sid);
        }
        configDelete(path);
      } else if (action==='add-material') {
        const id=wideId('material');configSet([...path,id],{name:'Новый материал',group:'',enabled:false,offers:[]});wideSelection.materials[path[1]]=id;
      } else if (action==='duplicate-material') {
        const id=wideId('material'), copy=structuredClone(item);copy.name+=' — копия';copy.enabled=false;
        // New codes intentionally do not inherit restricted lamination variants.
        for(const offer of copy.offers || [])offer.code=wideId('offer');
        configSet([...path.slice(0,-1),id],copy);wideSelection.materials[path[1]]=id;
        flash('Материал скопирован и выключен. Проверьте цены и ограничения ламинации перед включением.');
      } else if (action==='delete-material' || action==='delete-offer') {
        if(!confirm('Удалить '+(action==='delete-material'?'материал со всеми предложениями':'предложение')+'? Связанные ограничения ламинации будут очищены.'))return;
        removeWideCodes(action==='delete-material'?(item.offers || []).map(o=>o.code):[item.code]);configDelete(path);
      } else if (action==='add-offer') {
        item.push({supplier_id:Object.keys(data.suppliers)[0] || '',code:wideId('offer'),name:'Новое предложение',enabled:false,tech:{side_margin_mm:20,roll_widths:[1000]},print:{lead_time_days:null,waste_price_m2:0,price_m2:{}}});
      } else if (action==='delete-quality') {
        configDelete(path);configDelete([...path.slice(0,-2),'waste_price_m2_by_quality',path.at(-1)]);
      } else if (action==='add-quality-label') {
        configSet([...path,wideId('quality')],'Новое качество');
      } else if (action==='remove-quality-label') {
        if(Object.values(data.modules[path[1]].materials || {}).some(m=>(m.offers || []).some(o=>Object.hasOwn(o.print?.price_m2 || {},path.at(-1))))) {flash('Сначала удалите это качество из предложений материалов.', 'error');return;}
        configDelete(path);
      } else if (action==='add-variant') {
        const sid=Object.keys(data.suppliers)[0];if(!sid){flash('Сначала добавьте поставщика.','error');return;}
        if(!Array.isArray(item))configSet(path,[]);
        configGet(path).push({supplier_id:sid,name:'Новый вариант',price_m2:0,roll_widths:[],roll_width_source:'print_layout'});
      } else if (action==='add-lamination') {
        configSet([...path,wideId('lamination')],{name:'Новый вид ламинации',variants:[]});
      } else if (['delete-variant','delete-tariff','delete-lamination'].includes(action)) {
        if(!confirm('Удалить выбранную позицию?'))return;configDelete(path);
      }
      digitalConfigChanged();
    });
  }

  function renderWideTechnology() {
    const c = state.configEditorData?.calculation || {};
    return `${cleanCard('Округление и налог', `<div class="config-clean-grid two">${cleanField('Налог', ['calculation','tax_rate'], {kind:'number',ratio:true,unit:'%'})}${cleanField('Округление себестоимости', ['calculation','cost_round_step'], {kind:'number',unit:'₽'})}${cleanField('Округление клиентской цены', ['calculation','selling_round_step'], {kind:'number',unit:'₽'})}${cleanField('Максимальное количество', ['calculation','max_quantity'], {kind:'number',unit:'шт.'})}</div>`)}${cleanCard('Градации наценки', renderMarkupTable(['calculation','markup_thresholds']), 'Наценка выбирается по себестоимости заказа.', markupAddButton())}`;
  }

  function copyTemplatePreviewContext(moduleId) {
    const previewPrint = printTypeParts('4+0');
    const common = { title:COPY_TEMPLATE_MODULES[moduleId]?.label || 'Расчёт', format:'A4 (210×297 мм)', quantity:'100 шт.', production_quantity:'120 шт.', print_type:printTypeLabel('4+0'), print_code:previewPrint.code, print_sides:previewPrint.sides, print_color:previewPrint.color, print_description:previewPrint.description, paper:'Мелованная 150 г', lamination:'софт тач', postpress:'Скругление углов — 450,00 ₽', postpress_plain:'Скругление углов', additional_services:'Доставка — 500,00 ₽', additional_services_plain:'Доставка', services:'Скругление углов — 450,00 ₽', services_plain:'Скругление углов', logistics:'Доставка — 500,00 ₽', logistics_plain:'Доставка', lead_time:'2–3 раб. дня', total:'7 450,00 ₽', unit_price:'74,50 ₽', calc_number:'№ 128' };
    const extra = {
      notepad:{pages:'50',cover:`Мелованная 300 г, ${printTypeLabel('4+0')}`,cover_lamination:'Ламинация обложки: матовая',block:`Офсетная 80 г, ${printTypeLabel('1+1')}`,binding:'Пружина металлическая',binding_side:'По длинной стороне'},
      brochure:{spread_size:'420×297 мм',total_pages:'24',block_pages:'20',cover_pages:'4',block:`Мелованная 150 г, ${printTypeLabel('4+4')}`,block_lamination:'Ламинация блока: без ламинации',cover:`Обложка: Мелованная 200 г, ${printTypeLabel('4+4')}`,cover_lamination:'Ламинация обложки: матовая',binding:'Скоба',binding_side:'По длинной стороне',assembly:'Сборка: включена'},
      calendar:{details:`Шапка: Мелованная 300 г, ${printTypeLabel('4+0')}\nКалендарный блок: индивидуальный\nПружина: 1 шт.`,assembly:'Сборка: включена'},
      film:{material:'Белая плёнка',quality:'Интерьерная',size:'1000×1000 мм',postprocessing:'без постобработки'},
      banner:{material:'Баннер 440 г',quality:'Широкоформатная',size:'3000×2000 мм',postprocessing:'Люверсы, проклейка'},
      other:{material:'Постерная бумага',quality:'Интерьерная',size:'1000×700 мм',postprocessing:'Резка в размер'},
      stickers:{material:'Белая плёнка',quality:'Интерьерная',sticker_size:'50×50 мм',area:'1 м²',requested_quantity:'Нужно: 250 шт.',layout_count:'280 шт. (14 × 20)',extras:'без дополнительных условий'},
    };
    return {...common,...(extra[moduleId]||{}),supplier:'Типография / поставщик',cost_details:'Бумага – 100,00 ₽\nПечать – 300,00 ₽\nПостобработка – 650,00 ₽',cost_total:'1 050,00 ₽',selling_total:'1 900,00 ₽'};
  }

  function renderCopyTemplateConfig() {
    const moduleId = state.configUiSection || 'sheet';
    const meta = COPY_TEMPLATE_MODULES[moduleId] || COPY_TEMPLATE_MODULES.sheet;
    const root = state.configEditorData || {};
    root.modules ||= {};
    root.modules[moduleId] ||= { title:meta.label, default:'', supplier_default:'', templates:[] };
    const mod = root.modules[moduleId];
    mod.templates ||= [];
    mod.templates.forEach(t => {
      if (!t.purpose) t.purpose = 'client';
      if (t.show_in_calculator === undefined) t.show_in_calculator = true;
    });
    const clientTemplates = mod.templates.filter(t => templatePurpose(t) === 'client');
    const supplierTemplates = mod.templates.filter(t => templatePurpose(t) === 'supplier');
    if (!mod.default) mod.default = clientTemplates.find(t=>t.enabled!==false)?.id || clientTemplates[0]?.id || '';
    if (!mod.supplier_default) mod.supplier_default = supplierTemplates.find(t=>t.enabled!==false)?.id || supplierTemplates[0]?.id || '';
    const variables = Object.entries(meta.vars).map(([key,label]) => `<button type="button" class="copy-variable-chip" data-copy-insert-var="${escapeHtml(key)}" title="Вставить {${escapeHtml(key)}}"><span>${escapeHtml(label)}</span><code>{${escapeHtml(key)}}</code></button>`).join('');
    // Existing published data are normalized by the server; drafts may still be old until saved.
    const primary = purpose => {
      const key = purpose === 'supplier' ? 'supplier_default' : 'default';
      return mod.templates.find(t => templatePurpose(t) === purpose && t.id === mod[key])
        || mod.templates.find(t => templatePurpose(t) === purpose && t.enabled !== false)
        || mod.templates.find(t => templatePurpose(t) === purpose);
    };
    const selected = [primary('client'), primary('supplier')].filter(Boolean);
    const cards = selected.map(t => {
      const i = mod.templates.indexOf(t);
      const path=['modules',moduleId,'templates',i];
      const purpose = templatePurpose(t);
      const defaultKey = purpose === 'supplier' ? 'supplier_default' : 'default';
      const isDefault = t.id === mod[defaultKey];
      const preview=renderCopyTemplate(String(t.template||''),copyTemplatePreviewContext(moduleId));
      return `<section class="config-clean-card copy-template-editor-card" data-config-search-text="${escapeHtml(`${t.name||''} ${t.id||''} ${COPY_TEMPLATE_PURPOSES[purpose]}`.toLowerCase())}">
        <div class="config-clean-card-head"><div><h3>${purpose === 'supplier' ? 'Закупка' : 'Для клиента'}</h3></div></div>
        <div class="config-clean-card-body">
          <div class="copy-template-editor-grid">
            <div><div class="copy-template-editor-label">Текст шаблона</div><textarea class="copy-template-textarea" rows="12" data-config-input="string" data-path="${configEncodePath([...path,'template'])}" ${state.configEditorEditable?'':'disabled'}>${escapeHtml(t.template||'')}</textarea><div class="hint">Если переменная в строке пустая, вся эта строка автоматически не копируется.</div></div>
            <div><div class="copy-template-editor-label">Предпросмотр</div><pre class="copy-template-preview">${escapeHtml(preview)}</pre></div>
          </div>
          <details class="copy-template-variable-box"><summary class="copy-template-editor-label">Вставить поле в шаблон</summary><div class="copy-template-variable-list" data-template-index="${i}">${variables}</div></details>
        </div>
      </section>`;
    }).join('');
    return `<p class="hint">Изменения действуют после сохранения. Строки с пустыми переменными пропускаются.</p>${cards || '<div class="config-empty-row standalone">Шаблоны отсутствуют.</div>'}`;
  }

  function bindCopyTemplateConfigActions() {
    if (state.configEditorScope !== 'copy_templates') return;
    const moduleId = state.configUiSection || 'sheet';
    const mod = state.configEditorData?.modules?.[moduleId];
    if (!mod) return;
    $$('[data-copy-insert-var]').forEach(btn=>btn.addEventListener('click',()=>{
      if(!state.configEditorEditable)return;
      const list=btn.closest('[data-template-index]'); const i=Number(list?.dataset.templateIndex); const ta=$(`textarea[data-path="${configEncodePath(['modules',moduleId,'templates',i,'template'])}"]`);
      if(!ta)return; const token=`{${btn.dataset.copyInsertVar}}`; const start=ta.selectionStart??ta.value.length,end=ta.selectionEnd??start; ta.setRangeText(token,start,end,'end'); ta.dispatchEvent(new Event('input',{bubbles:true}));
      const item=mod.templates?.[i]; const card=ta.closest('.copy-template-editor-card'); const pre=$('.copy-template-preview',card); if(pre&&item) pre.textContent=renderCopyTemplate(String(item.template||''),copyTemplatePreviewContext(moduleId));
    }));
    $$('.copy-template-textarea').forEach(ta=>ta.addEventListener('input',()=>{ const path=configDecodePath(ta.dataset.path||''); const i=Number(path[3]); const item=mod.templates?.[i]; const pre=$('.copy-template-preview',ta.closest('.copy-template-editor-card')); if(pre&&item) window.setTimeout(()=>{pre.textContent=renderCopyTemplate(String(item.template||''),copyTemplatePreviewContext(moduleId));},0); }));
  }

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
      const renderers = {paper:renderDigitalPaper,sheet:renderSheetConfig,print:renderDigitalPrint,formats:renderDigitalFormats,postpress:()=>renderDigitalServices('POST_PROCESSING','Постпечатная обработка','Цены постпечатных операций и доступность в калькуляторах.'),logistics:()=>renderDigitalServices('LOGISTICS','Доп. услуги','Фиксированные дополнительные услуги на заказ.'),markup:()=>cleanCard('Градации наценки',renderMarkupTable(['MARKUP_THRESHOLDS']),'Наценка выбирается по себестоимости заказа.',markupAddButton()),calendar:renderDigitalCalendar,deadlines:renderDigitalDeadlines};
      html = (renderers[state.configUiSection] || renderDigitalPaper)();
    } else if (scope === 'wideformat') {
      const renderers = {suppliers:renderWideSuppliers,plenka:()=>renderWideMaterialModule('plenka'),banner:()=>renderWideMaterialModule('banner'),other:()=>renderWideMaterialModule('other'),stickers:()=>renderWideMaterialModule('stickers'),operations:renderWideOperations,technology:renderWideTechnology,deadlines:renderWideDeadlines};
      html = (renderers[state.configUiSection] || renderWideSuppliers)();
    } else if (scope === 'copy_templates') {
      html = renderCopyTemplateConfig();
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
    bindCopyTemplateConfigActions();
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
        const ordered = [...probe.scopes].sort((a,b) => ['digital','wideformat','copy_templates','system','module_catalog'].indexOf(a.scope) - ['digital','wideformat','copy_templates','system','module_catalog'].indexOf(b.scope));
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
    for (const key of ['sheet','notepad','brochure','calendar','film','banner','other','sticker']) {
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

  async function loadBackups() {
    try {
      const data = await api('backup.list');
      const root = $('#backupsTable');
      const typeLabel = { manual:'Вручную', safety_backup:'Перед восстановлением', pre_update:'Перед обновлением', update:'Перед обновлением', uploaded:'Загружена из файла' };
      root.innerHTML = data.backups.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Создана</th><th>Причина</th><th>Состав</th><th class="is-wide">Версия приложения и прайса</th><th class="is-num">Размер</th><th class="is-actions"><span class="config-visually-hidden">Действия</span></th></tr></thead><tbody>
      ${data.backups.map(b => `<tr><td class="is-num">${escapeHtml(adminDateTime(b.created_at))}</td><td>${escapeHtml(typeLabel[b.backup_type] || b.backup_type)}</td><td>${b.backup_scope === 'full' ? 'Файлы и база' : 'Только база'}</td><td class="is-wide">${escapeHtml(b.app_version)}, редакция прайса № ${escapeHtml(b.config_version ?? '—')}${b.schema_version ? `, схема ${escapeHtml(b.schema_version)}` : ''}</td><td class="is-num">${prettyBytes(b.size_bytes)}</td><td class="is-actions"><div class="admin-row-actions"><a class="btn small secondary" href="api.php?action=backup.download&id=${b.id}">Скачать</a><button class="btn small secondary is-danger-text" data-restore="${b.id}">Восстановить</button></div></td></tr>`).join('')}
      </tbody></table></div>` : '<div class="admin-empty"><strong>Резервных копий пока нет</strong><span>Создайте первую копию перед тем, как менять цены или обновлять систему.</span></div>';
      $$('[data-restore]', root).forEach(b => b.addEventListener('click', () => restoreBackup(Number(b.dataset.restore))));
    } catch (e) { flash(e.message, 'error'); }
  }
  async function createBackup() {
    try { const d = await api('backup.create', { method:'POST', body:{} }); flash(`Резервная копия создана: ${d.backup.file_name}`); await loadBackups(); }
    catch (e) { flash(e.message, 'error'); }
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
    admin_login:'Вход администратора', admin_login_failed:'Неверный пароль администратора', admin_login_remembered:'Вход администратора по сохранённой сессии', admin_logout:'Выход администратора',
    admin_password_changed:'Сменён пароль администратора', backup_archive_uploaded:'Загружен архив резервной копии', backup_created:'Создана резервная копия', backup_restored:'Восстановлена резервная копия',
    backup_uploaded_restored:'Восстановлено из загруженного архива', branding_changed:'Изменено оформление', config_document_saved:'Сохранены настройки прайса', config_draft_created:'Создан черновик прайса',
    config_draft_discarded:'Удалён черновик прайса', config_imported:'Импортирована конфигурация', config_published:'Опубликована редакция прайса', config_rollback:'Возврат к прежней редакции прайса',
    favicon_changed:'Загружен значок сайта', favicon_removed:'Удалён значок сайта', mode_switched:'Переключён режим', site_access_login:'Вход сотрудника по паролю доступа',
    site_access_login_failed:'Неверный пароль доступа', site_access_settings_changed:'Изменены настройки доступа', update_applied:'Установлено обновление', login_locked:'Вход временно закрыт после неверных паролей', calculation_saved:'Расчёт сохранён в истории'
  };
  const AUDIT_ACTORS = { admin:'Администратор', manager:'Менеджер', system:'Система' };

  function systemCheckLabel(status) {
    return status === 'ok' ? 'В порядке' : (status === 'warn' ? 'Внимание' : 'Ошибка');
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
        systemDetailRow('Доступ по паролю', sec.site_access_enabled ? 'Включён' : 'Выключен'),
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

      const recs = Array.isArray(d.recommendations) ? d.recommendations : [];
      if ($('#systemRecommendations')) $('#systemRecommendations').innerHTML = recs.length ? `<section class="admin-card system-attention" aria-labelledby="systemAttentionTitle"><div class="admin-card-head"><h2 id="systemAttentionTitle">Требует внимания</h2></div><ul class="system-attention-list">${recs.map(r => `<li class="is-${escapeHtml(r.level || 'info')}">${escapeHtml(r.text || '')}</li>`).join('')}</ul></section>` : '';
      if (showFlash) flash(errors ? `Проверка завершена: ${errors} ошибок.` : (warns ? `Проверка завершена: ${warns} предупреждений.` : 'Проверка системы завершена: всё в порядке.'), errors ? 'error' : 'success');
    } catch (e) {
      if (showFlash) flash(e.message, 'error');
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Проверить снова'; }
    }
  }

  async function loadSystem() {
    try {
      const status = await api('status');
      const s = status.system;
      const accessEnabled = !!s.site_access?.enabled;
      if ($('#siteAccessEnabled')) $('#siteAccessEnabled').checked = accessEnabled;
      if ($('#siteAccessStatus')) {
        $('#siteAccessStatus').textContent = accessEnabled ? 'Включён' : 'Выключен';
        $('#siteAccessStatus').className = `admin-status ${accessEnabled ? 'is-ok' : 'is-archived'}`;
      }
      const b = s.branding || {};
      if ($('#brandingTitle')) $('#brandingTitle').value = b.title || '';
      if ($('#brandingSubtitle')) $('#brandingSubtitle').value = b.subtitle || '';
      if ($('#brandingTheme')) $('#brandingTheme').value = b.theme || 'light';
      if ($('#brandingAccent')) $('#brandingAccent').value = b.accent || 'blue';
      document.documentElement.dataset.theme = b.theme || 'light';
      document.documentElement.dataset.accent = b.accent || 'blue';
      window.CalculatorV2Theme?.apply();
      if ($('#faviconPreview')) $('#faviconPreview').innerHTML = b.favicon ? `<img src="${escapeHtml(b.favicon)}" alt="Favicon">` : 'C2';
      await loadSystemDiagnostics(false);
      const audit = await api('audit.list', { query:'limit=50' });
      $('#auditList').innerHTML = audit.events.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Когда</th><th>Кто</th><th class="is-wide">Событие</th></tr></thead><tbody>${audit.events.map(e => `<tr><td class="is-num">${escapeHtml(adminDateTime(e.created_at))}</td><td>${escapeHtml(AUDIT_ACTORS[e.actor] || e.actor)}</td><td class="is-wide">${escapeHtml(AUDIT_LABELS[e.action] || e.action)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="admin-empty">Событий пока нет.</div>';
    } catch (e) { flash(e.message, 'error'); }
  }

  async function refreshStatus() {
    const data = await api('status');
    state.csrf = data.csrf;
    state.admin = !!data.access.is_admin;
    state.adminAuthenticated = !!data.access.admin_authenticated;
    state.system = data.system;
    state.modules = data.modules;
    await loadCopyTemplates(true);
    setPriceBadge(priceDateLabel(data.system.config_published_at));
    applyAccess(); renderModules(data.modules); renderHomeDashboard();
  }


  function formatMoney(value) {
    return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));
  }

  function formatInt(value) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Number(value || 0));
  }

  function quotePricingHtml(total, unitPrice, unitLabel = 'шт.', note = '') {
    return `<div class="quote-pricing">
      <div class="quote-total"><span>Стоимость</span><strong class="quote-price">${formatMoney(total)} ₽</strong></div>
      <div class="quote-unit"><span>Цена за ${escapeHtml(unitLabel)}</span><strong>${formatMoney(unitPrice)} ₽</strong>${note ? `<small>${escapeHtml(note)}</small>` : ''}</div>
    </div>`;
  }

  function actualAdminUnitPrice(totalCost, quantity) {
    const q = Number(quantity || 0);
    return q > 0 ? Number(totalCost || 0) / q : 0;
  }

  function adminClientPriceHtml(result, unitValue = null, unitLabel = 'шт.') {
    const unit = unitValue === null ? Number(result?.price_per_piece || 0) : Number(unitValue || 0);
    return `<div class="result-final"><span>Клиентская цена</span><strong>${formatMoney(result?.selling_price)} ₽</strong>${unit > 0 ? `<small>${formatMoney(unit)} ₽ / ${escapeHtml(unitLabel)}</small>` : ''}</div>`;
  }

  function adminUnitCostHtml(totalCost, quantity, unitLabel = 'шт.') {
    const value = actualAdminUnitPrice(totalCost, quantity);
    return value > 0 ? `<small>${formatMoney(value)} ₽ / ${escapeHtml(unitLabel)} фактически</small>` : '';
  }

  // ───────── Общий каркас калькулятора ─────────
  // У калькуляторов одинаковый цикл: собрать параметры → запрос → принять только самый свежий
  // ответ → показать результат. Модуль описывает только своё: как собрать параметры,
  // как показать результат и (необязательно) дополнительную проверку перед запросом.
  // key — префикс полей в state (sticker…), dom — префикс id в разметке (stickers…).
  const CALCULATORS = {
    notepad:  { module:'notepad',  dom:'notepad',  key:'notepad',  calculate:s => calculateNotepad(s), collect:() => collectNotepadParams(),  render:r => renderNotepadResult(r),  before:() => { const copy = document.getElementById('notepadSummaryCopy'); if (copy) copy.disabled = true; updateNotepadSheetInfo(); } },
    brochure: { module:'brochure', dom:'brochure', key:'brochure', calculate:s => calculateBrochure(s), collect:() => collectBrochureParams(), render:r => renderBrochureResult(r), before:() => updateBrochureLayoutInfo(), validate:params => brochureBindingKind() === 'staple' && params.total_pages % 4 !== 0 ? 'Для брошюры на скобе количество полос должно быть кратно 4.' : '' },
    calendar: { module:'calendar', dom:'calendar', key:'calendar', calculate:s => calculateCalendar(s), collect:() => collectCalendarParams(), render:r => renderCalendarResult(r) },
    film:     { module:'film',     dom:'film',     key:'film',     calculate:s => calculateFilm(s), collect:() => collectFilmParams(),     render:r => renderFilmResult(r) },
    banner:   { module:'banner',   dom:'banner',   key:'banner',   calculate:s => calculateBanner(s), collect:() => collectBannerParams(),   render:r => renderBannerResult(r) },
    other:    { module:'other',    dom:'other',    key:'other',    calculate:s => calculateOther(s), collect:() => collectOtherParams(),    render:r => renderOtherResult(r) },
    stickers: { module:'stickers', dom:'stickers', key:'sticker',  calculate:s => calculateStickers(s), collect:() => collectStickerParams(),  render:r => renderStickerResult(r), before:() => updateStickerLayoutPreview() },
  };

  async function runCalculation(calc, showErrors = true) {
    const { module, dom, key } = calc;
    const requestId = state[`${key}AutoRequestId`] = (state[`${key}AutoRequestId`] || 0) + 1;
    const form = document.getElementById(`${dom}CalculatorForm`);
    if (form && !form.checkValidity()) return;

    if (!state[`${key}Meta`]) return;
    const params = calc.collect();
    const signature = calcSignature(module, params);
    state[`${key}LastParams`] = params;
    const invalid = calc.validate?.(params);
    if (invalid) {
      if (showErrors) flash(invalid, 'error');
      $(`#${dom}Result`).innerHTML = `<div class="alert alert-error">${escapeHtml(invalid)}</div>`;
      return;
    }
    const button = $(`#${dom}CalculateBtn`);
    if (button) { button.disabled = true; button.textContent = 'Считаем…'; }
    try {
      const data = await api('calculator.calculate', { method:'POST', body:{ module, params } });
      if (requestId !== state[`${key}AutoRequestId`] || signature !== calcSignature(module)) return;
      accepted.set(module, { signature, result: data.result });
      state[`${key}LastResult`] = data.result;
      state[`${key}HasCalculated`] = true;
      calc.render(data.result);
    } catch (e) {
      if (requestId !== state[`${key}AutoRequestId`]) return;
      if (showErrors) flash(e.message, 'error');
      $(`#${dom}Result`).innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Рассчитать стоимость'; }
    }
  }

  // Пересчёт после правки поля: старый результат сразу становится неактуальным,
  // запрос уходит через 320 мс тишины.
  function scheduleCalculation(calc) {
    calc.before?.();
    const { module, key } = calc;
    accepted.delete(module); state[`${key}AutoRequestId`] = (state[`${key}AutoRequestId`] || 0) + 1; window.clearTimeout(state[`${key}RecalcTimer`]);
    state[`${key}RecalcTimer`] = window.setTimeout(() => runCalculation(calc, false), 320);
  }

  // Ползунок и поле «Наценка» в режиме администратора.
  // sliderCap — верхняя граница ползунка; по умолчанию его атрибут max (или 150).
  function bindMarkupOverride(calc, { recalc = null, sliderCap = null } = {}) {
    const { dom, key } = calc;
    const slider = $(`#${dom}MarkupSlider`), number = $(`#${dom}MarkupNumber`);
    const later = recalc || (() => { window.clearTimeout(state[`${key}RecalcTimer`]); state[`${key}RecalcTimer`] = window.setTimeout(() => calc.calculate(false), 250); });
    const apply = value => {
      const safe = Math.min(300, Math.max(0, Number(value || 0)));
      state[`${key}MarkupOverride`] = safe;
      if (slider) slider.value = String(Math.min(sliderCap ?? Number(slider.max || 150), safe));
      if (number) number.value = String(safe);
      later();
    };
    slider?.addEventListener('input', () => { if (number) number.value = slider.value; });
    slider?.addEventListener('change', () => apply(slider.value));
    number?.addEventListener('change', () => apply(number.value));
    $(`#${dom}MarkupReset`)?.addEventListener('click', () => { state[`${key}MarkupOverride`] = null; calc.calculate(false); });
  }

  // Результат в режиме администратора: наценка + кнопки копирования (клиент и закупка).
  function bindAdminResult(calc, result, copyContext, fallbackText, options = {}) {
    bindMarkupOverride(calc, options);
    if (options.clientCopy !== false) bindCopyTemplateControl(calc.module, `${calc.dom}CopyBtn`, result, copyContext, fallbackText);
    bindAdminCopyViews(calc.module, result, copyContext, fallbackText);
  }

  // Широкий формат (плёнка, баннеры, прочее): общий текст и строки постобработки.
  function widePostText(items) {
    return (items || []).length ? items.map(x => escapeHtml(x.label || x.id)).join(', ') : 'Без постобработки';
  }

  function wideFallbackText(context) {
    const c = context;
    return [c.title,`Материал: ${c.material}`,`Качество: ${c.quality}`,`Размер: ${c.size}`,`Тираж: ${c.quantity}`,`Постобработка: ${c.postprocessing}`,`Срок: ${c.lead_time}`,`Стоимость: ${c.total}`,`Цена за шт.: ${c.unit_price}`].join('\n');
  }

  async function openSheetCalculator() {
    showView('sheet');
    if (!state.sheetMeta) await loadSheetMeta();
    else scheduleSheetRecalc();
  }

  async function loadSheetMeta() {
    const result = $('#sheetResult');
    if (result) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=sheet' });
      state.sheetMeta = data.meta;
      renderSheetMeta(data.meta);
      scheduleSheetRecalc();
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
      $('#sheetSummaryBar').hidden = false;
      $('#sheetSummaryStatus').textContent = `Не удалось загрузить настройки: ${e.message}`;
      $('#sheetSummaryCalculate').hidden = false;
    }
  }

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(String(value));
    return String(value).replace(/["\\]/g, '\\$&');
  }

  function collectSheetParams() {
    const post = [];
    const lamination = $('#sheetLamination').value;
    if (lamination) post.push({ name:lamination, count:1 });
    $$('.sheet-service-check:checked').forEach(cb => {
      const input = $(`.sheet-service-count[data-service="${cssEscape(cb.value)}"]`);
      post.push({ name:cb.value, count:Math.max(1, Number(input?.value || 1)) });
    });
    const params = {
      format: $('#sheetFormat').value,
      quantity: Number($('#sheetQuantity').value || 0),
      print_type: $('#sheetPrintType').value,
      paper_type: $('#sheetPaperType').value,
      post_processing: post,
      logistics: $$('.sheet-logistic-check:checked').map(x => x.value),
    };
    if ($('#sheetFormat').value === 'Кастомный') {
      params.width = Number($('#sheetWidth').value || 0);
      params.height = Number($('#sheetHeight').value || 0);
    }
    if (state.admin && state.sheetMarkupOverride !== null) params.main_markup_percentage = state.sheetMarkupOverride;
    return params;
  }

  function sheetChoices(id, choices, selected, onSelect) {
    const root = $('#' + id);
    if (!root) return;
    root.innerHTML = choices.map(c => {
      const selectedNow = String(c.id) === String(selected);
      const classNames = ['sheet-choice'];
      if (c.stacked || c.meta) classNames.push('sheet-choice-stacked');
      if (c.className) classNames.push(c.className);
      const main = `<span class="sheet-choice-main">${escapeHtml(c.label)}</span>`;
      const meta = c.meta ? `<small class="sheet-choice-meta">${escapeHtml(c.meta)}</small>` : '';
      return `<button type="button" class="${classNames.join(' ')}" data-value="${escapeHtml(c.id)}" aria-pressed="${selectedNow}">${main}${meta}</button>`;
    }).join('');
    $$('button', root).forEach(button => button.addEventListener('click', () => onSelect(button.dataset.value)));
  }

  function sheetSelectValue(id, value) {
    const input = $('#' + id);
    input.value = String(value);
    input.dispatchEvent(new Event('change', {bubbles:true}));
    syncSheetChoices();
  }

  function syncSheetChoices() {
    const map = [['sheetFormatChoices', $('#sheetFormat')?.value], ['sheetQuantityChoices', $('#sheetQuantity')?.value], ['sheetLaminationChoices', $('#sheetLamination')?.value]];
    for (const [id, selected] of map) $$('#' + id + ' .sheet-choice').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.value === String(selected))));
  }

  function renderSheetMeta(meta) {
    $('#sheetFormat').innerHTML = (meta.formats || []).map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.custom ? 'Произвольный' : f.label)}${!f.custom && f.width && f.height ? ` (${Number(f.width)} × ${Number(f.height)})` : ''}</option>`).join('');
    const order = ['4+0','4+4','1+0','1+1','0+0'];
    const types = [...(meta.print_types || [])].sort((a,b) => order.indexOf(a) - order.indexOf(b));
    $('#sheetPrintType').innerHTML = types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    if (types.includes('4+0')) $('#sheetPrintType').value = '4+0';
    const laminations = (meta.post_processing || []).filter(x => x.group === 'lamination');
    $('#sheetLamination').innerHTML = `<option value="">Без ламинации</option>${laminations.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('')}`;
    sheetChoices('sheetLaminationChoices', [{id:'',label:'Без ламинации'}, ...laminations], '', value => sheetSelectValue('sheetLamination',value));
    sheetChoices('sheetQuantityChoices', (meta.quantity_presets || []).map(q => ({id:q,label:formatInt(q)})), $('#sheetQuantity').value, value => sheetSelectValue('sheetQuantity',value));
    const groups = new Map();
    for (const x of (meta.post_processing || []).filter(x => x.group !== 'lamination')) {
      const title = /бигов|перфорац/iu.test(x.label) ? 'Сгибы и разделение' : /отверст|люверс/iu.test(x.label) ? 'Отверстия и крепление' : 'Дополнительная обработка';
      if (!groups.has(title)) groups.set(title, []);
      groups.get(title).push(x);
    }
    $('#sheetServices').innerHTML = [...groups].map(([title, items]) => `<section class="sheet-service-group"><h3>${escapeHtml(title)}</h3>${items.map(x => `<div class="option-row"><label class="check-label"><input class="sheet-service-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>${x.input_required ? `<label class="count-label" hidden>${escapeHtml(x.unit || 'шт')} / изделие<input class="sheet-service-count" data-service="${escapeHtml(x.id)}" type="number" min="1" step="1" ${x.max_count ? `max="${Number(x.max_count)}"` : ''} value="${Number(x.default_count || 1)}" required disabled></label>` : ''}</div>`).join('')}</section>`).join('') || '<div class="muted">Нет доступных услуг.</div>';
    $('#sheetLogistics').innerHTML = (meta.logistics || []).map(x => `<label class="check-label option-row simple"><input class="sheet-logistic-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>`).join('') || '<div class="muted">Нет доступных услуг.</div>';
    $$('.sheet-service-check').forEach(cb => cb.addEventListener('change', () => {
      const count = $(`.sheet-service-count[data-service="${cssEscape(cb.value)}"]`);
      if (count) { count.disabled = !cb.checked; count.closest('label').hidden = !cb.checked; }
    }));
    $('#view-sheet').classList.add('sheet-enhanced');
    updateSheetFormat();
  }

  function sheetPaperChoices(preferred = $('#sheetPaperType').value, groupId = null, density = undefined) {
    const meta = state.sheetMeta;
    if (!meta) return;
    const format = (meta.formats || []).find(f => f.id === $('#sheetFormat').value);
    const allowed = format?.allowed_papers?.length ? format.allowed_papers : meta.papers || [];
    const catalog = (meta.paper_catalog || []).filter(p => allowed.includes(p.id));
    let chosen = catalog.find(p => p.id === preferred) || catalog.find(p => p.id === format?.default_paper) || catalog[0];
    const group = catalog.some(p => p.group === groupId) ? groupId : chosen?.group;
    const members = catalog.filter(p => p.group === group);
    if (!members.includes(chosen)) chosen = members[0];
    const weight = members.some(p => String(p.density ?? '') === String(density)) ? density : chosen?.density ?? '';
    const variants = members.filter(p => String(p.density ?? '') === String(weight));
    const groups = (meta.paper_groups || []).filter(g => catalog.some(p => p.group === g.id));
    $('#sheetPaperGroup').innerHTML = groups.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.label)}</option>`).join('');
    $('#sheetPaperGroup').value = group || '';
    const weights = [...new Set(members.map(p => p.density ?? ''))].sort((a,b) => a === '' ? 1 : b === '' ? -1 : Number(a)-Number(b));
    sheetChoices('sheetDensityChoices', weights.map(w => ({id:w,label:w === '' ? 'Без указанной плотности' : `${w} г/м²`})), weight, value => {
      sheetPaperChoices($('#sheetPaperType').value, $('#sheetPaperGroup').value, value);
      $('#sheetPaperType').dispatchEvent(new Event('change', {bubbles:true}));
    });
    $('#sheetPaperType').innerHTML = variants.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.label)}</option>`).join('');
    if (variants.some(p => p.id === chosen?.id)) $('#sheetPaperType').value = chosen.id;
    $('#sheetPaperVariant').hidden = variants.length <= 1;
    $('#sheetPaperGroup').required = groups.length > 0;
    $('#sheetPaperType').required = variants.length > 0;
  }

  function updateSheetQuantityMultiplicity(pieces) {
    const label = $('#sheetQuantityLabel');
    if (!label) return;
    const count = Number(pieces);
    label.textContent = Number.isInteger(count) && count > 1
      ? `Тираж, шт. (Раскладка кратно ${formatInt(count)} шт.)`
      : 'Тираж, шт.';
  }

  function updateSheetFormat() {
    const meta = state.sheetMeta;
    if (!meta) return;
    const row = (meta.formats || []).find(f => f.id === $('#sheetFormat').value);
    $('#sheetCustomSize').classList.toggle('hidden', !row?.custom);
    ['#sheetWidth','#sheetHeight'].forEach(id => { $(id).required = !!row?.custom; $(id).disabled = !row?.custom; });
    sheetChoices('sheetFormatChoices', (meta.formats || []).map(f => ({
      id: f.id,
      label: f.custom ? 'Произвольный' : f.label,
      meta: !f.custom && f.width && f.height ? `${f.width} × ${f.height}` : '',
      stacked: true,
      className: 'sheet-format-choice',
    })), row?.id, value => sheetSelectValue('sheetFormat',value));
    sheetPaperChoices();
    // For custom sizes the authoritative layout comes from the PHP calculation.
    // Never retain the multiplicity of the previously selected preset.
    updateSheetQuantityMultiplicity(row?.custom ? null : row?.pieces);
  }

  function sheetSignature() { return JSON.stringify([collectSheetParams(), state.admin]); }
  function sheetResultIsCurrent() {
    return !!state.sheetLastResult && !state.sheetBusy && state.sheetResultSignature === sheetSignature();
  }

  function setSheetStatus(message, busy = false) {
    state.sheetBusy = busy;
    $('#sheetSummaryBar').hidden = false;
    $('#sheetSummaryBar').dataset.stale = sheetResultIsCurrent() ? 'false' : 'true';
    $('#sheetSummaryStatus').textContent = message;
    $('#sheetResult').setAttribute('aria-busy', String(busy));
    if (!sheetResultIsCurrent()) $('#sheetSummaryTotal').setAttribute('aria-label', 'Устаревшая цена, ожидается пересчёт');
    else $('#sheetSummaryTotal').removeAttribute('aria-label');
    if (!sheetResultIsCurrent()) $('#sheetSummaryTotal').setAttribute('aria-label', 'Устаревшая цена, ожидается пересчёт');
    else $('#sheetSummaryTotal').removeAttribute('aria-label');
    $('#sheetAdminPrice').dataset.stale = sheetResultIsCurrent() ? 'false' : 'true';
    $$('#sheetCopyActions button, #sheetResult .copy-template-control button, #sheetResult button[id$="CopyBtn"]').forEach(b => { b.disabled = !sheetResultIsCurrent(); });
  }

  function scheduleSheetRecalc(event) {
    if (!state.sheetMeta || (event?.type === 'change' && sheetResultIsCurrent())) return;
    window.clearTimeout(state.sheetRecalcTimer);
    state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    $('#sheetSummaryCalculate').hidden = true;
    setSheetStatus('Пересчитываем…', true);
    if (!$('#sheetCalculatorForm').checkValidity()) {
      setSheetStatus('Заполните обязательные поля заказа. Предыдущая сумма неактуальна.', true);
      return;
    }
    const delay = event?.type === 'input' ? 400 : 0;
    state.sheetRecalcTimer = window.setTimeout(() => calculateSheet(false), delay);
  }

  async function calculateSheet(showErrors = true) {
    if (!state.sheetMeta) return;
    window.clearTimeout(state.sheetRecalcTimer);
    const id = state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    if (!$('#sheetCalculatorForm').checkValidity()) {
      setSheetStatus('Укажите корректные значения в полях заказа. Предыдущая сумма неактуальна.', true);
      if (showErrors) {
        const invalid = $('#sheetCalculatorForm').querySelector(':invalid');
        if (invalid?.classList.contains('sheet-native-control')) $('#sheetSummaryStatus').textContent = 'Выберите формат или тип ламинации из доступных вариантов.';
        else $('#sheetCalculatorForm').reportValidity();
      }
      return;
    }
    const params = collectSheetParams();
    const signature = sheetSignature();
    state.sheetLastParams = params;
    state.sheetAbort = new AbortController();
    $('#sheetSummaryCalculate').hidden = true;
    setSheetStatus('Пересчитываем…', true);
    try {
      const data = await api('calculator.calculate', {method:'POST',body:{module:'sheet',params},signal:state.sheetAbort.signal});
      if (id !== state.sheetRequestId || signature !== sheetSignature()) return;
      state.sheetLastResult = data.result;
      state.sheetResultSignature = signature;
      state.sheetHasCalculated = true;
      renderSheetResult(data.result);
      renderSheetPanel(data.result);
      setSheetStatus(data.result.quantity_adjusted ? `Производственный тираж: ${formatInt(data.result.calculation_quantity)} шт.` : 'Расчёт актуален', false);
    } catch (e) {
      if (id !== state.sheetRequestId || signature !== sheetSignature() || e.name === 'AbortError') return;
      setSheetStatus(`Не удалось пересчитать: ${e.message}. Предыдущая сумма неактуальна.`, true);
      $('#sheetSummaryCalculate').hidden = false;
      if (showErrors) flash(e.message, 'error');
    }
  }

  function renderSheetPanel(result) {
    // Server response includes actual pieces per sheet for arbitrary dimensions.
    // This is called only for the latest request after signature validation.
    if ($('#sheetFormat')?.value === 'Кастомный') {
      updateSheetQuantityMultiplicity(result.format?.pieces_per_sheet);
    }
    $('#sheetSummaryTotal').textContent = `${formatMoney(result.selling_price)} ₽`;
    $('#sheetSummaryUnit').textContent = `${formatMoney(result.price_per_piece)} ₽ / шт.`;
    const required = Number(result.requested_quantity || result.selection?.quantity || state.sheetLastParams?.quantity || 0);
    const actual = Number(result.calculation_quantity || required);
    $('#sheetRequiredQuantity').textContent = required > 0 ? `Требуемый тираж: ${formatInt(required)} шт.` : '';
    const admin = !!state.admin && !!result.admin;
    const adminPrice = $('#sheetAdminPrice');
    adminPrice.hidden = !admin;
    $('#sheetSummaryPrices').classList.toggle('has-admin-price', admin);
    if (admin) {
      const cost = Number(result.admin.cost?.total || 0);
      $('#sheetAdminTotal').textContent = `${formatMoney(cost)} ₽`;
      $('#sheetAdminUnit').textContent = actual > 0 ? `${formatMoney(cost / actual)} ₽ / шт.` : '';
      $('#sheetActualQuantity').textContent = actual > 0 ? `Фактический тираж: ${formatInt(actual)} шт.` : '';
    } else {
      $('#sheetAdminTotal').textContent = '—';
      $('#sheetAdminUnit').textContent = '';
      $('#sheetActualQuantity').textContent = '';
    }
    $('#sheetCopyActions').innerHTML = copyTemplateButtonHtml('sheet','sheetPanelClientCopy','client','Скопировать расчёт') + (admin ? copyTemplateButtonHtml('sheet','sheetPanelSupplierCopy','supplier','Скопировать закупку') : '');
    bindCopyTemplateControl('sheet','sheetPanelClientCopy',result,sheetCopyContext,sheetFallbackText,'client');
    if (admin) bindCopyTemplateControl('sheet','sheetPanelSupplierCopy',result,r => supplierCopyContext('sheet',r,sheetCopyContext),r => supplierFallbackText('sheet',r,sheetCopyContext),'supplier');
    $('#sheetFullDetails').hidden = !admin;
    $('#sheetFullDetails').open = admin;
  }

  function clearSheetAccess() {
    state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    window.clearTimeout(state.sheetRecalcTimer);
    state.sheetLastResult = null;
    state.sheetResultSignature = null;
    state.sheetMarkupOverride = null;
    $('#sheetResult')?.replaceChildren();
    $('#sheetCopyActions')?.replaceChildren();
    $('#sheetAdminPrice').hidden = true;
    $('#sheetSummaryPrices').classList.remove('has-admin-price');
    $('#sheetAdminTotal').textContent = '—';
    $('#sheetAdminUnit').textContent = '';
    $('#sheetActualQuantity').textContent = '';
    $('#sheetRequiredQuantity').textContent = '';
    if ($('#sheetFullDetails')) { $('#sheetFullDetails').hidden = true; $('#sheetFullDetails').open = false; }
    if ($('#sheetSummaryTotal')) $('#sheetSummaryTotal').textContent = '—';
    if ($('#sheetSummaryUnit')) $('#sheetSummaryUnit').textContent = '';
    if (state.sheetMeta) setSheetStatus('Параметры обновлены. Ожидаем расчёт.', true);
  }

  function bindSheetWorkspace() {
    $('#sheetSummaryCalculate')?.addEventListener('click', () => state.sheetMeta ? calculateSheet(true) : loadSheetMeta());
    $('#sheetPaperGroup')?.addEventListener('change', () => { sheetPaperChoices($('#sheetPaperType').value, $('#sheetPaperGroup').value); scheduleSheetRecalc(); });
    $('#sheetCalculatorForm')?.addEventListener('input', syncSheetChoices);
    $('#sheetCalculatorForm')?.addEventListener('change', syncSheetChoices);
    $('#sheetCalculatorForm')?.addEventListener('input', event => {
      if ($('#sheetFormat')?.value === 'Кастомный' && (event.target.id === 'sheetWidth' || event.target.id === 'sheetHeight')) {
        updateSheetQuantityMultiplicity(null);
      }
      if (event.target.type === 'number') scheduleSheetRecalc(event);
    });
    $('#sheetCalculatorForm')?.addEventListener('change', event => {
      // Number fields use the input debounce; presets dispatch change explicitly.
      if (event.target.type === 'number' && event.isTrusted) return;
      scheduleSheetRecalc(event);
    });
    $('#sheetCalculatorForm')?.addEventListener('reset', () => window.setTimeout(() => { updateSheetFormat(); scheduleSheetRecalc(); },0));
    $('#sheetCalculatorForm .calculator-actions').hidden = true;
    $('#sheetSummaryBar').hidden = false;
  }

  function renderSheetResult(result) {
    const root = $('#sheetResult');
    const qNotice = result.quantity_adjusted ? `<div class="notice info">Расчёт выполнен на <strong>${formatInt(result.calculation_quantity)} шт.</strong> по производственной кратности. Клиентский тираж: ${formatInt(result.requested_quantity)} шт.</div>` : '';
    if (!state.admin || !result.admin) {
      root.innerHTML = `
        <div class="card quote-card">
          <div class="eyebrow">Коммерческое предложение</div>
          <h2>${escapeHtml(result.title)}</h2>
          ${qNotice}
          ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.', 'без распределения логистики на единицу')}
          <div class="quote-grid">
            <div><span>Формат</span><strong>${escapeHtml(result.format.label)}</strong></div>
            <div><span>Тираж</span><strong>${formatInt(result.requested_quantity)} шт.</strong></div>
            <div><span>Печать</span><strong>${escapeHtml(printTypeLabel(result.selection.print_type))}</strong></div>
            <div><span>Бумага</span><strong>${escapeHtml(result.selection.paper_type)}</strong></div>
            <div><span>Срок производства</span><strong>${escapeHtml(result.production_time?.label || 'уточняйте')}</strong></div>
          </div>
          ${renderManagerOptions(result)}
        </div>`;
      return;
    }

    const a = result.admin;
    root.innerHTML = `
      <div class="card admin-result-card">
        <div class="result-head"><div><div class="eyebrow">Администратор</div><h2>Детальный расчёт</h2></div>${adminClientPriceHtml(result)}</div>
        ${qNotice}
        <div class="result-stats">
          <div><span>Себестоимость</span><strong>${formatMoney(a.cost.total)} ₽</strong>${adminUnitCostHtml(a.cost.total, result.calculation_quantity)}</div>
          <div><span>Наценка</span><strong>${formatMoney(a.pricing.markup_total)} ₽</strong><small>${a.pricing.applied_markup_percentage}% основная</small></div>
          <div><span>Чистая прибыль</span><strong>${formatMoney(a.pricing.profit)} ₽</strong><small>налог ${a.pricing.tax_rate_percentage}%: ${formatMoney(a.pricing.tax)} ₽</small></div>
        </div>

        <div class="admin-columns">
          <div>
            <h3>Себестоимость</h3>
            <div class="detail-table">
              ${detailRow('Бумага', `${formatInt(a.paper.sheets)} лист. × ${formatMoney(a.paper.price_per_sheet)} ₽`, a.cost.paper)}
              ${detailRow('Печать ' + a.print.type, `${formatInt(a.print.range_sheets)} лист., диапазон ${a.print.range_key} · ${formatMoney(a.print.price_per_sheet)} ₽/лист`, a.cost.print)}
              ${a.post_processing.map(x => detailRow(x.name, x.description, x.cost)).join('')}
              ${a.logistics.map(x => detailRow(x.name, x.description, x.cost)).join('')}
              ${detailRow('Итого себестоимость', '', a.cost.total, true)}
            </div>
          </div>
          <div>
            <h3>Финансовая сводка</h3>
            <div class="detail-table">
              ${detailRow('База основной наценки', 'бумага + печать + ламинация', a.pricing.markup_base)}
              ${a.cost.additional_services > 0 ? detailRow('Наценка доп. услуг 50%', '', a.pricing.additional_services_markup) : ''}
              ${detailRow('Цена до округления', '', a.pricing.raw_selling_price)}
              ${detailRow('Округление', '', a.pricing.rounding)}
              ${detailRow(`Налог ${a.pricing.tax_rate_percentage}%`, '', a.pricing.tax)}
              ${detailRow('Цена реализации', '', a.pricing.selling_price, true)}
            </div>
          </div>
        </div>

        <div class="markup-control">
          <div><strong>Основная наценка</strong><span>По конфигурации: ${a.pricing.default_markup_percentage}%</span></div>
          <div class="markup-slider-row"><input id="sheetMarkupSlider" type="range" min="0" max="200" step="1" value="${a.pricing.applied_markup_percentage}"><input id="sheetMarkupNumber" type="number" min="0" max="300" step="1" value="${a.pricing.applied_markup_percentage}"><span>%</span><button id="sheetMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div>
        </div>
      </div>`;
    bindSheetAdminResult(result);
  }

  function renderManagerOptions(result) {
    const lamination = sheetLaminationInfo(result);
    const items = (result.selection.post_processing || []).filter(x => x.name !== lamination.id);
    const logistics = result.logistics_details || [];
    const logisticsNames = result.selection.logistics || [];
    if (!items.length && !logisticsNames.length && !lamination.id) return '';
    const serviceText = items.map(x => {
      const qty = Number(x.count) > 1 ? ` × ${formatInt(x.count)}` : '';
      const price = Number.isFinite(Number(x.client_price)) ? ` — ${formatMoney(x.client_price)} ₽` : '';
      return `${escapeHtml(x.name)}${qty}${price}`;
    }).join(', ');
    const logisticsText = logistics.length
      ? logistics.map(x => `${escapeHtml(x.name)} — ${formatMoney(x.client_price)} ₽`).join(', ')
      : logisticsNames.map(escapeHtml).join(', ');
    return `<div class="quote-options">
      ${lamination.id ? `<div><span>Ламинация</span><strong>${escapeHtml(lamination.label)}</strong></div>` : ''}
      ${items.length ? `<div><span>Постпечатная обработка</span><strong>${serviceText}</strong></div>` : ''}
      ${logisticsNames.length ? `<div><span>Дополнительно</span><strong>${logisticsText}</strong></div>` : ''}
    </div>`;
  }

  function detailRow(name, description, value, strong = false) {
    return `<div class="detail-row ${strong ? 'total' : ''}"><div><strong>${escapeHtml(name)}</strong>${description ? `<span>${escapeHtml(description)}</span>` : ''}</div><b>${formatMoney(value)} ₽</b></div>`;
  }

  function bindSheetAdminResult(result) {
    // Keep the column headings required by modules-results.js, without copy controls.
    bindAdminResult({ module:'sheet', dom:'sheet', key:'sheet', calculate:s => calculateSheet(s) }, result, sheetCopyContext, sheetFallbackText, { recalc:() => scheduleSheetRecalc(), sliderCap:200, clientCopy:false });
  }

  function sheetLaminationInfo(result) {
    const selectedId = String(state.sheetLastParams?.post_processing?.find(x =>
      (state.sheetMeta?.post_processing || []).some(p => p.id === x.name && p.group === 'lamination')
    )?.name || '');
    const entry = (state.sheetMeta?.post_processing || []).find(x => x.group === 'lamination' && x.id === selectedId);
    // Lamination is still calculated by the PHP post-processing engine.
    return { id: selectedId, label: entry?.label || selectedId };
  }

  function sheetCopyContext(result) {
    const lamination = sheetLaminationInfo(result);
    const serviceItems = (result.selection.post_processing || []).filter(x => x.name !== lamination.id);
    const servicesPlain = serviceItems.map(x=>`${x.name}${Number(x.count)>1?` × ${x.count}`:''}`).join(', ');
    const servicesPriced = serviceItems.map(x=>{
      const qty = Number(x.count)>1 ? ` × ${x.count}` : '';
      const price = Number.isFinite(Number(x.client_price)) ? ` — ${formatMoney(x.client_price)} ₽` : '';
      return `${x.name}${qty}${price}`;
    }).join(', ');
    const logisticsNames = result.selection.logistics || [];
    const logisticsDetails = result.logistics_details || [];
    const logisticsPlain = logisticsNames.join(', ');
    const logisticsPriced = logisticsDetails.length
      ? logisticsDetails.map(x=>`${x.name} — ${formatMoney(x.client_price)} ₽`).join(', ')
      : logisticsPlain;
    const print = printTypeParts(result.selection.print_type);
    return {title:'Листовая продукция',format:(() => { const label = String(result.format?.label || ''); const match = label.match(/^\s*Кастомный\s*\(([^)]+)\)\s*$/iu); return match ? match[1].trim() : label; })(),quantity:`${formatInt(result.requested_quantity)} шт.`,production_quantity:`${formatInt(result.calculation_quantity || result.requested_quantity)} шт.`,print_type:printTypeLabel(result.selection.print_type),print_code:print.code,print_sides:print.sides,print_color:print.color,print_description:print.description,paper:result.selection.paper_type,lamination:lamination.id ? lamination.label : '',postpress:servicesPriced,postpress_plain:servicesPlain,additional_services:logisticsPriced,additional_services_plain:logisticsPlain,services:servicesPriced,services_plain:servicesPlain,logistics:logisticsPriced,logistics_plain:logisticsPlain,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }
  function sheetFallbackText(result) { const c=sheetCopyContext(result); return [`${c.title}: ${c.format}`,`Тираж: ${c.quantity}`,c.production_quantity?`Расчётный производственный тираж: ${c.production_quantity}`:'',`Печать: ${c.print_type}`,`Бумага: ${c.paper}`,c.lamination?`Ламинация: ${c.lamination}`:'',c.postpress?`Постпечатная обработка: ${c.postpress}`:'',c.additional_services?`Доп. услуги: ${c.additional_services}`:'',`Срок производства: ${c.lead_time}`,`Стоимость: ${c.total}`,`Цена за шт.: ${c.unit_price}`].filter(Boolean).join('\n'); }


  async function openNotepadCalculator() {
    showView('notepad');
    if (!state.notepadMeta) await loadNotepadMeta();
  }

  async function loadNotepadMeta() {
    const result = $('#notepadResult');
    if (result) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=notepad' });
      state.notepadMeta = data.meta;
      renderNotepadMeta(data.meta);
      window.setTimeout(() => scheduleNotepadRecalc(), 0);
      if (result) result.innerHTML = '<div class="card result-empty"><strong>Блокноты готовы к расчёту.</strong><span>Заполните параметры и нажмите «Рассчитать стоимость».</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    }
  }

  function renderNotepadMeta(meta) {
    const defaults = meta.defaults || {};
    const format = $('#notepadFormat');
    format.innerHTML = (meta.formats || []).map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.label)}${f.width && f.height ? ` · ${f.width}×${f.height}` : ''}</option>`).join('');
    if ((meta.formats || []).some(f => f.id === defaults.format)) format.value = defaults.format;

    $('#notepadOrientation').innerHTML = (meta.orientations || []).map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('');
    if ((meta.orientations || []).some(x => x.id === defaults.orientation)) $('#notepadOrientation').value = defaults.orientation;

    $('#notepadBinding').innerHTML = (meta.bindings || []).map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('');
    if ((meta.bindings || []).some(x => x.id === defaults.binding)) $('#notepadBinding').value = defaults.binding;

    $('#notepadCoverPaper').innerHTML = (meta.cover_papers || []).map(x => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join('');
    if ((meta.cover_papers || []).includes(defaults.cover_paper)) $('#notepadCoverPaper').value = defaults.cover_paper;
    $('#notepadBlockPaper').innerHTML = (meta.block_papers || []).map(x => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join('');
    if ((meta.block_papers || []).includes(defaults.block_paper)) $('#notepadBlockPaper').value = defaults.block_paper;

    const order = ['4+0','4+4','1+0','1+1','0+0'];
    const types = [...(meta.print_types || [])].sort((a,b) => {
      const ai = order.indexOf(a), bi = order.indexOf(b);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
    const printOptions = types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(printTypeLabel(t))}</option>`).join('');
    $('#notepadCoverPrint').innerHTML = printOptions;
    $('#notepadBlockPrint').innerHTML = printOptions;
    if (types.includes(defaults.cover_print)) $('#notepadCoverPrint').value = defaults.cover_print;
    if (types.includes(defaults.block_print)) $('#notepadBlockPrint').value = defaults.block_print;

    $('#notepadCoverLamination').innerHTML = `<option value="">Без ламинации</option>${(meta.laminations || []).map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('')}`;

    $('#notepadServices').innerHTML = (meta.services || []).map(x => `
      <label class="check-label option-row simple"><input class="notepad-service-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>`).join('') || '<div class="muted">Нет доступных услуг.</div>';
    $$('.notepad-service-check').forEach(cb => cb.addEventListener('change', () => { updateNotepadSheetInfo(); scheduleNotepadRecalc(); }));

    $('#notepadQuantity').value = String(defaults.quantity ?? 1);
    $('#notepadPages').value = String(defaults.pages ?? 50);
    updateNotepadFormat();
  }

  function notepadCustomPieces() {
    const meta = state.notepadMeta;
    const width = Number($('#notepadWidth')?.value || 0);
    const height = Number($('#notepadHeight')?.value || 0);
    if (!meta || !width || !height) return 0;
    const area = meta.printable_area || {};
    const pw = Number(area.width || 312), ph = Number(area.height || 440), bleed = Number(area.bleed || 2);
    const w = width + bleed * 2, h = height + bleed * 2;
    if (w <= 0 || h <= 0) return 0;
    const normal = Math.floor(pw / w) * Math.floor(ph / h);
    const rotated = Math.floor(pw / h) * Math.floor(ph / w);
    return Math.max(normal, rotated);
  }

  function updateNotepadFormat() {
    const meta = state.notepadMeta;
    if (!meta) return;
    const row = (meta.formats || []).find(x => x.id === $('#notepadFormat').value);
    $('#notepadCustomSize').classList.toggle('hidden', !row?.custom);
    updateNotepadSheetInfo();
    scheduleNotepadRecalc();
  }

  function updateNotepadSheetInfo() {
    const meta = state.notepadMeta;
    const box = $('#notepadSheetInfo');
    if (!meta || !box) return;
    const row = (meta.formats || []).find(x => x.id === $('#notepadFormat').value);
    let pieces = Number(row?.pieces || 0);
    if (row?.custom) pieces = notepadCustomPieces();
    const quantity = Math.max(0, Number($('#notepadQuantity').value || 0));
    const pages = Math.max(0, Number($('#notepadPages').value || 0));
    if (!pieces || !quantity || !pages) {
      box.innerHTML = 'Укажите формат, размеры, тираж и количество листов для расчёта раскладки.';
      return;
    }
    const coverSheets = Math.ceil((quantity * 2) / pieces);
    const blockSheets = Math.ceil((quantity * pages) / pieces);
    const total = coverSheets + blockSheets;
    box.innerHTML = `<strong>Раскладка:</strong> ${formatInt(pieces)} стр. на SRA3 · <strong>обложка/подложка:</strong> ${formatInt(coverSheets)} лист. · <strong>блок:</strong> ${formatInt(blockSheets)} лист. · <strong>всего:</strong> ${formatInt(total)} лист. SRA3`;
  }

  function collectNotepadParams() {
    const params = {
      format: $('#notepadFormat').value,
      quantity: Number($('#notepadQuantity').value || 0),
      pages: Number($('#notepadPages').value || 0),
      orientation: $('#notepadOrientation').value,
      cover_paper: $('#notepadCoverPaper').value,
      cover_print: $('#notepadCoverPrint').value,
      cover_lamination: $('#notepadCoverLamination').value,
      block_paper: $('#notepadBlockPaper').value,
      block_print: $('#notepadBlockPrint').value,
      binding: $('#notepadBinding').value,
      post_processing: $$('.notepad-service-check:checked').map(x => x.value),
    };
    if ($('#notepadFormat').value === 'Кастомный') {
      params.width = Number($('#notepadWidth').value || 0);
      params.height = Number($('#notepadHeight').value || 0);
    }
    if (state.admin && state.notepadMarkupOverride !== null) params.main_markup_percentage = state.notepadMarkupOverride;
    return params;
  }

  function scheduleNotepadRecalc() { scheduleCalculation(CALCULATORS.notepad); }

  async function calculateNotepad(showErrors = true) { return runCalculation(CALCULATORS.notepad, showErrors); }

  function notepadOrientationLabel(value) {
    return value === 'short' ? 'По короткой стороне' : 'По длинной стороне';
  }

  function renderNotepadResult(result) {
    const root = $('#notepadResult');
    if (!root) return;
    const s = result.selection || {};
    const serviceNames = s.post_processing || [];
    // 2.5.35: only administrators receive production cost in the summary.
    const notepadAside = $('#view-notepad .v2-shared-aside');
    if (notepadAside) {
      let costBox = notepadAside.querySelector('.notepad-side-cost');
      if (!costBox) {
        costBox = document.createElement('div');
        costBox.className = 'notepad-side-cost';
        const summary = $('#notepadSummaryBar');
        summary?.querySelector('.calc-summary-info')?.appendChild(costBox);
      }
      const adminCost = state.admin && result.admin ? result.admin.cost : null;
      costBox.hidden = !adminCost;
      costBox.innerHTML = adminCost ? `<div class="notepad-side-cost-title">Себестоимость</div>
        <strong>${formatMoney(adminCost.total)} ₽</strong>
        <span>${formatMoney(actualAdminUnitPrice(adminCost.total, result.quantity))} ₽ / шт.</span>
        <small>Фактический тираж: ${formatInt(result.quantity)} шт.</small>` : '';
      notepadAside.classList.toggle('notepad-has-cost', !!adminCost);
    }
    if (!state.admin || !result.admin) {
      root.innerHTML = `
        <div class="card quote-card">
          <div class="eyebrow">Коммерческое предложение</div>
          <h2>Блокнот ${escapeHtml(result.format.label)}</h2>
          ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.')}
          <div class="quote-grid">
            <div><span>Формат</span><strong>${escapeHtml(result.format.label)}</strong></div>
            <div><span>Тираж</span><strong>${formatInt(result.quantity)} шт.</strong></div>
            <div><span>Листов в блокноте</span><strong>${formatInt(result.pages)}</strong></div>
            <div><span>Брошюровка</span><strong>${escapeHtml(notepadOrientationLabel(s.orientation))}</strong></div>
            <div><span>Обложка / подложка</span><strong>${escapeHtml(s.cover_paper)}, ${escapeHtml(printTypeLabel(s.cover_print))}</strong></div>
            <div><span>Блок</span><strong>${escapeHtml(s.block_paper)}, ${escapeHtml(printTypeLabel(s.block_print))}</strong></div>
            <div><span>Пружина</span><strong>${escapeHtml(s.binding)}</strong></div>
            <div><span>Срок производства</span><strong>${escapeHtml(result.production_time?.label || 'уточняйте')}</strong></div>
          </div>
          ${(s.cover_lamination || serviceNames.length) ? `<div class="quote-options">
            ${s.cover_lamination ? `<div><span>Ламинация обложки</span><strong>${escapeHtml(s.cover_lamination)}</strong></div>` : ''}
            ${serviceNames.length ? `<div><span>Постпечатная обработка</span><strong>${serviceNames.map(escapeHtml).join(', ')}</strong></div>` : ''}
          </div>` : ''}
          ${copyTemplateButtonHtml('notepad','notepadCopyBtn')}
        </div>`;
      bindCopyTemplateControl('notepad','notepadCopyBtn',result,notepadCopyContext,notepadFallbackText);
      return;
    }

    const a = result.admin;
    const coverLam = a.cover?.lamination;
    root.innerHTML = `
      <div class="card admin-result-card">
        <div class="result-head"><div><div class="eyebrow">Администратор</div><h2>Детальный расчёт блокнота</h2></div>${adminClientPriceHtml(result)}</div>
        <div class="result-stats">
          <div><span>Себестоимость</span><strong>${formatMoney(a.cost.total)} ₽</strong>${adminUnitCostHtml(a.cost.total, result.quantity)}</div>
          <div><span>Наценка</span><strong>${formatMoney(a.pricing.markup_total)} ₽</strong><small>${a.pricing.applied_markup_percentage}%</small></div>
          <div><span>Чистая прибыль</span><strong>${formatMoney(a.pricing.profit)} ₽</strong><small>налог ${a.pricing.tax_rate_percentage}%: ${formatMoney(a.pricing.tax)} ₽</small></div>
        </div>

        <div class="admin-columns">
          <div>
            <h3 class="admin-column-heading">Расходы и себестоимость</h3>
            <div class="notepad-cost-table-scroll"><table class="notepad-cost-table"><thead><tr><th>Операция</th><th>Расчёт / тариф</th><th>Сумма</th></tr></thead><tbody>
              ${notepadCostRow('Обложка/подложка · бумага', `${formatInt(a.cover.paper.sheets)} лист. × ${formatMoney(a.cover.paper.price_per_sheet)} ₽`, a.cover.paper.cost)}
              ${notepadCostRow(`Обложка/подложка · печать ${a.cover.print.type}`, `${a.cover.print.description} · ${formatMoney(a.cover.print.price_per_sheet)} ₽/лист`, a.cover.print.cost)}
              ${coverLam ? notepadCostRow(`Обложка · ${coverLam.name}`, coverLam.description, coverLam.cost) : ''}
              ${notepadCostRow('Блок · бумага', `${formatInt(a.block.paper.sheets)} лист. × ${formatMoney(a.block.paper.price_per_sheet)} ₽`, a.block.paper.cost)}
              ${notepadCostRow(`Блок · печать ${a.block.print.type}`, `${a.block.print.description} · ${formatMoney(a.block.print.price_per_sheet)} ₽/лист`, a.block.print.cost)}
              ${notepadCostRow(a.binding.name, a.binding.description, a.binding.cost)}
              ${(a.post_processing || []).map(x => notepadCostRow(x.name, x.description, x.cost)).join('')}
              ${notepadCostRow('Итого себестоимость', `${formatInt(result.sheets.total)} лист. SRA3`, a.cost.total, true)}
            </tbody></table></div>
          </div>
          <div>
            <h3 class="admin-column-heading">Продажа, наценки и прибыль</h3>
            <div class="notepad-finance-kpis">
              <div><span>Себестоимость</span><strong>${formatMoney(a.cost.total)} ₽</strong><small>${formatMoney(actualAdminUnitPrice(a.cost.total, result.quantity))} ₽ / шт.</small></div>
              <div><span>Наценка</span><strong>${formatMoney(a.pricing.markup_total)} ₽</strong><small>${a.pricing.applied_markup_percentage}% основная</small></div>
              <div><span>Чистая прибыль</span><strong>${formatMoney(a.pricing.profit)} ₽</strong><small>Налог ${a.pricing.tax_rate_percentage}%: ${formatMoney(a.pricing.tax)} ₽</small></div>
            </div>
            <div class="detail-table">
              ${detailRow('База наценки', 'вся производственная себестоимость блокнота', a.pricing.markup_base)}
              ${detailRow('Цена до округления', '', a.pricing.raw_selling_price)}
              ${detailRow('Округление', '', a.pricing.rounding)}
              ${detailRow(`Налог ${a.pricing.tax_rate_percentage}%`, '', a.pricing.tax)}
              ${detailRow('Цена реализации', '', a.pricing.selling_price, true)}
            </div>
          </div>
        </div>

        <div class="markup-control">
          <div><strong>Основная наценка</strong><span>По конфигурации: ${a.pricing.default_markup_percentage}%</span></div>
          <div class="markup-slider-row"><input id="notepadMarkupSlider" type="range" min="0" max="200" step="1" value="${a.pricing.applied_markup_percentage}"><input id="notepadMarkupNumber" type="number" min="0" max="300" step="1" value="${a.pricing.applied_markup_percentage}"><span>%</span><button id="notepadMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div>
        </div>
      </div>`;
    bindNotepadAdminResult(result);
  }

  function notepadCostRow(name, description, value, strong = false) {
    return `<tr class="${strong ? 'total' : ''}"><th scope="row">${escapeHtml(name)}</th><td>${escapeHtml(description || '')}</td><td>${formatMoney(value)} ₽</td></tr>`;
  }

  function bindNotepadAdminResult(result) { bindAdminResult(CALCULATORS.notepad, result, notepadCopyContext, notepadFallbackText, { sliderCap:200 }); }

  function notepadCopyContext(result) {
    const s=result.selection||{}; const postpress=(s.post_processing||[]).join(', '); return {title:'Блокнот',format:result.format.label,quantity:`${formatInt(result.quantity)} шт.`,pages:formatInt(result.pages),cover:`${s.cover_paper}, ${printTypeLabel(s.cover_print)}`,cover_lamination:s.cover_lamination?`Ламинация обложки: ${s.cover_lamination}`:'',block:`${s.block_paper}, ${printTypeLabel(s.block_print)}`,binding:s.binding||'',binding_side:notepadOrientationLabel(s.orientation),postpress,postpress_plain:postpress,services:postpress,services_plain:postpress,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }
  function notepadFallbackText(result){const c=notepadCopyContext(result);return [`${c.title} ${c.format}`,`Тираж: ${c.quantity}`,`Количество листов: ${c.pages}`,`Обложка/подложка: ${c.cover}`,c.cover_lamination,`Блок: ${c.block}`,`Пружина: ${c.binding}`,`Брошюровка: ${c.binding_side}`,c.services,`Срок производства: ${c.lead_time}`,`Стоимость: ${c.total}`,`Цена за шт.: ${c.unit_price}`].filter(Boolean).join('\n');}


  async function openBrochureCalculator() {
    showView('brochure');
    if (!state.brochureMeta) await loadBrochureMeta();
  }

  async function loadBrochureMeta() {
    const result = $('#brochureResult');
    if (result) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=brochure' });
      state.brochureMeta = data.meta;
      renderBrochureMeta(data.meta);
      window.setTimeout(() => scheduleBrochureRecalc(), 0);
      if (result) result.innerHTML = '<div class="card result-empty"><strong>Брошюры готовы к расчёту.</strong><span>Выберите формат, скрепление и параметры печати.</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    }
  }

  function brochureSelect(selector, rows, selected = '', emptyLabel = null) {
    const el = $(selector); if (!el) return;
    const values = Array.isArray(rows) ? rows : [];
    const out = [];
    if (emptyLabel !== null) out.push(`<option value="">${escapeHtml(emptyLabel)}</option>`);
    out.push(...values.map(v => {
      const value = typeof v === 'string' ? v : v.id;
      const label = typeof v === 'string' ? v : (v.label ?? v.id);
      return `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`;
    }));
    el.innerHTML = out.join('');
    if (selected && values.some(v => (typeof v === 'string' ? v : v.id) === selected)) el.value = selected;
  }

  function renderBrochureMeta(meta) {
    const d = meta.defaults || {};
    brochureSelect('#brochureFormat', meta.formats || [], d.format || 'A5');
    brochureSelect('#brochureBindingSide', meta.binding_sides || [], d.binding_side || 'long');
    brochureSelect('#brochureBinding', meta.bindings || [], '', 'Без скрепления');
    const staple = (meta.bindings || []).find(x => x.kind === 'staple');
    if (staple) $('#brochureBinding').value = staple.id;

    const order = ['4+0','4+4','1+0','1+1'];
    const prints = [...(meta.print_types || [])].sort((a,b) => {
      const ai=order.indexOf(a), bi=order.indexOf(b); return (ai<0?999:ai)-(bi<0?999:bi);
    });
    brochureSelect('#brochureBlockPrint', prints.map(t => ({id:t,label:printTypeLabel(t)})), d.block_print || '4+4');
    brochureSelect('#brochureCoverPrint', prints.map(t => ({id:t,label:printTypeLabel(t)})), d.cover_print || '4+4');
    brochureSelect('#brochureBlockLamination', meta.laminations || [], '', 'Без ламинации');
    brochureSelect('#brochureCoverLamination', meta.laminations || [], '', 'Без ламинации');

    $('#brochureQuantity').value = String(d.quantity ?? 1);
    $('#brochureTotalPages').value = String(d.total_pages ?? d.block_pages ?? 12);

    $('#brochureServices').innerHTML = (meta.services || []).map((x, i) => `
      <div class="option-row service-row">
        <label class="check-label simple"><input class="brochure-service-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>
        ${x.input_required ? `<label class="count-label"><input class="brochure-service-count" data-service="${escapeHtml(x.id)}" type="number" min="1" ${x.max_count ? `max="${Number(x.max_count)}"` : ''} step="1" value="${Number(x.default_count || 1)}"><span>${escapeHtml(x.unit || 'шт')}</span></label>` : ''}
      </div>`).join('') || '<div class="muted">Нет доступных доп. услуг.</div>';
    $('#brochureLogistics').innerHTML = (meta.logistics || []).map(x => `<label class="check-label option-row simple"><input class="brochure-logistic-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>`).join('') || '<div class="muted">Нет дополнительных услуг.</div>';

    $$('.brochure-service-check,.brochure-logistic-check').forEach(el => el.addEventListener('change', scheduleBrochureRecalc));
    $$('.brochure-service-count').forEach(el => el.addEventListener('input', scheduleBrochureRecalc));
    updateBrochureFormat();
    updateBrochureCover();
    updateBrochureAssemblyVisibility();
    updateBrochureLayoutInfo();
  }

  function brochureCustomLayout(width, height) {
    const area = state.brochureMeta?.printable_area || {};
    const pw=Number(area.width || 312), ph=Number(area.height || 440), bleed=Number(area.bleed || 2);
    const w=Number(width||0)+bleed*2, h=Number(height||0)+bleed*2;
    if (w<=0 || h<=0) return {pieces:0,orientation:'horizontal'};
    const normal=Math.floor(pw/w)*Math.floor(ph/h), rotated=Math.floor(pw/h)*Math.floor(ph/w);
    return {pieces:Math.max(normal,rotated),orientation:normal>=rotated?'horizontal':'rotated'};
  }

  function brochureIsSingleSided(type) { return type === '4+0' || type === '1+0'; }
  function brochureBindingKind() {
    const id=$('#brochureBinding')?.value || '';
    return (state.brochureMeta?.bindings || []).find(x => x.id === id)?.kind || 'none';
  }

  function updateBrochureFormat() {
    const meta=state.brochureMeta; if (!meta) return;
    const row=(meta.formats || []).find(x => x.id === $('#brochureFormat').value);
    $('#brochureCustomSize')?.classList.toggle('hidden', !row?.custom);
    const currentBlock=$('#brochureBlockPaper').value;
    const currentCover=$('#brochureCoverPaper').value;
    const allowed=row?.allowed_papers?.length ? row.allowed_papers : (meta.papers || []);
    brochureSelect('#brochureBlockPaper', allowed, allowed.includes(currentBlock) ? currentBlock : (row?.default_paper || allowed[0] || ''));
    brochureSelect('#brochureCoverPaper', allowed, allowed.includes(currentCover) ? currentCover : (row?.default_paper || allowed[0] || ''));
    updateBrochureLayoutInfo(); scheduleBrochureRecalc();
  }

  function updateBrochureCover() {
    const enabled=!!$('#brochureHasCover')?.checked;
    $('#brochureCoverSettings')?.classList.toggle('hidden', !enabled);
    updateBrochurePagesRules();
    updateBrochureLayoutInfo(); scheduleBrochureRecalc();
  }

  function updateBrochurePagesRules() {
    const input=$('#brochureTotalPages'), hint=$('#brochurePagesHint');
    if (!input) return;
    const staple=brochureBindingKind()==='staple';
    input.step=staple?'4':'1';
    input.min=staple?($('#brochureHasCover')?.checked?'8':'4'):'1';
    if (hint) hint.textContent=staple
      ? 'Для скобы общее количество полос должно быть кратно 4. Если включена отдельная обложка и подложка, её 4 полосы входят в общее количество.'
      : 'Указывайте общее количество полос готовой брошюры. При отдельной обложке 4 полосы относятся к обложке, остальные — к блоку.';
  }

  function updateBrochureAssemblyVisibility() {
    const kind=brochureBindingKind();
    const relevant=kind==='spring' || kind==='staple';
    const checkbox=$('#brochureAssemblyEnabled');
    if (!state.admin && checkbox) checkbox.checked=true;
    $('#brochureAssemblyManagerNote')?.classList.toggle('hidden', state.admin || !relevant);
    $('#brochureAssemblyAdminRow')?.classList.toggle('hidden', !state.admin || !relevant);
    updateBrochurePagesRules();
    updateBrochureLayoutInfo();
  }

  function brochurePreviewData() {
    const meta=state.brochureMeta; if (!meta) return null;
    const format=$('#brochureFormat').value;
    const row=(meta.formats || []).find(x => x.id===format);
    let width=Number(row?.width||0), height=Number(row?.height||0);
    if (row?.custom) { width=Number($('#brochureWidth').value||0); height=Number($('#brochureHeight').value||0); }
    const q=Math.max(0,Number($('#brochureQuantity').value||0));
    const requestedTotal=Math.max(0,Number($('#brochureTotalPages').value||0));
    const hasCover=!!$('#brochureHasCover').checked;
    const coverPages=hasCover?4:0;
    const requested=Math.max(0,requestedTotal-coverPages);
    const kind=brochureBindingKind(), blockPrint=$('#brochureBlockPrint').value, coverPrint=$('#brochureCoverPrint').value;
    const divisor=kind==='staple'?4:1;
    const pages=requested;
    const invalidStaplePages=kind==='staple' && requestedTotal % 4 !== 0;
    const side=$('#brochureBindingSide').value || 'long';
    const spread=side==='short'?{width,height:height*2}:{width:width*2,height};
    const pageLayout=brochureCustomLayout(width,height), spreadLayout=brochureCustomLayout(spread.width,spread.height);
    const isStaple=kind==='staple';
    let coverUnits=hasCover?(isStaple?1:(brochureIsSingleSided(coverPrint)?2:1)):0;
    let blockUnits=isStaple?Math.ceil(pages/4):(brochureIsSingleSided(blockPrint)?pages:Math.ceil(pages/2));
    let blockPieces=isStaple?spreadLayout.pieces:pageLayout.pieces, coverPieces=isStaple?spreadLayout.pieces:pageLayout.pieces;
    let blockSheets=blockPieces>0?Math.ceil(blockUnits*q/blockPieces):0;
    let coverSheets=hasCover&&coverPieces>0?Math.ceil(coverUnits*q/coverPieces):0;
    let combined=false;
    if (!isStaple && hasCover && $('#brochureBlockPaper').value === $('#brochureCoverPaper').value && blockPrint===coverPrint && pageLayout.pieces>0) {
      const combinedPages=pages+2, units=brochureIsSingleSided(blockPrint)?combinedPages:Math.ceil(combinedPages/2);
      blockSheets=Math.ceil(units*q/pageLayout.pieces); coverSheets=0; combined=true;
    }
    return {width,height,q,requestedTotal,requested,pages,totalPages:pages+coverPages,coverPages,divisor,spread,pageLayout,spreadLayout,isStaple,invalidStaplePages,blockSheets,coverSheets,total:blockSheets+coverSheets,combined};
  }

  function updateBrochureLayoutInfo() {
    const box=$('#brochureLayoutInfo'); if (!box) return;
    const d=brochurePreviewData();
    if (!d || !d.width || !d.height || !d.q || !d.requestedTotal) { box.innerHTML='Укажите формат, тираж и общее количество страниц.'; return; }
    if (d.coverPages && d.requestedTotal <= d.coverPages) { box.innerHTML='<strong>Внимание:</strong> при отдельной обложке общее количество страниц должно быть больше 4.'; return; }
    if (d.invalidStaplePages) { box.innerHTML='<strong>Внимание:</strong> для брошюры на скобе количество полос должно быть кратно 4.'; return; }
    if (!d.pageLayout.pieces || !d.spreadLayout.pieces) {
      box.innerHTML=`<strong>Внимание:</strong> размер не проходит в печатное поле. Закрытый ${formatInt(d.width)}×${formatInt(d.height)} мм, раскрытый ${formatInt(d.spread.width)}×${formatInt(d.spread.height)} мм.`; return;
    }
    const adjust=` · всего страниц: ${formatInt(d.requestedTotal)}${d.coverPages?` (блок ${formatInt(d.pages)} + обложка ${formatInt(d.coverPages)})`:''}`;
    const mode=d.isStaple?`скоба, ${formatInt(d.spreadLayout.pieces)} разворота на SRA3`:`пружина/листовая сборка, ${formatInt(d.pageLayout.pieces)} закрытых листа на SRA3`;
    const combine=d.combined?' · обложка/подложка объединены с блоком по бумаге и печати':'';
    box.innerHTML=`<strong>Раскладка:</strong> ${mode}${adjust}<br><strong>SRA3:</strong> блок ${formatInt(d.blockSheets)}, обложка/подложка ${formatInt(d.coverSheets)}, всего ${formatInt(d.total)}${combine}`;
  }

  function collectBrochureParams() {
    const services=$$('.brochure-service-check:checked').map(cb => {
      const count=$(`.brochure-service-count[data-service="${cssEscape(cb.value)}"]`);
      return {name:cb.value,count:Math.max(1,Number(count?.value||1))};
    });
    const params={
      format:$('#brochureFormat').value,
      quantity:Number($('#brochureQuantity').value||0),
      total_pages:Number($('#brochureTotalPages').value||0),
      binding_side:$('#brochureBindingSide').value,
      binding:$('#brochureBinding').value,
      block_paper:$('#brochureBlockPaper').value,
      block_print:$('#brochureBlockPrint').value,
      block_lamination:$('#brochureBlockLamination').value,
      has_cover:!!$('#brochureHasCover').checked,
      cover_paper:$('#brochureCoverPaper').value,
      cover_print:$('#brochureCoverPrint').value,
      cover_lamination:$('#brochureCoverLamination').value,
      post_processing:services,
      logistics:$$('.brochure-logistic-check:checked').map(x=>x.value),
      assembly_enabled:state.admin ? !!$('#brochureAssemblyEnabled').checked : true,
    };
    if ($('#brochureFormat').value==='Кастомный') { params.width=Number($('#brochureWidth').value||0); params.height=Number($('#brochureHeight').value||0); }
    if (state.admin && state.brochureMarkupOverride!==null) params.main_markup_percentage=state.brochureMarkupOverride;
    return params;
  }

  function scheduleBrochureRecalc() { scheduleCalculation(CALCULATORS.brochure); }

  async function calculateBrochure(showErrors = true) { return runCalculation(CALCULATORS.brochure, showErrors); }

  function brochureSideLabel(v){return v==='short'?'По короткой стороне':'По длинной стороне';}

  function renderBrochureResult(result) {
    const root=$('#brochureResult'); if(!root)return;
    const s=result.selection||{};
    const pageNotice=result.page_adjusted?`<div class="notice info">Введено ${formatInt(result.requested_total_pages)} стр. всего; по технологии расчёт выполнен на <strong>${formatInt(result.calculation_total_pages)} стр.</strong>${result.cover_page_count?` (блок ${formatInt(result.calculation_block_pages)} + обложка ${formatInt(result.cover_page_count)})`:''}</div>`:'';
    if(!state.admin||!result.admin){
      root.innerHTML=`<div class="card quote-card">
        <div class="eyebrow">Коммерческое предложение</div><h2>Брошюра ${escapeHtml(result.format.label)}</h2>${pageNotice}
        ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.', 'без распределения логистики на единицу')}
        <div class="quote-grid">
          <div><span>Тираж</span><strong>${formatInt(result.quantity)} шт.</strong></div>
          <div><span>Всего полос</span><strong>${formatInt(result.requested_total_pages)}</strong>${result.cover_page_count?`<small>блок ${formatInt(result.calculation_block_pages)} + обложка ${formatInt(result.cover_page_count)}</small>`:''}</div>
          <div><span>Скрепление</span><strong>${escapeHtml(s.binding||'Без скрепления')}</strong></div>
          <div><span>Сторона</span><strong>${escapeHtml(brochureSideLabel(s.binding_side))}</strong></div>
          <div><span>Блок</span><strong>${escapeHtml(s.block_paper)}, ${escapeHtml(printTypeLabel(s.block_print))}</strong></div>
          <div><span>Обложка</span><strong>${s.has_cover?`${escapeHtml(s.cover_paper)}, ${escapeHtml(printTypeLabel(s.cover_print))}`:'Без отдельной обложки'}</strong></div>
          <div><span>SRA3</span><strong>${formatInt(result.sheets.total)} лист.</strong></div>
          <div><span>Срок производства</span><strong>${escapeHtml(result.production_time?.label||'уточняйте')}</strong></div>
        </div>
        ${brochureManagerOptions(result)}
        ${copyTemplateButtonHtml('brochure','brochureCopyBtn')}
      </div>`;
      bindCopyTemplateControl('brochure','brochureCopyBtn',result,brochureCopyContext,brochureFallbackText); return;
    }
    const a=result.admin, blockLam=a.block?.lamination, coverLam=a.cover?.lamination;
    root.innerHTML=`<div class="card admin-result-card">
      <div class="result-head"><div><div class="eyebrow">Администратор</div><h2>Детальный расчёт брошюры</h2></div>${adminClientPriceHtml(result)}</div>
      ${pageNotice}
      <div class="result-stats">
        <div><span>Себестоимость</span><strong>${formatMoney(a.cost.total)} ₽</strong>${adminUnitCostHtml(a.cost.total, result.quantity)}</div>
        <div><span>Наценка</span><strong>${formatMoney(a.pricing.markup_total)} ₽</strong><small>${a.pricing.applied_markup_percentage}%</small></div>
        <div><span>Чистая прибыль</span><strong>${formatMoney(a.pricing.profit)} ₽</strong><small>налог ${a.pricing.tax_rate_percentage}%: ${formatMoney(a.pricing.tax)} ₽</small></div>
      </div>
      <div class="admin-columns"><div><h3>Состав себестоимости</h3><div class="detail-table">
        ${detailRow('Блок · бумага',`${formatInt(a.block.paper.sheets)} лист. × ${formatMoney(a.block.paper.price_per_sheet)} ₽`,a.block.paper.cost)}
        ${detailRow(`Блок · печать ${a.block.print.type}`,`${a.block.print.description} · ${formatMoney(a.block.print.price_per_sheet)} ₽/лист`,a.block.print.cost)}
        ${blockLam?detailRow(`Блок · ${blockLam.name}`,blockLam.description,blockLam.cost):''}
        ${a.cover.enabled && !a.cover.combined_with_block?detailRow('Обложка/подложка · бумага',`${formatInt(a.cover.paper.sheets)} лист. × ${formatMoney(a.cover.paper.price_per_sheet)} ₽`,a.cover.paper.cost):''}
        ${a.cover.enabled && !a.cover.combined_with_block?detailRow(`Обложка/подложка · печать ${a.cover.print.type}`,`${a.cover.print.description} · ${formatMoney(a.cover.print.price_per_sheet)} ₽/лист`,a.cover.print.cost):''}
        ${a.cover.enabled && a.cover.combined_with_block?detailRow('Обложка/подложка', 'бумага и печать объединены с блоком', 0):''}
        ${coverLam?detailRow(`Обложка · ${coverLam.name}`,coverLam.description,coverLam.cost):''}
        ${a.binding?detailRow(a.binding.name,a.binding.description,a.binding.cost):''}
        ${(a.post_processing||[]).map(x=>detailRow(x.name,x.description,x.cost)).join('')}
        ${a.assembly.enabled?detailRow(`Сборка +${a.assembly.rate_percentage}%`,`база ${formatMoney(a.assembly.base)} ₽`,a.assembly.cost):''}
        ${(a.logistics||[]).map(x=>detailRow(x.name,x.description,x.cost)).join('')}
        ${detailRow('Итого себестоимость',`${formatInt(result.sheets.total)} лист. SRA3`,a.cost.total,true)}
      </div></div><div><h3>Финансовая сводка</h3><div class="detail-table">
        ${detailRow('База наценки','вся производственная себестоимость, включая сборку; без логистики',a.pricing.markup_base)}
        ${detailRow('Цена до округления','',a.pricing.raw_selling_price)}
        ${detailRow('Округление','',a.pricing.rounding)}
        ${detailRow(`Налог ${a.pricing.tax_rate_percentage}%`,'',a.pricing.tax)}
        ${detailRow('Цена реализации','',a.pricing.selling_price,true)}
      </div></div></div>
      <div class="markup-control"><div><strong>Основная наценка</strong><span>По конфигурации: ${a.pricing.default_markup_percentage}%</span></div><div class="markup-slider-row"><input id="brochureMarkupSlider" type="range" min="0" max="200" step="1" value="${a.pricing.applied_markup_percentage}"><input id="brochureMarkupNumber" type="number" min="0" max="300" step="1" value="${a.pricing.applied_markup_percentage}"><span>%</span><button id="brochureMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div></div>
      ${copyTemplateButtonHtml('brochure','brochureCopyBtn')}
    </div>`;
    bindBrochureAdminResult(result);
  }

  function brochureManagerOptions(result){
    const s=result.selection||{}, services=s.post_processing||[], log=s.logistics||[];
    const items=[];
    if(s.block_lamination)items.push(`Ламинация блока: ${escapeHtml(s.block_lamination)}`);
    if(s.cover_lamination)items.push(`Ламинация обложки: ${escapeHtml(s.cover_lamination)}`);
    if(services.length)items.push(`Доп. услуги: ${services.map(x=>`${escapeHtml(x.name)}${Number(x.count)>1?` × ${formatInt(x.count)}`:''}`).join(', ')}`);
    if(result.assembly_enabled)items.push('Сборка: включена');
    if(log.length)items.push(`Дополнительно: ${log.map(escapeHtml).join(', ')}`);
    return items.length?`<div class="quote-options">${items.map(x=>`<div><strong>${x}</strong></div>`).join('')}</div>`:'';
  }

  function bindBrochureAdminResult(result) { bindAdminResult(CALCULATORS.brochure, result, brochureCopyContext, brochureFallbackText, { sliderCap:200 }); }

  function brochureCopyContext(result){
    const s=result.selection||{}; const postpress=(s.post_processing||[]).map(x=>x.name).join(', '); const additionalServices=(s.logistics||[]).join(', '); return {title:'Брошюра',format:result.format.label,quantity:`${formatInt(result.quantity)} шт.`,spread_size:`${result.layout.spread.width}×${result.layout.spread.height} мм`,total_pages:formatInt(result.requested_total_pages),block_pages:formatInt(result.calculation_block_pages),cover_pages:result.cover_page_count?formatInt(result.cover_page_count):'',block:`${s.block_paper}, ${printTypeLabel(s.block_print)}`,block_lamination:s.block_lamination?`Ламинация блока: ${s.block_lamination}`:'',binding:s.binding||'без скрепления',binding_side:brochureSideLabel(s.binding_side),cover:s.has_cover?`Обложка/подложка: ${s.cover_paper}, ${printTypeLabel(s.cover_print)}`:'Обложка/подложка: без отдельной обложки и подложки',cover_lamination:s.cover_lamination?`Ламинация обложки: ${s.cover_lamination}`:'',postpress,postpress_plain:postpress,services:postpress,services_plain:postpress,assembly:result.assembly_enabled?'Сборка: включена':'',additional_services:additionalServices,additional_services_plain:additionalServices,logistics:additionalServices,logistics_plain:additionalServices,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }
  function brochureFallbackText(result){const c=brochureCopyContext(result);return [`${c.title}: ${c.format}`,`Тираж: ${c.quantity}`,`Сторона брошюровки: ${c.binding_side}`,`Раскрытый размер: ${c.spread_size}`,`Всего полос: ${c.total_pages}${c.cover_pages?` · блок ${c.block_pages} + обложка ${c.cover_pages}`:''}`,`Блок: ${c.block}`,c.block_lamination,`Скрепление: ${c.binding}`,c.cover,c.cover_lamination,c.services,c.assembly,c.logistics,`Срок производства: ${c.lead_time}`,`Стоимость: ${c.total}`,`Цена за шт.: ${c.unit_price}`].filter(Boolean).join('\n');}

  async function openCalendarCalculator() {
    showView('calendar');
    if (!state.calendarMeta) await loadCalendarMeta();
  }

  async function loadCalendarMeta() {
    const result = $('#calendarResult');
    if (result) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=calendar' });
      state.calendarMeta = data.meta;
      renderCalendarMeta(data.meta);
      window.setTimeout(() => scheduleCalendarRecalc(), 0);
      if (result) result.innerHTML = '<div class="card result-empty"><strong>Календари готовы к расчёту.</strong><span>Выберите тип календаря и параметры заказа.</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    }
  }

  function fillCalendarSelect(selector, values, selected = '', emptyLabel = null) {
    const el = $(selector);
    if (!el) return;
    const rows = Array.isArray(values) ? values : [];
    const options = [];
    if (emptyLabel !== null) options.push(`<option value="">${escapeHtml(emptyLabel)}</option>`);
    options.push(...rows.map(v => {
      const value = typeof v === 'string' ? v : v.id;
      const label = typeof v === 'string' ? v : (v.label ?? v.id);
      return `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`;
    }));
    el.innerHTML = options.join('');
    if (selected && rows.some(v => (typeof v === 'string' ? v : v.id) === selected)) el.value = selected;
  }

  function renderCalendarMeta(meta) {
    const d = meta.defaults || {};
    fillCalendarSelect('#calendarProductType', meta.product_types || [], d.product_type || 'mini-quarterly-3-blocks');
    $('#calendarQuantity').value = String(d.quantity ?? 50);

    const papers = meta.papers || [];
    const printOrder = ['4+0','4+4','1+0','1+1'];
    const prints = [...(meta.print_types || [])].sort((a,b) => {
      const ai = printOrder.indexOf(a), bi = printOrder.indexOf(b);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
    const laminations = meta.laminations || [];
    const defaultPaper = d.paper || papers[0] || '';
    const defaultPrint = d.print_type || '4+0';

    [
      '#calendarQuarterlyHeaderPaper','#calendarMini3HeaderPaper','#calendarMini3BackingPaper',
      '#calendarFlipBlockPaper','#calendarFlipCoverPaper'
    ].forEach(sel => fillCalendarSelect(sel, papers, sel === '#calendarFlipBlockPaper' ? d.flip_block_paper : (sel === '#calendarFlipCoverPaper' ? d.flip_cover_paper : defaultPaper)));
    ['#calendarQuarterlyHeaderPrint','#calendarMini3HeaderPrint','#calendarMini3BackingPrint'].forEach(sel => fillCalendarSelect(sel, prints.map(t => ({id:t,label:printTypeLabel(t)})), defaultPrint));
    ['#calendarQuarterlyHeaderLamination','#calendarMini3HeaderLamination','#calendarMini3BackingLamination','#calendarFlipCoverLamination'].forEach(sel => fillCalendarSelect(sel, laminations, '', 'Без ламинации'));

    const qSpec = meta.specs?.quarterly || {};
    const qBlockPapers = qSpec.individual_blocks?.allowed_papers || [];
    fillCalendarSelect('#calendarQuarterlyBlockPaper', qBlockPapers, d.quarterly_block_paper || qBlockPapers[0] || '');
    const panelRoot = $('#calendarQuarterlyPanels');
    const adFields = qSpec.ad_fields || [];
    const blank = qSpec.blank_backing || { width:155, height:297 };
    panelRoot.innerHTML = [0,1,2].map(i => {
      const ad = adFields[i] || { name:`Рекламное поле ${i+1}`, width:i===2?200:210, height:297 };
      return `<div class="calendar-inner-panel calendar-panel" data-calendar-panel="${i}">
        <div class="calendar-panel-head"><strong>${escapeHtml(ad.name || `Рекламное поле ${i+1}`)}</strong><span id="calendarPanelSize${i}" class="calendar-size">${formatInt(ad.width)}×${formatInt(ad.height)} мм</span></div>
        <div class="form-grid two">
          <label>Тип
            <select class="calendar-panel-mode" data-panel="${i}"><option value="ad">Рекламное поле</option><option value="blank">Пустая подложка</option></select>
          </label>
          <label>Бумага<select class="calendar-panel-paper" data-panel="${i}">${papers.map(p => `<option value="${escapeHtml(p)}" ${p===defaultPaper?'selected':''}>${escapeHtml(p)}</option>`).join('')}</select></label>
        </div>
        <div class="form-grid two calendar-panel-print" data-panel="${i}">
          <label>Печать<select class="calendar-panel-print-type" data-panel="${i}">${prints.map(t => `<option value="${escapeHtml(t)}" ${t===defaultPrint?'selected':''}>${escapeHtml(printTypeLabel(t))}</option>`).join('')}</select></label>
          <label>Ламинация<select class="calendar-panel-lamination" data-panel="${i}"><option value="">Без ламинации</option>${laminations.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('')}</select></label>
        </div>
        <div class="hint">С рекламой: ${formatInt(ad.width)}×${formatInt(ad.height)} мм. Без рекламы: ${formatInt(blank.width)}×${formatInt(blank.height)} мм, только бумага.</div>
      </div>`;
    }).join('');

    const qStep = qSpec.standard_blocks?.purchase_step || 50;
    $('#calendarQuarterlyStockHint').textContent = `1 комплект = ${qSpec.standard_blocks?.blocks_per_set || 3} блока. Закупка готовых комплектов кратно ${qStep}.`;

    const mSpec = meta.specs?.mini3 || {};
    const mBlockPapers = mSpec.individual_blocks?.allowed_papers || [];
    fillCalendarSelect('#calendarMini3BlockPaper', mBlockPapers, d.mini3_block_paper || mBlockPapers[0] || '');
    $('#calendarMini3StockHint').textContent = `Готовые блоки закупаются кратно ${mSpec.standard_blocks?.purchase_step || 50} комплектам.`;
    $('#calendarMini3BlockHint').textContent = `${mSpec.individual_blocks?.pages_per_calendar || 12} страниц ${mSpec.individual_blocks?.width || 297}×${mSpec.individual_blocks?.height || 207} мм; ${mSpec.individual_blocks?.pieces_per_sheet || 2} страницы на SRA3.`;

    $('#calendarLogistics').innerHTML = (meta.logistics || []).map(x => `<label class="check-label option-row simple"><input class="calendar-logistic-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>`).join('') || '<div class="muted option-row">Нет дополнительных услуг.</div>';

    $$('.calendar-panel-mode').forEach(el => el.addEventListener('change', () => { updateCalendarQuarterlyPanels(); scheduleCalendarRecalc(); }));
    $$('.calendar-panel-paper,.calendar-panel-print-type,.calendar-panel-lamination').forEach(el => el.addEventListener('change', scheduleCalendarRecalc));
    $$('.calendar-logistic-check').forEach(el => el.addEventListener('change', scheduleCalendarRecalc));

    updateCalendarProductSections();
    updateCalendarQuarterlyBlock();
    updateCalendarQuarterlyPanels();
    updateCalendarMini3Backing();
    updateCalendarMini3Block();
    updateCalendarFlipCover();
  }

  function updateCalendarProductSections() {
    const type = $('#calendarProductType')?.value || 'mini-quarterly-3-blocks';
    $('#calendarQuarterlySection')?.classList.toggle('hidden', type !== 'mini-quarterly-3-blocks');
    $('#calendarMini3Section')?.classList.toggle('hidden', type !== 'mini-3-in-1');
    $('#calendarFlipSection')?.classList.toggle('hidden', type !== 'flip-a3-rigel');
    const row = (state.calendarMeta?.product_types || []).find(x => x.id === type);
    if ($('#calendarProductHint')) $('#calendarProductHint').textContent = row?.hint || '';
    scheduleCalendarRecalc();
  }

  function updateCalendarQuarterlyPanels() {
    const spec = state.calendarMeta?.specs?.quarterly || {};
    const blank = spec.blank_backing || { width:155, height:297 };
    const ads = spec.ad_fields || [];
    $$('.calendar-panel-mode').forEach(mode => {
      const i = Number(mode.dataset.panel || 0);
      const ad = ads[i] || { width:i===2?200:210, height:297 };
      const isAd = mode.value === 'ad';
      $(`.calendar-panel-print[data-panel="${i}"]`)?.classList.toggle('hidden', !isAd);
      const size = $(`#calendarPanelSize${i}`);
      if (size) size.textContent = isAd ? `${ad.width}×${ad.height} мм` : `${blank.width}×${blank.height} мм`;
    });
  }

  function updateCalendarQuarterlyBlock() {
    const individual = $('#calendarQuarterlyBlockType')?.value === 'individual';
    $('#calendarQuarterlyStandardBlock')?.classList.toggle('hidden', individual);
    $('#calendarQuarterlyIndividualBlock')?.classList.toggle('hidden', !individual);
    scheduleCalendarRecalc();
  }

  function updateCalendarMini3Backing() {
    const isAd = $('#calendarMini3BackingMode')?.value === 'ad';
    $('#calendarMini3BackingPrintSettings')?.classList.toggle('hidden', !isAd);
    const spec = state.calendarMeta?.specs?.mini3?.backing || {};
    const d = isAd ? (spec.ad || {width:297,height:265}) : (spec.blank || {width:297,height:210});
    if ($('#calendarMini3BackingHint')) $('#calendarMini3BackingHint').textContent = isAd ? `Рекламная подложка ${d.width}×${d.height} мм.` : `Пустая подложка ${d.width}×${d.height} мм — считается только бумага.`;
    scheduleCalendarRecalc();
  }

  function updateCalendarMini3Block() {
    const individual = $('#calendarMini3BlockType')?.value === 'individual';
    $('#calendarMini3StandardBlock')?.classList.toggle('hidden', individual);
    $('#calendarMini3IndividualBlock')?.classList.toggle('hidden', !individual);
    scheduleCalendarRecalc();
  }

  function updateCalendarFlipCover() {
    const enabled = !!$('#calendarFlipHasCover')?.checked;
    $('#calendarFlipCoverSettings')?.classList.toggle('hidden', !enabled);
    scheduleCalendarRecalc();
  }

  function collectCalendarParams() {
    const type = $('#calendarProductType').value;
    const common = {
      product_type: type,
      quantity: Number($('#calendarQuantity').value || 0),
      assembly_enabled: state.admin ? !!$('#calendarAssemblyEnabled').checked : true,
      logistics: $$('.calendar-logistic-check:checked').map(x => x.value),
    };
    if (state.admin && state.calendarMarkupOverride !== null) common.main_markup_percentage = state.calendarMarkupOverride;

    if (type === 'mini-quarterly-3-blocks') {
      common.header_paper = $('#calendarQuarterlyHeaderPaper').value;
      common.header_print = $('#calendarQuarterlyHeaderPrint').value;
      common.header_lamination = $('#calendarQuarterlyHeaderLamination').value;
      common.panels = [0,1,2].map(i => {
        const mode = $(`.calendar-panel-mode[data-panel="${i}"]`).value;
        return {
          mode,
          paper: $(`.calendar-panel-paper[data-panel="${i}"]`).value,
          print: mode === 'ad' ? $(`.calendar-panel-print-type[data-panel="${i}"]`).value : '0+0',
          lamination: mode === 'ad' ? $(`.calendar-panel-lamination[data-panel="${i}"]`).value : '',
        };
      });
      common.block_type = $('#calendarQuarterlyBlockType').value;
      common.block_stock = Number($('#calendarQuarterlyBlockStock').value || 0);
      common.block_pricing_mode = $('#calendarQuarterlyBlockPricingMode').value;
      common.block_paper = $('#calendarQuarterlyBlockPaper').value;
      common.block_background = $('#calendarQuarterlyBlockBackground').value;
      common.hanger_type = $('#calendarQuarterlyHanger').value;
    } else if (type === 'mini-3-in-1') {
      common.header_paper = $('#calendarMini3HeaderPaper').value;
      common.header_print = $('#calendarMini3HeaderPrint').value;
      common.header_lamination = $('#calendarMini3HeaderLamination').value;
      common.backing_mode = $('#calendarMini3BackingMode').value;
      common.backing_paper = $('#calendarMini3BackingPaper').value;
      common.backing_print = common.backing_mode === 'ad' ? $('#calendarMini3BackingPrint').value : '0+0';
      common.backing_lamination = common.backing_mode === 'ad' ? $('#calendarMini3BackingLamination').value : '';
      common.block_type = $('#calendarMini3BlockType').value;
      common.block_stock = Number($('#calendarMini3BlockStock').value || 0);
      common.block_pricing_mode = $('#calendarMini3BlockPricingMode').value;
      common.block_paper = $('#calendarMini3BlockPaper').value;
      common.cursor_enabled = !!$('#calendarMini3Cursor').checked;
    } else {
      common.block_paper = $('#calendarFlipBlockPaper').value;
      common.has_cover = !!$('#calendarFlipHasCover').checked;
      common.cover_paper = common.has_cover ? $('#calendarFlipCoverPaper').value : '';
      common.cover_lamination = common.has_cover ? $('#calendarFlipCoverLamination').value : '';
    }
    return common;
  }

  function scheduleCalendarRecalc() { scheduleCalculation(CALCULATORS.calendar); }

  async function calculateCalendar(showErrors = true) { return runCalculation(CALCULATORS.calendar, showErrors); }

  function calendarSummaryHtml(result) {
    const s = result.selection || {};
    if (result.product_type === 'flip-a3-rigel') {
      return `<div class="quote-options">
        <div><span>Блок</span><strong>12 листов А3, ${escapeHtml(s.block_paper)}, ${escapeHtml(printTypeLabel(s.print_type || '4+0'))}</strong></div>
        <div><span>Обложка</span><strong>${s.has_cover ? `${escapeHtml(s.cover_paper)}, ${escapeHtml(printTypeLabel('4+0'))}${s.cover_lamination ? `, ${escapeHtml(s.cover_lamination)}` : ''}` : 'Без обложки'}</strong></div>
        <div><span>Комплектующие</span><strong>Пружина А3 + ригель</strong></div>
        ${(s.logistics || []).length ? `<div><span>Дополнительно</span><strong>${s.logistics.map(escapeHtml).join(', ')}</strong></div>` : ''}
      </div>`;
    }
    if (result.product_type === 'mini-3-in-1') {
      const b = s.backing || {}, blocks = s.blocks || {}, h = s.header || {};
      return `<div class="quote-options">
        <div><span>Шапка</span><strong>${escapeHtml(h.paper)}, ${escapeHtml(printTypeLabel(h.print))}${h.lamination ? `, ${escapeHtml(h.lamination)}` : ''}</strong></div>
        <div><span>Подложка</span><strong>${b.mode === 'ad' ? `Рекламная ${b.width}×${b.height} мм, ${escapeHtml(b.paper)}, ${escapeHtml(printTypeLabel(b.print))}` : `Пустая ${b.width}×${b.height} мм, ${escapeHtml(b.paper)}`}</strong></div>
        <div><span>Блок</span><strong>${blocks.type === 'standard' ? 'Готовый, 12 страниц' : `Индивидуальный, ${escapeHtml(blocks.paper)}, 12 страниц`}</strong></div>
        <div><span>Комплектующие</span><strong>1 пружина · 1 люверс${s.cursor_enabled ? ' · 1 курсор' : ''}</strong></div>
        ${(s.logistics || []).length ? `<div><span>Дополнительно</span><strong>${s.logistics.map(escapeHtml).join(', ')}</strong></div>` : ''}
      </div>`;
    }
    const h = s.header || {}, blocks = s.blocks || {};
    return `<div class="quote-options">
      <div><span>Шапка</span><strong>${escapeHtml(h.paper)}, ${escapeHtml(printTypeLabel(h.print))}${h.lamination ? `, ${escapeHtml(h.lamination)}` : ''}</strong></div>
      ${(s.panels || []).map((p,i) => `<div><span>Подложка ${i+1}</span><strong>${p.mode === 'ad' ? `Рекламная ${p.width}×${p.height} мм, ${escapeHtml(p.paper)}, ${escapeHtml(printTypeLabel(p.print))}${p.lamination ? `, ${escapeHtml(p.lamination)}` : ''}` : `Пустая ${p.width}×${p.height} мм, ${escapeHtml(p.paper)}`}</strong></div>`).join('')}
      <div><span>Календарные блоки</span><strong>${blocks.type === 'standard' ? 'Готовый комплект из 3 блоков' : `Индивидуальные, ${escapeHtml(blocks.paper)}, ${blocks.background === 'filled' ? 'фон с заливкой' : 'белый фон'}`}</strong></div>
      <div><span>Комплектующие</span><strong>1 курсор · 3 пружины · ${escapeHtml(s.hanger_label || 'без подвеса')}</strong></div>
      ${(s.logistics || []).length ? `<div><span>Дополнительно</span><strong>${s.logistics.map(escapeHtml).join(', ')}</strong></div>` : ''}
    </div>`;
  }

  function renderCalendarResult(result) {
    const root = $('#calendarResult');
    if (!root) return;
    if (!state.admin || !result.admin) {
      root.innerHTML = `<div class="card quote-card">
        <div class="eyebrow">Коммерческое предложение</div>
        <h2>${escapeHtml(result.title)}</h2>
        ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.', 'без распределения логистики на единицу')}
        <div class="quote-grid">
          <div><span>Тираж</span><strong>${formatInt(result.quantity)} шт.</strong></div>
          <div><span>Сборка</span><strong>${result.selection?.assembly_enabled ? 'Включена' : 'Не включена'}</strong></div>
          <div><span>Срок производства</span><strong>${escapeHtml(result.production_time?.label || 'уточняйте')}</strong></div>
          <div><span>Редакция расчётных настроек</span><strong>№ ${escapeHtml(result.config_version)}</strong></div>
        </div>
        ${calendarSummaryHtml(result)}
        ${copyTemplateButtonHtml('calendar','calendarCopyBtn')}
      </div>`;
      bindCopyTemplateControl('calendar','calendarCopyBtn',result,calendarCopyContext,calendarFallbackText);
      return;
    }

    const a = result.admin;
    root.innerHTML = `<div class="card admin-result-card">
      <div class="result-head"><div><div class="eyebrow">Администратор</div><h2>${escapeHtml(result.title)}</h2></div>${adminClientPriceHtml(result)}</div>
      <div class="result-stats">
        <div><span>Себестоимость</span><strong>${formatMoney(a.cost.total)} ₽</strong>${adminUnitCostHtml(a.cost.total, result.quantity)}</div>
        <div><span>Наценка</span><strong>${formatMoney(a.pricing.markup_total)} ₽</strong><small>${a.pricing.applied_markup_percentage}% на печатную часть</small></div>
        <div><span>Чистая прибыль</span><strong>${formatMoney(a.pricing.profit)} ₽</strong><small>налог ${a.pricing.tax_rate_percentage}%: ${formatMoney(a.pricing.tax)} ₽</small></div>
      </div>

      <div class="admin-columns">
        <div>
          <h3>Состав расчёта</h3>
          <div class="detail-table">
            ${(a.breakdown || []).map(x => detailRow(`${x.category} · ${x.name}`, x.description, x.amount, false)).join('')}
            ${detailRow('Итого себестоимость', 'без торговых наценок и сборки', a.cost.total, true)}
          </div>
        </div>
        <div>
          <h3>Финансовая сводка</h3>
          <div class="detail-table">
            ${detailRow('Печатная часть — база наценки', 'бумага + печать + ламинация', a.pricing.markup_base)}
            ${a.pricing.standard_blocks_markup > 0 ? detailRow('Наценка готовых блоков', '', a.pricing.standard_blocks_markup) : ''}
            ${a.pricing.components_markup > 0 ? detailRow('Наценка комплектующих', '', a.pricing.components_markup) : ''}
            ${a.pricing.assembly_charge > 0 ? detailRow(`Сборка ${a.pricing.assembly_markup_percentage}%`, `база ${formatMoney(a.pricing.assembly_base)} ₽`, a.pricing.assembly_charge) : ''}
            ${detailRow('Цена до округления', '', a.pricing.raw_selling_price)}
            ${detailRow('Округление', '', a.pricing.rounding)}
            ${detailRow(`Налог ${a.pricing.tax_rate_percentage}%`, '', a.pricing.tax)}
            ${detailRow('Цена реализации', '', a.pricing.selling_price, true)}
          </div>
        </div>
      </div>

      <div class="markup-control">
        <div><strong>Основная наценка печатной части</strong><span>По конфигурации: ${a.pricing.default_markup_percentage}%</span></div>
        <div class="markup-slider-row"><input id="calendarMarkupSlider" type="range" min="0" max="200" step="1" value="${a.pricing.applied_markup_percentage}"><input id="calendarMarkupNumber" type="number" min="0" max="300" step="1" value="${a.pricing.applied_markup_percentage}"><span>%</span><button id="calendarMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div>
      </div>
      ${copyTemplateButtonHtml('calendar','calendarCopyBtn')}
    </div>`;
    bindCalendarAdminResult(result);
  }

  function bindCalendarAdminResult(result) { bindAdminResult(CALCULATORS.calendar, result, calendarCopyContext, calendarFallbackText, { sliderCap:200 }); }

  function calendarCopyLines(result) {
    const s = result.selection || {};
    const lines = [result.title, `Тираж: ${formatInt(result.quantity)} шт.`];
    if (result.product_type === 'flip-a3-rigel') {
      lines.push(`Блок: 12 листов А3, ${s.block_paper}, ${printTypeLabel(s.print_type || '4+0')}`);
      lines.push(s.has_cover ? `Обложка: ${s.cover_paper}, ${printTypeLabel('4+0')}${s.cover_lamination ? `, ${s.cover_lamination}` : ''}` : 'Обложка: без обложки');
      lines.push('Пружина А3: 1 шт. на календарь', 'Ригель: 1 шт. на календарь');
    } else if (result.product_type === 'mini-3-in-1') {
      lines.push(`Шапка: ${s.header?.paper}, ${printTypeLabel(s.header?.print)}${s.header?.lamination ? `, ${s.header.lamination}` : ''}`);
      lines.push(s.backing?.mode === 'ad' ? `Подложка: рекламная ${s.backing.width}×${s.backing.height} мм, ${s.backing.paper}, ${printTypeLabel(s.backing.print)}` : `Подложка: пустая ${s.backing?.width}×${s.backing?.height} мм, ${s.backing?.paper}, без печати`);
      lines.push(s.blocks?.type === 'standard' ? 'Календарный блок: готовый, 12 страниц' : `Календарный блок: индивидуальный, ${s.blocks?.paper}, 12 страниц 297×207 мм, ${printTypeLabel('4+0')}`);
      lines.push('Пружина: 1 шт. на календарь', 'Люверс: 1 шт. на календарь', `Курсор: ${s.cursor_enabled ? '1 шт. на календарь' : 'без курсора'}`);
    } else {
      lines.push(`Шапка: ${s.header?.paper}, ${printTypeLabel(s.header?.print)}${s.header?.lamination ? `, ${s.header.lamination}` : ''}`);
      (s.panels || []).forEach((p,i) => lines.push(p.mode === 'ad' ? `Рекламное поле ${i+1}: ${p.width}×${p.height} мм, ${p.paper}, ${printTypeLabel(p.print)}${p.lamination ? `, ${p.lamination}` : ''}` : `Подложка ${i+1}: пустая ${p.width}×${p.height} мм, ${p.paper}, без печати`));
      lines.push(s.blocks?.type === 'standard' ? 'Календарные блоки: готовый комплект из 3 блоков' : `Календарные блоки: индивидуальные, ${s.blocks?.paper}, 36 страниц, ${s.blocks?.background === 'filled' ? 'фон с заливкой' : 'белый фон'}`);
      lines.push('Курсор: 1 шт. на календарь', 'Пружины: 3 шт. на календарь', `Подвес: ${s.hanger_label || 'Без подвеса'}`);
    }
    if (s.assembly_enabled) lines.push('Сборка: включена');
    if ((s.logistics || []).length) lines.push(`Дополнительно: ${s.logistics.join(', ')}`);
    lines.push(`Срок производства: ${result.production_time?.label || 'уточняйте'}`, `Стоимость: ${formatMoney(result.selling_price)} ₽`, `Цена за шт.: ${formatMoney(result.price_per_piece)} ₽`);
    return lines;
  }

  function calendarCopyContext(result) {
    const s=result.selection||{};
    const all=calendarCopyLines(result);
    const detailLines=all.slice(2,-3).filter(x=>!String(x).startsWith('Сборка:')&&!String(x).startsWith('Дополнительно:'));
    const additionalServices=(s.logistics||[]).join(', '); return {title:result.title||'Календарь',quantity:`${formatInt(result.quantity)} шт.`,details:detailLines.join('\n'),assembly:s.assembly_enabled?'Сборка: включена':'',additional_services:additionalServices,logistics:additionalServices,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }
  function calendarFallbackText(result) { return calendarCopyLines(result).join('\n'); }


  async function openFilmCalculator() {
    showView('film');
    if (!state.filmMeta) await loadFilmMeta(false);
  }

  async function loadFilmMeta(preserve = false) {
    const result = $('#filmResult');
    const previous = preserve && state.filmMeta ? collectFilmParams() : null;
    if (result && !preserve) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=film' });
      state.filmMeta = data.meta;
      renderFilmMeta(data.meta, previous);
      window.setTimeout(() => scheduleFilmRecalc(), 0);
      if (state.filmHasCalculated && preserve) await calculateFilm(false);
      else if (result && !preserve) result.innerHTML = '<div class="card result-empty"><strong>Печать на плёнке готова к расчёту.</strong><span>Выберите материал, качество, размер и нажмите «Рассчитать стоимость».</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    }
  }

  function filmMaterialRows() {
    const meta = state.filmMeta || {};
    const rows = meta.materials || [];
    if (!state.admin || $('#filmSupplierMode')?.value !== 'manual') return rows;
    const sid = $('#filmSupplier')?.value || '';
    return rows.filter(row => !!row.by_supplier?.[sid]);
  }

  function filmCurrentMaterial() {
    const id = $('#filmMaterial')?.value || '';
    return (state.filmMeta?.materials || []).find(x => x.id === id) || null;
  }

  function filmContextRows(kind) {
    const material = filmCurrentMaterial();
    if (!material) return [];
    if (state.admin && $('#filmSupplierMode')?.value === 'manual') {
      const sid = $('#filmSupplier')?.value || '';
      return material.by_supplier?.[sid]?.[kind] || [];
    }
    return material[kind] || [];
  }

  function fillFilmSelect(selector, rows, selected = '', empty = null) {
    const el = $(selector); if (!el) return;
    const options = [];
    if (empty !== null) options.push(`<option value="">${escapeHtml(empty)}</option>`);
    options.push(...rows.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`));
    el.innerHTML = options.join('');
    if (rows.some(x => x.id === selected)) el.value = selected;
    else if (rows[0] && empty === null) el.value = rows[0].id;
    else if (empty !== null) el.value = '';
  }

  function renderFilmMeta(meta, previous = null) {
    const d = meta.defaults || {}, limits = meta.limits || {};
    if (state.admin) {
      fillFilmSelect('#filmSupplierMode', meta.supplier_modes || [], previous?.supplier_mode || d.supplier_mode || 'auto_cheapest');
      fillFilmSelect('#filmSupplier', meta.suppliers || [], previous?.supplier_id || '');
    } else {
      $('#filmSupplierMode').innerHTML = '<option value="auto_cheapest">Авто</option>';
      $('#filmSupplier').innerHTML = '';
    }
    $('#filmWidth').min = limits.min_width_mm ?? 1; $('#filmWidth').max = limits.max_width_mm ?? 100000;
    $('#filmHeight').min = limits.min_height_mm ?? 1; $('#filmHeight').max = limits.max_height_mm ?? 100000;
    $('#filmQuantity').max = limits.max_quantity ?? 10000;
    $('#filmWidth').value = String(previous?.width_mm ?? d.width_mm ?? 1000);
    $('#filmHeight').value = String(previous?.height_mm ?? d.height_mm ?? 1000);
    $('#filmQuantity').value = String(previous?.quantity ?? d.quantity ?? 1);
    updateFilmSupplierVisibility();
    populateFilmMaterials(previous?.material_id || '');
    populateFilmQualities(previous?.quality_id || '');
    populateFilmLaminations(previous?.services?.laminaciya_id || '');
    $('#filmRezka').checked = !!previous?.services?.rezka_pryamaya;
    $('#filmLakFolga').checked = !!previous?.services?.lak_folga;
    const ops = new Set((meta.operations || []).map(x => x.id));
    $('#filmRezkaRow')?.classList.toggle('hidden', !ops.has('rezka_pryamaya'));
    updateFilmLakVisibility();
  }

  function updateFilmSupplierVisibility() {
    const manual = state.admin && $('#filmSupplierMode')?.value === 'manual';
    $('#filmSupplierRow')?.classList.toggle('hidden', !manual);
  }

  function populateFilmMaterials(selected = '') {
    const rows = filmMaterialRows();
    const el = $('#filmMaterial'); if (!el) return;
    const current = selected || el.value;
    fillFilmSelect('#filmMaterial', rows, current);
  }

  function populateFilmQualities(selected = '') {
    const rows = filmContextRows('qualities');
    const el = $('#filmQuality'); if (!el) return;
    const current = selected || el.value;
    fillFilmSelect('#filmQuality', rows, current);
    updateFilmLakVisibility();
  }

  function populateFilmLaminations(selected = '') {
    const rows = filmContextRows('laminations');
    const current = selected || $('#filmLamination')?.value || '';
    fillFilmSelect('#filmLamination', rows, current, 'Без ламинации');
  }

  function updateFilmContext() {
    updateFilmSupplierVisibility();
    const oldMaterial = $('#filmMaterial')?.value || '';
    populateFilmMaterials(oldMaterial);
    populateFilmQualities();
    populateFilmLaminations();
    updateFilmLakVisibility();
  }

  function updateFilmLakVisibility() {
    const hasOp = (state.filmMeta?.operations || []).some(x => x.id === 'lak_folga');
    const allowed = hasOp && $('#filmMaterial')?.value === 'plenka_white' && $('#filmQuality')?.value === 'uv';
    $('#filmLakRow')?.classList.toggle('hidden', !allowed);
    if (!allowed && $('#filmLakFolga')) $('#filmLakFolga').checked = false;
  }

  function collectFilmParams() {
    const services = {
      rezka_pryamaya: !!$('#filmRezka')?.checked,
      laminaciya_id: $('#filmLamination')?.value || '',
      lak_folga: !!$('#filmLakFolga')?.checked,
    };
    const params = {
      supplier_mode: state.admin ? ($('#filmSupplierMode')?.value || 'auto_cheapest') : 'auto_cheapest',
      supplier_id: state.admin && $('#filmSupplierMode')?.value === 'manual' ? ($('#filmSupplier')?.value || '') : '',
      material_id: $('#filmMaterial')?.value || '',
      quality_id: $('#filmQuality')?.value || '',
      width_mm: Number($('#filmWidth')?.value || 0),
      height_mm: Number($('#filmHeight')?.value || 0),
      quantity: Number($('#filmQuantity')?.value || 0),
      services,
    };
    if (state.admin && state.filmMarkupOverride !== null) params.main_markup_percentage = state.filmMarkupOverride;
    return params;
  }

  function scheduleFilmRecalc() { scheduleCalculation(CALCULATORS.film); }

  async function calculateFilm(showErrors = true) { return runCalculation(CALCULATORS.film, showErrors); }

  function filmPostText(items) { return widePostText(items); }

  function filmPostAdminRows(items) {
    return (items || []).map(item => {
      let description = '';
      if (item.id === 'laminaciya') description = `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²`;
      else if (item.id === 'rezka_pryamaya') description = `${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`;
      else if (item.id === 'lak_folga') description = `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²`;
      else description = item.details || '';
      return detailRow(item.group_label || item.label || item.id, description, item.cost);
    }).join('');
  }

  function renderFilmResult(result) {
    const root = $('#filmResult'); if (!root) return;
    const s = result.selection || {};
    if (!state.admin || !result.admin) {
      root.innerHTML = `<div class="card quote-card">
        <div class="eyebrow">Коммерческое предложение</div>
        <h2>Печать на плёнке</h2>
        ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.')}
        <div class="quote-grid">
          <div><span>Материал</span><strong>${escapeHtml(s.material)}</strong></div>
          <div><span>Качество</span><strong>${escapeHtml(s.quality)}</strong></div>
          <div><span>Размер</span><strong>${formatInt(s.width_mm)}×${formatInt(s.height_mm)} мм</strong></div>
          <div><span>Тираж</span><strong>${formatInt(s.quantity)} шт.</strong></div>
          <div><span>Срок</span><strong>${formatMoney(result.lead_time_days).replace(',00','')} дн.</strong></div>
          <div><span>Постобработка</span><strong>${filmPostText(s.post_processing)}</strong></div>
        </div>
        ${copyTemplateButtonHtml('film','filmCopyBtn')}
      </div>`;
      bindCopyTemplateControl('film','filmCopyBtn',result,filmCopyContext,filmFallbackText);
      return;
    }

    const a = result.admin || {}, c = a.selected || {}, costs = c.costs || {}, layout = c.layout || {}, areas = c.areas || {}, supplier = c.supplier || {};
    const candidates = a.candidates || [];
    root.innerHTML = `<div class="card admin-result-card">
      <div class="result-head"><div><div class="eyebrow">Администратор · WideformatCore</div><h2>${escapeHtml(s.material)} · ${escapeHtml(s.quality)}</h2><div class="muted">${escapeHtml(supplier.name || '')} · срок ${formatMoney(supplier.lead_time_days).replace(',00','')} дн.</div></div>${adminClientPriceHtml(result)}</div>
      <div class="result-stats">
        <div><span>Себестоимость</span><strong>${formatMoney(costs.supplier_cost)} ₽</strong>${adminUnitCostHtml(costs.supplier_cost, s.quantity)}</div>
        <div><span>Наценка</span><strong>${formatMoney(costs.markup_amount)} ₽</strong><small>${formatMoney(costs.markup_percent).replace(',00','')}%</small></div>
        <div><span>Рулон</span><strong>${formatInt(layout.roll_width_mm)} мм</strong><small>${layout.rotated ? 'с поворотом' : 'без поворота'}</small></div>
        <div><span>Чистая прибыль</span><strong>${formatMoney(costs.profit)} ₽</strong><small>налог ${formatMoney(Number(costs.tax_rate || 0) * 100).replace(',00','')}%</small></div>
      </div>
      <div class="admin-columns">
        <div><h3>Детализация себестоимости</h3><div class="detail-table">
          ${detailRow('Печать', `${formatMoney(areas.print_area_m2)} м² × ${formatMoney(c.quality?.price_m2)} ₽/м²`, costs.print_cost)}
          ${Number(areas.waste_area_m2 || 0) > 0 ? detailRow('Перерасход полотна', `${formatMoney(areas.waste_area_m2)} м²`, costs.waste_cost) : ''}
          ${filmPostAdminRows(c.postprocessing)}
          ${detailRow('Итого себестоимость', `рулон ${formatInt(layout.roll_width_mm)} мм · подача ${formatInt(layout.feed_length_mm)} мм`, costs.supplier_cost, true)}
        </div></div>
        <div><h3>Финансовая сводка</h3><div class="detail-table">
          ${detailRow('Цена до округления', '', costs.manager_price_raw)}
          ${detailRow('Налог', '', costs.tax)}
          ${detailRow('Цена реализации', '', costs.manager_price, true)}
        </div></div>
      </div>
      ${candidates.length > 1 ? `<h3>Сравнение предложений</h3><div class="table-wrap"><table><thead><tr><th>Поставщик</th><th>Рулон</th><th>Срок</th><th>Себестоимость</th><th>Цена клиенту</th></tr></thead><tbody>${candidates.map(x => `<tr><td>${escapeHtml(x.supplier?.name || '')}</td><td>${formatInt(x.layout?.roll_width_mm)} мм</td><td>${formatMoney(x.supplier?.lead_time_days).replace(',00','')} дн.</td><td>${formatMoney(x.costs?.supplier_cost)} ₽</td><td><strong>${formatMoney(x.costs?.manager_price)} ₽</strong></td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="markup-control"><div><strong>Наценка</strong><span>По конфигурации: ${formatMoney(costs.default_markup_percent).replace(',00','')}%</span></div><div class="markup-slider-row"><input id="filmMarkupSlider" type="range" min="${Number(state.filmMeta?.markup_slider?.min ?? 0)}" max="${Number(state.filmMeta?.markup_slider?.max ?? 150)}" step="${Number(state.filmMeta?.markup_slider?.step ?? 1)}" value="${Number(costs.markup_percent || 0)}"><input id="filmMarkupNumber" type="number" min="0" max="300" step="1" value="${Number(costs.markup_percent || 0)}"><span>%</span><button id="filmMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div></div>
      ${copyTemplateButtonHtml('film','filmCopyBtn')}
    </div>`;
    bindFilmAdminResult(result);
  }

  function bindFilmAdminResult(result) { bindAdminResult(CALCULATORS.film, result, filmCopyContext, filmFallbackText); }

  function filmCopyContext(result){return commonWideCopyContext('Печать на плёнке',result);}
  function filmFallbackText(result) { return wideFallbackText(filmCopyContext(result)); }


  async function openBannerCalculator() {
    showView('banner');
    if (!state.bannerMeta) await loadBannerMeta(false);
  }

  async function loadBannerMeta(preserve = false) {
    const result = $('#bannerResult');
    const previous = preserve && state.bannerMeta ? collectBannerParams() : null;
    if (result && !preserve) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=banner' });
      state.bannerMeta = data.meta;
      renderBannerMeta(data.meta, previous);
      window.setTimeout(() => scheduleBannerRecalc(), 0);
      if (state.bannerHasCalculated && preserve) await calculateBanner(false);
      else if (result && !preserve) result.innerHTML = '<div class="card result-empty"><strong>Баннеры готовы к расчёту.</strong><span>Выберите материал, качество, размер и постобработку.</span></div>';
    } catch (e) { if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`; }
  }

  function bannerMaterialRows() {
    const rows = state.bannerMeta?.materials || [];
    if (!state.admin || $('#bannerSupplierMode')?.value !== 'manual') return rows;
    const sid = $('#bannerSupplier')?.value || '';
    return rows.filter(row => !!row.by_supplier?.[sid]);
  }

  function bannerCurrentMaterial() {
    const id = $('#bannerMaterial')?.value || '';
    return (state.bannerMeta?.materials || []).find(x => x.id === id) || null;
  }

  function bannerQualityRows() {
    const material = bannerCurrentMaterial(); if (!material) return [];
    if (state.admin && $('#bannerSupplierMode')?.value === 'manual') return material.by_supplier?.[$('#bannerSupplier')?.value || '']?.qualities || [];
    return material.qualities || [];
  }

  function renderBannerMeta(meta, previous = null) {
    const d = meta.defaults || {}, limits = meta.limits || {};
    if (state.admin) {
      fillFilmSelect('#bannerSupplierMode', meta.supplier_modes || [], previous?.supplier_mode || d.supplier_mode || 'auto_cheapest');
      fillFilmSelect('#bannerSupplier', meta.suppliers || [], previous?.supplier_id || '');
    } else {
      $('#bannerSupplierMode').innerHTML = '<option value="auto_cheapest">Авто</option>';
      $('#bannerSupplier').innerHTML = '';
    }
    $('#bannerWidth').min = limits.min_width_mm ?? 1; $('#bannerWidth').max = limits.max_width_mm ?? 100000;
    $('#bannerHeight').min = limits.min_height_mm ?? 1; $('#bannerHeight').max = limits.max_height_mm ?? 100000;
    $('#bannerQuantity').max = limits.max_quantity ?? 10000;
    $('#bannerWidth').value = String(previous?.width_mm ?? d.width_mm ?? 1000);
    $('#bannerHeight').value = String(previous?.height_mm ?? d.height_mm ?? 1000);
    $('#bannerQuantity').value = String(previous?.quantity ?? d.quantity ?? 1);
    populateBannerMaterials(previous?.material_id || '');
    populateBannerQualities(previous?.quality_id || '');
    const services = previous?.services || {};
    $('#bannerRezka').checked = !!services.rezka_pryamaya;
    $('#bannerSkleyka').checked = !!services.skleyka_image;
    $('#bannerLuvers').checked = !!services.luvers;
    $('#bannerLuversMode').value = Number(services.luvers_manual || 0) > 0 ? 'manual_count' : ((Number(services.luvers_step || meta.luvers_step_mm) !== Number(meta.luvers_step_mm)) ? 'custom_step' : 'default_step');
    $('#bannerLuversStep').value = String(services.luvers_step || meta.luvers_step_mm || 300);
    $('#bannerLuversManual').value = String(services.luvers_manual || 0);
    $$('.banner-prokleyka-side').forEach(el => { el.checked = (services.prokleyka_sides || []).includes(el.value); });
    const ops = new Set((meta.operations || []).map(x => x.id));
    $('#bannerRezkaRow')?.classList.toggle('hidden', !ops.has('rezka_pryamaya'));
    $('#bannerSkleykaRow')?.classList.toggle('hidden', !ops.has('skleyka_image'));
    $('#bannerProkleykaRow')?.classList.toggle('hidden', !ops.has('prokleyka'));
    $('#bannerLuversRow')?.classList.toggle('hidden', !ops.has('luvers'));
    updateBannerContext(); updateBannerLuversVisibility();
  }

  function populateBannerMaterials(selected = '') {
    const rows = bannerMaterialRows();
    fillFilmSelect('#bannerMaterial', rows, selected || $('#bannerMaterial')?.value || '');
  }
  function populateBannerQualities(selected = '') { fillFilmSelect('#bannerQuality', bannerQualityRows(), selected || $('#bannerQuality')?.value || ''); }
  function updateBannerContext() {
    const manual = state.admin && $('#bannerSupplierMode')?.value === 'manual';
    $('#bannerSupplierRow')?.classList.toggle('hidden', !manual);
    populateBannerMaterials(); populateBannerQualities();
  }
  function updateBannerLuversVisibility() {
    const enabled = !!$('#bannerLuvers')?.checked;
    $('#bannerLuversControls')?.classList.toggle('hidden', !enabled);
    const mode = $('#bannerLuversMode')?.value || 'default_step';
    $('#bannerLuversStepRow')?.classList.toggle('hidden', !enabled || mode !== 'custom_step');
    $('#bannerLuversManualRow')?.classList.toggle('hidden', !enabled || mode !== 'manual_count');
  }

  function collectBannerParams() {
    const luvers = !!$('#bannerLuvers')?.checked, mode = $('#bannerLuversMode')?.value || 'default_step';
    const services = {
      rezka_pryamaya: !!$('#bannerRezka')?.checked,
      skleyka_image: !!$('#bannerSkleyka')?.checked,
      prokleyka_sides: $$('.banner-prokleyka-side:checked').map(x => x.value),
      luvers,
      luvers_step: luvers && mode === 'custom_step' ? Number($('#bannerLuversStep')?.value || state.bannerMeta?.luvers_step_mm || 300) : Number(state.bannerMeta?.luvers_step_mm || 300),
      luvers_manual: luvers && mode === 'manual_count' ? Number($('#bannerLuversManual')?.value || 0) : 0,
    };
    const params = {
      supplier_mode: state.admin ? ($('#bannerSupplierMode')?.value || 'auto_cheapest') : 'auto_cheapest',
      supplier_id: state.admin && $('#bannerSupplierMode')?.value === 'manual' ? ($('#bannerSupplier')?.value || '') : '',
      material_id: $('#bannerMaterial')?.value || '', quality_id: $('#bannerQuality')?.value || '',
      width_mm: Number($('#bannerWidth')?.value || 0), height_mm: Number($('#bannerHeight')?.value || 0), quantity: Number($('#bannerQuantity')?.value || 0), services,
    };
    if (state.admin && state.bannerMarkupOverride !== null) params.main_markup_percentage = state.bannerMarkupOverride;
    return params;
  }
  function scheduleBannerRecalc() { scheduleCalculation(CALCULATORS.banner); }
  async function calculateBanner(showErrors = true) { return runCalculation(CALCULATORS.banner, showErrors); }
  function bannerPostText(items) { return widePostText(items); }
  function bannerPostAdminRows(items) {
    return (items||[]).map(item=>{
      let description='';
      if(item.id==='rezka_pryamaya'||item.id==='prokleyka'||item.id==='skleyka_image') description=`${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`;
      else if(item.id==='luvers') description=`${formatInt(item.count)} шт. × ${formatMoney(item.price_per_item)} ₽${item.details ? ' · '+escapeHtml(item.details) : ''}`;
      else description=item.details||'';
      return detailRow(item.group_label||item.label||item.id, description, item.cost);
    }).join('');
  }
  function renderBannerResult(result) {
    const root=$('#bannerResult'); if(!root)return; const s=result.selection||{};
    if(!state.admin||!result.admin){ root.innerHTML=`<div class="card quote-card"><div class="eyebrow">Коммерческое предложение</div><h2>Баннеры</h2>${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.')}<div class="quote-grid"><div><span>Материал</span><strong>${escapeHtml(s.material)}</strong></div><div><span>Качество</span><strong>${escapeHtml(s.quality)}</strong></div><div><span>Размер</span><strong>${formatInt(s.width_mm)}×${formatInt(s.height_mm)} мм</strong></div><div><span>Тираж</span><strong>${formatInt(s.quantity)} шт.</strong></div><div><span>Срок</span><strong>${formatMoney(result.lead_time_days).replace(',00','')} дн.</strong></div><div><span>Постобработка</span><strong>${bannerPostText(s.post_processing)}</strong></div></div>${copyTemplateButtonHtml('banner','bannerCopyBtn')}</div>`; bindCopyTemplateControl('banner','bannerCopyBtn',result,bannerCopyContext,bannerFallbackText); return; }
    const a=result.admin||{},c=a.selected||{},costs=c.costs||{},layout=c.layout||{},areas=c.areas||{},supplier=c.supplier||{},candidates=a.candidates||[];
    root.innerHTML=`<div class="card admin-result-card"><div class="result-head"><div><div class="eyebrow">Администратор · WideformatCore</div><h2>${escapeHtml(s.material)} · ${escapeHtml(s.quality)}</h2><div class="muted">${escapeHtml(supplier.name||'')} · срок ${formatMoney(supplier.lead_time_days).replace(',00','')} дн.</div></div>${adminClientPriceHtml(result)}</div><div class="result-stats"><div><span>Себестоимость</span><strong>${formatMoney(costs.supplier_cost)} ₽</strong>${adminUnitCostHtml(costs.supplier_cost, s.quantity)}</div><div><span>Наценка</span><strong>${formatMoney(costs.markup_amount)} ₽</strong><small>${formatMoney(costs.markup_percent).replace(',00','')}%</small></div><div><span>Рулон</span><strong>${formatInt(layout.roll_width_mm)} мм</strong><small>${layout.paneling ? `${formatInt(layout.panel_count)} полотна` : (layout.rotated?'с поворотом':'без поворота')}</small></div><div><span>Чистая прибыль</span><strong>${formatMoney(costs.profit)} ₽</strong><small>налог ${formatMoney(Number(costs.tax_rate||0)*100).replace(',00','')}%</small></div></div><div class="admin-columns"><div><h3>Детализация себестоимости</h3><div class="detail-table">${detailRow('Печать',`${formatMoney(areas.print_area_m2)} м² × ${formatMoney(c.quality?.price_m2)} ₽/м²`,costs.print_cost)}${Number(areas.waste_area_m2||0)>0?detailRow('Перерасход полотна',`${formatMoney(areas.waste_area_m2)} м²`,costs.waste_cost):''}${bannerPostAdminRows(c.postprocessing)}${detailRow('Итого себестоимость',`рулон ${formatInt(layout.roll_width_mm)} мм · подача ${formatInt(layout.feed_length_mm)} мм`,costs.supplier_cost,true)}</div></div><div><h3>Финансовая сводка</h3><div class="detail-table">${detailRow('Цена до округления','',costs.manager_price_raw)}${detailRow('Налог','',costs.tax)}${detailRow('Цена реализации','',costs.manager_price,true)}</div></div></div>${candidates.length>1?`<h3>Сравнение предложений</h3><div class="table-wrap"><table><thead><tr><th>Поставщик</th><th>Рулон</th><th>Срок</th><th>Себестоимость</th><th>Цена клиенту</th></tr></thead><tbody>${candidates.map(x=>`<tr><td>${escapeHtml(x.supplier?.name||'')}</td><td>${formatInt(x.layout?.roll_width_mm)} мм</td><td>${formatMoney(x.supplier?.lead_time_days).replace(',00','')} дн.</td><td>${formatMoney(x.costs?.supplier_cost)} ₽</td><td><strong>${formatMoney(x.costs?.manager_price)} ₽</strong></td></tr>`).join('')}</tbody></table></div>`:''}<div class="markup-control"><div><strong>Наценка</strong><span>По конфигурации: ${formatMoney(costs.default_markup_percent).replace(',00','')}%</span></div><div class="markup-slider-row"><input id="bannerMarkupSlider" type="range" min="${Number(state.bannerMeta?.markup_slider?.min??0)}" max="${Number(state.bannerMeta?.markup_slider?.max??150)}" step="${Number(state.bannerMeta?.markup_slider?.step??1)}" value="${Number(costs.markup_percent||0)}"><input id="bannerMarkupNumber" type="number" min="0" max="300" step="1" value="${Number(costs.markup_percent||0)}"><span>%</span><button id="bannerMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div></div>${copyTemplateButtonHtml('banner','bannerCopyBtn')}</div>`;
    bindBannerAdminResult(result);
  }
  function bindBannerAdminResult(result) { bindAdminResult(CALCULATORS.banner, result, bannerCopyContext, bannerFallbackText); }
  function bannerCopyContext(result){return commonWideCopyContext('Баннеры',result);}
  function bannerFallbackText(result) { return wideFallbackText(bannerCopyContext(result)); }


  async function openOtherCalculator() {
    showView('other');
    if (!state.otherMeta) await loadOtherMeta(false);
  }

  async function loadOtherMeta(preserve = false) {
    const result = $('#otherResult');
    const previous = preserve && state.otherMeta ? collectOtherParams() : null;
    if (result && !preserve) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=other' });
      state.otherMeta = data.meta;
      renderOtherMeta(data.meta, previous);
      window.setTimeout(() => scheduleOtherRecalc(), 0);
      if (state.otherHasCalculated && preserve) await calculateOther(false);
      else if (result && !preserve) result.innerHTML = '<div class="card result-empty"><strong>Широкоформатные материалы готовы к расчёту.</strong><span>Выберите материал, качество, размер и нажмите «Рассчитать стоимость».</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    }
  }

  function otherMaterialRows() {
    const rows = state.otherMeta?.materials || [];
    if (!state.admin || $('#otherSupplierMode')?.value !== 'manual') return rows;
    const sid = $('#otherSupplier')?.value || '';
    return rows.filter(row => !!row.by_supplier?.[sid]);
  }

  function otherCurrentMaterial() {
    const id = $('#otherMaterial')?.value || '';
    return (state.otherMeta?.materials || []).find(x => x.id === id) || null;
  }

  function otherQualityRows() {
    const material = otherCurrentMaterial();
    if (!material) return [];
    if (state.admin && $('#otherSupplierMode')?.value === 'manual') {
      const sid = $('#otherSupplier')?.value || '';
      return material.by_supplier?.[sid]?.qualities || [];
    }
    return material.qualities || [];
  }

  function renderOtherMeta(meta, previous = null) {
    const d = meta.defaults || {}, limits = meta.limits || {};
    if (state.admin) {
      fillFilmSelect('#otherSupplierMode', meta.supplier_modes || [], previous?.supplier_mode || d.supplier_mode || 'auto_cheapest');
      fillFilmSelect('#otherSupplier', meta.suppliers || [], previous?.supplier_id || '');
    } else {
      $('#otherSupplierMode').innerHTML = '<option value="auto_cheapest">Авто</option>';
      $('#otherSupplier').innerHTML = '';
    }
    $('#otherWidth').min = limits.min_width_mm ?? 1; $('#otherWidth').max = limits.max_width_mm ?? 100000;
    $('#otherHeight').min = limits.min_height_mm ?? 1; $('#otherHeight').max = limits.max_height_mm ?? 100000;
    $('#otherQuantity').max = limits.max_quantity ?? 10000;
    $('#otherWidth').value = String(previous?.width_mm ?? d.width_mm ?? 1000);
    $('#otherHeight').value = String(previous?.height_mm ?? d.height_mm ?? 1000);
    $('#otherQuantity').value = String(previous?.quantity ?? d.quantity ?? 1);
    updateOtherSupplierVisibility();
    populateOtherMaterials(previous?.material_id || '');
    populateOtherQualities(previous?.quality_id || '');
    $('#otherRezka').checked = !!previous?.services?.rezka_pryamaya;
    const ops = new Set((meta.operations || []).map(x => x.id));
    $('#otherRezkaRow')?.classList.toggle('hidden', !ops.has('rezka_pryamaya'));
  }

  function updateOtherSupplierVisibility() {
    const manual = state.admin && $('#otherSupplierMode')?.value === 'manual';
    $('#otherSupplierRow')?.classList.toggle('hidden', !manual);
  }

  function populateOtherMaterials(selected = '') {
    const rows = otherMaterialRows();
    const el = $('#otherMaterial'); if (!el) return;
    fillFilmSelect('#otherMaterial', rows, selected || el.value);
  }

  function populateOtherQualities(selected = '') {
    const rows = otherQualityRows();
    const el = $('#otherQuality'); if (!el) return;
    fillFilmSelect('#otherQuality', rows, selected || el.value);
  }

  function updateOtherContext() {
    updateOtherSupplierVisibility();
    const oldMaterial = $('#otherMaterial')?.value || '';
    populateOtherMaterials(oldMaterial);
    populateOtherQualities();
  }

  function collectOtherParams() {
    const params = {
      supplier_mode: state.admin ? ($('#otherSupplierMode')?.value || 'auto_cheapest') : 'auto_cheapest',
      supplier_id: state.admin && $('#otherSupplierMode')?.value === 'manual' ? ($('#otherSupplier')?.value || '') : '',
      material_id: $('#otherMaterial')?.value || '',
      quality_id: $('#otherQuality')?.value || '',
      width_mm: Number($('#otherWidth')?.value || 0),
      height_mm: Number($('#otherHeight')?.value || 0),
      quantity: Number($('#otherQuantity')?.value || 0),
      services: { rezka_pryamaya: !!$('#otherRezka')?.checked },
    };
    if (state.admin && state.otherMarkupOverride !== null) params.main_markup_percentage = state.otherMarkupOverride;
    return params;
  }

  function scheduleOtherRecalc() { scheduleCalculation(CALCULATORS.other); }

  async function calculateOther(showErrors = true) { return runCalculation(CALCULATORS.other, showErrors); }

  function otherPostText(items) { return widePostText(items); }

  function otherPostAdminRows(items) {
    return (items || []).map(item => {
      const description = item.id === 'rezka_pryamaya'
        ? `${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`
        : (item.details || '');
      return detailRow(item.group_label || item.label || item.id, description, item.cost);
    }).join('');
  }

  function renderOtherResult(result) {
    const root = $('#otherResult'); if (!root) return;
    const s = result.selection || {};
    if (!state.admin || !result.admin) {
      root.innerHTML = `<div class="card quote-card">
        <div class="eyebrow">Коммерческое предложение</div>
        <h2>Прочее</h2>
        ${quotePricingHtml(result.selling_price, result.price_per_piece, 'шт.')}
        <div class="quote-grid">
          <div><span>Материал</span><strong>${escapeHtml(s.material)}</strong></div>
          <div><span>Качество</span><strong>${escapeHtml(s.quality)}</strong></div>
          <div><span>Размер</span><strong>${formatInt(s.width_mm)}×${formatInt(s.height_mm)} мм</strong></div>
          <div><span>Тираж</span><strong>${formatInt(s.quantity)} шт.</strong></div>
          <div><span>Срок</span><strong>${formatMoney(result.lead_time_days).replace(',00','')} дн.</strong></div>
          <div><span>Постобработка</span><strong>${otherPostText(s.post_processing)}</strong></div>
        </div>
        ${copyTemplateButtonHtml('other','otherCopyBtn')}
      </div>`;
      bindCopyTemplateControl('other','otherCopyBtn',result,otherCopyContext,otherFallbackText);
      return;
    }

    const a = result.admin || {}, c = a.selected || {}, costs = c.costs || {}, layout = c.layout || {}, areas = c.areas || {}, supplier = c.supplier || {};
    const candidates = a.candidates || [];
    root.innerHTML = `<div class="card admin-result-card">
      <div class="result-head"><div><div class="eyebrow">Администратор · WideformatCore</div><h2>${escapeHtml(s.material)} · ${escapeHtml(s.quality)}</h2><div class="muted">${escapeHtml(supplier.name || '')} · срок ${formatMoney(supplier.lead_time_days).replace(',00','')} дн.</div></div>${adminClientPriceHtml(result)}</div>
      <div class="result-stats">
        <div><span>Себестоимость</span><strong>${formatMoney(costs.supplier_cost)} ₽</strong>${adminUnitCostHtml(costs.supplier_cost, s.quantity)}</div>
        <div><span>Наценка</span><strong>${formatMoney(costs.markup_amount)} ₽</strong><small>${formatMoney(costs.markup_percent).replace(',00','')}%</small></div>
        <div><span>Рулон</span><strong>${formatInt(layout.roll_width_mm)} мм</strong><small>${layout.rotated ? 'с поворотом' : 'без поворота'}</small></div>
        <div><span>Чистая прибыль</span><strong>${formatMoney(costs.profit)} ₽</strong><small>налог ${formatMoney(Number(costs.tax_rate || 0) * 100).replace(',00','')}%</small></div>
      </div>
      <div class="admin-columns">
        <div><h3>Детализация себестоимости</h3><div class="detail-table">
          ${detailRow('Печать', `${formatMoney(areas.print_area_m2)} м² × ${formatMoney(c.quality?.price_m2)} ₽/м²`, costs.print_cost)}
          ${Number(areas.waste_area_m2 || 0) > 0 ? detailRow('Перерасход полотна', `${formatMoney(areas.waste_area_m2)} м²`, costs.waste_cost) : ''}
          ${otherPostAdminRows(c.postprocessing)}
          ${detailRow('Итого себестоимость', `рулон ${formatInt(layout.roll_width_mm)} мм · подача ${formatInt(layout.feed_length_mm)} мм`, costs.supplier_cost, true)}
        </div></div>
        <div><h3>Финансовая сводка</h3><div class="detail-table">
          ${detailRow('Цена до округления', '', costs.manager_price_raw)}
          ${detailRow('Налог', '', costs.tax)}
          ${detailRow('Цена реализации', '', costs.manager_price, true)}
        </div></div>
      </div>
      ${candidates.length > 1 ? `<h3>Сравнение предложений</h3><div class="table-wrap"><table><thead><tr><th>Поставщик</th><th>Рулон</th><th>Срок</th><th>Себестоимость</th><th>Цена клиенту</th></tr></thead><tbody>${candidates.map(x => `<tr><td>${escapeHtml(x.supplier?.name || '')}</td><td>${formatInt(x.layout?.roll_width_mm)} мм</td><td>${formatMoney(x.supplier?.lead_time_days).replace(',00','')} дн.</td><td>${formatMoney(x.costs?.supplier_cost)} ₽</td><td><strong>${formatMoney(x.costs?.manager_price)} ₽</strong></td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="markup-control"><div><strong>Наценка</strong><span>По конфигурации: ${formatMoney(costs.default_markup_percent).replace(',00','')}%</span></div><div class="markup-slider-row"><input id="otherMarkupSlider" type="range" min="${Number(state.otherMeta?.markup_slider?.min ?? 0)}" max="${Number(state.otherMeta?.markup_slider?.max ?? 150)}" step="${Number(state.otherMeta?.markup_slider?.step ?? 1)}" value="${Number(costs.markup_percent || 0)}"><input id="otherMarkupNumber" type="number" min="0" max="300" step="1" value="${Number(costs.markup_percent || 0)}"><span>%</span><button id="otherMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div></div>
      ${copyTemplateButtonHtml('other','otherCopyBtn')}
    </div>`;
    bindOtherAdminResult(result);
  }

  function bindOtherAdminResult(result) { bindAdminResult(CALCULATORS.other, result, otherCopyContext, otherFallbackText); }

  function otherCopyContext(result){return commonWideCopyContext('Прочее',result);}
  function otherFallbackText(result) { return wideFallbackText(otherCopyContext(result)); }



  async function openStickerCalculator() {
    showView('stickers');
    if (!state.stickerMeta) await loadStickerMeta(false);
  }

  async function loadStickerMeta(preserve = false) {
    const result = $('#stickersResult');
    const previous = preserve && state.stickerMeta ? collectStickerParams() : null;
    if (result && !preserve) result.innerHTML = '<div class="card result-empty">Загрузка конфигурации…</div>';
    try {
      const data = await api('calculator.meta', { query:'module=stickers' });
      state.stickerMeta = data.meta;
      renderStickerMeta(data.meta, previous);
      window.setTimeout(() => scheduleStickerRecalc(), 0);
      if (state.stickerHasCalculated && preserve) await calculateStickers(false);
      else if (result && !preserve) result.innerHTML = '<div class="card result-empty"><strong>Стикеры готовы к расчёту.</strong><span>Выберите материал, качество, режим расчёта и размер стикера.</span></div>';
    } catch (e) {
      if (result) result.innerHTML = `<div class="alert alert-error">${escapeHtml(e.message)}</div>`;
    }
  }

  function stickerCurrentMaterial() {
    const id = $('#stickersMaterial')?.value || '';
    return (state.stickerMeta?.materials || []).find(x => x.id === id) || null;
  }

  function populateStickerMaterials(selected = '') {
    const rows = state.stickerMeta?.materials || [];
    const el = $('#stickersMaterial'); if (!el) return;
    const current = selected || el.value;
    el.innerHTML = rows.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('');
    if (rows.some(x => x.id === current)) el.value = current;
    else if (rows[0]) el.value = rows[0].id;
  }

  function populateStickerQualities(selected = '') {
    const material = stickerCurrentMaterial();
    const rows = material?.qualities || [];
    const el = $('#stickersQuality'); if (!el) return;
    const current = selected || el.value;
    el.innerHTML = rows.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('');
    if (rows.some(x => x.id === current)) el.value = current;
    else if (rows[0]) el.value = rows[0].id;
    updateStickerExtraVisibility();
  }

  function renderStickerMeta(meta, previous = null) {
    const d = meta.defaults || {};
    populateStickerMaterials(previous?.material_id || '');
    populateStickerQualities(previous?.quality_id || d.quality_id || '');
    $('#stickersMode').value = previous?.calculation_mode || d.calculation_mode || 'area';
    $('#stickersArea').min = String(d.min_area_m2 ?? 0.5);
    $('#stickersArea').step = String(d.area_step_m2 ?? 0.1);
    $('#stickersArea').value = String(previous?.print_area_m2 ?? d.print_area_m2 ?? 1);
    $('#stickersRequiredQuantity').value = String(previous?.required_quantity ?? d.required_quantity ?? 100);
    $('#stickersWidth').value = String(previous?.sticker_width_mm ?? d.sticker_width_mm ?? 50);
    $('#stickersHeight').value = String(previous?.sticker_height_mm ?? d.sticker_height_mm ?? 50);
    $('#stickersExtraLamination').checked = !!previous?.extra_lamination;
    $('#stickersLakFolga').checked = !!previous?.lak_folga;
    updateStickerModeVisibility();
    updateStickerExtraVisibility();
    updateStickerLayoutPreview();
  }

  function stickerOption(id) {
    return (state.stickerMeta?.extra_options || []).find(x => x.id === id) || null;
  }

  function stickerOptionAllowed(option, materialId, qualityId) {
    if (!option) return false;
    if (Array.isArray(option.materials) && option.materials.length && !option.materials.includes(materialId)) return false;
    if (Array.isArray(option.qualities) && option.qualities.length && !option.qualities.includes(qualityId)) return false;
    if (option.quality_prefix && !String(qualityId).startsWith(String(option.quality_prefix))) return false;
    return true;
  }

  function updateStickerExtraVisibility() {
    const material = $('#stickersMaterial')?.value || '';
    const quality = $('#stickersQuality')?.value || '';
    const lam = stickerOption('extra_lamination');
    const lak = stickerOption('lak_folga');
    const lamAllowed = stickerOptionAllowed(lam, material, quality);
    const lakAllowed = stickerOptionAllowed(lak, material, quality);
    $('#stickersLaminationRow')?.classList.toggle('hidden', !lamAllowed);
    $('#stickersLaminationHint')?.classList.toggle('hidden', !lamAllowed);
    $('#stickersLakRow')?.classList.toggle('hidden', !lakAllowed);
    $('#stickersLakHint')?.classList.toggle('hidden', !lakAllowed);
    if (!lamAllowed && $('#stickersExtraLamination')) $('#stickersExtraLamination').checked = false;
    if (!lakAllowed && $('#stickersLakFolga')) $('#stickersLakFolga').checked = false;

    const limit = Number(state.stickerMeta?.defaults?.small_sticker_limit_mm ?? 20);
    const width = Number($('#stickersWidth')?.value || 0);
    const height = Number($('#stickersHeight')?.value || 0);
    const small = width > 0 && height > 0 && (width < limit || height < limit);
    $('#stickersSmallHint')?.classList.toggle('hidden', !small);
    if (small && $('#stickersSmallHint')) $('#stickersSmallHint').textContent = `Мелкий стикер: одна из сторон меньше ${formatMoney(limit).replace(',00','')} мм. Доплата добавится автоматически.`;
  }

  function updateStickerModeVisibility() {
    const mode = $('#stickersMode')?.value || 'area';
    $('#stickersAreaRow')?.classList.toggle('hidden', mode !== 'area');
    $('#stickersQuantityRow')?.classList.toggle('hidden', mode !== 'quantity');
  }

  function stickerRoundAreaUp(area) {
    const d = state.stickerMeta?.defaults || {};
    const min = Number(d.min_area_m2 ?? 0.5);
    const step = Number(d.area_step_m2 ?? 0.1) || 0.1;
    const source = Math.max(min, Number(area || min));
    return Math.ceil((source - 1e-9) / step) * step;
  }

  function stickerGridByArea(roll, feed, width, height, gap, rotated) {
    const cellWidth = width + gap;
    const cellHeight = height + gap;
    const columns = Math.max(0, Math.floor(((roll - gap) + 0.0001) / cellWidth));
    const rows = Math.max(0, Math.floor(((feed - gap) + 0.0001) / cellHeight));
    return { rotated, cell_width_mm:cellWidth, cell_height_mm:cellHeight, sticker_draw_width_mm:width, sticker_draw_height_mm:height, columns, rows, count:columns * rows };
  }

  function stickerGridByQuantity(roll, width, height, gap, required, rotated) {
    const cellWidth = width + gap;
    const cellHeight = height + gap;
    const columns = Math.max(0, Math.floor(((roll - gap) + 0.0001) / cellWidth));
    const rows = columns > 0 ? Math.ceil(required / columns) : 0;
    const feed = rows > 0 ? rows * height + (rows + 1) * gap : 0;
    return { rotated, cell_width_mm:cellWidth, cell_height_mm:cellHeight, sticker_draw_width_mm:width, sticker_draw_height_mm:height, columns, rows, count:columns * rows, feed_length_mm:feed, raw_area_m2:roll * feed / 1000000 };
  }

  function finalizeStickerQuantityLayout(layout, opts) {
    const rawArea = Number(layout.raw_area_m2 || 0);
    const area = stickerRoundAreaUp(Math.max(opts.minArea, rawArea));
    const feed = area * 1000000 / opts.roll;
    const paidRows = layout.columns > 0 ? Math.floor((feed + 0.0001) / Math.max(0.0001, layout.cell_height_mm)) : 0;
    const rows = Math.max(layout.rows || 0, paidRows);
    return { ...layout, area_m2:area, raw_area_m2:rawArea, raw_feed_length_mm:layout.feed_length_mm || 0, raw_rows:layout.rows || 0, min_area_applied:rawArea < opts.minArea, feed_length_mm:feed, rows, count:layout.columns * rows };
  }

  function currentStickerLayout() {
    const d = state.stickerMeta?.defaults || {};
    const mode = $('#stickersMode')?.value || 'area';
    const roll = Number(d.roll_width_mm ?? 1000);
    const gap = Number(d.sticker_gap_mm ?? 2.5);
    const minArea = Number(d.min_area_m2 ?? 0.5);
    const width = Math.max(1, Number($('#stickersWidth')?.value || d.sticker_width_mm || 50));
    const height = Math.max(1, Number($('#stickersHeight')?.value || d.sticker_height_mm || 50));
    if (mode === 'quantity') {
      const required = Math.max(1, Math.ceil(Number($('#stickersRequiredQuantity')?.value || d.required_quantity || 100)));
      const opts = { roll, gap, minArea, required };
      const normal = finalizeStickerQuantityLayout(stickerGridByQuantity(roll,width,height,gap,required,false), opts);
      const rotated = finalizeStickerQuantityLayout(stickerGridByQuantity(roll,height,width,gap,required,true), opts);
      const candidates = [normal,rotated].filter(x => x.columns > 0 && x.rows > 0).sort((a,b) => a.area_m2-b.area_m2 || b.count-a.count || a.raw_area_m2-b.raw_area_m2 || Number(a.rotated)-Number(b.rotated));
      const best = candidates[0] || normal;
      return { ...best, mode:'quantity', mode_label:'По количеству', min_area_m2:minArea, roll_width_mm:roll, sticker_width_mm:width, sticker_height_mm:height, gap_mm:gap, requested_quantity:required, extra_quantity:Math.max(0,(best.count||0)-required) };
    }
    const rawArea = Number($('#stickersArea')?.value || d.print_area_m2 || 1);
    const area = stickerRoundAreaUp(Math.max(minArea, rawArea));
    const feed = area * 1000000 / roll;
    const normal = stickerGridByArea(roll,feed,width,height,gap,false);
    const rotated = stickerGridByArea(roll,feed,height,width,gap,true);
    const best = rotated.count > normal.count ? rotated : normal;
    return { ...best, mode:'area', mode_label:'По площади', input_area_m2:Math.max(minArea,rawArea), area_m2:area, min_area_m2:minArea, min_area_applied:rawArea < minArea, roll_width_mm:roll, feed_length_mm:feed, sticker_width_mm:width, sticker_height_mm:height, gap_mm:gap, requested_quantity:null, extra_quantity:0 };
  }

  function updateStickerLayoutPreview() {
    const root = $('#stickersLayoutPreview'); if (!root || !state.stickerMeta) return;
    updateStickerModeVisibility();
    updateStickerExtraVisibility();
    const l = currentStickerLayout();
    const countText = l.mode === 'quantity'
      ? `Нужно ${formatInt(l.requested_quantity)} шт. · получится ${formatInt(l.count)} шт.${l.extra_quantity ? ` · добор +${formatInt(l.extra_quantity)} шт.` : ''}`
      : `На площади получится примерно ${formatInt(l.count)} шт.`;
    root.innerHTML = `
      <div class="form-section-title">Раскладка</div>
      <div class="sticker-preview-grid">
        <div><span>Оплачиваемая площадь</span><strong>${formatMoney(l.area_m2)} м²</strong></div>
        <div><span>Полотно</span><strong>${formatInt(l.roll_width_mm)}×${formatInt(l.feed_length_mm)} мм</strong></div>
        <div><span>Раскладка</span><strong>${formatInt(l.columns)} × ${formatInt(l.rows)}</strong></div>
        <div><span>Стикеров</span><strong>${formatInt(l.count)} шт.</strong></div>
      </div>
      <div class="hint">${escapeHtml(countText)} · ${l.rotated ? 'макет повернут для лучшей раскладки' : 'без поворота'}${l.min_area_applied ? ' · применён минимум 0,5 м²' : ''}.</div>`;
  }

  function collectStickerParams() {
    const params = {
      material_id: $('#stickersMaterial')?.value || '',
      quality_id: $('#stickersQuality')?.value || '',
      calculation_mode: $('#stickersMode')?.value || 'area',
      print_area_m2: Number($('#stickersArea')?.value || 0),
      required_quantity: Number($('#stickersRequiredQuantity')?.value || 0),
      sticker_width_mm: Number($('#stickersWidth')?.value || 0),
      sticker_height_mm: Number($('#stickersHeight')?.value || 0),
      extra_lamination: !!$('#stickersExtraLamination')?.checked,
      lak_folga: !!$('#stickersLakFolga')?.checked,
    };
    if (state.admin && state.stickerMarkupOverride !== null) params.main_markup_percentage = state.stickerMarkupOverride;
    return params;
  }

  function scheduleStickerRecalc() { scheduleCalculation(CALCULATORS.stickers); }

  async function calculateStickers(showErrors = true) { return runCalculation(CALCULATORS.stickers, showErrors); }

  function stickerExtrasText(items) {
    return (items || []).length ? items.map(x => escapeHtml(x.label || x.id)).join(', ') : 'Без дополнительных условий';
  }

  function renderStickerResult(result) {
    const root = $('#stickersResult'); if (!root) return;
    const s = result.selection || {}, l = result.layout || {};
    if (!state.admin || !result.admin) {
      root.innerHTML = `<div class="card quote-card">
        <div class="eyebrow">Коммерческое предложение</div>
        <h2>Печать стикеров</h2>
        ${quotePricingHtml(result.selling_price, result.price_per_sticker, 'стикер', 'по фактической раскладке')}
        <div class="quote-grid">
          <div><span>Материал</span><strong>${escapeHtml(s.material)}</strong></div>
          <div><span>Качество</span><strong>${escapeHtml(s.quality)}</strong></div>
          <div><span>Площадь</span><strong>${formatMoney(s.area_m2)} м²</strong></div>
          <div><span>Размер стикера</span><strong>${formatMoney(s.sticker_width_mm).replace(',00','')}×${formatMoney(s.sticker_height_mm).replace(',00','')} мм</strong></div>
          <div><span>Раскладка</span><strong>${formatInt(l.columns)} × ${formatInt(l.rows)} · ${formatInt(s.count)} шт.</strong></div>
          <div><span>Срок</span><strong>${formatMoney(result.lead_time_days).replace(',00','')} дн.</strong></div>
          ${s.requested_quantity ? `<div><span>Требуется</span><strong>${formatInt(s.requested_quantity)} шт.</strong></div>` : ''}
          <div><span>Дополнительно</span><strong>${stickerExtrasText(s.extras)}</strong></div>
        </div>
        ${copyTemplateButtonHtml('stickers','stickersCopyBtn')}
      </div>`;
      bindCopyTemplateControl('stickers','stickersCopyBtn',result,stickerCopyContext,stickerFallbackText);
      return;
    }

    const a = result.admin || {}, costs = a.costs || {}, q = a.quality || {}, supplier = a.supplier || {};
    const extraRows = (a.extras || []).map(item => detailRow(item.label || item.id, `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²${item.details ? ` · ${item.details}` : ''}`, item.cost)).join('');
    root.innerHTML = `<div class="card admin-result-card">
      <div class="result-head"><div><div class="eyebrow">Администратор · Стикеры</div><h2>${escapeHtml(s.material)} · ${escapeHtml(s.quality)}</h2><div class="muted">${escapeHtml(supplier.name || '')} · срок ${formatMoney(supplier.lead_time_days).replace(',00','')} дн.</div></div>${adminClientPriceHtml(result, result.price_per_sticker, 'стикер')}</div>
      <div class="result-stats">
        <div><span>Себестоимость</span><strong>${formatMoney(costs.supplier_cost)} ₽</strong>${adminUnitCostHtml(costs.supplier_cost, s.count, 'стикер')}</div>
        <div><span>Наценка</span><strong>${formatMoney(costs.markup_amount)} ₽</strong><small>${formatMoney(costs.markup_percent).replace(',00','')}%</small></div>
        <div><span>Площадь / тираж</span><strong>${formatMoney(s.area_m2)} м²</strong><small>${formatInt(s.count)} стикеров</small></div>
        <div><span>Чистая прибыль</span><strong>${formatMoney(costs.profit)} ₽</strong><small>налог ${formatMoney(Number(costs.tax_rate || 0) * 100).replace(',00','')}%</small></div>
      </div>
      <div class="admin-columns">
        <div><h3>Детализация себестоимости</h3><div class="detail-table">
          ${detailRow('Печать', `${formatMoney(s.area_m2)} м² × ${formatMoney(q.price_m2)} ₽/м²`, costs.print_cost)}
          ${extraRows}
          ${detailRow('Итого себестоимость', `полотно ${formatInt(l.roll_width_mm)} мм · подача ${formatInt(l.feed_length_mm)} мм`, costs.supplier_cost, true)}
        </div></div>
        <div><h3>Финансовая сводка</h3><div class="detail-table">
          ${detailRow('Цена до округления', '', costs.manager_price_raw)}
          ${detailRow('Налог', '', costs.tax)}
          ${detailRow('Цена реализации', '', costs.manager_price, true)}
        </div></div>
      </div>
      <div class="card sticker-admin-layout">
        <h3>Раскладка</h3>
        <div class="sticker-preview-grid">
          <div><span>Полотно</span><strong>${formatInt(l.roll_width_mm)}×${formatInt(l.feed_length_mm)} мм</strong></div>
          <div><span>Ячейка</span><strong>${formatMoney(l.cell_width_mm).replace(',00','')}×${formatMoney(l.cell_height_mm).replace(',00','')} мм</strong></div>
          <div><span>Ряды</span><strong>${formatInt(l.columns)} × ${formatInt(l.rows)}</strong></div>
          <div><span>Итого</span><strong>${formatInt(l.count)} шт.</strong></div>
        </div>
      </div>
      <div class="markup-control"><div><strong>Наценка</strong><span>По конфигурации: ${formatMoney(costs.default_markup_percent).replace(',00','')}%</span></div><div class="markup-slider-row"><input id="stickersMarkupSlider" type="range" min="${Number(state.stickerMeta?.markup_slider?.min ?? 0)}" max="${Number(state.stickerMeta?.markup_slider?.max ?? 150)}" step="${Number(state.stickerMeta?.markup_slider?.step ?? 1)}" value="${Number(costs.markup_percent || 0)}"><input id="stickersMarkupNumber" type="number" min="0" max="300" step="1" value="${Number(costs.markup_percent || 0)}"><span>%</span><button id="stickersMarkupReset" class="btn small secondary" type="button">По умолчанию</button></div></div>
      ${copyTemplateButtonHtml('stickers','stickersCopyBtn')}
    </div>`;
    bindStickerAdminResult(result);
  }

  function bindStickerAdminResult(result) { bindAdminResult(CALCULATORS.stickers, result, stickerCopyContext, stickerFallbackText); }

  function stickerCopyContext(result){const s=result.selection||{},l=result.layout||{};return {title:'Печать стикеров',material:s.material||'',quality:s.quality||'',sticker_size:`${s.sticker_width_mm}×${s.sticker_height_mm} мм`,area:`${s.area_m2} м²`,requested_quantity:s.requested_quantity?`Нужно: ${s.requested_quantity} шт.`:'',layout_count:`${s.count} шт. (${l.columns} × ${l.rows})`,extras:(s.extras||[]).length?(s.extras||[]).map(x=>x.label||x.id).join(', '):'без дополнительных условий',lead_time:`${result.lead_time_days} дн.`,total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_sticker)} ₽`};}
  function stickerFallbackText(result){const c=stickerCopyContext(result);return [c.title,`Материал: ${c.material}`,`Качество: ${c.quality}`,`Размер стикера: ${c.sticker_size}`,`Площадь: ${c.area}`,c.requested_quantity,`По раскладке: ${c.layout_count}`,`Дополнительно: ${c.extras}`,`Срок: ${c.lead_time}`,`Стоимость: ${c.total}`,`Цена за стикер: ${c.unit_price}`].filter(Boolean).join('\n');}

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
    // Плашка режима: до входа открывает окно входа, после — меню режима.
    $('#accessButton').addEventListener('click', () => {
      if (state.adminAuthenticated) {
        if ($('#modeMenu').hidden) openModeMenu(); else closeModeMenu();
      } else {
        $('#adminModal').classList.remove('hidden'); $('#adminPassword').focus();
      }
    });
    $('#modeMenu').addEventListener('keydown', e => {
      const items = $$('#modeMenu .ds-menu-item');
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
        const data = await api('auth.logout', { method:'POST', body:{} });
        state.admin = !!data.access?.is_admin;
        state.adminAuthenticated = !!data.access?.admin_authenticated;
        clearAdminOverrides();
        closeModeMenu(true);
        applyAccess();
        flash('Вы вышли из административного режима.');
      } catch (e) { flash(e.message, 'error'); }
    });
    // Мобильное меню.
    $('#navToggle').addEventListener('click', () => $('#appSidebar').classList.contains('is-open') ? closeSidebar(true) : openSidebar());
    $('#sidebarBackdrop').addEventListener('click', () => closeSidebar(true));
    $('#navClose').addEventListener('click', () => closeSidebar(true));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#appSidebar').classList.contains('is-open')) closeSidebar(true); });
    $('#sidebarModules').addEventListener('click', e => { if (e.target.closest('[data-open-module]')) closeSidebar(); });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', e => { if (e.matches) closeSidebar(); });
    $('#adminModalClose').addEventListener('click', () => $('#adminModal').classList.add('hidden'));
    $('#adminModal').addEventListener('click', e => { if (e.target.id === 'adminModal') e.currentTarget.classList.add('hidden'); });
    $('#adminLoginForm').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await api('auth.login', { method:'POST', body:{ password:$('#adminPassword').value, remember: !!$('#adminRemember')?.checked } });
        state.admin = true; state.adminAuthenticated = true; $('#adminPassword').value=''; $('#adminRemember').checked=false; $('#adminModal').classList.add('hidden'); applyAccess(); flash('Режим администратора включён.');
      } catch (err) { flash(err.message, 'error'); }
    });
    $('#sheetBackBtn')?.addEventListener('click', () => showView('home'));
    $('#sheetCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateSheet(true); });
    $('#sheetFormat')?.addEventListener('change', updateSheetFormat);
    bindSheetWorkspace();

    // Universal autosave-independent automatic pricing: all form changes trigger
    // existing module scheduler. Calculations are performed on the PHP backend.
    const autoSchedulers = {
      notepad: scheduleNotepadRecalc, brochure: scheduleBrochureRecalc,
      calendar: scheduleCalendarRecalc, film: scheduleFilmRecalc,
      banner: scheduleBannerRecalc, other: scheduleOtherRecalc,
      stickers: scheduleStickerRecalc,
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
    $('#notepadBackBtn')?.addEventListener('click', () => showView('home'));
    $('#notepadCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateNotepad(true); });
    $('#notepadFormat')?.addEventListener('change', updateNotepadFormat);
    ['#notepadQuantity','#notepadPages','#notepadWidth','#notepadHeight'].forEach(sel => $(sel)?.addEventListener('input', scheduleNotepadRecalc));
    ['#notepadOrientation','#notepadBinding','#notepadCoverPaper','#notepadCoverPrint','#notepadCoverLamination','#notepadBlockPaper','#notepadBlockPrint'].forEach(sel => $(sel)?.addEventListener('change', scheduleNotepadRecalc));
    $('#brochureBackBtn')?.addEventListener('click', () => showView('home'));
    $('#brochureCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateBrochure(true); });
    $('#brochureFormat')?.addEventListener('change', updateBrochureFormat);
    $('#brochureHasCover')?.addEventListener('change', updateBrochureCover);
    $('#brochureBinding')?.addEventListener('change', () => { updateBrochureAssemblyVisibility(); scheduleBrochureRecalc(); });
    $('#brochureAssemblyEnabled')?.addEventListener('change', scheduleBrochureRecalc);
    ['#brochureQuantity','#brochureTotalPages','#brochureWidth','#brochureHeight'].forEach(sel => $(sel)?.addEventListener('input', scheduleBrochureRecalc));
    ['#brochureBindingSide','#brochureBlockPaper','#brochureBlockPrint','#brochureBlockLamination','#brochureCoverPaper','#brochureCoverPrint','#brochureCoverLamination'].forEach(sel => $(sel)?.addEventListener('change', scheduleBrochureRecalc));
    $('#calendarBackBtn')?.addEventListener('click', () => showView('home'));
    $('#calendarCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateCalendar(true); });
    $('#calendarProductType')?.addEventListener('change', updateCalendarProductSections);
    $('#calendarQuantity')?.addEventListener('input', scheduleCalendarRecalc);
    $('#calendarQuarterlyBlockType')?.addEventListener('change', updateCalendarQuarterlyBlock);
    $('#calendarMini3BlockType')?.addEventListener('change', updateCalendarMini3Block);
    $('#calendarMini3BackingMode')?.addEventListener('change', updateCalendarMini3Backing);
    $('#calendarFlipHasCover')?.addEventListener('change', updateCalendarFlipCover);
    $('#calendarAssemblyEnabled')?.addEventListener('change', scheduleCalendarRecalc);
    $('#filmBackBtn')?.addEventListener('click', () => showView('home'));
    $('#filmCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateFilm(true); });
    $('#filmSupplierMode')?.addEventListener('change', () => { updateFilmContext(); scheduleFilmRecalc(); });
    $('#filmSupplier')?.addEventListener('change', () => { updateFilmContext(); scheduleFilmRecalc(); });
    $('#filmMaterial')?.addEventListener('change', () => { populateFilmQualities(); populateFilmLaminations(); updateFilmLakVisibility(); scheduleFilmRecalc(); });
    $('#filmQuality')?.addEventListener('change', () => { updateFilmLakVisibility(); scheduleFilmRecalc(); });
    ['#filmWidth','#filmHeight','#filmQuantity'].forEach(sel => $(sel)?.addEventListener('input', scheduleFilmRecalc));
    ['#filmRezka','#filmLamination','#filmLakFolga'].forEach(sel => $(sel)?.addEventListener('change', scheduleFilmRecalc));
    $('#bannerBackBtn')?.addEventListener('click', () => showView('home'));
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
    $('#otherBackBtn')?.addEventListener('click', () => showView('home'));
    $('#otherCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateOther(true); });
    $('#otherSupplierMode')?.addEventListener('change', () => { updateOtherContext(); scheduleOtherRecalc(); });
    $('#otherSupplier')?.addEventListener('change', () => { updateOtherContext(); scheduleOtherRecalc(); });
    $('#otherMaterial')?.addEventListener('change', () => { populateOtherQualities(); scheduleOtherRecalc(); });
    $('#otherQuality')?.addEventListener('change', scheduleOtherRecalc);
    ['#otherWidth','#otherHeight','#otherQuantity'].forEach(sel => $(sel)?.addEventListener('input', scheduleOtherRecalc));
    $('#otherRezka')?.addEventListener('change', scheduleOtherRecalc);
    $('#stickersBackBtn')?.addEventListener('click', () => showView('home'));
    $('#stickersCalculatorForm')?.addEventListener('submit', e => { e.preventDefault(); calculateStickers(true); });
    $('#stickersMaterial')?.addEventListener('change', () => { populateStickerQualities(); updateStickerExtraVisibility(); scheduleStickerRecalc(); });
    $('#stickersQuality')?.addEventListener('change', () => { updateStickerExtraVisibility(); scheduleStickerRecalc(); });
    $('#stickersMode')?.addEventListener('change', scheduleStickerRecalc);
    ['#stickersArea','#stickersRequiredQuantity','#stickersWidth','#stickersHeight'].forEach(sel => $(sel)?.addEventListener('input', scheduleStickerRecalc));
    ['#stickersExtraLamination','#stickersLakFolga'].forEach(sel => $(sel)?.addEventListener('change', scheduleStickerRecalc));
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
    $('#refreshConfigDiffBtn').addEventListener('click', async () => { $('#configDiffCard')?.classList.remove('hidden'); await loadConfigDiff(); $('#configDiffCard')?.scrollIntoView({behavior:'smooth',block:'start'}); });
    $('#closeConfigDiffBtn')?.addEventListener('click', () => $('#configDiffCard')?.classList.add('hidden'));
    $('#publishConfigBtn')?.addEventListener('click', () => { const draft=state.versions?.draft; if (draft) publishDraft(Number(draft.id)); else flash('Сначала создайте черновик.', 'error'); });
    $$('[data-config-scope]').forEach(btn => btn.addEventListener('click', async () => {
      const scope = btn.dataset.configScope || 'digital';
      if (scope === state.configEditorScope) return;
      if (configDirty() && !confirm('Перейти в другой раздел и сбросить несохранённые изменения?')) return;
      $$('[data-config-scope]').forEach(x => x.classList.toggle('active', x === btn));
      const select = $('#configScope'); if (select) select.value = scope;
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
    $('#updateForm').addEventListener('submit', async e => {
      e.preventDefault();
      const file = $('#updatePackage').files[0]; if (!file) return;
      if (!confirm(`Установить пакет ${file.name}? Перед установкой система создаст резервную копию.`)) return;
      const fd = new FormData(); fd.append('package', file);
      try { const d = await api('update.apply', { method:'POST', body:fd }); flash(`Обновление до ${d.update.version} установлено.`); setTimeout(() => location.reload(), 900); }
      catch (err) { flash(err.message, 'error'); }
    });
    $('#siteAccessForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.currentTarget;
      const fd = new FormData(form);
      const body = Object.fromEntries(fd.entries());
      body.enabled = !!$('#siteAccessEnabled')?.checked;
      try {
        await api('system.save_access', { method:'POST', body });
        form.querySelector('input[name=password]').value='';
        form.querySelector('input[name=password_confirm]').value='';
        flash(body.enabled ? 'Защита калькулятора включена.' : 'Защита калькулятора выключена.');
        await loadSystem();
      } catch (err) { flash(err.message, 'error'); }
    });
    $('#brandingTheme')?.addEventListener('change', e => {
      document.documentElement.dataset.theme = e.currentTarget.value || 'light';
      window.CalculatorV2Theme?.apply();
    });
    $('#brandingAccent')?.addEventListener('change', e => {
      document.documentElement.dataset.accent = e.currentTarget.value || 'blue';
      window.CalculatorV2Theme?.apply();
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
    $('#passwordForm').addEventListener('submit', async e => {
      e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget).entries());
      try { await api('system.change_admin_password', { method:'POST', body }); e.currentTarget.reset(); flash('Пароль администратора изменён.'); }
      catch (err) { flash(err.message, 'error'); }
    });
  }


  document.addEventListener('DOMContentLoaded', async () => {
    bind();
    try { await refreshStatus(); if (new URLSearchParams(location.search).get('installed') === '1') flash('Установка завершена. Импортирована первая версия конфигурации.'); }
    catch (e) { flash(e.message, 'error'); }
  });
})();
