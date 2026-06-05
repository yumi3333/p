import React, { useState, useMemo } from "react";
import type { Item } from "@/types/item";
import { CATEGORY_COLORS, CATEGORY_DOT_COLORS } from "@/types/item";
import { getItemTip, getRepurposeTip } from "@/utils/tips";
import { formatDate } from "@/lib/utils";
import { CheckCircleIcon, TrashIcon, WrenchIcon, ClockIcon, CalendarIcon, AlertTriangleIcon, UndoIcon, ShoppingBagIcon, ChevronDownIcon, LightbulbIcon, DropletsIcon, LipstickIcon, UtensilsIcon, PillIcon, HomeIcon, PackageIcon, SealedBoxIcon, OpenBoxIcon, PencilIcon } from "@/components/icons";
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

interface ItemCardProps {
  item: Item;
  onConsume: (id: string) => void;
  onDiscard: (id: string) => void;
  onDelete: (id: string) => void;
  onRepurpose: (id: string) => void;
  onRestore: (id: string) => void;
  onEdit: (item: Item) => void;
  onToggleOpened: (id: string) => void;
  expiryStatus: "safe" | "warning" | "expired" | "consumed" | "unknown";
  expiryDays: number | null;
  expiryDate: string | null;
  showActions: boolean;
}

