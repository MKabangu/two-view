# Two View — SPEC

Educational, frontend-only fracture and X-ray view trainer. Covers the shoulder so far; more body parts are planned (no backend features, no auth, no persistence).

## Data
- `frontend/src/config/shoulder.ts` — typed `ShoulderView[]` for the 8 views: torso rotation, humeral abduction/rotation, central ray (tilt, direction, entry point), 3D CR target, patient setup, purpose, indications, criteria, errors, landmarks (pin positions are in `LANDMARK_ANCHORS`).

## UI (single page `/`)
- Sticky header: "For educational use only" banner (`educational-banner`) + Position dropdown (`view-select`, options `view-option-<id>`; ids ap, ap-external, ap-internal, grashey, scapular-y, axillary, west-point, zanca — from radiography101.org). Views can set beamDirection / detectorNormal / imageUp / imageMirror (Scapular Y = PA, mirrored; Axillary = beam from inferolateral, 90° abduction).
- Left: React Three Fiber stage. Bones are real BodyParts3D meshes (lifesciencedb.jp, CC BY-SA 2.1 JP, credited in the stage legend `bp3d-attribution`) packed into `frontend/public/models/shoulder-bp3d.glb` by `scripts/build_bp3d_glb.py` (nodes: humerus, scapula, clavicle, thorax = right ribs 1–5 + sternum + T1–T5; humeral head center = origin, 1 unit = 100 mm). Plus translucent torso, beam cone, central ray, detector). Smooth damped animation of torso rotation, humerus position, CR tilt/target on view switch. The camera is one fixed viewer standpoint shared by all views (`VIEWER_*` constants in Stage3DPositioning.tsx): changing views never moves it, only the user does. OrbitControls; `reset-view-btn` animates the camera back to that standpoint. HUD: `torso-rot-display`, `cr-tilt-display`. `beams-eye-btn` toggles a camera on the central-ray axis (aimed at `crTarget`, rotated by CR tilt; orbit/zoom locked) with reticle overlay `beams-eye-overlay`/`beams-eye-caption`; turning it off returns to the previous standpoint, Reset View exits to the default.
- Radiograph stage: simulated X-ray with landmark pins (`landmark-pin-<id>`), master toggle `toggle-landmarks-btn`, per-landmark chips `landmark-chip-<id>`, grid/invert toggles, pin click → `landmark-detail`. Right column ends with `positioning-guide-card`.

Expected values: AP torso 0° / CR 0°; Grashey 40° / CR 0°; Zanca 0° / CR 15° cephalad.

## Simulated radiograph
LEFT column (sticky) is the simulated radiograph (`radiograph-stage`, schematic SVG mode removed); RIGHT column is the 3D stage, then Injury lab, then guide. Second R3F canvas renders the same BodyParts3D rig with an additive X-ray shader from a point source (SID 100 cm) along the view's beam. Pins projected from `LANDMARK_ANCHORS` (3D) onto DOM buttons.

## Fracture lab (`fracture-lab`)
`src/config/fractures.ts`: AO/OTA 11 subgroups 11A1.1, 11A1.2, 11A2.1, 11A2.2, 11A3, 11B1.1, 11B1.2, 11C1.1, 11C1.3, 11C3.1, 11C3.2 (2018 compendium, S12 to S14). Buttons are grouped by type (11A, 11B, 11C) and use `shortName`; the card title uses `name`. Humerus mesh is split client-side (FracturedHumerus.tsx) into head / headSplit / gt / lt / metaphysis / shaft by anatomical- and surgical-neck planes; `headSplit` follows `head` unless a fracture moves it separately (only 11C3.2 does). 11A2.2 and 11A3 set `cut` to `wedge` or `vertical`, which split the bone along their own lines (head / wedge / shaft only) on a refined copy of the mesh, built at load before any dislocation dent; each type gives per-fragment offset/rotation/pivot. Controls: `fracture-option-<id|normal>`, `fracture-toggle-btn` (show/reduce, animated), `fracture-loop-btn`, `fracture-level-slider` (0–100% displacement, `fracture-level-value`). Both 3D stage and simulated X-ray animate.

