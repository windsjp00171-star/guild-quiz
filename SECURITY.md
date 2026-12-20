# 安全政策

## 回報漏洞
請不要在公開 Issue 貼漏洞細節。請到本專案 GitHub 的 **Security → Report a vulnerability** 私下回報。

## 這個專案的安全設計
- 前端只使用 Supabase 的 **publishable（anon）金鑰**；`service_role` 金鑰絕不放進前端或這個 repo。
- 資料庫啟用 RLS：`parties`、`party_members` 只能讀取與新增，`runs` 只能新增；沒有任何修改或刪除權限。
- 小隊人數上限由資料庫 trigger 強制（含同時加入的競態），不只靠前端判斷。
- 不蒐集個資：只存暱稱、職業、匿名裝置代號（SHA-256），不需登入。
- 網站帶有 CSP 等安全標頭（見 `vercel.json`）。

## 已知限制
- 任何人拿到小隊代碼就能加入，且暱稱沒有過濾；這是刻意的輕量設計。
- 匿名裝置代號存在 localStorage，清除瀏覽器資料就等於換一個身分。