export function ItemCard({
  item,
  onConsume,
  onDiscard,
  onDelete,
  onRepurpose,
  onRestore,
  onEdit,
  onToggleOpened,
  expiryStatus,
  expiryDays,
  expiryDate,
  showActions,
}: ItemCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // 获取该物品的智能小贴士 & 再利用建议
  const tip = useMemo(() => getItemTip(item), [item]);
  const repurposeTip = useMemo(() => getRepurposeTip(item), [item]);

  const getStatusBadge = () => {
    switch (expiryStatus) {
      case "expired":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
            <AlertTriangleIcon size={12} />
            已过期
          </span>
        );
      case "warning":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
            <ClockIcon size={12} />
            临近过期
          </span>
        );
      case "consumed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
            <CheckCircleIcon size={12} />
            已消耗
          </span>
        );
      case "safe":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
            <ShoppingBagIcon size={12} />
            正常
          </span>
        );
      default:
        return null;
    }
  };

  const getExpiryText = () => {
    if (expiryStatus === "consumed") return "已用完";
    if (expiryStatus === "expired") return `已过期 ${expiryDays !== null ? Math.abs(expiryDays) : "?"} 天`;
    if (expiryStatus === "warning") return `${expiryDays} 天后过期`;
    if (expiryStatus === "safe") return `${expiryDays} 天后过期`;
    return "未设置";
  };

  const getExpiryTextColor = () => {
    switch (expiryStatus) {
      case "expired":
      case "warning":
        return "text-red-600";
      case "consumed":
        return "text-green-600";
      case "safe":
        return "text-blue-600";
      default:
        return "text-slate-400";
    }
  };

  const isInTrash = item.status === "discarded";
  const isInRepurpose = item.status === "repurposed";

  const getCategoryIcon = () => {
    switch (item.category) {
      case "护肤品": return DropletsIcon;
      case "化妆品": return LipstickIcon;
      case "食物": return UtensilsIcon;
      case "药品": return PillIcon;
      case "日用品": return HomeIcon;
      default: return PackageIcon;
    }
  };
  const CategoryIcon = getCategoryIcon();

  // 计算开封过期日
  const openedExpiryDateStr = item.openedDate && item.openedExpiryMonths > 0
    ? (() => {
        const d = new Date(item.openedDate);
        d.setMonth(d.getMonth() + item.openedExpiryMonths);
        return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
      })()
    : null;

  return (
    <>
    <div
      className={`rounded-xl border bg-white shadow-sm hover:shadow-md transition-all duration-200 ${expiryStatus === "expired" && item.status === "active"
            ? "border-red-300 ring-1 ring-red-200"
            : expiryStatus === "warning" && item.status === "active"
            ? "border-amber-300 ring-1 ring-amber-200"
            : item.status === "consumed"
            ? "border-green-200 bg-green-50/50"
            : isInTrash
            ? "border-slate-200 bg-slate-50/50"
            : isInRepurpose
            ? "border-violet-200 bg-violet-50/50"
            : "border-slate-200"
        }`}
    >
      {/* Header */}
      <div className="p-4" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${CATEGORY_COLORS[item.category]}`}
              >
                <CategoryIcon size={12} />
                {item.category}
              </span>
              {getStatusBadge()}
            </div>
            <h3 className={`mt-2 text-base font-bold truncate ${item.status !== "active" ? "text-slate-400" : "text-slate-900"}`}>
              {item.name}
            </h3>
            {item.notes && (
              <p className="mt-1 text-xs text-slate-400 truncate">{item.notes}</p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {item.status === "active" && item.openedExpiryMonths > 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleOpened(item.id); }}
                className={`flex h-7 items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors cursor-pointer ${
                  item.openedDate
                    ? "bg-green-100 text-green-700 hover:bg-green-200"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
                title={item.openedDate ? "已开封，点击取消" : "点击标记为已开封"}
              >
                {item.openedDate ? <OpenBoxIcon size={12} /> : <SealedBoxIcon size={12} />}
                {item.openedDate ? "已开封" : "开封"}
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(item); }}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
              title="编辑"
            >
              <PencilIcon size={14} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setDeleteOpen(true); }}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors cursor-pointer"
              title="丢弃"
            >
              <TrashIcon size={14} />
            </button>
            <ChevronDownIcon
              size={16}
              className={`text-slate-400 transition-transform flex-shrink-0 ${expanded ? "rotate-180" : ""}`}
            />
          </div>
        </div>

        {/* Quick info row */}
        <div className="mt-3 flex items-center gap-4 flex-wrap text-xs text-slate-500">
          {expiryDate && (
            <div className={`flex items-center gap-1 ${getExpiryTextColor()}`}>
              <CalendarIcon size={12} />
              <span>过期日：{expiryDate}</span>
            </div>
          )}
          {expiryDays !== null && item.status === "active" && (
            <div className={`flex items-center gap-1 font-semibold ${getExpiryTextColor()}`}>
              <ClockIcon size={12} />
              <span>{getExpiryText()}</span>
            </div>
          )}
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-slate-100 px-4 py-3 space-y-2">
          <div className="grid grid-cols-3 gap-x-4 gap-y-2 text-xs">
            {/* 第一排：购入日期 | 购入价格 | — */}
            {item.purchaseDate ? (
              <div>
                <span className="text-slate-400">购入日期：</span>
                <span className="text-slate-700">{formatDate(item.purchaseDate)}</span>
              </div>
            ) : (
              <span />
            )}
            {item.purchasePrice ? (
              <div>
                <span className="text-slate-400">购入价格：</span>
                <span className="text-slate-700 font-semibold">¥{item.purchasePrice.toFixed(2)}</span>
              </div>
            ) : (
              <span />
            )}
            <span />

            {/* 第二排：生产日期 | 未开封保质期 | 未开封过期日 */}
            {item.productionDate ? (
              <div>
                <span className="text-slate-400">生产日期：</span>
                <span className="text-slate-700">{formatDate(item.productionDate)}</span>
              </div>
            ) : (
              <span />
            )}
            {item.shelfLifeMonths > 0 ? (
              <div>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <SealedBoxIcon size={10} />未开封保质期：
                </span>
                <span className="text-slate-700">{item.shelfLifeMonths} 个月</span>
              </div>
            ) : (
              <span />
            )}
            {item.sealedExpiryDate ? (
              <div>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <SealedBoxIcon size={10} />未开封过期日：
                </span>
                <span className="text-slate-700">{formatDate(item.sealedExpiryDate)}</span>
              </div>
            ) : (
              <span />
            )}

            {/* 第三排：开封日期 | 开封保质期 | 开封过期日 */}
            {item.openedDate ? (
              <div>
                <span className="text-slate-400">开封日期：</span>
                <span className="text-slate-700">{formatDate(item.openedDate)}</span>
              </div>
            ) : (
              <span />
            )}
            {item.openedExpiryMonths > 0 ? (
              <div>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <OpenBoxIcon size={10} />开封保质期：
                </span>
                <span className="text-slate-700">{item.openedExpiryMonths} 个月</span>
              </div>
            ) : (
              <span />
            )}
            {openedExpiryDateStr ? (
              <div>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <OpenBoxIcon size={10} />开封过期日：
                </span>
                <span className="text-slate-700">{openedExpiryDateStr}</span>
              </div>
            ) : (
              <span />
            )}
          </div>

          {/* 智能小贴士 */}
          {tip && item.status === "active" && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 mt-2">
              <div className="flex items-start gap-2">
                <LightbulbIcon size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs leading-relaxed text-amber-800">{tip}</p>
              </div>
            </div>
          )}

          {/* 再利用建议（仅改造间） */}
          {repurposeTip && isInRepurpose && (
            <div className="rounded-lg bg-violet-50 border border-violet-200 p-3 mt-2">
              <div className="flex items-start gap-2">
                <LightbulbIcon size={14} className="text-violet-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs leading-relaxed text-violet-800">{repurposeTip}</p>
              </div>
            </div>
          )}

          {/* Action buttons */}
          {showActions && (
            <div className="flex gap-2 pt-2">
              {item.status === "active" && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); onConsume(item.id); }}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700 transition-colors cursor-pointer"
                  >
                    <CheckCircleIcon size={14} />
                    消耗完毕
                  </button>
                  {expiryStatus === "expired" && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); onDiscard(item.id); }}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 transition-colors cursor-pointer"
                      >
                        <TrashIcon size={14} />
                        丢弃
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onRepurpose(item.id); }}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700 transition-colors cursor-pointer"
                      >
                        <WrenchIcon size={14} />
                        改造
                      </button>
                    </>
                  )}
                  {expiryStatus === "warning" && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); onDiscard(item.id); }}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 transition-colors cursor-pointer"
                      >
                        <TrashIcon size={14} />
                        丢弃
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onRepurpose(item.id); }}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700 transition-colors cursor-pointer"
                      >
                        <WrenchIcon size={14} />
                        改造
                      </button>
                    </>
                  )}
                </>
              )}
              {isInTrash && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); onRestore(item.id); }}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-slate-600 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    <UndoIcon size={14} />
                    恢复至库存
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onRepurpose(item.id); }}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700 transition-colors cursor-pointer"
                  >
                    <WrenchIcon size={14} />
                    移到改造间
                  </button>
                </>
              )}
              {isInRepurpose && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); onRestore(item.id); }}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-slate-600 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    <UndoIcon size={14} />
                    恢复至库存
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDiscard(item.id); }}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 transition-colors cursor-pointer"
                  >
                    <TrashIcon size={14} />
                    移到垃圾桶
                  </button>
                </>
              )}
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
            确定要将「{item.name}」彻底删除吗？删除后将无法恢复。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction
            className="bg-red-600 hover:bg-red-700"
            onClick={() => onDelete(item.id)}
          >
            确认删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
