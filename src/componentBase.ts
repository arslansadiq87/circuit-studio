import {Component} from './model';

// Z translations from each built-in model's measured local lower bound to the shared workspace base plane.
const measuredBaseOffsets:Record<string,number>={
 'yd-esp32-s3-v34':8.2,
 'esp32-wroom':6.5,
 'esp32-30pin':9.3677,
 'esp32-c3-zero':.8,
 'esp32-c6-supermini':9.175,
 led:2,
 'usb-a-female':6.1,
 resistor:1.170016,
 ldr:0,
 'stepper-24byj-48':0,
 dvr8825:0,
 'sonoff-cam-s3w':0,
 'arduino-uno-r3':2.4787,
 'relay-module-4-channel':0,
 'screw-terminal-block':0,
 'buzzer-3-3v-5v':10,
 'tactile-switch-6mm-smt':0,
 'rotary-potentiometer-10k':8.800127,
 'sot23-package':0,
};

export function componentBaseZ(component:Component):number{
 const measured=measuredBaseOffsets[component.modelId];
 if(measured!==undefined)return measured;
 // User imported models are fitted around their center by the runtime model loader.
 if(component.geometry?.kind==='model'&&!component.geometry.origin&&component.dimensions)return component.dimensions[2]/2;
 if(component.modelId.startsWith('custom:')&&component.dimensions)return component.dimensions[2]/2;
 if(component.geometry?.kind==='procedural-pcb'&&component.dimensions)return component.dimensions[2]/2;
 return 0;
}
