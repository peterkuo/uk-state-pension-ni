# uk-state-pension-ni 專案規則

此為獨立的 GitHub Pages Web App。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

## 本專案特有規格與例外

- **產品分類**：**(A) 類硬法規／硬格式地區限定 App**
- **地區代碼（ISO 3166-1 alpha-2）**：`GB`（公開清單 `webApps` 須標記 `data-region="GB"`）
- **產品定位**：UK State Pension NI Top-Up Calc — 專為英國（GB）新制國家退休金（new State Pension，35 年全額門檻／10 年最低門檻）與自願補繳 Class 3 National Insurance（NI）設計的純本機回本年限試算工具。
- **語系例外（`v001 · Beta`）**：
  - 依產品規劃與 `publishing.md` Beta 期規則，本專案介面僅提供目標地區英文（`en`，符合 `en-GB` 英式拼字與英國稅制術語），主頁不設 `#language` 下拉選單，轉正前如確認需要再評估是否擴充 18 語 UI。
  - 公開清單用的 `tools/directory-names.json` 仍維持完整 **18 語系簡短名稱**（並註明英國／UK 適用地區），供公關 `webApps` 批次收錄與檢索。
- **法規與年度常數來源（GOV.UK）**：
  - **2026/27 Tax Year（預設）**：全額 new State Pension `£241.30 / week`（`£12,547.60 / year`，以 52 週計），Class 3 voluntary NI `£18.40 / week`（`£956.80` / 52 週年）。
  - **2025/26 Tax Year**：全額 new State Pension `£230.25 / week`（`£11,973.00 / year`），Class 3 voluntary NI `£17.75 / week`（`£923.00` / 52 週年）。
  - 結果區與「？」說明頁須清楚標示「僅供本機試算參考，非正式財務／稅務／退休金意見（not financial, tax or pension advice）」及 GOV.UK 常數來源，且提醒不含 2016 年前 COPE 扣減、Triple Lock 調升與 Pension Credit 交互影響。
- **分享定位（R053）**：屬帶參數財務試算工具，主頁保留「Share summary」主要強調色按鈕，輸出可讀試算摘要與帶 `#years=...&buy=...&tax=...&ty=...` 參數之直達連結。
- **離線封存注意**：`tools/history.mjs` 檢查 `offline.html` 時嚴格禁止出現未包裹的 `localStorage` 字樣（包含註解），所有持久化呼叫僅限 `localStorage.getItem(`、`localStorage.setItem(`、`localStorage.removeItem(` 且須置於 `try/catch` 內。
