import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { ItemStatus, ItemCategory } from "@/types/item";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabaseInstance: SupabaseClient | null = null;
let supabaseDisabled = false;

if (supabaseUrl && supabaseAnonKey && supabaseUrl !== "https://your-project-id.supabase.co") {
  supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
} else {
  supabaseDisabled = true;
  console.warn("Supabase 未配置，使用本地存储模式");
}

export const supabase = supabaseInstance;
export const isSupabaseAvailable = !supabaseDisabled;

// 数据库表行类型（蛇形命名，对应 columns）
export interface ItemRow {
  id: string;
  user_id: string;
  name: string;
  category: ItemCategory;
  status: ItemStatus;
  production_date: string;
  shelf_life_months: number;
  sealed_expiry_date: string;
  opened_expiry_months: number;
  opened_date: string | null;
  purchase_date: string;
  purchase_price: number | null;
  notes: string;
  group_id: string | null;
  batch_index: number | null;
  created_at: string;
}
