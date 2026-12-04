# 🏋️ 健身進度紀錄（看照片選器材 × Google Sheets × Google Drive × iPhone 捷徑）

免費、免綁卡、資料 **100% 存在你自己 Google 帳號** 的個人健身紀錄 PWA。

專為解決兩個健身房痛點而設計：
* **不知道器材叫什麼名字？** → 直接拍一張器材照片存進自己的動作庫，之後**看照片選器材**，還能記下「座椅第 4 格」等調整備註。
* **每台器材單位都不一樣？** → 內建 `kg`、`lb`、`格`、`片`、`徒手`、`分鐘`，也能隨時自訂單位，進步曲線會自動依單位分開繪製。

> 💡 **完全免費**：不需伺服器、不消耗 AI Token，所有資料與照片皆只存在你自己的 Google Sheets 與 Google Drive，不會經過任何第三方資料庫。

---

## 🚀 3 步驟快速開始（約 5 分鐘，免寫程式）

### 步驟 1：建立自己的 Google 試算表與後端腳本
1. 打開 [Google Sheets](https://sheets.google.com)，新增一份空白試算表（例如命名為 `我的健身紀錄`，共用維持預設的**「受限制／僅限自己」**即可）。
2. 點選上方選單：**擴充功能 → Apps Script**。
3. 把編輯器預設程式碼全選刪除，完整複製貼上本專案的 **[`gas/Code.gs`](gas/Code.gs)**。
4. 找到最上方的 `API_KEY`，改成一組你自己設定的密碼（建議 16 字以上英數）：
   ```javascript
   API_KEY: '換成你自己設定的密碼',
   ```
5. 按 `Cmd + S`（或 `Ctrl + S`）存檔 → 上方函式選單選 **`setupProject`** → 按 **「執行」** 並完成一次 Google 授權。
   * 執行成功後會自動建好 `Exercises`、`Logs` 兩個分頁，並在你的 Google Drive 建立 `WorkoutTracker_ExercisePhotos` 資料夾。

### 步驟 2：部署成個人 API
1. 在 Apps Script 右上角點 **「部署」→「新增部署作業」**。
2. 類型點齒輪選 **「網頁應用程式」**：
   * **執行身分**：`我`
   * **誰可以存取**：`所有人`（放心，程式內部會驗證你的 `API_KEY`，沒有密碼無法讀寫）
3. 點 **「部署」**，複製產生的 **網頁應用程式 URL**（結尾為 `/exec`）。

### 步驟 3：用手機打開網頁、加入主畫面
> 👉 **立即使用網址**：**[https://maggie62755.github.io/workout-tracker/](https://maggie62755.github.io/workout-tracker/)**（直接連你**自己的** Google Sheet，資料完全各自獨立；或 **Fork 本專案 → Settings → Pages → Source 選 `GitHub Actions`** 就能擁有自己的專屬網址！）

1. 在 iPhone 用 **Safari** 打開網頁網址。
2. **先按底部「分享」→「加入主畫面」**（建議先加入再設定，之後就永遠不用重填）。
3. 從 iPhone 桌面點開「健身紀錄」圖示 → 切到 **「設定」** 分頁 → 貼上步驟 2 的 **`/exec` 網址**與步驟 1 設的 **`API_KEY`** → 按 **「儲存並測試連線」**。
4. 看到綠色 **「連線成功！」** 就可以開始拍照建器材庫並記錄訓練了！

---

## 📱 選配：搭配 iPhone 捷徑更快記錄

如果想在健身房從鎖定畫面 3 秒「拍新器材入庫」或「快速記一組」，請參考逐步驟圖文指南：
* 👉 [iPhone 捷徑設定指南 (`docs/IPHONE_SHORTCUTS.md`)](docs/IPHONE_SHORTCUTS.md)

---

## 🔒 隱私與安全設計

* **前端無個資**：網頁端不含任何 API Key 或個人資料，你的連線設定只保存在你自己手機瀏覽器的本機儲存空間（`localStorage`）。
* **試算表鎖定**：`gas/Code.gs` 頂端設有 `/** @OnlyCurrentDoc */`，Google 只授權存取這一份試算表，碰不到其他 Google Sheets。
* **照片私密 + 資料夾白名單**：預設 `PHOTO_PUBLIC: false`（照片維持僅限自己），且後端讀取照片前會驗證該檔案必須位於器材照片資料夾內且為圖片格式。

---

## ❓ 常見問題

* **點「擴充功能 → Apps Script」打不開，或按「執行」出現「發生不明錯誤」？**
  * 多半是因為瀏覽器同時登入多個 Google 帳號，或 Edge InPrivate 追蹤防護擋掉授權視窗。
  * **解法**：開一個只登入單一 Google 帳號的瀏覽器個人檔案（Chrome / Safari / Edge 正常模式，避免多帳號切換與嚴格追蹤防護），再重新開啟試算表執行即可。
* **以後修改了 `Code.gs` 怎麼更新？**
  * 在 Apps Script 右上角點「部署 → 管理部署作業 → 編輯（鉛筆）→ 版本選『建立新版本』→ 部署」，網址不會改變。
* **想在本機開發或客製化前端 UI？**
  ```bash
  cd web
  npm install
  npm run dev
  ```
  詳細說明可參考 [完整部署與設定教學 (`docs/SETUP_GUIDE.md`)](docs/SETUP_GUIDE.md)。
