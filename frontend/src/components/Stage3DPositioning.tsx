import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Edges, Grid, Line, OrbitControls } from "@react-three/drei";
import { ShoulderRig } from "@/components/three/ShoulderRig";
import { StillWatcher } from "@/components/three/StillWatcher";
import { damp, deg, ease, useDrawWhileMoving } from "@/components/three/motion";
import * as THREE from "three";
import { ClipboardCopy, Crosshair, RotateCcw } from "lucide-react";
import { copyPngToClipboard, renderSnapshot, type SnapshotTarget } from "@/lib/snapshot";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Injury, LesionId } from "@/config/fractures";
import { beamDirection, crLabel, detectorNormal, imageUp, torsoLabel, type ShoulderView, type Vec3 } from "@/config/shoulder";

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const DETECTOR_DISTANCE = 1.1;

/** Damp a group's position + orientation toward a target point and a +z → direction rotation */
function useAimedGroup(target: () => THREE.Vector3, direction: () => THREE.Vector3) {
  const ref = useRef<THREE.Group>(null!);
  const q = useMemo(() => new THREE.Quaternion(), []);
  useFrame((_, dt) => {
    const g = ref.current;
    const t = target();
    g.position.set(damp(g.position.x, t.x, dt), damp(g.position.y, t.y, dt), damp(g.position.z, t.z, dt));
    q.setFromUnitVectors(Z_AXIS, direction());
    g.quaternion.slerp(q, ease(dt));
  });
  return ref;
}

// Static geometry/transform props, hoisted so re-renders pass the same references
const TUBE_POS: Vec3 = [0, 0, 5.5];
const TUBE_ARGS: Vec3 = [1, 0.65, 0.7];
const COLLIMATOR_POS: Vec3 = [0, 0, -0.5];
const COLLIMATOR_ARGS: Vec3 = [0.55, 0.55, 0.3];
const CONE_POS: Vec3 = [0, 0, 2];
const CONE_ROT: Vec3 = [Math.PI / 2, 0, 0];
const CONE_ARGS: [number, number, number, number, boolean] = [0.85, 6.2, 4, 1, true];
const CENTRAL_RAY: [Vec3, Vec3] = [[0, 0, 5.1], [0, 0, -1.1]];
const TARGET_ARGS: Vec3 = [0.045, 12, 12];
const BEAM_LIGHT_POS: Vec3 = [0, 0, 2];
const DETECTOR_ARGS: Vec3 = [2.8, 3.4, 0.1];
const KEY_LIGHT_POS: Vec3 = [2, 4, 6];
const GRID_POS: Vec3 = [0, -5.4, 0];
const GRID_ARGS: [number, number] = [20, 20];
const BG_ARGS: [string] = ["#070B0E"];
const DPR: [number, number] = [1, 1.5];
/**
 * The viewer's fixed standpoint, shared by every X-ray view. Changing views moves the
 * patient, tube and detector, never this camera. Only the user (drag, scroll) moves it.
 */
const VIEWER_TARGET: Vec3 = [-0.1, -0.3, 1.6];
const VIEWER_DIRECTION = new THREE.Vector3(0.68, 0.16, 0.72).normalize();
const VIEWER_DISTANCE = 11.8;
const VIEWER_CAMERA = { fov: 42 };

function XrayBeam({ view }: { view: ShoulderView }) {
  const target = useMemo(() => new THREE.Vector3(...view.crTarget), [view]);
  const dir = useMemo(() => new THREE.Vector3(...beamDirection(view)).normalize(), [view]);
  const beam = useAimedGroup(() => target, () => dir);

  return (
    <group ref={beam}>
      {/* Tube head + collimator */}
      <group position={TUBE_POS}>
        <mesh>
          <boxGeometry args={TUBE_ARGS} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
          <Edges color="#22D3EE" />
        </mesh>
        <mesh position={COLLIMATOR_POS}>
          <boxGeometry args={COLLIMATOR_ARGS} />
          <meshStandardMaterial color="#1E293B" emissive="#06B6D4" emissiveIntensity={0.25} />
        </mesh>
      </group>
      {/* Semi-transparent collimated beam cone (apex at tube, base at detector) */}
      <mesh position={CONE_POS} rotation={CONE_ROT}>
        <coneGeometry args={CONE_ARGS} />
        <meshBasicMaterial color="#06B6D4" transparent opacity={0.14} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={CONE_POS} rotation={CONE_ROT}>
        <coneGeometry args={CONE_ARGS} />
        <meshBasicMaterial color="#22D3EE" wireframe transparent opacity={0.35} />
      </mesh>
      {/* Central ray */}
      <Line points={CENTRAL_RAY} color="#38BDF8" lineWidth={2} dashed dashSize={0.15} gapSize={0.08} />
      <mesh>
        <sphereGeometry args={TARGET_ARGS} />
        <meshBasicMaterial color="#38BDF8" />
      </mesh>
      <pointLight color="#06B6D4" intensity={0.6} position={BEAM_LIGHT_POS} />
    </group>
  );
}

