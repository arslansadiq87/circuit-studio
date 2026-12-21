"""Cut one 5 mm control terminal from the original STEP housing around its middle cage."""
import json, struct, math
from pathlib import Path
import cadquery as cq

root=Path(__file__).resolve().parents[1]
source=root/'Custom Components/4-channel-relay-module-1.snapshot.1/Relay Module - 4 channel.step'
output=root/'artifacts/relay-module-control-cell.glb'
solids=cq.importers.importStep(str(source)).val().Solids()
# The middle DG-301 control terminal has its actual centre at X=42.5.
housing=solids[76]
b=housing.BoundingBox()
assert abs(b.xmin-34.67)<.002 and abs(b.xmax-50)<.002
slab=cq.Workplane('XY').box(5,100,100).translate((42.5,0,0)).val()
parts=[('ControlHousing',housing.intersect(slab),0)]+[(f'ControlMetal{i}',solids[i],1) for i in (80,81,82)]
assert all(shape.isValid() and shape.Volume()>0 for _,shape,_ in parts)
binary=bytearray(); views=[]; accessors=[]; meshes=[]; nodes=[]
def accessor(values,ctype,kind,count,target,bounds=None):
    while len(binary)%4: binary.append(0)
    offset=len(binary);binary.extend(values)
    views.append({'buffer':0,'byteOffset':offset,'byteLength':len(values),'target':target})
    accessors.append({'bufferView':len(views)-1,'componentType':ctype,'count':count,'type':kind,**(bounds or {})})
    return len(accessors)-1
for name,shape,mat in parts:
    vertices,triangles=shape.tessellate(.025,.15)
    points=[(v.x-42.5,25-v.z,v.y+2.101717906715211) for v in vertices]
    accumulated=[[0.,0.,0.] for _ in points]
    for a,b,c in triangles:
        pa,pb,pc=points[a],points[b],points[c]
        u=[pb[k]-pa[k] for k in range(3)];v=[pc[k]-pa[k] for k in range(3)]
        n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
        for i in (a,b,c):
            for k in range(3): accumulated[i][k]+=n[k]
    normals=[v/(math.sqrt(sum(x*x for x in n)) or 1) for n in accumulated for v in n]
    flat=[v for p in points for v in p];indices=[v for t in triangles for v in t]
    pos=accessor(struct.pack(f'<{len(flat)}f',*flat),5126,'VEC3',len(points),34962,{'min':[min(p[k] for p in points) for k in range(3)],'max':[max(p[k] for p in points) for k in range(3)]})
    nor=accessor(struct.pack(f'<{len(normals)}f',*normals),5126,'VEC3',len(points),34962)
    idx=accessor(struct.pack(f'<{len(indices)}I',*indices),5125,'SCALAR',len(indices),34963)
    meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':pos,'NORMAL':nor},'indices':idx,'material':mat}]});nodes.append({'name':name,'mesh':len(meshes)-1})
while len(binary)%4:binary.append(0)
doc={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':[{'name':'ControlHousing'},{'name':'ControlMetal'}],'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
raw=json.dumps(doc,separators=(',',':')).encode();raw+=b' '*((-len(raw))%4)
output.parent.mkdir(exist_ok=True);output.write_bytes(b'glTF'+struct.pack('<II',2,28+len(raw)+len(binary))+struct.pack('<I4s',len(raw),b'JSON')+raw+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
print(output,output.stat().st_size)
