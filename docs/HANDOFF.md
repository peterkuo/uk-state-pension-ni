# uk-state-pension-ni 專案交接

## 產品分類與地區標記
- **類別**：**(A) 類硬法規／硬格式地區限定 App**
- **地區代碼（ISO 3166-1 alpha-2）**：`GB`（`data-region="GB"`）
- **版本狀態**：`v004 · Beta`（僅提供英國當地英文 `en-GB` 介面；公開清單 `tools/directory-names.json` 已填齊 18 語系簡短名稱並標明 UK）

## 目標與使用情境
- 協助英國（GB）納稅人與準退休族在數秒內估算補繳 Class 3 自願性國民保險（National Insurance）缺口年數的成本、每年／每週新增退休金淨額與回本年限（含 5/10/15/20 年累積淨報酬）。
- 裝置優先：全裝置響應式（手機 `390×844` 首屏完整覆蓋＋單手拇指好按 ≥44×44px 步進與分節按鈕；桌機 `1280×800` 雙欄一屏零捲動 `shRatio = 1.00`）。
- 隱私與離線：100% 本機計算、零上傳、零執行期 CDN，提供 `offline.html` 單檔離線下載（`Ctrl+S` / `⌘S`）與 PWA 離線快取。

## 法規依據與年度常數
- **2026/27 英國稅務年度（預設）**：GOV.UK 全額 new State Pension `£241.30/wk`（`£12,547.60/yr`）；Class 3 voluntary NI `£18.40/wk`（`£956.80` / 52 週年）。
- **2025/26 英國稅務年度**：GOV.UK 全額 new State Pension `£230.25/wk`（`£11,973.00/yr`）；Class 3 voluntary NI `£17.75/wk`（`£923.00` / 52 週年）。
- 邏輯涵蓋：35 年全額上限警示、10 年最低請領門檻判斷與解鎖效應、退休所得稅邊際稅率（0% / 20% / 40%）、自訂部分年缺口總成本（Custom total cost £）。
- 免責聲明：於主頁結果下方與「？」說明頁明示「僅供本機試算參考，非正式財務／稅務／退休金意見」，不含 2016 年前 COPE、Triple Lock 與 Pension Credit 交互計算。

## 檔案分工、版本與資料保存
- `calc-kit.js` / `calc-descriptor.js` / `tools/calculator-kit/` / `tools/oracles/index.json`：純 L1 JSON DAG 編譯核心與獨立 Oracle（`calculator-kit` v1.1.0，零執行期外部依賴，與 `offline.html`／`history.mjs` 完全相容）。
- `index.html` / `style.css` / `app.js`：主計算介面與 `calculator-kit` 單引擎配接層、URL `#` 參數還原與摘要分享、Top-Layer `popover="manual"` `#toast`（含 4.2 秒 Reset Undo）、行內草稿錯誤撤回防護、`LAW_META` 與 `reviewDue` 黃條提醒。
- `locales.js`：英國英文（`en`）字典；`version.js`：`const RELEASE = 'v004';`；頁首顯示 `v004 · Beta by TaiOne`（不可點擊、可選取）。
- `site.js` / `sw.js` / `download.js` / `versions.js`：PWA 雙快取隔離（含 `./calc-kit.js`、`./calc-descriptor.js`）、GoatCounter 線上計數（`/uk-state-pension-ni/`）、離線單檔下載與歷史版本。
- 本機儲存鍵：`uk-state-pension-ni.state.v1`（保留唯讀原鍵並同步無損投影以利回退）無損遷移至 `uk-state-pension-ni.state.v2`（毀損 JSON 與未來 `schemaVersion` 絕不覆寫）。

