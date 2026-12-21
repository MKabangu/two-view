import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { FractureCut, FractureType, FragmentId, FragmentMotion } from "@/config/fractures";

const FRAGMENTS: FragmentId[] = ["head", "headSplit", "gt", "lt", "metaphysis", "wedge", "shaft"];
const SURGICAL_NECK_Y = -0.25;
const ANAT_NECK_NORMAL = new THREE.Vector3(0.707, 0.707, 0);
const ANAT_NECK_D = -0.035;
// Cuts the head into an upper piece ("head") and a lower medial piece ("headSplit")
const HEAD_SPLIT_NORMAL = new THREE.Vector3(0.707, -0.707, 0);
const HEAD_SPLIT_D = 0.02;

/** Standard cut: anatomical- and surgical-neck planes */
function classifyStandard(p: THREE.Vector3): FragmentId {
  if (p.dot(ANAT_NECK_NORMAL) > ANAT_NECK_D && p.y > SURGICAL_NECK_Y) return p.dot(HEAD_SPLIT_NORMAL) > HEAD_SPLIT_D ? "headSplit" : "head";
  if (p.y <= SURGICAL_NECK_Y) return "shaft";
  if (p.x < -0.1) return "gt";
  if (p.z > 0.1) return "lt";
  return "metaphysis";
}

/** Vertical cut: from beside the greater tuberosity down to the medial shaft. Medial piece is "head", the rest is "shaft" */
function classifyVertical(p: THREE.Vector3): FragmentId {
  const wobble = 0.01 * Math.sin(28 * p.y) + 0.005 * Math.sin(75 * p.y); // so the break is not ruler-straight
  return p.x > -0.13 - 0.14 * p.y + wobble ? "head" : "shaft";
}

/** Wedge cut: two lines that meet at the lateral cortex, with a triangle of medial bone between them */
function classifyWedge(p: THREE.Vector3): FragmentId {
  const fromLateral = p.x + 0.25;
  if (p.y > -0.27 + 0.15 * fromLateral) return "head";
  return p.y > -0.27 - 1.5 * fromLateral ? "wedge" : "shaft";
}

const CLASSIFIERS: Record<FractureCut, (p: THREE.Vector3) => FragmentId> = {
  standard: classifyStandard,
  vertical: classifyVertical,
  wedge: classifyWedge,
};

/** Copy the bone, splitting the triangles a cut passes through into smaller ones.
 * The shaft has long thin triangles, so without this its broken edges look like shards.
 */
function refineAlongCut(geometry: THREE.BufferGeometry, cut: FractureCut): THREE.BufferGeometry {
  const classify = CLASSIFIERS[cut];
  const pos: number[] = Array.from(geometry.getAttribute("position").array);
  const nor: number[] = Array.from(geometry.getAttribute("normal").array);
  const triangles: number[] = [];
  const p = new THREE.Vector3();
  const pieceAt = (i: number) => classify(p.fromArray(pos, i * 3));
  const midpoint = (i: number, j: number) => {
    for (let k = 0; k < 3; k++) {
      pos.push((pos[i * 3 + k] + pos[j * 3 + k]) / 2);
      nor.push((nor[i * 3 + k] + nor[j * 3 + k]) / 2);
    }
    return pos.length / 3 - 1;
  };
  const add = (a: number, b: number, c: number, depth: number) => {
    if (depth === 0 || (pieceAt(a) === pieceAt(b) && pieceAt(b) === pieceAt(c))) {
      triangles.push(a, b, c);
      return;
    }
    const ab = midpoint(a, b);
    const bc = midpoint(b, c);
    const ca = midpoint(c, a);
    add(a, ab, ca, depth - 1);
    add(ab, b, bc, depth - 1);
    add(ca, bc, c, depth - 1);
    add(ab, bc, ca, depth - 1);
  };
  const index = geometry.getIndex();
  const count = index ? index.count : pos.length / 3;
  const at = (i: number) => (index ? index.getX(i) : i);
  for (let i = 0; i < count; i += 3) add(at(i), at(i + 1), at(i + 2), 3);
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(triangles);
  return out;
}

