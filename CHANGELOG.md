# 更新日誌

## [Unreleased]

### Added
- M2 資料庫 SQL（docs/m2-schema.sql，已由富毅確認內容；執行由富毅在 Supabase SQL Editor 進行）。
- 角色卡右下角加入 QR code（指向網站首頁），朋友掃了就能來測。
- M1 測驗：8 題、選項每題隨機排列、可回上一題；計分含三段平手規則（主職業次數 → 第 8 題 → 固定順序）。
- 結果頁：職業標語、個性描述、最佳拍檔與冤家；結果存在網址參數，可直接分享連結。
- 角色卡：Canvas 產生 1080×1350 塔羅風卡片（含六角能力圖），支援 Web Share，不支援時改為下載 PNG。
- 每頁右上角「？ 教學」聚焦式導覽（以 data-tour 屬性綁定）。
- `scripts/process_art.py`：立繪去背（保留補師的白衣）並輸出 512px WebP。
- `scripts/quiz_balance.py` 接進 GitHub Actions；任一職業 <12% 或 >22% 即失敗。
- 單元測試：平手規則、正規化、輸入驗證、結果網址、文案長度與拍檔成對。
- 建立專案：SPEC（docs/SPEC.md）、6 張職業立繪原圖（art/raw）、題目平衡驗證腳本初版。

### Fixed
- 遊俠立繪去背後，披風旁殘留的白色碎片已清除。

---
