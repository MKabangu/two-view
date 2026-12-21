import * as THREE from "three";
import { toast } from "sonner";

/** What a canvas exposes so it can be re-rendered off-cycle at a higher resolution */
export interface SnapshotTarget {
  gl: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
}

export interface SnapshotOptions {
  /** Output long edge in px (clamped to the GPU's max texture size) */
  longEdge?: number;
  /** Mirror horizontally (PA projections displayed as if facing the patient) */
  mirror?: boolean;
  /** CSS filter applied when compositing, matching what the user sees */
  filter?: string;
  /** Draw extra annotations (markers, labels) on top of the render */
  decorate?: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
}

const DEFAULT_LONG_EDGE = 3000;

/**
 * Re-renders the scene at high resolution and composites it into a PNG.
 * The WebGL buffer is read in the same task as the render, so `preserveDrawingBuffer` is not needed.
 */
export function renderSnapshot(target: SnapshotTarget, opts: SnapshotOptions = {}): Promise<Blob> {
  const { gl, scene, camera } = target;
  const prevRatio = gl.getPixelRatio();
  const size = gl.getSize(new THREE.Vector2());
  const maxEdge = Math.min(opts.longEdge ?? DEFAULT_LONG_EDGE, gl.capabilities.maxTextureSize);
  const ratio = maxEdge / Math.max(size.x, size.y);

  const out = document.createElement("canvas");
  try {
    gl.setPixelRatio(ratio);
    gl.setSize(size.x, size.y, false);
    gl.render(scene, camera);

    const src = gl.domElement;
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext("2d");
    if (!ctx) throw new Error("2D canvas unavailable");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.save();
    if (opts.filter) ctx.filter = opts.filter;
    if (opts.mirror) {
      ctx.translate(out.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(src, 0, 0);
    ctx.restore();
    opts.decorate?.(ctx, out.width, out.height);
  } finally {
    // Restore the live view; R3F redraws on its next frame
    gl.setPixelRatio(prevRatio);
    gl.setSize(size.x, size.y, false);
    gl.render(scene, camera);
  }

  return new Promise((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encoding failed"))), "image/png"),
  );
}

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Copies a PNG to the clipboard. The blob promise is handed to ClipboardItem directly so Safari keeps the user gesture.
 * Falls back to downloading the file when the clipboard rejects images (e.g. Firefox, insecure contexts).
 */
export async function copyPngToClipboard(make: () => Promise<Blob>, filename: string): Promise<void> {
  const blob = make();
  try {
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) throw new Error("unsupported");
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    toast.success("PNG copied to clipboard", { description: filename });
  } catch {
    try {
      download(await blob, filename);
      toast("Clipboard unavailable — PNG downloaded instead", { description: filename });
    } catch {
      toast.error("Could not create the image");
    }
  }
}
