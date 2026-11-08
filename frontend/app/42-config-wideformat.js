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
    // Done here (before the "original" snapshot), not during render, so opening a tab is not seen as an edit.
    for (const supplier of Object.values(data.suppliers || {})) {
      if (supplier && typeof supplier === 'object' && (!supplier.priority_by_module || Array.isArray(supplier.priority_by_module))) supplier.priority_by_module = {};
    }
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
    return `${cleanCard('Округление', `<div class="config-clean-grid two">${cleanField('Округление себестоимости', ['calculation','cost_round_step'], {kind:'number',unit:'₽'})}${cleanField('Округление клиентской цены', ['calculation','selling_round_step'], {kind:'number',unit:'₽'})}${cleanField('Максимальное количество', ['calculation','max_quantity'], {kind:'number',unit:'шт.'})}</div>`, 'Налог задаётся один для всех модулей: «Настройки системы → Налоги».')}${cleanCard('Градации наценки', renderMarkupTable(['calculation','markup_thresholds']), 'Процент каждого диапазона применяется только к части себестоимости внутри него.', markupAddButton())}`;
  }

