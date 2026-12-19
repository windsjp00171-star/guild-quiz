# 冒險者公會：你的職業是？— SPEC v0.1

> 暫名，正式名稱上線前再定。repo 暫名 `guild-quiz`。
> 撰寫日期：2026-12-19
> 實作交給 Claude Code；數值都是初版，實際手感以試玩調整。

---

## 1. 一句話說明

用 8 題生活情境題測出你的 RPG 職業，得到一張 Q 版角色卡；把連結丟給朋友，朋友測完會加入你的冒險小隊，一起進入自動戰鬥，看你們能打到第幾波。

## 2. 目標與非目標

**目標**
- 主要目標是社群曝光：使用者分享時順便幫我們宣傳，方格子可以連載。
- 分享連結要能帶回新使用者：朋友必須測完才能入隊，入隊後的小隊更強。
- 畫面要好看：Q 版立繪加程式動畫和打擊感，結算卡有收藏感。
- 營運成本趨近於零：不用 AI API，計分和戰鬥全部寫在程式裡。

**第一版不做（非目標）**
- 登入、帳號
- 每日挑戰、排行榜（第二版再做）
- 世界王、回合制手動出招
- 玩家自選角色性別、換裝
- 音樂、音效（第二版再加）
- 付費、廣告

## 3. 使用流程

```
首頁 → 測驗 8 題 → 結果頁（角色卡＋分享）
                     ├→ 下載或分享角色卡
                     └→ 建立小隊 → 取得小隊連結 /p/ABC123 → 分享
朋友點開 /p/ABC123 → 看到小隊成員 → 測驗 → 自動入隊（最多 4 人）
小隊任何成員 → 「出發冒險」→ 自動戰鬥 → 戰績卡（可分享）→ 再挑戰 / 邀請更多隊友
```

- 不需要登入。用 localStorage 存一組 device_id，用來辨識「我」是小隊裡的哪一位。讀寫一律包在 try/catch 裡；讀不到就當成新的訪客。
- 自己一個人也能玩：小隊空位由「傭兵」補滿（見 6.3），但能力值比真人隊友弱。這就是邀請朋友的動機。

## 4. 職業（6 個）

| key | 名稱 | 現實中的你（結果頁文案方向） | 戰鬥定位 | 代表色 |
|---|---|---|---|---|
| knight | 騎士 | 責任扛在肩上，會保護身邊的人 | 坦克 | 藍、銀 |
| healer | 補師 | 細心照顧大家，團隊裡的安定力量 | 治療 | 白、金 |
| mage | 法師 | 愛思考、規劃周全 | 範圍傷害 | 紫、深藍 |
| rogue | 刺客 | 效率至上，快狠準 | 爆發、收頭 | 黑、紅 |
| bard | 吟遊詩人 | 氣氛擔當，有你在大家就有精神 | 全隊增益 | 橘、粉 |
| ranger | 遊俠 | 自由派，喜歡探索新東西 | 穩定遠程 | 綠、棕 |

每個職業在結果頁要有：
- 一句標語（10 字內）
- 一段 60～80 字的個性描述
- 「最佳拍檔」和「冤家」各一個職業（拿來寫分享文案用，例如「你的最佳拍檔是騎士，快去找一個！」）

文案由 Claude Code 依上表撰寫，富毅審稿。

## 5. 測驗

### 5.1 計分規則
- 8 題，每題 4 個選項。
- 每個選項的「主職業」+2 分，「副職業」+1 分。
- 最高分的職業就是結果。
- 平手的處理順序：(1) 比被選為主職業的次數；(2) 還平手就看第 8 題選項的主職業是否在平手名單裡，在的話選它；(3) 都不符合，就依 knight → healer → mage → rogue → bard → ranger 的順序取第一個。
- 六個職業的分數（滿分會不同）會正規化成 0～100，畫成結果卡上的六角能力圖。六個軸是：守護（騎士）、治癒（補師）、智慧（法師）、速度（刺客）、魅力（詩人）、探索（遊俠）。

### 5.2 題目（初稿）

