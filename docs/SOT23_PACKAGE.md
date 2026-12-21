# SOT-23 Package family

Circuit Studio has one Parts Bin entry, **SOT-23 Package**, with four CAD-backed variants: SOT-23-3, -4, -5, and -6. Each variant is converted from its matching supplied STEP file. Geometry remains in the source millimetre scale; lead anchors are measured independently at each lead's outer solderable end. Pins use generic numbered IDs and unspecified electrical defaults until a device datasheet is selected.

## Source and attribution

Original CAD author: **Mart Berghs**. Source supplied locally as `Custom Components/sot23-package-1.snapshot.6/SOT23-{3,4,5,6}.stp`, with corresponding IGES files and `SOT23.jpg` reference.

The STEP headers contain no license or redistribution grant. The matching GrabCAD community guidance says models are generally for private use, allows attributed/linking noncommercial public showcasing, and requires explicit designer permission for commercial public use. Circuit Studio's right to redistribute these model files has not been verified. Generated GLBs and manifests are therefore local-only and must not be committed or deployed until permission is confirmed. The original STEP files remain unchanged.

## Calibration

The source body's CAD bounds are approximately 2.8355 × 3.0002 × 1.1847 mm. Each lead contact anchor is placed at the midpoint of its exposed outer end face and exits normal to that face. The independent measured anchor coordinates, source hashes, and conversion statistics are in the corresponding local `public/models/sot23-N.manifest.json` files.

Pin numbering is oriented from the SOT-23-6 pin-1 mark in the supplied CAD: the app rotates the source so pin 1 is lower left in top view; numbering continues left-to-right along that row and right-to-left along the opposite row. SOT-23-3, -4, and -5 retain their source lead positions and omit positions absent from each STEP model. Electrical functions are intentionally not inferred from the package.

## Regenerate local assets

Run `python scripts/export-sot23-cad.py`, then `node scripts/prepare-sot23-assets.mjs`. The scripts read the supplied STEP files, preserve source appearance, tessellate the original surfaces and write a high-quality meshopt GLB for each variant. They do not use the IGES files as a fallback or change the source CAD.
