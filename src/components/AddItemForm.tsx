import React, { useState, useCallback } from "react";
import { ItemCategory, CATEGORIES, CATEGORY_COLORS, EntryMode } from "@/types/item";
import { XIcon, PlusIcon, DropletsIcon, LipstickIcon, UtensilsIcon, PillIcon, HomeIcon, PackageIcon, ClipboardIcon, SealedBoxIcon, OpenBoxIcon } from "@/components/icons";
import { CuteDatePicker } from "@/components/CuteDatePicker";

interface AddItemFormProps {
  onAdd: (item: {
    name: string;
    category: ItemCategory;
    productionDate: string;
    shelfLifeMonths: number;
    sealedExpiryDate: string;
    openedExpiryMonths: number;
    openedDate: string | null;
    purchaseDate: string;
    purchasePrice: number | null;
    notes: string;
    groupId?: string;
    batchIndex?: number;
  }) => void;
  onClose: () => void;
  categoryOrder?: ItemCategory[];
}

/** 方案2：单批次行数据（保质期从共用字段取，不重复录入） */
interface BatchRow {
  productionDate: string;
  sealedExpiryDate: string;
  expiryDateAutoCalculated: boolean;
}

export function AddItemForm({ onAdd, onClose, categoryOrder }: AddItemFormProps) {
  // ========== 通用状态 ==========
  const [entryMode, setEntryMode] = useState<EntryMode>("normal");

  const [name, setName] = useState("");
  const [category, setCategory] = useState<ItemCategory>("护肤品");
  const [productionDate, setProductionDate] = useState("");
  const [shelfLifeMonths, setShelfLifeMonths] = useState(0);
  const [sealedExpiryDate, setSealedExpiryDate] = useState("");
  const [expiryDateAutoCalculated, setExpiryDateAutoCalculated] = useState(false);
  const [openedExpiryMonths, setOpenedExpiryMonths] = useState(6);
  const [openedDate, setOpenedDate] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [notes, setNotes] = useState("");
  const [hasOpened, setHasOpened] = useState(false);

  // ========== 方案2：批量批次 ==========
  const [batchCount, setBatchCount] = useState(2);
  const [batchRows, setBatchRows] = useState<BatchRow[]>([
    { productionDate: "", sealedExpiryDate: "", expiryDateAutoCalculated: false },
    { productionDate: "", sealedExpiryDate: "", expiryDateAutoCalculated: false },
  ]);

  // ========== 方案3：快速叠加 ==========
  const [quickBatchSize, setQuickBatchSize] = useState(1);

  // ========== 自动计算到期日 ==========
  const autoCalculateExpiry = useCallback((prodDate: string, months: number) => {
    if (prodDate && months > 0) {
      const d = new Date(prodDate);
      d.setMonth(d.getMonth() + months);
      const calculated = d.toISOString().split("T")[0];
      setSealedExpiryDate(calculated);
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

  // ========== 方案2：批次行操作 ==========
  const updateBatchCount = (count: number) => {
    const n = Math.max(1, Math.min(50, count));
    setBatchCount(n);
    setBatchRows((prev) => {
      if (n > prev.length) {
        const add: BatchRow[] = Array.from({ length: n - prev.length }, () => ({
          productionDate: "",
          sealedExpiryDate: "",
          expiryDateAutoCalculated: false,
        }));
        return [...prev, ...add];
      }
      return prev.slice(0, n);
    });
  };

  const updateBatchRow = (index: number, field: keyof BatchRow, value: string | number | boolean) => {
    setBatchRows((prev) => {
      const next = [...prev];
      const row = { ...next[index] };
      if (field === "productionDate") {
        row.productionDate = value as string;
        if (row.productionDate && shelfLifeMonths > 0) {
          const d = new Date(row.productionDate);
          d.setMonth(d.getMonth() + shelfLifeMonths);
          row.sealedExpiryDate = d.toISOString().split("T")[0];
          row.expiryDateAutoCalculated = true;
        }
      } else if (field === "sealedExpiryDate") {
        row.sealedExpiryDate = value as string;
        row.expiryDateAutoCalculated = false;
      }
      next[index] = row;
      return next;
    });
  };

  // ========== 类别图标 ==========
  const getCategoryIcon = (cat: ItemCategory) => {
    switch (cat) {
      case "护肤品": return DropletsIcon;
      case "化妆品": return LipstickIcon;
      case "食物": return UtensilsIcon;
      case "药品": return PillIcon;
      case "日用品": return HomeIcon;
      default: return PackageIcon;
    }
  };

  // ========== 提交处理 ==========
  const buildItemData = (
    prodDate: string,
    slMonths: number,
    sealedExpiry: string,
    groupId?: string,
    batchIdx?: number,
  ) => ({
    name: name.trim(),
    category,
    productionDate: prodDate || "",
    shelfLifeMonths: slMonths || 0,
    sealedExpiryDate: sealedExpiry || "",
    openedExpiryMonths: openedExpiryMonths || 0,
    openedDate: hasOpened && openedDate ? openedDate : null,
    purchaseDate: purchaseDate || new Date().toISOString().split("T")[0],
    purchasePrice: purchasePrice ? parseFloat(purchasePrice) : null,
    notes: notes.trim(),
    groupId,
    batchIndex: batchIdx,
  });

  const handleNormalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(buildItemData(productionDate, shelfLifeMonths, sealedExpiryDate));
    onClose();
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const groupId = crypto.randomUUID();
    batchRows.forEach((row, idx) => {
      if (!row.productionDate && !row.sealedExpiryDate) return;
      onAdd(buildItemData(row.productionDate, shelfLifeMonths, row.sealedExpiryDate, groupId, idx + 1));
    });
    onClose();
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    // 一次性批量提交
    const groupId = crypto.randomUUID();
    for (let i = 0; i < quickBatchSize; i++) {
      onAdd(buildItemData(productionDate, shelfLifeMonths, sealedExpiryDate, groupId, i + 1));
    }
    onClose();
  };

  // ========== 渲染：入库方案选择 ==========
  const renderModeSelector = () => (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-700">入库方案</label>
      <div className="grid grid-cols-3 gap-2">
        {([
          { mode: "normal" as EntryMode, label: "普通入库", desc: "单件录入", icon: PlusIcon },
          { mode: "batch" as EntryMode, label: "批量模板", desc: "同商品多批次", icon: ClipboardIcon },
          { mode: "quick" as EntryMode, label: "快速叠加", desc: "同批次连续录入", icon: PackageIcon },
        ]).map(({ mode, label, desc, icon: Icon }) => (
          <button
            key={mode}
            type="button"
            onClick={() => {
              setEntryMode(mode);
              if (mode === "batch") setBatchCount(2);
              if (mode === "quick") {
                setQuickBatchSize(1);
              }
            }}
            className={`rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
              entryMode === mode
                ? "border-slate-900 bg-slate-50 shadow-sm"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                entryMode === mode ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"
              }`}>
                <Icon size={14} />
              </div>
              <span className={`text-sm font-bold ${entryMode === mode ? "text-slate-900" : "text-slate-600"}`}>
                {label}
              </span>
            </div>
            <p className="text-xs text-slate-400 pl-9">{desc}</p>
          </button>
        ))}
      </div>
    </div>
  );

  // ========== 渲染：共用字段（名称、类别、开封等） ==========
  const renderCommonFields = () => (
    <>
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
    </>
  );

  // ========== 渲染：方案1 普通入库 ==========
  const renderNormalForm = () => (
    <>
      {renderCommonFields()}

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
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">保质时长（月数）</label>
        <input
          type="number" value={shelfLifeMonths}
          onChange={(e) => handleShelfLifeChange(parseInt(e.target.value) || 0)}
          min="0" max="360"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
        />
        <p className="mt-1 text-xs text-slate-400">
          填写后系统将自动计算到期日
          {productionDate && shelfLifeMonths > 0 && (
            <span className="text-slate-500 ml-1">（{productionDate} + {shelfLifeMonths}个月）</span>
          )}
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
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
          <span className="inline-flex items-center gap-1">
            <OpenBoxIcon size={14} />开封保质期
          </span>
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
        确认入库
      </button>
    </>
  );

  // ========== 渲染：方案2 批量模板 ==========
  const renderBatchForm = () => (
    <>
      {renderCommonFields()}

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

      {/* 保质时长（共用） */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">保质时长（月数）</label>
        <input
          type="number" value={shelfLifeMonths}
          onChange={(e) => handleShelfLifeChange(parseInt(e.target.value) || 0)}
          min="0" max="360"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
        />
        <p className="mt-1 text-xs text-slate-400">同商品保质期固定，各批次统一使用此值</p>
      </div>

      {/* 开封信息（共用） */}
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

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
          <span className="inline-flex items-center gap-1"><OpenBoxIcon size={14} />开封保质期</span>
        </label>
        <input
          type="number" value={openedExpiryMonths}
          onChange={(e) => setOpenedExpiryMonths(parseInt(e.target.value) || 0)}
          min="0" max="120"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
        />
      </div>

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

      {/* 多批次录入 */}
      <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/50 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-slate-700">多批次录入</span>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500">数量：</label>
            <input
              type="number"
              value={batchCount}
              onChange={(e) => updateBatchCount(parseInt(e.target.value) || 1)}
              min="1" max="50"
              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm text-center text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {batchRows.map((row, idx) => (
            <div key={idx} className="rounded-lg bg-white border border-slate-200 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white text-xs font-bold">
                  {idx + 1}
                </span>
                <span className="text-xs font-semibold text-slate-600">批次 {idx + 1}</span>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">生产日期</label>
                <CuteDatePicker
                  value={row.productionDate}
                  onChange={(d) => updateBatchRow(idx, "productionDate", d)}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  到期日（保质 {shelfLifeMonths || "?"} 个月）
                  {row.expiryDateAutoCalculated && (
                    <span className="ml-1 inline-flex items-center rounded-full bg-blue-100 px-1.5 py-0.5 text-xs text-blue-600">自动</span>
                  )}
                </label>
                <CuteDatePicker
                  value={row.sealedExpiryDate}
                  onChange={(d) => updateBatchRow(idx, "sealedExpiryDate", d)}
                  hint={row.productionDate && shelfLifeMonths > 0 ? `= ${row.productionDate} + ${shelfLifeMonths}个月` : "也可手动填写到期日"}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 提交 */}
      <button
        type="submit"
        className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
      >
        一键提交（{batchRows.length} 条记录）
      </button>
    </>
  );

  // ========== 渲染：方案3 快速叠加 ==========
  const renderQuickForm = () => (
    <>
      {renderCommonFields()}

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
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">保质时长（月数）</label>
        <input
          type="number" value={shelfLifeMonths}
          onChange={(e) => handleShelfLifeChange(parseInt(e.target.value) || 0)}
          min="0" max="360"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
        />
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
          hint={expiryDateAutoCalculated ? "已根据生产日期和保质时长自动生成" : "未开封状态下该物品的过期日期"}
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
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
          <span className="inline-flex items-center gap-1"><OpenBoxIcon size={14} />开封保质期</span>
        </label>
        <input
          type="number" value={openedExpiryMonths}
          onChange={(e) => setOpenedExpiryMonths(parseInt(e.target.value) || 0)}
          min="0" max="120"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
        />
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

      {/* 批量录入数量 */}
      <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/50 p-4 space-y-3">
        <span className="text-sm font-bold text-slate-700">同批次批量录入</span>
        <div className="flex items-center gap-3">
          <label className="text-sm text-slate-600 whitespace-nowrap">本次录入</label>
          <input
            type="number"
            value={quickBatchSize}
            onChange={(e) => setQuickBatchSize(Math.max(1, Math.min(50, parseInt(e.target.value) || 1)))}
            min="1" max="50"
            className="w-20 rounded-lg border border-slate-300 px-3 py-2 text-sm text-center text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <span className="text-sm text-slate-500">件</span>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          确认入库 {quickBatchSize} 件
        </button>
      </div>
    </>
  );

  // ========== 主渲染 ==========
  const handleFormSubmit = (e: React.FormEvent) => {
    if (entryMode === "batch") handleBatchSubmit(e);
    else if (entryMode === "quick") handleQuickSubmit(e);
    else handleNormalSubmit(e);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 rounded-t-2xl">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <PlusIcon size={18} />
            </div>
            <h2 className="text-lg font-bold text-slate-900">入库登记</h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <XIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
          {/* 方案选择器 */}
          {renderModeSelector()}

          {/* 分隔线 */}
          <div className="border-t border-slate-100" />

          {/* 根据方案渲染不同表单 */}
          {entryMode === "normal" && renderNormalForm()}
          {entryMode === "batch" && renderBatchForm()}
          {entryMode === "quick" && renderQuickForm()}
        </form>
      </div>
    </div>
  );
}
