-- M2 資料庫（提案，尚未執行）
-- 來源：SPEC 第 10 節；標「改」的地方是我審查後建議調整的。
-- 執行前：在 Supabase 左上角確認專案名稱是 guild-quiz（新專案），再貼進 SQL Editor。
-- 回復方式見檔尾。

create table parties (
  id uuid primary key default gen_random_uuid(),
  code text unique not null check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  created_at timestamptz not null default now()
);

create table party_members (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references parties(id) on delete cascade,
  device_id text not null check (char_length(device_id) between 8 and 64),
  nickname text not null check (char_length(nickname) between 1 and 12),
  class_key text not null check (class_key in ('knight','healer','mage','rogue','bard','ranger')),
  -- 改：限制必須是物件且不超過 512 bytes，避免有人塞超大 JSON
  scores jsonb not null check (jsonb_typeof(scores) = 'object' and pg_column_size(scores) <= 512),
  created_at timestamptz not null default now(),
  unique (party_id, device_id)
);

create table runs (
  id uuid primary key default gen_random_uuid(),
  party_id uuid references parties(id) on delete set null,
  -- 改：限制 1～4 個，且每個都必須是合法職業
  class_keys text[] not null
    check (cardinality(class_keys) between 1 and 4
           and class_keys <@ array['knight','healer','mage','rogue','bard','ranger']),
  real_members int not null check (real_members between 1 and 4),
  wave_reached int not null check (wave_reached between 0 and 10),
  cleared boolean not null,
  created_at timestamptz not null default now()
);

-- 小隊上限 4 人
-- 改：(1) 先鎖住該小隊那一列，兩個人同時加入第 4、5 位時才不會雙雙通過；
--     (2) security definer：匿名身分沒有 update 權限，無法執行 for update，需用函式擁有者的權限；
--     (3) 固定 search_path，這是 security definer 函式的標準防護。
create function enforce_party_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.parties where id = new.party_id for update;
  if (select count(*) from public.party_members where party_id = new.party_id) >= 4 then
    raise exception '小隊已滿';
  end if;
  return new;
end $$;

create trigger party_limit before insert on party_members
  for each row execute function enforce_party_limit();

alter table parties enable row level security;
alter table party_members enable row level security;
alter table runs enable row level security;

create policy "anyone read parties" on parties for select to anon, authenticated using (true);
create policy "anyone create party" on parties for insert to anon, authenticated with check (true);
create policy "anyone read members" on party_members for select to anon, authenticated using (true);
create policy "anyone join" on party_members for insert to anon, authenticated with check (true);
create policy "anyone log run" on runs for insert to anon, authenticated with check (true);
-- 不開放 update / delete；runs 不開放前端讀取，統計由富毅在後台查詢。
-- 注意：前端寫入 runs 時不能加 .select()（沒有讀取權限會失敗）。

-- ============ 補充：資料表權限（實測後發現必須加）============
-- 新版 Supabase 專案不再自動把 public 資料表的權限給 anon；只有 RLS 政策不夠，會出現 42501 permission denied。
-- 只給最小權限：parties、party_members 可讀與新增，runs 只能新增；沒有 update / delete。
grant select, insert on parties, party_members to anon, authenticated;
grant insert on runs to anon, authenticated;
-- 回復：revoke all on parties, party_members, runs from anon, authenticated;

-- ============ 回復方式 ============
-- drop table runs, party_members, parties cascade;  （權限會跟著資料表一起消失）
-- drop function enforce_party_limit;
