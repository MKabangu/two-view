import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

/** Seconds of drawing after the last change. Every animation has finished well before this. */
const SETTLE_SECONDS = 5;

/** Goes inside a canvas. Calls `onStill` once the animations started by the latest change have finished. */
export function StillWatcher({ change, onStill }: { change: object; onStill: () => void }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const seen = useRef({ change, seconds: 0, done: false });

  useFrame((_, dt) => {
    if (seen.current.change !== change) seen.current = { change, seconds: 0, done: false };
    const s = seen.current;
    if (s.done) return;
    s.seconds += Math.min(dt, 0.1); // a hidden browser tab must not count as drawing time
    if (s.seconds < SETTLE_SECONDS) return;
    s.done = true;
    onStill();
  });

  // Phones can drop a canvas in the background. Draw again when it comes back.
  useEffect(() => {
    const canvas = gl.domElement;
    const redraw = () => invalidate();
    canvas.addEventListener("webglcontextrestored", redraw);
    return () => canvas.removeEventListener("webglcontextrestored", redraw);
  }, [gl, invalidate]);
  return null;
}
