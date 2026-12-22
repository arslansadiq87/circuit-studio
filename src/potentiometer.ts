import type {Component,Pin} from './model';

export const POTENTIOMETER_MODEL_ID='rotary-potentiometer-10k';
export const POTENTIOMETER_MODEL_URL='/models/rotary-potentiometer.glb?v=step-geometry-3';
export const POTENTIOMETER_VALUES_OHMS=[1_000,2_000,5_000,10_000,20_000,50_000,100_000,250_000,500_000,1_000_000] as const;
export type PotentiometerValue=typeof POTENTIOMETER_VALUES_OHMS[number];

// The STEP-derived GLB is oriented with terminals down and shaft up.
// Terminal centers are x=-5.25, 0, +5.25 at the board edge y=-11.85.
export const POTENTIOMETER_PINS:Pin[]=[
 {id:'ccw',label:'CCW',side:'left',index:0,physicalPosition:1,electrical:'passive',localPosition:[-5.25,-11.85,-5],exitDirection:[0,-1,0]},
 {id:'wiper',label:'Wiper',side:'top',index:0,physicalPosition:2,electrical:'passive',localPosition:[0,-11.85,-5],exitDirection:[0,-1,0]},
 {id:'cw',label:'CW',side:'right',index:0,physicalPosition:3,electrical:'passive',localPosition:[5.25,-11.85,-5],exitDirection:[0,-1,0]},
];

export function potentiometerComponent(id=`${POTENTIOMETER_MODEL_ID}-${Date.now()}`,resistanceOhms:PotentiometerValue=10_000):Component{
 return {id,modelId:POTENTIOMETER_MODEL_ID,name:'Potentiometer',position:[0,0,0],rotation:[-270,0,0],resistanceOhms,pins:POTENTIOMETER_PINS.map(pin=>({...pin})),dimensions:[17,23.7,24.75],geometry:{kind:'model',quality:'detailed',modelFormat:'glb',modelUrl:POTENTIOMETER_MODEL_URL,modelCenter:[0,0,0],modelSource:'10k-rotary-potentiometer-1.snapshot.1',sourceFilename:'Potentiom?tre 10K.STEP',calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:true,pinToleranceMm:0.1,pinMappingVersion:3,meshCount:5,category:'Potentiometers / Rotary'}};
}
