import 'fake-indexeddb/auto';

import {beforeEach,describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {getBounds} from '@gltf-transform/functions';
import {MeshoptDecoder} from 'meshoptimizer';

import {initialProject,normalizeProjectNames,ProjectSchema,type Component,type Wire} from '../src/model';

import {generateCircuitDiagram} from '../src/schematic';

import {SCREW_TERMINAL_MODEL_ID,makeScrewTerminalComponent,resizeScrewTerminal,SCREW_TERMINAL_PITCH_MM} from '../src/screwTerminal';

import {useEditor} from '../src/store';



const resistor:Component={id:'r1',modelId:'resistor',name:'Resistor',position:[10,0,0],rotation:[0,0,0],pins:[{id:'P0',label:'A',side:'left',index:0},{id:'P1',label:'B',side:'right',index:1}]};

const wire=(id:string,pinId:string,toId='P0'):Wire=>({id,from:{componentId:'j1',pinId},to:{componentId:'r1',pinId:toId},color:'#d22',diameter:1,label:id});

const project=(component:Component,wires:Wire[]=[] )=>({...initialProject,components:[component,resistor],wires});



describe('configurable CAD screw terminal block',()=>{

 beforeEach(()=>useEditor.setState({project:initialProject,selectedId:null,undoStack:[],redoStack:[],dirty:false}));

 it('creates every selectable count from one to twenty at exact 3.5 mm pitch with two calibrated physical contacts per terminal',()=>{

  for(let count=1;count<=20;count++){

   const component=makeScrewTerminalComponent(`J${count}`,count);expect(component.screwTerminal?.pinCount).toBe(count);expect(component.pins).toHaveLength(count*2);expect(component.dimensions).toEqual([count*3.5,6.8,11.89]);

   for(let index=0;index<count;index++){

    const n=index+1,front=component.pins.find(pin=>pin.id===`T${n}_FRONT`)!,bottom=component.pins.find(pin=>pin.id===`T${n}_BOTTOM`)!;

    expect(front.localPosition).toEqual([index*SCREW_TERMINAL_PITCH_MM,-1.6236,4.175]);expect(bottom.localPosition).toEqual([index*SCREW_TERMINAL_PITCH_MM,0,0]);expect(front.net).toBe(`terminal-${n}`);expect(bottom.net).toBe(front.net);expect(front.wireEntry?.insertionDirection).toEqual([0,1,0]);expect(bottom.exitDirection).toEqual([0,0,-1]);

   }

  }

 });

 it('keeps component-local terminal contacts joined and adjacent terminals and separate instances isolated',()=>{

  const a=makeScrewTerminalComponent('j1',2),b=makeScrewTerminalComponent('j2',2),components=[a,b,resistor,{...resistor,id:'r2'}],wires=[wire('a-front','T1_FRONT'),wire('a-bottom','T1_BOTTOM','P1'),{...wire('b-front','T1_FRONT'),id:'b-front',from:{componentId:'j2',pinId:'T1_FRONT'},to:{componentId:'r2',pinId:'P0'}}],diagram=generateCircuitDiagram({...initialProject,components,wires});

  const aNode=diagram.nodes.find(node=>node.id==='j1')!,bNode=diagram.nodes.find(node=>node.id==='j2')!;expect(aNode.totalPins).toBe(2);expect(aNode.ports).toHaveLength(2);expect(aNode.ports.map(port=>port.pinId).sort()).toEqual(['T1_FRONT','T2_FRONT']);expect(bNode.totalPins).toBe(2);

  const aNet=diagram.nets.find(net=>net.ports.includes(JSON.stringify(['j1','T1_FRONT'])))!,bNet=diagram.nets.find(net=>net.ports.includes(JSON.stringify(['j2','T1_FRONT'])) )!;expect(aNet.id).not.toBe(bNet.id);expect(aNet.ports).not.toContain(JSON.stringify(['j1','T2_FRONT']));

 });

 it('preserves terminal ids, labels, position, rotation, existing wires on count increase and protects removed wires',()=>{

  const component={...makeScrewTerminalComponent('j1',2),name:'J5',position:[4,5,0] as [number,number,number],rotation:[0,0,90] as [number,number,number],pins:makeScrewTerminalComponent('j1',2).pins.map(pin=>pin.id==='T1_FRONT'||pin.id==='T1_BOTTOM'?{...pin,label:'VIN',electrical:'power-in'}:pin)};

  const state=useEditor.getState();useEditor.setState({...state,project:project(component,[wire('one','T1_BOTTOM'),wire('two','T2_FRONT')])});

  let result=useEditor.getState().setScrewTerminalCount('j1',3);expect(result).toMatchObject({changed:true,needsConfirmation:false});let saved=useEditor.getState().project.components[0];expect(saved.id).toBe('j1');expect(saved.position).toEqual([4,5,0]);expect(saved.rotation).toEqual([0,0,90]);expect(saved.pins.find(pin=>pin.id==='T1_FRONT')?.label).toBe('VIN');expect(useEditor.getState().project.wires).toHaveLength(2);

  result=useEditor.getState().setScrewTerminalCount('j1',1);expect(result.needsConfirmation).toBe(true);expect(useEditor.getState().project.wires).toHaveLength(2);result=useEditor.getState().setScrewTerminalCount('j1',1,true);expect(result.removedWires).toBe(1);expect(useEditor.getState().project.wires.map(item=>item.id)).toEqual(['one']);

  useEditor.getState().undo();expect(useEditor.getState().project.components[0].screwTerminal?.pinCount).toBe(3);expect(useEditor.getState().project.wires).toHaveLength(2);useEditor.getState().redo();expect(useEditor.getState().project.components[0].screwTerminal?.pinCount).toBe(1);

 });

 it('serializes custom properties and normalizes saved projects without changing ids, anchors or connections',()=>{

  const base=makeScrewTerminalComponent('j1',5),component={...base,name:'J8',position:[3,2,0] as [number,number,number],rotation:[0,0,90] as [number,number,number],screwTerminal:{...base.screwTerminal!,referenceDesignator:'J8',housingColor:'#227744',showTerminalLabels:false},pins:base.pins.map(pin=>pin.id==='T3_FRONT'||pin.id==='T3_BOTTOM'?{...pin,label:'SDA',electrical:'bidirectional'}:pin)},saved=project(component,[wire('sda','T3_BOTTOM')]),parsed=ProjectSchema.parse(saved),normalized=normalizeProjectNames(parsed),restored=normalized.components[0];

  expect(restored.screwTerminal?.pinCount).toBe(5);expect(restored.screwTerminal?.housingColor).toBe('#227744');expect(restored.screwTerminal?.showTerminalLabels).toBe(false);expect(restored.pins.find(pin=>pin.id==='T3_FRONT')).toMatchObject({label:'SDA',electrical:'bidirectional',net:'terminal-3'});expect(normalized.components[0].id).toBe('j1');expect(normalized.wires[0].from.pinId).toBe('T3_BOTTOM');expect(restored.position).toEqual(component.position);expect(restored.rotation).toEqual(component.rotation);

 });

 it('exports one reusable CAD terminal unit instead of prebuilding one full GLB per pin count',()=>{

  const component=makeScrewTerminalComponent('j1',20);expect(component.geometry?.modelUrl).toBe('/models/screw-terminal-3.5mm-unit.glb?v=meshopt-3');expect(component.geometry?.modelUrl).not.toContain('20');expect(component.geometry?.calibrated).toBe(true);expect(component.geometry?.pinPositionsVerified).toBe(true);expect(component.modelId).toBe(SCREW_TERMINAL_MODEL_ID);

 });

 it('ships a valid optimized binary GLB containing one reusable housing and contact assemblies',async()=>{
  const path=new URL('../public/models/screw-terminal-3.5mm-unit.glb',import.meta.url),bytes=readFileSync(path);
  expect(bytes.toString('ascii',0,4)).toBe('glTF');expect(bytes.readUInt32LE(4)).toBe(2);expect(bytes.readUInt32LE(8)).toBe(bytes.length);
  await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}),document=await io.read(fileURLToPath(path));
  expect(document.getRoot().listNodes().filter(node=>node.getMesh()).map(node=>node.getName())).toEqual(['HOUSING','METAL_1','METAL_2']);
  expect(document.getRoot().listMaterials().map(material=>material.getName())).toEqual(['Green terminal housing','Tin plated terminal metal']);
  const bounds=getBounds(document.getRoot().listScenes()[0]);expect(bounds.max.map((value,index)=>Number((value-bounds.min[index]).toFixed(2)))).toEqual([3.5,6.8,11.89]);
  for(const mesh of document.getRoot().listMeshes())for(const primitive of mesh.listPrimitives()){
   const positions=primitive.getAttribute('POSITION').getArray() as Float32Array,indices=primitive.getIndices()?.getArray() as Uint32Array;let signedVolume=0;
   for(let i=0;i<indices.length;i+=3){const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;signedVolume+=(positions[a]*(positions[b+1]*positions[c+2]-positions[b+2]*positions[c+1])+positions[a+1]*(positions[b+2]*positions[c]-positions[b]*positions[c+2])+positions[a+2]*(positions[b]*positions[c+1]-positions[b+1]*positions[c]))/6}
   expect(signedVolume,`${mesh.getName()} mesh must have outward winding`).toBeGreaterThan(0);
  }
 });

 it('detects a power-to-ground short bridged through one terminal?s front and bottom contacts',()=>{
  const terminal=makeScrewTerminalComponent('j1',2),powered={...terminal,pins:terminal.pins.map(pin=>pin.id.startsWith('T1_')?{...pin,electrical:'power-in',label:'5V'}:pin)},ground:Component={id:'gnd',modelId:'external-5v-supply',name:'Supply',outputVoltage:5,position:[20,0,0],rotation:[0,0,0],pins:[{id:'OUT+',label:'5V OUT',side:'top',index:0,electrical:'power-out',voltage:5},{id:'GND',label:'GND OUT',side:'bottom',index:1,electrical:'ground',voltage:0}]},wires=[{...wire('power','T1_FRONT'),from:{componentId:'j1',pinId:'T1_FRONT'},to:{componentId:'gnd',pinId:'OUT+'}},{...wire('short','T1_BOTTOM','P1'),from:{componentId:'j1',pinId:'T1_BOTTOM'},to:{componentId:'gnd',pinId:'GND'}}],diagram=generateCircuitDiagram({...initialProject,components:[powered,ground],wires});expect(diagram.issues.some(issue=>/both supply and ground/.test(issue))).toBe(true);
 });

});

