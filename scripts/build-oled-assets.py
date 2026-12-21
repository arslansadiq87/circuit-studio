"""Build smooth, compact OLED module GLBs from the supplied STEP assemblies."""
from __future__ import annotations
import json,math,struct,sys
from pathlib import Path
import cadquery as cq

ROOT=Path(__file__).resolve().parents[1]
OLED=ROOT/'Custom Components/oled'
OUT=ROOT/'public/models'
SOURCES={
 'oled-0.91-i2c.glb':OLED/'oled-0-91-128x32-1.snapshot.1/OLED_0.91_128x32.stp',
 'oled-0.96-i2c.glb':OLED/'display-oled-0-96-128x64-i2c-1.snapshot.11/Display_OLED_0.96_128x64.step',
 'oled-1.3-i2c.glb':OLED/'1-3-oled-display-128x64-1.snapshot.5/stp/AZ-Delivery - OLED13 IIC.stp',
 'oled-1.3-spi.glb':OLED/'1-3-oled-display-128x64-1.snapshot.5/stp/HiLetgo - DM-OLED13-625.stp',
}
MATERIALS=[
	{'name':'Deep blue OLED PCB','pbrMetallicRoughness':{'baseColorFactor':[.006,.032,.085,1],'metallicFactor':0,'roughnessFactor':.86}},
 {'name':'Black module housing','pbrMetallicRoughness':{'baseColorFactor':[.008,.011,.016,1],'metallicFactor':.02,'roughnessFactor':.64}},
	{'name':'OLED black glass','pbrMetallicRoughness':{'baseColorFactor':[0,0,0,1],'metallicFactor':0,'roughnessFactor':.98}},
	{'name':'Gold plated header pins','pbrMetallicRoughness':{'baseColorFactor':[.82,.56,.22,1],'metallicFactor':.38,'roughnessFactor':.36}},
	{'name':'Silver plated mounting rings','pbrMetallicRoughness':{'baseColorFactor':[.78,.82,.84,1],'metallicFactor':.24,'roughnessFactor':.34}},
]

def align4(data):
 while len(data)%4:data.append(0)

