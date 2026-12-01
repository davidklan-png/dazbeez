import type { CaseStudyStatus } from "@/lib/case-studies";

export function CaseStudyStatusBadge({
  status,
  tone,
}: {
  status: CaseStudyStatus;
  tone: "light" | "dark";
}) {
  // Light: emerald for anything real users run on, sky for a pilot. Dark sits on the gray-900 hero.
  const color =
    tone === "dark"
      ? "bg-white/10 text-white border border-white/20"
      : status === "Pilot"
        ? "bg-sky-50 text-sky-700 border border-sky-200"
        : "bg-emerald-50 text-emerald-700 border border-emerald-200";
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${color}`}>
      {status}
    </span>
  );
}
