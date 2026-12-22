import type {Component,Pin} from './model';

export const RELAY_MODULE_MODEL_ID='relay-module-4-channel';
export const RELAY_MODULE_MAX_CHANNELS=16;
export const RELAY_CHANNEL_PITCH=16.5;
export const RELAY_LAYOUTS=['automatic','single-row','two-rows'] as const;
export type RelayLayout=typeof RELAY_LAYOUTS[number];
export const RELAY_COIL_VOLTAGES=[3,5,12,24] as const;
export const RELAY_TRIGGER_TYPES=['active-high','active-low'] as const;
export type RelayCoilVoltage=typeof RELAY_COIL_VOLTAGES[number];
export type RelayTriggerType=typeof RELAY_TRIGGER_TYPES[number];
export type RelayModuleConfig={channelCount:number;layout:RelayLayout;channelNames:Record<string,string>;referenceDesignator:string;coilVoltage:RelayCoilVoltage;triggerType:RelayTriggerType;pcbColor:string;housingColor:string;partNumber:string;showBodyMarkings:boolean;showPinLabels:boolean};
export type RelayPlacement={x:number;y:number;angle:number;channel:number};
export const defaultRelayConfig:RelayModuleConfig={channelCount:4,layout:'automatic',channelNames:{},referenceDesignator:'',coilVoltage:3,triggerType:'active-low',pcbColor:'#303b96',housingColor:'#0957b2',partNumber:'SRD-03VDC-SL-C',showBodyMarkings:true,showPinLabels:true};
const height=18.55216;
const originalGeometry:NonNullable<Component['geometry']>={
 kind:'model',quality:'detailed',modelFormat:'glb',modelUrl:'/models/relay-module-4-channel.glb',
 modelCenter:[37.5,-2.101717906715211,25],modelOrientation:[Math.PI/2,0,0],
 modelSource:'Original supplied STEP assembly, converted with Open CASCADE XCAF',
 sourceFilename:'Relay Module - 4 channel.step',sourceSha256:'30a3e698a11adef70adca67b75b72afbc6e6ae0e05deabe3fb19d6ef9bc6a88c',
 modelContentHash:'51e975d2b1a8811313a0f525afe38afd20f646fa04bf5ba6bc6285f48749ef6b',
 calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:false,pinMappingVersion:1,pinToleranceMm:.05,
 meshCount:154,triangleCount:982655,materialCount:28,category:'Relays / Automation'
};
const genericGeometry:NonNullable<Component['geometry']>={
 ...originalGeometry,modelUrl:'/models/relay-module-channel-parts.glb',modelContentHash:'d5d68ae36ceb3f3a0fdda75e72adf0834c1609a603b6986afad6d968447eab9a',
 modelCenter:[0,0,0],modelOrientation:[0,0,0],modelSource:'Generic module assembled from original STEP-derived channel, jumper and control terminal geometry',
 meshCount:undefined,triangleCount:undefined,materialCount:undefined
};
export function relayRows(config:RelayModuleConfig){return config.channelCount>1&&(config.layout==='two-rows'||config.layout==='automatic'&&config.channelCount>8)?2:1;}
export function isOriginalRelay(config:RelayModuleConfig){return config.channelCount===4&&relayRows(config)===1;}
export function relayLayout(config:RelayModuleConfig){
 const rows=relayRows(config),columns=Math.ceil(config.channelCount/rows),original=isOriginalRelay(config);
 const width=original?75:columns*RELAY_CHANNEL_PITCH+23,depth=rows===2?120:50;
 const channels:RelayPlacement[]=Array.from({length:config.channelCount},(_,index)=>{
  const second=rows===2&&index>=columns,column=second?index-columns:index;
  const x=-width/2+12.745+(second?columns-1-column:column)*RELAY_CHANNEL_PITCH;
  return {x,y:rows===1?0:second?-35:35,angle:second?Math.PI:0,channel:index+1};
 });
 const last=channels[columns-1];
 const power=[{x:last.x+12,y:last.y,angle:0,channel:0},{x:last.x+17,y:last.y,angle:0,channel:0}] as RelayPlacement[];
 return {rows,columns,original,dimensions:[width,depth,height] as [number,number,number],channels,power};
}

