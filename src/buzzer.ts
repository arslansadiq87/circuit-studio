import type {Component,Pin} from './model';

export const BUZZER_MODEL_ID='buzzer-3-3v-5v';
export const BUZZER_MODEL_URL='/models/buzzer-3-3v-5v.glb';
export const BUZZER_DIMENSIONS:[number,number,number]=[12,12,14];
export const BUZZER_BASE_Z=-5;

/** Pin tips and the STEP's molded + symbol are at y=+5 mm. */
export const buzzerPins:Pin[]=[
 {id:'positive',label:'+',side:'right',index:0,physicalPosition:1,electrical:'power',voltage:5,localPosition:[0,5,BUZZER_BASE_Z],exitDirection:[0,0,-1]},
 {id:'negative',label:'−',side:'left',index:0,physicalPosition:2,electrical:'ground',localPosition:[0,-5,BUZZER_BASE_Z],exitDirection:[0,0,-1]},
];

export function buzzerComponent(id=`${BUZZER_MODEL_ID}-${Date.now()}`):Component{
 return {id,modelId:BUZZER_MODEL_ID,name:'Buzzer',position:[0,0,0],rotation:[0,0,0],dimensions:[...BUZZER_DIMENSIONS],pins:buzzerPins.map(pin=>({...pin})),geometry:{kind:'model',quality:'detailed',modelFormat:'glb',modelUrl:BUZZER_MODEL_URL,modelCenter:[0,0,-BUZZER_BASE_Z],modelSource:'3-3v-5v-buzzer-1.snapshot.3/Buzzer.step',sourceFilename:'Buzzer.step',calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:true,pinToleranceMm:0.1,pinMappingVersion:1,meshCount:3,category:'Buzzers / Audible'}};
}