| # | 題目 | A | B | C | D |
|---|---|---|---|---|---|
| 1 | 團隊專案突然出包，你第一個反應？ | 先站出來：「這我來扛。」〔騎士/補師〕 | 先確認大家還好嗎，安撫情緒〔補師/詩人〕 | 冷靜列出問題，找根本原因〔法師/遊俠〕 | 直接動手修最關鍵的那個點〔刺客/騎士〕 |
| 2 | 週末突然空出一整天？ | 去一個沒去過的地方走走〔遊俠/刺客〕 | 揪朋友去新開的店吃飯唱歌〔詩人/遊俠〕 | 在家看書、研究有興趣的東西〔法師/遊俠〕 | 把拖很久的待辦一口氣清掉〔刺客/法師〕 |
| 3 | 朋友傳訊息說心情很差？ | 直接打電話過去聽他說〔補師/騎士〕 | 約出來吃好吃的、逗他笑〔詩人/補師〕 | 直接幫他列出具體的解決步驟〔刺客/法師〕 | 「誰欺負你？我去處理。」〔騎士/刺客〕 |
| 4 | 團體旅遊時，你通常是？ | 行程表製作人〔法師/騎士〕 | 負責拍照、炒熱氣氛〔詩人/遊俠〕 | 自己脫隊去鑽小巷〔遊俠/刺客〕 | 大家的保母，暈車藥、OK 繃都帶了〔補師/騎士〕 |
| 5 | 大報告明天就要交了？ | 前一晚爆發，效率驚人〔刺客/詩人〕 | 早就照進度做完了〔騎士/法師〕 | 找朋友一起做，邊聊邊趕〔詩人/補師〕 | 邊做邊試新工具，順便學東西〔遊俠/法師〕 |
| 6 | 開會的時候，你最常是？ | 默默記下大家需要什麼，會後補位〔補師/法師〕 | 講個笑話打破僵局，然後推進下一項〔詩人/刺客〕 | 「所以結論是？」〔刺客/騎士〕 | 丟出沒人想到的新點子〔遊俠/詩人〕 |
| 7 | 玩遊戲時，你最享受的時刻？ | 擋住 Boss，讓隊友活下來〔騎士/補師〕 | 一招秒掉殘血的敵人〔刺客/遊俠〕 | 放出全場大招清怪〔法師/刺客〕 | 發現隱藏地圖或彩蛋〔遊俠/法師〕 |
| 8 | 朋友最常對你說哪句話？ | 「有你在就很安心。」〔騎士/補師〕 | 「跟你聊天好療癒。」〔補師/詩人〕 | 「你怎麼什麼都懂？」〔法師/遊俠〕 | 「沒有你就不好玩了。」〔詩人/遊俠〕 |

〔主職業/副職業〕只寫在程式設定檔裡，畫面上不顯示。選項的顯示順序每題隨機打亂。

### 5.3 平衡性驗證（已用程式算過）
假設 4^8 = 65,536 種作答組合出現的機率都一樣，結果分布是：
騎士 15.5%、補師 14.8%、法師 16.9%、刺客 19.6%、詩人 18.4%、遊俠 14.8%。
理想值是 16.7%，誤差可以接受。上線後用 runs 表的實際資料再調整題目。

驗證腳本要放進 repo 的 `scripts/quiz_balance.py`，以後改題目就重跑一次。CI 檢查任一職業低於 12% 或高於 22% 就失敗。

## 6. 自動戰鬥

### 6.1 基本規則
- 畫面左邊是我方 4 人，右邊是敵人。全自動進行，玩家不能操作角色。
- 每個角色依 SPD（每秒攻擊次數）自動普攻，技能冷卻好了就自動施放。
- 傷害 = max(1, 攻擊力 × 倍率 − 防禦力)。暴擊傷害 ×1.8。
- 有 1x 和 2x 速度切換。
- 一共 10 波：第 1～9 波是一般敵人，第 5 波有精英怪，第 10 波是 Boss。打完一波，玩家從 3 張強化卡挑 1 張（效果套用在整隊）。
- 我方全滅就是失敗；打倒 Boss 就是通關。一局約 4～6 分鐘。

