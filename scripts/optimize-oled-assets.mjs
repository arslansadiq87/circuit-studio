import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,join,meshopt,prune,simplify,weld} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import fs from 'node:fs/promises';
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const available=['oled-0.91-i2c','oled-0.96-i2c','oled-1.3-i2c','oled-1.3-spi'],selected=process.argv.slice(2),names=selected.length?available.filter(name=>selected.includes(name)):available;
for(const name of names){
 const path=`public/models/${name}.glb`,doc=await io.read(path);
 await doc.transform(dedup(),weld(),join({keepNamed:false,keepMeshes:false}),simplify({simplifier:MeshoptSimplifier,ratio:.9,error:.0002,lockBorder:true}),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12}));
 await io.write(path,doc);console.log(path,(await fs.stat(path)).size,'bytes');
}
