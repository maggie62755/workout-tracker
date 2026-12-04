/** @OnlyCurrentDoc */

/**
 * Workout Tracker — Google Apps Script Backend
 *
 * 安全鎖定說明：
 * - `@OnlyCurrentDoc`：Google 只授權存取「這一份試算表」，無法存取帳號內其他 Google Sheets。
 * - `PHOTO_FOLDER_ID` + 白名單驗證：照片讀取/上傳皆嚴格鎖定在指定的 `WorkoutTracker_ExercisePhotos` 資料夾內，
 *   並檢查檔案類型必須為圖片，無法讀取雲端硬碟其他任何檔案。
 *
 * 資料存放位置：
 * 1. 動作庫 & 訓練紀錄 -> 本 Google Sheet（自動建立 Exercises、Logs 兩個分頁）
 * 2. 動作／器材照片   -> 你自己的 Google Drive 指定資料夾（WorkoutTracker_ExercisePhotos）
 *
 * 初次安裝步驟：
 * 1. 修改下方 CONFIG.API_KEY 為你自己設定的密鑰
 * 2. 在 Apps Script 編輯器上方函式選單選擇 `setupProject` 並按「執行」（授權一次即可）
 * 3. 點選右上角「部署」->「新增部署作業」-> 類型選「網頁應用程式」
 *    - 執行身分：我
 *    - 誰可以存取：所有人（由 API_KEY 保護）
 * 4. 複製部署後的網頁應用程式 URL，貼到網頁端設定與 iPhone 捷徑即可使用。
 */

const CONFIG = {
  // ⚠️ 請改成你自己的密鑰（建議 20 字以上隨機英數；網頁設定與 iPhone 捷徑要填同一組）
  API_KEY: 'CHANGE_ME_TO_YOUR_SECRET_KEY',

  // （選填）若想鎖定特定的 Google Drive 器材照片資料夾，可在此貼上資料夾 ID；
  // 留空時會在首次執行 setupProject() 時自動建立並綁定 `WorkoutTracker_ExercisePhotos` 資料夾
  PHOTO_FOLDER_ID: '',

  // Google Drive 放器材照的資料夾名稱（備用）
  PHOTO_FOLDER_NAME: 'WorkoutTracker_ExercisePhotos',

  // false（建議，最安全）：照片維持「僅限自己」，透過白名單驗證後由 Apps Script 讀取
  // true：照片設為「知道連結的人可檢視」，網頁直接載入 Drive 縮圖，速度較快
  PHOTO_PUBLIC: false,

  // 預設時區
  TIMEZONE: 'Asia/Taipei',

  SHEETS: {
    EXERCISES: 'Exercises',
    LOGS: 'Logs',
  },
};

const EXERCISE_HEADERS = [
  'exercise_id',
  'name',
  'muscle_group',
  'default_unit',
  'photo_file_id',
  'photo_url',
  'notes',
  'created_at',
  'active',
  'equipment',
];

const LOG_HEADERS = [
  'log_id',
  'date',
  'timestamp',
  'exercise_id',
  'exercise_name',
  'set_no',
  'weight',
  'unit',
  'reps',
  'notes',
];

/**
 * 首次初始化：自動建立分頁、表頭樣式與 Google Drive 照片資料夾
 * 請在 Apps Script 編輯器手動執行一次！
 */
function setupProject() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  ensureSheet_(ss, CONFIG.SHEETS.EXERCISES, EXERCISE_HEADERS, [110, 180, 100, 100, 260, 260, 220, 170, 80, 110]);
  ensureSheet_(ss, CONFIG.SHEETS.LOGS, LOG_HEADERS, [130, 110, 170, 110, 180, 70, 80, 70, 70, 220]);

  const folder = getOrCreatePhotoFolder_();

  Logger.log('✅ 初始化完成！');
  Logger.log('Google Sheet: ' + ss.getName());
  Logger.log('照片資料夾名稱: ' + folder.getName());
  Logger.log('照片資料夾 ID: ' + folder.getId());
  Logger.log('照片資料夾連結: ' + folder.getUrl());
}

