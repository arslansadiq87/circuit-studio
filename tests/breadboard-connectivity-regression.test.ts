import {describe,it,expect} from 'vitest';
import {BREADBOARD_COMPONENT,RESISTOR_COMPONENT,initialProject,normalizeProjectNames,type Component,type Project,type Wire} from '../src/model';
import {breadboardLayouts,resizeBreadboard} from '../src/breadboard';
import {generateCircuitDiagram,diagramPinKey} from '../src/schematic';

const supply:Component={id:'supply',modelId:'external-5v-supply',name:'Power Supply',outputVoltage:5,position:[0,0,0],rotation:[0,0,0],pins:[{id:'OUT+',label:'5V OUT',side:'top',index:0,electrical:'power-out',voltage:5},{id:'GND',label:'GND OUT',side:'top',index:1,electrical:'ground',voltage:0}]};
const resistor:Component={...structuredClone(RESISTOR_COMPONENT),id:'resistor'};
const bb=(id:string,size:'full'|'half'|'quarter'='full'):Component=>resizeBreadboard({...structuredClone(BREADBOARD_COMPONENT),id,position:[0,0,0],rotation:[0,0,0]},size);
const wire=(id:string,from:[string,string],to:[string,string]):Wire=>({id,from:{componentId:from[0],pinId:from[1]},to:{componentId:to[0],pinId:to[1]},color:'#d33',diameter:1,label:'',curvature:19});
const makeProject=(components:Component[],wires:Wire[]):Project=>({...initialProject,components,wires});
const diagram=(project:Project,allPins=true)=>generateCircuitDiagram(project,{allPins});
const netOf=(project:Project,componentId:string,pinId:string)=>diagram(project).nets.find(net=>net.ports.includes(diagramPinKey(componentId,pinId)))?.id;

