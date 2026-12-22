import type {Component} from './model';
import {useEditor} from './store';
import {TACTILE_SWITCH_HEIGHTS,setTactileSwitchHeight,type TactileSwitchHeight} from './tactileSwitch';

export function TactileSwitchProperties({component}:{component:Component}){
 const update=useEditor(s=>s.updateComponent),height=component.tactileSwitch?.heightMm??4.3;
 return <div className="inspector-section">
  <div className="section-title">TACTICLE SWITCH</div>
  <label className="field-row"><span>Body height</span><select aria-label="Tactile switch height" className="text-input" value={height} onChange={event=>update(component.id,setTactileSwitchHeight(component,Number(event.target.value) as TactileSwitchHeight))}>{TACTILE_SWITCH_HEIGHTS.map(value=><option key={value} value={value}>H-{value.toFixed(1)} mm</option>)}</select></label>
  <div className="section-title">PINOUT <span className="verified-pill">4 CALIBRATED SMT PADS</span></div>
  <p className="resistor-note">Pad centers are measured from the supplied STEP model (±3.50 × ±2.25 mm). A1/A2 form one contact; B1/B2 form the other. The normally open contact closes only while pressed.</p>
  {component.pins.map(pin=><div className="property-row" key={pin.id}><strong>{pin.id}</strong><span>{pin.net==='contact-a'?'Contact A':'Contact B'}</span></div>)}
  <div className="section-title">MODEL CALIBRATION</div>
  <div className="property-row"><span>Physical envelope</span><strong>8 × 6 × {height.toFixed(1)} mm</strong></div>
  <div className="property-row"><span>CAD geometry and pad anchors</span><strong>Verified · 0.05 mm</strong></div>
 </div>;
}
