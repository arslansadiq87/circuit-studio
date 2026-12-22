import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three-stdlib';
import {MeshoptDecoder} from 'meshoptimizer/decoder';
import {defaultRelayConfig,relayModuleComponent,resizeRelayModule,RELAY_LAYOUTS,RELAY_COIL_VOLTAGES} from '../src/relayModule';
import {buildRelayFamilyVisual,disposeRelayFamilyVisual,decorateOriginalRelay,originalBodyText} from '../src/relayFamilyVisual';
import {initialProject,ProjectSchema,normalizeProjectNames,type Component,type Wire} from '../src/model';
import {generateCircuitDiagram} from '../src/schematic';
import {generateBlockDiagram} from '../src/blockDiagram';
import {SchematicDrawing} from '../src/SchematicDrawing';
import {useEditor} from '../src/store';

function projectWithConnections(component:Component,ids:string[]){
 const target:Component={id:'target',modelId:'generic-pcb',name:'Test load',position:[100,0,0],rotation:[0,0,0],pins:ids.map((id,index)=>({id,label:id,side:'left',index,electrical:'passive'}))};
 const wires:Wire[]=ids.map(id=>({id,from:{componentId:component.id,pinId:id},to:{componentId:target.id,pinId:id},color:'#ddcc22',diameter:1,label:id,curvature:12}));
 return {...initialProject,components:[component,target],wires};
}
const coordinates=(component:Component)=>component.pins.map(p=>[p.id,p.localPosition,p.wireEntry,p.exitDirection,p.electrical,p.voltage,p.net]);

