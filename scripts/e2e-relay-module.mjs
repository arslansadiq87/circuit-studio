import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try {
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(process.env.CIRCUIT_BASE_URL??'http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__circuitExportState);
 const storeUrl=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name).find(u=>u.includes('/src/store.ts')));
 await page.evaluate(async url=>{const {useEditor}=await import(url);const s=useEditor.getState();s.loadProject({...s.project,components:[],wires:[]})},storeUrl);
 await page.locator('.asset-card').filter({hasText:'Relay Module'}).click();
 await page.waitForFunction(()=>{let found=false;window.__circuitExportState.scene.traverse(o=>{if(o.userData?.cadVisual&&o.userData.modelId==='relay-module-4-channel')found=true});return found},{},{timeout:90000});
 const result=await page.evaluate(async url=>{const {useEditor}=await import(url);const s=useEditor.getState();s.requestCamera('fit-selected');let meshes=0;window.__circuitExportState.scene.traverse(o=>{if(o.userData?.cadVisual&&o.userData.modelId==='relay-module-4-channel')o.traverse(c=>{if(c.isMesh)meshes++})});return {component:s.project.components[0],meshes}},storeUrl);
 await page.waitForTimeout(1500);await mkdir('artifacts/relay-module-review',{recursive:true});await page.screenshot({path:'artifacts/relay-module-review/workspace.png'});
 assert.equal(result.meshes,154);assert.equal(result.component.pins.length,18);await page.evaluate(async url=>{const {useEditor}=await import(url);useEditor.getState().setMode('wire')},storeUrl);
 const setView=async side=>{await page.evaluate(side=>{const state=window.__circuitExportState,root=state.scene.__r3f.root.getState(),controls=root.controls;controls.enableDamping=false;controls.target.set(0,0,7);state.camera.up.set(0,0,1);state.camera.position.set(side===1?25:-25,side*105,62);state.camera.lookAt(controls.target);controls.update();root.invalidate()},side);await page.waitForTimeout(500)};
 for(const side of [-1,1]){await setView(side);await page.screenshot({path:`artifacts/relay-module-review/pins-${side===1?'output':'control'}.png`})}
 assert.equal(await page.locator(`[data-component-id="${result.component.id}"][data-pin-id]`).count(),18);
 await page.evaluate(async url=>{const {useEditor}=await import(url);const s=useEditor.getState(),relay=s.project.components[0];const {makeScrewTerminalComponent}=await import('/src/screwTerminal.ts');const a={...makeScrewTerminalComponent('control',6),position:[0,-50,0],rotation:[0,0,0]},b={...makeScrewTerminalComponent('output',12),position:[20,50,0],rotation:[0,0,180]};const pins=['DC+','DC-','IN1','IN4','CH1_NO','CH1_COM','CH4_NC'];const colors=['#ff3333','#222222','#e7d625','#26b6d9','#ff9d30','#f5e8d0','#44cc66'];s.loadProject({...s.project,components:[relay,a,b],wires:pins.map((pinId,i)=>({id:`review-${i}`,from:{componentId:relay.id,pinId},to:{componentId:i<4?a.id:b.id,pinId:`T${i<4?i+1:(i-4)*5+1}_FRONT`},color:colors[i],diameter:1,label:pinId,curvature:12,routeMode:'auto'}))});s.select(relay.id);s.setMode('select')},storeUrl);
 await page.waitForTimeout(900);
 for(const mode of ['auto','clean','straight','orthogonal','manual']){await page.evaluate(async ({url,mode})=>{const {useEditor}=await import(url);const s=useEditor.getState();s.updateAllWireRoutes(mode);if(mode==='manual')for(const w of s.project.wires){const sign=w.from.pinId.startsWith('CH')?1:-1;const pin=s.project.components[0].pins.find(p=>p.id===w.from.pinId);s.updateWire(w.id,{bendPoints:[[pin.localPosition[0],sign*36,10]]})}}, {url:storeUrl,mode});await page.waitForTimeout(500);for(const side of [-1,1]){await setView(side);await page.screenshot({path:`artifacts/relay-module-review/wires-${mode}-${side===1?'output':'control'}.png`})}}
 await page.evaluate(async url=>{const {useEditor}=await import(url);const s=useEditor.getState();s.updateAllWireRoutes('auto');s.updateComponent(s.project.components[0].id,{position:[8,3,0],rotation:[0,0,25]})},storeUrl);
 await page.waitForFunction(async url=>{const {useEditor}=await import(url);const s=useEditor.getState(),relay=s.project.components[0];let checked=0,valid=true;window.__circuitExportState.scene.traverse(o=>{if(!o.userData?.wireVisual)return;const wire=s.project.wires.find(w=>w.id===o.userData.wireId);const pin=relay.pins.find(p=>p.id===wire.from.pinId),[x,y,z]=pin.localPosition,angle=relay.rotation[2]*Math.PI/180;const expected=[x*Math.cos(angle)-y*Math.sin(angle)+relay.position[0],x*Math.sin(angle)+y*Math.cos(angle)+relay.position[1],z+relay.position[2]];const tip=o.geometry.parameters.path.getPoint(0).toArray();valid&&=Math.hypot(...tip.map((n,i)=>n-expected[i]))<.001;checked++});return valid&&checked===7},storeUrl);
 await setView(-1);await page.screenshot({path:'artifacts/relay-module-review/wires-moved-rotated.png'});
 assert.deepEqual(errors,[]);console.log(JSON.stringify({name:result.component.name,dimensions:result.component.dimensions,meshes:result.meshes,errors},null,2));
}finally{await browser.close()}

