import 'fake-indexeddb/auto';
import {describe,expect,it,beforeEach} from 'vitest';
import {initialProject,ProjectSchema,type Component} from '../src/model';
import {SOT23_COMPONENTS,SOT23_MODEL_ID,SOT23_VARIANTS,setSot23PackageVariant,sot23PackageComponent} from '../src/sot23Package';
import {useEditor} from '../src/store';
import {generateCircuitDiagram} from '../src/schematic';

const wire=(id:string,componentId:string,pinId:string)=>({id,from:{componentId,pinId},to:{componentId:'other',pinId:'P1'},color:'#f00',diameter:1,label:id});
const project=(component:Component,wires:ReturnType<typeof wire>[]=[] )=>({...initialProject,components:[component,{id:'other',modelId:'generic-module',name:'Other',position:[8,0,0] as [number,number,number],rotation:[0,0,0] as [number,number,number],dimensions:[1,1,1] as [number,number,number],pins:[{id:'P1',label:'1',side:'left' as const,index:0}]}],wires,wireOrder:wires.map(item=>item.id)});

describe('CAD-backed configurable SOT-23 package',()=>{
 it('loads each source variant with its own dimensions, model and measured physical pin anchors',()=>{
  expect(SOT23_VARIANTS).toEqual(['SOT-23-3','SOT-23-4','SOT-23-5','SOT-23-6']);
  for(const [index,variant] of SOT23_VARIANTS.entries()){
   const component=SOT23_COMPONENTS[variant];
   expect(component.modelId).toBe(SOT23_MODEL_ID);
   expect(component.pins).toHaveLength(index+3);
   expect(component.geometry?.modelUrl).toBe(`/models/sot23-${index+3}.glb`);
   expect(component.geometry?.sourceFilename).toBe(`SOT23-${index+3}.stp`);
   expect(component.geometry?.modelContentHash).toMatch(/^[a-f0-9]{64}$/);
   expect(component.geometry?.geometryVerified).toBe(true);
   expect(component.geometry?.pinPositionsVerified).toBe(true);
   expect(component.geometry?.electricalMappingVerified).toBe(false);
   expect(component.pins.every(pin=>pin.electrical==='unspecified')).toBe(true);
   expect(component.dimensions?.[0]).toBeCloseTo(3.0002,3);
   expect(component.dimensions?.[1]).toBeCloseTo(2.8355,3);
   expect(component.pins.map(pin=>pin.id)).toEqual(Array.from({length:index+3},(_,i)=>`P${i+1}`));
   for(const pin of component.pins){
    expect(pin.localPosition?.[0]).toBeCloseTo(pin.cadPosition![1],5);
    expect(pin.localPosition?.[1]).toBeCloseTo(-pin.cadPosition![0],5);
    expect(pin.localPosition?.[2]).toBeGreaterThan(0);
    expect(pin.exitDirection?.[0]).toBe(0);
    expect(pin.exitDirection?.[1]).toBe(pin.cadPosition![0]>0?-1:1);
    expect(pin.exitDirection?.[2]).toBe(0);
   }
  }
  expect(SOT23_COMPONENTS['SOT-23-4'].pins[0].cadPosition?.[1]).not.toBe(SOT23_COMPONENTS['SOT-23-3'].pins[0].cadPosition?.[1]);
 });

 it('migrates existing same-URL variants so cached GLBs are checked against current content hashes',()=>{
  const original=sot23PackageComponent('u1');
  original.geometry={...original.geometry!,modelContentHash:undefined};
  const projectWithOldAsset={...initialProject,components:[original],wires:[]};
  useEditor.getState().loadProject(projectWithOldAsset);
  expect(useEditor.getState().project.components[0].geometry?.modelContentHash).toBe(SOT23_COMPONENTS['SOT-23-3'].geometry?.modelContentHash);
  useEditor.getState().loadProject(initialProject);
 });

 it('uses numbered generic pins and changes geometry without changing instance transform or compatible pin metadata',()=>{
  const original={...sot23PackageComponent('u1'),name:'Q3',position:[4,8,0] as [number,number,number],rotation:[0,0,90] as [number,number,number],sot23Package:{variant:'SOT-23-3' as const,partNumber:'BC817',referenceDesignator:'Q3',topMarking:'1AM',pinOverrides:{P1:{label:'BASE',electrical:'input'}}},pins:SOT23_COMPONENTS['SOT-23-3'].pins.map(pin=>pin.id==='P1'?{...pin,label:'BASE',electrical:'input'}:pin)};
  const four=setSot23PackageVariant(original,'SOT-23-4');
  expect(four.id).toBe(original.id);expect(four.position).toEqual(original.position);expect(four.rotation).toEqual(original.rotation);
  expect(four.geometry?.modelUrl).toBe('/models/sot23-4.glb');expect(four.pins).toHaveLength(4);
  expect(four.pins[0]).toMatchObject({id:'P1',label:'BASE',electrical:'input'});
  expect(four.pins.slice(1).map(pin=>pin.label)).toEqual(['2','3','4']);
  const restored=setSot23PackageVariant(four,'SOT-23-3');
  expect(restored.pins[0]).toMatchObject({label:'BASE',electrical:'input'});
  const saved=ProjectSchema.parse(project(four));
  expect(saved.components[0].sot23Package).toEqual(four.sot23Package);
  expect(saved.components[0].geometry?.modelUrl).toBe('/models/sot23-4.glb');
  const diagram=generateCircuitDiagram(saved,{allPins:true});
  expect(diagram.nodes.find(node=>node.id===four.id)).toMatchObject({reference:'Q3',totalPins:4,value:'BC817'});
 });

 it('preserves valid wires and requires explicit confirmation before removing pins that disappear',()=>{
  const six=setSot23PackageVariant(sot23PackageComponent('u1'),'SOT-23-6'),valid=wire('valid',six.id,'P3'),incompatible=wire('drop',six.id,'P6');
  useEditor.getState().loadProject(project(six,[valid,incompatible]));
  expect(useEditor.getState().project.components[0].sot23Package?.variant).toBe('SOT-23-6');
  expect(useEditor.getState().project.components[0].pins).toHaveLength(6);
  const blocked=useEditor.getState().setSot23Variant('u1','SOT-23-3');
  expect(blocked).toMatchObject({changed:false,needsConfirmation:true});
  expect(useEditor.getState().project.wires).toHaveLength(2);
  const changed=useEditor.getState().setSot23Variant('u1','SOT-23-3',true);
  expect(changed).toMatchObject({changed:true,removedWires:1,needsConfirmation:false});
  expect(useEditor.getState().project.components[0].id).toBe('u1');
  expect(useEditor.getState().project.wires.map(item=>item.id)).toEqual(['valid']);
  useEditor.getState().undo();
  expect(useEditor.getState().project.components[0].pins).toHaveLength(6);
  expect(useEditor.getState().project.wires).toHaveLength(2);
  useEditor.getState().redo();
  expect(useEditor.getState().project.components[0].pins).toHaveLength(3);
  expect(useEditor.getState().project.wires.map(item=>item.id)).toEqual(['valid']);
  useEditor.getState().loadProject(initialProject);
 });

 it('persists pin overrides for temporarily absent pins across variant switches and undo/redo',()=>{
  const six=setSot23PackageVariant(sot23PackageComponent('u1'),'SOT-23-6');
  six.pins=six.pins.map(pin=>pin.id==='P6'?{...pin,label:'GATE',electrical:'input'}:pin);
  six.sot23Package={...six.sot23Package!,pinOverrides:{P6:{label:'GATE',electrical:'input'}}};
  useEditor.getState().loadProject(project(six));
  useEditor.getState().setSot23Variant('u1','SOT-23-3');
  useEditor.getState().setSot23Variant('u1','SOT-23-6');
  expect(useEditor.getState().project.components[0].pins[5]).toMatchObject({id:'P6',label:'GATE',electrical:'input'});
  useEditor.getState().undo();expect(useEditor.getState().project.components[0].pins).toHaveLength(3);
  useEditor.getState().redo();expect(useEditor.getState().project.components[0].pins[5].label).toBe('GATE');
  useEditor.getState().loadProject(initialProject);
 });
});
