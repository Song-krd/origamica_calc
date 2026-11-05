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

