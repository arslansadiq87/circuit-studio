import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,flatten,join,weld,prune,meshopt,getBounds} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';

await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const round=n=>Number(n.toFixed(6));
for(const count of [3,4,5,6]){
 const meta=JSON.parse(await fs.readFile(`artifacts/sot23/sot23-${count}-cad.json`,'utf8'));
 const doc=await io.read(meta.sourceGlb),scene=doc.getRoot().listScenes()[0];
 const units=doc.createNode('STEP millimetres').setScale([1000,1000,1000]);
 for(const child of scene.listChildren()){scene.removeChild(child);units.addChild(child)}scene.addChild(units);
 for(const material of doc.getRoot().listMaterials()){
  const [r,g,b]=material.getBaseColorFactor();
  if(Math.max(r,g,b)<.18){material.setBaseColorFactor([.008,.008,.008,1]).setMetallicFactor(.01).setRoughnessFactor(.86)}
  else material.setMetallicFactor(.68).setRoughnessFactor(.3);
 }
 await doc.transform(dedup(),flatten(),join({keepNamed:false}),weld(),prune(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12}));
 const target=`public/models/sot23-${count}.glb`;
 await io.write(target,doc);
 const glbBytes=await fs.readFile(target),glbSha256=createHash('sha256').update(glbBytes).digest('hex');
 const runtime=await io.read(target),bounds=getBounds(runtime.getRoot().listScenes()[0]);
 const expected=meta.boundsMm.size;
 const measured=bounds.max.map((v,i)=>round(v-bounds.min[i]));
 if(measured.some((v,i)=>Math.abs(v-expected[i])>.02))throw new Error(`SOT-23-${count} GLB millimetre bounds mismatch: ${measured} != ${expected}`);
 const center=bounds.min.map((v,i)=>round((v+bounds.max[i])/2));
 const zmin=meta.boundsMm.min[2],zmax=meta.boundsMm.max[2],zmid=(zmin+zmax)/2;
 const pins=meta.pins.map(pin=>{
  const cad=pin.contactAnchorCad;
  return {id:pin.id,label:String(pin.physicalPosition),side:pin.exitDirection[0]>0?'bottom':'top',index:pin.physicalPosition-1,physicalPosition:pin.physicalPosition,electrical:'unspecified',localPosition:[cad[1],-cad[0],round(cad[2]-zmin)],cadPosition:cad,exitDirection:[0,pin.exitDirection[0]>0?-1:1,0],notes:`Lead ${pin.physicalPosition}; CAD-measured contact at the outer solderable lead end. Generic electrical type; map to the selected device datasheet.`};
 });
 const component={id:'sot23-package',modelId:'sot23-package',name:'SOT-23 Package',position:[0,0,0],rotation:[0,0,0],dimensions:[meta.boundsMm.size[1],meta.boundsMm.size[0],meta.boundsMm.size[2]],pins,sot23Package:{variant:meta.variant,partNumber:'',referenceDesignator:'',topMarking:''},geometry:{kind:'model',quality:'detailed',modelFormat:'glb',modelAssetId:`sot23-${count}-cad`,modelUrl:`/models/sot23-${count}.glb`,modelContentHash:glbSha256,modelCenter:center,modelOrientation:[0,0,-Math.PI/2],origin:[0,0,round(-((zmax-zmin)/2))],calibrated:true,geometryVerified:true,pinPositionsVerified:true,electricalMappingVerified:false,pinToleranceMm:.015,pinMappingVersion:1,modelSource:'Imported STEP CAD',sourceFilename:`SOT23-${count}.stp`,sourceSha256:meta.sourceSha256,meshCount:runtime.getRoot().listMeshes().length,triangleCount:runtime.getRoot().listMeshes().reduce((sum,mesh)=>sum+mesh.listPrimitives().reduce((n,p)=>n+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0),0),materialCount:runtime.getRoot().listMaterials().length,category:'Semiconductors / IC Packages'}};
 await fs.writeFile(`src/data/sot23-${count}.json`,JSON.stringify(component,null,2));
 const manifest={author:'Mart Berghs',source:meta.source,sourceSha256:meta.sourceSha256,pin1MarkerBoundsMm:meta.pin1MarkerBoundsMm,component,glbBytes:glbBytes.length,glbSha256,sourceBoundsMm:meta.boundsMm,sourcePermission:'Project owner confirms redistribution permission for the bundled derivative; original author attribution is retained. The source STEP contains no license text.'};
 await fs.writeFile(`public/models/sot23-${count}.manifest.json`,JSON.stringify(manifest,null,2));
 console.log(`${meta.variant}: ${measured.join(' × ')} mm, ${pins.length} measured contacts, ${component.geometry.triangleCount} triangles, ${manifest.glbBytes} bytes`);
}
