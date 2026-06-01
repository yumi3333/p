export type ItemCategory = "护肤品" | "化妆品" | "食物" | "药品" | "日用品" | "其他";

export const DEFAULT_CATEGORIES: ItemCategory[] = ["护肤品", "化妆品", "食物", "药品", "日用品", "其他"];

/** 运行时可变分类顺序（从 localStorage 读取） */
export function getCategories(): ItemCategory[] {
  try {
    const raw = localStorage.getItem("jia-dang-category-order");
    if (raw) {
      const parsed = JSON.parse(raw) as ItemCategory[];
      if (Array.isArray(parsed) && parsed.length === DEFAULT_CATEGORIES.length) {
        return parsed;
      }
    }
  } catch {}
  return [...DEFAULT_CATEGORIES];
}

export function saveCategories(order: ItemCategory[]) {
  localStorage.setItem("jia-dang-category-order", JSON.stringify(order));
}

export const CATEGORIES = DEFAULT_CATEGORIES;

export const CATEGORY_ICONS: Record<ItemCategory, string> = {
  护肤品: "droplets",
  化妆品: "palette",
  食物: "utensils",
  药品: "pill",
  日用品: "home",
  其他: "package",
};

export const CATEGORY_COLORS: Record<ItemCategory, string> = {
  护肤品: "bg-emerald-100 text-emerald-700 border-emerald-300",
  化妆品: "bg-pink-100 text-pink-700 border-pink-300",
  食物: "bg-amber-100 text-amber-700 border-amber-300",
  药品: "bg-blue-100 text-blue-700 border-blue-300",
  日用品: "bg-violet-100 text-violet-700 border-violet-300",
  其他: "bg-slate-100 text-slate-700 border-slate-300",
};

export const CATEGORY_DOT_COLORS: Record<ItemCategory, string> = {
  护肤品: "bg-emerald-500",
  化妆品: "bg-pink-500",
  食物: "bg-amber-500",
  药品: "bg-blue-500",
  日用品: "bg-violet-500",
  其他: "bg-slate-500",
};

export type ItemStatus = "active" | "consumed" | "discarded" | "repurposed";

/** 入库方案类型 */
export type EntryMode = "normal" | "batch" | "quick";

export interface Item {
  id: string;
  name: string;
  category: ItemCategory;
  productionDate: string; // 生产日期
  shelfLifeMonths: number; // 保质时长（月数）
  sealedExpiryDate: string; // 未开封保质期（到期日），系统自动计算，用户可手动修改
  openedExpiryMonths: number; // 开封后保质期（月数）
  openedDate: string | null; // 开封日期
  purchaseDate: string; // 购入日期
  purchasePrice: number | null; // 购入价格
  notes: string;
  status: ItemStatus;
  createdAt: string;
  /** 同商品批次分组 ID，同商品多条记录共享同一个 groupId */
  groupId?: string;
  /** 批次序号（从 1 开始） */
  batchIndex?: number;
}

// 智能小贴士：按类别和关键词匹配
export interface TipEntry {
  keywords: string[];
  category: ItemCategory | "all";
  tip: string;
}
