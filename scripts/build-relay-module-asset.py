from pathlib import Path
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TDocStd import TDocStd_Document
from OCP.TCollection import TCollection_ExtendedString, TCollection_AsciiString
from OCP.XCAFDoc import XCAFDoc_DocumentTool
from OCP.TDF import TDF_LabelSequence
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.RWGltf import RWGltf_CafWriter
from OCP.RWMesh import RWMesh_CoordinateSystem
from OCP.TColStd import TColStd_IndexedDataMapOfStringString
from OCP.Message import Message_ProgressRange
from OCP.IFSelect import IFSelect_RetDone

root = Path(__file__).resolve().parents[1]
source = root / 'Custom Components/4-channel-relay-module-1.snapshot.1/Relay Module - 4 channel.step'
output = root / 'public/models/relay-module-4-channel.glb'
doc = TDocStd_Document(TCollection_ExtendedString('MDTV-XCAF'))
reader = STEPCAFControl_Reader()
reader.SetColorMode(True)
reader.SetNameMode(True)
if reader.ReadFile(str(source)) != IFSelect_RetDone or not reader.Transfer(doc):
    raise RuntimeError('STEP import failed')
shape_tool = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())
labels = TDF_LabelSequence()
shape_tool.GetFreeShapes(labels)
for index in range(1, labels.Length() + 1):
    shape = shape_tool.GetShape_s(labels.Value(index))
    BRepMesh_IncrementalMesh(shape, 0.025, False, 0.15, True)
XCAFDoc_DocumentTool.SetLengthUnit_s(doc, 0.001)
writer = RWGltf_CafWriter(TCollection_AsciiString(str(output)), True)
writer.SetMergeFaces(True)
converter = writer.ChangeCoordinateSystemConverter()
converter.SetInputCoordinateSystem(RWMesh_CoordinateSystem.RWMesh_CoordinateSystem_Zup)
converter.SetOutputCoordinateSystem(RWMesh_CoordinateSystem.RWMesh_CoordinateSystem_Zup)
converter.SetInputLengthUnit(0.001)
converter.SetOutputLengthUnit(0.001)
if not writer.Perform(doc, TColStd_IndexedDataMapOfStringString(), Message_ProgressRange()):
    raise RuntimeError('GLB export failed')
print(output, output.stat().st_size)
