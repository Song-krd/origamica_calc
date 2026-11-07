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
    laser: '<path d="M12 2v6"/><path d="M8 8h8l2 5H6z"/><path d="M12 13v3"/><path d="M5 20h14"/><path d="M9 20l1-4M15 20l-1-4"/>',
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
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5M5 12h11"/>',
    proposal: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    compare: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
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
  // ───────── Calculation history ─────────
  const historyModuleLabel = id => id === 'proposal' ? 'Предложение' : (COPY_TEMPLATE_MODULES[id]?.label || id);
  const historyKindLabel = item => item.kind === 'proposal' ? `Предложение · ${item.items_count} ${pluralItems(item.items_count)}${item.version_no > 1 ? ` · версия ${item.version_no}` : ''}` : historyModuleLabel(item.module);
  const historyMoney = value => value === null || value === undefined ? '—' : `${formatMoney(value)} ₽`;
  let historySearchTimer = null;

  // Подсветка найденных слов: сервер присылает основы (terms), «е» и «ё» не различаются.
  function historyHighlight(text, terms) {
    const value = String(text ?? '');
    const words = (terms || []).filter(Boolean).sort((a, b) => b.length - a.length);
    if (!words.length || !value) return escapeHtml(value);
    const pattern = words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[её]/giu, '[её]')).join('|');
    let re;
    try { re = new RegExp(`(${pattern})`, 'giu'); } catch (_) { return escapeHtml(value); }
    return value.split(re).map((part, i) => (i % 2 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part))).join('');
  }

  async function loadHistory(page = 1) {
    const root = $('#historyTable');
    if (!root) return;
    const select = $('#historyModule');
    if (select && select.options.length <= 1) {
      select.insertAdjacentHTML('beforeend', `<option value="proposal">Предложения</option>` + Object.entries(COPY_TEMPLATE_MODULES).map(([id, m]) => `<option value="${escapeHtml(id)}">${escapeHtml(m.label)}</option>`).join(''));
    }
    const q = $('#historySearch')?.value.trim() || '';
    const module = select?.value || '';
    const mine = state.adminAuthenticated && $('#historyMine')?.checked ? '&mine=1' : '';
    const dateFrom = $('#historyFrom')?.value || '', dateTo = $('#historyTo')?.value || '';
    $('#historyPeriodReset').hidden = !dateFrom && !dateTo;
    const showAuthor = state.adminAuthenticated;
    const requestId = state.historyRequestId = (state.historyRequestId || 0) + 1;
    try {
      const data = await api('history.list', { query:`page=${page}&q=${encodeURIComponent(q)}&module=${encodeURIComponent(module)}${mine}&from=${encodeURIComponent(dateFrom)}&to=${encodeURIComponent(dateTo)}` });
      const terms = data.terms || [];
      const hl = text => historyHighlight(text, terms);
      if (requestId !== state.historyRequestId) return;
      state.historyPage = data.page; state.historyPages = data.pages; state.historyStale = false;
      root.innerHTML = data.items.length ? `<div class="admin-table-wrap"><table class="admin-table history-table"><thead><tr><th>№</th><th>Когда</th><th>Калькулятор</th><th class="is-wide">Что считали</th><th class="is-num">Сумма</th><th>Прайс</th></tr></thead><tbody>${data.items.map(item => `<tr data-history-id="${item.id}" tabindex="0" title="Открыть расчёт ${escapeHtml(item.number)}">
          <td class="is-num"><strong>${item.id}</strong></td>
          <td class="is-num">${escapeHtml(adminDateTime(item.created_at))}${showAuthor ? `<small class="history-comment-preview" title="Кто считал">${hl(item.author || '—')}</small>` : ''}</td>
          <td>${escapeHtml(historyKindLabel(item))}</td>
          <td class="is-wide">${hl(item.summary)}${item.has_comment ? `<small class="history-comment-preview" title="Комментарий">Комментарий: ${hl(item.comment_preview)}</small>` : ''}${item.match ? `<small class="history-match" title="Где найдено">${hl(item.match)}</small>` : ''}</td>
          <td class="is-num"><strong>${historyMoney(item.selling_price)}</strong></td>
          <td>${item.prices_updated_since ? `<span class="admin-status is-warn" title="После этого расчёта публиковались новые редакции прайса">Обновлялся</span>` : '<span class="admin-status is-ok">Тот же</span>'}</td>
        </tr>`).join('')}</tbody></table></div>`
        : `<div class="admin-empty">${q || module || dateFrom || dateTo ? '<strong>Ничего не найдено</strong><span>Уберите лишние слова, измените период или выберите другой калькулятор.</span>' : '<strong>Расчётов пока нет</strong><span>Посчитайте заказ в любом калькуляторе и скопируйте текст для клиента — расчёт появится здесь с номером.</span>'}</div>`;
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
      const isProposal = item.kind === 'proposal';
      $('#historyDialogTitle').textContent = `${isProposal ? 'Предложение' : 'Расчёт'} ${item.number}`;
      $('#historyDialogMeta').textContent = `${historyKindLabel(item)}, ${adminDateTime(item.created_at)}`;
      $('#historyDialogFacts').innerHTML = [
        [isProposal ? 'Итого по предложению' : 'Сумма для клиента', historyMoney(item.selling_price)],
        ...(isProposal && item.based_on_id ? [['Основано на', `предложение № ${item.based_on_id}`]] : []),
        ['Редакция прайса', `№ ${item.config_version}${item.prices_updated_since ? ' (с тех пор обновлялся)' : ''}`],
        ['Посчитано в режиме', item.mode === 'admin' ? 'Администратор' : 'Менеджер'],
      ].map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
      $('#historyDialogText').textContent = item.copied_text;
      // Комментарий внутренний: показываем только как текст, без разметки.
      $('#historyComment').hidden = !item.comment;
      $('#historyCommentText').textContent = item.comment || '';
      const itemsBox = $('#historyItems');
      itemsBox.hidden = !isProposal;
      itemsBox.replaceChildren();
      if (isProposal) {
        itemsBox.innerHTML = `<strong>Позиции</strong><ol>${(item.items || []).map(row => `<li><span>${escapeHtml(row.title)} — ${formatInt(row.quantity)} шт.</span><b>${historyMoney(row.selling_price)}</b>${row.description ? `<small>${escapeHtml(row.description)}</small>` : ''}${row.delivery_included ? '<small>Доставка включена</small>' : ''}</li>`).join('')}</ol>`;
      }
      $('#historyReopen').hidden = !isProposal;
      $('#historyPrint').hidden = !isProposal;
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
      const changed = (c.changed_items || []).map(x => `${x.title}: ${x.then === null ? '—' : historyMoney(x.then)} → ${historyMoney(x.now)}`);
      box.innerHTML = `<strong>Сейчас: ${historyMoney(c.selling_price_now)}</strong><span>${escapeHtml(verdict)} Расчёт повторён с теми же параметрами по редакции прайса №\u00a0${c.config_version_now}. Сохранённая запись не изменилась.</span>${changed.length ? `<span>Изменились позиции: ${escapeHtml(changed.join('; '))}</span>` : ''}`;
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
    $('#historyMine')?.addEventListener('change', () => loadHistory(1));
    $('#historyFrom')?.addEventListener('change', () => loadHistory(1));
    $('#historyTo')?.addEventListener('change', () => loadHistory(1));
    $('#historyPeriodReset')?.addEventListener('click', () => { $('#historyFrom').value = ''; $('#historyTo').value = ''; loadHistory(1); });
    $('#historyPrev')?.addEventListener('click', () => loadHistory((state.historyPage || 1) - 1));
    $('#historyNext')?.addEventListener('click', () => loadHistory((state.historyPage || 1) + 1));
    $('#historyDialogClose')?.addEventListener('click', () => $('#historyDialog').close());
    $('#historyRecalc')?.addEventListener('click', compareHistoryItem);
    $('#historyPrint')?.addEventListener('click', () => { const item = state.historyItem; if (item?.kind === 'proposal') openProposalPrint(item.id); });
    $('#historyReopen')?.addEventListener('click', () => {
      const item = state.historyItem; if (!item || item.kind !== 'proposal') return;
      if (!loadProposalFromHistory(item)) return;
      $('#historyDialog').close();
      openProposalDialog();
      flash(`Предложение ${item.number} открыто как черновик новой версии.`);
    });
    $('#historyCopy')?.addEventListener('click', async () => {
      const item = state.historyItem; if (!item) return;
      const copied = await copyTextToClipboard(item.copied_text);
      flash(copied ? `Текст ${item.kind === 'proposal' ? 'предложения' : 'расчёта'} ${item.number} скопирован.` : 'Не удалось скопировать. Разрешите доступ к буферу обмена.', copied ? 'success' : 'error');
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
    let count = 0, summary = '';
    try {
      const diff = await api('config.diff', { query:`target_id=${id}` });
      count = Number(diff.diff?.count || 0);
      summary = String(diff.summary || '');
    } catch (_) {}
    const note = prompt(`Опубликовать черновик? Изменений: ${count}.\n\nКомментарий к версии (заполнен автоматически, можно изменить):`, summary || 'Обновление цен и настроек');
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

  // Переименование ключа объекта с сохранением порядка записей.
  function renameObjectKey(obj, oldKey, newKey) {
    if (!obj || !Object.prototype.hasOwnProperty.call(obj, oldKey)) return;
    const entries = Object.entries(obj);
    entries.forEach(([k]) => delete obj[k]);
    entries.forEach(([k, v]) => { obj[k === oldKey ? newKey : k] = v; });
  }

  // Заменяет строку в списках ссылок (разрешённая бумага, операции срока и т. п.) и в «бумаге по умолчанию».
  function renameConfigReferences(node, oldName, newName, listKeys, valueKeys = [], parentKey = '') {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      if (listKeys.includes(parentKey)) {
        for (let i = 0; i < node.length; i++) if (node[i] === oldName) node[i] = newName;
      } else node.forEach(item => renameConfigReferences(item, oldName, newName, listKeys, valueKeys, parentKey));
      return;
    }
    Object.entries(node).forEach(([key, val]) => {
      if (valueKeys.includes(key) && val === oldName) node[key] = newName;
      else renameConfigReferences(val, oldName, newName, listKeys, valueKeys, key);
    });
  }

  function askNewName(label, current, existing) {
    const value = prompt(label, current);
    if (value === null) return null;
    const name = value.trim();
    if (!name || name === current) return null;
    if (existing.some(n => n.toLowerCase() === name.toLowerCase() && n !== current)) { flash('Такое название уже существует.', 'error'); return null; }
    return name;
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
      if (action === 'rename-paper') {
        const name = askNewName('Новое название бумаги:', key, Object.keys(digital.PAPER_TYPES || {}));
        if (!name) return;
        renameObjectKey(digital.PAPER_TYPES, key, name);
        renameObjectKey(digital.PAPER_DETAILS, key, name);
        renameConfigReferences(digital, key, name, ['allowedPaperTypes'], ['defaultPaperType']);
        digitalConfigChanged(); return;
      }
      if (action === 'rename-format') {
        const name = askNewName('Новое название формата:', key, Object.keys(services.PRODUCT_FORMATS || {}));
        if (!name || key === 'Кастомный') return;
        renameObjectKey(services.PRODUCT_FORMATS, key, name);
        digitalConfigChanged(); return;
      }
      if (action === 'rename-service') {
        const [group,oldName] = key.split('::');
        if (!group || !oldName) return;
        const name = askNewName('Новое название:', oldName, Object.keys(services[group] || {}));
        if (!name) return;
        renameObjectKey(services[group], oldName, name);
        renameConfigReferences(digital.PRODUCTION_TIMES, oldName, name, ['operations']);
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
        const rows = markupRoot[markupKey];
        if (rows.length && rows[rows.length - 1].max === null) {
          const last = rows.length - 1;
          const previous = last ? Number(rows[last - 1].max) : 0;
          rows.splice(last, 0, {max: previous + 1000, markup: rows[last].markup});
        } else {
          rows.push({max:null,markup:0});
        }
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
      const discard = $('#discardConfigBtn');
      if (discard) discard.hidden = !dirty;
      const n = dirty ? Math.max(1, configChangeCount(state.configEditorOriginal, state.configEditorData)) : 0;
      status.textContent = dirty ? `Не сохранено: ${n} ${ruPlural(n, 'изменение', 'изменения', 'изменений')}` : 'Изменений нет';
      status.classList.toggle('is-dirty', dirty);
      status.closest('.config-sticky-actions')?.classList.toggle('is-dirty', dirty);
    }
  }

  // Drops every unsaved edit of the open section and shows the stored values again.
  function discardConfigChanges() {
    if (!state.configEditorOriginal || state.configSaving) return;
    if (!confirm('Отменить все несохранённые изменения в этом разделе?')) return;
    state.configEditorData = structuredClone(state.configEditorOriginal);
    $('#configConflict') && ($('#configConflict').hidden = true);
    renderStructuredConfig();
    configMarkDirty();
    flash('Несохранённые изменения отменены.');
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
      ['markup','Наценки'], ['calendar','Календари'], ['deadlines','Сроки изготовления']
    ],
    wideformat: [
      ['suppliers','Поставщики'], ['plenka','Плёнка'], ['banner','Баннеры'], ['other','Прочее'],
      ['stickers','Стикеры'], ['operations','Постобработка'], ['technology','Наценки и технология'], ['deadlines','Сроки изготовления']
    ],
    laser: [
      ['rates','Ставки и время'], ['regimes','Режимы качества'], ['fill','Уровни заполнения'], ['materials','Материалы'], ['limits','Размеры и опции']
    ],
    system: [['taxes','Налоги'], ['services','Доп. услуги']],
    copy_templates: Object.entries({ ...COPY_TEMPLATE_MODULES, ...COPY_TEMPLATE_DOC_MODULES }).map(([id,m]) => [id,m.label])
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

  // Список чисел (например, предустановленные тиражи): чипы вместо строки через запятую.
  // Хранит и пишет то же самое — массив чисел по path, порядок сохраняется.
  function numberChipsEditor(path, { help = '', unit = '' } = {}) {
    const values = (configGet(path) || []).map(Number).filter(Number.isFinite);
    const encoded = configEncodePath(path);
    const editable = state.configEditorEditable;
    const chips = values.map((v, i) => `<span class="config-chip" data-chip-index="${i}">${escapeHtml(String(v))}${unit ? ` ${escapeHtml(unit)}` : ''}${editable ? `<button type="button" class="config-chip-remove" data-config-chip-remove data-path="${encoded}" data-index="${i}" aria-label="Убрать ${escapeHtml(String(v))}">×</button>` : ''}</span>`).join('');
    const add = editable ? `<span class="config-chip config-chip-add"><input type="number" min="1" step="1" inputmode="numeric" placeholder="+" data-config-chip-add data-path="${encoded}" aria-label="Добавить значение"></span>` : '';
    return `<div class="config-chip-list" data-config-search-text="${escapeHtml(values.join(' '))}">${chips}${add}${!values.length && !editable ? '<span class="config-empty-row">Список пуст.</span>' : ''}</div>${help ? `<small class="hint">${escapeHtml(help)}</small>` : ''}`;
  }

  function bindNumberChipsEditors() {
    $$('[data-config-chip-remove]').forEach(btn => btn.addEventListener('click', () => {
      const path = configDecodePath(btn.dataset.path || '');
      const index = Number(btn.dataset.index);
      const values = [...(configGet(path) || [])];
      values.splice(index, 1);
      configSet(path, values);
      configMarkDirty();
      renderStructuredConfig();
    }));
    $$('[data-config-chip-add]').forEach(input => {
      const commit = () => {
        const n = Number(input.value);
        if (!Number.isFinite(n) || n <= 0) { input.value = ''; return; }
        const path = configDecodePath(input.dataset.path || '');
        const values = [...(configGet(path) || [])];
        if (!values.includes(n)) values.push(n);
        configSet(path, values);
        configMarkDirty();
        renderStructuredConfig();
      };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } });
      input.addEventListener('blur', commit);
    });
  }

  function renameButton(action, key, label = 'Переименовать') {
    if (!state.configEditorEditable) return '';
    return `<button class="config-icon-btn" type="button" data-config-action="${escapeHtml(action)}" data-key="${escapeHtml(key)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label + ' · ' + key)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg></button>`;
  }

  function rowActions(...buttons) {
    const html = buttons.join('');
    return html ? `<div class="config-row-actions">${html}</div>` : '';
  }

  function deleteButton(action, key, label = 'Удалить') {
    if (!state.configEditorEditable) return '';
    return `<button class="config-icon-btn danger" type="button" data-config-action="${escapeHtml(action)}" data-key="${escapeHtml(key)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label + ' · ' + key)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button>`;
  }

  function renderSheetConfig() {
    const body = `<div class="config-clean-label"><strong>Предустановленные тиражи</strong></div><div>${numberChipsEditor(['SHEET_OPTIONS','quantityPresets'], {unit:'шт.', help:'Enter или клик вне поля добавляет значение. Порядок — как добавляли. Пустой список убирает кнопки тиража.'})}</div>`;
    return cleanCard('Тираж', body);
  }

  function renderPaperGroupOrderList(groups) {
    const editable = state.configEditorEditable;
    const items = groups.map(([id]) => `<div class="config-order-item config-order-item-row" data-paper-group-sort-item="${escapeHtml(id)}"${editable ? ' draggable="true" title="Перетащите, чтобы изменить порядок"' : ''}>
      ${editable ? '<span class="config-order-grip" aria-hidden="true"></span>' : ''}
      ${cleanConfigInput(['PAPER_GROUPS',id,'label'])}
      ${deleteButton('delete-paper-group',id,'Удалить пустую группу')}
    </div>`).join('');
    return `<div class="config-order-list config-order-list-rows" data-paper-group-sort-list>${items}</div>`;
  }

  function bindPaperGroupOrderEditor() {
    const list = $('[data-paper-group-sort-list]');
    if (!list || !state.configEditorEditable) return;
    let dragged = null;
    $$('[data-paper-group-sort-item]', list).forEach(item => {
      if (!item.draggable) return;
      item.addEventListener('dragstart', e => {
        dragged = item;
        item.classList.add('is-dragging');
        if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', item.dataset.paperGroupSortItem || ''); }
      });
      item.addEventListener('dragend', () => { item.classList.remove('is-dragging'); dragged = null; });
      item.addEventListener('dragover', e => {
        if (!dragged || dragged === item) return;
        e.preventDefault();
        const box = item.getBoundingClientRect();
        const before = e.clientY < box.top + box.height / 2;
        item.parentElement?.insertBefore(dragged, before ? item : item.nextSibling);
      });
      item.addEventListener('drop', e => {
        e.preventDefault();
        const groups = state.configEditorData?.PAPER_GROUPS || {};
        $$('[data-paper-group-sort-item]', list).forEach((el, index) => {
          const id = el.dataset.paperGroupSortItem;
          if (groups[id]) groups[id].sortOrder = (index + 1) * 10;
        });
        configMarkDirty();
      });
    });
  }

  function renderDigitalPaper() {
    const data = state.configEditorData || {};
    const groups = Object.entries(data.PAPER_GROUPS || {}).sort((a,b) => Number(a[1].sortOrder || 0) - Number(b[1].sortOrder || 0));
    const options = groups.map(([id,g]) => ({value:id,label:g.label}));
    const paperRows = Object.keys(data.PAPER_TYPES || {}).map(name => [
      `<strong>${escapeHtml(name)}</strong>`,
      cleanConfigInput(['PAPER_TYPES',name],{kind:'number'}),
      cleanConfigInput(['PAPER_DETAILS',name,'group'],{kind:'select',options}),
      cleanConfigInput(['PAPER_DETAILS',name,'density'],{kind:'number',nullable:true,min:1}),
      rowActions(renameButton('rename-paper',name,'Переименовать бумагу'), deleteButton('delete-paper',name,'Удалить бумагу'))
    ]);
    const addGroup = state.configEditorEditable ? '<button class="btn secondary small" type="button" data-config-action="add-paper-group">Добавить группу</button>' : '';
    const addPaper = state.configEditorEditable ? '<button class="btn secondary small" type="button" data-config-action="add-paper">Добавить бумагу</button>' : '';
    return cleanCard('Стоимость бумаги', settingsTable(['Бумага','SRA3, ₽/лист','Группа','Плотность, г/м²',''],paperRows), 'Цена одного листа SRA3. Плотность можно не указывать, если она неизвестна.', addPaper)
      + cleanCard('Группы бумаги', renderPaperGroupOrderList(groups), 'Группы объединяют бумагу в выпадающих списках калькуляторов. Перетащите, чтобы изменить порядок.', addGroup);
  }

  function renderDigitalPrint() {
    const prices = state.configEditorData?.PRINT_PRICES || {};
    const modes = Object.keys(prices);
    const tiers = [...new Set(modes.flatMap(m => Object.keys(prices[m] || {})))];
    const modeHeads = modes.map(m=>`<th><div class="config-th-with-action"><span>${escapeHtml(m)}</span>${deleteButton('delete-print-mode',m,'Удалить тип печати')}</div></th>`).join('');
    const rows = tiers.map(tier => `<tr data-config-search-text="${escapeHtml(tier.toLowerCase())}"><td><strong>${escapeHtml(tier.replace(/^>/,'Свыше '))}</strong></td>${modes.map(m => `<td>${cleanConfigInput(['PRINT_PRICES',m,tier],{kind:'number',unit:'₽'})}</td>`).join('')}<td class="config-actions-cell">${deleteButton('delete-print-tier',tier,'Удалить диапазон')}</td></tr>`).join('');
    const actions = state.configEditorEditable ? `<button class="btn secondary small" type="button" data-config-action="add-print-tier">Добавить диапазон</button><button class="btn secondary small" type="button" data-config-action="add-print-mode">Добавить тип печати</button>` : '';
    return cleanCard('Цветная печать', `<div class="config-table-wrap"><table class="config-table"><thead><tr><th>Тираж листов</th>${modeHeads}<th aria-label="Действия"></th></tr></thead><tbody>${rows || `<tr><td colspan="${Math.max(2,modes.length+1)}" class="config-empty-row">Диапазоны цен не заданы.</td></tr>`}</tbody></table></div>`, 'Цена печати одного листа SRA3 в зависимости от тиража. Любой тип печати (4+0, 4+4, 1+0, 1+1, 0+0 и другие) — своя цена по тем же диапазонам тиража.', actions);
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

  // Та же раскладка, что SheetCalculator::customLayout() считает для кастомного размера:
  // большее из двух расположений (как есть / повёрнуто) в рабочей области листа с вылетами.
  function computeSraPieces(width, height, area) {
    const printableWidth = Math.max(1, Number(area?.width ?? 312));
    const printableHeight = Math.max(1, Number(area?.height ?? 440));
    const bleed = Math.max(0, Number(area?.bleed ?? 2));
    if (!(width > 0) || !(height > 0)) return null;
    const itemWidth = width + bleed * 2, itemHeight = height + bleed * 2;
    const normal = Math.floor(printableWidth / itemWidth) * Math.floor(printableHeight / itemHeight);
    const rotated = Math.floor(printableWidth / itemHeight) * Math.floor(printableHeight / itemWidth);
    return Math.max(normal, rotated);
  }

  function piecesField(name) {
    const path = ['SERVICES','PRODUCT_FORMATS',name,'pieces'];
    return `<div class="config-clean-field" data-config-search-text="Изделий на SRA3 ${escapeHtml(String(configGet(path) ?? ''))}">
      <div class="config-clean-label"><strong>Изделий на SRA3</strong></div>
      <div>${cleanConfigInput(path, {kind:'number', unit:'шт.', nullable:true})}<div class="config-pieces-hint" data-pieces-hint data-format="${escapeHtml(name)}" aria-live="polite"></div></div>
    </div>`;
  }

  function fieldByLastPathKey(root, key) {
    return $$('[data-config-input][data-path]', root).find(el => configDecodePath(el.dataset.path || '').at(-1) === key);
  }

  function bindFormatPiecesHints() {
    const area = () => state.configEditorData?.PRINTABLE_AREA || {};
    const hints = $$('[data-pieces-hint]');
    if (!hints.length) return;
    const refresh = () => hints.forEach(hint => {
      const card = hint.closest('.config-format-card');
      if (!card) return;
      const width = Number(fieldByLastPathKey(card,'width')?.value);
      const height = Number(fieldByLastPathKey(card,'height')?.value);
      const pieces = fieldByLastPathKey(card,'pieces');
      const computed = computeSraPieces(width, height, area());
      if (computed === null) { hint.innerHTML = ''; return; }
      const current = Number(pieces?.value);
      const matches = Number.isFinite(current) && current === computed;
      hint.innerHTML = `<span>По размеру и вылетам поместится: <strong>${computed}</strong> шт.</span>${state.configEditorEditable && !matches ? ` <button type="button" class="config-pieces-apply" data-pieces-apply="${computed}">Подставить</button>` : ''}`;
    });
    $$('.config-format-card').forEach(card => {
      fieldByLastPathKey(card,'width')?.addEventListener('input', refresh);
      fieldByLastPathKey(card,'height')?.addEventListener('input', refresh);
    });
    ['width','height','bleed'].forEach(key => {
      const el = $$('[data-config-input][data-path]').find(e => { const p = configDecodePath(e.dataset.path || ''); return p[0] === 'PRINTABLE_AREA' && p[1] === key; });
      el?.addEventListener('input', refresh);
    });
    hints.forEach(hint => hint.addEventListener('click', e => {
      const btn = e.target.closest('[data-pieces-apply]');
      if (!btn) return;
      const card = hint.closest('.config-format-card');
      const pieces = fieldByLastPathKey(card,'pieces');
      if (!pieces) return;
      pieces.value = btn.dataset.piecesApply;
      pieces.dispatchEvent(new Event('input', {bubbles:true}));
      refresh();
    }));
    refresh();
  }

  function renderDigitalFormats() {
    const formats = state.configEditorData?.SERVICES?.PRODUCT_FORMATS || {};
    const papers = Object.keys(state.configEditorData?.PAPER_TYPES || {});
    const cards = sortedFormatEntries(formats).map(([name,f]) => {
      const sizeText = f.width && f.height ? `${f.width} × ${f.height} мм` : 'Размер задаётся в калькуляторе';
      const body = `<div class="config-format-layout"><div class="config-clean-grid two">${cleanField('Ширина', ['SERVICES','PRODUCT_FORMATS',name,'width'], {kind:'number',unit:'мм',nullable:true})}${cleanField('Высота', ['SERVICES','PRODUCT_FORMATS',name,'height'], {kind:'number',unit:'мм',nullable:true})}${piecesField(name)}${cleanField('Минимальный тираж', ['SERVICES','PRODUCT_FORMATS',name,'minQuantity'], {kind:'number',unit:'шт.'})}${cleanField('Бумага по умолчанию', ['SERVICES','PRODUCT_FORMATS',name,'defaultPaperType'], {kind:'select',options:[{value:'',label:'— не задана —'},...papers]})}</div><div class="config-choice-section"><div class="config-choice-title">Доступные калькуляторы</div>${cleanMultiChoice(['SERVICES','PRODUCT_FORMATS',name,'modules'], DIGITAL_MODULE_OPTIONS, 'compact inline-list')}</div><div class="config-choice-section config-choice-section-wide"><div class="config-choice-title">Доступная бумага</div>${paperPicker(['SERVICES','PRODUCT_FORMATS',name,'allowedPaperTypes'], 'inline')}</div></div>`;
      const headAction = rowActions(name === 'Кастомный' ? '' : renameButton('rename-format',name,'Переименовать формат'), deleteButton('delete-format',name,'Удалить формат'));
      return `<section class="config-clean-card config-format-card" data-config-search-text="${escapeHtml(name.toLowerCase())}"><div class="config-clean-card-head"><div><h3>${escapeHtml(name)}</h3><p>${escapeHtml(sizeText)}</p></div>${headAction}</div><div class="config-clean-card-body">${body}</div></section>`;
    }).join('');
    const area = `<div class="config-clean-grid three">${cleanField('Рабочая ширина SRA3', ['PRINTABLE_AREA','width'], {kind:'number',unit:'мм'})}${cleanField('Рабочая высота SRA3', ['PRINTABLE_AREA','height'], {kind:'number',unit:'мм'})}${cleanField('Вылеты', ['PRINTABLE_AREA','bleed'], {kind:'number',unit:'мм'})}</div>`;
    const add = state.configEditorEditable ? '<button class="btn secondary small" type="button" data-config-action="add-format">Добавить формат</button>' : '';
    return `${cleanCard('Печатная область SRA3', area, 'Рабочее поле листа, в которое раскладываются изделия.')}${renderFormatOrderEditor(formats)}<div class="config-clean-intro config-section-intro"><div><h3>Форматы продукции</h3><p>Размер, раскладка на лист, доступные калькуляторы и бумага. «Изделий на SRA3» можно задать вручную, если реальная раскладка на прессе отличается от расчётной.</p></div>${add}</div>${cards || '<div class="config-empty-row standalone">Форматов пока нет. Добавьте первый.</div>'}`;
  }

  function serviceTypeSelect(path) {
    const value = configGet(path) || 'per_piece';
    return cleanConfigInput(path,{kind:'select',options:SERVICE_TYPE_OPTIONS.map(x=>({value:x.id,label:x.label}))});
  }

  function renderDigitalServices(group, title, subtitle) {
    const items = state.configEditorData?.SERVICES?.[group] || {};
    const rows = Object.entries(items).map(([name,v]) => `<tr data-config-search-text="${escapeHtml(name.toLowerCase())}"><td class="config-service-name"><strong>${escapeHtml(name)}</strong></td><td class="config-service-price">${cleanConfigInput(['SERVICES',group,name,'price'],{kind:'number',unit:'₽'})}</td><td class="config-service-type">${serviceTypeSelect(['SERVICES',group,name,'type'])}</td><td class="config-service-unit">${cleanConfigInput(['SERVICES',group,name,'unit'])}</td><td class="config-service-modules-cell"><div class="config-service-modules">${cleanMultiChoice(['SERVICES',group,name,'modules'], DIGITAL_MODULE_SHORT, 'inline-list service-inline-list')}</div></td>${state.configEditorEditable ? `<td class="config-actions-cell">${rowActions(renameButton('rename-service',`${group}::${name}`,'Переименовать'), deleteButton('delete-service',`${group}::${name}`,'Удалить услугу'))}</td>`:''}</tr>`).join('');
    const cols = state.configEditorEditable ? 6 : 5;
    const empty = rows || `<tr><td colspan="${cols}" class="config-empty-row">Позиции пока не добавлены.</td></tr>`;
    const add = state.configEditorEditable ? `<button class="btn secondary small" type="button" data-config-action="add-service" data-group="${escapeHtml(group)}">Добавить позицию</button>` : '';
    const table = `<div class="config-table-wrap"><table class="config-table config-services-table"><thead><tr><th>Услуга</th><th>Цена</th><th>Как считать</th><th>Единица</th><th>Калькуляторы</th>${state.configEditorEditable ? '<th class="config-actions-head"></th>':''}</tr></thead><tbody>${empty}</tbody></table></div>`;
    return cleanCard('Позиции', table, subtitle, add);
  }

  function renderMarkupTable(path) {
    const rows = configGet(path) || [];
    const items = rows.map((r, i) => `<div class="config-markup-tier">
      <span class="config-markup-index">${i + 1}</span>
      <div class="config-markup-range"><span>Себестоимость до</span>${cleanConfigInput([...path,i,'max'],{kind:'number',unit:'₽',nullable:true})}</div>
      <span class="config-markup-arrow" aria-hidden="true">→</span>
      <div class="config-markup-value"><span>Наценка</span>${cleanConfigInput([...path,i,'markup'],{kind:'number',ratio:true,unit:'%'})}</div>
      ${deleteButton('delete-markup-tier',String(i),'Удалить диапазон')}
    </div>`).join('');
    return `<div class="config-markup-list">${items || '<div class="config-empty-row">Добавьте диапазон наценки перед сохранением.</div>'}</div><p class="hint">Процент каждого диапазона применяется только к части базы внутри него. В расчёте показана средняя наценка на всю базу. Пустое поле «Себестоимость до» в последней строке означает «и выше».</p>`;
  }
  const markupAddButton = () => state.configEditorEditable ? '<button class="btn secondary small" type="button" data-config-action="add-markup-tier">Добавить диапазон</button>' : '';

  function renderDigitalMarkup() {
    return cleanCard('Градации наценки', renderMarkupTable(['MARKUP_THRESHOLDS']), 'Прогрессивная шкала основной наценки. База зависит от калькулятора; дополнительные наценки учитываются отдельно. Налог задаётся один для всех модулей: «Настройки системы → Налоги».', markupAddButton());
  }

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
    const extra=rule?.operations ? cleanCard('Постпечатная обработка',`<div class="deadline-fields">${cleanField('Малый тираж до, шт.',[...path,'smallLimit'])}${cleanField('Увеличивать срок после, шт.',[...path,'growthStart'])}${cleanField('Добавлять день за каждые, шт.',[...path,'growthStep'])}${cleanField('Операции через запятую',[...path,'operations'],{kind:'array'})}</div>`) : '';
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
    if (!suppliers[id].priority_by_module || Array.isArray(suppliers[id].priority_by_module)) suppliers[id].priority_by_module = {};
    return toolbar + cleanCard('Данные поставщика', `<div class="wide-fields">
      ${cleanField('Название', [...path,'name'])}${cleanField('Короткое название', [...path,'short_name'])}
      ${cleanField('Приоритет', [...path,'priority'],{kind:'number',step:1,help:'Меньшее число выбирается первым.'})}
      ${cleanField('Приоритет в плёнке', [...path,'priority_by_module','plenka'],{kind:'number',step:1,nullable:true,help:'Только для плёнки. Пусто — общий приоритет. Меньшее число выбирается первым; «Срочно» выбирает самый быстрый срок.'})}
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
      const rows=Object.keys(prices).map(q=>[escapeHtml(labels[q] || q),cleanConfigInput([...op,'print','price_m2',q],{kind:'number'}),wideButton('delete-quality','Удалить',[...op,'print','price_m2',q],true)]);
      const unused=Object.entries(labels).filter(([q])=>!Object.hasOwn(prices,q));
      const priceAdd=unused.length && state.configEditorEditable ? `<div class="wide-actions"><select class="config-add-select" aria-label="Добавить качество печати" data-wide-quality-path="${configEncodePath(op)}"><option value="">Добавить качество печати…</option>${unused.map(([q,name])=>`<option value="${escapeHtml(q)}">${escapeHtml(name)}</option>`).join('')}</select></div>`:'';
      return `<section class="config-clean-card wide-offer"><div class="config-clean-card-head"><h3>Предложение ${i+1}</h3>${wideButton('delete-offer','Удалить предложение',op,true)}</div><div class="config-clean-card-body">
        <div class="wide-fields">${cleanField('Поставщик',[...op,'supplier_id'],{kind:'select',options:[{value:'',label:'Выберите поставщика'},...wideSupplierOptions()]})}${cleanField('Название предложения',[...op,'name'])}${cleanField('Участвует в расчёте',[...op,'enabled'],{kind:'bool'})}</div>
        <div class="wide-subsection"><h4>Печать и раскладка</h4><div class="wide-fields">${cleanField('Ширины рулонов',[...op,'tech','roll_widths'],{kind:'array',unit:'мм',help:'Числа через запятую.'})}${cleanField('Боковой запас',[...op,'tech','side_margin_mm'],{kind:'number',unit:'мм'})}${cleanField('Стоимость перерасхода',[...op,'print','waste_price_m2'],{kind:'number',unit:'₽/м²'})}${moduleId==='stickers' ? cleanField('Рабочая ширина для стикеров',[...op,'tech','sticker_roll_width_mm'],{kind:'number',nullable:true,unit:'мм',help:'Пусто — ширина из общих параметров стикеров.'}) : ''}</div></div>
        <div class="wide-subsection"><h4>Цены по качеству печати</h4>${settingsTable(['Качество','Закупка, ₽/м²',''],rows)}${priceAdd}<p class="hint">Перерасход считается только за полотно по общей стоимости перерасхода предложения. Сроки — на отдельной вкладке.</p></div>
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
    return `${cleanCard('Округление', `<div class="config-clean-grid two">${cleanField('Округление себестоимости', ['calculation','cost_round_step'], {kind:'number',unit:'₽'})}${cleanField('Округление клиентской цены', ['calculation','selling_round_step'], {kind:'number',unit:'₽'})}${cleanField('Максимальное количество', ['calculation','max_quantity'], {kind:'number',unit:'шт.'})}</div>`, 'Налог задаётся один для всех модулей: «Настройки системы → Налоги».')}${cleanCard('Градации наценки', renderMarkupTable(['calculation','markup_thresholds']), 'Процент каждого диапазона применяется только к части себестоимости внутри него.', markupAddButton())}`;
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
      laser:{material:'Двухслойный пластик (серебро)',size:'70×30 мм',fill:'Средняя (текст на часть поля)',regime:'Стандарт',frame:'С рамкой по периметру'},
    };
    return {...common,...(extra[moduleId]||{}),supplier:'Типография / поставщик',cost_details:'Бумага – 100,00 ₽\nПечать – 300,00 ₽\nПостобработка – 650,00 ₽',cost_total:'1 050,00 ₽',selling_total:'1 900,00 ₽'};
  }

  // Предпросмотр документов из нескольких строк (предложение, сравнение тиражей) на примере.
  function copyDocPreview(moduleId, tpl) {
    const text = String(tpl.template || ''), itemText = String(tpl.item_template || '');
    if (moduleId === 'proposal') {
      const items = [
        { n:'1', title:'Листовая продукция A4 (210×297 мм)', quantity:'100 шт.', description:'Формат: A4 (210×297 мм); Бумага: Мелованная 300г; Печать: 4+4', description_lines:'Формат: A4 (210×297 мм)\nБумага: Мелованная 300г\nПечать: 4+4', product:'Листовая продукция', format:'A4 (210×297 мм)', quantity_number:'100', calculation_quantity:'', total_number:'6 400,00', unit_price_number:'64,00', adjusted_note:'', price:'6 400,00 ₽ (64,00 ₽ / шт.)', total:'6 400,00 ₽', unit_price:'64,00 ₽', lead_time:'2–3 раб. дня', delivery_note:'' },
        { n:'2', title:'Листовая продукция A6 (105×148 мм)', quantity:'100 шт.', description:'Формат: A6 (105×148 мм); Бумага: Мелованная 300г; Печать: 4+4', description_lines:'Формат: A6 (105×148 мм)\nБумага: Мелованная 300г\nПечать: 4+4', product:'Листовая продукция', format:'A6 (105×148 мм)', quantity_number:'100', calculation_quantity:'104 шт.', total_number:'1 900,00', unit_price_number:'19,00', adjusted_note:'Рассчитано на 104 шт. по производственной кратности', price:'1 900,00 ₽ (19,00 ₽ / шт.)', total:'1 900,00 ₽', unit_price:'19,00 ₽', lead_time:'2–3 раб. дня', delivery_note:'Доставка включена в стоимость позиции' },
      ];
      return renderCopyTemplate(text, { head:'Коммерческое предложение № 13: Клиент', title:'Клиент', number:'№ 13', items:items.map(i => renderCopyTemplate(itemText, i)).join('\n\n'), items_count:'2', items_titles:'Листовая продукция A4, Листовая продукция A6', total:'8 300,00 ₽', total_number:'8 300,00', date:'06.11.2026', datetime:'06.11.2026 12:00', delivery_count:'1' });
    }
    const variants = [
      { n:'1', quantity:'50 шт.', quantity_number:'50', total_number:'3 550,00', unit_price_number:'71,00', delivery_note:'', best_note:'', total:'3 550,00 ₽', unit_price:'71,00 ₽', calculation_quantity:'', lead_time:'2–3 раб. дня', notes:'; срок: 2–3 раб. дня' },
      { n:'2', quantity:'100 шт.', quantity_number:'100', total_number:'6 400,00', unit_price_number:'64,00', delivery_note:'Доставка включена', best_note:'Дешевле за шт.', total:'6 400,00 ₽', unit_price:'64,00 ₽', calculation_quantity:'104 шт.', lead_time:'2–3 раб. дня', notes:'; рассчитано на 104 шт.; срок: 2–3 раб. дня' },
    ];
    return renderCopyTemplate(text, { title:'Листовая продукция', params:'Параметры: Формат: A4 (210×297 мм); Бумага: Мелованная 300г', variants:variants.map(v => renderCopyTemplate(itemText, v)).join('\n'), date:'06.11.2026', datetime:'06.11.2026 12:00', variants_count:'2', quantities:'50, 100', min_total:'3 550,00 ₽', best_unit_price:'64,00 ₽', best_unit_quantity:'100 шт.' });
  }

  // Значения по умолчанию, которые редактор подразумевает для каждого модуля. Применяется
  // при загрузке и к данным, и к «оригиналу» (см. loadConfigDocument), поэтому простой
  // просмотр раздела не считается несохранённой правкой.
  function normalizeCopyTemplatesEditor(data) {
    if (!data || typeof data !== 'object') return data;
    data.modules ||= {};
    for (const [moduleId, meta] of Object.entries({ ...COPY_TEMPLATE_MODULES, ...COPY_TEMPLATE_DOC_MODULES })) {
      data.modules[moduleId] ||= { title:meta.label, default:'', supplier_default:'', templates:[] };
      const mod = data.modules[moduleId];
      mod.templates ||= [];
      mod.templates.forEach(t => {
        if (!t.purpose) t.purpose = 'client';
        if (t.show_in_calculator === undefined) t.show_in_calculator = true;
      });
      const clientTemplates = mod.templates.filter(t => templatePurpose(t) === 'client');
      const supplierTemplates = mod.templates.filter(t => templatePurpose(t) === 'supplier');
      if (!mod.default) mod.default = clientTemplates.find(t=>t.enabled!==false)?.id || clientTemplates[0]?.id || '';
      if (!mod.supplier_default) mod.supplier_default = supplierTemplates.find(t=>t.enabled!==false)?.id || supplierTemplates[0]?.id || '';
    }
    return data;
  }

  function renderCopyTemplateConfig() {
    const moduleId = state.configUiSection || 'sheet';
    const meta = COPY_TEMPLATE_MODULES[moduleId] || COPY_TEMPLATE_DOC_MODULES[moduleId] || COPY_TEMPLATE_MODULES.sheet;
    const mod = normalizeCopyTemplatesEditor(state.configEditorData || {}).modules[moduleId];
    const chips = (vars, target) => Object.entries(vars).map(([key,label]) => `<button type="button" class="copy-variable-chip" data-copy-insert-var="${escapeHtml(key)}" data-copy-target="${target}" title="Вставить {${escapeHtml(key)}}"><span>${escapeHtml(label)}</span><code>{${escapeHtml(key)}}</code></button>`).join('');
    const variables = chips(meta.vars, 'template');
    const itemVariables = meta.doc ? chips(meta.itemVars, 'item_template') : '';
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
      const preview=meta.doc?copyDocPreview(moduleId,t):renderCopyTemplate(String(t.template||''),copyTemplatePreviewContext(moduleId));
      const itemEditor=meta.doc?`<div class="copy-template-item-editor"><div class="copy-template-editor-label">${escapeHtml(meta.itemLabel)}</div><textarea class="copy-template-textarea" rows="${moduleId==='proposal'?7:2}" data-config-input="string" data-path="${configEncodePath([...path,'item_template'])}" ${state.configEditorEditable?'':'disabled'}>${escapeHtml(t.item_template||'')}</textarea><details class="copy-template-variable-box" open><summary class="copy-template-editor-label">Доступные поля строки</summary><div class="copy-template-variable-list" data-template-index="${i}">${itemVariables}</div></details></div>`:'';
      return `<section class="config-clean-card copy-template-editor-card" data-config-search-text="${escapeHtml(`${t.name||''} ${t.id||''} ${COPY_TEMPLATE_PURPOSES[purpose]}`.toLowerCase())}">
        <div class="config-clean-card-head"><div><h3>${purpose === 'supplier' ? 'Закупка' : meta.doc ? 'Текст для копирования' : 'Для клиента'}</h3></div></div>
        <div class="config-clean-card-body">
          <div class="copy-template-editor-grid">
            <div><div class="copy-template-editor-label">Текст шаблона</div><textarea class="copy-template-textarea" rows="12" data-config-input="string" data-path="${configEncodePath([...path,'template'])}" ${state.configEditorEditable?'':'disabled'}>${escapeHtml(t.template||'')}</textarea><div class="hint">Если переменная в строке пустая, вся эта строка автоматически не копируется.</div></div>
            <div><div class="copy-template-editor-label">Предпросмотр</div><pre class="copy-template-preview">${escapeHtml(preview)}</pre></div>
          </div>
          <details class="copy-template-variable-box"><summary class="copy-template-editor-label">${meta.doc?'Доступные поля текста':'Вставить поле в шаблон'}</summary><div class="copy-template-variable-list" data-template-index="${i}">${variables}</div></details>
          ${itemEditor}
        </div>
      </section>`;
    }).join('');
    return `<p class="hint">Изменения действуют после сохранения. Строки с пустыми переменными пропускаются.</p>${cards || '<div class="config-empty-row standalone">Шаблоны отсутствуют.</div>'}`;
  }

  function copyPreviewText(moduleId, item) {
    return COPY_TEMPLATE_DOC_MODULES[moduleId] ? copyDocPreview(moduleId, item) : renderCopyTemplate(String(item.template||''), copyTemplatePreviewContext(moduleId));
  }

  function bindCopyTemplateConfigActions() {
    if (state.configEditorScope !== 'copy_templates') return;
    const moduleId = state.configUiSection || 'sheet';
    const mod = state.configEditorData?.modules?.[moduleId];
    if (!mod) return;
    $$('[data-copy-insert-var]').forEach(btn=>btn.addEventListener('click',()=>{
      if(!state.configEditorEditable)return;
      const list=btn.closest('[data-template-index]'); const i=Number(list?.dataset.templateIndex); const ta=$(`textarea[data-path="${configEncodePath(['modules',moduleId,'templates',i,btn.dataset.copyTarget||'template'])}"]`);
      if(!ta)return; const token=`{${btn.dataset.copyInsertVar}}`; const start=ta.selectionStart??ta.value.length,end=ta.selectionEnd??start; ta.setRangeText(token,start,end,'end'); ta.dispatchEvent(new Event('input',{bubbles:true}));
      const item=mod.templates?.[i]; const card=ta.closest('.copy-template-editor-card'); const pre=$('.copy-template-preview',card); if(pre&&item) pre.textContent=copyPreviewText(moduleId,item);
    }));
    $$('.copy-template-textarea').forEach(ta=>ta.addEventListener('input',()=>{ const path=configDecodePath(ta.dataset.path||''); const i=Number(path[3]); const item=mod.templates?.[i]; const pre=$('.copy-template-preview',ta.closest('.copy-template-editor-card')); if(pre&&item) window.setTimeout(()=>{pre.textContent=copyPreviewText(moduleId,item);},0); }));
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
      const renderers = {paper:renderDigitalPaper,sheet:renderSheetConfig,print:renderDigitalPrint,formats:renderDigitalFormats,postpress:()=>renderDigitalServices('POST_PROCESSING','Постпечатная обработка','Цены постпечатных операций и доступность в калькуляторах.'),markup:renderDigitalMarkup,calendar:renderDigitalCalendar,deadlines:renderDigitalDeadlines};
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

  // Конфигуратор лазерной гравировки (scope «laser»): все параметры, по которым
  // считает LaserCalculator, — ставки и время, режимы, уровни заполнения, материалы,
  // ограничения размеров. Хранит те же ключи, что и технический JSON.
  const LASER_CALC = key => ['calculation', key];
  const laserId = prefix => prefix + '_' + Array.from(crypto.getRandomValues(new Uint32Array(1)), n=>n.toString(16).padStart(8,'0')).join('');

  function laserButton(action, label, path = [], danger = false) {
    if (!state.configEditorEditable) return '';
    return `<button type="button" class="btn secondary small${danger ? ' wide-danger' : ''}" data-laser-action="${action}" data-laser-path="${configEncodePath(path)}">${escapeHtml(label)}</button>`;
  }

  // Единицы — в заголовках столбцов: в узких ячейках таблицы подпись налезает на число.
  function laserTable(headers, rows) {
    return `<div class="laser-config-table">${settingsTable(headers, rows)}</div>`;
  }

  function laserGrid(fields) {
    return `<div class="config-clean-grid laser-grid">${fields.join('')}</div>`;
  }

  function renderLaserRates() {
    const num = (label, key, unit, help = '') => cleanField(label, LASER_CALC(key), {kind:'number', unit, help});
    return cleanCard('Цена изделия', laserGrid([
      num('Ставка времени', 'hourly_rate', '₽/час', 'Труд + станок + прибыль. Умножается на полное время изделия.'),
      num('База на изделие', 'base_fee', '₽', 'Приладка, добавляется к каждому изделию.'),
      num('Минимальный заказ', 'min_order', '₽', 'Заказ дешевле этой суммы не считается.'),
      num('Шаг округления', 'selling_round_step', '₽', 'Цена заказа округляется вверх до шага.'),
    ]), 'цена/шт = материал + база + полное время (ч) × ставка; заказ = макс(минимум, цена/шт × тираж).')
    + cleanCard('Время', laserGrid([
      num('Руки на изделие', 'handling_minutes', 'мин', 'Укладка, снятие, очистка — в полное время, не в машинное.'),
      num('Накладное время', 'job_overhead_minutes', 'мин', 'Машинное: фокусировка и позиционирование на каждое изделие.'),
      num('Скорость реза', 'cut_speed_cm_min', 'см/мин', 'Вырезка изделия по контуру, в каждом расчёте: периметр / скорость. 1 мм/с = 6 см/мин (10–15 мм/с ≈ 60–90 см/мин).'),
    ]), 'Машинное время = площадь гравировки / производительность режима (с рамкой — плюс наценка рамки) + накладное + периметр / скорость реза.')
    + cleanCard('Материал и себестоимость', laserGrid([
      num('Отход материала', 'waste_percent', '%', 'Материал на изделие делится на (1 − отход).'),
      num('Станко-час', 'machine_hour_cost', '₽/час', 'Для себестоимости: себестоимость = материал + машинное время × станко-час.'),
    ]), 'Налог задаётся один для всех модулей: «Настройки системы → Налоги».')
    + cleanCard('Калибровка', laserGrid([
      cleanField('Откалибровано по замерам станка', LASER_CALC('calibrated'), {kind:'bool'}),
    ]), 'Отметка для себя: производительность режимов и скорость реза уточнены замерами.');
  }

  // Эталонное изделие для подсказок в таблицах: бейдж 70×30 мм (как в калибровке модуля).
  const LASER_SAMPLE = { w:70, h:30, label:'Бейдж 70×30' };

  const laserIconPaths = {
    up:'M12 19V5M6 11l6-6 6 6',
    down:'M12 5v14M6 13l6 6 6-6',
    copy:'M9 9h11v11H9zM5 15H4V4h11v1',
  };
  function laserIconButton(action, label, path, disabled = false) {
    if (!state.configEditorEditable) return '';
    return `<button type="button" class="config-icon-btn laser-row-btn" data-laser-action="${action}" data-laser-path="${configEncodePath(path)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}"${disabled ? ' disabled' : ''}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${laserIconPaths[action === 'move-up' ? 'up' : action === 'move-down' ? 'down' : 'copy']}"/></svg></button>`;
  }

  // Кнопки строки: порядок (он же порядок в списке калькулятора), копия и удаление.
  // Соседи для «выше/ниже» — позиции той же группы (siblings — индексы в массиве).
  function laserRowActions(path, siblings, duplicate = false) {
    if (!state.configEditorEditable) return '';
    const at = siblings.indexOf(path.at(-1));
    return `<div class="config-row-actions">${laserIconButton('move-up','Выше в списке',path,at <= 0)}${laserIconButton('move-down','Ниже в списке',path,at < 0 || at >= siblings.length - 1)}${duplicate ? laserIconButton('duplicate','Копия',path) : ''}${laserButton('delete-row','Удалить',path,true)}</div>`;
  }

  // Производные значения в таблицах пересчитываются на лету, без сохранения.
  function laserMaterialDerived(m) {
    const area = Number(m?.sheet_width_mm) / 10 * Number(m?.sheet_height_mm) / 10;
    const perCm2 = area > 0 ? Number(m?.sheet_price) / area : 0;
    const waste = Math.max(0, Math.min(0.95, Number(state.configEditorData?.calculation?.waste_percent || 0) / 100));
    const sample = LASER_SAMPLE.w / 10 * LASER_SAMPLE.h / 10 * perCm2 / (1 - waste);
    return { perCm2: Number.isFinite(perCm2) && perCm2 > 0 ? perCm2 : 0, sample: Number.isFinite(sample) && sample > 0 ? sample : 0 };
  }
  const laserRateMinutes = r => { const rate = Number(r?.rate_cm2_min); return rate > 0 ? 100 / rate : 0; };
  const laserFillArea = f => { const c = Number(f?.coverage); return c > 0 ? LASER_SAMPLE.w / 10 * LASER_SAMPLE.h / 10 * c : 0; };
  const laserFmt = (n, digits = 2) => n ? n.toLocaleString('ru-RU', { maximumFractionDigits:digits }) : '—';

  function laserDerivedText(kind, index) {
    const data = state.configEditorData || {};
    if (kind === 'per-cm2') { const v = laserMaterialDerived(data.materials?.[index]).perCm2; return v ? laserFmt(v, 3) + ' ₽/см²' : 'Введите размер и цену листа'; }
    if (kind === 'sample') { const v = laserMaterialDerived(data.materials?.[index]).sample; return v ? `${LASER_SAMPLE.label.toLowerCase()} — ${formatMoney(v)} ₽` : ''; }
    if (kind === 'rate') { const v = laserRateMinutes(data.regimes?.[index]); return v ? laserFmt(v, 1) + ' мин' : '—'; }
    if (kind === 'fill') { const v = laserFillArea(data.fill_levels?.[index]); return v ? laserFmt(v, 1) + ' см²' : '—'; }
    return '—';
  }
  const laserDerived = (kind, index) => `<span class="laser-derived" data-laser-derived="${kind}" data-laser-index="${index}">${escapeHtml(laserDerivedText(kind, index))}</span>`;

  function refreshLaserDerived(root) {
    for (const el of $$('[data-laser-derived]', root)) el.textContent = laserDerivedText(el.dataset.laserDerived, Number(el.dataset.laserIndex));
  }

  function laserIndexes(list) { return (list || []).map((_, i) => i); }

  function renderLaserRegimes() {
    const list = state.configEditorData.regimes || [], all = laserIndexes(list);
    const rows = list.map((r, i) => {
      const p = ['regimes', i];
      return [cleanConfigInput([...p,'label']), cleanConfigInput([...p,'rate_cm2_min'], {kind:'number'}), laserDerived('rate', i), laserRowActions(p, all)];
    });
    return cleanCard('Режимы качества', laserTable(['Название','Производительность, см²/мин','100 см² гравировки',''], rows),
      'Производительность — сколько см² гравируемой зоны станок проходит за минуту. Чем точнее режим (выше DPI), тем она ниже. Порядок строк — порядок в калькуляторе.',
      laserButton('add-regime','Добавить режим',['regimes']));
  }

  function renderLaserFill() {
    const list = state.configEditorData.fill_levels || [], all = laserIndexes(list);
    const rows = list.map((f, i) => {
      const p = ['fill_levels', i];
      return [cleanConfigInput([...p,'label']), cleanConfigInput([...p,'coverage'], {kind:'number', ratio:true}), laserDerived('fill', i), laserRowActions(p, all)];
    });
    return cleanCard('Уровни заполнения', laserTable(['Название','Доля площади, %',`Гравировка на ${LASER_SAMPLE.label.toLowerCase()}`,''], rows),
      'Какая доля изделия занята гравируемой зоной. Площадь гравировки = площадь изделия × доля. Порядок строк — порядок в калькуляторе.',
      laserButton('add-fill','Добавить уровень',['fill_levels']));
  }

  const laserGroupName = m => String(m?.group ?? '').trim() || 'Без группы';

  function renderLaserMaterials() {
    const list = state.configEditorData.materials || [];
    const groups = new Map();
    list.forEach((m, i) => { const g = laserGroupName(m); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(i); });
    const names = [...groups.keys()].filter(g => g !== 'Без группы');
    const datalist = `<datalist id="laserMaterialGroups">${names.map(g => `<option value="${escapeHtml(g)}"></option>`).join('')}</datalist>`;
    const waste = Number(state.configEditorData.calculation?.waste_percent || 0);
    // Строка материала — гибкий блок с подписями: на узкой ширине поля переносятся, а не уходят за край.
    const field = (label, control, cls) => `<div class="laser-mat-field ${cls}"><span class="laser-mat-label">${escapeHtml(label)}</span>${control}</div>`;
    const labelled = (html, label) => html.replace('<input ', `<input aria-label="${escapeHtml(label)}" `);
    const cards = [...groups].map(([group, indexes]) => {
      const rows = indexes.map(i => {
        const p = ['materials', i], m = list[i], name = m?.label || 'Материал';
        return `<div class="laser-mat-row" data-config-search-text="${escapeHtml(`${m?.label || ''} ${m?.group || ''}`.toLowerCase())}">
          ${field('Название', labelled(cleanConfigInput([...p,'label']), 'Название') + `<div class="laser-derived-line">${laserDerived('per-cm2', i)}${laserDerived('sample', i)}</div>`, 'is-name')}
          ${field('Группа', labelled(cleanConfigInput([...p,'group']), `Группа · ${name}`).replace('<input ', '<input list="laserMaterialGroups" '), 'is-group')}
          ${field('Лист Ш × В, мм', `<div class="laser-sheet-size">${labelled(cleanConfigInput([...p,'sheet_width_mm'], {kind:'number'}), `Ширина листа, мм · ${name}`)}<span aria-hidden="true">×</span>${labelled(cleanConfigInput([...p,'sheet_height_mm'], {kind:'number'}), `Высота листа, мм · ${name}`)}</div>`, 'is-sheet')}
          ${field('Цена листа, ₽', labelled(cleanConfigInput([...p,'sheet_price'], {kind:'number'}), `Цена листа, ₽ · ${name}`), 'is-price')}
          <div class="laser-mat-field is-actions">${laserRowActions(p, indexes, true)}</div>
        </div>`;
      }).join('');
      const count = indexes.length;
      return cleanCard(group, `<div class="laser-mat-list">${rows}</div>`, `${count} ${ruPlural(count, 'материал', 'материала', 'материалов')}`,
        laserButton('add-material', 'Добавить в группу', ['materials', indexes.at(-1)]));
    }).join('');
    const intro = cleanCard('Материалы', `<p class="hint">Материал на изделие = площадь × (цена листа / площадь листа) / (1 − отход), отход ${escapeHtml(waste.toLocaleString('ru-RU'))}% — в «Ставки и время». Цена за см² и материал на ${escapeHtml(LASER_SAMPLE.label.toLowerCase())} мм пересчитываются сразу при вводе. Строка со сменённой группой переходит в неё при следующей перерисовке раздела. Порядок строк — порядок в калькуляторе.</p>`,
      '', laserButton('add-material', 'Новая группа', ['materials', null]));
    return datalist + intro + (cards || '<div class="config-empty-search">Материалов нет — добавьте первый.</div>');
  }

  function renderLaserLimits() {
    const num = (label, key, unit) => cleanField(label, LASER_CALC(key), {kind:'number', unit});
    return cleanCard('Размеры и тираж', laserGrid([
      num('Минимальная ширина', 'min_width_mm', 'мм'),
      num('Максимальная ширина', 'max_width_mm', 'мм'),
      num('Минимальная высота', 'min_height_mm', 'мм'),
      num('Максимальная высота', 'max_height_mm', 'мм'),
      num('Максимальный тираж', 'max_quantity', 'шт.'),
    ]), 'Границы ввода в калькуляторе.')
    + cleanCard('Рамка', laserGrid([
      cleanField('Подпись опции рамки', ['frame','label'], {kind:'string', help:'Название галочки в калькуляторе.'}),
      cleanField('Наценка рамки на гравировку', ['frame','engrave_markup_percent'], {kind:'number', unit:'%', help:'С рамкой время растра увеличивается на этот процент. Материал, база, руки и рез не меняются.'}),
    ]));
  }

  function renderLaserConfig() {
    const renderers = { rates:renderLaserRates, regimes:renderLaserRegimes, fill:renderLaserFill, materials:renderLaserMaterials, limits:renderLaserLimits };
    return (renderers[state.configUiSection] || renderLaserRates)();
  }

  // Индексы соседей для перестановки: позиции той же группы (для материалов) или все строки.
  function laserSiblings(listPath, index) {
    const list = configGet(listPath) || [];
    if (listPath[0] !== 'materials') return laserIndexes(list);
    const g = laserGroupName(list[index]);
    return laserIndexes(list).filter(i => laserGroupName(list[i]) === g);
  }

  function bindLaserConfigActions() {
    if (state.configEditorScope !== 'laser') return;
    const root = $('#configStructuredEditor');
    // Корень редактора живёт между перерисовками — слушатель вешается один раз.
    if (!root.dataset.laserDerivedBound) { root.dataset.laserDerivedBound = '1'; root.addEventListener('input', () => refreshLaserDerived(root)); }
    for (const btn of $$('[data-laser-action]', root)) btn.addEventListener('click', () => {
      if (!state.configEditorEditable) return;
      const action = btn.dataset.laserAction, path = configDecodePath(btn.dataset.laserPath);
      const list = () => { if (!Array.isArray(configGet(path))) configSet(path, []); return configGet(path); };
      let focusPath = null;
      if (action === 'add-regime') { const l = list(); l.push({ id:laserId('regime'), label:'Новый режим', rate_cm2_min:5 }); focusPath = ['regimes', l.length - 1, 'label']; }
      else if (action === 'add-fill') { const l = list(); l.push({ id:laserId('fill'), label:'Новый уровень', coverage:0.5 }); focusPath = ['fill_levels', l.length - 1, 'label']; }
      else if (action === 'add-material') {
        // path = ['materials', индекс последней строки группы] или ['materials', null] — новая группа.
        // Группа берётся из данных в момент нажатия: её название могли переименовать без перерисовки.
        if (!Array.isArray(configGet(['materials']))) configSet(['materials'], []);
        const materials = configGet(['materials']), anchor = path[1];
        const fresh = anchor === null || anchor === undefined || !materials[anchor];
        const proto = fresh ? null : materials[anchor];
        const group = fresh ? 'Новая группа' : String(proto.group ?? '');
        const item = { id:laserId('material'), label:'Новый материал', group, sheet_width_mm:proto?.sheet_width_mm ?? 1200, sheet_height_mm:proto?.sheet_height_mm ?? 600, sheet_price:0 };
        const at = fresh ? materials.length : Math.max(...laserSiblings(['materials'], anchor)) + 1;
        materials.splice(at, 0, item);
        focusPath = ['materials', at, fresh ? 'group' : 'label'];
      } else if (action === 'duplicate') {
        const parent = configGet(path.slice(0, -1)), index = path.at(-1);
        const copy = structuredClone(parent[index]);
        copy.id = laserId('material'); copy.label = `${copy.label || 'Материал'} — копия`;
        parent.splice(index + 1, 0, copy);
        focusPath = [...path.slice(0, -1), index + 1, 'label'];
      } else if (action === 'move-up' || action === 'move-down') {
        const listPath = path.slice(0, -1), parent = configGet(listPath), index = path.at(-1);
        const siblings = laserSiblings(listPath, index), at = siblings.indexOf(index);
        const other = siblings[at + (action === 'move-up' ? -1 : 1)];
        if (other === undefined) return;
        [parent[index], parent[other]] = [parent[other], parent[index]];
        focusPath = [...listPath, other, '__btn__' + action];
      } else if (action === 'delete-row') {
        const parent = configGet(path.slice(0, -1));
        if (Array.isArray(parent) && parent.length <= 1) { flash('Должна остаться хотя бы одна позиция — иначе калькулятор не сможет считать.', 'error'); return; }
        if (!confirm(`Удалить «${configGet([...path,'label']) || 'позицию'}»? Изменения вступят в силу после сохранения.`)) return;
        configDelete(path);
      } else return;
      renderStructuredConfig();
      configMarkDirty();
      if (focusPath) laserFocus(focusPath);
    });
  }

  // После перерисовки возвращает фокус туда, где пользователь продолжит работу.
  function laserFocus(path) {
    const root = $('#configStructuredEditor'), last = String(path.at(-1));
    let el;
    if (last.startsWith('__btn__')) el = root.querySelector(`[data-laser-action="${last.slice(7)}"][data-laser-path="${CSS.escape(configEncodePath(path.slice(0, -1)))}"]`);
    else el = root.querySelector(`[data-path="${CSS.escape(configEncodePath(path))}"]`);
    if (!el) return;
    if (el.disabled) el = el.closest('.config-row-actions')?.querySelector('button:not([disabled])') || el;
    el.focus({ preventScroll:true });
    el.scrollIntoView({ block:'nearest' });
    if (el.select && el.type === 'text') el.select();
  }
  // «Настройки системы» (scope «system»): единый налог и общие доп. услуги для всех
  // модулей. Налог хранится в taxes.rate (доля), услуги — в extra_services:
  // название → {price, type, unit, modules}. Расчёт берёт их отсюда во всех калькуляторах.
  const SYSTEM_SERVICE_MODULES = [
    { id:'sheet', label:'Листовая' },
    { id:'notepad', label:'Блокноты' },
    { id:'brochure', label:'Брошюры' },
    { id:'calendar', label:'Календари' },
    { id:'film', label:'Плёнка' },
    { id:'banner', label:'Баннеры' },
    { id:'other', label:'Прочее' },
    { id:'stickers', label:'Стикеры' },
    { id:'laser', label:'Гравировка' }
  ];
  const SYSTEM_SERVICE_TYPES = [
    { value:'fixed', label:'За заказ' },
    { value:'per_piece', label:'За изделие' }
  ];

  function normalizeSystemEditor(data) {
    if (!data || typeof data !== 'object') return;
    if (!data.taxes || typeof data.taxes !== 'object' || Array.isArray(data.taxes)) data.taxes = { rate:0.07 };
    // Пустой объект из PHP приходит массивом: в массиве ключи-названия потеряются при сохранении.
    if (!data.extra_services || typeof data.extra_services !== 'object' || Array.isArray(data.extra_services)) data.extra_services = {};
  }

  function renderSystemTaxes() {
    const modules = SYSTEM_SERVICE_MODULES.map(m => m.label).join(', ');
    return cleanCard('Налог', `<div class="config-clean-grid two">${cleanField('Ставка налога', ['taxes','rate'], {kind:'number', ratio:true, unit:'%', help:'От 0 до 50 %. Считается от выручки заказа и вычитается при расчёте прибыли; к цене клиента не прибавляется.'})}</div>`,
      `Одна ставка для всех модулей: ${modules}. В прайсах модулей налога больше нет.`);
  }

  // Каждая услуга — карточка: цена, способ расчёта, единица и модули (девять модулей
  // не помещаются в строку таблицы, поэтому выбор переносится на несколько строк).
  function renderSystemServices() {
    const items = state.configEditorData?.extra_services || {};
    const editable = state.configEditorEditable;
    const typeLabel = value => SYSTEM_SERVICE_TYPES.find(t => t.value === value)?.label || '';
    const cards = Object.entries(items).map(([name, row]) => {
      const base = ['extra_services', name];
      const count = (row?.modules || []).length;
      const summary = `${formatMoney(row?.price || 0)} ₽ · ${typeLabel(row?.type).toLowerCase()} · ${count ? `модулей: ${count}` : 'не используется'}`;
      const actions = editable ? rowActions(systemButton('rename-service', name, 'Переименовать услугу', 'rename'), systemButton('delete-service', name, 'Удалить услугу', 'delete')) : '';
      const body = `<div class="config-clean-grid three">${cleanField('Цена', [...base,'price'], {kind:'number', unit:'₽'})}${cleanField('Как считать', [...base,'type'], {kind:'select', options:SYSTEM_SERVICE_TYPES})}${cleanField('Единица', [...base,'unit'])}</div><div class="config-choice-section config-choice-section-wide"><div class="config-choice-title">Доступна в модулях</div>${cleanMultiChoice([...base,'modules'], SYSTEM_SERVICE_MODULES, 'compact inline-list')}</div>`;
      return `<section class="config-clean-card config-format-card" data-config-search-text="${escapeHtml(name.toLowerCase())}"><div class="config-clean-card-head"><div><h3>${escapeHtml(name)}</h3><p>${escapeHtml(summary)}</p></div>${actions}</div><div class="config-clean-card-body">${body}</div></section>`;
    }).join('');
    const add = editable ? '<button class="btn secondary small" type="button" data-system-action="add-service">Добавить услугу</button>' : '';
    return `<div class="config-clean-intro config-section-intro"><div><h3>Доп. услуги</h3><p>Доставка, дизайн-макет, макет из Canva/Figma и т. п. Отметьте модули, в которых услуга доступна. Услуга прибавляется к цене заказа по своей стоимости, без наценки, и не входит в цену за штуку; «за изделие» — цена × тираж.</p></div>${add}</div>${cards || '<div class="config-empty-row standalone">Услуг пока нет. Добавьте первую.</div>'}`;
  }

  function renderSystemConfig() {
    normalizeSystemEditor(state.configEditorData);
    return state.configUiSection === 'services' ? renderSystemServices() : renderSystemTaxes();
  }

  // Иконки строки — те же, что у кнопок конфигуратора, но со своим data-атрибутом,
  // чтобы обработчик цифровой печати их не перехватывал.
  function systemButton(action, key, label, icon) {
    const html = icon === 'delete' ? deleteButton(action, key, label) : renameButton(action, key, label);
    return html.replace('data-config-action=', 'data-system-action=');
  }

  function bindSystemConfigActions() {
    if (state.configEditorScope !== 'system') return;
    $$('[data-system-action]', $('#configStructuredEditor') || document).forEach(btn => btn.addEventListener('click', () => {
      if (!state.configEditorEditable) return;
      const data = state.configEditorData || {};
      normalizeSystemEditor(data);
      const services = data.extra_services;
      const action = btn.dataset.systemAction;
      const key = btn.dataset.key || '';
      if (action === 'add-service') {
        const name = (prompt('Название услуги:') || '').trim();
        if (!name) return;
        if (Object.prototype.hasOwnProperty.call(services, name)) { flash('Такая услуга уже существует.', 'error'); return; }
        services[name] = { price:0, type:'fixed', unit:'заказ', modules:[] };
      } else if (action === 'rename-service') {
        const name = askNewName('Новое название услуги:', key, Object.keys(services));
        if (!name) return;
        renameObjectKey(services, key, name);
      } else if (action === 'delete-service') {
        if (!key || !confirm(`Удалить услугу «${key}»? Она пропадёт из всех модулей.`)) return;
        delete services[key];
      } else {
        return;
      }
      renderStructuredConfig();
      configMarkDirty();
    }));
  }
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
  function formatMoney(value) {
    return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));
  }

  function formatInt(value) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Number(value || 0));
  }

  const moneyText = value => `${formatMoney(value)} ₽`;
  const percentText = value => `${formatMoney(value).replace(',00', '')}%`;
  const daysText = value => `${formatMoney(value).replace(',00', '')} дн.`;
  function unitCostText(totalCost, quantity, unitLabel = 'шт.') {
    const q = Number(quantity || 0);
    return q > 0 ? `${formatMoney(Number(totalCost || 0) / q)} ₽ / ${unitLabel}` : '';
  }

  // ───────── Общий блок результата ─────────
  // Калькулятор описывает результат данными, разметку строит renderCalcResult:
  //   справа — цена, цена за единицу, статус, кнопки копирования, параметры заказа;
  //   ниже   — карточка администратора: себестоимость, наценка, прибыль, ползунок наценки;
  //   под формой (#<dom>Result) — таблицы расходов и продажи (только администратору).
  // model = {
  //   total, unit: 'текст', notes: ['строка'], params: [[подпись, значение]],
  //   copy: contextBuilder,
  //   admin: { kpis: [[подпись, сумма, пояснение]], costs: [{ title, rows: [[операция, тариф, сумма]] }],
  //            costTotal: [подпись, пояснение, сумма], sales: [[…]], salesTotal: [подпись, пояснение, сумма],
  //            extra: [{ title, html }], markup: { label, value, def, min, max, step } }
  // }
  const QUOTE_MODULES = { sheet:'sheet', notepad:'notepad', brochure:'brochure', calendar:'calendar', film:'film', banner:'banner', other:'other', stickers:'stickers', laser:'laser' };
  const QUOTE_STATUS = { idle:'Заполните параметры заказа', busy:'Пересчитываем…', ok:'Расчёт актуален' };

  // Начальное состояние калькуляторов цифровой печати — пустое: у обязательных списков
  // нет предвыбранного значения, расчёт начинается после заполнения всех полей.
  const EMPTY_CHOICE = 'Выберите…';
  function emptyOption(label = EMPTY_CHOICE) { return `<option value="">${escapeHtml(label)}</option>`; }
  function addEmptyChoice(el, label = EMPTY_CHOICE) {
    if (!el) return;
    el.insertAdjacentHTML('afterbegin', emptyOption(label));
    el.value = '';
  }

  function quoteEl(dom, part) { return document.getElementById(dom + part); }

  // Названия незаполненных обязательных полей формы: видимые, доступные, пустые поля с
  // required, списки с пустым пунктом «Выберите…» и размеры кастомного формата.
  function missingFieldLabels(dom) {
    const form = document.getElementById(`${dom}CalculatorForm`);
    if (!form) return [];
    const names = [];
    for (const el of form.querySelectorAll('select, input:not([type=checkbox]):not([type=radio]):not([type=hidden])')) {
      if (el.disabled || el.value !== '' || el.closest('.hidden, [hidden]') || el.offsetParent === null) continue;
      const placeholder = el.tagName === 'SELECT' && el.options[0]?.value === '' && el.options[0].textContent.trim() === EMPTY_CHOICE;
      const custom = !!el.closest('[id$="CustomSize"]');
      if (!el.required && !placeholder && !custom) continue;
      const label = el.closest('label');
      const text = label ? [...label.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim() : '';
      const name = (text || el.getAttribute('aria-label') || '').replace(/[,:]\s*$/, '');
      if (name && !names.includes(name)) names.push(name);
    }
    return names;
  }

  function missingHint(dom) {
    const names = missingFieldLabels(dom);
    return names.length ? `Не заполнено: ${names.join(', ')}` : '';
  }

  function setQuoteStatus(dom, tone, text = QUOTE_STATUS[tone] || '') {
    const hint = tone === 'idle' && text === QUOTE_STATUS.idle ? missingHint(dom) : '';
    const quote = quoteEl(dom, 'Quote');
    if (quote) quote.dataset.state = tone;
    const status = quoteEl(dom, 'SummaryStatus');
    if (status) {
      status.textContent = hint || text;
      status.title = hint;
      status.className = `ds-badge has-dot calc-status ${tone === 'ok' ? 'is-ok' : tone === 'error' ? 'is-danger' : ''}`;
    }
    const retry = quoteEl(dom, 'SummaryRetry');
    if (retry) retry.hidden = tone !== 'error';
    const total = quoteEl(dom, 'SummaryTotal');
    if (total) {
      if (tone === 'ok') total.removeAttribute('aria-label');
      else total.setAttribute('aria-label', `${total.textContent}: цена неактуальна, ожидается пересчёт`);
    }
    syncQuote(dom);
    if (tone === 'ok' && DIGITAL_DOMS.includes(dom)) noteConfigVersion(accepted.get(QUOTE_MODULES[dom])?.result?.config_version);
    compareOnQuote(dom);
  }

  // Кнопки копирования доступны только для актуального, принятого результата.
  function syncQuote(dom) {
    const module = QUOTE_MODULES[dom];
    const canClient = window.CalculatorQuote.canCopy(module, 'client');
    const canSupplier = window.CalculatorQuote.canCopy(module, 'supplier');
    const idleHint = quoteEl(dom, 'Quote')?.dataset.state === 'idle' ? missingHint(dom) : '';
    for (const id of ['SummaryCopy', 'MobileCopy']) {
      const b = quoteEl(dom, id);
      if (!b) continue;
      b.disabled = !canClient;
      if (canClient || !idleHint) b.removeAttribute('title'); else b.title = idleHint;
    }
    if (DIGITAL_DOMS.includes(dom)) syncProposalButton(dom);
    const purchase = quoteEl(dom, 'SummaryPurchase');
    if (purchase) {
      const entry = accepted.get(module);
      purchase.hidden = !(state.admin && entry?.result?.admin);
      purchase.disabled = !canSupplier;
    }
  }

  function clearQuote(dom) {
    for (const [id, text] of [['SummaryTotal', '—'], ['SummaryUnit', ''], ['MobileTotal', '—']]) { const el = quoteEl(dom, id); if (el) el.textContent = text; }
    quoteEl(dom, 'SummaryNotes')?.replaceChildren();
    quoteEl(dom, 'Params')?.replaceChildren();
    const panel = quoteEl(dom, 'AdminPanel');
    if (panel) { panel.hidden = true; panel.replaceChildren(); }
    quoteEl(dom, 'Result')?.replaceChildren();
    setQuoteStatus(dom, 'idle');
  }

  function quoteParamsHtml(rows) {
    return (rows || []).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      .map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
  }

  function calcTableHtml(head, groups, total) {
    const body = groups.filter(g => g.rows?.length).map(g => `${g.title ? `<tr class="calc-table-group"><th colspan="3" scope="colgroup">${escapeHtml(g.title)}</th></tr>` : ''}${g.rows.map(([name, note, amount]) =>
      `<tr><th scope="row">${escapeHtml(name)}</th><td class="calc-table-note">${escapeHtml(note || '')}</td><td class="calc-table-amount">${moneyText(amount)}</td></tr>`).join('')}`).join('');
    const foot = total ? `<tfoot><tr><th scope="row">${escapeHtml(total[0])}</th><td class="calc-table-note">${escapeHtml(total[1] || '')}</td><td class="calc-table-amount">${moneyText(total[2])}</td></tr></tfoot>` : '';
    return `<div class="table-scroll"><table class="calc-table"><thead><tr>${head.map((h, i) => `<th scope="col"${i === 2 ? ' class="calc-table-amount"' : ''}>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody>${foot}</table></div>`;
  }

  function adminPanelHtml(dom, admin) {
    const m = admin.markup;
    return `<div class="ds-card-head"><h2>Наценка и прибыль</h2><span class="ds-badge">Администратор</span></div>
      <div class="ds-card-body calc-admin-body">
        <dl class="calc-kpis">${(admin.kpis || []).map(([k, v, note]) => `<div><dt>${escapeHtml(k)}${note ? `<small>${escapeHtml(note)}</small>` : ''}</dt><dd>${moneyText(v)}</dd></div>`).join('')}</dl>
        ${m ? `<div class="markup-control">
          <div class="markup-control-head"><label for="${dom}MarkupNumber">${escapeHtml(m.label || 'Наценка')}</label><span>по конфигурации ${percentText(m.def)}</span></div>
          <input id="${dom}MarkupSlider" type="range" min="${Number(m.min ?? 0)}" max="${Number(m.max ?? 200)}" step="${Number(m.step ?? 1)}" value="${Number(m.value || 0)}" aria-label="${escapeHtml(m.label || 'Наценка')}, ползунок">
          <div class="markup-control-row">
            <div class="markup-number"><input id="${dom}MarkupNumber" type="number" min="${Number(m.min ?? 0)}" max="${Number(m.limitMax ?? 300)}" step="${Number(m.step ?? 1)}" value="${Number(m.value || 0)}" inputmode="decimal"><span aria-hidden="true">%</span></div>
            <button id="${dom}MarkupReset" class="btn small ghost" type="button">По умолчанию</button>
          </div>
        </div>` : ''}
      </div>`;
  }

  function renderCalcResult(calc, result, model) {
    const { dom, module } = calc;
    const total = moneyText(model.total);
    quoteEl(dom, 'SummaryTotal').textContent = total;
    quoteEl(dom, 'SummaryUnit').textContent = model.unit || '';
    const mobile = quoteEl(dom, 'MobileTotal'); if (mobile) mobile.textContent = total;
    quoteEl(dom, 'SummaryNotes').innerHTML = (model.notes || []).filter(Boolean).map(n => `<p>${escapeHtml(n)}</p>`).join('');
    quoteEl(dom, 'Params').innerHTML = quoteParamsHtml(model.params);
    registerQuoteCopy(module, result, model.copy, 'client');

    const panel = quoteEl(dom, 'AdminPanel'), details = quoteEl(dom, 'Result');
    const admin = state.admin && result.admin ? model.admin : null;
    if (!admin) {
      panel.hidden = true; panel.replaceChildren(); details.replaceChildren();
    } else {
      panel.innerHTML = adminPanelHtml(dom, admin);
      panel.hidden = false;
      details.innerHTML = `<section class="ds-card calc-detail-card"><div class="ds-card-head"><h2>Расходы и себестоимость</h2><span class="ds-badge">Администратор</span></div>
          ${calcTableHtml(['Операция', 'Расчёт / тариф', 'Сумма'], admin.costs || [], admin.costTotal)}</section>
        <section class="ds-card calc-detail-card"><div class="ds-card-head"><h2>Продажа</h2></div>
          ${calcTableHtml(['Статья', 'Пояснение', 'Сумма'], [{ rows: admin.sales || [] }], admin.salesTotal)}</section>
        ${(admin.extra || []).map(x => `<section class="ds-card calc-detail-card"><div class="ds-card-head"><h2>${escapeHtml(x.title)}</h2></div>${x.html}</section>`).join('')}`;
      if (admin.markup) bindMarkupOverride(calc, { sliderCap: Number(admin.markup.max ?? 200), ...(admin.markupOptions || {}) });
      registerQuoteCopy(module, result, r => supplierCopyContext(module, r, model.copy), 'supplier');
    }
    setQuoteStatus(dom, 'ok');
  }

  function wideCandidatesHtml(candidates) {
    return `<div class="table-scroll"><table class="calc-table"><thead><tr><th scope="col">Поставщик</th><th scope="col">Рулон</th><th scope="col">Срок</th><th scope="col" class="calc-table-amount">Себестоимость</th><th scope="col" class="calc-table-amount">Цена клиенту</th></tr></thead><tbody>${candidates.map(x => `<tr><th scope="row">${escapeHtml(x.supplier?.name || '')}</th><td>${formatInt(x.layout?.roll_width_mm)} мм</td><td>${daysText(x.supplier?.lead_time_days)}</td><td class="calc-table-amount">${moneyText(x.costs?.supplier_cost)}</td><td class="calc-table-amount"><strong>${moneyText(x.costs?.manager_price)}</strong></td></tr>`).join('')}</tbody></table></div>`;
  }

  // ───────── Общий каркас калькулятора ─────────
  // У калькуляторов одинаковый цикл: собрать параметры → запрос → принять только самый свежий
  // ответ → показать результат. Модуль описывает только своё: как собрать параметры,
  // как показать результат и (необязательно) дополнительную проверку перед запросом.
  // key — префикс полей в state (sticker…), dom — префикс id в разметке (stickers…).
  const CALCULATORS = {
    notepad:  { module:'notepad',  dom:'notepad',  key:'notepad',  calculate:s => calculateNotepad(s), collect:() => collectNotepadParams(),  missing:p => notepadMissing(p),  render:r => renderNotepadResult(r),  before:() => { const copy = document.getElementById('notepadSummaryCopy'); if (copy) copy.disabled = true; updateNotepadSheetInfo(); } },
    brochure: { module:'brochure', dom:'brochure', key:'brochure', calculate:s => calculateBrochure(s), collect:() => collectBrochureParams(), missing:p => brochureMissing(p), render:r => renderBrochureResult(r), before:() => updateBrochureLayoutInfo(), validate:params => brochureBindingKind() === 'staple' && params.total_pages % 4 !== 0 ? 'Для брошюры на скобе количество полос должно быть кратно 4.' : '' },
    calendar: { module:'calendar', dom:'calendar', key:'calendar', calculate:s => calculateCalendar(s), collect:() => collectCalendarParams(), missing:p => calendarMissing(p), render:r => renderCalendarResult(r) },
    film:     { module:'film',     dom:'film',     key:'film',     calculate:s => calculateFilm(s), collect:() => collectFilmParams(),     render:r => renderFilmResult(r) },
    banner:   { module:'banner',   dom:'banner',   key:'banner',   calculate:s => calculateBanner(s), collect:() => collectBannerParams(),   render:r => renderBannerResult(r) },
    other:    { module:'other',    dom:'other',    key:'other',    calculate:s => calculateOther(s), collect:() => collectOtherParams(),    render:r => renderOtherResult(r) },
    stickers: { module:'stickers', dom:'stickers', key:'sticker',  calculate:s => calculateStickers(s), collect:() => collectStickerParams(),  render:r => renderStickerResult(r), before:() => updateStickerLayoutPreview() },
    laser:    { module:'laser',    dom:'laser',    key:'laser',    calculate:s => calculateLaser(s), collect:() => collectLaserParams(),    render:r => renderLaserResult(r) },
  };

  async function runCalculation(calc, showErrors = true) {
    const { module, dom, key } = calc;
    const requestId = state[`${key}AutoRequestId`] = (state[`${key}AutoRequestId`] || 0) + 1;
    const form = document.getElementById(`${dom}CalculatorForm`);
    if (form && !form.checkValidity()) {
      // Пустые обязательные поля — это ожидание ввода, а не ошибка.
      const wrong = [...form.querySelectorAll('input:invalid, select:invalid, textarea:invalid')].some(el => !el.validity.valueMissing);
      if (wrong) setQuoteStatus(dom, 'error', 'Проверьте значения в полях формы'); else setQuoteStatus(dom, 'idle');
      return;
    }

    if (!state[`${key}Meta`]) return;
    const params = calc.collect();
    const signature = calcSignature(module, params);
    state[`${key}LastParams`] = params;
    if (calc.missing?.(params)) { setQuoteStatus(dom, 'idle'); return; }
    const invalid = calc.validate?.(params);
    if (invalid) {
      if (showErrors) flash(invalid, 'error');
      setQuoteStatus(dom, 'error', invalid);
      return;
    }
    setQuoteStatus(dom, 'busy');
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
      setQuoteStatus(dom, 'error', `Не удалось рассчитать: ${e.message}`);
    }
  }

  // Пересчёт после правки поля: старый результат сразу становится неактуальным,
  // запрос уходит через 320 мс тишины.
  function scheduleCalculation(calc) {
    calc.before?.();
    const { module, key } = calc;
    accepted.delete(module); state[`${key}AutoRequestId`] = (state[`${key}AutoRequestId`] || 0) + 1; window.clearTimeout(state[`${key}RecalcTimer`]);
    setQuoteStatus(calc.dom, 'busy');
    state[`${key}RecalcTimer`] = window.setTimeout(() => runCalculation(calc, false), 320);
  }

  // Ползунок и поле «Наценка» в режиме администратора.
  // sliderCap — верхняя граница ползунка; по умолчанию его атрибут max (или 150).
  function bindMarkupOverride(calc, { recalc = null, sliderCap = null } = {}) {
    const { dom, key } = calc;
    const slider = $(`#${dom}MarkupSlider`), number = $(`#${dom}MarkupNumber`);
    const later = recalc || (() => { window.clearTimeout(state[`${key}RecalcTimer`]); state[`${key}RecalcTimer`] = window.setTimeout(() => calc.calculate(false), 250); });
    const apply = value => {
      const safe = Number(value);
      if (!Number.isFinite(safe) || !number?.checkValidity()) { number?.reportValidity(); return; }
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

  // ───────── Доп. услуги из «Настроек системы» ─────────
  // Список приходит в meta.logistics (только услуги, отмеченные для модуля); выбор
  // отправляется в params.logistics. Блок формы скрыт, если услуг для модуля нет.
  function renderExtraServices(dom, meta, onChange) {
    const box = document.getElementById(`${dom}Logistics`);
    if (!box) return;
    const before = new Set(selectedExtraServices(dom));
    const list = meta?.logistics || [];
    box.innerHTML = list.map(x => `<label class="check-label option-row simple"><input class="extra-service-check" type="checkbox" data-extra-service="${escapeHtml(dom)}" value="${escapeHtml(x.id)}"${before.has(x.id) ? ' checked' : ''}><span>${escapeHtml(x.label)}</span></label>`).join('');
    document.getElementById(`${dom}ExtrasPanel`)?.classList.toggle('hidden', !list.length);
    $$(`[data-extra-service="${dom}"]`, box).forEach(el => el.addEventListener('change', onChange));
  }
  function selectedExtraServices(dom) {
    return $$(`[data-extra-service="${dom}"]:checked`).map(x => x.value);
  }
  function setExtraServices(dom, names) {
    const wanted = new Set(names || []);
    $$(`[data-extra-service="${dom}"]`).forEach(x => { x.checked = wanted.has(x.value); });
  }
  // «Доставка — 500,00 ₽, Дизайн-макет — 1 000,00 ₽» и то же без цен.
  function extraServicesPriced(result) {
    const details = result?.logistics_details || [];
    return details.length ? details.map(x => `${x.name} — ${moneyText(x.client_price)}`).join(', ') : (result?.selection?.logistics || []).join(', ');
  }
  function extraServicesPlain(result) { return (result?.selection?.logistics || []).join(', '); }

  // Широкий формат (плёнка, баннеры, прочее): общий текст и строки постобработки.
  function widePostLabels(items) {
    return (items || []).length ? items.map(x => x.label || x.id).join(', ') : 'Без постобработки';
  }
  // postRows(items) → [[операция, тариф, сумма]] для постобработки.
  function wideModel(result, meta, copy, postRows) {
    const s = result.selection || {};
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      params: [['Материал', s.material], ['Качество', s.quality], ['Размер', `${formatInt(s.width_mm)} × ${formatInt(s.height_mm)} мм`],
        ['Тираж', `${formatInt(s.quantity)} шт.`], ['Постобработка', widePostLabels(s.post_processing)], ['Доп. услуги', extraServicesPriced(result)], ['Срок', daysText(result.lead_time_days)]],
      copy,
    };
    if (!result.admin) return model;
    const a = result.admin || {}, c = a.selected || {}, costs = c.costs || {}, layout = c.layout || {}, areas = c.areas || {}, supplier = c.supplier || {};
    const candidates = a.candidates || [];
    model.notes = [supplier.name ? `Поставщик: ${supplier.name} · срок ${daysText(supplier.lead_time_days)}` : ''];
    const extraCost = Number(costs.extra_services_cost || 0), totalCost = Number(costs.supplier_cost || 0) + extraCost;
    model.admin = {
      kpis: [['Себестоимость', totalCost, unitCostText(totalCost, s.quantity)], ['Наценка', costs.markup_amount, percentText(costs.markup_percent)],
        ['Чистая прибыль', costs.profit, `налог ${percentText(Number(costs.tax_rate || 0) * 100)}`]],
      costs: [{ title: 'Печать и материал', rows: [
        ['Печать', `${formatMoney(areas.print_area_m2)} м² × ${formatMoney(c.quality?.price_m2)} ₽/м²`, costs.print_cost],
        ...(Number(areas.waste_area_m2 || 0) > 0 ? [['Перерасход полотна', `${formatMoney(areas.waste_area_m2)} м²`, costs.waste_cost]] : []),
      ] }, { title: 'Постобработка', rows: postRows(c.postprocessing) }, { title: 'Доп. услуги', rows: (c.extra_services || []).map(x => [x.name, x.description, x.cost]) }],
      costTotal: ['Итого себестоимость', `рулон ${formatInt(layout.roll_width_mm)} мм · подача ${formatInt(layout.feed_length_mm)} мм${layout.paneling ? ` · ${formatInt(layout.panel_count)} полотна` : layout.rotated ? ' · с поворотом' : ''}`, totalCost],
      sales: [['Цена до округления', extraCost > 0 ? 'с доп. услугами по себестоимости' : '', costs.manager_price_raw], ['Налог', '', costs.tax]],
      salesTotal: ['Цена реализации', '', costs.manager_price],
      extra: candidates.length > 1 ? [{ title: 'Сравнение предложений', html: wideCandidatesHtml(candidates) }] : [],
      markup: { label: 'Наценка', value: costs.markup_percent, def: costs.default_markup_percent, min: meta?.markup_slider?.min ?? 0, max: meta?.markup_slider?.max ?? 150, limitMax: meta?.markup_slider?.max ?? 150, step: meta?.markup_slider?.step ?? 1 },
    };
    return model;
  }


  async function openSheetCalculator() {
    showView('sheet');
    if (!state.sheetMeta) await loadSheetMeta();
    else scheduleSheetRecalc();
  }

  async function loadSheetMeta() {
    setQuoteStatus('sheet', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=sheet' });
      state.sheetMeta = data.meta;
      renderSheetMeta(data.meta);
      scheduleSheetRecalc();
    } catch (e) {
      setQuoteStatus('sheet', 'error', `Не удалось загрузить настройки: ${e.message}`);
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
    $('#sheetFormat').innerHTML = emptyOption('Выберите формат') + (meta.formats || []).map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.custom ? 'Произвольный' : f.label)}${!f.custom && f.width && f.height ? ` (${Number(f.width)} × ${Number(f.height)})` : ''}</option>`).join('');
    $('#sheetFormat').value = '';
    const order = ['4+0','4+4','1+0','1+1','0+0'];
    const types = [...(meta.print_types || [])].sort((a,b) => order.indexOf(a) - order.indexOf(b));
    $('#sheetPrintType').innerHTML = emptyOption() + types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    $('#sheetPrintType').value = '';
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
    // Бумага не подставляется сама: выбранная ранее остаётся, только пока она доступна для формата.
    let chosen = catalog.find(p => p.id === preferred);
    const group = catalog.some(p => p.group === groupId) ? groupId : chosen?.group;
    const members = group ? catalog.filter(p => p.group === group) : [];
    if (chosen && !members.includes(chosen)) chosen = undefined;
    const weightKnown = density !== undefined && members.some(p => String(p.density ?? '') === String(density));
    const weight = weightKnown ? density : (chosen ? chosen.density ?? '' : undefined);
    const variants = weight === undefined ? [] : members.filter(p => String(p.density ?? '') === String(weight));
    if (!chosen && variants.length) chosen = variants[0];
    const groups = (meta.paper_groups || []).filter(g => catalog.some(p => p.group === g.id));
    $('#sheetPaperGroup').innerHTML = emptyOption() + groups.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.label)}</option>`).join('');
    $('#sheetPaperGroup').value = group || '';
    const weights = [...new Set(members.map(p => p.density ?? ''))].sort((a,b) => a === '' ? 1 : b === '' ? -1 : Number(a)-Number(b));
    sheetChoices('sheetDensityChoices', weights.map(w => ({id:w,label:w === '' ? 'Без указанной плотности' : `${w} г/м²`})), weight, value => {
      sheetPaperChoices($('#sheetPaperType').value, $('#sheetPaperGroup').value, value);
      $('#sheetPaperType').dispatchEvent(new Event('change', {bubbles:true}));
    });
    $('#sheetPaperType').innerHTML = variants.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.label)}</option>`).join('');
    if (variants.some(p => p.id === chosen?.id)) $('#sheetPaperType').value = chosen.id;
    $('#sheetPaperVariant').hidden = variants.length <= 1;
    $('#sheetPaperGroup').required = true;
    $('#sheetPaperType').required = true;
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

  // Статус блока цены: «Пересчитываем…» — ожидание, «Расчёт актуален» — готово, остальное — ошибка.
  function setSheetStatus(message, busy = false) {
    state.sheetBusy = busy;
    $('#sheetResult')?.setAttribute('aria-busy', String(busy));
    const tone = message === QUOTE_STATUS.ok ? 'ok' : message === QUOTE_STATUS.idle ? 'idle' : busy && message === QUOTE_STATUS.busy ? 'busy' : 'error';
    setQuoteStatus('sheet', tone, message);
  }

  function scheduleSheetRecalc(event) {
    if (!state.sheetMeta || (event?.type === 'change' && sheetResultIsCurrent())) return;
    window.clearTimeout(state.sheetRecalcTimer);
    state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    setSheetStatus('Пересчитываем…', true);
    if (!$('#sheetCalculatorForm').checkValidity()) {
      if (state.sheetLastResult) setSheetStatus('Заполните обязательные поля заказа. Предыдущая сумма неактуальна.', true);
      else setSheetStatus(QUOTE_STATUS.idle, false);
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
    setSheetStatus('Пересчитываем…', true);
    try {
      const data = await api('calculator.calculate', {method:'POST',body:{module:'sheet',params},signal:state.sheetAbort.signal});
      if (id !== state.sheetRequestId || signature !== sheetSignature()) return;
      state.sheetLastResult = data.result;
      state.sheetResultSignature = signature;
      state.sheetHasCalculated = true;
      state.sheetBusy = false;
      accepted.set('sheet', { signature, result: data.result });
      renderSheetResult(data.result);
      setSheetStatus(QUOTE_STATUS.ok, false);
    } catch (e) {
      if (id !== state.sheetRequestId || signature !== sheetSignature() || e.name === 'AbortError') return;
      setSheetStatus(`Не удалось пересчитать: ${e.message}. Предыдущая сумма неактуальна.`, true);
      if (showErrors) flash(e.message, 'error');
    }
  }

  function clearSheetAccess() {
    state.sheetRequestId = (state.sheetRequestId || 0) + 1;
    state.sheetAbort?.abort();
    window.clearTimeout(state.sheetRecalcTimer);
    state.sheetLastResult = null;
    state.sheetResultSignature = null;
    state.sheetMarkupOverride = null;
    accepted.delete('sheet');
    clearQuote('sheet');
    if (state.sheetMeta) setSheetStatus('Параметры обновлены. Ожидаем расчёт.', true);
  }

  function bindSheetWorkspace() {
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
  }

  const SHEET_CALC = { module:'sheet', dom:'sheet', key:'sheet', calculate:s => calculateSheet(s) };

  function renderSheetResult(result) {
    // Для произвольного формата сервер сообщает фактическое число изделий на листе.
    if ($('#sheetFormat')?.value === 'Кастомный') updateSheetQuantityMultiplicity(result.format?.pieces_per_sheet);
    const s = result.selection || {}, lamination = sheetLaminationInfo(result);
    const items = (s.post_processing || []).filter(x => x.name !== lamination.id);
    const logistics = result.logistics_details || [];
    const required = Number(result.requested_quantity || s.quantity || state.sheetLastParams?.quantity || 0);
    const actual = Number(result.calculation_quantity || required);
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      notes: [result.quantity_adjusted ? `Рассчитано на ${formatInt(actual)} шт. по производственной кратности; клиенту — ${formatInt(required)} шт.` : '',
        'Без распределения логистики на единицу'],
      params: [['Формат', result.format.label], ['Тираж', `${formatInt(required)} шт.`], ['Бумага', s.paper_type], ['Печать', printTypeLabel(s.print_type)],
        ['Ламинация', lamination.id ? lamination.label : 'Без ламинации'],
        ['Постпечатная обработка', items.map(x => `${x.name}${Number(x.count) > 1 ? ` × ${formatInt(x.count)}` : ''}${Number.isFinite(Number(x.client_price)) ? ` — ${moneyText(x.client_price)}` : ''}`).join(', ')],
        ['Доп. услуги', logistics.length ? logistics.map(x => `${x.name} — ${moneyText(x.client_price)}`).join(', ') : (s.logistics || []).join(', ')],
        ['Срок производства', result.production_time?.label || 'уточняйте']],
      copy: sheetCopyContext,
    };
    if (result.admin) {
      const a = result.admin, p = a.pricing;
      model.admin = {
        kpis: [['Себестоимость', a.cost.total, `${unitCostText(a.cost.total, actual)} · тираж ${formatInt(actual)} шт.`], ['Наценка', p.markup_total, `${p.applied_markup_percentage}% основная`],
          ['Чистая прибыль', p.profit, `налог ${p.tax_rate_percentage}%: ${moneyText(p.tax)}`]],
        costs: [
          { title: 'Материалы и печать', rows: [['Бумага', `${formatInt(a.paper.sheets)} лист. × ${moneyText(a.paper.price_per_sheet)}`, a.cost.paper],
            [`Печать ${a.print.type}`, `${formatInt(a.print.range_sheets)} лист., диапазон ${a.print.range_key} · ${moneyText(a.print.price_per_sheet)}/лист`, a.cost.print]] },
          { title: 'Постпечатная обработка', rows: a.post_processing.map(x => [x.name, x.description, x.cost]) },
          { title: 'Доп. услуги', rows: a.logistics.map(x => [x.name, x.description, x.cost]) }],
        costTotal: ['Итого себестоимость', '', a.cost.total],
        sales: [['База основной наценки', 'бумага + печать + ламинация', p.markup_base],
          ...(a.cost.additional_services > 0 ? [['Наценка доп. услуг 50%', '', p.additional_services_markup]] : []),
          ['Цена до округления', '', p.raw_selling_price], ['Округление', '', p.rounding], [`Налог ${p.tax_rate_percentage}%`, '', p.tax]],
        salesTotal: ['Цена реализации', '', p.selling_price],
        markup: { label: 'Основная наценка', value: p.applied_markup_percentage, def: p.default_markup_percentage, max: 200 },
        markupOptions: { recalc: () => scheduleSheetRecalc() },
      };
    }
    renderCalcResult(SHEET_CALC, result, model);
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


  async function openNotepadCalculator() {
    showView('notepad');
    if (!state.notepadMeta) await loadNotepadMeta();
  }

  async function loadNotepadMeta() {
    setQuoteStatus('notepad', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=notepad' });
      state.notepadMeta = data.meta;
      renderNotepadMeta(data.meta);
      window.setTimeout(() => scheduleNotepadRecalc(), 0);
    } catch (e) {
      setQuoteStatus('notepad', 'error', `Не удалось загрузить настройки: ${e.message}`);
    }
  }

  function renderNotepadMeta(meta) {
    // Все обязательные поля начинают пустыми: значения выбирает пользователь.
    const fill = (selector, html) => { const el = $(selector); el.innerHTML = emptyOption() + html; el.value = ''; };
    const options = rows => rows.map(x => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join('');
    const labelled = rows => rows.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('');
    fill('#notepadFormat', (meta.formats || []).map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.label)}${f.width && f.height ? ` · ${f.width}×${f.height}` : ''}</option>`).join(''));
    fill('#notepadOrientation', labelled(meta.orientations || []));
    fill('#notepadBinding', labelled(meta.bindings || []));
    fill('#notepadCoverPaper', options(meta.cover_papers || []));
    fill('#notepadBlockPaper', options(meta.block_papers || []));

    const order = ['4+0','4+4','1+0','1+1','0+0'];
    const types = [...(meta.print_types || [])].sort((a,b) => {
      const ai = order.indexOf(a), bi = order.indexOf(b);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
    const printOptions = types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(printTypeLabel(t))}</option>`).join('');
    fill('#notepadCoverPrint', printOptions);
    fill('#notepadBlockPrint', printOptions);

    $('#notepadCoverLamination').innerHTML = `<option value="">Без ламинации</option>${(meta.laminations || []).map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('')}`;

    $('#notepadServices').innerHTML = (meta.services || []).map(x => `
      <label class="check-label option-row simple"><input class="notepad-service-check" type="checkbox" value="${escapeHtml(x.id)}"><span>${escapeHtml(x.label)}</span></label>`).join('') || '<div class="muted">Нет доступных услуг.</div>';
    $$('.notepad-service-check').forEach(cb => cb.addEventListener('change', () => { updateNotepadSheetInfo(); scheduleNotepadRecalc(); }));
    renderExtraServices('notepad', meta, () => scheduleNotepadRecalc());

    $('#notepadQuantity').value = '';
    $('#notepadPages').value = '';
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

  function pluralRu(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  // Округляет значение до ближайшего кратного step (середина — вверх): 9→8, 10→12, 11→12.
  function snapToMultiple(value, step, min = step, max = Infinity) {
    if (!step || step < 1) return value;
    let v = Math.round(Number(value || 0) / step) * step;
    if (v < min) v = Math.ceil(min / step) * step;
    if (v > max) v = Math.floor(max / step) * step;
    return v;
  }

  function notepadPiecesPerSheet() {
    const meta = state.notepadMeta;
    if (!meta) return 0;
    const row = (meta.formats || []).find(x => x.id === $('#notepadFormat').value);
    return Number(row?.custom ? notepadCustomPieces() : (row?.pieces || 0));
  }

  // Количество листов блока кратно раскладке: шаг +/- и ручной ввод подстраиваются автоматически.
  function normalizeNotepadPages(snap = true) {
    const input = $('#notepadPages');
    const pieces = notepadPiecesPerSheet();
    if (!input || !pieces) return;
    input.step = String(pieces);
    input.min = String(pieces);
    const raw = input.value;
    if (snap && raw !== '') {
      const next = snapToMultiple(raw, pieces, pieces, Number(input.max) || Infinity);
      if (String(next) !== raw) input.value = String(next);
    }
  }

  function updateNotepadFormat() {
    const meta = state.notepadMeta;
    if (!meta) return;
    const row = (meta.formats || []).find(x => x.id === $('#notepadFormat').value);
    $('#notepadCustomSize').classList.toggle('hidden', !row?.custom);
    normalizeNotepadPages();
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
    box.innerHTML = `<strong>Раскладка:</strong> ${formatInt(pieces)} ${pluralRu(pieces, 'лист', 'листа', 'листов')} на SRA3`;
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
      logistics: selectedExtraServices('notepad'),
    };
    if ($('#notepadFormat').value === 'Кастомный') {
      params.width = Number($('#notepadWidth').value || 0);
      params.height = Number($('#notepadHeight').value || 0);
    }
    if (state.admin && state.notepadMarkupOverride !== null) params.main_markup_percentage = state.notepadMarkupOverride;
    return params;
  }

  function notepadMissing(p) {
    return !p.format || !p.quantity || !p.pages || !p.orientation || !p.binding || !p.cover_paper || !p.cover_print || !p.block_paper || !p.block_print
      || (p.format === 'Кастомный' && (!p.width || !p.height));
  }

  function scheduleNotepadRecalc() { scheduleCalculation(CALCULATORS.notepad); }

  async function calculateNotepad(showErrors = true) { return runCalculation(CALCULATORS.notepad, showErrors); }

  function notepadOrientationLabel(value) {
    return value === 'short' ? 'По короткой стороне' : 'По длинной стороне';
  }

  function renderNotepadResult(result) {
    const s = result.selection || {};
    const services = s.post_processing || [];
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      params: [['Формат', result.format.label], ['Тираж', `${formatInt(result.quantity)} шт.`], ['Листов в блокноте', formatInt(result.pages)],
        ['Брошюровка', notepadOrientationLabel(s.orientation)], ['Обложка / подложка', `${s.cover_paper}, ${printTypeLabel(s.cover_print)}`],
        ['Ламинация обложки', s.cover_lamination || ''], ['Блок', `${s.block_paper}, ${printTypeLabel(s.block_print)}`], ['Пружина', s.binding],
        ['Постпечатная обработка', services.join(', ')], ['Доп. услуги', extraServicesPriced(result)], ['Срок производства', result.production_time?.label || 'уточняйте']],
      copy: notepadCopyContext,
    };
    if (result.admin) {
      const a = result.admin, p = a.pricing, coverLam = a.cover?.lamination;
      model.admin = {
        kpis: [['Себестоимость', a.cost.total, unitCostText(a.cost.total, result.quantity)], ['Наценка', p.markup_total, `${p.applied_markup_percentage}% основная`],
          ['Чистая прибыль', p.profit, `налог ${p.tax_rate_percentage}%: ${moneyText(p.tax)}`]],
        costs: [
          { title: 'Обложка / подложка', rows: [
            ['Бумага', `${formatInt(a.cover.paper.sheets)} лист. × ${moneyText(a.cover.paper.price_per_sheet)}`, a.cover.paper.cost],
            [`Печать ${a.cover.print.type}`, `${a.cover.print.description} · ${moneyText(a.cover.print.price_per_sheet)}/лист`, a.cover.print.cost],
            ...(coverLam ? [[coverLam.name, coverLam.description, coverLam.cost]] : [])] },
          { title: 'Блок', rows: [
            ['Бумага', `${formatInt(a.block.paper.sheets)} лист. × ${moneyText(a.block.paper.price_per_sheet)}`, a.block.paper.cost],
            [`Печать ${a.block.print.type}`, `${a.block.print.description} · ${moneyText(a.block.print.price_per_sheet)}/лист`, a.block.print.cost]] },
          { title: 'Сборка и обработка', rows: [[a.binding.name, a.binding.description, a.binding.cost], ...(a.post_processing || []).map(x => [x.name, x.description, x.cost])] },
          { title: 'Доп. услуги', rows: (a.logistics || []).map(x => [x.name, x.description, x.cost]) }],
        costTotal: ['Итого себестоимость', `${formatInt(result.sheets.total)} лист. SRA3`, a.cost.total],
        sales: [['База наценки', 'вся производственная себестоимость блокнота', p.markup_base], ['Цена до округления', '', p.raw_selling_price],
          ...(Number(a.cost.logistics || 0) > 0 ? [['Доп. услуги', 'по себестоимости, без наценки', a.cost.logistics]] : []),
          ['Округление', '', p.rounding], [`Налог ${p.tax_rate_percentage}%`, '', p.tax]],
        salesTotal: ['Цена реализации', '', p.selling_price],
        markup: { label: 'Основная наценка', value: p.applied_markup_percentage, def: p.default_markup_percentage, max: 200 },
      };
    }
    renderCalcResult(CALCULATORS.notepad, result, model);
  }

  function notepadCopyContext(result) {
    const s=result.selection||{}; const postpress=(s.post_processing||[]).join(', '); return {additional_services:extraServicesPriced(result),additional_services_plain:extraServicesPlain(result),title:'Блокнот',format:result.format.label,quantity:`${formatInt(result.quantity)} шт.`,pages:formatInt(result.pages),cover:`${s.cover_paper}, ${printTypeLabel(s.cover_print)}`,cover_lamination:s.cover_lamination?`Ламинация обложки: ${s.cover_lamination}`:'',block:`${s.block_paper}, ${printTypeLabel(s.block_print)}`,binding:s.binding||'',binding_side:notepadOrientationLabel(s.orientation),postpress,postpress_plain:postpress,services:postpress,services_plain:postpress,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }


  async function openBrochureCalculator() {
    showView('brochure');
    if (!state.brochureMeta) await loadBrochureMeta();
  }

  async function loadBrochureMeta() {
    setQuoteStatus('brochure', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=brochure' });
      state.brochureMeta = data.meta;
      renderBrochureMeta(data.meta);
      window.setTimeout(() => scheduleBrochureRecalc(), 0);
    } catch (e) {
      setQuoteStatus('brochure', 'error', `Не удалось загрузить настройки: ${e.message}`);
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
    // Все обязательные поля начинают пустыми: значения выбирает пользователь.
    brochureSelect('#brochureFormat', meta.formats || [], '', EMPTY_CHOICE);
    brochureSelect('#brochureBindingSide', meta.binding_sides || [], '', EMPTY_CHOICE);
    brochureSelect('#brochureBinding', meta.bindings || [], '', EMPTY_CHOICE);

    const order = ['4+0','4+4','1+0','1+1'];
    const prints = [...(meta.print_types || [])].sort((a,b) => {
      const ai=order.indexOf(a), bi=order.indexOf(b); return (ai<0?999:ai)-(bi<0?999:bi);
    });
    brochureSelect('#brochureBlockPrint', prints.map(t => ({id:t,label:printTypeLabel(t)})), '', EMPTY_CHOICE);
    brochureSelect('#brochureCoverPrint', prints.map(t => ({id:t,label:printTypeLabel(t)})), '', EMPTY_CHOICE);
    brochureSelect('#brochureBlockLamination', meta.laminations || [], '', 'Без ламинации');
    brochureSelect('#brochureCoverLamination', meta.laminations || [], '', 'Без ламинации');

    $('#brochureQuantity').value = '';
    $('#brochureTotalPages').value = '';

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
    brochureSelect('#brochureBlockPaper', allowed, allowed.includes(currentBlock) ? currentBlock : '', EMPTY_CHOICE);
    brochureSelect('#brochureCoverPaper', allowed, allowed.includes(currentCover) ? currentCover : '', EMPTY_CHOICE);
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
    const cover=!!$('#brochureHasCover')?.checked;
    // Скоба: тетрадный разворот = 4 полосы. Пружина и без скрепления: лист = 2 полосы (8 листов = 16 полос).
    const step=staple?4:2, min=staple?(cover?8:4):(cover?6:2);
    input.step=String(step);
    input.min=String(min);
    if (input.value!=='') {
      const next=snapToMultiple(input.value,step,min,Number(input.max)||Infinity);
      if (String(next)!==input.value) input.value=String(next);
    }
    if (hint) hint.textContent=staple
      ? 'Для скобы общее количество полос должно быть кратно 4. Если включена отдельная обложка и подложка, её 4 полосы входят в общее количество.'
      : 'Количество полос кратно 2: один лист — две полосы (8 листов = 16 полос). При отдельной обложке 4 полосы относятся к обложке, остальные — к блоку.';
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

  function brochureMissing(p) {
    return !p.format || !p.quantity || !p.total_pages || !p.binding_side || !p.binding || !p.block_paper || !p.block_print
      || (p.has_cover && (!p.cover_paper || !p.cover_print))
      || (p.format === 'Кастомный' && (!p.width || !p.height));
  }

  function scheduleBrochureRecalc() { scheduleCalculation(CALCULATORS.brochure); }

  async function calculateBrochure(showErrors = true) { return runCalculation(CALCULATORS.brochure, showErrors); }

  function brochureSideLabel(v){return v==='short'?'По короткой стороне':'По длинной стороне';}

  function renderBrochureResult(result) {
    const s = result.selection || {}, services = s.post_processing || [], log = s.logistics || [];
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      notes: ['Без распределения логистики на единицу',
        result.page_adjusted ? `Введено ${formatInt(result.requested_total_pages)} стр.; по технологии рассчитано ${formatInt(result.calculation_total_pages)} стр.${result.cover_page_count ? ` (блок ${formatInt(result.calculation_block_pages)} + обложка ${formatInt(result.cover_page_count)})` : ''}` : ''],
      params: [['Формат', result.format.label], ['Тираж', `${formatInt(result.quantity)} шт.`],
        ['Всего полос', `${formatInt(result.requested_total_pages)}${result.cover_page_count ? ` (блок ${formatInt(result.calculation_block_pages)} + обложка ${formatInt(result.cover_page_count)})` : ''}`],
        ['Скрепление', s.binding || 'Без скрепления'], ['Сторона', brochureSideLabel(s.binding_side)],
        ['Блок', `${s.block_paper}, ${printTypeLabel(s.block_print)}`], ['Ламинация блока', s.block_lamination || ''],
        ['Обложка', s.has_cover ? `${s.cover_paper}, ${printTypeLabel(s.cover_print)}` : 'Без отдельной обложки'], ['Ламинация обложки', s.cover_lamination || ''],
        ['Доп. услуги', services.map(x => `${x.name}${Number(x.count) > 1 ? ` × ${formatInt(x.count)}` : ''}`).join(', ')],
        ['Сборка', result.assembly_enabled ? 'Включена' : ''], ['Дополнительно', log.join(', ')],
        ['SRA3', `${formatInt(result.sheets.total)} лист.`], ['Срок производства', result.production_time?.label || 'уточняйте']],
      copy: brochureCopyContext,
    };
    if (result.admin) {
      const a = result.admin, p = a.pricing, blockLam = a.block?.lamination, coverLam = a.cover?.lamination;
      const coverSeparate = a.cover.enabled && !a.cover.combined_with_block;
      model.admin = {
        kpis: [['Себестоимость', a.cost.total, unitCostText(a.cost.total, result.quantity)], ['Наценка', p.markup_total, `${p.applied_markup_percentage}%`],
          ['Чистая прибыль', p.profit, `налог ${p.tax_rate_percentage}%: ${moneyText(p.tax)}`]],
        costs: [
          { title: 'Блок', rows: [
            ['Бумага', `${formatInt(a.block.paper.sheets)} лист. × ${moneyText(a.block.paper.price_per_sheet)}`, a.block.paper.cost],
            [`Печать ${a.block.print.type}`, `${a.block.print.description} · ${moneyText(a.block.print.price_per_sheet)}/лист`, a.block.print.cost],
            ...(blockLam ? [[blockLam.name, blockLam.description, blockLam.cost]] : [])] },
          { title: 'Обложка / подложка', rows: [
            ...(coverSeparate ? [['Бумага', `${formatInt(a.cover.paper.sheets)} лист. × ${moneyText(a.cover.paper.price_per_sheet)}`, a.cover.paper.cost],
              [`Печать ${a.cover.print.type}`, `${a.cover.print.description} · ${moneyText(a.cover.print.price_per_sheet)}/лист`, a.cover.print.cost]] : []),
            ...(a.cover.enabled && a.cover.combined_with_block ? [['Бумага и печать', 'объединены с блоком', 0]] : []),
            ...(coverLam ? [[coverLam.name, coverLam.description, coverLam.cost]] : [])] },
          { title: 'Скрепление и сборка', rows: [
            ...(a.binding ? [[a.binding.name, a.binding.description, a.binding.cost]] : []),
            ...(a.assembly.enabled ? [[`Сборка +${a.assembly.rate_percentage}%`, `база ${moneyText(a.assembly.base)}`, a.assembly.cost]] : [])] },
          { title: 'Доп. услуги и логистика', rows: [...(a.post_processing || []).map(x => [x.name, x.description, x.cost]), ...(a.logistics || []).map(x => [x.name, x.description, x.cost])] }],
        costTotal: ['Итого себестоимость', `${formatInt(result.sheets.total)} лист. SRA3`, a.cost.total],
        sales: [['База наценки', 'вся производственная себестоимость, включая сборку; без логистики', p.markup_base], ['Цена до округления', '', p.raw_selling_price],
          ['Округление', '', p.rounding], [`Налог ${p.tax_rate_percentage}%`, '', p.tax]],
        salesTotal: ['Цена реализации', '', p.selling_price],
        markup: { label: 'Основная наценка', value: p.applied_markup_percentage, def: p.default_markup_percentage, max: 200 },
      };
    }
    renderCalcResult(CALCULATORS.brochure, result, model);
  }

  function brochureCopyContext(result){
    const s=result.selection||{}; const postpress=(s.post_processing||[]).map(x=>x.name).join(', '); const additionalServices=(s.logistics||[]).join(', '); return {title:'Брошюра',format:result.format.label,quantity:`${formatInt(result.quantity)} шт.`,spread_size:`${result.layout.spread.width}×${result.layout.spread.height} мм`,total_pages:formatInt(result.requested_total_pages),block_pages:formatInt(result.calculation_block_pages),cover_pages:result.cover_page_count?formatInt(result.cover_page_count):'',block:`${s.block_paper}, ${printTypeLabel(s.block_print)}`,block_lamination:s.block_lamination?`Ламинация блока: ${s.block_lamination}`:'',binding:s.binding||'без скрепления',binding_side:brochureSideLabel(s.binding_side),cover:s.has_cover?`Обложка/подложка: ${s.cover_paper}, ${printTypeLabel(s.cover_print)}`:'Обложка/подложка: без отдельной обложки и подложки',cover_lamination:s.cover_lamination?`Ламинация обложки: ${s.cover_lamination}`:'',postpress,postpress_plain:postpress,services:postpress,services_plain:postpress,assembly:result.assembly_enabled?'Сборка: включена':'',additional_services:additionalServices,additional_services_plain:additionalServices,logistics:additionalServices,logistics_plain:additionalServices,lead_time:result.production_time?.label||'уточняйте',total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_piece)} ₽`};
  }

  async function openCalendarCalculator() {
    showView('calendar');
    if (!state.calendarMeta) await loadCalendarMeta();
  }

  async function loadCalendarMeta() {
    setQuoteStatus('calendar', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=calendar' });
      state.calendarMeta = data.meta;
      renderCalendarMeta(data.meta);
      window.setTimeout(() => scheduleCalendarRecalc(), 0);
    } catch (e) {
      setQuoteStatus('calendar', 'error', `Не удалось загрузить настройки: ${e.message}`);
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
    // Все обязательные поля начинают пустыми: значения выбирает пользователь.
    fillCalendarSelect('#calendarProductType', meta.product_types || [], '', EMPTY_CHOICE);
    $('#calendarQuantity').value = '';

    const papers = meta.papers || [];
    const printOrder = ['4+0','4+4','1+0','1+1'];
    const prints = [...(meta.print_types || [])].sort((a,b) => {
      const ai = printOrder.indexOf(a), bi = printOrder.indexOf(b);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
    const laminations = meta.laminations || [];

    [
      '#calendarQuarterlyHeaderPaper','#calendarMini3HeaderPaper','#calendarMini3BackingPaper',
      '#calendarFlipBlockPaper','#calendarFlipCoverPaper'
    ].forEach(sel => fillCalendarSelect(sel, papers, '', EMPTY_CHOICE));
    ['#calendarQuarterlyHeaderPrint','#calendarMini3HeaderPrint','#calendarMini3BackingPrint'].forEach(sel => fillCalendarSelect(sel, prints.map(t => ({id:t,label:printTypeLabel(t)})), '', EMPTY_CHOICE));
    ['#calendarQuarterlyHeaderLamination','#calendarMini3HeaderLamination','#calendarMini3BackingLamination','#calendarFlipCoverLamination'].forEach(sel => fillCalendarSelect(sel, laminations, '', 'Без ламинации'));

    const qSpec = meta.specs?.quarterly || {};
    const qBlockPapers = qSpec.individual_blocks?.allowed_papers || [];
    fillCalendarSelect('#calendarQuarterlyBlockPaper', qBlockPapers, '', EMPTY_CHOICE);
    const panelRoot = $('#calendarQuarterlyPanels');
    const adFields = qSpec.ad_fields || [];
    const blank = qSpec.blank_backing || { width:155, height:297 };
    panelRoot.innerHTML = [0,1,2].map(i => {
      const ad = adFields[i] || { name:`Рекламное поле ${i+1}`, width:i===2?200:210, height:297 };
      return `<div class="calendar-inner-panel calendar-panel" data-calendar-panel="${i}">
        <div class="calendar-panel-head"><strong>${escapeHtml(ad.name || `Рекламное поле ${i+1}`)}</strong><span id="calendarPanelSize${i}" class="calendar-size">${formatInt(ad.width)}×${formatInt(ad.height)} мм</span></div>
        <div class="form-grid two">
          <label>Тип
            <select class="calendar-panel-mode" data-panel="${i}">${emptyOption()}<option value="ad">Рекламное поле</option><option value="blank">Пустая подложка</option></select>
          </label>
          <label>Бумага<select class="calendar-panel-paper" data-panel="${i}">${emptyOption()}${papers.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('')}</select></label>
        </div>
        <div class="form-grid two calendar-panel-print" data-panel="${i}">
          <label>Печать<select class="calendar-panel-print-type" data-panel="${i}">${emptyOption()}${prints.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(printTypeLabel(t))}</option>`).join('')}</select></label>
          <label>Ламинация<select class="calendar-panel-lamination" data-panel="${i}"><option value="">Без ламинации</option>${laminations.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join('')}</select></label>
        </div>
        <div class="hint">С рекламой: ${formatInt(ad.width)}×${formatInt(ad.height)} мм. Без рекламы: ${formatInt(blank.width)}×${formatInt(blank.height)} мм, только бумага.</div>
      </div>`;
    }).join('');

    $$('.calendar-panel-mode').forEach(el => { el.value = ''; });
    const qStep = qSpec.standard_blocks?.purchase_step || 50;
    $('#calendarQuarterlyStockHint').textContent = `1 комплект = ${qSpec.standard_blocks?.blocks_per_set || 3} блока. Закупка готовых комплектов кратно ${qStep}.`;

    const mSpec = meta.specs?.mini3 || {};
    const mBlockPapers = mSpec.individual_blocks?.allowed_papers || [];
    fillCalendarSelect('#calendarMini3BlockPaper', mBlockPapers, '', EMPTY_CHOICE);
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
    const type = $('#calendarProductType')?.value || '';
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
    const type = $('#calendarQuarterlyBlockType')?.value;
    $('#calendarQuarterlyStandardBlock')?.classList.toggle('hidden', type !== 'standard');
    $('#calendarQuarterlyIndividualBlock')?.classList.toggle('hidden', type !== 'individual');
    scheduleCalendarRecalc();
  }

  function updateCalendarMini3Backing() {
    const isAd = $('#calendarMini3BackingMode')?.value === 'ad';
    $('#calendarMini3BackingPrintSettings')?.classList.toggle('hidden', !isAd);
    const spec = state.calendarMeta?.specs?.mini3?.backing || {};
    const d = isAd ? (spec.ad || {width:297,height:265}) : (spec.blank || {width:297,height:210});
    if ($('#calendarMini3BackingHint')) $('#calendarMini3BackingHint').textContent = !$('#calendarMini3BackingMode')?.value ? '' : isAd ? `Рекламная подложка ${d.width}×${d.height} мм.` : `Пустая подложка ${d.width}×${d.height} мм — считается только бумага.`;
    scheduleCalendarRecalc();
  }

  function updateCalendarMini3Block() {
    const type = $('#calendarMini3BlockType')?.value;
    $('#calendarMini3StandardBlock')?.classList.toggle('hidden', type !== 'standard');
    $('#calendarMini3IndividualBlock')?.classList.toggle('hidden', type !== 'individual');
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

  function calendarMissing(p) {
    if (!p.product_type || !p.quantity) return true;
    const blockMissing = () => p.block_type === 'standard' ? !p.block_pricing_mode : (p.block_type === 'individual' ? !p.block_paper : true);
    if (p.product_type === 'mini-quarterly-3-blocks') {
      return !p.header_paper || !p.header_print || !p.hanger_type
        || (p.panels || []).some(x => !x.mode || !x.paper || (x.mode === 'ad' && !x.print))
        || blockMissing() || (p.block_type === 'individual' && !p.block_background);
    }
    if (p.product_type === 'mini-3-in-1') {
      return !p.header_paper || !p.header_print || !p.backing_mode || !p.backing_paper || (p.backing_mode === 'ad' && !p.backing_print)
        || blockMissing();
    }
    return !p.block_paper || (p.has_cover && !p.cover_paper);
  }

  function scheduleCalendarRecalc() { scheduleCalculation(CALCULATORS.calendar); }

  async function calculateCalendar(showErrors = true) { return runCalculation(CALCULATORS.calendar, showErrors); }

  // Состав календаря для блока «Параметры заказа» — по виду изделия.
  function calendarParams(result) {
    const s = result.selection || {}, extra = (s.logistics || []).join(', ');
    const lam = x => x ? `, ${x}` : '';
    if (result.product_type === 'flip-a3-rigel') {
      return [['Блок', `12 листов А3, ${s.block_paper}, ${printTypeLabel(s.print_type || '4+0')}`],
        ['Обложка', s.has_cover ? `${s.cover_paper}, ${printTypeLabel('4+0')}${lam(s.cover_lamination)}` : 'Без обложки'],
        ['Комплектующие', 'Пружина А3 + ригель'], ['Дополнительно', extra]];
    }
    const h = s.header || {}, blocks = s.blocks || {};
    if (result.product_type === 'mini-3-in-1') {
      const b = s.backing || {};
      return [['Шапка', `${h.paper}, ${printTypeLabel(h.print)}${lam(h.lamination)}`],
        ['Подложка', b.mode === 'ad' ? `Рекламная ${b.width}×${b.height} мм, ${b.paper}, ${printTypeLabel(b.print)}` : `Пустая ${b.width}×${b.height} мм, ${b.paper}`],
        ['Блок', blocks.type === 'standard' ? 'Готовый, 12 страниц' : `Индивидуальный, ${blocks.paper}, 12 страниц`],
        ['Комплектующие', `1 пружина · 1 люверс${s.cursor_enabled ? ' · 1 курсор' : ''}`], ['Дополнительно', extra]];
    }
    return [['Шапка', `${h.paper}, ${printTypeLabel(h.print)}${lam(h.lamination)}`],
      ...(s.panels || []).map((p, i) => [`Подложка ${i + 1}`, p.mode === 'ad' ? `Рекламная ${p.width}×${p.height} мм, ${p.paper}, ${printTypeLabel(p.print)}${lam(p.lamination)}` : `Пустая ${p.width}×${p.height} мм, ${p.paper}`]),
      ['Календарные блоки', blocks.type === 'standard' ? 'Готовый комплект из 3 блоков' : `Индивидуальные, ${blocks.paper}, ${blocks.background === 'filled' ? 'фон с заливкой' : 'белый фон'}`],
      ['Комплектующие', `1 курсор · 3 пружины · ${s.hanger_label || 'без подвеса'}`], ['Дополнительно', extra]];
  }

  function renderCalendarResult(result) {
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      notes: ['Без распределения логистики на единицу'],
      params: [['Изделие', result.title], ['Тираж', `${formatInt(result.quantity)} шт.`], ...calendarParams(result),
        ['Сборка', result.selection?.assembly_enabled ? 'Включена' : 'Не включена'], ['Срок производства', result.production_time?.label || 'уточняйте'],
        ['Редакция прайса', `№ ${result.config_version}`]],
      copy: calendarCopyContext,
    };
    if (result.admin) {
      const a = result.admin, p = a.pricing;
      // Строки расчёта сгруппированы по категориям, как их отдаёт сервер.
      // Наценки и сборка в себестоимость не входят — их расшифровка идёт отдельно, после продажи.
      const groups = new Map(), markups = [];
      for (const x of a.breakdown || []) {
        if (/^Наценка/iu.test(String(x.category || ''))) { markups.push([x.name, x.description, x.amount]); continue; }
        if (!groups.has(x.category)) groups.set(x.category, []);
        groups.get(x.category).push([x.name, x.description, x.amount]);
      }
      model.admin = {
        kpis: [['Себестоимость', a.cost.total, unitCostText(a.cost.total, result.quantity)], ['Наценка', p.markup_total, `${p.applied_markup_percentage}% на печатную часть`],
          ['Чистая прибыль', p.profit, `налог ${p.tax_rate_percentage}%: ${moneyText(p.tax)}`]],
        costs: [...groups].map(([title, rows]) => ({ title, rows })),
        costTotal: ['Итого себестоимость', 'без торговых наценок и сборки', a.cost.total],
        sales: [['Печатная часть — база наценки', 'бумага + печать + ламинация', p.markup_base],
          ...(p.standard_blocks_markup > 0 ? [['Наценка готовых блоков', '', p.standard_blocks_markup]] : []),
          ...(p.components_markup > 0 ? [['Наценка комплектующих', '', p.components_markup]] : []),
          ...(p.assembly_charge > 0 ? [[`Сборка ${p.assembly_markup_percentage}%`, `база ${moneyText(p.assembly_base)}`, p.assembly_charge]] : []),
          ['Цена до округления', '', p.raw_selling_price], ['Округление', '', p.rounding], [`Налог ${p.tax_rate_percentage}%`, '', p.tax]],
        salesTotal: ['Цена реализации', '', p.selling_price],
        extra: markups.length ? [{ title: 'Расшифровка наценок и сборки', html: calcTableHtml(['Статья', 'Пояснение', 'Сумма'], [{ rows: markups }]) }] : [],
        markup: { label: 'Основная наценка печатной части', value: p.applied_markup_percentage, def: p.default_markup_percentage, max: 200 },
      };
    }
    renderCalcResult(CALCULATORS.calendar, result, model);
  }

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


  async function openFilmCalculator() {
    showView('film');
    if (!state.filmMeta) await loadFilmMeta(false);
  }

  async function loadFilmMeta(preserve = false) {
    const previous = preserve && state.filmMeta ? collectFilmParams() : null;
    if (!preserve) setQuoteStatus('film', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=film' });
      state.filmMeta = data.meta;
      renderFilmMeta(data.meta, previous);
      window.setTimeout(() => scheduleFilmRecalc(), 0);
      if (state.filmHasCalculated && preserve) await calculateFilm(false);
    } catch (e) {
      setQuoteStatus('film', 'error', `Не удалось загрузить настройки: ${e.message}`);
    }
  }

  // Поставщик выбирается только у админа; пустое значение — автоподбор.
  function filmCurrentSupplier() {
    return state.admin ? ($('#filmSupplier')?.value || '') : '';
  }

  // Материалы показываем все; подсказки о поставщике — только админу.
  function filmMaterialRows() {
    const rows = state.filmMeta?.materials || [];
    if (!state.admin) return rows;
    const names = Object.fromEntries((state.filmMeta?.suppliers || []).map(x => [x.id, x.label]));
    const sid = filmCurrentSupplier();
    return rows.map(row => {
      const ids = Object.keys(row.by_supplier || {});
      let hint = '';
      if (sid && !ids.includes(sid)) hint = ` · нет у ${names[sid] || sid}`;
      else if (!sid && ids.length === 1) hint = ` · только ${names[ids[0]] || ids[0]}`;
      return hint ? { ...row, label: row.label + hint } : row;
    });
  }

  function filmCurrentMaterial() {
    const id = $('#filmMaterial')?.value || '';
    return (state.filmMeta?.materials || []).find(x => x.id === id) || null;
  }

  function filmContextRows(kind) {
    const material = filmCurrentMaterial();
    if (!material) return [];
    const sid = filmCurrentSupplier();
    if (sid && material.by_supplier?.[sid]) return material.by_supplier[sid][kind] || [];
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
    renderExtraServices('film', meta, () => scheduleFilmRecalc());
    if (previous?.logistics) setExtraServices('film', previous.logistics);
    const d = meta.defaults || {}, limits = meta.limits || {};
    if (state.admin) fillFilmSelect('#filmSupplier', meta.suppliers || [], previous?.supplier_id || '', 'Авто (по приоритету)');
    else $('#filmSupplier').innerHTML = '';
    $('#filmUrgent').checked = previous?.supplier_mode === 'urgent';
    $('#filmWidth').min = limits.min_width_mm ?? 1; $('#filmWidth').max = limits.max_width_mm ?? 100000;
    $('#filmHeight').min = limits.min_height_mm ?? 1; $('#filmHeight').max = limits.max_height_mm ?? 100000;
    $('#filmQuantity').max = limits.max_quantity ?? 10000;
    $('#filmWidth').value = String(previous?.width_mm ?? d.width_mm ?? 1000);
    $('#filmHeight').value = String(previous?.height_mm ?? d.height_mm ?? 1000);
    $('#filmQuantity').value = String(previous?.quantity ?? d.quantity ?? 1);
    populateFilmMaterials(previous?.material_id || '');
    populateFilmQualities(previous?.quality_id || '');
    populateFilmLaminations(previous?.services?.laminaciya_id || '');
    $('#filmRezka').checked = !!previous?.services?.rezka_pryamaya;
    $('#filmLakFolga').checked = !!previous?.services?.lak_folga;
    const ops = new Set((meta.operations || []).map(x => x.id));
    $('#filmRezkaRow')?.classList.toggle('hidden', !ops.has('rezka_pryamaya'));
    updateFilmLakVisibility();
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
      supplier_mode: filmCurrentSupplier() ? 'manual' : ($('#filmUrgent')?.checked ? 'urgent' : 'auto_cheapest'),
      supplier_id: filmCurrentSupplier(),
      material_id: $('#filmMaterial')?.value || '',
      quality_id: $('#filmQuality')?.value || '',
      width_mm: Number($('#filmWidth')?.value || 0),
      height_mm: Number($('#filmHeight')?.value || 0),
      quantity: Number($('#filmQuantity')?.value || 0),
      services,
    };
    params.logistics = selectedExtraServices('film');
    if (state.admin && state.filmMarkupOverride !== null) params.main_markup_percentage = state.filmMarkupOverride;
    return params;
  }

  function scheduleFilmRecalc() { scheduleCalculation(CALCULATORS.film); }

  async function calculateFilm(showErrors = true) { return runCalculation(CALCULATORS.film, showErrors); }


  function filmPostAdminRows(items) {
    return (items || []).map(item => {
      let description = '';
      if (item.id === 'laminaciya') description = `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²`;
      else if (item.id === 'rezka_pryamaya') description = `${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`;
      else if (item.id === 'lak_folga') description = `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²`;
      else description = item.details || '';
      return [item.group_label || item.label || item.id, description, item.cost];
    });
  }

  function renderFilmResult(result) {
    renderCalcResult(CALCULATORS.film, result, wideModel(result, state.filmMeta, filmCopyContext, filmPostAdminRows));
  }

  function filmCopyContext(result){return commonWideCopyContext('Печать на плёнке',result);}


  async function openBannerCalculator() {
    showView('banner');
    if (!state.bannerMeta) await loadBannerMeta(false);
  }

  async function loadBannerMeta(preserve = false) {
    const previous = preserve && state.bannerMeta ? collectBannerParams() : null;
    if (!preserve) setQuoteStatus('banner', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=banner' });
      state.bannerMeta = data.meta;
      renderBannerMeta(data.meta, previous);
      window.setTimeout(() => scheduleBannerRecalc(), 0);
      if (state.bannerHasCalculated && preserve) await calculateBanner(false);
    } catch (e) { setQuoteStatus('banner', 'error', `Не удалось загрузить настройки: ${e.message}`); }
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
    renderExtraServices('banner', meta, () => scheduleBannerRecalc());
    if (previous?.logistics) setExtraServices('banner', previous.logistics);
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
    params.logistics = selectedExtraServices('banner');
    if (state.admin && state.bannerMarkupOverride !== null) params.main_markup_percentage = state.bannerMarkupOverride;
    return params;
  }
  function scheduleBannerRecalc() { scheduleCalculation(CALCULATORS.banner); }
  async function calculateBanner(showErrors = true) { return runCalculation(CALCULATORS.banner, showErrors); }
  function bannerPostAdminRows(items) {
    return (items||[]).map(item=>{
      let description='';
      if(item.id==='rezka_pryamaya'||item.id==='prokleyka'||item.id==='skleyka_image') description=`${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`;
      else if(item.id==='luvers') description=`${formatInt(item.count)} шт. × ${formatMoney(item.price_per_item)} ₽${item.details ? ' · '+item.details : ''}`;
      else description=item.details||'';
      return [item.group_label||item.label||item.id, description, item.cost];
    });
  }
  function renderBannerResult(result) {
    renderCalcResult(CALCULATORS.banner, result, wideModel(result, state.bannerMeta, bannerCopyContext, bannerPostAdminRows));
  }
  function bannerCopyContext(result){return commonWideCopyContext('Баннеры',result);}


  async function openOtherCalculator() {
    showView('other');
    if (!state.otherMeta) await loadOtherMeta(false);
  }

  async function loadOtherMeta(preserve = false) {
    const previous = preserve && state.otherMeta ? collectOtherParams() : null;
    if (!preserve) setQuoteStatus('other', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=other' });
      state.otherMeta = data.meta;
      renderOtherMeta(data.meta, previous);
      window.setTimeout(() => scheduleOtherRecalc(), 0);
      if (state.otherHasCalculated && preserve) await calculateOther(false);
    } catch (e) {
      setQuoteStatus('other', 'error', `Не удалось загрузить настройки: ${e.message}`);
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
    renderExtraServices('other', meta, () => scheduleOtherRecalc());
    if (previous?.logistics) setExtraServices('other', previous.logistics);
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
    params.logistics = selectedExtraServices('other');
    if (state.admin && state.otherMarkupOverride !== null) params.main_markup_percentage = state.otherMarkupOverride;
    return params;
  }

  function scheduleOtherRecalc() { scheduleCalculation(CALCULATORS.other); }

  async function calculateOther(showErrors = true) { return runCalculation(CALCULATORS.other, showErrors); }


  function otherPostAdminRows(items) {
    return (items || []).map(item => {
      const description = item.id === 'rezka_pryamaya'
        ? `${formatMoney(item.meters)} м/п × ${formatMoney(item.price_per_meter)} ₽`
        : (item.details || '');
      return [item.group_label || item.label || item.id, description, item.cost];
    });
  }

  function renderOtherResult(result) {
    renderCalcResult(CALCULATORS.other, result, wideModel(result, state.otherMeta, otherCopyContext, otherPostAdminRows));
  }

  function otherCopyContext(result){return commonWideCopyContext('Прочее',result);}



  async function openStickerCalculator() {
    showView('stickers');
    if (!state.stickerMeta) await loadStickerMeta(false);
  }

  async function loadStickerMeta(preserve = false) {
    const previous = preserve && state.stickerMeta ? collectStickerParams() : null;
    if (!preserve) setQuoteStatus('stickers', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=stickers' });
      state.stickerMeta = data.meta;
      renderStickerMeta(data.meta, previous);
      window.setTimeout(() => scheduleStickerRecalc(), 0);
      if (state.stickerHasCalculated && preserve) await calculateStickers(false);
    } catch (e) {
      setQuoteStatus('stickers', 'error', `Не удалось загрузить настройки: ${e.message}`);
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
    renderExtraServices('stickers', meta, () => scheduleStickerRecalc());
    if (previous?.logistics) setExtraServices('stickers', previous.logistics);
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
      <h3 class="calc-subhead">Раскладка</h3>
      <dl class="calc-facts">
        <div><dt>Оплачиваемая площадь</dt><dd>${formatMoney(l.area_m2)} м²</dd></div>
        <div><dt>Полотно</dt><dd>${formatInt(l.roll_width_mm)} × ${formatInt(l.feed_length_mm)} мм</dd></div>
        <div><dt>Раскладка</dt><dd>${formatInt(l.columns)} × ${formatInt(l.rows)}</dd></div>
        <div><dt>Стикеров</dt><dd>${formatInt(l.count)} шт.</dd></div>
      </dl>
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
      logistics: selectedExtraServices('stickers'),
    };
    if (state.admin && state.stickerMarkupOverride !== null) params.main_markup_percentage = state.stickerMarkupOverride;
    return params;
  }

  function scheduleStickerRecalc() { scheduleCalculation(CALCULATORS.stickers); }

  async function calculateStickers(showErrors = true) { return runCalculation(CALCULATORS.stickers, showErrors); }

  function stickerExtrasText(items) {
    return (items || []).length ? items.map(x => x.label || x.id).join(', ') : 'Без дополнительных условий';
  }

  function renderStickerResult(result) {
    const s = result.selection || {}, l = result.layout || {};
    const size = v => formatMoney(v).replace(',00', '');
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_sticker)} ₽ / стикер`,
      notes: ['По фактической раскладке'],
      params: [['Материал', s.material], ['Качество', s.quality], ['Площадь', `${formatMoney(s.area_m2)} м²`],
        ['Размер стикера', `${size(s.sticker_width_mm)} × ${size(s.sticker_height_mm)} мм`],
        ['Раскладка', `${formatInt(l.columns)} × ${formatInt(l.rows)} · ${formatInt(s.count)} шт.`],
        ['Требуется', s.requested_quantity ? `${formatInt(s.requested_quantity)} шт.` : ''],
        ['Дополнительно', stickerExtrasText(s.extras)], ['Доп. услуги', extraServicesPriced(result)], ['Срок', daysText(result.lead_time_days)]],
      copy: stickerCopyContext,
    };
    if (result.admin) {
      const a = result.admin || {}, costs = a.costs || {}, q = a.quality || {}, supplier = a.supplier || {}, meta = state.stickerMeta;
      model.notes.push(supplier.name ? `Поставщик: ${supplier.name} · срок ${daysText(supplier.lead_time_days)}` : '');
      const extraCost = Number(costs.extra_services_cost || 0), totalCost = Number(costs.supplier_cost || 0) + extraCost;
      model.admin = {
        kpis: [['Себестоимость', totalCost, unitCostText(totalCost, s.count, 'стикер')], ['Наценка', costs.markup_amount, percentText(costs.markup_percent)],
          ['Чистая прибыль', costs.profit, `налог ${percentText(Number(costs.tax_rate || 0) * 100)}`]],
        costs: [{ rows: [['Печать', `${formatMoney(s.area_m2)} м² × ${formatMoney(q.price_m2)} ₽/м²`, costs.print_cost],
          ...(a.extras || []).map(item => [item.label || item.id, `${formatMoney(item.area_m2)} м² × ${formatMoney(item.price_m2)} ₽/м²${item.details ? ` · ${item.details}` : ''}`, item.cost])] }, { title: 'Доп. услуги', rows: (a.logistics || []).map(x => [x.name, x.description, x.cost]) }],
        costTotal: ['Итого себестоимость', `полотно ${formatInt(l.roll_width_mm)} мм · подача ${formatInt(l.feed_length_mm)} мм`, totalCost],
        sales: [['Цена до округления', extraCost > 0 ? 'с доп. услугами по себестоимости' : '', costs.manager_price_raw], ['Налог', '', costs.tax]],
        salesTotal: ['Цена реализации', '', costs.manager_price],
        extra: [{ title: 'Раскладка', html: `<dl class="calc-facts">
          <div><dt>Полотно</dt><dd>${formatInt(l.roll_width_mm)} × ${formatInt(l.feed_length_mm)} мм</dd></div>
          <div><dt>Ячейка</dt><dd>${size(l.cell_width_mm)} × ${size(l.cell_height_mm)} мм</dd></div>
          <div><dt>Ряды</dt><dd>${formatInt(l.columns)} × ${formatInt(l.rows)}</dd></div>
          <div><dt>Итого</dt><dd>${formatInt(l.count)} шт.</dd></div></dl>` }],
        markup: { label: 'Наценка', value: costs.markup_percent, def: costs.default_markup_percent, min: meta?.markup_slider?.min ?? 0, max: meta?.markup_slider?.max ?? 150, limitMax: meta?.markup_slider?.max ?? 150, step: meta?.markup_slider?.step ?? 1 },
      };
    }
    renderCalcResult(CALCULATORS.stickers, result, model);
  }

  function stickerCopyContext(result){const s=result.selection||{},l=result.layout||{};return {title:'Печать стикеров',material:s.material||'',quality:s.quality||'',sticker_size:`${s.sticker_width_mm}×${s.sticker_height_mm} мм`,area:`${s.area_m2} м²`,requested_quantity:s.requested_quantity?`Нужно: ${s.requested_quantity} шт.`:'',layout_count:`${s.count} шт. (${l.columns} × ${l.rows})`,extras:(s.extras||[]).length?(s.extras||[]).map(x=>x.label||x.id).join(', '):'без дополнительных условий',additional_services:extraServicesPriced(result),additional_services_plain:extraServicesPlain(result),lead_time:`${result.lead_time_days} дн.`,total:`${formatMoney(result.selling_price)} ₽`,unit_price:`${formatMoney(result.price_per_sticker)} ₽`};}

  // ───────── Комментарий для истории и сравнение тиражей (цифровая печать) ─────────
  // Цены сравнения считает сервер (calculator.compare): здесь только ввод тиражей и показ.
  // Варианты — альтернативы одного изделия, их стоимости не суммируются.
  const DIGITAL_DOMS = ['sheet', 'notepad', 'brochure', 'calendar'];
  const COMMENT_MAX = 1000;
  const COMPARE_MIN = 2, COMPARE_MAX = 5, COMPARE_QTY_MAX = 1000000;
  const compareState = {};
  const sleep = ms => new Promise(resolve => window.setTimeout(resolve, ms));

  // ── Комментарий ──
  function commentValue(dom) { return ($(`#${dom}Comment`)?.value || '').trim(); }

  function syncCommentUi(dom) {
    const field = $(`#${dom}Comment`); if (!field) return;
    const length = field.value.length;
    $(`#${dom}CommentCount`).textContent = `${formatInt(length)} / ${formatInt(COMMENT_MAX)}`;
    $(`#${dom}CommentFlag`).hidden = !field.value.trim();
    const clear = $(`#${dom}CommentClear`); if (clear) clear.hidden = !field.value;
    if (field.value.trim()) $(`#${dom}CommentBox`).open = true;
  }

  function bindComments() {
    for (const dom of Object.keys(QUOTE_MODULES)) {
      const field = $(`#${dom}Comment`); if (!field) continue;
      field.addEventListener('input', () => syncCommentUi(dom));
      $(`#${dom}CommentClear`)?.addEventListener('click', () => { field.value = ''; syncCommentUi(dom); field.focus(); });
      syncCommentUi(dom);
    }
  }

  // ── Общие помощники цифровых калькуляторов ──
  function digitalParams(module) { return module === 'sheet' ? collectSheetParams() : moduleParams[module](); }
  function currentQuantity(dom) { return Math.max(0, parseInt($(`#${dom}Quantity`)?.value || '0', 10) || 0); }
  function acceptedParams(module) { return state[HISTORY_PARAMS_KEY[module]]; }

  // ── Сравнение ──
  function cmpState(dom) {
    return compareState[dom] ||= { open: false, quantities: [], data: null, signature: '', stale: false, loading: false, reqId: 0, timer: null, notice: null, paramsText: '', changed: false };
  }

  // Подпись изделия без тиража: смена тиража сама по себе не делает сравнение устаревшим.
  function compareSignature(dom) {
    try { const params = { ...digitalParams(dom) }; delete params.quantity; return JSON.stringify([state.admin, params]); } catch (_) { return ''; }
  }

  function defaultCompareQuantities(dom) {
    const q = currentQuantity(dom) || 100;
    const valid = [...new Set([q, q * 2, q * 5, Math.ceil(q / 2)].filter(n => n >= 1 && n <= COMPARE_QTY_MAX))];
    return valid.slice(0, 3).map(String);
  }

  function parseCompareQuantities(raw) {
    const list = [];
    for (let i = 0; i < raw.length; i += 1) {
      const text = String(raw[i]).trim();
      if (!/^\d{1,9}$/.test(text) || Number(text) < 1 || Number(text) > COMPARE_QTY_MAX) {
        return { error: `Тираж ${i + 1}: укажите целое число от 1 до ${formatInt(COMPARE_QTY_MAX)}.` };
      }
      list.push(Number(text));
    }
    const unique = [...new Set(list)];
    if (unique.length < COMPARE_MIN) return { error: `Для сравнения нужно минимум ${COMPARE_MIN} разных тиража.` };
    if (unique.length > COMPARE_MAX) return { error: `Для сравнения можно указать не больше ${COMPARE_MAX} тиражей.` };
    return { list: unique, duplicates: list.length - unique.length };
  }

  function setCompareNotice(dom, text, tone = 'info') { cmpState(dom).notice = text ? { text, tone } : null; renderCompareNotice(dom); }
  function renderCompareNotice(dom) {
    const box = $(`#${dom}CompareNotice`); if (!box) return;
    const n = cmpState(dom).notice;
    box.className = `compare-notice${n ? ` is-${n.tone}` : ''}`;
    box.textContent = n ? n.text : '';
  }

  function renderCompareInputs(dom) {
    const s = cmpState(dom), root = $(`#${dom}CompareInputs`); if (!root) return;
    root.innerHTML = s.quantities.map((q, i) => `<div class="compare-input">
        <input type="number" inputmode="numeric" min="1" max="${COMPARE_QTY_MAX}" step="1" value="${escapeHtml(q)}" data-cmp-index="${i}" aria-label="Тираж ${i + 1}, шт.">
        <button type="button" class="icon-btn" data-cmp-remove="${i}" aria-label="Убрать тираж ${i + 1}"${s.quantities.length <= COMPARE_MIN ? ' disabled' : ''}>${icon('close', 16)}</button>
      </div>`).join('');
    $(`#${dom}CompareAdd`).disabled = s.quantities.length >= COMPARE_MAX;
  }

  function compareVariantCard(dom, v, bestUnit) {
    const s = cmpState(dom), locked = s.stale || s.loading;
    const q = formatInt(v.requested_quantity);
    if (!v.ok) {
      return `<article class="compare-card is-error"><h3>${q} шт.</h3><p class="compare-error">${escapeHtml(v.error || 'Не удалось рассчитать этот тираж.')}</p></article>`;
    }
    const selected = currentQuantity(dom) === v.requested_quantity;
    const badges = [
      v.quantity_adjusted ? `<span class="ds-badge">Расчёт на ${formatInt(v.calculation_quantity)} шт.</span>` : '',
      v.delivery_included ? '<span class="ds-badge">Доставка включена</span>' : '',
      bestUnit !== null && v.price_per_piece === bestUnit ? '<span class="ds-badge is-ok">Дешевле за шт.</span>' : '',
      selected ? '<span class="ds-badge is-accent">Выбран в форме</span>' : '',
    ].join('');
    const adjusted = v.quantity_adjusted
      ? `<div><dt>Запрошено</dt><dd>${q} шт.</dd></div><div><dt>Рассчитано на</dt><dd>${formatInt(v.calculation_quantity)} шт.</dd></div>` : '';
    const dis = locked ? ' disabled' : '';
    return `<article class="compare-card${selected ? ' is-selected' : ''}" data-q="${v.requested_quantity}">
      <h3>${q} шт.</h3>
      <p class="compare-price">${moneyText(v.selling_price)}</p>
      <dl>${adjusted}<div><dt>За единицу</dt><dd>${moneyText(v.price_per_piece)}</dd></div>
        <div><dt>Срок</dt><dd>${escapeHtml(v.production_time?.label || 'уточняйте')}</dd></div></dl>
      <div class="compare-badges">${badges}</div>
      <div class="compare-card-actions">
        <button type="button" class="btn small primary" data-cmp-action="select"${dis}>Выбрать</button>
        <button type="button" class="btn small secondary" data-cmp-action="copy"${dis}>Копировать</button>
        <button type="button" class="btn small secondary" data-cmp-action="add"${dis}>В предложение</button>
      </div></article>`;
  }

  function renderCompare(dom) {
    const s = cmpState(dom), panel = $(`#${dom}Compare`); if (!panel) return;
    panel.hidden = !s.open;
    $(`#${dom}CompareToggle`)?.setAttribute('aria-expanded', String(s.open));
    if (!s.open) return;
    renderCompareInputs(dom);
    const results = $(`#${dom}CompareResults`);
    const variants = s.data?.variants || [];
    const okUnits = variants.filter(v => v.ok).map(v => v.price_per_piece);
    const bestUnit = okUnits.length >= 2 ? Math.min(...okUnits) : null;
    results.classList.toggle('is-stale', s.stale);
    results.classList.toggle('is-loading', s.loading);
    results.setAttribute('aria-busy', String(s.loading));
    results.innerHTML = variants.length ? variants.map(v => compareVariantCard(dom, v, bestUnit)).join('')
      : `<p class="compare-empty">${s.loading ? 'Считаем варианты…' : 'Укажите тиражи и нажмите «Сравнить».'}</p>`;
    $(`#${dom}CompareCopy`).disabled = !variants.some(v => v.ok) || s.stale || s.loading;
    $(`#${dom}CompareRun`).disabled = s.loading;
    $(`#${dom}CompareRun`).classList.toggle('is-busy', s.loading);
    if (s.stale && !s.notice) s.notice = { text: 'Параметры изделия изменились — результаты устарели, пересчитываем.', tone: 'warn' };
    renderCompareNotice(dom);
  }

  function compareParamsText(dom) {
    if (!window.CalculatorQuote.current(dom)) return '';
    const rows = $$(`#${dom}Params > div`).map(row => [$('dt', row)?.textContent.trim(), $('dd', row)?.textContent.trim()])
      .filter(([k, v]) => k && v && k !== 'Тираж');
    return rows.length ? `Параметры: ${rows.map(([k, v]) => `${k}: ${v}`).join('; ')}` : '';
  }

  async function runCompare(dom) {
    const s = cmpState(dom);
    const parsed = parseCompareQuantities(s.quantities);
    if (parsed.error) { setCompareNotice(dom, parsed.error, 'error'); return; }
    const form = $(`#${dom}CalculatorForm`);
    if (!form.checkValidity()) { setCompareNotice(dom, 'Проверьте значения в полях формы: сравнение построить нельзя.', 'error'); return; }
    const reqId = s.reqId += 1;
    const params = digitalParams(dom), signature = compareSignature(dom);
    s.loading = true; s.changed = false; s.notice = null; renderCompare(dom);
    try {
      const data = await api('calculator.compare', { method: 'POST', body: { module: dom, params, quantities: parsed.list } });
      if (reqId !== s.reqId) return;
      s.loading = false;
      if (signature !== compareSignature(dom)) { s.stale = true; renderCompare(dom); scheduleCompareRefresh(dom); return; }
      s.data = data.comparison; s.signature = signature; s.stale = false;
      s.quantities = data.comparison.variants.map(v => String(v.requested_quantity));
      s.paramsText = compareParamsText(dom);
      noteConfigVersion(data.comparison.config_version);
      const failed = data.comparison.variants.filter(v => !v.ok).length;
      s.notice = failed ? { text: `Не рассчитано вариантов: ${failed}. Остальные показаны.`, tone: 'warn' }
        : parsed.duplicates ? { text: 'Одинаковые тиражи объединены.', tone: 'info' } : null;
      renderCompare(dom);
    } catch (e) {
      if (reqId !== s.reqId) return;
      s.loading = false; s.notice = { text: e.message, tone: 'error' }; renderCompare(dom);
    }
  }

  function scheduleCompareRefresh(dom) {
    const s = cmpState(dom);
    window.clearTimeout(s.timer);
    s.timer = window.setTimeout(() => {
      if (!s.open || !s.stale || s.loading) return;
      if (!$(`#${dom}CalculatorForm`).checkValidity()) return;
      runCompare(dom);
    }, 700);
  }

  // Вызывается при любой смене статуса расчёта калькулятора.
  function compareOnQuote(dom) {
    if (!DIGITAL_DOMS.includes(dom)) return;
    const s = cmpState(dom);
    if (!s.data) return;
    const stale = compareSignature(dom) !== s.signature;
    if (stale !== s.stale) { s.stale = stale; if (!stale && s.notice?.tone === 'warn') s.notice = null; if (s.open) renderCompare(dom); }
    if (stale && s.open) scheduleCompareRefresh(dom);
  }

  // Шаблон из «Конфигурация → Шаблоны копирования → Сравнение тиражей»; без него — встроенный.
  function compareTemplate() {
    const t = enabledCopyTemplates('compare', 'client')[0];
    return { template: t?.template || COPY_TEMPLATE_DEFAULT_COMPARE.template, item_template: t?.item_template || COPY_TEMPLATE_DEFAULT_COMPARE.item_template };
  }

  function compareTableText(dom) {
    const s = cmpState(dom);
    if (!s.data || s.stale) return '';
    const title = $(`#view-${dom} h1`)?.textContent.trim() || 'Изделие';
    const tpl = compareTemplate();
    const ok = s.data.variants.filter(v => v.ok);
    const bestUnit = ok.length ? Math.min(...ok.map(v => v.price_per_piece)) : null;
    const best = ok.find(v => v.price_per_piece === bestUnit);
    const now = new Date(), two = n => String(n).padStart(2, '0');
    const date = `${two(now.getDate())}.${two(now.getMonth() + 1)}.${now.getFullYear()}`;
    const lines = s.data.variants.map((v, i) => {
      if (!v.ok) return `${formatInt(v.requested_quantity)} шт. — не рассчитано: ${v.error}`;
      const notes = (v.quantity_adjusted ? `; рассчитано на ${formatInt(v.calculation_quantity)} шт.` : '')
        + (v.production_time?.label ? `; срок: ${v.production_time.label}` : '')
        + (v.delivery_included ? '; доставка включена' : '');
      return renderCopyTemplate(tpl.item_template, {
        n: String(i + 1), quantity: `${formatInt(v.requested_quantity)} шт.`, quantity_number: formatInt(v.requested_quantity),
        total: moneyText(v.selling_price), total_number: formatMoney(v.selling_price),
        unit_price: moneyText(v.price_per_piece), unit_price_number: formatMoney(v.price_per_piece),
        calculation_quantity: v.quantity_adjusted ? `${formatInt(v.calculation_quantity)} шт.` : '', lead_time: v.production_time?.label || '',
        delivery_note: v.delivery_included ? 'Доставка включена' : '', best_note: ok.length > 1 && v.price_per_piece === bestUnit ? 'Дешевле за шт.' : '', notes,
      });
    });
    return renderCopyTemplate(tpl.template, {
      title, params: s.paramsText || '', variants: lines.join('\n'), date, datetime: `${date} ${two(now.getHours())}:${two(now.getMinutes())}`,
      variants_count: String(s.data.variants.length), quantities: s.data.variants.map(v => formatInt(v.requested_quantity)).join(', '),
      min_total: ok.length ? moneyText(Math.min(...ok.map(v => v.selling_price))) : '', best_unit_price: bestUnit !== null ? moneyText(bestUnit) : '',
      best_unit_quantity: best ? `${formatInt(best.requested_quantity)} шт.` : '',
    });
  }

  function compareSelect(dom, quantity) {
    const input = $(`#${dom}Quantity`); if (!input) return;
    if (input.value !== String(quantity)) {
      input.value = String(quantity);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    renderCompare(dom);
  }

  async function waitForCopyableQuote(module, timeout = 12000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (window.CalculatorQuote.canCopy(module, 'client')) return true;
      await sleep(120);
    }
    return false;
  }

  async function compareCopyVariant(dom, quantity) {
    compareSelect(dom, quantity);
    if (!await waitForCopyableQuote(dom)) { flash('Расчёт для этого тиража пока не готов. Повторите через секунду.', 'error'); return; }
    window.CalculatorQuote.copy(dom, 'client');
  }

  function toggleCompare(dom, open = !cmpState(dom).open) {
    const s = cmpState(dom);
    s.open = open;
    if (open) {
      if (!s.quantities.length) s.quantities = defaultCompareQuantities(dom);
      renderCompare(dom);
      if (!s.data || s.stale) { if ($(`#${dom}CalculatorForm`).checkValidity()) runCompare(dom); }
      $(`#${dom}Compare`).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } else {
      renderCompare(dom);
      $(`#${dom}CompareToggle`)?.focus();
    }
  }

  function bindCompare() {
    for (const dom of DIGITAL_DOMS) {
      const s = cmpState(dom), panel = $(`#${dom}Compare`); if (!panel) continue;
      $(`#${dom}CompareToggle`)?.addEventListener('click', () => toggleCompare(dom));
      $(`#${dom}CompareClose`)?.addEventListener('click', () => toggleCompare(dom, false));
      $(`#${dom}CompareRun`)?.addEventListener('click', () => runCompare(dom));
      $(`#${dom}CompareAdd`)?.addEventListener('click', () => {
        if (s.quantities.length >= COMPARE_MAX) return;
        const last = Math.max(0, ...s.quantities.map(Number).filter(Number.isFinite));
        s.quantities.push(String(Math.min(COMPARE_QTY_MAX, Math.max(1, last * 2))));
        s.changed = true; setCompareNotice(dom, 'Список тиражей изменён — нажмите «Сравнить».', 'info'); renderCompare(dom);
        $$('input', $(`#${dom}CompareInputs`)).at(-1)?.focus();
      });
      $(`#${dom}CompareCopy`)?.addEventListener('click', async () => {
        try { await loadCopyTemplates(); } catch (_) { /* Встроенный шаблон. */ }
        const text = compareTableText(dom); if (!text) return;
        const ok = await copyTextToClipboard(text);
        flash(ok ? 'Сравнительная таблица скопирована.' : 'Не удалось скопировать. Разрешите доступ к буферу обмена.', ok ? 'success' : 'error');
      });
      $(`#${dom}CompareInputs`)?.addEventListener('input', e => {
        const i = Number(e.target.dataset.cmpIndex); if (!Number.isInteger(i)) return;
        s.quantities[i] = e.target.value; s.changed = true;
        if (s.notice?.tone !== 'info') setCompareNotice(dom, 'Список тиражей изменён — нажмите «Сравнить».', 'info');
      });
      $(`#${dom}CompareInputs`)?.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); runCompare(dom); } });
      $(`#${dom}CompareInputs`)?.addEventListener('click', e => {
        const button = e.target.closest('[data-cmp-remove]'); if (!button || s.quantities.length <= COMPARE_MIN) return;
        s.quantities.splice(Number(button.dataset.cmpRemove), 1);
        setCompareNotice(dom, 'Список тиражей изменён — нажмите «Сравнить».', 'info'); renderCompare(dom);
      });
      $(`#${dom}CompareResults`)?.addEventListener('click', e => {
        const button = e.target.closest('[data-cmp-action]'); if (!button || button.disabled) return;
        const q = Number(button.closest('[data-q]')?.dataset.q); if (!q) return;
        const action = button.dataset.cmpAction;
        if (action === 'select') compareSelect(dom, q);
        else if (action === 'copy') compareCopyVariant(dom, q);
        else if (action === 'add') addCurrentToProposal(dom, q);
      });
      // Тираж в форме поменялся: подсветка «Выбран в форме» обновляется без запросов.
      $(`#${dom}Quantity`)?.addEventListener('input', () => { if (s.open && s.data) renderCompare(dom); });
    }
  }
  // ───────── Предложение из нескольких позиций ─────────
  // Черновик живёт в sessionStorage (переживает переходы между калькуляторами и перезагрузку
  // страницы, но не закрытие вкладки). Цены и тексты считает сервер: здесь только список
  // позиций и сумма целых копеек для показа. Перед сохранением сервер пересчитывает всё сам.
  const PROPOSAL_KEY = 'calc-proposal-draft-v1';
  const PROPOSAL_MAX_ITEMS = 30;
  const proposal = {
    items: [], title: '', comment: '', basedOn: null, dirty: false, mode: 'manager', editingUid: null,
    requestKey: '', busy: false, check: null, diff: null, pendingConfirm: false, errors: [], currentVersion: 0, configVersion: 0,
  };

  const newUid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  function newRequestKey() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
  }
  const proposalMode = () => (state.admin ? 'admin' : 'manager');
  const cents = value => Math.round(Number(value || 0) * 100);
  const proposalTotalCents = () => proposal.items.reduce((sum, item) => sum + cents(item.selling_price), 0);

  function proposalPersist() {
    try {
      if (!proposal.items.length && !proposal.comment && !proposal.title) { window.sessionStorage.removeItem(PROPOSAL_KEY); return; }
      const { items, title, comment, basedOn, dirty, mode, editingUid, configVersion } = proposal;
      window.sessionStorage.setItem(PROPOSAL_KEY, JSON.stringify({ v: 1, items, title, comment, basedOn, dirty, mode, editingUid, configVersion }));
    } catch (_) { /* Хранилище недоступно: черновик остаётся только в памяти, предупреждение при закрытии сохраняется. */ }
  }

  function proposalRestore() {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(PROPOSAL_KEY) || 'null');
      if (!saved || saved.v !== 1 || !Array.isArray(saved.items)) return;
      Object.assign(proposal, {
        items: saved.items.filter(i => i && typeof i.module === 'string' && i.params && DIGITAL_DOMS.includes(i.module)).slice(0, PROPOSAL_MAX_ITEMS),
        title: String(saved.title || ''), comment: String(saved.comment || '').slice(0, COMMENT_MAX), basedOn: saved.basedOn || null,
        dirty: !!saved.dirty, mode: saved.mode === 'admin' ? 'admin' : 'manager', editingUid: saved.editingUid || null, configVersion: Number(saved.configVersion || 0),
      });
      proposal.currentVersion = Math.max(0, ...proposal.items.map(i => Number(i.config_version || 0)));
      if (proposal.items.length) flash(`Восстановлен черновик предложения: ${proposal.items.length} ${pluralItems(proposal.items.length)}${proposal.dirty ? ' (не сохранён в историю)' : ''}.`);
    } catch (_) { /* Повреждённый черновик пропускаем. */ }
  }

  function pluralItems(n) {
    const m10 = n % 10, m100 = n % 100;
    return m10 === 1 && m100 !== 11 ? 'позиция' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'позиции' : 'позиций';
  }

  // Последняя известная редакция прайса: если она новее, чем у позиций, нужен пересчёт.
  function noteConfigVersion(version) {
    const v = Number(version || 0);
    if (v > proposal.currentVersion) { proposal.currentVersion = v; renderProposal(); }
  }

  function touchProposal() {
    proposal.dirty = true; proposal.requestKey = ''; proposal.pendingConfirm = false;
    proposalPersist();
  }

  function expectedPrices() {
    return { total: proposalTotalCents() / 100, config_version: proposal.configVersion || proposal.currentVersion, items: proposal.items.map(i => Number(i.selling_price)) };
  }
  const payloadItems = withForm => proposal.items.map(i => ({ module: i.module, title: i.title, params: i.params, ...(withForm ? { form: i.form || null } : {}) }));

  // Серверные поля позиции (цены, срок, описание) заменяют локальные.
  function applyProposalView(view) {
    for (const row of view.items || []) {
      const item = proposal.items[row.index]; if (!item) continue;
      Object.assign(item, {
        params: row.params, quantity: row.quantity, calculation_quantity: row.calculation_quantity, quantity_adjusted: row.quantity_adjusted,
        selling_price: row.selling_price, unit_price: row.unit_price, production_time: row.production_time,
        delivery_included: row.delivery_included, description: row.description, config_version: row.config_version, title: item.title || row.title,
      });
    }
    if (view.config_version) { proposal.configVersion = view.config_version; noteConfigVersion(view.config_version); }
    proposal.mode = proposalMode();
  }

  // ── Отрисовка ──
  function itemRow(item, index) {
    const stale = proposal.currentVersion && item.config_version && item.config_version < proposal.currentVersion;
    const failed = proposal.errors.find(e => e.index === index);
    const editing = proposal.editingUid === item.uid;
    const facts = [
      item.production_time ? `Срок: ${escapeHtml(item.production_time)}` : '',
      item.quantity_adjusted ? `<span class="ds-badge">Расчёт на ${formatInt(item.calculation_quantity)} шт.</span>` : '',
      item.delivery_included ? '<span class="ds-badge">Доставка включена</span>' : '',
      stale ? '<span class="ds-badge is-warn">Прайс обновлялся</span>' : '',
      editing ? '<span class="ds-badge is-accent">Редактируется</span>' : '',
    ].filter(Boolean).join(' ');
    return `<li class="proposal-item${failed ? ' is-error' : ''}" data-uid="${escapeHtml(item.uid)}">
      <div class="proposal-item-head">
        <span class="proposal-item-no" aria-hidden="true">${index + 1}</span>
        <input class="proposal-item-title" type="text" maxlength="120" value="${escapeHtml(item.title)}" aria-label="Название позиции ${index + 1}">
      </div>
      <p class="proposal-item-meta"><strong>${formatInt(item.quantity)} шт.</strong>${item.description ? ` · ${escapeHtml(item.description)}` : ''}</p>
      <div class="proposal-item-facts">${facts}</div>
      ${failed ? `<p class="proposal-item-error">${escapeHtml(failed.message)}</p>` : ''}
      <div class="proposal-item-foot">
        <div class="proposal-item-price"><strong>${moneyText(item.selling_price)}</strong>${item.unit_price !== null && item.unit_price !== undefined ? `<small>${moneyText(item.unit_price)} / шт.</small>` : ''}</div>
        <div class="proposal-item-actions">
          <button type="button" class="btn small secondary" data-pa="edit"${item.form ? '' : ' disabled title="Нет сохранённой формы — удалите и добавьте позицию заново"'}>Изменить</button>
          <button type="button" class="btn small ghost" data-pa="dup"${proposal.items.length >= PROPOSAL_MAX_ITEMS ? ' disabled' : ''}>Дублировать</button>
          <button type="button" class="btn small ghost is-danger-text" data-pa="del">Удалить</button>
        </div>
      </div></li>`;
  }

  function diffBannerHtml(diff) {
    const rows = (diff.items || []).map(c => `<li>${escapeHtml(c.title)}: ${c.was === null ? 'новая' : moneyText(c.was)} → <strong>${moneyText(c.now)}</strong></li>`).join('');
    const version = diff.config_version ? `<p>Редакция прайса: № ${diff.config_version.was} → № ${diff.config_version.now}.</p>` : '';
    const total = diff.total ? `<p>Итого: ${moneyText(diff.total.was)} → <strong>${moneyText(diff.total.now)}</strong> (${diff.total.now > diff.total.was ? '+' : '−'}${moneyText(Math.abs(diff.total.now - diff.total.was))}).</p>` : '';
    return `${version}${rows ? `<ul>${rows}</ul>` : ''}${total}`;
  }

  function renderProposalBanners() {
    const root = $('#proposalBanners'); if (!root) return;
    const out = [];
    if (proposal.basedOn) out.push(`<div class="proposal-banner is-info">Новая версия на основе предложения ${escapeHtml(proposal.basedOn.number)} (версия ${proposal.basedOn.version_no}). Исходное предложение в истории не изменится.</div>`);
    if (proposal.items.length && proposal.mode !== proposalMode()) out.push('<div class="proposal-banner is-warn">Цены посчитаны в другом режиме (менеджер/администратор). Нажмите «Пересчитать».</div>');
    const stale = proposal.currentVersion && proposal.items.some(i => i.config_version && i.config_version < proposal.currentVersion);
    if (stale) out.push(`<div class="proposal-banner is-warn"><strong>Требуется пересчёт.</strong> Прайс обновился (текущая редакция № ${proposal.currentVersion}), цены позиций посчитаны по старой. Нажмите «Пересчитать».</div>`);
    if (proposal.check?.changes && !proposal.diff) out.push(`<div class="proposal-banner is-warn"><strong>По текущему прайсу цены отличаются.</strong>${diffBannerHtml(proposal.check.changes)}<p>Нажмите «Пересчитать», чтобы обновить позиции.</p></div>`);
    if (proposal.check?.errors?.length && !proposal.errors.length) out.push(`<div class="proposal-banner is-error"><strong>Не все позиции рассчитываются сейчас:</strong> ${proposal.check.errors.map(e => escapeHtml(e.message)).join('; ')}</div>`);
    if (proposal.diff) out.push(`<div class="proposal-banner is-warn"><strong>Цены изменились.</strong>${diffBannerHtml(proposal.diff)}${proposal.pendingConfirm ? '<div class="proposal-banner-actions"><button type="button" class="btn small primary" id="proposalConfirmSave">Подтвердить и сохранить</button><button type="button" class="btn small ghost" id="proposalDismissDiff">Не сохранять</button></div>' : '<div class="proposal-banner-actions"><button type="button" class="btn small ghost" id="proposalDismissDiff">Понятно</button></div>'}</div>`);
    if (proposal.errors.length) out.push(`<div class="proposal-banner is-error"><strong>Предложение не сохранено как полное.</strong> Исправьте или удалите позиции с ошибкой.</div>`);
    if (proposal.editingUid) out.push('<div class="proposal-banner is-info">Позиция открыта для правки в калькуляторе. Сохраните её кнопкой «Сохранить позицию» — она заменит исходную.</div>');
    root.innerHTML = out.join('');
    $('#proposalConfirmSave')?.addEventListener('click', () => saveProposal(true));
    $('#proposalDismissDiff')?.addEventListener('click', () => { proposal.diff = null; proposal.pendingConfirm = false; renderProposal(); });
  }

  function syncProposalCounter() {
    const count = proposal.items.length, badge = $('#proposalCount');
    if (!badge) return;
    badge.hidden = !count; badge.textContent = String(count);
    $('#proposalToggle').setAttribute('aria-label', count ? `Предложение: ${count} ${pluralItems(count)}` : 'Предложение: позиций нет');
  }

  function syncEditBars() {
    const item = proposal.items.find(i => i.uid === proposal.editingUid);
    for (const dom of DIGITAL_DOMS) {
      const bar = $(`#${dom}EditBar`); if (!bar) continue;
      const active = !!item && item.module === dom;
      bar.hidden = !active;
      if (active) $(`#${dom}EditBarText`).textContent = `Правка позиции «${item.title}» из предложения`;
      const label = $(`#${dom}AddToProposalLabel`); if (label) label.textContent = active ? 'Сохранить позицию' : 'В предложение';
    }
  }

  function renderProposal() {
    syncProposalCounter();
    syncEditBars();
    for (const dom of DIGITAL_DOMS) syncProposalButton(dom);
    const dialog = $('#proposalDialog'); if (!dialog?.open) return;
    const list = $('#proposalItems');
    const focused = document.activeElement?.closest?.('.proposal-item')?.dataset.uid;
    list.innerHTML = proposal.items.map(itemRow).join('');
    $('#proposalEmpty').hidden = proposal.items.length > 0;
    $('#proposalSummary').hidden = !proposal.items.length;
    $('#proposalTotal').textContent = proposal.items.length ? moneyText(proposalTotalCents() / 100) : '—';
    const delivery = proposal.items.map((i, n) => (i.delivery_included ? n + 1 : 0)).filter(Boolean);
    const note = $('#proposalDeliveryNote');
    note.hidden = delivery.length < 2;
    if (delivery.length >= 2) note.textContent = `Доставка включена в позиции ${delivery.join(', ')}: она учтена в каждой отдельно. Автоматически не удаляется — при необходимости уберите её в нужных позициях.`;
    if (document.activeElement !== $('#proposalNameInput')) $('#proposalNameInput').value = proposal.title;
    if (document.activeElement !== $('#proposalComment')) $('#proposalComment').value = proposal.comment;
    $('#proposalCommentCount').textContent = `${formatInt(proposal.comment.length)} / ${formatInt(COMMENT_MAX)}`;
    $('#proposalCommentFlag').hidden = !proposal.comment.trim();
    if (proposal.comment.trim()) $('#proposalCommentBox').open = true;
    const has = proposal.items.length > 0, busy = proposal.busy;
    $('#proposalCopy').disabled = !has || busy;
    $('#proposalSave').disabled = !has || busy || !!proposal.editingUid;
    $('#proposalPrint').disabled = !has || busy || !!proposal.editingUid;
    $('#proposalRecalc').disabled = !has || busy;
    $('#proposalReset').disabled = (!has && !proposal.comment && !proposal.title) || busy;
    for (const id of ['proposalCopy', 'proposalSave', 'proposalRecalc', 'proposalPrint']) $('#' + id).classList.toggle('is-busy', busy && document.activeElement?.id === id);
    $('#proposalSub').textContent = proposal.dirty && has ? 'Черновик не сохранён в историю.' : proposal.basedOn && has ? `Сохранено как ${proposal.basedOn.number}.` : 'Позиции из разных цифровых калькуляторов в одном документе.';
    renderProposalBanners();
    if (focused) $(`.proposal-item[data-uid="${CSS.escape(focused)}"] .proposal-item-title`)?.focus();
  }

  function syncProposalButton(dom) {
    const button = $(`#${dom}AddToProposal`); if (!button) return;
    button.disabled = proposal.busy || !window.CalculatorQuote.current(dom);
  }

  // ── Добавление и правка позиций ──
  function setProposalBusy(busy, activeId = '') {
    proposal.busy = busy;
    renderProposal();
    if (busy && activeId) $('#' + activeId)?.classList.add('is-busy');
  }

  async function addCurrentToProposal(dom, quantity = null) {
    if (proposal.busy) return;
    const editing = proposal.items.find(i => i.uid === proposal.editingUid && i.module === dom);
    if (!editing && proposal.items.length >= PROPOSAL_MAX_ITEMS) { flash(`В предложении может быть не больше ${PROPOSAL_MAX_ITEMS} позиций.`, 'error'); return; }
    if (!window.CalculatorQuote.current(dom)) { flash('Дождитесь актуального расчёта или исправьте поля формы.', 'error'); return; }
    const params = { ...acceptedParams(dom) };
    const form = snapshotForm(dom, quantity ? { [`#${dom}Quantity`]: String(quantity) } : {});
    if (quantity) params.quantity = quantity;
    setProposalBusy(true);
    try {
      const data = await api('proposal.calculate', { method: 'POST', body: { items: [{ module: dom, params, title: editing?.title || '' }] } });
      const view = data.proposal, row = view.items?.[0];
      if (!view.ok || !row) { flash(view.errors?.[0]?.message || 'Позицию не удалось рассчитать.', 'error'); return; }
      const item = { ...row, uid: editing?.uid || newUid(), form, title: editing?.title || row.title };
      delete item.index; delete item.product;
      if (editing) {
        proposal.items[proposal.items.indexOf(editing)] = item;
        proposal.editingUid = null;
        flash(`Позиция «${item.title}» обновлена: она заменила исходную.`);
      } else {
        proposal.items.push(item);
        flash(`«${item.title}» добавлено в предложение (${proposal.items.length}).`);
      }
      proposal.mode = proposalMode(); proposal.configVersion = view.config_version; proposal.errors = []; proposal.diff = null; proposal.check = null;
      noteConfigVersion(view.config_version);
      touchProposal();
    } catch (e) { flash(e.message, 'error'); }
    finally { setProposalBusy(false); }
  }

  // Снимок формы: нужен только чтобы вернуть значения в поля при правке позиции.
  function formControls(dom) {
    return $$('input, select, textarea', document.getElementById(`${dom}CalculatorForm`)).filter(el => !['button', 'submit', 'reset', 'file'].includes(el.type));
  }
  function controlKey(el) {
    if (el.id) return `#${el.id}`;
    const d = el.dataset;
    return `${el.classList[0] || el.tagName}|${d.service ?? d.panel ?? ''}|${el.type === 'checkbox' || el.type === 'radio' ? el.value : ''}`;
  }
  function snapshotForm(dom, overrides = {}) {
    return formControls(dom).map(el => {
      const key = controlKey(el);
      return [key, key in overrides ? overrides[key] : (el.type === 'checkbox' || el.type === 'radio' ? !!el.checked : el.value)];
    });
  }
  const fireControl = el => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  // Списки, чьи пункты зависят от выбора вне формы. Вариант бумаги листовой продукции
  // появляется только после выбора плотности (кнопки, их нет в снимке) — с 2.23.0 бумага
  // не подставляется сама. По сохранённому варианту восстанавливаются тип и плотность.
  const RESTORE_OPTIONS = {
    '#sheetPaperType': value => sheetPaperChoices(value),
  };

  // Зависимые списки (бумага от формата и т. п.) перестраиваются по ходу, поэтому проходов несколько.
  async function restoreForm(dom, snapshot) {
    for (let pass = 0; pass < 4; pass += 1) {
      const map = new Map(formControls(dom).map(el => [controlKey(el), el]));
      let changed = false;
      for (const [key, value] of snapshot) {
        const el = map.get(key); if (!el) continue;
        if (el.type === 'checkbox' || el.type === 'radio') {
          if (el.checked !== !!value) { el.checked = !!value; fireControl(el); changed = true; }
        } else {
          const text = String(value);
          const hasOption = () => [...el.options].some(o => o.value === text);
          if (el.tagName === 'SELECT' && !hasOption() && text !== '') RESTORE_OPTIONS[key]?.(text);
          if (el.tagName === 'SELECT' && !hasOption()) continue;
          if (el.value !== text) { el.value = text; fireControl(el); changed = true; }
        }
      }
      if (!changed) break;
      await sleep(0);
    }
  }

  const comparableParams = params => { const p = { ...params }; delete p.main_markup_percentage; delete p.assembly_enabled; return JSON.stringify(p, Object.keys(p).sort()); };

  async function editProposalItem(uid) {
    const item = proposal.items.find(i => i.uid === uid); if (!item) return;
    if (!item.form) { flash('У этой позиции нет сохранённой формы. Удалите её и добавьте заново.', 'error'); return; }
    closeProposalDialog();
    proposal.editingUid = uid; proposalPersist();
    await openModuleById(item.module);
    if (state.admin) state[`${item.module}MarkupOverride`] = item.params.main_markup_percentage ?? null;
    await restoreForm(item.module, item.form);
    syncEditBars(); renderProposal();
    window.setTimeout(() => {
      try {
        if (comparableParams(digitalParams(item.module)) !== comparableParams(item.params)) {
          flash('Не все значения удалось вернуть в форму. Проверьте поля перед сохранением позиции.', 'error');
        }
      } catch (_) { /* Форма ещё обновляется. */ }
    }, 900);
  }

  function cancelProposalEdit() { proposal.editingUid = null; proposalPersist(); renderProposal(); }

  // ── Запросы ──
  async function recalcProposal({ check = false } = {}) {
    if (!proposal.items.length || proposal.busy) return;
    if (!check) setProposalBusy(true, 'proposalRecalc');
    try {
      const data = await api('proposal.calculate', { method: 'POST', body: { items: payloadItems(false), title: proposal.title, expected: expectedPrices() } });
      const view = data.proposal;
      if (check) {
        proposal.check = { changes: view.changes, errors: view.errors };
        noteConfigVersion(view.config_version);
        return;
      }
      proposal.errors = view.errors || []; proposal.check = null;
      if (!view.ok) { applyProposalView(view); flash('Часть позиций не рассчитана — смотрите отметки в списке.', 'error'); }
      else {
        applyProposalView(view);
        proposal.diff = view.changes; proposal.pendingConfirm = false;
        if (view.changes) { proposal.dirty = true; proposal.requestKey = ''; }
        flash(view.changes ? 'Цены обновлены — проверьте разницу.' : 'Цены актуальны, изменений нет.');
      }
      proposalPersist();
    } catch (e) { if (!check) flash(e.message, 'error'); }
    finally { if (!check) setProposalBusy(false); else renderProposal(); }
  }

  async function copyProposal() {
    if (!proposal.items.length || proposal.busy) return;
    setProposalBusy(true, 'proposalCopy');
    try {
      const data = await api('proposal.calculate', { method: 'POST', body: { items: payloadItems(false), title: proposal.title, expected: expectedPrices() } });
      const view = data.proposal;
      proposal.errors = view.errors || [];
      if (!view.ok) { flash('Копировать нельзя: часть позиций не рассчитана.', 'error'); return; }
      if (view.changes) {
        applyProposalView(view); proposal.diff = view.changes; proposal.pendingConfirm = false; proposal.dirty = true; proposal.requestKey = ''; proposalPersist();
        flash('Цены изменились. Проверьте обновлённые суммы и нажмите «Копировать» ещё раз.', 'error');
        return;
      }
      const ok = await copyTextToClipboard(view.text);
      flash(ok ? `Предложение скопировано (${view.items.length} ${pluralItems(view.items.length)}, итог ${moneyText(view.total)}).${proposal.dirty ? ' В историю оно попадёт после «Сохранить в историю».' : ''}` : 'Не удалось скопировать. Разрешите доступ к буферу обмена.', ok ? 'success' : 'error');
    } catch (e) { flash(e.message, 'error'); }
    finally { setProposalBusy(false); }
  }

  async function saveProposal(confirmChanges = false, busyId = 'proposalSave') {
    if (!proposal.items.length || proposal.busy || proposal.editingUid) return false;
    if (!proposal.requestKey) proposal.requestKey = newRequestKey();
    setProposalBusy(true, busyId);
    try {
      const data = await api('proposal.save', { method: 'POST', body: {
        items: payloadItems(true), title: proposal.title, comment: proposal.comment, based_on_id: proposal.basedOn?.id || 0,
        request_key: proposal.requestKey, expected: expectedPrices(), confirm_changes: confirmChanges,
      } });
      const saved = data.saved;
      proposal.basedOn = { id: saved.id, number: saved.number, version_no: saved.version_no || 1 };
      proposal.dirty = false; proposal.diff = null; proposal.pendingConfirm = false; proposal.errors = []; proposal.requestKey = '';
      state.historyStale = true;
      flash(saved.reused ? `Такое предложение уже сохранено: ${saved.number}.` : `Предложение ${saved.number} сохранено в истории. Итог ${moneyText(saved.total)}.`);
      proposalPersist();
      return true;
    } catch (e) {
      const payload = e.payload || {};
      if (e.status === 409 && payload.changes) {
        applyProposalView(payload.preview); proposal.diff = payload.changes; proposal.pendingConfirm = true; proposal.dirty = true; proposal.requestKey = '';
        proposalPersist();
        flash('Цены изменились с момента показа. Проверьте разницу и подтвердите сохранение.', 'error');
      } else if (payload.errors) {
        proposal.errors = payload.errors;
        flash('Предложение не сохранено: не все позиции удалось рассчитать.', 'error');
      } else {
        flash(e.message, 'error');
      }
      return false;
    } finally { setProposalBusy(false); }
  }

  // Печатная форма открывается только у сохранённого предложения: у документа должен быть номер,
  // а цены в нём — те, что записаны в историю. Черновик с изменениями сначала сохраняется.
  // Вкладка открывается сразу по нажатию (иначе её заблокирует браузер), адрес — после сохранения.
  function openProposalPrint(id, tab = null) {
    const url = `print.php?id=${encodeURIComponent(id)}&print=1`;
    if (tab && !tab.closed) { tab.location.href = url; return; }
    if (!window.open(url, '_blank')) flash('Браузер заблокировал новую вкладку. Разрешите всплывающие окна для этого сайта.', 'error');
  }
  async function printProposal() {
    if (!proposal.items.length || proposal.busy || proposal.editingUid) return;
    if (proposal.basedOn?.id && !proposal.dirty) { openProposalPrint(proposal.basedOn.id); return; }
    const tab = window.open('', '_blank');
    try { tab?.document.write('<!doctype html><meta charset="utf-8"><title>Готовим документ…</title><p style="font:15px system-ui,sans-serif;padding:24px;color:#4b5563">Сохраняем предложение и готовим документ…</p>'); } catch (_) { /* пустая вкладка */ }
    const ok = await saveProposal(false, 'proposalPrint');
    if (ok && proposal.basedOn?.id) openProposalPrint(proposal.basedOn.id, tab);
    else { tab?.close(); if (proposal.diff) flash('Цены изменились: проверьте разницу, подтвердите сохранение и нажмите «PDF / печать» ещё раз.', 'error'); }
  }

  function resetProposal(ask = true) {
    if (ask && proposal.items.length && !confirm(proposal.dirty ? 'Очистить предложение? Несохранённые позиции будут потеряны.' : 'Очистить текущий черновик? Сохранённое предложение в истории останется.')) return;
    Object.assign(proposal, { items: [], title: '', comment: '', basedOn: null, dirty: false, editingUid: null, requestKey: '', check: null, diff: null, pendingConfirm: false, errors: [], configVersion: 0 });
    proposalPersist(); renderProposal();
  }

  // Сохранённое предложение открывается как черновик новой версии: исходное остаётся нетронутым.
  function loadProposalFromHistory(item) {
    if (proposal.items.length && proposal.dirty && !confirm('В панели есть несохранённый черновик. Заменить его открытым предложением?')) return false;
    resetProposal(false);
    proposal.items = (item.items || []).map(row => ({
      uid: newUid(), module: row.module, title: row.title, params: row.params, form: row.form || null, quantity: row.quantity,
      calculation_quantity: row.calculation_quantity, quantity_adjusted: !!row.calculation_quantity && row.calculation_quantity !== row.quantity,
      selling_price: row.selling_price, unit_price: row.unit_price, production_time: row.production_time,
      delivery_included: row.delivery_included, description: row.description, config_version: row.config_version,
    }));
    proposal.title = item.title === 'Коммерческое предложение' ? '' : item.title;
    proposal.comment = item.comment || '';
    proposal.basedOn = { id: item.id, number: item.number, version_no: item.version_no };
    proposal.mode = item.mode; proposal.configVersion = item.config_version; proposal.dirty = false;
    proposal.currentVersion = Math.max(proposal.currentVersion, item.config_version);
    proposalPersist();
    return true;
  }

  // ── Диалог ──
  function openProposalDialog() {
    const dialog = $('#proposalDialog'); if (!dialog.open) dialog.showModal();
    $('#proposalToggle').setAttribute('aria-expanded', 'true');
    renderProposal();
    recalcProposal({ check: true });
  }
  function closeProposalDialog() { const dialog = $('#proposalDialog'); if (dialog?.open) dialog.close(); }

  function bindProposal() {
    $('#proposalToggle')?.addEventListener('click', openProposalDialog);
    $('#proposalClose')?.addEventListener('click', closeProposalDialog);
    $('#proposalDialog')?.addEventListener('close', () => { $('#proposalToggle').setAttribute('aria-expanded', 'false'); $('#proposalToggle').focus(); });
    $('#proposalDialog')?.addEventListener('click', e => { if (e.target === e.currentTarget) closeProposalDialog(); });
    $('#proposalCopy')?.addEventListener('click', copyProposal);
    $('#proposalSave')?.addEventListener('click', () => saveProposal(false));
    $('#proposalPrint')?.addEventListener('click', printProposal);
    $('#proposalRecalc')?.addEventListener('click', () => recalcProposal());
    $('#proposalReset')?.addEventListener('click', () => resetProposal());
    $('#proposalNameInput')?.addEventListener('input', e => { proposal.title = e.target.value.slice(0, 120); touchProposal(); renderProposalHeadOnly(); });
    $('#proposalComment')?.addEventListener('input', e => { proposal.comment = e.target.value.slice(0, COMMENT_MAX); touchProposal(); $('#proposalCommentCount').textContent = `${formatInt(proposal.comment.length)} / ${formatInt(COMMENT_MAX)}`; $('#proposalCommentFlag').hidden = !proposal.comment.trim(); });
    $('#proposalItems')?.addEventListener('click', e => {
      const button = e.target.closest('[data-pa]'); if (!button || button.disabled) return;
      const uid = button.closest('.proposal-item')?.dataset.uid, index = proposal.items.findIndex(i => i.uid === uid);
      if (index < 0) return;
      const action = button.dataset.pa, item = proposal.items[index];
      if (action === 'edit') editProposalItem(uid);
      else if (action === 'dup' && proposal.items.length < PROPOSAL_MAX_ITEMS) {
        const copy = { ...item, uid: newUid(), title: `${item.title} (копия)`.slice(0, 120), form: item.form ? item.form.map(pair => [...pair]) : null };
        proposal.items.splice(index + 1, 0, copy); touchProposal(); renderProposal();
      } else if (action === 'del' && confirm(`Удалить позицию «${item.title}» из предложения?`)) {
        proposal.items.splice(index, 1);
        if (proposal.editingUid === uid) proposal.editingUid = null;
        proposal.errors = []; touchProposal(); renderProposal();
      }
    });
    $('#proposalItems')?.addEventListener('change', e => {
      if (!e.target.matches('.proposal-item-title')) return;
      const item = proposal.items.find(i => i.uid === e.target.closest('.proposal-item')?.dataset.uid); if (!item) return;
      const value = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!value) { e.target.value = item.title; return; }
      item.title = value; e.target.value = value; touchProposal(); syncEditBars();
    });
    for (const dom of DIGITAL_DOMS) {
      $(`#${dom}AddToProposal`)?.addEventListener('click', () => addCurrentToProposal(dom));
      $(`#${dom}EditCancel`)?.addEventListener('click', cancelProposalEdit);
    }
    window.addEventListener('beforeunload', e => { if (proposal.dirty && proposal.items.length) { e.preventDefault(); e.returnValue = ''; } });
  }

  function renderProposalHeadOnly() { $('#proposalSub').textContent = 'Черновик не сохранён в историю.'; }
  // Лазерная гравировка: собственное производство. Цена строится по времени у станка
  // (площадь × заполнение / производительность режима + рез + руки), не как наценка на
  // закупку. Форма и блок результата — те же общие компоненты, что у остальных модулей.
  async function openLaserCalculator() {
    showView('laser');
    if (!state.laserMeta) await loadLaserMeta(false);
  }

  async function loadLaserMeta(preserve = false) {
    const previous = preserve && state.laserMeta ? collectLaserParams() : null;
    if (!preserve) setQuoteStatus('laser', 'busy', 'Загружаем настройки…');
    try {
      const data = await api('calculator.meta', { query:'module=laser' });
      state.laserMeta = data.meta;
      renderLaserMeta(data.meta, previous);
      window.setTimeout(() => scheduleLaserRecalc(), 0);
      if (state.laserHasCalculated && preserve) await calculateLaser(false);
    } catch (e) {
      setQuoteStatus('laser', 'error', `Не удалось загрузить настройки: ${e.message}`);
    }
  }

  function renderLaserMeta(meta, previous = null) {
    renderExtraServices('laser', meta, () => scheduleLaserRecalc());
    if (previous?.logistics) setExtraServices('laser', previous.logistics);
    const d = meta.defaults || {}, limits = meta.limits || {};
    fillFilmSelect('#laserMaterial', meta.materials || [], previous?.material_id || '', EMPTY_CHOICE);
    fillFilmSelect('#laserRegime', meta.regimes || [], previous?.regime_id || '', EMPTY_CHOICE);
    fillFilmSelect('#laserFill', meta.fill_levels || [], previous?.fill_id || '', EMPTY_CHOICE);
    const w = $('#laserWidth'), h = $('#laserHeight'), q = $('#laserQuantity');
    if (w) { w.min = limits.min_width_mm ?? 1; w.max = limits.max_width_mm ?? 2000; w.value = String(previous?.width_mm ?? d.width_mm ?? 70); }
    if (h) { h.min = limits.min_height_mm ?? 1; h.max = limits.max_height_mm ?? 2000; h.value = String(previous?.height_mm ?? d.height_mm ?? 30); }
    if (q) { q.max = limits.max_quantity ?? 100000; q.value = String(previous?.quantity ?? d.quantity ?? 1); }
    const frame = $('#laserFrame'); if (frame) frame.checked = !!previous?.frame;
    const frameLabel = $('#laserFrameLabel'); if (frameLabel && meta.frame_label) frameLabel.textContent = meta.frame_label;
  }

  function collectLaserParams() {
    return {
      material_id: $('#laserMaterial')?.value || '',
      regime_id: $('#laserRegime')?.value || '',
      fill_id: $('#laserFill')?.value || '',
      width_mm: Number($('#laserWidth')?.value || 0),
      height_mm: Number($('#laserHeight')?.value || 0),
      quantity: Number($('#laserQuantity')?.value || 0),
      frame: !!$('#laserFrame')?.checked,
      logistics: selectedExtraServices('laser'),
    };
  }

  function laserMissing(p) {
    return !p.material_id || !p.regime_id || !p.fill_id || !(p.width_mm > 0) || !(p.height_mm > 0) || !(p.quantity > 0);
  }

  function scheduleLaserRecalc() { scheduleCalculation(CALCULATORS.laser); }

  async function calculateLaser(showErrors = true) { return runCalculation(CALCULATORS.laser, showErrors); }

  function laserCopyContext(result) {
    const s = result.selection || {};
    return {
      title: 'Лазерная гравировка',
      material: s.material || '',
      size: (s.width_mm && s.height_mm) ? `${formatInt(s.width_mm)}×${formatInt(s.height_mm)} мм` : '',
      fill: s.fill || '',
      regime: s.regime || '',
      quantity: s.quantity ? `${formatInt(s.quantity)} шт.` : '',
      frame: s.frame ? 'С рамкой по периметру' : '',
      additional_services: extraServicesPriced(result),
      additional_services_plain: extraServicesPlain(result),
      total: `${formatMoney(result.selling_price)} ₽`,
      unit_price: `${formatMoney(result.price_per_piece)} ₽`,
    };
  }

  function laserModel(result) {
    const s = result.selection || {};
    const model = {
      total: result.selling_price,
      unit: `${formatMoney(result.price_per_piece)} ₽ / шт.`,
      params: [
        ['Материал', s.material],
        ['Размер', (s.width_mm && s.height_mm) ? `${formatInt(s.width_mm)} × ${formatInt(s.height_mm)} мм` : ''],
        ['Заполнение', s.fill],
        ['Режим', s.regime],
        ['Рамка по периметру', s.frame ? 'да' : 'нет'],
        ['Тираж', s.quantity ? `${formatInt(s.quantity)} шт.` : ''],
        ['Доп. услуги', extraServicesPriced(result)],
      ],
      copy: laserCopyContext,
    };
    if (!result.admin) return model;
    const a = result.admin || {}, dim = a.dimensions || {}, cost = a.cost || {}, pr = a.pricing || {};
    const qty = s.quantity || 0;
    const hourly = pr.hourly_rate || 0;
    const salesRows = [
      ['Материал', '', pr.material],
      ['База (приладка, минимум)', '', pr.base_fee],
      ['Время работы', `${formatMoney(dim.full_minutes)} мин × ${formatMoney(hourly)} ₽/час × ${formatInt(qty)}`, pr.time_amount],
    ];
    if (pr.min_order_applied) {
      const diff = Number(pr.raw_selling_price || 0) - (Number(pr.material || 0) + Number(pr.base_fee || 0) + Number(pr.time_amount || 0));
      if (diff > 0) salesRows.push(['Добор до минимума заказа', '', diff]);
    }
    salesRows.push(['Округление', '', pr.rounding]);
    if (Number(pr.logistics || 0) > 0) salesRows.push(['Доп. услуги', 'по себестоимости, без наценки', pr.logistics]);
    salesRows.push(['Налог', '', pr.tax]);
    const engraveNote = s.frame ? `гравировка с рамкой (+${formatMoney(dim.frame_markup_percent)} %)` : 'гравировка';
    model.notes = [`Машинное время ${formatMoney(dim.machine_minutes)} мин: ${engraveNote} ${formatMoney(dim.engrave_minutes)} + накладное ${formatMoney(dim.overhead_minutes)} + рез контура ${formatMoney(dim.cut_minutes)}; с руками ${formatMoney(dim.full_minutes)} мин.`];
    model.admin = {
      kpis: [
        ['Себестоимость', cost.total, unitCostText(cost.total, qty)],
        ['Оплата времени и прибыль', pr.labour_profit, `ставка ${formatMoney(hourly)} ₽/час`],
        ['Налог', pr.tax, percentText(pr.tax_rate_percentage)],
      ],
      costs: [{ title: 'Материал и станок', rows: [
        ['Материал', `${formatMoney(dim.area_cm2)} см² заготовки (с отходом)`, cost.material],
        ['Машинное время', `${formatMoney(dim.machine_minutes)} мин × станко-час`, cost.machine],
      ] }, { title: 'Доп. услуги', rows: (a.logistics || []).map(x => [x.name, x.description, x.cost]) }],
      costTotal: ['Итого себестоимость', `гравируемая зона ${formatMoney(dim.engrave_area_cm2)} см²`, cost.total],
      sales: salesRows,
      salesTotal: ['Цена реализации', '', pr.selling_price],
    };
    return model;
  }

  function renderLaserResult(result) {
    renderCalcResult(CALCULATORS.laser, result, laserModel(result));
  }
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
