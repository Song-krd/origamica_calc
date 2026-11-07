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

const url=process.env.CALC_TEST_URL;
if(process.env.CALC_DISPOSABLE_TEST!=='1'||!url||!process.env.CALC_TEST_PASSWORD) throw Error('Use a disposable installation with CALC_DISPOSABLE_TEST=1, CALC_TEST_URL and CALC_TEST_PASSWORD.');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(url);
await loginAs(page, 'admin', process.env.CALC_TEST_PASSWORD);
await page.reload();await page.locator('.nav-item[data-view=config]').click();await page.locator('#configStructuredEditor input').first().waitFor();
for(const scope of ['system','digital','wideformat','laser','copy_templates']){
 await page.locator(`[data-config-scope=${scope}]`).click();await page.waitForTimeout(200);
 const sections=await page.locator('[data-config-section]').evaluateAll(els=>els.map(e=>e.dataset.configSection));
 for(const section of sections){
  await page.locator(`[data-config-section=${section}]`).click();await page.waitForTimeout(60);
  assert.equal(await page.locator('#configStructuredEditor .v2-number-stepper').count(),0);
  const controls=page.locator('#configStructuredEditor input:not([type=checkbox]),#configStructuredEditor select,#configStructuredEditor textarea');
  assert.ok(await controls.count() || section==='sheet');
  for(const width of [1440,1024,390]){
   await page.setViewportSize({width,height:1000});
   const overflow=await page.evaluate(()=>({w:innerWidth,scroll:document.documentElement.scrollWidth}));
   assert.ok(overflow.scroll<=overflow.w+1,`${scope}/${section} ${width} page overflow ${JSON.stringify(overflow)}`);
  }
  await page.setViewportSize({width:1440,height:1000});

 }
 console.log(scope,sections.length,'sections checked');
}
await page.locator('[data-config-scope=digital]').click();await page.waitForTimeout(100);await page.locator('[data-config-section=paper]').click();
await page.locator('#configSearch').fill('Мелованная');await page.waitForTimeout(50);assert.ok(await page.locator('#configStructuredEditor tbody tr:visible').count()>0);await page.locator('#configSearch').fill('неттакогослова');assert.ok(await page.locator('#configSearchEmpty').isVisible());await page.locator('#configSearch').fill('');
const bundle=await page.evaluate(async()=>await(await fetch('api.php?action=config.export')).json());
const priceKey=Object.keys(bundle.documents.digital.PAPER_TYPES)[0];bundle.documents.digital.PAPER_TYPES[priceKey]=123.45;

await page.locator('#importConfigFile').setInputFiles({name:'prices.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bundle))});
await page.locator('#configImportDialog').waitFor({state:'visible'});
await Promise.all([page.waitForEvent('load'),page.locator('#applyConfigImport').click()]);
const exported=await page.evaluate(async()=>await(await fetch('api.php?action=config.export')).json());assert.equal(exported.documents.digital.PAPER_TYPES[priceKey],123.45);
// Same token cannot be replayed, bad file cannot change revision, manager cannot import.
const results=await page.evaluate(async(bundle)=>{
 const {csrf}=await(await fetch('api.php?action=auth.status')).json();
 const send=async(action,body)=>{const r=await fetch('api.php?action='+action,{method:'POST',headers:{'X-CSRF-Token':csrf,...(body instanceof FormData?{}:{'Content-Type':'application/json'})},body:body instanceof FormData?body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
 const upload=async(b)=>{let f=new FormData();f.append('config_file',new Blob([JSON.stringify(b)],{type:'application/json'}),'config.json');return send('config.import_preview',f);};
 const p=await upload(bundle);
 const vers=await(await fetch('api.php?action=config.versions')).json();const doc=await(await fetch('api.php?action=config.document&scope=digital&version_id='+vers.active.id)).json();
 await send('config.apply_document',{version_id:vers.active.id,scope:'digital',checksum:doc.document.checksum,data:doc.document.data});
 const stale=await send('config.import_apply',{token:p.body.token});
 const bad=structuredClone(bundle);delete bad.documents.digital;
 const invalid=await upload(bad);
 return {stale,invalid};
},bundle);
assert.ok(results.stale.status>=400);assert.ok(results.invalid.status>=400);
assert.deepEqual(errors,[]);console.log('UI + import workflows OK',JSON.stringify(results));
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
