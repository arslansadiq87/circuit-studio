import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {getBounds} from '@gltf-transform/functions';
import {ComponentSchema,initialProject} from '../src/model';
import {POTENTIOMETER_MODEL_ID,POTENTIOMETER_MODEL_URL,POTENTIOMETER_PINS,POTENTIOMETER_VALUES_OHMS,potentiometerComponent} from '../src/potentiometer';
import {useEditor} from '../src/store';

describe('rotary potentiometer',()=>{
 it('adds one part with selectable standard resistance values and three calibrated terminals',()=>{
  const part=potentiometerComponent('pot');
  expect(part.modelId).toBe(POTENTIOMETER_MODEL_ID);expect(part.name).toBe('Potentiometer');
  expect(part.resistanceOhms).toBe(10_000);expect(POTENTIOMETER_VALUES_OHMS).toContain(50_000);
  expect(part.pins.map(pin=>[pin.id,pin.localPosition])).toEqual([['ccw',[-5.25,5.5,-5]],['wiper',[0,5.5,-5]],['cw',[5.25,5.5,-5]]]);
  expect(part.geometry).toMatchObject({modelUrl:POTENTIOMETER_MODEL_URL,modelCenter:[0,3.05,11.25],modelOrientation:[Math.PI,0,0],calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:true});
  expect(ComponentSchema.parse(part)).toEqual(part);
  useEditor.getState().loadProject({...initialProject,components:[],wires:[]});
  useEditor.getState().addComponent(POTENTIOMETER_MODEL_ID);
  expect(useEditor.getState().project.components).toHaveLength(1);
  expect(useEditor.getState().project.components[0].resistanceOhms).toBe(10_000);
 });

 it('keeps the transformed mounting pins on the workspace base and the CAD envelope calibrated',async()=>{
  const part=potentiometerComponent('bounds');
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':(await import('meshoptimizer')).MeshoptDecoder});
  const doc=await io.read('public/models/rotary-potentiometer.glb');
  expect(doc.getRoot().listMeshes()).toHaveLength(6);
  expect(doc.getRoot().listMaterials().map(material=>material.getName())).toEqual(['Aluminum potentiometer housing','Brown phenolic terminal board','Tin plated terminals','Dark metal pot can','Nickel plated shaft','Zinc plated mounting hardware']);
  const bounds=getBounds(doc.getRoot().listScenes()[0]);
  const center=part.geometry!.modelCenter!;
  const transformedMin=[bounds.min[0]-center[0],-(bounds.max[1]-center[1]),-(bounds.max[2]-center[2])];
  const transformedMax=[bounds.max[0]-center[0],-(bounds.min[1]-center[1]),-(bounds.min[2]-center[2])];
  for(let axis=0;axis<3;axis++){
   expect(transformedMin[axis]).toBeCloseTo([ -8.5,-11.85,-5][axis],1);
   expect(transformedMax[axis]).toBeCloseTo([8.5,11.85,19.75][axis],1);
  }
  expect(Math.max(...POTENTIOMETER_PINS.map(pin=>pin.localPosition![2]))).toBe(-5);
  const {stat}=await import('node:fs/promises');
  expect((await stat('public/models/rotary-potentiometer.glb')).size).toBeLessThan(1_500_000);
 });
});
