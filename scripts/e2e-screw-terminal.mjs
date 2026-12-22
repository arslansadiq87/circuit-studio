import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';

const baseUrl=process.env.CIRCUIT_BASE_URL??'http://localhost:5173/';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error'&&!message.text().includes('WebGL'))errors.push(message.text())});
await mkdir('artifacts/screw-terminal-review',{recursive:true});
try{
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__circuitExportState);
 const storeUrl=await page.evaluate(()=>performance.getEntriesByType('resource').map(entry=>entry.name).find(url=>url.includes('/src/store.ts')));
 await page.evaluate(async url=>{
  const [{useEditor},{makeScrewTerminalComponent}]=await Promise.all([import(url),import('/src/screwTerminal.ts')]);
  const component=makeScrewTerminalComponent('review-j1',1);useEditor.getState().loadProject({...useEditor.getState().project,components:[component],wires:[]});useEditor.getState().select(component.id);
 },storeUrl);
 await page.locator('.asset-card').filter({hasText:'Screw Terminal Block'}).waitFor({state:'visible'});
 for(const count of [1,2,3,5,10,20]){
  await page.evaluate(async ({url,count})=>{const [{useEditor},{makeScrewTerminalComponent}]=await Promise.all([import(url),import('/src/screwTerminal.ts')]);const component=makeScrewTerminalComponent('review-j1',count);useEditor.getState().loadProject({...useEditor.getState().project,components:[component],wires:[]});useEditor.getState().select(component.id);useEditor.getState().requestCamera('fit-selected')},{url:storeUrl,count});
  await page.waitForFunction(expected=>{let loaded=false;window.__circuitExportState.scene.traverse(object=>{if(object.userData?.cadVisual&&object.userData.modelId==='screw-terminal-block')loaded=true});return loaded&&document.querySelector('[aria-label="Screw terminal pin count"]')?.value===String(expected)},count);
  const meshes=await page.evaluate(()=>{let found,count=0;window.__circuitExportState.scene.traverse(object=>{if(object.userData?.cadVisual&&object.userData.modelId==='screw-terminal-block')found=object;if(object.name==='HOUSING')count++});return found?count:0});assert.equal(meshes,count,`Expected ${count} shared CAD housing instances, found ${meshes}`);
  for(const view of ['perspective','top','bottom','front','rear']){
   await page.evaluate(({count,view})=>{const state=window.__circuitExportState,root=state.scene.__r3f.root.getState(),controls=root.controls,targetX=(count-1)*1.75,targetZ=6,distance=Math.max(22,count*3.7);controls.enableDamping=false;controls.target.set(targetX,0,targetZ);state.camera.up.set(0,(view==='top'||view==='bottom')?1:0,(view==='top'||view==='bottom')?0:1);if(view==='top')state.camera.position.set(targetX,0,targetZ+distance);else if(view==='bottom')state.camera.position.set(targetX,0,targetZ-distance);else if(view==='front')state.camera.position.set(targetX,distance,targetZ);else if(view==='rear')state.camera.position.set(targetX,-distance,targetZ);else state.camera.position.set(targetX+distance*.6,distance,targetZ+distance*.55);state.camera.lookAt(controls.target);controls.update();root.invalidate()}, {count,view});await page.waitForTimeout(220);
   await page.screenshot({path:`artifacts/screw-terminal-review/${count}p-${view}.png`});
  }
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({counts:[1,2,3,5,10,20],views:['perspective','top','bottom','front','rear'],screenshots:'artifacts/screw-terminal-review',errors},null,2));
}finally{await browser.close()}
