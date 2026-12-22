import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three-stdlib';
import {MeshoptDecoder} from 'meshoptimizer/decoder';
import * as THREE from 'three';
import {defaultRelayConfig,relayModuleComponent,resizeRelayModule,relayLayout,RELAY_LAYOUTS,RELAY_CHANNEL_PITCH} from '../src/relayModule';
import {buildRelayFamilyVisual,disposeRelayFamilyVisual} from '../src/relayFamilyVisual';
import {worldPin,worldPinWireEntry,worldPinDirection,makeWireCurve} from '../src/geometry';
import {initialProject,normalizeProjectNames,ProjectSchema,type Component,type Wire} from '../src/model';
import {generateCircuitDiagram} from '../src/schematic';
import {useEditor} from '../src/store';

const base=relayModuleComponent('relay');
const target:Component={id:'target',modelId:'generic-pcb',name:'Target',position:[0,180,0],rotation:[0,0,0],pins:[]};
function attach(component:Component,ids:string[]){const pins=ids.map((id,index)=>({id,label:id,side:'bottom' as const,index,localPosition:[index,0,7] as [number,number,number]}));const wires:Wire[]=ids.map(id=>({id,from:{componentId:component.id,pinId:id},to:{componentId:target.id,pinId:id},color:'#ffdd22',diameter:1,label:id,curvature:12}));return {...initialProject,components:[component,{...target,pins}],wires,wireOrder:wires.map(w=>w.id)};}

