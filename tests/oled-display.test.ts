import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {getBounds} from '@gltf-transform/functions';
import {MeshoptDecoder} from 'meshoptimizer';
import {ComponentSchema,initialProject,normalizeProjectNames} from '../src/model';
import {OLED_DISPLAY_MODEL_ID,OLED_DISPLAY_VARIANTS,oledDisplayComponent,oledVariantDefinition,setOledDisplayVariant,incompatibleConnectedOledPins} from '../src/oledDisplay';
import {useEditor} from '../src/store';
import {modelUrl} from '../src/modelCache';
import {calibratedModelScale} from '../src/geometry';

describe('OLED Display',()=>{
 it('provides the three screen sizes and the 1.3 inch I2C and SPI pinouts',()=>{
  expect(OLED_DISPLAY_VARIANTS).toEqual(['0.91-i2c','0.96-i2c','1.3-i2c','1.3-spi']);
  const i2c=oledDisplayComponent('oled');expect(i2c.name).toBe('OLED Display');expect(i2c.modelId).toBe(OLED_DISPLAY_MODEL_ID);
  expect(i2c.oledDisplay?.variant).toBe('0.96-i2c');expect(i2c.pins.map(pin=>pin.id)).toEqual(['gnd','vcc','scl','sda']);
  const spi=setOledDisplayVariant(i2c,'1.3-spi');
  expect(spi.id).toBe(i2c.id);expect(spi.position).toBe(i2c.position);expect(spi.pins.map(pin=>pin.id)).toEqual(['gnd','vcc','sck','mosi','reset','dc','cs']);
  expect(spi.pins.map(pin=>pin.localPosition?.[2])).toEqual(Array(7).fill(-5));
  expect(ComponentSchema.parse(spi)).toEqual(spi);
  useEditor.getState().loadProject({...initialProject,components:[],wires:[]});
  useEditor.getState().addComponent(OLED_DISPLAY_MODEL_ID);
  expect(useEditor.getState().project.components).toHaveLength(1);
  expect(useEditor.getState().project.components[0].modelId).toBe(OLED_DISPLAY_MODEL_ID);
 });

 it('preserves connected wires when a model switch keeps their pins and blocks removed pin IDs',()=>{
  const i2c=oledDisplayComponent('oled','0.91-i2c');
  const compatible={id:'wire-compatible',from:{componentId:'oled',pinId:'sda'},to:{componentId:'other',pinId:'P1'},color:'#fff',diameter:1,label:'SDA',curvature:0};
  expect(incompatibleConnectedOledPins(i2c,'1.3-i2c',[compatible])).toEqual([]);
  expect(incompatibleConnectedOledPins(i2c,'1.3-spi',[compatible])).toEqual(['sda']);
 });

 it('upgrades saved OLED model URLs and dimensions while preserving component and wire identity',()=>{
  for(const variant of OLED_DISPLAY_VARIANTS){
   const current=oledDisplayComponent(`saved-${variant}`,variant),legacy={...current,geometry:{...current.geometry!,modelUrl:current.geometry!.modelUrl!.replace(/oled-real-\d+/,'oled-real-2')}};
   expect(modelUrl(legacy,'high')).toBe(oledVariantDefinition(variant).modelUrl);
   const wire={id:`wire-${variant}`,from:{componentId:legacy.id,pinId:legacy.pins[0].id},to:{componentId:'other',pinId:'P1'},color:'#fff',diameter:1,label:'OLED power',curvature:0};
   const migrated=normalizeProjectNames({...initialProject,components:[legacy],wires:[wire]}),component=migrated.components[0];
   expect(component.id).toBe(legacy.id);expect(component.position).toEqual(legacy.position);
   expect(component.geometry?.modelUrl).toBe(oledVariantDefinition(variant).modelUrl);
   expect(component.dimensions).toEqual(oledVariantDefinition(variant).dimensions);
   expect(migrated.wires[0].from).toEqual(wire.from);expect(migrated.wires[0].to).toEqual(wire.to);
  }
  const legacy=oledDisplayComponent('legacy-asset','0.91-i2c');
  const scale=calibratedModelScale(legacy,[38.3,12.4,11.71]);
  expect([38.3*scale[0],12.4*scale[1],11.71*scale[2]]).toEqual(legacy.dimensions);
 });

 it('loads all optimized models with calibrated board-plane anchors and realistic materials',async()=>{
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
  for(const variant of OLED_DISPLAY_VARIANTS){
   const definition=oledVariantDefinition(variant),assetPath=`public${definition.modelUrl.split('?')[0]}`,doc=await io.read(assetPath);
   expect(doc.getRoot().listMeshes().length).toBeGreaterThan(0);
   const materials=doc.getRoot().listMaterials().map(material=>material.getName());
   expect(materials).toContain('Deep blue OLED PCB');
   expect(materials).not.toContain('Cyan OLED pixels');
   expect(materials).not.toContain('OLED bezel');
   expect(materials).toContain('OLED black glass');
   if(variant==='0.91-i2c')expect(materials).not.toContain('Gold plated header pins');
   else expect(materials).toContain('Gold plated header pins');
   if(variant==='0.91-i2c'||variant==='0.96-i2c')expect(materials).toContain('Silver plated mounting rings');
   const bounds=getBounds(doc.getRoot().listScenes()[0]),center=definition.modelCenter;
   const measured=bounds.max.map((value,index)=>value-bounds.min[index]);
   expect(measured.every((value,index)=>Math.abs(value-definition.dimensions[index])<=.15)).toBe(true);
   const expectedMinZ=variant==='0.91-i2c'?-2.6:variant==='0.96-i2c'?-.1:-.6;
   expect(bounds.min[2]).toBeCloseTo(expectedMinZ,1);
   const expectedContactZ=variant==='0.91-i2c'?-.06:variant==='0.96-i2c'?0:-.6;
   expect(center[2]-5).toBeCloseTo(expectedContactZ,1);
   expect(definition.pins.every(pin=>pin.localPosition?.[2]===-5)).toBe(true);
   expect(definition.pins.length).toBe(variant==='1.3-spi'?7:4);
   const {stat}=await import('node:fs/promises');
   expect((await stat(assetPath)).size).toBeLessThan(150_000);
  }
 });
});