/** Image receptor behind the CR target, facing the tube along its own normal (vertical for Zanca, perpendicular for most) */
function Detector({ view }: { view: ShoulderView }) {
  const normal = useMemo(() => new THREE.Vector3(...detectorNormal(view)).normalize(), [view]);
  const pos = useMemo(
    () => new THREE.Vector3(...view.crTarget).addScaledVector(normal, -DETECTOR_DISTANCE),
    [view, normal],
  );
  const ref = useAimedGroup(() => pos, () => normal);
  return (
    <group ref={ref}>
      <mesh>
        <boxGeometry args={DETECTOR_ARGS} />
        <meshStandardMaterial color="#1E293B" roughness={0.9} />
        <Edges color="#06B6D4" />
      </mesh>
    </group>
  );
}

/** How the whole setup is turned in the room. Order YXZ: lie down first, then swing around the vertical. */
const ROOM_ROTATION = {
  upright: new THREE.Quaternion(),
  // On the back, head away from the viewer, turned a little so the tube stays in frame
  supine: new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(-90), deg(25), 0, "YXZ")),
  // Face down, turned so the right shoulder faces the viewer
  prone: new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(90), deg(125), 0, "YXZ")),
};
const roomRotation = (view: ShoulderView): THREE.Quaternion => ROOM_ROTATION[view.recumbent ?? "upright"];

/** The table sits lower than a standing shoulder, which also keeps the tube clear of the readouts */
const TABLE_DROP = -1.3;
const roomHeight = (view: ShoulderView): number => (view.recumbent ? TABLE_DROP : 0);

const TABLE_ARGS: Vec3 = [3.4, 7.2, 0.12];
/** Table top in the patient's own frame: behind the back when supine, in front of the chest when prone */
const TABLE_POS: Record<"supine" | "prone", Vec3> = { supine: [1.63, -1.1, -0.68], prone: [1.63, -1.1, 0.92] };

function ExamTable({ position }: { position: Vec3 }) {
  return (
    <mesh position={position}>
      <boxGeometry args={TABLE_ARGS} />
      <meshStandardMaterial color="#334155" transparent opacity={0.35} depthWrite={false} />
      <Edges color="#475569" />
    </mesh>
  );
}

/**
 * Turns the patient, tube and detector together, so lying the patient down never changes
 * the angles between them. The simulated X-ray does not use this.
 */
function Room({ view, children }: { view: ShoulderView; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    const room = ref.current;
    room.quaternion.slerp(roomRotation(view), ease(dt));
    room.position.y = damp(room.position.y, roomHeight(view), dt);
  });
  return (
    <group ref={ref}>
      {children}
      {view.recumbent && <ExamTable position={TABLE_POS[view.recumbent]} />}
    </group>
  );
}

interface ControlsLike {
  target: THREE.Vector3;
  update: () => void;
}

/** Distance from the CR target to the beam's-eye camera (just in front of the collimator) */
const BEV_DISTANCE = 4.6;

interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/** The fixed standpoint. Steps back on narrow screens so the X-ray tube still fits. */
function viewerPose(aspect: number): CameraPose {
  const target = new THREE.Vector3(...VIEWER_TARGET);
  const distance = VIEWER_DISTANCE / Math.min(1, aspect);
  return { target, position: target.clone().addScaledVector(VIEWER_DIRECTION, distance) };
}

