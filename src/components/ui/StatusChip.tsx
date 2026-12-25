import type { ApplicationStatus } from "@/lib/content";

// Status chips use the same colour wherever they appear (brand guide, p.4)
const styles: Record<ApplicationStatus, string> = {
  pending: "bg-[#F5A524]/12 text-[#9a6200] ring-[#F5A524]/30",
  under_review: "bg-royal/10 text-royal ring-royal/25",
  approved: "bg-success/10 text-success ring-success/25",
  rejected: "bg-error/10 text-error ring-error/25",
  awaiting_payment: "bg-orange/10 text-orange-600 ring-orange/25",
  enrolled: "bg-teal/10 text-teal-dark ring-teal/25",
};

const labels: Record<ApplicationStatus, string> = {
  pending: "Pending",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  awaiting_payment: "Awaiting payment",
  enrolled: "Enrolled",
};

export function StatusChip({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${styles[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {labels[status]}
    </span>
  );
}
