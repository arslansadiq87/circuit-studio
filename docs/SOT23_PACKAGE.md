# SOT-23 Package family

Circuit Studio has one Parts Bin entry, **SOT-23 Package**, with four CAD-backed variants: SOT-23-3, -4, -5, and -6. Each variant is converted from its matching supplied STEP file. Geometry remains in the source millimetre scale; lead anchors are measured independently at each lead's outer solderable end. Pins use generic numbered IDs and unspecified electrical defaults until a device datasheet is selected.

## Source and attribution

Original CAD author: **Mart Berghs**. Source supplied locally as `Custom Components/sot23-package-1.snapshot.6/SOT23-{3,4,5,6}.stp`, with corresponding IGES files and `SOT23.jpg` reference.

The STEP headers contain no license text. The project owner confirms that redistribution permission for the bundled derivatives has been resolved for this release. Attribution to Mart Berghs is retained; no additional license is claimed. The original STEP files remain unchanged.

## Calibration

The source body's CAD bounds are approximately 2.8355 × 3.0002 × 1.1847 mm. Each lead contact anchor is placed at the midpoint of its exposed outer end face and exits normal to that face. The independent measured anchor coordinates, source hashes, and conversion statistics are in the corresponding local `public/models/sot23-N.manifest.json` files.

Pin numbering is oriented from the SOT-23-6 pin-1 mark in the supplied CAD: the app rotates the source so pin 1 is lower left in top view; numbering continues left-to-right along that row and right-to-left along the opposite row. SOT-23-3, -4, and -5 retain their source lead positions and omit positions absent from each STEP model. Electrical functions are intentionally not inferred from the package.

## Regenerate local assets

Run `python scripts/export-sot23-cad.py`, then `node scripts/prepare-sot23-assets.mjs`. The scripts read the supplied STEP files, preserve source appearance, tessellate the original surfaces and write a high-quality meshopt GLB for each variant. They do not use the IGES files as a fallback or change the source CAD.
