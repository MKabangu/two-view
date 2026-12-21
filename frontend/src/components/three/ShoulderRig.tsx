import type { ReactNode } from "react";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { ShoulderView } from "@/config/shoulder";
import type { Injury, LesionId } from "@/config/fractures";
import { FracturedHumerus } from "@/components/three/FracturedHumerus";
import { REDUCED, damp, deg } from "@/components/three/motion";
import {
  BANKART_OFFSET,
  DENT_DIRS,
  splitBankart,
  useHumeralDent,
  useLesionAmount,
  type DentId,
} from "@/components/three/lesions";

/** Stable default so an omitted prop never creates a fresh array per render */
const NO_LESIONS: LesionId[] = [];

const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** Amber ring marking a humeral-head impaction (solid 3D view only) */
function DentMarker({ id }: { id: DentId }) {
  const dir = DENT_DIRS[id]!;
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(Z_AXIS, dir), [dir]);
  const position = useMemo(() => dir.clone().multiplyScalar(0.205), [dir]);
  return (
    <mesh position={position} quaternion={quat}>
      <torusGeometry args={DENT_RING_ARGS} />
      <meshBasicMaterial color="#F59E0B" transparent opacity={0.9} />
    </mesh>
  );
}

// BASE_URL is the "base" setting in vite.config.ts, so the model is found on GitHub Pages too.
const MODEL_URL = `${import.meta.env.BASE_URL}models/shoulder-bp3d.glb`;
/** Greater tuberosity in the humerus frame (from the BodyParts3D right humerus) — rotation cue */
const GREATER_TUBEROSITY: [number, number, number] = [-0.25, -0.02, 0.02];


type BoneNodes = Record<"humerus" | "scapula" | "clavicle" | "thorax", THREE.Mesh>;
export type RigVariant = "solid" | "xray";

const XRAY_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

// Additive "attenuation": every surface the ray crosses adds density, grazing (cortical) surfaces add more.
const XRAY_FRAGMENT = /* glsl */ `
  uniform float uBase;
  uniform float uEdge;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float d = uBase + uEdge * pow(1.0 - facing, 2.2);
    gl_FragColor = vec4(vec3(d), 1.0);
  }
`;

function XrayMaterial({ base, edge }: { base: number; edge: number }) {
  // Stable uniforms object: a fresh literal each render would be re-assigned to the material every time
  const uniforms = useMemo(() => ({ uBase: { value: base }, uEdge: { value: edge } }), [base, edge]);
  return (
    <shaderMaterial
      vertexShader={XRAY_VERTEX}
      fragmentShader={XRAY_FRAGMENT}
      uniforms={uniforms}
      blending={THREE.AdditiveBlending}
      transparent
      depthWrite={false}
      depthTest={false}
      side={THREE.DoubleSide}
    />
  );
}

function BoneMaterial({ variant, opacity = 1, fractured = false }: { variant: RigVariant; opacity?: number; fractured?: boolean }) {
  if (variant === "xray") return <XrayMaterial base={0.11 * opacity} edge={0.34 * opacity} />;
  return (
    <meshStandardMaterial
      color={fractured ? "#FDE68A" : "#E2E8F0"}
      roughness={0.45}
      metalness={0.05}
      emissive={fractured ? "#F59E0B" : "#0EA5E9"}
      emissiveIntensity={fractured ? 0.18 : 0.05}
      transparent={opacity < 1}
      opacity={opacity}
      depthWrite={opacity === 1}
    />
  );
}

function SoftTissueMaterial({ variant }: { variant: RigVariant }) {
  if (variant === "xray") return <XrayMaterial base={0.035} edge={0.05} />;
  return <meshStandardMaterial color="#64748B" transparent opacity={0.08} depthWrite={false} />;
}

// Static scene props, hoisted so every render passes the same references
const TORSO_POS: [number, number, number] = [1.63, -1.0, 0.12];
const TORSO_SCALE: [number, number, number] = [1.5, 1, 0.62];
const TORSO_ARGS: [number, number, number, number] = [1, 1.8, 8, 32];
const HEAD_POS: [number, number, number] = [1.63, 1.75, 0.15];
const HEAD_ARGS: [number, number, number] = [0.5, 32, 32];
const MARKER_ARGS: [number, number, number] = [0.045, 16, 16];
const DENT_RING_ARGS: [number, number, number, number] = [0.075, 0.008, 8, 40];

/** Translucent torso + head silhouette (head only in the solid view) */
function SoftTissue({ variant }: { variant: RigVariant }) {
  return (
    <>
      <mesh position={TORSO_POS} scale={TORSO_SCALE}>
        <capsuleGeometry args={TORSO_ARGS} />
        <SoftTissueMaterial variant={variant} />
      </mesh>
      {variant === "solid" && (
        <mesh position={HEAD_POS}>
          <sphereGeometry args={HEAD_ARGS} />
          <SoftTissueMaterial variant={variant} />
        </mesh>
      )}
    </>
  );
}

