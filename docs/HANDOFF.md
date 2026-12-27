# uk-state-pension-ni 專案交接

## 產品分類與地區標記
- **類別**：**(A) 類硬法規／硬格式地區限定 App**
- **地區代碼（ISO 3166-1 alpha-2）**：`GB`（`data-region="GB"`）
- **版本狀態**：`v002 · Beta`（僅提供英國當地英文 `en-GB` 介面；公開清單 `tools/directory-names.json` 已填齊 18 語系簡短名稱並標明 UK）

## 目標與使用情境
- 協助英國（GB）納稅人與準退休族在數秒內估算補繳 Class 3 自願性國民保險（National Insurance）缺口年數的成本、每年／每週新增退休金淨額與回本年限（含 5/10/15/20 年累積淨報酬）。
- 裝置優先：全裝置響應式（手機 `390×844` 首屏完整覆蓋＋單手拇指好按 ≥44×44px 步進與分節按鈕；桌機 `1280×800` 清晰單卡對齊）。
- 隱私與離線：100% 本機計算、零上傳、零執行期 CDN，提供 `offline.html` 單檔離線下載（`Ctrl+S` / `⌘S`）與 PWA 離線快取。

## 法規依據與年度常數
- **2026/27 英國稅務年度（預設）**：GOV.UK 全額 new State Pension `£241.30/wk`（`£12,547.60/yr`）；Class 3 voluntary NI `£18.40/wk`（`£956.80` / 52 週年）。
- **2025/26 英國稅務年度**：GOV.UK 全額 new State Pension `£230.25/wk`（`£11,973.00/yr`）；Class 3 voluntary NI `£17.75/wk`（`£923.00` / 52 週年）。
- 邏輯涵蓋：35 年全額上限警示、10 年最低請領門檻判斷與解鎖效應、退休所得稅邊際稅率（0% / 20% / 40%）、自訂部分年缺口總成本（Custom total cost £）。
- 免責聲明：於主頁結果下方與「？」說明頁明示「僅供本機試算參考，非正式財務／稅務／退休金意見」，不含 2016 年前 COPE、Triple Lock 與 Pension Credit 交互計算。

## 檔案分工、版本與資料保存
- `index.html` / `style.css` / `app.js`：主計算介面、URL `#` 參數還原與摘要分享、Top-Layer `popover="manual"` `#toast`（含 4.2 秒 Reset Undo）。
- `locales.js`：英國英文（`en`）字典；`version.js`：`const RELEASE = 'v002';`；頁首顯示 `v002 · Beta by TaiOne`（不可點擊、可選取）。
- `site.js` / `sw.js` / `download.js` / `versions.js`：PWA 雙快取隔離（browser 自動查版／installed 手動更新）、GoatCounter 線上計數（`/uk-state-pension-ni/`）、離線單檔下載與歷史版本。
- 本機儲存鍵：`uk-state-pension-ni.state.v1`（`schemaVersion: 1`，包在 `try/catch` 內防損毀或無痕模式白屏）。

## 本機預覽、測試與驗收狀態
- 預覽準備：`node tools/prepare-preview.mjs`
- 單元與規格測試：`node --test tools/verify.mjs`（`v002`：20 / 20 PASS）
- 共用庫靜態與煙霧測試：`node ..\webapp-kit\tools\stability-lint.mjs uk-state-pension-ni`（0 error, 0 warn）與 `node ..\webapp-kit\tools\stability-smoke.mjs uk-state-pension-ni`（8 / 8 gates PASS）
- 體檢紀錄：見 [docs/REVIEW.md](REVIEW.md)
- 本地預覽：`node tools/preview.mjs`（預設 `http://127.0.0.1:4173/`）

## GitHub、Pages 與公開清單狀態
- 遠端儲存庫：`origin` 指向 `https://github.com/peterkuo/uk-state-pension-ni.git`（`main` 分支）。
- `2026-12-27` `v002` 依 `R162` 授權修繕並自動提交推送 `origin main`，並投遞 `directory-queue.mjs enqueue uk-state-pension-ni`（標記 `data-region="GB"`）。