/** Looking along the central ray from the tube (only used while Beam's-Eye is on) */
function beamsEyePose(view: ShoulderView): CameraPose {
  const room = roomRotation(view);
  const target = new THREE.Vector3(...view.crTarget).applyQuaternion(room);
  target.y += roomHeight(view);
  const direction = new THREE.Vector3(...beamDirection(view)).normalize().applyQuaternion(room);
  return { target, position: target.clone().addScaledVector(direction, BEV_DISTANCE) };
}

/** How far to tilt the Beam's-Eye camera so its "up" matches the simulated X-ray (180° for West Point, else 0) */
function beamsEyeRoll(view: ShoulderView): number {
  const room = roomRotation(view);
  const direction = new THREE.Vector3(...beamDirection(view)).normalize().applyQuaternion(room);
  const imageTop = new THREE.Vector3(...imageUp(view)).applyQuaternion(room);
  // The camera's own right and up when it is held level
  const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
  const up = direction.clone().cross(right);
  return Math.atan2(-imageTop.dot(right), imageTop.dot(up));
}

/** Moves the camera only for Beam's-Eye and Reset. Changing the X-ray view leaves it alone. */
function CameraRig({
  view,
  resetToken,
  beamsEye,
  goal,
}: {
  view: ShoulderView;
  resetToken: number;
  beamsEye: boolean;
  /** Where the camera is gliding to, or null when it is at rest */
  goal: MutableRefObject<CameraPose | null>;
}) {
  const get = useThree((s) => s.get);
  const beforeBeamsEye = useRef<CameraPose | null>(null);
  const roll = useRef(0);
  const rollGoal = useMemo(() => (beamsEye ? beamsEyeRoll(view) : 0), [beamsEye, view]);

  // Entering Beam's-Eye remembers the user's own standpoint; leaving it goes back there
  useEffect(() => {
    if (beamsEye) {
      const { camera, controls } = get();
      const target = (controls as unknown as ControlsLike | null)?.target ?? new THREE.Vector3(...VIEWER_TARGET);
      beforeBeamsEye.current ??= { position: camera.position.clone(), target: target.clone() };
    } else if (beforeBeamsEye.current) {
      goal.current = beforeBeamsEye.current;
      beforeBeamsEye.current = null;
    }
  }, [beamsEye, get, goal]);

  // While Beam's-Eye is on, the camera rides with the tube
  useEffect(() => {
    if (beamsEye) goal.current = beamsEyePose(view);
  }, [beamsEye, view, goal]);

  // First load jumps straight to the fixed standpoint; the Reset button glides back to it
  useEffect(() => {
    const { camera, size } = get();
    const pose = viewerPose(size.width / size.height);
    if (resetToken === 0) {
      camera.position.copy(pose.position);
      camera.lookAt(pose.target);
    } else {
      goal.current = pose;
    }
  }, [resetToken, get, goal]);

  useFrame(({ camera, controls: c }, dt) => {
    const g = goal.current;
    if (g) {
      const controls = c as unknown as ControlsLike | null;
      const t = ease(dt);
      camera.position.lerp(g.position, t);
      controls?.target.lerp(g.target, t);
      controls?.update();
      if (camera.position.distanceTo(g.position) < 0.01) goal.current = null;
    }
    // The orbit controls level the camera every frame, so the tilt is added back after them
    roll.current = damp(roll.current, rollGoal, dt);
    if (Math.abs(roll.current) > 0.001) camera.rotateZ(roll.current);
  });
  return null;
}

interface SceneProps {
  snapshotRef: MutableRefObject<SnapshotTarget | null>;
  view: ShoulderView;
  injury: Injury | null;
  displacement: number;
  lesions: LesionId[];
  beamsEye: boolean;
  resetToken: number;
}

