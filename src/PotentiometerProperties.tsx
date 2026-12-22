import type {Component} from './model';
import {useEditor} from './store';
import {POTENTIOMETER_VALUES_OHMS} from './potentiometer';

function formatResistance(value:number){return value>=1_000_000?`${value/1_000_000} MΩ`:value>=1_000?`${value/1_000} kΩ`:`${value} Ω`}

export function PotentiometerProperties({component}:{component:Component}){
 const update=useEditor(s=>s.updateComponent),value=component.resistanceOhms??10_000;
 return <div className="inspector-section">
  <div className="section-title">POTENTIOMETER</div>
  <label className="field-row"><span>Total resistance</span><select aria-label="Potentiometer resistance" className="text-input" value={value} onChange={event=>update(component.id,{resistanceOhms:Number(event.target.value)})}>{POTENTIOMETER_VALUES_OHMS.map(ohms=><option key={ohms} value={ohms}>{formatResistance(ohms)}</option>)}</select></label>
  <div className="section-title">PINOUT <span className="verified-pill">3 CALIBRATED TERMINALS</span></div>
  <p className="resistor-note">CCW and CW are the two ends of the resistive track. Wiper is the adjustable center contact.</p>
  {component.pins.map(pin=><div className="property-row" key={pin.id}><strong>{pin.label}</strong><span>{pin.id==='wiper'?'Adjustable contact':'Resistive track end'}</span></div>)}
  <div className="property-row"><span>Source geometry</span><strong>Measured from supplied STEP</strong></div>
 </div>;
}
