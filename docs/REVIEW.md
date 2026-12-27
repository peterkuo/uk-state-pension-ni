# uk-state-pension-ni Review（`v002`）

- **日期**：2026-12-27
- **範圍**：全站 580/580 收官體檢修繕（`R105` / `R110` / 手機 KPI 折行修復）

## 發現與修繕項目

1. **手機三欄 KPI 卡片數字折行**：`390×844` 視窗下 `+£1,075.50/yr`（13 字元）在窄欄寬內易折行。改將 `/yr` 移至欄位標籤 `Net uplift / yr`，`.metric-val` 改為 `white-space: nowrap; overflow-wrap: normal;` 並於 `max-width: 560px` 收斂內距與字級 `clamp(0.72rem, 3.2vw, 0.9rem)`。以無頭 Edge 實測預設（`£2,870.40` / `+£1,075.51` / `+£18,640`）與極端 35 年（`£33,488.00` / `+£12,547.60` / `+£217,464`）皆為單行、`overflow: false`。
2. **`R105` `[hidden] !important`（避傷 `@media print`）**：於 `style.css` 補上 `@media screen { [hidden] { display: none !important; } }`，避免 `flex`/`grid` 元件覆蓋 `hidden` 屬性同時不干擾列印樣式。
3. **`R110` `#moreApps` 連結**：於「？」說明彈窗 `<footer>` 補上精確指向 `https://peterkuo.github.io/webApps/` 的 `#moreApps` 連結與 `locales.js` 對應字典鍵，並同步更新 `tools/history.mjs` 與 `tools/verify.mjs` 離線連結白名單。
4. **單欄 Grid 邊界提醒（`R157`/`R170`）**：補齊 `body`、`main`、`.card`、`.control-stack` 的 `grid-template-columns: minmax(0, 1fr);`，消除 4 項靜態警告。

## 驗證結果（`v002`）

- `node tools/prepare-preview.mjs`：進位 `v001` → `v002` 並重建 `offline.html`（PASS）
- `node --test tools/verify.mjs`：**20 / 20 PASS**
- `node ..\webapp-kit\tools\stability-lint.mjs uk-state-pension-ni`：**0 error(s), 0 warn(s)**
- `node ..\webapp-kit\tools\stability-smoke.mjs uk-state-pension-ni`：**8 / 8 gates PASS**
- 無頭 Edge `390×844` KPI 單行量測：預設與 `0→35 yrs` 極端值皆 `lines: 1`、`overflow: false`、`docOverflow: false`

## 未驗項目與限制

- 本次僅完成本機自動化驗證，尚未於 iOS Safari / Android Chrome 實機複測。
- 仍為 `v002 · Beta`（`(A) GB` 地區限定，僅 `en-GB` 介面）。
