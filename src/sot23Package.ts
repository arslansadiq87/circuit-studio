import type {Component,Pin} from './model';
import sot23_3 from './data/sot23-3.json';
import sot23_4 from './data/sot23-4.json';
import sot23_5 from './data/sot23-5.json';
import sot23_6 from './data/sot23-6.json';

export const SOT23_MODEL_ID='sot23-package';
export const SOT23_VARIANTS=['SOT-23-3','SOT-23-4','SOT-23-5','SOT-23-6'] as const;
export type Sot23Variant=typeof SOT23_VARIANTS[number];
export type Sot23Config={variant:Sot23Variant;partNumber:string;referenceDesignator:string;topMarking:string;pinOverrides?:Record<string,{label:string;electrical?:string}>};
const templates:Record<Sot23Variant,Component>={
 'SOT-23-3':sot23_3 as Component,'SOT-23-4':sot23_4 as Component,
 'SOT-23-5':sot23_5 as Component,'SOT-23-6':sot23_6 as Component,
};
export const SOT23_COMPONENTS=templates;

export function sot23PackageComponent(id=`${SOT23_MODEL_ID}-${Date.now()}`):Component{
 return {...structuredClone(templates['SOT-23-3']),id};
}

/** Replace only the physical variant data; keep semantic labels and electrical choices by pin number. */
export function setSot23PackageVariant(component:Component,variant:Sot23Variant):Component{
 if(component.modelId!==SOT23_MODEL_ID)throw new Error('Component is not an SOT-23 package');
 const template=templates[variant];
 if(!template.dimensions)throw new Error(`SOT-23 template ${variant} has no calibrated dimensions`);
 const oldPins=new Map(component.pins.map(pin=>[pin.id,pin])),pinOverrides={...(component.sot23Package?.pinOverrides??{})};
 for(const pin of component.pins)pinOverrides[pin.id]={label:pin.label,electrical:pin.electrical};
 const pins:Pin[]=template.pins.map(pin=>{
  const old=oldPins.get(pin.id),override=pinOverrides[pin.id];
  return {...pin,label:override?.label??old?.label??pin.label,electrical:override?.electrical??old?.electrical??'unspecified'};
 });
 return {...component,dimensions:[...template.dimensions] as [number,number,number],pins,
  geometry:structuredClone(template.geometry),
  sot23Package:{variant,partNumber:component.sot23Package?.partNumber??'',referenceDesignator:component.sot23Package?.referenceDesignator??'',topMarking:component.sot23Package?.topMarking??'',pinOverrides}};
}

export function normalizeSot23Package(component:Component):Component{
 if(component.modelId!==SOT23_MODEL_ID)return component;
 const variant=SOT23_VARIANTS.includes(component.sot23Package?.variant as Sot23Variant)?component.sot23Package!.variant:'SOT-23-3';
 if(component.sot23Package&&component.geometry?.modelUrl===templates[variant].geometry?.modelUrl&&component.geometry?.modelContentHash===templates[variant].geometry?.modelContentHash&&component.pins.length===templates[variant].pins.length)return component;
 return {...setSot23PackageVariant({...component,sot23Package:{variant,partNumber:component.sot23Package?.partNumber??'',referenceDesignator:component.sot23Package?.referenceDesignator??'',topMarking:component.sot23Package?.topMarking??'',pinOverrides:component.sot23Package?.pinOverrides}},variant),name:component.name||'SOT-23 Package'};
}