describe('configurable relay module family',()=>{
 it('supports all 16 counts in every layout with one shared power pair and stable terminal ids',()=>{
  for(const layout of RELAY_LAYOUTS)for(let count=1;count<=16;count++){
   const component=resizeRelayModule(base,{channelCount:count,layout}),config=component.relayModule!,placement=relayLayout(config);
   expect(component.pins).toHaveLength(4*count+2);expect(new Set(component.pins.map(p=>p.id)).size).toBe(4*count+2);
   expect(component.pins.map(p=>p.id)).toEqual(['DC+','DC-',...Array.from({length:count},(_,i)=>`IN${i+1}`),...Array.from({length:count},(_,i)=>['NO','COM','NC'].map(c=>`CH${i+1}_${c}`)).flat()]);
   expect(placement.rows).toBe(count>1&&(layout==='two-rows'||layout==='automatic'&&count>8)?2:1);
   expect(component.pins.every(p=>!p.net)).toBe(true);
   for(const p of placement.channels){const contacts=['NO','COM','NC'].map(c=>component.pins.find(pin=>pin.id===`CH${p.channel}_${c}`)!);expect(Math.abs(contacts[0].localPosition![0]-contacts[1].localPosition![0])).toBeCloseTo(5,8);expect(Math.abs(contacts[2].localPosition![0]-contacts[1].localPosition![0])).toBeCloseTo(5,8);const next=placement.channels.find(c=>c.channel===p.channel+1&&c.y===p.y);if(next)expect(Math.abs(next.x-p.x)).toBeCloseTo(RELAY_CHANNEL_PITCH,8);}
   for(const pin of component.pins){const entry=worldPinWireEntry(pin,component)!;expect(entry.insertionDirection.z).toBe(0);expect(entry.opening.clone().addScaledVector(entry.insertionDirection,entry.insertionDepth).distanceTo(worldPin(pin,component))).toBeLessThan(1e-8);expect(Math.abs(entry.opening.x)).toBeLessThan(component.dimensions![0]/2);expect(Math.abs(entry.opening.y)).toBeLessThan(component.dimensions![1]/2);if(placement.rows===2&&!pin.id.startsWith('CH')){expect(entry.clearanceDirection.z).toBe(1);expect(entry.opening.z+entry.clearanceOffset).toBeGreaterThan(component.dimensions![2]);}}
   if(count===4&&placement.rows===1){expect(component.dimensions).toEqual(base.dimensions);expect(component.pins).toEqual(base.pins);expect(component.geometry?.modelContentHash).toBe(base.geometry?.modelContentHash);}
  }
 });
 it('builds each variant with continuous PCB bounds, reused instanced CAD meshes, and no overlapping relay rows',async()=>{
  const file=readFileSync('public/models/relay-module-channel-parts.glb');const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength) as ArrayBuffer,'');
  for(const layout of RELAY_LAYOUTS)for(let n=1;n<=16;n++){
   const component=resizeRelayModule(base,{channelCount:n,layout}),placement=relayLayout(component.relayModule!);if(placement.original)continue;
   const visual=buildRelayFamilyVisual(scene,component,'high');const box=new THREE.Box3().setFromObject(visual),size=box.getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(placement.dimensions[0],3);expect(size.y).toBeCloseTo(placement.dimensions[1],3);expect(size.z).toBeCloseTo(placement.dimensions[2],2);
   const objects=visual.children.filter((o):o is THREE.InstancedMesh=>o instanceof THREE.InstancedMesh);expect(objects.find(o=>o.name.startsWith('Relay_'))?.count).toBe(n);expect(objects.find(o=>o.name==='ControlHousing')?.count).toBe(n+2);expect(objects.find(o=>o.name.startsWith('Jumper'))?.count).toBe(n);
   const housing=objects.find(o=>o.name.startsWith('Relay_')&&((o.material as THREE.MeshStandardMaterial).name==='mat_1'))!;const localBox=housing.geometry.boundingBox??(housing.geometry.computeBoundingBox(),housing.geometry.boundingBox!);const boxes=Array.from({length:n},(_,i)=>{const matrix=new THREE.Matrix4();housing.getMatrixAt(i,matrix);return localBox.clone().applyMatrix4(matrix)});for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)expect(boxes[i].intersectsBox(boxes[j])).toBe(false);
   expect(visual.children.filter(o=>o instanceof THREE.Mesh&&o.geometry instanceof THREE.ExtrudeGeometry)).toHaveLength(1);disposeRelayFamilyVisual(visual);
  }
 });
 it('ray-tests the actual reusable housings at every generated aperture on both rows',async()=>{
  const file=readFileSync('public/models/relay-module-channel-parts.glb');const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength) as ArrayBuffer,'');
  for(const n of [1,6,12,16]){
   const component=relayModuleComponent('ray-test',n);const visual=buildRelayFamilyVisual(scene,component,'high');visual.updateMatrixWorld(true);
   const housings=visual.children.filter((o):o is THREE.InstancedMesh=>o instanceof THREE.InstancedMesh&&(o.name==='ControlHousing'||o.name.startsWith('DG-301')));
   for(const housing of housings)housing.raycast=THREE.InstancedMesh.prototype.raycast;
   for(const pin of component.pins){const entry=worldPinWireEntry(pin,component)!;const ray=new THREE.Raycaster(entry.opening.clone().addScaledVector(entry.insertionDirection,-1),entry.insertionDirection,0,10);const hits=ray.intersectObjects(housings,false);expect(hits[0]?.distance,pin.id).toBeCloseTo(8,2);}
   disposeRelayFamilyVisual(visual);
  }
 });
 it('preserves identity, names, compatible wires and wire order across resizing, layout changes, undo and redo',()=>{
  const component={...resizeRelayModule(base,{channelCount:12,channelNames:{'1':'Pump','12':'Fan'}}),position:[4,5,0] as [number,number,number],rotation:[0,0,90] as [number,number,number]};
  useEditor.getState().loadProject(attach(component,['DC+','IN1','CH1_NO','IN12','CH12_NC']));const ids=useEditor.getState().project.wires.map(w=>w.id);
  expect(useEditor.getState().setRelayModule('relay',{layout:'single-row'}).changed).toBe(true);expect(useEditor.getState().project.wires.map(w=>w.id)).toEqual(ids);
  expect(useEditor.getState().setRelayModule('relay',{channelCount:4}).needsConfirmation).toBe(true);expect(useEditor.getState().project.wires.map(w=>w.id)).toEqual(ids);
  expect(useEditor.getState().setRelayModule('relay',{channelCount:4},true).removedWires).toBe(2);let current=useEditor.getState().project;expect(current.wires.map(w=>w.id)).toEqual(ids.slice(0,3));expect(current.wireOrder).toEqual(ids.slice(0,3));expect(current.components[0].position).toEqual(component.position);expect(current.components[0].rotation).toEqual(component.rotation);expect(current.components[0].id).toBe(component.id);expect(current.components[0].relayModule?.channelNames).toEqual({'1':'Pump','12':'Fan'});
  useEditor.getState().undo();expect(useEditor.getState().project.wires.map(w=>w.id)).toEqual(ids);useEditor.getState().redo();expect(useEditor.getState().project.wires).toHaveLength(3);
  useEditor.getState().setRelayModule('relay',{channelCount:16,layout:'two-rows'});current=useEditor.getState().project;expect(current.components[0].pins.find(p=>p.id==='CH12_NC')?.label).toContain('Fan');const restored=normalizeProjectNames(ProjectSchema.parse(JSON.parse(JSON.stringify(current))));expect(restored.components[0].relayModule).toEqual(current.components[0].relayModule);expect(restored.components[0].pins).toEqual(current.components[0].pins);expect(restored.wires).toEqual(current.wires);
 });
 it('isolates all 66 terminals and preserves the transformed insertion direction in the two-row layout',()=>{
  const component=resizeRelayModule(base,{channelCount:16,layout:'two-rows'}),project=attach(component,component.pins.map(p=>p.id));const diagram=generateCircuitDiagram(project,{labelsOnly:true});expect(diagram.nets).toHaveLength(66);expect(diagram.nets.every(n=>n.ports.filter(p=>p.includes('"relay"')).length===1)).toBe(true);
  const moved={...component,position:[12,4,0] as [number,number,number],rotation:[0,0,90] as [number,number,number]};for(const pinId of ['IN1','IN16','CH1_COM','CH16_NC','DC+']){const pin=moved.pins.find(p=>p.id===pinId)!,entry=worldPinWireEntry(pin,moved)!,a=worldPin(pin,moved),b=new THREE.Vector3(0,180,10);for(const routeMode of ['auto','straight','orthogonal','manual'] as const){const wire={...project.wires.find(w=>w.id===pinId)!,routeMode,bendPoints:[[100,100,30]] as [number,number,number][]};const curve=makeWireCurve(wire,a,b,worldPinDirection(pin,moved),new THREE.Vector3(0,-1,0),entry);expect(curve.getPoint(0).distanceTo(a)).toBeLessThan(1e-8);expect(curve.getTangent(0).dot(entry.insertionDirection)).toBeLessThan(-.99);}}
 });
 it('defaults to four original channels and upgrades previously saved components',()=>{expect(base.relayModule).toEqual(defaultRelayConfig);const old={...base,relayModule:undefined,name:'Relay Module (4 Channel)'};const migrated=normalizeProjectNames({...initialProject,components:[old],wires:[]}).components[0];expect(migrated.relayModule).toEqual(defaultRelayConfig);expect(migrated.pins).toEqual(base.pins);});
});
