import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {getBounds} from '@gltf-transform/functions';
import {ComponentSchema,initialProject} from '../src/model';
import {BUZZER_BASE_Z,BUZZER_DIMENSIONS,BUZZER_MODEL_ID,buzzerComponent} from '../src/buzzer';
import {useEditor} from '../src/store';

describe('3–5 V active buzzer',()=>{
 it('adds one calibrated buzzer with polarity-correct pin anchors',()=>{
  const part=buzzerComponent('buzzer');
  expect(part.modelId).toBe(BUZZER_MODEL_ID);expect(part.dimensions).toEqual(BUZZER_DIMENSIONS);
  expect(part.name).toBe('Buzzer');
  expect(part.pins.map(pin=>[pin.id,pin.localPosition])).toEqual([['positive',[0,5,BUZZER_BASE_Z]],['negative',[0,-5,BUZZER_BASE_Z]]]);
  expect(part.geometry).toMatchObject({calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:true,modelCenter:[0,0,-BUZZER_BASE_Z]});
  expect(ComponentSchema.parse(part)).toEqual(part);
  useEditor.getState().loadProject({...initialProject,components:[],wires:[]});
  useEditor.getState().addComponent(BUZZER_MODEL_ID);
  expect(useEditor.getState().project.components).toHaveLength(1);
  expect(useEditor.getState().project.components[0].modelId).toBe(BUZZER_MODEL_ID);
 });

 it('loads a compact smooth model with physical bounds and separate black housing and metal pins',async()=>{
  const part=buzzerComponent('bounds');
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc=await io.read('public/models/buzzer-3-3v-5v.glb');
  expect(doc.getRoot().listMeshes()).toHaveLength(3);
  expect(doc.getRoot().listMaterials().map(material=>material.getName())).toEqual(['Matte black molded ABS','Nickel plated terminals']);
  const bounds=getBounds(doc.getRoot().listScenes()[0]);
  for(let axis=0;axis<3;axis++){
   const center=part.geometry!.modelCenter![axis];
   expect(bounds.min[axis]-center).toBeCloseTo([-6,-6,BUZZER_BASE_Z][axis],1);
   expect(bounds.max[axis]-center).toBeCloseTo([6,6,BUZZER_BASE_Z+14][axis],1);
  }
  const {stat}=await import('node:fs/promises');
  expect((await stat('public/models/buzzer-3-3v-5v.glb')).size).toBeLessThan(200_000);
 });
});