## Dislocations (same Injury lab)
`DISLOCATIONS` in `src/config/fractures.ts` (`Injury = FractureType | DislocationType`, `getInjury`). Options `fracture-option-anterior` (subcoracoid: head offset anterior/medial/inferior, +15° abduction, +30° ext rot) and `fracture-option-posterior` (head posterior, −50° locked internal rotation). ShoulderRig moves the whole humerus by `headOffset × displacement`; same toggle/loop/slider. Best-view buttons jump to Scapular Y / Axillary.

## Associated dislocation lesions
`DislocationType.lesions` (LesionId: hill-sachs, bankart, reverse-hill-sachs) in `config/fractures.ts`; Trainer keeps `disabledLesions` (all on by default) → `lesions` prop to Stage3D / RadiographStage / ShoulderRig. `components/three/lesions.ts`:
- `useLesionAmount` ratchets 0..1 with peak dislocation and persists after reduction (resets on lesion/injury change).
- `useHumeralDent` writes a cup-shaped dent into the shared humerus buffer (solid rig only; X-ray canvas sees it): Hill-Sachs posterolateral-superior (anterior dislocation), reverse Hill-Sachs anteromedial (posterior dislocation). Amber ring marker in solid 3D.
- `splitBankart` (via `splitGeometry` in `three/geometry.ts`, also used for the humerus) splits the scapula into rest + anterior-inferior glenoid rim chip (~107 tris around (0.2,-0.14,-0.02)); chip translates by BANKART_OFFSET × amount in both canvases (amber in 3D).
UI: `lesion-panel`, `lesion-checkbox-<id>`, `lesion-view-<id>-<viewId>`. Landmarks with `injuryOnly: <LesionId>` (hill-sachs on AP Internal + Axillary; bankart on Axillary + Grashey; reverse-hill-sachs on Axillary + AP Neutral "trough line") show as pins/chips.

## West Point view
`west-point`: prone, arm 90° abducted neutral, beamDirection (-0.416,-0.807,-0.416) = CR 25° anterior + 25° medial, IR superior (normal (0,-1,0)), imageUp anterior. Landmarks include `anterior-glenoid-rim` and injury-only `bankart` / `hill-sachs`; it is the first best view for the Bankart lesion.

## Copy PNG (both stages)
`src/lib/snapshot.ts`: `renderSnapshot` re-renders the R3F scene at ~3000 px long edge (pixel ratio bumped, read in the same task — no preserveDrawingBuffer), composites onto a 2D canvas (mirror + CSS-equivalent filter + optional decorations), restores the live view. `copyPngToClipboard` writes via `ClipboardItem` (promise passed directly for Safari), falls back to downloading the file; sonner toasts (Toaster mounted in Trainer). Buttons: `copy-xray-png-btn` (clean X-ray: vignette, R marker, technique label + "Simulated — for educational use only"; no pins/grid) and `copy-3d-png-btn` (3D scene without HUD). Canvases hand `{gl, scene, camera}` up via `onCreated` → `snapshotRef`.

## Lying down (3D stage only)
`ShoulderView.recumbent` (`supine` for Axillary, `prone` for West Point) makes `Room` in Stage3DPositioning.tsx turn the patient, tube and detector together onto a table. View geometry in `config/shoulder.ts` stays in the upright patient frame, so the simulated X-ray is unaffected.

## Drawing only when needed
Both canvases draw every frame while something moves, then switch to `frameloop="demand"` about 5 seconds after the last change (`useDrawWhileMoving` in `three/motion.ts`, `StillWatcher` inside each canvas). Anything new that starts an animation must be added to the `change` object in Stage3DPositioning.tsx and SimulatedRadiograph.tsx, or it can stay frozen.
