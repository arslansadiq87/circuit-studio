import type {Component} from './model';
import {defaultRelayConfig,RELAY_MODULE_MAX_CHANNELS,RELAY_COIL_VOLTAGES,relayRows,type RelayModuleConfig,type RelayLayout,type RelayCoilVoltage,type RelayTriggerType} from './relayModule';
import {useEditor} from './store';

export function RelayModuleProperties({component}:{component:Component}){
 const configure=useEditor(s=>s.setRelayModule),update=useEditor(s=>s.updateComponent),config=component.relayModule??defaultRelayConfig;
 const change=(patch:Partial<RelayModuleConfig>)=>{
  const result=configure(component.id,patch);
  if(result.needsConfirmation&&window.confirm(`Reducing to ${patch.channelCount} channels will remove wires attached to channels above that count. Continue?`))configure(component.id,patch,true);
 };
 return <div className="inspector-section">
  <div className="section-title">RELAY MODULE</div>
  <label className="field-row"><span>Component name</span><input className="text-input" aria-label="Relay component name" maxLength={60} value={component.name} onChange={event=>update(component.id,{name:event.target.value})}/></label>
  <label className="field-row"><span>Reference designator</span><input className="text-input" aria-label="Relay reference designator" maxLength={40} placeholder="K1" value={config.referenceDesignator} onChange={event=>change({referenceDesignator:event.target.value})}/></label>
  <label className="field-row"><span>Channel count</span><select className="text-input" aria-label="Relay channel count" value={config.channelCount} onChange={event=>change({channelCount:Number(event.target.value)})}>{Array.from({length:RELAY_MODULE_MAX_CHANNELS},(_,index)=><option key={index+1} value={index+1}>{index+1}</option>)}</select></label>
  <label className="field-row"><span>Layout</span><select className="text-input" aria-label="Relay layout" value={config.layout} onChange={event=>change({layout:event.target.value as RelayLayout})}><option value="automatic">Automatic</option><option value="single-row">Single Row</option><option value="two-rows">Two Rows</option></select></label>
  <div className="property-row"><span>Actual rows</span><strong>{relayRows(config)}</strong></div>
  <div className="property-row"><span>Electrical terminals</span><strong>{component.pins.length}</strong></div>
  <p className="resistor-note">Generic CAD-derived configurations. Two-row control terminals face an accessible central wiring aisle.</p>
  <div className="section-title">RELAY CONFIGURATION</div>
  <label className="field-row"><span>Coil voltage</span><select className="text-input" aria-label="Relay coil voltage" value={config.coilVoltage} onChange={event=>change({coilVoltage:Number(event.target.value) as RelayCoilVoltage})}>{RELAY_COIL_VOLTAGES.map(voltage=><option key={voltage} value={voltage}>{voltage} V</option>)}</select></label>
  <label className="field-row"><span>Trigger type</span><select className="text-input" aria-label="Relay trigger type" value={config.triggerType} onChange={event=>change({triggerType:event.target.value as RelayTriggerType})}><option value="active-high">Active HIGH</option><option value="active-low">Active LOW</option></select></label>
  <p className="resistor-note">Coil voltage and trigger type are descriptive settings. Hardware compatibility requires verification.</p>
  <label className="field-row"><span>PCB color</span><input type="color" className="color-input" aria-label="Relay PCB color" value={config.pcbColor} onChange={event=>change({pcbColor:event.target.value})}/><code>{config.pcbColor.toUpperCase()}</code></label>
  <label className="field-row"><span>Relay housing color</span><input type="color" className="color-input" aria-label="Relay housing color" value={config.housingColor} onChange={event=>change({housingColor:event.target.value})}/><code>{config.housingColor.toUpperCase()}</code></label>
  <label className="field-row"><span>Relay part number</span><input className="text-input" aria-label="Relay part number" maxLength={80} value={config.partNumber} onChange={event=>change({partNumber:event.target.value})}/></label>
  <label className="field-row"><span>Body markings</span><input type="checkbox" aria-label="Show relay body markings" checked={config.showBodyMarkings} onChange={event=>change({showBodyMarkings:event.target.checked})}/></label>
  <label className="field-row"><span>PCB pin labels</span><input type="checkbox" aria-label="Show relay pin labels" checked={config.showPinLabels} onChange={event=>change({showPinLabels:event.target.checked})}/></label>
  <div className="section-title">CHANNEL NAMES</div>
  {Array.from({length:config.channelCount},(_,index)=>{const channel=String(index+1);return <label className="field-row" key={channel}><span>CH{channel}</span><input className="text-input" aria-label={`Relay channel ${channel} name`} value={config.channelNames[channel]??''} maxLength={40} placeholder={`Channel ${channel}`} onChange={event=>change({channelNames:{[channel]:event.target.value}})}/></label>})}
 </div>;
}
