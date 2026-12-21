import { useEffect, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { LesionId } from "@/config/fractures";

/** Humeral-head impaction directions (humerus frame): glenoid rim strikes the head during dislocation */
export const DENT_DIRS: Partial<Record<LesionId, THREE.Vector3>> = {
  // Anterior dislocation → posterolateral-superior head
  "hill-sachs": new THREE.Vector3(-0.55, 0.45, -0.7).normalize(),
  // Posterior dislocation → anteromedial head (McLaughlin / reverse Hill-Sachs)
  "reverse-hill-sachs": new THREE.Vector3(0.35, 0.1, 0.93).normalize(),
};
export type DentId = "hill-sachs" | "reverse-hill-sachs";

const SPREAD_RAD = THREE.MathUtils.degToRad(36);
/** Max indentation at the defect centre (1 unit = 100 mm → 8 mm, exaggerated for teaching) */
const DEPTH = 0.08;
const HEAD_RADIUS_LIMIT = 0.3;

/** Anterior-inferior glenoid rim (body frame) and where the Bankart fragment is pulled (anterior, inferior, medial) */
export const BANKART_CENTER = new THREE.Vector3(0.2, -0.14, -0.02);
const BANKART_RADIUS = 0.05;
export const BANKART_OFFSET = new THREE.Vector3(0.03, -0.07, 0.08);

/**
 * Lesion strength 0..1 that "ratchets": it grows with the dislocation and persists after reduction.
 * Resets when the lesion id changes (new injury or lesion switched off).
 */
export function useLesionAmount(id: string | null, displacement: number): MutableRefObject<number> {
  const peak = useRef(0);
  const amount = useRef(0);
  const last = useRef<string | null>(id);
  useFrame((_, dt) => {
    if (last.current !== id) {
      last.current = id;
      peak.current = 0;
      amount.current = 0;
    }
    if (id) peak.current = Math.max(peak.current, displacement);
    const target = id ? Math.min(1, peak.current * 1.4) : 0;
    amount.current = THREE.MathUtils.damp(amount.current, target, 3, dt);
    if (Math.abs(amount.current - target) < 0.002) amount.current = target;
  });
  return amount;
}

const originals = new WeakMap<THREE.BufferGeometry, Float32Array>();

function applyDent(geometry: THREE.BufferGeometry, dir: THREE.Vector3 | null, amount: number) {
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  let base = originals.get(geometry);
  if (!base) {
    base = new Float32Array(pos.array as Float32Array);
    originals.set(geometry, base);
  }
  const arr = pos.array as Float32Array;
  const v = new THREE.Vector3();
  const u = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]);
    const r = v.length();
    let scale = 1;
    if (dir && amount > 0 && r > 0 && r < HEAD_RADIUS_LIMIT) {
      const angle = u.copy(v).divideScalar(r).angleTo(dir);
      if (angle < SPREAD_RAD) {
        const falloff = 0.5 * (1 + Math.cos((Math.PI * angle) / SPREAD_RAD)); // smooth cup-shaped trough
        scale = Math.max(0.2, (r - DEPTH * amount * falloff) / r);
      }
    }
    arr[i * 3] = v.x * scale;
    arr[i * 3 + 1] = v.y * scale;
    arr[i * 3 + 2] = v.z * scale;
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** Writes the active dent into the shared humerus buffer, so the solid and X-ray canvases both show it */
export function useHumeralDent(
  geometry: THREE.BufferGeometry,
  dentId: DentId | null,
  amount: MutableRefObject<number>,
  enabled: boolean,
) {
  const applied = useRef({ id: null as DentId | null, value: 0 });
  useEffect(() => () => applyDent(geometry, null, 0), [geometry]); // restore on unmount
  useFrame(() => {
    if (!enabled) return;
    const a = applied.current;
    const value = dentId ? amount.current : 0;
    if (a.id === dentId && Math.abs(a.value - value) < 0.004 && !(value === 0 && a.value !== 0)) return;
    applyDent(geometry, dentId ? (DENT_DIRS[dentId] ?? null) : null, value);
    applied.current = { id: dentId, value };
  });
}

const bankartCache = new WeakMap<THREE.BufferGeometry, { rest: THREE.BufferGeometry; rim: THREE.BufferGeometry }>();

/** Split the scapula into the main bone and the anterior-inferior glenoid rim fragment (shared buffers) */
export function splitBankart(geometry: THREE.BufferGeometry) {
  const cached = bankartCache.get(geometry);
  if (cached) return cached;
  const pos = geometry.getAttribute("position");
  const index = geometry.getIndex();
  const rest: number[] = [];
  const rim: number[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const count = index ? index.count : pos.count;
  for (let i = 0; i < count; i += 3) {
    const [i0, i1, i2] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
    a.fromBufferAttribute(pos, i0);
    b.fromBufferAttribute(pos, i1);
    c.fromBufferAttribute(pos, i2);
    const centroid = a.add(b).add(c).divideScalar(3);
    (centroid.distanceTo(BANKART_CENTER) < BANKART_RADIUS ? rim : rest).push(i0, i1, i2);
  }
  const make = (idx: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", pos);
    g.setAttribute("normal", geometry.getAttribute("normal"));
    g.setIndex(idx);
    return g;
  };
  const out = { rest: make(rest), rim: make(rim) };
  bankartCache.set(geometry, out);
  return out;
}
