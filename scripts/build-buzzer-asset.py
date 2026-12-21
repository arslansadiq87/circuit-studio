"""Convert the supplied 3–5 V buzzer STEP into a small, smooth GLB."""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import cadquery as cq

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'Custom Components/3-3v-5v-buzzer-1.snapshot.3/Buzzer.step'
OUTPUT=ROOT/'public/models/buzzer-3-3v-5v.glb'

def align4(data:bytearray)->None:
    while len(data)%4:data.append(0)

def build()->Path:
    source=cq.importers.importStep(str(SOURCE)).val()
    bounds=source.BoundingBox()
    measured=(bounds.xlen,bounds.ylen,bounds.zlen)
    if max(abs(a-b) for a,b in zip(measured,(12,12,14)))>.002:
        raise ValueError(f'Unexpected buzzer STEP bounds: {measured}')
    binary=bytearray();views=[];accessors=[];meshes=[];nodes=[]
    def accessor(values,component_type,kind,count,target,limits=None):
        align4(binary);offset=len(binary);binary.extend(values)
        views.append({'buffer':0,'byteOffset':offset,'byteLength':len(values),'target':target})
        result={'bufferView':len(views)-1,'componentType':component_type,'count':count,'type':kind}
        if limits:result.update(limits)
        accessors.append(result);return len(accessors)-1
    solids=source.Solids()
    if len(solids)!=3:raise ValueError(f'Expected one housing and two leads, got {len(solids)} solids')
    for index,solid in enumerate(solids):
        vertices,triangles=solid.tessellate(.04,.12)
        points=[(p.x-(bounds.xmin+bounds.xmax)/2,p.y-(bounds.ymin+bounds.ymax)/2,p.z-bounds.zmin) for p in vertices]
        accumulated=[[0.,0.,0.] for _ in points]
        for a,b,c in triangles:
            pa,pb,pc=points[a],points[b],points[c]
            u=[pb[i]-pa[i] for i in range(3)];v=[pc[i]-pa[i] for i in range(3)]
            normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
            for vertex in (a,b,c):
                for axis in range(3):accumulated[vertex][axis]+=normal[axis]
        normals=[]
        for normal in accumulated:
            length=math.sqrt(sum(value*value for value in normal)) or 1
            normals.extend(value/length for value in normal)
        flat=[value for point in points for value in point]
        position=accessor(struct.pack(f'<{len(flat)}f',*flat),5126,'VEC3',len(points),34962,{'min':[min(p[i] for p in points) for i in range(3)],'max':[max(p[i] for p in points) for i in range(3)]})
        normal=accessor(struct.pack(f'<{len(normals)}f',*normals),5126,'VEC3',len(points),34962)
        flat_indices=[value for tri in triangles for value in tri]
        indices=accessor(struct.pack(f'<{len(flat_indices)}I',*flat_indices),5125,'SCALAR',len(flat_indices),34963)
        meshes.append({'name':['Black acoustic housing','Positive silver terminal','Negative silver terminal'][index],'primitives':[{'attributes':{'POSITION':position,'NORMAL':normal},'indices':indices,'material':0 if index==0 else 1}]})
        nodes.append({'mesh':index,'name':meshes[-1]['name']})
    align4(binary)
    gltf={'asset':{'version':'2.0','generator':'Circuit Studio CadQuery buzzer conversion'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':[{'name':'Matte black molded ABS','pbrMetallicRoughness':{'baseColorFactor':[.018,.02,.022,1],'metallicFactor':0,'roughnessFactor':.68}},{'name':'Nickel plated terminals','pbrMetallicRoughness':{'baseColorFactor':[.62,.65,.67,1],'metallicFactor':.78,'roughnessFactor':.32}}],'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
    document=json.dumps(gltf,separators=(',',':')).encode();document+=b' '*((4-len(document)%4)%4)
    total=12+8+len(document)+8+len(binary)
    OUTPUT.parent.mkdir(parents=True,exist_ok=True)
    OUTPUT.write_bytes(b'glTF'+struct.pack('<II',2,total)+struct.pack('<I4s',len(document),b'JSON')+document+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
    return OUTPUT

if __name__=='__main__':
    result=build();print(f'{result.relative_to(ROOT)} {result.stat().st_size} bytes')
