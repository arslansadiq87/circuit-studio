import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {getBounds} from '@gltf-transform/functions';
import {MeshoptDecoder} from 'meshoptimizer';
import {ComponentSchema,initialProject,normalizeProjectNames} from '../src/model';
import {generateCircuitDiagram,diagramPinKey} from '../src/schematic';
import {TACTILE_SWITCH_HEIGHTS,TACTILE_SWITCH_MODEL_ID,TACTILE_SWITCH_WORKPLANE_Z,tactileSwitchComponent,setTactileSwitchHeight} from '../src/tactileSwitch';
import {useEditor} from '../src/store';

describe('Tacticle Switch',()=>{
 it('provides one part with all five STEP height variants and calibrated four-pad anchors',()=>{
  expect(TACTILE_SWITCH_HEIGHTS).toEqual([4.3,5,6,7,8]);
  for(const height of TACTILE_SWITCH_HEIGHTS){
   const part=tactileSwitchComponent('switch',height);
   expect(part.modelId).toBe(TACTILE_SWITCH_MODEL_ID);expect(part.dimensions).toEqual([8,6,height]);
   expect(part.geometry?.modelCenter).toEqual([0,0,-TACTILE_SWITCH_WORKPLANE_Z-height/2]);
   expect(part.name).toBe('Tacticle Switch');
   expect(part.pins.map(pin=>pin.id)).toEqual(['A1','A2','B1','B2']);
   expect(part.pins.map(pin=>pin.localPosition)).toEqual([[-3.5,-2.25,TACTILE_SWITCH_WORKPLANE_Z],[-3.5,2.25,TACTILE_SWITCH_WORKPLANE_Z],[3.5,-2.25,TACTILE_SWITCH_WORKPLANE_Z],[3.5,2.25,TACTILE_SWITCH_WORKPLANE_Z]]);
   expect(part.pins.map(pin=>pin.net)).toEqual(['contact-a','contact-a','contact-b','contact-b']);
   expect(part.geometry).toMatchObject({calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:true,pinToleranceMm:.05});
   expect(ComponentSchema.parse(part)).toEqual(part);
  }
 });

 it('changes only the height model and pin depth while preserving stable connected pad IDs',()=>{
  const original=tactileSwitchComponent('switch'),changed=setTactileSwitchHeight(original,8);
  expect(changed.pins.map(pin=>pin.id)).toEqual(original.pins.map(pin=>pin.id));
  expect(changed.pins.map(pin=>pin.localPosition?.[2])).toEqual(Array(4).fill(TACTILE_SWITCH_WORKPLANE_Z));
  expect(changed.geometry?.modelCenter).toEqual([0,0,-TACTILE_SWITCH_WORKPLANE_Z-4]);
  expect(changed.geometry?.modelUrl).toContain('h8.0.glb');
  expect(changed.geometry?.modelUrl).toContain('?v=black-housing-3');
  expect(changed.position).toEqual(original.position);expect(changed.rotation).toEqual(original.rotation);
 });

 it('normalizes previously saved display names without changing pin IDs or wire endpoints',()=>{
  const current=tactileSwitchComponent('switch',5);
  const old={...current,name:'6 x 6 mm SMT Tactile Switch',pins:current.pins.map(pin=>({...pin,localPosition:[pin.localPosition![0],pin.localPosition![1],-2.5] as [number,number,number]})),geometry:{...current.geometry!,modelCenter:undefined}};
  const project={...initialProject,components:[old],wires:[{id:'wire-a',from:{componentId:'switch',pinId:'A1'},to:{componentId:'switch',pinId:'B1'},color:'#000000',diameter:1,label:'Switch contact',curvature:0}]};
  const normalized=normalizeProjectNames(project);
  expect(normalized.components[0].name).toBe('Tacticle Switch');
  expect(normalized.components[0].geometry?.modelUrl).toContain('?v=black-housing-3');
  expect(normalized.components[0].pins.map(pin=>pin.id)).toEqual(['A1','A2','B1','B2']);
  expect(normalized.components[0].pins.map(pin=>pin.localPosition?.[2])).toEqual(Array(4).fill(TACTILE_SWITCH_WORKPLANE_Z));
  expect(normalized.components[0].geometry?.modelCenter).toEqual([0,0,-TACTILE_SWITCH_WORKPLANE_Z-2.5]);
  expect(normalized.wires[0].from).toEqual(project.wires[0].from);
  expect(normalized.wires[0].to).toEqual(project.wires[0].to);
 });

 it('adds one tactile-switch component through the parts action',()=>{
  useEditor.getState().loadProject({...initialProject,components:[],wires:[]});
  useEditor.getState().addComponent(TACTILE_SWITCH_MODEL_ID);
  const parts=useEditor.getState().project.components;
  expect(parts).toHaveLength(1);expect(parts[0].modelId).toBe(TACTILE_SWITCH_MODEL_ID);expect(parts[0].tactileSwitch?.heightMm).toBe(4.3);
 });

 it('keeps the normally open contacts isolated while grouping the two duplicate pads on each contact',()=>{
  const part=tactileSwitchComponent('switch');
  const receiver={id:'receiver',modelId:'generic-module',name:'Receiver',position:[20,0,0] as [number,number,number],rotation:[0,0,0] as [number,number,number],dimensions:[10,10,2] as [number,number,number],pins:[{id:'P1',label:'Input',side:'left' as const,index:0,localPosition:[-5,0,0] as [number,number,number]}]};
  const diagram=generateCircuitDiagram({...initialProject,components:[part,receiver],wires:[{id:'wire-a',from:{componentId:'switch',pinId:'A1'},to:{componentId:'receiver',pinId:'P1'},color:'#ff0000',diameter:1,label:'Input',curvature:0}]});
  const connected=diagram.nets.find(net=>net.ports.includes(diagramPinKey('switch','A1')))!;
  expect(connected.ports).toContain(diagramPinKey('switch','A2'));
  expect(connected.ports).toContain(diagramPinKey('receiver','P1'));
  expect(connected.ports).not.toContain(diagramPinKey('switch','B1'));
  expect(connected.ports).not.toContain(diagramPinKey('switch','B2'));
 });

 it('loads every optimized colored GLB with the calibrated physical bounds',async()=>{
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
  for(const height of TACTILE_SWITCH_HEIGHTS){
   const doc=await io.read(`public/models/tactile-switch-6mm-smt-h${height.toFixed(1)}.glb`);
   expect(doc.getRoot().listMeshes()).toHaveLength(7);
   const materials=doc.getRoot().listMaterials();
   expect(materials.map(material=>material.getName())).toEqual(['Black housing and actuator','Brushed silver cover and terminals']);
   expect(materials[0].getBaseColorFactor()[0]).toBeLessThan(.015);
   expect(materials[1].getBaseColorFactor()[0]).toBeGreaterThan(.5);
   expect(materials[1].getMetallicFactor()).toBeGreaterThan(.6);
   const bounds=getBounds(doc.getRoot().listScenes()[0]);
   expect(bounds.min[0]).toBeCloseTo(-4,2);expect(bounds.max[0]).toBeCloseTo(4,2);
   expect(bounds.min[1]).toBeCloseTo(-3,2);expect(bounds.max[1]).toBeCloseTo(3,2);
   expect(bounds.max[2]-bounds.min[2]).toBeCloseTo(height,2);
   const aligned=tactileSwitchComponent('alignment-check',height),origin=aligned.geometry!.modelCenter![2];
   expect(bounds.min[2]-origin).toBeCloseTo(TACTILE_SWITCH_WORKPLANE_Z,2);
   expect(bounds.max[2]-origin).toBeCloseTo(TACTILE_SWITCH_WORKPLANE_Z+height,2);
  }
 });
});
