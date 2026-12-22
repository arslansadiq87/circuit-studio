import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,meshopt,prune,weld,getBounds} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';

await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const close=(a,b)=>a.every((value,index)=>Math.abs(value-b[index])<.002);
for(const file of ['relay-module-4-channel.glb','screw-terminal-3.5mm-unit.glb']){
 const path=`public/models/${file}`,original=await fs.readFile(path),length=original.readUInt32LE(12),json=JSON.parse(original.toString('utf8',20,20+length));
 let bytes=original;
 if(!json.extensionsUsed?.includes('EXT_meshopt_compression')){
  const doc=await io.read(path),bounds=getBounds(doc.getRoot().listScenes()[0]);
  await doc.transform(dedup(),weld(),prune(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12}));
  const next=getBounds(doc.getRoot().listScenes()[0]);
  if(!close(bounds.min,next.min)||!close(bounds.max,next.max))throw new Error(`${file} changed its bounds during optimization`);
  const temp=path.replace(/\.glb$/,'-optimized.glb');await io.write(temp,doc);bytes=await fs.readFile(temp);await fs.copyFile(temp,path);await fs.rm(temp);await fs.rm(path+'.bin',{force:true});
 }
 if(file.startsWith('screw-terminal')){
  const hash=createHash('sha256').update(bytes).digest('hex'),sourcePath='src/screwTerminal.ts',source=await fs.readFile(sourcePath,'utf8');
  await fs.writeFile(sourcePath,source.replace(/modelContentHash:'[a-f0-9]+'/i,`modelContentHash:'${hash}'`));
  const manifestPath='public/models/screw-terminal-3.5mm-unit.manifest.json',manifest=JSON.parse(await fs.readFile(manifestPath,'utf8'));
  manifest.modelSha256=hash;manifest.optimizedBytes=bytes.length;await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
 }
 console.log(`${file}: ${bytes.length} bytes${json.extensionsUsed?.includes('EXT_meshopt_compression')?' (already optimized)':''}`);
}
