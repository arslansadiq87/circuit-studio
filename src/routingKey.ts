import type {Component,Wire} from './model';

/** Only physical changes invalidate routing; labels and electrical metadata do not. */
export function routingGeometryKey(components:Component[],wires?:Wire[]):string{
 const connected=wires?new Set(wires.flatMap(w=>[w.from.componentId,w.to.componentId])):undefined;
 return JSON.stringify(components.filter(c=>!connected||connected.has(c.id)).map(c=>[c.id,c.modelId,c.visible,c.position,c.rotation,c.dimensions,c.pins.map(p=>[p.id,p.side,p.index,p.localPosition,p.orientation,p.exitDirection,p.wireEntry])]));
}