### 6.2 職業數值（初版，集中在 `src/game/config/classes.ts`）

| 職業 | HP | ATK | DEF | SPD | 技能 |
|---|---|---|---|---|---|
| 騎士 | 220 | 14 | 12 | 0.8 | 盾牆：每 8 秒嘲諷全體敵人 3 秒，自身減傷 50% |
| 補師 | 140 | 8 | 5 | 1.0 | 治癒之光：每 5 秒替血量比例最低的隊友回復 45 HP |
| 法師 | 110 | 22 | 3 | 0.7 | 流星雨：每 7 秒對全體敵人造成 150% ATK |
| 刺客 | 120 | 20 | 4 | 1.4 | 被動：普攻優先打血最少的敵人；暴擊率 30% |
| 詩人 | 130 | 10 | 5 | 1.0 | 激昂樂章：每 10 秒讓全隊 ATK、SPD 各 +20%，持續 5 秒 |
| 遊俠 | 140 | 16 | 6 | 1.2 | 穿透箭：每 6 秒射穿前方 2 個敵人，造成 200% ATK |

### 6.3 小隊與傭兵
- 小隊最多 4 人。
- **空位由傭兵補上**：優先挑小隊裡還沒有的職業，能力值是 70%，名牌顯示「傭兵」。
- **羈絆加成**：每多一位真人隊友，全隊能力值 +5%（4 位真人就是 +15%）。
- 同一個職業可以重複（例如兩個補師），不強制要互補。

### 6.4 敵人（初版，集中在 `src/game/config/enemies.ts`）
- 一般怪 3 種：史萊姆（血多）、哥布林（速度快）、蝙蝠（閃避 20%）。
- 精英怪 1 種：石像鬼（防禦高）。
- Boss 1 隻：暗影巨龍，有兩招，招式出現前 1.5 秒畫面會出現預警：
  - 龍息：對全體造成傷害。
  - 尾掃：打第一排，附帶擊退。
- 每多一波，敵人數值 +12%，數量從 3 隻逐漸加到 8 隻。

### 6.5 強化卡池（約 12 張，範例）
全隊 ATK +15%、全隊 HP 上限 +20% 並回滿、技能冷卻 −20%、暴擊率 +10%、補師治療量 +30%、騎士嘲諷時間 +1 秒、法師流星雨多打一次⋯⋯
- 卡片分「通用」和「職業限定」兩種。職業限定卡只有在小隊裡有該職業時才會出現。

### 6.6 戰績結算
- 顯示：打到第幾波（或「通關」）、花了多久、MVP（傷害或治療量最高的角色）。
- 產生戰績卡（見 7.2）。
- 每一局都寫一筆到 runs 表，作為統計用。

## 7. 分享卡（用 Canvas 2D 產生，不需要後端）

### 7.1 角色卡（結果頁）
- 尺寸 1080×1350（IG 直式 4:5）。
- 構圖：塔羅風華麗卡框（程式繪製，金色線條加星星紋飾，顏色跟著職業代表色變化）＋ Q 版立繪＋職業名＋標語＋六角能力圖＋「最佳拍檔」＋網址或 QR code。
- 按鈕：用 Web Share API 分享，不支援的瀏覽器就改成下載 PNG。

### 7.2 戰績卡（戰鬥後）
- 同樣尺寸。內容：4 位隊員的立繪排成一列、隊名（取隊長暱稱＋「的小隊」）、打到第幾波、MVP，再加一句「還缺一個 ○○！」（從小隊沒有的職業隨機挑一個），用來邀請新朋友。

## 8. 美術

### 8.1 已完成
- 6 張職業立繪（Gemini 產生，Q 版，純白背景），檔案已下載到富毅電腦的「下載」資料夾。
- 風格提示詞規範見附錄 A。