function StageScene({ view, injury, displacement, lesions, beamsEye, resetToken, snapshotRef }: SceneProps) {
  const cameraGoal = useRef<CameraPose | null>(null);
  const change = useMemo(
    () => ({ view, injury, displacement, lesions, beamsEye, resetToken }),
    [view, injury, displacement, lesions, beamsEye, resetToken],
  );
  const { frameloop, onStill } = useDrawWhileMoving(change);
  return (
    <div className="absolute inset-0" data-testid="stage-3d-canvas">
      <Canvas
        frameloop={frameloop}
        camera={VIEWER_CAMERA}
        dpr={DPR}
        onCreated={({ gl, scene, camera: cam }) => {
          snapshotRef.current = { gl, scene, camera: cam };
        }}
      >
        <color attach="background" args={BG_ARGS} />
        <ambientLight intensity={0.8} color="#B0C4DE" />
        <directionalLight intensity={1.5} position={KEY_LIGHT_POS} />
        <Room view={view}>
          <Suspense fallback={null}>
            <ShoulderRig view={view} injury={injury} displacement={displacement} lesions={lesions} />
            <StillWatcher change={change} onStill={onStill} />
          </Suspense>
          <XrayBeam view={view} />
          <Detector view={view} />
        </Room>
        <Grid position={GRID_POS} args={GRID_ARGS} cellColor="#0F172A" sectionColor="#164E63" fadeDistance={22} infiniteGrid />
        <OrbitControls
          makeDefault
          target={VIEWER_TARGET}
          enablePan={false}
          enableRotate={!beamsEye}
          enableZoom={!beamsEye}
          minDistance={4}
          maxDistance={30}
          onStart={() => {
            cameraGoal.current = null;
          }}
        />
        <CameraRig view={view} resetToken={resetToken} beamsEye={beamsEye} goal={cameraGoal} />
      </Canvas>
    </div>
  );
}

function Readout({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">{label}</span>
      <span data-testid={testId} className="font-mono text-base font-semibold tabular-nums text-[#38BDF8] sm:text-lg">
        {value}
      </span>
    </div>
  );
}

function armRotationLabel(degrees: number): string {
  if (degrees === 0) return "Neutral";
  return `${Math.abs(degrees)}° ${degrees > 0 ? "ext" : "int"}`;
}

/** Glassy look for the buttons that float over the 3D scene */
const STAGE_BUTTON = "border-slate-700 bg-slate-950/80 backdrop-blur-md transition-transform hover:bg-[#1E293B] active:scale-[0.98]";

function StageHud({
  view,
  beamsEye,
  onBeamsEyeToggle,
  onReset,
  onCopy,
}: {
  view: ShoulderView;
  beamsEye: boolean;
  onBeamsEyeToggle: () => void;
  onReset: () => void;
  onCopy: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-3 p-4">
      <div
        data-testid="stage-3d-hud"
        className="pointer-events-auto grid max-w-full shrink-0 grid-cols-[auto_auto] gap-x-4 gap-y-2 rounded-(--radius-panel) border border-slate-700/50 bg-slate-950/80 px-3 py-3 sm:gap-x-6 sm:px-4 shadow-lg backdrop-blur-md"
      >
        <Readout label="Torso rotation" value={torsoLabel(view)} testId="torso-rot-display" />
        <Readout label="CR tilt" value={view.centralRay.tiltDeg === 0 ? "0°" : crLabel(view)} testId="cr-tilt-display" />
        <Readout label="Abduction" value={`${view.humerusAbductionDeg}°`} testId="humerus-abduction-display" />
        <Readout label="Arm rotation" value={armRotationLabel(view.humerusRotationDeg)} testId="humerus-rotation-display" />
      </div>
      <div className="pointer-events-auto flex flex-wrap items-start gap-2">
        <Button
          data-testid="beams-eye-btn"
          variant="outline"
          size="sm"
          aria-pressed={beamsEye}
          onClick={onBeamsEyeToggle}
          className={cn(
            "border-slate-700 bg-slate-950/80 backdrop-blur-md transition-[transform,color,border-color] hover:bg-[#1E293B] active:scale-[0.98]",
            beamsEye && "border-cyan-500/70 text-[#38BDF8] shadow-[0_0_18px_-6px_rgba(6,182,212,0.8)]",
          )}
        >
          <Crosshair className="size-3.5" /> Beam&apos;s-Eye
        </Button>
        <Button
          data-testid="reset-view-btn"
          variant="outline"
          size="sm"
          onClick={onReset}
          className={STAGE_BUTTON}
        >
          <RotateCcw className="size-3.5" /> Reset View
        </Button>
        <Button
          data-testid="copy-3d-png-btn"
          variant="outline"
          size="sm"
          onClick={onCopy}
          className={STAGE_BUTTON}
        >
          <ClipboardCopy className="size-3.5" /> Copy PNG
        </Button>
      </div>
    </div>
  );
}