/**
 * GET API
 * 支援 action：ping | bootstrap | exercises | logs | photo
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    verifyApiKey_(params.key);

    const action = (params.action || 'bootstrap').trim();

    if (action === 'ping') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const folder = getOrCreatePhotoFolder_();
      return jsonResponse_({
        ok: true,
        sheetName: ss.getName(),
        folderName: folder.getName(),
        folderId: folder.getId(),
        photoPublic: CONFIG.PHOTO_PUBLIC,
        serverTime: nowIso_(),
      });
    }

    if (action === 'bootstrap') {
      const exercises = getExercises_(params.includeInactive === 'true');
      const logs = getLogs_({
        date: params.date || '',
        exercise_id: params.exercise_id || '',
        limit: params.limit ? Number(params.limit) : 1000,
      });
      return jsonResponse_({
        ok: true,
        exercises: exercises,
        logs: logs,
        photoPublic: CONFIG.PHOTO_PUBLIC,
        serverTime: nowIso_(),
      });
    }

    if (action === 'exercises') {
      const exercises = getExercises_(params.includeInactive === 'true');
      return jsonResponse_({ ok: true, exercises: exercises });
    }

    if (action === 'logs') {
      const logs = getLogs_({
        date: params.date || '',
        exercise_id: params.exercise_id || '',
        limit: params.limit ? Number(params.limit) : 500,
      });
      return jsonResponse_({ ok: true, logs: logs });
    }

    if (action === 'photo') {
      const fileId = (params.file_id || '').trim();
      if (!fileId) throw new Error('缺少 file_id 參數');
      const result = readWhitelistedPhoto_(fileId);
      return jsonResponse_({
        ok: true,
        file_id: result.fileId,
        dataUrl: result.dataUrl,
      });
    }

    throw new Error('不支援的 GET action: ' + action);
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message || String(err) });
  }
}

/**
 * POST API
 * 支援 action：addExercise | updateExercise | deleteExercise | addLog | deleteLog
 *
 * 備註：前端可使用 Content-Type: text/plain;charset=utf-8 傳送 JSON 字串，
 * 可避免瀏覽器 CORS preflight 問題；iPhone 捷徑則可直接傳 application/json。
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    const rawBody = (e && e.postData && e.postData.contents) || '{}';
    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch (parseErr) {
      throw new Error('請求內容不是合法的 JSON 格式');
    }

    const key = payload.key || (e && e.parameter && e.parameter.key) || '';
    verifyApiKey_(key);

    const action = (payload.action || '').trim();

    if (action === 'addExercise') {
      const exercise = addExercise_(payload);
      return jsonResponse_({ ok: true, exercise: exercise });
    }

    if (action === 'updateExercise') {
      const exercise = updateExercise_(payload);
      return jsonResponse_({ ok: true, exercise: exercise });
    }

    if (action === 'deleteExercise') {
      const result = deleteExercise_(payload.exercise_id);
      return jsonResponse_({ ok: true, deleted: result });
    }

    if (action === 'addLog') {
      const logs = addLogs_(payload);
      return jsonResponse_({ ok: true, logs: logs, log: logs[0] || null });
    }

    if (action === 'updateLog') {
      const log = updateLog_(payload);
      return jsonResponse_({ ok: true, log: log });
    }

    if (action === 'deleteLog') {
      const result = deleteLog_(payload.log_id);
      return jsonResponse_({ ok: true, deleted: result });
    }

    throw new Error('不支援的 POST action: ' + action);
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message || String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

/* ============================================================================
 * 動作庫 (Exercises) 讀寫邏輯
 * ==========================================================================*/

function getExercises_(includeInactive) {
  const sheet = getSheet_(CONFIG.SHEETS.EXERCISES, EXERCISE_HEADERS);
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  const headers = values[0];
  const rows = [];

  for (let i = 1; i < values.length; i++) {
    const rowObj = rowToObject_(headers, values[i]);
    if (!rowObj.exercise_id) continue;
    const isActive = rowObj.active !== false && String(rowObj.active).toUpperCase() !== 'FALSE';
    if (!includeInactive && !isActive) continue;

    rowObj.active = isActive;
    rowObj.equipment = String(rowObj.equipment || '').trim();
    if (rowObj.photo_file_id) {
      rowObj.photo_url = CONFIG.PHOTO_PUBLIC ? (rowObj.photo_url || buildThumbnailUrl_(rowObj.photo_file_id)) : '';
    }
    rows.push(rowObj);
  }

  return rows;
}

