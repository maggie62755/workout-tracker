# 🏋️ 健身進度紀錄（看照片選器材 × 本機離線 / Google Sheets 雲端 × iPhone 捷徑）

免費、免綁卡、免註冊的個人健身紀錄 PWA——打開就能用，想進階同步到自己的 Google Sheets 也不用寫程式碼！

專為解決兩個健身房痛點而設計：
* **不知道器材叫什麼名字？** → 直接拍一張器材照片存進動作庫，之後**看照片選器材**，還能記下「座椅第 4 格」等調整備註。
* **每台器材單位都不一樣？** → 內建 `kg`、`lb`、`格`、`片`、`徒手`、`分鐘`（含前／中／後 3 顆刻度快選與自訂單位），進步曲線自動依單位分開繪製。

> 👉 **立即使用網址**：**[https://maggie62755.github.io/workout-tracker/](https://maggie62755.github.io/workout-tracker/)**

---

## ✨ 兩種使用方式（依需求二選一）

### 方式 A：零架設直接用（適合所有一般使用者，0 秒開練！）
1. 用手機 Safari 打開 **[https://maggie62755.github.io/workout-tracker/](https://maggie62755.github.io/workout-tracker/)**。
2. 按底部 **「分享 → 加入主畫面」** 變成手機 App。
3. 打開桌面圖示 → 切到 **「設定」→「清空開始空白紀錄」**，就可以直接拍器材照開始記錄！
   * 內建 **IndexedDB 本機資料庫**，離線秒開、可存數百張壓縮器材照，並支援 **匯出／匯入 JSON 備份檔**（存到 iCloud / Google Drive）。

### 方式 B：串接自己的 Google Sheets + Drive（跨裝置同步＋iPhone 捷徑）
所有資料與照片 **100% 存在你自己 Google 帳號**，完全免費且免改任何程式碼：

1. **建立試算表並放入後端腳本**（若有範本 `/copy` 連結直接點建立副本即可）：
   * 打開 [Google Sheets](https://sheets.google.com) 新增空白試算表（共用保持「受限制／僅限自己」）。
   * 點上方 **擴充功能 → Apps Script**，全選貼上本專案的 **[`gas/Code.gs`](gas/Code.gs)** 並存檔（**不用改任何程式碼**！）。
2. **一鍵初始化（自動產生安全密鑰）**：
   * 回到試算表重整頁面，上方會多出 **「健身設定」** 選單 → 點 **「1. 一鍵初始化並產生專屬密鑰」** 完成一次 Google 授權。
3. **部署並用一條連結連上手機**：
   * 在 Apps Script 右上角點 **「部署 → 新增部署作業 → 網頁應用程式」**（執行身分：`我`、誰可以存取：`所有人`），複製產生的 `/exec` 網址。
   * 回到試算表點 **「健身設定 → 2. 產生手機一鍵連線連結」**，貼上 `/exec` 網址後會產出一條專屬連結，傳到 iPhone 點開就會自動完成連線！

---

## 📱 選配：搭配 iPhone 捷徑更快記錄

如果想在健身房從鎖定畫面 3 秒「拍新器材入庫」或「快速記一組」，請參考逐步驟指南：
* 👉 [iPhone 捷徑設定指南 (`docs/IPHONE_SHORTCUTS.md`)](docs/IPHONE_SHORTCUTS.md)

---

## 🔒 隱私與安全設計

* **前端無個資**：網頁端不含任何 API Key 或個人資料，連線設定只存在你自己手機瀏覽器的本機儲存空間。
* **試算表鎖定**：`gas/Code.gs` 頂端設有 `/** @OnlyCurrentDoc */`，Google 只授權存取這一份試算表，碰不到其他 Google Sheets。
* **照片私密 + 資料夾白名單**：預設 `PHOTO_PUBLIC: false`（照片維持僅限自己），後端讀取照片前會驗證該檔案必須位於器材照片資料夾內且為圖片格式。

---

## ❓ 常見問題

* **點「擴充功能 → Apps Script」打不開，或執行時出現「發生不明錯誤」？**
  * 多半是因為瀏覽器同時登入多個 Google 帳號，或 Edge InPrivate 追蹤防護擋掉授權視窗。請改用「只登入單一 Google 帳號」的瀏覽器設定檔（正常模式）再開啟。
* **如何自訂預設單位級距、次數快選、每日圓環目標或放上 `/copy` 範本連結？**
  * 所有可調參數都集中在 [`web/src/config/workoutConfig.ts`](web/src/config/workoutConfig.ts) 裡。
* **本機開發**：
  ```bash
  cd web
  npm install
  npm run dev
  ```
  詳細步驟請參考 [完整部署教學 (`docs/SETUP_GUIDE.md`)](docs/SETUP_GUIDE.md)。
