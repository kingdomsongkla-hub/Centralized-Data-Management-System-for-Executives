/**
 * Google Apps Script (Code.gs) สำหรับจัดการชีต "Input" (Google Forms) และ "History" (ถ้ามี)
 * - ไม่ลบหรือล้างข้อมูลต้นฉบับในชีต "Input" และ "History"
 * - ใช้ LockService ป้องกันการเขียนชนกัน
 * - doGet(e) คืนค่า JSON { status, message, data } เสมอ
 */

const CONFIG = {
  INPUT_SHEET_NAME: 'Input',
  HISTORY_SHEET_NAME: 'History',
  PENDING_SHEET_NAME: 'Queue_Pending',
  REVIEWED_SHEET_NAME: 'Queue_Reviewed',
  TIMEZONE: 'Asia/Bangkok',
  DATE_FORMAT: 'yyyy-MM-dd HH:mm:ss',
  LOCK_TIMEOUT_MS: 15000,
  STATUS_DEFAULT: 'รอตรวจสอบ',
  STATUS_OPTIONS: [
    'รอตรวจสอบ',
    'กำลังดำเนินการ',
    'ผ่าน',
    'ไม่ผ่าน',
    'ยกเลิกการสมัคร',
  ],
  DUPLICATE_HEADER: 'ตรวจสอบซ้ำ',
  ID_HEADER: 'ApplicantID',
  STATUS_HEADER: 'สถานะ',
};

const HEADER_ALIASES = {
  timestamp: ['timestamp', 'ประทับเวลา', 'วันเวลา', 'วันที่ส่ง', 'time stamp'],
  robloxName: ['name in roblox', 'roblox name', 'ชื่อ roblox', 'ชื่อใน roblox', 'robloxname', 'roblox username'],
  discordName: ['name in discord', 'discord name', 'ชื่อ discord', 'ชื่อใน discord', 'discordname', 'discord username'],
  robloxProfile: ['roblox profile', 'roblox url', 'roblox profile url', 'ลิงก์ roblox', 'โปรไฟล์ roblox', 'ลิงก์โปรไฟล์ roblox'],
  equipment: ['gaming equipment', 'equipment', 'อุปกรณ์', 'อุปกรณ์ที่ใช้งาน', 'อุปกรณ์เล่นเกม'],
  organization: ['apply to an organization', 'organization', 'agency', 'หน่วยงาน', 'สังกัด', 'หน่วยงานที่สมัคร'],
  status: ['สถานะ', 'status', 'ผลการคัดเลือก', 'ผลการพิจารณา', 'state'],
  applicantId: ['applicantid', 'applicant id', 'รหัสผู้สมัคร', 'app id', 'appid'],
  duplicateFlag: ['ตรวจสอบซ้ำ', 'duplicateflag', 'duplicate flag', 'duplicate', 'สถานะซ้ำ', 'ข้อมูลซ้ำ'],
};

/**
 * เมนูลัดบน Google Sheets สำหรับสั่งจัดหมวดหมู่ด้วยตนเอง
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('จัดการคิวผู้สมัคร')
    .addItem('จัดหมวดหมู่ชีต Input', 'organizeInputSheet')
    .addToUi();
}

/**
 * Trigger เมื่อมีคนส่ง Google Form (ผูกเป็น Installable Trigger ชี้มาที่ฟังก์ชันนี้ได้)
 */
function onFormSubmit() {
  return organizeInputSheet();
}

/**
 * ฟังก์ชันหลักสำหรับจัดหมวดหมู่และเตรียมข้อมูลชีต Input โดยไม่ลบข้อมูลต้นฉบับ
 * @returns {{status: string, message: string, data: Object}}
 */
function organizeInputSheet() {
  const lock = LockService.getScriptLock();
  try {
    const acquired = lock.tryLock(CONFIG.LOCK_TIMEOUT_MS);
    if (!acquired) {
      return createResponse_(
        'error',
        'ระบบกำลังประมวลผลคำขออื่นอยู่ กรุณาลองใหม่อีกครั้ง',
        null
      );
    }

    const result = organizeInputSheetCore_();
    return createResponse_(
      'ok',
      'จัดหมวดหมู่ชีต Input และอัปเดตชีตสรุปเรียบร้อยแล้ว',
      result
    );
  } catch (err) {
    return createResponse_(
      'error',
      'เกิดข้อผิดพลาดในการจัดหมวดหมู่: ' + getErrorMessage_(err),
      null
    );
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {
      // ignore release error
    }
  }
}

