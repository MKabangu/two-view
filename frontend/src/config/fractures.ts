// Proximal humerus fractures (AO/OTA 2018, segment 11) — fragment motions drive the 3D + simulated X-ray animation.
import type { Vec3, ViewId } from "@/config/shoulder";

/** Humerus pieces produced by splitting the BodyParts3D mesh along the chosen cut */
export type FragmentId = "head" | "headSplit" | "gt" | "lt" | "metaphysis" | "wedge" | "shaft";

/** Where the bone is cut. "standard" follows the anatomical and surgical necks. */
export type FractureCut = "standard" | "vertical" | "wedge";

export interface FragmentMotion {
  /** Translation when fully displaced (humerus frame, 1 unit = 100 mm) */
  offset: Vec3;
  /** Euler rotation in degrees when fully displaced */
  rotationDeg: Vec3;
  /** Pivot for the rotation (humerus frame) */
  pivot: Vec3;
}

export interface FractureType {
  kind: "fracture";
  id: string;
  /** AO/OTA subgroup code */
  code: string;
  /** Label shown as the card title */
  name: string;
  /** Shorter label for the button */
  shortName: string;
  parts: string;
  description: string;
  displacement: string;
  bestViews: ViewId[];
  radiographicSigns: string[];
  /** Leave out for the standard cut */
  cut?: FractureCut;
  motions: Partial<Record<FragmentId, FragmentMotion>>;
}

const SURGICAL_NECK_PIVOT: Vec3 = [-0.05, -0.25, 0];
const GT_PIVOT: Vec3 = [-0.25, 0, 0];

const SHAFT_MEDIAL: FragmentMotion = { offset: [0.13, 0.06, 0.08], rotationDeg: [0, 0, -6], pivot: [0, -0.25, 0] };
const GT_SUPERIOR: FragmentMotion = { offset: [-0.05, 0.14, -0.07], rotationDeg: [0, 0, -15], pivot: GT_PIVOT };
// Negative z tips the head medially and down (varus). The offset keeps it seated in the joint.
const PROXIMAL_VARUS: FragmentMotion = { offset: [-0.09, 0, 0], rotationDeg: [0, 0, -22], pivot: SURGICAL_NECK_PIVOT };
const PROXIMAL_ROTATED: FragmentMotion = { offset: [0, -0.04, 0.02], rotationDeg: [0, 25, 15], pivot: SURGICAL_NECK_PIVOT };
// Subscapularis pulls the lesser tuberosity medially, in front of the head.
const LT_MEDIAL: FragmentMotion = { offset: [0.14, 0.01, 0.1], rotationDeg: [0, 20, 0], pivot: [-0.03, -0.07, 0.19] };
// With the lesser tuberosity off, the cuff behind turns the head outward.
const PROXIMAL_EXTERNAL: FragmentMotion = { offset: [0, -0.04, 0], rotationDeg: [0, -25, 0], pivot: SURGICAL_NECK_PIVOT };
// The head hinges on its medial edge, so its lateral side sinks into the bone below.
const HEAD_VALGUS_IMPACTED: FragmentMotion = { offset: [0, 0, 0], rotationDeg: [0, 0, 32], pivot: [0.15, -0.17, 0] };
const GT_PUSHED_LATERAL: FragmentMotion = { offset: [-0.09, 0.02, -0.02], rotationDeg: [0, 0, 12], pivot: [-0.2, -0.22, 0] };
// The shaft drives up between the two head pieces.
const SHAFT_DRIVEN_UP: FragmentMotion = { offset: [0.03, 0.08, 0.03], rotationDeg: [0, 0, -4], pivot: [0, -0.25, 0] };

