# 🗺️ 後續優化待辦清單（Roadmap）

## 1. 零架設「正式本機版」（免設定直接開練）— ✅ 已完成
- [x] 將本機儲存從 `localStorage` 升級為 **IndexedDB**（`web/src/services/localDb.ts`），支援儲存數百張壓縮器材照片，並自動遷移舊資料。
- [x] 補上「匯入 JSON 備份檔」與「匯出 JSON 備份檔」功能。
- [x] 新增「清空開始空白紀錄」與「恢復示範資料」按鈕。

## 2. 簡化 Google Sheets + Apps Script 架設流程（免碰程式碼）— ✅ 程式碼已完成
- [x] 在 `gas/Code.gs` 新增 Google Sheet 自訂選單 `健身設定`（自動產生 24 碼隨機 API Key 存入 `ScriptProperties`，完全免改程式碼）。
- [x] 網頁與 `Code.gs` 皆支援 `#setup=...` 手機一鍵連線連結（點開自動填入並驗證連線，同時立即清除網址列 hash）。
- [ ] **（你隨時可做）** 建立一份空白公開 Google Sheet 範本（預先貼上最新版 `Code.gs`），把 `/copy` 連結填進 `web/src/config/workoutConfig.ts` 的 `GOOGLE_SHEET_TEMPLATE_COPY_URL`，網頁就會自動顯示「一鍵建立範本副本」大按鈕！

## 3. 進階擴充（選配）
- [ ] 若未來想做成完全免 Apps Script 的公開服務，評估 Google OAuth 一鍵登入或 Firebase / Supabase 方案。
