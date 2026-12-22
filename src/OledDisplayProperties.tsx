import {useState} from 'react';
import type {Component} from './model';
import {useEditor} from './store';
import {OLED_DISPLAY_VARIANTS,incompatibleConnectedOledPins,oledVariantDefinition,setOledDisplayVariant,type OledDisplayVariant} from './oledDisplay';

export function OledDisplayProperties({component}:{component:Component}){
 const update=useEditor(s=>s.updateComponent),project=useEditor(s=>s.project),[error,setError]=useState('');
 const variant=component.oledDisplay?.variant??'0.96-i2c',definition=oledVariantDefinition(variant);
 const change=(nextVariant:OledDisplayVariant)=>{
  const missing=incompatibleConnectedOledPins(component,nextVariant,project.wires);
  if(missing.length){setError(`Disconnect ${missing.join(', ')} before switching to this pinout.`);return}
  setError('');update(component.id,setOledDisplayVariant(component,nextVariant));
 };
 return <div className="inspector-section">
  <div className="section-title">OLED DISPLAY</div>
  <label className="field-row"><span>Display model</span><select aria-label="OLED display model" className="text-input" value={variant} onChange={event=>change(event.target.value as OledDisplayVariant)}>{OLED_DISPLAY_VARIANTS.map(item=><option key={item} value={item}>{oledVariantDefinition(item).label}</option>)}</select></label>
  {error&&<p className="resistor-note" role="alert">{error}</p>}
  <div className="property-row"><span>Resolution</span><strong>{variant==='0.91-i2c'?'128 × 32':'128 × 64'}</strong></div>
  <div className="section-title">PINOUT <span className="verified-pill">{component.pins.length} CALIBRATED PINS</span></div>
  {component.pins.map(pin=><div className="property-row" key={pin.id}><strong>{pin.label}</strong><span>{pin.electrical==='ground'?'Ground':pin.electrical==='power-in'?'Power':'Signal'}</span></div>)}
  <div className="property-row"><span>Physical dimensions</span><strong>{definition.dimensions.map(value=>value.toFixed(2)).join(' × ')} mm</strong></div>
 </div>;
}
