-- 在 Supabase SQL Editor 中运行以下 SQL 来初始化数据库

-- 创建物品表
CREATE TABLE IF NOT EXISTS items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '日用品',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'discarded', 'repurposed', 'consumed')),
  production_date TEXT NOT NULL DEFAULT '',
  shelf_life_months INTEGER NOT NULL DEFAULT 0,
  sealed_expiry_date TEXT NOT NULL DEFAULT '',
  opened_expiry_months INTEGER NOT NULL DEFAULT 0,
  opened_date TEXT,
  purchase_date TEXT NOT NULL DEFAULT '',
  purchase_price NUMERIC,
  notes TEXT NOT NULL DEFAULT '',
  group_id TEXT,
  batch_index INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_items_user_id ON items(user_id);
CREATE INDEX IF NOT EXISTS idx_items_status ON items(user_id, status);
CREATE INDEX IF NOT EXISTS idx_items_group_id ON items(user_id, group_id);

-- 启用 Row Level Security
ALTER TABLE items ENABLE ROW LEVEL SECURITY;

-- RLS 策略：用户只能看到自己的物品
CREATE POLICY "用户读取自己的物品"
  ON items FOR SELECT
  USING (auth.uid() = user_id);

-- RLS 策略：用户只能插入自己的物品
CREATE POLICY "用户插入自己的物品"
  ON items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS 策略：用户只能更新自己的物品
CREATE POLICY "用户更新自己的物品"
  ON items FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS 策略：用户只能删除自己的物品
CREATE POLICY "用户删除自己的物品"
  ON items FOR DELETE
  USING (auth.uid() = user_id);