### 8.2 第一版還要補的素材（照附錄 A 的方式產生，以補師圖當參考）
- 一般怪 3 種、精英 1 種、Boss 1 隻
- 戰鬥背景 1 張（橫式，草原或遺跡，畫面要淡，才不會搶角色的焦點）
- 首頁主視覺 1 張（6 個職業的合照）

### 8.3 處理流程（腳本放在 `scripts/process_art.py`）
1. 去背：純白背景轉透明 PNG。
2. 檢查角落有沒有可見的 AI 浮水印，有的話就裁掉或補掉。
3. 輸出成 512px 的 WebP（立繪）和 1024px（背景）。

### 8.4 程式動畫（這是讓畫面變高級的關鍵，別省）
- 待機：上下呼吸縮放（scaleY 1 → 1.03，循環）。
- 攻擊：往前衝一小段再彈回。
- 受擊：閃白 80ms ＋輕微抖動。
- 死亡：變灰、倒下、淡出。
- 傷害數字往上彈跳。暴擊用放大的黃色數字，治療用綠色。
- 技能特效用粒子做：流星雨、治癒光環、穿透箭的軌跡、樂章的音符。
- Boss 出招時震屏，打倒 Boss 時慢動作 0.5 秒。

## 9. 技術架構

| 項目 | 選擇 | 理由 |
|---|---|---|
| 建置 | Vite + TypeScript | 輕量、建置快 |
| 介面（首頁、測驗、結果、小隊） | 原生 DOM ＋ CSS | 文字清楚，分享卡和表單好處理 |
| 戰鬥畫面 | Phaser 3 | 網頁 2D 遊戲框架，手機可玩；實作前先用 Context7 查最新文件 |
| 資料庫 | Supabase（只用 anon key） | 小隊、戰績統計 |
| 部署 | Vercel | SPA 路由好設定，RepoDoctor 也部署在這裡 |

**硬性規定（照富毅的全域規範）**
- Supabase client 只在 `src/lib/supabase.ts` 建立，其他地方一律 import 這個檔案。
- 只用 anon key，放在 Vercel 環境變數（`VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`）。service_role key 絕不能出現在前端或 repo 裡。
- 所有遊戲數值集中放在 `src/game/config/`，不能把數字散寫在邏輯程式碼裡。
- 有介面的功能都要接「？教學」導覽，用 `data-tour` 屬性綁定：開始測驗、分享角色卡、建立小隊、邀請連結、速度切換、強化卡選擇。
- 每次 commit 前更新 `CHANGELOG.md`（繁體中文，新的寫在最上面）。

### 9.1 目錄結構（建議）
```
src/
  lib/supabase.ts
  quiz/        題目設定、計分、平手規則
  share/       角色卡、戰績卡的 Canvas 繪製
  party/       建立小隊、加入、讀取
  game/
    config/    classes.ts enemies.ts cards.ts waves.ts
    scenes/    BattleScene.ts ResultScene.ts
    fx/        粒子、震屏、傷害數字
  pages/       home quiz result party
public/art/    處理好的 WebP
scripts/       quiz_balance.py process_art.py
```

## 10. 資料庫（⚠️ 執行前必須先給富毅確認）

> Claude Code 不可以直接執行這段 SQL。要先把完整 SQL、影響範圍、回復方式交給富毅確認，並提醒他在 SQL Editor 先確認專案名稱。建議開一個新的 Supabase 專案。

```sql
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
  scores jsonb not null,
  created_at timestamptz not null default now(),
  unique (party_id, device_id)
);

create table runs (
  id uuid primary key default gen_random_uuid(),
  party_id uuid references parties(id) on delete set null,
  class_keys text[] not null,
  real_members int not null check (real_members between 1 and 4),
  wave_reached int not null check (wave_reached between 0 and 10),
  cleared boolean not null,
  created_at timestamptz not null default now()
);

-- 小隊上限 4 人
create function enforce_party_limit() returns trigger language plpgsql as $$
begin
  if (select count(*) from party_members where party_id = new.party_id) >= 4 then
    raise exception '小隊已滿';
  end if;
  return new;
end $$;
create trigger party_limit before insert on party_members
  for each row execute function enforce_party_limit();

alter table parties enable row level security;
alter table party_members enable row level security;
alter table runs enable row level security;

create policy "anyone read parties" on parties for select using (true);
create policy "anyone create party" on parties for insert with check (true);
create policy "anyone read members" on party_members for select using (true);
create policy "anyone join" on party_members for insert with check (true);
create policy "anyone log run" on runs for insert with check (true);
-- 不開放 update / delete；runs 不開放前端讀取，統計由富毅在後台查詢
```

