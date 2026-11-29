// 4 C's Check-In: Google Sheets backend.
// Paste into Extensions > Apps Script of a new Google Sheet, then
// Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
// Every change is appended as one row: timestamp, kind, id, JSON data.
// The app replays the rows, latest row per kind+id wins, so nothing is ever overwritten.

const SHEET = 'log';

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const values = sheet_().getDataRange().getValues();
  const rows = [];
  values.forEach(function (r) {
    if (!r[1]) return;
    try { rows.push({ ts: String(r[0]), kind: String(r[1]), id: String(r[2]), data: JSON.parse(r[3]) }); } catch (e) {}
  });
  return json_({ ok: true, rows: rows });
}

const KINDS = ['roster', 'event', 'response', 'coach', 'settings'];

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (KINDS.indexOf(b.kind) < 0 || !b.id) return json_({ ok: false, error: 'bad row' });
    const data = JSON.stringify(b.data);
    if (data.length > 5000) return json_({ ok: false, error: 'too big' });
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet_().appendRow([new Date().toISOString(), b.kind, String(b.id).slice(0, 120), data]);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}
