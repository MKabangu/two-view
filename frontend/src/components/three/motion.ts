import * as THREE from "three";

/** Shared animation helpers for both R3F canvases (kept out of component files for Fast Refresh) */
export const deg = THREE.MathUtils.degToRad;
export const REDUCED =
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const LAMBDA = 4;
export const damp = (cur: number, target: number, dt: number): number =>
  REDUCED ? target : THREE.MathUtils.damp(cur, target, LAMBDA, dt);
