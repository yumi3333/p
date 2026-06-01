import React, { useState, useMemo } from "react";
import { Item, CATEGORY_COLORS } from "@/types/item";
import { getItemTip } from "@/utils/tips";
import {
  CheckCircleIcon, TrashIcon, WrenchIcon, ClockIcon, CalendarIcon,
  DollarSignIcon, AlertTriangleIcon, UndoIcon, ShoppingBagIcon,
  ChevronDownIcon, LightbulbIcon, DropletsIcon, LipstickIcon,
  UtensilsIcon, PillIcon, HomeIcon, PackageIcon,
} from "@/components/icons";

interface GroupItemCardProps {
  /** 该组内的所有 Item（至少 1 条） */
  items: Item[];
  onConsume: (id: string) => void;
  onDiscard: (id: string) => void;
  onRepurpose: (id: string) => void;
  onRestore: (id: string) => void;
  getExpiryStatus: (item: Item) => "safe" | "warning" | "expired" | "consumed" | "unknown";
  getExpiryDays: (item: Item) => number | null;
  getExpiryDate: (item: Item) => string | null;
  showActions: boolean;
}

export function GroupItemCard({
  items,
  onConsume,
  onDiscard,
  onRepurpose,
  onRestore,
  getExpiryStatus,
  getExpiryDays,
  getExpiryDate,
  showActions,
}: GroupItemCardProps) {
  const [expanded, setExpanded] = useState(false);
  const primary = items[0];

  // 统计：只统计 active 状态的
  const activeOnly = items.filter(i => i.status === "active");
  const activeCount = activeOnly.length;
  const warningCount = activeOnly.filter(i => getExpiryStatus(i) === "warning").length;
  const expiredCount = activeOnly.filter(i => getExpiryStatus(i) === "expired").length;

  const tip = useMemo(() => getItemTip(primary), [primary]);

  const getCategoryIcon = () => {
    switch (primary.category) {
      case "护肤品": return DropletsIcon;
      case "化妆品": return LipstickIcon;
      case "食物": return UtensilsIcon;
      case "药品": return PillIcon;
      case "日用品": return HomeIcon;
      default: return PackageIcon;
    }
  };
  const CategoryIcon = getCategoryIcon();

  // 整体卡片状态色
  const overallBorder = expiredCount > 0
    ? "border-red-300 ring-1 ring-red-200"
    : warningCount > 0
    ? "border-amber-300 ring-1 ring-amber-200"
    : "border-slate-200";

  const renderSubItem = (item: Item) => {
    const status = getExpiryStatus(item);
    const days = getExpiryDays(item);
    const date = getExpiryDate(item);

    const statusBadge = () => {
      switch (status) {
        case "expired":
          return <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-700"><AlertTriangleIcon size={10} />过期</span>;
        case "warning":
          return <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-700"><ClockIcon size={10} />临近</span>;
        case "safe":
          return <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-1.5 py-0.5 text-xs font-semibold text-blue-700"><ShoppingBagIcon size={10} />正常</span>;
        default: return null;
      }
    };

    const expiryText = () => {
      if (status === "expired") return `过期 ${days !== null ? Math.abs(days) : "?"} 天`;
      if (status === "warning") return `${days} 天后过期`;
      if (status === "safe" && days !== null) return `${days} 天后过期`;
      return "未设置";
    };

    const expiryColor = () => {
      switch (status) {
        case "expired": case "warning": return "text-red-600";
        case "safe": return "text-blue-600";
        default: return "text-slate-400";
      }
    };

    return (
      <div
        key={item.id}
        className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {item.batchIndex && (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600 flex-shrink-0">
                {item.batchIndex}
              </span>
            )}
            <span className="font-medium text-slate-700 truncate">
              {item.batchIndex ? `批次${item.batchIndex}` : item.name}
            </span>
            {statusBadge()}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {date && (
              <span className={`${expiryColor()} flex items-center gap-1`}>
                <CalendarIcon size={10} />
                {date}
              </span>
            )}
            <span className={`font-semibold ${expiryColor()}`}>{expiryText()}</span>
          </div>
        </div>

        {/* 子项操作按钮 */}
        {showActions && (
          <div className="flex gap-1.5 mt-2">
            <button
              onClick={(e) => { e.stopPropagation(); onConsume(item.id); }}
              className="flex-1 flex items-center justify-center gap-1 rounded-md bg-green-600 px-2 py-1.5 text-xs font-bold text-white hover:bg-green-700 transition-colors cursor-pointer"
            >
              <CheckCircleIcon size={12} />
              用完
            </button>
            {(status === "expired" || status === "warning") && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); onDiscard(item.id); }}
                  className="flex-1 flex items-center justify-center gap-1 rounded-md bg-red-600 px-2 py-1.5 text-xs font-bold text-white hover:bg-red-700 transition-colors cursor-pointer"
                >
                  <TrashIcon size={12} />
                  丢弃
                </button>
                {status === "expired" && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onRepurpose(item.id); }}
                    className="flex-1 flex items-center justify-center gap-1 rounded-md bg-violet-600 px-2 py-1.5 text-xs font-bold text-white hover:bg-violet-700 transition-colors cursor-pointer"
                  >
                    <WrenchIcon size={12} />
                    改造
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`rounded-xl border bg-white shadow-sm hover:shadow-md transition-all duration-200 ${overallBorder}`}>
      {/* Header */}
      <div className="p-4 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${CATEGORY_COLORS[primary.category]}`}>
                <CategoryIcon size={12} />
                {primary.category}
              </span>
              {/* 存量统计 */}
              {activeCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                  库存 {activeCount}
                </span>
              )}
              {warningCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                  {warningCount} 件临近过期
                </span>
              )}
              {expiredCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                  {expiredCount} 件已过期
                </span>
              )}
            </div>
            <h3 className="mt-2 text-base font-bold text-slate-900 truncate">
              {primary.name}
            </h3>
            {primary.notes && (
              <p className="mt-1 text-xs text-slate-400 truncate">{primary.notes}</p>
            )}
          </div>
          <ChevronDownIcon
            size={16}
            className={`mt-1 text-slate-400 transition-transform flex-shrink-0 ${expanded ? "rotate-180" : ""}`}
          />
        </div>
      </div>

      {/* Expanded */}
      {expanded && (
        <div className="border-t border-slate-100 px-4 py-3 space-y-2">
          {/* 批次列表 — 只显示 active 状态 */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 mb-1">各批次明细</p>
            {activeOnly.map(renderSubItem)}
            {activeOnly.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-2">暂无活跃批次</p>
            )}
          </div>

          {/* 智能小贴士 */}
          {tip && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 mt-2">
              <div className="flex items-start gap-2">
                <LightbulbIcon size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs leading-relaxed text-amber-800">{tip}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