/**
 * Web App HTTP GET Endpoint
 * - ?action=applicants คืนค่า JSON แยกหมวดหมู่พร้อมจำนวนสรุป
 * - ?action=organize   สั่งจัดหมวดหมู่ก่อนดึงข้อมูลสรุปล่าสุด
 */
function doGet(e) {
  const lock = LockService.getScriptLock();
  try {
    const acquired = lock.tryLock(CONFIG.LOCK_TIMEOUT_MS);
    if (!acquired) {
      return buildJsonOutput_(
        'error',
        'ระบบกำลังประมวลผลคำขออื่นอยู่ กรุณาลองใหม่อีกครั้ง',
        null
      );
    }

    const action = String((e && e.parameter && e.parameter.action) || '')
      .trim()
      .toLowerCase();

    if (action === 'organize') {
      const organizeResult = organizeInputSheetCore_();
      const applicantsData = readApplicantsGrouped_();
      return buildJsonOutput_(
        'ok',
        'จัดหมวดหมู่ตารางและดึงข้อมูลผู้สมัครเรียบร้อยแล้ว',
        {
          organizeResult: organizeResult,
          summary: applicantsData.summary,
          groups: applicantsData.groups,
          updatedAt: applicantsData.updatedAt,
        }
      );
    }

    if (action === 'applicants') {
      const applicantsData = readApplicantsGrouped_();
      return buildJsonOutput_(
        'ok',
        'ดึงข้อมูลผู้สมัครแยกตามหมวดหมู่เรียบร้อยแล้ว',
        applicantsData
      );
    }

    return buildJsonOutput_(
      'error',
      'กรุณาระบุพารามิเตอร์ action ที่รองรับ (applicants หรือ organize)',
      {
        supportedActions: ['applicants', 'organize'],
      }
    );
  } catch (err) {
    return buildJsonOutput_(
      'error',
      'เกิดข้อผิดพลาดในระบบหลังบ้าน: ' + getErrorMessage_(err),
      null
    );
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {
      // ignore release error
    }
  }
}

/**
 * Core logic ที่รันภายใต้ LockService แล้ว
 */
