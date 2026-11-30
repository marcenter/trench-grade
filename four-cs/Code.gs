// 4 C's Check-In: Google Apps Script backend + host.
//
// Setup (once):
//   1. Open the Google Sheet you want results in. Extensions > Apps Script.
//   2. Delete what's there, paste this whole file, and save.
//   3. Deploy > New deployment > (gear) Web app. Execute as: Me. Who has access: Anyone.
//      Deploy, approve access, and open the web-app URL once.
//   4. Back in the Sheet, open the "Links" tab: one coach link (for you and the other coach)
//      and one personal link per player (send each family only their own).
//
// Who can do what (checked here on the server, not just in the page):
//   coach link  (?k=...)  record, review, reports, setup, every player's data
//   player link (?p=...)  only that player's check-in and family report
//   bare link             nothing
//
// The app page is loaded from GitHub (APP_URL), so updates pushed there show up without
// redeploying. To pin a copy instead, add an HTML file named "index" with four-cs/index.html.
//
// Every change is appended to the "log" tab (timestamp, kind, id, JSON); latest row per
// kind+id wins. "Scores" is rebuilt after each save: one readable row per player per session.

const APP_URL = 'https://raw.githubusercontent.com/marcenter/trench-grade/claude/sharp-knuth-lie75n/four-cs/index.html';

// Optional: filled in on first load if the Sheet has no roster / team name yet.
const TEAM_NAME = '';
const ROSTER = [];

const SHEET_ID = ''; // leave empty when the script is opened from the Sheet (Extensions > Apps Script)
const KINDS = ['roster', 'event', 'response', 'coach', 'settings'];
const CS = [['compete', 'Compete'], ['communicate', 'Communicate'], ['care', 'Care'], ['consistency', 'Consistency']];

function ss_() { return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet(); }
function tab_(name) { const ss = ss_(); return ss.getSheetByName(name) || ss.insertSheet(name); }
function props_() { return PropertiesService.getScriptProperties(); }
function rand_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 20); }

/* ---------- page ---------- */

function doGet() {
  ensureSetup_(false);
  return HtmlService.createHtmlOutput(appHtml_())
    .setTitle("4 C's Check-In")
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

// Run this from the editor to (re)build the Links tab by hand.
function setup() { ensureSetup_(true); }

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

/* ---------- data ---------- */

function readLog_() {
  const values = tab_('log').getDataRange().getValues();
  const rows = [];
  values.forEach(function (r) {
    if (!r[1] || KINDS.indexOf(String(r[1])) < 0) return;
    try { rows.push({ ts: String(r[0]), kind: String(r[1]), id: String(r[2]), data: JSON.parse(r[3]) }); } catch (e) {}
  });
  return rows;
}
function reduce_(rows) {
  const m = {};
  rows.forEach(function (r) { (m[r.kind] = m[r.kind] || {})[r.id] = r.data; });
  return m;
}
function roster_(m) { return (m.roster && m.roster.main && m.roster.main.names) || []; }
function settings_(m) { return (m.settings && m.settings.main) || {}; }

function append_(kind, id, data) {
  const log = tab_('log');
  if (log.getLastRow() === 0) log.appendRow(['saved_at', 'kind', 'id', 'data (used by the app, do not edit)']);
  log.appendRow([new Date().toISOString(), kind, String(id).slice(0, 120), JSON.stringify(data)]);
}

/* ---------- access ---------- */

function tokens_() { return JSON.parse(props_().getProperty('tokens') || '{}'); }
function ensureTokens_(names) {
  const t = tokens_();
  let changed = false;
  names.forEach(function (n) { if (!t[n]) { t[n] = rand_(); changed = true; } });
  if (changed) props_().setProperty('tokens', JSON.stringify(t));
  return t;
}
function auth_(a, m) {
  a = a || {};
  const key = props_().getProperty('coachKey');
  if (a.k && key && String(a.k) === key) return { role: 'coach' };
  if (a.p) {
    const names = roster_(m), t = tokens_();
    for (let i = 0; i < names.length; i++) if (t[names[i]] && t[names[i]] === String(a.p)) return { role: 'player', player: names[i] };
  }
  return { role: 'none' };
}

function ensureSetup_(force) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    let m = reduce_(readLog_());
    let seeded = false;
    if (ROSTER.length && !(m.roster && m.roster.main)) { append_('roster', 'main', { names: ROSTER }); seeded = true; }
    if (TEAM_NAME && !(m.settings && m.settings.main)) { append_('settings', 'main', { team: TEAM_NAME }); seeded = true; }
    if (seeded) m = reduce_(readLog_());
    if (!props_().getProperty('coachKey')) props_().setProperty('coachKey', rand_());
    ensureTokens_(roster_(m));
    if (force || seeded || !ss_().getSheetByName('Links')) rebuildLinks_(roster_(m));
  } finally {
    lock.releaseLock();
  }
}

function links_(names) {
  const url = ScriptApp.getService().getUrl();
  const t = ensureTokens_(names);
  return {
    coach: url + '?k=' + props_().getProperty('coachKey'),
    players: names.map(function (n) { return { name: n, url: url + '?p=' + t[n] }; })
  };
}
function rebuildLinks_(names) {
  const L = links_(names);
  const out = [['Who', 'Link', 'Notes'],
    ['COACHES', L.coach, 'Full access to everything. Only send to coaches.'],
    ['', '', '']].concat(L.players.map(function (x) { return [x.name, x.url, "Opens only this player's page. Send to their family only."]; }));
  const sh = tab_('Links');
  sh.clearContents();
  sh.getRange(1, 1, out.length, 3).setValues(out);
  sh.getRange(1, 1, 1, 3).setFontWeight('bold');
  sh.setFrozenRows(1);
}

