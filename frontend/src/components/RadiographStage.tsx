import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Eye, EyeOff, Grid3x3, Contrast, ClipboardCopy } from "lucide-react";
import { copyPngToClipboard, renderSnapshot, type SnapshotTarget } from "@/lib/snapshot";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SHOULDER_VIEWS, type Landmark, type ShoulderView } from "@/config/shoulder";
import type { Injury, LesionId } from "@/config/fractures";
import SimulatedRadiograph from "@/components/SimulatedRadiograph";

const XRAY_FILTER = "contrast(1.15) brightness(1.05)";
const XRAY_FILTER_INVERTED = "invert(1)";

/** Vignette, side marker and technique label burned into the exported radiograph */
function decorateRadiograph(ctx: CanvasRenderingContext2D, w: number, h: number, label: string): void {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.max(w, h) * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.7)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const unit = Math.min(w, h) / 100;
  ctx.fillStyle = "#F8FAFC";
  ctx.font = `700 ${unit * 4.5}px 'JetBrains Mono Variable', monospace`;
  ctx.textBaseline = "top";
  ctx.fillText("R", unit * 3, unit * 2.5);
  ctx.fillStyle = "#94A3B8";
  ctx.font = `${unit * 1.8}px 'JetBrains Mono Variable', monospace`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillText(label, w - unit * 3, h - unit * 2.5);
  ctx.fillText("Simulated. For educational use only", w - unit * 3, h - unit * 5);
}

interface Props {
  view: ShoulderView;
  injury: Injury | null;
  /** 0 = anatomic, 1 = fully displaced */
  displacement: number;
  /** Active lesions. Each one reveals its injury-only landmark. */
  lesions: LesionId[];
}

