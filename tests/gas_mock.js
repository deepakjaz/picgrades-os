// Minimal Apps Script mock over the exported workbook, for local testing only.
const fs = require('fs'); const crypto = require('crypto');
const DB = JSON.parse(fs.readFileSync(process.env.DB || (__dirname + '/fixtures/db.json')));
const mail = [];
function sheet(name) { const v = DB[name]; return {
  getLastRow: () => v.length, getLastColumn: () => v[0].length,
  getDataRange: () => ({ getValues: () => v.map(r => r.slice()) }),
  getRange: (r, c, nr, nc) => ({ getValues: () => v.slice(r - 1, r - 1 + (nr || 1)).map(row => row.slice(c - 1, c - 1 + (nc || 1))), setValue: x => { while (v[r - 1].length < c) v[r - 1].push(''); v[r - 1][c - 1] = x; },
    clearContent: () => { v.splice(r - 1, nr || 1); },                                     // mock: clearing rows at the end removes them
    setValues: rows => { rows.forEach((row, k) => { v[r - 1 + k] = row.slice(); }); },
    createTextFinder: t => ({ matchEntireCell: () => ({ findNext: () => { for (let i = r - 1; i < r - 1 + (nr || 1) && i < v.length; i++) if (String(v[i][c - 1]) === String(t)) return { getRow: () => i + 1 }; return null; } }) }) }),
  appendRow: row => v.push(row) }; }
const pad = n => String(n).padStart(2, '0');
global.SpreadsheetApp = { getActiveSpreadsheet: () => ({ addEditor: e => { (global.__editors = global.__editors || []).push(e); }, getSheetByName: n => DB[n] ? sheet(n) : null, insertSheet: n => { DB[n] = [['']]; const sh = sheet(n); sh.getRange = (r, c, nr, nc) => ({ setValues: v => { DB[n][0] = v[0].slice(); }, getValues: () => [DB[n][r - 1].slice(c - 1, c - 1 + (nc || 1))], setValue: x => { DB[n][r - 1][c - 1] = x; } }); return sh; } }) };
// Fake Google Drive: folders/files kept in memory. DRIVE.folders[id] = {name, access, parent, trashed}
const DRIVE = { folders: {}, files: {}, n: 0 };
function iter(a) { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; }
function fileObj(id) { const f = DRIVE.files[id]; return { getId: () => id, getName: () => f.name, getMimeType: () => f.mime, getParents: () => iter(f.parent && DRIVE.folders[f.parent] ? [folderObj(f.parent)] : []), isTrashed: () => !!f.trashed, setTrashed: t => { f.trashed = !!t; },
  setContent: c => { f.content = c; }, getSize: () => (f.bytes || Buffer.from(f.content || '')).length, getThumbnail: () => ({ getContentType: () => 'image/png', getBytes: () => [137, 80, 78, 71] }), getBlob: () => ({ getDataAsString: () => f.content, getBytes: () => f.bytes || [], getContentType: () => f.mime || 'image/jpeg' }),
  setSharing: (a, b) => { f.sharing = a + ':' + b; } }; }
function folderObj(id) { const f = DRIVE.folders[id]; if (!f) throw new Error('No item with the given ID could be found'); return {
  getId: () => id, getName: () => f.name, isTrashed: () => !!f.trashed, getSharingAccess: () => f.access || 'PRIVATE',
  getFolders: () => iter(Object.keys(DRIVE.folders).filter(k => DRIVE.folders[k].parent === id).map(folderObj)),
  getFiles: () => iter(Object.keys(DRIVE.files).filter(k => DRIVE.files[k].parent === id).map(fileObj)),
  getFilesByName: n => iter(Object.keys(DRIVE.files).filter(k => DRIVE.files[k].parent === id && DRIVE.files[k].name === n).map(fileObj)),
  createFile: (name, content, mime) => { if (f.readOnly) throw new Error('Access denied'); const fid = 'file' + (++DRIVE.n);
    if (name && typeof name === 'object') DRIVE.files[fid] = { name: name.name, mime: name.mime, bytes: name.bytes, parent: id };
    else DRIVE.files[fid] = { name, content, mime, parent: id }; return fileObj(fid); },
  getFoldersByName: n => iter(Object.keys(DRIVE.folders).filter(k => DRIVE.folders[k].parent === id && DRIVE.folders[k].name === n).map(folderObj)),
  createFolder: n => { if (f.readOnly) throw new Error('Access denied'); const nid = 'fold' + (++DRIVE.n); DRIVE.folders[nid] = { name: n, parent: id }; return folderObj(nid); } }; }
