import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const directory='artifacts/relay-family-review';await mkdir(directory,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(process.env.CIRCUIT_BASE_URL??'http://localhost:5173/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__circuitExportState);
 const storeUrl=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name).find(u=>u.includes('/src/store.ts')));
 await page.evaluate(async url=>{const {useEditor}=await import(url);const s=useEditor.getState();s.loadProject({...s.project,components:[],wires:[]})},storeUrl);
 const card=page.locator('.asset-card').filter({hasText:'Relay Module'});assert.equal(await card.count(),1);await card.click();
 const countSelect=page.getByLabel('Relay channel count',{exact:true}),layoutSelect=page.getByLabel('Relay layout',{exact:true});
 await countSelect.waitFor();
 const waitVisual=async(count,rows)=>page.waitForFunction(({count,rows})=>{let found=false;window.__circuitExportState.scene.traverse(o=>{if(!o.userData?.cadVisual||o.userData.modelId!=='relay-module-4-channel')return;if(count===4&&rows===1){let meshes=0;o.traverse(c=>{if(c.isMesh)meshes++});found=meshes===154}else found=o.userData.relayChannelCount===count&&o.userData.relayRows===rows});return found},{count,rows},{timeout:90000});
 const camera=async(side,includeWires=false)=>{await page.evaluate(async ({url,side,includeWires})=>{const {useEditor}=await import(url);const [width,depth]=useEditor.getState().project.components[0].dimensions;const state=window.__circuitExportState,root=state.scene.__r3f.root.getState(),controls=root.controls;controls.enableDamping=false;controls.target.set(0,0,6);const distance=Math.max(width*.84,depth*1.26,70)*(includeWires?(width>100?1.2:1.55):1);state.camera.up.set(0,0,1);state.camera.position.set(side*distance*.18,side*distance,distance*.94);state.camera.lookAt(controls.target);controls.update();root.invalidate()}, {url:storeUrl,side,includeWires});await page.waitForTimeout(350)};
 for(let count=1;count<=16;count++){
  await countSelect.selectOption(String(count));const rows=count>8?2:1;await waitVisual(count,rows);
  const state=await page.evaluate(async url=>{const {useEditor}=await import(url);const c=useEditor.getState().project.components[0];return {pins:c.pins.length,count:c.relayModule.channelCount,dimensions:c.dimensions}},storeUrl);assert.equal(state.pins,4*count+2);assert.equal(state.count,count);
  if([1,2,4,6,8,12,16].includes(count))for(const side of [-1,1]){await camera(side);await page.screenshot({path:`${directory}/${count}ch-${side===1?'outputs':'controls'}.png`})}
  console.log(`${count} channels, ${rows} rows, ${state.pins} terminals`);
 }
 await layoutSelect.selectOption('single-row');await waitVisual(16,1);await camera(1);await page.screenshot({path:`${directory}/16ch-single-row.png`});
 await countSelect.selectOption('4');await waitVisual(4,1);await layoutSelect.selectOption('two-rows');await waitVisual(4,2);await camera(-1);await page.screenshot({path:`${directory}/4ch-two-rows.png`});
 await layoutSelect.selectOption('automatic');await waitVisual(4,1);
 for(const count of [1,6,12,16]){
  await page.evaluate(async ({url,count})=>{const {useEditor}=await import(url);const {relayModuleComponent}=await import('/src/relayModule.ts');const {makeScrewTerminalComponent}=await import('/src/screwTerminal.ts');const s=useEditor.getState(),relay=relayModuleComponent('review-relay',count);const [width,depth]=relay.dimensions;const rows=count>8?2:1;
   const control={...makeScrewTerminalComponent('control',4),position:rows===2?[width/2+21,-4,0]:[0,-depth/2-25,0],rotation:rows===2?[0,0,-90]:[0,0,180]},out1={...makeScrewTerminalComponent('out1',3),position:[0,depth/2+23,0],rotation:[0,0,0]},out2={...makeScrewTerminalComponent('out2',3),position:[0,-depth/2-23,0],rotation:[0,0,180]};
   const connections=[['DC+',control,'T1_FRONT'],['DC-',control,'T2_FRONT'],['IN1',control,'T3_FRONT'],[`CH1_NO`,out1,'T1_FRONT'],[`CH${count}_NC`,rows===2?out2:out1,'T2_FRONT']];if(count>1)connections.push([`IN${count}`,control,'T4_FRONT']);
   const colors=['#ef4141','#242424','#f5d240','#fd9941','#57d271','#44bce5'];const wires=connections.map(([pinId,target,targetPin],i)=>({id:`wire-${i}`,from:{componentId:relay.id,pinId},to:{componentId:target.id,pinId:targetPin},color:colors[i],diameter:1,label:pinId,curvature:12,routeMode:'auto'}));s.loadProject({...s.project,components:[relay,control,out1,...(rows===2?[out2]:[])],wires});s.select(relay.id);
  },{url:storeUrl,count});await waitVisual(count,count>8?2:1);
  await page.waitForFunction(async url=>{const {useEditor}=await import(url);const s=useEditor.getState(),relay=s.project.components[0];let found=0,valid=true;window.__circuitExportState.scene.traverse(o=>{if(!o.userData?.wireVisual)return;const wire=s.project.wires.find(w=>w.id===o.userData.wireId);if(!wire){valid=false;return}const pin=relay.pins.find(p=>p.id===wire.from.pinId);const tip=o.geometry.parameters.path.getPoint(0).toArray();valid&&=Math.hypot(...tip.map((v,i)=>v-pin.localPosition[i]))<.001;found++});return valid&&found===s.project.wires.length},storeUrl,{timeout:90000});
  for(const side of [-1,1]){await camera(side,true);await page.screenshot({path:`${directory}/${count}ch-wires-${side===1?'outputs':'controls'}.png`})}
 }
 const saved=await page.evaluate(async url=>{const {useEditor}=await import(url);const {savePortable,openProject}=await import('/src/projectFiles.ts');const s=useEditor.getState(),before=s.project;const blob=await savePortable(before);const restored=await openProject(new File([blob],'relay-family.circuit-studio'));s.loadProject(restored);return {config:restored.components[0].relayModule,wires:restored.wires.map(w=>w.id),expected:before.wires.map(w=>w.id),hashes:restored.components.map(c=>c.geometry?.modelContentHash),expectedHashes:before.components.map(c=>c.geometry?.modelContentHash)}},storeUrl);assert.equal(saved.config.channelCount,16);assert.deepEqual(saved.wires,saved.expected);assert.deepEqual(saved.hashes,saved.expectedHashes);await waitVisual(16,2);
 // Cancel the warning first, then explicitly accept; verify undo restores wires.
 page.once('dialog',dialog=>dialog.dismiss());await countSelect.selectOption('1');assert.equal(await countSelect.inputValue(),'16');
 page.once('dialog',dialog=>dialog.accept());await countSelect.selectOption('1');await waitVisual(1,1);
 await page.evaluate(async url=>{const {useEditor}=await import(url);useEditor.getState().undo()},storeUrl);await waitVisual(16,2);assert.equal(await countSelect.inputValue(),'16');
 assert.deepEqual(errors,[]);console.log('All selectable counts rendered, layouts switched, wire endpoints verified, removal confirmation and undo passed.');
}finally{await browser.close()}
