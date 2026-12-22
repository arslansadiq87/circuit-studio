import type {Component,Pin} from './model';
import {SCREW_TERMINAL_MAX_PINS,SCREW_TERMINAL_PITCH_MM} from './screwTerminal';
import {useEditor} from './store';

export function ScrewTerminalProperties({component}:{component:Component}){
 const update=useEditor(s=>s.updateComponent),resize=useEditor(s=>s.setScrewTerminalCount),config=component.screwTerminal!;
 const patch=(value:Partial<typeof config>)=>update(component.id,{screwTerminal:{...config,...value}});
 const changeCount=(count:number)=>{const result=resize(component.id,count);if(!result.needsConfirmation)return;const confirmed=window.confirm(`Reducing the terminal count will remove wires connected to terminals above ${count}. Continue?`);if(confirmed)resize(component.id,count,true)};
 const updateTerminal=(index:number,value:{label?:string;electrical?:string})=>{
  const number=index+1,ids=[`T${number}_FRONT`,`T${number}_BOTTOM`],label=value.label??component.pins.find(pin=>pin.id===ids[0])?.label??String(number),electrical=value.electrical??component.pins.find(pin=>pin.id===ids[0])?.electrical??'unspecified',pinOverrides={...(config.pinOverrides??{}),[ids[0]]:{label,electrical},[ids[1]]:{label,electrical}};
  const pins=component.pins.map(pin=>ids.includes(pin.id)?{...pin,label,electrical}:pin);update(component.id,{pins,screwTerminal:{...config,pinOverrides}});
 };
 const terminals=Array.from({length:config.pinCount},(_,index)=>component.pins.find(pin=>pin.id===`T${index+1}_FRONT`)).filter((pin):pin is Pin=>!!pin);
 return <div className="inspector-section screw-terminal-properties">
  <div className="section-title">SCREW TERMINAL BLOCK</div>
  <label className="field-row"><span>Component name</span><input className="text-input" aria-label="Screw terminal component name" maxLength={40} value={component.name} onChange={event=>update(component.id,{name:event.target.value})}/></label>
  <label className="field-row"><span>Reference designator</span><input className="text-input" aria-label="Screw terminal reference designator" maxLength={40} value={config.referenceDesignator} placeholder="J1" onChange={event=>patch({referenceDesignator:event.target.value})}/></label>
  <label className="field-row"><span>Pin count</span><select className="text-input" aria-label="Screw terminal pin count" value={config.pinCount} onChange={event=>changeCount(Number(event.target.value))}>{Array.from({length:SCREW_TERMINAL_MAX_PINS},(_,index)=><option key={index+1} value={index+1}>{index+1} {index===0?'terminal':'terminals'}</option>)}</select></label>
  <label className="field-row"><span>Housing color</span><input className="color-input" aria-label="Screw terminal housing color" type="color" value={config.housingColor} onChange={event=>patch({housingColor:event.target.value})}/><code>{config.housingColor.toUpperCase()}</code></label>
  <label className="field-row"><span>Show terminal labels</span><input aria-label="Show screw terminal labels" type="checkbox" checked={config.showTerminalLabels} onChange={event=>patch({showTerminalLabels:event.target.checked})}/></label>
  <div className="section-title">CALCULATED GEOMETRY</div>
  <div className="property-row"><span>Total width</span><strong>{(config.pinCount*SCREW_TERMINAL_PITCH_MM).toFixed(1)} mm</strong></div>
  <div className="property-row"><span>Body height</span><strong>11.89 mm</strong></div>
  <div className="property-row"><span>Body depth</span><strong>6.8 mm</strong></div>
  <div className="property-row"><span>Pin pitch</span><strong>3.5 mm</strong></div>
  <div className="property-row"><span>Electrical terminals</span><strong>{config.pinCount}</strong></div>
  <div className="section-title">TERMINAL LABELS AND TYPES</div>
  {terminals.map((pin,index)=><div className="sot23-pin-editor" key={pin.id}>
   <strong>Terminal {index+1}</strong>
   <label><span>Label</span><input className="text-input" aria-label={`Terminal ${index+1} label`} value={pin.label} onChange={event=>updateTerminal(index,{label:event.target.value})}/></label>
   <label><span>Electrical type</span><input className="text-input" aria-label={`Terminal ${index+1} electrical type`} value={pin.electrical??''} placeholder="unspecified" onChange={event=>updateTerminal(index,{electrical:event.target.value||'unspecified'})}/></label>
   <small>{`T${index+1}_FRONT`}, {`T${index+1}_BOTTOM`} share one component-local net.</small>
  </div>)}
 </div>;
}