global.DriveApp = { Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK', PRIVATE: 'PRIVATE' }, Permission: { VIEW: 'VIEW', NONE: 'NONE' }, getFolderById: folderObj, getFileById: id => { if (!DRIVE.files[id]) throw new Error('not found'); return fileObj(id); },
  createFolder: name => { const id = 'fold' + (++DRIVE.n); DRIVE.folders[id] = { name, parent: 'root' }; return folderObj(id); } };
const CACHE = {}; const cget = k => { const e = CACHE[k]; if (!e) return null; if (e.until < Date.now() + (global.__clockSkip || 0)) { delete CACHE[k]; return null; } return e.v; };
const cput = (k, v, sec) => { CACHE[k] = { v: String(v), until: Date.now() + (global.__clockSkip || 0) + (sec || 600) * 1000 }; };
global.CacheService = { getScriptCache: () => ({ get: cget, put: cput, remove: k => { delete CACHE[k]; },
  getAll: ks => { const o = {}; ks.forEach(k => { const v = cget(k); if (v !== null) o[k] = v; }); return o; }, putAll: (o, sec) => Object.keys(o).forEach(k => cput(k, o[k], sec)) }) };
global.__CACHE = CACHE;
global.ContentService = { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json', JAVASCRIPT: 'js' } };
global.MimeType = { PLAIN_TEXT: 'text/plain' };
global.Logger = { log: () => {} };
global.Session = { getScriptTimeZone: () => 'Asia/Kolkata' };
// Treat sheet times as UTC+5:30
global.Utilities = {
  getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 'sha256' },
  computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(s).digest()).map(b => b > 127 ? b - 256 : b),
  formatDate: (d, tz, f) => { const x = new Date(d.getTime() + 330 * 60000);
    const M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const t = { yyyy: x.getUTCFullYear(), yy: String(x.getUTCFullYear()).slice(2), MMM: M[x.getUTCMonth()], MM: pad(x.getUTCMonth() + 1), dd: pad(x.getUTCDate()), HH: pad(x.getUTCHours()), mm: pad(x.getUTCMinutes()), ss: pad(x.getUTCSeconds()) };
    return (f || 'yyyy-MM-dd HH:mm:ss').replace(/yyyy|yy|MMM|MM|dd|HH|mm|ss/g, k => t[k]); },
  parseDate: (s) => new Date(s.replace(' ', 'T') + '+05:30'),
  base64Encode: (b) => Buffer.from(b).toString('base64'), base64EncodeWebSafe: (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), Charset: { UTF_8: 'utf8' },
  base64Decode: (s) => Array.from(Buffer.from(s, 'base64')),
  newBlob: (bytes, mime, name) => ({ bytes, mime, name })
};
global.UrlFetchApp = { fetch: (url, options) => {
  if (global.__urlHook) { const r = global.__urlHook(url, options); if (r) return r; }   // step 116: tests can answer other web requests
  if (String(url).indexOf('www.googleapis.com/drive/v3/files') > -1) {
    if (global.__driveApiFail) return { getResponseCode: () => 403, getContentText: () => '{"error":"blocked"}' };
    const q = decodeURIComponent((/\bq=([^&]+)/.exec(url) || [,''])[1]), parent = (/['"]([^'"]+)['"]\s+in parents/.exec(q) || [,''])[1];
    const page = Number((/pageToken=([^&]+)/.exec(url) || [,'0'])[1]) || 0;
    const asked = Number((/pageSize=(\d+)/.exec(url) || [,'1000'])[1]) || 1000;
    const size = Math.min(asked, Number(global.__drivePageSize || asked));
    const rows = Object.keys(DRIVE.files).filter(id => DRIVE.files[id].parent === parent && !DRIVE.files[id].trashed).sort().map(id => {
      const f = DRIVE.files[id], row = { id: id, createdTime: f.createdTime || '2026-11-20T12:00:00.000Z' };
      if (f.time) row.imageMediaMetadata = { time: f.time };
      if (f.width) row.imageMediaMetadata = Object.assign(row.imageMediaMetadata || {}, { width: f.width, height: f.height || f.width });   // step 144
      if (f.size) row.size = String(f.size);
      return row;
    });
    const slice = rows.slice(page * size, (page + 1) * size), body = { files: slice };
    if ((page + 1) * size < rows.length) body.nextPageToken = String(page + 1);
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify(body) };
  }
  const id = (/\/d\/([^=]+)/.exec(url) || [])[1]; if (global.__fetchFail) throw new Error('blocked');
  return { getResponseCode: () => 200, getBlob: () => ({ getContentType: () => (global.__fetchContentType || 'image/jpeg'), getBytes: () => Array.from(global.__fetchBytes ? global.__fetchBytes(id) : [0xff, 0xd8, 0xff, 0xd9]) }) };
} };
const props = {}; global.PropertiesService = { getScriptProperties: () => ({ getProperty: k => props[k], setProperty: (k, v) => { props[k] = v; } }) };
let scriptLockHeld = false;
let afterLockRelease = [];
global.LockService = { getScriptLock: () => ({
  waitLock() { if (scriptLockHeld) throw new Error('Mock script lock is already held'); scriptLockHeld = true; },
  tryLock() { if (scriptLockHeld) return false; scriptLockHeld = true; return true; },
  releaseLock() {
    scriptLockHeld = false;
    const queued = afterLockRelease; afterLockRelease = [];
    queued.forEach(fn => fn());
  }
}) };
global.__lockState = () => scriptLockHeld;
global.__queueAfterLockRelease = fn => afterLockRelease.push(fn);
global.__setLockHeld = value => { scriptLockHeld = !!value; };
global.MailApp = { sendEmail: m => mail.push(m) };
global.Gmail = { Users: { Messages: { send: (msg, who) => { if (global.__gmailFail) throw new Error(global.__gmailFail); const raw = Buffer.from(msg.raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); mail.push({ viaGmail: true, raw, to: (/^To: (.*)$/m.exec(raw) || [])[1], from: (/^From: .*<(.*)>$/m.exec(raw) || [])[1], subject: Buffer.from(((/^Subject: =\?UTF-8\?B\?(.*)\?=$/m.exec(raw) || [])[1] || ''), 'base64').toString('utf8') }); } } } };   // step 172
global.ScriptApp = { __t: [], getProjectTriggers() { return this.__t; }, deleteTrigger(t) { this.__t = this.__t.filter(x => x !== t); },
  getOAuthToken: () => 'mock-oauth-token', newTrigger(fn) { const self = this, t = { fn, getHandlerFunction: () => fn }; const b = { timeBased: () => b, everyDays: () => b, everyMinutes: () => b, atHour: () => b, create: () => { self.__t.push(t); return t; } }; return b; } };
