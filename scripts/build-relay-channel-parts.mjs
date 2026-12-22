import {NodeIO,Document} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {copyToDocument,dedup,weld,prune,meshopt,unpartition} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import {Matrix4} from 'three';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const original=await io.read('public/models/relay-module-4-channel.glb'),cell=await io.read('artifacts/relay-module-control-cell.glb');
const target=new Document(),scene=target.createScene('Relay reusable parts');target.getRoot().setDefaultScene(scene);
const nodes=original.getRoot().listNodes().filter(n=>n.getMesh());
const channel=nodes.slice(0,8);
const jumper=[nodes[8],nodes[12],nodes[16],nodes[26]];
const shared=nodes.slice(24,26);
if(channel.length!==8||!channel[0].getName().startsWith('Relay')||!jumper[3].getName().startsWith('Jumper')||!shared[0].getName().startsWith('0603'))throw Error('Unexpected original CAD grouping');
const transform=(x)=>new Matrix4().makeTranslation(-x,25,2.101717906715211).multiply(new Matrix4().makeRotationX(Math.PI/2));
function extract(name,source,parts,matrix){const group=target.createNode(name);scene.addChild(group);const map=copyToDocument(target,source,parts);for(const node of parts){const next=map.get(node);next.setMatrix(matrix.clone().multiply(new Matrix4().fromArray(node.getWorldMatrix())).toArray());group.addChild(next)}return group;}
extract('Channel',original,channel,transform(12.745));
extract('Jumper',original,jumper,transform(12.3));
extract('PowerIndicator',original,shared,transform(24.971));
const control=extract('Control',cell,cell.getRoot().listNodes(),new Matrix4());
const sourceMaterials=original.getRoot().listMaterials();const copied=copyToDocument(target,original,[sourceMaterials.find(m=>m.getName()==='mat_5'),sourceMaterials.find(m=>m.getName()==='mat_21')]);
for(const node of control.listChildren())for(const primitive of node.getMesh().listPrimitives()){const originalMaterial=sourceMaterials.find(m=>m.getName()===(node.getName()==='ControlHousing'?'mat_5':'mat_21'));primitive.setMaterial(copied.get(originalMaterial));}
await target.transform(dedup(),weld(),prune({keepLeaves:true}),unpartition(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12}));
const path='public/models/relay-module-channel-parts.glb';await io.write(path,target);const bytes=await readFile(path);console.log(path,bytes.length,createHash('sha256').update(bytes).digest('hex'));

