import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three-stdlib';
import {MeshoptDecoder} from 'meshoptimizer/decoder';
import {relayModuleComponent} from '../src/relayModule';
import {initialProject,normalizeProjectNames,ProjectSchema,type Component,type Wire} from '../src/model';
import {makeWireCurve,worldPin,worldPinDirection,worldPinWireEntry} from '../src/geometry';
import {generateCircuitDiagram} from '../src/schematic';

const relay=relayModuleComponent('relay');
const target:Component={id:'target',modelId:'generic-pcb',name:'Target',position:[0,60,0],rotation:[0,0,0],pins:relay.pins.map((p,index)=>({id:p.id,label:p.id,side:'bottom',index,localPosition:[index*2-17,0,6]}))};
const wires:Wire[]=relay.pins.map(pin=>({id:pin.id,from:{componentId:relay.id,pinId:pin.id},to:{componentId:target.id,pinId:pin.id},color:'#ef5555',diameter:1,label:pin.id,curvature:19}));

describe('original four-channel relay module',()=>{
 it('has 18 stable, isolated electrical contacts with the silk-screen order on opposite edges',()=>{
  expect(relay.pins.map(p=>p.id)).toEqual(['DC+','DC-','IN1','IN2','IN3','IN4',...Array.from({length:4},(_,i)=>['NO','COM','NC'].map(c=>`CH${i+1}_${c}`)).flat()]);
  expect(relay.pins.slice(0,6).map(p=>p.electrical)).toEqual(['power-in','ground','input','input','input','input']);
  expect(relay.pins.every(p=>!p.net)).toBe(true);
  const diagram=generateCircuitDiagram({...initialProject,components:[relay,target],wires});
  expect(diagram.nets).toHaveLength(18);
  for(const net of diagram.nets)expect(net.ports.filter(p=>p.includes('"relay"'))).toHaveLength(1);
 });
 it('measures each aperture against the actual GLB housing and verifies the insertion corridor',async()=>{
  const bytes=readFileSync('public/models/relay-module-4-channel.glb');
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,'');
  const holder=new THREE.Group();scene.position.set(-37.5,2.101717906715211,-25);holder.add(scene);holder.rotation.x=Math.PI/2;holder.updateMatrixWorld(true);
  const terminalMeshes:THREE.Mesh[]=[];holder.traverse(o=>{if(o instanceof THREE.Mesh&&(o.name.startsWith('DG-301')||o.name.startsWith('=>011'))){(o.material as THREE.Material).side=THREE.DoubleSide;terminalMeshes.push(o)}});
  for(const pin of relay.pins){const entry=worldPinWireEntry(pin,relay)!;const direction=entry.insertionDirection;const origin=entry.opening.clone().addScaledVector(direction,-1);const ray=new THREE.Raycaster(origin,direction,0,10);const hits=ray.intersectObjects(terminalMeshes,false);expect(hits[0].distance,pin.id).toBeCloseTo(8,2);expect(worldPin(pin,relay).distanceTo(entry.opening.clone().addScaledVector(direction,entry.insertionDepth))).toBeLessThan(1e-7);}
 });
 it('preserves horizontal insertion and contact endpoints in every routing mode after translation and rotation',()=>{
  for(const rotation of [[0,0,0],[0,0,90],[20,15,180]] as const){const moved:Component={...relay,position:[12,-9,3],rotation:[...rotation]};for(const pin of moved.pins){const entry=worldPinWireEntry(pin,moved)!,a=worldPin(pin,moved),b=worldPin(target.pins.find(p=>p.id===pin.id)!,target);for(const mode of ['auto','clean','straight','orthogonal','manual'] as const){const wire={...wires.find(w=>w.id===pin.id)!,routeMode:mode,bendPoints:[[80,80,25]] as [number,number,number][]};const curve=makeWireCurve(wire,a,b,worldPinDirection(pin,moved),new THREE.Vector3(0,-1,0),entry,undefined,[moved,target]);expect(curve.getPoint(0).distanceTo(a)).toBeLessThan(1e-5);expect(curve.getPoint(1).distanceTo(b)).toBeLessThan(1e-5);expect(curve.getTangent(0).dot(entry.insertionDirection)).toBeLessThan(-.99);}}}
 });
 it('upgrades previously saved place-only copies and preserves identity and wires',()=>{
  const old={...relay,pins:[],position:[4,5,0] as [number,number,number],rotation:[0,0,90] as [number,number,number]};const restored=normalizeProjectNames(ProjectSchema.parse({...initialProject,components:[old,target],wires}));expect(restored.components[0].pins).toEqual(relay.pins);expect(restored.components[0].position).toEqual(old.position);expect(restored.components[0].rotation).toEqual(old.rotation);expect(restored.wires.map(w=>w.from)).toEqual(wires.map(w=>w.from));
 });
});