function organizeInputSheetCore_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const inputSheet = ss.getSheetByName(CONFIG.INPUT_SHEET_NAME);
  if (!inputSheet) {
    throw new Error('ไม่พบชีตชื่อ "' + CONFIG.INPUT_SHEET_NAME + '"');
  }

  const lastRow = inputSheet.getLastRow();
  let lastCol = inputSheet.getLastColumn();
  if (lastRow < 1 || lastCol < 1) {
    return {
      totalRows: 0,
      generatedIds: 0,
      defaultedStatuses: 0,
      trimmedCells: 0,
      formattedTimestamps: 0,
      duplicateRows: 0,
      pendingSheetCount: 0,
      reviewedSheetCount: 0,
      historyLogged: false,
    };
  }

  // 1) ตรวจจับหัวตารางแถวที่ 1 แบบยืดหยุ่น
  const initialHeaders = inputSheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  let colMap = detectHeaderColumns_(initialHeaders);

  // เพิ่มคอลัมน์ที่จำเป็นต่อท้ายเท่านั้น (ไม่แทรกหรือเลื่อนคอลัมน์เดิม)
  const headersToAdd = [];
  if (colMap.applicantId === -1) {
    headersToAdd.push({ key: 'applicantId', title: CONFIG.ID_HEADER });
  }
  if (colMap.status === -1) {
    headersToAdd.push({ key: 'status', title: CONFIG.STATUS_HEADER });
  }
  if (colMap.duplicateFlag === -1) {
    headersToAdd.push({ key: 'duplicateFlag', title: CONFIG.DUPLICATE_HEADER });
  }

  if (headersToAdd.length > 0) {
    headersToAdd.forEach(function (item) {
      lastCol += 1;
      inputSheet.getRange(1, lastCol).setValue(item.title);
      colMap[item.key] = lastCol - 1; // 0-based index
    });
  }

  const headers = inputSheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  const dataRowCount = lastRow - 1;

  if (dataRowCount <= 0) {
    applyStatusValidationAndFormatting_(inputSheet, colMap, Math.max(lastRow, 2));
    writeSummarySheets_(ss, ['แถวต้นฉบับ'].concat(headers), [], []);
    return {
      totalRows: 0,
      generatedIds: 0,
      defaultedStatuses: 0,
      trimmedCells: 0,
      formattedTimestamps: 0,
      duplicateRows: 0,
      pendingSheetCount: 0,
      reviewedSheetCount: 0,
      historyLogged: false,
    };
  }

  const valuesRange = inputSheet.getRange(2, 1, dataRowCount, lastCol);
  const rows = valuesRange.getValues();

  // 2) สแกนเลขลำดับ ApplicantID ที่มีอยู่แล้ว เพื่อไม่ให้ซ้ำและไม่ทับของเดิม
  const maxSeqByDate = {};

  rows.forEach(function (row) {
    if (isRowCompletelyEmpty_(row)) return;
    const rawId = normalizeText_(row[colMap.applicantId]);
    if (!rawId) return;

    const match = rawId.match(/^APP-(\d{8})-(\d+)$/i);
    if (match) {
      const dateKey = match[1];
      const seq = parseInt(match[2], 10);
      if (!maxSeqByDate[dateKey] || seq > maxSeqByDate[dateKey]) {
        maxSeqByDate[dateKey] = seq;
      }
    }
  });

  // เตรียมอัปเดตเฉพาะคอลัมน์ที่จำเป็น (ไม่เขียนทับทั้งแถวเพื่อรักษาสูตรหรือรูปแบบเดิมในคอลัมน์อื่น)
  const colUpdates = {
    timestamp: [],
    robloxName: [],
    discordName: [],
    applicantId: [],
    status: [],
    duplicateFlag: [],
  };

  let generatedIds = 0;
  let defaultedStatuses = 0;
  let trimmedCells = 0;
  let formattedTimestamps = 0;
  let duplicateRows = 0;

  const seenIdMap = {};
  const seenPairMap = {};

  const pendingExportRows = [];
  const reviewedExportRows = [];
  const exportHeaderRow = ['แถวต้นฉบับ'].concat(headers);

  rows.forEach(function (row, idx) {
    const sheetRowNum = idx + 2;
    const workingRow = row.slice();

    if (isRowCompletelyEmpty_(workingRow)) {
      if (colMap.timestamp !== -1) colUpdates.timestamp.push([workingRow[colMap.timestamp]]);
      if (colMap.robloxName !== -1) colUpdates.robloxName.push([workingRow[colMap.robloxName]]);
      if (colMap.discordName !== -1) colUpdates.discordName.push([workingRow[colMap.discordName]]);
      colUpdates.applicantId.push([workingRow[colMap.applicantId]]);
      colUpdates.status.push([workingRow[colMap.status]]);
      colUpdates.duplicateFlag.push(['']);
      return;
    }

    // 2.1 จัดรูปแบบวันที่ Timestamp ให้สม่ำเสมอ
    let rowDateForId = new Date();
    if (colMap.timestamp !== -1) {
      const parsedDate = parseDateValue_(workingRow[colMap.timestamp]);
      if (parsedDate) {
        rowDateForId = parsedDate;
        if (!(workingRow[colMap.timestamp] instanceof Date)) {
          formattedTimestamps += 1;
        }
        workingRow[colMap.timestamp] = parsedDate;
      }
      colUpdates.timestamp.push([workingRow[colMap.timestamp]]);
    }

    // 2.2 Trim ช่องว่างหน้า-หลังของชื่อ Roblox / Discord
    let robloxName = '';
    if (colMap.robloxName !== -1) {
      const original = workingRow[colMap.robloxName];
      const trimmed = normalizeText_(original);
      if (typeof original === 'string' && original !== trimmed) {
        trimmedCells += 1;
      }
      robloxName = trimmed;
      workingRow[colMap.robloxName] = original === '' ? '' : trimmed;
      colUpdates.robloxName.push([workingRow[colMap.robloxName]]);
    }

    let discordName = '';
    if (colMap.discordName !== -1) {
      const original = workingRow[colMap.discordName];
      const trimmed = normalizeText_(original);
      if (typeof original === 'string' && original !== trimmed) {
        trimmedCells += 1;
      }
      discordName = trimmed;
      workingRow[colMap.discordName] = original === '' ? '' : trimmed;
      colUpdates.discordName.push([workingRow[colMap.discordName]]);
    }

    // 2.3 สร้าง ApplicantID อัตโนมัติเฉพาะแถวที่ยังว่าง
    let applicantId = normalizeText_(workingRow[colMap.applicantId]);
    if (!applicantId) {
      const dateKey = Utilities.formatDate(rowDateForId, CONFIG.TIMEZONE, 'yyyyMMdd');
      const nextSeq = (maxSeqByDate[dateKey] || 0) + 1;
      maxSeqByDate[dateKey] = nextSeq;
      applicantId = 'APP-' + dateKey + '-' + padNumber_(nextSeq, 3);
      workingRow[colMap.applicantId] = applicantId;
      generatedIds += 1;
    }
    colUpdates.applicantId.push([workingRow[colMap.applicantId]]);

    // 2.4 เติมค่าเริ่มต้น "รอตรวจสอบ" หากสถานะยังว่าง
    let status = normalizeText_(workingRow[colMap.status]);
    if (!status) {
      status = CONFIG.STATUS_DEFAULT;
      workingRow[colMap.status] = status;
      defaultedStatuses += 1;
    }
    colUpdates.status.push([workingRow[colMap.status]]);

    // 2.5 ตรวจจับแถวซ้ำ (อิงจาก ApplicantID หรือคู่ Name in Roblox + Name in Discord)
    const reasons = [];
    const idKey = applicantId.toUpperCase();
    if (idKey) {
      if (seenIdMap[idKey]) {
        reasons.push('ApplicantID ซ้ำกับแถว ' + seenIdMap[idKey]);
      } else {
        seenIdMap[idKey] = sheetRowNum;
      }
    }

    const rKey = robloxName.toLowerCase();
    const dKey = discordName.toLowerCase();
    if (rKey && dKey) {
      const pairKey = rKey + '||' + dKey;
      if (seenPairMap[pairKey]) {
        reasons.push('ชื่อ Roblox+Discord ซ้ำกับแถว ' + seenPairMap[pairKey]);
      } else {
        seenPairMap[pairKey] = sheetRowNum;
      }
    }

    const dupNote = reasons.length > 0 ? 'ซ้ำ: ' + reasons.join(', ') : '';
    if (dupNote) {
      duplicateRows += 1;
    }
    workingRow[colMap.duplicateFlag] = dupNote;
    colUpdates.duplicateFlag.push([dupNote]);

    // จัดเตรียมข้อมูลส่งเข้าชีตสรุป Queue_Pending / Queue_Reviewed
    const category = categorizeStatus_(status);
    const exportRow = [sheetRowNum].concat(
      workingRow.map(function (cell, cIdx) {
        if (cIdx === colMap.timestamp && cell instanceof Date) {
          return Utilities.formatDate(cell, CONFIG.TIMEZONE, CONFIG.DATE_FORMAT);
        }
        return cell;
      })
    );

    if (category === 'pending' || category === 'inProgress') {
      pendingExportRows.push(exportRow);
    } else if (
      category === 'approved' ||
      category === 'rejected' ||
      category === 'cancelled'
    ) {
      reviewedExportRows.push(exportRow);
    } else {
      pendingExportRows.push(exportRow);
    }
  });

  // 3) เขียนกลับเฉพาะคอลัมน์ที่เกี่ยวข้องในชีต Input
  if (colMap.timestamp !== -1 && colUpdates.timestamp.length > 0) {
    const tsRange = inputSheet.getRange(2, colMap.timestamp + 1, dataRowCount, 1);
    tsRange.setValues(colUpdates.timestamp);
    tsRange.setNumberFormat(CONFIG.DATE_FORMAT);
  }
  if (colMap.robloxName !== -1 && colUpdates.robloxName.length > 0) {
    inputSheet.getRange(2, colMap.robloxName + 1, dataRowCount, 1).setValues(colUpdates.robloxName);
  }
  if (colMap.discordName !== -1 && colUpdates.discordName.length > 0) {
    inputSheet.getRange(2, colMap.discordName + 1, dataRowCount, 1).setValues(colUpdates.discordName);
  }
  inputSheet.getRange(2, colMap.applicantId + 1, dataRowCount, 1).setValues(colUpdates.applicantId);
  inputSheet.getRange(2, colMap.status + 1, dataRowCount, 1).setValues(colUpdates.status);
  inputSheet.getRange(2, colMap.duplicateFlag + 1, dataRowCount, 1).setValues(colUpdates.duplicateFlag);

  // 4) ตั้งค่า Data Validation และ Conditional Formatting สีสถานะ / แถวซ้ำ
  applyStatusValidationAndFormatting_(inputSheet, colMap, lastRow);

  // 5) อัปเดตชีตสรุป Queue_Pending และ Queue_Reviewed (ทับเฉพาะชีตสรุป)
  writeSummarySheets_(ss, exportHeaderRow, pendingExportRows, reviewedExportRows);

  // 6) บันทึก History (ถ้ามีชีต History และมีการเปลี่ยนแปลง)
  const totalChanges = generatedIds + defaultedStatuses + trimmedCells + formattedTimestamps;
  let historyLogged = false;
  if (totalChanges > 0 || duplicateRows > 0) {
    historyLogged = appendHistoryIfExists_(ss, {
      action: 'organizeInputSheet',
      detail:
        'สร้าง ID ใหม่ ' + generatedIds +
        ', เติมสถานะเริ่มต้น ' + defaultedStatuses +
        ', Trim ชื่อ ' + trimmedCells +
        ', จัดรูปแบบวันที่ ' + formattedTimestamps +
        ', พบแถวซ้ำ ' + duplicateRows,
    });
  }

  return {
    totalRows: pendingExportRows.length + reviewedExportRows.length,
    generatedIds: generatedIds,
    defaultedStatuses: defaultedStatuses,
    trimmedCells: trimmedCells,
    formattedTimestamps: formattedTimestamps,
    duplicateRows: duplicateRows,
    pendingSheetCount: pendingExportRows.length,
    reviewedSheetCount: reviewedExportRows.length,
    historyLogged: historyLogged,
  };
}

