import { useState } from "react";
import * as THREE from "three";

/** Shared animation helpers for both 3D canvases (kept out of component files for Fast Refresh) */
export const deg = THREE.MathUtils.degToRad;

/** True when the user has asked their device for less motion. Everything then jumps straight to its goal. */
export const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Easing speed. Higher is faster. */
const LAMBDA = 4;

/** Fraction of the remaining distance to cover this frame, for lerp and slerp */
export const ease = (dt: number): number => (REDUCED ? 1 : 1 - Math.exp(-LAMBDA * dt));

/** Move a number smoothly toward its target */
export const damp = (current: number, target: number, dt: number, lambda = LAMBDA): number =>
  REDUCED ? target : THREE.MathUtils.damp(current, target, lambda, dt);

/**
 * Draw every frame while something is moving, then only when needed. Saves battery and keeps laptops cool.
 * `change` must be a new object each time something that can start an animation changes (use useMemo).
 */
export function useDrawWhileMoving(change: object) {
  const [settled, setSettled] = useState<object | null>(null);
  return {
    frameloop: settled === change ? ("demand" as const) : ("always" as const),
    onStill: () => setSettled(change),
  };
}
