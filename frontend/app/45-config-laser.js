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
    ]), 'Машинное время = площадь гравировки × время 1 см² режима (с рамкой — плюс наценка рамки) + накладное + периметр / скорость реза.')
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
  // Время 1 см², мин. Старые прайсы хранят производительность rate_cm2_min (см²/мин) —
  // при открытии редактора она переводится в minutes_per_cm2 (см. laserNormalizeRegimes).
  const laserMinutesPerCm2 = r => {
    const minutes = Number(r?.minutes_per_cm2);
    if (minutes > 0) return minutes;
    const rate = Number(r?.rate_cm2_min);
    return rate > 0 ? 1 / rate : 0;
  };
  function laserNormalizeRegimes() {
    for (const r of state.configEditorData?.regimes || []) {
      if (!r || typeof r !== 'object' || Number(r.minutes_per_cm2) > 0) continue;
      const minutes = laserMinutesPerCm2(r);
      if (minutes > 0) { r.minutes_per_cm2 = Math.round(minutes * 10000) / 10000; delete r.rate_cm2_min; }
    }
  }
  const laserFillArea = f => { const c = Number(f?.coverage); return c > 0 ? LASER_SAMPLE.w / 10 * LASER_SAMPLE.h / 10 * c : 0; };
  const laserFmt = (n, digits = 2) => n ? n.toLocaleString('ru-RU', { maximumFractionDigits:digits }) : '—';

  function laserDerivedText(kind, index) {
    const data = state.configEditorData || {};
    if (kind === 'per-cm2') { const v = laserMaterialDerived(data.materials?.[index]).perCm2; return v ? laserFmt(v, 3) + ' ₽/см²' : 'Введите размер и цену листа'; }
    if (kind === 'sample') { const v = laserMaterialDerived(data.materials?.[index]).sample; return v ? `${LASER_SAMPLE.label.toLowerCase()} — ${formatMoney(v)} ₽` : ''; }
    if (kind === 'rate') { const v = laserMinutesPerCm2(data.regimes?.[index]); return v ? laserFmt(100 * v, 1) + ' мин' : '—'; }
    if (kind === 'fill') { const v = laserFillArea(data.fill_levels?.[index]); return v ? laserFmt(v, 1) + ' см²' : '—'; }
    return '—';
  }
  const laserDerived = (kind, index) => `<span class="laser-derived" data-laser-derived="${kind}" data-laser-index="${index}">${escapeHtml(laserDerivedText(kind, index))}</span>`;

  function refreshLaserDerived(root) {
    for (const el of $$('[data-laser-derived]', root)) el.textContent = laserDerivedText(el.dataset.laserDerived, Number(el.dataset.laserIndex));
  }

  function laserIndexes(list) { return (list || []).map((_, i) => i); }

  function renderLaserRegimes() {
    laserNormalizeRegimes();
    const list = state.configEditorData.regimes || [], all = laserIndexes(list);
    const rows = list.map((r, i) => {
      const p = ['regimes', i];
      return [cleanConfigInput([...p,'label']), cleanConfigInput([...p,'minutes_per_cm2'], {kind:'number'}), laserDerived('rate', i), laserRowActions(p, all)];
    });
    return cleanCard('Режимы качества', laserTable(['Название','Время на 1 см², мин','100 см² гравировки',''], rows),
      'Время на 1 см² — за сколько минут станок гравирует 1 см² гравируемой зоны. Чем точнее режим (выше DPI), тем оно больше. Порядок строк — порядок в калькуляторе.',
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
      if (action === 'add-regime') { const l = list(); l.push({ id:laserId('regime'), label:'Новый режим', minutes_per_cm2:0.2 }); focusPath = ['regimes', l.length - 1, 'label']; }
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
