import {chromium} from 'playwright';
import fs from 'node:fs/promises';

const baseUrl=process.env.CIRCUIT_BASE_URL??'http://localhost:5173/';
const label=process.argv[2]??'local';
const hardware=process.argv.includes('--hardware');
const routeTimeoutMs=Number(process.env.PERFORMANCE_ROUTE_TIMEOUT_MS??120000);
const componentCounts=(process.env.PERFORMANCE_COMPONENT_COUNTS??'10,50,100,200').split(',').map(Number).filter(n=>Number.isFinite(n)&&n>0);
const reportPath=`artifacts/performance-benchmark-${label}.json`;
const browser=await chromium.launch({headless:true,...hardware?{channel:'chrome'}:{},args:hardware?['--enable-webgl','--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=d3d11']:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1920,height:1080}});
page.setDefaultTimeout(120000);page.setDefaultNavigationTimeout(120000);
const errors=[],modules={};
page.on('pageerror',error=>errors.push(error.message));
page.on('request',request=>{for(const [key,part] of Object.entries({store:'/src/store.ts',model:'/src/model.ts'}))if(request.url().includes(part))modules[key]=request.url()});
await page.addInitScript(()=>{
 window.__performanceRouteEvents=[];
 const NativeWorker=window.Worker;
 window.Worker=new Proxy(NativeWorker,{construct(target,args){const worker=Reflect.construct(target,args);const post=worker.postMessage.bind(worker);worker.postMessage=(data,...rest)=>{if(Array.isArray(data?.wires)&&Array.isArray(data?.components)){const start=performance.now();worker.addEventListener('message',event=>window.__performanceRouteEvents.push({ms:performance.now()-start,components:data.components.length,wires:data.wires.length,routed:event.data?.wires?.length??0,error:event.data?.error??null}),{once:true})}return post(data,...rest)};return worker}});
});
const waitForRoutes=async(before,wires)=>page.waitForFunction(({before,wires})=>window.__performanceRouteEvents.length>before&&window.__performanceRouteEvents.at(-1)?.wires===wires,{before,wires},{timeout:routeTimeoutMs});
try{
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__circuitExportState);
 const startup=await page.evaluate(()=>{const nav=performance.getEntriesByType('navigation')[0],scripts=performance.getEntriesByType('resource').filter(e=>e.initiatorType==='script'||/\.js(?:\?|$)/.test(e.name)),canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2')??canvas.getContext('webgl'),debug=gl?.getExtension('WEBGL_debug_renderer_info');return {domContentLoadedMs:nav?.domContentLoadedEventEnd??null,elapsedUntilCanvasMs:performance.now(),scriptRequests:scripts.length,scriptEncodedBytes:scripts.reduce((n,e)=>n+(e.encodedBodySize||0),0),scriptTransferBytes:scripts.reduce((n,e)=>n+(e.transferSize||0),0),scripts:scripts.map(e=>({name:e.name.split('/').at(-1),encodedBytes:e.encodedBodySize||0,transferBytes:e.transferSize||0})),webgl:{vendor:debug?gl.getParameter(debug.UNMASKED_VENDOR_WEBGL):gl?.getParameter(gl.VENDOR),renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER)},heapBytes:performance.memory?.usedJSHeapSize??null}});
 const scenarios=[];
 const saveReport=async()=>{await fs.mkdir('artifacts',{recursive:true});await fs.writeFile(reportPath,JSON.stringify({label,date:new Date().toISOString(),baseUrl,environment:{chromium:browser.version(),viewport:[1920,1080],renderer:hardware?'installed Chrome, requested ANGLE D3D11':'Playwright Chromium, ANGLE SwiftShader software renderer'},startup:{...startup},scenarios,errors},null,2))};
 for(const componentCount of componentCounts){
  const wireCount=componentCount*2;
  const before=await page.evaluate(()=>window.__performanceRouteEvents.length);
  const started=Date.now();
  await page.evaluate(async({modules,componentCount,wireCount})=>{
   const [{useEditor},{YD_ESP32_S3_V34_COMPONENT}]=await Promise.all([import(modules.store),import(modules.model)]);
   const columns=Math.min(20,Math.ceil(Math.sqrt(componentCount*2)));
   const components=Array.from({length:componentCount},(_,index)=>{
    const base=structuredClone(YD_ESP32_S3_V34_COMPONENT);
    const pins=Array.from({length:8},(_,pin)=>({id:`P${pin}`,label:`Signal ${pin+1}`,index:pin,side:pin%4<2?'left':'right',localPosition:[pin%4<2?-10:10,(Math.floor(pin/2)%2?4:-4),1]}));
    return {...base,id:`benchmark-${index}`,modelId:'benchmark-procedural-pcb',name:`Benchmark component ${index+1}`,position:[(index%columns)*32-(columns-1)*16,Math.floor(index/columns)*30,0],rotation:[0,0,0],dimensions:[20,12,2],geometry:{kind:'procedural-pcb',quality:'simple-placeholder',verified:false},pins};
   });
   const edges=[],seen=new Set();
   const addEdge=(from,to)=>{if(from===to||from<0||to<0||from>=componentCount||to>=componentCount)return;const key=[from,to].sort((a,b)=>a-b).join(':');if(seen.has(key))return;seen.add(key);edges.push([from,to])};
   for(let index=0;index<componentCount;index++){const column=index%columns;if(column+1<columns)addEdge(index,index+1);if(index+columns<componentCount)addEdge(index,index+columns)}
   for(const stride of [2,3,columns+1])for(let index=0;index<componentCount&&edges.length<wireCount;index++)addEdge(index,(index+stride)%componentCount);
   for(let stride=4;stride<componentCount&&edges.length<wireCount;stride++)for(let index=0;index<componentCount&&edges.length<wireCount;index++)addEdge(index,(index+stride)%componentCount);
   if(edges.length<wireCount)throw new Error(`Could only create ${edges.length} unique connections for ${componentCount} components`);
   const wires=Array.from({length:wireCount},(_,index)=>{const [fromIndex,toIndex]=edges[index]??[index%componentCount,(index+1)%componentCount],fromPin=`P${(index*3)%8}`,toPin=`P${(index*5+1)%8}`;return {id:`benchmark-wire-${index}`,from:{componentId:components[fromIndex].id,pinId:fromPin},to:{componentId:components[toIndex].id,pinId:toPin},diameter:1,color:['#e4ad4f','#77adce','#91bb8a'][index%3],label:`Benchmark wire ${index+1}`,curvature:15,liftHeight:8+index%4*3}});
   const state=useEditor.getState();state.loadProject({...state.project,name:`Performance benchmark ${componentCount}`,components,wires,wireOrder:wires.map(w=>w.id)});state.requestCamera('fit');
  },{modules,componentCount,wireCount});
  await waitForRoutes(before,wireCount);
  await page.waitForFunction(count=>document.querySelectorAll('.connection-row').length===count,wireCount);
  const loadMs=Date.now()-started;
  const initialRoute=await page.evaluate(()=>window.__performanceRouteEvents.at(-1));
  const scene=await page.evaluate(()=>{const {renderer,scene}=window.__circuitExportState;let meshes=0,triangles=0,geometryBytes=0;const geometries=new Set();scene.traverse(object=>{if(object.isMesh){meshes++;triangles+=(object.geometry.index?.count??object.geometry.attributes.position?.count??0)/3;geometries.add(object.geometry)}});for(const geometry of geometries)for(const attribute of Object.values(geometry.attributes))geometryBytes+=attribute.array.byteLength;return {meshes,triangles,geometryBytes,webgl:renderer.info.memory,heapBytes:performance.memory?.usedJSHeapSize??null}});
  const movementBefore=await page.evaluate(()=>window.__performanceRouteEvents.length),moveStarted=Date.now();
  await page.evaluate(async({modules,componentCount})=>{const {useEditor}=await import(modules.store),component=useEditor.getState().project.components[0];useEditor.getState().updateComponent(component.id,{position:[component.position[0]+2,component.position[1],component.position[2]]});useEditor.getState().requestCamera('fit');return componentCount}, {modules,componentCount});
  await waitForRoutes(movementBefore,wireCount);
  const movement={elapsedMs:Date.now()-moveStarted,route:await page.evaluate(()=>window.__performanceRouteEvents.at(-1))};
  const wireBefore=await page.evaluate(()=>window.__performanceRouteEvents.length),wireStarted=Date.now();
  await page.evaluate(async modules=>{const {useEditor}=await import(modules.store),wire=useEditor.getState().project.wires[0];useEditor.getState().updateWire(wire.id,{curvature:wire.curvature+1})},modules);
  await waitForRoutes(wireBefore,wireCount);
  const wireEdit={elapsedMs:Date.now()-wireStarted,route:await page.evaluate(()=>window.__performanceRouteEvents.at(-1))};
  const selectionStarted=Date.now();
  await page.evaluate(async modules=>{const {useEditor}=await import(modules.store);useEditor.getState().select('benchmark-0');await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))},modules);
  const selectionMs=Date.now()-selectionStarted;
  const frame=await page.evaluate(async()=>{const state=window.__circuitExportState,root=state.scene.__r3f.root.getState(),intervals=[],renderTimes=[];const original=state.renderer.render.bind(state.renderer);state.renderer.render=(scene,camera)=>{const start=performance.now(),result=original(scene,camera);renderTimes.push(performance.now()-start);return result};let previous=performance.now(),start=previous;await new Promise(resolve=>{function tick(now){intervals.push(now-previous);previous=now;const angle=(now-start)/1800;state.camera.position.set(Math.sin(angle)*180,100,Math.cos(angle)*180);state.camera.lookAt(0,0,0);root.controls?.target.set(0,0,0);root.controls?.update();root.invalidate();if(now-start<1800)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)});state.renderer.render=original;const samples=intervals.slice(2).sort((a,b)=>a-b);return {frames:samples.length,averageFrameMs:samples.reduce((sum,value)=>sum+value,0)/samples.length,p95FrameMs:samples[Math.floor(samples.length*.95)],fps:1000/(samples.reduce((sum,value)=>sum+value,0)/samples.length),averageRenderSubmitMs:renderTimes.reduce((sum,value)=>sum+value,0)/(renderTimes.length||1),renderCount:renderTimes.length}});
  scenarios.push({components:componentCount,wires:wireCount,loadAndRouteMs:loadMs,route:initialRoute,scene,movement,wireEdit,selectionMs,frame});
  await saveReport();
  console.log(`benchmarked ${componentCount} components / ${wireCount} wires`);
 }
 if(errors.length)throw new Error(`Browser errors: ${errors.join('; ')}`);
 const report={label,date:new Date().toISOString(),baseUrl,environment:{chromium:browser.version(),viewport:[1920,1080],renderer:hardware?'installed Chrome, requested ANGLE D3D11':'Playwright Chromium, ANGLE SwiftShader software renderer'},startup:{...startup},scenarios,errors};
 await saveReport();
 console.log(JSON.stringify(report,null,2));
}finally{await browser.close()}
