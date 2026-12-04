# Google Sheets + Drive + Apps Script 部署教學

整個設定大約 **5 分鐘**，完全免費，且所有資料與器材照片都存放在你自己的 Google 帳號裡。

---

## 第一步：建立 Google Sheet 並貼上後端程式

1. 打開 [Google Sheets](https://sheets.google.com)，點選「空白試算表」，命名為 **`我的健身紀錄`**（名字可自訂）。
2. 在上方選單點選 **擴充功能 (Extensions) → Apps Script**。
3. 把編輯器預設的 `function myFunction() {}` 全部清空，完整複製貼上本專案的 [`gas/Code.gs`](../gas/Code.gs)。
4. 找到最上方的 `CONFIG.API_KEY`，把 `'CHANGE_ME_TO_YOUR_SECRET_KEY'` 改成你自己設定的密鑰（建議 16 字以上隨機英數，例如 `'my-gym-secret-2026'`）：
   ```javascript
   const CONFIG = {
     API_KEY: 'my-gym-secret-2026',
     ...
   };
   ```
5. 按下左上角磁碟片（或 `Cmd + S`）存檔。

---

## 第二步：執行一次初始化（自動建分頁 + Drive 資料夾）

1. 在 Apps Script 上方工具列的函式下拉選單，選擇 **`setupProject`**。
2. 點選 **「執行 (Run)」**。
3. 首次執行 Google 會跳出權限視窗：
   * 點 **審查權限** → 選你的 Google 帳號
   * 看到「Google 尚未驗證這個應用程式」時，點左下角 **進階 (Advanced)** → **前往「未命名專案」（不安全）** → 點 **允許**。
   * （這是你自己寫的腳本，存取的也是你自己的 Sheet 和 Drive，完全安全。）
4. 執行完畢後，回到你的 Google Sheet 就會看到自動建好的 **`Exercises`**（動作庫）與 **`Logs`**（訓練紀錄）分頁，而 Google Drive 也會自動多出一個 **`WorkoutTracker_ExercisePhotos`** 資料夾！

---

## 第三步：部署成網頁應用程式 API

1. 在 Apps Script 右上角點 **「部署」→「新增部署作業」**。
2. 左側齒輪點選類型：**「網頁應用程式」**。
3. 設定如下：
   * **說明**：`v1`
   * **執行身分**：`我`
   * **誰可以存取**：`所有人`（程式內部會檢查 `API_KEY`，沒密鑰無法讀寫）
4. 點 **「部署」**，複製產生的 **網頁應用程式 URL**（結尾是 `/exec`）。

> ⚠️ **以後若修改了 `Code.gs`**：記得按「部署」→「管理部署作業」→ 點右上角鉛筆 → 版本選「建立新版本」→ 按「部署」，網址就不會變！

---

## 第四步：啟動並部署網頁 PWA

### 本機立即試用
```bash
cd web
npm install
npm run dev
```
打開終端機顯示的網址（例如 `http://localhost:5173`），若電腦與 iPhone 在同一個 Wi-Fi 下，也可以用終端機顯示的 `Network` IP 直接在手機試用。

### 免費上架到網路（方便在健身房隨時開）

任選一個免費靜態託管服務即可：

* **方式 1：Vercel（最簡單）**
  1. 把本專案推到你的 GitHub（可設為 Private 私人 repo）。
  2. 登入 [Vercel](https://vercel.com) → Import 該 repo → **Root Directory** 選擇 `web` → 按 Deploy。
* **方式 2：Cloudflare Pages / Netlify**
  * Root Directory：`web`
  * Build Command：`npm run build`
  * Output Directory：`dist`

---

## 第五步：連線 & 加到 iPhone 主畫面

1. 在 iPhone 用 **Safari** 打開你的網頁網址。
2. **先**點 Safari 底部中間的 **分享按鈕** → **「加入主畫面」**。
3. 回到桌面點開剛剛新增的「健身紀錄」App 圖示，切換到底部 **「設定」** 分頁，貼上第三步的 **網頁應用程式 URL** 與你設的 **API Key**，按 **「儲存並測試連線」**。
4. 看到綠色「連線成功！」後就設定完成了（只需設定一次，之後每次打開都會自動記住）。

---

## 照片隱私與安全說明

* **試算表完全不需公開**：保持 Google Sheet 為「受限制（僅限自己）」即可；程式碼頂端的 `/** @OnlyCurrentDoc */` 會把試算表權限鎖死在只有這一份檔案。
* **預設完全私密模式 (`PHOTO_PUBLIC: false`)**：上傳的器材照片維持「僅限自己」，透過資料夾白名單驗證後由 Apps Script 代理讀取。
* **加速縮圖模式 (`PHOTO_PUBLIC: true`)**：若希望直接載入 Drive 縮圖讓滑動更快，可在 `Code.gs` 把 `PHOTO_PUBLIC` 改為 `true` 並重新部署。
