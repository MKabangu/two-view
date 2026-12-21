import { TriangleAlert } from "lucide-react";

export default function EducationalBanner() {
  return (
    <div
      role="note"
      data-testid="educational-banner"
      className="w-full border-b border-[#854D0E] bg-[#18181B] px-4 py-2 md:px-8"
    >
      <div className="mx-auto flex max-w-[1720px] items-center gap-3 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#78350F] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FDE68A]">
          <TriangleAlert className="size-3.5" aria-hidden />
          For educational use only
        </span>
        <p className="text-[#D4D4D8]" data-testid="educational-banner-text">
          Simulated images for training radiographic positioning — not for clinical diagnosis or patient care.
        </p>
      </div>
    </div>
  );
}
