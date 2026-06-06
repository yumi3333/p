import { useState, useEffect, useCallback } from "react";
import type { Item, ItemStatus } from "@/types/item";
import { formatDate } from "@/lib/utils";
import { supabase, isSupabaseAvailable } from "@/lib/supabase";
import type { ItemRow } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

const STORAGE_PREFIX = "jia-dang-items";

function storageKey(userId: string): string {
  return `${STORAGE_PREFIX}_${userId}`;
}

// ── 本地存储辅助 ──
function loadFromLocal(userId: string): Item[] {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? (JSON.parse(raw) as Item[]) : [];
  } catch {
    return [];
  }
}
function saveToLocal(userId: string, items: Item[]) {
  localStorage.setItem(storageKey(userId), JSON.stringify(items));
}

// ── Supabase ↔ Item 转换 ──
function rowToItem(row: ItemRow): Item {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    productionDate: row.production_date || "",
    shelfLifeMonths: row.shelf_life_months || 0,
    sealedExpiryDate: row.sealed_expiry_date || "",
    openedExpiryMonths: row.opened_expiry_months || 0,
    openedDate: row.opened_date,
    purchaseDate: row.purchase_date || "",
    purchasePrice: row.purchase_price,
    notes: row.notes || "",
    status: row.status,
    createdAt: row.created_at,
    groupId: row.group_id || undefined,
    batchIndex: row.batch_index ?? undefined,
  };
}

function itemToRow(item: Omit<Item, "id" | "createdAt"> & { id?: string; createdAt?: string }) {
  return {
    name: item.name,
    category: item.category,
    status: item.status,
    production_date: item.productionDate,
    shelf_life_months: item.shelfLifeMonths,
    sealed_expiry_date: item.sealedExpiryDate,
    opened_expiry_months: item.openedExpiryMonths,
    opened_date: item.openedDate,
    purchase_date: item.purchaseDate,
    purchase_price: item.purchasePrice,
    notes: item.notes,
    group_id: item.groupId || null,
    batch_index: item.batchIndex ?? null,
  };
}