/* ---------- called from the page (google.script.run) ---------- */

function whoami(a) {
  const m = reduce_(readLog_());
  const r = auth_(a, m);
  const out = { role: r.role, player: r.player || '', team: settings_(m).team || '' };
  if (r.role === 'coach') out.info = { sheetUrl: ss_().getUrl(), coachUrl: links_(roster_(m)).coach };
  return out;
}

function getRows(a) {
  const rows = readLog_(), m = reduce_(rows), r = auth_(a, m);
  if (r.role === 'coach') return { ok: true, rows: rows };
  if (r.role === 'player') return { ok: true, rows: playerRows_(m, r.player) };
  return { ok: false, error: 'no access' };
}

// A player sees open sessions, their own answers, and what the coach chose to share with families.
function playerRows_(m, me) {
  const st = settings_(m), share = st.shareCoach !== false, out = [];
  out.push({ kind: 'settings', id: 'main', data: { team: st.team || '', shareCoach: share } });
  Object.keys(m.event || {}).forEach(function (id) {
    const e = m.event[id];
    if (!e || e.deleted) return;
    const mine = m.response && m.response[id + '|' + me];
    if (!e.open && !mine) return;
    out.push({ kind: 'event', id: id, data: e });
    if (!mine) return;
    out.push({ kind: 'response', id: id + '|' + me, data: mine });
    const co = m.coach && m.coach[id + '|' + me];
    if (co) {
      const d = { family: co.family || '' };
      if (share) CS.forEach(function (c) { if (co[c[0]]) d[c[0]] = co[c[0]]; });
      out.push({ kind: 'coach', id: id + '|' + me, data: d });
    }
  });
  return out;
}

function nums_(o) {
  const out = {};
  CS.forEach(function (c) { const v = Number((o || {})[c[0]]); if (v >= 1 && v <= 10) out[c[0]] = Math.round(v); });
  return out;
}

function addRow(a, b) {
  if (!b || KINDS.indexOf(b.kind) < 0 || !b.id) return { ok: false, error: 'bad row' };
  if (JSON.stringify(b.data).length > 5000) return { ok: false, error: 'too big' };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    let m = reduce_(readLog_());
    const r = auth_(a, m);
    if (r.role === 'none') return { ok: false, error: 'no access' };
    if (r.role === 'player') {
      const parts = String(b.id).split('|');
      if (b.kind !== 'response' || parts.length !== 2 || parts[1] !== r.player) return { ok: false, error: 'not allowed' };
      const e = m.event && m.event[parts[0]];
      if (!e || e.deleted || !e.open) return { ok: false, error: 'session closed' };
      const d = b.data || {};
      b = { kind: 'response', id: b.id, data: { eventId: parts[0], player: r.player, self: nums_(d.self), team: nums_(d.team),
        best: String(d.best || '').slice(0, 300), change: String(d.change || '').slice(0, 300), by: 'player', ts: Date.now() } };
    }
    append_(b.kind, b.id, b.data);
    if (b.kind === 'roster') rebuildLinks_((b.data && b.data.names) || []);
    if (b.kind !== 'settings') rebuildScores_();
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function getLinks(a) {
  const m = reduce_(readLog_());
  if (auth_(a, m).role !== 'coach') return { ok: false, error: 'no access' };
  return { ok: true, links: links_(roster_(m)) };
}

// what: 'coach' (old coach link stops working) or 'players' (every old player link stops working)
function resetLinks(a, what) {
  const m = reduce_(readLog_());
  if (auth_(a, m).role !== 'coach') return { ok: false, error: 'no access' };
  if (what === 'coach') props_().setProperty('coachKey', rand_());
  if (what === 'players') props_().setProperty('tokens', '{}');
  rebuildLinks_(roster_(m));
  return { ok: true, links: links_(roster_(m)) };
}

/* ---------- readable Scores tab ---------- */

function rebuildScores_() {
  const m = reduce_(readLog_());
  const events = Object.keys(m.event || {}).map(function (k) { return m.event[k]; })
    .filter(function (e) { return e && !e.deleted; })
    .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  const responses = m.response || {}, coach = m.coach || {};
  const avg = function (xs) { const n = xs.filter(function (x) { return typeof x === 'number' && x > 0; }); return n.length ? Math.round(n.reduce(function (s, x) { return s + x; }, 0) / n.length * 10) / 10 : ''; };

  const head = ['Date', 'Type', 'Session', 'Result', 'Player']
    .concat(CS.map(function (c) { return 'Me: ' + c[1]; }), ['Me avg'])
    .concat(CS.map(function (c) { return 'Team: ' + c[1]; }))
    .concat(CS.map(function (c) { return 'Coach: ' + c[1]; }), ['Coach avg', 'Gap (me - coach)', 'Best moment', 'Next time', 'Message to family', 'Coach note (private)']);
  const out = [head];
  events.forEach(function (e) {
    Object.keys(responses).filter(function (k) { return k.indexOf(e.id + '|') === 0 && responses[k]; }).sort().forEach(function (k) {
      const r = responses[k], co = coach[k] || {};
      const me = CS.map(function (c) { return (r.self || {})[c[0]] || ''; });
      const cs = CS.map(function (c) { return co[c[0]] || ''; });
      const ma = avg(me), ca = avg(cs);
      out.push([e.date, e.type, e.label, e.result || '', r.player]
        .concat(me, [ma], CS.map(function (c) { return (r.team || {})[c[0]] || ''; }), cs,
          [ca, ma !== '' && ca !== '' ? Math.round((ma - ca) * 10) / 10 : '', r.best || '', r.change || '', co.family || '', co.note || '']));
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
