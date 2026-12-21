import type {Component} from './model';
import {CAPACITOR_MODEL_ID} from './capacitor';
import {DIODE_MODEL_ID} from './diode';
import {LedProperties} from './LedProperties';
import {PowerSupplyProperties} from './PowerSupplyProperties';
import {UsbBreakoutPinout} from './UsbBreakoutPinout';
import {BreadboardPinout} from './BreadboardPinout';
import {ResistorProperties} from './ResistorProperties';
import {CapacitorProperties} from './CapacitorProperties';
import {DiodeProperties} from './DiodeProperties';
import {WroomPinout} from './WroomPinout';

export function InspectorProperties({component}:{component:Component}){
 return <>
  {component.modelId==='usb-a-female'&&component.geometry?.kind==='model'&&<UsbBreakoutPinout component={component}/>}
  {component.modelId==='breadboard'&&<BreadboardPinout component={component}/>}
  {component.modelId==='external-5v-supply'&&<PowerSupplyProperties component={component}/>}
  {component.modelId==='led'&&<LedProperties component={component}/>}
  {component.modelId==='resistor'&&<ResistorProperties component={component}/>}
  {component.modelId===CAPACITOR_MODEL_ID&&<CapacitorProperties component={component}/>}
  {component.modelId===DIODE_MODEL_ID&&<DiodeProperties component={component}/>}
  {(component.modelId==='esp32-wroom'||component.modelId==='esp32-c6-supermini'||component.modelId==='esp32-c3-zero'||component.modelId==='esp32-30pin')&&<WroomPinout component={component}/>}
 </>;
}
