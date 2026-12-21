import { useEffect, type ReactNode } from "react";
import { motion } from "motion/react";
import { Bone, Play, Pause, Split } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { DISLOCATIONS, FRACTURES, getInjury, type DislocationType, type Injury, type LesionId } from "@/config/fractures";
import { SHOULDER_VIEWS, type ViewId } from "@/config/shoulder";

interface Props {
  fractureId: string | null;
  onFractureChange: (id: string | null) => void;
  displaced: boolean;
  onDisplacedChange: (d: boolean) => void;
  lesions: LesionId[];
  onLesionToggle: (id: LesionId, on: boolean) => void;
  level: number;
  onLevelChange: (l: number) => void;
  looping: boolean;
  onLoopingChange: (l: boolean) => void;
  activeViewId: ViewId;
  onViewChange: (id: ViewId) => void;
}

interface InjuryOption {
  id: string | null;
  label: string;
}

const LOOP_MS = 2400;

const OPTION_GROUPS: ReadonlyArray<{ group: string; options: InjuryOption[] }> = [
  { group: "No injury", options: [{ id: null, label: "Normal" }] },
  // AO/OTA types: 11A = 2-part, 11B = 3-part, 11C = articular or 4-part
  ...["11A", "11B", "11C"].map((type) => ({
    group: `${type} fractures`,
    options: FRACTURES.filter((f) => f.code.startsWith(type)).map((f) => ({ id: f.id, label: `${f.code} ${f.shortName}` })),
  })),
  { group: "Dislocations", options: DISLOCATIONS.map((d) => ({ id: d.id, label: d.name.replace(" dislocation", "") })) },
];

const VIEW_LABEL: Record<ViewId, string> = Object.fromEntries(SHOULDER_VIEWS.map((v) => [v.id, v.label])) as Record<ViewId, string>;

function levelLabel(l: number): string {
  if (l === 0) return "anatomic";
  if (l < 0.34) return "minimal";
  if (l < 0.67) return "moderate";
  return "severe";
}

function toggleLabel(injury: Injury | null, displaced: boolean): string {
  if (displaced) return "Reduce to normal";
  if (injury?.kind === "dislocation") return "Dislocate";
  return "Show fracture";
}

/** Flips displaced ↔ reduced on an interval while looping is on */
function useDisplacementLoop(active: boolean, displaced: boolean, onDisplacedChange: (d: boolean) => void): void {
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => onDisplacedChange(!displaced), LOOP_MS);
    return () => window.clearInterval(timer);
  }, [active, displaced, onDisplacedChange]);
}

function ViewJumpButton({
  viewId,
  active,
  onClick,
  testId,
  children,
}: {
  viewId: ViewId;
  active: boolean;
  onClick: (id: ViewId) => void;
  testId: string;
  children: ReactNode;
}) {
  return (
    <button
      data-testid={testId}
      onClick={() => onClick(viewId)}
      className={cn(
        "rounded-full border px-2.5 py-0.5 text-[11px] transition-colors",
        active ? "border-cyan-500/60 text-[#38BDF8]" : "border-slate-700 text-slate-300 hover:text-slate-100",
      )}
    >
      {children}
    </button>
  );
}

