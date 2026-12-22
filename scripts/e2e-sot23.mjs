import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';

const baseUrl=process.env.CIRCUIT_BASE_URL??'http://localhost:5173/';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[],modelResponses=new Set();
await page.addInitScript(()=>Object.defineProperty(window.crypto,'subtle',{configurable:true,value:undefined}));
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error'&&!message.text().includes('WebGL'))errors.push(message.text())});
page.on('response',response=>{const match=response.url().match(/\/models\/sot23-(3|4|5|6)\.glb/);if(match&&response.ok())modelResponses.add(Number(match[1]))});
try{
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__circuitExportState);
 await page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const request=indexedDB.open('circuit-studio-assets',1);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});
  const tx=db.transaction(['blobs','urls'],'readwrite'),url=new URL('/models/sot23-3.glb',location.href).href;
  tx.objectStore('blobs').put(new Blob(['stale cached GLB regression fixture']),'stale-sot23-test-hash');
  tx.objectStore('urls').put('stale-sot23-test-hash',url);
  await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();
 });
 const row=page.locator('.asset-card').filter({hasText:'SOT-23 Package'});
 await row.waitFor({state:'visible'});assert.equal(await row.count(),1);await row.click();
 await page.waitForFunction(()=>[...document.querySelectorAll('.sot23-properties .section-title')].some(node=>node.textContent?.includes('PINS')));
 await page.waitForFunction(async()=>{
  const url=new URL('/models/sot23-3.glb',location.href).href;
  const db=await new Promise((resolve,reject)=>{const request=indexedDB.open('circuit-studio-assets',1);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});
  const hash=await new Promise((resolve,reject)=>{const request=db.transaction('urls').objectStore('urls').get(url);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});db.close();
  return hash!=='stale-sot23-test-hash';
 });
 const variant=page.getByRole('combobox',{name:'SOT-23 package variant'});
 await variant.waitFor({state:'visible'});
 await page.getByRole('button',{name:'Fit selected component'}).click();
 await page.waitForTimeout(300);
 await page.getByLabel('SOT-23 component name').fill('MOSFET fixture');
 await page.getByLabel('SOT-23 part number').fill('2N7002');
 await page.getByLabel('Reference designator').fill('Q8');
 await page.getByLabel('SOT-23 top marking').fill('2N7');
 await page.getByLabel('SOT-23 pin 1 label').fill('GATE');
 await page.getByLabel('SOT-23 pin 1 electrical type').fill('input');
 const defaultFields=async()=>{
  await page.getByLabel('SOT-23 component name').fill('SOT-23 Package');
  await page.getByLabel('SOT-23 part number').fill('');
  await page.getByLabel('Reference designator').fill('');
  await page.getByLabel('SOT-23 top marking').fill('');
  await page.getByLabel('SOT-23 pin 1 label').fill('1');
  await page.getByLabel('SOT-23 pin 1 electrical type').fill('unspecified');
 };
 await defaultFields();
 for(const [index,name] of ['SOT-23-3','SOT-23-4','SOT-23-5','SOT-23-6'].entries()){
  const expectedPinCount=index+3;
  if(index>0){const modelLoaded=page.waitForResponse(response=>response.url().includes(`/models/sot23-${expectedPinCount}.glb`)&&response.ok());await variant.selectOption(name);await modelLoaded}
  else await variant.selectOption(name);
  await page.waitForFunction(expected=>{
   const heading=[...document.querySelectorAll('.section-title')].find(item=>item.textContent?.includes('PINS'));
   return heading?.textContent?.includes(String(Number(expected.at(-1))));
  },name);
  await page.waitForFunction(()=>{let loaded=false;window.__circuitExportState.scene.traverse(item=>{if(item.userData.cadVisual&&item.userData.modelId==='sot23-package')loaded=true});return loaded});
  await page.waitForTimeout(350);
  await page.getByRole('button',{name:'Fit selected component'}).click();
  await page.waitForTimeout(250);
  await page.getByLabel('SOT-23 component name').fill('MOSFET fixture');
  await page.getByLabel('SOT-23 part number').fill('2N7002');
  await page.getByLabel('Reference designator').fill('Q8');
  await page.getByLabel('SOT-23 top marking').fill('2N7');
  await page.getByLabel('SOT-23 pin 1 label').fill('GATE');
  await page.getByLabel('SOT-23 pin 1 electrical type').fill('input');
  for(let zoom=0;zoom<10;zoom++){
   await page.locator('.zoom-controls button').first().click();
   await page.waitForTimeout(80);
  }
  assert.equal((await variant.inputValue()),name);
  assert.equal((await page.locator('.sot23-properties .section-title').nth(1).textContent()).trim(),`PINS · ${expectedPinCount}`);
  assert.equal(await page.getByLabel('SOT-23 top marking').inputValue(),'2N7');
  assert.equal(await page.getByLabel('SOT-23 pin 1 label').inputValue(),'GATE');
  assert.equal(await page.getByLabel('SOT-23 pin 1 electrical type').inputValue(),'input');
  await defaultFields();
  await page.waitForTimeout(250);
  await page.screenshot({path:`artifacts/sot23-${index+3}-inspection.png`,fullPage:false});
  await page.getByRole('button',{name:'Top',exact:true}).click();
  for(let zoom=0;zoom<10;zoom++){await page.locator('.zoom-controls button').first().click();await page.waitForTimeout(80)}
  await page.screenshot({path:`artifacts/sot23-${index+3}-top.png`,fullPage:false});
 }
 assert.deepEqual([...modelResponses].sort(),[3,4,5,6]);
 assert.deepEqual(errors,[]);
 console.log('PASS SOT-23 browser regression: one Parts Bin entry, four source-specific models/pin counts, editable component/pin data and marking, no browser errors. Perspective and top screenshots are saved under artifacts/.');
}finally{await browser.close()}
