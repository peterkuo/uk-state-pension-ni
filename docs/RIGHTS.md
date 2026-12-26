# uk-state-pension-ni 素材與授權

起始程式、共用工具與架構範本來自本機 `webapp-kit`，保留原 MIT 授權聲明。本專案圖示（`icons/app-180.png`、`icons/app-192.png`、`icons/app-512.png`）由自製 `tools/icons.mjs` 腳本透過 Node.js `zlib` 即時繪製，未使用任何外部圖片或字型資源。`TaiOne` 僅作個人筆名，商標已查核過，不再重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| 應用程式主體與計算邏輯 | TaiOne (MIT License) | MIT 授權自由使用與修改，保留版權聲明 | `LICENSE`（2026-12-26） |
| 幾何長條圖應用圖示 (`tools/icons.mjs`) | TaiOne (MIT License) | 原創 Node.js 繪製 PNG，無外部素材 | `tools/icons.mjs`（2026-12-26） |
| 2025/26 與 2026/27 英國 State Pension / Class 3 NI 官方費率常數 | UK GOV.UK 公開法定數據 | 公開法定費率數據，非 API 抓取，已於 UI 與說明標示年度與免責聲明 | `index.html`、`app.js`、`locales.js`（2026-12-26） |

## 歷史版本

每次封存核對原版 `LICENSE`、第三方素材與再散布條件，保留原始署名及完整授權。封存自乾淨的單檔，為隔離偏好、限制連線與下載加入必要程式，未新增外部服務。歷史檔不載入統計，排除重大風險版時也要撤下檔案。

## 瀏覽統計（2026-12-26）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽，限定正式路徑 `/uk-state-pension-ni/` 與 `/uk-state-pension-ni/index.html`。未散布第三方統計程式。固定路徑和標題，排除網址參數、操作與輸入。見[隱私說明](https://www.goatcounter.com/help/privacy)和[使用條款](https://www.goatcounter.com/help/terms)。下載離線版與本機預覽均不啟用。