function InjuryOptions({ selectedId, onSelect }: { selectedId: string | null; onSelect: (id: string | null) => void }) {
  return (
    <div className="space-y-2">
      {OPTION_GROUPS.map(({ group, options }) => (
        // The label has its own column, so buttons that wrap line up with the row above. On phones it sits on top.
        <div key={group} className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline" role="radiogroup" aria-label={group}>
          <span className="w-24 shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-500">{group}</span>
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {options.map((o) => {
              const on = o.id === selectedId;
              return (
                <button
                  key={o.id ?? "normal"}
                  role="radio"
                  aria-checked={on}
                  data-testid={`fracture-option-${o.id ?? "normal"}`}
                  onClick={() => onSelect(o.id)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 font-mono text-[11px] transition-[color,background-color,border-color] duration-150 active:scale-[0.98]",
                    on ? "border-amber-500/60 bg-amber-500/10 text-amber-300" : "border-slate-700 text-slate-400 hover:text-slate-200",
                  )}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function DisplacementSlider({
  enabled,
  level,
  shown,
  onChange,
}: {
  enabled: boolean;
  level: number;
  /** Currently applied displacement (0 when reduced) */
  shown: number;
  onChange: (level: number) => void;
}) {
  return (
    <div className="mt-4 flex items-center gap-3" data-testid="fracture-level">
      <label htmlFor="fracture-level-slider" className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-400">
        Displacement
      </label>
      <input
        id="fracture-level-slider"
        data-testid="fracture-level-slider"
        type="range"
        min={0}
        max={100}
        step={1}
        disabled={!enabled}
        value={Math.round(level * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="h-1.5 flex-1 cursor-pointer appearance-auto accent-amber-500 disabled:cursor-not-allowed disabled:opacity-40"
      />
      <span data-testid="fracture-level-value" className="w-24 text-right font-mono text-sm tabular-nums text-amber-300">
        {enabled ? `${Math.round(shown * 100)}%` : "-"}
        <span className="ml-1 text-[10px] text-slate-500">{levelLabel(shown)}</span>
      </span>
    </div>
  );
}

function LesionPanel({
  dislocation,
  lesions,
  onLesionToggle,
  activeViewId,
  onViewChange,
}: {
  dislocation: DislocationType;
  lesions: LesionId[];
  onLesionToggle: (id: LesionId, on: boolean) => void;
  activeViewId: ViewId;
  onViewChange: (id: ViewId) => void;
}) {
  return (
    <div className="mt-3 space-y-2" data-testid="lesion-panel">
      {dislocation.lesions.map((l) => (
        <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-(--radius-panel) border border-amber-500/30 bg-amber-500/5 px-3 py-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-amber-200">
            <Checkbox
              data-testid={`lesion-checkbox-${l.id}`}
              checked={lesions.includes(l.id)}
              onCheckedChange={(c: boolean) => onLesionToggle(l.id, c)}
            />
            {l.name}
          </label>
          <span className="min-w-[200px] flex-1 text-xs text-slate-400">{l.description}</span>
          <span className="flex gap-1.5">
            {l.bestViews.map((id) => (
              <ViewJumpButton key={id} viewId={id} active={id === activeViewId} onClick={onViewChange} testId={`lesion-view-${l.id}-${id}`}>
                See on {VIEW_LABEL[id]}
              </ViewJumpButton>
            ))}
          </span>
        </div>
      ))}
      <p className="text-[11px] text-slate-500">Lesions form as the head dislocates and remain after reduction.</p>
    </div>
  );
}

function InjuryDetail({ injury, activeViewId, onViewChange }: { injury: Injury; activeViewId: ViewId; onViewChange: (id: ViewId) => void }) {
  return (
    <motion.div
      key={injury.id}
      data-testid="fracture-detail"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mt-4 grid gap-4 md:grid-cols-2"
    >
      <div className="space-y-2 text-sm leading-relaxed text-slate-300">
        <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-amber-300">
          <Bone className="size-3.5" /> <span data-testid="fracture-parts">{injury.parts}</span>
        </p>
        <p data-testid="fracture-description">{injury.description}</p>
        <p className="text-slate-400" data-testid="fracture-displacement">{injury.displacement}</p>
      </div>
      <div className="space-y-3">
        <ul className="space-y-1.5 text-sm text-slate-300" data-testid="fracture-signs">
          {injury.radiographicSigns.map((s) => (
            <li key={s} className="flex gap-2">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-amber-400" />
              {s}
            </li>
          ))}
        </ul>
        <div>
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">Best seen on</p>
          <div className="flex flex-wrap gap-1.5">
            {injury.bestViews.map((id) => (
              <ViewJumpButton key={id} viewId={id} active={id === activeViewId} onClick={onViewChange} testId={`fracture-best-view-${id}`}>
                {VIEW_LABEL[id]}
              </ViewJumpButton>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function FractureLab({
  fractureId,
  onFractureChange,
  displaced,
  onDisplacedChange,
  level,
  onLevelChange,
  lesions,
  onLesionToggle,
  looping,
  onLoopingChange,
  activeViewId,
  onViewChange,
}: Props) {
  const injury = getInjury(fractureId);
  useDisplacementLoop(looping && injury !== null, displaced, onDisplacedChange);

  const select = (id: string | null) => {
    onFractureChange(id);
    onDisplacedChange(id !== null);
  };

  return (
    <section data-testid="fracture-lab" className="rounded-(--radius-card) border border-slate-800 bg-[#111827] p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Injury lab · AO/OTA 11 fractures & glenohumeral dislocations</p>
          <h2 className="font-heading text-lg font-bold tracking-tight text-slate-100">
            {injury ? `${injury.code}: ${injury.name}` : "Intact, reduced shoulder"}
          </h2>
        </div>
        <div className="flex gap-1.5">
          <Button
            size="sm"
            variant="outline"
            data-testid="fracture-toggle-btn"
            disabled={!injury}
            aria-pressed={displaced}
            onClick={() => {
              onLoopingChange(false);
              onDisplacedChange(!displaced);
            }}
            className={cn("border-slate-700 transition-colors", displaced && injury && "border-amber-500/60 text-amber-300")}
          >
            <Split className="size-3.5" /> {toggleLabel(injury, displaced)}
          </Button>
          <Button
            size="sm"
            variant="outline"
            data-testid="fracture-loop-btn"
            disabled={!injury}
            aria-pressed={looping}
            onClick={() => onLoopingChange(!looping)}
            className={cn("border-slate-700 transition-colors", looping && "border-cyan-500/60 text-[#38BDF8]")}
          >
            {looping ? <Pause className="size-3.5" /> : <Play className="size-3.5" />} Loop
          </Button>
        </div>
      </div>

      <InjuryOptions selectedId={fractureId} onSelect={select} />

      <DisplacementSlider
        enabled={injury !== null}
        level={level}
        shown={displaced ? level : 0}
        onChange={(l) => {
          onLoopingChange(false);
          onLevelChange(l);
          onDisplacedChange(true);
        }}
      />

      {injury?.kind === "dislocation" && (
        <LesionPanel
          dislocation={injury}
          lesions={lesions}
          onLesionToggle={onLesionToggle}
          activeViewId={activeViewId}
          onViewChange={onViewChange}
        />
      )}

      {injury && <InjuryDetail injury={injury} activeViewId={activeViewId} onViewChange={onViewChange} />}
    </section>
  );
}
