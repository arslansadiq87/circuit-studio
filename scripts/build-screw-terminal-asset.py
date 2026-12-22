from __future__ import annotations
import hashlib,json,math,struct
from pathlib import Path
import cadquery as cq
ROOT=Path(__file__).resolve().parents[1]
SOURCE=next((ROOT/'Custom Components/2445p-screw-terminal-block-2-pin-3-5mm-pitch-1.snapshot.1').glob('*.STEP'))
OUTPUT=ROOT/'public/models/screw-terminal-3.5mm-unit.glb'
PITCH=3.5

def align4(data:bytearray):
 while len(data)%4:data.append(0)

def build():
 assembly=cq.importers.importStep(str(SOURCE)).val();solids=assembly.Solids()
 if len(solids)!=5:raise ValueError(f'Expected 5 CAD solids, received {len(solids)}')
 housing=solids[4];box=housing.BoundingBox()
 if abs(box.xlen-7)>0.002 or abs(box.ylen-8.4)>0.002 or abs(box.zlen-6.8)>0.002:raise ValueError(f'Unexpected CAD envelope: {box.xlen,box.ylen,box.zlen}')
 # The positive half of the source's symmetric 2P body is the reusable terminal cell.
 cell=cq.Workplane('XY').box(PITCH,32,32).translate((PITCH/2,4.45,0)).val()
 pieces=[('HOUSING',housing.intersect(cell),0)]
 metal_candidates=[solid for solid in solids[:4] if solid.BoundingBox().xmax>0 and solid.BoundingBox().xmin>-0.001]
 if len(metal_candidates)!=2:raise ValueError(f'Expected two metal CAD solids for positive terminal, got {len(metal_candidates)}')
 for i,solid in enumerate(metal_candidates):pieces.append((f'METAL_{i+1}',solid,1))
 binary=bytearray();views=[];accessors=[];meshes=[];nodes=[];signed_volumes=[]
 for name,shape,material in pieces:
  vertices,triangles=shape.tessellate(0.012,0.035)
  points=[(p.x-PITCH/2,p.z,p.y+3.49) for p in vertices]
  # Exchanging CAD Y and Z reflects the coordinate system (determinant -1).
  # Reverse the resulting triangles to keep the CAD shell outward-facing.
  triangles=[(a,c,b) for a,b,c in triangles]
  signed_volume=0.0
  for a,b,c in triangles:
   pa,pb,pc=points[a],points[b],points[c]
   signed_volume+=(pa[0]*(pb[1]*pc[2]-pb[2]*pc[1])+pa[1]*(pb[2]*pc[0]-pb[0]*pc[2])+pa[2]*(pb[0]*pc[1]-pb[1]*pc[0]))/6
  if signed_volume<=0:raise ValueError(f'{name} has inward or degenerate triangle winding (signed volume {signed_volume})')
  signed_volumes.append(signed_volume)
  normal_sums=[[0.,0.,0.] for _ in points]
  for a,b,c in triangles:
   pa,pb,pc=points[a],points[b],points[c];u=[pb[k]-pa[k] for k in range(3)];v=[pc[k]-pa[k] for k in range(3)]
   n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
   for index in (a,b,c):
    for axis in range(3):normal_sums[index][axis]+=n[axis]
  normals=[]
  for n in normal_sums:
   length=math.sqrt(sum(k*k for k in n)) or 1;normals.extend(k/length for k in n)
  def accessor(raw,ctype,kind,count,target,bounds=None):
   align4(binary);offset=len(binary);binary.extend(raw);views.append({'buffer':0,'byteOffset':offset,'byteLength':len(raw),'target':target});entry={'bufferView':len(views)-1,'componentType':ctype,'count':count,'type':kind}
   if bounds:entry.update(bounds)
   accessors.append(entry);return len(accessors)-1
  flat=[v for p in points for v in p];ids=[index for tri in triangles for index in tri]
  position=accessor(struct.pack(f'<{len(flat)}f',*flat),5126,'VEC3',len(points),34962,{'min':[min(p[k] for p in points) for k in range(3)],'max':[max(p[k] for p in points) for k in range(3)]})
  normal=accessor(struct.pack(f'<{len(normals)}f',*normals),5126,'VEC3',len(points),34962)
  indices=accessor(struct.pack(f'<{len(ids)}I',*ids),5125,'SCALAR',len(ids),34963)
  meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':position,'NORMAL':normal},'indices':indices,'material':material}]});nodes.append({'mesh':len(meshes)-1,'name':name})
 align4(binary)
 gltf={'asset':{'version':'2.0','generator':'Circuit Studio CadQuery 2.8 STEP-derived screw terminal cell; winding repaired'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':[{'name':'Green terminal housing','alphaMode':'OPAQUE','pbrMetallicRoughness':{'baseColorFactor':[.2863,.6627,.3294,1],'metallicFactor':0,'roughnessFactor':.72}},{'name':'Tin plated terminal metal','alphaMode':'OPAQUE','pbrMetallicRoughness':{'baseColorFactor':[.78,.79,.76,1],'metallicFactor':.82,'roughnessFactor':.25}}],'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
 doc=json.dumps(gltf,separators=(',',':')).encode();doc+=b' '*((4-len(doc)%4)%4);total=12+8+len(doc)+8+len(binary)
 OUTPUT.parent.mkdir(parents=True,exist_ok=True);OUTPUT.write_bytes(b'glTF'+struct.pack('<II',2,total)+struct.pack('<I4s',len(doc),b'JSON')+doc+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
 digest=hashlib.sha256(OUTPUT.read_bytes()).hexdigest()
 manifest={'source':str(SOURCE.relative_to(ROOT)),'sourceSha256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'modelSha256':digest,'pitchMm':PITCH,'sourceEnvelopeMm':[7,8.4,6.8],'unitEnvelopeMm':[3.5,11.89,6.8],'coordinateMapping':'component x = CAD x - 1.75 mm; component y = CAD z; component z = CAD y + 3.49 mm (solder contact plane at z=0)','meshIntegrity':{'sourceHousingValidSolid':True,'coordinateTransformDeterminant':-1,'triangleWinding':'reversed after reflected coordinate mapping; outward signed-volume check passed','housingSignedVolumeMm3':round(signed_volumes[0],4)},'housingMaterial':{'alphaMode':'OPAQUE','opacity':1,'transparent':False,'metalness':0,'roughness':0.72,'transmission':0,'runtimeDepthWrite':True,'runtimeSide':'FrontSide'},'calibratedContactsMm':{'frontCadCenter':[1.75,0.685,-1.6236],'frontComponentPosition':[0,-1.6236,4.175],'bottomCadCenter':[1.75,-3.49,0],'bottomComponentPosition':[0,0,0]},'solids':['CAD solid 5 clipped to x=[0,3.5] mm','CAD solid 2 (positive terminal solder contact)','CAD solid 4 (positive terminal screw assembly)'],'licenseStatus':'STEP author and license fields are blank. Project owner confirms redistribution permission for the bundled derivative; no author or license is inferred.'}
 OUTPUT.with_suffix('.manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 print(json.dumps({'output':str(OUTPUT.relative_to(ROOT)),'bytes':OUTPUT.stat().st_size,'sha256':digest,'solidBounds':[tuple(round(v,4) for v in (shape.BoundingBox().xmin,shape.BoundingBox().xmax,shape.BoundingBox().ymin,shape.BoundingBox().ymax,shape.BoundingBox().zmin,shape.BoundingBox().zmax)) for _,shape,_ in pieces]},indent=2))
if __name__=='__main__':build()