export const FRACTURES: FractureType[] = [
  {
    kind: "fracture",
    id: "11A1.1",
    code: "11A1.1",
    name: "Greater tuberosity",
    shortName: "Greater tuberosity",
    parts: "Extra-articular, unifocal, 2-part",
    description: "Isolated fracture of the greater tuberosity, often after anterior dislocation.",
    displacement: "Supraspinatus / infraspinatus pull the fragment superiorly and posteriorly under the acromion.",
    bestViews: ["ap-external", "grashey", "axillary"],
    radiographicSigns: [
      "Fragment lifted above the humeral head on AP external rotation",
      ">5 mm superior displacement may cause impingement",
    ],
    motions: { gt: GT_SUPERIOR },
  },
  {
    kind: "fracture",
    id: "11A1.2",
    code: "11A1.2",
    name: "Lesser tuberosity",
    shortName: "Lesser tuberosity",
    parts: "Extra-articular, unifocal, 2-part",
    description: "Isolated fracture of the lesser tuberosity. It is uncommon, so check for a posterior dislocation too.",
    displacement: "Subscapularis pulls the fragment medially, across the front of the head.",
    bestViews: ["axillary", "ap-internal", "scapular-y"],
    radiographicSigns: [
      "Fragment in front of the head on the axillary view",
      "Easy to miss on AP, where it overlaps the head",
    ],
    motions: { lt: LT_MEDIAL },
  },
  {
    kind: "fracture",
    id: "11A2.1",
    code: "11A2.1",
    name: "Surgical neck, simple",
    shortName: "Surgical neck",
    parts: "Extra-articular, unifocal, 2-part",
    description: "Transverse fracture through the surgical neck below the tuberosities, the classic osteoporotic fracture.",
    displacement: "Pectoralis major draws the shaft medially and anteriorly; the head tilts into varus.",
    bestViews: ["ap", "scapular-y", "axillary"],
    radiographicSigns: [
      "Cortical break below the tuberosities with varus angulation",
      "Shaft translated medially on AP, anteriorly on scapular Y",
    ],
    motions: { head: PROXIMAL_VARUS, gt: PROXIMAL_VARUS, lt: PROXIMAL_VARUS, metaphysis: PROXIMAL_VARUS, shaft: SHAFT_MEDIAL },
  },
  {
    kind: "fracture",
    id: "11A2.2",
    code: "11A2.2",
    name: "Surgical neck, wedge",
    shortName: "Surgical neck, wedge",
    parts: "Extra-articular, unifocal, 2-part",
    description: "Surgical neck fracture with an extra triangle of bone broken off the medial side.",
    displacement: "The wedge moves medially. With no bone to support that side, the head can tip into varus.",
    bestViews: ["ap", "grashey"],
    radiographicSigns: [
      "Triangle of bone medial to the surgical neck",
      "Mention the medial break in your report, because it makes the fracture less stable",
    ],
    cut: "wedge",
    motions: {
      head: { offset: [-0.06, 0, 0], rotationDeg: [0, 0, -14], pivot: SURGICAL_NECK_PIVOT },
      wedge: { offset: [0.13, -0.05, 0.03], rotationDeg: [0, 0, -14], pivot: [-0.05, -0.33, 0] },
      shaft: { offset: [0.02, 0.02, 0.03], rotationDeg: [0, 0, -3], pivot: SURGICAL_NECK_PIVOT },
    },
  },
  {
    kind: "fracture",
    id: "11A3",
    code: "11A3",
    name: "Extra-articular vertical fracture",
    shortName: "Vertical",
    parts: "Extra-articular, unifocal, 2-part",
    description: "One long, steep fracture line from beside the greater tuberosity down to the medial shaft.",
    displacement: "The shaft and greater tuberosity slide up and outward, past the piece that carries the head.",
    bestViews: ["ap", "ap-internal"],
    radiographicSigns: [
      "Steep line that leaves the greater tuberosity attached to the shaft",
      "Long spike of medial bone below the head",
    ],
    cut: "vertical",
    motions: {
      head: { offset: [0.0, -0.05, 0.0], rotationDeg: [0, 0, -6], pivot: [0, 0, 0] },
      shaft: { offset: [-0.05, 0.06, -0.02], rotationDeg: [0, 0, 3], pivot: SURGICAL_NECK_PIVOT },
    },
  },
  {
    kind: "fracture",
    id: "11B1.1",
    code: "11B1.1",
    name: "Surgical neck with greater tuberosity",
    shortName: "Neck + greater tuberosity",
    parts: "Extra-articular, bifocal, 3-part",
    description: "Surgical neck fracture with a separate greater tuberosity fragment.",
    displacement: "Head internally rotated by subscapularis, tuberosity pulled superiorly, shaft medially.",
    bestViews: ["ap", "scapular-y", "axillary"],
    radiographicSigns: [
      "Two fracture lines: surgical neck and tuberosity",
      "Head appears rotated ('light bulb') relative to the shaft",
    ],
    motions: { head: PROXIMAL_ROTATED, lt: PROXIMAL_ROTATED, metaphysis: PROXIMAL_ROTATED, gt: GT_SUPERIOR, shaft: SHAFT_MEDIAL },
  },
  {
    kind: "fracture",
    id: "11B1.2",
    code: "11B1.2",
    name: "Surgical neck with lesser tuberosity",
    shortName: "Neck + lesser tuberosity",
    parts: "Extra-articular, bifocal, 3-part",
    description: "Surgical neck fracture with a separate lesser tuberosity fragment.",
    displacement: "Lesser tuberosity pulled medially, head turned outward by the cuff muscles behind it, shaft medially.",
    bestViews: ["axillary", "ap", "scapular-y"],
    radiographicSigns: [
      "Surgical neck fracture on AP",
      "Second fragment in front of the head on the axillary view",
    ],
    motions: { head: PROXIMAL_EXTERNAL, gt: PROXIMAL_EXTERNAL, metaphysis: PROXIMAL_EXTERNAL, lt: LT_MEDIAL, shaft: SHAFT_MEDIAL },
  },
  {
    kind: "fracture",
    id: "11C1.1",
    code: "11C1.1",
    name: "Anatomical neck, valgus impacted",
    shortName: "Valgus impacted",
    parts: "Articular or 4-part",
    description: "The head tips into valgus and sinks into the bone below. Shown with the greater tuberosity broken off, coded 11C1.1(n).",
    displacement: "The head hinges on its medial edge. As its lateral side sinks, it pushes the greater tuberosity outward.",
    bestViews: ["grashey", "ap", "axillary"],
    radiographicSigns: [
      "Articular surface faces up instead of toward the glenoid",
      "Greater tuberosity sits lateral to the sunken head",
    ],
    motions: { head: HEAD_VALGUS_IMPACTED, gt: GT_PUSHED_LATERAL },
  },
  {
    kind: "fracture",
    id: "11C1.3",
    code: "11C1.3",
    name: "Anatomical neck, isolated",
    shortName: "Anatomical neck",
    parts: "Articular or 4-part",
    description: "Fracture line through the anatomical neck separating the articular head from the tuberosities.",
    displacement: "The free articular segment tilts and slides; high risk of avascular necrosis.",
    bestViews: ["grashey", "axillary"],
    radiographicSigns: [
      "Fracture at the articular margin, above the tuberosities",
      "Head tilted relative to the shaft on the true AP",
    ],
    motions: { head: { offset: [0.05, -0.07, -0.02], rotationDeg: [0, 0, 30], pivot: [0, 0, 0] } },
  },
  {
    kind: "fracture",
    id: "11C3.1",
    code: "11C3.1",
    name: "Anatomical neck associated with metaphyseal fracture, intact articular surface",
    shortName: "4-part",
    parts: "Articular or 4-part",
    description: "Head, greater tuberosity, lesser tuberosity and shaft are all separated.",
    displacement: "Each fragment follows its muscle: GT superior, LT medial, shaft medial, head free.",
    bestViews: ["ap", "scapular-y", "axillary"],
    radiographicSigns: [
      "Four separate fragments with loss of head–shaft contact",
      "Trauma series (AP, scapular Y, axillary) needed to map fragments",
    ],
    motions: {
      head: { offset: [0.08, -0.12, -0.05], rotationDeg: [10, 0, 40], pivot: [0, 0, 0] },
      gt: { offset: [-0.06, 0.14, -0.08], rotationDeg: [0, 0, -20], pivot: GT_PIVOT },
      lt: { offset: [0.07, -0.02, 0.1], rotationDeg: [0, 20, 0], pivot: [-0.06, -0.05, 0.19] },
      metaphysis: SHAFT_MEDIAL,
      shaft: SHAFT_MEDIAL,
    },
  },
  {
    kind: "fracture",
    id: "11C3.2",
    code: "11C3.2",
    name: "Anatomical neck associated with metaphyseal fracture, with articular fracture",
    shortName: "4-part, split head",
    parts: "Articular or 4-part",
    description: "A 4-part fracture where the head itself is also split. Shown in two head pieces, coded 11C3.2(x).",
    displacement: "The lower head piece drops and turns away from the upper piece, leaving a step in the joint surface.",
    bestViews: ["ap", "grashey"],
    radiographicSigns: [
      "Two curved outlines where there should be one round head",
      "Easy to miss on X-ray. If you suspect it, say so and suggest CT",
    ],
    motions: {
      head: { offset: [-0.02, 0, -0.02], rotationDeg: [0, 0, 12], pivot: [0, 0, 0] },
      headSplit: { offset: [0.02, -0.11, 0.04], rotationDeg: [0, 0, -18], pivot: [0.1, -0.08, 0] },
      gt: { offset: [-0.09, 0.07, -0.06], rotationDeg: [0, 0, -15], pivot: GT_PIVOT },
      lt: { offset: [0.07, -0.02, 0.1], rotationDeg: [0, 20, 0], pivot: [-0.06, -0.05, 0.19] },
      metaphysis: SHAFT_DRIVEN_UP,
      shaft: SHAFT_DRIVEN_UP,
    },
  },
];

