# 冒險者公會：你的職業是？（guild-quiz）

用 8 題生活情境題測出你的 RPG 職業，得到一張 Q 版角色卡，分享給朋友。
完整規格見 [docs/SPEC.md](docs/SPEC.md)。

目前進度：**M1 測驗＋角色卡**（純前端）。小隊、自動戰鬥尚未開始。

## 本機執行

需要 Node.js 22+。

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 單元測試（平手規則、平衡性、文案長度）
npm run build      # 型別檢查＋打包到 dist/
python scripts/quiz_balance.py   # 題目平衡驗證（CI 也會跑）
```

手機測試：`npm run dev` 預設已對區網開放，手機連同一個 Wi‑Fi，開終端機顯示的 `Network` 網址。

## 目錄

| 路徑 | 內容 |
|---|---|
| `src/quiz/questions.json` | 題目、主/副職業、平手順序（前端與 Python 平衡腳本共用同一份） |
| `src/quiz/` | 計分與平手規則、結果頁文案、結果網址參數 |
| `src/share/card.ts` | 角色卡 Canvas 繪製（1080×1350） |
| `src/pages/` | 首頁、測驗、結果頁 |
| `scripts/process_art.py` | 立繪去背、輸出 512px WebP（`art/raw` → `public/art`） |
| `scripts/quiz_balance.py` | 平衡驗證：任一職業 <12% 或 >22% 就失敗 |

## 改題目之後

1. 改 `src/quiz/questions.json`
2. `python scripts/quiz_balance.py` 與 `npm test` 都要過