/** Split one indexed geometry into per-fragment geometries that share the vertex buffers */
function splitHumerus(geometry: THREE.BufferGeometry, cut: FractureCut): Record<FragmentId, THREE.BufferGeometry> {
  const classify = CLASSIFIERS[cut];
  const pos = geometry.getAttribute("position");
  const index = geometry.getIndex();
  const buckets: Record<FragmentId, number[]> = { head: [], headSplit: [], gt: [], lt: [], metaphysis: [], wedge: [], shaft: [] };
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const count = index ? index.count : pos.count;
  for (let i = 0; i < count; i += 3) {
    const [i0, i1, i2] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
    a.fromBufferAttribute(pos, i0);
    b.fromBufferAttribute(pos, i1);
    c.fromBufferAttribute(pos, i2);
    buckets[classify(a.add(b).add(c).divideScalar(3))].push(i0, i1, i2);
  }
  const out = {} as Record<FragmentId, THREE.BufferGeometry>;
  for (const f of FRAGMENTS) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", pos);
    g.setAttribute("normal", geometry.getAttribute("normal"));
    g.setIndex(buckets[f]);
    out[f] = g;
  }
  return out;
}

const splitCache = new WeakMap<THREE.BufferGeometry, Record<FractureCut, Record<FragmentId, THREE.BufferGeometry>>>();
function getFragments(geometry: THREE.BufferGeometry, cut: FractureCut) {
  let cuts = splitCache.get(geometry);
  if (!cuts) {
    // Build every cut on first load. The refined cuts are copies, and a dislocation later dents the original bone.
    cuts = {
      standard: splitHumerus(geometry, "standard"),
      vertical: splitHumerus(refineAlongCut(geometry, "vertical"), "vertical"),
      wedge: splitHumerus(refineAlongCut(geometry, "wedge"), "wedge"),
    };
    splitCache.set(geometry, cuts);
  }
  return cuts[cut];
}

/** The two head pieces move as one unless the fracture splits the head */
function motionFor(fracture: FractureType | null, f: FragmentId): FragmentMotion | undefined {
  return fracture?.motions[f] ?? (f === "headSplit" ? fracture?.motions.head : undefined);
}

interface Props {
  geometry: THREE.BufferGeometry;
  fracture: FractureType | null;
  /** 0 = anatomic, 1 = fully displaced */
  displacement: number;
  /** Material factory so the solid and X-ray rigs can reuse this component; `moving` tints displaced fragments */
  renderMaterial: (moving: boolean) => ReactNode;
  reducedMotion: boolean;
}

const scratch = new THREE.Vector3();

/** Pose one fragment group at blend k (0 = anatomic, 1 = fully displaced): p' = R(p − pivot) + pivot + offset·k */
function poseFragment(g: THREE.Group, m: FragmentMotion | undefined, k: number, euler: THREE.Euler): void {
  if (!m) {
    g.position.set(0, 0, 0);
    g.rotation.set(0, 0, 0);
    return;
  }
  const [px, py, pz] = m.pivot;
  const [ox, oy, oz] = m.offset;
  const [rx, ry, rz] = m.rotationDeg;
  euler.set(THREE.MathUtils.degToRad(rx) * k, THREE.MathUtils.degToRad(ry) * k, THREE.MathUtils.degToRad(rz) * k);
  g.rotation.copy(euler);
  scratch.set(-px, -py, -pz).applyEuler(euler);
  g.position.set(scratch.x + px + ox * k, scratch.y + py + oy * k, scratch.z + pz + oz * k);
}

/** Humerus rendered as fragments that animate between anatomic (t = 0) and displaced (t = 1) positions */
export function FracturedHumerus({ geometry, fracture, displacement, renderMaterial, reducedMotion }: Props) {
  const cut = fracture?.cut ?? "standard";
  const parts = useMemo(() => getFragments(geometry, cut), [geometry, cut]);
  const t = useRef(0);
  const groups = useRef<Partial<Record<FragmentId, THREE.Group | null>>>({});
  const euler = useMemo(() => new THREE.Euler(), []);

  // A new fracture type always starts from the intact bone, then animates out.
  useEffect(() => {
    t.current = 0;
  }, [fracture]);

  useFrame((_, dt) => {
    const target = fracture ? displacement : 0;
    t.current = reducedMotion ? target : THREE.MathUtils.damp(t.current, target, 3, dt);
    // damping already eases; blend maps 1:1 to the displacement slider
    for (const f of FRAGMENTS) {
      const g = groups.current[f];
      if (g) poseFragment(g, motionFor(fracture, f), t.current, euler);
    }
  });

  return (
    <>
      {FRAGMENTS.map((f) => (
        <group
          key={f}
          ref={(g) => {
            groups.current[f] = g;
          }}
        >
          <mesh geometry={parts[f]}>{renderMaterial(!!motionFor(fracture, f))}</mesh>
        </group>
      ))}
    </>
  );
}
