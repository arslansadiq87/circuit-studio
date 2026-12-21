# Contributing to Circuit Studio

Thanks for helping improve Circuit Studio. Before substantial work, search the issues and pull requests for related discussions. For a feature or a new component, open an issue first so the scope, electrical behavior, and model licensing can be reviewed.

## Development environment

- Use a supported Node.js LTS release and npm.
- Clone the repository and install the lockfile dependencies with `npm ci`.
- Start the development server with `npm run dev` and open the Vite URL printed in the terminal (the browser regression scripts expect port 5173).
- Run the unit suite with `npm test`, build and type-check with `npm run build`, and run browser regression tests with `npm run test:e2e`. Install Playwright Chromium with `npx playwright install chromium` when needed. The video acceptance tests also need the browser media APIs and FFmpeg tools described in [README.md](README.md).

Do not commit `node_modules`, `dist`, local browser data, generated captures, or files in the ignored `Custom Components/` drop folder. Keep `package-lock.json` synchronized when an authorized dependency change is necessary; avoid unrelated upgrades.

## Architecture

Circuit Studio is a browser-only React and TypeScript application. Three.js and React Three Fiber render the 3D workspace; Zustand stores the project and editor state; Zod schemas validate project data.

- `src/App.tsx` assembles the application shell, part library, and inspector.
- `src/Workspace.tsx`, `src/RuntimeModel.tsx`, and `src/modelCache.ts` handle the 3D workspace, imported geometry, and model loading.
- `src/model.ts`, `src/projectFiles.ts`, and `src/projectPersistence.ts` define and migrate component/project data and saved files.
- `src/geometry.ts`, `src/autoRouting.ts`, and `src/wireSpacing.ts` resolve pin locations and wire routes.
- `src/schematic.ts`, `src/SchematicView.tsx`, and `src/BlockDiagramView.tsx` provide schematic and block-diagram behavior.
- `tests/` contains Vitest unit/regression tests. Browser workflows live in `scripts/e2e-*.mjs` and use Playwright.

Keep domain logic in focused modules and UI code in the corresponding React components. Avoid putting application behavior into model-generation scripts or changing runtime behavior as part of a documentation-only change.

## Branches and commits

Create a focused branch from the latest `main`. Use prefixes such as `fix/`, `feat/`, `docs/`, `test/`, or `refactor/`, followed by a short kebab-case topic (for example, `fix/usb-pin-routing`).

Use concise imperative commit messages in the form `type(scope): summary`, such as `fix(routing): preserve USB approach segment` or `docs(components): explain model calibration`. Keep unrelated changes in separate commits and preserve existing contributor commits when integrating another contributor's work.

## Bugs and features

For a bug, describe the observed and expected behavior, list exact reproduction steps, and include the relevant browser, operating system, and app revision. Add a regression test that fails before the fix when practical. Do not disable tests, weaken assertions, or change expected results solely to make a test pass.

For a feature, explain the user problem and intended behavior before implementation. Keep changes focused, preserve existing workflows, and cover project saving/loading and undo/redo when those flows are affected.

## New 3D components

1. Confirm the component's electrical function, package/variant, physical dimensions, and source model before implementation.
2. Record the source URL or supplier, author, exact license, and whether redistribution and modification are allowed. A model being publicly downloadable does not grant redistribution rights. Do not commit an asset unless its license permits inclusion; if permission is unclear, ask the rights holder or use a model with clear redistribution terms.
3. Keep attribution and license notices with the asset where required. Do not include private, confidential, or customer-provided CAD without permission.
4. Preserve source geometry unless a documented correction is needed. Prefer optimized GLB runtime assets; keep source STEP/CAD files out of Git unless their licenses permit redistribution and repository maintainers have agreed to include them. Record the conversion steps and source provenance.
5. Measure component width, length, and height in millimetres. Define the model origin and orientation, check the rendered bounds, and keep all variants on the intended work plane.
6. Calibrate every pin to a physical pad, lead, or connector contact. Use stable pin IDs, correct labels and electrical types, and verify pin numbering against the manufacturer's datasheet or markings. Record the measurement source and tolerance; do not infer an electrical mapping from geometry alone.
7. Check that wires connect at the intended physical contacts and remain attached after movement, rotation, saving, loading, undo, and redo. Add tests for dimensions, pin coordinates, electrical mapping, and compatibility as appropriate.

For GLB assets, use a valid glTF 2.0 binary, preserve material appearance, and keep file size and triangle count reasonable for interactive rendering. Avoid adding decorative geometry that is not present in the source model unless it is clearly documented and does not change calibrated bounds. STEP is useful as a source/interchange format but should not be required at runtime. An optimized GLB must retain the verified source dimensions and usable appearance.

## Saved-project compatibility

Saved `.c3dproj` and `.c3dzip` files are user data. Keep component and pin IDs stable whenever possible. If schema or model metadata changes, add an explicit migration in the project normalization/loading path, preserve wires and component IDs, and test old fixtures as well as new saves. Do not silently discard unknown content or reassign electrical meaning.

## Verification

Before requesting review, run:

```bash
npm ci
npm test
npm run build
```

Run `npm run test:e2e` for changes to browser workflows, model rendering, project import/export, interaction, video export, or other UI behavior. Add tests for bugs and new behavior. Report commands and results in the pull request, including any environment-dependent check that could not run. The existing GitHub Actions workflow runs `npm ci`, `npm test`, and `npm run build` for pull requests.

## Pull requests and review

- Open a pull request against `main` and use the [pull request template](.github/PULL_REQUEST_TEMPLATE.md).
- Link related issues and describe behavior changes, migration effects, and any tradeoffs.
- Include before/after screenshots for visual changes, and identify the browser and display settings used.
- For model changes, include provenance, license/redistribution permission, dimensions, pin mapping evidence, and calibration results.
- Ensure CI passes. Address reviewer questions and keep the diff scoped. Do not merge or force-push to `main` without maintainer authorization.
