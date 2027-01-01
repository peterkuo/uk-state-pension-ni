# uk-state-pension-ni 專案知識庫

> 最後壓縮日期：2026-12-26（建案初版）
> 本檔為 `uk-state-pension-ni` 專案專屬知識（純標準 Markdown、隨專案 Git 保存）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓英國（GB）納稅人不用註冊帳號或上傳個人紀錄，就能在 10 秒內算清「花錢補繳 Class 3 National Insurance 缺口年數，究竟幾年能回本」。

### 🏛️ 不可動憲法原則
- **(A) 類硬地區限定（`GB`）**：公開清單標記 `data-region="GB"`，介面採目標地區英式英文（`en-GB`），`tools/directory-names.json` 備齊 18 語系並註明英國適用。
- **100% 本機零上傳與明確免責**：所有計算與儲存皆留在本機，結果區與「？」必須清楚標示「僅供本機試算參考，非正式財務／稅務／退休金意見」及 GOV.UK 率別年度來源。
- **品味與克制（TASTE.md）**：無印式暖紙低彩度、等寬數字不抖動、零廉價 emoji 按鈕、主頁僅保留單一主強調色 CTA（Share summary）。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`：「方案 B 自動化批次產線：地區代碼 GB、(A) 類硬地區限定、僅提供目標地區英文 en-GB、v001 · Beta、通過完整自動化驗收後經 gh-throttle 與 publish-app --publish --queue 投遞公關佇列。」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-26`｜**為何單靠「年數 × 每年費用」不夠？**｜實務上 HMRC 的缺口常常是「部分年度（partial year）」而非整年 52 週，且英國退休金是課稅所得（計入 £12,570 Personal Allowance）。因此我們以 80/20 原則在主畫面保留「0% / 20% / 40% 稅率」分節與選填「Custom total cost (£)」欄位，既不增加入門心智負擔，又能精確試算部分年度與稅後真實回本年限。
- `2026-12-26`｜**為何禁止在 `app.js` 出現多餘 `localStorage` 字樣？**｜`tools/history.mjs` 的離線封存安全檢查會把 `localStorage.(getItem|setItem|removeItem)(` 置換後檢查殘留 `\blocalStorage\b`，即使在註解裡寫到 `localStorage` 也會被視為未隔離持久化而阻擋封存，因此程式碼與註解只保留合法的標準讀寫刪除呼叫。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-26`｜預設採用 **2026/27 英國稅務年度**（全額 new State Pension `£241.30/wk`、Class 3 NI `£18.40/wk` = `£956.80/yr`），並內建 **2025/26**（`£230.25/wk`、`£17.75/wk` = `£923.00/yr`）切換與自訂總金額覆寫。
- `2026-12-26`｜主頁頂列移除冗餘語系下拉選單（因 GB 僅提供 `en-GB`），改為低調 `GB` 地區徽章＋`v001 · Beta by TaiOne`＋`?` 鈕，騰出手機首屏空間。

### 踩坑與解法
- `2027-01-01`｜**A 軌同位取代與遠端 `origin/main` 分叉防護**｜本機 `2fa80ae`（`LAW-SPEC.md`）與遠端 `6d7f847`（`v003` + `#helpShareApp` + `history/v002.html`）分叉；開工先合併 `origin/main` 並以 `prepare-preview.mjs` 進版至 `v004`，同時收編未提交的 `data-region="GB"`、`copyWithSelection`、`--top-gap: 12px` 與 `UK-STATE-PENSION-NI-P2-001` 草稿撤回。
- `2027-01-01`｜**`qualifyingYears > 35` 進度文案反直覺陷阱**｜對齊 `LAW-SPEC.md` §3.1 擴充輸入上限至 `50` 年後，若進度列沿用 `${current} → ${cappedAfter}` 會出現「`40 → 35 of 35`」像是買了反而變少；已改在 `rawAfter > 35` 時顯示 `${current} → ${rawAfter} yrs (capped at 35)`（同步修正分享摘要）。
- `2027-01-01`｜**`browserStorage` 包裝函式靜態掃描**｜`stability-lint` 要求每個直接呼叫 `localStorage.setItem(` 的函式本身就包在 `try/catch` 內，因此即使外層 `migrateStorageV1ToV2` 有 `try/catch`，仍須於 adapter 層包妥並依賴讀回比對偵測配額錯誤。
- `2026-12-27`｜手機三欄 KPI 數字折行｜`390×844` 三欄卡片每格可用寬度僅 ~95px，將 `/yr` 黏在數字後（`+£1,075.50/yr`）會導致折行；改將單位移至標籤（`Net uplift / yr`），配合 `white-space: nowrap` 與手機字級 `clamp(0.72rem, 3.2vw, 0.9rem)` 後即使 `0→35 yrs` 最大值（`+£12,547.60`）亦保持單行無溢位。
- `2026-12-27`｜`R105` 與 `R110` 離線白名單｜補 `@media screen { [hidden] { display: none !important; } }` 避免干擾 `@media print`，並在 `tools/history.mjs` 與 `tools/verify.mjs` 同步放行 `#moreApps` 精確連結 `https://peterkuo.github.io/webApps/`。

### 🚫 故意不做／已否決方案
- `2026-12-26`｜不直接計算 2016 年前 Contracting Out（COPE）與 Triple Lock 複利預測，以免缺乏官方個人起始金額資料造成誤導，改以文字清楚說明限制並引導查詢 GOV.UK 官方預測。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
