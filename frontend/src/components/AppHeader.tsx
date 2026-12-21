import { Scan } from "lucide-react";
import EducationalBanner from "@/components/EducationalBanner";
import ViewSelectorBar from "@/components/ViewSelectorBar";
import type { ViewId } from "@/config/shoulder";

interface AppHeaderProps {
  viewId: ViewId;
  onViewChange: (id: ViewId) => void;
}

/** Sticky header: educational banner, brand, and the Position dropdown */
export default function AppHeader({ viewId, onViewChange }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <EducationalBanner />
      <div className="mx-auto flex max-w-[1720px] flex-col gap-3 px-4 py-3 md:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-(--radius-panel) border border-cyan-500/40 bg-cyan-500/10">
            <Scan className="size-5 text-[#38BDF8]" aria-hidden />
          </div>
          <div>
            <h1 data-testid="app-title" className="font-heading text-xl font-bold tracking-tight">Shoulder View Trainer</h1>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Radiographic positioning lab</p>
          </div>
        </div>
        <ViewSelectorBar activeId={viewId} onChange={onViewChange} />
      </div>
    </header>
  );
}
