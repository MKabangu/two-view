import { Suspense, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import type { SnapshotTarget } from "@/lib/snapshot";
import { ShoulderRig } from "@/components/three/ShoulderRig";
import { StillWatcher } from "@/components/three/StillWatcher";
import { ease, useDrawWhileMoving } from "@/components/three/motion";
import type { Injury, LesionId } from "@/config/fractures";
import { LANDMARK_ANCHORS, beamDirection, imageUp, type Landmark, type ShoulderView } from "@/config/shoulder";

/** Source-to-image distance (1 unit = 100 mm → 100 cm SID) */
const SID = 10;
const FOV = 15;
const ANCHOR_IDS = Object.keys(LANDMARK_ANCHORS);

type RefMap<T> = MutableRefObject<Record<string, T | null>>;

/** Where the X-ray points for a view: the spot it aims at, the way back to the tube, and which way is up */
function aimFor(view: ShoulderView) {
  return {
    target: new THREE.Vector3(...view.crTarget),
    dir: new THREE.Vector3(...beamDirection(view)).normalize(),
    up: new THREE.Vector3(...imageUp(view)).normalize(),
  };
}

/** Point-source camera at the X-ray focal spot, aimed along the central ray at the CR target. */
function SourceCamera({ view }: { view: ShoulderView }) {
  const camera = useThree((s) => s.camera);
  const goal = useMemo(() => aimFor(view), [view]);
  const [cur] = useState(() => aimFor(view)); // starts on target, then glides after the goal

  useFrame(({ size }, dt) => {
    const t = ease(dt);
    cur.target.lerp(goal.target, t);
    cur.dir.lerp(goal.dir, t).normalize();
    cur.up.lerp(goal.up, t).normalize();
    camera.position.copy(cur.target).addScaledVector(cur.dir, SID);
    camera.up.copy(cur.up);
    camera.lookAt(cur.target);
    // In a tall, narrow frame, zoom out so the sides of the shoulder are not cropped
    const zoom = Math.min(1, size.width / size.height);
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

/** Projects each 3D anchor to the image plane and moves its DOM pin (no React re-render per frame). */
function PinProjector({ anchors, pins, mirror }: { anchors: RefMap<THREE.Object3D>; pins: RefMap<HTMLElement>; mirror: boolean }) {
  const camera = useThree((s) => s.camera);
  const v = useRef(new THREE.Vector3());
  useFrame(() => {
    for (const id of ANCHOR_IDS) {
      const obj = anchors.current[id];
      const el = pins.current[id];
      if (!obj || !el) continue;
      obj.getWorldPosition(v.current).project(camera);
      const x = (v.current.x + 1) / 2;
      el.style.left = `${(mirror ? 1 - x : x) * 100}%`;
      el.style.top = `${((1 - v.current.y) / 2) * 100}%`;
    }
  });
  return null;
}

interface Props {
  view: ShoulderView;
  landmarks: Landmark[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  injury: Injury | null;
  /** 0 = anatomic, 1 = fully displaced */
  displacement: number;
  /** Not drawn here, but the 3D stage dents the shared bone when these change, so the X-ray must redraw */
  lesions: LesionId[];
  /** Receives the renderer/scene/camera so the parent can export a high-res PNG */
  snapshotRef: MutableRefObject<SnapshotTarget | null>;
}

export default function SimulatedRadiograph({ view, landmarks, selectedId, onSelect, injury, displacement, lesions, snapshotRef }: Props) {
  const anchors = useRef<Record<string, THREE.Object3D | null>>({});
  const pins = useRef<Record<string, HTMLElement | null>>({});
  const change = useMemo(
    () => ({ view, injury, displacement, lesions, landmarks }),
    [view, injury, displacement, lesions, landmarks],
  );
  const { frameloop, onStill } = useDrawWhileMoving(change);
  const pinned = useMemo(() => landmarks.filter((l) => l.id in LANDMARK_ANCHORS), [landmarks]);

  const anchorGroups = (attach: "body" | "humerus") =>
    ANCHOR_IDS.filter((id) => LANDMARK_ANCHORS[id].attach === attach).map((id) => (
      <group
        key={id}
        position={LANDMARK_ANCHORS[id].position}
        ref={(o) => {
          anchors.current[id] = o;
        }}
      />
    ));

  return (
    <div data-testid={`simulated-radiograph-${view.id}`} className="absolute inset-0" onClick={() => onSelect(null)}>
      <div className="absolute inset-0 transition-transform duration-300" style={{ transform: view.imageMirror ? "scaleX(-1)" : undefined }}>
        <Canvas
          frameloop={frameloop}
          camera={{ fov: FOV, near: 1, far: 30, position: [0, 0, SID] }}
          dpr={[1, 1.5]}
          onCreated={({ gl, scene, camera }) => {
            snapshotRef.current = { gl, scene, camera };
          }}
        >
          <color attach="background" args={["#020406"]} />
          <SourceCamera view={view} />
          <Suspense fallback={null}>
            <ShoulderRig view={view} variant="xray" injury={injury} displacement={displacement} humerusChildren={anchorGroups("humerus")}>
              {anchorGroups("body")}
            </ShoulderRig>
            <StillWatcher change={change} onStill={onStill} />
          </Suspense>
          <PinProjector anchors={anchors} pins={pins} mirror={!!view.imageMirror} />
        </Canvas>
      </div>

      <div className="pointer-events-none absolute inset-0">
        {pinned.map((l) => {
          const active = l.id === selectedId;
          return (
            <button
              key={l.id}
              type="button"
              data-testid={`landmark-pin-${l.id}`}
              aria-label={l.name}
              ref={(el) => {
                pins.current[l.id] = el;
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(active ? null : l.id);
              }}
              className="group pointer-events-auto absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center"
              style={{ left: "-100px", top: "-100px" }}
            >
              <span className={cn("absolute inset-0 animate-ping rounded-full border", active ? "border-amber-400" : "border-sky-400")} />
              <span
                className={cn(
                  "relative size-3.5 rounded-full border-2 border-slate-50 transition-transform duration-150 group-hover:scale-125",
                  active ? "bg-amber-500" : "bg-sky-600",
                )}
              />
              {active && (
                <span className="absolute left-6 top-[-14px] whitespace-nowrap font-heading text-xs font-bold text-amber-300 drop-shadow">
                  {l.name}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
