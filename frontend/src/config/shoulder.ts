// Typed configuration for the shoulder X-ray view trainer.
// Every view drives the 3D stage, the simulated radiograph and the positioning guide.

export type ViewId = "ap" | "ap-external" | "ap-internal" | "grashey" | "scapular-y" | "axillary" | "west-point" | "zanca";

export type Vec3 = [number, number, number];

export interface Landmark {
  id: string;
  name: string;
  description: string;
  /** Only shown when this lesion is active (e.g. Hill-Sachs after anterior dislocation) */
  injuryOnly?: "hill-sachs" | "bankart" | "reverse-hill-sachs";
}

export interface CentralRay {
  /** Signed tilt in degrees; positive = cephalad */
  tiltDeg: number;
  direction: "Perpendicular" | "Cephalad" | "Caudad" | "Medial" | "Anteromedial";
  entryPoint: string;
}

export interface ShoulderView {
  id: ViewId;
  label: string;
  subtitle: string;
  /** Patient body rotation about the vertical axis, degrees (positive = affected side toward the IR) */
  torsoRotationDeg: number;
  /** Human-readable obliquity shown in the HUD, e.g. "40° RPO" (defaults to the degrees) */
  torsoLabel?: string;
  /** Humeral abduction from the side, degrees */
  humerusAbductionDeg: number;
  /** Humeral rotation, degrees; positive = external */
  humerusRotationDeg: number;
  centralRay: CentralRay;
  /** Where the central ray is aimed in the 3D shoulder frame (GH joint at origin) */
  crTarget: Vec3;
  /** Unit vector from the CR target toward the tube. Defaults to an AP beam tilted by centralRay.tiltDeg. */
  beamDirection?: Vec3;
  /** Image receptor normal (pointing toward the tube). Defaults to a vertical IR facing anterior. */
  detectorNormal?: Vec3;
  /** Which scene direction is "up" on the displayed radiograph. Defaults to superior. */
  imageUp?: Vec3;
  /** Mirror the simulated image (PA projections are displayed as if facing the patient) */
  imageMirror?: boolean;
  /** Camera preset used by "Reset to View" */
  cameraPosition: Vec3;
  patientSetup: string[];
  primaryPurpose: string;
  indications: string[];
  evaluationCriteria: string[];
  commonErrors: string[];
  landmarks: Landmark[];
}