// Measured original DG-301 terminal geometry, in component millimetres.
function terminal(id:string,silkscreen:string,index:number,x:number,control:boolean,electrical:string):Pin{
 const openingY=control?25-46.965:25-2.505;
 const z=(control?4.0:4.05)+2.101717906715211,outward=control?-1:1,insertionDepth=2.5;
 return {id,label:id,silkscreen,side:control?'bottom':'top',index,physicalPosition:control?index+1:index+7,electrical,
  localPosition:[x,openingY-outward*insertionDepth,z],exitDirection:[0,outward,0],
  wireEntry:{entryPosition:[x,openingY,z],insertionDirection:[0,-outward,0],insertionDepth,approachLength:4,clearanceDirection:[0,outward,0],clearanceOffset:4}};
}
function transformTerminal(pin:Pin,placement:RelayPlacement,aisle:boolean):Pin{
 const sign=placement.angle===0?1:-1;
 const point=([x,y,z]:[number,number,number]):[number,number,number]=>[placement.x+sign*x,placement.y+sign*y,z];
 const direction=([x,y,z]:[number,number,number]):[number,number,number]=>[sign*x,sign*y,z];
 const entry=pin.wireEntry!,exitDirection=direction(pin.exitDirection!);
 return {...pin,side:exitDirection[1]>0?'top':'bottom',localPosition:point(pin.localPosition!),exitDirection,
  wireEntry:{...entry,entryPosition:point(entry.entryPosition),insertionDirection:direction(entry.insertionDirection),clearanceDirection:aisle?[0,0,1]:direction(entry.clearanceDirection),clearanceOffset:aisle?15:entry.clearanceOffset}};
}
export function relayModulePins(config:RelayModuleConfig=defaultRelayConfig):Pin[]{
 const layout=relayLayout(config);
 let control:Pin[],output:Pin[];
 if(layout.original){
  control=['DC+','DC-','IN1','IN2','IN3','IN4'].map((id,index)=>terminal(id,id,index,index*5,true,index===0?'power-in':index===1?'ground':'input'));
  output=layout.channels.flatMap(({x,channel})=>['NO','COM','NC'].map((contact,index)=>terminal(`CH${channel}_${contact}`,contact,(channel-1)*3+index,x+5-index*5,false,'passive')));
 }else{
  control=layout.power.map((placement,index)=>transformTerminal(terminal(index?'DC-':'DC+',index?'DC-':'DC+',index,0,true,index?'ground':'power-in'),placement,layout.rows===2));
  control.push(...layout.channels.map(placement=>transformTerminal(terminal(`IN${placement.channel}`,`IN${placement.channel}`,placement.channel+1,4,true,'input'),placement,layout.rows===2)));
  output=layout.channels.flatMap(placement=>['NO','COM','NC'].map((contact,index)=>transformTerminal(terminal(`CH${placement.channel}_${contact}`,contact,(placement.channel-1)*3+index,5-index*5,false,'passive'),placement,false)));
 }
 return [...control,...output].map((pin,index)=>{const channel=/^(?:CH|IN)(\d+)/.exec(pin.id)?.[1],name=channel?config.channelNames[channel]?.trim():undefined;return {...pin,physicalPosition:index+1,label:name?`${pin.id} (${name})`:pin.id}});
}
export function resizeRelayModule(component:Component,patch:Partial<RelayModuleConfig>):Component{
 const old={...defaultRelayConfig,...component.relayModule};
 const config:RelayModuleConfig={...old,...patch,channelCount:Math.max(1,Math.min(RELAY_MODULE_MAX_CHANNELS,Math.trunc(patch.channelCount??old.channelCount)||1)),channelNames:{...old.channelNames,...patch.channelNames}};
 const dimensions=relayLayout(config).dimensions,geometry=isOriginalRelay(config)?originalGeometry:genericGeometry;
 return {...component,name:!component.relayModule&&component.name==='Relay Module (4 Channel)'?'Relay Module':component.name,relayModule:config,pins:relayModulePins(config),dimensions:component.dimensions?.every((value,index)=>value===dimensions[index])?component.dimensions:dimensions,geometry:JSON.stringify(component.geometry)===JSON.stringify(geometry)?component.geometry:{...geometry}};
}
export function normalizeRelayModule(component:Component):Component{
 if(component.modelId!==RELAY_MODULE_MODEL_ID)return component;
 const next=resizeRelayModule(component,{});
 return JSON.stringify([next.name,next.relayModule,next.pins,next.dimensions,next.geometry])===JSON.stringify([component.name,component.relayModule,component.pins,component.dimensions,component.geometry])?component:next;
}
export function relayModuleComponent(id=`${RELAY_MODULE_MODEL_ID}-${Date.now()}`,count=4):Component{
 return resizeRelayModule({id,modelId:RELAY_MODULE_MODEL_ID,name:'Relay Module',position:[0,0,0],rotation:[0,0,0],pins:[]},{channelCount:count});
}