global.Logger = { log: () => {} };
global.console = console;
eval(fs.readFileSync(__dirname + '/../apps-script/Code.gs', 'utf8') + '\n;global.__route=route_;global.__nightly=nightlyCleanup;global.__setupNightly=setupNightly;global.__makeTimeGroups=makeTimeGroups_;global.__scanWeddingFolder=scanWeddingFolder_;global.__install=install_;global.__health=health_;global.__doGet=doGet;global.__siteSlug=siteSlug_;global.__prepServerRun=prepServerRun_;global.__prepLoadServerStates=prepLoadServerStates_;global.__prepSaveServerStates=prepSaveServerStates_;global.__prepSaveWebCopyBytes=prepSaveWebCopyBytes_;global.__webMapLoadFresh=webMapLoadFresh_;global.__findGallery=findGallery_;global.__sendEmail=sendEmail_;global.__prepStateRaw=()=>props[PREP_SERVER_STATE_PROP]||\"\";');
global.__clock = 0; const RealDate = Date;
global.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + global.__clock); } static now() { return RealDate.now() + global.__clock; } };
module.exports = { DRIVE, advance: h => { global.__clock += h * 3600000; }, call: (action, p) => {
    const one = (action, p) => { if (!global.__keepTableCache) Object.keys(CACHE).forEach(k => { if (k.indexOf('tbl:') === 0) delete CACHE[k]; }); return JSON.parse(doPost({ postData: { contents: JSON.stringify(Object.assign({ action }, p || {})) } }).s); };
    const r = one(action, p);
    // step 62b: new weddings start as drafts; older tests expect them live, so the test helper publishes them
    // (tests about drafts set global.__autoPublish = false)
    if (action === 'setGallery' && r && r.galleryId && r.status === 'Draft' && global.__autoPublish !== false) one('publishGallery', { g: r.galleryId, token: p.token, publish: true });
    // step 63b: new weddings show guests photos only after Find me; older tests expect an open gallery (tests about the gate set global.__autoOpen = false)
    if (action === 'setGallery' && r && r.galleryId && r.status === 'Draft' && global.__autoOpen !== false) one('guestPhotos', { g: r.galleryId, token: p.token, mode: 'open' });
    return r;
  }, DB, mail };
