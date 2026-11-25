  function renderNotepadConfig() {
    const cover = paperPicker(['NOTEPAD_OPTIONS','coverPaperTypes'], 'inline');
    const block = paperPicker(['NOTEPAD_OPTIONS','blockPaperTypes'], 'inline');
    return cleanCard('Бумага обложки и подложки', cover, 'Отметьте бумагу, которую можно выбрать для обложки и подложки.')
      + cleanCard('Бумага блока', block, 'Отметьте бумагу для блока. Новые позиции добавляются в разделе «Бумага».');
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