/**
 * อ่านข้อมูลผู้สมัครจากชีต Input แยกกลุ่ม pending / inProgress / approved / rejected / cancelled
 */
function readApplicantsGrouped_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const inputSheet = ss.getSheetByName(CONFIG.INPUT_SHEET_NAME);
  if (!inputSheet) {
    throw new Error('ไม่พบชีตชื่อ "' + CONFIG.INPUT_SHEET_NAME + '"');
  }

  const lastRow = inputSheet.getLastRow();
  const lastCol = inputSheet.getLastColumn();

  const groups = {
    pending: [],
    inProgress: [],
    approved: [],
    rejected: [],
    cancelled: [],
  };

  const summary = {
    total: 0,
    pending: 0,
    inProgress: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
    duplicates: 0,
  };

  if (lastRow < 2 || lastCol < 1) {
    return {
      summary: summary,
      groups: groups,
      updatedAt: Utilities.formatDate(new Date(), CONFIG.TIMEZONE, CONFIG.DATE_FORMAT),
    };
  }

  const headers = inputSheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  const colMap = detectHeaderColumns_(headers);
  const rows = inputSheet.getRange(2, 1, lastRow - 1, lastCol).getValues();

  rows.forEach(function (row, idx) {
    if (isRowCompletelyEmpty_(row)) return;

    const status =
      colMap.status !== -1
        ? normalizeText_(row[colMap.status]) || CONFIG.STATUS_DEFAULT
        : CONFIG.STATUS_DEFAULT;
    const duplicateFlag =
      colMap.duplicateFlag !== -1 ? normalizeText_(row[colMap.duplicateFlag]) : '';

    const rawTimestamp = colMap.timestamp !== -1 ? row[colMap.timestamp] : '';
    const parsedTs = parseDateValue_(rawTimestamp);
    const timestamp = parsedTs
      ? Utilities.formatDate(parsedTs, CONFIG.TIMEZONE, CONFIG.DATE_FORMAT)
      : normalizeText_(rawTimestamp);

    const record = {
      rowNumber: idx + 2,
      applicantId: colMap.applicantId !== -1 ? normalizeText_(row[colMap.applicantId]) : '',
      timestamp: timestamp,
      robloxName: colMap.robloxName !== -1 ? normalizeText_(row[colMap.robloxName]) : '',
      discordName: colMap.discordName !== -1 ? normalizeText_(row[colMap.discordName]) : '',
      robloxProfile: colMap.robloxProfile !== -1 ? normalizeText_(row[colMap.robloxProfile]) : '',
      equipment: colMap.equipment !== -1 ? normalizeText_(row[colMap.equipment]) : '',
      organization: colMap.organization !== -1 ? normalizeText_(row[colMap.organization]) : '',
      status: status,
      isDuplicate: Boolean(duplicateFlag),
      duplicateNote: duplicateFlag,
    };

    const bucket = categorizeStatus_(status);
    groups[bucket].push(record);
    summary[bucket] += 1;
    summary.total += 1;
    if (record.isDuplicate) {
      summary.duplicates += 1;
    }
  });

  return {
    summary: summary,
    groups: groups,
    updatedAt: Utilities.formatDate(new Date(), CONFIG.TIMEZONE, CONFIG.DATE_FORMAT),
  };
}