function addExercise_(payload) {
  const name = String(payload.name || '').trim();
  if (!name) throw new Error('請輸入動作／器材名稱 (name)');

  const muscleGroup = String(payload.muscle_group || '其他').trim();
  const equipment = String(payload.equipment || '固定式機械').trim();
  const defaultUnit = String(payload.default_unit || 'kg').trim();
  const notes = String(payload.notes || '').trim();

  const sheet = getSheet_(CONFIG.SHEETS.EXERCISES, EXERCISE_HEADERS);
  const exerciseId = 'ex_' + Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyyMMddHHmmss') + '_' + randomCode_(3);

  let photoFileId = String(payload.photo_file_id || '').trim();
  let photoUrl = '';

  if (payload.photo_base64) {
    const uploaded = savePhotoToDrive_(payload.photo_base64, payload.photo_mime_type, exerciseId + '_' + sanitizeFileName_(name));
    photoFileId = uploaded.fileId;
    photoUrl = uploaded.thumbnailUrl;
  } else if (photoFileId) {
    // 若手動指定 photo_file_id，同樣必須位於器材照片白名單資料夾內
    assertFileInPhotoFolder_(photoFileId);
    photoUrl = CONFIG.PHOTO_PUBLIC ? buildThumbnailUrl_(photoFileId) : '';
  }

  const createdAt = nowIso_();
  const record = {
    exercise_id: exerciseId,
    name: name,
    muscle_group: muscleGroup,
    default_unit: defaultUnit,
    photo_file_id: photoFileId,
    photo_url: photoUrl,
    notes: notes,
    created_at: createdAt,
    active: true,
    equipment: equipment,
  };

  sheet.appendRow(EXERCISE_HEADERS.map(function (h) { return record[h]; }));
  return record;
}

function updateExercise_(payload) {
  const exerciseId = String(payload.exercise_id || '').trim();
  if (!exerciseId) throw new Error('缺少 exercise_id');

  const sheet = getSheet_(CONFIG.SHEETS.EXERCISES, EXERCISE_HEADERS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];

  for (let i = 1; i < values.length; i++) {
    const rowObj = rowToObject_(headers, values[i]);
    if (String(rowObj.exercise_id) !== exerciseId) continue;

    if (payload.name !== undefined) rowObj.name = String(payload.name).trim();
    if (payload.muscle_group !== undefined) rowObj.muscle_group = String(payload.muscle_group).trim();
    if (payload.equipment !== undefined) rowObj.equipment = String(payload.equipment).trim();
    if (payload.default_unit !== undefined) rowObj.default_unit = String(payload.default_unit).trim();
    if (payload.notes !== undefined) rowObj.notes = String(payload.notes).trim();

    if (payload.photo_base64) {
      const uploaded = savePhotoToDrive_(
        payload.photo_base64,
        payload.photo_mime_type,
        exerciseId + '_' + sanitizeFileName_(rowObj.name)
      );
      rowObj.photo_file_id = uploaded.fileId;
      rowObj.photo_url = uploaded.thumbnailUrl;
    }

    const updatedRow = EXERCISE_HEADERS.map(function (h) { return rowObj[h]; });
    sheet.getRange(i + 1, 1, 1, EXERCISE_HEADERS.length).setValues([updatedRow]);
    return rowObj;
  }

  throw new Error('找不到指定的動作: ' + exerciseId);
}

function deleteExercise_(exerciseId) {
  if (!exerciseId) throw new Error('缺少 exercise_id');

  const sheet = getSheet_(CONFIG.SHEETS.EXERCISES, EXERCISE_HEADERS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx = headers.indexOf('exercise_id');
  const activeIdx = headers.indexOf('active');

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idIdx]) === String(exerciseId)) {
      // 軟刪除：保留歷史訓練紀錄參照
      sheet.getRange(i + 1, activeIdx + 1).setValue(false);
      return true;
    }
  }
  return false;
}

/* ============================================================================
 * 訓練紀錄 (Logs) 讀寫邏輯
 * ==========================================================================*/

