import type {Component,Pin} from './model';

export const SCREW_TERMINAL_MODEL_ID='screw-terminal-block';
export const SCREW_TERMINAL_PITCH_MM=3.5;
export const SCREW_TERMINAL_MAX_PINS=20;
export const SCREW_TERMINAL_MODEL_URL='/models/screw-terminal-3.5mm-unit.glb?v=meshopt-3';
export type ScrewTerminalConfig={pinCount:number;referenceDesignator:string;housingColor:string;showTerminalLabels:boolean;pinOverrides?:Record<string,{label:string;electrical?:string}>};

const cadEnvelope:Component={id:SCREW_TERMINAL_MODEL_ID,modelId:SCREW_TERMINAL_MODEL_ID,name:'Screw Terminal Block',position:[0,0,0],rotation:[0,0,0],dimensions:[3.5,6.8,11.89],screwTerminal:{pinCount:1,referenceDesignator:'',housingColor:'#49a954',showTerminalLabels:true},pins:[],geometry:{kind:'model',quality:'detailed',modelFormat:'glb',modelUrl:SCREW_TERMINAL_MODEL_URL,modelCenter:[0,0,0],modelSource:'User-supplied 2445P terminal block STEP, converted to one reusable CAD terminal cell',sourceFilename:'2445P Screw Terminal Block- 2 Pin, 3.5mm Pitch.STEP',sourceSha256:'68ce160b39a2941e481b6fc3b8bee2b77a2616aad049865c88a837b41a266c27',modelContentHash:'5c089bcc6e606ed31464c30c8c00f79fb67bbdf969379a67ecd4e63a9d4f156a',calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:false,pinToleranceMm:.02,category:'Connectors'}};

function terminalPins(index:number,overrides:Record<string,{label:string;electrical?:string}>={}):Pin[]{
 const n=index+1,x=index*SCREW_TERMINAL_PITCH_MM,localNet=`terminal-${n}`,label=overrides[`T${n}_FRONT`]?.label??String(n),electrical=overrides[`T${n}_FRONT`]?.electrical??'unspecified';
 return [
  {id:`T${n}_FRONT`,label,side:'left',index,physicalPosition:n,localPosition:[x,-1.6236,4.175],exitDirection:[0,-1,0],wireEntry:{entryPosition:[x,-1.6236,4.175],insertionDirection:[0,1,0],insertionDepth:.75,approachLength:4,clearanceDirection:[0,-1,0],clearanceOffset:3},electrical,net:localNet,group:`terminal-${n}-front`},
  {id:`T${n}_BOTTOM`,label,side:'bottom',index,physicalPosition:n,localPosition:[x,0,0],exitDirection:[0,0,-1],electrical,net:localNet,group:`terminal-${n}-bottom`},
 ];
}
export function makeScrewTerminalComponent(id=`${SCREW_TERMINAL_MODEL_ID}-${Date.now()}`,count=2):Component{
 const pinCount=Math.max(1,Math.min(SCREW_TERMINAL_MAX_PINS,Math.trunc(count)||1)),screwTerminal={...cadEnvelope.screwTerminal!,pinCount};
 return {...structuredClone(cadEnvelope),id,dimensions:[pinCount*SCREW_TERMINAL_PITCH_MM,6.8,11.89],screwTerminal,pins:Array.from({length:pinCount},(_,index)=>index).flatMap(index=>terminalPins(index))};
}
export function resizeScrewTerminal(component:Component,count:number):Component{
 if(component.modelId!==SCREW_TERMINAL_MODEL_ID)throw new Error('Component is not a screw terminal block');
 const pinCount=Math.max(1,Math.min(SCREW_TERMINAL_MAX_PINS,Math.trunc(count)||1)),oldConfig=component.screwTerminal??makeScrewTerminalComponent(component.id).screwTerminal!,overrides={...(oldConfig.pinOverrides??{})};
 for(let i=1;i<=Math.min(oldConfig.pinCount,pinCount);i++){
  const front=component.pins.find(pin=>pin.id===`T${i}_FRONT`),bottom=component.pins.find(pin=>pin.id===`T${i}_BOTTOM`);const pin=front??bottom;if(pin)overrides[`T${i}_FRONT`]={label:pin.label,electrical:pin.electrical};
 }
 const screwTerminal={...oldConfig,pinCount,pinOverrides:overrides},pins=Array.from({length:pinCount},(_,index)=>index).flatMap(index=>terminalPins(index,overrides));
 return {...component,dimensions:[pinCount*SCREW_TERMINAL_PITCH_MM,6.8,11.89],screwTerminal,pins};
}
export function normalizeScrewTerminal(component:Component):Component{
 if(component.modelId!==SCREW_TERMINAL_MODEL_ID)return component;
 const count=Math.max(1,Math.min(SCREW_TERMINAL_MAX_PINS,Math.trunc(component.screwTerminal?.pinCount??(Math.floor(component.pins.length/2)||2))));
 const target=resizeScrewTerminal({...makeScrewTerminalComponent(component.id,count),...component,screwTerminal:{...makeScrewTerminalComponent(component.id,count).screwTerminal!,...component.screwTerminal,pinCount:count}},count);
 const refreshed={...target,geometry:structuredClone(cadEnvelope.geometry)};return JSON.stringify([refreshed.screwTerminal,refreshed.pins,refreshed.dimensions,refreshed.geometry])===JSON.stringify([component.screwTerminal,component.pins,component.dimensions,component.geometry])?component:refreshed;
}
export function logicalTerminalPinId(pin:Pin){return pin.id.endsWith('_BOTTOM')?pin.id.replace('_BOTTOM','_FRONT'):pin.id;}
export function screwTerminalElectricalCount(component:Component){return component.modelId===SCREW_TERMINAL_MODEL_ID?component.screwTerminal?.pinCount??Math.floor(component.pins.length/2):component.pins.length;}