/**
 * สร้างหรืออัปเดตเฉพาะชีตสรุป Queue_Pending และ Queue_Reviewed (ไม่แตะชีต Input)
 */
function writeSummarySheets_(ss, headerRow, pendingRows, reviewedRows) {
  updateSingleSummarySheet_(
    ss,
    CONFIG.PENDING_SHEET_NAME,
    headerRow,
    pendingRows,
    '#1E3A8A'
  );
  updateSingleSummarySheet_(
    ss,
    CONFIG.REVIEWED_SHEET_NAME,
    headerRow,
    reviewedRows,
    '#065F46'
  );
}

function updateSingleSummarySheet_(ss, sheetName, headerRow, rows, headerColor) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }

  sheet.clearContents();

  const colCount = headerRow.length;
  if (colCount === 0) return;

  const headerRange = sheet.getRange(1, 1, 1, colCount);
  headerRange.setValues([headerRow]);
  headerRange
    .setBackground(headerColor)
    .setFontColor('#FFFFFF')
    .setFontWeight('bold');
  sheet.setFrozenRows(1);

  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, colCount).setValues(rows);
  }
}

/**
 * ตั้งค่า Dropdown Data Validation และสี Conditional Formatting สำหรับสถานะ & แถวซ้ำ
 */
function applyStatusValidationAndFormatting_(sheet, colMap, lastRow) {
  const maxRows = Math.max(lastRow, 200);
  const statusCol = colMap.status + 1;
  const dupCol = colMap.duplicateFlag + 1;

  // Data Validation Dropdown บนคอลัมน์สถานะ (อนุญาตค่าเดิม/นอกรายการเพื่อไม่ให้ข้อมูลหาย)
  const statusRange = sheet.getRange(2, statusCol, maxRows - 1, 1);
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(CONFIG.STATUS_OPTIONS, true)
    .setAllowInvalid(true)
    .setHelpText('เลือกสถานะ: ' + CONFIG.STATUS_OPTIONS.join(', '))
    .build();
  statusRange.setDataValidation(rule);

  const dupRange = sheet.getRange(2, dupCol, maxRows - 1, 1);

  // คงกฎเดิมของคอลัมน์อื่นไว้ และแทนที่เฉพาะกฎของคอลัมน์สถานะ / ตรวจสอบซ้ำ
  const preservedRules = sheet.getConditionalFormatRules().filter(function (existingRule) {
    const ranges = existingRule.getRanges();
    return ranges.every(function (r) {
      const c = r.getColumn();
      return c !== statusCol && c !== dupCol;
    });
  });

  const statusRules = [
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('รอตรวจสอบ')
      .setBackground('#FEF3C7')
      .setFontColor('#92400E')
      .setRanges([statusRange])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('กำลังดำเนินการ')
      .setBackground('#DBEAFE')
      .setFontColor('#1E40AF')
      .setRanges([statusRange])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('ผ่าน')
      .setBackground('#D1FAE5')
      .setFontColor('#065F46')
      .setRanges([statusRange])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('ไม่ผ่าน')
      .setBackground('#FEE2E2')
      .setFontColor('#991B1B')
      .setRanges([statusRange])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('ยกเลิก')
      .setBackground('#F1F5F9')
      .setFontColor('#475569')
      .setRanges([statusRange])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('ซ้ำ')
      .setBackground('#FFEDD5')
      .setFontColor('#9A3412')
      .setRanges([dupRange])
      .build(),
  ];

  sheet.setConditionalFormatRules(preservedRules.concat(statusRules));
}