function getLogs_(filters) {
  const sheet = getSheet_(CONFIG.SHEETS.LOGS, LOG_HEADERS);
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  const headers = values[0];
  const results = [];

  for (let i = 1; i < values.length; i++) {
    const rowObj = rowToObject_(headers, values[i]);
    if (!rowObj.log_id) continue;

    // 正規化 date（Google Sheets 可能將日期轉成 Date 物件）
    rowObj.date = formatDateCell_(rowObj.date);
    rowObj.set_no = Number(rowObj.set_no) || 1;
    rowObj.weight = rowObj.weight === '' ? 0 : Number(rowObj.weight);
    rowObj.reps = rowObj.reps === '' ? 0 : Number(rowObj.reps);

    if (filters.date && rowObj.date !== filters.date) continue;
    if (filters.exercise_id && String(rowObj.exercise_id) !== String(filters.exercise_id)) continue;

    results.push(rowObj);
  }

  // 最新的在前面
  results.sort(function (a, b) {
    return String(b.timestamp).localeCompare(String(a.timestamp));
  });

  if (filters.limit && results.length > filters.limit) {
    return results.slice(0, filters.limit);
  }
  return results;
}

function addLogs_(payload) {
  const sheet = getSheet_(CONFIG.SHEETS.LOGS, LOG_HEADERS);
  const exercises = getExercises_(true);
  const items = Array.isArray(payload.sets) && payload.sets.length > 0 ? payload.sets : [payload];

  const existingLogs = getLogs_({ limit: 5000 });
  const createdLogs = [];
  const rowsToAppend = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const date = formatDateInput_(item.date || payload.date);

    // 支援傳 exercise_id 或只傳 exercise_name（方便 iPhone 捷徑直接用名稱選）
    let exercise = null;
    if (item.exercise_id || payload.exercise_id) {
      const targetId = String(item.exercise_id || payload.exercise_id).trim();
      exercise = exercises.find(function (ex) { return ex.exercise_id === targetId; });
    }
    if (!exercise && (item.exercise_name || payload.exercise_name)) {
      const targetName = String(item.exercise_name || payload.exercise_name).trim();
      exercise = exercises.find(function (ex) { return ex.name === targetName; });
    }

    const exerciseId = exercise ? exercise.exercise_id : String(item.exercise_id || payload.exercise_id || 'custom').trim();
    const exerciseName = exercise
      ? exercise.name
      : String(item.exercise_name || payload.exercise_name || '').trim();

    if (!exerciseName) throw new Error('請指定動作 (exercise_id 或 exercise_name)');

    // 若未傳 set_no，自動計算該日期該動作的下一組
    let setNo = Number(item.set_no);
    if (!setNo || isNaN(setNo)) {
      const sameDayCount = existingLogs.filter(function (l) {
        return l.date === date && l.exercise_id === exerciseId;
      }).length + createdLogs.filter(function (l) {
        return l.date === date && l.exercise_id === exerciseId;
      }).length;
      setNo = sameDayCount + 1;
    }

    const weight = item.weight === '' || item.weight === undefined || item.weight === null ? 0 : Number(item.weight);
    const reps = item.reps === '' || item.reps === undefined || item.reps === null ? 0 : Number(item.reps);
    const unit = String(item.unit || payload.unit || (exercise && exercise.default_unit) || 'kg').trim();
    const notes = String(item.notes !== undefined ? item.notes : (payload.notes || '')).trim();

    const timestamp = nowIso_();
    const logId = 'log_' + Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyyMMddHHmmss') + '_' + randomCode_(4);

    const record = {
      log_id: logId,
      date: date,
      timestamp: timestamp,
      exercise_id: exerciseId,
      exercise_name: exerciseName,
      set_no: setNo,
      weight: isNaN(weight) ? 0 : weight,
      unit: unit,
      reps: isNaN(reps) ? 0 : reps,
      notes: notes,
    };

    createdLogs.push(record);
    rowsToAppend.push(LOG_HEADERS.map(function (h) { return record[h]; }));
  }

  if (rowsToAppend.length > 0) {
    const startRow = sheet.getLastRow() + 1;
    sheet.getRange(startRow, 1, rowsToAppend.length, LOG_HEADERS.length).setValues(rowsToAppend);
  }

  return createdLogs;
}

