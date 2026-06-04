import { useState, useEffect, useCallback } from "react";
import { Item, ItemStatus } from "@/types/item";
import { formatDate } from "@/lib/utils";

const STORAGE_KEY = "jia-dang-items";

function loadItems(): Item[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveItems(items: Item[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function useItems() {
  const [items, setItems] = useState<Item[]>(loadItems);
  const [activeView, setActiveView] = useState<"inventory" | "trash" | "repurpose">("inventory");

  useEffect(() => {
    saveItems(items);
  }, [items]);

  const addItem = useCallback((item: Omit<Item, "id" | "status" | "createdAt" | "productionDate" | "shelfLifeMonths"> & { productionDate?: string; shelfLifeMonths?: number; groupId?: string; batchIndex?: number }) => {
    const newItem: Item = {
      ...item,
      productionDate: item.productionDate || "",
      shelfLifeMonths: item.shelfLifeMonths || 0,
      groupId: item.groupId,
      batchIndex: item.batchIndex,
      id: crypto.randomUUID(),
      status: "active",
      createdAt: new Date().toISOString(),
    };
    setItems((prev) => [newItem, ...prev]);
  }, []);

  const updateItemStatus = useCallback((id: string, status: ItemStatus) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
  }, []);

  const updateItem = useCallback((id: string, updates: Partial<Omit<Item, "id" | "createdAt" | "status">>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...updates } : item)));
  }, []);

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const getFilteredItems = useCallback(() => {
    if (activeView === "trash") return items.filter((i) => i.status === "discarded");
    if (activeView === "repurpose") return items.filter((i) => i.status === "repurposed");
    // inventory: only active items (consumed items are shown in the consumed modal)
    return items.filter((i) => i.status === "active");
  }, [items, activeView]);

  const getExpiryStatus = useCallback((item: Item): "safe" | "warning" | "expired" | "consumed" | "unknown" => {
    if (item.status === "consumed") return "consumed";
    if (item.status === "discarded") return "expired";
    if (item.status === "repurposed") return "expired";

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

    const now = new Date();
    const diffDays = Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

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

    const now = new Date();
    return Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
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
    items,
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
  };
}
