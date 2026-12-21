import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { crLabel, type ShoulderView } from "@/config/shoulder";

/** Small uppercase label, the same style the other cards use */
const LABEL = "font-mono text-[10px] uppercase tracking-wider text-slate-400";

interface GuideListProps {
  title: string;
  items: string[];
  testId: string;
  /** Amber bullets, for things to avoid */
  caution?: boolean;
}

/** One titled list. All four lists in the guide share this, so they always match. */
function GuideList({ title, items, testId, caution = false }: GuideListProps) {
  return (
    <div>
      <h3 className={cn(LABEL, "mb-2")}>{title}</h3>
      <ul data-testid={testId} className="space-y-1.5 text-sm leading-relaxed text-slate-300">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5">
            <span className={cn("mt-[9px] size-1 shrink-0 rounded-full", caution ? "bg-amber-400" : "bg-cyan-500")} aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Central ray numbers, styled like the readouts on the 3D stage */
function CentralRayPanel({ view }: { view: ShoulderView }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 rounded-(--radius-panel) border border-slate-800 bg-slate-950/60 px-4 py-3 @md:grid-cols-[auto_1fr]">
      <div>
        <dt className={LABEL}>Central ray</dt>
        <dd data-testid="guide-cr-angle" className="font-mono text-lg font-semibold tabular-nums text-[#38BDF8]">
          {crLabel(view)}
        </dd>
      </div>
      <div className="@md:border-l @md:border-slate-800 @md:pl-6">
        <dt className={LABEL}>Entry point</dt>
        <dd data-testid="guide-cr-entry" className="mt-0.5 text-sm leading-relaxed text-slate-200">
          {view.centralRay.entryPoint}
        </dd>
      </div>
    </dl>
  );
}

const SOURCES = [
  { use: "Positioning reference", name: "Radiography 101", href: "https://radiography101.org/articles/shoulder-xray-positioning" },
  {
    use: "Fracture codes",
    name: "AO/OTA Fracture and Dislocation Classification Compendium, 2018",
    href: "https://doi.org/10.1097/BOT.0000000000001063",
  },
];

/** Credit for the references behind the teaching text */
function Sources() {
  return (
    <p data-testid="guide-sources" className="mt-5 border-t border-slate-800 pt-3 text-xs leading-relaxed text-slate-400">
      <span className="font-semibold">Sources.</span>{" "}
      {SOURCES.map(({ use, name, href }) => (
        <span key={href}>
          {use}:{" "}
          <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-slate-200">
            {name}
          </a>
          .{" "}
        </span>
      ))}
    </p>
  );
}

const ENTER = { opacity: 0, y: 10 };
const SHOWN = { opacity: 1, y: 0 };
const EASE_OUT = { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const };

/** How to set up the selected view. Columns follow the card's own width, not the screen's. */
export default function PositioningGuideCard({ view }: { view: ShoulderView }) {
  return (
    <motion.section
      key={view.id}
      data-testid="positioning-guide-card"
      initial={ENTER}
      animate={SHOWN}
      transition={EASE_OUT}
      className="@container rounded-(--radius-card) border border-slate-800 bg-[#111827] p-4"
    >
      <p className={LABEL}>Positioning guide · {view.subtitle}</p>
      <h2 data-testid="guide-view-title" className="font-heading text-lg font-bold tracking-tight text-slate-100">
        {view.label} positioning
      </h2>
      <p data-testid="guide-purpose" className="mb-4 mt-1 text-sm leading-relaxed text-slate-300">
        {view.primaryPurpose}
      </p>

      <CentralRayPanel view={view} />

      <div className="mt-5 grid gap-x-6 gap-y-5 @md:grid-cols-2">
        <GuideList title="Patient setup" items={view.patientSetup} testId="guide-patient-setup" />
        <GuideList title="Evaluation criteria" items={view.evaluationCriteria} testId="guide-evaluation-criteria" />
        <GuideList title="Common errors" items={view.commonErrors} testId="guide-common-errors" caution />
        <GuideList title="Indications" items={view.indications} testId="guide-indications" />
      </div>

      <Sources />
    </motion.section>
  );
}
