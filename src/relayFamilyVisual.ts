import * as THREE from 'three';
import type {Component} from './model';
import {defaultRelayConfig,relayLayout,type RelayPlacement,type RelayModuleConfig} from './relayModule';
import {noRaycast} from './modelCache';

const ownedMaterials=new WeakMap<THREE.Group,Set<THREE.Material>>();

function boardShape(width:number,depth:number){
 const x=width/2,y=depth/2,r=2.5,shape=new THREE.Shape();
 shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);shape.lineTo(-x+r,y);shape.quadraticCurveTo(-x,y,-x,y-r);shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
 for(const hx of [-x+3.5,x-3.5])for(const hy of [-y+3.5,y-3.5]){const hole=new THREE.Path();hole.absarc(hx,hy,1.55,0,Math.PI*2,true);shape.holes.push(hole)}
 return shape;
}
function ownGeometry<T extends THREE.BufferGeometry>(geometry:T){geometry.userData.relayOwned=true;return geometry;}
function ownMaterial<T extends THREE.Material>(material:T){material.userData.relayOwned=true;return material;}
function board(group:THREE.Group,width:number,depth:number,config:RelayModuleConfig){
 const shape=boardShape(width,depth);
 // ExtrudeGeometry assigns the two caps to material 0 and the sidewall to 1.
 // One solid with blue caps avoids coincident surfaces and visible PCB seams.
 const mask=ownMaterial(new THREE.MeshStandardMaterial({color:config.pcbColor,roughness:1,metalness:1}));
 const core=ownMaterial(new THREE.MeshStandardMaterial({color:'#b3b3b3',roughness:1,metalness:1}));
 const base=new THREE.Mesh(ownGeometry(new THREE.ExtrudeGeometry(shape,{depth:1.5,bevelEnabled:false,curveSegments:20})),[mask,core]);
 base.position.z=2.101717906715211;group.add(base);
}
function place(p:RelayPlacement,offsetX=0,offsetY=0){
 const sign=p.angle===0?1:-1;
 return new THREE.Matrix4().makeTranslation(p.x+sign*offsetX,p.y+sign*offsetY,0).multiply(new THREE.Matrix4().makeRotationZ(p.angle));
}
function instances(source:THREE.Group,group:THREE.Group,name:string,transforms:THREE.Matrix4[],config:RelayModuleConfig){
 const template=source.getObjectByName(name);if(!template)throw new Error(`Missing relay CAD assembly ${name}`);
 template.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  if(isRelayBodyMark(object)&&(!config.showBodyMarkings||!originalBodyText(config)))return;
  const mesh=new THREE.InstancedMesh(object.geometry,relayMaterial(object,config),transforms.length);
  mesh.name=object.name;mesh.castShadow=true;mesh.receiveShadow=true;mesh.raycast=noRaycast;
  for(let i=0;i<transforms.length;i++)mesh.setMatrixAt(i,transforms[i].clone().multiply(object.matrixWorld));
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();group.add(mesh);
 });
}
// Original white CAD markings are separate meshes. Keep them when the source
// part number and coil match, otherwise replace the complete printed legend.
export function originalBodyText(config:RelayModuleConfig){return config.partNumber===defaultRelayConfig.partNumber&&config.coilVoltage===defaultRelayConfig.coilVoltage;}
const inkColor=(color:string)=>{const c=new THREE.Color(color);return .2126*c.r+.7152*c.g+.0722*c.b>.48?'#18202a':'#f5f5f6';};
function isRelayBodyMark(mesh:THREE.Mesh){return mesh.name.startsWith('Relay_')&&!Array.isArray(mesh.material)&&mesh.material.name==='mat_3';}
function relayMaterial(mesh:THREE.Mesh,config:RelayModuleConfig){
 const recolor=(material:THREE.Material)=>{
  let color:string|undefined;
  if(mesh.name.startsWith('Relay_')&&material.name==='mat_1'&&config.housingColor!==defaultRelayConfig.housingColor)color=config.housingColor;
  if(mesh.name==='SOLID_2'&&material.name==='mat_26'&&config.pcbColor!==defaultRelayConfig.pcbColor)color=config.pcbColor;
  if(isRelayBodyMark(mesh)&&inkColor(config.housingColor)==='#18202a')color='#18202a';
  if(mesh.name==='SOLID_1'&&inkColor(config.pcbColor)==='#18202a')color='#18202a';
  if(color===undefined||!(material instanceof THREE.MeshStandardMaterial))return material;
  const copy=ownMaterial(material.clone());copy.color.set(color);return copy;
 };
 return Array.isArray(mesh.material)?mesh.material.map(recolor):recolor(mesh.material);
}
function markingMaterial(texture:THREE.CanvasTexture){
 texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
 return ownMaterial(new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
}
// Pack the small PCB labels into a single texture atlas. This keeps the
// surface markings sharp without allocating a full-board texture per variant.
function silkscreen(group:THREE.Group,component:Component){
 if(typeof document==='undefined')return;
 const config=component.relayModule??defaultRelayConfig,layout=relayLayout(config),[width]=layout.dimensions;
 const labels:{text:string;x:number;y:number;size:number;angle:number}[]=[];
 const text=(text:string,x:number,y:number,size:number,angle=0)=>labels.push({text,x,y,size,angle});
 if(config.showPinLabels)for(const pin of component.pins){const [x,y]=pin.wireEntry!.entryPosition,out=pin.exitDirection![1];text(pin.silkscreen!,x,y+out*1.1,1.15,out>0?Math.PI:0)}
 if(!layout.original)for(const channel of layout.channels){const sign=channel.angle===0?1:-1;text(`CH${channel.channel}`,channel.x,channel.y-sign*13.65,1.1,channel.angle)}
 const power=layout.power[0];if(!layout.original)text('PWR',power.x,power.y-8.6,1.1);else text('PWR',-12.53,-20.3,1.1);
 text(`${config.channelCount} Channel Relay Module`,layout.original?-34:width/2-3.5,layout.rows===2?35:0,1.3,Math.PI/2);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;
 const atlasWidth=2048,cellHeight=64,fontSize=48;ctx.font=`${fontSize}px monospace`;
 let left=0,top=0;const cells=labels.map(label=>{const w=Math.ceil(ctx.measureText(label.text).width)+20;if(left+w>atlasWidth){left=0;top+=cellHeight}const cell={...label,left,top,w};left+=w;return cell});
 canvas.width=atlasWidth;canvas.height=top+cellHeight;ctx.font=`${fontSize}px monospace`;ctx.fillStyle=inkColor(config.pcbColor);ctx.textAlign='center';ctx.textBaseline='middle';
 const positions:number[]=[],uvs:number[]=[],indices:number[]=[];
 for(const cell of cells){ctx.fillText(cell.text,cell.left+cell.w/2,cell.top+cellHeight/2);const halfW=cell.w*cell.size/fontSize/2,halfH=cellHeight*cell.size/fontSize/2,c=Math.cos(cell.angle),s=Math.sin(cell.angle),index=positions.length/3;
  for(const [x,y] of [[-halfW,-halfH],[halfW,-halfH],[halfW,halfH],[-halfW,halfH]])positions.push(cell.x+x*c-y*s,cell.y+x*s+y*c,3.615);
  const l=cell.left/atlasWidth,r=(cell.left+cell.w)/atlasWidth,b=1-(cell.top+cellHeight)/canvas.height,t=1-cell.top/canvas.height;uvs.push(l,b,r,b,r,t,l,t);indices.push(index,index+1,index+2,index,index+2,index+3);
 }
 const geometry=ownGeometry(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 const marks=new THREE.Mesh(geometry,markingMaterial(new THREE.CanvasTexture(canvas)));marks.name='Relay PCB markings';marks.userData.relayMarking=true;marks.renderOrder=2;group.add(marks);
}
// The source solid has engraved letter-shaped recesses. A cosmetic cap over
// its flat top closes those recesses when the original printing is suppressed.
// It is only 0.008 mm above the CAD surface and never changes pin calibration.
function unprintedHousingSurface(group:THREE.Group,config:RelayModuleConfig){
 if(config.showBodyMarkings&&originalBodyText(config))return;
 let housing:THREE.MeshStandardMaterial|undefined;group.traverse(o=>{if(o instanceof THREE.Mesh&&o.name.startsWith('Relay_')&&o.material instanceof THREE.MeshStandardMaterial&&o.material.name==='mat_1')housing??=o.material});
 if(!housing)return;
 const material=ownMaterial(housing.clone());material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-1;
 const layout=relayLayout(config),geometry=ownGeometry(new THREE.PlaneGeometry(14.8,18.4)),mesh=new THREE.InstancedMesh(geometry,material,layout.channels.length);
 mesh.name='Relay unprinted top surface';mesh.userData.relayMarking=true;
 layout.channels.forEach((placement,index)=>mesh.setMatrixAt(index,place(placement,0,4.96).multiply(new THREE.Matrix4().makeTranslation(0,0,18.56))));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();group.add(mesh);
}
function bodyMarkings(group:THREE.Group,config:RelayModuleConfig){
 unprintedHousingSurface(group,config);
 if(typeof document==='undefined'||!config.showBodyMarkings||originalBodyText(config))return;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=640;const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.fillStyle=inkColor(config.housingColor);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 64px monospace';ctx.fillText('RELAY',256,105);
 const lines=config.partNumber.match(/.{1,20}/gu)??[];ctx.font='44px monospace';lines.forEach((line,index)=>ctx.fillText(line,256,230+index*48,470));ctx.font='bold 56px monospace';ctx.fillText(`${config.coilVoltage} V DC`,256,510);
 const material=markingMaterial(new THREE.CanvasTexture(canvas)),geometry=ownGeometry(new THREE.PlaneGeometry(13.6,17.3)),layout=relayLayout(config);
 const mesh=new THREE.InstancedMesh(geometry,material,layout.channels.length);mesh.name='Relay body markings';mesh.userData.relayMarking=true;
 layout.channels.forEach((placement,index)=>mesh.setMatrixAt(index,place(placement,0,4.96).multiply(new THREE.Matrix4().makeTranslation(0,0,18.62))));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.renderOrder=2;group.add(mesh);
}
function registerOwned(group:THREE.Group){
 const materials=new Set<THREE.Material>();group.traverse(o=>{o.raycast=noRaycast;if(o instanceof THREE.Mesh){o.castShadow=!o.userData.relayMarking;o.receiveShadow=!o.userData.relayMarking;for(const material of Array.isArray(o.material)?o.material:[o.material])if(material.userData.relayOwned)materials.add(material)}});ownedMaterials.set(group,materials);group.userData.relayVisualOwned=true;
}
export function decorateOriginalRelay(group:THREE.Group,component:Component){
 const config=component.relayModule??defaultRelayConfig;
 group.traverse(o=>{if(!(o instanceof THREE.Mesh))return;if(isRelayBodyMark(o)&&(!config.showBodyMarkings||!originalBodyText(config)))o.visible=false;if(o.name==='SOLID_1'&&!config.showPinLabels)o.visible=false;o.material=relayMaterial(o,config)});
 if(!config.showPinLabels)silkscreen(group,component);bodyMarkings(group,config);registerOwned(group);
}
export function buildRelayFamilyVisual(source:THREE.Group,component:Component,lod:string){
 const config=component.relayModule??defaultRelayConfig,layout=relayLayout(config),group=new THREE.Group();source.updateMatrixWorld(true);
 board(group,layout.dimensions[0],layout.dimensions[1],config);
 instances(source,group,'Channel',layout.channels.map(p=>place(p)),config);
 instances(source,group,'Jumper',layout.channels.map(p=>place(p,-4)),config);
 instances(source,group,'Control',[...layout.channels.map(p=>place(p,4)),...layout.power.map(p=>place(p))],config);
 instances(source,group,'PowerIndicator',[place(layout.power[0],0,8)],config);
 silkscreen(group,component);bodyMarkings(group,config);registerOwned(group);
 group.userData={...group.userData,cadVisual:true,modelId:component.modelId,lod,relayChannelCount:component.relayModule?.channelCount,relayRows:layout.rows};
 return group;
}
export function disposeRelayFamilyVisual(model:THREE.Group){
 model.traverse(o=>{if(!(o instanceof THREE.Mesh))return;if(o instanceof THREE.InstancedMesh)o.dispose();if(o.geometry.userData.relayOwned)o.geometry.dispose()});
 for(const material of ownedMaterials.get(model)??[]){if(material instanceof THREE.MeshBasicMaterial)material.map?.dispose();material.dispose()}
 ownedMaterials.delete(model);
}