function generateId(): string {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function useItems() {
  const { user } = useAuth();
  const userId = user?.id || null;
  const [items, setItems] = useState<Item[]>([]);
  const [activeView, setActiveView] = useState<"inventory" | "trash" | "repurpose">("inventory");
  const [loading, setLoading] = useState(true);

  // 初始化加载
  useEffect(() => {
    async function loadItems() {
      if (!userId) {
        setItems([]);
        setLoading(false);
        return;
      }

      // 1. 尝试从 Supabase 云端加载
      if (isSupabaseAvailable && supabase) {
        setLoading(true);
        const { data, error } = await supabase
          .from("items")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        if (!error && data) {
          const cloudItems = (data as ItemRow[]).map(rowToItem);
          setItems(cloudItems);
          // 同时更新本地缓存
          saveToLocal(userId, cloudItems);
          setLoading(false);
          return;
        }
        if (error) {
          console.error("云端加载失败，回退本地:", error.message);
        }
      }

      // 2. 回退到本地存储
      setItems(loadFromLocal(userId));
      setLoading(false);
    }
    loadItems();
  }, [userId]);

  const addItem = useCallback(
    async (item: Omit<Item, "id" | "status" | "createdAt" | "productionDate" | "shelfLifeMonths"> & {
      productionDate?: string; shelfLifeMonths?: number; groupId?: string; batchIndex?: number;
    }) => {
      if (!userId) return;

      const now = new Date().toISOString();
      const newId = generateId();

      // 云端优先
      if (isSupabaseAvailable && supabase) {
        const newRow = {
          ...itemToRow({ ...item, status: "active" } as Item),
          user_id: userId,
        };
        const { data, error } = await supabase
          .from("items")
          .insert(newRow)
          .select()
          .single();
        if (!error && data) {
          setItems((prev) => [rowToItem(data as ItemRow), ...prev]);
          return;
        }
        console.error("云端添加失败:", error?.message);
      }

      // 本地回退
      const newItem: Item = {
        id: newId,
        name: item.name,
        category: item.category,
        productionDate: item.productionDate || "",
        shelfLifeMonths: item.shelfLifeMonths || 0,
        sealedExpiryDate: item.sealedExpiryDate || "",
        openedExpiryMonths: item.openedExpiryMonths || 0,
        openedDate: item.openedDate || null,
        purchaseDate: item.purchaseDate || "",
        purchasePrice: item.purchasePrice ?? null,
        notes: item.notes || "",
        status: "active" as ItemStatus,
        createdAt: now,
        groupId: item.groupId,
        batchIndex: item.batchIndex,
      };
      setItems((prev) => {
        const updated = [newItem, ...prev];
        saveToLocal(userId, updated);
        return updated;
      });
    },
    [userId]
  );

  const updateItemStatus = useCallback(
    async (id: string, status: ItemStatus) => {
      if (!userId) return;

      if (isSupabaseAvailable && supabase) {
        const { error } = await supabase
          .from("items")
          .update({ status })
          .eq("id", id)
          .eq("user_id", userId);
        if (!error) {
          setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
          return;
        }
        console.error("云端更新状态失败:", error.message);
      }

      // 本地回退
      setItems((prev) => {
        const updated = prev.map((i) => (i.id === id ? { ...i, status } : i));
        saveToLocal(userId, updated);
        return updated;
      });
    },
    [userId]
  );

  const updateItem = useCallback(
    async (id: string, updates: Partial<Omit<Item, "id" | "createdAt" | "status">>) => {
      if (!userId) return;

      if (isSupabaseAvailable && supabase) {
        const dbUpdates: Record<string, unknown> = {};
        if (updates.name !== undefined) dbUpdates.name = updates.name;
        if (updates.category !== undefined) dbUpdates.category = updates.category;
        if (updates.productionDate !== undefined) dbUpdates.production_date = updates.productionDate;
        if (updates.shelfLifeMonths !== undefined) dbUpdates.shelf_life_months = updates.shelfLifeMonths;
        if (updates.sealedExpiryDate !== undefined) dbUpdates.sealed_expiry_date = updates.sealedExpiryDate;
        if (updates.openedExpiryMonths !== undefined) dbUpdates.opened_expiry_months = updates.openedExpiryMonths;
        if (updates.openedDate !== undefined) dbUpdates.opened_date = updates.openedDate;
        if (updates.purchaseDate !== undefined) dbUpdates.purchase_date = updates.purchaseDate;
        if (updates.purchasePrice !== undefined) dbUpdates.purchase_price = updates.purchasePrice;
        if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
        if (updates.groupId !== undefined) dbUpdates.group_id = updates.groupId;
        if (updates.batchIndex !== undefined) dbUpdates.batch_index = updates.batchIndex;

        const { error } = await supabase
          .from("items")
          .update(dbUpdates)
          .eq("id", id)
          .eq("user_id", userId);
        if (!error) {
          setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...updates } : i)));
          return;
        }
        console.error("云端更新失败:", error.message);
      }

      // 本地回退
      setItems((prev) => {
        const updated = prev.map((i) => (i.id === id ? { ...i, ...updates } : i));
        saveToLocal(userId, updated);
        return updated;
      });
    },
    [userId]
  );

  const deleteItem = useCallback(
    async (id: string) => {
      if (!userId) return;

      if (isSupabaseAvailable && supabase) {
        const { error } = await supabase
          .from("items")
          .delete()
          .eq("id", id)
          .eq("user_id", userId);
        if (!error) {
          setItems((prev) => prev.filter((i) => i.id !== id));
          return;
        }
        console.error("云端删除失败:", error.message);
      }

      // 本地回退
      setItems((prev) => {
        const updated = prev.filter((i) => i.id !== id);
        saveToLocal(userId, updated);
        return updated;
      });
    },
    [userId]
  );

  const getFilteredItems = useCallback(() => {
    if (activeView === "trash") return items.filter((i) => i.status === "discarded");
    if (activeView === "repurpose") return items.filter((i) => i.status === "repurposed");
    return items.filter((i) => i.status === "active");
  }, [items, activeView]);

  const getExpiryStatus = useCallback((item: Item): "safe" | "warning" | "expired" | "consumed" | "unknown" => {
    if (item.status === "consumed") return "consumed";
    if (item.status === "discarded" || item.status === "repurposed") return "expired";

    let targetDate: Date | null = null;
    if (item.openedDate) {
      const opened = new Date(item.openedDate);
      const openedExpiry = new Date(opened);
      openedExpiry.setMonth(openedExpiry.getMonth() + item.openedExpiryMonths);
      if (item.sealedExpiryDate) {
        const sealed = new Date(item.sealedExpiryDate);
        targetDate = openedExpiry < sealed ? openedExpiry : sealed;
      } else {
        targetDate = openedExpiry;
      }
    } else if (item.sealedExpiryDate) {
      targetDate = new Date(item.sealedExpiryDate);
    }
    if (!targetDate) return "unknown";

    const diffDays = Math.ceil((targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return "expired";
    if (diffDays <= 30) return "warning";
    return "safe";
  }, []);

  const getExpiryDays = useCallback((item: Item): number | null => {
    let targetDate: Date | null = null;
    if (item.openedDate) {
      const opened = new Date(item.openedDate);
      const openedExpiry = new Date(opened);
      openedExpiry.setMonth(openedExpiry.getMonth() + item.openedExpiryMonths);
      if (item.sealedExpiryDate) {
        const sealed = new Date(item.sealedExpiryDate);
        targetDate = openedExpiry < sealed ? openedExpiry : sealed;
      } else {
        targetDate = openedExpiry;
      }
    } else if (item.sealedExpiryDate) {
      targetDate = new Date(item.sealedExpiryDate);
    }
    if (!targetDate) return null;
    return Math.ceil((targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  }, []);

  const getExpiryDate = useCallback((item: Item): string | null => {
    let targetDate: Date | null = null;
    if (item.openedDate) {
      const opened = new Date(item.openedDate);
      const openedExpiry = new Date(opened);
      openedExpiry.setMonth(openedExpiry.getMonth() + item.openedExpiryMonths);
      if (item.sealedExpiryDate) {
        const sealed = new Date(item.sealedExpiryDate);
        targetDate = openedExpiry < sealed ? openedExpiry : sealed;
      } else {
        targetDate = openedExpiry;
      }
    } else if (item.sealedExpiryDate) {
      targetDate = new Date(item.sealedExpiryDate);
    }
    return targetDate ? formatDate(targetDate) : null;
  }, []);

  return {
    items, loading, addItem, updateItem, updateItemStatus, deleteItem,
    activeView, setActiveView, getFilteredItems,
    getExpiryStatus, getExpiryDays, getExpiryDate,
  };
}
