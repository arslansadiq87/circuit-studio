# Changelog

## [0.2.0] - 2026-12-22

### Added

- Configurable SOT-23-3, SOT-23-4, SOT-23-5, and SOT-23-6 package variants with measured CAD geometry and pin anchors.
- Rotary potentiometers with selectable standard resistance values from 1 kÎ© to 1 MÎ©.
- Reusable screw terminal blocks from one to twenty positions, at 3.5 mm pitch.
- Configurable relay modules, tactile switch height variants, a 5 V buzzer, and 0.91/0.96/1.3 inch OLED variants.
- Updated Parts Bin component icons.
- Delete and Backspace shortcuts for removing the selected workspace component.

### Improved

- Component geometry is aligned to a common workspace base plane on placement, auto-arrangement, and saved-project restoration.
- Older saved potentiometer, screw terminal, and SOT-23 instances migrate to current model geometry and calibration while preserving component settings and connections.
- Compressed the potentiometer model to about 654 KB, the screw terminal unit to about 628 KB, and the relay module to about 2.34 MB, while retaining checked model bounds.
- Corrected the screw terminal binary GLB packaging and refreshed asset integrity metadata.
- Added repeatable custom-model optimization and CAD asset build scripts.

### Verification

- `npm ci`
- `npm audit`
- `npm test` ? 368 tests passed.
- `npm run test:e2e` and relay E2E checks.
- `npm run build`\n