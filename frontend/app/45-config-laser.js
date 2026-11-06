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
    return `<div class="config-clean-grid">${fields.join('')}</div>`;
  }

  function renderLaserRates() {
    const num = (label, key, unit, help = '') => cleanField(label, LASER_CALC(key), {kind:'number', unit, help});
    return cleanCard('Цена изделия', laserGrid([
      num('Ставка времени', 'hourly_rate', '₽/час', 'Труд + станок + прибыль. Умножается на полное время изделия.'),
      num('База на изделие', 'base_fee', '₽', 'Приладка, добавляется к каждому изделию.'),
      num('Минимальная стоимость заказа', 'min_order', '₽'),
      num('Шаг округления цены', 'selling_round_step', '₽', 'Цена заказа округляется вверх до шага.'),
    ]), 'цена/шт = материал + база + полное время (ч) × ставка; заказ = макс(минимум, цена/шт × тираж).')
    + cleanCard('Время', laserGrid([
      num('Руки на изделие', 'handling_minutes', 'мин', 'Укладка, снятие, очистка — в полное время, не в машинное.'),
      num('Накладное машинное время', 'job_overhead_minutes', 'мин', 'Фокусировка, позиционирование на каждое изделие.'),
      num('Скорость реза контура', 'cut_speed_cm_min', 'см/мин', 'Для опции рамки: периметр / скорость.'),
    ]), 'Машинное время = площадь гравировки / производительность режима + накладное + рез.')
    + cleanCard('Материал и себестоимость', laserGrid([
      num('Отход материала', 'waste_percent', '%', 'Материал на изделие делится на (1 − отход).'),
      num('Станко-час для себестоимости', 'machine_hour_cost', '₽/час', 'Себестоимость = материал + машинное время × станко-час.'),
      cleanField('Ставка налога', ['TAX_RATE'], {kind:'number', ratio:true, unit:'%', help:'Вычитается из выручки при расчёте прибыли, к цене клиента не прибавляется.'}),
    ]))
    + cleanCard('Калибровка', laserGrid([
      cleanField('Откалибровано по замерам станка', LASER_CALC('calibrated'), {kind:'bool'}),
    ]), 'Отметка для себя: производительность режимов и скорость реза уточнены замерами.');
  }

  function renderLaserRegimes() {
    const rows = (state.configEditorData.regimes || []).map((r, i) => {
      const p = ['regimes', i];
      return [cleanConfigInput([...p,'label']), cleanConfigInput([...p,'rate_cm2_min'], {kind:'number'}), `<code>${escapeHtml(r.id || '')}</code>`, laserButton('delete-row','Удалить',p,true)];
    });
    return cleanCard('Режимы качества', laserTable(['Название','Производительность, см²/мин','Код',''], rows),
      'Производительность — сколько см² гравируемой зоны станок проходит за минуту. Чем точнее режим (выше DPI), тем она ниже.',
      laserButton('add-regime','Добавить режим',['regimes']));
  }

  function renderLaserFill() {
    const rows = (state.configEditorData.fill_levels || []).map((f, i) => {
      const p = ['fill_levels', i];
      return [cleanConfigInput([...p,'label']), cleanConfigInput([...p,'coverage'], {kind:'number', ratio:true}), `<code>${escapeHtml(f.id || '')}</code>`, laserButton('delete-row','Удалить',p,true)];
    });
    return cleanCard('Уровни заполнения', laserTable(['Название','Доля площади, %','Код',''], rows),
      'Какая доля изделия занята гравируемой зоной. Площадь гравировки = площадь изделия × доля.',
      laserButton('add-fill','Добавить уровень',['fill_levels']));
  }

  function renderLaserMaterials() {
    const rows = (state.configEditorData.materials || []).map((m, i) => {
      const p = ['materials', i];
      const area = Number(m.sheet_width_mm) / 10 * Number(m.sheet_height_mm) / 10;
      const perCm2 = area > 0 ? Number(m.sheet_price) / area : 0;
      return [
        cleanConfigInput([...p,'label']),
        cleanConfigInput([...p,'group']),
        cleanConfigInput([...p,'sheet_width_mm'], {kind:'number'}),
        cleanConfigInput([...p,'sheet_height_mm'], {kind:'number'}),
        cleanConfigInput([...p,'sheet_price'], {kind:'number'}),
        `<span class="hint">${perCm2 ? formatMoney(perCm2) : '—'}</span>`,
        laserButton('delete-row','Удалить',p,true),
      ];
    });
    return cleanCard('Материалы', laserTable(['Название','Группа','Ширина листа, мм','Высота листа, мм','Цена листа, ₽','₽/см²',''], rows),
      'Цена материала на изделие = площадь × (цена листа / площадь листа) / (1 − отход). «За см²» пересчитывается после сохранения.',
      laserButton('add-material','Добавить материал',['materials']));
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
    + cleanCard('Постобработка', laserGrid([
      cleanField('Подпись опции рамки', ['frame','label'], {kind:'string'}),
    ]));
  }

  function renderLaserConfig() {
    const renderers = { rates:renderLaserRates, regimes:renderLaserRegimes, fill:renderLaserFill, materials:renderLaserMaterials, limits:renderLaserLimits };
    return (renderers[state.configUiSection] || renderLaserRates)();
  }

  function bindLaserConfigActions() {
    if (state.configEditorScope !== 'laser') return;
    const root = $('#configStructuredEditor');
    for (const btn of $$('[data-laser-action]', root)) btn.addEventListener('click', () => {
      if (!state.configEditorEditable) return;
      const action = btn.dataset.laserAction, path = configDecodePath(btn.dataset.laserPath);
      const list = () => { if (!Array.isArray(configGet(path))) configSet(path, []); return configGet(path); };
      if (action === 'add-regime') list().push({ id:laserId('regime'), label:'Новый режим', rate_cm2_min:5 });
      else if (action === 'add-fill') list().push({ id:laserId('fill'), label:'Новый уровень', coverage:0.5 });
      else if (action === 'add-material') list().push({ id:laserId('material'), label:'Новый материал', group:'Пластик', sheet_width_mm:1200, sheet_height_mm:600, sheet_price:0 });
      else if (action === 'delete-row') {
        const parent = configGet(path.slice(0, -1));
        if (Array.isArray(parent) && parent.length <= 1) { flash('Должна остаться хотя бы одна позиция — иначе калькулятор не сможет считать.', 'error'); return; }
        if (!confirm(`Удалить «${configGet([...path,'label']) || 'позицию'}»? Изменения вступят в силу после сохранения.`)) return;
        configDelete(path);
      } else return;
      renderStructuredConfig();
      configMarkDirty();
    });
  }

