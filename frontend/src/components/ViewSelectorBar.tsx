import { SHOULDER_VIEWS, crLabel, getView, torsoLabel, type ViewId } from "@/config/shoulder";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  activeId: ViewId;
  onChange: (id: ViewId) => void;
}

function angles(id: ViewId) {
  const v = getView(id);
  return `${torsoLabel(v)} · CR ${crLabel(v).replace(" perpendicular", "")}`;
}

export default function ViewSelectorBar({ activeId, onChange }: Props) {
  const active = getView(activeId);
  return (
    <div data-testid="view-selector-bar" className="flex flex-wrap items-center gap-3">
      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Position</span>
      <Select value={activeId} onValueChange={(v: string) => onChange(v as ViewId)}>
        <SelectTrigger
          data-testid="view-select"
          aria-label="Shoulder position"
          className="h-auto min-w-[280px] rounded-(--radius-panel) border-slate-700 bg-[#0D1520] py-2 transition-[border-color] hover:border-cyan-500/50"
        >
          <SelectValue>
            {(v) => (
              <span className="flex items-baseline gap-2">
                <span className="font-heading text-base font-bold text-[#38BDF8]">{getView(v as ViewId).label}</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">{angles(v as ViewId)}</span>
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="w-auto max-w-(--available-width) min-w-(--anchor-width) rounded-(--radius-panel) border-slate-700 p-1 bg-[#0D1520]">
          {SHOULDER_VIEWS.map((v) => (
            <SelectItem key={v.id} value={v.id} data-testid={`view-option-${v.id}`} className="rounded-[calc(var(--radius-panel)-4px)] py-2">
              <span className="flex flex-col items-start">
                <span className="font-heading text-sm font-bold">{v.label}</span>
                <span className="text-xs whitespace-normal text-slate-400">
                  {v.subtitle} · <span className="font-mono">{angles(v.id)}</span>
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span data-testid="view-subtitle" className="text-sm text-slate-400">{active.subtitle}</span>
    </div>
  );
}
