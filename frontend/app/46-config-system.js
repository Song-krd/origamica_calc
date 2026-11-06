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
