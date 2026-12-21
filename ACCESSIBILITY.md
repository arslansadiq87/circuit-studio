# Accessibility

Circuit Studio is a browser-based editor with a React interface and a Three.js/WebGL workspace. Accessibility support is evolving; this document describes current implementation and known limits, and is not a claim of WCAG conformance.

## Current features

- Most menus, dialogs, forms, settings, tables, and inspector controls use browser-native HTML buttons, inputs, selects, and text fields.
- Many icon-only controls expose accessible names through `aria-label` and/or `title` attributes.
- The interface includes a UI scaling setting. Browser zoom can also enlarge the HTML interface.
- Project data can be saved and reopened as local files; no account is needed to use the editor.

These features do not make every control or workflow accessible. Availability and keyboard behavior vary by view and interaction.

## Supported environments

The automated browser regression suite uses Chromium. The application requires browser WebGL support for 3D rendering; no formal browser/assistive-technology support matrix has been published. A browser may expose the surrounding HTML controls while still providing limited access to canvas-rendered content.

## Known limitations

- The WebGL workspace presents components, pin locations, and much of the circuit spatially on a canvas. Individual 3D objects are not currently represented as a complete semantic, screen-reader-readable document.
- Camera orbit, pan, model placement, and wire editing rely heavily on pointer gestures. Some canvas interactions may not have equivalent keyboard controls.
- Visual pin state, wire routing, 3D geometry, and animation are not all announced as structured changes to assistive technology.
- Color, contrast, focus visibility, reduced-motion behavior, and small-screen usability have not received a complete accessibility audit.

## Reporting accessibility problems

Use the [Accessibility issue form](.github/ISSUE_TEMPLATE/accessibility.yml). Include the browser and version, operating system, assistive technology and version (if applicable), the task you were attempting, and exact steps. Describe the barrier and an accessible alternative if you know one. Attach screenshots or a short recording only after removing personal or sensitive data. Do not include private project data without permission.

Reports are reviewed as part of normal issue triage. No WCAG conformance level is claimed until a complete audit is performed.