## `v004` A 軌同位取代 Parity Matrix 與全套驗收（`2027-01-01`）
- **三方基準**：合併 `origin/main`（`6d7f847` `v003`、`5f04f94` `?` 內 `#helpShareApp`、`history/v002.html`）與本機 `2fa80ae`（`docs/LAW-SPEC.md` `R0-VERIFIED`），並完整收編先前未提交候選變更（`data-region="GB"`、`copyWithSelection`、`--top-gap: 12px`、`UK-STATE-PENSION-NI-P2-001` 負補繳年數防護），再進版至 **`v004`**。
- **法規與 R0 雙核**：`check-law-spec.mjs uk-state-pension-ni --require-r0-verified` → **PASS (`R0-VERIFIED`, 2 來源 / 5 獨立手算 / 2 覆核紀錄)**；`LAW_META` 覆蓋 `2026-04-06..2027-04-05`、`reviewDue: 2027-04-01`（`Europe/London`）。
- **Parity Matrix（零功能閹割）**：
  - `preserved`：`2026/27`（£241.30/wk, Class 3 £18.40/wk / £956.80/yr）與 `2025/26`（£230.25/wk, £17.75/wk / £923.00/yr）雙非重疊 `ruleSets`、0/20/40% 退休稅率、部分年度自訂成本、10 年最低門檻／解鎖提示、35 年上限警示、5/10/15/20 年累積淨報酬、`#` 分享直達連結與 `R053` `Share summary`、Reset 4.2s Undo、`?` 內 `#helpShareApp` 與 `#moreApps`（`R110`）、`copyWithSelection`（`R259`）、手機 `--top-gap: 12px`、雙快取 `sw.js`、`offline.html`、`history/v002.html`。
  - `improved`：純 L1 `BigInt` DAG 取代浮點運算；`qualifyingYears` 對齊 `LAW-SPEC.md` §3.1 擴充至 `0..50`（滿 35 年封頂，進度與分享文字在 `rawAfter > 35` 顯示 `40 → 43 yrs (capped at 35)`，修正舊版 silently clamp 導致 `wastedYears` 少算與誤寫 `40 → 35`）；整合 `UK-STATE-PENSION-NI-P2-001` 草稿防護至 `calculator-kit` 驗證（行內 `role="alert"`、`aria-invalid`、保留版框撤回 `—`、禁用 `#share`）；`v1 ↔ v2` 無損遷移與回退演練；桌機 `≥920px` 雙欄一屏排版（`1280×800`, `shRatio = 1.00`）。
- **驗收結果**：
  - **三方對拍（舊版 `2fa80ae:app.js` × 新版 `calculator-kit` × 獨立 BigInt Oracle）**：**2,500 / 2,500 Oracle 全過**（`dualEngineMatchedCount: 1,799`、`legacyBugsFixedCount: 701`［皆為 `currentYears ∈ 36..50` 之 `wastedYears` 修正］、`regressions: 0`、`bothWrong: 0`、`unresolved: 0`、`invariants: 10,000/10,000`、`metamorphic: 96/96`、`mutations caught: 6/6`、`bidirectional rollback drill: PASS`）。
  - **`node --test tools/verify.mjs`**：**23 / 23 PASS**（保留原 20 項，新增 Oracle、`LAW_META`/`reviewDue`、草稿撤回、`v1 ↔ v2` 遷移回退、`#helpShareApp` + `data-region="GB"`）。
  - **`verify-calc-app.mjs uk-state-pension-ni --require-law-spec --smoke`**：**PASS（`ok: true`, 5.59s, 12 Oracles, 7 R230 checks, `stability-lint --strict`: 0 error / 0 warn, `stability-smoke`: 8/8 gates）**。
  - **雙端與離線截圖自評（評審團 2.1）**：**`94 / 100`（0 P0 / 0 P1，含 R203 最短路徑）** — 桌機 `1280×800` `scrollH=800`、`headerH=47px`；非法草稿 `-1` 正確撤回 `—` 並禁用 `#share`；手機 `390×844` `headerH=47px`、`scrollW=390`、KPI 單行無溢位、`tinyControls: []`；`offline.html` `file://` 實測 `v1 → v2` 遷移成功且 0 console/pageerror。
- **跨年待辦**：`ruleSets` 覆蓋 `2025-04-06..2027-04-06`（`reviewDue: 2027-04-01`），2027/28 英國新稅年費率公布後須另依 GOV.UK 官方來源補齊新 `ruleSet` 與雙核。

## 本機預覽與體檢
- 預覽準備：`node tools/prepare-preview.mjs`
- 體檢紀錄：見 [docs/REVIEW.md](REVIEW.md)
- 本地預覽：`node tools/preview.mjs`（預設 `http://127.0.0.1:4173/`）

## GitHub、Pages 與公開清單狀態
- 遠端儲存庫：`origin` 指向 `https://github.com/peterkuo/uk-state-pension-ni.git`（`main` 分支）。
- `2026-12-27` `v002`：自動提交推送 `origin main` 並投遞 `directory-queue`。
- `2027-01-01` `v003`：遠端新增 `?` 內 `#helpShareApp` 並封存 `history/v002.html`（`5f04f94` / `6d7f847`）。
- `2027-01-01` `v004`：A 軌同位取代完成，推送 `origin main` 並以 `publish-app.mjs uk-state-pension-ni --sync --queue` 投遞 `directory-queue`（標記 `data-region="GB"`）。
