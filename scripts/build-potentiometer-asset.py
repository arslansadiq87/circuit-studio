"""Convert the supplied 10K potentiometer STEP into a compact smooth GLB."""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import cadquery as cq

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'Custom Components/10k-rotary-potentiometer-1.snapshot.1/Potentiomètre 10K.STEP'
OUTPUT=ROOT/'public/models/rotary-potentiometer.glb'
MATERIALS=[
 {'name':'Aluminum potentiometer housing','pbrMetallicRoughness':{'baseColorFactor':[.48,.51,.52,1],'metallicFactor':.72,'roughnessFactor':.34}},
 {'name':'Brown phenolic terminal board','pbrMetallicRoughness':{'baseColorFactor':[.20,.13,.075,1],'metallicFactor':0,'roughnessFactor':.78}},
 {'name':'Tin plated terminals','pbrMetallicRoughness':{'baseColorFactor':[.70,.72,.73,1],'metallicFactor':.82,'roughnessFactor':.28}},
 {'name':'Dark metal pot can','pbrMetallicRoughness':{'baseColorFactor':[.28,.31,.32,1],'metallicFactor':.68,'roughnessFactor':.40}},
 {'name':'Nickel plated shaft','pbrMetallicRoughness':{'baseColorFactor':[.75,.77,.78,1],'metallicFactor':.88,'roughnessFactor':.22}},
 {'name':'Zinc plated mounting hardware','pbrMetallicRoughness':{'baseColorFactor':[.57,.59,.60,1],'metallicFactor':.84,'roughnessFactor':.27}},
]
SOLID_MATERIAL=[0,1,2,2,2,3,4,5,5]

def align4(data:bytearray)->None:
 while len(data)%4:data.append(0)

def build()->Path:
 source=cq.importers.importStep(str(SOURCE)).val()
 bounds=source.BoundingBox()
 expected=(17,23.7,24.75)
 actual=(bounds.xlen,bounds.ylen,bounds.zlen)
 if max(abs(a-b) for a,b in zip(actual,expected))>.003:
  raise ValueError(f'Unexpected potentiometer STEP envelope: {actual}')
 solids=source.Solids()
 if len(solids)!=len(SOLID_MATERIAL):raise ValueError(f'Expected 9 separate STEP solids, got {len(solids)}')
 binary=bytearray();views=[];accessors=[];meshes=[];nodes=[]
 def add_accessor(values,component_type,kind,count,target,limits=None):
  align4(binary);offset=len(binary);binary.extend(values)
  views.append({'buffer':0,'byteOffset':offset,'byteLength':len(values),'target':target})
  result={'bufferView':len(views)-1,'componentType':component_type,'count':count,'type':kind}
  if limits:result.update(limits)
  accessors.append(result);return len(accessors)-1
 for index,solid in enumerate(solids):
  # Fine deflection retains the shaft knurl, screw threads, and rounded hardware.
  vertices,triangles=solid.tessellate(.035,.10)
  points=[(p.x,p.y,p.z) for p in vertices]
  accumulated=[[0.,0.,0.] for _ in points]
  for a,b,c in triangles:
   pa,pb,pc=points[a],points[b],points[c]
   u=[pb[i]-pa[i] for i in range(3)];v=[pc[i]-pa[i] for i in range(3)]
   n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
   for vertex in (a,b,c):
    for axis in range(3):accumulated[vertex][axis]+=n[axis]
  normals=[]
  for n in accumulated:
   length=math.sqrt(sum(v*v for v in n)) or 1
   normals.extend(v/length for v in n)
  flat=[v for point in points for v in point]
  position=add_accessor(struct.pack(f'<{len(flat)}f',*flat),5126,'VEC3',len(points),34962,{'min':[min(p[i] for p in points) for i in range(3)],'max':[max(p[i] for p in points) for i in range(3)]})
  normal=add_accessor(struct.pack(f'<{len(normals)}f',*normals),5126,'VEC3',len(points),34962)
  flat_indices=[v for tri in triangles for v in tri]
  indices=add_accessor(struct.pack(f'<{len(flat_indices)}I',*flat_indices),5125,'SCALAR',len(flat_indices),34963)
  meshes.append({'name':f'Potentiometer solid {index+1}','primitives':[{'attributes':{'POSITION':position,'NORMAL':normal},'indices':indices,'material':SOLID_MATERIAL[index]}]})
  nodes.append({'mesh':index,'name':f'Potentiometer solid {index+1}'})
 align4(binary)
 gltf={'asset':{'version':'2.0','generator':'Circuit Studio CadQuery potentiometer conversion'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':MATERIALS,'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
 document=json.dumps(gltf,separators=(',',':')).encode();document+=b' '*((4-len(document)%4)%4)
 total=12+8+len(document)+8+len(binary)
 OUTPUT.parent.mkdir(parents=True,exist_ok=True)
 OUTPUT.write_bytes(b'glTF'+struct.pack('<II',2,total)+struct.pack('<I4s',len(document),b'JSON')+document+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
 return OUTPUT

if __name__=='__main__':
 result=build();print(f'{result.relative_to(ROOT)} {result.stat().st_size} bytes')