/**
 * บันทึกประวัติลงชีต History แบบ append เท่านั้น (ถ้ามีชีต History อยู่)
 */
function appendHistoryIfExists_(ss, entry) {
  const historySheet = ss.getSheetByName(CONFIG.HISTORY_SHEET_NAME);
  if (!historySheet) return false;

  const timestamp = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, CONFIG.DATE_FORMAT);
  historySheet.appendRow([timestamp, 'System (Apps Script)', entry.action, entry.detail]);
  return true;
}

/**
 * ตรวจจับตำแหน่งคอลัมน์จากแถวที่ 1 แบบยืดหยุ่น (0-based index)
 */
function detectHeaderColumns_(headers) {
  const normalizedHeaders = headers.map(function (h) {
    return normalizeHeader_(h);
  });

  const map = {
    timestamp: -1,
    robloxName: -1,
    discordName: -1,
    robloxProfile: -1,
    equipment: -1,
    organization: -1,
    status: -1,
    applicantId: -1,
    duplicateFlag: -1,
  };

  Object.keys(HEADER_ALIASES).forEach(function (fieldKey) {
    const aliases = HEADER_ALIASES[fieldKey];
    // 1) ค้นหาแบบตรงตัวก่อน
    for (let i = 0; i < normalizedHeaders.length; i++) {
      if (aliases.indexOf(normalizedHeaders[i]) !== -1) {
        map[fieldKey] = i;
        return;
      }
    }
    // 2) ค้นหาแบบบางส่วน (รองรับหัวตารางที่มีคำอธิบายต่อท้าย)
    for (let i = 0; i < normalizedHeaders.length; i++) {
      const h = normalizedHeaders[i];
      if (!h) continue;
      for (let j = 0; j < aliases.length; j++) {
        if (h.indexOf(aliases[j]) !== -1) {
          map[fieldKey] = i;
          return;
        }
      }
    }
  });

  return map;
}