describe('relay configuration and diagrams',()=>{
 it('preserves every calibrated anchor and topology across properties, counts, layouts and coil settings',()=>{
  for(let count=1;count<=16;count++)for(const layout of RELAY_LAYOUTS){const original=resizeRelayModule(relayModuleComponent('relay',count),{layout});for(const coilVoltage of RELAY_COIL_VOLTAGES){const edited=resizeRelayModule(original,{coilVoltage,referenceDesignator:'K42',triggerType:'active-high',pcbColor:'#148155',housingColor:'#7c221c',partNumber:'Generic-R',showBodyMarkings:false,showPinLabels:false,channelNames:{'1':'Pump'}});expect(coordinates(edited)).toEqual(coordinates(original));expect(edited.geometry).toEqual(original.geometry);expect(edited.dimensions).toEqual(original.dimensions);expect(edited.pins.find(p=>p.id==='DC+')?.voltage).toBeUndefined();expect(edited.pins.find(p=>p.id==='CH1_NO')?.label).toContain('Pump');}}
 });
 it('migrates old configuration defaults and preserves property edits, custom name and wires through undo, redo and serialization',()=>{
  const legacy=relayModuleComponent('relay',16);const old={...legacy,relayModule:{channelCount:16,layout:'automatic',channelNames:{}}};const parsed=ProjectSchema.parse({...initialProject,components:[old],wires:[]});expect(parsed.components[0].relayModule?.coilVoltage).toBe(defaultRelayConfig.coilVoltage);
  useEditor.getState().loadProject(projectWithConnections(legacy,['DC+','DC-','IN1','CH16_NO']));const editor=useEditor.getState();editor.updateComponent('relay',{name:'Relay Module (4 Channel)'});editor.setRelayModule('relay',{coilVoltage:24,triggerType:'active-high',referenceDesignator:'K16',partNumber:'TEST-24',housingColor:'#ff8800',pcbColor:'#008044',showBodyMarkings:false,showPinLabels:false,channelNames:{'16':'Fan'}});const edited=useEditor.getState().project;expect(edited.components[0].name).toBe('Relay Module (4 Channel)');expect(edited.wires).toHaveLength(4);useEditor.getState().undo();expect(useEditor.getState().project.components[0].relayModule?.coilVoltage).toBe(3);useEditor.getState().redo();expect(useEditor.getState().project.components[0].relayModule?.coilVoltage).toBe(24);expect(normalizeProjectNames(ProjectSchema.parse(JSON.parse(JSON.stringify(edited)))).components[0].relayModule).toEqual(edited.components[0].relayModule);
 });
 it('generates one symbolic SPDT row and four distinct external channel contacts for every count',()=>{
  for(let count=1;count<=16;count++){const component=resizeRelayModule(relayModuleComponent('relay',count),{coilVoltage:12,referenceDesignator:'K7',channelNames:{'1':'Pump',[String(count)]:'Load'}});const project=projectWithConnections(component,component.pins.map(p=>p.id));const diagram=generateCircuitDiagram(project,{labelsOnly:true});const node=diagram.nodes.find(n=>n.id==='relay')!;expect(node.kind).toBe('relay');expect(node.reference).toBe('K7');expect(node.ports).toHaveLength(count*4+2);expect(diagram.nets).toHaveLength(count*4+2);expect(diagram.nets.every(n=>n.ports.filter(p=>p.includes('"relay"')).length===1)).toBe(true);expect(node.ports.filter(p=>p.side==='right')).toHaveLength(count*3);const svg=renderToStaticMarkup(createElement(SchematicDrawing,{diagram,options:{powerSymbols:true,labelsOnly:true,grid:false}}));expect(svg.match(/data-relay-channel=/g)).toHaveLength(count);expect(svg).toContain('SPDT CONTACTS');expect(svg).toContain('12 V coil');expect(svg).toContain('Load');}
 });
 it('labels relay blocks and keeps control links and contact channel groups electrically independent',()=>{
  const component=resizeRelayModule(relayModuleComponent('relay',16),{coilVoltage:24,referenceDesignator:'K16'}),ids=['DC+','DC-','IN1','IN16','CH1_NO','CH1_COM','CH16_NC'];const diagram=generateBlockDiagram(projectWithConnections(component,ids),{referenceLinks:true});const block=diagram.blocks.find(b=>b.id==='relay')!;expect(block.roleName).toBe('Multi-channel relay module');expect(block.value).toContain('24 V coil');expect(block.value).toContain('16 channels');expect(diagram.networks).toHaveLength(ids.length);expect(diagram.links.filter(l=>l.kind==='signal').map(l=>l.label)).toEqual(['IN1 control','IN16 control','CH1 contacts','CH16 contacts']);expect(diagram.links.find(l=>l.label==='CH1 contacts')?.netIds).toHaveLength(2);
 });
 it('tints individual visual instances without mutating cached CAD materials and suppresses original printed ratings for custom text',async()=>{
  const bytes=readFileSync('public/models/relay-module-channel-parts.glb'),{scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,'');const sourceHull=scene.getObjectByName('Channel')!.getObjectsByProperty('isMesh',true).find(o=>(o as THREE.Mesh).material instanceof THREE.MeshStandardMaterial&&((o as THREE.Mesh).material as THREE.MeshStandardMaterial).name==='mat_1') as THREE.Mesh;const color=(sourceHull.material as THREE.MeshStandardMaterial).color.getHexString();const original=relayModuleComponent('relay',8),config=resizeRelayModule(original,{partNumber:'CUSTOM',coilVoltage:24,housingColor:'#c02830',pcbColor:'#256e42'});expect(originalBodyText(original.relayModule!)).toBe(true);expect(originalBodyText(config.relayModule!)).toBe(false);const visual=buildRelayFamilyVisual(scene,config,'high');const hull=visual.children.find(o=>o instanceof THREE.InstancedMesh&&(o.material as THREE.MeshStandardMaterial).name==='mat_1') as THREE.Mesh;expect((hull.material as THREE.MeshStandardMaterial).color.getHexString()).toBe('c02830');expect((sourceHull.material as THREE.MeshStandardMaterial).color.getHexString()).toBe(color);expect(visual.children.some(o=>o instanceof THREE.Mesh&&o.name.startsWith('Relay_')&&(o.material as THREE.Material).name==='mat_3')).toBe(false);disposeRelayFamilyVisual(visual);
  const originalBytes=readFileSync('public/models/relay-module-4-channel.glb'),originalScene=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(originalBytes.buffer.slice(originalBytes.byteOffset,originalBytes.byteOffset+originalBytes.byteLength) as ArrayBuffer,'')).scene;const originalGroup=originalScene.clone(true);decorateOriginalRelay(originalGroup,resizeRelayModule(relayModuleComponent(),{showBodyMarkings:false,showPinLabels:false}));let hidden=0;originalGroup.traverse(o=>{if(o instanceof THREE.Mesh&&!o.visible)hidden++});expect(hidden).toBe(5);disposeRelayFamilyVisual(originalGroup);
 });
});
