import React, { useState, useCallback } from "react";
import type { Item, ItemCategory } from "@/types/item";
import { CATEGORIES, CATEGORY_COLORS } from "@/types/item";
import { XIcon, PencilIcon, DropletsIcon, LipstickIcon, UtensilsIcon, PillIcon, HomeIcon, PackageIcon, SealedBoxIcon, OpenBoxIcon } from "@/components/icons";
import { CuteDatePicker } from "@/components/CuteDatePicker";

interface EditItemFormProps {
  item: Item;
  onSave: (updates: Partial<Item>) => void;
  onClose: () => void;
  categoryOrder?: ItemCategory[];
}

function getCategoryIcon(cat: ItemCategory) {
  switch (cat) {
    case "护肤品": return DropletsIcon;
    case "化妆品": return LipstickIcon;
    case "食物": return UtensilsIcon;
    case "药品": return PillIcon;
    case "日用品": return HomeIcon;
    case "其他": return PackageIcon;
    default: return PackageIcon;
  }
}

export function EditItemForm({ item, onSave, onClose, categoryOrder }: EditItemFormProps) {
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState<ItemCategory>(item.category);
  const [productionDate, setProductionDate] = useState(item.productionDate);
  const [shelfLifeMonths, setShelfLifeMonths] = useState(item.shelfLifeMonths);
  const [sealedExpiryDate, setSealedExpiryDate] = useState(item.sealedExpiryDate);
  const [expiryDateAutoCalculated, setExpiryDateAutoCalculated] = useState(false);
  const [openedExpiryMonths, setOpenedExpiryMonths] = useState(item.openedExpiryMonths);
  const [openedDate, setOpenedDate] = useState(item.openedDate || "");
  const [purchaseDate, setPurchaseDate] = useState(item.purchaseDate);
  const [purchasePrice, setPurchasePrice] = useState(item.purchasePrice !== null ? String(item.purchasePrice) : "");
  const [notes, setNotes] = useState(item.notes);
  const [hasOpened, setHasOpened] = useState(!!item.openedDate);

  const autoCalculateExpiry = useCallback((prodDate: string, months: number) => {
    if (prodDate && months > 0) {
      const d = new Date(prodDate);
      d.setMonth(d.getMonth() + months);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      setSealedExpiryDate(`${y}-${m}-${day}`);
      setExpiryDateAutoCalculated(true);
    }
  }, []);

  const handleProductionDateChange = (date: string) => {
    setProductionDate(date);
    autoCalculateExpiry(date, shelfLifeMonths);
  };

  const handleShelfLifeChange = (months: number) => {
    setShelfLifeMonths(months);
    autoCalculateExpiry(productionDate, months);
  };

  const handleExpiryDateManualChange = (date: string) => {
    setSealedExpiryDate(date);
    setExpiryDateAutoCalculated(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    // 如果生产日期和保质期都有值，重新计算过期日（保证数据一致性）
    let finalSealedExpiryDate = sealedExpiryDate;
    if (productionDate && shelfLifeMonths > 0) {
      const d = new Date(productionDate);
      d.setMonth(d.getMonth() + shelfLifeMonths);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      finalSealedExpiryDate = `${y}-${m}-${day}`;
    }

    onSave({
      name: name.trim(),
      category,
      productionDate: productionDate || "",
      shelfLifeMonths: shelfLifeMonths || 0,
      sealedExpiryDate: finalSealedExpiryDate || "",
      openedExpiryMonths: openedExpiryMonths || 0,
      openedDate: hasOpened && openedDate ? openedDate : null,
      purchaseDate: purchaseDate || new Date().toISOString().split("T")[0],
      purchasePrice: purchasePrice ? parseFloat(purchasePrice) : null,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 rounded-t-2xl">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <PencilIcon size={18} />
            </div>
            <h2 className="text-lg font-bold text-slate-900">编辑物品</h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <XIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* 物品名称 */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              物品名称 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="如：资生堂红腰子精华"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
              required
            />
          </div>

          {/* 类别 */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">类别</label>
            <div className="grid grid-cols-3 gap-2">
              {(categoryOrder || CATEGORIES).map((cat) => {
                const CatIcon = getCategoryIcon(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      category === cat
                        ? `${CATEGORY_COLORS[cat]} border-current`
                        : "border-slate-200 text-slate-500 hover:border-slate-300"
                    }`}
                  >
                    <CatIcon size={16} />
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 购入日期 */}
          <div>
            <CuteDatePicker value={purchaseDate} onChange={setPurchaseDate} label="购入日期" />
          </div>

          {/* 购入价格 */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">购入价格 (¥)</label>
            <input
              type="number" step="0.01"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
              placeholder="如：299.00"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
            />
          </div>

          {/* 生产日期 */}
          <div>
            <CuteDatePicker
              value={productionDate}
              onChange={handleProductionDateChange}
              label="生产日期"
              hint="物品包装上标注的生产日期"
            />
          </div>

          {/* 保质时长 */}
          <div>
            <label className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 mb-1.5">
              <SealedBoxIcon size={14} />
              未开封保质期（月数）
            </label>
            <input
              type="number" value={shelfLifeMonths}
              onChange={(e) => handleShelfLifeChange(parseInt(e.target.value) || 0)}
              min="0" max="360"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
            />
            <p className="mt-1 text-xs text-slate-400">
              填写后系统将自动计算到期日
            </p>
          </div>

          {/* 未开封保质期 */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              <span className="inline-flex items-center gap-1">
                <SealedBoxIcon size={14} />未开封过期日
              </span>
              {expiryDateAutoCalculated && (
                <span className="ml-1.5 inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-normal text-blue-600">自动计算</span>
              )}
            </label>
            <CuteDatePicker
              value={sealedExpiryDate}
              onChange={handleExpiryDateManualChange}
              hint={expiryDateAutoCalculated ? "已根据生产日期和保质时长自动生成，你也可以手动修改" : "未开封状态下该物品的过期日期"}
            />
          </div>

          {/* 是否已开封 */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setHasOpened(!hasOpened)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${hasOpened ? "bg-slate-900" : "bg-slate-300"}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${hasOpened ? "translate-x-6" : "translate-x-1"}`} />
            </button>
            <label className="text-sm font-semibold text-slate-700">已开封</label>
          </div>

          {/* 开封保质期 */}
          <div>
            <label className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 mb-1.5">
              <OpenBoxIcon size={14} />
              开封保质期（月数）
            </label>
            <input
              type="number" value={openedExpiryMonths}
              onChange={(e) => setOpenedExpiryMonths(parseInt(e.target.value) || 0)}
              min="0" max="120"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
            />
            <p className="mt-1 text-xs text-slate-400">例如护肤品开封后通常 6-12 个月内用完</p>
          </div>

          {/* 开封日期 */}
          {hasOpened && (
            <div>
              <CuteDatePicker value={openedDate} onChange={setOpenedDate} label="开封日期" />
            </div>
          )}

          {/* 备注 */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">备注</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="如：购于三亚免税店"
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors resize-none"
            />
          </div>

          {/* 提交 */}
          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            保存修改
          </button>
        </form>
      </div>
    </div>
  );
}
