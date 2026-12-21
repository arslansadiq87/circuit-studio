import type {Component,Pin} from './model';

export const POTENTIOMETER_MODEL_ID='rotary-potentiometer-10k';
export const POTENTIOMETER_MODEL_URL='/models/rotary-potentiometer.glb';
export const POTENTIOMETER_VALUES_OHMS=[1_000,2_000,5_000,10_000,20_000,50_000,100_000,250_000,500_000,1_000_000] as const;
export type PotentiometerValue=typeof POTENTIOMETER_VALUES_OHMS[number];

// STEP terminal solids 2–4: centers x=-5.25, 0, +5.25; y=-2.45; z tip=16.25.
// Source is rotated 180° about X for board mounting: shaft horizontal, leads down.
export const POTENTIOMETER_PINS:Pin[]=[
 {id:'ccw',label:'CCW',side:'left',index:0,physicalPosition:1,electrical:'passive',localPosition:[-5.25,5.5,-5],exitDirection:[0,0,-1]},
 {id:'wiper',label:'Wiper',side:'top',index:0,physicalPosition:2,electrical:'passive',localPosition:[0,5.5,-5],exitDirection:[0,0,-1]},
 {id:'cw',label:'CW',side:'right',index:0,physicalPosition:3,electrical:'passive',localPosition:[5.25,5.5,-5],exitDirection:[0,0,-1]},
];

export function potentiometerComponent(id=`${POTENTIOMETER_MODEL_ID}-${Date.now()}`,resistanceOhms:PotentiometerValue=10_000):Component{
 return {id,modelId:POTENTIOMETER_MODEL_ID,name:'Potentiometer',position:[0,0,0],rotation:[0,0,0],resistanceOhms,pins:POTENTIOMETER_PINS.map(pin=>({...pin})),dimensions:[17,23.7,24.75],geometry:{kind:'model',quality:'detailed',modelFormat:'glb',modelUrl:POTENTIOMETER_MODEL_URL,modelCenter:[0,3.05,11.25],modelOrientation:[Math.PI,0,0],modelSource:'10k-rotary-potentiometer-1.snapshot.1/Potentiomètre 10K.STEP',sourceFilename:'Potentiomètre 10K.STEP',calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:true,pinToleranceMm:0.1,pinMappingVersion:1,meshCount:9,category:'Potentiometers / Rotary'}};
}