function RadiographToolbar({
  showPins,
  onPinsToggle,
  showGrid,
  onGridToggle,
  inverted,
  onInvertToggle,
  onCopy,
}: {
  showPins: boolean;
  onPinsToggle: () => void;
  showGrid: boolean;
  onGridToggle: () => void;
  inverted: boolean;
  onInvertToggle: () => void;
  onCopy: () => void;
}) {
  return (
    <div className="flex gap-1.5">
      <Button
        size="sm"
        variant="outline"
        data-testid="toggle-landmarks-btn"
        aria-pressed={showPins}
        onClick={onPinsToggle}
        className={cn("border-slate-700 transition-colors", showPins && "border-cyan-500/60 text-[#38BDF8]")}
      >
        {showPins ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
        Landmarks
      </Button>
      <Button size="icon-sm" variant="outline" data-testid="toggle-grid-btn" aria-label="Toggle grid" aria-pressed={showGrid} onClick={onGridToggle} className="border-slate-700">
        <Grid3x3 className="size-3.5" />
      </Button>
      <Button size="icon-sm" variant="outline" data-testid="toggle-invert-btn" aria-label="Invert image" aria-pressed={inverted} onClick={onInvertToggle} className="border-slate-700">
        <Contrast className="size-3.5" />
      </Button>
      <Button size="sm" variant="outline" data-testid="copy-xray-png-btn" onClick={onCopy} className="border-slate-700 transition-transform active:scale-[0.98]">
        <ClipboardCopy className="size-3.5" /> Copy PNG
      </Button>
    </div>
  );
}

function LandmarkDetail({ landmark }: { landmark: Landmark | null }) {
  return (
    <AnimatePresence>
      {landmark && (
        <motion.div
          key={landmark.id}
          data-testid="landmark-detail"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.2 }}
          className="absolute inset-x-1 bottom-1 z-20 rounded-[calc(var(--radius-panel)-5px)] border border-amber-500/40 bg-slate-950/85 p-3 backdrop-blur-md"
        >
          <p data-testid="landmark-detail-name" className="font-heading text-sm font-bold text-amber-300">{landmark.name}</p>
          <p data-testid="landmark-detail-description" className="text-xs leading-relaxed text-slate-300">{landmark.description}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const CHIP = "rounded-full border px-2.5 py-1 font-mono text-[11px]";

/** Every set of landmark buttons that can appear: each view, with anterior or posterior dislocation lesions */
const CHIP_SETS = SHOULDER_VIEWS.flatMap((v) => [
  { key: `${v.id}-anterior`, landmarks: v.landmarks.filter((l) => l.injuryOnly !== "reverse-hill-sachs") },
  { key: `${v.id}-posterior`, landmarks: v.landmarks.filter((l) => !l.injuryOnly || l.injuryOnly === "reverse-hill-sachs") },
]);

/**
 * Invisible copies of every button set, stacked in one spot. They hold the space open at the
 * height of the tallest set, so the X-ray above never changes size when the buttons change.
 */
function ChipSpacer() {
  return CHIP_SETS.map(({ key, landmarks }) => (
    <div key={key} aria-hidden className="invisible col-start-1 row-start-1 flex flex-wrap content-start gap-1.5">
      {landmarks.map((l) => (
        <span key={l.id} className={CHIP}>
          {l.name}
        </span>
      ))}
    </div>
  ));
}

function LandmarkChips({
  landmarks,
  showPins,
  hidden,
  onToggle,
}: {
  landmarks: Landmark[];
  showPins: boolean;
  hidden: Set<string>;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="grid">
      <ChipSpacer />
      <div className="col-start-1 row-start-1 flex flex-wrap content-start gap-1.5" data-testid="landmark-chip-list">
        {landmarks.map((l) => {
          const on = showPins && !hidden.has(l.id);
          return (
            <button
              key={l.id}
              data-testid={`landmark-chip-${l.id}`}
              aria-pressed={on}
              disabled={!showPins}
              onClick={() => onToggle(l.id)}
              className={cn(
                CHIP,
                "transition-[color,background-color,border-color] duration-150 active:scale-[0.98] disabled:opacity-40",
                on
                  ? "border-cyan-500/50 bg-cyan-500/10 text-[#38BDF8]"
                  : "border-slate-700 bg-transparent text-slate-400 hover:text-slate-200",
              )}
            >
              {l.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function RadiographStage({ view, injury, displacement, lesions }: Props) {
  const [showPins, setShowPins] = useState(true);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inverted, setInverted] = useState(false);
  const [showGrid, setShowGrid] = useState(true);

  const snapshot = useRef<SnapshotTarget | null>(null);

  const techniqueLabel = `${view.label.toUpperCase()} · CR ${view.centralRay.tiltDeg}° · SID 100 cm`;

  // Clean diagnostic image: same contrast/invert/mirror as on screen, with R marker + technique label, no pins/grid
  const copy = () => {
    const target = snapshot.current;
    if (!target) return;
    const label = `${techniqueLabel}${injury ? ` · ${injury.code}` : ""}`;
    void copyPngToClipboard(
      () =>
        renderSnapshot(target, {
          mirror: view.imageMirror,
          filter: inverted ? XRAY_FILTER_INVERTED : XRAY_FILTER,
          decorate: (ctx, w, h) => decorateRadiograph(ctx, w, h, label),
        }),
      `shoulder-${view.id}${injury ? `-${injury.id}` : ""}-xray.png`,
    );
  };
  const landmarks = useMemo(
    () => view.landmarks.filter((l) => !l.injuryOnly || lesions.includes(l.injuryOnly)),
    [view.landmarks, lesions],
  );
  const visible = useMemo(() => landmarks.filter((l) => showPins && !hidden.has(l.id)), [landmarks, showPins, hidden]);
  // Look only among the pins on screen, so a description closes when its pin goes away
  const selected = visible.find((l) => l.id === selectedId) ?? null;

  const toggleOne = (id: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // On desktop the card fills the space between the header (129px) and the page margin (24px),
  // so its top and bottom line up with the column beside it. The image takes up the slack.
  return (
    <section data-testid="radiograph-stage" className="flex flex-col gap-3 lg:h-[calc(100vh-153px)] lg:min-h-[560px] rounded-(--radius-card) border border-slate-800 bg-[#111827] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Simulated radiograph · BodyParts3D projection · Right shoulder
          </p>
          <h2 data-testid="radiograph-title" className="font-heading text-xl font-bold tracking-tight text-slate-100">
            {view.label} projection
          </h2>
        </div>
        <RadiographToolbar
          showPins={showPins}
          onPinsToggle={() => setShowPins((v) => !v)}
          showGrid={showGrid}
          onGridToggle={() => setShowGrid((g) => !g)}
          inverted={inverted}
          onInvertToggle={() => setInverted((i) => !i)}
          onCopy={copy}
        />
      </div>

      <div className="relative overflow-hidden lg:min-h-0 lg:flex-1 rounded-(--radius-panel) border border-slate-800 bg-[#03070A] shadow-[inset_0_0_80px_rgba(56,189,248,0.06)]">
        <div
          data-testid="xray-container"
          className="relative aspect-square w-full lg:aspect-auto lg:h-full"
          style={{ filter: inverted ? XRAY_FILTER_INVERTED : XRAY_FILTER }}
        >
          <SimulatedRadiograph
            view={view}
            injury={injury}
            displacement={displacement}
            lesions={lesions}
            landmarks={visible}
            selectedId={selectedId}
            onSelect={setSelectedId}
            snapshotRef={snapshot}
          />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.75)_100%)]" />
          {showGrid && (
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(56,189,248,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.06)_1px,transparent_1px)] bg-[size:5%_5%]" />
          )}
          <span className="pointer-events-none absolute left-4 top-3 font-mono text-lg font-bold text-slate-50">R</span>
          <span data-testid="xray-technique-label" className="pointer-events-none absolute bottom-3 right-4 font-mono text-[10px] text-slate-400">
            {techniqueLabel}
          </span>
        </div>

        <LandmarkDetail landmark={selected} />
      </div>

      <LandmarkChips landmarks={landmarks} showPins={showPins} hidden={hidden} onToggle={toggleOne} />
    </section>
  );
}