function updateLog_(payload) {
  const logId = String(payload.log_id || '').trim();
  if (!logId) throw new Error('缺少 log_id');

  const sheet = getSheet_(CONFIG.SHEETS.LOGS, LOG_HEADERS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];

  for (let i = 1; i < values.length; i++) {
    const rowObj = rowToObject_(headers, values[i]);
    if (String(rowObj.log_id) !== logId) continue;

    rowObj.date = payload.date !== undefined ? formatDateInput_(payload.date) : formatDateCell_(rowObj.date);
    if (payload.weight !== undefined) {
      const w = Number(payload.weight);
      rowObj.weight = isNaN(w) ? 0 : w;
    }
    if (payload.unit !== undefined) rowObj.unit = String(payload.unit).trim() || rowObj.unit;
    if (payload.reps !== undefined) {
      const r = Number(payload.reps);
      rowObj.reps = isNaN(r) ? 0 : r;
    }
    if (payload.notes !== undefined) rowObj.notes = String(payload.notes).trim();

    const updatedRow = LOG_HEADERS.map(function (h) { return rowObj[h]; });
    sheet.getRange(i + 1, 1, 1, LOG_HEADERS.length).setValues([updatedRow]);
    return rowObj;
  }

  throw new Error('找不到指定的訓練紀錄: ' + logId);
}

function deleteLog_(logId) {
  if (!logId) throw new Error('缺少 log_id');

  const sheet = getSheet_(CONFIG.SHEETS.LOGS, LOG_HEADERS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx = headers.indexOf('log_id');

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idIdx]) === String(logId)) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

/* ============================================================================
 * Google Drive 照片上傳輔助函式
 * ==========================================================================*/

function getOrCreatePhotoFolder_() {
  const props = PropertiesService.getScriptProperties();

  // 1. 優先鎖定 CONFIG.PHOTO_FOLDER_ID（最嚴格，直接綁定單一資料夾）
  const configuredId = String(CONFIG.PHOTO_FOLDER_ID || '').trim();
  if (configuredId) {
    const pinned = DriveApp.getFolderById(configuredId);
    if (pinned.isTrashed()) {
      throw new Error('指定的器材照片資料夾已被移至垃圾桶，請確認 CONFIG.PHOTO_FOLDER_ID');
    }
    props.setProperty('PHOTO_FOLDER_ID', pinned.getId());
    return pinned;
  }

  // 2. 次優先：讀取先前紀錄的資料夾 ID
  const savedId = props.getProperty('PHOTO_FOLDER_ID');
  if (savedId) {
    try {
      const existing = DriveApp.getFolderById(savedId);
      if (!existing.isTrashed()) return existing;
    } catch (_) {
      // 資料夾被刪除或無法存取，重新建立
    }
  }

  // 3. 嘗試找同名資料夾或新建
  const folders = DriveApp.getFoldersByName(CONFIG.PHOTO_FOLDER_NAME);
  let folder;
  if (folders.hasNext()) {
    folder = folders.next();
  } else {
    folder = DriveApp.createFolder(CONFIG.PHOTO_FOLDER_NAME);
  }

  props.setProperty('PHOTO_FOLDER_ID', folder.getId());
  return folder;
}

/**
 * 資料夾白名單驗證：確保指定檔案確實位於器材照片資料夾內，且未在垃圾桶中
 */
function assertFileInPhotoFolder_(fileId) {
  const allowedFolder = getOrCreatePhotoFolder_();
  const allowedFolderId = allowedFolder.getId();

  let file;
  try {
    file = DriveApp.getFileById(fileId);
  } catch (_) {
    throw new Error('拒絕存取：找不到指定的照片檔案');
  }

  if (file.isTrashed()) {
    throw new Error('拒絕存取：檔案已刪除');
  }

  const parents = file.getParents();
  let inAllowedFolder = false;
  while (parents.hasNext()) {
    if (parents.next().getId() === allowedFolderId) {
      inAllowedFolder = true;
      break;
    }
  }

  if (!inAllowedFolder) {
    throw new Error('拒絕存取：此檔案不在允許的器材照片資料夾內');
  }

  return file;
}

/**
 * 僅允許讀取白名單資料夾內的圖片檔案
 */
