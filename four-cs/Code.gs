// 4 C's Check-In: Google Apps Script backend + host.
//
// Setup (once):
//   1. Open the Google Sheet you want results in. Extensions > Apps Script.
//   2. Delete what's there, paste this whole file, and save.
//   3. Deploy > New deployment > (gear) Web app. Execute as: Me. Who has access: Anyone.
//      Deploy, approve access, and copy the web-app URL. That URL is the app: send it to the other coach.
//
// The app page itself is loaded from GitHub (APP_URL), so updates pushed there show up
// without redeploying. To pin a copy instead, add an HTML file named "index" with four-cs/index.html.
//
// Every change is appended to the "log" tab (timestamp, kind, id, JSON). The app replays it,
// latest row per kind+id wins. The "Scores" tab is rebuilt from the log after each save so
// the Sheet stays readable: one row per player per session.

const APP_URL = 'https://raw.githubusercontent.com/marcenter/trench-grade/claude/sharp-knuth-lie75n/four-cs/index.html';
// Optional: filled in on first load if the Sheet has no roster / team name yet.
const TEAM_NAME = '';
const ROSTER = [];

const SHEET_ID = ''; // leave empty when the script is opened from the Sheet (Extensions > Apps Script)
const KINDS = ['roster', 'event', 'response', 'coach', 'settings'];
const CS = [['compete', 'Compete'], ['communicate', 'Communicate'], ['care', 'Care'], ['consistency', 'Consistency']];

function ss_() { return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet(); }
function tab_(name) { const ss = ss_(); return ss.getSheetByName(name) || ss.insertSheet(name); }
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e) {
  if (e && e.parameter && e.parameter.format === 'json') return json_(getRows());
  return HtmlService.createHtmlOutput(appHtml_())
    .setTitle("4 C's Check-In")
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

function appHtml_() {
  try { return HtmlService.createHtmlOutputFromFile('index').getContent(); } catch (e) {} // pinned copy, if added
  const cache = CacheService.getScriptCache();
  const hit = cache.get('app_html');
  if (hit) return hit;
  const res = UrlFetchApp.fetch(APP_URL, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return '<p style="font:16px sans-serif;padding:16px">Couldn\'t load the app page (' + res.getResponseCode() + '). Check APP_URL in Code.gs.</p>';
  const html = res.getContentText();
  try { cache.put('app_html', html, 600); } catch (e) {}
  return html;
}

function doPost(e) {
  try { return json_(addRow(JSON.parse(e.postData.contents))); }
  catch (err) { return json_({ ok: false, error: String(err) }); }
}

function getInfo() {
  return { url: ScriptApp.getService().getUrl(), sheetUrl: ss_().getUrl() };
}

function readLog_() {
  const values = tab_('log').getDataRange().getValues();
  const rows = [];
  values.forEach(function (r) {
    if (!r[1] || KINDS.indexOf(String(r[1])) < 0) return;
    try { rows.push({ ts: String(r[0]), kind: String(r[1]), id: String(r[2]), data: JSON.parse(r[3]) }); } catch (e) {}
  });
  return rows;
}

function getRows() {
  let rows = readLog_();
  const has = function (kind) { return rows.some(function (r) { return r.kind === kind && r.id === 'main'; }); };
  let seeded = false;
  if (ROSTER.length && !has('roster')) { addRow({ kind: 'roster', id: 'main', data: { names: ROSTER } }); seeded = true; }
  if (TEAM_NAME && !has('settings')) { addRow({ kind: 'settings', id: 'main', data: { team: TEAM_NAME } }); seeded = true; }
  if (seeded) rows = readLog_();
  return { ok: true, rows: rows };
}

function addRow(b) {
  if (!b || KINDS.indexOf(b.kind) < 0 || !b.id) return { ok: false, error: 'bad row' };
  const data = JSON.stringify(b.data);
  if (data.length > 5000) return { ok: false, error: 'too big' };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const log = tab_('log');
    if (log.getLastRow() === 0) log.appendRow(['saved_at', 'kind', 'id', 'data (used by the app, do not edit)']);
    log.appendRow([new Date().toISOString(), b.kind, String(b.id).slice(0, 120), data]);
    if (b.kind !== 'settings') rebuildScores_();
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function rebuildScores_() {
  const m = {};
  readLog_().forEach(function (r) { (m[r.kind] = m[r.kind] || {})[r.id] = r.data; });
  const events = Object.keys(m.event || {}).map(function (k) { return m.event[k]; })
    .filter(function (e) { return e && !e.deleted; })
    .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  const responses = m.response || {}, coach = m.coach || {};
  const avg = function (xs) { const n = xs.filter(function (x) { return typeof x === 'number' && x > 0; }); return n.length ? Math.round(n.reduce(function (s, x) { return s + x; }, 0) / n.length * 10) / 10 : ''; };

  const head = ['Date', 'Type', 'Session', 'Result', 'Player']
    .concat(CS.map(function (c) { return 'Me: ' + c[1]; }), ['Me avg'])
    .concat(CS.map(function (c) { return 'Team: ' + c[1]; }))
    .concat(CS.map(function (c) { return 'Coach: ' + c[1]; }), ['Coach avg', 'Gap (me - coach)', 'Best moment', 'Next time', 'Coach note']);
  const out = [head];
  events.forEach(function (e) {
    Object.keys(responses).filter(function (k) { return k.indexOf(e.id + '|') === 0 && responses[k]; }).sort().forEach(function (k) {
      const r = responses[k], co = coach[k] || {};
      const me = CS.map(function (c) { return (r.self || {})[c[0]] || ''; });
      const cs = CS.map(function (c) { return co[c[0]] || ''; });
      const ma = avg(me), ca = avg(cs);
      out.push([e.date, e.type, e.label, e.result || '', r.player]
        .concat(me, [ma], CS.map(function (c) { return (r.team || {})[c[0]] || ''; }), cs,
          [ca, ma !== '' && ca !== '' ? Math.round((ma - ca) * 10) / 10 : '', r.best || '', r.change || '', co.note || '']));
    });
  });
  const sh = tab_('Scores');
  sh.clearContents();
  sh.getRange(1, 1, out.length, head.length).setValues(out);
  sh.getRange(1, 1, 1, head.length).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(5);
  const ss = ss_();
  if (ss.getSheets()[0].getName() !== 'Scores') { ss.setActiveSheet(sh); ss.moveActiveSheet(1); }
}