export type LesionId = "hill-sachs" | "bankart" | "reverse-hill-sachs";

export interface LesionDef {
  id: LesionId;
  name: string;
  description: string;
  bestViews: ViewId[];
}

export interface DislocationType {
  kind: "dislocation";
  id: string;
  code: string;
  name: string;
  parts: string;
  description: string;
  displacement: string;
  bestViews: ViewId[];
  radiographicSigns: string[];
  /** Where the humeral head ends up relative to the glenoid, body frame (1 unit = 100 mm) */
  headOffset: Vec3;
  /** Added to the view's arm position at full displacement */
  extraAbductionDeg: number;
  extraRotationDeg: number;
  /** Associated lesions that form during this dislocation and persist after reduction */
  lesions: LesionDef[];
}

export const DISLOCATIONS: DislocationType[] = [
  {
    kind: "dislocation",
    id: "anterior",
    code: "ANT",
    name: "Anterior (subcoracoid) dislocation",
    parts: "Glenohumeral dislocation · ~95% of cases",
    description: "The humeral head is levered forward out of the glenoid and comes to rest below the coracoid process.",
    displacement: "Head moves anterior, medial and inferior; the arm is held slightly abducted and externally rotated.",
    bestViews: ["scapular-y", "axillary", "west-point", "ap-internal", "ap"],
    radiographicSigns: [
      "Scapular Y: head sits anterior to the centre of the Y, under the coracoid limb",
      "Axillary: head lies anterior to the glenoid, toward the coracoid",
      "AP: head displaced medially and inferior to the coracoid",
      "Hill-Sachs: posterolateral head impaction, best on AP internal rotation and axillary after reduction",
      "Bony Bankart: anterior-inferior glenoid rim chip, seen on West Point (classic), axillary, Grashey",
    ],
    headOffset: [0.2, -0.14, 0.3],
    extraAbductionDeg: 15,
    extraRotationDeg: 30,
    lesions: [
      {
        id: "hill-sachs",
        name: "Hill-Sachs lesion",
        description: "Impaction dent on the posterolateral head where it struck the anterior glenoid rim.",
        bestViews: ["ap-internal", "axillary", "west-point"],
      },
      {
        id: "bankart",
        name: "Bony Bankart lesion",
        description: "The matching chip: anterior-inferior glenoid rim fragment pulled off with the labrum.",
        bestViews: ["west-point", "axillary", "grashey"],
      },
    ],
  },
  {
    kind: "dislocation",
    id: "posterior",
    code: "POST",
    name: "Posterior dislocation",
    parts: "Glenohumeral dislocation · ~2–4% (seizures, electric shock)",
    description: "The head is driven backward behind the glenoid and locked in internal rotation, easily missed on the AP alone.",
    displacement: "Head moves posterior and slightly medial; the arm is fixed in internal rotation and cannot be externally rotated.",
    bestViews: ["axillary", "scapular-y", "grashey", "ap"],
    radiographicSigns: [
      "Scapular Y: head sits posterior to the centre of the Y, under the acromion limb",
      "Axillary: head lies posterior to the glenoid; reverse Hill-Sachs (trough) may show",
      "AP: 'light-bulb' head from fixed internal rotation, rim sign >6 mm",
      "Grashey: loss of the normal clear joint space (overlap of head and glenoid)",
    ],
    headOffset: [0.08, -0.02, -0.32],
    extraAbductionDeg: 0,
    extraRotationDeg: -50,
    lesions: [
      {
        id: "reverse-hill-sachs",
        name: "Reverse Hill-Sachs lesion",
        description: "McLaughlin lesion: impaction dent on the anteromedial head from the posterior glenoid rim.",
        bestViews: ["axillary", "ap"],
      },
    ],
  },
];

export type Injury = FractureType | DislocationType;

export function getInjury(id: string | null): Injury | null {
  return FRACTURES.find((f) => f.id === id) ?? DISLOCATIONS.find((d) => d.id === id) ?? null;
}
