// "What the surgeon needs": the decision each injury drives and the findings that could change it.
// DRAFT teaching content. Faculty should confirm it, starting with the `facultyCheck` lists.
import type { ViewId } from "@/config/shoulder";

export interface Reference {
  /** Short name shown in the panel */
  label: string;
  href: string;
}

export interface KeyFinding {
  /** Optional stage, e.g. "Before reduction". Shown as a heading when it changes. */
  stage?: string;
  name: string;
  /** What to say, and why it matters to the decision */
  why: string;
  bestViews: ViewId[];
  source?: Reference;
}

export interface SurgeonNeeds {
  decision: string;
  /** Two or three short bullets. Always visible, so keep them brief. Everything below sits under "More". */
  keyPoints: string[];
  context: string;
  contextSource?: Reference;
  findings: KeyFinding[];
  /** Example wording for when the images cannot answer the question */
  cannotTell: string;
  suggestCt: string;
  /** Points not yet confirmed by faculty */
  facultyCheck: string[];
}

const COCHRANE: Reference = { label: "Cochrane 2022", href: "https://pubmed.ncbi.nlm.nih.gov/35727196/" };
const JACXSENS: Reference = { label: "Jacxsens 2025", href: "https://pubmed.ncbi.nlm.nih.gov/39427733/" };
const RAD101: Reference = { label: "Radiography 101", href: "https://radiography101.org/articles/shoulder-xray-positioning" };
const ATOUN: Reference = { label: "Atoun 2013", href: "https://pubmed.ncbi.nlm.nih.gov/22810551/" };
const DI_GIACOMO: Reference = { label: "Di Giacomo 2014", href: "https://pubmed.ncbi.nlm.nih.gov/24384275/" };
const SHAHA: Reference = { label: "Shaha 2015", href: "https://pubmed.ncbi.nlm.nih.gov/25883168/" };

/** Background reading for every injury */
export const FURTHER_READING: Reference = {
  label: "Acute shoulder trauma: what the surgeon wants to know (RadioGraphics 2015)",
  href: "https://pubs.rsna.org/doi/full/10.1148/rg.352140113",
};

/** Keyed by injury id. Injuries without an entry do not show the panel yet. */
export const SURGEON_NEEDS: Record<string, SurgeonNeeds> = {
  "11A2": {
    decision: "Sling, fix it, or replace the joint?",
    keyPoints: ["Joint located or dislocated", "Shaft displacement and head angle", "Any tuberosity or head involvement"],
    context:
      "In trials of mostly older adults, surgery did not give better function than a sling for most displaced fractures. The surgeon weighs your findings against the patient's age, health and goals.",
    contextSource: COCHRANE,
    findings: [
      {
        name: "Is the joint located?",
        why: "Say so either way. A fracture with a dislocation is a different and more urgent problem.",
        bestViews: ["axillary", "scapular-y"],
      },
      {
        name: "Shaft displacement",
        why: "Give the direction and distance. As a guide, the Neer system calls a part displaced beyond 1 cm or 45°.",
        bestViews: ["ap", "scapular-y"],
        source: RAD101,
      },
      {
        name: "Head angle",
        why: "Say varus or valgus and estimate the degrees. More varus predicted less shoulder flexion after treatment without surgery.",
        bestViews: ["ap"],
        source: JACXSENS,
      },
      {
        name: "Tuberosities",
        why: "Say if either one is broken off and how far it has moved. A displaced greater tuberosity also predicted worse function.",
        bestViews: ["scapular-y", "ap"],
        source: JACXSENS,
      },
      {
        name: "Does it reach the head?",
        why: "Look for a split head or a line through the anatomical neck. Either one can change the operation.",
        bestViews: ["grashey", "axillary"],
      },
    ],
    cannotTell: "Joint alignment not confirmed. No axillary or scapular Y view.",
    suggestCt: "The number of parts, the tuberosity position or a possible head split is unclear, and the answer would change the plan.",
    facultyCheck: ["When your department wants CT suggested", "How a split head or anatomical neck line changes the operation", "Whether to quote the Neer cutoffs"],
  },
  anterior: {
    decision: "Is it safe to reduce now? Will it need stabilizing later?",
    keyPoints: ["Before reduction: direction, and any tuberosity or neck fracture", "After reduction: back in joint, Hill-Sachs, glenoid rim fracture"],
    context: "The first report guides the reduction. The one after it helps decide who needs more imaging or surgery.",
    findings: [
      {
        stage: "Before reduction",
        name: "Direction",
        why: "Name it clearly: anterior, posterior or inferior.",
        bestViews: ["scapular-y", "axillary"],
      },
      {
        stage: "Before reduction",
        name: "Any fracture already there?",
        why: "Check the greater tuberosity and the neck. In one small study of patients over 40, 5 of 19 with a tuberosity fracture had a new neck fracture after reduction.",
        bestViews: ["ap", "scapular-y"],
        source: ATOUN,
      },
      {
        stage: "After reduction",
        name: "Is it back in joint?",
        why: "Confirm it on two different planes, and look again for a new fracture.",
        bestViews: ["axillary", "scapular-y"],
      },
      {
        stage: "After reduction",
        name: "Hill-Sachs lesion",
        why: "Say if there is one, where it is and how big. Its size and position affect whether it catches on the glenoid rim.",
        bestViews: ["ap-internal", "axillary", "west-point"],
        source: DI_GIACOMO,
      },
      {
        stage: "After reduction",
        name: "Glenoid rim",
        why: "Report a bony Bankart or a lost rim contour. As a guide, 20 to 25% bone loss is the traditional cutoff for treating the bone too. One study found worse function above 13.5%.",
        bestViews: ["west-point", "axillary", "grashey"],
        source: SHAHA,
      },
    ],
    cannotTell: "Glenoid rim not well seen. Bone loss cannot be excluded on these views.",
    suggestCt: "There is a rim fracture, a large Hill-Sachs lesion or repeat dislocation, and the amount of bone loss would change the plan.",
    facultyCheck: ["When your department wants CT or MRI, and which one", "Which bone loss cutoff your surgeons use", "Whether to describe Hill-Sachs size on X-ray"],
  },
};