describe('breadboard connectivity regression coverage',()=>{
 it('connects all five holes in each terminal strip for every supported size',()=>{
  for(const size of ['full','half','quarter'] as const){const board=bb(`bb-${size}`,size),column=Math.min(10,size==='quarter'?15:size==='half'?31:63),p=makeProject([supply,board,resistor],[wire('supply',['supply','OUT+'],[board.id,`A${column}`]),wire('load',['resistor',resistor.pins[0].id],[board.id,`E${column}`])]);
   const d=diagram(p),strip=['A','B','C','D','E'].map(row=>diagramPinKey(board.id,`${row}${column}`));expect(new Set(strip.map(id=>d.nets.find(net=>net.ports.includes(id))?.id)).size).toBe(1);expect(d.connectionCount).toBe(2);expect(d.nets.find(net=>net.ports.includes(strip[0]))?.wireIds).toHaveLength(2);
  }
 });
 it('shows unwired holes in a connected strip as members of its schematic net',()=>{
  const board=bb('bb'),p=makeProject([supply,board],[wire('feed',['supply','OUT+'],['bb','A5'])]),d=diagram(p,false),net=d.nets.find(n=>n.ports.includes(diagramPinKey('bb','A5')))!;
  for(const row of 'ABCDE')expect(net.ports).toContain(diagramPinKey('bb',`${row}5`));
  for(const row of 'ABCDE')expect(d.nodes.find(n=>n.id==='bb')?.ports.find(port=>port.pinId===`${row}5`)?.netId).toBe(net.id);
  expect(net.wireIds).toEqual(['feed']);expect(d.connectionCount).toBe(1);
 });
 it('isolates adjacent terminal columns and the opposite side of the centre gap',()=>{
  const board=bb('bb'),p=makeProject([supply,board,resistor],[wire('one',['supply','OUT+'],['bb','A10']),wire('two',['resistor',resistor.pins[0].id],['bb','F10'])]);
  expect(netOf(p,'supply','OUT+')).not.toBe(netOf(p,'resistor',resistor.pins[0].id));
  const d=diagram(p);expect(d.nets.find(n=>n.ports.includes(diagramPinKey('bb','A10')))?.ports).not.toContain(diagramPinKey('bb','A11'));
 });
 it('keeps each physical rail break and the positive and negative rails isolated',()=>{
  for(const size of ['full','half','quarter'] as const){const layout=breadboardLayouts[size],positive=layout.pins.filter(pin=>pin.net?.startsWith('TOP+-L-')),negative=layout.pins.filter(pin=>pin.net?.startsWith('TOP--L-'));expect(new Set(positive.map(pin=>pin.net)).size).toBeGreaterThan(1);expect(new Set(negative.map(pin=>pin.net)).size).toBeGreaterThan(1);expect(new Set(positive.map(pin=>pin.net)).size).toBe(new Set(negative.map(pin=>pin.net)).size);expect(positive[0].net).not.toBe(negative[0].net);
   const board=bb(`bb-${size}`,size),segments=[...new Set(positive.map(pin=>pin.net))],left=board.pins.find(pin=>pin.net===segments[0])!,right=board.pins.find(pin=>pin.net===segments[1])!,p=makeProject([supply,board,resistor],[wire('feed',['supply','OUT+'],[board.id,left.id]),wire('load',['resistor',resistor.pins[0].id],[board.id,right.id])]);expect(netOf(p,'supply','OUT+')).not.toBe(netOf(p,'resistor',resistor.pins[0].id));
  }
 });
 it('connects separated rail segments only with a jumper and diagnoses a rail short',()=>{
  const board=bb('bb'),segments=[...new Set(board.pins.filter(pin=>pin.net?.startsWith('TOP+-L-')).map(pin=>pin.net))],left=board.pins.find(pin=>pin.net===segments[0])!,right=board.pins.find(pin=>pin.net===segments[1])!,joined=makeProject([supply,board,resistor],[wire('feed',['supply','OUT+'],['bb',left.id]),wire('jumper',['bb',left.id],['bb',right.id]),wire('load',['resistor',resistor.pins[0].id],['bb',right.id])]);
  expect(netOf(joined,'supply','OUT+')).toBe(netOf(joined,'resistor',resistor.pins[0].id));
  const groundRail=board.pins.find(pin=>pin.net?.startsWith('TOP--L-'))!,short=makeProject([supply,board],[wire('positive',['supply','OUT+'],['bb',left.id]),wire('ground',['supply','GND'],['bb',groundRail.id]),wire('bridge',['bb',left.id],['bb',groundRail.id])]);expect(diagram(short).issues.some(issue=>/both supply and ground/.test(issue))).toBe(true);
 });
 it('joins strips and separate boards only through explicit jumper wires',()=>{
  const first=bb('first'),second=bb('second'),p=makeProject([supply,first,second,resistor],[wire('feed',['supply','OUT+'],['first','A4']),wire('jumper-a',['first','E4'],['second','A12']),wire('jumper-b',['second','E12'],['resistor',resistor.pins[0].id])]);
  expect(netOf(p,'supply','OUT+')).toBe(netOf(p,'resistor',resistor.pins[0].id));
  const unjumpered=makeProject([supply,first,second,resistor],[wire('feed',['supply','OUT+'],['first','A4']),wire('load',['resistor',resistor.pins[0].id],['second','A12'])]);expect(netOf(unjumpered,'supply','OUT+')).not.toBe(netOf(unjumpered,'resistor',resistor.pins[0].id));
 });
 it('recalculates a strip short when a jumper wire is removed',()=>{
  const board=bb('bb'),wires=[wire('positive',['supply','OUT+'],['bb','A5']),wire('ground',['supply','GND'],['bb','E5'])],shorted=makeProject([supply,board],wires);expect(diagram(shorted).issues.some(issue=>/both supply and ground/.test(issue))).toBe(true);
  const disconnected=makeProject([supply,board],[wires[0]]);expect(diagram(disconnected).issues.some(issue=>/both supply and ground/.test(issue))).toBe(false);
 });
 it('treats pin net metadata as component-local, including custom and imported instances',()=>{
  const pin=(id:string,net:string)=>({id,label:id,side:'left' as const,index:0,net}),custom=(id:string):Component=>({id,modelId:'custom:part',name:'Custom part',position:[0,0,0],rotation:[0,0,0],pins:[pin('P1','internal'),pin('P2','internal')]});
  const a=custom('custom-a'),b=custom('custom-b'),p=makeProject([supply,a,b,resistor],[wire('feed',['supply','OUT+'],['custom-a','P1']),wire('load',['custom-b','P2'],['resistor',resistor.pins[0].id])]);
  expect(netOf(p,'supply','OUT+')).not.toBe(netOf(p,'resistor',resistor.pins[0].id));
  const joined=makeProject([a],[wire('internal-wire',['custom-a','P1'],['custom-a','P2'])]);expect(netOf(joined,'custom-a','P1')).toBe(netOf(joined,'custom-a','P2'));
 });
 it('keeps topology stable across movement, rotation, resizing, and saved-project normalization',()=>{
  const board=bb('bb'),p=makeProject([supply,board,resistor],[wire('one',['supply','OUT+'],['bb','A10']),wire('two',['resistor',resistor.pins[0].id],['bb','C10'])]),before=netOf(p,'supply','OUT+');
  const changed={...p,components:p.components.map(component=>component.id==='bb'?{...component,position:[92,-31,0] as [number,number,number],rotation:[0,0,43] as [number,number,number]}:component)};expect(netOf(changed,'supply','OUT+')).toBe(before);
  const resized={...changed,components:changed.components.map(component=>component.id==='bb'?resizeBreadboard(component,'half'):component)};expect(netOf(resized,'supply','OUT+')).toBe(netOf(resized,'resistor',resistor.pins[0].id));
  const legacy={...p,components:p.components.map(component=>component.id==='bb'?{...component,pins:component.pins.map(pin=>pin.group==='split-power-rail'?{...pin,net:pin.net?.replace(/-\d+$/,'')}:pin)}:component)};const normalized=normalizeProjectNames(legacy);expect(netOf(normalized,'supply','OUT+')).toBe(netOf(normalized,'resistor',resistor.pins[0].id));
 });
 it('migrates legacy rail nets without changing board IDs or wire endpoints',()=>{
  const board=bb('legacy-bb'),segmentNets=[...new Set(board.pins.filter(pin=>pin.net?.startsWith('TOP+-L-')).map(pin=>pin.net))],first=board.pins.find(pin=>pin.net===segmentNets[0])!,second=board.pins.find(pin=>pin.net===segmentNets[1])!,legacyBoard={...board,pins:board.pins.map(pin=>pin.group==='split-power-rail'?{...pin,net:pin.net?.replace(/-\d+$/,'')}:pin)},legacy=makeProject([supply,legacyBoard,resistor],[wire('rail-feed',['supply','OUT+'],['legacy-bb',first.id]),wire('rail-load',['resistor',resistor.pins[0].id],['legacy-bb',second.id])]),migrated=normalizeProjectNames(legacy);
  expect(migrated.components.map(component=>component.id)).toEqual(legacy.components.map(component=>component.id));expect(migrated.wires.map(({id,from,to})=>({id,from,to}))).toEqual(legacy.wires.map(({id,from,to})=>({id,from,to})));expect(netOf(migrated,'supply','OUT+')).not.toBe(netOf(migrated,'resistor',resistor.pins[0].id));
 });
});
