import type {Component,Wire} from './model';

export const AUTO_WIRE_SPACING_MM=1.8;

function pairKey(from:Wire['from'],to:Wire['to']):string{
 return [from.componentId,to.componentId].sort().join('\u0000');
}

export function nextAutoLane(wires:Wire[],from:Wire['from'],to:Wire['to']):number{
 const pair=pairKey(from,to);
 return wires.filter(wire=>(wire.routeMode===undefined||wire.routeMode==='auto'||wire.routeMode==='clean')&&pairKey(wire.from,wire.to)===pair).length;
}

type Point=[number,number,number];
function rotatePoint(point:Point,rotation:[number,number,number]):Point{
 const [rx,ry,rz]=rotation.map(value=>value*Math.PI/360),sx=Math.sin(rx),cx=Math.cos(rx),sy=Math.sin(ry),cy=Math.cos(ry),sz=Math.sin(rz),cz=Math.cos(rz);
 // Quaternion for Three.js Euler order XYZ, applied without importing Three.
 const qx=sx*cy*cz+cx*sy*sz,qy=cx*sy*cz-sx*cy*sz,qz=cx*cy*sz+sx*sy*cz,qw=cx*cy*cz-sx*sy*sz;
 const [x,y,z]=point,ix=qw*x+qy*z-qz*y,iy=qw*y+qz*x-qx*z,iz=qw*z+qx*y-qy*x,iw=-qx*x-qy*y-qz*z;
 return [ix*qw+iw*-qx+iy*-qz-iz*-qy,iy*qw+iw*-qy+iz*-qx-ix*-qz,iz*qw+iw*-qz+ix*-qy-iy*-qx];
}
function endpoints(wire:Wire,components:Component[]):[Point,Point]|undefined{
 const find=(endpoint:Wire['from'])=>{
  const component=components.find(c=>c.id===endpoint.componentId),pin=component?.pins.find(p=>p.id===endpoint.pinId);
  if(!component||!pin?.localPosition)return undefined;
  const rotated=rotatePoint(pin.localPosition,component.rotation);
  return [rotated[0]+component.position[0],rotated[1]+component.position[1],rotated[2]+component.position[2]] as Point;
 };
 const a=find(wire.from),b=find(wire.to);
 return a&&b?[a,b]:undefined;
}

function crossings(a:[Point,Point],b:[Point,Point]):boolean{
 const [p,p2]=a,[q,q2]=b,rx=p2[0]-p[0],ry=p2[1]-p[1],sx=q2[0]-q[0],sy=q2[1]-q[1],denom=rx*sy-ry*sx;
 if(Math.abs(denom)<1e-6)return false;
 const qx=q[0]-p[0],qy=q[1]-p[1],t=(qx*sy-qy*sx)/denom,u=(qx*ry-qy*rx)/denom;
 return t>.025&&t<.975&&u>.025&&u<.975;
}

export function assignAutoLanes(wires:Wire[],components?:Component[]):Wire[]{
 const lanes=new Map<string,number>(),routed:{points:[Point,Point];lane:number;pair:string}[]=[];
 let changed=false;
 const spaced=wires.map(wire=>{
  if(wire.routeMode!==undefined&&wire.routeMode!=='auto'&&wire.routeMode!=='clean')return wire;
  const pair=pairKey(wire.from,wire.to),points=components?endpoints(wire,components):undefined;
  let lane:number;
  if(points){
   const occupied=new Set(routed.filter(previous=>previous.pair===pair||crossings(points,previous.points)).map(previous=>previous.lane));
   lane=0;while(occupied.has(lane))lane++;
   routed.push({points,lane,pair});
  }else{lane=lanes.get(pair)??0;lanes.set(pair,lane+1)}
  if(wire.autoLane===lane)return wire;
  changed=true;
  return {...wire,autoLane:lane};
 });
 return changed?spaced:wires;
}
