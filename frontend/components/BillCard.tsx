import React from "react";
import { Bill } from "@/src/lib/graphql";

type Props = {
  bill: Bill;
};

export default function BillCard({ bill }: Props) {
  const formattedDate = bill.createdAt
    ? new Date(bill.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Unknown date";

  const statusColor = {
    PENDING: "bg-yellow-400",
    PROCESSING: "bg-orange-400",
    OPEN: "bg-green-400",
    SETTLED: "bg-blue-400",
  }[bill.status] ?? "bg-gray-400";

  const totalDisplay =
    bill.total != null ? `$${bill.total.toFixed(2)}` : "—";

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-5 py-4 text-base font-medium text-[#e8e8e8] flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className={`h-3 w-3 rounded-full shrink-0 ${statusColor}`} />
        <div className="flex flex-col">
          <span className="text-xs text-white/60 uppercase tracking-wide">Total</span>
          <span className="text-lg font-semibold">
            {totalDisplay}
          </span>
          <span className="text-sm text-white/60">
            {formattedDate}
          </span>
        </div>
      </div>
      <div className="text-sm text-white/70">
        {bill.status}
      </div>
    </div>
  );
}