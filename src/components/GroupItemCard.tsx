import React, { useState, useMemo } from "react";
import type { Item } from "@/types/item";
import { CATEGORY_COLORS } from "@/types/item";
import { getItemTip, getRepurposeTip } from "@/utils/tips";
import { formatDate } from "@/lib/utils";
import {
  CheckCircleIcon, TrashIcon, WrenchIcon, ClockIcon, CalendarIcon,
  DollarSignIcon, AlertTriangleIcon, UndoIcon, ShoppingBagIcon,
  ChevronDownIcon, LightbulbIcon, DropletsIcon, LipstickIcon,
  UtensilsIcon, PillIcon, HomeIcon, PackageIcon, PencilIcon,
  SealedBoxIcon, OpenBoxIcon,
} from "@/components/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface GroupItemCardProps {
  /** 该组内的所有 Item（至少 1 条） */
  items: Item[];
  onConsume: (id: string) => void;
  onDiscard: (id: string) => void;
  onDelete: (id: string) => void;
  onRepurpose: (id: string) => void;
  onRestore: (id: string) => void;
  onEdit: (item: Item, batches?: Item[]) => void;
  onToggleOpened: (id: string) => void;
  getExpiryStatus: (item: Item) => "safe" | "warning" | "expired" | "consumed" | "unknown";
  getExpiryDays: (item: Item) => number | null;
  getExpiryDate: (item: Item) => string | null;
  showActions: boolean;
}

