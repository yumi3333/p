import React, { useState, useMemo } from "react";
import { useItems } from "@/hooks/use-items";
import { useAuth } from "@/contexts/AuthContext";
import { LoginPage } from "@/components/LoginPage";
import type { ItemCategory } from "@/types/item";
import { CATEGORY_COLORS, getCategories, saveCategories, DEFAULT_CATEGORIES } from "@/types/item";
import { AddItemForm } from "@/components/AddItemForm";
import { ItemCard } from "@/components/ItemCard";
import { GroupItemCard } from "@/components/GroupItemCard";
import { StatsPanel } from "@/components/StatsPanel";
import type { StatsFilterType } from "@/components/StatsPanel";
import {
  PackageIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  WrenchIcon,
  FilterIcon,
  ShoppingBagIcon,
  DropletsIcon,
  LipstickIcon,
  UtensilsIcon,
  PillIcon,
  HomeIcon,
  XIcon,
  GripVerticalIcon,
  CheckCircleIcon,
  UndoIcon,
  LogOutIcon,
  UserIcon,
} from "@/components/icons";
import "./App.css";

function AuthMenu() {
  const { user, signOut } = useAuth();
  const [showMenu, setShowMenu] = useState(false);

  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
      >
        <UserIcon size={14} />
        <span className="hidden sm:inline max-w-[80px] truncate">{user.email?.split("@")[0] || "用户"}</span>
      </button>
      {showMenu && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 w-44 rounded-xl border border-slate-200 bg-white shadow-lg py-1">
            <div className="px-3 py-2 border-b border-slate-100">
              <p className="text-xs font-medium text-slate-900 truncate">{user.email?.split("@")[0] || "用户"}</p>
              <p className="text-xs text-slate-400 truncate">{user.email}</p>
            </div>
            <button
              onClick={() => { signOut(); setShowMenu(false); }}
              className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOutIcon size={14} />
              退出登录
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function AppContent() {
  const {
    items,
    loading,
    addItem,
    updateItem,
    updateItemStatus,
    deleteItem,
    activeView,
    setActiveView,
    getFilteredItems,
    getExpiryStatus,
    getExpiryDays,
    getExpiryDate,
  } = useItems();

  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | "all">("all");
  const [sortBy, setSortBy] = useState<"expiry" | "name" | "date">("expiry");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [statsFilter, setStatsFilter] = useState<StatsFilterType>(null);
  const [showCategoryOrder, setShowCategoryOrder] = useState(false);
  const [showConsumedModal, setShowConsumedModal] = useState(false);
  const [editingItem, setEditingItem] = useState<(typeof items)[0] | null>(null);
  const [editingBatches, setEditingBatches] = useState<(typeof items)[0][] | null>(null);

  // 自定义分类顺序
  const [categoryOrder, setCategoryOrder] = useState<ItemCategory[]>(() => getCategories());

  // 已消耗物品列表
  const consumedItems = useMemo(
    () => items.filter((i) => i.status === "consumed"),
    [items]
  );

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

  // 获取活跃库存（active only，不含 consumed）
  const activeItems = useMemo(() => items.filter(i => i.status === "active"), [items]);

  // 按 stats 过滤
  const getStatsFilteredItems = (): typeof activeItems => {
    if (!statsFilter) return activeItems;
    const now = new Date();
    switch (statsFilter) {
      case "total":
        return activeItems;
      case "warning":
        return activeItems.filter((item) => {
          let targetDate: Date | null = null;
          if (item.openedDate) {
            const opened = new Date(item.openedDate);
            targetDate = new Date(opened);
            targetDate.setMonth(targetDate.getMonth() + item.openedExpiryMonths);
          } else if (item.sealedExpiryDate) {
            targetDate = new Date(item.sealedExpiryDate);
          }
          if (!targetDate) return false;
          const diffDays = Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          return diffDays > 0 && diffDays <= 30;
        });
      case "expired":
        return activeItems.filter((item) => {
          let targetDate: Date | null = null;
          if (item.openedDate) {
            const opened = new Date(item.openedDate);
            targetDate = new Date(opened);
            targetDate.setMonth(targetDate.getMonth() + item.openedExpiryMonths);
          } else if (item.sealedExpiryDate) {
            targetDate = new Date(item.sealedExpiryDate);
          }
          if (!targetDate) return false;
          const diffDays = Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          return diffDays <= 0;
        });
      case "consumed":
        return [];
      default:
        return activeItems;
    }
  };

  const baseItems = statsFilter ? getStatsFilteredItems() : getFilteredItems();

  const filteredItems = baseItems
    .filter((item) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!item.name.toLowerCase().includes(q) && !item.notes.toLowerCase().includes(q)) {
          return false;
        }
      }
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      let result = 0;
      switch (sortBy) {
        case "name":
          result = a.name.localeCompare(b.name, "zh");
          break;
        case "date":
          result = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case "expiry":
        default: {
          const daysA = getExpiryDays(a);
          const daysB = getExpiryDays(b);
          if (daysA === null && daysB === null) result = 0;
          else if (daysA === null) result = 1;
          else if (daysB === null) result = -1;
          else result = daysA - daysB;
          break;
        }
      }
      return sortOrder === "asc" ? result : -result;
    });

  const getViewTitle = () => {
    if (statsFilter === "consumed") return "已消耗物品";
    switch (activeView) {
      case "trash": return "垃圾桶";
      case "repurpose": return "改造间";
      default: return "库存管理";
    }
  };

  const getViewIcon = () => {
    if (statsFilter === "consumed") return CheckCircleIcon;
    switch (activeView) {
      case "trash": return TrashIcon;
      case "repurpose": return WrenchIcon;
      default: return ShoppingBagIcon;
    }
  };

  const ViewIcon = getViewIcon();

  const handleConsume = (id: string) => {
    updateItemStatus(id, "consumed");
  };

  const handleDiscard = (id: string) => {
    updateItemStatus(id, "discarded");
  };

  const handleDelete = (id: string) => {
    deleteItem(id);
  };

  const handleRepurpose = (id: string) => {
    updateItemStatus(id, "repurposed");
  };

  const handleRestore = (id: string) => {
    updateItemStatus(id, "active");
  };

  const handleToggleOpened = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const newOpenedDate = item.openedDate
      ? null
      : new Date().toISOString().split("T")[0];
    updateItem(id, { openedDate: newOpenedDate });
  };

  const showTrashActions = activeView === "trash";
  const showRepurposeActions = activeView === "repurpose";
  const showCardActions = activeView === "inventory" && !statsFilter;

  const handleEdit = (item: (typeof items)[0], batches?: (typeof items)[0][]) => {
    setEditingItem(item);
    setEditingBatches(batches || null);
  };

  const handleEditSave = (id: string, updates: {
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
  }) => {
    updateItem(id, updates);
  };

  const handleBatchEditSave = (updates: {
    name: string;
    category: ItemCategory;
    shelfLifeMonths: number;
    openedExpiryMonths: number;
    openedDate: string | null;
    purchaseDate: string;
    purchasePrice: number | null;
    notes: string;
  }, batchUpdates: { id: string; productionDate: string; sealedExpiryDate: string; openedDate: string | null }[]) => {
    batchUpdates.forEach(({ id, productionDate, sealedExpiryDate, openedDate }) => {
      updateItem(id, { ...updates, productionDate, sealedExpiryDate, openedDate });
    });
  };

  const handleStatsFilterClick = (type: StatsFilterType) => {
    if (type === "consumed") {
      setShowConsumedModal(true);
      return;
    }
    setStatsFilter(type);
    if (type) setActiveView("inventory");
  };

  // 分类顺序变更
  const handleCategoryOrderChange = (index: number, direction: "up" | "down") => {
    const newOrder = [...categoryOrder];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;
    [newOrder[index], newOrder[targetIndex]] = [newOrder[targetIndex], newOrder[index]];
    setCategoryOrder(newOrder);
    saveCategories(newOrder);
  };

  const handleResetCategoryOrder = () => {
    setCategoryOrder([...DEFAULT_CATEGORIES]);
    saveCategories([...DEFAULT_CATEGORIES]);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Loading overlay */}
      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-slate-300 border-t-slate-900" />
            <p className="text-sm text-slate-500">加载数据中...</p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <PackageIcon size={22} />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 leading-tight">家当情报局</h1>
                <p className="text-xs text-slate-400">记录每一件家当</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <AuthMenu />
              <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer shadow-sm"
            >
              <PlusIcon size={16} />
              入库
            </button>
            </div>
          </div>

          {/* Navigation tabs */}
          <div className="flex gap-1 pb-2">
            <button
              onClick={() => { setActiveView("inventory"); setStatsFilter(null); }}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                activeView === "inventory" && !statsFilter
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              }`}
            >
              <ShoppingBagIcon size={16} />
              库存
            </button>
            <button
              onClick={() => { setActiveView("trash"); setStatsFilter(null); }}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                activeView === "trash"
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              }`}
            >
              <TrashIcon size={16} />
              垃圾桶
              {items.filter((i) => i.status === "discarded").length > 0 && (
                <span className="ml-1 rounded-full bg-red-500 px-1.5 py-0.5 text-xs text-white">
                  {items.filter((i) => i.status === "discarded").length}
                </span>
              )}
            </button>
            <button
              onClick={() => { setActiveView("repurpose"); setStatsFilter(null); }}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                activeView === "repurpose"
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              }`}
            >
              <WrenchIcon size={16} />
              改造间
              {items.filter((i) => i.status === "repurposed").length > 0 && (
                <span className="ml-1 rounded-full bg-violet-500 px-1.5 py-0.5 text-xs text-white">
                  {items.filter((i) => i.status === "repurposed").length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-6">
        {/* Stats - only show in inventory view */}
        {activeView === "inventory" && !statsFilter && (
          <div className="mb-6">
            <StatsPanel
              items={items}
              activeFilter={statsFilter}
              onFilterClick={handleStatsFilterClick}
            />
          </div>
        )}

        {/* Stats filter banner */}
        {statsFilter && statsFilter !== "consumed" && (
          <div className="mb-4 flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5">
            <span className="text-sm font-semibold text-slate-700">
              {statsFilter === "total" ? "库存总量" : statsFilter === "warning" ? "临近过期" : "已过期"}
            </span>
            <span className="text-sm text-slate-500">({filteredItems.length} 件)</span>
            <button
              onClick={() => setStatsFilter(null)}
              className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-200 cursor-pointer"
            >
              <XIcon size={14} />
              清除筛选
            </button>
          </div>
        )}

        {/* View title */}
        <div className="mb-4 flex items-center gap-2">
          <ViewIcon size={20} className="text-slate-600" />
          <h2 className="text-lg font-bold text-slate-900">{getViewTitle()}</h2>
          <span className="text-sm text-slate-400">({filteredItems.length})</span>
        </div>

        {/* Search and filters */}
        <div className="mb-4 space-y-3">
          {/* Search bar */}
          <div className="relative">
            <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索物品名称或备注..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
            />
          </div>

          {/* Category filter chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <FilterIcon size={14} className="text-slate-400 flex-shrink-0" />
            <button
              onClick={() => setCategoryFilter("all")}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-all cursor-pointer ${
                categoryFilter === "all"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
              }`}
            >
              全部
            </button>
            {categoryOrder.map((cat) => {
              const CatIcon = getCategoryIcon(cat);
              return (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  title={cat}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                    categoryFilter === cat
                      ? `${CATEGORY_COLORS[cat]} border-current`
                      : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                  }`}
                >
                  <CatIcon size={14} />
                  {cat}
                </button>
              );
            })}
            {/* 自定义排序按钮 */}
            <button
              onClick={() => setShowCategoryOrder(!showCategoryOrder)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500 hover:border-slate-300 hover:text-slate-700 transition-colors cursor-pointer flex items-center gap-1"
              title="自定义分类排序"
            >
              <GripVerticalIcon size={12} />
              排序
            </button>
          </div>

          {/* 分类排序面板 */}
          {showCategoryOrder && (
            <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">拖拽调整分类顺序（主页面与入库板块同步）</span>
                <button
                  onClick={handleResetCategoryOrder}
                  className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  恢复默认
                </button>
              </div>
              <div className="space-y-1">
                {categoryOrder.map((cat, idx) => {
                  const CatIcon = getCategoryIcon(cat);
                  return (
                    <div key={cat} className="flex items-center gap-2 rounded-lg border border-slate-100 px-3 py-2">
                      <GripVerticalIcon size={14} className="text-slate-300 flex-shrink-0" />
                      <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${CATEGORY_COLORS[cat]}`}>
                        <CatIcon size={12} />
                        {cat}
                      </span>
                      <span className="flex-1" />
                      <button
                        onClick={() => handleCategoryOrderChange(idx, "up")}
                        disabled={idx === 0}
                        className="rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => handleCategoryOrderChange(idx, "down")}
                        disabled={idx === categoryOrder.length - 1}
                        className="rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        ↓
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sort options */}
          {activeView === "inventory" && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">排序：</span>
              {[
                { key: "expiry", label: "按过期时间" },
                { key: "name", label: "按名称" },
                { key: "date", label: "按入库时间" },
              ].map((option) => (
                <button
                  key={option.key}
                  onClick={() => setSortBy(option.key as typeof sortBy)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    sortBy === option.key
                      ? "bg-slate-200 text-slate-900"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  {option.label}
                </button>
              ))}
              <button
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
                title={sortOrder === "asc" ? "升序" : "降序"}
              >
                {sortOrder === "asc" ? "升序" : "降序"}
              </button>
            </div>
          )}
        </div>

        {/* Item list */}
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
              <PackageIcon size={32} className="text-slate-300" />
            </div>
            <h3 className="text-lg font-semibold text-slate-500">
              {statsFilter ? "没有匹配的物品" : "还没有物品"}
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              {statsFilter
                ? "点击「清除筛选」返回完整列表"
                : activeView === "inventory"
                ? "点击右上角「入库」按钮添加你的第一件物品"
                : activeView === "trash"
                ? "这里存放被丢弃的物品"
                : "这里存放被改造再利用的物品"}
            </p>
            {activeView === "inventory" && !statsFilter && (
              <button
                onClick={() => setShowAddForm(true)}
                className="mt-4 flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <PlusIcon size={16} />
                开始入库
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {(() => {
              // 分组：有 groupId 的按 groupId 分组，无 groupId 的单独成组
              const groups = new Map<string, typeof filteredItems>();
              const ungrouped: typeof filteredItems = [];

              for (const item of filteredItems) {
                if (item.groupId) {
                  const existing = groups.get(item.groupId);
                  if (existing) {
                    existing.push(item);
                  } else {
                    groups.set(item.groupId, [item]);
                  }
                } else {
                  ungrouped.push(item);
                }
              }

              const elements: React.ReactNode[] = [];

              // 渲染分组（有 groupId 的）
              groups.forEach((groupItems) => {
                // 按 batchIndex 排序
                groupItems.sort((a, b) => (a.batchIndex || 0) - (b.batchIndex || 0));
                elements.push(
                  <GroupItemCard
                    key={`group-${groupItems[0].groupId}`}
                    items={groupItems}
                    onConsume={handleConsume}
                    onDiscard={handleDiscard}
                    onDelete={handleDelete}
                    onRepurpose={handleRepurpose}
                    onRestore={handleRestore}
                    onEdit={handleEdit}
                    onToggleOpened={handleToggleOpened}
                    getExpiryStatus={getExpiryStatus}
                    getExpiryDays={getExpiryDays}
                    getExpiryDate={getExpiryDate}
                    showActions={
                      showCardActions ||
                      (showTrashActions && groupItems.some(i => i.status === "discarded")) ||
                      (showRepurposeActions && groupItems.some(i => i.status === "repurposed"))
                    }
                  />
                );
              });

              // 渲染独立物品（无 groupId 的）
              ungrouped.forEach((item) => {
                elements.push(
                  <ItemCard
                    key={item.id}
                    item={item}
                    onConsume={handleConsume}
                    onDiscard={handleDiscard}
                    onDelete={handleDelete}
                    onRepurpose={handleRepurpose}
                    onRestore={handleRestore}
                    onEdit={handleEdit}
                    onToggleOpened={handleToggleOpened}
                    expiryStatus={getExpiryStatus(item)}
                    expiryDays={getExpiryDays(item)}
                    expiryDate={getExpiryDate(item)}
                    showActions={
                      showCardActions ||
                      (showTrashActions && item.status === "discarded") ||
                      (showRepurposeActions && item.status === "repurposed")
                    }
                  />
                );
              });

              return elements;
            })()}
          </div>
        )}

      </main>

      {/* Add item modal */}
      {showAddForm && (
        <AddItemForm
          onAdd={addItem}
          onClose={() => setShowAddForm(false)}
          categoryOrder={categoryOrder}
        />
      )}

      {/* Edit item modal */}
      {editingItem && (
        <AddItemForm
          onAdd={addItem}
          onClose={() => { setEditingItem(null); setEditingBatches(null); }}
          categoryOrder={categoryOrder}
          initialData={editingItem}
          onEdit={handleEditSave}
          editBatches={editingBatches || undefined}
          onBatchEdit={handleBatchEditSave}
        />
      )}

      {/* 已消耗物品模态框 */}
      {showConsumedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-600 text-white">
                  <CheckCircleIcon size={18} />
                </div>
                <h2 className="text-lg font-bold text-slate-900">已消耗物品</h2>
                <span className="text-sm text-slate-400">({consumedItems.length})</span>
              </div>
              <button
                onClick={() => setShowConsumedModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <XIcon size={18} />
              </button>
            </div>
            <div className="overflow-y-auto p-6 space-y-2">
              {consumedItems.length === 0 ? (
                <p className="text-center text-sm text-slate-400 py-8">暂无已消耗物品</p>
              ) : (
                consumedItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50/50 p-3">
                    <div className="flex items-center gap-2 min-w-0">
                      {(() => {
                        const CIcon = getCategoryIcon(item.category);
                        return <CIcon size={14} className="text-green-600 flex-shrink-0" />;
                      })()}
                      <span className="text-sm font-medium text-slate-700 truncate">{item.name}</span>
                      {item.batchIndex && (
                        <span className="text-xs text-slate-400">批次{item.batchIndex}</span>
                      )}
                    </div>
                    <button
                      onClick={() => { handleRestore(item.id); }}
                      className="flex items-center gap-1 rounded-lg bg-slate-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700 transition-colors cursor-pointer flex-shrink-0"
                    >
                      <UndoIcon size={12} />
                      移回库存
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto max-w-5xl px-4 py-4 text-center text-xs text-slate-400">
          家当情报局 — 记录每一件家当，不浪费，不遗忘
        </div>
      </footer>
    </div>
  );
}

export default App;

// App 入口：Supabase 认证守卫，支持跳过登录
function App() {
  const { user, loading } = useAuth();
  const [skipLogin, setSkipLogin] = useState(() => localStorage.getItem("skipLogin") === "true");

  const handleSkipLogin = () => {
    localStorage.setItem("skipLogin", "true");
    setSkipLogin(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-slate-300 border-t-slate-900" />
          <p className="text-sm text-slate-500">加载中...</p>
        </div>
      </div>
    );
  }

  if (!user && !skipLogin) {
    return <LoginPage onSkipLogin={handleSkipLogin} />;
  }

  return <AppContent />;
}
