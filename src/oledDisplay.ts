import type {Component,Pin,Wire} from './model';

export const OLED_DISPLAY_MODEL_ID='oled-display';
export const OLED_DISPLAY_VARIANTS=['0.91-i2c','0.96-i2c','1.3-i2c','1.3-spi'] as const;
export type OledDisplayVariant=typeof OLED_DISPLAY_VARIANTS[number];
type VariantDefinition={label:string;modelUrl:string;dimensions:[number,number,number];modelCenter:[number,number,number];pins:Pin[];modelSource:string};
const pin=(id:string,label:string,index:number,localPosition:[number,number,number],side:Pin['side']='top'):Pin=>({id,label,side,index,physicalPosition:index+1,electrical:/^(VCC|3V3|5V)$/.test(label)?'power-in':label==='GND'?'ground':'bidirectional',localPosition,cadPosition:[...localPosition],exitDirection:[0,0,-1]});
const pin4=(xs:number[],y:number,z:number):Pin[]=>[
 pin('gnd','GND',0,[xs[0],y,z]),pin('vcc','VCC',1,[xs[1],y,z]),pin('scl','SCL',2,[xs[2],y,z]),pin('sda','SDA',3,[xs[3],y,z]),
];
const definitions:Record<OledDisplayVariant,VariantDefinition>={
 '0.91-i2c':{label:'0.91 in · 128 × 32 · I²C',modelUrl:'/models/oled-0.91-i2c.glb?v=oled-real-9',dimensions:[38.3,12.1,5.11],modelCenter:[0,0,4.94],pins:[pin('gnd','GND',0,[-17.55,-3.81,-5],'left'),pin('vcc','VCC',1,[-17.55,-1.27,-5],'left'),pin('scl','SCL',2,[-17.55,1.27,-5],'left'),pin('sda','SDA',3,[-17.55,3.81,-5],'left')],modelSource:'oled-0-91-128x32-1.snapshot.1/OLED_0.91_128x32.stp'},
 '0.96-i2c':{label:'0.96 in · 128 × 64 · I²C',modelUrl:'/models/oled-0.96-i2c.glb?v=oled-real-7',dimensions:[26.3,27,2.65],modelCenter:[0,0,5],pins:pin4([-3.81,-1.27,1.27,3.81],11.5,-5),modelSource:'display-oled-0-96-128x64-i2c-1.snapshot.11/Display_OLED_0.96_128x64.step'},
 '1.3-i2c':{label:'1.3 in · 128 × 64 · I²C (4 pin)',modelUrl:'/models/oled-1.3-i2c.glb?v=oled-real-7',dimensions:[35.4,33.5,2.705],modelCenter:[0,-14.75,4.4],pins:pin4([-3.81,-1.27,1.27,3.81],14.75,-5),modelSource:'1-3-oled-display-128x64-1.snapshot.5/stp/AZ-Delivery - OLED13 IIC.stp'},
 '1.3-spi':{label:'1.3 in · 128 × 64 · SPI (7 pin)',modelUrl:'/models/oled-1.3-spi.glb?v=oled-real-7',dimensions:[35.4,33.5,2.705],modelCenter:[0,-14.75,4.4],pins:[pin('gnd','GND',0,[-7.62,14.75,-5]),pin('vcc','VCC',1,[-5.08,14.75,-5]),pin('sck','D0 / SCK',2,[-2.54,14.75,-5]),pin('mosi','D1 / MOSI',3,[0,14.75,-5]),pin('reset','RES',4,[2.54,14.75,-5]),pin('dc','DC',5,[5.08,14.75,-5]),pin('cs','CS',6,[7.62,14.75,-5])],modelSource:'1-3-oled-display-128x64-1.snapshot.5/stp/HiLetgo - DM-OLED13-625.stp'},
};

export function oledVariantDefinition(variant:OledDisplayVariant){return definitions[variant]}
export function oledDisplayComponent(id=`${OLED_DISPLAY_MODEL_ID}-${Date.now()}`,variant:OledDisplayVariant='0.96-i2c'):Component{
 const definition=definitions[variant];
 return {id,modelId:OLED_DISPLAY_MODEL_ID,name:'OLED Display',position:[0,0,0],rotation:[0,0,0],oledDisplay:{variant},dimensions:[...definition.dimensions],pins:definition.pins.map(item=>({...item})),geometry:{kind:'model',quality:'detailed',modelFormat:'glb',modelUrl:definition.modelUrl,modelCenter:[...definition.modelCenter],modelSource:definition.modelSource,sourceFilename:definition.modelSource.split('/').at(-1),calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:true,pinToleranceMm:.1,pinMappingVersion:1,category:'Displays / OLED'}};
}
export function setOledDisplayVariant(component:Component,variant:OledDisplayVariant):Component{
 const next=oledDisplayComponent(component.id,variant);
 return {...next,name:component.name,position:component.position,rotation:component.rotation,visible:component.visible};
}
export function incompatibleConnectedOledPins(component:Component,variant:OledDisplayVariant,wires:Wire[]):string[]{
 const pins=new Set(definitions[variant].pins.map(item=>item.id));
 return [...new Set(wires.flatMap(wire=>[
  wire.from.componentId===component.id&&!pins.has(wire.from.pinId)?wire.from.pinId:null,
  wire.to.componentId===component.id&&!pins.has(wire.to.pinId)?wire.to.pinId:null,
 ]).filter((pinId):pinId is string=>pinId!==null))];
}
