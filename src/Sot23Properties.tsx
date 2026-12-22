import {SOT23_VARIANTS,type Sot23Variant} from './sot23Package';
import type {Component,Pin} from './model';
import {useEditor} from './store';
import './Sot23Properties.css';

export function Sot23Properties({component}:{component:Component}){
 const update=useEditor(s=>s.updateComponent),setVariant=useEditor(s=>s.setSot23Variant),config=component.sot23Package!;
 const patchConfig=(patch:Partial<typeof config>)=>update(component.id,{sot23Package:{...config,...patch}});
 const changeVariant=(next:Sot23Variant)=>{
  const result=setVariant(component.id,next);
  if(!result.needsConfirmation)return;
  const confirmed=window.confirm(`This package has wires connected to pins that do not exist in ${next}. Continue and remove those incompatible connections? Valid numbered pins keep their connections.`);
  if(confirmed)setVariant(component.id,next,true);
 };
 const updatePin=(pinId:string,patch:Partial<Pin>)=>{const pin=component.pins.find(item=>item.id===pinId);if(!pin)return;const next={...pin,...patch};update(component.id,{pins:component.pins.map(item=>item.id===pinId?next:item),sot23Package:{...config,pinOverrides:{...config.pinOverrides,[pinId]:{label:next.label,electrical:next.electrical}}}})};
 return <div className="inspector-section sot23-properties">
  <div className="section-title">SOT-23 PACKAGE</div>
  <label className="field-row"><span>Component name</span><input className="text-input" aria-label="SOT-23 component name" maxLength={40} value={component.name} onChange={e=>update(component.id,{name:e.target.value})}/></label>
  <label className="field-row"><span>Package variant</span><select className="text-input" aria-label="SOT-23 package variant" value={config.variant} onChange={e=>changeVariant(e.target.value as Sot23Variant)}>{SOT23_VARIANTS.map(variant=><option key={variant}>{variant}</option>)}</select></label>
  <label className="field-row"><span>Part number</span><input className="text-input" aria-label="SOT-23 part number" maxLength={80} value={config.partNumber} placeholder="Optional device part number" onChange={e=>patchConfig({partNumber:e.target.value})}/></label>
  <label className="field-row"><span>Reference designator</span><input className="text-input" aria-label="Reference designator" maxLength={40} value={config.referenceDesignator} placeholder="For example U3" onChange={e=>patchConfig({referenceDesignator:e.target.value})}/></label>
  <label className="field-row"><span>Top marking</span><input className="text-input" aria-label="SOT-23 top marking" maxLength={12} value={config.topMarking} placeholder="Optional, up to 12 characters" onChange={e=>patchConfig({topMarking:e.target.value})}/></label>
  <div className="section-title">PINS · {component.pins.length}</div>
  <p className="resistor-note">Pin numbers follow the source CAD pin‑1 orientation. Electrical functions are generic until set from the selected device datasheet.</p>
  {component.pins.map(pin=><div className="sot23-pin-editor" key={pin.id}>
   <strong>Pin {pin.physicalPosition}</strong>
   <label><span>Label</span><input className="text-input" aria-label={`SOT-23 pin ${pin.physicalPosition} label`} value={pin.label} onChange={e=>updatePin(pin.id,{label:e.target.value})}/></label>
   <label><span>Electrical type</span><input className="text-input" aria-label={`SOT-23 pin ${pin.physicalPosition} electrical type`} value={pin.electrical??''} placeholder="unspecified" onChange={e=>updatePin(pin.id,{electrical:e.target.value||undefined})}/></label>
  </div>)}
 </div>;
}
