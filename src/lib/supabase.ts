import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { ItemStatus, ItemCategory } from "@/types/item";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabaseDisabled = false;
let _supabase: SupabaseClient | null = null;

if (supabaseUrl && supabaseAnonKey && supabaseUrl !== "https://your-project-id.supabase.co") {
  _supabase = createClient(supabaseUrl, supabaseAnonKey);
} else {
  supabaseDisabled = true;
  console.warn("Supabase 未配置，使用本地存储模式");
}

/**
 * 获取或创建一个绑定了 Clerk JWT 的 Supabase 客户端
 * 每次用 Clerk 的 getToken() 获取最新 token，用于 RLS
 */
export function getSupabase(getClerkToken?: () => Promise<string | null>): SupabaseClient | null {
  if (supabaseDisabled || !supabaseUrl || !supabaseAnonKey) return null;

  if (!getClerkToken) return _supabase;

  // 创建带 JWT 的客户端（用于 RLS 验证）
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: {
      headers: async () => {
        const token = await getClerkToken();
        return token ? { Authorization: `Bearer ${token}` } : {};
      },
    },
  });
}

/** 不带 JWT 的基础客户端（用于不需要 RLS 的场景，靠 app 层过滤） */
export const supabase = _supabase;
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