def build(path:Path,dest:Path):
 shape=cq.importers.importStep(str(path)).val(); bounds=shape.BoundingBox(); solids=shape.Solids()
 binary=bytearray();views=[];accessors=[];meshes=[];nodes=[]
 def accessor(values,ctype,kind,count,target,limits=None):
  align4(binary);offset=len(binary);binary.extend(values);views.append({'buffer':0,'byteOffset':offset,'byteLength':len(values),'target':target})
  item={'bufferView':len(views)-1,'componentType':ctype,'count':count,'type':kind}
  if limits:item.update(limits)
  accessors.append(item);return len(accessors)-1
 def mesh(name,points,triangles,material):
  accumulated=[[0.,0.,0.] for _ in points]
  for a,b,c in triangles:
   pa,pb,pc=points[a],points[b],points[c];u=[pb[i]-pa[i] for i in range(3)];v=[pc[i]-pa[i] for i in range(3)]
   normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
   for vertex in (a,b,c):
    for axis in range(3):accumulated[vertex][axis]+=normal[axis]
  normals=[]
  for normal in accumulated:
   length=math.sqrt(sum(v*v for v in normal)) or 1;normals.extend(v/length for v in normal)
  flat=[v for p in points for v in p]
  pos=accessor(struct.pack(f'<{len(flat)}f',*flat),5126,'VEC3',len(points),34962,{'min':[min(p[i] for p in points) for i in range(3)],'max':[max(p[i] for p in points) for i in range(3)]})
  norm=accessor(struct.pack(f'<{len(normals)}f',*normals),5126,'VEC3',len(points),34962)
  indices=[v for tri in triangles for v in tri];ind=accessor(struct.pack(f'<{len(indices)}I',*indices),5125,'SCALAR',len(indices),34963)
  meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':pos,'NORMAL':norm},'indices':ind,'material':material}]});nodes.append({'mesh':len(meshes)-1,'name':name})
 clip_091=cq.Workplane('XY').box(100,100,30).translate((0,0,14.94)).val()
 clip_096=cq.Workplane('XY').box(100,100,30).translate((0,0,15)).val()
 clip_13=cq.Workplane('XY').box(100,100,30).translate((0,0,14.4)).val()
 pin_centers=([-3.81,-1.27,1.27,3.81] if dest.name.endswith('i2c.glb') else [-7.62,-5.08,-2.54,0,2.54,5.08,7.62])
 for index,solid in enumerate(solids):
  if dest.name=='oled-0.91-i2c.glb' and index in (2,4,6,8):continue
  if dest.name=='oled-0.96-i2c.glb' and 13<=index<=16:solid=solid.intersect(clip_096)
  if dest.name.startswith('oled-1.3-'):solid=solid.intersect(clip_13)
  vertices,triangles=solid.tessellate(.035,.1);points=[(v.x,v.y,v.z) for v in vertices]
  if dest.name.startswith('oled-1.3-'):
   screen=[];bezel=[];pads=[];body=[]
   for tri in triangles:
    coords=[points[v] for v in tri];cx=sum(p[0] for p in coords)/3;cy=sum(p[1] for p in coords)/3;cz=sum(p[2] for p in coords)/3
    flat_top=all(abs(p[2]-2.1046)<.025 for p in coords)
    flat_pad=all(abs(p[2]-.6)<.025 for p in coords)
    if flat_top and abs(cx)<=14.72 and -20.06<=cy<=-5.34:screen.append(tri)
    elif flat_top and abs(cx)<=17.51 and -26.26<=cy<=-3.24:bezel.append(tri)
    elif flat_pad and any(.4<=math.hypot(cx-x,cy)<=.9 for x in pin_centers):pads.append(tri)
    else:body.append(tri)
   if body:mesh(f'OLED source solid {index+1} PCB and components',points,body,0)
   if bezel:mesh(f'OLED source bezel surface {index+1}',points,bezel,1)
   if screen:mesh(f'OLED source active screen {index+1}',points,screen,2)
   if pads:mesh(f'OLED source pin pads {index+1}',points,pads,3)
   continue
  if dest.name=='oled-0.91-i2c.glb' and index==0:
   screen=[];body=[]
   for tri in triangles:
    coords=[points[v] for v in tri];cx=sum(p[0] for p in coords)/3;cy=sum(p[1] for p in coords)/3
    active=all(abs(p[2]-2.51)<.02 for p in coords) and -14.11<=cx<=11.71 and -5.66<=cy<=5.66
    (screen if active else body).append(tri)
   if body:mesh('OLED 0.91 source PCB',points,body,0)
   if screen:mesh('OLED 0.91 source active area',points,screen,2)
   continue
  if dest.name=='oled-0.91-i2c.glb':material=0 if index==0 else 4 if index>=48 else 1
  else:material=0 if index==0 else 3 if 13<=index<=16 else 4 if 9<=index<=12 else 2 if index==2 else 1
  mesh(f'OLED source solid {index+1}',points,triangles,material)
 align4(binary)
 doc={'asset':{'version':'2.0','generator':'Circuit Studio CadQuery OLED conversion'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':MATERIALS,'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
 encoded=json.dumps(doc,separators=(',',':')).encode();encoded+=b' '*((4-len(encoded)%4)%4)
 total=12+8+len(encoded)+8+len(binary);dest.parent.mkdir(parents=True,exist_ok=True)
 dest.write_bytes(b'glTF'+struct.pack('<II',2,total)+struct.pack('<I4s',len(encoded),b'JSON')+encoded+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
 print(dest.name,dest.stat().st_size,'bytes',len(meshes),'meshes', 'source bounds',tuple(round(v,3) for v in (bounds.xlen,bounds.ylen,bounds.zlen)))

if __name__=='__main__':
 selected=set(sys.argv[1:])
 for name,source in SOURCES.items():
  if not selected or name in selected:build(source,OUT/name)
