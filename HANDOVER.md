# 接手說明（給非技術的接手者）

## 這是什麼
「冒險者公會：你的職業是？」——8 題測出職業、產生角色卡、組 4 人小隊、自動戰鬥 10 波。

## 日常你只需要知道
- **網站放在**：Vercel（部署後填網址）。推送到 GitHub 的 `main` 分支會自動更新網站。
- **資料放在**：Supabase 專案 `guild-quiz`。登入後在 Table Editor 可以看 `parties`（小隊）、`party_members`（成員）、`runs`（每場戰鬥紀錄，可看通關率）。
- **改題目或文案**：題目在 `src/quiz/questions.json`，職業文案在 `src/quiz/copy.ts`。改完要確認 GitHub 的 CI 是綠燈（它會檢查每個職業占比在 12%～22%）。
- **改戰鬥難度**：數值都在 `src/game/config/`，改完請跑 `npm test`，裡面有「1 位真人打到第 5～7 波」的平衡檢查。

## 需要的帳號與金鑰
| 項目 | 放哪裡 | 注意 |
|---|---|---|
| Supabase URL、publishable key | 本機 `.env.local`、Vercel 環境變數 | 可以公開；絕對不要用 `service_role` |
| GitHub、Vercel、Supabase 帳號 | 各平台 | 請開兩步驟驗證 |

## 出事時
- 網站打不開：看 Vercel 的 Deployments 是否失敗，回到上一個成功版本即可。
- 小隊建立失敗：看 Supabase 專案是否被暫停（免費方案閒置會暫停），按 Restore 即可。
- 資料庫改壞：`docs/m2-schema.sql` 檔尾有完整回復方式。
