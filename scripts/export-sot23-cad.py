"""Export Mart Berghs' local SOT-23 STEP files and measure every lead.

The project owner confirms redistribution permission for bundled derivatives; retain the CAD author attribution in generated manifests.
The STEP files in Custom Components are never modified.
"""
import hashlib
import json
from pathlib import Path

import cadquery as cq
from OCP.Message import Message_ProgressRange
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.RWGltf import RWGltf_CafWriter
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TCollection import TCollection_AsciiString, TCollection_ExtendedString
from OCP.TColStd import TColStd_IndexedDataMapOfStringString
from OCP.TDocStd import TDocStd_Document
from OCP.TDF import TDF_LabelSequence
from OCP.XCAFDoc import XCAFDoc_DocumentTool

SOURCE = Path('Custom Components/sot23-package-1.snapshot.6')
OUT = Path('artifacts/sot23')
OUT.mkdir(parents=True, exist_ok=True)


def box(b):
    return {
        'min': [round(b.xmin, 6), round(b.ymin, 6), round(b.zmin, 6)],
        'max': [round(b.xmax, 6), round(b.ymax, 6), round(b.zmax, 6)],
        'size': [round(b.xlen, 6), round(b.ylen, 6), round(b.zlen, 6)],
    }


for count in (3, 4, 5, 6):
    path = SOURCE / f'SOT23-{count}.stp'
    shape = cq.importers.importStep(str(path)).val()
    lead_shells = []
    body_shells = []
    marker_shells = []
    for shell in shape.Shells():
        b = shell.BoundingBox()
        measured = box(b)
        if 0.62 <= b.xlen <= 0.68 and 0.48 <= b.ylen <= 1.02 and 0.86 <= b.zlen <= 0.92:
            lead_shells.append(measured)
        elif b.xlen > 1.5 and b.ylen > 2.8 and b.zlen > 1:
            body_shells.append(measured)
        elif b.xlen <= 0.45 and b.ylen <= 0.45 and b.zlen < 0.001:
            marker_shells.append(measured)

    if len(lead_shells) != count or len(body_shells) != 1:
        raise RuntimeError(f'SOT23-{count}: expected {count} lead shells and one body shell, got {len(lead_shells)} and {len(body_shells)}')

    # The source pin-1 dimple in SOT23-6 is at CAD x=+0.45, y=-1.0.
    # Across these source variants, pin numbering starts at that corner and
    # continues down the x-positive row, then back up the x-negative row.
    centers = []
    for lead in lead_shells:
        lo, hi = lead['min'], lead['max']
        centers.append({'x': round((lo[0] + hi[0]) / 2, 6), 'y': round((lo[1] + hi[1]) / 2, 6), 'z': round((lo[2] + hi[2]) / 2, 6), 'bounds': lead})
    positive = sorted((p for p in centers if p['x'] > 0), key=lambda p: p['y'])
    negative = sorted((p for p in centers if p['x'] < 0), key=lambda p: p['y'], reverse=True)
    numbered = positive + negative
    if len(numbered) != count or numbered[0]['x'] < 0:
        raise RuntimeError(f'SOT23-{count}: pin numbering geometry could not be established')

    # The 5-pin layout omits the center lead on the x-negative row. Its
    # clockwise order is still pin 1 to 3 on the x-positive row, 4 to 5 back.
    body = body_shells[0]
    metadata = {
        'variant': f'SOT-23-{count}',
        'source': str(path).replace('\\', '/'),
        'sourceSha256': hashlib.sha256(path.read_bytes()).hexdigest(),
        'boundsMm': box(shape.BoundingBox()),
        'bodyBoundsMm': body,
        'pin1MarkerBoundsMm': marker_shells[0] if marker_shells else None,
        'pins': [
            {
                'id': f'P{index}', 'physicalPosition': index,
                'cadPosition': [pin['x'] * (1 if pin['x'] > 0 else 1), pin['y'], pin['z']],
                'contactAnchorCad': [pin['bounds']['max'][0] if pin['x'] > 0 else pin['bounds']['min'][0], pin['y'], pin['z']],
                'exitDirection': [1 if pin['x'] > 0 else -1, 0, 0],
                'leadBoundsMm': pin['bounds'],
            }
            for index, pin in enumerate(numbered, 1)
        ],
    }

    reader = STEPCAFControl_Reader()
    reader.SetColorMode(True)
    reader.SetNameMode(True)
    if reader.ReadFile(str(path)) != 1:
        raise RuntimeError(f'OpenCascade failed to read {path}')
    document = TDocStd_Document(TCollection_ExtendedString('SOT23'))
    reader.Transfer(document)
    shape_tool = XCAFDoc_DocumentTool.ShapeTool_s(document.Main())
    roots = TDF_LabelSequence()
    shape_tool.GetFreeShapes(roots)
    for root_index in range(1, roots.Length() + 1):
        root_shape = cq.Shape.cast(shape_tool.GetShape_s(roots.Value(root_index)))
        BRepMesh_IncrementalMesh(root_shape.wrapped, 0.015, False, 0.06, True).Perform()
    output = OUT / f'sot23-{count}-source.glb'
    writer = RWGltf_CafWriter(TCollection_AsciiString(str(output)), True)
    if not writer.Perform(document, TColStd_IndexedDataMapOfStringString(), Message_ProgressRange()):
        raise RuntimeError(f'OpenCascade failed to export {path}')

    metadata['sourceGlb'] = str(output).replace('\\', '/')
    (OUT / f'sot23-{count}-cad.json').write_text(json.dumps(metadata, indent=2), encoding='utf8')
    print(json.dumps({'variant': metadata['variant'], 'boundsMm': metadata['boundsMm'], 'pins': metadata['pins'], 'marker': metadata['pin1MarkerBoundsMm'], 'glbBytes': output.stat().st_size}), flush=True)