function readWhitelistedPhoto_(fileId) {
  const file = assertFileInPhotoFolder_(fileId);
  const blob = file.getBlob();
  const mimeType = String(blob.getContentType() || '');

  if (mimeType.indexOf('image/') !== 0) {
    throw new Error('拒絕存取：僅允許讀取圖片檔案');
  }

  const base64 = Utilities.base64Encode(blob.getBytes());
  return {
    fileId: fileId,
    dataUrl: 'data:' + mimeType + ';base64,' + base64,
  };
}

function savePhotoToDrive_(base64Input, mimeTypeInput, baseFileName) {
  let raw = String(base64Input || '').trim();
  let mimeType = mimeTypeInput || 'image/jpeg';

  // 處理瀏覽器 Data URL 格式：data:image/jpeg;base64,xxxx
  const dataUrlMatch = raw.match(/^data:([^;]+);base64,(.*)$/s);
  if (dataUrlMatch) {
    mimeType = dataUrlMatch[1];
    raw = dataUrlMatch[2];
  }

  if (String(mimeType).indexOf('image/') !== 0) {
    throw new Error('僅允許上傳圖片格式');
  }

  // 移除換行與空白（iPhone 捷徑 Base64 編碼預設每 76 字元換行）
  raw = raw.replace(/\s+/g, '');

  const bytes = Utilities.base64Decode(raw);
  const ext = mimeType.indexOf('png') !== -1 ? 'png' : mimeType.indexOf('webp') !== -1 ? 'webp' : 'jpg';
  const fileName = baseFileName + '.' + ext;

  const folder = getOrCreatePhotoFolder_();
  const blob = Utilities.newBlob(bytes, mimeType, fileName);
  const file = folder.createFile(blob);

  if (CONFIG.PHOTO_PUBLIC) {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  }

  const fileId = file.getId();
  return {
    fileId: fileId,
    thumbnailUrl: CONFIG.PHOTO_PUBLIC ? buildThumbnailUrl_(fileId) : '',
  };
}

function buildThumbnailUrl_(fileId) {
  return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(fileId) + '&sz=w800';
}

/* ============================================================================
 * 通用工具函式
 * ==========================================================================*/

function verifyApiKey_(key) {
  if (!CONFIG.API_KEY || CONFIG.API_KEY === 'CHANGE_ME_TO_YOUR_SECRET_KEY') {
    throw new Error('請先在 Apps Script 的 CONFIG.API_KEY 設定你自己的密鑰');
  }
  if (String(key || '').trim() !== CONFIG.API_KEY) {
    throw new Error('API Key 驗證失敗');
  }
}

function ensureSheet_(ss, name, headers, widths) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#1e293b');
    headerRange.setFontColor('#ffffff');
    sheet.setFrozenRows(1);

    if (widths) {
      for (let i = 0; i < widths.length; i++) {
        sheet.setColumnWidth(i + 1, widths[i]);
      }
    }
  } else {
    // 自動向後相容：若舊試算表缺少新增欄位（例如 equipment），自動補到表頭尾端
    const existingCols = sheet.getLastColumn();
    const currentHeaders = existingCols > 0
      ? sheet.getRange(1, 1, 1, existingCols).getValues()[0].map(function (v) { return String(v).trim(); })
      : [];
    const missingHeaders = headers.filter(function (h) { return currentHeaders.indexOf(h) === -1; });
    if (missingHeaders.length > 0) {
      const startCol = existingCols + 1;
      const newRange = sheet.getRange(1, startCol, 1, missingHeaders.length);
      newRange.setValues([missingHeaders]);
      newRange.setFontWeight('bold');
      newRange.setBackground('#1e293b');
      newRange.setFontColor('#ffffff');
    }
  }
  return sheet;
}

function getSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ensureSheet_(ss, name, headers);
}

function rowToObject_(headers, row) {
  const obj = {};
  for (let i = 0; i < headers.length; i++) {
    obj[headers[i]] = row[i];
  }
  return obj;
}

function formatDateCell_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  }
  return String(val || '').slice(0, 10);
}

function formatDateInput_(val) {
  if (!val) {
    return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  }
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
}

function nowIso_() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

function randomCode_(len) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function sanitizeFileName_(name) {
  return String(name || 'exercise')
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .slice(0, 40);
}

function jsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
