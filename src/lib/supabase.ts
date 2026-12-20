import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// 專案唯一建立 Supabase client 的地方。只用 anon key（放環境變數），service_role 絕不能進前端。
let client: SupabaseClient | null = null;

export class SupabaseNotConfigured extends Error {
  constructor() {
    super('小隊功能尚未設定（缺少 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY）');
  }
}

/** 延遲建立：沒設環境變數時，M1 的測驗與角色卡仍可正常使用。 */
export function supabase(): SupabaseClient {
  if (client) return client;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new SupabaseNotConfigured();
  client = createClient(url, key);
  return client;
}