function BeamsEyeOverlay({ view }: { view: ShoulderView }) {
  return (
    <div data-testid="beams-eye-overlay" className="pointer-events-none absolute inset-0 grid place-items-center">
      <div className="relative size-40 rounded-full border border-cyan-400/40">
        <span className="absolute left-1/2 top-[-12px] h-[calc(100%+24px)] w-px -translate-x-1/2 bg-cyan-400/40" />
        <span className="absolute top-1/2 left-[-12px] h-px w-[calc(100%+24px)] -translate-y-1/2 bg-cyan-400/40" />
      </div>
      <p
        data-testid="beams-eye-caption"
        className="absolute bottom-12 rounded-(--radius-panel) border border-slate-700/50 bg-slate-950/80 px-3 py-1.5 text-center font-mono text-[11px] uppercase tracking-wider text-slate-300 backdrop-blur-md"
      >
        Beam&apos;s-eye · CR {crLabel(view)} → {view.centralRay.entryPoint}
      </p>
    </div>
  );
}

const LEGEND: ReadonlyArray<{ label: string; swatch: string }> = [
  { label: "Bone", swatch: "rounded-full bg-[#E2E8F0]" },
  { label: "Greater tuberosity", swatch: "rounded-full bg-[#F59E0B]" },
  { label: "Beam / central ray", swatch: "rounded-full bg-[#06B6D4]" },
  { label: "Detector (IR)", swatch: "rounded-sm border border-cyan-500 bg-[#1E293B]" },
];

function StageLegend({ beamsEye }: { beamsEye: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-x-4 gap-y-1 p-4 font-mono text-[10px] uppercase tracking-wider text-slate-400">
      {LEGEND.map((l) => (
        <span key={l.label} className="flex items-center gap-1.5">
          <i className={cn("size-2", l.swatch)} />
          {l.label}
        </span>
      ))}
      <a
        href="https://lifesciencedb.jp/bp3d/"
        target="_blank"
        rel="noopener noreferrer"
        data-testid="bp3d-attribution"
        className="pointer-events-auto normal-case tracking-normal text-slate-500 underline-offset-2 hover:text-slate-300 hover:underline"
      >
        Bones: BodyParts3D © DBCLS, CC BY-SA 2.1 JP
      </a>
      <span className="ml-auto normal-case tracking-normal text-slate-500">
        {beamsEye ? "Orbit locked to beam axis" : "Drag to orbit · scroll to zoom"}
      </span>
    </div>
  );
}

interface StageProps {
  view: ShoulderView;
  injury: Injury | null;
  /** 0 = anatomic, 1 = fully displaced */
  displacement: number;
  lesions: LesionId[];
}

export default function Stage3DPositioning({ view, injury, displacement, lesions }: StageProps) {
  const [resetToken, setResetToken] = useState(0);
  const [beamsEye, setBeamsEye] = useState(false);
  const snapshot = useRef<SnapshotTarget | null>(null);
  const copy = () => {
    const target = snapshot.current;
    if (!target) return;
    void copyPngToClipboard(() => renderSnapshot(target), `shoulder-${view.id}${injury ? `-${injury.id}` : ""}-3d.png`);
  };

  return (
    <section
      data-testid="stage-3d"
      className="relative h-[560px] overflow-hidden rounded-(--radius-card) border border-slate-800 bg-[#070B0E] lg:h-[620px]"
    >
      <StageScene
        view={view}
        injury={injury}
        displacement={displacement}
        lesions={lesions}
        beamsEye={beamsEye}
        resetToken={resetToken}
        snapshotRef={snapshot}
      />
      <StageHud
        view={view}
        beamsEye={beamsEye}
        onBeamsEyeToggle={() => setBeamsEye((b) => !b)}
        onReset={() => {
          setBeamsEye(false);
          setResetToken((t) => t + 1);
        }}
        onCopy={copy}
      />
      {beamsEye && <BeamsEyeOverlay view={view} />}
      <StageLegend beamsEye={beamsEye} />
    </section>
  );
}
