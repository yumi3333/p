import type React from "react";
import type { Item } from "@/types/item";
import { AlertTriangleIcon, ClockIcon, CheckCircleIcon, ShoppingBagIcon } from "@/components/icons";

export type StatsFilterType = "total" | "warning" | "expired" | "consumed" | null;

interface StatsPanelProps {
  items: Item[];
  activeFilter: StatsFilterType;
  onFilterClick: (type: StatsFilterType) => void;
}

export function StatsPanel({ items, activeFilter, onFilterClick }: StatsPanelProps) {
  const activeItems = items.filter((i) => i.status === "active");
  const consumedItems = items.filter((i) => i.status === "consumed");

  const now = new Date();
  let expiredCount = 0;
  let warningCount = 0;
  const expiredItems: Item[] = [];
  const warningItems: Item[] = [];

  activeItems.forEach((item) => {
    let targetDate: Date | null = null;
    if (item.openedDate) {
      const opened = new Date(item.openedDate);
      targetDate = new Date(opened);
      targetDate.setMonth(targetDate.getMonth() + item.openedExpiryMonths);
    } else if (item.sealedExpiryDate) {
      targetDate = new Date(item.sealedExpiryDate);
    }
    if (targetDate) {
      const diffDays = Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 0) { expiredCount++; expiredItems.push(item); }
      else if (diffDays <= 30) { warningCount++; warningItems.push(item); }
    }
  });

  const stats = [
    {
      type: "total" as const,
      label: "库存总量",
      value: activeItems.length,
      icon: ShoppingBagIcon,
      color: "bg-blue-50 text-blue-600",
    },
    {
      type: "warning" as const,
      label: "临近过期",
      value: warningCount,
      icon: ClockIcon,
      color: "bg-amber-50 text-amber-600",
    },
    {
      type: "expired" as const,
      label: "已过期",
      value: expiredCount,
      icon: AlertTriangleIcon,
      color: "bg-red-50 text-red-600",
    },
    {
      type: "consumed" as const,
      label: "已消耗",
      value: consumedItems.length,
      icon: CheckCircleIcon,
      color: "bg-green-50 text-green-600",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={() => onFilterClick(activeFilter === stat.type ? null : stat.type)}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
              activeFilter === stat.type
                ? "border-slate-900 bg-slate-50 shadow-sm ring-1 ring-slate-900"
                : "border-slate-200 bg-white hover:border-slate-400 hover:shadow-sm"
            }`}
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.color}`}>
              <stat.icon size={20} />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900">{stat.value}</div>
              <div className="text-xs text-slate-500">{stat.label}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