/** Amber rotation cue on the greater tuberosity (solid view only) */
function TuberosityMarker() {
  return (
    <mesh position={GREATER_TUBEROSITY}>
      <sphereGeometry args={MARKER_ARGS} />
      <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.4} />
    </mesh>
  );
}

interface RigProps {
  view: ShoulderView;
  variant?: RigVariant;
  /** Rendered in the fixed body frame (moves with torso rotation) */
  children?: ReactNode;
  /** Rendered in the humerus frame (moves with abduction / rotation) */
  humerusChildren?: ReactNode;
  injury?: Injury | null;
  /** 0 = anatomic, 1 = fully displaced */
  displacement?: number;
  /** Active associated lesions (dents are written to the shared buffer by the solid rig only) */
  lesions?: LesionId[];
}

/**
 * Right shoulder built from BodyParts3D meshes (scripts/build_bp3d_glb.py).
 * Humeral head center at origin; patient faces +z, patient's right = -x, 1 unit = 100 mm.
 */
export function ShoulderRig({ view, variant = "solid", children, humerusChildren, injury = null, displacement = 0, lesions = NO_LESIONS }: RigProps) {
  const patient = useRef<THREE.Group>(null!);
  const humerus = useRef<THREE.Group>(null!);
  const { nodes } = useGLTF(MODEL_URL) as unknown as { nodes: BoneNodes };
  const bankartPiece = useRef<THREE.Group>(null!);
  const scapula = useMemo(() => splitBankart(nodes.scapula.geometry), [nodes.scapula.geometry]);
  const dentId = (lesions.find((l) => l === "hill-sachs" || l === "reverse-hill-sachs") ?? null) as DentId | null;
  const bankartOn = lesions.includes("bankart");
  const dentAmount = useLesionAmount(dentId, displacement);
  const bankartAmount = useLesionAmount(bankartOn ? "bankart" : null, displacement);
  useHumeralDent(nodes.humerus.geometry, dentId, dentAmount, variant === "solid");

  useFrame((_, dt) => {
    patient.current.rotation.y = damp(patient.current.rotation.y, deg(-view.torsoRotationDeg), dt);
    // Dislocation: the whole humerus leaves the glenoid and takes the characteristic arm attitude
    const dis = injury?.kind === "dislocation" ? injury : null;
    const k = dis ? displacement : 0;
    const [ox, oy, oz] = dis?.headOffset ?? [0, 0, 0];
    const h = humerus.current;
    h.position.set(damp(h.position.x, ox * k, dt), damp(h.position.y, oy * k, dt), damp(h.position.z, oz * k, dt));
    const abd = view.humerusAbductionDeg + (dis?.extraAbductionDeg ?? 0) * k;
    const rot = view.humerusRotationDeg + (dis?.extraRotationDeg ?? 0) * k;
    h.rotation.z = damp(h.rotation.z, deg(-abd), dt);
    h.rotation.y = damp(h.rotation.y, deg(-rot), dt);
    bankartPiece.current.position.copy(BANKART_OFFSET).multiplyScalar(bankartAmount.current);
  });

  return (
    <group ref={patient}>
      <SoftTissue variant={variant} />

      <mesh geometry={nodes.thorax.geometry}>
        <BoneMaterial variant={variant} opacity={variant === "xray" ? 0.5 : 0.35} />
      </mesh>
      <mesh geometry={scapula.rest}>
        <BoneMaterial variant={variant} />
      </mesh>
      {/* Anterior-inferior glenoid rim — breaks away as a bony Bankart fragment */}
      <group ref={bankartPiece}>
        <mesh geometry={scapula.rim}>
          <BoneMaterial variant={variant} fractured={bankartOn && displacement > 0} />
        </mesh>
      </group>
      <mesh geometry={nodes.clavicle.geometry}>
        <BoneMaterial variant={variant} />
      </mesh>
      {children}

      {/* Humerus pivots at the humeral head center (origin) */}
      <group ref={humerus}>
        <FracturedHumerus
          geometry={nodes.humerus.geometry}
          fracture={injury?.kind === "fracture" ? injury : null}
          displacement={displacement}
          reducedMotion={REDUCED}
          renderMaterial={(moving) => <BoneMaterial variant={variant} fractured={(moving || injury?.kind === "dislocation") && displacement > 0} />}
        />
        {variant === "solid" && <TuberosityMarker />}
        {variant === "solid" && dentId && <DentMarker id={dentId} />}
        {humerusChildren}
      </group>
    </group>
  );
}

useGLTF.preload(MODEL_URL);