export const SHOULDER_VIEWS: ShoulderView[] = [
  {
    id: "ap",
    label: "AP Neutral",
    subtitle: "Palm to thigh, survey view",
    torsoRotationDeg: 0,
    humerusAbductionDeg: 0,
    humerusRotationDeg: 0,
    centralRay: {
      tiltDeg: 0,
      direction: "Perpendicular",
      entryPoint: "1 in (2.5 cm) inferior to the coracoid process",
    },
    crTarget: [0.15, -0.1, 0],
    cameraPosition: [6.8, 2.5, 8],
    patientSetup: [
      "Erect or supine, back against the image receptor (IR)",
      "Shoulders level, body in true AP — no torso rotation",
      "Affected arm at the side in neutral rotation, palm facing the thigh — epicondyles ~45° to the IR",
      "Suspend respiration during exposure",
    ],
    primaryPurpose:
      "General survey of the shoulder girdle: proximal humerus, clavicle, acromion and scapula in one projection.",
    indications: [
      "Fractures of the proximal humerus or clavicle",
      "Dislocations",
      "Calcific tendinitis and degenerative change",
    ],
    evaluationCriteria: [
      "Humeral head partially overlaps the glenoid",
      "Greater tuberosity partly superimposed over the humeral head",
      "Entire clavicle and upper scapula visible",
    ],
    commonErrors: [
      "Patient rotation distorts glenoid overlap",
      "Arm internally rotated — mimics a posterior dislocation",
    ],
    landmarks: [
      { id: "reverse-hill-sachs", name: "Trough Line", injuryOnly: "reverse-hill-sachs", description: "Reverse Hill-Sachs on AP: a vertical sclerotic line parallel to the medial head cortex." },
      { id: "humeral-head", name: "Humeral Head", description: "Overlaps the glenoid in a standard AP because the scapula sits ~35–45° to the coronal plane." },
      { id: "glenoid", name: "Glenoid", description: "Seen obliquely as an ellipse; joint space is not open on this view." },
      { id: "greater-tuberosity", name: "Greater Tuberosity", description: "Partially in profile laterally with neutral humeral rotation." },
      { id: "acromion", name: "Acromion", description: "Lateral extension of the scapular spine, roofing the humeral head." },
      { id: "coracoid", name: "Coracoid Process", description: "Anterior hook of the scapula; reference point for CR centering." },
      { id: "clavicle", name: "Clavicle", description: "Full length visible, projecting medially toward the sternum." },
      { id: "ac-joint", name: "AC Joint", description: "Visible but often superimposed by the scapular spine on the AP." },
    ],
  },
  {
    id: "ap-external",
    label: "AP External",
    subtitle: "Epicondyles parallel to IR",
    torsoRotationDeg: 0,
    humerusAbductionDeg: 5,
    humerusRotationDeg: 45,
    centralRay: {
      tiltDeg: 0,
      direction: "Perpendicular",
      entryPoint: "1 in (2.5 cm) inferior to the coracoid process",
    },
    crTarget: [0.15, -0.1, 0],
    cameraPosition: [6.8, 2.5, 8],
    patientSetup: [
      "Erect or supine, posterior shoulder against the IR, no torso rotation",
      "Slightly abduct the arm and supinate the hand (palm forward)",
      "Externally rotate until the humeral epicondyles are parallel to the IR",
      "Suspend respiration during exposure",
    ],
    primaryPurpose:
      "Places the humerus in true AP: the greater tubercle is profiled laterally for calcific deposits and fractures.",
    indications: [
      "Greater tuberosity fractures",
      "Calcific tendinitis of the supraspinatus insertion",
      "Hill-Sachs comparison with internal rotation",
    ],
    evaluationCriteria: [
      "Greater tubercle in profile on the lateral humerus",
      "Humeral head in profile, slight overlap with the glenoid",
      "Epicondyles parallel to the IR",
    ],
    commonErrors: [
      "Rotating the hand only — the humerus stays neutral",
      "Patient obliquity mimicking a Grashey projection",
    ],
    landmarks: [
      { id: "greater-tuberosity", name: "Greater Tuberosity", description: "Profiled on the lateral margin of the humerus — the defining feature of external rotation." },
      { id: "humeral-head", name: "Humeral Head", description: "Seen in profile medially; partially overlaps the glenoid." },
      { id: "glenoid", name: "Glenoid", description: "Oblique ellipse; joint space not fully open." },
      { id: "acromion", name: "Acromion", description: "Roofs the humeral head superiorly." },
      { id: "coracoid", name: "Coracoid Process", description: "CR centering reference, 2.5 cm superior to the entry point." },
      { id: "clavicle", name: "Clavicle", description: "Full length visible." },
    ],
  },
  {
    id: "ap-internal",
    label: "AP Internal",
    subtitle: "Back of hand on hip",
    torsoRotationDeg: 0,
    humerusAbductionDeg: 15,
    humerusRotationDeg: -45,
    centralRay: {
      tiltDeg: 0,
      direction: "Perpendicular",
      entryPoint: "1 in (2.5 cm) inferior to the coracoid process",
    },
    crTarget: [0.15, -0.1, 0],
    cameraPosition: [6.8, 2.5, 8],
    patientSetup: [
      "Erect or supine, posterior shoulder against the IR, no torso rotation",
      "Flex the elbow and rest the back of the hand on the hip",
      "Internally rotate until the humeral epicondyles are perpendicular to the IR",
      "Suspend respiration during exposure",
    ],
    primaryPurpose:
      "Places the humerus in true lateral: the lesser tubercle is profiled medially and a Hill-Sachs defect is best seen.",
    indications: [
      "Lesser tuberosity fractures",
      "Hill-Sachs defect after anterior dislocation",
      "Calcific deposits in subscapularis / infraspinatus",
    ],
    evaluationCriteria: [
      "Lesser tubercle in profile on the medial humerus",
      "Greater tubercle superimposed over the humeral head ('light-bulb' head)",
      "Epicondyles perpendicular to the IR",
    ],
    commonErrors: [
      "Forcing internal rotation in suspected fracture — use neutral instead",
      "Elbow drifting forward, adding humeral flexion",
    ],
    landmarks: [
      { id: "hill-sachs", name: "Hill-Sachs Defect", injuryOnly: "hill-sachs", description: "Internal rotation turns the posterolateral head into profile: the impaction shows as a notch / flattening on the superolateral head." },
      { id: "lesser-tuberosity", name: "Lesser Tuberosity", description: "Profiled medially, overlapping the glenoid rim — the defining feature of internal rotation." },
      { id: "humeral-head", name: "Humeral Head", description: "Rounded 'light-bulb' outline with the greater tubercle superimposed." },
      { id: "greater-tuberosity", name: "Greater Tuberosity", description: "Rotated anteriorly and superimposed over the head." },
      { id: "glenoid", name: "Glenoid", description: "Oblique ellipse overlapping the head." },
      { id: "acromion", name: "Acromion", description: "Roofs the humeral head superiorly." },
      { id: "coracoid", name: "Coracoid Process", description: "CR centering reference." },
    ],
  },
  {
    id: "grashey",
    label: "Grashey",
    subtitle: "True AP of the glenohumeral joint",
    torsoRotationDeg: 40,
    torsoLabel: "40° RPO",
    humerusAbductionDeg: 10,
    humerusRotationDeg: 20,
    centralRay: {
      tiltDeg: 0,
      direction: "Perpendicular",
      entryPoint: "Glenohumeral joint — ~2 in (5 cm) medial and inferior to the superolateral shoulder border",
    },
    crTarget: [0, 0, 0],
    cameraPosition: [7.6, 2.3, 7.2],
    patientSetup: [
      "Erect or supine, rotate torso 35–45° toward the affected side (posterior oblique)",
      "Scapula parallel to the IR — the glenoid is now in profile",
      "Arm slightly abducted in neutral to slight external rotation",
      "Suspend respiration during exposure",
    ],
    primaryPurpose:
      "Profiles the glenoid fossa to open the glenohumeral joint space without overlap of the humeral head.",
    indications: [
      "Glenohumeral osteoarthritis — joint space narrowing",
      "Bankart / bony glenoid rim fractures",
      "Assessment of dislocation and joint congruity",
    ],
    evaluationCriteria: [
      "Clear, open glenohumeral joint space",
      "Glenoid seen in profile as a thin line, anterior and posterior rims superimposed",
      "No overlap of humeral head on the glenoid",
    ],
    commonErrors: [
      "Under-rotation — head still overlaps glenoid",
      "Over-rotation — glenoid rims separate into an ellipse again",
    ],
    landmarks: [
      { id: "humeral-head", name: "Humeral Head", description: "Clear of the glenoid, articulating across an open joint space." },
      { id: "glenoid", name: "Glenoid (in profile)", description: "Anterior and posterior rims superimposed into a sharp vertical line." },
      { id: "bankart", name: "Bankart Fragment", injuryOnly: "bankart", description: "Inferior glenoid rim in profile: a small fragment / step-off below the glenoid." },
      { id: "gh-joint-space", name: "GH Joint Space", description: "Open joint space — measure here for cartilage loss in osteoarthritis." },
      { id: "greater-tuberosity", name: "Greater Tuberosity", description: "Profiled laterally with slight external rotation." },
      { id: "acromion", name: "Acromion", description: "Overlies the humeral head superiorly." },
      { id: "coracoid", name: "Coracoid Process", description: "Projects over the upper glenoid in the oblique." },
      { id: "clavicle", name: "Clavicle", description: "Foreshortened by the torso obliquity." },
    ],
  },
  {
    id: "scapular-y",
    label: "Scapular Y",
    subtitle: "True lateral of the scapula",
    torsoRotationDeg: 125,
    torsoLabel: "55° RAO",
    imageMirror: true,
    humerusAbductionDeg: 0,
    humerusRotationDeg: 0,
    centralRay: {
      tiltDeg: 0,
      direction: "Perpendicular",
      entryPoint: "Scapulohumeral joint, ~2 in (5 cm) below the top of the shoulder",
    },
    crTarget: [0.1, 0, 0],
    cameraPosition: [8, 2.5, 6],
    patientSetup: [
      "Erect PA oblique: anterior surface of the affected shoulder against the IR",
      "Rotate the body 45–60° (RAO for the right shoulder) until the scapula is perpendicular to the IR",
      "Arm at the side; do not move a suspected fracture or dislocation",
      "Palpate the scapular borders to confirm the body is end-on",
    ],
    primaryPurpose:
      "Shows the scapula in true lateral as a 'Y' to judge anterior vs posterior humeral head dislocation.",
    indications: [
      "Anterior or posterior glenohumeral dislocation",
      "Scapular body and proximal humerus fractures",
      "Trauma when the arm cannot be abducted",
    ],
    evaluationCriteria: [
      "Scapular body seen end-on, forming the stem of the 'Y'",
      "Acromion and coracoid form the upper arms of the 'Y'",
      "Humeral head centred over the junction of the 'Y' when reduced",
    ],
    commonErrors: [
      "Under-rotation — scapular body appears as a wide triangle",
      "Ribs superimposing the scapular body when over-rotated",
    ],
    landmarks: [
      { id: "humeral-head", name: "Humeral Head", description: "Centred on the Y junction when reduced; anterior (toward coracoid) or posterior (toward acromion) when dislocated." },
      { id: "glenoid", name: "Glenoid (en face)", description: "Sits at the junction of the three limbs of the Y." },
      { id: "acromion", name: "Acromion", description: "Posterior upper limb of the Y." },
      { id: "coracoid", name: "Coracoid Process", description: "Anterior upper limb of the Y." },
      { id: "scapular-body", name: "Scapular Body", description: "Stem of the Y, seen edge-on." },
      { id: "clavicle", name: "Clavicle", description: "Projects end-on above the coracoid." },
    ],
  },
  {
    id: "axillary",
    label: "Axillary",
    subtitle: "Lawrence inferosuperior",
    torsoRotationDeg: 0,
    torsoLabel: "Supine, 0°",
    humerusAbductionDeg: 90,
    humerusRotationDeg: 30,
    centralRay: {
      tiltDeg: 30,
      direction: "Medial",
      entryPoint: "Through the axilla to the glenohumeral joint (horizontal, 25–30° medial)",
    },
    crTarget: [0.1, 0, 0],
    beamDirection: [-0.5, -0.866, 0],
    detectorNormal: [-0.5, -0.866, 0],
    imageUp: [0, 0, 1],
    cameraPosition: [5, -1.5, 9],
    patientSetup: [
      "Supine with the shoulder raised ~2 in (5 cm) on a support (shown upright in the 3D stage for comparison)",
      "Abduct the arm as close to 90° as safely tolerated, in external rotation (palm up)",
      "IR vertical against the superior shoulder, pressed toward the neck",
      "Tube at the hip level; horizontal beam angled 25–30° medially",
    ],
    primaryPurpose:
      "Inferosuperior axial view of the head-to-glenoid relationship — the orthogonal to the AP for dislocation.",
    indications: [
      "Anterior / posterior dislocation confirmation",
      "Glenoid rim (Bankart) and Hill-Sachs lesions",
      "Coracoid and acromion fractures",
    ],
    evaluationCriteria: [
      "Humeral head articulating with the glenoid in profile",
      "Coracoid projected anteriorly, acromion posteriorly",
      "Lesser tubercle in profile anteriorly",
    ],
    commonErrors: [
      "Insufficient abduction — glenoid foreshortened",
      "Forcing abduction in suspected fracture (use Velpeau or scapular Y)",
    ],
    landmarks: [
      { id: "humeral-head", name: "Humeral Head", description: "Should sit congruently against the glenoid; anterior displacement indicates anterior dislocation." },
      { id: "glenoid", name: "Glenoid", description: "Seen in profile as the articular surface facing the head." },
      { id: "coracoid", name: "Coracoid Process", description: "Points anteriorly (up on the image) — orientation marker." },
      { id: "acromion", name: "Acromion", description: "Projects posteriorly over the head." },
      { id: "bankart", name: "Bankart Fragment", injuryOnly: "bankart", description: "Anterior (upper) glenoid rim: the bony chip sits displaced anterior-medially off the rim." },
      { id: "reverse-hill-sachs", name: "Reverse Hill-Sachs", injuryOnly: "reverse-hill-sachs", description: "Anterior (upper) contour of the head: impaction trough from the posterior glenoid rim." },
      { id: "hill-sachs", name: "Hill-Sachs Defect", injuryOnly: "hill-sachs", description: "Posterior (lower) contour of the head: a wedge-shaped impaction where the head struck the anterior glenoid rim." },
      { id: "lesser-tuberosity", name: "Lesser Tuberosity", description: "Profiled anteriorly on the humeral head." },
      { id: "clavicle", name: "Clavicle", description: "Distal clavicle projected over the coracoid region." },
    ],
  },
  {
    id: "west-point",
    label: "West Point",
    subtitle: "Prone inferosuperior axial",
    torsoRotationDeg: 0,
    torsoLabel: "Prone, 0°",
    humerusAbductionDeg: 90,
    humerusRotationDeg: 0,
    centralRay: {
      tiltDeg: 25,
      direction: "Anteromedial",
      entryPoint: "Axilla, ~5 in (13 cm) distal to the acromion — angled 25° anterior (from horizontal) and 25° medial",
    },
    crTarget: [0.15, -0.05, 0],
    beamDirection: [-0.416, -0.807, -0.416],
    detectorNormal: [0, -1, 0],
    imageUp: [0, 0, 1],
    cameraPosition: [6, -2.2, -6],
    patientSetup: [
      "Prone with the affected shoulder raised ~3 in (7.5 cm) on a pad (shown upright in the 3D stage for comparison)",
      "Abduct the arm 90° and let the forearm hang over the table edge, elbow flexed",
      "Turn the head away; IR vertical against the superior shoulder",
      "CR 25° anterior from horizontal and 25° medial, centred to the axilla",
    ],
    primaryPurpose:
      "Tangential view of the anterior-inferior glenoid rim — the classic projection for a bony Bankart lesion.",
    indications: [
      "Bony Bankart lesion after anterior dislocation",
      "Recurrent anterior instability",
      "Hill-Sachs defect (also profiled on this view)",
    ],
    evaluationCriteria: [
      "Anterior-inferior glenoid rim seen in profile, free of the humeral head",
      "Humeral head and glenoid articulation visible",
      "Coracoid projected anteriorly, acromion over the posterior head",
    ],
    commonErrors: [
      "Missing either 25° angle — the rim is no longer tangential",
      "Arm not abducted enough, foreshortening the glenoid",
    ],
    landmarks: [
      { id: "anterior-glenoid-rim", name: "Anterior-Inferior Rim", description: "Seen tangentially on the West Point — look for a step-off, fragment or loss of the rim contour." },
      { id: "bankart", name: "Bankart Fragment", injuryOnly: "bankart", description: "Bony chip displaced anterior-medially off the anterior-inferior rim — best demonstrated on this view." },
      { id: "hill-sachs", name: "Hill-Sachs Defect", injuryOnly: "hill-sachs", description: "Posterolateral head impaction, also profiled on the West Point." },
      { id: "humeral-head", name: "Humeral Head", description: "Articulates with the glenoid; anterior instability shows as subluxation toward the coracoid." },
      { id: "glenoid", name: "Glenoid", description: "Articular surface in profile, angled to throw the anterior-inferior rim clear." },
      { id: "coracoid", name: "Coracoid Process", description: "Anterior orientation marker." },
      { id: "acromion", name: "Acromion", description: "Projects over the posterior head." },
    ],
  },
  {
    id: "zanca",
    label: "Zanca",
    subtitle: "AC joint, 10–15° cephalad",
    torsoRotationDeg: 0,
    humerusAbductionDeg: 0,
    humerusRotationDeg: 0,
    centralRay: {
      tiltDeg: 15,
      direction: "Cephalad",
      entryPoint: "Acromioclavicular joint",
    },
    crTarget: [0.18, 0.37, -0.04],
    cameraPosition: [7.1, -0.7, 8.1],
    patientSetup: [
      "Erect AP, back against the IR, no torso rotation",
      "Arms relaxed at the sides in neutral rotation",
      "Use ~50% of standard shoulder kVp to avoid burning out the AC joint",
      "Collimate tightly to the AC joint",
    ],
    primaryPurpose:
      "Projects the acromioclavicular joint above the scapular spine to isolate it without superimposition.",
    indications: [
      "AC joint separation / dislocation",
      "Distal clavicle osteolysis and fractures",
      "AC joint osteoarthritis and loose bodies",
    ],
    evaluationCriteria: [
      "AC joint projected clear of the scapular spine",
      "Distal clavicle and acromion visible with soft-tissue technique",
      "Joint space open and measurable",
    ],
    commonErrors: [
      "Standard kVp over-penetrates — AC joint appears burned out",
      "Insufficient cephalad angle — spine of scapula overlaps joint",
    ],
    landmarks: [
      { id: "ac-joint", name: "AC Joint", description: "Isolated above the scapular spine by the 10–15° cephalad angle." },
      { id: "clavicle", name: "Distal Clavicle", description: "Elevated on the image; assess for widening or step-off." },
      { id: "acromion", name: "Acromion", description: "Lateral partner of the AC joint; compare its alignment with the clavicle." },
      { id: "coracoid", name: "Coracoid Process", description: "Coracoclavicular distance helps grade AC separations." },
      { id: "humeral-head", name: "Humeral Head", description: "Under-penetrated at Zanca technique — not the target of this view." },
    ],
  },
];

