const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');

// С 2.30.0 вход всегда личный: менеджер — CALC_TEST_MANAGER_LOGIN / CALC_TEST_MANAGER_PASSWORD,
// администратор — логин admin и CALC_TEST_PASSWORD.
const MANAGER_LOGIN = process.env.CALC_TEST_MANAGER_LOGIN || 'manager';
const MANAGER_PASSWORD = process.env.CALC_TEST_MANAGER_PASSWORD || '';
async function loginAs(page, login, pass) {
  const status = await page.evaluate(async ([login, pass]) => {
    const reply = await fetch('api.php?action=access.login', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ login, password: pass }) });
    return reply.status;
  }, [login, pass]);
  if (status !== 200) throw new Error(`Login ${login} failed: ${status}`);
  await page.reload();
}

if (process.env.CALC_DISPOSABLE_TEST !== '1' || !process.env.CALC_TEST_URL || !process.env.CALC_TEST_PASSWORD) throw Error('Requires a disposable installation with CALC_DISPOSABLE_TEST=1, CALC_TEST_URL and CALC_TEST_PASSWORD.');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(process.env.CALC_TEST_URL);
 await loginAs(page, 'admin', process.env.CALC_TEST_PASSWORD);
 await page.reload();await page.locator('.nav-item[data-view=config]').click();await page.locator('#configStructuredEditor input').first().waitFor();
 await page.locator('[data-config-scope=wideformat]').click();await page.locator('#wideSupplierPicker').waitFor();
 const field=p=>page.locator('[data-path="'+encodeURIComponent(JSON.stringify(p))+'"]');
 const action=a=>page.locator('[data-wide-action="'+a+'"]');
 const save=async()=>{const pending=page.waitForResponse(r=>r.url().includes('action=config.apply_document'));await page.locator('#saveConfigBtn').click();const response=await pending;const result=await response.json();assert.equal(response.status(),200,JSON.stringify(result));await page.waitForFunction(()=>!document.querySelector('#view-config').inert);};
 await action('add-supplier').click();const sid=await page.locator('#wideSupplierPicker').inputValue();
 await field(['suppliers',sid,'name']).fill('Новая типография');await field(['suppliers',sid,'enabled']).check();await field(['suppliers',sid,'priority']).fill('1');await save();
 for(const mod of ['plenka','banner','other','stickers']){
  await page.locator('[data-config-section='+mod+']').click();await action('add-material').click();
  const mid=await page.locator('#wideMaterialPicker').inputValue(),mp=['modules',mod,'materials',mid];
  await field([...mp,'name']).fill('Тестовый материал '+mod);await field([...mp,'enabled']).check();
  await action('add-offer').click();const op=[...mp,'offers',0];
  await field([...op,'supplier_id']).selectOption(sid);await field([...op,'enabled']).check();
  const q=await page.locator('[data-wide-quality-path] option').nth(1).getAttribute('value');
  await page.locator('[data-wide-quality-path]').selectOption(q);
  await field([...op,'print','price_m2',q]).fill('555');
  await field([...op,'print','waste_price_m2']).fill('20');
  await field([...op,'tech','roll_widths']).fill('1270, 1600');
  await save();
  const result=await page.evaluate(async({mod,mid,q})=>{
   const {csrf}=await(await fetch('api.php?action=auth.status')).json();
   const r=await fetch('api.php?action=calculator.calculate',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({module:mod==='plenka'?'film':mod,params:{material_id:mid,quality_id:q,width_mm:500,height_mm:500,quantity:1,print_area_m2:1,sticker_width_mm:50,sticker_height_mm:50}})});
   return {status:r.status,body:await r.json()};
  },{mod,mid,q});
  assert.equal(result.status,200,JSON.stringify(result));assert.ok(JSON.stringify(result.body).includes('Новая типография'));
  console.log(mod,'new supplier/material calculation OK');
  await action('duplicate-material').click();const duplicate=await page.locator('#wideMaterialPicker').inputValue();assert.notEqual(duplicate,mid);await save();
  await action('delete-material').click();await save();
  await page.locator('#wideMaterialPicker').selectOption(mid);
  
  // Verify delete optional override works when its object does not exist too.
  await action('delete-quality').first().click();await field([...op,'enabled']).uncheck();await save();
  await page.locator('[data-wide-quality-path]').selectOption(q);
  await field([...op,'print','price_m2',q]).fill('777');await save();
  assert.equal(await field([...op,'print','price_m2',q]).inputValue(),'777');
  await action('delete-offer').click();await save();
 }
 await page.locator('[data-config-section=operations]').click();
 await page.locator('#wideProfilePicker').selectOption('plenka_default');
 await field(['price_profiles','plenka_default','laminaciya','mat_gloss','variants',1,'supplier_id']).selectOption(sid);
 await save();
 await action('add-lamination').click();await action('add-variant').last().click();
 const variantRow=page.locator('.config-clean-card').filter({has:page.locator('h3', {hasText:'Новый вид ламинации'})}).locator('tbody tr').last();await variantRow.locator('select').selectOption(sid);
 await variantRow.locator('input[type=text]').first().fill('Тестовая ламинация');
 await variantRow.locator('input[type=number]').fill('333');
 await variantRow.locator('input[type=text]').last().fill('1200, 1500');await save();
 
 await action('delete-lamination').last().click();await save();
 await action('add-variant').first().click();
 const existingCard=page.locator('.config-clean-card').filter({has:page.locator('h3',{hasText:'Мат/глянец'})});
 await existingCard.locator('tbody tr').last().locator('select').selectOption(sid);
 await page.locator('[data-wide-tariff-path]').first().selectOption(sid);await save();
 await page.locator('[data-config-section=plenka]').click();
 await action('add-offer').click();
 await page.locator('.wide-offer select[data-config-input]').last().selectOption(sid);await save();
 await page.locator('[data-config-section=suppliers]').click();await page.locator('#wideSupplierPicker').selectOption(sid);await action('delete-supplier').click();await save();
 assert.equal(await page.locator('#wideSupplierPicker option[value="'+sid+'"]').count(),0);
 const cleaned=await page.evaluate(async()=>await(await fetch('api.php?action=config.export')).json());
 assert.ok(!JSON.stringify(cleaned.documents.wideformat).includes(sid),'Cascade must remove every supplier reference');
 for(const section of ['suppliers','plenka','banner','other','stickers','operations','technology','deadlines']){
  await page.locator('[data-config-section='+section+']').click();
  for(const width of [390,1024,1440]){
   await page.setViewportSize({width,height:1000});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),section+' overflow '+width);
  }
 }
 assert.deepEqual(errors,[]);console.log('Wide catalogue CRUD OK');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