export function GroupItemCard({
  items,
  onConsume,
  onDiscard,
  onDelete,
  onRepurpose,
  onRestore,
  onEdit,
  onToggleOpened,
  getExpiryStatus,
  getExpiryDays,
  getExpiryDate,
  showActions,
}: GroupItemCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const primary = items[0];

  // 按状态分组
  const activeOnly = items
    .filter(i => i.status === "active")
    .sort((a, b) => a.productionDate.localeCompare(b.productionDate));
  const activeCount = activeOnly.length;

  const discardedItems = items.filter(i => i.status === "discarded");
  const repurposedItems = items.filter(i => i.status === "repurposed");

  // 头部过期统计：包含全部状态，保持一致性
  const allItems = [...activeOnly, ...discardedItems, ...repurposedItems];
  const warningCount = allItems.filter(i => getExpiryStatus(i) === "warning").length;
  const expiredCount = allItems.filter(i => getExpiryStatus(i) === "expired").length;

  const tip = useMemo(() => getItemTip(primary), [primary]);
  const repurposeTip = useMemo(() => getRepurposeTip(primary), [primary]);

  // 找出所有批次中过期日最紧急的一个（包含全部状态）
  const urgentItem = allItems.length > 0
    ? allItems.slice().sort((a, b) => {
        const daysA = getExpiryDays(a) ?? Infinity;
        const daysB = getExpiryDays(b) ?? Infinity;
        return daysA - daysB;
      })[0]
    : null;
  const urgentStatus = urgentItem ? getExpiryStatus(urgentItem) : null;
  const urgentDays = urgentItem ? getExpiryDays(urgentItem) : null;
  const urgentDate = urgentItem ? getExpiryDate(urgentItem) : null;

  const getUrgentExpiryText = () => {
    if (urgentStatus === "expired") return `已过期 ${urgentDays !== null ? Math.abs(urgentDays) : "?"} 天`;
    if (urgentStatus === "warning") return `${urgentDays} 天后过期`;
    if (urgentStatus === "safe") return `${urgentDays} 天后过期`;
    return "未设置";
  };

  const getUrgentExpiryColor = () => {
    switch (urgentStatus) {
      case "expired": case "warning": return "text-red-600";
      case "safe": return "text-blue-600";
      default: return "text-slate-400";
    }
  };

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
    : repurposedItems.length === items.length
    ? "border-violet-200 bg-violet-50/30"
    : discardedItems.length === items.length
    ? "border-slate-200 bg-slate-50/50"
    : "border-slate-200";




  const renderSubItem = (item: Item, displayIndex?: number, identicalCount?: number) => {
    const status = getExpiryStatus(item);
    const days = getExpiryDays(item);
    const date = getExpiryDate(item);

    const openedExpiryDateStr = item.openedDate && item.openedExpiryMonths > 0
      ? (() => {
          const d = new Date(item.openedDate);
          d.setMonth(d.getMonth() + item.openedExpiryMonths);
          return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
        })()
      : null;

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
            {displayIndex !== undefined && (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600 flex-shrink-0">
                {displayIndex}
              </span>
            )}
            <span className="font-medium text-slate-700 truncate">
              {identicalCount ? `共 ${identicalCount} 个相同批次` : (displayIndex !== undefined ? `批次${displayIndex}` : item.name)}
            </span>
            {statusBadge()}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* 单个批次的开封开关 */}
            {item.status === "active" && item.openedExpiryMonths > 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleOpened(item.id); }}
                className={`flex items-center justify-center rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                  item.openedDate
                    ? "bg-green-100 text-green-700 hover:bg-green-200"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
                title={item.openedDate ? "已开封，点击取消" : "点击标记为已开封"}
              >
                {item.openedDate ? <OpenBoxIcon size={10} /> : <SealedBoxIcon size={10} />}
                {item.openedDate ? "已开封" : "开封"}
              </button>
            )}
            {date && (
              <span className={`${expiryColor()} flex items-center gap-1`}>
                <CalendarIcon size={10} />
                {date}
              </span>
            )}
            <span className={`font-semibold ${expiryColor()}`}>{expiryText()}</span>
          </div>
        </div>

        {/* 批次详情 */}
        <div className="mt-2 pt-2 border-t border-slate-100 grid grid-cols-3 gap-x-3 gap-y-1.5 text-xs">
          {item.purchaseDate ? (
            <div>
              <span className="text-slate-400">购入日期：</span>
              <span className="text-slate-700">{formatDate(item.purchaseDate)}</span>
            </div>
          ) : <span />}
          {item.purchasePrice ? (
            <div>
              <span className="text-slate-400">购入价格：</span>
              <span className="text-slate-700 font-semibold">¥{item.purchasePrice.toFixed(2)}</span>
            </div>
          ) : <span />}
          <span />
          {item.productionDate ? (
            <div>
              <span className="text-slate-400">生产日期：</span>
              <span className="text-slate-700">{formatDate(item.productionDate)}</span>
            </div>
          ) : <span />}
          {item.shelfLifeMonths > 0 ? (
            <div>
              <span className="text-slate-400 inline-flex items-center gap-1">
                <SealedBoxIcon size={10} />未开封保质期：
              </span>
              <span className="text-slate-700">{item.shelfLifeMonths} 个月</span>
            </div>
          ) : <span />}
          {item.sealedExpiryDate ? (
            <div>
              <span className="text-slate-400 inline-flex items-center gap-1">
                <SealedBoxIcon size={10} />未开封过期日：
              </span>
              <span className="text-slate-700">{formatDate(item.sealedExpiryDate)}</span>
            </div>
          ) : <span />}
          {item.openedDate ? (
            <div>
              <span className="text-slate-400">开封日期：</span>
              <span className="text-slate-700">{formatDate(item.openedDate)}</span>
            </div>
          ) : <span />}
          {item.openedExpiryMonths > 0 ? (
            <div>
              <span className="text-slate-400 inline-flex items-center gap-1">
                <OpenBoxIcon size={10} />开封保质期：
              </span>
              <span className="text-slate-700">{item.openedExpiryMonths} 个月</span>
            </div>
          ) : <span />}
          {openedExpiryDateStr ? (
            <div>
              <span className="text-slate-400 inline-flex items-center gap-1">
                <OpenBoxIcon size={10} />开封过期日：
              </span>
              <span className="text-slate-700">{openedExpiryDateStr}</span>
            </div>
          ) : <span />}
        </div>

        {/* 子项操作按钮 */}
        {showActions && (
          <div className="flex gap-1.5 mt-2">
            {item.status === "active" && (
              <>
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
                    {(status === "expired" || status === "warning") && (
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
              </>
            )}
            {item.status === "discarded" && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); onRestore(item.id); }}
                  className="flex-1 flex items-center justify-center gap-1 rounded-md bg-slate-600 px-2 py-1.5 text-xs font-bold text-white hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <UndoIcon size={12} />
                  恢复至库存
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onRepurpose(item.id); }}
                  className="flex-1 flex items-center justify-center gap-1 rounded-md bg-violet-600 px-2 py-1.5 text-xs font-bold text-white hover:bg-violet-700 transition-colors cursor-pointer"
                >
                  <WrenchIcon size={12} />
                  移到改造间
                </button>
              </>
            )}
            {item.status === "repurposed" && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); onRestore(item.id); }}
                  className="flex-1 flex items-center justify-center gap-1 rounded-md bg-slate-600 px-2 py-1.5 text-xs font-bold text-white hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <UndoIcon size={12} />
                  恢复至库存
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onDiscard(item.id); }}
                  className="flex-1 flex items-center justify-center gap-1 rounded-md bg-red-600 px-2 py-1.5 text-xs font-bold text-white hover:bg-red-700 transition-colors cursor-pointer"
                >
                  <TrashIcon size={12} />
                  移到垃圾桶
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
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
            {/* Quick info row */}
            <div className="mt-3 flex items-center gap-4 flex-wrap text-xs text-slate-500">
              {urgentDate && (
                <div className={`flex items-center gap-1 ${getUrgentExpiryColor()}`}>
                  <CalendarIcon size={12} />
                  <span>过期日：{urgentDate}</span>
                </div>
              )}
              {urgentDays !== null && (
                <div className={`flex items-center gap-1 font-semibold ${getUrgentExpiryColor()}`}>
                  <ClockIcon size={12} />
                  <span>{getUrgentExpiryText()}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            {activeOnly.length > 0 && primary.openedExpiryMonths > 0 && (() => {
              const openedCount = activeOnly.filter(i => i.openedDate).length;
              const allOpened = openedCount === activeOnly.length;
              const anyOpened = openedCount > 0;
              let label: string;
              let colorClass: string;
              if (allOpened) {
                label = "已开封";
                colorClass = "bg-green-100 text-green-700 border-green-300";
              } else if (anyOpened) {
                label = `部分开封 (${openedCount}/${activeOnly.length})`;
                colorClass = "bg-amber-100 text-amber-700 border-amber-300";
              } else {
                label = "未开封";
                colorClass = "bg-slate-100 text-slate-500 border-slate-200";
              }
              return (
                <span className={`inline-flex h-7 items-center justify-center gap-1 rounded-lg border px-2 text-xs font-medium ${colorClass}`}>
                  {allOpened ? <OpenBoxIcon size={12} /> : <SealedBoxIcon size={12} />}
                  {label}
                </span>
              );
            })()}
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(primary, activeOnly); }}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
              title="编辑"
            >
              <PencilIcon size={14} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setDeleteOpen(true); }}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors cursor-pointer"
              title="丢弃全部库存"
            >
              <TrashIcon size={14} />
            </button>
            <ChevronDownIcon
              size={16}
              className={`text-slate-400 transition-transform flex-shrink-0 ${expanded ? "rotate-180" : ""}`}
            />
          </div>
        </div>
      </div>

      {/* Expanded */}
      {expanded && (
        <div className="border-t border-slate-100 px-4 py-3 space-y-2">
          {/* 全部批次明细 */}
          {allItems.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-500 mb-1">各批次明细</p>
              {allItems.map((item, idx) => renderSubItem(item, idx + 1))}
            </div>
          )}
          {allItems.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-2">暂无批次</p>
          )}

          {/* 智能小贴士 — 仅库存中物品 */}
          {tip && primary.status === "active" && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 mt-2">
              <div className="flex items-start gap-2">
                <LightbulbIcon size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs leading-relaxed text-amber-800">{tip}</p>
              </div>
            </div>
          )}

          {/* 再利用建议 — 仅改造间物品 */}
          {repurposeTip && primary.status === "repurposed" && (
            <div className="rounded-lg bg-violet-50 border border-violet-200 p-3 mt-2">
              <div className="flex items-start gap-2">
                <LightbulbIcon size={14} className="text-violet-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs leading-relaxed text-violet-800">{repurposeTip}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>

    {/* 删除确认弹窗 */}
    <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>确认删除</AlertDialogTitle>
          <AlertDialogDescription>
            确定要将「{primary.name}」{items.length > 1 ? `的全部 ${items.length} 条记录` : ""}彻底删除吗？删除后将无法恢复。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction
            className="bg-red-600 hover:bg-red-700"
            onClick={() => items.forEach(a => onDelete(a.id))}
          >
            确认删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
