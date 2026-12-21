import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Crosshair, Target, User, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { ShoulderView } from "@/config/shoulder";

function SectionTitle({ icon: Icon, children }: { icon: typeof User; children: ReactNode }) {
  return (
    <h3 className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
      <Icon className="size-3.5" aria-hidden /> {children}
    </h3>
  );
}

function List({ items, testId }: { items: string[]; testId: string }) {
  return (
    <ul data-testid={testId} className="space-y-1.5 text-sm leading-relaxed text-slate-300">
      {items.map((i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-2 size-1 shrink-0 rounded-full bg-cyan-500" />
          {i}
        </li>
      ))}
    </ul>
  );
}

function CentralRaySection({ view }: { view: ShoulderView }) {
  const cr = view.centralRay;
  return (
    <div>
      <SectionTitle icon={Crosshair}>Central ray</SectionTitle>
      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
        <p data-testid="guide-cr-angle" className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8]">
          {cr.tiltDeg}° <span className="text-sm font-normal text-slate-400">{cr.direction}</span>
        </p>
        <p data-testid="guide-cr-entry" className="mt-1 text-xs text-slate-400">
          Centered: {cr.entryPoint}
        </p>
      </div>
    </div>
  );
}

function PurposeSection({ view }: { view: ShoulderView }) {
  return (
    <div>
      <SectionTitle icon={Target}>Primary diagnostic purpose</SectionTitle>
      <p data-testid="guide-purpose" className="text-sm leading-relaxed text-slate-200">{view.primaryPurpose}</p>
      <div className="mt-2 flex flex-wrap gap-1.5" data-testid="guide-indications">
        {view.indications.map((i) => (
          <span key={i} className="rounded-full border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300">{i}</span>
        ))}
      </div>
    </div>
  );
}

const ENTER = { opacity: 0, y: 10 };
const SHOWN = { opacity: 1, y: 0 };
const EASE_OUT = { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const };

export default function PositioningGuideCard({ view }: { view: ShoulderView }) {
  return (
    <motion.section
      key={view.id}
      data-testid="positioning-guide-card"
      initial={ENTER}
      animate={SHOWN}
      transition={EASE_OUT}
      className="rounded-2xl border border-[#1E293B] bg-[#0F172A] p-5"
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-[#0369A1] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#E0F2FE]">
          Positioning guide
        </span>
        <h2 data-testid="guide-view-title" className="font-heading text-lg font-bold tracking-tight text-slate-100">
          {view.label} — {view.subtitle}
        </h2>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <SectionTitle icon={User}>Patient setup</SectionTitle>
          <List items={view.patientSetup} testId="guide-patient-setup" />
        </div>

        <div className="flex flex-col gap-5">
          <CentralRaySection view={view} />
          <PurposeSection view={view} />
        </div>

        <div>
          <SectionTitle icon={CheckCircle2}>Evaluation criteria</SectionTitle>
          <List items={view.evaluationCriteria} testId="guide-evaluation-criteria" />
        </div>
        <div>
          <SectionTitle icon={AlertTriangle}>Common errors</SectionTitle>
          <List items={view.commonErrors} testId="guide-common-errors" />
        </div>
      </div>
    </motion.section>
  );
}
