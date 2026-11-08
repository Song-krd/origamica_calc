(() => {
  'use strict';

  const state = { csrf: '', admin: false, adminAuthenticated: false, system: null, modules: null, versions: null, currentView: 'home', sheetMeta: null, sheetLastParams: null, sheetLastResult: null, sheetHasCalculated: false, sheetRecalcTimer: null, sheetMarkupOverride: null, notepadMeta: null, notepadLastParams: null, notepadLastResult: null, notepadHasCalculated: false, notepadRecalcTimer: null, notepadMarkupOverride: null, brochureMeta: null, brochureLastParams: null, brochureLastResult: null, brochureHasCalculated: false, brochureRecalcTimer: null, brochureMarkupOverride: null, calendarMeta: null, calendarLastParams: null, calendarLastResult: null, calendarHasCalculated: false, calendarRecalcTimer: null, calendarMarkupOverride: null, filmMeta: null, filmLastParams: null, filmLastResult: null, filmHasCalculated: false, filmRecalcTimer: null, filmMarkupOverride: null, bannerMeta: null, bannerLastParams: null, bannerLastResult: null, bannerHasCalculated: false, bannerRecalcTimer: null, bannerMarkupOverride: null, otherMeta: null, otherLastParams: null, otherLastResult: null, otherHasCalculated: false, otherRecalcTimer: null, otherMarkupOverride: null, stickerMeta: null, stickerLastParams: null, stickerLastResult: null, stickerHasCalculated: false, stickerRecalcTimer: null, stickerMarkupOverride: null };
  state.configEditorData = null;
  state.configEditorOriginal = null;
  state.configEditorEditable = false;
  state.configEditorScope = '';
  state.configEditorChecksum = '';
  state.copyTemplates = null;

  // Модули калькулятора в порядке меню; первые четыре — цифровая печать (сравнение тиражей и
  // предложения). Тот же список на сервере — CalcV2\Calculation\Modules.
  const DIGITAL_MODULES = ['sheet', 'notepad', 'brochure', 'calendar'];
  const MODULE_IDS = [...DIGITAL_MODULES, 'film', 'banner', 'other', 'stickers', 'laser'];

  const CONFIG_SCOPE_LABELS = {
    digital: 'Цифровая печать',
    wideformat: 'Широкоформатная печать',
    system: 'Настройки системы',
    module_catalog: 'Каталог модулей',
    copy_templates: 'Шаблоны копирования',
    laser: 'Лазерная гравировка'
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
    laser: { label:'Лазерная гравировка', vars:{ title:'Название',material:'Материал',size:'Размер',fill:'Заполнение',regime:'Режим качества',quantity:'Тираж',frame:'Рамка',total:'Стоимость',unit_price:'Цена за шт.' } },
  };
  // Number in the calculation history; filled in when the client text is copied.
  for (const mod of Object.values(COPY_TEMPLATE_MODULES)) mod.vars.calc_number = 'Номер расчёта';
  // Доп. услуги из «Настроек системы» доступны во всех модулях.
  for (const id of ['notepad','film','banner','other','stickers','laser']) {
    COPY_TEMPLATE_MODULES[id].vars.additional_services ||= 'Доп. услуги';
    COPY_TEMPLATE_MODULES[id].vars.additional_services_plain ||= 'Доп. услуги без цен';
  }

  // Документы из нескольких строк: у них есть шаблон всего текста и шаблон одной строки/позиции.
  const COPY_TEMPLATE_DOC_MODULES = {
    proposal: { label:'Предложение', doc:true,
      vars:{ head:'Заголовок (название и номер)', title:'Название предложения', number:'Номер предложения', date:'Дата (ДД.ММ.ГГГГ)', datetime:'Дата и время', items:'Список позиций', items_count:'Число позиций', items_titles:'Названия позиций через запятую', total:'Итого по предложению', total_number:'Итого — только число', delivery_count:'Позиций с доставкой' },
      itemVars:{ n:'Номер позиции', title:'Название позиции', product:'Изделие без формата', format:'Формат', quantity:'Тираж', quantity_number:'Тираж — только число', calculation_quantity:'Производственный тираж', description:'Параметры позиции (в строку)', description_lines:'Параметры позиции (каждый с новой строки)', adjusted_note:'Пометка о производственной кратности', price:'Стоимость (с ценой за шт.)', total:'Стоимость позиции', total_number:'Стоимость — только число', unit_price:'Цена за шт.', unit_price_number:'Цена за шт. — только число', lead_time:'Срок', delivery_note:'Пометка о доставке' },
      itemLabel:'Шаблон одной позиции' },
    compare: { label:'Сравнение тиражей', doc:true,
      vars:{ title:'Название изделия', params:'Параметры изделия', date:'Дата (ДД.ММ.ГГГГ)', datetime:'Дата и время', variants:'Список тиражей', variants_count:'Число тиражей', quantities:'Тиражи через запятую', min_total:'Наименьшая стоимость', best_unit_price:'Наименьшая цена за шт.', best_unit_quantity:'Тираж с наименьшей ценой за шт.' },
      itemVars:{ n:'Номер варианта', quantity:'Тираж', quantity_number:'Тираж — только число', total:'Стоимость', total_number:'Стоимость — только число', unit_price:'Цена за шт.', unit_price_number:'Цена за шт. — только число', calculation_quantity:'Производственный тираж', lead_time:'Срок', delivery_note:'Пометка о доставке', best_note:'Пометка «Дешевле за шт.»', notes:'Пометки (расчёт на N шт., срок, доставка)' },
      itemLabel:'Шаблон одного тиража' },
  };
  const COPY_TEMPLATE_DEFAULT_COMPARE = { template:'Сравнение тиражей: {title}\n{params}\n\n{variants}\n\nВарианты — альтернативы: выберите один тираж, стоимости не суммируются.', item_template:'{quantity} — {total} ({unit_price} за шт.){notes}' };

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
    if (immediate) { el.replaceChildren(); hideFlashLayer(el); return; }
    alert.classList.add('is-hiding');
    window.setTimeout(() => { if (alert.isConnected) { el.replaceChildren(); hideFlashLayer(el); } }, 180);
  }

  // Уведомление живёт в top layer (popover): иначе открытый модальный <dialog> перекрывает его.
  function hideFlashLayer(el) { try { if (el.matches(':popover-open')) el.hidePopover(); } catch (_) { /* Старый браузер без popover. */ } }
  function showFlashLayer(el) { try { hideFlashLayer(el); el.showPopover(); } catch (_) { /* Остаётся обычный fixed. */ } }

  function flash(message, type = 'success') {
    const el = $('#flash');
    window.clearTimeout(flashTimer);
    el.innerHTML = `<div class="alert alert-${type}" role="status"><span class="flash-message">${escapeHtml(message)}</span><button class="flash-close" type="button" aria-label="Закрыть уведомление">×</button><span class="flash-progress" aria-hidden="true"></span></div>`;
    showFlashLayer(el);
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
    // Под открытым модальным <dialog> остальная страница inert: textarea должен быть внутри него.
    (document.querySelector('dialog[open]') || document.body).appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
    textarea.remove();
    if (document.activeElement === document.body) document.querySelector('dialog[open]')?.focus?.();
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

  const HISTORY_PARAMS_KEY = { sheet:'sheetLastParams', notepad:'notepadLastParams', brochure:'brochureLastParams', calendar:'calendarLastParams', film:'filmLastParams', banner:'bannerLastParams', other:'otherLastParams', stickers:'stickerLastParams', laser:'laserLastParams' };

  // Never blocks copying for long: after 3 s the text is copied without a number.
  async function saveCalculationToHistory(moduleId, text) {
    const params = state[HISTORY_PARAMS_KEY[moduleId]];
    if (!params) return null;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    try {
      const data = await api('history.save', { method:'POST', body:{ module:moduleId, params, text, comment:commentValue(moduleId) }, signal:controller.signal });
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

  const moduleParams = {
    notepad: collectNotepadParams, brochure: collectBrochureParams, calendar: collectCalendarParams,
    film: collectFilmParams, banner: collectBannerParams, other: collectOtherParams, stickers: collectStickerParams,
    laser: collectLaserParams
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

  // Копирование текста расчёта по сохранённому шаблону (клиент или закупка).
  // Обработчик регистрируется у принятого результата; кнопки вызывают CalculatorQuote.copy.
  function makeCopyHandler(moduleId, result, contextBuilder, purpose = 'client') {
    return async templateId => {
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
  }
  function registerQuoteCopy(moduleId, result, contextBuilder, purpose = 'client') {
    const entry = accepted.get(moduleId);
    if (entry?.result === result) entry[purpose] = makeCopyHandler(moduleId, result, contextBuilder, purpose);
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
      additional_services:extraServicesPriced(result), additional_services_plain:extraServicesPlain(result),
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


  function prettyBytes(n) {
    n = Number(n || 0);
    if (n < 1024) return `${n} Б`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} КБ`;
    return `${(n / 1024 / 1024).toFixed(1)} МБ`;
  }