function categorizeStatus_(rawStatus) {
  const s = normalizeText_(rawStatus).toLowerCase();
  if (!s || s === 'รอตรวจสอบ' || s === 'pending') return 'pending';
  if (s === 'กำลังดำเนินการ' || s === 'in progress' || s === 'inprogress') return 'inProgress';
  if (s === 'ผ่าน' || s === 'approved' || s === 'pass') return 'approved';
  if (s === 'ไม่ผ่าน' || s === 'rejected' || s === 'fail') return 'rejected';
  if (s.indexOf('ยกเลิก') !== -1 || s === 'cancelled' || s === 'canceled') return 'cancelled';
  return 'pending';
}

function normalizeHeader_(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeText_(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function parseDateValue_(value) {
  if (!value) return null;
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value;
  }
  const str = String(value).trim();
  if (!str) return null;
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }
  // รองรับรูปแบบ dd/MM/yyyy หรือ dd/MM/yyyy HH:mm:ss
  const m = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) {
    const day = parseInt(m[1], 10);
    const month = parseInt(m[2], 10) - 1;
    const year = parseInt(m[3], 10);
    const hour = m[4] ? parseInt(m[4], 10) : 0;
    const minute = m[5] ? parseInt(m[5], 10) : 0;
    const second = m[6] ? parseInt(m[6], 10) : 0;
    const dt = new Date(year, month, day, hour, minute, second);
    if (!isNaN(dt.getTime())) return dt;
  }
  return null;
}

function isRowCompletelyEmpty_(row) {
  return row.every(function (cell) {
    return cell === '' || cell === null || cell === undefined;
  });
}

function padNumber_(num, length) {
  let str = String(num);
  while (str.length < length) {
    str = '0' + str;
  }
  return str;
}

function createResponse_(status, message, data) {
  return {
    status: status,
    message: message,
    data: data,
  };
}

function buildJsonOutput_(status, message, data) {
  const payload = createResponse_(status, message, data);
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getErrorMessage_(err) {
  if (err && err.message) return err.message;
  return String(err);
}
