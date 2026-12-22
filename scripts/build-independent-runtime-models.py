"""Build compact, independently authored runtime component models.

All dimensions below are nominal package envelopes from public manufacturer
drawings. Geometry is assembled from simple analytic solids, not traced from
the previous GLBs. CadQuery 2.8 is an authoring dependency only.
"""
from __future__ import annotations
import json, math, struct, hashlib, shutil
from pathlib import Path
import cadquery as cq

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/models'
REF=ROOT/'artifacts/model-reference-originals'

def align4(b):
    while len(b)%4:b.append(0)

def glb(path, shapes, materials):
    binary=bytearray(); views=[]; accessors=[]; meshes=[]; nodes=[]
    for i,(name,shape,mat) in enumerate(shapes):
        bb=shape.BoundingBox(); verts,tris=shape.tessellate(.035,.12)
        pts=[(p.x,p.y,p.z) for p in verts]; ns=[[0.,0.,0.] for _ in pts]
        for a,b,c in tris:
            p,q,r=[pts[j] for j in (a,b,c)];u=[q[k]-p[k] for k in range(3)];v=[r[k]-p[k] for k in range(3)]
            n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
            for j in (a,b,c):
                for k in range(3):ns[j][k]+=n[k]
        normals=[]
        for n in ns:
            l=math.sqrt(sum(x*x for x in n)) or 1;normals.extend(x/l for x in n)
        def acc(raw,ctype,typ,count,target,limits=None):
            align4(binary);off=len(binary);binary.extend(raw);views.append({'buffer':0,'byteOffset':off,'byteLength':len(raw),'target':target});d={'bufferView':len(views)-1,'componentType':ctype,'type':typ,'count':count};d.update(limits or {});accessors.append(d);return len(accessors)-1
        flat=[x for p in pts for x in p]; ids=[x for t in tris for x in t]
        po=acc(struct.pack(f'<{len(flat)}f',*flat),5126,'VEC3',len(pts),34962,{'min':[bb.xmin,bb.ymin,bb.zmin],'max':[bb.xmax,bb.ymax,bb.zmax]})
        no=acc(struct.pack(f'<{len(normals)}f',*normals),5126,'VEC3',len(pts),34962)
        ix=acc(struct.pack(f'<{len(ids)}I',*ids),5125,'SCALAR',len(ids),34963)
        meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':po,'NORMAL':no},'indices':ix,'material':mat}]});nodes.append({'name':name,'mesh':i})
    align4(binary);doc={'asset':{'version':'2.0','generator':'Independent analytic CAD authored for Circuit Studio'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':materials,'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
    js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*((-len(js))%4);n=12+8+len(js)+8+len(binary);path.write_bytes(b'glTF'+struct.pack('<II',2,n)+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary)

def box(x,y,z,cx,cy,cz):return cq.Workplane('XY').box(x,y,z).translate((cx,cy,cz)).val()
def cyl(r,h,x,y,z,axis='Z'):
    if axis=='X':return cq.Solid.makeCylinder(r,h,cq.Vector(x,y,z),cq.Vector(1,0,0))
    if axis=='Y':return cq.Solid.makeCylinder(r,h,cq.Vector(x,y,z),cq.Vector(0,1,0))
    return cq.Solid.makeCylinder(r,h,cq.Vector(x,y,z),cq.Vector(0,0,1))
def mat(name,color,metal=0,rough=.6):return {'name':name,'pbrMetallicRoughness':{'baseColorFactor':[*color,1],'metallicFactor':metal,'roughnessFactor':rough}}
BLACK=mat('Matte black polymer',[.01,.012,.014],0,.7); SILVER=mat('Tin plated steel',[.72,.74,.75],.78,.3); GREEN=mat('Green terminal housing',[.16,.48,.22],0,.65); POT=mat('Dark potentiometer can',[.23,.26,.27],.65,.4); BOARD=mat('Phenolic terminal insulator',[.20,.13,.07],0,.78); ALU=mat('Brushed aluminum shaft',[.7,.72,.73],.8,.28); GOLD=mat('Brass contacts',[.72,.52,.18],.75,.32); RES=mat('Resistor body',[.42,.24,.11],.1,.58)

def backup(names):
    REF.mkdir(parents=True,exist_ok=True)
    for name in names:
        src=OUT/name;dst=REF/name
        if src.exists() and not dst.exists():shutil.copy2(src,dst)

def main():
    # Preserve the exact pre-existing runtime assets before first replacement.
    originals=['sot23-3.glb','sot23-4.glb','sot23-5.glb','sot23-6.glb','tactile-switch-6mm-smt-h4.3.glb','tactile-switch-6mm-smt-h5.0.glb','tactile-switch-6mm-smt-h6.0.glb','tactile-switch-6mm-smt-h7.0.glb','tactile-switch-6mm-smt-h8.0.glb','buzzer-3-3v-5v.glb','rotary-potentiometer.glb','screw-terminal-3.5mm-unit.glb']
    backup(originals)
    for pins in (3,4,5,6):
        # JEDEC SOT-23 nominal body 2.9 x 1.3 x 1.0 mm; lead span 2.4 mm.
        shapes=[('Molded package body',box(2.9,1.3,1.0,0,0,.5),0)]
        # Rotation matches runtime orientation: long package axis is component X.
        for i in range(pins):
            if i<3:x=-1.0+i
            else:x=1.0-(i-3)
            y=-1.2 if i<3 else 1.2
            shapes.append((f'Gull wing lead P{i+1}',box(.55,.30,.16,x,y,.08),1))
        glb(OUT/f'sot23-{pins}.glb',shapes,[BLACK,SILVER])
    for h in (4.3,5,6,7,8):
        shapes=[('Housing and shield',box(8,6,.18,0,0,.09).fuse(box(6,6,h-1.5,0,0,(h-1.5)/2)),1),('Round actuator',cyl(1.85,1.5,0,0,h-1.5),0)]
        # Four contact pads are retained as one disconnected terminal mesh.
        pads=box(1.0,.55,.18,-3.5,-2.25,.09)
        for x in (-3.5,3.5):
            for y in (-2.25,2.25):pads=pads.fuse(box(1.0,.55,.18,x,y,.09))
        shapes.append(('Four solder contacts',pads,1))
        glb(OUT/f'tactile-switch-6mm-smt-h{h:.1f}.glb',[(n,s.translate(cq.Vector(0,0,-h/2)),m) for n,s,m in shapes],[BLACK,SILVER])
    housing=cyl(6,14,0,0,-5).cut(cyl(1.0,.12,0,0,8.9))
    shapes=[('Buzzer housing with acoustic port',housing,0),('Positive terminal',box(.8,.8,4,0,5,-3),1),('Negative terminal',box(.8,.8,4,0,-5,-3),1)]
    glb(OUT/'buzzer-3-3v-5v.glb',shapes,[mat('Matte black molded ABS',[.01,.012,.014],0,.7),mat('Nickel plated terminals',[.72,.74,.75],.78,.3)])
    # Source-space bounds are deliberately the exact component envelope after
    # the runtime's 180 degree X rotation: X=17, Y=23.7, Z=24.75 mm.
    # The metal shaft points along source +Z and ends at the measured top.
    shapes=[('Potentiometer can',cyl(8.5,11,0,0,6.25),0),('Mounting boss',cyl(3.5,2,0,0,15.25),1),('Shaft',cyl(2.75,2.75,0,0,20.25),2),('Terminal board',box(17,23.7,1,0,0,0),3)]
    terminals=box(.8,.8,5,-5.25,0,-2.5)
    for x in (-5.25,0,5.25):terminals=terminals.fuse(box(.8,.8,5,x,0,-2.5))
    shapes.append(('Three electrical terminals',terminals,3))
    glb(OUT/'rotary-potentiometer.glb',shapes,[POT,ALU,ALU,SILVER])
    # A one-pole 3.5 mm pitch slice. Housing wire bore is centered on front anchors.
    housing=box(3.5,6.8,11.89,0,0,5.945).cut(cyl(1.25,1.5,-.75,-3.4,4.175,'Y'))
    metal=cyl(1.15,.5,0,0,9.2).fuse(box(2.6,.7,.35,0,-1.6,4.175)).fuse(box(2.4,3.0,.45,0,0,.225))
    shapes=[('HOUSING',housing,0),('METAL_1',metal,1),('METAL_2',box(1.3,.16,.08,0,0,9.69),2)]
    glb(OUT/'screw-terminal-3.5mm-unit.glb',shapes,[GREEN,SILVER,BLACK])
    for name in originals:
        p=OUT/name
        if p.exists():
            digest=hashlib.sha256(p.read_bytes()).hexdigest()
    print(f'generated independent models; originals preserved in {REF.relative_to(ROOT)}')
if __name__=='__main__':main()
