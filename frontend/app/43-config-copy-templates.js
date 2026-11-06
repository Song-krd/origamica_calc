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

