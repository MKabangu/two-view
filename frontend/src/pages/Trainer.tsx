import { useCallback, useMemo, useState } from "react";
import AppHeader from "@/components/AppHeader";
import { Toaster } from "@/components/ui/sonner";
import Stage3DPositioning from "@/components/Stage3DPositioning";
import RadiographStage from "@/components/RadiographStage";
import PositioningGuideCard from "@/components/PositioningGuideCard";
import FractureLab from "@/components/FractureLab";
import { getInjury, type LesionId } from "@/config/fractures";
import { DEFAULT_VIEW_ID, getView, type ViewId } from "@/config/shoulder";

export default function Trainer() {
  const [viewId, setViewId] = useState<ViewId>(DEFAULT_VIEW_ID);
  const view = getView(viewId);
  const [fractureId, setFractureId] = useState<string | null>(null);
  const [displaced, setDisplaced] = useState(false);
  const [level, setLevel] = useState(1);
  const [looping, setLooping] = useState(false);
  /** 0 = anatomic, 1 = fully displaced */
  const displacement = displaced ? level : 0;
  // Associated lesions are on by default; the user can switch each off
  const [disabledLesions, setDisabledLesions] = useState<LesionId[]>([]);
  const injury = getInjury(fractureId);
  const lesions = useMemo<LesionId[]>(
    () => (injury?.kind === "dislocation" ? injury.lesions.map((l) => l.id).filter((id) => !disabledLesions.includes(id)) : []),
    [injury, disabledLesions],
  );
  const toggleLesion = useCallback(
    (id: LesionId, on: boolean) => setDisabledLesions((prev) => (on ? prev.filter((x) => x !== id) : [...prev, id])),
    [],
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#0B1015] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200">
      <AppHeader viewId={viewId} onViewChange={setViewId} />
      <Toaster richColors />

      <main className="mx-auto grid w-full max-w-[1720px] flex-1 grid-cols-1 gap-6 p-4 md:p-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:sticky lg:top-[129px] lg:col-span-6 lg:self-start">
          <RadiographStage view={view} injury={injury} displacement={displacement} lesions={lesions} />
        </div>
        <div className="flex flex-col gap-4 lg:col-span-6">
          <Stage3DPositioning view={view} injury={injury} displacement={displacement} lesions={lesions} />
          <FractureLab
            fractureId={fractureId}
            onFractureChange={setFractureId}
            displaced={displaced}
            onDisplacedChange={setDisplaced}
            level={level}
            onLevelChange={setLevel}
            lesions={lesions}
            onLesionToggle={toggleLesion}
            looping={looping}
            onLoopingChange={setLooping}
            activeViewId={viewId}
            onViewChange={setViewId}
          />
          <PositioningGuideCard view={view} />
        </div>
      </main>
    </div>
  );
}
