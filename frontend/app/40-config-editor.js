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

