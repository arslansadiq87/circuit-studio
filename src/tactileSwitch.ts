import type {Component, Pin} from './model';

export const TACTILE_SWITCH_MODEL_ID='tactile-switch-6mm-smt';
export const TACTILE_SWITCH_HEIGHTS=[4.3,5,6,7,8] as const;
// Keep the bottom of each tactile-switch variant on the component Z=0 plane.
export const TACTILE_SWITCH_WORKPLANE_Z=0;
const modelCenterZ=(heightMm:number)=>-heightMm/2;
export type TactileSwitchHeight=typeof TACTILE_SWITCH_HEIGHTS[number];
export type TactileSwitchConfig={heightMm:TactileSwitchHeight};
export const TACTILE_SWITCH_DEFAULTS:TactileSwitchConfig={heightMm:4.3};

export function tactileSwitchModelUrl(height:TactileSwitchHeight){
 // Bump this when regenerated GLBs change; model bytes are cached by URL.
 return `/models/tactile-switch-6mm-smt-h${height.toFixed(1)}.glb?v=black-housing-3`;
}

/** Four pad centers are measured from the supplied STEP, whose bounds are 8 x 6 mm. */
export function tactileSwitchPins(_height:TactileSwitchHeight):Pin[]{
 const z=TACTILE_SWITCH_WORKPLANE_Z;
 return [
  {id:'A1',label:'Contact A · pad 1',side:'left',index:0,physicalPosition:1,electrical:'switch-contact',net:'contact-a',localPosition:[-3.5,-2.25,z],exitDirection:[0,0,-1]},
  {id:'A2',label:'Contact A · pad 2',side:'left',index:1,physicalPosition:2,electrical:'switch-contact',net:'contact-a',localPosition:[-3.5,2.25,z],exitDirection:[0,0,-1]},
  {id:'B1',label:'Contact B · pad 1',side:'right',index:0,physicalPosition:3,electrical:'switch-contact',net:'contact-b',localPosition:[3.5,-2.25,z],exitDirection:[0,0,-1]},
  {id:'B2',label:'Contact B · pad 2',side:'right',index:1,physicalPosition:4,electrical:'switch-contact',net:'contact-b',localPosition:[3.5,2.25,z],exitDirection:[0,0,-1]}
 ];
}

export function tactileSwitchComponent(id=`${TACTILE_SWITCH_MODEL_ID}-${Date.now()}`,heightMm=TACTILE_SWITCH_DEFAULTS.heightMm):Component{
 return {id,modelId:TACTILE_SWITCH_MODEL_ID,name:'Tacticle Switch',position:[0,0,0],rotation:[0,0,0],dimensions:[8,6,heightMm],pins:tactileSwitchPins(heightMm),tactileSwitch:{heightMm},geometry:{kind:'model',quality:'detailed',modelFormat:'glb',modelUrl:tactileSwitchModelUrl(heightMm),modelCenter:[0,0,modelCenterZ(heightMm)],modelSource:'KLS7-TS6604 STEP CAD supplied with tactile-switches-6mm-smt-1.snapshot.2',sourceFilename:`TS6-SMT_H-${heightMm.toFixed(1)}.step`,calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:true,pinToleranceMm:0.05,pinMappingVersion:1,meshCount:7,category:'Switches / Tactile'}};
}

/** Keep switch contacts on the board plane for projects saved before bottom alignment. */
export function normalizeTactileSwitchComponent(component:Component):Component{
 if(component.modelId!==TACTILE_SWITCH_MODEL_ID)return component;
 const height=component.tactileSwitch?.heightMm??TACTILE_SWITCH_HEIGHTS.find(value=>value===component.dimensions?.[2])??TACTILE_SWITCH_DEFAULTS.heightMm;
 const modelCenter:[number,number,number]=[0,0,modelCenterZ(height)];
 let pinsChanged=false;
 const pins=component.pins.map(pin=>{
  if(!pin.localPosition||pin.localPosition[2]===TACTILE_SWITCH_WORKPLANE_Z)return pin;
  pinsChanged=true;
  return {...pin,localPosition:[pin.localPosition[0],pin.localPosition[1],TACTILE_SWITCH_WORKPLANE_Z] as [number,number,number]};
 });
 const centerMatches=component.geometry?.modelCenter?.every((value,index)=>value===modelCenter[index])??false;
 if(component.name==='Tacticle Switch'&&component.tactileSwitch?.heightMm===height&&component.dimensions?.[2]===height&&centerMatches&&!pinsChanged)return component;
 return {...component,name:'Tacticle Switch',tactileSwitch:{heightMm:height},dimensions:[8,6,height],pins,geometry:{...component.geometry,kind:'model',modelFormat:'glb',modelUrl:tactileSwitchModelUrl(height),modelCenter}};
}

export function setTactileSwitchHeight(component:Component,heightMm:TactileSwitchHeight):Component{
 const next=tactileSwitchComponent(component.id,heightMm);
 return {...next,name:component.name,position:component.position,rotation:component.rotation,visible:component.visible};
}
