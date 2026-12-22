import type {Component} from './model';
import {CAPACITOR_MODEL_ID} from './capacitor';
import {DIODE_MODEL_ID} from './diode';
import {TACTILE_SWITCH_MODEL_ID} from './tactileSwitch';
import {TactileSwitchProperties} from './TactileSwitchProperties';
import {POTENTIOMETER_MODEL_ID} from './potentiometer';
import {PotentiometerProperties} from './PotentiometerProperties';
import {OLED_DISPLAY_MODEL_ID} from './oledDisplay';
import {OledDisplayProperties} from './OledDisplayProperties';
import {SOT23_MODEL_ID} from './sot23Package';
import {Sot23Properties} from './Sot23Properties';
import {LedProperties} from './LedProperties';
import {PowerSupplyProperties} from './PowerSupplyProperties';
import {UsbBreakoutPinout} from './UsbBreakoutPinout';
import {BreadboardPinout} from './BreadboardPinout';
import {ResistorProperties} from './ResistorProperties';
import {CapacitorProperties} from './CapacitorProperties';
import {DiodeProperties} from './DiodeProperties';
import {WroomPinout} from './WroomPinout';
import {SCREW_TERMINAL_MODEL_ID} from './screwTerminal';
import {RELAY_MODULE_MODEL_ID} from './relayModule';
import {RelayModuleProperties} from './RelayModuleProperties';
import {ScrewTerminalProperties} from './ScrewTerminalProperties';

export function InspectorProperties({component}:{component:Component}){
 return <>
  {component.modelId==='usb-a-female'&&component.geometry?.kind==='model'&&<UsbBreakoutPinout component={component}/>}
  {component.modelId==='breadboard'&&<BreadboardPinout component={component}/>}
  {component.modelId==='external-5v-supply'&&<PowerSupplyProperties component={component}/>}
  {component.modelId==='led'&&<LedProperties component={component}/>}
  {component.modelId==='resistor'&&<ResistorProperties component={component}/>}
  {component.modelId===CAPACITOR_MODEL_ID&&<CapacitorProperties component={component}/>}
  {component.modelId===DIODE_MODEL_ID&&<DiodeProperties component={component}/>}
  {component.modelId===TACTILE_SWITCH_MODEL_ID&&<TactileSwitchProperties component={component}/>}
  {component.modelId===POTENTIOMETER_MODEL_ID&&<PotentiometerProperties component={component}/>}
  {component.modelId===OLED_DISPLAY_MODEL_ID&&<OledDisplayProperties component={component}/> }
  {component.modelId===SOT23_MODEL_ID&&<Sot23Properties component={component}/>}
  {component.modelId===RELAY_MODULE_MODEL_ID&&<RelayModuleProperties component={component}/>}
  {component.modelId===SCREW_TERMINAL_MODEL_ID&&<ScrewTerminalProperties component={component}/>}
  {(component.modelId==='esp32-wroom'||component.modelId==='esp32-c6-supermini'||component.modelId==='esp32-c3-zero'||component.modelId==='esp32-30pin')&&<WroomPinout component={component}/>}
 </>;
}
