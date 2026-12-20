import {describe,it,expect} from 'vitest';
import {BREADBOARD_COMPONENT,RESISTOR_COMPONENT,initialProject,type Component,type Project,type Wire} from '../src/model';
import {generateCircuitDiagram,diagramPinKey} from '../src/schematic';

const supply:Component={id:'psu',modelId:'external-5v-supply',name:'Power Supply',outputVoltage:5,position:[0,-60,0],rotation:[0,0,0],dimensions:[30,24,12],pins:[{id:'OUT+',label:'5V OUT',side:'top',index:0,electrical:'power-out',voltage:5},{id:'GND',label:'GND OUT',side:'top',index:1,electrical:'ground',voltage:0}]};
const board:Component={...structuredClone(BREADBOARD_COMPONENT),id:'bb'};
const r1:Component={...structuredClone(RESISTOR_COMPONENT),id:'r1'};
const wire=(id:string,a:[string,string],b:[string,string]):Wire=>({id,from:{componentId:a[0],pinId:a[1]},to:{componentId:b[0],pinId:b[1]},color:'#d33',diameter:1,label:'',curvature:19});
const project=(wires:Wire[]):Project=>({...initialProject,components:[supply,board,r1],wires});
const netOf=(p:Project,component:string,pin:string)=>generateCircuitDiagram(p,{allPins:true}).nets.find(n=>n.ports.includes(diagramPinKey(component,pin)))?.id;
const r1Pin=r1.pins[0].id;

describe('breadboard strips join their holes',()=>{
 it('connects two wires that land in the same five-hole strip',()=>{
  const p=project([wire('w1',['psu','OUT+'],['bb','A10']),wire('w2',['r1',r1Pin],['bb','C10'])]);
  expect(netOf(p,'psu','OUT+')).toBeDefined();
  expect(netOf(p,'psu','OUT+')).toBe(netOf(p,'r1',r1Pin));
 });
 it('keeps the two sides of the centre gap and neighbouring columns apart',()=>{
  const p=project([wire('w1',['psu','OUT+'],['bb','A10']),wire('w2',['r1',r1Pin],['bb','F10']),wire('w3',['psu','GND'],['bb','A11'])]);
  expect(netOf(p,'psu','OUT+')).not.toBe(netOf(p,'r1',r1Pin));
  expect(netOf(p,'psu','OUT+')).not.toBe(netOf(p,'psu','GND'));
 });
 it('connects holes along one rail segment but not across the split',()=>{
  const left=board.pins.filter(p=>p.net?.startsWith('TOP+-L-1')),right=board.pins.find(p=>p.net?.startsWith('TOP+-R-1'))!;
  expect(left.length).toBeGreaterThan(1);
  const joined=project([wire('w1',['psu','OUT+'],['bb',left[0].id]),wire('w2',['r1',r1Pin],['bb',left[left.length-1].id])]);
  expect(netOf(joined,'psu','OUT+')).toBe(netOf(joined,'r1',r1Pin));
  const split=project([wire('w1',['psu','OUT+'],['bb',left[0].id]),wire('w2',['r1',r1Pin],['bb',right.id])]);
  expect(netOf(split,'psu','OUT+')).not.toBe(netOf(split,'r1',r1Pin));
 });
 it('never joins the same strip on two different breadboards',()=>{
  const second:Component={...structuredClone(BREADBOARD_COMPONENT),id:'bb2'};
  const p:Project={...initialProject,components:[supply,board,second,r1],wires:[wire('w1',['psu','OUT+'],['bb','A10']),wire('w2',['r1',r1Pin],['bb2','C10'])]};
  expect(netOf(p,'psu','OUT+')).not.toBe(netOf(p,'r1',r1Pin));
 });
 it('reports a supply shorted to ground through one strip',()=>{
  const p=project([wire('w1',['psu','OUT+'],['bb','A5']),wire('w2',['psu','GND'],['bb','E5'])]);
  expect(generateCircuitDiagram(p).issues.some(i=>/both supply and ground/.test(i))).toBe(true);
 });
});