/**
 * 3D anchor for each landmark id in the BodyParts3D scene frame (humeral head center = origin,
 * +x patient left, +y up, +z anterior, 1 unit = 100 mm). Used to project pins onto the simulated radiograph.
 */
export const LANDMARK_ANCHORS: Record<string, { position: Vec3; attach: "body" | "humerus" }> = {
  "humeral-head": { position: [-0.03, 0.05, 0.02], attach: "humerus" },
  "greater-tuberosity": { position: [-0.25, -0.02, 0.02], attach: "humerus" },
  glenoid: { position: [0.2, -0.03, -0.09], attach: "body" },
  "gh-joint-space": { position: [0.165, 0.02, -0.07], attach: "body" },
  acromion: { position: [0.09, 0.335, -0.04], attach: "body" },
  coracoid: { position: [0.3, 0.08, 0.27], attach: "body" },
  clavicle: { position: [0.43, 0.31, 0.12], attach: "body" },
  "ac-joint": { position: [0.185, 0.368, -0.036], attach: "body" },
  "lesser-tuberosity": { position: [-0.06, -0.05, 0.19], attach: "humerus" },
  "scapular-body": { position: [0.43, -0.65, -0.39], attach: "body" },
  "hill-sachs": { position: [-0.11, 0.1, -0.13], attach: "humerus" },
  "reverse-hill-sachs": { position: [0.07, 0.02, 0.19], attach: "humerus" },
  bankart: { position: [0.23, -0.21, 0.06], attach: "body" },
  "anterior-glenoid-rim": { position: [0.2, -0.14, -0.02], attach: "body" },
};

export const DEFAULT_VIEW_ID: ViewId = "ap";


export function beamDirection(view: ShoulderView): Vec3 {
  if (view.beamDirection) return view.beamDirection;
  const t = (view.centralRay.tiltDeg * Math.PI) / 180; // cephalad = tube moves inferior
  return [0, -Math.sin(t), Math.cos(t)];
}

export function detectorNormal(view: ShoulderView): Vec3 {
  return view.detectorNormal ?? [0, 0, 1];
}

export function imageUp(view: ShoulderView): Vec3 {
  return view.imageUp ?? [0, 1, 0];
}

export function torsoLabel(view: ShoulderView): string {
  return view.torsoLabel ?? `${view.torsoRotationDeg}°`;
}

export function crLabel(view: ShoulderView): string {
  const { tiltDeg, direction } = view.centralRay;
  return tiltDeg === 0 ? "0° perpendicular" : `${tiltDeg}° ${direction.toLowerCase()}`;
}

export function getView(id: ViewId): ShoulderView {
  const view = SHOULDER_VIEWS.find((v) => v.id === id);
  if (!view) throw new Error(`Unknown shoulder view: ${id}`);
  return view;
}