**回復方式**：`drop table runs, party_members, parties cascade; drop function enforce_party_limit;`

**個資**：只存暱稱和匿名 device_id，不收 email、真名或位置。

## 11. 頁面與路由

| 路由 | 內容 |
|---|---|
| `/` | 主視覺、「開始測驗」、6 個職業的預覽 |
| `/quiz` | 一題一頁，進度條，選完自動跳下一題 |
| `/result?c=mage&s=...` | 角色卡、六角能力圖、分享、建立小隊（結果都放在網址參數裡，不必寫資料庫就能分享） |
| `/p/:code` | 小隊頁：成員卡片、空位「等待隊友⋯」、邀請連結、出發冒險；不是成員的人會先被導去測驗 |
| `/battle/:code` | 戰鬥（Phaser） |

API 回應如果經過自訂後端，要照 `{"success": true, ...}` 或 `{"success": false, "error": "中文訊息"}` 的格式。第一版直接用 Supabase client，沒有自訂 API。

## 12. 里程碑與驗收

**M1 測驗＋角色卡（純前端）**
- 8 題測驗可以完整跑完，平手規則有單元測試。
- 角色卡在 iPhone Safari、Android Chrome 都能分享或下載。
- 平衡腳本有跑進 CI。
- 這個階段就可以先上線，寫第一篇方格子文章。

**M2 小隊**
- 能建立小隊、從連結加入，第 5 人加入時顯示「小隊已滿」。
- 重新整理頁面後，系統仍然認得我是哪一位成員。

**M3 自動戰鬥**
- 10 波加 Boss 能打完；全滅和通關都有對應的結算畫面。
- 只有 1 位真人（其餘傭兵）時，打到第 5～7 波左右；4 位真人加上好的強化卡，有機會通關。
- 手機直式畫面可以玩，60fps 不明顯掉幀。

**M4 打磨與對外開放前檢查**
- 動畫和打擊感照 8.4 全部做完。
- 「？教學」導覽完成。
- 對外開放前確認：CI、Dependabot、安全標頭（vercel.json）、RLS、平台帳號兩步驟驗證、SECURITY.md、README 和 HANDOVER.md（給非技術接手者看的說明）。

## 13. 方格子內容規劃

| 篇 | 時間點 | 主題 |
|---|---|---|
| 1 | M1 上線 | 「我做了一個 RPG 職業測驗，你是哪一職？」：玩法介紹加連結 |
| 2 | M2 後 | 非工程師怎麼用 AI 畫出整套 Q 版角色（Gemini 參考圖技巧） |
| 3 | M3 後 | 從測驗變成遊戲：小隊自動戰鬥的設計思路 |
| 4 | 上線兩週後 | 數據回顧：哪個職業最多人？通關率多少？（用 runs 表的資料） |

---

## 附錄 A：風格提示詞規範

**固定的部分（每張都一字不改）**
```
Chibi mobile-game style character art, big head small body (about 2.5 heads tall), clean polished cel shading, soft rim light, vibrant but harmonious colors, premium gacha game quality, full body, front three-quarter view, standing idle pose, centered, plain white background, no text, no shadow on ground, portrait 3:4.
Match the art style, line weight, proportions and coloring of the reference image exactly.
```

**每張只換這一行**
```
Character: a [性別/種類] [職業或怪物], holding [武器], [服裝或外型], main colors [代表色], [表情].
```

**守則**
1. 每張都附補師（白底版）當參考圖，或在同一個 Gemini 對話裡畫。
2. 背景一律純白。
3. Gemini 拒畫時，改用中文重下一次。
