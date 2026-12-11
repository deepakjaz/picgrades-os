/**
 * PicGrades OS — Google Apps Script backend.
 *
 * Bound to the "PicGrades OS" Google Sheet (Extensions → Apps Script).
 * Deployed as a Web App; the Vercel frontend calls it with
 *   GET  ?action=health
 *   POST body (text/plain JSON): {"action": "...", ...}
 * text/plain is used on purpose so browsers do not send a CORS preflight.
 *
 * Sections:
 *   1. Entry points + router
 *   2. Health
 *   3. Login (email code) + sessions
 *   4. Client: dashboard (me) + place order
 *   5. Order rules (same as the old Wix code)
 *   6. Email
 *   7. Sheet helpers
 */

var TABS = ['Settings', 'Companies', 'Orders', 'Payments', 'CreditLog', 'Packages', 'Users', 'Sessions', 'EmailLog'];
var ALL_OPTIONS = ['Human Touch', 'Human + AI', 'After AI', 'Retouching', 'Culling', 'Culling + Color Correction'];
var SAMPLE_OPTION = 'Sample (Color Correction)';

// =====================================================================
// 1. Entry points + router
// =====================================================================

function doGet(e) {
  TBL_MEMO = {}; REQ_P = (e && e.parameter) || {};
  // Only the health check works as a plain link; everything else must be sent as a POST (keeps login tokens out of web addresses and logs).
  var action = (e && e.parameter && e.parameter.action) || 'health';
  if (action === 'site') return siteScript_(e.parameter.a);   // step 116: which backend a client's address uses (no login data)
  if (action !== 'health') return respond_({ ok: false, error: 'Use POST for this action.' });
  return respond_(route_('health', {}));
}

function doPost(e) {
  TBL_MEMO = {}; REQ_P = {};
  var body = {};
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return respond_({ ok: false, error: 'Bad JSON' });
  }
  REQ_P = body;
  return respond_(route_(body.action, body));
}

// Public actions (no login needed)
var PUBLIC_ROUTES = {
  health: health_,
  requestCode: requestCode_,
  signUp: signUp_,
  verifyCode: verifyCode_,
  getGallery: getGallery_,
  likePhoto: likePhoto_,
  getNotes: getNotes_,
  addNote: addNote_,
  findFaces: findFaces_,
  getStudio: getStudio_,
  faceBoxes: faceBoxes_,
  resolveHost: resolveHost_,
  registerSite: registerSite_,
  publicOffers: publicOffers_,
  homeJourney: function (p) { return homeJourney_(p && p.data); },
  videoOk: videoOk_,
  photoData: photoData_,
  guestJoin: guestJoin_,
  saveSet: saveSet_,
  getSet: getSet_,
  uploadMoment: uploadMoment_,
  savePost: savePost_,
  myPosts: myPosts_,
  coupleQueue: coupleQueue_,
  couplePost: couplePost_,
  storyPicks: storyPicks_,
  coupleThanks: coupleThanks_,
  coupleFeatures: coupleFeatures_,
  coupleLook: coupleLook_,
  coupleFreshStart: coupleFreshStart_,   // step 104: remove this wedding's saved designs (couple link)
  canvasList: canvasList_,     // step 77: collections and free-canvas layouts (couple link, or logged in)
  canvasGet: canvasGet_,
  canvasSave: canvasSave_,
  canvasDelete: canvasDelete_,
  myFind: myFind_,
  askDownload: askDownload_,
  askAccess: askAccess_,
  guestPhotos: guestPhotos_,
  foundList: foundList_,
  resetFind: resetFind_,   // step 183
  publishGallery: publishGallery_,
  dlRequests: dlRequests_,
  dlDecide: dlDecide_,
  dlGrant: dlGrant_,
  inviteSeen: inviteSeen_,     // step 139: clear "could not join" on a full link
  inviteList: inviteList_,     // step 89: invite links (couple link or photographer only)
  inviteSave: inviteSave_,
  inviteState: inviteState_,
  inviteRemove: inviteRemove_,
  inviteUndo: inviteUndo_,
  inviteJoin: inviteJoin_,    // a guest who already gave their name opens an invite link
  nameTimeGroups: nameTimeGroups_, // step 80: couple link or authorised staff only
  prepStatus: prepStatus_, prepGet: prepGet_, prepPut: prepPut_, prepServerStart: prepServerStart_ // step 124
};

// Actions that need a logged-in user: handler(params, user)
var USER_ROUTES = {
  logout: logout_,
  me: me_,
  createWedding: createWedding_,
  setProfile: setProfile_, weddingSetup: weddingSetup_, weddingPhotos: weddingPhotos_,   // step 159
  editingEnquiry: editingEnquiry_,
  editOffers: editOffersFor_,
  enquiryStatus: enquiryStatus_,
  setAddress: setAddress_,
  domainRequest: domainRequest_,
  domainStatus: domainStatus_,
  myWeddings: myWeddings_,
  placeOrder: placeOrder_,
  editOrder: editOrder_,
  cancelOrder: cancelOrder_,
  holdOrder: holdOrder_,
  resumeOrder: resumeOrder_,
  setGallery: setGallery_,
  refreshGallery: refreshGallery_,
  deleteGallery: deleteGallery_,
  facesStatus: facesStatus_,
  saveFaces: saveFaces_,
  savePeople: savePeople_,
  dismissSuggestion: dismissSuggestion_,   // step 182
  facesProxy: facesProxy_,
  sendGallery: sendGallery_,
  setFeatures: setFeatures_,
  setLook: setLook_,
  freshStart: freshStart_,   // step 104: the same, for its photographer or PicGrades
  myRole: myRole_,
  setDemo: setDemo_,
  setPhotographer: setPhotographer_,
  invoiceGet: invoiceGet_
};

// Admin or editor (order queue + delivery)
var EDITOR_ROUTES = {
  queue: queue_,
  setStatus: setStatus_,
  completeOrder: completeOrder_
};

// Admin only (money + studios)
var ADMIN_ROUTES = {
  adminJourney: adminJourney_,
  wixImport: wixImport_,
  adminOverview: adminOverview_,
  adminCompany: adminCompany_,
  recordPayment: recordPayment_,
  adjustQuota: adjustQuota_,
  addCredits: addCredits_,
  updateCompany: updateCompany_,
  setAllowed: setAllowed_,
  setAdvanced: setAdvanced_,   // step 112: the Advanced editor for this wedding's couple and photographer (PicGrades only)
  setPlan: setPlan_,
  adminMakeWedding: adminMakeWedding_   // step 99: make a gallery for a client from a Drive link (no order needed)
};

function route_(action, params) {
  params = params || {};
  try {
    var out;
    if (PUBLIC_ROUTES[action]) {
      out = PUBLIC_ROUTES[action](params);
    } else if (USER_ROUTES[action] || EDITOR_ROUTES[action] || ADMIN_ROUTES[action]) {
      var user = authUser_(params.token);
      if (!user) return { ok: false, error: 'Please log in again.', code: 'AUTH' };
      var role = String(user.role || 'client').toLowerCase();
      if (ADMIN_ROUTES[action] && role !== 'admin') return { ok: false, error: 'Admins only.', code: 'ROLE' };
      if (EDITOR_ROUTES[action] && role !== 'admin' && role !== 'editor') return { ok: false, error: 'Editors only.', code: 'ROLE' };
      var fn = USER_ROUTES[action] || EDITOR_ROUTES[action] || ADMIN_ROUTES[action];
      out = fn(params, user);
    } else {
      return { ok: false, error: 'Unknown action: ' + action };
    }
    out.ok = out.ok !== false;
    return out;
  } catch (err) {
    console.error(action, err && err.stack);
    return { ok: false, error: String(err && err.message || err) };
  }
}

function respond_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// =====================================================================
// 2. Health
// =====================================================================

function health_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var counts = {};
  var missing = [];
  TABS.forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) { missing.push(name); return; }
    counts[name] = Math.max(0, sh.getLastRow() - 1);
  });
  return {
    ok: missing.length === 0,
    service: 'picgrades-os',
    version: 'step73-faces-people',
    time: new Date().toISOString(),
    rows: counts,
    missingTabs: missing
  };
}

/**
 * Run once from the editor (select testEmail → Run) to give the script
 * permission to send emails, and to check that email works.
 * Sends a test email to the admin notify address from Settings.
 */
function testEmail() {
  var to = String(getSettings_().adminNotifyEmail || Session.getEffectiveUser().getEmail());
  sendEmail_(to, 'PicGrades OS test email', 'Email works', ['If you can read this, login codes will arrive too.'], 'test', '');
  Logger.log('Test email sent to ' + to + '. Check the EmailLog tab for the result.');
}

// =====================================================================
// Step 116: Install — a couple's or photographer's OWN copy of PicGrades
// =====================================================================
// The client opens PicGrades' "make a copy" link while signed in to their own Gmail. Google gives them their own copy of
// this Sheet with this script inside it. Then: PicGrades menu → Install. It makes the tabs, the settings and their own
// account, keeps PicGrades as an editor (the backup), switches on the nightly clean-up and sends a test email.
// After that they publish it (Deploy → New deployment → Web app) and send PicGrades the web app link.
var PG_STAFF_EMAIL = 'adcmediaa@gmail.com';
var INSTALL_TABS = {"Settings": ["key", "value", "note"], "Companies": ["companyId", "companyName", "adminEmail", "contactName", "phone", "packageType", "currency", "perImageRate", "cullingRate", "totalQuota", "usedQuota", "totalImagesCulled", "creditsEnabled", "credits", "status", "createdAt", "wixId"], "Orders": ["orderId", "placedAt", "deliveryDue", "hours", "status", "companyName", "email", "fullName", "mobile", "catalogName", "numberOfImages", "cullingImages", "editingOptions", "bwPercent", "creditsRedeemed", "quotaUsed", "perImageRate", "cullingRate", "catalogLink", "referenceLinks", "comments", "lrFilesLink", "completedAt", "source", "wixId", "paidAt"], "Payments": ["paymentId", "date", "companyName", "amount", "currency", "method", "ratePerImage", "imagesAdded", "note", "recordedBy", "orderId", "invoiceNo", "gstType", "taxable", "gstAmount", "total", "clientName", "clientAddress", "clientGstin", "clientState", "clientCountry"], "CreditLog": ["date", "companyName", "type", "points", "title", "method", "relatedWixOrderId"], "Packages": ["planCode", "title", "countryCode", "totalImages", "editingOptions", "wixId"], "Users": ["email", "name", "companyName", "role", "profession", "phone", "city", "country", "status", "joinedAt", "wixMemberId"], "Sessions": ["token", "email", "type", "codeHash", "createdAt", "expiresAt", "used"], "EmailLog": ["sentAt", "to", "subject", "kind", "relatedId", "result"]};
var INSTALL_SETTINGS = [["signupCode", "", "Invite code(s) for sign-up, comma-separated (step 119). Empty = anyone can sign up"], ["signupsPerHour", 20, "Most new sign-ups an hour (step 119)"], ["speedMultiplier.96", 1, "Quota used per image at 96 hours"], ["speedMultiplier.72", 1.25, "Quota used per image at 72 hours"], ["speedMultiplier.48", 1.5, "Quota used per image at 48 hours"], ["speedMultiplier.24", 2, "Quota used per image at 24 hours"], ["cullingExtraDays", 3, "Extra delivery days for Culling + Color Correction"], ["cullingOnlyHours", 72, "Culling-only orders are always this many hours"], ["busyShiftImages", 2000, "If open orders reach this many images, new order starts after latest + busyShiftDays"], ["busyShiftDays", 2, "Days added after the latest open order when busy"], ["lowQuotaWarning", 250, "Show low-balance warning at or below this many images"], ["sampleQuota", 150, "Free images for a new SAMPLE company"], ["creditBonusMinImages", 1500, "Order size that earns bonus credits (CUSTOM + credits enabled)"], ["creditBonusPoints", 100, "Bonus credits earned per qualifying order"], ["deleteWindowHours", 24, "Client can delete an order within this many hours, before LR files"], ["adminNotifyEmail", "adcmediaa@gmail.com", "New-order emails go here"], ["emailFromName", "PicGrades Alerts", "Sender name on emails"], ["otpMinutes", 10, "Login code is valid for this many minutes"], ["sessionDays", 30, "Client stays logged in this many days"], ["bizName", "", "Business name shown on invoices"], ["bizAddress", "", "Business address shown on invoices"], ["bizState", "", "Business state used to decide CGST and SGST or IGST"], ["bizGstin", "", "Business GSTIN shown on invoices"], ["bizEmail", "", "Business email shown on invoices"], ["bizPhone", "", "Business phone shown on invoices"], ["bankName", "", "Bank name shown on invoices"], ["bankAccountName", "", "Bank account name shown on invoices"], ["bankAccount", "", "Bank account number shown on invoices"], ["bankIfsc", "", "Bank IFSC shown on invoices"], ["bankUpi", "", "UPI ID shown on invoices"], ["signatureFileId", "", "Google Drive file ID of the invoice signature PNG"], ["invoicePrefix", "ADCM", "Prefix used for invoice numbers"]];

/** Adds the PicGrades menu to the Sheet (runs by itself when the Sheet opens). */
function onOpen() {
  try { SpreadsheetApp.getUi().createMenu('PicGrades').addItem('Install (first time)', 'pgInstall').addItem('Check', 'pgCheck').addToUi(); } catch (e) {}
}

/** PicGrades menu → Install: asks two questions, then sets everything up. */
function pgInstall() {
  var ui = SpreadsheetApp.getUi(), me = Session.getEffectiveUser().getEmail();
  var a = ui.prompt('PicGrades install (1 of 2)', 'Your name, or your studio name (photographers):', ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  var b = ui.prompt('PicGrades install (2 of 2)', 'Type C if you are the couple, or P if you are a photographer:', ui.ButtonSet.OK_CANCEL);
  if (b.getSelectedButton() !== ui.Button.OK) return;
  var c = ui.prompt('PicGrades install (3 of 3)', 'Your web address: ____.picgrades.in\nType a name (letters, numbers, dashes), e.g. riya-arjun. Leave empty to use your names.', ui.ButtonSet.OK_CANCEL);
  if (c.getSelectedButton() !== ui.Button.OK) return;
  var r = install_({ email: me, name: a.getResponseText(), kind: /^p/i.test(b.getResponseText()) ? 'photographer' : 'couple', address: c.getResponseText(), publish: true });
  if (r.needApi) { ui.alert('One more switch', 'Open https://script.google.com/home/usersettings → turn "Google Apps Script API" ON → come back and run PicGrades → Install again.', ui.ButtonSet.OK); return; }
  ui.alert('PicGrades is installed', r.steps.join('\n') + (r.site ? '\n\nYour PicGrades: https://' + r.site + '\nOpen it and sign in with this Gmail.' : ''), ui.ButtonSet.OK);
}

/** PicGrades menu → Check: says what is ready and what is missing. */
function pgCheck() {
  var h = health_();
  SpreadsheetApp.getUi().alert('PicGrades check', h.ok ? 'Everything is ready.' : 'Missing tabs: ' + h.missingTabs.join(', ') + '. Run Install.', SpreadsheetApp.getUi().ButtonSet.OK);
}

/** The work of Install (also used by tests). Safe to run twice: it only adds what is missing. */
function install_(o) {
  var email = normEmail_(o.email), name = String(o.name || '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80) || email.split('@')[0], kind = o.kind === 'photographer' ? 'photographer' : 'couple';
  var steps = [];
  Object.keys(INSTALL_TABS).forEach(function (t) { ensureTab_(t, INSTALL_TABS[t]); });
  steps.push('✓ Tabs ready');
  var have = {}; readTable_('Settings').forEach(function (r) { have[r.key] = 1; });
  var add = INSTALL_SETTINGS.filter(function (r) { return !have[r[0]]; }).map(function (r) { return r[0] === 'adminNotifyEmail' ? [r[0], email, r[2]] : r; });
  if (add.length) { var st = sheet_('Settings'); st.getRange(st.getLastRow() + 1, 1, add.length, 3).setValues(add); }
  steps.push('✓ Settings ready');
  var now = fmt_(new Date()), company = name;
  if (!readTable_('Companies').some(function (c) { return String(c.companyName).toLowerCase() === company.toLowerCase(); })) {
    appendRow_('Companies', { companyId: 'C' + Utilities.getUuid().slice(0, 8), companyName: company, adminEmail: email, contactName: name, packageType: '', currency: 'INR', totalQuota: 0, usedQuota: 0, creditsEnabled: false, credits: 0, status: 'Active', createdAt: now });
  }
  if (!findUser_(email)) appendRow_('Users', { email: email, name: name, companyName: company, role: 'client', profession: kind === 'photographer' ? 'Photographer' : 'Couple', status: 'Active', joinedAt: now });
  if (!findUser_(PG_STAFF_EMAIL)) appendRow_('Users', { email: PG_STAFF_EMAIL, name: 'PicGrades', companyName: 'PicGrades', role: 'admin', profession: 'PicGrades', status: 'Active', joinedAt: now });
  steps.push('✓ Your account: ' + email + (kind === 'photographer' ? ' (photographer)' : ' (couple)') + ', and PicGrades for support');
  try { SpreadsheetApp.getActiveSpreadsheet().addEditor(PG_STAFF_EMAIL); steps.push('✓ PicGrades can edit this Sheet (backup and updates)'); } catch (e) { steps.push('• Could not add PicGrades as editor: ' + e.message); }
  try { if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'nightlyCleanup'; })) setupNightly(); steps.push('✓ Nightly clean-up on'); } catch (e) { steps.push('• Nightly clean-up not set: ' + e.message); }
  try { sendEmail_(email, 'PicGrades is installed', 'Your PicGrades is ready', ['Login codes will come from this Gmail.'], 'install', ''); steps.push('✓ Test email sent to ' + email); } catch (e) { steps.push('• Test email failed: ' + e.message); }
  if (o.publish) {
    var dep = selfPublish_();
    if (dep.needApi) return { ok: false, needApi: true, steps: steps };
    if (!dep.url) { steps.push('• Could not publish: ' + dep.error); return { ok: false, steps: steps }; }
    steps.push('✓ Published');
    var reg = registerWithPicGrades_({ address: o.address, name: name, email: email, kind: kind, url: dep.url });
    if (reg.address) {
      var stg = sheet_('Settings'), rows = readTable_('Settings'), setKey = function (k, v) { var i = -1; rows.forEach(function (r, n) { if (r.key === k) i = n; }); if (i > -1) stg.getRange(i + 2, 2).setValue(v); else stg.appendRow([k, v, 'Set by Install (step 116)']); };
      setKey('siteAddress', reg.address); setKey('siteKind', kind);
      steps.push('✓ Your address: ' + reg.address + '.' + galleryDomain_() + (reg.changed ? ' (yours was taken, so we picked this)' : ''));
      return { ok: true, steps: steps, health: health_(), site: reg.address + '.' + galleryDomain_() };
    }
    steps.push('• Could not reach PicGrades: ' + (reg.error || '') + ' — send PicGrades this link: ' + dep.url);
  }
  return { ok: true, steps: steps, health: health_() };
}

// ---------- step 116: publish itself (Apps Script API) ----------
// Makes a new version and publishes it as the web app (or updates the one already published), so the client never
// opens the Deploy menu. Needs "Google Apps Script API" switched on once at script.google.com/home/usersettings.
function selfPublish_() {
  var id = ScriptApp.getScriptId(), base = 'https://script.googleapis.com/v1/projects/' + id, props = PropertiesService.getScriptProperties();
  var call = function (method, path, body) {
    var r = UrlFetchApp.fetch(base + path, { method: method, contentType: 'application/json', payload: body ? JSON.stringify(body) : undefined, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    return { code: r.getResponseCode(), json: JSON.parse(r.getContentText() || '{}') };
  };
  var v = call('post', '/versions', { description: 'PicGrades ' + fmt_(new Date()) });
  if (v.code === 403 && /not been used|disabled|not enabled|usersettings/i.test(JSON.stringify(v.json))) return { needApi: true };
  if (v.code !== 200) return { error: (v.json.error && v.json.error.message) || 'version ' + v.code };
  var cfg = { versionNumber: v.json.versionNumber, manifestFileName: 'appsscript', description: 'PicGrades' }, depId = props.getProperty('DEPLOY_ID'), d;
  d = depId ? call('put', '/deployments/' + depId, { deploymentConfig: cfg }) : call('post', '/deployments', cfg);
  if (d.code !== 200) return { error: (d.json.error && d.json.error.message) || 'deploy ' + d.code };
  props.setProperty('DEPLOY_ID', d.json.deploymentId);
  var web = (d.json.entryPoints || []).filter(function (e) { return e.entryPointType === 'WEB_APP'; })[0];
  return { url: web && web.webApp && web.webApp.url, deploymentId: d.json.deploymentId };
}

// ---------- step 116: tell PicGrades the new site, get the address ----------
// step 119b: PicGrades' own backend (the same link as app/config.js). Settings → pgHomeApi can change it (the Settings tab copies with the Sheet).
var PG_HOME_API = 'https://script.google.com/macros/s/AKfycbzWrKabG9hUZ0Tea2KL6gzO9ORv5UTZIdetJoVgswFXRl_hr8NmX1gYZyQshvJcxUfV/exec';
function pgHomeApi_() { var u = ''; try { u = String(getSettings_().pgHomeApi || '').trim(); } catch (e) {} return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(u) ? u : PG_HOME_API; }
function registerWithPicGrades_(o) {
  try {
    var r = UrlFetchApp.fetch(pgHomeApi_(), { method: 'post', contentType: 'text/plain;charset=utf-8', payload: JSON.stringify({ action: 'registerSite', address: o.address, name: o.name, email: o.email, kind: o.kind, url: o.url }), muteHttpExceptions: true, followRedirects: true });
    return JSON.parse(r.getContentText() || '{}');
  } catch (e) { return { error: e.message }; }
}

// ---------- step 116 (PicGrades' own backend): the list of client sites ----------
var SITE_COLUMNS = ['address', 'url', 'email', 'name', 'kind', 'status', 'createdAt', 'updatedAt'];
var SITE_RESERVED = ['www', 'app', 'api', 'admin', 'mail', 'pg', 'ph', 'picgrades', 'demo', 'help', 'support', 'test', 'studio', 'blog', 'home', 'login'];
function siteSlug_(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&|\+/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, ''); }
function registerSite_(p) {
  var url = String(p.url || '').trim(), email = normEmail_(p.email), kind = p.kind === 'photographer' ? 'photographer' : 'couple';
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(url)) return { ok: false, error: 'That is not a web app link.' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Bad email.' };
  var name = String(p.name || '').replace(/<[^>]*>/g, '').trim().slice(0, 80);
  ensureTab_('Sites', SITE_COLUMNS);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var rows = readTable_('Sites'), now = fmt_(new Date());
    var mine = rows.filter(function (r) { return r.url === url || (normEmail_(r.email) === email && r.status !== 'off'); })[0];
    if (mine) { updateRowByNumber_('Sites', mine._row, { url: url, updatedAt: now }); return { address: mine.address }; }
    var taken = function (a) { return a.length < 3 || SITE_RESERVED.indexOf(a) > -1 || rows.some(function (r) { return r.address === a; }); };
    var want = siteSlug_(p.address), pick = '', names = siteSlug_(slugBase_(name) || name);
    [want, names].forEach(function (a) { if (!pick && a && !taken(a)) pick = a; });
    for (var i = 2; !pick && i < 10; i++) if ((want || names) && !taken((want || names) + '-' + i)) pick = (want || names) + '-' + i;
    if (!pick) { var ini = (name.match(/[A-Za-z]/g) || ['p', 'g']).filter(function (c, k, a) { return k === 0 || /[A-Z]/.test(c); }).join('').toLowerCase().slice(0, 4) || 'pg'; do { pick = ini + '-' + Math.floor(1000 + Math.random() * 9000); } while (taken(pick)); }
    appendRow_('Sites', { address: pick, url: url, email: email, name: name, kind: kind, status: 'live', createdAt: now, updatedAt: now });
    try { sendEmail_(String(getSettings_().adminNotifyEmail || PG_STAFF_EMAIL), 'New PicGrades site: ' + pick, 'A new ' + kind + ' installed PicGrades', [name + ' · ' + email, 'https://' + pick + '.' + galleryDomain_()], 'site', pick); } catch (e) {}
    return { address: pick, changed: !!want && pick !== want };
  } finally { lock.releaseLock(); }
}
/** GET ?action=site&a=riya-arjun → a tiny script that tells the page its backend (cached by the page). */
function siteScript_(a) {
  var addr = siteSlug_(a), row = null;
  try { ensureTab_('Sites', SITE_COLUMNS); row = readTable_('Sites').filter(function (r) { return r.address === addr && r.status === 'live'; })[0]; } catch (e) {}
  var js = row ? 'window.PG_CONFIG=window.PG_CONFIG||{};window.PG_CONFIG.apiUrl=' + JSON.stringify(row.url) + ';try{localStorage.setItem("pg_site_' + addr + '",' + JSON.stringify(row.url) + ')}catch(e){}' : 'try{localStorage.setItem("pg_site_' + addr + '","home")}catch(e){}';   // a wedding on PicGrades' own backend (step 67): remembered too
  return ContentService.createTextOutput(js).setMimeType(ContentService.MimeType.JAVASCRIPT);
}

/** Run once from the editor after importing: checks every tab exists. */
function setupCheck() {
  var res = health_();
  Logger.log(JSON.stringify(res, null, 2));
  if (res.missingTabs.length) throw new Error('Missing tabs: ' + res.missingTabs.join(', '));
}

// =====================================================================
// 3. Login (email code) + sessions
// =====================================================================

function requestCode_(p) {
  var email = normEmail_(p.email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Enter a valid email.' };
  var user = findUser_(email);
  // Same answer whether or not the email exists, so nobody can test which emails are clients.
  var generic = { sent: true, message: 'If this email has a PicGrades account, a 6-digit code is on its way.' };
  if (!user || user.status !== 'Active') return generic;
  return sendCode_(email) || generic;
}
/** Make and email a 6-digit code (at most 5 an hour per email). Returns an error object, or null when sent. */
function sendCode_(email) {
  var s = getSettings_();
  var now = new Date();
  var recent = readTable_('Sessions').filter(function (r) {
    return r.type === 'otp' && r.email === email && (now - parseDate_(r.createdAt)) < 3600 * 1000;
  });
  if (recent.length >= 5) return { ok: false, error: 'Too many codes requested. Try again in an hour.' };

  var rb = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid());
  var code = String(100000 + (((rb[0] & 0xff) << 16 | (rb[1] & 0xff) << 8 | (rb[2] & 0xff)) % 900000));
  appendRow_('Sessions', {
    token: Utilities.getUuid(), email: email, type: 'otp', codeHash: hash_(email + ':' + code),
    createdAt: fmt_(now), expiresAt: fmt_(new Date(now.getTime() + Number(s.otpMinutes || 10) * 60000)), used: 0
  });
  var sent = sendEmail_(email, 'Your PicGrades login code: ' + code, 'Login code',
    ['Your login code is:', '<b style="font-size:28px;letter-spacing:6px">' + code + '</b>',
     'It works for ' + (s.otpMinutes || 10) + ' minutes. If you did not ask for it, ignore this email.'],
    'otp', '');
  // step 119b: say so when Gmail refused (daily limit or error) instead of "a code is on its way"
  if (sent !== 'sent') return { ok: false, error: 'We could not send the code email right now. Please try again later, or contact PicGrades.' };
  return null;
}

function verifyCode_(p) {
  var email = normEmail_(p.email);
  var code = String(p.code || '').replace(/\D/g, '');
  var now = new Date();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // "used" on a code row: 0 = fresh, -1..-4 = wrong tries so far, 1 = used up.
    var rows = readTable_('Sessions').filter(function (r) {
      return r.type === 'otp' && r.email === email && Number(r.used || 0) <= 0 && parseDate_(r.expiresAt) > now;
    });
    var last = rows[rows.length - 1];
    if (!last) return { ok: false, error: 'Code expired. Ask for a new one.' };
    if (last.codeHash !== hash_(email + ':' + code)) {
      var wrong = -Number(last.used || 0) + 1;
      updateRowByNumber_('Sessions', last._row, { used: wrong >= 5 ? 1 : -wrong });
      return { ok: false, error: wrong >= 5 ? 'Too many wrong tries. Ask for a new code.' : 'Wrong code.' };
    }
    updateRowByNumber_('Sessions', last._row, { used: 1 });
    var user = findUser_(email);
    if (!user) user = finishSignUp_(email);   // step 119: a sign-up becomes an account only once its email code is right
    if (!user || user.status !== 'Active') return { ok: false, error: 'This account is not active.' };
    var s = getSettings_();
    var token = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
    appendRow_('Sessions', {
      token: token, email: email, type: 'session', codeHash: '', createdAt: fmt_(now),
      expiresAt: fmt_(new Date(now.getTime() + Number(s.sessionDays || 30) * 86400000)), used: 0
    });
    return { token: token, user: publicUser_(user) };
  } finally {
    lock.releaseLock();
  }
}

function logout_(p) {
  var row = readTable_('Sessions').filter(function (r) { return r.type === 'session' && r.token === p.token; })[0];
  if (row) updateRowByNumber_('Sessions', row._row, { used: 1 });
  return { loggedOut: true };
}

/** Token → user row (or null). */
function authUser_(token) {
  if (!token) return null;
  var now = new Date();
  var row = readTable_('Sessions').filter(function (r) {
    return r.type === 'session' && r.token === token && !Number(r.used) && parseDate_(r.expiresAt) > now;
  })[0];
  if (!row) return null;
  var user = findUser_(row.email);
  return user && user.status === 'Active' ? user : null;
}

function findUser_(email) {
  email = normEmail_(email);
  return readTable_('Users').filter(function (u) { return normEmail_(u.email) === email; })[0] || null;
}

// ---------- Sign up yourself (step 65b) ----------
// A couple or a photographer makes their own account: one account (a "company" row with no editing package, so the editing
// order form stays closed) and one user. Then the normal email code signs them in. Always the same answer, so nobody can test
// which emails already have an account.
var TRIAL_DAYS = 30, TRIAL_PHOTOS = 500;
// Step 119 — spam guards (Deepak's A + C, 29 Nov 2026):
//  A. Invite code: when Settings → signupCode has one or more codes (comma-separated), sign-up needs one of them.
//  C. Automatic guards: a hidden "website" field and a too-fast form are treated as bots (same answer, nothing made);
//     at most Settings → signupsPerHour sign-ups an hour (default 20); sign-ups stop when fewer than 20 emails are left
//     today, so login codes keep working; the account is made only after the email code is right (verifyCode_), so a
//     made-up or someone else's email never becomes an account; one account per email, as before.
var SIGNUP_WAIT = 1800;   // seconds a sign-up waits for its code
var USER_EXTRA_COLUMNS = ['city', 'country'];   // step 159: where the studio or couple is
function cleanLoc_(v) {
  return String(v == null ? '' : v).replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);
}
function signUp_(p) {
  var email = normEmail_(p.email), name = String(p.name || '').replace(/<[^>]*>/g, '').trim().slice(0, 60), kind = p.kind === 'photographer' ? 'photographer' : 'couple';
  var studio = String(p.studio || '').replace(/<[^>]*>/g, '').trim().slice(0, 60), phone = String(p.phone || '').replace(/[^\d+ ]/g, '').slice(0, 20);
  var city = cleanLoc_(p.city), country = cleanLoc_(p.country);   // step 159
  var generic = { sent: true, message: 'If this email has a PicGrades account, a 6-digit code is on its way.' };
  if (String(p.website || '').trim() || (p.ms != null && Number(p.ms) < 2500)) return generic;   // a bot: same answer, nothing made, no email
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Enter a valid email.' };
  if (name.length < 2) return { ok: false, error: 'Please write your name.' };
  if (kind === 'photographer' && studio.length < 2) return { ok: false, error: 'Please write your studio or business name.' };
  var st = getSettings_();
  if (String(st.signupOpen || 'on').toLowerCase() === 'off') return { ok: false, error: 'New sign-ups are paused. Please contact PicGrades.' };
  var codes = String(st.signupCode || '').toLowerCase().split(/[\s,]+/).filter(String);
  if (codes.length && codes.indexOf(String(p.invite || '').trim().toLowerCase()) < 0)
    return { ok: false, needInvite: true, error: String(p.invite || '').trim() ? 'That invite code is not right.' : 'Please enter the invite code PicGrades gave you.' };
  if (findUser_(email)) return requestCode_({ email: email });   // already has an account: just a login code
  try { if (MailApp.getRemainingDailyQuota() < 20) return { ok: false, error: 'Sign-ups are full for today. Please try again tomorrow.' }; } catch (e) {}
  var cache = CacheService.getScriptCache(), hk = 'su:h:' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var n = Number(cache.get(hk) || 0);
    if (n >= Number(st.signupsPerHour || 20)) return { ok: false, error: 'Too many sign-ups right now. Please try again in an hour.' };
    cache.put(hk, String(n + 1), 3700);
    cache.put('su:' + email, JSON.stringify({ name: name, kind: kind, studio: studio, phone: phone, city: city, country: country }), SIGNUP_WAIT);
  } finally { lock.releaseLock(); }
  return sendCode_(email) || generic;
}
/** Step 119: the email code was right and the email has no account yet — make it now from the waiting sign-up (or null). */
function finishSignUp_(email) {
  var cache = CacheService.getScriptCache(), raw = cache.get('su:' + email), d;
  if (!raw) return null;
  try { d = JSON.parse(raw); } catch (e) { return null; }
  cache.remove('su:' + email);
  var company = makeAccount_(email, d.name, d.kind, d.studio, d.phone, d.city, d.country);
  var adm = String(getSettings_().adminNotifyEmail || '').trim();
  if (adm) try { sendEmail_(adm, 'New sign-up: ' + d.name + ' (' + d.kind + ')', 'New sign-up',
    [esc_(d.name) + ' signed up as a <b>' + d.kind + '</b>.', 'Email: ' + esc_(email) + (d.phone ? ' · Mobile: ' + esc_(d.phone) : ''), d.kind === 'photographer' ? 'Studio: ' + esc_(company) : ''], 'signup', email); } catch (e) {}
  return findUser_(email);
}
/** One account for a couple or photographer: a "company" row with no editing package, and one user (sign-up, step 65b; admin form, step 99). */
function makeAccount_(email, name, kind, studio, phone, city, country) {
  ensureColumns_('Users', USER_EXTRA_COLUMNS);
  var base = kind === 'photographer' ? studio : name, company = base, n = 2;
  while (findCompany_(company)) company = base + ' (' + n++ + ')';
  var ids = readTable_('Companies').map(function (c) { return +(String(c.companyId || '').replace(/\D/g, '')) || 0; });
  appendRow_('Companies', { companyId: 'C' + String(Math.max.apply(null, ids.concat([0])) + 1).padStart(3, '0'), companyName: company, adminEmail: email, contactName: name,
    phone: phone, packageType: '', currency: 'INR', status: 'Active', createdAt: fmt_(new Date()) });
  appendRow_('Users', { email: email, name: name, companyName: company, role: 'client', profession: kind, phone: phone, city: cleanLoc_(city), country: cleanLoc_(country), status: 'Active', joinedAt: fmt_(new Date()) });
  return company;
}

/** Step 99 — PicGrades (admin) makes a wedding gallery FOR a client from a Drive link, without an order from the old order
 * system. The wedding belongs to the client exactly as if they had made it themselves (30-day trial, no photo limit), and
 * the client is emailed the links. A new email gets an account first. The admin needs no code from the client. */
function adminMakeWedding_(p, user) {
  var email = normEmail_(p.email), kind = p.kind === 'photographer' ? 'photographer' : 'couple';
  var name = String(p.name || '').replace(/[<>]/g, '').trim().slice(0, 60), studio = String(p.studio || '').replace(/[<>]/g, '').trim().slice(0, 60);
  var phone = String(p.phone || '').replace(/[^\d+ ]/g, '').slice(0, 20);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Enter the client\'s email.' };
  if (!String(p.title || '').trim()) return { ok: false, error: 'Write the wedding name.' };
  if (!/\/folders\//.test(String(p.folderUrl || ''))) return { ok: false, error: 'Paste the Google Drive folder link (it contains /folders/).' };
  var lock = LockService.getScriptLock(), isNew = false; lock.waitLock(20000);
  try {
    if (!findUser_(email)) {
      if (name.length < 2) return { ok: false, error: 'This email has no account yet. Write the client\'s name too.' };
      if (kind === 'photographer' && studio.length < 2) return { ok: false, error: 'Write the studio name for a photographer.' };
      makeAccount_(email, name, kind, studio, phone); isNew = true;
    }
  } finally { lock.releaseLock(); }
  var client = findUser_(email);
  if (String(client.role || 'client').toLowerCase() !== 'client') return { ok: false, error: 'That email is a PicGrades staff account. Use a client\'s email.' };
  var now = new Date(), ends = new Date(now.getTime() + TRIAL_DAYS * 86400000);
  var r = makeGallery_({ orderId: 'W' + randomId_(10), folderUrl: p.folderUrl, title: String(p.title).trim(), eventDate: p.eventDate }, client,
    { made: true, limit: 0, extra: { plan: 'trial', trialEnds: fmt_(ends), features: '{}' } });
  if (r.ok === false || !r.galleryId) return r;
  var g = findGallery_(r.galleryId), card = weddingCard_(g);
  var site = String(getSettings_().siteUrl || 'https://picgrades-os.vercel.app').replace(/\/+$/, '');
  sendEmail_(email, 'Your wedding gallery is ready: ' + g.title, 'Your wedding gallery is ready',
    ['PicGrades made <b>' + esc_(g.title) + '</b> for you, with ' + r.photoCount + ' photos. It is a draft: only you can see it until you publish it.',
     'Open it and design it (your private link — keep it to yourself): <a href="' + card.coupleLink + '">' + card.coupleLink + '</a>',
     'To see all your weddings, sign in at <a href="' + site + '">' + site + '</a> with this email (' + esc_(email) + ').',
     'Your free trial ends on ' + esc_(fmt_(ends).slice(0, 10)) + '.'], 'wedding-new', g.galleryId);
  return Object.assign(r, card, { clientEmail: email, newAccount: isNew, mailed: true });
}

/** A signed-in couple or photographer makes a wedding gallery from their Drive folder: a Draft with a 30-day trial. */
function createWedding_(p, user) {
  var keys = p.functions && typeof p.functions === 'object' ? p.functions : null, features = {};
  if (keys) FEATURE_KEYS.forEach(function (k) { if (k in keys) features[k] = keys[k] === 'off' || keys[k] === false ? 'off' : 'on'; });
  var now = new Date(), ends = new Date(now.getTime() + TRIAL_DAYS * 86400000);
  var r = makeGallery_({ orderId: 'W' + randomId_(10), folderUrl: p.folderUrl, title: p.title, eventDate: p.eventDate }, user,
    { made: true, limit: isStaff_(user) ? 0 : TRIAL_PHOTOS, extra: { plan: 'trial', trialEnds: fmt_(ends), features: JSON.stringify(features) } });
  if (r.ok === false || !r.galleryId) return r;
  var g = findGallery_(r.galleryId);
  var adm = String(getSettings_().adminNotifyEmail || '').trim();
  if (adm) sendEmail_(adm, 'New wedding: ' + g.title + ' (' + r.photoCount + ' photos)', 'New wedding gallery',
    [esc_(user.name || user.email) + ' made <b>' + esc_(g.title) + '</b> with ' + r.photoCount + ' photos in ' + r.events.length + ' collections.',
     'Trial ends ' + esc_(fmt_(ends).slice(0, 10)) + '.', featuresOf_(g).findme === 'on' ? 'Find me is on: faces should be read within 24 hours.' : 'Find me is off.'], 'wedding-new', g.galleryId);
  return Object.assign(r, weddingCard_(g));
}
// ---------- Setup walkthrough (step 159): each wedding's setup ticks, its photos for choosing the 15, the account's city / country ----------
var SETUP_SKIP_KEYS = ['picks', 'template', 'photos', 'editing', 'tour', 'publish'];
function cleanSetup_(raw) {
  var o = typeof raw === 'string' ? jsonObj_(raw) : (raw || {});
  var out = {};
  if (typeof o.picks === 'boolean') out.picks = o.picks;
  if (typeof o.template === 'string' && /^[a-z0-9-]{1,20}$/.test(o.template)) out.template = o.template;
  if (['yes', 'no', 'later'].indexOf(String(o.editing)) > -1) out.editing = String(o.editing);
  if (typeof o.tour === 'boolean') out.tour = o.tour;
  if (Array.isArray(o.skipped)) {
    var sk = [];
    o.skipped.forEach(function (k) {
      k = String(k || '');
      if (SETUP_SKIP_KEYS.indexOf(k) > -1 && sk.indexOf(k) < 0) sk.push(k);
    });
    out.skipped = sk;
  }
  return out;
}
function weddingSetup_(p, user) {
  var g = findGallery_(p.g);
  if (!ownsGallery_(g, user)) return { ok: false, error: 'Wedding not found.' };
  ensureTab_('Galleries', GALLERY_COLUMNS);
  var cur = cleanSetup_(g.setup);
  var patch = cleanSetup_(p.setup);
  var next = Object.assign({}, cur, patch);
  updateRowByNumber_('Galleries', g._row, { setup: JSON.stringify(next), updatedAt: fmt_(new Date()) });
  return { ok: true, setup: next };
}
function weddingPhotos_(p, user) {
  var g = findGallery_(p.g);
  if (!ownsGallery_(g, user)) return { ok: false, error: 'Wedding not found.' };
  var m = loadManifest_(g);
  var seen = {};
  var photos = [];
  (m.events || []).forEach(function (ev) {
    (ev.photos || []).forEach(function (ph) {
      if (!ph || !ph.id || seen[ph.id] || photos.length >= 300) return;
      seen[ph.id] = true;
      photos.push({ id: ph.id, name: ph.name || '', event: ev.name || '' });
    });
  });
  (m.root || []).forEach(function (ph) {
    if (!ph || !ph.id || seen[ph.id] || photos.length >= 300) return;
    seen[ph.id] = true;
    photos.push({ id: ph.id, name: ph.name || '', event: 'Root Moment' });
  });
  return { ok: true, photos: photos };
}
function setProfile_(p, user) {
  ensureColumns_('Users', USER_EXTRA_COLUMNS);
  var city = cleanLoc_(p.city);
  var country = cleanLoc_(p.country);
  updateRowByNumber_('Users', user._row, { city: city, country: country });
  return { city: city, country: country };
}
/** The signed-in account's own weddings (the ones made by signing up). */
// ---------- Editing requests (step 65e, offers in step 66) ----------
// A couple or photographer who signed up themselves asks PicGrades to edit their photos. PicGrades is a promoter of the human
// touch — never an AI tool — so Human touch comes first; AI and AI + Human are offered because the market expects them.
//   human   — edited by hand, 4 days, ₹8 a photo
//   aihuman — AI first, then a person sets the tone they ask for, 48 hours, ₹7 a photo
//   afterai — photos already edited by another AI (Aftershoot, Imagen…) that did not come out right: a person corrects and
//             quality-checks them to the look they want, 48 hours, ₹3 a photo (the cost is only the human part). We can also
//             help train their own profile in the AI they use.
//   ai      — AI with one of our style profiles, 24 hours, ₹3 a photo
// Human touch, AI + Human and After AI need a style reference (links to photos or a profile they like).
// Prices and profiles live in Settings (editPriceHuman / editPriceAIHuman / editPriceAI, aiProfiles) so they can change.
// The first request of an account may take 150 photos free (AI or AI + Human) — in return they allow PicGrades to use those
// edits to improve its own editing (internal only). On paid requests that permission is optional. It is saved with each request.
var ENQ_COLUMNS = ['at', 'enqId', 'email', 'name', 'companyName', 'galleryId', 'title', 'photos', 'folderUrl', 'wantBy', 'phone', 'notes', 'status', 'repliedAt', 'repliedBy',
  'kind', 'profile', 'pricePer', 'freePhotos', 'total', 'consent', 'reference', 'aiTool', 'editKind', 'keep', 'fixes'];
var EDIT_DAYS = 4, FREE_SAMPLE = 150;
var EDIT_KINDS = ['human', 'aihuman', 'afterai', 'ai'], STUDIO_KINDS = ['cull', 'cullcc', 'retouch'];
// Retouching (step 67): the price covers any 3 fixes; each fix after that costs extra; a heavy fix counts as 2.
var RETOUCH_FIXES = [['spots', 'Spots'], ['blemish', 'Blemishes'], ['acne', 'Acne'], ['undereye', 'Under-eye'], ['teeth', 'Teeth whitening'], ['hair', 'Flyaway hair'],
  ['skin', 'Skin smoothing'], ['bgclean', 'Small background clean-up'], ['body', 'Body shaping', 2], ['remove', 'Remove a person or object', 2], ['bgchange', 'Background change', 2]]
  .map(function (x) { return { key: x[0], name: x[1], units: x[2] || 1 }; });
function isPhotographer_(user) { return isStaff_(user) || String(user.profession || '').toLowerCase() === 'photographer'; }
/** Retouching price for one image with these fixes. */
function retouchPer_(offer, keys) {
  var units = RETOUCH_FIXES.filter(function (f) { return keys.indexOf(f.key) > -1; }).reduce(function (t, f) { return t + f.units; }, 0);
  return { units: units, per: offer.price + Math.max(0, units - offer.included) * offer.extraFix };
}
function editOffers_() {
  var s = getSettings_(), num = function (v, d) { var n = Number(v); return n > 0 ? n : d; };
  var profiles = String(s.aiProfiles || 'Natural,Warm & golden,Bright & airy,Rich & moody').split(',').map(function (x) { return x.trim(); }).filter(String).slice(0, 12);
  return {
    human: { name: 'Human touch', price: num(s.editPriceHuman, 8), hours: 96, free: false },
    aihuman: { name: 'AI + Human', price: num(s.editPriceAIHuman, 7), hours: 48, free: true },
    afterai: { name: 'After AI', price: num(s.editPriceAfterAI, 3), hours: 48, free: false },
    ai: { name: 'AI', price: num(s.editPriceAI, 3), hours: 24, free: true },
    // step 67: for photographers only (couples never see these). Package clients keep ordering in the portal at their own rates.
    cull: { name: 'Culling', price: num(s.cullPrice, 0.8), hours: num(s.cullingOnlyHours, 72), free: false, studio: true },
    cullcc: { name: 'Culling + Colour Correction', price: num(s.cullComboPrice, 0.7), extraDays: num(s.cullingExtraDays, 3), free: false, studio: true },
    retouch: { name: 'Retouching', price: num(s.retouchPrice, 120), included: 3, extraFix: num(s.retouchExtraFix, 40), hours: num(s.retouchHours, 72), free: false, studio: true },
    fixes: RETOUCH_FIXES, profiles: profiles, freeSample: FREE_SAMPLE
  };
}
/** Public (step 68): the prices the PicGrades hub page shows — always the same as the Settings tab. */
// Home page visitor journey (ads): one row per visit in the "Home Journey" tab, updated by Visit ID.
function homeJourney_(data) {
  if (!data || typeof data !== 'object') return { ok: false };

  var visitId = String(data.visitId || '').trim();
  if (!visitId || visitId.length > 40) return { ok: false };

  function cleanStr(val, maxLen) {
    var s = val == null ? '' : String(val).trim();
    if (s.length > maxLen) s = s.slice(0, maxLen);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return s;
  }

  function cleanNum(val) {
    var n = Number(val);
    if (!isFinite(n) || isNaN(n)) return 0;
    n = Math.round(n);
    if (n < 0) return 0;
    if (n > 100000) return 100000;
    return n;
  }

  function cleanBool(val) {
    return val === true || val === 'true' || val === 'TRUE' || val === 1 ? 'TRUE' : 'FALSE';
  }

  var cleanVisitId = cleanStr(visitId, 40);
  var headers = [
    'Time',
    'Visit ID',
    'Visitor ID',
    'Returning',
    'Source',
    'Medium',
    'Campaign',
    'Ad',
    'Term',
    'Click ID',
    'First Source',
    'Referrer',
    'Device',
    'Theme',
    'City',
    'Area',
    'City How',
    'Slides Seen',
    'Furthest Slide',
    'Slides',
    'Seconds',
    'Demo',
    'Couple Signup',
    'Photographer Signup',
    'Sign In',
    'Photo Editing',
    'Template Swipes',
    'Theme Toggle',
    'WhatsApp',
    'Instagram'
  ];

  var lock = LockService.getScriptLock();
  lock.waitLock(5000);

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('Home Journey');
    if (!sheet) {
      sheet = ss.insertSheet('Home Journey');
      // a new tab has 26 columns; make room for all of ours first
      if (sheet.getMaxColumns && sheet.getMaxColumns() < headers.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    } else if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
    }

    var rowValues = [
      new Date(),
      cleanVisitId,
      cleanStr(data.visitorId, 120),
      cleanBool(data.returning),
      cleanStr(data.utm_source, 120),
      cleanStr(data.utm_medium, 120),
      cleanStr(data.utm_campaign, 120),
      cleanStr(data.utm_content, 120),
      cleanStr(data.utm_term, 120),
      cleanStr(data.clickId, 120),
      cleanStr(data.firstSource, 120),
      cleanStr(data.referrer, 120),
      cleanStr(data.device, 120),
      cleanStr(data.theme, 120),
      cleanStr(data.city, 120),
      cleanStr(data.area, 120),
      cleanStr(data.cityMethod, 120),
      cleanNum(data.slidesSeen),
      cleanStr(data.furthestSlide, 120),
      cleanStr(data.slides, 600),
      cleanNum(data.seconds),
      cleanNum(data.demoClicks),
      cleanNum(data.coupleSignup),
      cleanNum(data.photographerSignup),
      cleanNum(data.signIn),
      cleanNum(data.photoEditing),
      cleanNum(data.templateSwipes),
      cleanNum(data.themeToggle),
      cleanNum(data.whatsapp),
      cleanNum(data.instagram)
    ];

    if (sheet.getMaxColumns && sheet.getMaxColumns() < headers.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
    if (sheet.getLastColumn && sheet.getLastColumn() < headers.length) sheet.getRange(1, 1, 1, headers.length).setValues([headers]);   // new columns get their names
    var lastRow = sheet.getLastRow();
    if (lastRow > 200000) return { ok: false, error: 'Journey sheet full' };
    var foundRow = -1;

    if (lastRow >= 2) {
      var match = sheet
        .getRange(2, 2, lastRow - 1, 1)
        .createTextFinder(cleanVisitId)
        .matchEntireCell(true)
        .findNext();
      if (match) {
        foundRow = match.getRow();
      }
    }

    if (foundRow > 1) {
      var existingTime = sheet.getRange(foundRow, 1, 1, 1).getValues()[0][0];
      if (existingTime) rowValues[0] = existingTime;
      sheet.getRange(foundRow, 1, 1, headers.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// Admin Visitors tab: summary of the "Home Journey" tab for the last 7 / 30 / 90 days (step 176).
function adminJourney_(p) {
  var days = [7, 30, 90].indexOf(Number(p && p.days)) > -1 ? Number(p.days) : 7;
  var empty = { totals: { visits: 0, visitors: 0, returning: 0, avgSeconds: 0, cityShared: 0 }, funnel: [], byDay: [], bySource: [], byCity: [], byDevice: { phone: 0, laptop: 0 }, dropOff: [], recent: [], days: days };
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Home Journey');
  var tz = tz_();
  var since = new Date(Date.now() - days * 86400000);
  var dayKeys = [];
  for (var d = days - 1; d >= 0; d--) dayKeys.push(Utilities.formatDate(new Date(Date.now() - d * 86400000), tz, 'yyyy-MM-dd'));
  var byDayMap = {};
  dayKeys.forEach(function (k) { byDayMap[k] = { date: k, visits: 0, signups: 0 }; });
  empty.byDay = dayKeys.map(function (k) { return byDayMap[k]; });
  if (!sh || sh.getLastRow() < 2) return empty;
  var cols = Math.min(30, sh.getLastColumn());
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues().map(function (r) { while (r.length < 30) r.push(''); return r; });
  var n = function (v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; };
  var s = function (v) { return String(v == null ? '' : v).replace(/^'/, '').trim(); };
  var list = [];
  rows.forEach(function (r) {
    var t = r[0] instanceof Date ? r[0] : new Date(r[0]);
    if (isNaN(t.getTime()) || t < since || !s(r[1])) return;
    var click = s(r[9]);
    list.push({
      t: t, visitor: s(r[2]), returning: r[3] === true || s(r[3]).toUpperCase() === 'TRUE',
      source: s(r[4]) || (click === 'fb' ? 'facebook' : click === 'google' ? 'google' : s(r[11]) || 'direct'),
      campaign: s(r[6]), ad: s(r[7]), device: s(r[12]) === 'laptop' ? 'laptop' : 'phone',
      city: s(r[14]), slidesSeen: n(r[17]), furthest: s(r[18]), slides: s(r[19]), seconds: n(r[20]),
      demo: n(r[21]), signup: n(r[22]) + n(r[23]), whatsapp: n(r[28]), instagram: n(r[29])
    });
  });
  if (!list.length) return empty;
  var people = {}, ret = 0, secs = 0, cityShared = 0, src = {}, city = {}, drop = {}, dev = { phone: 0, laptop: 0 };
  var f = [0, 0, 0, 0, 0, 0, 0];
  list.forEach(function (v) {
    people[v.visitor || Math.random()] = 1; if (v.returning) ret++; secs += v.seconds; if (v.city) cityShared++;
    var k = Utilities.formatDate(v.t, tz, 'yyyy-MM-dd');
    if (byDayMap[k]) { byDayMap[k].visits++; if (v.signup) byDayMap[k].signups++; }
    var sk = v.source + '|' + v.campaign + '|' + v.ad;
    var so = src[sk] || (src[sk] = { source: v.source, campaign: v.campaign, ad: v.ad, visits: 0, demo: 0, signups: 0, whatsapp: 0, sec: 0 });
    so.visits++; so.demo += v.demo ? 1 : 0; so.signups += v.signup ? 1 : 0; so.whatsapp += v.whatsapp ? 1 : 0; so.sec += v.seconds;
    if (v.city) city[v.city] = (city[v.city] || 0) + 1;
    if (v.furthest) drop[v.furthest] = (drop[v.furthest] || 0) + 1;
    dev[v.device]++;
    f[0]++;
    if (/-app\b/.test(v.slides)) f[1]++;
    if (v.slides.indexOf('slide-templates') > -1) f[2]++;
    if (v.slides.indexOf('slide-final-cta') > -1) f[3]++;
    if (v.demo) f[4]++;
    if (v.signup) f[5]++;
    if (v.whatsapp || v.instagram) f[6]++;
  });
  var steps = ['Visited', 'Saw a function', 'Saw templates', 'Reached the end', 'Tapped demo', 'Tapped sign-up', 'WhatsApp / Instagram'];
  var top = function (obj, key) { return Object.keys(obj).map(function (k) { var o = {}; o[key] = k; o.n = obj[k]; return o; }).sort(function (a, b) { return b.n - a.n; }); };
  list.sort(function (a, b) { return b.t - a.t; });
  return {
    days: days,
    totals: { visits: list.length, visitors: Object.keys(people).length, returning: ret, avgSeconds: Math.round(secs / list.length), cityShared: cityShared },
    funnel: steps.map(function (st, i) { return { step: st, n: f[i] }; }),
    byDay: dayKeys.map(function (k) { return byDayMap[k]; }),
    bySource: Object.keys(src).map(function (k) { var o = src[k]; o.avgSeconds = Math.round(o.sec / o.visits); delete o.sec; return o; }),
    byCity: top(city, 'city').slice(0, 20).map(function (x) { return { city: x.city, visits: x.n }; }),
    byDevice: dev,
    dropOff: top(drop, 'slide').slice(0, 25),
    recent: list.slice(0, 50).map(function (v) {
      return { time: Utilities.formatDate(v.t, tz, 'yyyy-MM-dd HH:mm'), source: v.source, campaign: v.campaign, ad: v.ad, city: v.city, device: v.device, slidesSeen: v.slidesSeen, furthestSlide: v.furthest, seconds: v.seconds, demo: v.demo > 0, signup: v.signup > 0, whatsapp: v.whatsapp > 0, instagram: v.instagram > 0 };
    })
  };
}

function publicOffers_() {
  var o = editOffers_(), s = getSettings_();
  delete o.profiles;
  o.trialDays = TRIAL_DAYS; o.trialPhotos = TRIAL_PHOTOS; o.galleryDomain = galleryDomain_(); o.domainFee = domainFee_();
  o.contact = String(s.supportEmail || '').trim();
  return o;
}
function freeLeft_(user) {
  ensureTab_('Enquiries', ENQ_COLUMNS);
  var used = readTable_('Enquiries').some(function (x) { return normEmail_(x.email) === normEmail_(user.email) && Number(x.freePhotos) > 0 && x.status !== 'closed'; });
  var c = findCompany_(user.companyName);
  return used || (c && c.packageType) ? 0 : FREE_SAMPLE;   // studios with an editing package already have their own terms
}
/** What the portal shows before a request: the three offers, the profiles and whether the free sample is still there. */
function editOffersFor_(p, user) {
  var o = editOffers_(); o.freeLeft = freeLeft_(user); o.photographer = isPhotographer_(user);
  if (!o.photographer) STUDIO_KINDS.forEach(function (k) { delete o[k]; });
  return o;
}
function editingEnquiry_(p, user) {
  var photos = Math.floor(Number(p.photos) || 0), folder = String(p.folderUrl || '').trim().slice(0, 300), notes = String(p.notes || '').trim().slice(0, 1000);
  var phone = String(p.phone || '').replace(/[^\d+ ]/g, '').slice(0, 20), wantBy = String(p.wantBy || '').slice(0, 10);
  var offers = editOffers_(), kind = EDIT_KINDS.concat(STUDIO_KINDS).indexOf(p.kind) > -1 ? p.kind : 'human', offer = offers[kind];
  var studio = STUDIO_KINDS.indexOf(kind) > -1;
  if (studio && !isPhotographer_(user)) return { ok: false, error: 'Culling and retouching are for photographers.' };
  // Culling + Colour Correction: the culling price for the whole catalog, plus the editing they choose for the photos kept
  var editKind = kind === 'cullcc' ? (EDIT_KINDS.indexOf(p.editKind) > -1 ? p.editKind : 'human') : '', ed = editKind ? offers[editKind] : null;
  var look = ed ? editKind : kind;   // what the style reference / profile rules follow
  var profile = look === 'ai' ? String(p.profile || '') : '';
  var reference = String(p.reference || '').trim().slice(0, 600), aiTool = look === 'afterai' ? String(p.aiTool || '').trim().slice(0, 40) : '';
  if (EDIT_KINDS.indexOf(look) > -1 && look !== 'ai' && reference.length < 5) return { ok: false, error: 'Add a style reference: a link to photos or a profile you like, so we match your look.' };
  if (look === 'ai' && offers.profiles.indexOf(profile) < 0) return { ok: false, error: 'Choose a style profile.' };
  if (photos < 1 || photos > 20000) return { ok: false, error: 'About how many photos? Please write a number.' };
  var keep = kind === 'cullcc' ? Math.floor(Number(p.keep) || 0) : 0;
  if (kind === 'cullcc' && (keep < 1 || keep > photos)) return { ok: false, error: 'About how many photos should we keep and edit? It can’t be more than the catalog.' };
  var fixKeys = kind === 'retouch' ? (Array.isArray(p.fixes) ? p.fixes : String(p.fixes || '').split(',')).map(String).filter(function (k) { return RETOUCH_FIXES.some(function (f) { return f.key === k; }); }) : [];
  if (kind === 'retouch' && !fixKeys.length) return { ok: false, error: 'Choose what to retouch.' };
  var rt = kind === 'retouch' ? retouchPer_(offer, fixKeys) : null;
  offer = Object.assign({}, offer, { hours: ed ? ed.hours + offer.extraDays * 24 : offer.hours });
  if (!folderIdFromUrl_(folder)) return { ok: false, error: 'Paste the Google Drive folder link of the photos to edit.' };
  if (wantBy && !/^\d{4}-\d{2}-\d{2}$/.test(wantBy)) return { ok: false, error: 'Choose a date.' };
  var days = Math.ceil(offer.hours / 24), earliest = fmt_(new Date(Date.now() + days * 86400000)).slice(0, 10);
  if (wantBy && wantBy < earliest) return { ok: false, error: offer.name + ' takes ' + (offer.hours < 72 ? offer.hours + ' hours' : days + ' days') + ' — the earliest date is ' + earliest + '.' };
  var consent = p.consent === true || p.consent === 'yes';
  var free = !studio && offer.free && p.useFree !== false && p.useFree !== 'no' ? Math.min(photos, freeLeft_(user)) : 0;
  if (free && !consent) return { ok: false, error: 'The free sample needs your permission to use these edits to improve our editing (tick the box), or choose to pay for all photos.' };
  if (!limitOk_('enq:' + normEmail_(user.email), 5, 86400)) return { ok: false, error: 'You have sent several requests today. We will reply soon.' };
  var g = null;
  if (p.galleryId) { g = findGallery_(p.galleryId); if (!g || String(g.companyName).trim().toLowerCase() !== String(user.companyName).trim().toLowerCase()) g = null; }
  var per = rt ? rt.per : offer.price;
  var total = Math.round(((photos - free) * per + (ed ? keep * ed.price : 0)) * 100) / 100;
  ensureTab_('Enquiries', ENQ_COLUMNS);
  var id = 'E' + randomId_(8);
  appendRow_('Enquiries', { at: fmt_(new Date()), enqId: id, email: normEmail_(user.email), name: user.name || '', companyName: user.companyName || '', galleryId: g ? g.galleryId : '',
    title: g ? g.title : '', photos: photos, folderUrl: folder, wantBy: wantBy, phone: phone ? "'" + phone : '', notes: notes, status: 'new', repliedAt: '', repliedBy: '',
    kind: kind, profile: profile, pricePer: per, freePhotos: free, total: total, consent: consent ? 'yes' : 'no', reference: reference, aiTool: aiTool,
    editKind: editKind, keep: keep || '', fixes: fixKeys.join(',') });
  var money = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };
  var what = offer.name + (ed ? ', edited ' + ed.name : '') + (profile ? ' (' + profile + ')' : '') + ' · ' + photos + ' photos' + (ed ? ', keep about ' + keep : '') + (free ? ' · first ' + free + ' free' : '') +
    (rt ? ' · ' + fixKeys.length + ' fix' + (fixKeys.length === 1 ? '' : 'es') + ', ' + money(rt.per) + ' an image' : '') + ' · ' + money(total) + ' estimated';
  var adm = String(getSettings_().adminNotifyEmail || '').trim();
  if (adm) sendEmail_(adm, 'Editing request: ' + offer.name + ', ' + photos + ' photos from ' + (user.name || user.email), 'Editing request',
    [esc_(user.name || user.email) + ' (' + esc_(user.email) + (phone ? ' · ' + esc_(phone) : '') + ') asks for editing.', '<b>' + esc_(what) + '</b>',
     (g ? 'Wedding: ' + esc_(g.title) + ' · ' : '') + (wantBy ? 'wanted by ' + esc_(wantBy) : 'no date given'),
     'Photos: <a href="' + esc_(folder) + '">' + esc_(folder) + '</a>', reference ? 'Style reference: ' + esc_(reference) : '', aiTool ? 'AI they used: ' + esc_(aiTool) : '', notes ? (kind === 'aihuman' ? 'Tone they want: ' : 'Notes: ') + esc_(notes) : '',
     'May PicGrades use these edits to improve its editing: <b>' + (consent ? 'yes' : 'no') + '</b>.'], 'enquiry', id);
  sendEmail_(user.email, 'We got your editing request', 'We got your editing request',
    ['Thank you' + (user.name ? ', ' + esc_(String(user.name).split(' ')[0]) : '') + '. You asked for: <b>' + esc_(what) + '</b>.',
     kind === 'cull' ? 'A person on our team picks the best photos of your catalog.' : kind === 'cullcc' ? 'We pick the best photos, then edit the ones we keep.' :
       kind === 'retouch' ? 'Each photo is retouched by hand: ' + esc_(RETOUCH_FIXES.filter(function (f) { return fixKeys.indexOf(f.key) > -1; }).map(function (f) { return f.name; }).join(', ')) + '.' :
     kind === 'human' ? 'Every photo will be edited by a person on our team — because the emotion in a photo is read and understood by people.' :
       kind === 'aihuman' ? 'AI does the first pass and a person on our team sets the tone you asked for.' :
       kind === 'afterai' ? 'A person on our team corrects and quality-checks your AI-edited photos to the look you want. We can also help you train your own profile in the AI you use.' : 'Edited with our AI using the “' + esc_(profile) + '” profile.',
     'We will confirm within a day. Ready about ' + (offer.hours < 72 ? offer.hours + ' hours' : days + ' days') + ' after you confirm. Your photos stay in your own Google Drive.'], 'enquiry-thanks', id);
  return { enqId: id, earliest: earliest, free: free, total: total };
}
/** PicGrades staff: mark an enquiry replied or closed. */
function enquiryStatus_(p, user) {
  if (!isStaff_(user)) return { ok: false, error: 'Only PicGrades can do this.' };
  var st = p.status === 'closed' ? 'closed' : p.status === 'new' ? 'new' : 'replied';
  ensureTab_('Enquiries', ENQ_COLUMNS);
  var e = readTable_('Enquiries').filter(function (x) { return x.enqId === p.enqId; })[0];
  if (!e) return { ok: false, error: 'Enquiry not found.' };
  updateRowByNumber_('Enquiries', e._row, { status: st, repliedAt: st === 'new' ? '' : fmt_(new Date()), repliedBy: st === 'new' ? '' : normEmail_(user.email) });
  return { enqId: e.enqId, status: st };
}
// ---------- Addresses and own domains (step 67) ----------
// Every wedding has its own address, the couple's names first: anika-rohan.picgrades.in (the wildcard *.picgrades.in points
// to the app on Vercel). After they pay, a couple can use their own domain (anikaandrohan.com) and a photographer one domain
// for all their weddings (studioname.com/anika-rohan). Either they already have one (we show the DNS records to add) or we
// buy it for them — always registered in the customer's name, so it is theirs forever. They pay what the domain costs us
// plus our yearly fee (Settings domainFee, ₹100) + GST on our fee. Our team adds the domain in Vercel and marks it live.
var DOMAIN_COLUMNS = ['at', 'domainId', 'host', 'mode', 'galleryId', 'companyName', 'email', 'name', 'phone', 'status', 'price', 'renewal', 'expires', 'liveAt', 'remindedAt', 'notes'];
var RESERVED_SLUGS = ['www', 'app', 'api', 'admin', 'mail', 'hub', 'studio', 'picgrades', 'g', 'c', 'p', 'ph', 'pg', 'help', 'support', 'blog'];
function galleryDomain_() { return String(getSettings_().galleryDomain || 'picgrades.in').trim().toLowerCase().replace(/^\.+|\/.*$/g, ''); }
function domainFee_() { var n = Number(getSettings_().domainFee); return n >= 0 && String(getSettings_().domainFee || '') !== '' ? n : 100; }
function slugBase_(title) {
  var t = String(title || '').toLowerCase().replace(/&|\+|\bweds\b|\band\b|\bwith\b|\bwedding\b|\bshaadi\b|\bthe\b/g, ' ');
  t = t.normalize ? t.normalize('NFKD').replace(/[̀-ͯ]/g, '') : t;
  t = t.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  return t.length >= 3 && RESERVED_SLUGS.indexOf(t) < 0 ? t : (t ? t + '-wedding' : 'wedding');
}
function slugTaken_(slug, exceptGid) {
  ensureTab_('Galleries', GALLERY_COLUMNS);
  return RESERVED_SLUGS.indexOf(slug) > -1 || readTable_('Galleries').some(function (g) { return String(g.slug) === slug && String(g.galleryId) !== String(exceptGid || ''); });
}
function newSlug_(title, exceptGid) {
  var base = slugBase_(title), slug = base, n = 2;
  while (slugTaken_(slug, exceptGid)) slug = base.slice(0, 36) + '-' + (n++);
  return slug;
}
/** A wedding's slug; older weddings get one the first time it is needed. */
function slugOf_(g) {
  if (g.slug) return String(g.slug);
  var slug = newSlug_(g.title, g.galleryId);
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', g._row, { slug: slug }); g.slug = slug;
  return slug;
}
/** Paid = not on the free trial or the free basic gallery (weddings made with an editing order are paid). */
/** Settings addressesLive = on once *.picgrades.in points to the app (until then the PicGrades links are shared). */
function addressesLive_() { return String(getSettings_().addressesLive || '').toLowerCase() === 'on'; }
function shareAddress_(g) {
  var d = domainRows_().filter(function (x) { return String(x.galleryId) === String(g.galleryId) && x.status === 'live'; })[0];
  return d ? 'https://' + cleanHost_(d.host) : g.slug && addressesLive_() ? 'https://' + g.slug + '.' + galleryDomain_() : '';
}
function isPaid_(g) { var pl = planOf_(g).plan; return pl !== 'trial' && pl !== 'basic'; }
function ownsGallery_(g, user) { return g && (isStaff_(user) || String(g.companyName).trim().toLowerCase() === String(user.companyName).trim().toLowerCase()); }
/** The couple (owner account) or PicGrades: change the wedding's address. */
function setAddress_(p, user) {
  var g = findGallery_(p.g || p.galleryId);
  if (!ownsGallery_(g, user)) return { ok: false, error: 'Wedding not found.' };
  var slug = String(p.slug || '').trim().toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 3 || slug.length > 40) return { ok: false, error: 'Use 3 to 40 small letters, numbers and dashes — for example anika-rohan.' };
  if (slugTaken_(slug, g.galleryId)) return { ok: false, error: slug + '.' + galleryDomain_() + ' is already taken. Try another, for example ' + slug + '-' + String(g.eventDate || '').slice(0, 4) + '.' };
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', g._row, { slug: slug });
  return { slug: slug, address: 'https://' + slug + '.' + galleryDomain_() };
}
function cleanHost_(h) { return String(h || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[\/:?#].*$/, '').replace(/^www\./, '').replace(/\.+$/, ''); }
function apexOf_(host) { var parts = host.split('.'), n = /\.(co|net|org|gov|ac|edu|firm|gen|ind)\.[a-z]{2}$/.test(host) ? 3 : 2; return parts.slice(-n).join('.'); }
/** The records a customer adds at their domain company so the domain opens their wedding app. */
function dnsRecords_(host) {
  host = cleanHost_(host); var s = getSettings_(), a = String(s.dnsA || '76.76.21.21'), cname = String(s.dnsCname || 'cname.vercel-dns.com');
  if (!host) return [];
  var apex = apexOf_(host);
  if (apex === host) return [{ type: 'A', name: '@', value: a }, { type: 'CNAME', name: 'www', value: cname }];
  return [{ type: 'CNAME', name: host.slice(0, host.length - apex.length - 1), value: cname }];
}
function domainRows_() { ensureTab_('Domains', DOMAIN_COLUMNS); return readTable_('Domains'); }
function domainOfGallery_(gid) {
  var d = domainRows_().filter(function (x) { return String(x.galleryId) === String(gid) && x.status !== 'closed'; }).pop();
  return d ? { host: d.host, status: d.status, mode: d.mode, price: d.price, renewal: d.renewal, expires: d.expires, records: dnsRecords_(d.host) } : null;
}
/** Public: which wedding (or photographer page) does this address open? */
function resolveHost_(p) {
  var host = cleanHost_(p.host), path = String(p.path || '').replace(/^\/+|\/+$/g, '').split('/')[0].toLowerCase(), gd = galleryDomain_();
  if (!host) return { ok: false, error: 'No address.' };
  ensureTab_('Galleries', GALLERY_COLUMNS);
  var bySlug = function (slug, company) { return galleries_().filter(function (g) { return String(g.slug) === slug && (!company || String(g.companyName).trim().toLowerCase() === String(company).trim().toLowerCase()); })[0]; };
  if (host === gd) return { home: true };
  var mySite = String(getSettings_().siteAddress || '').toLowerCase();   // step 116: a client's own copy — its address opens its wedding or studio
  if (mySite && host === mySite + '.' + gd) {
    ensureTab_('Studios', STUDIO_COLUMNS);
    var stu = readTable_('Studios').filter(function (x) { return x.status !== 'Off'; })[0];
    if (stu && String(getSettings_().siteKind) === 'photographer') return { studio: String(stu.slug) };
    var gs = galleries_().filter(function (g) { return String(g.status) !== 'Deleted'; });
    return gs.length ? { galleryId: gs[gs.length - 1].galleryId } : { ok: false, error: 'Your wedding is not made yet. Sign in and make it.' };
  }
  if (host.slice(-gd.length - 1) === '.' + gd) {
    var g = bySlug(host.slice(0, -gd.length - 1));
    return g ? { galleryId: g.galleryId } : { ok: false, error: 'This wedding address is not set up.' };
  }
  var d = domainRows_().filter(function (x) { return cleanHost_(x.host) === host && x.status === 'live'; })[0];
  if (!d) return { ok: false, error: 'This address is not set up yet.' };
  if (d.galleryId) return { galleryId: d.galleryId };
  if (path) { var w = bySlug(path, d.companyName); return w ? { galleryId: w.galleryId } : { ok: false, error: 'This wedding is not on this page.' }; }
  ensureTab_('Studios', STUDIO_COLUMNS);
  var st = readTable_('Studios').filter(function (x) { return String(x.companyName).trim().toLowerCase() === String(d.companyName).trim().toLowerCase() && x.status !== 'Off'; })[0];
  return st ? { studio: String(st.slug) } : { ok: false, error: 'This photographer page is not ready yet.' };
}
/** A couple (one wedding) or a photographer (all their weddings) asks for their own domain — only after they pay. */
function domainRequest_(p, user) {
  var host = cleanHost_(p.host), mode = p.mode === 'buy' ? 'buy' : 'own';
  if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(host) || host.length > 80) return { ok: false, error: 'Write the domain like anikaandrohan.com' };
  if (host.indexOf('picgrades') > -1 || host.slice(-galleryDomain_().length) === galleryDomain_()) return { ok: false, error: 'Write your own domain, not a PicGrades address.' };
  var g = null, company = '';
  if (p.studio) {
    if (!isPhotographer_(user)) return { ok: false, error: 'One domain for all weddings is for photographers.' };
    company = String(user.companyName || '');
    var c = findCompany_(company), mine = galleries_().filter(function (x) { return String(x.companyName).trim().toLowerCase() === company.trim().toLowerCase(); });
    if (!isStaff_(user) && !(c && c.packageType) && !mine.some(isPaid_)) return { ok: false, error: 'Your own domain comes with the paid plan. Please upgrade first.', upgrade: upgradeLink_() };
  } else {
    g = findGallery_(p.g || p.galleryId);
    if (!ownsGallery_(g, user)) return { ok: false, error: 'Wedding not found.' };
    if (!isStaff_(user) && !isPaid_(g)) return { ok: false, error: 'Your own domain comes with the paid plan. Please upgrade first.', upgrade: upgradeLink_() };
  }
  if (domainRows_().some(function (x) { return cleanHost_(x.host) === host && x.status !== 'closed'; })) return { ok: false, error: host + ' is already asked for. We will be in touch.' };
  if (!limitOk_('dom:' + normEmail_(user.email), 5, 86400)) return { ok: false, error: 'You have sent several requests today. We will reply soon.' };
  var phone = String(p.phone || '').replace(/[^\d+ ]/g, '').slice(0, 20), id = 'D' + randomId_(8), fee = domainFee_(), records = dnsRecords_(host);
  appendRow_('Domains', { at: fmt_(new Date()), domainId: id, host: host, mode: mode, galleryId: g ? g.galleryId : '', companyName: g ? g.companyName : company, email: normEmail_(user.email),
    name: user.name || '', phone: phone ? "'" + phone : '', status: 'requested', price: '', renewal: '', expires: '', liveAt: '', remindedAt: '', notes: String(p.notes || '').trim().slice(0, 500) });
  var what = host + (g ? ' for ' + g.title : ' for all weddings of ' + company), recs = records.map(function (r) { return r.type + ' · ' + r.name + ' → ' + r.value; });
  var adm = String(getSettings_().adminNotifyEmail || '').trim();
  if (adm) sendEmail_(adm, 'Domain request: ' + host + (mode === 'buy' ? ' (buy for them)' : ' (they have it)'), 'Domain request',
    [esc_(user.name || user.email) + ' (' + esc_(user.email) + (phone ? ' · ' + esc_(phone) : '') + ') asks for <b>' + esc_(what) + '</b>.',
     mode === 'buy' ? 'Buy it in the customer’s name, then tell them the price: the domain price + ₹' + fee + ' a year + GST on our fee.' : 'They already have it. Add it to the project in Vercel; they add these records:',
     mode === 'own' ? recs.map(esc_).join('<br>') : '', 'Then mark it live on the admin page.'], 'domain', id);
  sendEmail_(user.email, 'We got your domain request: ' + host, 'Your own domain',
    ['Thank you' + (user.name ? ', ' + esc_(String(user.name).split(' ')[0]) : '') + '. You asked for <b>' + esc_(what) + '</b>.',
     mode === 'buy' ? 'We check the price and reply within a day. The domain is registered in <b>your name</b>, so it is yours forever. You pay what the domain costs + ₹' + fee + ' a year for us to look after it (+ GST on our fee). We show the renewal price too.' :
       'At the company where you bought it, add these records:<br>' + recs.map(esc_).join('<br>') + '<br>It can take a few hours to start working. We tell you when it is live.',
     'Your PicGrades address keeps working too.'], 'domain-thanks', id);
  return { domainId: id, host: host, mode: mode, records: mode === 'own' ? records : [], fee: fee };
}
/** PicGrades staff: move a domain request along. Live sends the customer their new address. */
function domainStatus_(p, user) {
  if (!isStaff_(user)) return { ok: false, error: 'Only PicGrades can do this.' };
  var d = domainRows_().filter(function (x) { return x.domainId === p.domainId; })[0];
  if (!d) return { ok: false, error: 'Domain request not found.' };
  var st = ['requested', 'waiting', 'live', 'closed'].indexOf(p.status) > -1 ? p.status : d.status, patch = { status: st };
  ['price', 'renewal'].forEach(function (k) { if (p[k] !== undefined && p[k] !== '') { var n = Number(p[k]); if (!(n >= 0)) throw new Error(k + ' must be a number.'); patch[k] = n; } });
  if (p.expires !== undefined && p.expires !== '') { if (!/^\d{4}-\d{2}-\d{2}$/.test(p.expires)) throw new Error('Expiry date like 2027-11-17.'); patch.expires = p.expires; patch.remindedAt = ''; }
  if (st === 'live' && d.status !== 'live') {
    patch.liveAt = fmt_(new Date());
    sendEmail_(d.email, 'Your own address is live: ' + d.host, 'Your address is live',
      ['Your wedding app now opens at <a href="https://' + esc_(d.host) + '">https://' + esc_(d.host) + '</a>' + (d.galleryId ? '' : ' — each wedding at https://' + esc_(d.host) + '/couple-names') + '.',
       'Share it with your guests. Your PicGrades address keeps working too.'], 'domain-live', d.domainId);
  }
  updateRowByNumber_('Domains', d._row, patch);
  return { domainId: d.domainId, status: st };
}
/** Nightly: remind 30 days and 7 days before an own domain expires, so a wedding site never goes offline by mistake. */
function domainMails_(now) {
  var sent = 0, day = 86400000, adm = String(getSettings_().adminNotifyEmail || '').trim();
  domainRows_().forEach(function (d) {
    if (d.status !== 'live' || !/^\d{4}-\d{2}-\d{2}/.test(String(d.expires))) return;
    var left = Math.ceil((parseDate_(String(d.expires).slice(0, 10) + ' 00:00:00') - now) / day), step = left <= 7 ? '7' : left <= 30 ? '30' : '';
    if (!step || left < 0 || String(d.remindedAt) === step || (step === '30' && String(d.remindedAt) === '7')) return;
    var price = Number(d.renewal) > 0 ? ' Renewal: ₹' + Number(d.renewal).toLocaleString('en-IN') + ' + ₹' + domainFee_() + ' (+ GST on our fee).' : '';
    [d.email, adm].filter(String).forEach(function (to) {
      sendEmail_(to, d.host + ' expires in ' + left + ' days', 'Renew your domain', ['<b>' + esc_(d.host) + '</b> expires on ' + esc_(String(d.expires).slice(0, 10)) + '.' + esc_(price),
        'Reply to this email and we renew it for you, so your wedding app stays online.'], 'domain-renew', d.domainId);
    });
    updateRowByNumber_('Domains', d._row, { remindedAt: step }); sent++;
  });
  return sent;
}
/** PicGrades (admin): mark a wedding paid (unlocks everything and its own domain) or back to its trial. */
function setPlan_(p, user) {
  var g = findGallery_(p.g); if (!g) throw new Error('Gallery not found.');
  var plan = p.plan === 'paid' ? 'paid' : 'trial';
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', g._row, { plan: plan }); g.plan = plan;
  return { plan: planOf_(g).plan, paid: isPaid_(g) };
}
function myWeddings_(p, user) {
  ensureTab_('Galleries', GALLERY_COLUMNS);
  var key = String(user.companyName).trim().toLowerCase();
  return { weddings: galleries_().filter(function (g) { return /^W/.test(String(g.orderId)) && String(g.companyName).trim().toLowerCase() === key; })
    .sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }).map(weddingCard_) };
}
function weddingCard_(g) {
  var sp = picksOf_(g.storyPicks);   // step 159
  var ends = g.trialEnds ? parseDate_(g.trialEnds) : null, left = ends ? Math.max(0, Math.ceil((ends - new Date()) / 86400000)) : null;
  var site = String(getSettings_().siteUrl || 'https://picgrades-os.vercel.app').replace(/\/+$/, '');
  return { galleryId: g.galleryId, title: g.title, eventDate: g.eventDate, photoCount: Number(g.photoCount || 0), status: g.status === 'Draft' ? 'Draft' : 'Published',
    plan: planOf_(g).plan, trialEnds: g.trialEnds || '', daysLeft: left, basicEnds: planOf_(g).basicEnds || '', upgrade: upgradeLink_(), facesStatus: g.facesStatus || '', features: featuresOf_(g),
    setup: cleanSetup_(g.setup), layout: lookId_(g.layout), picks: (sp.wh || []).length,   // step 159: setup ticks on the dashboard card
    guestLink: site + '/g/' + g.galleryId, coupleLink: site + '/c/' + g.galleryId + '/' + coupleKey_(g), photographerLink: site + '/ph/' + g.galleryId,
    address: 'https://' + slugOf_(g) + '.' + galleryDomain_(), slug: slugOf_(g), addressLive: addressesLive_(), paid: isPaid_(g), domain: domainOfGallery_(g.galleryId), domainFee: domainFee_() };
}

function publicUser_(u) {
  return { email: normEmail_(u.email), name: u.name, companyName: u.companyName, role: u.role, profession: u.profession || '', city: u.city || '', country: u.country || '' };
}

function hash_(s) {
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty('SALT');
  if (!salt) { salt = Utilities.getUuid(); props.setProperty('SALT', salt); }
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + s);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

// =====================================================================
// 4. Client: dashboard (me) + place order
// =====================================================================

function me_(p, user) {
  var s = getSettings_();
  ensureColumns_('Payments', PAYMENT_EXTRA_COLUMNS);
  ensureOrderColumns_();
  var company = findCompany_(user.companyName);
  var numbers = company ? companyNumbers_(company) : { balance: 0 };
  var orders = companyOrders_(user.companyName).slice(0, 50).map(function (o) {
    var out = publicOrder_(o, s, user);
    out.paid = !!String(o.paidAt || '').trim();
    var deliveredAt = o.completedAt ? parseDate_(o.completedAt) : new Date(0);
    out.overdue = statusKey_(o.status) === 'completed' && !out.paid && numbers.balance < 0 && deliveredAt.getTime() > 0 && (new Date().getTime() - deliveredAt.getTime()) > 30 * 86400000;
    return out;
  });
  var key = String(user.companyName || '').trim().toLowerCase();
  var payments = readTable_('Payments').filter(function (x) { return String(x.companyName || '').trim().toLowerCase() === key; })
    .sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }).slice(0, 50).map(function (x) {
      var row = stripRow_(x); delete row.recordedBy; return row;
    });
  var out = { user: publicUser_(user), company: null, orders: orders, payments: payments, rules: publicRules_(s) };
  if (company) {
    out.company = publicCompany_(company, s);
    out.orderForm = orderForm_(company, s);
  }
  return out;
}

function placeOrder_(p, user) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var s = getSettings_();
    ensureOrderColumns_();
    var company = findCompany_(user.companyName);
    if (!company) return { ok: false, error: 'No company account found. Please contact PicGrades.' };
    var form = orderForm_(company, s);
    if (!form.canOrder) return { ok: false, error: form.blockedReason };

    var o = p.order || {};
    var calc = calcOrder_(company, o, s, companyOrders_(company.companyName));
    if (calc.error) return { ok: false, error: calc.error };

    var now = new Date();
    var orderId = nextOrderId_();
    var row = {
      orderId: orderId, placedAt: fmt_(now), deliveryDue: fmt_(calc.deliveryDue), hours: calc.hours,
      status: 'Under Review', companyName: company.companyName, email: normEmail_(user.email), fullName: user.name,
      mobile: String(o.mobile || user.phone || ''), catalogName: calc.catalogName, numberOfImages: calc.images,
      cullingImages: calc.cullingImages, editingOptions: calc.option, bwPercent: calc.bw,
      creditsRedeemed: calc.creditsUsed, quotaUsed: calc.quotaUsed, perImageRate: company.perImageRate,
      cullingRate: company.cullingRate, catalogLink: String(o.catalogLink || '').trim(),
      referenceLinks: String(o.referenceLinks || '').trim(), comments: String(o.comments || '').trim(),
      lrFilesLink: '', completedAt: '', source: 'vercel', wixId: '', creditsEarned: calc.creditsEarned, pausedHours: 0
    };
    appendRow_('Orders', row);

    var before = companyNumbers_(company);
    var patch = {
      usedQuota: Number(company.usedQuota || 0) + calc.quotaUsed,
      totalImagesCulled: Number(company.totalImagesCulled || 0) + calc.cullingImages,
      credits: Number(company.credits || 0) - calc.creditsUsed + calc.creditsEarned
    };
    updateRowByNumber_('Companies', company._row, patch);
    if (calc.creditsUsed) appendRow_('CreditLog', { date: fmt_(now), companyName: company.companyName, type: 'DEBITED', points: calc.creditsUsed, title: 'Redeemed on order: ' + calc.catalogName, method: 'AUTOMATIC', relatedWixOrderId: orderId });
    if (calc.creditsEarned) appendRow_('CreditLog', { date: fmt_(now), companyName: company.companyName, type: 'CREDITED', points: calc.creditsEarned, title: 'Bonus credits earned on order: ' + calc.catalogName, method: 'AUTOMATIC', relatedWixOrderId: orderId });

    var after = companyNumbers_(Object.assign({}, company, patch));
    orderEmails_(row, company, before, after, s);
    return { order: publicOrder_(row, s, user), company: publicCompany_(Object.assign({}, company, patch), s) };
  } finally {
    lock.releaseLock();
  }
}

function findCompany_(name) {
  var key = String(name || '').trim().toLowerCase();
  if (!key) return null;
  return readTable_('Companies').filter(function (c) { return String(c.companyName).trim().toLowerCase() === key; })[0] || null;
}

function companyOrders_(name) {
  var key = String(name || '').trim().toLowerCase();
  return readTable_('Orders')
    .filter(function (o) { return String(o.companyName).trim().toLowerCase() === key; })
    .sort(function (a, b) { return parseDate_(b.placedAt) - parseDate_(a.placedAt); });
}

function companyNumbers_(c) {
  var total = Number(c.totalQuota || 0), used = Number(c.usedQuota || 0);
  var balance = total - used;
  var over = Math.max(0, -balance);
  var editDue = over * Number(c.perImageRate || 0);
  var cullDue = Number(c.totalImagesCulled || 0) * Number(c.cullingRate || 0);
  return { total: total, used: used, balance: balance, over: over, editDue: round2_(editDue), cullDue: round2_(cullDue), totalDue: round2_(editDue + cullDue) };
}

function publicCompany_(c, s) {
  var n = companyNumbers_(c);
  return {
    companyName: c.companyName, packageType: c.packageType, currency: c.currency || 'INR',
    perImageRate: Number(c.perImageRate || 0), cullingRate: Number(c.cullingRate || 0),
    totalQuota: n.total, usedQuota: n.used, balance: n.balance, overQuota: n.over,
    totalImagesCulled: Number(c.totalImagesCulled || 0),
    editingDue: n.editDue, cullingDue: n.cullDue, totalDue: n.totalDue,
    creditsEnabled: isTrue_(c.creditsEnabled), credits: Number(c.credits || 0),
    lowBalance: n.total > 0 && n.balance >= 0 && n.balance <= Number(s.lowQuotaWarning || 250)
  };
}

function galleryStatusOf_(gid) {
  try { var g = findGallery_(gid); return g ? (g.status === 'Draft' ? 'Draft' : 'Published') : ''; } catch (e) { return ''; }
}
function publicOrder_(o, s, user) {
  var out = {
    orderId: o.orderId, placedAt: fmt_(parseDate_(o.placedAt)), deliveryDue: o.deliveryDue ? fmt_(parseDate_(o.deliveryDue)) : '',
    hours: Number(o.hours || 0), status: o.status, catalogName: o.catalogName,
    numberOfImages: Number(o.numberOfImages || 0), cullingImages: Number(o.cullingImages || 0),
    editingOptions: o.editingOptions, quotaUsed: Number(o.quotaUsed || 0), creditsRedeemed: Number(o.creditsRedeemed || 0),
    bwPercent: o.bwPercent, catalogLink: o.catalogLink || '', referenceLinks: o.referenceLinks || '', comments: o.comments || '',
    lrFilesLink: o.lrFilesLink || '', source: o.source, galleryId: o.galleryLink || '', holdReason: o.holdReason || '', heldBy: o.heldBy || '',
    companyName: o.companyName, fullName: o.fullName, email: o.email
  };
  if (out.galleryId) { out.galleryStatus = galleryStatusOf_(out.galleryId); try { out.galleryTitle = (findGallery_(out.galleryId) || {}).title || ''; } catch (e) {} }   // step 62b: Draft / Published on the order and admin pages
  if (s && user) {
    var f = orderFlags_(o, s, user);
    out.canEdit = f.canEdit; out.editUntil = f.editUntil ? fmt_(f.editUntil) : '';
    out.canHold = f.canHold; out.canResume = f.canResume;
  }
  return out;
}

function publicRules_(s) {
  return {
    speeds: [96, 72, 48, 24].map(function (h) { return { hours: h, multiplier: Number(s['speedMultiplier.' + h] || 1) }; }),
    cullingOnlyHours: Number(s.cullingOnlyHours || 72), cullingExtraDays: Number(s.cullingExtraDays || 3),
    lowQuotaWarning: Number(s.lowQuotaWarning || 250), sampleQuota: Number(s.sampleQuota || 150),
    creditBonusMinImages: Number(s.creditBonusMinImages || 1500), creditBonusPoints: Number(s.creditBonusPoints || 100)
  };
}

// =====================================================================
// 5. Order rules (same as the old Wix code)
// =====================================================================

/** Which editing options a company may order, and whether ordering is allowed at all. */
function orderForm_(c, s) {
  var pkg = String(c.packageType || '').trim();
  var bal = companyNumbers_(c).balance;
  if (!pkg) return { canOrder: false, blockedReason: 'No active package. Please contact PicGrades.', options: [] };
  if (pkg.toUpperCase().indexOf('EXPIRED') > -1) return { canOrder: false, blockedReason: 'Your package has expired. Please contact PicGrades.', options: [] };
  if (pkg === 'SAMPLE') {
    if (bal <= 0) return { canOrder: false, blockedReason: 'Your free sample images are used up. Contact PicGrades to choose a package.', options: [] };
    return { canOrder: true, options: [SAMPLE_OPTION], maxImages: bal };
  }
  if (pkg === 'CUSTOM') return { canOrder: true, options: ALL_OPTIONS.slice() };
  if (pkg.indexOf('-') > -1) {
    var p = readTable_('Packages').filter(function (x) { return x.planCode === pkg; })[0];
    var opts = p ? String(p.editingOptions || '').split(',').map(function (x) { return x.trim(); }).filter(String) : [];
    if (!opts.length) return { canOrder: false, blockedReason: 'Package details not found. Please contact PicGrades.', options: [] };
    if (bal <= 0) return { canOrder: false, blockedReason: 'Your image balance is used up. Please top up to keep ordering.', options: opts };
    return { canOrder: true, options: opts, maxImages: bal };
  }
  return { canOrder: false, blockedReason: 'Unknown package type. Please contact PicGrades.', options: [] };
}

/** Server-side order maths. Never trusts numbers sent by the browser. */
function calcOrder_(c, o, s, existingOrders, baseDate) {
  var form = orderForm_(c, s);
  var option = String(o.option || '').trim();
  if (form.options.indexOf(option) < 0) return { error: 'Choose an editing option.' };
  var catalogName = String(o.catalogName || '').trim();
  if (!catalogName) return { error: 'Add a catalog name.' };
  if (!String(o.catalogLink || '').trim()) return { error: 'Add the catalog link.' };
  if (!/^https:\/\/\S+$/i.test(String(o.catalogLink).trim())) return { error: 'The catalog link must be a web link starting with https://' };
  if (String(o.referenceLinks || '').split(/[\s,]+/).filter(String).some(function (l) { return !/^https:\/\/\S+$/i.test(l); })) return { error: 'Reference links must be web links starting with https://' };

  var images = Math.max(0, parseInt(o.images, 10) || 0);
  var cullOnly = option === 'Culling';
  var hasCull = option.indexOf('Culling') > -1;
  var cullingImages = hasCull ? Math.max(0, parseInt(o.cullingImages, 10) || 0) : 0;
  if (hasCull && cullingImages <= 0) return { error: 'Enter the number of images in the catalog.' };
  if (images <= 0) return { error: 'Enter the number of images.' };
  if (hasCull && images > cullingImages) return { error: 'Images to keep cannot be more than the catalog size.' };

  var hours = cullOnly ? Number(s.cullingOnlyHours || 72) : (parseInt(o.hours, 10) || 96);
  var mult = Number(s['speedMultiplier.' + hours]);
  if (!mult) return { error: 'Choose a delivery speed.' };

  var quota = cullOnly ? 0 : Math.ceil(images * mult);
  var creditsUsed = 0;
  if (o.useCredits && isTrue_(c.creditsEnabled) && !cullOnly) creditsUsed = Math.min(Number(c.credits || 0), images, quota);
  var quotaUsed = Math.max(0, quota - creditsUsed);
  if (form.maxImages !== undefined && quotaUsed > form.maxImages) {
    return { error: 'This order needs ' + quotaUsed + ' images of balance; you have ' + form.maxImages + ' left.' };
  }
  var creditsEarned = (String(c.packageType) === 'CUSTOM' && isTrue_(c.creditsEnabled) && images >= Number(s.creditBonusMinImages || 1500)) ? Number(s.creditBonusPoints || 100) : 0;

  // Busy shift: if the studio already has many open images, start after their latest open order + N days.
  var base = baseDate ? new Date(baseDate.getTime()) : new Date();
  var start = new Date(base.getTime());
  var open = existingOrders.filter(function (x) { return String(x.status).toLowerCase().indexOf('completed') < 0; });
  var openImages = open.reduce(function (t, x) { return t + Number(x.numberOfImages || 0); }, 0);
  if (open.length && openImages >= Number(s.busyShiftImages || 2000)) {
    var latest = open.reduce(function (m, x) { var d = parseDate_(x.placedAt); return d > m ? d : m; }, new Date(0));
    var shifted = new Date(latest.getTime() + Number(s.busyShiftDays || 2) * 86400000);
    if (shifted > base) base = shifted;
    else if (shifted < start) base = start;
  }
  var extraDays = option === 'Culling + Color Correction' ? Number(s.cullingExtraDays || 3) : 0;
  var deliveryDue = new Date(base.getTime() + hours * 3600000 + extraDays * 86400000);

  var bw = String(o.bwPercent == null ? '' : o.bwPercent).replace(/[^\d]/g, '');
  if (bw !== '' && Number(bw) > 100) return { error: 'Black & white must be between 0 and 100 %.' };
  return {
    option: option, catalogName: catalogName, images: images, cullingImages: cullingImages, hours: hours,
    quotaUsed: quotaUsed, creditsUsed: creditsUsed, creditsEarned: creditsEarned, deliveryDue: deliveryDue,
    bw: cullOnly ? '0' : bw
  };
}

/** step 157: bring Wix data into PicGrades OS during the move from picgrades.com (Wix) to the PicGrades OS order system.
 *  p.data = the file made by tools/wix_delta.py. Orders match by wixId, companies by wixId (else name), users by email:
 *  new rows are added, existing ones take Wix's status / delivery / LR link / quota. p.apply false = preview only. */
function wixImport_(p) {
  var d = p.data || {};
  if (d.kind !== 'picgrades-wix-import') return { ok: false, error: 'This is not a PicGrades Wix import file.' };
  var apply = p.apply === true, out = { companies: [], orders: [], users: [] };
  var lock = LockService.getScriptLock(); if (apply) lock.waitLock(30000);
  try {
    var num = function (v) { return Math.round((+v || 0) * 10000) / 10000; };
    var CF = ['packageType', 'currency', 'perImageRate', 'cullingRate', 'totalQuota', 'usedQuota', 'totalImagesCulled', 'creditsEnabled', 'credits'];
    var comps = readTable_('Companies');
    (d.companies || []).forEach(function (c) {
      var name = String(c.companyName || '').trim(); if (!name) return;
      var row = comps.filter(function (x) { return c.wixId && String(x.wixId) === String(c.wixId); })[0]
        || comps.filter(function (x) { return String(x.companyName).trim().toLowerCase() === name.toLowerCase(); })[0];
      if (!row) {
        out.companies.push({ name: name, change: 'new', quota: num(c.totalQuota) + ' / used ' + num(c.usedQuota) });
        if (apply) {
          var ids = readTable_('Companies').map(function (x) { return +(String(x.companyId || '').replace(/\D/g, '')) || 0; });
          appendRow_('Companies', { companyId: 'C' + String(Math.max.apply(null, ids.concat([0])) + 1).padStart(3, '0'), companyName: name, adminEmail: c.adminEmail || '',
            packageType: c.packageType, currency: c.currency || 'INR', perImageRate: c.perImageRate, cullingRate: c.cullingRate, totalQuota: c.totalQuota, usedQuota: c.usedQuota,
            totalImagesCulled: c.totalImagesCulled, creditsEnabled: !!c.creditsEnabled, credits: c.credits, status: 'Active', createdAt: c.createdAt || fmt_(new Date()), wixId: c.wixId || '' });
        }
        return;
      }
      var patch = {}, diff = [];
      CF.forEach(function (k) {
        var a = row[k], b = c[k];
        var same = (typeof b === 'boolean') ? (String(a).toUpperCase() === String(b).toUpperCase()) : (typeof b === 'number' ? num(a) === num(b) : String(a || '') === String(b || ''));
        if (!same) { patch[k] = b; diff.push(k + ' ' + (a === '' ? '–' : a) + ' → ' + b); }
      });
      if (c.wixId && !row.wixId) patch.wixId = c.wixId;
      if (diff.length) out.companies.push({ name: name, change: 'update', diff: diff });
      if (apply && Object.keys(patch).length) updateRowByNumber_('Companies', row._row, patch);
    });
    var OF = ['status', 'deliveryDue', 'lrFilesLink', 'completedAt', 'numberOfImages', 'cullingImages', 'quotaUsed'];
    var ords = readTable_('Orders');
    (d.orders || []).forEach(function (o) {
      if (!o.wixId) return;
      var row = ords.filter(function (x) { return String(x.wixId) === String(o.wixId); })[0];
      var label = o.companyName + ' · ' + o.catalogName;
      if (!row) {
        out.orders.push({ name: label, change: 'new', status: o.status });
        if (apply) { var rec = {}; Object.keys(o).forEach(function (k) { rec[k] = o[k]; }); rec.orderId = nextOrderId_(); rec.source = 'wix'; rec.pausedHours = 0; appendRow_('Orders', rec); }
        return;
      }
      var patch = {}, diff = [];
      OF.forEach(function (k) {
        var a = row[k], b = o[k]; if (b === '' || b == null) return;
        if (typeof b === 'number' ? num(a) !== num(b) : String(a || '') !== String(b)) { patch[k] = b; diff.push(k === 'lrFilesLink' ? 'LR link added' : k + ' ' + (a === '' ? '–' : a) + ' → ' + b); }
      });
      if (diff.length) out.orders.push({ name: label, id: row.orderId, change: 'update', diff: diff });
      if (apply && diff.length) updateRowByNumber_('Orders', row._row, patch);
    });
    (d.users || []).forEach(function (u) {
      if (!u.email || findUser_(u.email)) return;
      out.users.push({ name: u.name + ' <' + u.email + '>', change: 'new', company: u.companyName });
      if (apply) appendRow_('Users', u);
    });
  } finally { if (apply) lock.releaseLock(); }
  out.applied = apply; out.pulledAt = d.pulledAt || '';
  out.counts = { companies: out.companies.length, orders: out.orders.length, users: out.users.length };
  return out;
}

function nextOrderId_() {
  var max = 0;
  readTable_('Orders').forEach(function (o) {
    var m = /^PG(\d+)$/.exec(String(o.orderId));
    if (m) max = Math.max(max, Number(m[1]));
  });
  return 'PG' + ('00000' + (max + 1)).slice(-5);
}

// =====================================================================
// 5b. Order lifecycle: edit, cancel, hold, resume (client + staff)
// =====================================================================

var ORDER_EXTRA_COLUMNS = ['creditsEarned', 'holdReason', 'heldAt', 'heldBy', 'prevStatus', 'pausedHours', 'editedAt', 'cancelledAt', 'galleryLink', 'paidAt'];
var EDIT_WINDOW_DEFAULT = { 96: 24, 72: 16, 48: 8, 24: 4 };

function ensureOrderColumns_() { ensureColumns_('Orders', ORDER_EXTRA_COLUMNS); }

function isStaff_(user) { var r = String(user.role || '').toLowerCase(); return r === 'admin' || r === 'editor'; }
function statusKey_(st) {
  st = String(st || '').toLowerCase();
  if (st.indexOf('cancel') > -1) return 'cancelled';
  if (st.indexOf('completed') > -1) return 'completed';
  if (st.indexOf('hold') > -1) return 'hold';
  if (st.indexOf('editing') > -1) return 'editing';
  return 'review';
}

/** Hours after placing during which the client may edit or cancel (by delivery speed). */
function editWindowHours_(hours, s) {
  var v = Number(s['editWindow.' + hours]);
  return v > 0 ? v : (EDIT_WINDOW_DEFAULT[hours] || 24);
}

function orderFlags_(o, s, user) {
  var key = statusKey_(o.status);
  var own = normEmail_(o.email) === normEmail_(user.email) || String(o.companyName).trim().toLowerCase() === String(user.companyName).trim().toLowerCase();
  var until = new Date(parseDate_(o.placedAt).getTime() + editWindowHours_(Number(o.hours || 96), s) * 3600000);
  var canEdit = own && key === 'review' && !o.lrFilesLink && new Date() < until;
  var canHold = (own || isStaff_(user)) && (key === 'review' || key === 'editing');
  var canResume = key === 'hold' && (isStaff_(user) || (own && normEmail_(o.heldBy) === normEmail_(user.email)));
  return { canEdit: canEdit, editUntil: canEdit ? until : null, canHold: canHold, canResume: canResume };
}

/** Load an order the user may act on. Staff may load any order. */
/** step 65b: the owner of a gallery. Weddings made with an editing order use the order; weddings made by signing up yourself
 *  ('W…' ids, no editing order) belong to the account that made them. Billing and credits never see the 'W' weddings. */
function ownerOrder_(orderId, user, makeNew) {
  if (/^W[A-Za-z0-9]+$/.test(String(orderId || ''))) {
    if (makeNew) return { orderId: orderId, companyName: user.companyName, status: 'Gallery', _row: 0 };
    ensureTab_('Galleries', GALLERY_COLUMNS);
    var g = galleries_().filter(function (x) { return String(x.orderId) === String(orderId); })[0];
    if (!g || (!isStaff_(user) && String(g.companyName).trim().toLowerCase() !== String(user.companyName).trim().toLowerCase())) throw new Error('Wedding not found.');
    return { orderId: orderId, companyName: g.companyName, status: 'Gallery', _row: 0 };
  }
  return loadOrder_(orderId, user);
}
function loadOrder_(orderId, user) {
  var o = readTable_('Orders').filter(function (x) { return String(x.orderId) === String(orderId); })[0];
  if (!o) throw new Error('Order not found.');
  if (!isStaff_(user) && String(o.companyName).trim().toLowerCase() !== String(user.companyName).trim().toLowerCase()) throw new Error('Order not found.');
  return o;
}

function earnedFor_(o) { return Number(o.creditsEarned || 0); }

function editOrder_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    ensureOrderColumns_();
    var s = getSettings_();
    var o = loadOrder_(p.orderId, user);
    if (!orderFlags_(o, s, user).canEdit) return { ok: false, error: 'This order can no longer be edited.' };
    var company = findCompany_(o.companyName);
    // Give back the old order first, then check the new one against that balance.
    var base = Object.assign({}, company, {
      usedQuota: Number(company.usedQuota || 0) - Number(o.quotaUsed || 0),
      totalImagesCulled: Number(company.totalImagesCulled || 0) - Number(o.cullingImages || 0),
      credits: Number(company.credits || 0) + Number(o.creditsRedeemed || 0) - earnedFor_(o)
    });
    var others = companyOrders_(o.companyName).filter(function (x) { return x.orderId !== o.orderId; });
    var calc = calcOrder_(base, p.order || {}, s, others, parseDate_(o.placedAt));
    if (calc.error) return { ok: false, error: calc.error };
    var q = p.order || {};
    var patch = {
      catalogName: calc.catalogName, editingOptions: calc.option, numberOfImages: calc.images, cullingImages: calc.cullingImages,
      hours: calc.hours, deliveryDue: fmt_(calc.deliveryDue), bwPercent: calc.bw, creditsRedeemed: calc.creditsUsed,
      quotaUsed: calc.quotaUsed, creditsEarned: calc.creditsEarned, catalogLink: String(q.catalogLink || '').trim(),
      referenceLinks: String(q.referenceLinks || '').trim(), comments: String(q.comments || '').trim(), editedAt: fmt_(new Date())
    };
    updateRowByNumber_('Orders', o._row, patch);
    var cPatch = {
      usedQuota: base.usedQuota + calc.quotaUsed,
      totalImagesCulled: base.totalImagesCulled + calc.cullingImages,
      credits: base.credits - calc.creditsUsed + calc.creditsEarned
    };
    updateRowByNumber_('Companies', company._row, cPatch);
    logCreditChange_(o, Number(o.creditsRedeemed || 0), earnedFor_(o), calc.creditsUsed, calc.creditsEarned, 'edited');
    var updated = Object.assign({}, o, patch);
    var adm = String(s.adminNotifyEmail || '').trim();
    if (adm) sendEmail_(adm, 'Order edited by ' + o.companyName + ': ' + patch.catalogName, 'Order edited',
      ['Order ' + o.orderId + ' was changed by ' + esc_(user.email) + '.',
       'Images: ' + o.numberOfImages + ' → ' + patch.numberOfImages, 'Editing: ' + esc_(o.editingOptions) + ' → ' + esc_(patch.editingOptions),
       'Speed: ' + o.hours + 'h → ' + patch.hours + 'h', 'Quota used: ' + o.quotaUsed + ' → ' + patch.quotaUsed,
       'New delivery: ' + esc_(patch.deliveryDue)], 'order-edited', o.orderId);
    return { order: publicOrder_(updated, s, user), company: publicCompany_(Object.assign({}, company, cPatch), s) };
  } finally { lock.releaseLock(); }
}

function cancelOrder_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    ensureOrderColumns_();
    var s = getSettings_();
    var o = loadOrder_(p.orderId, user);
    if (!orderFlags_(o, s, user).canEdit) return { ok: false, error: 'This order can no longer be cancelled.' };
    var company = findCompany_(o.companyName);
    var cPatch = {
      usedQuota: Number(company.usedQuota || 0) - Number(o.quotaUsed || 0),
      totalImagesCulled: Number(company.totalImagesCulled || 0) - Number(o.cullingImages || 0),
      credits: Number(company.credits || 0) + Number(o.creditsRedeemed || 0) - earnedFor_(o)
    };
    updateRowByNumber_('Companies', company._row, cPatch);
    updateRowByNumber_('Orders', o._row, { status: 'Cancelled', cancelledAt: fmt_(new Date()), prevStatus: o.status });
    logCreditChange_(o, Number(o.creditsRedeemed || 0), earnedFor_(o), 0, 0, 'cancelled');
    var msg = ['Order <b>' + esc_(o.catalogName) + '</b> (' + o.orderId + ') was cancelled.', o.quotaUsed + ' images of quota were returned to the balance.'];
    sendEmail_(o.email, 'Order cancelled: ' + o.catalogName, 'Order cancelled', msg, 'order-cancelled', o.orderId);
    var adm = String(s.adminNotifyEmail || '').trim();
    if (adm) sendEmail_(adm, 'Order cancelled by ' + o.companyName + ': ' + o.catalogName, 'Order cancelled', msg, 'order-cancelled', o.orderId);
    return { cancelled: true, company: publicCompany_(Object.assign({}, company, cPatch), s) };
  } finally { lock.releaseLock(); }
}

/** Write CreditLog lines for the difference between old and new credit use. */
function logCreditChange_(o, oldUsed, oldEarned, newUsed, newEarned, why) {
  var now = fmt_(new Date());
  var back = oldUsed - newUsed;
  if (back > 0) appendRow_('CreditLog', { date: now, companyName: o.companyName, type: 'CREDITED', points: back, title: 'Credits returned (order ' + why + '): ' + o.catalogName, method: 'AUTOMATIC', relatedWixOrderId: o.orderId });
  if (back < 0) appendRow_('CreditLog', { date: now, companyName: o.companyName, type: 'DEBITED', points: -back, title: 'Credits redeemed (order ' + why + '): ' + o.catalogName, method: 'AUTOMATIC', relatedWixOrderId: o.orderId });
  var lost = oldEarned - newEarned;
  if (lost > 0) appendRow_('CreditLog', { date: now, companyName: o.companyName, type: 'DEBITED', points: lost, title: 'Bonus removed (order ' + why + '): ' + o.catalogName, method: 'AUTOMATIC', relatedWixOrderId: o.orderId });
  if (lost < 0) appendRow_('CreditLog', { date: now, companyName: o.companyName, type: 'CREDITED', points: -lost, title: 'Bonus credits earned (order ' + why + '): ' + o.catalogName, method: 'AUTOMATIC', relatedWixOrderId: o.orderId });
}

function holdOrder_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    ensureOrderColumns_();
    var s = getSettings_();
    var o = loadOrder_(p.orderId, user);
    if (!orderFlags_(o, s, user).canHold) return { ok: false, error: 'This order cannot be put on hold now.' };
    var reason = String(p.reason || '').trim();
    if (!reason) return { ok: false, error: 'Please add a reason for the hold.' };
    var patch = { status: 'On Hold', prevStatus: o.status, holdReason: reason, heldAt: fmt_(new Date()), heldBy: normEmail_(user.email) };
    updateRowByNumber_('Orders', o._row, patch);
    var who = isStaff_(user) ? 'PicGrades' : esc_(user.name || user.email);
    var lines = ['Order <b>' + esc_(o.catalogName) + '</b> is on hold.', 'Reason: ' + esc_(reason), 'Put on hold by: ' + who,
      'The delivery date moves forward by the time the order stays on hold.'];
    sendEmail_(o.email, 'Catalog order ' + o.catalogName + ' on HOLD', 'Order on hold', lines, 'order-hold', o.orderId);
    var adm = String(s.adminNotifyEmail || '').trim();
    if (adm && !isStaff_(user)) sendEmail_(adm, 'Client put order on hold: ' + o.catalogName, 'Order on hold · ' + esc_(o.companyName), lines, 'order-hold', o.orderId);
    return { order: publicOrder_(Object.assign({}, o, patch), s, user) };
  } finally { lock.releaseLock(); }
}

function resumeOrder_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    ensureOrderColumns_();
    var s = getSettings_();
    var o = loadOrder_(p.orderId, user);
    if (!orderFlags_(o, s, user).canResume) return { ok: false, error: 'Only PicGrades or the person who put it on hold can resume it.' };
    var now = new Date();
    var pausedMs = Math.max(0, now - parseDate_(o.heldAt));
    var due = o.deliveryDue ? new Date(parseDate_(o.deliveryDue).getTime() + pausedMs) : '';
    var back = o.prevStatus && statusKey_(o.prevStatus) !== 'hold' ? o.prevStatus : 'Under Review';
    var patch = { status: back, deliveryDue: due ? fmt_(due) : '', heldAt: '', pausedHours: round2_(Number(o.pausedHours || 0) + pausedMs / 3600000) };
    updateRowByNumber_('Orders', o._row, patch);
    var lines = ['Order <b>' + esc_(o.catalogName) + '</b> is back in progress (' + esc_(back) + ').', 'New expected delivery: ' + esc_(patch.deliveryDue)];
    sendEmail_(o.email, 'Catalog order update: ' + o.catalogName, 'Order resumed', lines, 'order-resume', o.orderId);
    var adm = String(s.adminNotifyEmail || '').trim();
    if (adm && !isStaff_(user)) sendEmail_(adm, 'Client resumed order: ' + o.catalogName, 'Order resumed · ' + esc_(o.companyName), lines, 'order-resume', o.orderId);
    return { order: publicOrder_(Object.assign({}, o, patch), s, user) };
  } finally { lock.releaseLock(); }
}

// =====================================================================
// 5c. Editor: queue, status, delivery
// =====================================================================

function queue_(p, user) {
  var s = getSettings_();
  var all = readTable_('Orders');
  var open = all.filter(function (o) { var k = statusKey_(o.status); return k === 'review' || k === 'editing' || k === 'hold'; })
    .sort(function (a, b) { return parseDate_(a.deliveryDue || a.placedAt) - parseDate_(b.deliveryDue || b.placedAt); });
  var done = all.filter(function (o) { return statusKey_(o.status) === 'completed'; })
    .sort(function (a, b) { return parseDate_(b.completedAt || b.placedAt) - parseDate_(a.completedAt || a.placedAt); }).slice(0, 20);
  // step 65b: weddings people made themselves (no editing order) — Find me faces are due within 24 hours
  ensureTab_('Galleries', GALLERY_COLUMNS);
  var self = galleries_().filter(function (g) { return /^W/.test(String(g.orderId)); })
    .sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }).slice(0, 30)
    .map(function (g) { var c = weddingCard_(g); c.companyName = g.companyName; c.createdAt = g.createdAt; c.createdBy = g.createdBy; c.folderUrl = g.folderUrl || '';
      c.facesDue = fmt_(new Date(parseDate_(g.createdAt).getTime() + 24 * 3600000)); return c; });
  ensureTab_('Enquiries', ENQ_COLUMNS);
  var enq = readTable_('Enquiries').sort(function (a, b) { return (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1) || String(b.at).localeCompare(String(a.at)); }).slice(0, 30)
    .map(function (e) { var o = {}; ENQ_COLUMNS.forEach(function (k) { o[k] = e[k]; }); o.phone = String(o.phone || '').replace(/^'/, ''); return o; });
  ensureTab_('Domains', DOMAIN_COLUMNS);
  var doms = readTable_('Domains').sort(function (a, b) { return (a.status === 'live' || a.status === 'closed' ? 1 : 0) - (b.status === 'live' || b.status === 'closed' ? 1 : 0) || String(b.at).localeCompare(String(a.at)); }).slice(0, 30)
    .map(function (d) { var o = {}; DOMAIN_COLUMNS.forEach(function (k) { o[k] = d[k]; }); o.records = dnsRecords_(d.host); return o; });
  return { open: open.map(function (o) { return publicOrder_(o, s, user); }), recentDone: done.map(function (o) { return publicOrder_(o, s, user); }), weddings: self, enquiries: enq, domains: doms };
}

var STATUS_SUBJECT = {
  review: 'Catalog under review: ', editing: 'Editing in progress: ', hold: 'Catalog order on HOLD: '
};

function setStatus_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    ensureOrderColumns_();
    var s = getSettings_();
    var o = loadOrder_(p.orderId, user);
    var to = String(p.status || '');
    if (['Under Review', 'Editing'].indexOf(to) < 0) return { ok: false, error: 'Use Hold or Complete for those steps.' };
    var k = statusKey_(o.status);
    if (k === 'completed' || k === 'cancelled') return { ok: false, error: 'This order is already ' + o.status + '.' };
    if (k === 'hold') return { ok: false, error: 'Resume the order first.' };
    updateRowByNumber_('Orders', o._row, { status: to });
    sendEmail_(o.email, STATUS_SUBJECT[statusKey_(to)] + o.catalogName, to === 'Editing' ? 'Editing in progress' : 'Under review',
      ['Your order <b>' + esc_(o.catalogName) + '</b> is now: <b>' + esc_(to) + '</b>.', 'Expected delivery: ' + esc_(o.deliveryDue || '—')], 'order-status', o.orderId);
    return { order: publicOrder_(Object.assign({}, o, { status: to }), s, user) };
  } finally { lock.releaseLock(); }
}

function completeOrder_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    ensureOrderColumns_();
    var s = getSettings_();
    var o = loadOrder_(p.orderId, user);
    var link = String(p.lrFilesLink || '').trim();
    if (!/^https?:\/\/\S+$/i.test(link)) return { ok: false, error: 'Paste a full link starting with https://' };
    var k = statusKey_(o.status);
    if (k === 'cancelled') return { ok: false, error: 'This order was cancelled.' };
    var patch = { status: 'Order Completed', lrFilesLink: link, completedAt: fmt_(new Date()), heldAt: '' };
    updateRowByNumber_('Orders', o._row, patch);
    var note = String(p.note || '').trim();
    sendEmail_(o.email, 'Catalog order for ' + o.catalogName + ' is complete!', 'Your order is ready',
      ['Dear ' + esc_(o.fullName || '') + ',', 'Your catalog <b>' + esc_(o.catalogName) + '</b> is complete.',
       '<a href="' + esc_(link) + '" style="display:inline-block;background:#E9B44C;color:#141413;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Download LR files</a>']
        .concat(note ? ['Note from the editor: ' + esc_(note)] : []), 'order-complete', o.orderId);
    return { order: publicOrder_(Object.assign({}, o, patch), s, user), resent: k === 'completed' };
  } finally { lock.releaseLock(); }
}

// =====================================================================
// 5d. Admin: overview, studios, payments
// =====================================================================

function adminOverview_(p, user) {
  var s = getSettings_();
  var companies = readTable_('Companies');
  var orders = readTable_('Orders').filter(function (o) { return statusKey_(o.status) !== 'cancelled'; });
  var byCo = {};
  orders.forEach(function (o) {
    var k = String(o.companyName).trim().toLowerCase();
    var x = byCo[k] || (byCo[k] = { orders: 0, open: 0, last: '' });
    x.orders++;
    var st = statusKey_(o.status); if (st !== 'completed') x.open++;
    if (String(o.placedAt) > x.last) x.last = String(o.placedAt);
  });
  var rows = companies.map(function (c) {
    var pc = publicCompany_(c, s), x = byCo[String(c.companyName).trim().toLowerCase()] || { orders: 0, open: 0, last: '' };
    pc.orders = x.orders; pc.openOrders = x.open; pc.lastOrder = x.last; pc.status = c.status || 'Active'; pc.adminEmail = c.adminEmail;
    return pc;
  }).sort(function (a, b) { return String(b.lastOrder).localeCompare(String(a.lastOrder)); });
  // Images received per month, last 12 months
  var months = [];
  var now = new Date();
  for (var i = 11; i >= 0; i--) {
    var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: Utilities.formatDate(d, tz_(), 'yyyy-MM'), label: Utilities.formatDate(d, tz_(), 'MMM yy'), images: 0, orders: 0 });
  }
  var idx = {}; months.forEach(function (m, n) { idx[m.key] = n; });
  orders.forEach(function (o) { var k = String(o.placedAt).slice(0, 7); if (idx[k] !== undefined) { months[idx[k]].images += Number(o.numberOfImages || 0); months[idx[k]].orders++; } });
  var due = { INR: 0, USD: 0 };
  rows.forEach(function (r) { due[r.currency === 'USD' ? 'USD' : 'INR'] += r.totalDue; });
  var openCount = orders.filter(function (o) { return statusKey_(o.status) !== 'completed'; }).length;
  var payments = readTable_('Payments').sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 15);
  return {
    totals: { studios: rows.length, openOrders: openCount, dueINR: round2_(due.INR), dueUSD: round2_(due.USD),
      imagesThisMonth: months[11].images, overQuotaStudios: rows.filter(function (r) { return r.balance < 0; }).length },
    months: months, companies: rows, payments: payments.map(stripRow_)
  };
}

function adminCompany_(p, user) {
  var s = getSettings_();
  var c = findCompany_(p.companyName);
  if (!c) return { ok: false, error: 'Studio not found.' };
  var key = String(c.companyName).trim().toLowerCase();
  var users = readTable_('Users').filter(function (u) { return String(u.companyName).trim().toLowerCase() === key; }).map(stripRow_);
  return {
    company: Object.assign(publicCompany_(c, s), { adminEmail: c.adminEmail, contactName: c.contactName, phone: c.phone, status: c.status || 'Active' }),
    orders: companyOrders_(c.companyName).slice(0, 100).map(function (o) { var out = publicOrder_(o, s, user); out.paid = !!String(o.paidAt || '').trim(); return out; }),   // step 167: admin's "For order" list hides paid orders
    payments: readTable_('Payments').filter(function (x) { return String(x.companyName).trim().toLowerCase() === key; }).reverse().map(stripRow_),
    credits: readTable_('CreditLog').filter(function (x) { return String(x.companyName).trim().toLowerCase() === key; }).reverse().slice(0, 50).map(stripRow_),
    users: users
  };
}

var PAYMENT_EXTRA_COLUMNS = ['orderId', 'invoiceNo', 'gstType', 'taxable', 'gstAmount', 'total', 'clientName', 'clientAddress', 'clientGstin', 'clientState', 'clientCountry', 'business'];
var BILL_BUSINESS_KEYS = ['bizName', 'bizAddress', 'bizState', 'bizGstin', 'bizEmail', 'bizPhone', 'bankName', 'bankAccountName', 'bankAccount', 'bankIfsc', 'bankUpi'];   // step 171: saved on each bill when it is made

function billingText_(value, max) {
  return String(value == null ? '' : value).replace(/<[^>]*>/g, '').replace(/[\x00-\x1F]/g, '').trim().slice(0, max || 250);
}

/** Indian financial year for an invoice date, e.g. 2026-27. */
function billingFinancialYear_(dateText) {
  var d = parseDate_(dateText);
  var y = d.getFullYear(), m = d.getMonth();
  var start = m >= 3 ? y : y - 1;
  return start + '-' + String(start + 1).slice(-2);
}

/** The next invoice number is shared by every studio in this sheet. */
function nextInvoiceNo_(payments, prefix, fy) {
  var highest = 0;
  payments.forEach(function (row) {
    var parts = String(row.invoiceNo || '').split('/');
    if (parts.length === 3 && parts[1] === fy && /^\d+$/.test(parts[2])) highest = Math.max(highest, Number(parts[2]));
  });
  return prefix + '/' + fy + '/' + String(highest + 1).padStart(3, '0');
}

function recordPayment_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    ensureColumns_('Payments', PAYMENT_EXTRA_COLUMNS);
    ensureOrderColumns_();
    var s = getSettings_();
    var c = findCompany_(p.companyName);
    if (!c) return { ok: false, error: 'Studio not found.' };
    var orderId = billingText_(p.orderId, 80), order = null;
    if (orderId) {
      order = readTable_('Orders').filter(function (o) { return String(o.orderId) === orderId; })[0];
      if (!order || String(order.companyName || '').trim().toLowerCase() !== String(c.companyName).trim().toLowerCase()) return { ok: false, error: 'Order not found for this studio.' };
      if (String(order.paidAt || '').trim()) return { ok: false, error: 'This order is already paid.' };
    }
    var amount = Number(p.amount);
    var rate = Number(p.rate || (order && order.perImageRate));
    if (!(amount > 0) || !isFinite(amount)) return { ok: false, error: 'Enter the amount received.' };
    if (!(rate > 0) || !isFinite(rate)) return { ok: false, error: 'Enter the rate per image.' };

    var method = billingText_(p.method || 'UPI', 40) || 'UPI';
    var images = orderId ? 0 : Math.floor(amount / rate + 1e-9);
    var date = /^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) ? p.date + ' 12:00:00' : fmt_(new Date());
    var invoice = isTrue_(p.invoice), gst = isTrue_(p.gst);
    var clientName = billingText_(p.clientName || c.companyName, 120);
    var clientAddress = billingText_(p.clientAddress || user.city || '', 300);
    var clientGstin = billingText_(p.clientGstin, 30);
    var clientState = billingText_(p.clientState || c.state || user.state || '', 80);
    var clientCountry = billingText_(p.clientCountry || user.country || '', 80);
    if (gst && clientCountry && clientCountry.toLowerCase() !== 'india') return { ok: false, error: 'No GST for clients outside India.' };
    if (gst && !String(s.bizGstin || '').trim()) return { ok: false, error: 'GST can\'t be added yet: your GSTIN is empty in Settings. Untick GST to give a plain invoice or receipt.' };   // step 171

    var taxable = amount, gstAmount = gst ? round2_(amount * 0.18) : 0, total = gst ? round2_(taxable + gstAmount) : amount;
    var gstType = '';
    if (gst) gstType = clientState.toLowerCase() === String(s.bizState || '').trim().toLowerCase() && clientState ? 'cgst-sgst' : 'igst';
    var invoiceNo = '';
    if (invoice) {
      var prefix = billingText_(s.invoicePrefix || 'ADCM', 24).replace(/[\/\\]/g, '') || 'ADCM';
      invoiceNo = nextInvoiceNo_(readTable_('Payments'), prefix, billingFinancialYear_(date));
    }
    var now = fmt_(new Date());
    var pay = {
      paymentId: 'PAY' + Utilities.formatDate(new Date(), tz_(), 'yyMMddHHmmss') + '-' + randomId_(4),
      date: date, companyName: c.companyName, amount: amount, currency: c.currency || 'INR',
      method: method, ratePerImage: rate, imagesAdded: images, note: billingText_(p.note, 500),
      recordedBy: normEmail_(user.email), orderId: orderId, invoiceNo: invoiceNo, gstType: gstType,
      taxable: taxable, gstAmount: gstAmount, total: total, clientName: clientName,
      clientAddress: clientAddress, clientGstin: clientGstin, clientState: clientState, clientCountry: clientCountry,
      business: JSON.stringify(BILL_BUSINESS_KEYS.reduce(function (o, k) { o[k] = String(s[k] || ''); return o; }, {}))   // step 171: this bill keeps today's business and bank details
    };
    appendRow_('Payments', pay);

    if (orderId) {
      updateRowByNumber_('Orders', order._row, { paidAt: now });
    } else {
      var patch = { totalQuota: Number(c.totalQuota || 0) + images };
      if (p.updateRate) patch.perImageRate = rate;
      updateRowByNumber_('Companies', c._row, patch);
      c = Object.assign({}, c, patch);
    }
    var after = publicCompany_(c, s);
    if (p.sendReceipt !== false && c.adminEmail) {
      var paidAmount = total;
      sendEmail_(c.adminEmail, 'Payment received: ' + money_(paidAmount, pay.currency), 'Payment received',
        ['Thank you. We received <b>' + money_(paidAmount, pay.currency) + '</b> (' + esc_(method) + ').',
         orderId ? 'Payment recorded for order <b>' + esc_(orderId) + '</b>.' : 'Added to your balance: <b>' + images + ' images</b> at ' + money_(rate, pay.currency) + ' per image.',
         'New balance: ' + after.balance + ' images.'], 'payment', pay.paymentId);
    }
    return { payment: pay, company: after };
  } finally { lock.releaseLock(); }
}

/** Return one invoice to its studio, or to an administrator. PAN is never exposed. */
function invoiceGet_(p, user) {
  ensureColumns_('Payments', PAYMENT_EXTRA_COLUMNS);
  var paymentId = billingText_(p.paymentId, 100);
  if (!paymentId) return { ok: false, error: 'Missing paymentId.' };
  var payment = readTable_('Payments').filter(function (x) { return String(x.paymentId) === paymentId; })[0];
  if (!payment) return { ok: false, error: 'Bill not found.' };
  var admin = String(user.role || '').toLowerCase() === 'admin';
  if (!admin && String(user.companyName || '').trim().toLowerCase() !== String(payment.companyName || '').trim().toLowerCase()) {
    return { ok: false, error: 'Not your bill.' };
  }
  var invoice = stripRow_(payment);
  delete invoice.recordedBy;
  var lines = [];
  if (payment.orderId) {
    var order = readTable_('Orders').filter(function (x) { return String(x.orderId) === String(payment.orderId); })[0];
    if (!order || String(order.companyName || '').trim().toLowerCase() !== String(payment.companyName || '').trim().toLowerCase()) return { ok: false, error: 'Order not found for this bill.' };
    var qty = Number(order.numberOfImages || 0), lineRate = Number(order.perImageRate || payment.ratePerImage || 0);
    lines.push({ text: billingText_(order.catalogName, 160) + ' — ' + qty + ' photos', qty: qty, rate: lineRate, amount: round2_(Number(payment.taxable || payment.amount || 0)) });   // the bill's line always equals the amount billed
  } else {
    var prepaidQty = Number(payment.imagesAdded || 0), prepaidRate = Number(payment.ratePerImage || 0);
    lines.push({ text: 'Prepaid photo balance — ' + prepaidQty + ' photos', qty: prepaidQty, rate: prepaidRate, amount: round2_(Number(payment.taxable || payment.amount || 0)) });
  }
  var settings = getSettings_(), business = {}, saved = null;
  try { saved = payment.business ? JSON.parse(String(payment.business)) : null; } catch (e) { saved = null; }
  BILL_BUSINESS_KEYS.forEach(function (key) { business[key] = saved ? String(saved[key] || '') : (settings[key] || ''); });   // step 171: details as they were when the bill was made (older bills: today's)
  delete invoice.business;
  var signatureId = String(settings.signatureFileId || '').trim();
  return {
    invoice: Object.assign({}, invoice, { lines: lines }),
    business: business,
    signatureUrl: signatureId ? 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(signatureId) + '=w600' : ''
  };
}
/** Manual correction of images (+ or −) with a note, logged in Payments as an Adjustment. */
function adjustQuota_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var s = getSettings_();
    var c = findCompany_(p.companyName);
    if (!c) return { ok: false, error: 'Studio not found.' };
    var images = parseInt(p.images, 10);
    if (!images) return { ok: false, error: 'Enter images to add (or a minus number to remove).' };
    var note = String(p.note || '').trim();
    if (!note) return { ok: false, error: 'Add a note so the change is clear later.' };
    appendRow_('Payments', { paymentId: 'ADJ' + Utilities.formatDate(new Date(), tz_(), 'yyMMddHHmmss') + '-' + randomId_(4), date: fmt_(new Date()), companyName: c.companyName,
      amount: 0, currency: c.currency || 'INR', method: 'Adjustment', ratePerImage: '', imagesAdded: images, note: note, recordedBy: normEmail_(user.email) });
    var patch = { totalQuota: Number(c.totalQuota || 0) + images };
    updateRowByNumber_('Companies', c._row, patch);
    return { company: publicCompany_(Object.assign({}, c, patch), s) };
  } finally { lock.releaseLock(); }
}

function addCredits_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var s = getSettings_();
    var c = findCompany_(p.companyName);
    if (!c) return { ok: false, error: 'Studio not found.' };
    var pts = parseInt(p.points, 10), title = String(p.title || '').trim();
    if (!pts) return { ok: false, error: 'Enter credit points (minus to remove).' };
    if (!title) return { ok: false, error: 'Add a title.' };
    appendRow_('CreditLog', { date: fmt_(new Date()), companyName: c.companyName, type: pts > 0 ? 'CREDITED' : 'DEBITED', points: Math.abs(pts), title: title, method: 'MANUAL', relatedWixOrderId: '' });
    var patch = { credits: Number(c.credits || 0) + pts };
    updateRowByNumber_('Companies', c._row, patch);
    return { company: publicCompany_(Object.assign({}, c, patch), s) };
  } finally { lock.releaseLock(); }
}

var COMPANY_EDITABLE = ['packageType', 'currency', 'perImageRate', 'cullingRate', 'creditsEnabled', 'status', 'adminEmail', 'contactName', 'phone'];

function updateCompany_(p, user) {
  var s = getSettings_();
  var c = findCompany_(p.companyName);
  if (!c) return { ok: false, error: 'Studio not found.' };
  var patch = {};
  Object.keys(p.patch || {}).forEach(function (k) { if (COMPANY_EDITABLE.indexOf(k) > -1) patch[k] = p.patch[k]; });
  ['perImageRate', 'cullingRate'].forEach(function (k) { if (k in patch) { patch[k] = Number(patch[k]); if (!(patch[k] >= 0)) throw new Error(k + ' must be a number.'); } });
  if ('creditsEnabled' in patch) patch.creditsEnabled = isTrue_(patch.creditsEnabled);
  if (!Object.keys(patch).length) return { ok: false, error: 'Nothing to change.' };
  updateRowByNumber_('Companies', c._row, patch);
  return { company: publicCompany_(Object.assign({}, c, patch), s) };
}

function stripRow_(r) { var o = Object.assign({}, r); delete o._row; return o; }
function money_(v, cur) { return (cur === 'USD' ? '$' : '₹') + round2_(Number(v || 0)); }

/** Add any missing header columns to a tab (keeps old sheets working). */
function ensureColumns_(name, cols) {
  if (TBL_MEMO[name + ':cols'] === cols.join()) return;   // already checked in this request (step 59)
  var sh = sheet_(name);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var missing = cols.filter(function (c) { return head.indexOf(c) < 0; });
  missing.forEach(function (c, i) { sh.getRange(1, head.length + i + 1).setValue(c); });
  if (missing.length) tableChanged_(name);
  TBL_MEMO[name + ':cols'] = cols.join();
}

// =====================================================================
// 5e. Galleries (Drive folder → Root Moment + event galleries)
// =====================================================================

var GALLERY_COLUMNS = ['galleryId', 'orderId', 'companyName', 'title', 'eventDate', 'folderId', 'folderUrl', 'manifestFileId',
  'photoCount', 'rootCount', 'status', 'createdAt', 'updatedAt', 'createdBy',
  'facesFileId', 'facesStatus', 'faceCount', 'facesPhotos', 'facesAt', 'sentAt', 'sentTo', 'publishedAt', 'publishedBy',
  'coupleKey', 'thanksNote', 'guestFolderId', 'portfolio',
  'features', 'allowed', 'theme', 'layout', 'pages', 'demo', 'photographer', 'credit', 'custom', 'storyPicks', 'guestPhotos', 'plan', 'trialEnds', 'trialMail', 'slug', 'hubVersions', 'timeGroups', 'logo', 'couplePhotos', 'films', 'advanced', 'bigPhotos', 'setup'];   // setup (step 159): the new-wedding walkthrough ticks, JSON   // bigPhotos (step 144): photos over 2048 px or 2 MB found when the folder was read   // logo (step 99d): the couple's own logo picture, a small data URL (PNG / WebP / JPEG, made at most 256 px on the phone)   // hubVersions (step 76): the couple's own version of each Hub layout they designed, JSON { layoutId: custom }   // slug (step 67): the wedding's own address, couple's names first — anika-rohan.picgrades.in   // trialMail (step 65d): 'warned' / 'ended' — the trial emails already sent   // plan / trialEnds (step 65b): a self-made wedding starts a 30-day trial   // guestPhotos (step 63b): 'findme' = guests see photos only after Find me · '' / 'open' = open gallery   // storyPicks: photos the couple / photographer chose for the story (JSON, step 56)   // custom: the wedding's own Hub from the Hub editor (JSON, step 44)
   // photographer: who photographed this wedding (JSON, step 42); credit: 'off' hides PicGrades' name
   // demo: 'yes' = a demo wedding where anyone can try the Control Panel (changes stay on their phone, step 39)
   // theme / layout: the wedding's look ('' = the original look); pages: style of each page, e.g. {"event":"collage"} (step 36) — all chosen in the app's Control Panel
   // features: the couple's / photographer's on-off per function (JSON); allowed: PicGrades' master switches by plan (JSON, empty = all allowed)   // portfolio: '' = shown on the photographer's page (default), 'off' = the couple turned it off
var NOTE_COLUMNS = ['at', 'galleryId', 'photoId', 'type', 'device', 'name', 'text', 'status'];
var EVENT_ORDER = ['haldi', 'mehendi', 'mehndi', 'sangeet', 'wedding', 'pheras', 'reception'];
var ROOT_FOLDER_RE = /^0*_?root[ _-]*moments?$/i;
var GUEST_FOLDER_NAME = '01_Guest_Moments';
var POSTS_FOLDER_NAME = '02_Posts_Albums';

function ensureTab_(name, cols) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(name)) ss.insertSheet(name).getRange(1, 1, 1, cols.length).setValues([cols]);
  else ensureColumns_(name, cols);
}

function folderIdFromUrl_(url) {
  var s = String(url || '').trim();
  var m = /\/folders\/([a-zA-Z0-9_-]{10,})/.exec(s) || /[?&]id=([a-zA-Z0-9_-]{10,})/.exec(s) || /^([a-zA-Z0-9_-]{20,})$/.exec(s);
  return m ? m[1] : null;
}

function cleanEventName_(name) {
  return String(name).replace(/^\d+[\s._-]*/, '').replace(/[_]+/g, ' ').trim() || String(name);
}

function eventRank_(name) {
  var i = EVENT_ORDER.indexOf(cleanEventName_(name).toLowerCase());
  return i < 0 ? 100 : i;
}

function isImage_(f) { return /^image\/(jpeg|png|webp|gif)$/i.test(f.getMimeType()); }

// Drive's imageMediaMetadata.time is the camera capture time. createdTime is requested for
// diagnostics only: an upload time is not a trustworthy substitute for when a photo was taken.
// Step 144: a photo is "big" when it is over 2048 px on its long side or over 2 MB: then the wedding's web copies are made by
// themselves (Prepare on server) and Publish warns while they are not ready. Smaller photos already load fast.
var BIG_PX = 2048, BIG_BYTES = 2 * 1024 * 1024;
function driveCaptureTimes_(folderId, big) {
  var out = {}, page = '', url, response, data;
  try {
    var headers = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
    do {
      url = 'https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent("'" + folderId + "' in parents and trashed=false") +
        '&fields=' + encodeURIComponent('nextPageToken,files(id,imageMediaMetadata/time,imageMediaMetadata/width,imageMediaMetadata/height,size,createdTime)') +
        '&pageSize=1000' + (page ? '&pageToken=' + encodeURIComponent(page) : '');
      response = UrlFetchApp.fetch(url, { method: 'get', headers: headers, muteHttpExceptions: true });
      if (!response || response.getResponseCode() < 200 || response.getResponseCode() >= 300) break;
      data = JSON.parse(response.getContentText() || '{}');
      out.__api = 1;   // step 144: sizes came with this list (no getSize() per photo)
      (data.files || []).forEach(function (f) {
        var md = f.imageMediaMetadata || {}; if (big && (Math.max(Number(md.width) || 0, Number(md.height) || 0) > BIG_PX || Number(f.size) > BIG_BYTES)) big[f.id] = 1;   // step 144
        var t = f.imageMediaMetadata && f.imageMediaMetadata.time;
        var m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/.exec(String(t || ''));
        if (m) out[f.id] = m[1] + '-' + m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5];
      });
      page = data.nextPageToken || '';
    } while (page);
  } catch (e) { /* capture-time metadata is optional; never fail a wedding scan */ }
  return out;
}

function listImages_(folder, withTimes, big) {   // withTimes (step 80): read each photo's capture time (one Drive call per folder) — used by T1 groups and T2 'at this time'
  var out = [], it = folder.getFiles(), times = withTimes ? driveCaptureTimes_(folder.getId(), big) : {};   // big (step 144): ids of photos over 2048 px / 2 MB
  while (it.hasNext()) {
    var f = it.next();
    if (isImage_(f) && !f.isTrashed()) {
      var photo = { id: f.getId(), name: f.getName() };
      if (times[photo.id]) photo.t = times[photo.id];
      if (big && withTimes && !times.__api && !big[photo.id]) { try { if (f.getSize() > BIG_BYTES) big[photo.id] = 1; } catch (e) {} }   // the list call failed: ask each photo
      out.push(photo);
    }
  }
  return out.sort(function (a, b) { return a.name.localeCompare(b.name, 'en', { numeric: true }); });
}

function photoTimeParts_(value) {
  var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(String(value || ''));
  if (!m) return null;
  var y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5];
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  return { date: m[1] + '-' + m[2] + '-' + m[3], hour: h, minute: mi,
    stamp: Date.UTC(y, mo - 1, d, h, mi) / 60000, weekday: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() };
}
function timeGroupDefaultName_(parts) {
  var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var part = parts.hour < 5 ? 'night' : parts.hour < 12 ? 'morning' : parts.hour < 17 ? 'afternoon' : parts.hour < 21 ? 'evening' : 'night';
  return days[parts.weekday] + ' ' + part;
}
/** Make chronological groups from loose photos only. A date change or >3 h gap starts a group;
 * groups under five photos are folded into their nearest neighbour. */
function makeTimeGroups_(photos, savedNames) {
  var timed = (photos || []).map(function (p) { var x = photoTimeParts_(p.t); return x ? { photo: p, parts: x } : null; }).filter(Boolean);
  timed.sort(function (a, b) { return a.parts.stamp - b.parts.stamp || String(a.photo.name).localeCompare(String(b.photo.name)); });
  var groups = [];
  timed.forEach(function (x) {
    var g = groups.length ? groups[groups.length - 1] : null;
    if (!g || g.date !== x.parts.date || x.parts.stamp - g.lastStamp > 180) {
      g = { date: x.parts.date, first: x.parts, firstStamp: x.parts.stamp, lastStamp: x.parts.stamp, photos: [] };
      groups.push(g);
    }
    g.photos.push(x.photo); g.lastStamp = x.parts.stamp;
  });
  // Merge the smallest short group first. Neighbour distance is measured between capture times.
  while (groups.length > 1) {
    var ix = -1, size = 5;
    groups.forEach(function (g, i) { if (g.photos.length < size) { size = g.photos.length; ix = i; } });
    if (ix < 0) break;
    var left = ix > 0 ? groups[ix - 1] : null, right = ix < groups.length - 1 ? groups[ix + 1] : null;
    var ld = left ? groups[ix].firstStamp - left.lastStamp : Infinity;
    var rd = right ? right.firstStamp - groups[ix].lastStamp : Infinity;
    var target = !left ? ix + 1 : !right ? ix - 1 : (ld <= rd ? ix - 1 : ix + 1);
    var keep = groups[target], take = groups[ix];
    keep.photos = keep.photos.concat(take.photos).sort(function (a, b) { return photoTimeParts_(a.t).stamp - photoTimeParts_(b.t).stamp; });
    keep.first = photoTimeParts_(keep.photos[0].t); keep.firstStamp = photoTimeParts_(keep.photos[0].t).stamp;
    keep.lastStamp = photoTimeParts_(keep.photos[keep.photos.length - 1].t).stamp;
    keep.date = keep.first.date;
    groups.splice(ix, 1);
  }
  return groups.map(function (g) {
    var first = photoTimeParts_(g.photos[0].t), last = photoTimeParts_(g.photos[g.photos.length - 1].t);
    var key = 'g' + first.date + '-' + String(first.hour).padStart(2, '0');
    var fallback = timeGroupDefaultName_(first), saved = savedNames && savedNames[key];
    return { key: key, name: String(saved || fallback).slice(0, 40), defaultName: fallback,
      start: g.photos[0].t, end: g.photos[g.photos.length - 1].t, count: g.photos.length, photos: g.photos };
  });
}

/** Read a wedding folder: subfolders = events, 00_Root_Moment = Root Moment. */
function scanWeddingFolder_(folderId, savedNames) {
  var folder;
  try { folder = DriveApp.getFolderById(folderId); } catch (err) {
    throw new Error('Cannot open this Drive folder. Share it as "Anyone with the link – Viewer" and try again.');
  }
  var access = String(folder.getSharingAccess());
  if (access !== 'ANYONE_WITH_LINK' && access !== 'ANYONE') {
    throw new Error('The folder is not shared publicly yet. In Drive: Share → General access → "Anyone with the link" → Viewer.');
  }
  var events = [], root = [], portfolio = [], subs = folder.getFolders(), big = {};
  while (subs.hasNext()) {
    var sf = subs.next();
    if (sf.isTrashed() || sf.getName() === GUEST_FOLDER_NAME || sf.getName() === POSTS_FOLDER_NAME) continue; // guest uploads are shown only after approval
    var photos = listImages_(sf, !PORTFOLIO_FOLDER_RE.test(sf.getName().replace(/\s+/g, '_')), big);   // step 81: every event photo carries its time (not the portfolio)
    if (ROOT_FOLDER_RE.test(sf.getName().replace(/\s+/g, '_'))) { root = photos; continue; }
    if (PORTFOLIO_FOLDER_RE.test(sf.getName().replace(/\s+/g, '_'))) { portfolio = photos; continue; }   // the photographer's picks for their portfolio
    if (photos.length) events.push({ name: cleanEventName_(sf.getName()), folder: sf.getName(), photos: photos });
  }
  // step 80: loose photos are grouped by photo time only when the photographer made no event folders;
  // otherwise the loose photos stay one 'Highlights' event, exactly as before
  var noFolders = !events.length, loose = listImages_(folder, true, big), timeGroups = noFolders ? makeTimeGroups_(loose, savedNames || {}) : [];
  var timed = {};
  timeGroups.forEach(function (g) {
    g.photos.forEach(function (ph) { timed[ph.id] = true; });
    events.push({ name: g.name, folder: '', timeGroupKey: g.key, sortTime: g.start, photos: g.photos });
  });
  var untimed = loose.filter(function (ph) { return !timed[ph.id]; });
  if (untimed.length) events.push({ name: 'Highlights', folder: '', photos: untimed });
  var rank = function (e) { return e.folder ? eventRank_(e.folder) : e.timeGroupKey ? 900 : 1000; };
  events.sort(function (a, b) {
    var ra = rank(a), rb = rank(b);
    return ra - rb || (a.timeGroupKey && b.timeGroupKey ? String(a.sortTime).localeCompare(String(b.sortTime)) : String(a.folder || '').localeCompare(String(b.folder || ''), 'en', { numeric: true }));
  });
  var count = events.reduce(function (t, e) { return t + e.photos.length; }, 0) + root.length;
  if (!count) throw new Error('No photos found. Put JPG/PNG photos in event folders (Haldi, Wedding…) inside the shared folder.');
  return { folderName: folder.getName(), events: events, timeGroups: timeGroups, root: root, portfolio: portfolio, photoCount: count, bigCount: Object.keys(big).length };
}

function manifestFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('MANIFEST_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('PicGrades OS · gallery data (do not edit)');
  props.setProperty('MANIFEST_FOLDER', f.getId());
  return f;
}

/** Random id from Google's secure random source (Math.random is not safe for keys). */
function randomId_(n) {
  var abc = 'abcdefghijkmnopqrstuvwxyz23456789', s = '';
  while (s.length < n) {
    var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid());
    for (var i = 0; i < bytes.length && s.length < n; i++) { var b = bytes[i] & 0xff; if (b < 231) s += abc.charAt(b % 33); }  // 231 = 7×33, keeps every letter equally likely
  }
  return s;
}

/** Create or refresh the gallery for an order. Staff: any order. Client: own studio's orders. */
function setGallery_(p, user) { return makeGallery_(p, user, {}); }
/** opts (step 65b, never from the browser): made = a new 'W' wedding, limit = most photos allowed, extra = more columns for a new row. */
function makeGallery_(p, user, opts) {
  // Reading the wedding folder can take a minute for 2,000 photos, so it happens before the lock:
  // other studios and guests are not kept waiting meanwhile. Only the Sheet writes are locked.
  {
    ensureOrderColumns_(); ensureTab_('Galleries', GALLERY_COLUMNS);
    var o = ownerOrder_(p.orderId, user, !!opts.made);
    if (statusKey_(o.status) === 'cancelled') return { ok: false, error: 'This order was cancelled.' };
    var existing = galleries_().filter(function (g) { return String(g.orderId) === String(o.orderId); })[0];
    var folderId = folderIdFromUrl_(p.folderUrl) || (existing && existing.folderId);
    if (!folderId) return { ok: false, error: 'Paste the Google Drive folder link (it contains /folders/).' };
    var scan = scanWeddingFolder_(folderId, existing ? jsonObj_(existing.timeGroups) : {});
    var lim = opts.limit || (existing && existing.plan === 'trial' && !isStaff_(user) ? TRIAL_PHOTOS : 0);   // trial weddings stay within 500 photos, also when refreshed
    if (lim && scan.photoCount > lim) return { ok: false, tooMany: true, photoCount: scan.photoCount,
      error: 'The free trial is for weddings up to ' + lim + ' photos. This folder has ' + scan.photoCount + '. Please share a folder with your best ' + lim + ' photos, or contact PicGrades for more.' };
    var title = String(p.title || (existing && existing.title) || scan.folderName.replace(/[_]+/g, ' ')).trim().slice(0, 80);
    var eventDate = /^\d{4}-\d{2}-\d{2}$/.test(String(p.eventDate || '')) ? p.eventDate : (existing ? existing.eventDate : '');
    var manifest = {
      v: 1, title: title, eventDate: eventDate, studio: o.companyName, folderName: scan.folderName,
      root: scan.root, events: scan.events, timeGroups: (scan.timeGroups || []).map(function (g) { return { key: g.key, name: g.name, defaultName: g.defaultName, start: g.start, end: g.end, count: g.count, photos: g.photos.slice(0, 4) }; }), portfolio: scan.portfolio || [], updatedAt: fmt_(new Date())
    };
    var json = JSON.stringify(manifest);
  }
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    existing = galleries_().filter(function (g) { return String(g.orderId) === String(o.orderId); })[0];   // read again inside the lock
    var fileId;
    if (existing && existing.manifestFileId) {
      try { DriveApp.getFileById(existing.manifestFileId).setContent(json); fileId = existing.manifestFileId; } catch (e) { fileId = null; }
    }
    if (!fileId) fileId = manifestFolder_().createFile('gallery-' + o.orderId + '.json', json, 'application/json').getId();
    var row = {
      orderId: o.orderId, companyName: o.companyName, title: title, eventDate: eventDate, folderId: folderId,
      folderUrl: 'https://drive.google.com/drive/folders/' + folderId, manifestFileId: fileId,
      photoCount: scan.photoCount, rootCount: scan.root.length, bigPhotos: scan.bigCount || 0, status: existing ? (existing.status || 'Published') : 'Draft', updatedAt: fmt_(new Date())   // step 62b: new = Draft
    };
    var gid;
    if (existing) { gid = existing.galleryId; updateRowByNumber_('Galleries', existing._row, row); }
    else {
      gid = randomId_(12);
      appendRow_('Galleries', Object.assign({ galleryId: gid, createdAt: fmt_(new Date()), createdBy: normEmail_(user.email), guestPhotos: 'findme', slug: newSlug_(row.title || p.title) }, opts.extra || {}, row));   // step 63b: new weddings: photos only after Find me
    }
    if (existing && existing.facesFileId) {
      var known = readFacesFile_(existing).pass, ids = allPhotoIds_(manifest);
      var missing = ids.filter(function (id) { return !known[id]; }).length;
      if (missing) updateRowByNumber_('Galleries', existing._row, { facesStatus: 'Needs update' });
    }
    cacheRemoveBig_('gal:' + gid); dropSummary_(gid);
    if (scan.bigCount) { try { prepAutoStart_(gid); } catch (e) {} }   // step 144: big photos → the web copies start being made by themselves
    if (o._row) updateRowByNumber_('Orders', o._row, { galleryLink: gid });
    return { galleryId: gid, status: row.status, photoCount: scan.photoCount, rootCount: scan.root.length,
      events: scan.events.map(function (e) { return { name: e.name, count: e.photos.length }; }) };
  } finally { lock.releaseLock(); }
}

/** step 156: every wedding that is not deleted (a deleted wedding is gone for guests, couples, studios and admin). */
function galleries_() { return readTable_('Galleries').filter(function (g) { return String(g.status) !== 'Deleted'; }); }

/** step 156: read the wedding folder again — new, changed or moved photos, or a lost photo list — from admin or the
 *  Control Panel (PicGrades and the wedding's own studio or client account). A new folder link may be given. */
function refreshGallery_(p, user) {
  var x = staffGallery_(p.g, user), g = x.g;
  return makeGallery_({ orderId: g.orderId, folderUrl: String(p.folderUrl || '').trim() || g.folderUrl, title: g.title, eventDate: g.eventDate }, user, {});
}

/** step 156: delete a wedding. Only the PicGrades copy goes: its photo list and face data in PicGrades' own Drive
 *  folder. The wedding's Drive folder and the photos in it are never touched. The name must be typed to confirm. */
function deleteGallery_(p, user) {
  var x = staffGallery_(p.g, user), g = x.g;
  if (String(p.confirm || '').trim().toLowerCase() !== String(g.title || '').trim().toLowerCase()) return { ok: false, error: 'Type the wedding name exactly to delete it.' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    [g.manifestFileId, g.facesFileId].forEach(function (id) { if (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} } });
    updateRowByNumber_('Galleries', g._row, { status: 'Deleted', slug: '', updatedAt: fmt_(new Date()) });
    if (!/^W/.test(String(g.orderId))) {
      var o = readTable_('Orders').filter(function (r) { return String(r.orderId) === String(g.orderId); })[0];
      if (o && String(o.galleryLink) === String(g.galleryId)) updateRowByNumber_('Orders', o._row, { galleryLink: '' });
    }
  } finally { lock.releaseLock(); }
  try { cacheRemoveBig_('gal:' + g.galleryId); } catch (e) {}
  return { ok: true, deleted: g.galleryId };
}

function findGallery_(gid) {
  ensureTab_('Galleries', GALLERY_COLUMNS);
  return galleries_().filter(function (g) { return String(g.galleryId) === String(gid || ''); })[0] || null;
}

function loadManifest_(g, raw) {
  var cache = CacheService.getScriptCache(), key = 'gal:' + g.galleryId;
  var hit = cacheGetBig_(key), json = hit;
  if (!hit) { json = DriveApp.getFileById(g.manifestFileId).getBlob().getDataAsString(); cachePutBig_(key, json, 21600); }
  var m = JSON.parse(json);
  return raw ? m : joinTimeEvents_(m, jsonObj_(g.timeGroups));
}

// Step 117: photo-time groups with the same name become one event (two "Wedding" groups → one Wedding), and
// "All in one" (saved under _all) puts every photo-time group into one event with that name — for a small wedding.
// The manifest keeps one event per group, so joining can always be undone by renaming.
function joinTimeEvents_(m, saved) {
  var all = String((saved && saved._all) || '').trim(), out = [], byName = {};
  (m.events || []).forEach(function (e) {
    if (!e.timeGroupKey) { out.push(e); return; }
    var nm = all || e.name, k = String(nm).toLowerCase();
    if (byName[k]) { byName[k].photos = byName[k].photos.concat(e.photos || []); byName[k].timeGroupKeys.push(e.timeGroupKey); return; }
    var c = Object.assign({}, e, { name: nm, photos: (e.photos || []).slice(), timeGroupKeys: [e.timeGroupKey] });
    byName[k] = c; out.push(c);
  });
  m.events = out;
  return m;
}

/** Public: everything the gallery page needs. */
function getGallery_(p) {
  var g = findGallery_(p.g);
  if (g && g.status === 'Draft' && !privileged_(g, p)) return { ok: false, draft: true, title: g.title, error: 'This wedding is being prepared. Please come back soon.' };
  if (!openTo_(g, p)) return { ok: false, error: 'This gallery is not available.' };
  var m = loadManifest_(g), sum = gallerySummary_(g);
  m.title = g.title || m.title || '';
  m.eventDate = g.eventDate || m.eventDate || '';
  m.status = g.status === 'Draft' ? 'Draft' : 'Published';   // step 62b
  m.galleryId = g.galleryId;
  if (!privileged_(g, p)) m.timeGroups = []; // step 80: group thumbnails and keys are Control Panel data, never guest data
  else { m.timeAll = jsonObj_(g.timeGroups)._all || '';   // step 117: the All in one name (Control Panel only)
    if (p.token && privileged_(g, p) === 'staff') m.folderUrl = g.folderUrl || '';   // step 156: Control Panel › Wedding folder (studio / PicGrades)
  }
  m.likes = sum.likes; m.notes = sum.noteCount; m.recentNotes = sum.recent; m.guestPosts = sum.posts;
  m.mine = {};   // each phone remembers its own hearts (no per-phone scan on the server)
  m.faceSearch = g.facesStatus === 'Ready' || g.facesStatus === 'Needs update';
  m.isCouple = !!(p.coupleKey && g.coupleKey && String(p.coupleKey) === String(g.coupleKey));
  m.features = featuresOf_(g);
  m.theme = lookId_(g.theme); m.layout = lookId_(g.layout); m.pages = pagesOf_(g.pages); m.demo = isDemo_(g);
  m.custom = customOf_(g.custom);
  m.logoUrl = logoUrlOf_(g.pages, g.logo);
  m.films = filmsOf_(g.films);   // step 111
  m.advanced = String(g.advanced) === 'on';   // step 112
  var cpx = jsonObj_(g.couplePhotos); m.couplePhotos = { bride: (cpx.bride || []).slice(0, 60), groom: (cpx.groom || []).slice(0, 60), both: (cpx.both || []).slice(0, 40) };   // step 146: more, for the Hub's shuffle   // step 110   // step 99d: the couple's own logo (only when they chose 'Our logo')
  if (/^cv-/.test(m.layout)) { var cvx = canvasFor_(g, m.layout); if (cvx) m.canvas = { id: cvx.id, name: cvx.name, doc: cvx.doc, base: cvx.base }; else m.layout = ''; }   // step 77: a free-canvas layout from a collection
  m.story = picksOf_(g.storyPicks);
  m.photographer = photographerOf_(g.photographer); if (m.photographer.name) m.studio = m.photographer.name; m.credit = String(g.credit || '').toLowerCase() !== 'off';
  // Demo period: 'open' = reels and Find me for everyone without name/phone. Set Settings › guestGate = on to require them.
  m.guestGate = String(getSettings_().guestGate || 'open').toLowerCase() === 'on' ? 'on' : 'open';
  m.guestPhotos = guestPhotosOf_(g);
  if (gatedFor_(g, p)) gateManifest_(g, m, p);
  else if (!privileged_(g, p)) { var gi = null; try { gi = inviteOf_(g, guestFor_(g, p)); } catch (e) {} if (gi) m.invite = { name: gi.name, download: gi.download === 'on' ? 'on' : 'off' }; }   // step 89
  if (g.plan && privileged_(g, p)) { m.plan = planOf_(g); m.plan.upgrade = upgradeLink_(); }
  if (g.hubVersions && privileged_(g, p)) m.versions = versionsOf_(g.hubVersions);   // step 76: the couple's saved version of each layout   // step 65d: only the couple / photographer see the plan
  m.address = shareAddress_(g);   // step 67: the link guests share — their own domain, or anika-rohan.picgrades.in once that is switched on
  // Step 124: send only web-copy ids for photos this viewer may already see.
  var visibleWebMap = {}, allWebMap = webMapLoad_(g), visiblePrepPhotos = prepCollectPhotos_(m);
  visiblePrepPhotos.forEach(function (ph) { if (allWebMap[ph.id]) visibleWebMap[ph.id] = allWebMap[ph.id]; });
  m.webMap = visibleWebMap;
  if (privileged_(g, p)) { var allPrep = prepCollectPhotos_(loadManifest_(g, true)); m.prep = { big: Number(g.bigPhotos || 0), total: allPrep.length, done: allPrep.filter(function (ph) { return allWebMap[ph.id]; }).length, running: !!((prepLoadServerStates_()[g.galleryId] || {}).running) }; }   // step 144: Publish warns while big photos are not ready
  return { gallery: m };
}

// ---------- No photos without Find me (step 63b) ----------
// A wedding set to 'findme': a guest's phone receives only the photos it may see. Before Find me: the Wedding Highlights and the
// photos the couple chose for the Hub's look (cover, bride, groom). After Find me: also each event's highlights and their own photos,
// and every photo of an event the couple opened for them (a 'more' request). Root Moment (the couple's posts) stays open.
function guestPhotosOf_(g) { return String(g && g.guestPhotos || '') === 'findme' ? 'findme' : 'open'; }
function gatedFor_(g, p) {
  p = p || REQ_P || {};
  if (guestPhotosOf_(g) !== 'findme' || isDemo_(g) || privileged_(g, p)) return false;
  var guest = null; try { guest = guestFor_(g, p); } catch (e) {}
  return !inviteOf_(g, guest);   // step 89: a guest on an invite link that is on sees every photo
}
function photoMap_(m) { var o = {}; (m.root || []).forEach(function (x) { o[x.id] = x; }); (m.events || []).forEach(function (e) { (e.photos || []).forEach(function (x) { if (!o[x.id]) o[x.id] = x; }); }); return o; }
/** What this guest may see: { found, ids (set), events (event name → true for events opened in full) }. */
function guestSees_(g, m, p) {
  var st = picksOf_(g.storyPicks), ids = {}, add = function (l) { (l || []).forEach(function (id) { if (id) ids[id] = true; }); };
  add(st.wh); add(st.cover); add([st.bride, st.groom, st.welcome]); add(st.rm); add(hubPhotos_(g));   // st.rm (step 145): the chosen moments are open, like Root Moment   // step 76: the photos chosen for the Hub's template
  var guest = null, row = null, full = {};
  try { guest = guestFor_(g, p); row = foundRow_(g, guest.guestId); } catch (e) {}
  if (row) {
    add(String(row.sure || '').split(',').filter(String));
    Object.keys(st.hl || {}).forEach(function (k) { add(st.hl[k]); });
    ensureTab_('DownloadRequests', DLREQ_COLUMNS);
    readTable_('DownloadRequests').forEach(function (x) { if (x.galleryId === g.galleryId && x.kind === 'more' && x.status === 'approved' && String(x.guestId || '') === guest.guestId) full[x.event] = true; });
    (m.events || []).forEach(function (e) { if (full[e.name]) add((e.photos || []).map(function (x) { return x.id; })); });
  }
  return { found: !!row, sure: row ? String(row.sure || '').split(',').filter(String) : [], ids: ids, full: full, story: st };
}
function gateManifest_(g, m, p) {
  var map = photoMap_(m), see = guestSees_(g, m, p), st = see.story;
  var pick = function (l) { return (l || []).map(function (id) { return map[id]; }).filter(Boolean); };
  var whSet = {}; (st.wh || []).forEach(function (id) { whSet[id] = true; });
  m.highlights = pick(st.wh);
  m.events = (m.events || []).map(function (e) {
    var o = {}; Object.keys(e).forEach(function (k) { if (k !== 'photos') o[k] = e[k]; });
    var own = (e.photos || []).filter(function (x) { return whSet[x.id]; });   // this event's Wedding Highlights: public, used as its cover
    o.photos = see.full[e.name] ? e.photos : see.found ? pick((st.hl || {})[e.name]) : [];
    o.teaser = (o.photos.length ? o.photos : own).slice(0, 3);
    o.locked = !see.full[e.name]; o.full = !!see.full[e.name];
    return o;
  });
  m.root = (m.root || []).filter(function (x) { return see.ids[x.id]; });
  m.pool = pick(Object.keys(see.ids));   // every photo this phone may open (Find me results, cover photos…)
  m.found = see.found; m.gated = true;
  var keep = function (o) { var out = {}; Object.keys(o || {}).forEach(function (id) { if (see.ids[id]) out[id] = o[id]; }); return out; };
  m.likes = keep(m.likes); m.notes = keep(m.notes);
  if (m.couplePhotos) { var only = function (l) { return (l || []).filter(function (id) { return see.ids[id]; }); }; m.couplePhotos = { bride: only(m.couplePhotos.bride), groom: only(m.couplePhotos.groom), both: only(m.couplePhotos.both) }; }   // step 146: before Find me, only photos this phone may see
  m.recentNotes = (m.recentNotes || []).filter(function (n) { return see.ids[n.photoId]; });
  return m;
}
// ---------- Found with Find me (step 65a) ----------
// The couple sees every guest Find me found: their face from a wedding photo (never their selfie), name, mobile, side,
// whether they attended, how many photos and when. Only the couple — and PicGrades staff, for support. Not the photographer.
function foundList_(p) {
  var g = findGallery_(p.g); if (!g) return { ok: false, error: 'This gallery is not available.' };
  var who = privileged_(g, p), staff = false;
  if (who !== 'couple' && p.token) { var u = authUser_(p.token); staff = !!(u && isStaff_(u)); }
  if (who !== 'couple' && !staff) return { ok: false, error: 'Only the couple can see this list.' };
  ensureTab_('FindMe', FIND_COLUMNS); ensureTab_('Guests', GUEST_COLUMNS);
  var guests = {}; readTable_('Guests').forEach(function (x) { if (x.galleryId === g.galleryId) guests[x.guestId] = x; });
  var f = readFacesFile_(g), last = {}, tries = {};
  readTable_('FindMe').forEach(function (x) {   // the latest found / close row per mobile number (step 183: misses too, for Reset)
    if (x.galleryId !== g.galleryId || SEARCH_STATUSES.indexOf(x.status) < 0) return;
    var k = digits_(x.phone), was = last[k];
    tries[k] = (tries[k] || 0) + 1;
    if (!was || x.status === 'ok' || x.status === 'close' || (was.status !== 'ok' && was.status !== 'close')) last[k] = x;   // a found result wins over a later miss
  });
  var list = Object.keys(last).map(function (k) {
    var x = last[k], gu = guests[x.guestId] || {}, sure = String(x.sure || '').split(',').filter(String);
    return { name: x.name, phone: String(x.phone || '').replace(/^'/, ''), side: gu.side || '', attended: gu.attended || '',
      status: x.status === 'ok' || x.status === 'close' ? x.status : 'none', count: sure.length, at: x.at, photos: sure, face: faceOf_(f, x.face, sure),
      guestId: x.guestId, tries: tries[k], left: Math.max(0, GUEST_SEARCH_MAX - tries[k]) };
  });
  list.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  return { guests: list };
}
/** The guest's face in a wedding photo: the saved 'photoId:n', or — for finds from before step 65a — the face that appears
 *  in all of their photos (the one closest to faces in their other photos). */
function faceOf_(f, ref, sure) {
  var ph = f.photos || {}, pick = function (pid, k) { var e = ph[pid]; if (!e || !e.f || !e.f[k]) return null; return { pid: pid, box: e.f[k][0], w: e.w, h: e.h }; };
  if (ref) { var r = String(ref).split(':'); var out = pick(r[0], +r[1]); if (out) return out; }
  var ids = sure.filter(function (id) { return ph[id] && (ph[id].f || []).length; }).slice(0, 6); if (!ids.length) return null;
  var first = ph[ids[0]].f, best = 0, bestScore = Infinity;
  if (first.length > 1 && ids.length > 1) first.forEach(function (fc, k) {
    var a = faceBytes_(fc[1]); if (!a) return; var score = 0;
    ids.slice(1).forEach(function (id) { var m = Infinity; ph[id].f.forEach(function (o) { var b = faceBytes_(o[1]); if (b) m = Math.min(m, faceDist_(a, b)); }); score += m; });
    if (score < bestScore) { bestScore = score; best = k; }
  });
  return pick(ids[0], best);
}

/** Couple link or staff login: guests see photos only after Find me ('findme') or the gallery is open to everyone ('open'). */
function guestPhotos_(p) {
  var g = findGallery_(p.g); if (!g) return { ok: false, error: 'This gallery is not available.' };
  if (!privileged_(g, p)) return { ok: false, error: 'Only the couple or the photographer can change this.' };
  var mode = p.mode === 'open' ? 'open' : 'findme';
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', g._row, { guestPhotos: mode });
  return { guestPhotos: mode };
}

/** Likes, notes and approved posts of one gallery, worked out once and kept for a minute.
 *  On the wedding day hundreds of guests open the gallery together: they share this instead of each reading the Sheet. */
function gallerySummary_(g) {
  var key = 'sum:' + g.galleryId, hit = cacheGetBig_(key);
  if (hit) return JSON.parse(hit);
  ensureTab_('MomentNotes', NOTE_COLUMNS); ensureTab_('GuestPosts', POST_COLUMNS);
  var taps = {}, likes = {}, noteCount = {}, notes = {}, recent = [];
  readTable_('MomentNotes').forEach(function (n) {
    if (String(n.galleryId) !== g.galleryId) return;
    if (n.type === 'likeTotal') { likes[n.photoId] = (likes[n.photoId] || 0) + Number(n.text || 0); return; }   // hearts packed by the nightly clean-up
    if (n.type === 'like' || n.type === 'unlike') { var k = n.photoId + '|' + n.device; (taps[k] = taps[k] || []).push(n.status === 'hidden' ? 'unlike' : n.type); return; }
    if (n.type === 'note' && n.status !== 'hidden') {
      noteCount[n.photoId] = (noteCount[n.photoId] || 0) + 1;
      var x = { photoId: n.photoId, name: n.name, text: n.text, at: n.at };
      (notes[n.photoId] = notes[n.photoId] || []).push(x); recent.push(x);
    }
  });
  Object.keys(taps).forEach(function (k) { var id = k.split('|')[0]; likes[id] = Math.max(0, (likes[id] || 0) + tapsNet_(taps[k])); });
  recent.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  var posts = readTable_('GuestPosts').filter(function (x) { return x.galleryId === g.galleryId && x.status === 'approved'; })
    .map(function (x) { return { postId: x.postId, fileId: x.fileId, type: x.type, name: x.name, caption: x.caption, at: x.at }; })
    .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  var sum = { stamp: randomId_(6), likes: likes, noteCount: noteCount, notes: notes, recent: recent.slice(0, 30), posts: posts };
  cachePutBig_(key, JSON.stringify(sum), 60);
  return sum;
}
function dropSummary_(gid) { cacheRemoveBig_('sum:' + gid); }

function likePhoto_(p) {
  var g = findGallery_(p.g);
  if (!openTo_(g, p)) return { ok: false, error: 'This gallery is not available.' };
  var device = String(p.device || '').slice(0, 40), photo = String(p.photoId || '');
  if (device.length < 8 || !photo) return { ok: false, error: 'Missing details.' };
  var want = p.liked === undefined ? true : !!p.liked;   // the phone says heart on or off
  if (!limitOk_('lk:' + g.galleryId, 6000, 3600) || !limitOk_('lkd:' + device, 400, 3600)) return { ok: false, error: 'Too many hearts for now. Please try again later.' };
  var sum = gallerySummary_(g);
  ensureTab_('MomentNotes', NOTE_COLUMNS);
  // no lock and no Sheet scan: one new row; the summary counts each phone's last tap
  appendRow_('MomentNotes', { at: fmt_(new Date()), galleryId: g.galleryId, photoId: photo, type: want ? 'like' : 'unlike', device: device, status: 'ok' });
  // hearts since the summary was made are counted on the side, so the number the guest sees stays right
  var c = CacheService.getScriptCache(), dk = 'ld:' + g.galleryId + ':' + sum.stamp + ':' + photo, delta = Number(c.get(dk) || 0) + (want ? 1 : -1);
  c.put(dk, String(delta), 120);
  var count = Math.max(0, (sum.likes[photo] || 0) + delta);
  return { liked: want, likes: count };
}

function getNotes_(p) {
  var g = findGallery_(p.g);
  if (!openTo_(g, p)) return { ok: false, error: 'This gallery is not available.' };
  var list = (gallerySummary_(g).notes[String(p.photoId || '')] || []).map(function (n) { return { at: n.at, name: n.name, text: n.text }; });
  return { notes: list };
}

function addNote_(p) {
  var g = findGallery_(p.g);
  if (!openTo_(g, p)) return { ok: false, error: 'This gallery is not available.' };
  var name = String(p.name || '').trim().slice(0, 40), text = String(p.text || '').trim().slice(0, 280);
  var device = String(p.device || '').slice(0, 40), photo = String(p.photoId || '');
  if (!name) return { ok: false, error: 'Add your name.' };
  if (!text) return { ok: false, error: 'Write a note first.' };
  if (device.length < 8 || !photo) return { ok: false, error: 'Missing details.' };
  if (!limitOk_('nt:' + device, 20, 3600) || !limitOk_('ntg:' + g.galleryId, 500, 3600)) return { ok: false, error: 'Too many notes in a short time. Please try again later.' };
  ensureTab_('MomentNotes', NOTE_COLUMNS);
  appendRow_('MomentNotes', { at: fmt_(new Date()), galleryId: g.galleryId, photoId: photo, type: 'note', device: device, name: name, text: text, status: 'ok' });
  dropSummary_(g.galleryId);
  return { note: { at: fmt_(new Date()), name: name, text: text } };
}

// =====================================================================
// 6b. Face reading (runs in the admin's browser; results stored here) + send to client
// =====================================================================
// Faces file (JSON in the gallery data folder):
//   { v:1, scale:250, pass:{photoId:1|2}, photos:{photoId:{w,h,f:[[x,y,w,h], 'base64 int8 x128'], ...]}} }
// Boxes are 0..1000 of the photo size. Descriptor values are multiplied by `scale` and stored as int8.

var FACE_DUE_HOURS = 5;

function emptyFaces_() { return { v: 1, scale: 250, pass: {}, photos: {} }; }

function readFacesFile_(g) {
  if (!g.facesFileId) return emptyFaces_();
  try { var f = JSON.parse(DriveApp.getFileById(g.facesFileId).getBlob().getDataAsString()); f.pass = f.pass || {}; f.photos = f.photos || {}; return f; }
  catch (e) { return emptyFaces_(); }
}

function allPhotoIds_(m) {
  var seen = {}, out = [];
  var add = function (p) { if (!seen[p.id]) { seen[p.id] = true; out.push(p.id); } };
  (m.root || []).forEach(add);
  (m.events || []).forEach(function (e) { e.photos.forEach(add); });
  return out;
}

function staffGallery_(gid, user) {
  var g = findGallery_(gid);
  if (!g) throw new Error('Gallery not found.');
  var o = ownerOrder_(g.orderId, user); // clients only reach their own studio's galleries (step 65b: also their own 'W' weddings)
  return { g: g, o: o };
}

/** Logged in: what the face-reading page needs (photo list, progress, faces so far, due time). */
function facesStatus_(p, user) {
  var x = staffGallery_(p.g, user), g = x.g, o = x.o, m = loadManifest_(g), f = readFacesFile_(g);
  var photos = [], seen = {};
  (m.root || []).forEach(function (ph) { if (!seen[ph.id]) { seen[ph.id] = 1; photos.push({ id: ph.id, set: 'Root Moment' }); } });
  (m.events || []).forEach(function (e) { e.photos.forEach(function (ph) { if (!seen[ph.id]) { seen[ph.id] = 1; photos.push({ id: ph.id, set: e.name }); } }); });
  var self = /^W/.test(String(g.orderId)), done = parseDate_(self ? g.createdAt : o.completedAt);   // step 65c: sign-up weddings: due 24 h after they were made
  var due = done.getTime() > 0 ? fmt_(new Date(done.getTime() + (self ? 24 : FACE_DUE_HOURS) * 3600000)) : '';
  return {
    gallery: { galleryId: g.galleryId, title: g.title, studio: g.companyName, catalogName: o.catalogName,
      status: g.facesStatus || '', faceCount: Number(g.faceCount || 0), sentAt: g.sentAt || '', sentTo: g.sentTo || '',
      dueAt: due, clientEmail: o.email || '', coupleKey: coupleKey_(g), features: featuresOf_(g), demo: isDemo_(g), published: g.status !== 'Draft',
      selfMade: self, staff: isStaff_(user), plan: g.plan || '' },   // step 65c: the couple / photographer who made it reads faces on their own phone (simple page)
    photos: photos, faces: f
  };
}

function validFaceEntry_(v) {
  if (!v || typeof v !== 'object' || !(v.w > 0) || !(v.h > 0) || !Array.isArray(v.f) || v.f.length > 80) return false;
  return v.f.every(function (fc) {
    var boxOk = Array.isArray(fc) && Array.isArray(fc[0]) && fc[0].length === 4 &&
      fc[0].every(function (n) { return typeof n === 'number' && n >= -50 && n <= 1050; });
    var codeOk = typeof fc[1] === 'string' && /^[A-Za-z0-9+/=]{170,176}$/.test(fc[1]);
    var qOk = fc.length === 2 || (typeof fc[2] === 'number' && fc[2] >= 0 && fc[2] <= 100);
    return boxOk && codeOk && qOk;
  });
}

/** Logged in: store the faces read for a batch of photos. done=true marks the gallery Ready. */
function saveFaces_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    ensureTab_('Galleries', GALLERY_COLUMNS);
    var x = staffGallery_(p.g, user), g = x.g, m = loadManifest_(g);
    var ids = {}; allPhotoIds_(m).forEach(function (id) { ids[id] = true; });
    var pass = Number(p.pass) === 2 ? 2 : 1, batch = p.photos || {}, keys = Object.keys(batch);
    if (keys.length > 60) return { ok: false, error: 'Too many photos in one batch.' };
    var f = readFacesFile_(g);
    if (p.reset) {
      // step 181: keep the old face boxes so names can move to the new faces even if the page reloads mid Read again
      if (!f.prevBoxes) { f.prevBoxes = {}; Object.keys(f.photos || {}).forEach(function (pid) { f.prevBoxes[pid] = { f: (f.photos[pid].f || []).map(function (fc) { return [fc[0]]; }) }; }); }
      f.pass = {};
      f.photos = {};
    }
    for (var i = 0; i < keys.length; i++) {
      var id = keys[i];
      if (!ids[id]) return { ok: false, error: 'Photo is not part of this gallery: ' + id };
      if (!validFaceEntry_(batch[id])) return { ok: false, error: 'Face data looks wrong for photo ' + id };
      var cleanFaces = batch[id].f.map(function (fc) {
        return typeof fc[2] === 'number' ? [fc[0], fc[1], Math.round(fc[2])] : [fc[0], fc[1]];
      });
      f.photos[id] = { w: Math.round(batch[id].w), h: Math.round(batch[id].h), f: cleanFaces };
      f.pass[id] = Math.max(pass, Number(f.pass[id] || 0));
    }
    var fileId = writeFacesFile_(g, f);
    var faceCount = Object.keys(f.photos).reduce(function (t, k) { return t + f.photos[k].f.length; }, 0);
    var read = Object.keys(f.pass).filter(function (k) { return ids[k]; }).length;
    var total = Object.keys(ids).length;
    var status = p.done && read >= total ? 'Ready' : 'Reading';
    var patch = { facesFileId: fileId, faceCount: faceCount, facesPhotos: read, facesStatus: status, updatedAt: fmt_(new Date()) };
    if (status === 'Ready') {
      patch.facesAt = fmt_(new Date());
      try {
        var sp = picksOf_(g.storyPicks);
        if (sp.bride || sp.groom) patch.couplePhotos = JSON.stringify(couplePhotosOf_(f, sp));
      } catch (e) {}
    }
    updateRowByNumber_('Galleries', g._row, patch);
    return { status: status, faceCount: faceCount, photosRead: read, photosTotal: total };
  } finally { lock.releaseLock(); }
}

function writeFacesFile_(g, f) {
  var json = JSON.stringify(f), fileId = g.facesFileId;
  if (fileId) { try { DriveApp.getFileById(fileId).setContent(json); } catch (e) { fileId = ''; } }
  if (!fileId) fileId = manifestFolder_().createFile('faces-' + g.galleryId + '.json', json, 'application/json').getId();
  return fileId;
}

// Step 73: people fixed by hand on the face-reading page — the same person joined, a name, hidden, wrong faces taken out.
// Kept in the faces file as people:[{id, name, hide, faces:['photoId:n'…], out:['photoId:n'…]}]. Guests never see names.
// Find me uses it: when a guest's closest face belongs to a joined person, the guest gets every photo of that person
// (so side faces the reader could not match on its own are included).
var PEOPLE_MAX = 1500, PEOPLE_KEYS_MAX = 60000;
function savePeople_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var x = staffGallery_(p.g, user), g = x.g;
    if (!g.facesFileId) return { ok: false, error: 'Read the faces first.' };
    var ids = {}; allPhotoIds_(loadManifest_(g)).forEach(function (id) { ids[id] = true; });
    var list = Array.isArray(p.people) ? p.people : null;
    if (!list || list.length > PEOPLE_MAX) return { ok: false, error: 'People list looks wrong.' };
    var total = 0, seenId = {}, bad = '';
    var keys = function (a) {
      if (!Array.isArray(a)) return [];
      var out = [], seen = {};
      a.forEach(function (k) {
        var m = /^([A-Za-z0-9_-]{1,100}):(\d{1,2})$/.exec(String(k));
        if (!m || !ids[m[1]]) { bad = 'A face is not part of this wedding.'; return; }
        if (!seen[k]) { seen[k] = 1; out.push(String(k)); }
      });
      total += out.length; return out;
    };
    var incoming = list.map(function (q) {
      var id = String(q && q.id || '');
      if (!/^p[a-z0-9]{2,16}$/.test(id) || seenId[id]) { bad = 'People list looks wrong.'; return null; }
      seenId[id] = 1;
      var role = ['bride', 'groom'].indexOf(String(q.role)) > -1 ? String(q.role) : '';
      var rec = {
        id: id,
        name: String(q.name || '').replace(/[<>]/g, '').trim().slice(0, 40),
        hide: !!q.hide,
        faces: keys(q.faces),
        out: keys(q.out)
      };
      if (q.auto) rec.auto = true;
      if (role) rec.role = role;
      return rec;
    }).filter(function (q) { return q && (q.faces.length || q.out.length); });
    if (bad) return { ok: false, error: bad };
    if (total > PEOPLE_KEYS_MAX) return { ok: false, error: 'Too many faces in the people list.' };

    // Protect existing manual photographer edits from being overwritten by an auto-save payload
    var f = readFacesFile_(g);
    var incomingManualIds = {};
    var incomingIsPureAuto = incoming.length > 0 && incoming.every(function (r) { return !!r.auto; });
    incoming.forEach(function (r) { if (!r.auto) incomingManualIds[r.id] = 1; });

    var preservedManual = [];
    if (incomingIsPureAuto && Array.isArray(f.people)) {
      f.people.forEach(function (oldRec) {
        if (!oldRec.auto && !incomingManualIds[oldRec.id] && !seenId[oldRec.id]) {
          preservedManual.push(oldRec);
        }
      });
    }

    var clean = preservedManual.concat(incoming).slice(0, PEOPLE_MAX);

    // One bride, one groom (the latest manual entry wins)
    var seenRole = {};
    for (var i = clean.length - 1; i >= 0; i--) {
      var rl = clean[i].role;
      if (rl) {
        if (seenRole[rl]) delete clean[i].role;
        else seenRole[rl] = 1;
      }
    }

    f.people = clean;
    if (incoming.some(function (r) { return r.auto; })) delete f.prevBoxes;   // step 181: Read again finished and names were moved
    writeFacesFile_(g, f);
    updateRowByNumber_('Galleries', g._row, { couplePhotos: JSON.stringify(couplePhotosOf_(f, picksOf_(g.storyPicks))) });
    return { people: clean };
  } finally { lock.releaseLock(); }
}
// Step 146 (Deepak): the bride's and the groom's varmala portraits (Story & highlights) work as a filter: the biggest face in each
// portrait is looked for in every photo (the same face distance as Find me's "sure"), so the couple's own photos are known
// without anyone tagging people. A person the photographer tagged as bride / groom still wins.
var COUPLE_SURE = 0.5, FACE_SCALE = 250;
function faceVec_(packed, scale) { var b = Utilities.base64Decode(String(packed || '')), out = []; if (b.length < 128) return null; for (var i = 0; i < 128; i++) { var v = b[i]; if (v > 127) v -= 256; out.push(v / (scale || FACE_SCALE)); } return out; }   // Apps Script gives signed bytes; handle both
function faceDist_(a, b, lim) { var t = 0, l2 = lim * lim; for (var i = 0; i < 128; i++) { var d = a[i] - b[i]; t += d * d; if (t > l2) return 1e9; } return Math.sqrt(t); }
function portraitMatches_(f, pid) {
  var ph = (f.photos || {})[pid]; if (!ph || !(ph.f || []).length) return [];
  var big = ph.f.slice().sort(function (a, b) { return (b[0][2] * b[0][3]) - (a[0][2] * a[0][3]); })[0], me = faceVec_(big[1], f.scale); if (!me) return [];
  var hits = [];
  Object.keys(f.photos || {}).forEach(function (id) {
    var e = f.photos[id], best = 1e9, area = 0;
    (e.f || []).forEach(function (fc) { var v = faceVec_(fc[1], f.scale); if (!v) return; var d = faceDist_(me, v, COUPLE_SURE); if (d < best) { best = d; area = (fc[0][2] || 0) * (fc[0][3] || 0); } });
    if (best <= COUPLE_SURE) hits.push({ pid: id, a: area, d: best });
  });
  hits.sort(function (a, b) { return b.a - a.a; });
  return hits.map(function (x) { return x.pid; });
}
/** Step 110: the bride's and the groom's photos (biggest face first) and the ones with both — for the couple's spots in templates. */
function couplePhotosOf_(f, picks) {
  var out = { bride: [], groom: [], both: [] }, sizes = {};
  ['bride', 'groom'].forEach(function (role) {
    var p = (f.people || []).filter(function (q) { return q.role === role && !q.hide; })[0];
    if (!p) { var pick = picks && picks[role]; if (pick) { try { out[role] = portraitMatches_(f, pick).slice(0, 60); if (out[role].indexOf(pick) < 0) out[role].unshift(pick); } catch (e) {} } return; }   // step 146
    var list = [];
    (p.faces || []).forEach(function (k) { if ((p.out || []).indexOf(k) >= 0) return; var i = k.lastIndexOf(':'), pid = k.slice(0, i), n = +k.slice(i + 1), ph = (f.photos || {})[pid]; if (!ph) return;
      var b = ((ph.f || [])[n] || [])[0] || [0, 0, 0, 0]; list.push({ pid: pid, a: (b[2] || 0) * (b[3] || 0) }); });
    list.sort(function (a, b) { return b.a - a.a; });
    var seen = {}; list.forEach(function (x) { if (!seen[x.pid] && out[role].length < 24) { seen[x.pid] = 1; out[role].push(x.pid); } });
  });
  var g = {}; out.groom.forEach(function (pid) { g[pid] = 1; }); out.both = out.bride.filter(function (pid) { return g[pid]; }).slice(0, 40);
  return out;
}
/** Photos of the hand-joined person a face ('photoId:n') belongs to; hidden people do not count. */
function personPhotos_(f, key) {
  var list = (f.people || []).filter(function (q) {
    return !q.hide && (q.faces || []).indexOf(key) >= 0 && (q.out || []).indexOf(key) < 0;
  });
  var p = list.filter(function (q) { return !q.auto; })[0] || list[0];
  if (!p) return [];
  var seen = {}, out = [];
  p.faces.forEach(function (k) {
    if ((p.out || []).indexOf(k) >= 0) return;
    var pid = k.slice(0, k.lastIndexOf(':'));
    if (!seen[pid] && f.photos[pid]) { seen[pid] = 1; out.push(pid); }
  });
  return out;
}

/** Logged in: photo bytes for face reading when the browser cannot read Drive images directly. */
function facesProxy_(p, user) {
  var x = staffGallery_(p.g, user), m = loadManifest_(x.g);
  var ids = {}; allPhotoIds_(m).forEach(function (id) { ids[id] = true; });
  var want = (p.ids || []).slice(0, 4), out = {};
  want.forEach(function (id) {
    if (!ids[id]) return;
    var blob = null;
    try {
      var r = UrlFetchApp.fetch('https://lh3.googleusercontent.com/d/' + id + '=w1600', { muteHttpExceptions: true, followRedirects: true });
      if (r.getResponseCode() === 200) blob = r.getBlob();
    } catch (e) {}
    if (!blob) { try { blob = DriveApp.getFileById(id).getBlob(); } catch (e) {} }
    if (blob) out[id] = 'data:' + (blob.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(blob.getBytes());
  });
  return { images: out };
}

// =====================================================================
// 6c. Guests: name + phone (OTP later), saved "Find me" collections, Root Moment uploads with couple approval
// =====================================================================
var GUEST_COLUMNS = ['at', 'galleryId', 'guestId', 'keyHash', 'name', 'phone', 'device', 'status', 'side', 'attended', 'inviteId'];   // side / attended: the guest welcome (step 63c); inviteId: the invite link they joined with (step 89)
var SET_COLUMNS = ['at', 'galleryId', 'code', 'name', 'guestId', 'device', 'ids'];
var POST_COLUMNS = ['at', 'galleryId', 'postId', 'guestId', 'name', 'phone', 'caption', 'fileId', 'mime', 'type', 'status', 'reviewedAt'];
var MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // same as TKG Moments: Apps Script request bodies stay well under ~50 MB

// Step 62b: a new wedding starts as a Draft. Guests see it only once the couple, the photographer or PicGrades publishes it;
// those three see the draft (couple key, or a staff login of this studio). Older weddings have no status change: they stay Published.
var REQ_P = {};
function openTo_(g, p) {
  if (!g) return false;
  if (g.status === 'Published') return true;
  return g.status === 'Draft' && !!privileged_(g, p || REQ_P || {});
}
function publishedGallery_(gid) {
  var g = findGallery_(gid);
  if (!openTo_(g)) throw new Error(g && g.status === 'Draft' ? 'This wedding is being prepared. Please come back soon.' : 'This gallery is not available.');
  return g;
}
/** Couple link or staff login: publish the wedding (guests can open it) or take it back to a draft. */
function publishGallery_(p) {
  var g = findGallery_(p.g);
  if (!g) return { ok: false, error: 'This gallery is not available.' };
  var who = privileged_(g, p);
  if (!who) return { ok: false, error: 'Only the couple, the photographer or PicGrades can publish this wedding.' };
  var on = !(p.publish === false || p.publish === 'false');
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', g._row, { status: on ? 'Published' : 'Draft', publishedAt: on ? fmt_(new Date()) : '', publishedBy: on ? who : '' });
  return { status: on ? 'Published' : 'Draft' };
}
function coupleKey_(g) {
  if (g.coupleKey) return g.coupleKey;
  var k = randomId_(20);
  updateRowByNumber_('Galleries', g._row, { coupleKey: k }); g.coupleKey = k;
  return k;
}
/** step 63c: the guest welcome asks "Which side are you from?" */
function sideOf_(v) { v = String(v || ''); return v === 'bride' || v === 'groom' || v === 'both' ? v : ''; }
function guestFor_(g, p) {
  ensureTab_('Guests', GUEST_COLUMNS);
  var id = String(p.guestId || ''), key = String(p.guestKey || '');
  if (!id || !key) throw new Error('Please add your name and phone number first.');
  var row = readTable_('Guests').filter(function (x) { return x.galleryId === g.galleryId && x.guestId === id; })[0];
  if (!row || row.keyHash !== hash_(key) || row.status === 'blocked') throw new Error('Please add your name and phone number again.');
  return row;
}

/** Public: a guest says who they are (name + phone). Returns an id + key kept on their phone. */
function guestJoin_(p) {
  var g = publishedGallery_(p.g);
  var name = String(p.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), phone = String(p.phone || '').replace(/[^\d+]/g, '');
  if (name.length < 2) return { ok: false, error: 'Please write your name.' };
  if (phone.replace(/\D/g, '').length < 10 || phone.replace(/\D/g, '').length > 13) return { ok: false, error: 'Please write a valid mobile number.' };
  if (!limitOk_('gj:' + String(p.device || phone).slice(0, 40), 5, 3600) || !limitOk_('gjg:' + g.galleryId, 600, 3600)) return { ok: false, error: 'Too many sign-ins for now. Please try again later.' };
  ensureTab_('Guests', GUEST_COLUMNS);
  var inv = inviteForJoin_(g, p.inv, phone);   // step 89: joined with an invite link? (full or off → a normal guest)
  var key = randomId_(24), id = 'gst_' + randomId_(10);
  appendRow_('Guests', { at: fmt_(new Date()), galleryId: g.galleryId, guestId: id, keyHash: hash_(key), name: name, phone: phone, device: String(p.device || '').slice(0, 40), status: 'ok', side: sideOf_(p.side), attended: p.attended === 'yes' || p.attended === 'no' ? p.attended : '', inviteId: inv.link ? inv.link.linkId : '' });
  var out = { guestId: id, guestKey: key, name: name };
  if (inv.full) out.inviteFull = true;
  if (inv.link) out.invited = true;   // the app reloads so the guest gets every photo
  return out;
}

// ---------- Invite links (step 89) ----------
// The couple (or photographer) makes links like "Family" with a people limit (10/25/50/100) and a download switch.
// A guest who joins with a link sees every photo without Find me while the link is on. The server checks this on
// every request from the guest's own record (guestId + guestKey) — the phone never says "I am invited".
// One person = one mobile number: the same number on a second phone shares the same place on the link.
var INVITE_COLUMNS = ['at', 'galleryId', 'linkId', 'code', 'name', 'size', 'download', 'status', 'updatedAt', 'turned', 'turnedAt'];   // step 139: turned = people who could not join a full link (short number keys, no phone numbers)
var INVITE_SIZES = [10, 25, 50, 100], INVITE_MAX = 20;
function inviteGallery_(p) {
  var g = findGallery_(p.g);
  if (!g || !privileged_(g, p)) throw new Error('Only the couple or the photographer can change this.');
  return g;
}
function inviteRows_(g) {
  ensureTab_('InviteLinks', INVITE_COLUMNS);
  return readTable_('InviteLinks').filter(function (x) { return x.galleryId === g.galleryId; });
}
function inviteLink_(g, linkId) { return inviteRows_(g).filter(function (x) { return x.linkId === String(linkId || ''); })[0] || null; }
/** Guest rows on one link (removed people carry 'x:' + linkId so Undo can bring them back). */
function inviteGuests_(g, inviteId) {
  ensureTab_('Guests', GUEST_COLUMNS);
  return readTable_('Guests').filter(function (x) { return x.galleryId === g.galleryId && String(x.inviteId || '') === inviteId && x.status !== 'blocked'; });
}
/** People on a link = different mobile numbers. */
function invitePeople_(g, linkId) {
  var seen = {}, out = [];
  inviteGuests_(g, linkId).sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); }).forEach(function (x) {
    var d = digits_(x.phone); if (!d || seen[d]) return; seen[d] = true; out.push({ guestId: x.guestId, name: x.name, d: d });
  });
  return out;
}
function inviteForJoin_(g, code, phone) {
  code = String(code || '').trim(); if (!code) return {};
  var link = inviteRows_(g).filter(function (x) { return x.code === code && x.status === 'on'; })[0];
  if (!link) return {};
  var d = digits_(phone), people = invitePeople_(g, link.linkId);
  if (people.some(function (x) { return x.d === d; })) return { link: link };   // already on this link: no new place used
  if (people.length >= Number(link.size)) { inviteTurned_(link, d); return { full: true }; }
  return { link: link };
}
/** Step 139: someone could not join a full link — the couple sees "N people could not join" on the link (each mobile number once). */
function inviteTurned_(link, d) {
  if (!d) return;
  var k = hash_(d).slice(0, 10), list = String(link.turned || '').split(',').filter(String);
  if (list.indexOf(k) > -1) return;
  list.push(k); if (list.length > 200) list = list.slice(-200);
  try { updateRowByNumber_('InviteLinks', link._row, { turned: list.join(','), turnedAt: fmt_(new Date()) }); } catch (e) {}
}
function turnedOf_(link) { return String(link.turned || '').split(',').filter(String).length; }
/** The guest's invite link, only while it is on (null for everyone else). */
function inviteOf_(g, guest) {
  if (!guest || !guest.inviteId || /^x:/.test(String(guest.inviteId))) return null;
  var link = inviteLink_(g, guest.inviteId);
  return link && link.status === 'on' ? link : null;
}
function inviteOut_(g, link) {
  var people = invitePeople_(g, link.linkId);
  return { linkId: link.linkId, code: link.code, name: link.name, size: Number(link.size), download: link.download === 'on' ? 'on' : 'off', status: link.status === 'on' ? 'on' : 'off', used: people.length, at: link.at,
    turned: turnedOf_(link), turnedAt: link.turnedAt || '',   // step 139
    people: people.map(function (x) { return { guestId: x.guestId, name: x.name }; }) };   // never phone numbers
}
/** Guest who already gave their name on this phone opens an invite link: put them on it (same checks as joining). */
function inviteJoin_(p) {
  var g = publishedGallery_(p.g), guest = guestFor_(g, p);
  if (inviteOf_(g, guest)) return { invited: true, already: true };
  var inv = inviteForJoin_(g, p.inv, guest.phone);
  if (inv.full) return { inviteFull: true };
  if (!inv.link) return { ok: false, error: 'This invite link is not active.' };
  updateRowByNumber_('Guests', guest._row, { inviteId: inv.link.linkId });
  return { invited: true };
}
/** Couple/photographer: every link of this wedding, oldest first. */
function inviteList_(p) {
  var g = inviteGallery_(p);
  return { links: inviteRows_(g).map(function (l) { return inviteOut_(g, l); }) };
}
/** Couple/photographer: make a link (no linkId) or change one. */
function inviteSave_(p) {
  var g = inviteGallery_(p);
  if (!limitOk_('inv:' + g.galleryId, 30, 3600)) return { ok: false, error: 'Too many changes for now. Please try again later.' };
  var name = String(p.name || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(), size = Number(p.size), download = p.download === 'on' ? 'on' : 'off';
  if (name.length < 2 || name.length > 40) return { ok: false, error: 'Give the link a name (2 to 40 letters).' };
  if (INVITE_SIZES.indexOf(size) < 0) return { ok: false, error: 'Pick a limit: 10, 25, 50 or 100.' };
  var now = fmt_(new Date()), link = p.linkId ? inviteLink_(g, p.linkId) : null;
  if (p.linkId && !link) return { ok: false, error: 'This link was not found.' };
  if (link) {
    var used = invitePeople_(g, link.linkId).length;
    if (size < used) return { ok: false, error: used + ' people already joined. Pick ' + (INVITE_SIZES.filter(function (n) { return n >= used; })[0] || 100) + ' or more.' };
    updateRowByNumber_('InviteLinks', link._row, { name: name, size: size, download: download, updatedAt: now, turned: size > Number(link.size) ? '' : (link.turned || '') });   // step 139: a bigger link clears "could not join"
    return { link: inviteOut_(g, inviteLink_(g, link.linkId)) };
  }
  if (inviteRows_(g).length >= INVITE_MAX) return { ok: false, error: 'A wedding can have up to ' + INVITE_MAX + ' links.' };
  var linkId = 'inv_' + randomId_(10);
  appendRow_('InviteLinks', { at: now, galleryId: g.galleryId, linkId: linkId, code: randomId_(12), name: name, size: size, download: download, status: 'on', updatedAt: now });
  return { link: inviteOut_(g, inviteLink_(g, linkId)) };
}
/** Step 139: couple/photographer: "OK" on the "N people could not join" note (they made a new link instead). */
function inviteSeen_(p) {
  var g = inviteGallery_(p), link = inviteLink_(g, p.linkId);
  if (!link) return { ok: false, error: 'This link was not found.' };
  updateRowByNumber_('InviteLinks', link._row, { turned: '' });
  return { linkId: link.linkId, turned: 0 };
}
/** Couple/photographer: turn a link on or off. Off = its people go back to normal guest rules. */
function inviteState_(p) {
  var g = inviteGallery_(p), link = inviteLink_(g, p.linkId);
  if (!link) return { ok: false, error: 'This link was not found.' };
  var status = p.status === 'on' ? 'on' : 'off';
  updateRowByNumber_('InviteLinks', link._row, { status: status, updatedAt: fmt_(new Date()) });
  return { linkId: link.linkId, status: status };
}
/** Couple/photographer: take one person (every phone with their number) off a link. */
function inviteRemove_(p) { return inviteMove_(p, false); }
/** Couple/photographer: Undo a Remove, if the link is still on and has room. */
function inviteUndo_(p) { return inviteMove_(p, true); }
function inviteMove_(p, back) {
  var g = inviteGallery_(p), link = inviteLink_(g, p.linkId);
  if (!link) return { ok: false, error: 'This link was not found.' };
  var from = back ? 'x:' + link.linkId : link.linkId, to = back ? link.linkId : 'x:' + link.linkId;
  var rows = inviteGuests_(g, from), one = rows.filter(function (x) { return x.guestId === String(p.guestId || ''); })[0];
  if (!one) return { ok: false, error: back ? 'This person can no longer be brought back.' : 'This person is not on this link.' };
  if (back && (link.status !== 'on' || invitePeople_(g, link.linkId).length >= Number(link.size))) return { ok: false, error: link.status !== 'on' ? 'This link is off.' : 'This link is full.' };
  var d = digits_(one.phone);
  rows.filter(function (x) { return digits_(x.phone) === d; }).forEach(function (x) { updateRowByNumber_('Guests', x._row, { inviteId: to }); });
  return { guestId: one.guestId };
}

/** Public: save a "Find me" result with a name → short code for a link that opens it on any phone. */
function saveSet_(p) {
  var g = publishedGallery_(p.g), name = String(p.name || '').trim().slice(0, 50);
  if (!name) return { ok: false, error: 'Give this collection a name.' };
  if (!limitOk_('ss:' + String(p.device || '').slice(0, 40), 20, 3600) || !limitOk_('ssg:' + g.galleryId, 400, 3600)) return { ok: false, error: 'Too many saved collections for now. Please try again later.' };
  var m = loadManifest_(g), ids = {}; allPhotoIds_(m).forEach(function (id) { ids[id] = true; });
  var list = (p.ids || []).filter(function (id) { return ids[id]; }).slice(0, 600);
  if (!list.length) return { ok: false, error: 'No photos to save.' };
  ensureTab_('SavedSets', SET_COLUMNS);
  var code = randomId_(8);
  appendRow_('SavedSets', { at: fmt_(new Date()), galleryId: g.galleryId, code: code, name: name, guestId: String(p.guestId || ''), device: String(p.device || '').slice(0, 40), ids: list.join(',') });
  return { code: code, name: name, count: list.length };
}
/** Public: open a saved collection by its code. */
function getSet_(p) {
  var g = publishedGallery_(p.g);
  ensureTab_('SavedSets', SET_COLUMNS);
  var row = readTable_('SavedSets').filter(function (x) { return x.galleryId === g.galleryId && x.code === String(p.code || ''); })[0];
  if (!row) return { ok: false, error: 'This saved collection was not found.' };
  return { name: row.name, ids: String(row.ids || '').split(',').filter(String) };
}

function guestFolder_(g) {
  if (g.guestFolderId) { try { return DriveApp.getFolderById(g.guestFolderId); } catch (e) {} }
  var parent;
  try { parent = DriveApp.getFolderById(g.folderId); } catch (e) { throw new Error('The wedding folder cannot be opened by PicGrades.'); }
  var it = parent.getFoldersByName(GUEST_FOLDER_NAME), f;
  try { f = it.hasNext() ? it.next() : parent.createFolder(GUEST_FOLDER_NAME); }
  catch (e) { throw new Error('Uploads are not switched on for this wedding yet (PicGrades needs edit access to the wedding folder).'); }
  updateRowByNumber_('Galleries', g._row, { guestFolderId: f.getId() });
  return f;
}

/** Public (guest with name + phone): upload one photo or short video to Root Moment. It waits for the couple's approval. */
function uploadMoment_(p) {
  var g = publishedGallery_(p.g); needFeature_(g, 'upload');   // step 65d
  var guest = guestFor_(g, p);
  var mime = String(p.mime || ''), isVideo = /^video\//.test(mime), isPhoto = /^image\/(jpeg|png|webp|heic|heif)$/.test(mime);
  if (!isVideo && !isPhoto) return { ok: false, error: 'Only photos and videos can be uploaded.' };
  var data = String(p.base64 || '').replace(/^data:[^,]*,/, '');
  if (!data) return { ok: false, error: 'The file is empty.' };
  if (data.length * 0.75 > MAX_UPLOAD_BYTES) return { ok: false, error: 'This file is too big (max 20 MB). Try a shorter video.' };
  var cache = CacheService.getScriptCache(), rk = 'up:' + guest.guestId, used = Number(cache.get(rk) || 0);
  if (used >= 30) return { ok: false, error: 'Too many uploads for now. Please try again in an hour.' };
  if (!limitOk_('upg:' + g.galleryId, 300, 3600)) return { ok: false, error: 'Many guests are uploading right now. Please try again in a little while.' };
  cache.put(rk, String(used + 1), 3600);
  var folder = guestFolder_(g);
  var ext = isVideo ? (/quicktime/.test(mime) ? 'mov' : 'mp4') : (/png/.test(mime) ? 'png' : 'jpg');
  var postId = 'pst_' + randomId_(10);
  var blob = Utilities.newBlob(Utilities.base64Decode(data), mime, guest.name.replace(/[^\w ]+/g, '').slice(0, 20) + '_' + postId + '.' + ext);
  var file = folder.createFile(blob);
  // step 50: a guest upload waits for the couple — it is NOT opened to "anyone with the link" here; couplePost_ opens it on approval
  try { file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (e) {}
  ensureTab_('GuestPosts', POST_COLUMNS);
  appendRow_('GuestPosts', { at: fmt_(new Date()), galleryId: g.galleryId, postId: postId, guestId: guest.guestId, name: guest.name, phone: guest.phone,
    caption: String(p.caption || '').slice(0, 300), fileId: file.getId(), mime: mime, type: isVideo ? 'video' : 'photo', status: 'review', reviewedAt: '' });
  return { postId: postId, status: 'review' };
}

function subFolder_(g, name) {
  var parent;
  try { parent = DriveApp.getFolderById(g.folderId); } catch (e) { throw new Error('The wedding folder cannot be opened by PicGrades.'); }
  var it = parent.getFoldersByName(name);
  try { return it.hasNext() ? it.next() : parent.createFolder(name); }
  catch (e) { throw new Error('Saving is not switched on for this wedding yet (PicGrades needs edit access to the wedding folder).'); }
}

/** Public: save a post / album made in the gallery (up to 10 slide images). The couple and the photographer
 *  post straight away; anyone else needs name + phone and the couple's approval (like uploads). */
function savePost_(p) {
  var g = publishedGallery_(p.g), who = null, status = 'review';
  if (p.coupleKey && g.coupleKey && String(p.coupleKey) === String(g.coupleKey)) { who = { guestId: 'couple', name: g.title, phone: '' }; status = 'approved'; }
  if (!who && p.token) {
    var u = authUser_(p.token);
    if (u) { try { ownerOrder_(g.orderId, u); who = { guestId: 'staff:' + u.email, name: g.companyName || 'Photographer', phone: '' }; status = 'approved'; } catch (e) {} }
  }
  if (!who) { who = guestFor_(g, p); if (!limitOk_('spg:' + g.galleryId, 200, 3600)) return { ok: false, error: 'Many guests are posting right now. Please try again in a little while.' }; }
  var kind = p.kind === 'post' ? 'post' : 'album';   // step 53: a post is ONE picture; an album is many slides
  var slides = (p.slides || []).slice(0, kind === 'post' ? 1 : 10);
  if (!slides.length) return { ok: false, error: 'Nothing to save.' };
  var total = slides.reduce(function (t, x) { return t + String(x || '').length; }, 0);
  if (total * 0.75 > 30 * 1024 * 1024) return { ok: false, error: 'This post is too big. Try fewer slides.' };
  var folder = subFolder_(g, POSTS_FOLDER_NAME), postId = (kind === 'post' ? 'pst_' : 'alb_') + randomId_(10), ids = [];
  slides.forEach(function (d, i) {
    var data = String(d).replace(/^data:[^,]*,/, '');
    var f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(data), 'image/jpeg', postId + '_' + (i + 1) + '.jpg'));
    // step 50: open to "anyone with the link" only once approved (the couple's own albums are approved straight away)
    try { f.setSharing(status === 'approved' ? DriveApp.Access.ANYONE_WITH_LINK : DriveApp.Access.PRIVATE, status === 'approved' ? DriveApp.Permission.VIEW : DriveApp.Permission.NONE); } catch (e) {}
    ids.push(f.getId());
  });
  ensureTab_('GuestPosts', POST_COLUMNS);
  appendRow_('GuestPosts', { at: fmt_(new Date()), galleryId: g.galleryId, postId: postId, guestId: who.guestId, name: who.name, phone: who.phone || '',
    caption: String(p.caption || '').slice(0, 300), fileId: ids.join(','), mime: 'image/jpeg', type: kind, status: status, reviewedAt: status === 'approved' ? fmt_(new Date()) : '' });
  if (status === 'approved') dropSummary_(g.galleryId);
  return { postId: postId, status: status, slides: ids.length };
}

/** Public (guest): my uploads and their status, plus the couple's thank-you note once approved. */
function myPosts_(p) {
  var g = publishedGallery_(p.g), guest = guestFor_(g, p);
  ensureTab_('GuestPosts', POST_COLUMNS);
  var posts = readTable_('GuestPosts').filter(function (x) { return x.galleryId === g.galleryId && x.guestId === guest.guestId; })
    .map(function (x) { return { postId: x.postId, fileId: x.fileId, type: x.type, caption: x.caption, status: x.status, at: x.at, reviewedAt: x.reviewedAt }; });
  return { posts: withThumbs_(posts), thanks: g.thanksNote || defaultThanks_(g) };
}
/** Step 50: a small preview of a post that is still private (waiting for the couple) — made by Drive for the file's owner, so no public link is needed. */
function reviewThumb_(fileId) {
  try { var b = DriveApp.getFileById(String(fileId).split(',')[0]).getThumbnail(); return b ? 'data:' + (b.getContentType() || 'image/png') + ';base64,' + Utilities.base64Encode(b.getBytes()) : ''; } catch (e) { return ''; }
}
function withThumbs_(list) {   // only posts that are not open (waiting or hidden), at most 12 per answer
  var n = 0; return list.map(function (x) { if ((x.status === 'review' || x.status === 'hidden') && x.fileId && n++ < 12) x.thumb = reviewThumb_(x.fileId); return x; });
}
function defaultThanks_(g) { return 'Thank you for capturing this moment and sharing it with us. It means the world to us. — ' + g.title; }

function coupleGallery_(p) {
  var g = publishedGallery_(p.g);
  if (!p.coupleKey || !g.coupleKey || String(p.coupleKey) !== String(g.coupleKey)) throw new Error('This couple link is not valid.');
  return g;
}
/** Step 80: save event names for capture-time groups. Couple key or this studio's authorised staff only. */
function nameTimeGroups_(p) {
  var g = findGallery_(p.g);
  if (!g || !privileged_(g, p)) return { ok: false, error: 'Only the couple, photographer or PicGrades can name these events.' };
  var input = typeof p.names === 'string' ? jsonObj_(p.names) : (p.names || {});
  var manifest = loadManifest_(g, true), groups = manifest.timeGroups || [], saved = jsonObj_(g.timeGroups);
  if ('_all' in input) { var allName = String(input._all == null ? '' : input._all).replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40); if (allName) saved._all = allName; else delete saved._all; }   // step 117: All in one
  var known = {};
  groups.forEach(function (group) { known[group.key] = group; });
  Object.keys(input).forEach(function (key) {
    if (!known[key]) return;
    var name = String(input[key] == null ? '' : input[key]).replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40);
    if (name) saved[key] = name; else delete saved[key];
  });
  groups.forEach(function (group) { group.name = saved[group.key] || group.defaultName || group.name; });
  (manifest.events || []).forEach(function (event) {
    if (event.timeGroupKey && known[event.timeGroupKey]) event.name = known[event.timeGroupKey].name;
  });
  updateRowByNumber_('Galleries', g._row, { timeGroups: JSON.stringify(saved), updatedAt: fmt_(new Date()) });
  DriveApp.getFileById(g.manifestFileId).setContent(JSON.stringify(manifest));
  cacheRemoveBig_('gal:' + g.galleryId); dropSummary_(g.galleryId);
  return { timeGroups: groups, events: joinTimeEvents_(manifest, saved).events || [], timeAll: saved._all || '' };
}
/** Couple link: posts waiting for approval (and recent decisions). */
function coupleQueue_(p) {
  var g = coupleGallery_(p);
  ensureTab_('GuestPosts', POST_COLUMNS);
  var all = readTable_('GuestPosts').filter(function (x) { return x.galleryId === g.galleryId; })
    .map(function (x) { return { postId: x.postId, fileId: x.fileId, type: x.type, name: x.name, caption: x.caption, status: x.status, at: x.at }; })
    .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  return { waiting: withThumbs_(all.filter(function (x) { return x.status === 'review'; })), decided: withThumbs_(all.filter(function (x) { return x.status !== 'review'; }).slice(0, 40)), thanks: g.thanksNote || defaultThanks_(g) };
}
/** Couple link: approve or hide a guest post. */
function couplePost_(p) {
  var g = coupleGallery_(p), decision = p.decision === 'approve' ? 'approved' : p.decision === 'hide' ? 'hidden' : '';
  if (!decision) return { ok: false, error: 'Choose approve or hide.' };
  ensureTab_('GuestPosts', POST_COLUMNS);
  var row = readTable_('GuestPosts').filter(function (x) { return x.galleryId === g.galleryId && x.postId === String(p.postId || ''); })[0];
  if (!row) return { ok: false, error: 'Post not found.' };
  if (row.status === 'deleted' || !row.fileId) return { ok: false, error: 'This moment was already deleted.' };
  // step 52: Hide = the file goes to Drive's trash at once (a trashed file cannot be opened by its link, even inside a
  // shared folder), unless the couple chose to keep hidden moments 7 days. Show again within 7 days takes it back out.
  var keep = p.keep === '7d';
  updateRowByNumber_('GuestPosts', row._row, { status: decision, reviewedAt: fmt_(new Date()) });
  String(row.fileId || '').split(',').filter(String).forEach(function (id) {
    try {
      var f = DriveApp.getFileById(id);
      if (decision === 'approved') { try { f.setTrashed(false); } catch (e) {} f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
      else { f.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); if (!keep) f.setTrashed(true); }
    } catch (e) {}
  });
  dropSummary_(g.galleryId);
  return { postId: row.postId, status: decision };
}
/** Couple link: the thank-you note guests see once their moment is approved. */
function coupleThanks_(p) {
  var g = coupleGallery_(p), text = String(p.text || '').trim().slice(0, 400);
  if (!text) return { ok: false, error: 'Write a short note.' };
  updateRowByNumber_('Galleries', g._row, { thanksNote: text });
  return { thanks: text };
}

// ---------- Find me once per guest + guest downloads by request (step 45) ----------
// Guests may download only the photos Find me found of them. For any other photo they send a request with their email;
// the couple (or the photographer / PicGrades) approves it and the guest gets an email with a download link.
// This is PicGrades' privacy policy for every wedding, so the couple never has to be the one who says no.
var FIND_COLUMNS = ['at', 'galleryId', 'phone', 'guestId', 'name', 'sure', 'maybe', 'status', 'face', 'direct', 'added', 'dropped'];   // step 182: direct matches, photos added from a group, photos left out by the re-check   // face (step 65a): 'photoId:n' — which face in which wedding photo is this guest
var DLREQ_COLUMNS = ['at', 'galleryId', 'reqId', 'guestId', 'name', 'phone', 'email', 'ids', 'status', 'grant', 'decidedAt', 'decidedBy', 'kind', 'event'];   // kind 'more' (step 63b): a found guest asks for all photos of one event
var DL_MAX_IDS = 50;
function digits_(v) { return String(v == null ? '' : v).replace(/\D/g, '').slice(-10); }
/** 'couple' (couple link) · 'staff' (photographer / PicGrades login for this wedding) · '' (a guest). */
function privileged_(g, p) {
  if (p.coupleKey && g.coupleKey && String(p.coupleKey) === String(g.coupleKey)) return 'couple';
  if (p.token) {
    var u = authUser_(p.token);
    if (u) { try { staffGallery_(g.galleryId, u); return 'staff'; } catch (e) {} }
  }
  return '';
}
function foundRow_(g, guestId) {
  guestId = String(guestId || ''); if (!guestId) return null;
  ensureTab_('FindMe', FIND_COLUMNS);
  return readTable_('FindMe').filter(function (x) { return x.galleryId === g.galleryId && String(x.guestId || '') === guestId && x.status === 'ok'; }).pop() || null;
}
function foundOut_(row, again) {
  var ids = function (s) { return String(s || '').split(',').filter(String); };
  return { sure: ids(row.sure), maybe: ids(row.maybe), again: !!again };
}
/** Public (guest): the photos Find me already found for this mobile number, if any. */
function myFind_(p) {
  var g = publishedGallery_(p.g), guest = guestFor_(g, p), row = foundRow_(g, guest.guestId);
  return row ? { found: withItems_(g, foundOut_(row, true)) } : { found: null };
}
/** Public (guest): ask for photos that are not theirs. */
function askDownload_(p) {
  var g = publishedGallery_(p.g), guest = guestFor_(g, p);
  var email = String(p.email || '').trim().toLowerCase().slice(0, 120);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Please write a valid email address.' };
  if (!limitOk_('dl:' + guest.guestId, 30, 3600) || !limitOk_('dlg:' + g.galleryId, 500, 3600)) return { ok: false, error: 'Too many requests for now. Please try again later.' };
  var m = loadManifest_(g), all = {}; allPhotoIds_(m).forEach(function (id) { all[id] = true; });
  var ids = (p.ids || []).map(String).filter(function (id, i, a) { return all[id] && a.indexOf(id) === i; }).slice(0, DL_MAX_IDS);
  if (!ids.length) return { ok: false, error: 'No photos to ask for.' };
  ensureTab_('DownloadRequests', DLREQ_COLUMNS);
  var reqId = 'dl_' + randomId_(10);
  // step 89: a guest on an invite link with downloads on is approved straight away (still saved, so the couple sees it)
  var inv = inviteOf_(g, guest), auto = !!(inv && inv.download === 'on'), grant = auto ? randomId_(24) : '';
  appendRow_('DownloadRequests', { at: fmt_(new Date()), galleryId: g.galleryId, reqId: reqId, guestId: guest.guestId, name: guest.name, phone: "'" + guest.phone, email: email, ids: ids.join(','), status: auto ? 'approved' : 'waiting', grant: grant, decidedAt: auto ? fmt_(new Date()) : '', decidedBy: auto ? 'invite:' + inv.linkId : '' });
  return auto ? { reqId: reqId, count: ids.length, status: 'approved', grant: grant } : { reqId: reqId, count: ids.length };
}
/** Public (guest, step 60): after a close match, ask the couple to let them see their photos. The photos come from the
 *  server's own close-match record, never from the phone. */
function askAccess_(p) {
  var g = publishedGallery_(p.g), guest = guestFor_(g, p);
  var email = String(p.email || '').trim().toLowerCase().slice(0, 120);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Please write a valid email address.' };
  if (!limitOk_('acc:' + guest.guestId, 5, 3600)) return { ok: false, error: 'Too many requests for now. Please try again later.' };
  ensureTab_('FindMe', FIND_COLUMNS);
  var d = digits_(guest.phone);
  if (p.event) return askMore_(g, guest, email, String(p.event).slice(0, 80));
  var row = readTable_('FindMe').filter(function (x) { return x.galleryId === g.galleryId && String(x.guestId || '') === guest.guestId && x.status === 'close'; }).pop();
  // step 60d: no close match, but 2 searches found nobody → a request for help (no photos: the couple or photographer replies)
  var kind = row ? 'access' : guestMisses_(g, guest.phone) >= GUEST_TRIES_BEFORE_HELP ? 'help' : '';
  if (!kind) return { ok: false, error: 'Please use Find me first.' };
  ensureTab_('DownloadRequests', DLREQ_COLUMNS);
  var old = readTable_('DownloadRequests').filter(function (x) { return x.galleryId === g.galleryId && (x.kind === 'access' || x.kind === 'help') && String(x.guestId || '') === guest.guestId && x.status === 'waiting'; })[0];
  if (old) return { reqId: old.reqId, already: true };
  var reqId = (kind === 'help' ? 'hp_' : 'ac_') + randomId_(10);
  appendRow_('DownloadRequests', { at: fmt_(new Date()), galleryId: g.galleryId, reqId: reqId, guestId: guest.guestId, name: guest.name, phone: "'" + guest.phone, email: email, ids: kind === 'access' ? row.sure : '', status: 'waiting', grant: '', decidedAt: '', decidedBy: '', kind: kind });
  return { reqId: reqId };
}
/** step 63b: a guest Find me found asks to see every photo of one event. Approving opens that event for their mobile number. */
function askMore_(g, guest, email, event) {
  if (!foundRow_(g, guest.guestId)) return { ok: false, error: 'Please use Find me first.' };
  if (!(loadManifest_(g).events || []).some(function (e) { return e.name === event; })) return { ok: false, error: 'Event not found.' };
  var d = digits_(guest.phone);
  ensureTab_('DownloadRequests', DLREQ_COLUMNS);
  var old = readTable_('DownloadRequests').filter(function (x) { return x.galleryId === g.galleryId && x.kind === 'more' && x.event === event && String(x.guestId || '') === guest.guestId && (x.status === 'waiting' || x.status === 'approved'); })[0];
  if (old) return { reqId: old.reqId, already: true, status: old.status };
  var reqId = 'mo_' + randomId_(10);
  appendRow_('DownloadRequests', { at: fmt_(new Date()), galleryId: g.galleryId, reqId: reqId, guestId: guest.guestId, name: guest.name, phone: "'" + guest.phone, email: email, ids: '', status: 'waiting', grant: '', decidedAt: '', decidedBy: '', kind: 'more', event: event });
  return { reqId: reqId };
}
/** Couple link or staff login: download requests of this wedding (waiting first). */
function dlRequests_(p) {
  var g = publishedGallery_(p.g);
  if (!privileged_(g, p)) return { ok: false, error: 'Only the couple can see download requests.' };
  ensureTab_('DownloadRequests', DLREQ_COLUMNS);
  var all = readTable_('DownloadRequests').filter(function (x) { return x.galleryId === g.galleryId; })
    .map(function (x) { return { reqId: x.reqId, name: x.name, email: x.email, ids: String(x.ids || '').split(',').filter(String), status: x.status, at: x.at, decidedAt: x.decidedAt, kind: x.kind === 'access' || x.kind === 'help' || x.kind === 'more' ? x.kind : 'download', event: x.event || '' }; })
    .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  return { waiting: all.filter(function (x) { return x.status === 'waiting'; }), decided: all.filter(function (x) { return x.status !== 'waiting'; }).slice(0, 40) };
}
/** Couple link or staff login: approve (the guest gets an email with a download link) or decline. */
function dlDecide_(p) {
  var g = publishedGallery_(p.g), who = privileged_(g, p);
  if (!who) return { ok: false, error: 'Only the couple can answer download requests.' };
  var decision = p.decision === 'approve' ? 'approved' : p.decision === 'decline' ? 'declined' : '';
  if (!decision) return { ok: false, error: 'Choose approve or decline.' };
  ensureTab_('DownloadRequests', DLREQ_COLUMNS);
  var row = readTable_('DownloadRequests').filter(function (x) { return x.galleryId === g.galleryId && x.reqId === String(p.reqId || ''); })[0];
  if (!row) return { ok: false, error: 'Request not found.' };
  if (row.status !== 'waiting') return { reqId: row.reqId, status: row.status };
  if (row.kind === 'help' && decision === 'approved') return { ok: false, error: 'This guest was not found: email them, then mark the request as done.' };
  var grant = decision === 'approved' ? randomId_(16) : '';
  updateRowByNumber_('DownloadRequests', row._row, { status: decision, grant: grant, decidedAt: fmt_(new Date()), decidedBy: who });
  var n = String(row.ids || '').split(',').filter(String).length;
  if (decision === 'approved' && row.kind === 'more') {
    var link3 = String(getSettings_().siteUrl || 'https://picgrades-os.vercel.app').replace(/\/+$/, '') + '/g/' + g.galleryId;
    sendEmail_(row.email, 'All ' + row.event + ' photos from ' + g.title, 'You can see all ' + esc_(row.event) + ' photos now',
      ['Hi ' + esc_(String(row.name || '').split(' ')[0]) + ',', esc_(g.title) + ' opened all ' + esc_(row.event) + ' photos for you.',
       '<a href="' + esc_(link3) + '" style="display:inline-block;padding:12px 22px;border-radius:24px;background:#141413;color:#fff;text-decoration:none">Open the wedding</a>',
       'Use the same phone where you did Find me.'], 'more-approved', row.reqId);
  } else if (decision === 'approved' && row.kind === 'access') {
    // a close match the couple recognised: this mobile number now has its photos, like a normal Find me
    ensureTab_('FindMe', FIND_COLUMNS);
    var fm = readTable_('FindMe').filter(function (x) { return x.galleryId === g.galleryId && String(x.guestId || '') === String(row.guestId || '') && x.status === 'close'; }).pop();
    if (fm) updateRowByNumber_('FindMe', fm._row, { status: 'ok' });
    var link2 = String(getSettings_().siteUrl || 'https://picgrades-os.vercel.app').replace(/\/+$/, '') + '/g/' + g.galleryId + '?dl=' + grant;
    sendEmail_(row.email, 'Your photos from ' + g.title, 'You can see your photos now',
      ['Hi ' + esc_(String(row.name || '').split(' ')[0]) + ',',
       esc_(g.title) + ' approved your Find me request. ' + n + ' photo' + (n === 1 ? '' : 's') + ' of you ' + (n === 1 ? 'is' : 'are') + ' ready.',
       '<a href="' + esc_(link2) + '" style="display:inline-block;padding:12px 22px;border-radius:24px;background:#141413;color:#fff;text-decoration:none">See my photos</a>',
       'The link works for 30 days. On the same phone number, Find me now shows these photos too.'], 'access-approved', row.reqId);
  } else if (decision === 'approved') {
    var link = String(getSettings_().siteUrl || 'https://picgrades-os.vercel.app').replace(/\/+$/, '') + '/g/' + g.galleryId + '?dl=' + grant;
    sendEmail_(row.email, 'Your photos from ' + g.title, 'Your photos are ready',
      ['Hi ' + esc_(String(row.name || '').split(' ')[0]) + ',',
       'Your request for ' + n + ' photo' + (n === 1 ? '' : 's') + ' from ' + esc_(g.title) + ' was approved.',
       '<a href="' + esc_(link) + '" style="display:inline-block;padding:12px 22px;border-radius:24px;background:#141413;color:#fff;text-decoration:none">Open and download</a>',
       'The link works for 30 days.'], 'download-approved', row.reqId);
  }
  return { reqId: row.reqId, status: decision };
}
/** Public: the photos an approved request lets this guest download (from the emailed link). */
function dlGrant_(p) {
  var g = publishedGallery_(p.g), code = String(p.grant || '');
  if (code.length < 10) return { ok: false, error: 'This download link is not valid.' };
  ensureTab_('DownloadRequests', DLREQ_COLUMNS);
  var row = readTable_('DownloadRequests').filter(function (x) { return x.galleryId === g.galleryId && x.grant === code && x.status === 'approved'; })[0];
  if (!row) return { ok: false, error: 'This download link is not valid.' };
  if (Date.now() - Number(parseDate_(row.decidedAt)) > 30 * 86400000) return { ok: false, error: 'This download link has expired. Please ask again.' };
  return { ids: String(row.ids || '').split(',').filter(String), name: row.name };
}

// ---------- Feature switches (step 33) ----------
// Each function of a wedding app can be switched on or off. Root Moment itself is always on.
// Three levels: PicGrades' master switches ('allowed', by plan — set later from the admin side) → the photographer and the couple ('features').
// A function PicGrades has not allowed is 'locked': nobody else can switch it on.
var FEATURE_KEYS = ['findme', 'reel', 'post', 'upload', 'notes', 'hearts', 'download', 'share', 'install', 'sameTime', 'films', 'filmOrder'];   // step 138: films = the Videos master switch; filmOrder off = shuffle
function jsonObj_(s) { try { var o = JSON.parse(String(s || '') || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
/** on / off / locked for every function of this wedding. */
function featuresOf_(g) {
  var f = jsonObj_(g.features), a = jsonObj_(g.allowed), out = {}, basic = planOf_(g).plan === 'basic';
  FEATURE_KEYS.forEach(function (k) { out[k] = a[k] === 'off' || (basic && TRIAL_EXTRAS.indexOf(k) > -1) ? 'locked' : f[k] === 'off' ? 'off' : 'on'; });
  return out;
}
// ---------- After the free trial (step 65d) ----------
// A wedding made by signing up is a 30-day trial with everything on. After that it is the free basic gallery for a year
// (counted from when it was made): the photos, layouts, highlights, Root Moment, notes and hearts stay; the paid functions lock.
var TRIAL_EXTRAS = ['findme', 'reel', 'post', 'upload'];
function planOf_(g) {
  if (!g || g.plan !== 'trial') return { plan: g && g.plan || '' };
  var now = new Date(), ends = parseDate_(g.trialEnds), made = parseDate_(g.createdAt), day = 86400000;
  var basicEnds = made.getTime() > 0 ? new Date(made.getTime() + 365 * day) : null;
  var over = ends.getTime() > 0 && now > ends;
  return { plan: over ? 'basic' : 'trial', trialEnds: g.trialEnds || '', daysLeft: over ? 0 : Math.max(0, Math.ceil((ends - now) / day)),
    basicEnds: basicEnds ? fmt_(basicEnds) : '' };
}
function needFeature_(g, k) { if (featuresOf_(g)[k] !== 'on') throw new Error(k === 'findme' ? 'Find me is not on for this wedding.' : 'This function is not on for this wedding.'); }
function upgradeLink_() {
  var s = getSettings_();
  return String(s.upgradeUrl || '').trim() || (s.supportEmail ? 'mailto:' + String(s.supportEmail).trim() + '?subject=' + encodeURIComponent('Upgrade my wedding app') : 'https://picgrades-os.vercel.app/app/');
}
function saveFeatures_(g, input) {
  var want = typeof input === 'string' ? jsonObj_(input) : (input || {}), cur = jsonObj_(g.features), a = jsonObj_(g.allowed);
  FEATURE_KEYS.forEach(function (k) {
    if (!(k in want) || a[k] === 'off') return;   // locked ones stay as they are
    cur[k] = String(want[k]) === 'off' ? 'off' : 'on';
  });
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', g._row, { features: JSON.stringify(cur) }); g.features = JSON.stringify(cur);
  return { features: featuresOf_(g) };
}
/** Couple link: switch functions on or off. */
function coupleFeatures_(p) { return saveFeatures_(coupleGallery_(p), p.features); }
/** Photographer (logged in, own studio only) or PicGrades staff: switch functions on or off. */
function setFeatures_(p, user) { var x = staffGallery_(p.g, user); return saveFeatures_(x.g, p.features); }

/** Step 112: PicGrades (admin) turns the Advanced editor on or off for a wedding's couple and photographer (off unless turned on). */
function setAdvanced_(p, user) {
  var g = findGallery_(p.g); if (!g) throw new Error('Gallery not found.');
  var on = p.on === true || p.on === 'on' || p.on === 'true';
  ensureTab_('Galleries', GALLERY_COLUMNS); updateRowByNumber_('Galleries', g._row, { advanced: on ? 'on' : '' });
  return { ok: true, advanced: on };
}
/** PicGrades (admin): master switches by plan. A function set 'off' here is locked for the couple and the photographer. */
function setAllowed_(p, user) {
  var g = findGallery_(p.g); if (!g) throw new Error('Gallery not found.');
  var want = typeof p.allowed === 'string' ? jsonObj_(p.allowed) : (p.allowed || {}), cur = jsonObj_(g.allowed);
  FEATURE_KEYS.forEach(function (k) { if (k in want) { if (String(want[k]) === 'off') cur[k] = 'off'; else delete cur[k]; } });
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', g._row, { allowed: JSON.stringify(cur) }); g.allowed = JSON.stringify(cur);
  return { features: featuresOf_(g), allowed: cur };
}

// ---------- Control Panel (step 34) ----------
// The gear in the app's bottom bar opens the Control Panel for PicGrades, the photographer and the couple (guests never see it).
// It holds the wedding's look (theme + Hub layout) and the function switches. Whoever changes something last wins.
function lookId_(v) { v = String(v || '').trim().toLowerCase(); return /^[a-z0-9-]{1,40}$/.test(v) ? v : ''; }
function saveLook_(g, p) {
  var out = {};
  if ('theme' in p) out.theme = lookId_(p.theme);
  if ('layout' in p) out.layout = lookId_(p.layout);
  if ('pages' in p) { var cur = pagesOf_(g.pages), want = pagesOf_(p.pages); Object.keys(want).forEach(function (k) { cur[k] = want[k]; }); out.pages = JSON.stringify(cur); }
  if (/^cv-/.test(out.layout || '') && !canvasFor_(g, out.layout)) return { ok: false, error: 'That layout is not available for this wedding.' };   // step 77
  if ('custom' in p) { var c = customOf_(p.custom); if (!c.blocks.length && !c.story) return { ok: false, error: 'Your Hub has no cards yet.' }; out.custom = JSON.stringify(c); }
  if ('version' in p) {   // step 76: keep (or forget) the couple's version of one layout
    var v = typeof p.version === 'string' ? jsonObj_(p.version) : (p.version || {}), vid = lookId_(v.id);
    if (!vid || vid === 'custom') return { ok: false, error: 'Choose a layout first.' };
    var all = versionsOf_(g.hubVersions);
    if (v.custom) { var vc = customOf_(v.custom); if (!vc.blocks.length && !vc.story) return { ok: false, error: 'Your Hub has no cards yet.' }; vc.base = vid; all[vid] = vc; } else delete all[vid];
    if (Object.keys(all).length > VERSIONS_MAX) return { ok: false, error: 'Too many saved layouts. Start one again to make room.' };
    out.hubVersions = JSON.stringify(all);
  }
  if ('films' in p) out.films = JSON.stringify(filmsOf_(p.films));   // step 111: the couple's films (YouTube / Shorts / Drive), played one after another
  if ('logo' in p) {   // step 99d: the couple's own logo ('' = remove it)
    var lg = String(p.logo || '');
    if (lg && !/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(lg)) return { ok: false, error: 'The logo must be a PNG, WebP or JPEG picture.' };
    if (lg.length > LOGO_MAX) return { ok: false, error: 'That logo is too big. Try a smaller picture.' };
    out.logo = lg;
  }
  if (!('theme' in out) && !('layout' in out) && !('pages' in out) && !('custom' in out) && !('hubVersions' in out) && !('logo' in out) && !('films' in out)) return { ok: false, error: 'Choose a theme, a layout or a page style.' };
  out.updatedAt = fmt_(new Date());
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', g._row, out);
  return { theme: 'theme' in out ? out.theme : lookId_(g.theme), layout: 'layout' in out ? out.layout : lookId_(g.layout), pages: pagesOf_('pages' in out ? out.pages : g.pages), custom: customOf_('custom' in out ? out.custom : g.custom),
    versions: versionsOf_('hubVersions' in out ? out.hubVersions : g.hubVersions), films: filmsOf_('films' in out ? out.films : g.films), logoUrl: logoUrlOf_('pages' in out ? out.pages : g.pages, 'logo' in out ? out.logo : g.logo) };
}
/** Step 111: a clean list of films — at most 12, each { k: 'yt' | 'drive', id, sh: 1 for a Short }. */
function filmsOf_(v) {
  var a = v; if (typeof a === 'string') { try { a = JSON.parse(a || '[]'); } catch (e) { a = []; } }
  // step 138: k 'rm' = a guest video from Root Moment (approved; played through /api/stream); off = switched off in Control Panel › Videos
  return (Array.isArray(a) ? a : []).filter(function (f) { return f && (f.k === 'yt' && /^[A-Za-z0-9_-]{6,20}$/.test(String(f.id)) || (f.k === 'drive' || f.k === 'rm') && /^[A-Za-z0-9_-]{20,80}$/.test(String(f.id))); })
    .slice(0, 12).map(function (f) { var o = { k: f.k, id: String(f.id) }; if (f.k === 'yt' && f.sh) o.sh = 1; if (f.off) o.off = 1; return o; });
}
var LOGO_MAX = 45000;   // a Sheet cell holds 50,000 characters
/** The logo picture the app shows, or '' for initials / no logo. */
function logoUrlOf_(pages, logo) { var pg = pagesOf_(pages); return pg.logo === 'image' && /^data:image\//.test(String(logo || '')) ? String(logo) : ''; }
// Story photos (step 56): the couple or the photographer chooses which photos the story shows: cover photos (up to 15),
// the bride's and the groom's portraits (the varmala moment) and 10–15 highlights for each event. Nothing is guessed:
// until something is chosen, the story leaves that part out. Couple link or staff login (the wedding's photographer / PicGrades).
var STORY_MAX = 15, HL_MAX = 40, RM_MAX = 10;   // HL_MAX (step 72): event highlights, up to 40 on a demo wedding (others choose 10–15 in the app)
function picksOf_(v) {
  var o = v; if (typeof o === 'string') { try { o = JSON.parse(o || '{}'); } catch (e) { o = {}; } }
  o = o || {};
  var id = function (x) { x = String(x || ''); return /^[A-Za-z0-9_-]{3,120}$/.test(x) ? x : ''; };
  var list = function (a, max) { var out = []; (Array.isArray(a) ? a : []).forEach(function (x) { x = id(x); if (x && out.indexOf(x) < 0 && out.length < (max || STORY_MAX)) out.push(x); }); return out; };
  var hl = {}, n = 0;
  Object.keys(o.hl || {}).forEach(function (k) { var ids = list(o.hl[k], HL_MAX), name = String(k).slice(0, 80); if (ids.length && n < 40) { hl[name] = ids; n++; } });
  return { cover: list(o.cover), bride: id(o.bride), groom: id(o.groom), hl: hl, wh: list(o.wh), welcome: id(o.welcome), rm: list(o.rm, RM_MAX) };   // rm (step 145): the moments the couple chose for Moments (Root Moment)   // welcome (step 63c): the full-length couple photo of the guest welcome   // wh: Wedding Highlights (step 63a) — 10–15 photos of the whole wedding, the public ones
}
/** Couple link or staff login: save the story photos (the whole choice at once; only photos of this wedding are kept). */
function storyPicks_(p) {
  // step 159: the owner (signed in) may choose the 15 photos while the wedding is still a Draft; everyone else only once published
  var d = findGallery_(p.g), g = d && d.status === 'Draft' && privileged_(d, p) === 'staff' ? d : publishedGallery_(p.g);
  if (!privileged_(g, p)) throw new Error('Only the couple or the photographer can choose the story photos.');
  var m = loadManifest_(g), all = {}, evs = {};
  allPhotoIds_(m).forEach(function (x) { all[x] = true; });
  (m.events || []).forEach(function (e) { evs[e.name] = {}; e.photos.forEach(function (ph) { evs[e.name][ph.id] = true; }); });
  var want = picksOf_(p.picks), hl = {};
  if (p.only === 'wh') { var keep = picksOf_(g.storyPicks); keep.wh = want.wh; want = keep; }   // step 162: the setup walkthrough saves only the 15 photos, keeping the other picks
  Object.keys(want.hl).forEach(function (k) { if (evs[k]) { var ids = want.hl[k].filter(function (x) { return evs[k][x]; }); if (ids.length) hl[k] = ids; } });
  var out = { cover: want.cover.filter(function (x) { return all[x]; }), bride: all[want.bride] ? want.bride : '', groom: all[want.groom] ? want.groom : '', hl: hl, wh: want.wh.filter(function (x) { return all[x]; }), rm: want.rm.filter(function (x) { return all[x]; }), welcome: all[want.welcome] ? want.welcome : '' };
  ensureTab_('Galleries', GALLERY_COLUMNS);
  var patchSP = { storyPicks: JSON.stringify(out), updatedAt: fmt_(new Date()) }, before = picksOf_(g.storyPicks);
  if ((out.bride !== before.bride || out.groom !== before.groom) && g.facesFileId) { try { patchSP.couplePhotos = JSON.stringify(couplePhotosOf_(readFacesFile_(g), out)); } catch (e) {} }   // step 146: new varmala portrait → find the couple again
  updateRowByNumber_('Galleries', g._row, patchSP);
  var cpo = patchSP.couplePhotos ? jsonObj_(patchSP.couplePhotos) : null;
  return cpo ? { story: out, couplePhotos: { bride: (cpo.bride || []).slice(0, 60), groom: (cpo.groom || []).slice(0, 60), both: (cpo.both || []).slice(0, 40) } } : { story: out };
}
// The wedding's photographer (step 42): shown as "Photographed by", on the photographer page and in the Hub.
// Empty = the studio of the order. Set in the app's Control Panel by PicGrades or the wedding's photographer.
var PHOTOGRAPHER_FIELDS = { name: 60, instagram: 40, website: 120, phone: 24, email: 80, city: 60, about: 400 };
function photographerOf_(v) {
  var o = typeof v === 'string' ? jsonObj_(v) : (v || {}), out = {};
  Object.keys(PHOTOGRAPHER_FIELDS).forEach(function (k) { var s = String(o[k] == null ? '' : o[k]).trim().slice(0, PHOTOGRAPHER_FIELDS[k]); if (s) out[k] = s; });
  if (out.instagram) { var m = out.instagram.match(/instagram\.com\/([A-Za-z0-9._]+)/); out.instagram = (m ? m[1] : out.instagram).replace(/^@/, '').replace(/[^A-Za-z0-9._]/g, '').slice(0, 30); if (!out.instagram) delete out.instagram; }
  if (out.website && !/^https?:\/\//i.test(out.website)) out.website = 'https://' + out.website;
  if (out.website && !/^https?:\/\/[^\s<>"]+\.[^\s<>"]+$/i.test(out.website)) delete out.website;
  if (out.phone) { out.phone = out.phone.replace(/-/g, ' ').replace(/[^0-9+ ]/g, '').replace(/ +/g, ' ').trim(); if (!out.phone) delete out.phone; }
  if (out.email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(out.email)) delete out.email;
  return out;
}
/** PicGrades staff or the wedding's photographer: who photographed it, and (PicGrades only) whether PicGrades' name shows. */
function setPhotographer_(p, user) {
  var x = staffGallery_(p.g, user), patch = {};
  if ('photographer' in p) patch.photographer = JSON.stringify(photographerOf_(p.photographer));
  if ('credit' in p) { if (!isStaff_(user)) throw new Error('Only PicGrades can change this.'); patch.credit = /^(off|no|false|0)$/i.test(String(p.credit)) ? 'off' : ''; }
  if (!Object.keys(patch).length) return { ok: false, error: 'Nothing to change.' };
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', x.g._row, patch);
  var g = Object.assign({}, x.g, patch);
  return { photographer: photographerOf_(g.photographer), credit: String(g.credit || '').toLowerCase() !== 'off', studio: x.g.companyName || '' };
}
// Demo wedding (step 39): anyone with the link gets the Control Panel to try every setting; their changes stay on their own phone.
function isDemo_(g) { return /^(yes|true|1|on)$/i.test(String(g.demo || '').trim()); }
/** Photographer (own studio) or PicGrades staff: make this wedding a demo, or a normal wedding again. */
function setDemo_(p, user) {
  var x = staffGallery_(p.g, user), on = /^(yes|true|1|on)$/i.test(String(p.on));
  ensureTab_('Galleries', GALLERY_COLUMNS);
  updateRowByNumber_('Galleries', x.g._row, { demo: on ? 'yes' : '' });
  return { demo: on };
}
// The wedding's own Hub (step 44): cards placed on the grid in the app's Hub editor. Only known cards and whole numbers are kept.
var HUB_BLOCKS = ['hero', 'findme', 'reel', 'post', 'upload', 'install', 'review', 'events', 'loved', 'notes', 'studio', 'x-world', 'x-journey', 'x-chapter'];   // x-…: experience cards (step 57)
// the words / photos / choices a couple sets on a card (step 57): short texts, photo ids, small numbers — nothing else is kept
function cardSet_(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  var out = {}, n = 0;
  Object.keys(o).slice(0, 40).forEach(function (k) {
    if (!/^[a-z][a-z0-9]{0,15}$/i.test(k) || n >= 30) return;
    var v = o[k];
    if (typeof v === 'number' && isFinite(v)) { out[k] = Math.max(-1000, Math.min(1000, Math.round(v))); n++; }
    else if (typeof v === 'string') { v = v.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 200); if (v) { out[k] = v; n++; } }
  });
  return n ? out : null;
}
// the Hub's colours (step 57): a ready palette by name, or four #rrggbb colours
function paletteOf_(p) {
  if (!p || typeof p !== 'object') return null;
  var id = String(p.id || ''); if (!/^[a-z0-9-]{1,20}$/.test(id)) return null;
  var out = { id: id };
  ['bg', 'ink', 'acc', 'acc2'].forEach(function (k) { if (/^#[0-9a-f]{6}$/i.test(String(p[k] || ''))) out[k] = String(p[k]); });
  return out;
}
var HUB_COLS = { phone: 4, tall: 8, wide: 12 };
function customOf_(v) {
  var o = typeof v === 'string' ? jsonObj_(v) : (v || {}), out = { blocks: [] };
  (Array.isArray(o.blocks) ? o.blocks : []).slice(0, 24).forEach(function (b) {
    if (!b || HUB_BLOCKS.indexOf(String(b.block)) < 0) return;
    var x = { block: String(b.block), variant: /^[a-z0-9-]{1,24}$/.test(String(b.variant || '')) ? String(b.variant) : '' , pos: {} };
    Object.keys(HUB_COLS).forEach(function (s) {
      var p = b.pos && b.pos[s]; if (!Array.isArray(p) || p.length !== 4) return;
      var n = p.map(function (v) { return Math.round(Number(v)); });
      if (n.some(function (v) { return !(v >= 0); }) || n[2] < 1 || n[3] < 1 || n[0] + n[2] > HUB_COLS[s] || n[3] > 12 || n[1] > 200) return;
      x.pos[s] = n;
    });
    if (Array.isArray(b.hide)) x.hide = b.hide.filter(function (s) { return s in HUB_COLS; });
    var st = cardSet_(b.set); if (st) x.set = st;
    out.blocks.push(x);
  });
  if (o.base && /^[a-z0-9-]{1,40}$/.test(String(o.base))) out.base = String(o.base);
  var pal = paletteOf_(o.palette); if (pal) out.palette = pal;
  // a Story Hub (step 54): which story, its sections (shown / hidden, order), the floating Find me, the icon bar and reworded headings
  var st = o.story;
  if (st && STORY_KINDS.indexOf(st.kind) > -1) {
    var key = /^[a-z0-9-]{1,32}(:\d{1,3})?$/, texts = {}, n = 0;
    var cvKey = /^[A-Za-z0-9_-]{1,40}$/, isCv = st.kind === 'canvas', isNt = /^nt-/.test(st.kind);   // 1 Dec: a new template's words are w0, w1 …   // step 106: a canvas template's words and parts are named by its part ids
    Object.keys(st.texts || {}).forEach(function (k) { var v = String(st.texts[k] || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 120); if ((isCv ? cvKey.test(k) : isNt ? /^w\d{1,3}$/.test(k) : key.test(k) && k.indexOf(':') > 0) && v && n < 60) { texts[k] = v; n++; } });
    out.story = { kind: st.kind, findme: ['left', 'right', 'off'].indexOf(st.findme) > -1 ? st.findme : 'right', bar: st.bar === 'on' ? 'on' : 'off', texts: texts,
      sections: (Array.isArray(st.sections) ? st.sections : []).slice(0, 40).filter(function (q) { return q && (isCv ? cvKey.test(String(q.k)) : key.test(String(q.k)) && String(q.k).indexOf(':') < 0); }).map(function (q) { return { k: String(q.k), on: q.on !== false }; }) };
    tplTune_(st, out.story);
    if (isNt && st.header && ['left', 'center', 'right'].indexOf(String(st.header.logo)) > -1) out.story.header = { logo: String(st.header.logo) };   // step 134: More › Logo (where the logo sits in the top bar)
    if (isCv && st.fonts && typeof st.fonts === 'object') { var fo = {}; ['head', 'body'].forEach(function (k) { if (CANVAS_FONTS.indexOf(String(st.fonts[k])) > -1) fo[k] = String(st.fonts[k]); }); if (Object.keys(fo).length) out.story.fonts = fo; }   // step 108
    if (isCv && Array.isArray(st.add)) {   // step 107: parts added from other templates' design kits (which part, from which template, after which part)
      var seen = {}, add = st.add.slice(0, 8).filter(function (a) { return a && /^x\d{1,2}$/.test(String(a.id)) && !seen[a.id] && (seen[a.id] = 1) && lookId_(a.from) && cvKey.test(String(a.sec)) && (!a.after || cvKey.test(String(a.after))); })
        .map(function (a) { return { id: String(a.id), from: lookId_(a.from), sec: String(a.sec), after: a.after ? String(a.after) : '' }; });
      if (add.length) out.story.add = add;
    }
    out.blocks = [];
  }
  return out;
}
// Step 76: the Template Studio's Story (c1–c5) and Minimal (g1–g3) templates. What the couple changed in the Template editor:
// photos (slot → one of the wedding's photo ids), colours (light / dark), hidden parts, motion, the names and the date line.
var STORY_KINDS = ['living', 'editorial', 'c1', 'c2', 'c3', 'c4', 'c5', 'g1', 'g2', 'g3', 'canvas', 'c1i', 'c2i', 'c3i', 'c4i', 'c5i', 'g1i', 'g2i', 'g3i',   // step 115: Gemini's iPhone versions
  'nt-v1r', 'nt-v7r', 'nt-v8r', 'nt-v9r', 'nt-g1', 'nt-g2', 'nt-g3', 'nt-g4', 'nt-g5', 'nt-g6', 'nt-g7', 'nt-w1', 'nt-w2', 'nt-w3'];   // 1 Dec: the 14 new templates
var TPL_COLOURS = ['bg', 'ink', 'acc', 'acc2', 'card', 'sea', 'band'];   // band (step 158): a template's contrast bands and scrolls
function tplTune_(st, out) {
  if (out.kind === 'canvas' && st.doc) out.doc = canvasDoc_(st.doc);   // step 77 (step 103: a ready canvas template keeps only the couple's choices, no doc)
  // step 103: "Try your photos" — every template keeps the couple's choices: photos per spot, colours, hidden parts, motion, framing, names, date
  // each kind has its own spot names: Template Studio s12 / e3; Living Story & Editorial cover-0 / ev-1-2 / bride / groom; canvas part ids (bg-<section> for a background)
  var SLOT = /^nt-/.test(out.kind) ? /^(hero|ev-\d{1,2}|p\d{1,3})$/ : /^[cg]\di?$/.test(out.kind) ? /^[se]\d{1,3}$/ : out.kind === 'canvas' ? /^[A-Za-z0-9_-]{1,40}$/ : /^(cover-\d{1,2}|ev-\d{1,2}-\d{1,2}|bride|groom)$/;
  var PART = out.kind === 'canvas' ? /^[A-Za-z0-9_-]{1,40}$/ : /^[a-z0-9-]{1,40}$/;
  var photos = {}, n = 0;
  Object.keys(st.photos || {}).forEach(function (k) { var id = String(st.photos[k] || ''); if (SLOT.test(k) && /^[A-Za-z0-9_-]{2,120}$/.test(id) && n < 80) { photos[k] = id; n++; } });
  if (n) out.photos = photos;
  var colors = {};
  ['light', 'dark'].forEach(function (m) { var c = (st.colors || {})[m] || {}, o = {}; TPL_COLOURS.forEach(function (k) { if (/^#[0-9a-fA-F]{3,8}$/.test(String(c[k] || ''))) o[k] = String(c[k]); }); if (Object.keys(o).length) colors[m] = o; });
  if (Object.keys(colors).length) out.colors = colors;
  var hide = (Array.isArray(st.hide) ? st.hide : []).map(String).filter(function (k) { return PART.test(k); }).slice(0, 80);
  if (hide.length) out.hide = hide;
  if (st.motion === 'off' || (st.motion === 'calm' && out.kind === 'canvas')) out.motion = String(st.motion);   // step 109: Calm (canvas)
  var frame = {}, fn = 0;   // step 79: photos moved inside their holder / zoomed { slot: { fx, fy, z } }
  Object.keys(st.frame || {}).forEach(function (k) { var f = (st.frame || {})[k]; if (!SLOT.test(k) || !f || typeof f !== 'object' || fn >= 80) return;
    frame[k] = { fx: Math.max(0, Math.min(100, Math.round(+f.fx || 0))), fy: Math.max(0, Math.min(100, Math.round(+f.fy || 0))), z: Math.max(1, Math.min(3, Math.round((+f.z || 1) * 100) / 100)) }; fn++; });
  if (fn) out.frame = frame;
  ['names', 'date'].forEach(function (k) { var v = String(st[k] || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, k === 'names' ? 60 : 80); if (v) out[k] = v; });
  return out;
}
// every layout's saved version (only the couple / photographer / PicGrades see these)
var VERSIONS_MAX = 40;
function versionsOf_(v) {
  var o = typeof v === 'string' ? jsonObj_(v) : (v || {}), out = {};
  Object.keys(o).slice(0, VERSIONS_MAX).forEach(function (id) { if (lookId_(id) !== id || id === 'custom') return; var c = customOf_(o[id]); if (c.story || c.blocks.length) { c.base = id; out[id] = c; } });
  return out;
}
// the photos chosen for the Hub's template are part of its look: guests see them (like the cover photos)
function hubPhotos_(g) {
  var lay = lookId_(g.layout);
  if (/^cv-/.test(lay)) { var cv = canvasFor_(g, lay); return cv ? canvasPhotoIds_(cv.doc) : []; }   // step 77: photos picked one by one in a free-canvas layout
  var c = customOf_(g.custom), ph = (lay === 'custom' && c.story && c.story.photos) || {};
  if (lay === 'custom' && c.story && c.story.doc) return canvasPhotoIds_(c.story.doc);
  return Object.keys(ph).map(function (k) { return ph[k]; });
}
// Page styles (step 36): which style each page uses. Only known pages and styles are kept.
var PAGE_STYLES = { event: ['collage', 'mosaic', 'grid'], events: ['cards', 'shapes', 'carousel', 'mosaic'], viewer: ['live', 'classic'], header: ['right', 'left', 'center'], hdrmode: ['scroll', 'fixed', 'auto'], logo: ['mono', 'image', 'none'], comments: ['below', 'typing', 'off'], watermark: ['off', 'on'], modeside: ['right', 'left'] };   // header: where the couple's logo sits (step 44)   // events: the list of all events (step 37)
function pagesOf_(v) {
  var o = typeof v === 'string' ? jsonObj_(v) : (v || {}), out = {};
  Object.keys(PAGE_STYLES).forEach(function (k) { if (PAGE_STYLES[k].indexOf(String(o[k])) > -1) out[k] = String(o[k]); });
  if (typeof o.wmtext === 'string') out.wmtext = o.wmtext.replace(/[<>"\u0000-\u001f]/g, '').trim().slice(0, 40);   // the watermark words (step 48)
  return out;
}
/** Couple link: change the wedding's look. */
function coupleLook_(p) { return saveLook_(coupleGallery_(p), p); }
/** Step 104: "Start fresh" — this wedding's saved designs go: template choices, its own Hub, Advanced-editor copies (marked deleted, not erased).
 *  The theme, photos, events, words and everything else stay. Only for the couple link, its photographer or PicGrades. */
function coupleFreshStart_(p) { return freshStartOf_(coupleGallery_(p)); }
function freshStart_(p, user) { return freshStartOf_(staffGallery_(p.g, user).g); }
function freshStartOf_(g) {
  updateRowByNumber_('Galleries', g._row, { layout: '', custom: '', hubVersions: '' });
  var n = 0, now = fmt_(new Date());
  canvasRows_().forEach(function (r) { if (r.kind === 'layout' && r.scope === 'wedding' && String(r.galleryId) === String(g.galleryId) && String(r.status) !== 'deleted') { updateRowByNumber_('Canvas', r._row, { status: 'deleted', updatedAt: now }); n++; } });
  return { ok: true, layout: '', custom: customOf_(''), versions: {}, removed: n };
}
/** Photographer (own studio only) or PicGrades staff: change the wedding's look. */
function setLook_(p, user) { var x = staffGallery_(p.g, user); return saveLook_(x.g, p); }
/** Logged in: who you are for this wedding — 'picgrades' (staff) or 'photographer' (its own studio). Anyone else gets an error. */
function myRole_(p, user) {
  var x = staffGallery_(p.g, user), role = String(user.role || '').toLowerCase();
  return { role: isStaff_(user) ? 'picgrades' : 'photographer', canLock: role === 'admin', name: user.name || '', companyName: x.g.companyName || '',
    features: featuresOf_(x.g), allowed: jsonObj_(x.g.allowed), theme: lookId_(x.g.theme), layout: lookId_(x.g.layout), pages: pagesOf_(x.g.pages),
    custom: customOf_(x.g.custom), photographer: photographerOf_(x.g.photographer), studio: x.g.companyName || '', credit: String(x.g.credit || '').toLowerCase() !== 'off' };
}

/** Public: photo bytes for the reel maker when the phone cannot read Drive photos directly.
 *  Only photos of a published gallery; at most 4 per call and 150 per device per hour. */
function photoData_(p) {
  var g = findGallery_(p.g), tryIds = g ? demoTryIds_(g.galleryId) : null, open = openTo_(g, p);   // step 70: + the demo wedding's try-it photos
  if (!tryIds && !open) return { ok: false, error: 'This gallery is not available.' };
  var device = String(p.device || '').slice(0, 40);
  if (device.length < 8) return { ok: false, error: 'Missing details.' };
  var ids = {};
  if (open) { var m = loadManifest_(g); if (gatedFor_(g, p)) ids = guestSees_(g, m, p).ids; else allPhotoIds_(m).forEach(function (id) { ids[id] = true; }); }   // step 63b
  if (tryIds) Object.keys(tryIds).forEach(function (id) { ids[id] = true; });
  var want = (p.ids || []).slice(0, 4).filter(function (id) { return ids[id]; });
  var cache = CacheService.getScriptCache(), key = 'pd:' + g.galleryId + ':' + device, used = Number(cache.get(key) || 0);
  if (used + want.length > 150) return { ok: false, error: 'Too many photos for now. Please try again in an hour.' };
  if (!limitOk_('pdg:' + g.galleryId, 1500, 3600)) return { ok: false, error: 'This gallery is very busy. Please try again in a little while.' };   // ≈6,000 photos an hour for the whole wedding
  cache.put(key, String(used + want.length), 3600);
  var out = {};
  want.forEach(function (id) {
    try {
      var r = UrlFetchApp.fetch('https://lh3.googleusercontent.com/d/' + id + '=w1080', { muteHttpExceptions: true, followRedirects: true });
      if (r.getResponseCode() === 200) out[id] = 'data:' + (r.getBlob().getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(r.getBlob().getBytes());
    } catch (e) {}
  });
  return { images: out };
}

/** Public: faces of a gallery for "Find me" (the selfie never leaves the guest's phone). */
/** Public: Find me. The phone reads the guest's selfie and sends only that one face code; matching happens here,
 *  so nobody can download the face codes of everyone in the wedding. Returns photo ids only. */
var FACE_SURE = 0.5, FACE_MAYBE = 0.58;
// Step 60: stricter rules for guests (the couple and the photographer keep the rules above, with "Maybe you").
// A guest is let in only when: every face counted is very close (0.42, Settings "findmeLimit"), the selfie is clearly ONE person
// (the closest faces are not two different people, as with brothers), and at least 3 photos match (Settings "findmeMin").
// 1 or 2 close photos = a "close match": nothing is shown; the guest may leave an email and the couple approves.
var FACE_GUEST = 0.45, FACE_GUEST_MIN = 3, FACE_TIGHT = 0.08, FACE_BAND = 0.12, FACE_OTHER = 0.55;   // step 182: 0.42 → 0.45 (several selfie shots must agree)
function guestFaceRules_() {
  var st = getSettings_(), lim = Number(st.findmeLimit), min = Number(st.findmeMin);
  return { lim: lim >= 0.3 && lim <= 0.55 ? lim : FACE_GUEST, min: min >= 1 && min <= 10 ? Math.round(min) : FACE_GUEST_MIN };
}
function faceDist_(a, b, stop) {
  var t = 0; for (var i = 0; i < 128; i++) { var d = a[i] - b[i]; t += d * d; if (stop && t > stop * stop) return 1e9; }
  return Math.sqrt(t);
}
function findFaces_(p) {
  var g = faceGallery_(p.g), device = String(p.device || '').slice(0, 40);
  if (device.length < 8) return { ok: false, error: 'Missing details.' };
  if (!privileged_(g, p)) needFeature_(g, 'findme');   // step 65d: the server refuses too, not only the button
  if (!limitOk_('ff:' + device, 20, 3600) || !limitOk_('ffg:' + g.galleryId, 1500, 3600)) return { ok: false, error: 'Too many searches for now. Please try again in an hour.' };
  // Step 45: guests need their name + mobile first, and get one search per mobile number (the couple and staff search freely)
  var guest = null;
  if (!privileged_(g, p)) {
    guest = guestFor_(g, p);
    // Restore this signed-in guest's own saved result, but never look it up by phone number.
    var done = foundRow_(g, guest.guestId), used = guestSearches_(g, guest.guestId);
    if (done && !p.again) { var back = foundOut_(done, true); back.left = Math.max(0, GUEST_SEARCH_MAX - used.length); return withItems_(g, back); }
    // step 183: 3 searches per guest in total (the couple or PicGrades can reset them in "Found with Find me")
    if (used.length >= GUEST_SEARCH_MAX) return { sure: [], maybe: [], limit: true, left: 0, canAsk: true, photos: 0 };
    if (p.again) used.forEach(function (x) { if (x.status === 'ok' || x.status === 'close') updateRowByNumber_('FindMe', x._row, { status: 'replaced' }); });
  }
  var f = readFacesFile_(g), scale = f.scale || 250, codes = selfieCodes_(p), me = codes[0];   // step 182: up to 6 codes of one selfie
  if (!me) return { ok: false, error: 'The face could not be read. Please try again.' };
  // step 183: the couple, the photographer and PicGrades get the same smart matching as guests (what you test is what a guest gets)
  return withItems_(g, guestFind_(g, f, scale, codes, guest));
}
var GUEST_TRIES_BEFORE_HELP = 2, GUEST_SEARCH_MAX = 3;
/** step 183: this guest's counted searches (a reset by the couple or PicGrades turns them into 'reset …' and they stop counting). */
var SEARCH_STATUSES = ['ok', 'close', 'none', 'unclear', 'replaced'];
function guestSearches_(g, guestId) {
  ensureTab_('FindMe', FIND_COLUMNS);
  return readTable_('FindMe').filter(function (x) { return x.galleryId === g.galleryId && String(x.guestId || '') === String(guestId) && SEARCH_STATUSES.indexOf(x.status) >= 0; });
}
/** step 183 (couple or PicGrades staff): give a guest 3 new Find me searches. Their old result is cleared too. */
function resetFind_(p) {
  var g = findGallery_(p.g); if (!g) return { ok: false, error: 'This gallery is not available.' };
  var who = privileged_(g, p), staff = false;
  if (who !== 'couple' && p.token) { var u = authUser_(p.token); staff = !!(u && isStaff_(u)); }
  if (who !== 'couple' && !staff) return { ok: false, error: 'Only the couple can do this.' };
  var guestId = String(p.guestId || '').slice(0, 40); if (!guestId) return { ok: false, error: 'Missing guest.' };
  var n = 0;
  guestSearches_(g, guestId).forEach(function (x) { updateRowByNumber_('FindMe', x._row, { status: 'reset ' + x.status }); n++; });
  return { reset: n, left: GUEST_SEARCH_MAX };
}
function guestMisses_(g, phone) {
  var d = digits_(phone);
  return readTable_('FindMe').filter(function (x) { return x.galleryId === g.galleryId && digits_(x.phone) === d && (x.status === 'none' || x.status === 'unclear'); }).length;
}
/** step 63b: a gated guest's phone has no event photo lists, so Find me sends the found photos themselves. */
function withItems_(g, out) {
  if (guestPhotosOf_(g) !== 'findme' || !out || !(out.sure || []).length) return out;
  var map = photoMap_(loadManifest_(g));
  out.items = out.sure.map(function (id) { return map[id]; }).filter(Boolean);
  return out;
}
// Step 182: smarter Find me for guests. The phone sends up to 6 face codes of the same selfie (5 quick frames + 1 still).
//  · a wedding face is a direct match when at least 2 codes are within the guest limit (0.45, Settings "findmeLimit"),
//    or 1 code is within 0.38 (with only one code — older phones — the guest limit is enough);
//  · a person group adds its photos: a group the photographer checked by hand always; an automatic group only when it is
//    tight (its faces look alike, average ≤ 0.42) and at least 3 of its faces are direct matches;
//  · every photo an automatic group adds is checked again: if the face there is far from the selfie (> 0.55) it is left out
//    (a group the photographer checked by hand is trusted as it is);
//  · a selfie that lands in 2+ automatic groups (one person split in two) gets all of them, and the photographer sees
//    "Suggested: same person?" on the face reading page. Guests never change the groups.
var FACE_GUEST_SINGLE = 0.38, GROUP_TIGHT_MAX = 0.42, GROUP_DIRECT_MIN = 3, GROUP_RECHECK_MAX = 0.55, SUGGEST_MAX = 200;
function selfieCodes_(p) {
  var raw = Array.isArray(p.ds) ? p.ds.slice(0, 6) : [p.d], out = [];
  raw.forEach(function (c) { var v = faceBytes_(String(c || '')); if (v) out.push(v); });
  return out;
}
/** An automatic group is "tight" when its faces look alike (average distance between them ≤ 0.42). */
function groupTight_(f, grp, scale) {
  var vecs = [];
  (grp.faces || []).forEach(function (k) {
    if ((grp.out || []).indexOf(k) >= 0) return;
    var i = k.lastIndexOf(':'), ph = (f.photos || {})[k.slice(0, i)], fc = ph && (ph.f || [])[Number(k.slice(i + 1))];
    var v = fc && faceBytes_(fc[1]); if (v) vecs.push(v);
  });
  if (vecs.length > 40) vecs = vecs.slice(0, 40);   // enough to judge, and quick
  if (vecs.length < 2) return true;
  var sum = 0, cnt = 0;
  for (var a = 0; a < vecs.length; a++) for (var b = a + 1; b < vecs.length; b++) { sum += faceDist_(vecs[a], vecs[b]); cnt++; }
  return sum / cnt <= GROUP_TIGHT_MAX * scale;
}
/** Save "Suggested: same person?" pairs. Locked and read fresh, so a name the photographer saves at the same moment is never lost. */
function saveSuggestions_(g, groups) {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;
  try {
    var f = readFacesFile_(g), notSame = Array.isArray(f.notSame) ? f.notSame : [], changed = false;
    f.suggest = Array.isArray(f.suggest) ? f.suggest : [];
    for (var i = 0; i < groups.length; i++) for (var j = i + 1; j < groups.length; j++) {
      var a = String(groups[i].id || ''), b = String(groups[j].id || ''); if (!a || !b || a === b) continue;
      var pair = a < b ? [a, b] : [b, a]; if (notSame.indexOf(pair[0] + '|' + pair[1]) >= 0) continue;
      var s = f.suggest.filter(function (x) { return x.a === pair[0] && x.b === pair[1]; })[0];
      if (s) { s.count = (Number(s.count) || 1) + 1; changed = true; }
      else if (f.suggest.length < SUGGEST_MAX) { f.suggest.push({ a: pair[0], b: pair[1], count: 1 }); changed = true; }
    }
    if (changed) writeFacesFile_(g, f);
  } finally { lock.releaseLock(); }
}
/** Logged in (staff): "Not the same" on a suggested pair — never suggested again. */
function dismissSuggestion_(p, user) {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var x = staffGallery_(p.g, user), g = x.g;
    if (!g.facesFileId) return { ok: false, error: 'Read the faces first.' };
    var a = String(p.a || '').slice(0, 20), b = String(p.b || '').slice(0, 20);
    if (!/^p[a-z0-9]{2,16}$/.test(a) || !/^p[a-z0-9]{2,16}$/.test(b) || a === b) return { ok: false, error: 'Missing suggestion.' };
    var pair = a < b ? [a, b] : [b, a], f = readFacesFile_(g);
    f.notSame = Array.isArray(f.notSame) ? f.notSame : [];
    if (f.notSame.indexOf(pair[0] + '|' + pair[1]) < 0) f.notSame.push(pair[0] + '|' + pair[1]);
    f.suggest = (Array.isArray(f.suggest) ? f.suggest : []).filter(function (s) { return !(s.a === pair[0] && s.b === pair[1]); });
    writeFacesFile_(g, f);
    return { suggest: f.suggest, notSame: f.notSame };
  } finally { lock.releaseLock(); }
}
function guestFind_(g, f, scale, codes, guest) {
  var R = guestFaceRules_(), lim = R.lim * scale, single = (codes.length > 1 ? FACE_GUEST_SINGLE : R.lim) * scale;
  var scan = Math.max(lim, GROUP_RECHECK_MAX * scale), near = [], direct = {}, minD = {};
  Object.keys(f.photos || {}).forEach(function (pid) {
    (f.photos[pid].f || []).forEach(function (fc, k) {
      var x = faceBytes_(fc[1]); if (!x) return;
      var key = pid + ':' + k, best = 1e9, within = 0;
      for (var c = 0; c < codes.length; c++) { var d = faceDist_(codes[c], x, scan); if (d < best) best = d; if (d <= lim) within++; }
      minD[key] = best;
      var isDirect = within >= 2 || best <= single;
      if (isDirect) direct[key] = 1;
      if (best <= lim) near.push({ pid: pid, k: k, key: key, d: best, x: x, direct: isDirect });
    });
  });
  near.sort(function (a, b) { return a.d - b.d; });
  var out = { sure: [], maybe: [], photos: Object.keys(f.photos || {}).length };
  var row = function (status, ids, face, n) {
    if (!guest) return;   // step 183: staff / couple searches are not logged and do not count
    ensureTab_('FindMe', FIND_COLUMNS);
    appendRow_('FindMe', { at: fmt_(new Date()), galleryId: g.galleryId, phone: "'" + guest.phone, guestId: guest.guestId, name: guest.name, sure: ids.join(','), maybe: '', status: status, face: face || '',
      direct: n ? n.direct : 0, added: n ? n.added : 0, dropped: n ? n.dropped : 0 });
  };
  // step 60d: every miss is written down; after 2 the guest may ask the couple or the photographer for help
  var miss = function (why) { if (!guest) return out; row(why, [], ''); out.tries = guestMisses_(g, guest.phone); out.canAsk = out.tries >= GUEST_TRIES_BEFORE_HELP; out.left = Math.max(0, GUEST_SEARCH_MAX - guestSearches_(g, guest.guestId).length); return out; };
  var hits = near.filter(function (n) { return n.direct; });
  if (!hits.length) return miss('none');
  // one clear person: two faces of one photo block only when both are about as close as the best;
  // two different photos block only when their faces clearly belong to different people
  var d1 = hits[0].d, top = hits.filter(function (n) { return n.d <= d1 + FACE_BAND * scale; }).slice(0, 16);   // only the closest few, as before
  for (var i = 0; i < top.length; i++) for (var j = i + 1; j < top.length; j++) {
    var A = top[i], B = top[j];
    if (A.pid === B.pid) { if (A.d <= d1 + 0.04 * scale && B.d <= d1 + 0.04 * scale) { out.unclear = true; return miss('unclear'); } }
    else if (faceDist_(A.x, B.x) > FACE_OTHER * scale) { out.unclear = true; return miss('unclear'); }
  }
  var ids = [], have = {};
  hits.forEach(function (n) { if (!have[n.pid]) { have[n.pid] = 1; ids.push(n.pid); } });
  var stats = { direct: ids.length, added: 0, dropped: 0 };
  // person groups (step 73 + 181): from the 3 nearest direct matches, plus any automatic group the matches fall in
  var people = (Array.isArray(f.people) ? f.people : []).filter(function (q) { return !q.hide; });
  var groupOf = function (key) { return people.filter(function (q) { return (q.faces || []).indexOf(key) >= 0 && (q.out || []).indexOf(key) < 0; }); };
  var hitsIn = function (q) { var n = 0; (q.faces || []).forEach(function (k) { if (direct[k] && (q.out || []).indexOf(k) < 0) n++; }); return n; };
  var ok = function (q) { return !q.auto || (hitsIn(q) >= GROUP_DIRECT_MIN && groupTight_(f, q, scale)); };
  var use = [], used = {}, autos = [], seenAuto = {};
  hits.slice(0, 3).forEach(function (n) { groupOf(n.key).forEach(function (q) { if (!used[q.id] && ok(q)) { used[q.id] = 1; use.push(q); } }); });
  hits.forEach(function (n) { groupOf(n.key).forEach(function (q) { if (q.auto && !seenAuto[q.id]) { seenAuto[q.id] = 1; if (ok(q)) autos.push(q); } }); });
  // one person split into 2+ automatic groups that share no photo: the guest gets all of them; the photographer gets a suggestion
  var split = [], taken = {};
  autos.forEach(function (q) {
    var pids = (q.faces || []).filter(function (k) { return (q.out || []).indexOf(k) < 0; }).map(function (k) { return k.slice(0, k.lastIndexOf(':')); });
    if (pids.some(function (pid) { return taken[pid]; })) return;
    pids.forEach(function (pid) { taken[pid] = 1; }); split.push(q);
  });
  if (split.length >= 2) {
    split.forEach(function (q) { if (!used[q.id]) { used[q.id] = 1; use.push(q); } });
    if (guest) try { saveSuggestions_(g, split); } catch (e) {}
  }
  // every photo an automatic group adds is checked again against the guest's own selfie
  use.forEach(function (q) {
    (q.faces || []).forEach(function (k) {
      if ((q.out || []).indexOf(k) >= 0) return;
      var pid = k.slice(0, k.lastIndexOf(':')); if (have[pid] || !(f.photos || {})[pid]) return;
      // a group the photographer checked by hand is trusted as it is (side poses can look far from a front selfie)
      if (!q.auto || (minD[k] !== undefined && minD[k] <= GROUP_RECHECK_MAX * scale)) { have[pid] = 1; ids.push(pid); stats.added++; }
      else stats.dropped++;
    });
  });
  var face = hits[0].key;
  if (!guest) { out.sure = ids; return out; }   // staff / couple: everything found, no 3-photo minimum
  out.left = Math.max(0, GUEST_SEARCH_MAX - 1 - guestSearches_(g, guest.guestId).length);
  if (ids.length >= R.min) { row('ok', ids, face, stats); out.sure = ids; return out; }
  // a close match: the photos stay hidden; they are kept here for the couple to approve
  row('close', ids, face, stats);
  out.close = true; out.need = R.min;
  return out;
}
/** Public: where faces are in each photo (boxes only, no face codes) so the album maker keeps people in frame. */
function faceBoxes_(p) {
  var g = faceGallery_(p.g), f = readFacesFile_(g), out = {};
  var only = gatedFor_(g, p) ? guestSees_(g, loadManifest_(g), p).ids : null;   // step 63b
  Object.keys(f.photos || {}).forEach(function (pid) {
    if (only && !only[pid]) return; out[pid] = (f.photos[pid].f || []).map(function (fc) { return fc[0]; }); });
  return { boxes: out };
}
function faceGallery_(gid) {
  var g = findGallery_(gid);
  if (!openTo_(g)) throw new Error('This gallery is not available.');
  if (g.facesStatus !== 'Ready' && g.facesStatus !== 'Needs update') throw new Error('Face search is not ready for this gallery yet.');
  return g;
}
/** 128 numbers from a saved face code (base64 of 128 signed bytes). */
function faceBytes_(b64) {
  try { var b = Utilities.base64Decode(b64); if (b.length !== 128) return null; var o = new Array(128); for (var i = 0; i < 128; i++) o[i] = b[i] > 127 ? b[i] - 256 : b[i]; return o; }
  catch (e) { return null; }
}
/** Public (used by the video player on Vercel): is this an approved video of this gallery? */
function videoOk_(p) {
  var g = findGallery_(p.g);
  if (!openTo_(g, p)) return { ok: true, allowed: false };
  var id = String(p.id || '');
  if (gallerySummary_(g).posts.some(function (x) { return x.type === 'video' && x.fileId === id; })) return { allowed: true };
  // A review video is private: only the authenticated couple link may stream it for moderation.
  // Do not let a guest or a photographer's general gallery access bypass the approval step.
  if (privileged_(g, p) === 'couple') {
    ensureTab_('GuestPosts', POST_COLUMNS);
    var pending = readTable_('GuestPosts').some(function (x) {
      return x.galleryId === g.galleryId && x.fileId === id && x.type === 'video' && x.status === 'review';
    });
    if (pending) return { allowed: true, review: true };
  }
  return { allowed: false };
}

/** Counts requests in a time window (shared by everyone). false = over the limit. */
function limitOk_(key, max, seconds) {
  var c = CacheService.getScriptCache(), used = Number(c.get('lim:' + key) || 0);
  if (used >= max) return false;
  c.put('lim:' + key, String(used + 1), seconds);
  return true;
}
/** CacheService keeps at most 100 KB per value: big values are stored in pieces. */
function cachePutBig_(key, str, seconds) {
  var c = CacheService.getScriptCache(), size = 90000, n = Math.ceil(str.length / size);
  if (n > 40) return;   // too big to keep (over ~3.5 MB): read it fresh
  var all = {}; for (var i = 0; i < n; i++) all[key + ':' + i] = str.substr(i * size, size);
  all[key + ':n'] = String(n);
  try { c.putAll(all, seconds); } catch (e) {}
}
function cacheGetBig_(key) {
  var c = CacheService.getScriptCache(), n = Number(c.get(key + ':n') || 0);
  if (!n) return null;
  var keys = []; for (var i = 0; i < n; i++) keys.push(key + ':' + i);
  var got = c.getAll(keys), out = '';
  for (var k = 0; k < n; k++) { if (got[keys[k]] == null) return null; out += got[keys[k]]; }
  return out;
}
function cacheRemoveBig_(key) { CacheService.getScriptCache().remove(key + ':n'); }

/** Logged in: email the gallery link to the client (you press "Send to client"). */
function sendGallery_(p, user) {
  var x = staffGallery_(p.g, user), g = x.g, s = getSettings_();
  var to = normEmail_(p.to);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return { ok: false, error: 'Enter a valid email address.' };
  // step 61: the couple gets their own private link (/c/<id>/<key>) and the guest link to share
  var site = String(s.siteUrl || 'https://picgrades-os.vercel.app').replace(/\/+$/, ''), url = site + '/g/' + g.galleryId, mine = site + '/c/' + g.galleryId + '/' + coupleKey_(g);
  sendEmail_(to, 'Your wedding gallery is ready · ' + g.title, esc_(g.title),
    ['Your photos from <b>' + esc_(g.companyName) + '</b> are ready.',
     '<b>Your private couple link</b> (only for the two of you: it opens your Control Panel, all your photos and your guests\' requests):',
     '<a href="' + esc_(mine) + '" style="display:inline-block;background:#141413;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Open our wedding app</a>',
     '<span style="color:#777">' + esc_(mine) + '</span>',
     g.status === 'Draft' ? '<b>Check everything in your app, then tap Publish</b> (Control Panel, the gear). Until then guests see \u201cbeing prepared\u201d. After that, share the guest link.' : '',
     '<b>The guest link</b> (share it with family and friends: they find their own photos with <b>Find me</b>):',
     '<a href="' + esc_(url) + '" style="display:inline-block;background:#E9B44C;color:#141413;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Guest link</a>',
     '<span style="color:#777">' + esc_(url) + '</span>'], 'gallery-send', g.galleryId);
  var at = fmt_(new Date());
  updateRowByNumber_('Galleries', g._row, { sentAt: at, sentTo: to });
  return { sentAt: at, sentTo: to, url: url };
}

/** Run once from the editor (select authorizeDrive → Run) so the script may read Drive folders. */
function authorizeDrive() {
  Logger.log('Drive access OK. Gallery data folder: ' + manifestFolder_().getName());
  try { UrlFetchApp.fetch('https://lh3.googleusercontent.com/', { muteHttpExceptions: true }); Logger.log('Photo fetch access OK.'); } catch (e) { Logger.log('Photo fetch: ' + e); }
}

// =====================================================================
// 6. Email
// =====================================================================

function orderEmails_(o, c, before, after, s) {
  var details = [
    'Catalog: <b>' + esc_(o.catalogName) + '</b>',
    'Editing: ' + esc_(o.editingOptions),
    'Images: ' + o.numberOfImages + (o.cullingImages ? ' (to keep, out of ' + o.cullingImages + ' to cull)' : ''),
    'Delivery speed: ' + o.hours + ' hours',
    'Expected delivery: ' + esc_(o.deliveryDue),
    'B&amp;W: ' + esc_(o.bwPercent || '0') + '%',
    'Credits used: ' + o.creditsRedeemed,
    'Catalog link: ' + esc_(o.catalogLink),
    'Comments: ' + esc_(o.comments || '—')
  ];
  sendEmail_(o.email, 'New catalog order placed: ' + o.catalogName, 'Order received',
    ['Dear ' + esc_(o.fullName) + ',', 'We have received your order and will email you when it is complete.'].concat(details),
    'order-client', o.orderId);
  var admin = String(s.adminNotifyEmail || '').trim();
  if (admin) {
    sendEmail_(admin, 'New order by ' + c.companyName + ': ' + o.catalogName, 'New order · ' + esc_(c.companyName),
      [esc_(o.fullName) + ' · ' + esc_(o.email) + ' · ' + esc_(o.mobile)].concat(details).concat([
        'Quota before: total ' + before.total + ', used ' + before.used + ', balance ' + before.balance,
        'Quota after: total ' + after.total + ', used ' + after.used + ', balance ' + after.balance,
        'Rates: ' + c.perImageRate + ' per image, ' + c.cullingRate + ' culling'
      ]), 'order-admin', o.orderId);
  }
}

function sendEmail_(to, subject, title, lines, kind, relatedId) {
  var s = getSettings_();
  var replyTo = String(s.emailReplyTo || '').trim();   // step 172: e.g. support@picgrades.com; empty = no reply address
  var html = '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#141413">' +
    '<h2 style="font-weight:normal;font-family:Georgia,serif">' + title + '</h2>' +
    lines.map(function (l) { return '<p style="margin:6px 0">' + l + '</p>'; }).join('') +
    '<p style="color:#777;font-size:12px;margin-top:24px">' + (replyTo ? 'PicGrades · questions? Just reply to this email.' : 'PicGrades · automated email, please do not reply.') + '</p></div>';
  var result = 'sent', alias = emailAliasFor_(kind, s);
  if (alias) {   // step 172: receipts from accounts@, order mails from orders@; any problem → the normal Gmail sender below
    try { sendFromAlias_(alias, to, subject, html, replyTo); }
    catch (err) { alias = null; result = 'sent (alias failed: ' + String(err && err.message || err).slice(0, 80) + ')'; }
  }
  if (!alias) {
    try {
      var opts = { to: to, subject: subject, htmlBody: html, name: s.emailFromName || 'PicGrades Alerts' };
      if (replyTo) opts.replyTo = replyTo;
      MailApp.sendEmail(opts);
    } catch (err) {
      result = 'error: ' + (err && err.message || err);
    }
  }
  appendRow_('EmailLog', { sentAt: fmt_(new Date()), to: to, subject: subject, kind: kind, relatedId: relatedId, result: alias ? 'sent (' + alias.from + ')' : result });
  return /^sent/.test(result) ? 'sent' : result;   // step 119b: 'sent' or 'error: …'
}

// Step 172: which emails may go out from a picgrades.com address. Login codes and everything else never do,
// so nothing important depends on the picgrades.com account. Settings: emailFromAlias = on (empty/off = all from this Gmail),
// emailAccounts / emailOrders to change the addresses. Each must be a verified "Send mail as" address in this Gmail.
var EMAIL_ALIASES_ = [
  { test: /^(payment|receipt|invoice)/, key: 'emailAccounts', from: 'accounts@picgrades.com', name: 'PicGrades Accounts' },
  { test: /^order/, key: 'emailOrders', from: 'orders@picgrades.com', name: 'PicGrades Orders' }
];
function emailAliasFor_(kind, s) {
  if (!/^(on|yes|true|1)$/i.test(String(s.emailFromAlias || '').trim())) return null;
  for (var i = 0; i < EMAIL_ALIASES_.length; i++) {
    var a = EMAIL_ALIASES_[i];
    if (a.test.test(String(kind || ''))) {
      var from = String(s[a.key] || a.from).trim();
      return /^[^@\s]+@[^@\s]+$/.test(from) ? { from: from, name: a.name } : null;
    }
  }
  return null;
}
function mimeWord_(t) { return '=?UTF-8?B?' + Utilities.base64Encode(String(t), Utilities.Charset.UTF_8) + '?='; }
function sendFromAlias_(alias, to, subject, html, replyTo) {
  var head = ['From: ' + mimeWord_(alias.name) + ' <' + alias.from + '>', 'To: ' + to, 'Subject: ' + mimeWord_(subject),
    'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64'];
  if (replyTo) head.push('Reply-To: ' + replyTo);
  var body = Utilities.base64Encode(html, Utilities.Charset.UTF_8).replace(/(.{76})/g, '$1\r\n');
  Gmail.Users.Messages.send({ raw: Utilities.base64EncodeWebSafe(head.join('\r\n') + '\r\n\r\n' + body, Utilities.Charset.UTF_8) }, 'me');
}

function esc_(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// =====================================================================
// 7. Sheet helpers
// =====================================================================

function sheet_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error('Missing tab: ' + name);
  return sh;
}

/** All rows of a tab as objects keyed by the header row. Adds _row (sheet row number). */
// Step 59: the wedding rows and Settings are read on almost every request (opening a gallery, every Control Panel save).
// They are kept for a short time: in this request (TBL_MEMO) and for every request (the script cache, 2 / 5 minutes).
// Every write through updateRowByNumber_ / appendRow_ / keepRows_ / ensureColumns_ clears them at once;
// a change typed by hand into the Sheet shows within those minutes.
var TABLE_CACHE = { Galleries: 120, Settings: 300 };
var TBL_MEMO = {};
function tableChanged_(name) {
  if (!TABLE_CACHE[name]) return;
  delete TBL_MEMO[name];
  try { CacheService.getScriptCache().remove('tbl:' + name + ':n'); } catch (e) {}
}
function readTable_(name) {
  var keep = TABLE_CACHE[name];
  if (keep) {
    if (TBL_MEMO[name]) return JSON.parse(TBL_MEMO[name]);
    var hit = cacheGetBig_('tbl:' + name);
    if (hit) { TBL_MEMO[name] = hit; return JSON.parse(hit); }
  }
  var rows = readTableFresh_(name);
  if (keep) { var str = JSON.stringify(rows); TBL_MEMO[name] = str; cachePutBig_('tbl:' + name, str, keep); }
  return rows;
}
function readTableFresh_(name) {
  var values = sheet_(name).getDataRange().getValues();
  if (values.length < 2) return [];
  var head = values[0];
  var out = [];
  for (var r = 1; r < values.length; r++) {
    var obj = { _row: r + 1 };
    var empty = true;
    for (var c = 0; c < head.length; c++) {
      if (!head[c]) continue;
      var v = values[r][c];
      if (v instanceof Date) v = fmt_(v);
      obj[head[c]] = v;
      if (v !== '' && v !== null) empty = false;
    }
    if (!empty) out.push(obj);
  }
  return out;
}

/** Append one object as a row, matching columns by header name. */
function appendRow_(name, obj) {
  tableChanged_(name);
  var sh = sheet_(name);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.appendRow(head.map(function (h) { return obj[h] === undefined ? '' : obj[h]; }));
}


/** Update cells of one sheet row (row number from readTable_ _row). */
/** Keep only the rows where keep(row) is true (rewrites the tab once: fast even for thousands of rows). Returns how many were removed. */
function keepRows_(name, keep) {
  tableChanged_(name);
  var sh = sheet_(name), last = sh.getLastRow(), cols = sh.getLastColumn();
  if (last < 2) return 0;
  var values = sh.getRange(1, 1, last, cols).getValues(), head = values[0], kept = [];
  for (var r = 1; r < values.length; r++) {
    var obj = {}; head.forEach(function (h, c) { var v = values[r][c]; obj[h] = v instanceof Date ? fmt_(v) : v; });
    if (keep(obj)) kept.push(values[r]);
  }
  var removed = values.length - 1 - kept.length;
  if (!removed) return 0;
  sh.getRange(2, 1, last - 1, cols).clearContent();
  if (kept.length) sh.getRange(2, 1, kept.length, cols).setValues(kept);
  return removed;
}

function updateRowByNumber_(name, rowNumber, patch) {
  tableChanged_(name);
  var sh = sheet_(name);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  Object.keys(patch).forEach(function (f) {
    var c = head.indexOf(f);
    if (c >= 0) sh.getRange(rowNumber, c + 1).setValue(patch[f]);
  });
}

/** Settings tab (key | value | note) → { key: value }. */
function getSettings_() {
  var out = {};
  readTable_('Settings').forEach(function (row) { out[row.key] = row.value; });
  return out;
}

function tz_() {
  return Session.getScriptTimeZone() || 'Asia/Kolkata';
}

/** Date → 'yyyy-MM-dd HH:mm:ss' in the script's time zone. */
function fmt_(d) {
  if (!(d instanceof Date) || isNaN(d)) return '';
  return Utilities.formatDate(d, tz_(), 'yyyy-MM-dd HH:mm:ss');
}

/** 'yyyy-MM-dd HH:mm:ss' (script time zone) or Date → Date. */
function parseDate_(v) {
  if (v instanceof Date) return v;
  var m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(v || ''));
  if (!m) return new Date(0);
  return Utilities.parseDate(m[1] + '-' + m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5] + ':' + (m[6] || '00'), tz_(), 'yyyy-MM-dd HH:mm:ss');
}

function normEmail_(e) { return String(e || '').trim().toLowerCase(); }
function isTrue_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function round2_(n) { return Math.round(n * 100) / 100; }

// =====================================================================
// Nightly clean-up (run setupNightly once: Apps Script › select setupNightly › Run)
// =====================================================================
var KEEP_HIDDEN_DAYS = 7, KEEP_PHONE_MONTHS = 6, KEEP_FACES_MONTHS = 12;

function setupNightly() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'nightlyCleanup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('nightlyCleanup').timeBased().everyDays(1).atHour(3).create();
  Logger.log('Nightly clean-up switched on (every night around 3 am).');
}

/** Every night: old login codes and sessions go; hidden guest uploads are deleted after 7 days;
 *  guest phone numbers are removed 6 months after the wedding and face data 12 months after it.
 *  Posts, albums, approved moments, names and notes stay. */
/** step 65d: one email 7 days before the free trial ends, one when it has ended (to whoever made the wedding). */
function trialMails_(now) {
  var sent = 0, day = 86400000;
  galleries_().forEach(function (g) {
    if (g.plan !== 'trial' || !g.createdBy) return;
    var ends = parseDate_(g.trialEnds); if (!(ends.getTime() > 0)) return;
    var left = (ends - now) / day, pl = planOf_(g), up = upgradeLink_(), site = String(getSettings_().siteUrl || 'https://picgrades-os.vercel.app').replace(/\/+$/, '');
    var keep = 'Your photos, layouts, highlights, Root Moment, notes and hearts stay free until ' + esc_(String(pl.basicEnds).slice(0, 10)) + '.';
    if (left <= 0 && g.trialMail !== 'ended') {
      sendEmail_(g.createdBy, 'Your free trial has ended: ' + g.title, 'Your free trial has ended',
        ['Your wedding app <b>' + esc_(g.title) + '</b> is now the free basic gallery.', keep,
         'Find me, Reel Edits, Post Edits and guest moments are switched off. To keep them, upgrade your wedding app.',
         '<a href="' + esc_(up) + '" style="display:inline-block;padding:12px 22px;border-radius:24px;background:#141413;color:#fff;text-decoration:none">Upgrade</a>',
         'Your galleries: <a href="' + site + '/app/">' + site + '/app/</a>'], 'trial-ended', g.galleryId);
      updateRowByNumber_('Galleries', g._row, { trialMail: 'ended' }); sent++;
    } else if (left > 0 && left <= 7 && !g.trialMail) {
      sendEmail_(g.createdBy, Math.ceil(left) + ' days left in your free trial: ' + g.title, 'Your free trial ends soon',
        ['Your free trial of <b>' + esc_(g.title) + '</b> ends on ' + esc_(String(g.trialEnds).slice(0, 10)) + '.', keep,
         'After that, Find me, Reel Edits, Post Edits and guest moments switch off unless you upgrade.',
         '<a href="' + esc_(up) + '" style="display:inline-block;padding:12px 22px;border-radius:24px;background:#141413;color:#fff;text-decoration:none">Upgrade</a>'], 'trial-warn', g.galleryId);
      updateRowByNumber_('Galleries', g._row, { trialMail: 'warned' }); sent++;
    }
  });
  return sent;
}
function nightlyCleanup() {
  var lock = LockService.getScriptLock(); lock.waitLock(60000);
  var out = { sessions: 0, hiddenDeleted: 0, phonesRemoved: 0, facesRemoved: 0 };
  try {
    var now = new Date(), day = 86400000;
    out.sessions = keepRows_('Sessions', function (r) { var e = parseDate_(r.expiresAt); return !(e.getTime() > 0 && e.getTime() < now.getTime() - day); });

    ensureTab_('GuestPosts', POST_COLUMNS);
    readTable_('GuestPosts').forEach(function (x) {
      if (x.status !== 'hidden') return;
      var at = parseDate_(x.reviewedAt || x.at); if (!(at.getTime() > 0) || now - at < KEEP_HIDDEN_DAYS * day) return;
      String(x.fileId || '').split(',').filter(String).forEach(function (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} });
      updateRowByNumber_('GuestPosts', x._row, { status: 'deleted', fileId: '' }); out.hiddenDeleted++;
    });

    ensureTab_('Galleries', GALLERY_COLUMNS); ensureTab_('Guests', GUEST_COLUMNS);
    out.trialMails = trialMails_(now);
    out.domainMails = domainMails_(now);
    var phoneGone = {}, guests = readTable_('Guests'), posts = readTable_('GuestPosts');
    readTable_('Galleries').forEach(function (g) {
      var wed = parseDate_(String(g.eventDate || '').length === 10 ? g.eventDate + ' 00:00:00' : g.createdAt); if (!(wed.getTime() > 0)) return;   // no date known: keep
      if (monthsSince_(wed, now) >= KEEP_PHONE_MONTHS) phoneGone[g.galleryId] = true;
      if (monthsSince_(wed, now) >= KEEP_FACES_MONTHS && g.facesFileId) {
        try { DriveApp.getFileById(g.facesFileId).setTrashed(true); } catch (e) {}
        updateRowByNumber_('Galleries', g._row, { facesFileId: '', facesStatus: 'Expired' }); out.facesRemoved++;
      }
    });
    guests.forEach(function (x) { if (phoneGone[x.galleryId] && x.phone) { updateRowByNumber_('Guests', x._row, { phone: '' }); out.phonesRemoved++; } });
    posts.forEach(function (x) { if (phoneGone[x.galleryId] && x.phone) updateRowByNumber_('GuestPosts', x._row, { phone: '' }); });
    // step 50: the Find me record and download requests also forget the mobile number (and the email) after the same months
    ensureTab_('FindMe', FIND_COLUMNS); ensureTab_('DownloadRequests', DLREQ_COLUMNS);
    readTable_('FindMe').forEach(function (x) { if (phoneGone[x.galleryId] && String(x.phone || '').replace(/'/g, '')) { updateRowByNumber_('FindMe', x._row, { phone: '' }); out.phonesRemoved++; } });
    readTable_('DownloadRequests').forEach(function (x) { if (phoneGone[x.galleryId] && (String(x.phone || '').replace(/'/g, '') || x.email)) { updateRowByNumber_('DownloadRequests', x._row, { phone: '', email: '' }); out.emailsRemoved = (out.emailsRemoved || 0) + 1; } });
    out.heartRowsSaved = packHearts_();
  } finally { lock.releaseLock(); }
  Logger.log(JSON.stringify(out));
  return out;
}
/** What a phone's taps on one photo add up to: +1 if it ends on a heart; -1 if it starts by taking a heart away
 *  (that heart was already counted, e.g. packed the night before). Works the same before and after packing. */
function tapsNet_(list) { return (list[list.length - 1] === 'like' ? 1 : 0) - (list[0] === 'unlike' ? 1 : 0); }

/** Nightly: hearts older than 2 days are packed into one 'likeTotal' row per photo, so the notes tab stays small
 *  (one row per photo with hearts instead of one row per tap). */
function packHearts_() {
  ensureTab_('MomentNotes', NOTE_COLUMNS);
  var sh = sheet_('MomentNotes'), last = sh.getLastRow(), cols = sh.getLastColumn();
  if (last < 2) return 0;
  var values = sh.getRange(1, 1, last, cols).getValues(), head = values[0], ix = {};
  head.forEach(function (h, c) { ix[h] = c; });
  var cutoff = Date.now() - 2 * 86400000, keep = [], totals = {}, taps = {}, packed = 0;
  for (var r = 1; r < values.length; r++) {
    var v = values[r], type = v[ix.type], at = parseDate_(v[ix.at] instanceof Date ? fmt_(v[ix.at]) : v[ix.at]).getTime();
    var gp = v[ix.galleryId] + '|' + v[ix.photoId];
    if (type === 'likeTotal') { totals[gp] = (totals[gp] || 0) + Number(v[ix.text] || 0); packed++; continue; }
    if ((type === 'like' || type === 'unlike') && at > 0 && at < cutoff) {
      var k = gp + '|' + v[ix.device]; (taps[k] = taps[k] || []).push(v[ix.status] === 'hidden' ? 'unlike' : type); packed++; continue;
    }
    keep.push(v);
  }
  if (!packed) return 0;
  Object.keys(taps).forEach(function (k) { var gp = k.split('|').slice(0, 2).join('|'); totals[gp] = (totals[gp] || 0) + tapsNet_(taps[k]); });
  var stamp = fmt_(new Date());
  Object.keys(totals).forEach(function (gp) {
    if (totals[gp] <= 0) return;
    var row = head.map(function () { return ''; }), parts = gp.split('|');
    row[ix.at] = stamp; row[ix.galleryId] = parts[0]; row[ix.photoId] = parts[1]; row[ix.type] = 'likeTotal'; row[ix.text] = totals[gp]; row[ix.status] = 'ok';
    keep.push(row);
  });
  sh.getRange(2, 1, last - 1, cols).clearContent();
  if (keep.length) sh.getRange(2, 1, keep.length, cols).setValues(keep);
  return (last - 1) - keep.length;
}

function monthsSince_(d, now) { return (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth()) - (now.getDate() < d.getDate() ? 1 : 0); }

// =====================================================================
// Photographer app (/p/<slug>): the photographer's portfolio, in the same app as the weddings
// =====================================================================
var STUDIO_COLUMNS = ['slug', 'companyName', 'name', 'tagline', 'about', 'city', 'phone', 'email', 'instagram', 'website', 'galleries', 'status', 'createdAt'];
var PORTFOLIO_FOLDER_RE = /^0*0?[_\s-]*portfolio$/i;   // "00_Portfolio" inside a wedding folder
// PicGrades' own profile is made the first time it is opened (edit the row in the Studios tab any time)
var PICGRADES_STUDIO = { slug: 'picgrades', companyName: 'AD Creative Mediaa', name: 'PicGrades', tagline: 'Wedding stories, edited with care',
  about: 'PicGrades edits and delivers wedding photographs for studios across India, and gives every couple their own wedding app: the gallery, Root Moment, Find me, reels, albums and more.',
  city: 'Surat, Gujarat', phone: '', email: 'adcmediaa@gmail.com', instagram: '', website: 'https://picgrades.com', galleries: 'c9w9wicn54f9', status: 'Live' };

function studioRow_(slug) {
  ensureTab_('Studios', STUDIO_COLUMNS);
  slug = String(slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  var row = readTable_('Studios').filter(function (x) { return String(x.slug).toLowerCase() === slug; })[0];
  if (!row && slug === PICGRADES_STUDIO.slug) { appendRow_('Studios', Object.assign({}, PICGRADES_STUDIO, { createdAt: fmt_(new Date()) })); row = PICGRADES_STUDIO; }
  return row && row.status !== 'Off' ? row : null;
}

/** Public: the photographer's app. Weddings = their published galleries the couple has not hidden (portfolio on by default)
 *  plus any listed in the 'galleries' column. Each wedding shows only the photographer's picks (00_Portfolio), never the full wedding. */
// ---------- Try the editors (step 70) ----------
// The photographer page lets visitors try Reel Edits and Post Edits on a real wedding, as a demo: nothing is saved,
// shared or downloaded. The photos come from the wedding in Settings demoGallery (PicGrades chooses it, e.g. a wedding
// it may show), or else the first wedding on the page. A few photos per event, never the whole wedding.
var TRY_PER_EVENT = 8, TRY_MAX = 48;
function demoTry_(fallbackGid) {
  var s = getSettings_(), gid = String(s.demoGallery || '').trim(), g = gid ? findGallery_(gid) : null, chosen = !!g;
  if (!g && fallbackGid) g = findGallery_(fallbackGid);
  if (!g || (!chosen && g.status !== 'Published')) return null;
  var m; try { m = loadManifest_(g); } catch (e) { return null; }
  var events = [], n = 0, hl = picksOf_(g.storyPicks).hl;   // step 72: the event's highlights first, if chosen
  (m.events || []).forEach(function (e) {
    if (e.isHighlights || n >= TRY_MAX) return;
    var mine = {}; (e.photos || []).forEach(function (x) { mine[x.id] = true; });
    var chosen = (hl[e.name] || []).filter(function (id) { return mine[id]; }).map(function (id) { return { id: id }; });
    var pool = chosen.length >= 4 ? chosen : (e.photos || []);
    // always the same choice (the page and photoData must agree): highlights in their order, else spread evenly through the event
    var take = Math.min(TRY_PER_EVENT, TRY_MAX - n), step = Math.max(1, Math.floor(pool.length / take));
    var ph = pool.filter(function (x, i) { return i % step === 0; }).slice(0, take).map(function (x) { return { id: x.id }; });
    if (ph.length) { events.push({ name: e.name, photos: ph }); n += ph.length; }
  });
  return events.length ? { galleryId: g.galleryId, title: g.title || m.title || 'Wedding', date: g.eventDate || '', events: events, chosen: chosen } : null;
}
function demoTryIds_(gid) {
  var d = demoTry_(); if (!d || d.galleryId !== gid) return null;
  var ids = {}; d.events.forEach(function (e) { e.photos.forEach(function (x) { ids[x.id] = true; }); }); return ids;
}
function getStudio_(p) {
  var st = studioRow_(p.slug);
  if (!st) return { ok: false, error: 'This photographer page is not available.' };
  var key = 'studio:' + st.slug, hit = cacheGetBig_(key);
  if (hit) return { gallery: JSON.parse(hit) };
  var listed = String(st.galleries || '').split(/[\s,]+/).filter(String);
  ensureTab_('Galleries', GALLERY_COLUMNS);
  var gals = galleries_().filter(function (g) {
    if (g.status !== 'Published' || String(g.portfolio || '').toLowerCase() === 'off') return false;
    return listed.indexOf(g.galleryId) > -1 || (st.companyName && String(g.companyName) === String(st.companyName));
  }).sort(function (a, b) { return String(b.eventDate || b.createdAt).localeCompare(String(a.eventDate || a.createdAt)); });
  var events = [], posts = [], reviews = [];
  gals.forEach(function (g) {
    var m; try { m = loadManifest_(g); } catch (e) { return; }
    var picks = (m.portfolio && m.portfolio.length) ? m.portfolio : [];
    if (!picks.length) {   // no 00_Portfolio folder yet: a few photos from each event
      var seen = {}, pool = (m.root || []).slice();
      (m.events || []).forEach(function (e) { pool = pool.concat(e.photos.slice(0, 5)); });
      pool.forEach(function (x) { if (!seen[x.id] && picks.length < 30) { seen[x.id] = 1; picks.push(x); } });
    }
    if (!picks.length) return;
    var title = g.title || m.title || 'Wedding';
    events.push({ name: title, folder: g.galleryId, date: g.eventDate || '', photos: picks.slice(0, 60) });
    posts.push({ postId: 'w-' + g.galleryId, fileId: picks.slice(0, 10).map(function (x) { return x.id; }).join(','), type: 'album', name: st.name, caption: title, at: g.eventDate || g.createdAt });
    if (String(g.thanksNote || '').trim()) reviews.push({ photoId: picks[0].id, name: title, text: String(g.thanksNote).slice(0, 400), at: g.eventDate || g.createdAt });
  });
  var tryIt = demoTry_(events.length ? events[0].folder : '');
  var out = { isStudio: true, title: st.name, studio: st.name, eventDate: '', events: events, personal: [], root: [], guestPosts: posts, tryDemo: tryIt,
    likes: {}, notes: {}, recentNotes: reviews, mine: {}, faceSearch: false, isCouple: false, guestGate: 'open',
    studioInfo: { slug: st.slug, name: st.name, tagline: st.tagline || '', about: st.about || '', city: st.city || '', phone: st.phone || '', email: st.email || '', instagram: st.instagram || '', website: st.website || '' } };
  cachePutBig_(key, JSON.stringify(out), 300);
  return { gallery: out };
}


// ===================== Step 77: collections and free-canvas layouts =====================
// One tab, "Canvas": a row is a collection (kind 'collection') or a layout (kind 'layout', its design in doc).
// Anyone can make them — PicGrades staff, photographers, couples — and each decides who sees it (scope):
//   me (only who made it) · wedding (this wedding) · studio (all of a photographer's weddings) · all (every wedding: PicGrades only).
// The layout format is drawn by app/gallery/34-canvas.js; canvasDoc_() keeps only what it knows.
var CANVAS_SCFX = ['grow', 'shrink', 'grow-shrink', 'move', 'fade-in', 'fade-out', 'spin', 'tilt', 'blur', 'reveal', 'colour'];   // step 105
var CANVAS_COLUMNS = ['id', 'kind', 'collection', 'name', 'note', 'scope', 'owner', 'galleryId', 'companyName', 'doc', 'order', 'updatedAt', 'status', 'base'];   // base (step 101): the template a wedding's copy came from — one copy per template per wedding
var CANVAS_EL_TYPES = ['films', 'photo', 'names', 'date', 'text', 'events', 'strip', 'action', 'blessings', 'credit', 'shape', 'card', 'art', 'video'];   // art (step 97): a picture from the elements library; video (step 97b): YouTube or Drive   // card (step 77d): one of the app's own Hub cards
var CANVAS_ACTS = ['findme', 'reel', 'post', 'memory', 'moments', 'notes'];
var CANVAS_MOTIONS = ['fade', 'rise', 'drop', 'left', 'right', 'grow', 'blur', 'wipe', 'iris', 'unfold', 'shine', 'zoom', 'float',
  'spin', 'flip-x', 'flip-y', 'turn', 'bounce', 'zoom-out', 'glide', 'arc', 'reveal', 'shutters', 'pulse', 'swing', 'wobble', 'spin-slow', 'breathe', 'fade-on-scroll', 'grow-on-scroll'];   // step 97: the motion library
var CANVAS_FONTS = ['Cormorant Garamond', 'Pinyon Script', 'Marcellus', 'Jost', 'Instrument Serif', 'Parisienne', 'Bodoni Moda', 'Playfair Display', 'Great Vibes', 'Montserrat'];
var CANVAS_MAX_DOC = 45000, CANVAS_MAX_PER_OWNER = 200;

function cvNum_(v, lo, hi, d) { var n = Number(v); if (!isFinite(n)) return d; return Math.max(lo, Math.min(hi, Math.round(n * 100) / 100)); }
function cvCol_(v) { v = String(v || ''); return /^#[0-9a-fA-F]{3,8}$/.test(v) ? v : ''; }
function cvTxt_(v, n) { return String(v == null ? '' : v).replace(/[<>\u0000-\u0009\u000b-\u001f]/g, '').slice(0, n); }
function cvId_(v) { v = String(v || ''); return /^[A-Za-z0-9_-]{1,80}$/.test(v) ? v : ''; }
function cvSpot_(o, W) {
  if (!o || typeof o !== 'object') return null;
  var out = { x: cvNum_(o.x, -W, W * 2, 0), y: cvNum_(o.y, -2000, 6000, 0), w: cvNum_(o.w, 2, W * 3, 100), h: cvNum_(o.h, 2, 6000, 40), z: cvNum_(o.z, 0, 99, 1) };
  if (o.r) out.r = cvNum_(o.r, -180, 180, 0);
  if (o.hide) out.hide = true;
  return out;
}
function cvStyle_(o) {
  if (!o || typeof o !== 'object') return null;
  var out = {};
  if (CANVAS_FONTS.indexOf(o.font) > -1) out.font = o.font;
  ['size', 'weight', 'ls', 'lh', 'radius', 'border', 'shadow', 'opacity', 'fx', 'fy', 'pad'].forEach(function (k) { if (o[k] != null && o[k] !== '') out[k] = cvNum_(o[k], -10, 1000, 0); });
  if (o.zm != null && o.zm !== '') out.zm = cvNum_(o.zm, 1, 4, 1);   // step 79: photo zoom in its frame
  ['color', 'bg', 'bcolor'].forEach(function (k) { var c = cvCol_(o[k]); if (c) out[k] = c; });
  if (['left', 'center', 'right'].indexOf(o.align) > -1) out.align = o.align;
  if (['arch', 'circle'].indexOf(o.shape) > -1) out.shape = o.shape;
  if (o.italic) out.italic = true; if (o.upper) out.upper = true;
  return Object.keys(out).length ? out : null;
}
function cvSrc_(o) {
  if (!o || typeof o !== 'object') return null;
  if (o.k === 'art') {   // step 97: a picture from the elements library (app/elements/<occasion>/<id>.webp)
    var aid = String(o.id || ''), occ = String(o.o || '');
    return /^[a-z0-9-]{1,40}$/.test(aid) && /^[a-z0-9-]{1,30}$/.test(occ) ? { k: 'art', id: aid, o: occ } : null;
  }
  if (o.k === 'yt') return /^[A-Za-z0-9_-]{6,20}$/.test(String(o.id || '')) ? (o.sh ? { k: 'yt', id: String(o.id), sh: 1 } : { k: 'yt', id: String(o.id) }) : null;   // step 97b: a YouTube video or Short
  if (o.k === 'drive') return /^[A-Za-z0-9_-]{20,80}$/.test(String(o.id || '')) ? { k: 'drive', id: String(o.id) } : null;   // step 97b: a Google Drive video
  var k = ['cover', 'hl', 'ev', 'id', 'auto'].indexOf(o.k) > -1 ? o.k : 'auto', out = { k: k };
  if (o.n != null) out.n = cvNum_(o.n, 0, 999, 0);
  if (o.i != null) out.i = cvNum_(o.i, 0, 99, 0);
  if (k === 'id') { out.id = cvId_(o.id); if (!out.id) return null; }
  return out;
}
/** The layout document, cleaned: only the parts 34-canvas.js draws, inside sensible limits. */
function canvasDoc_(d) {
  d = typeof d === 'string' ? jsonObj_(d) : (d || {});
  var out = { v: 1, name: cvTxt_(d.name, 60), colors: {}, fonts: {}, sections: [] };
  ['bg', 'ink', 'acc', 'acc2', 'card'].forEach(function (k) { var c = cvCol_((d.colors || {})[k]); if (c) out.colors[k] = c; });
  ['head', 'body'].forEach(function (k) { var f = (d.fonts || {})[k]; if (CANVAS_FONTS.indexOf(f) > -1) out.fonts[k] = f; });
  (Array.isArray(d.sections) ? d.sections : []).slice(0, 24).forEach(function (sec, si) {
    if (!sec || typeof sec !== 'object') return;
    var o = { id: cvId_(sec.id) || ('s' + si), h: { p: cvNum_((sec.h || {}).p, 40, 4000, 600) }, els: [] };
    if ((sec.h || {}).l != null) o.h.l = cvNum_(sec.h.l, 40, 4000, 600);
    if (sec.stay) o.stay = cvNum_(sec.stay, 0, 3000, 0);   // step 78: holds still while scrolling
    if (sec.grid && typeof sec.grid === 'object') o.grid = { r: cvNum_(sec.grid.r, 1, 24, 6), c: cvNum_(sec.grid.c, 1, 12, 2), g: cvNum_(sec.grid.g, 0, 80, 16) };   // step 97: Simple mode's rows, columns and gap
    var bg = sec.bg || {}, ob = {};
    if (cvCol_(bg.c)) ob.c = cvCol_(bg.c);
    var bs = cvSrc_(bg.src); if (bs) ob.src = bs;
    if (bg.dim) ob.dim = cvNum_(bg.dim, 0, 0.8, 0);
    ['fx', 'fy'].forEach(function (k) { if (bg[k] != null) ob[k] = cvNum_(bg[k], 0, 100, 50); });
    if (bg.z != null && +bg.z > 1) ob.z = cvNum_(bg.z, 1, 4, 1);   // step 79: background photo zoom
    if (Object.keys(ob).length) o.bg = ob;
    (Array.isArray(sec.els) ? sec.els : []).slice(0, 60).forEach(function (el, ei) {
      if (!el || CANVAS_EL_TYPES.indexOf(el.t) < 0) return;
      var e = { id: cvId_(el.id) || ('e' + si + '-' + ei), t: el.t, p: cvSpot_(el.p, 390) || { x: 0, y: 0, w: 100, h: 40, z: 1 } };
      var l = cvSpot_(el.l, 1200); if (l) e.l = l;
      var st = cvStyle_(el.s); if (st) e.s = st;
      var sl = cvStyle_(el.sl); if (sl) e.sl = sl;
      if (CANVAS_MOTIONS.indexOf(el.m) > -1) e.m = el.m;   // step 78: more motion, with delay / speed / scroll depth
      if (e.m && el.mo && typeof el.mo === 'object') { var mo = {}; if (el.mo.d) mo.d = cvNum_(el.mo.d, 0, 5000, 0); if (el.mo.t) mo.t = cvNum_(el.mo.t, 100, 6000, 900); if (el.mo.p) mo.p = cvNum_(el.mo.p, -0.6, 0.6, 0); if (el.mo.str != null) mo.str = cvNum_(el.mo.str, 0, 100, 50); if (['bottom', 'top', 'left', 'right'].indexOf(el.mo.dir) > -1) mo.dir = el.mo.dir; if (Object.keys(mo).length) e.mo = mo; }   // step 97: strength, direction
      else if (el.mo && el.mo.p) e.mo = { p: cvNum_(el.mo.p, -0.6, 0.6, 0) };
      // step 105: "While scrolling" — one effect, when it plays, strength, and its own small options
      if (el.sc && typeof el.sc === 'object' && CANVAS_SCFX.indexOf(String(el.sc.fx)) > -1) {
        var sc = { fx: String(el.sc.fx), rg: ['pass', 'in', 'out', 'stay'].indexOf(String(el.sc.rg)) > -1 ? String(el.sc.rg) : 'pass', str: cvNum_(el.sc.str, 10, 100, 50) };
        if (['up', 'down', 'left', 'right'].indexOf(String(el.sc.dir)) > -1) sc.dir = String(el.sc.dir);
        if (['circle', 'arch', 'wipe'].indexOf(String(el.sc.sh)) > -1) sc.sh = String(el.sc.sh);
        if (/^#[0-9a-f]{6}$/i.test(String(el.sc.c2 || ''))) sc.c2 = String(el.sc.c2);
        e.sc = sc;
      }
      if (el.text != null && el.text !== '') e.text = cvTxt_(el.text, 400);
      var src = cvSrc_(el.src), vk = src && (src.k === 'yt' || src.k === 'drive');
      if (src && (el.t === 'art' ? src.k === 'art' : el.t === 'video' ? vk : (src.k !== 'art' && !vk))) e.src = src;   // each part only takes its own kind of source
      if (el.t === 'art' && !e.src) return;   // step 97: an element needs its picture
      if (CANVAS_ACTS.indexOf(el.act) > -1) e.act = el.act;
      if (['row', 'circles', 'list', 'pill', 'circle', 'text', 'line', 'loop', 'player'].indexOf(el.v) > -1) e.v = el.v;   // loop / player (step 97b): how a video plays
      if (el.per != null) e.per = typeof el.per === 'object' ? { p: cvNum_(el.per.p, 1, 8, 2.2), l: cvNum_(el.per.l, 1, 8, 3.5) } : cvNum_(el.per, 1, 8, 2.2);
      if (el.n != null) e.n = cvNum_(el.n, 0, 50, 0);
      if (el.t === 'card') {   // which card, which look, and its few settings (short words and numbers only)
        e.block = /^[a-z0-9-]{1,30}$/.test(String(el.block || '')) ? String(el.block) : ''; if (!e.block) return;
        if (/^[a-z0-9-]{1,30}$/.test(String(el.variant || ''))) e.variant = String(el.variant);
        if (el.set && typeof el.set === 'object') { var set = {}; Object.keys(el.set).slice(0, 12).forEach(function (k) { var v = el.set[k]; if (/^[A-Za-z0-9_]{1,20}$/.test(k) && (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 80))) set[k] = typeof v === 'string' ? cvTxt_(v, 80) : v; }); if (Object.keys(set).length) e.set = set; }
      }
      o.els.push(e);
    });
    out.sections.push(o);
  });
  return out;
}
/** The photos a layout picked one by one (guests of a "Find me first" wedding may see these, like the cover photos). */
function canvasPhotoIds_(doc) {
  var ids = [];
  ((doc || {}).sections || []).forEach(function (sec) {
    if (sec.bg && sec.bg.src && sec.bg.src.k === 'id') ids.push(sec.bg.src.id);
    (sec.els || []).forEach(function (e) { if (e.src && e.src.k === 'id' && e.src.id) ids.push(e.src.id); });
  });
  return ids;
}
/** Who is asking: PicGrades staff, a photographer (their studio), or a couple (their wedding). */
function canvasWho_(p) {
  if (p.token) {
    var u = authUser_(p.token); if (!u) throw new Error('Please log in again.');
    var g = null; if (p.g) g = staffGallery_(p.g, u).g;
    if (isStaff_(u)) return { role: 'staff', owner: 'staff:' + String(u.email).toLowerCase(), g: g, companyName: g ? g.companyName : '' };
    return { role: 'studio', owner: 'studio:' + String(u.companyName || '').trim().toLowerCase(), g: g, companyName: String(u.companyName || '') };
  }
  var cg = coupleGallery_(p);
  return { role: 'couple', owner: 'couple:' + cg.galleryId, g: cg, companyName: cg.companyName };
}
function canvasSees_(row, who) {
  if (String(row.status) === 'deleted') return false;
  if (who.role === 'staff') return true;
  if (row.owner === who.owner) return true;
  if (row.scope === 'all') return true;
  if (row.scope === 'studio' && String(row.companyName).trim().toLowerCase() === String(who.companyName || '').trim().toLowerCase() && who.companyName) return true;
  if (row.scope === 'wedding' && who.g && String(row.galleryId) === String(who.g.galleryId)) return true;
  return false;
}
function canvasRows_() { ensureTab_('Canvas', CANVAS_COLUMNS); return readTable_('Canvas'); }
function canvasMeta_(r) { return { id: r.id, kind: r.kind, collection: r.collection || '', name: r.name, note: r.note || '', scope: r.scope, mine: false, order: Number(r.order) || 0, updatedAt: r.updatedAt, base: r.base || '', galleryId: r.scope === 'wedding' ? String(r.galleryId || '') : '' }; }
/** The free-canvas layout a wedding uses (or null when it can't see it any more). */
function canvasFor_(g, id) {
  var r = canvasRows_().filter(function (x) { return x.id === id && x.kind === 'layout'; })[0];
  if (!r || String(r.status) === 'deleted') return null;
  var ok = r.scope === 'all' || (r.scope === 'wedding' && String(r.galleryId) === String(g.galleryId)) || (r.scope === 'studio' && String(r.companyName).trim().toLowerCase() === String(g.companyName).trim().toLowerCase()) || (r.owner === 'couple:' + g.galleryId);
  return ok ? { id: r.id, name: r.name, doc: canvasDoc_(r.doc), base: r.base || '' } : null;
}
function canvasList_(p) {
  var who = canvasWho_(p), out = { collections: [], layouts: [] };
  canvasRows_().forEach(function (r) {
    if (!canvasSees_(r, who)) return;
    if (r.kind === 'layout' && r.scope === 'wedding' && !(who.g && String(r.galleryId) === String(who.g.galleryId))) return;   // step 104: another wedding's copy (with its photos) is never listed here
    // step 113: inside a wedding, PicGrades staff see only their own layouts here, not every couple's or studio's private ones (those can hold another wedding's photos)
    if (who.role === 'staff' && who.g && r.kind === 'layout' && r.owner !== who.owner && r.scope !== 'all' && r.scope !== 'wedding' && !(r.scope === 'studio' && who.g && String(r.companyName).trim().toLowerCase() === String(who.g.companyName || '').trim().toLowerCase())) return;
    var m = canvasMeta_(r); m.mine = r.owner === who.owner || (who.role === 'staff' && r.scope === 'wedding');
    (r.kind === 'collection' ? out.collections : out.layouts).push(m);
  });
  var by = function (a, b) { return a.order - b.order || String(a.name).localeCompare(String(b.name)); };
  out.collections.sort(by); out.layouts.sort(by);
  out.role = who.role;
  return out;
}
function canvasGet_(p) {
  var who = canvasWho_(p), r = canvasRows_().filter(function (x) { return x.id === p.id; })[0];
  if (!r || !canvasSees_(r, who)) return { ok: false, error: 'Layout not found.' };
  var m = canvasMeta_(r); m.mine = r.owner === who.owner || who.role === 'staff';
  if (r.kind === 'layout') m.doc = canvasDoc_(r.doc);
  return m;
}
function canvasSave_(p) {
  var who = canvasWho_(p), it = typeof p.item === 'string' ? jsonObj_(p.item) : (p.item || {});
  var kind = it.kind === 'collection' ? 'collection' : 'layout';
  var scopes = who.role === 'staff' ? ['me', 'wedding', 'studio', 'all'] : who.role === 'studio' ? ['me', 'wedding', 'studio'] : ['me', 'wedding'];
  var scope = scopes.indexOf(it.scope) > -1 ? it.scope : 'me';
  if (scope === 'wedding' && !who.g) return { ok: false, error: 'Choose the wedding first.' };
  var name = cvTxt_(it.name, 60).trim(); if (!name) return { ok: false, error: 'Give it a name.' };
  var rows = canvasRows_(), old = it.id ? rows.filter(function (x) { return x.id === it.id; })[0] : null;
  var base = kind === 'layout' ? lookId_(it.base) : '';
  // step 101: one copy of each template per wedding — saving a template the wedding already has a copy of updates that copy
  if (!old && base && scope === 'wedding' && who.g && !it.copy) old = rows.filter(function (x) { return x.kind === 'layout' && x.scope === 'wedding' && String(x.galleryId) === String(who.g.galleryId) && x.base === base && String(x.status) !== 'deleted'; })[0] || null;
  var sameWedding = old && old.scope === 'wedding' && who.g && String(old.galleryId) === String(who.g.galleryId);   // the couple, its photographer and PicGrades share the wedding's copy
  if (old && !(old.owner === who.owner || who.role === 'staff' || sameWedding)) return { ok: false, error: 'Only the person who made it can change it. Save a copy instead.' };
  var coll = '';
  if (kind === 'layout' && it.collection) {
    var c = rows.filter(function (x) { return x.id === it.collection && x.kind === 'collection'; })[0];
    if (!c || !canvasSees_(c, who)) return { ok: false, error: 'That collection is not available.' };
    coll = c.id;
  }
  var doc = '';
  if (kind === 'layout') { doc = JSON.stringify(canvasDoc_(it.doc)); if (doc.length > CANVAS_MAX_DOC) return { ok: false, error: 'This layout is too big to save. Remove a few parts.' }; }
  var row = { kind: kind, collection: coll, name: name, note: cvTxt_(it.note, 200), scope: scope, galleryId: scope === 'wedding' || who.role === 'couple' ? (who.g ? who.g.galleryId : '') : '',
    companyName: who.companyName || '', doc: doc, order: cvNum_(it.order, -999, 999, 0), updatedAt: fmt_(new Date()), status: 'live', base: base || (old ? old.base || '' : '') };
  if (old) { updateRowByNumber_('Canvas', old._row, row); row.id = old.id; }
  else {
    if (rows.filter(function (x) { return x.owner === who.owner && String(x.status) !== 'deleted'; }).length >= CANVAS_MAX_PER_OWNER) return { ok: false, error: 'You have too many saved layouts. Delete a few first.' };
    row.id = (kind === 'collection' ? 'cc-' : 'cv-') + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toLowerCase(); row.owner = who.owner; appendRow_('Canvas', row);
  }
  return canvasGet_(Object.assign({}, p, { id: row.id }));
}
function canvasDelete_(p) {
  var who = canvasWho_(p), r = canvasRows_().filter(function (x) { return x.id === p.id; })[0];
  if (!r || String(r.status) === 'deleted') return { ok: false, error: 'Not found.' };
  if (!(r.owner === who.owner || who.role === 'staff')) return { ok: false, error: 'Only the person who made it can delete it.' };
  updateRowByNumber_('Canvas', r._row, { status: 'deleted', updatedAt: fmt_(new Date()) });
  return { ok: true, id: r.id };
}


// =====================================================================
// Step 124: Prepare photos — browser and scheduled server processing
// =====================================================================
var PREP_SUBFOLDER_NAME = 'PicGrades web (2048)';
var PREP_MAP_FILE_NAME = 'picgrades-web-map.json';
var PREP_MAX_ORIG_BYTES = 40 * 1024 * 1024; // 40 MB
var PREP_SERVER_BUDGET_MS = 4.5 * 60 * 1000; // 4.5 minutes
var PREP_TRIGGER_HANDLER = 'prepServerRun_';
var PREP_SERVER_STATE_PROP = 'PG_PREP_SERVER_GALLERIES_V1';

/**
 * Registers public routes on PUBLIC_ROUTES if present.
 */
/**
 * Checks privilege and returns gallery or throws/returns error object.
 */
function prepAuthorize_(p) {
  var params = p || {};
  var galleryId = String(params.galleryId || params.g || '').trim();
  if (!galleryId) {
    return { ok: false, error: 'Missing galleryId' };
  }
  var g = findGallery_(galleryId);
  if (!g) {
    return { ok: false, error: 'Gallery not found' };
  }
  var role = privileged_(g, params);
  if (!role || (role !== 'couple' && role !== 'staff')) {
    return { ok: false, error: 'Not allowed' };
  }
  return { ok: true, gallery: g, role: role };
}

/**
 * Collects unique photo items { id, name } from a loaded manifest.
 */
function prepCollectPhotos_(manifest) {
  var out = [];
  var seen = {};

  function addList(list) {
    if (!Array.isArray(list)) return;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || !item.id) continue;
      var id = String(item.id);
      if (seen[id]) continue;
      seen[id] = true;
      out.push({
        id: id,
        name: String(item.name || (id + '.jpg'))
      });
    }
  }

  if (manifest && Array.isArray(manifest.events)) {
    for (var e = 0; e < manifest.events.length; e++) {
      var ev = manifest.events[e];
      if (ev && Array.isArray(ev.photos)) {
        addList(ev.photos);
      }
    }
  }
  if (manifest && Array.isArray(manifest.root)) {
    addList(manifest.root);
  }
  return out;
}

/**
 * Gets or creates the "PicGrades web (2048)" subfolder inside the wedding folder.
 * Never changes sharing permissions.
 */
function prepGetWebFolder_(g, createIfMissing) {
  var parentFolder = DriveApp.getFolderById(g.folderId);
  var folders = parentFolder.getFoldersByName(PREP_SUBFOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  if (!createIfMissing) {
    return null;
  }
  return parentFolder.createFolder(PREP_SUBFOLDER_NAME);
}

/**
 * Cache helpers storing data in chunks under 100 KB per CacheService key.
 */
function prepCacheGet_(key) {
  var cache = CacheService.getScriptCache();
  var metaRaw = cache.get(key + ':meta');
  if (!metaRaw) return null;
  var meta = JSON.parse(metaRaw);
  var chunks = [];
  for (var i = 0; i < meta.count; i++) {
    var part = cache.get(key + ':' + i);
    if (part === null || part === undefined) return null;
    chunks.push(part);
  }
  return chunks.join('');
}

function prepCachePut_(key, jsonStr, ttlSeconds) {
  var cache = CacheService.getScriptCache();
  var ttl = ttlSeconds || 21600; // 6 hours max
  // Keep UTF-8 byte length safely under 95 KB per chunk
  var maxChunkChars = 90000;
  var totalLen = jsonStr.length;
  var count = Math.max(1, Math.ceil(totalLen / maxChunkChars));
  if (count > 25) return; // avoid excessive cache entries

  for (var i = 0; i < count; i++) {
    var slice = jsonStr.slice(i * maxChunkChars, (i + 1) * maxChunkChars);
    cache.put(key + ':' + i, slice, ttl);
  }
  cache.put(key + ':meta', JSON.stringify({ count: count }), ttl);
}

/**
 * Loads the web map { [originalId]: webId } from "picgrades-web-map.json"
 * inside the subfolder, using CacheService first.
 */
function webMapLoad_(g) {
  var cacheKey = 'pg_webmap_' + g.galleryId;
  var cached = prepCacheGet_(cacheKey);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (e) {
      // fall through to Drive
    }
  }

  var folder = prepGetWebFolder_(g, false);
  if (!folder) {
    return {};
  }

  var files = folder.getFilesByName(PREP_MAP_FILE_NAME);
  if (!files.hasNext()) {
    return {};
  }

  var file = files.next();
  var text = file.getBlob().getDataAsString('UTF-8');
  var map = {};
  if (text) {
    try {
      var parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object') {
        map = parsed;
      }
    } catch (e) {
      map = {};
    }
  }

  prepCachePut_(cacheKey, JSON.stringify(map), 21600);
  return map;
}

/**
 * Saves the web map { [originalId]: webId } into "picgrades-web-map.json"
 * inside the subfolder and updates CacheService.
 */

/** Reload the web map directly from Drive; callers use this inside the script lock. */
function webMapLoadFresh_(g) {
  var folder = prepGetWebFolder_(g, false);
  if (!folder) return {};
  var files = folder.getFilesByName(PREP_MAP_FILE_NAME);
  if (!files.hasNext()) return {};
  var text = files.next().getBlob().getDataAsString('UTF-8');
  if (!text) return {};
  try {
    var parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function webMapSave_(g, map) {
  var cleanMap = map && typeof map === 'object' ? map : {};
  var jsonStr = JSON.stringify(cleanMap, null, 2);
  var folder = prepGetWebFolder_(g, true);
  var files = folder.getFilesByName(PREP_MAP_FILE_NAME);

  if (files.hasNext()) {
    var existing = files.next();
    existing.setContent(jsonStr);
  } else {
    folder.createFile(PREP_MAP_FILE_NAME, jsonStr, MimeType.PLAIN_TEXT);
  }

  var cacheKey = 'pg_webmap_' + g.galleryId;
  prepCachePut_(cacheKey, JSON.stringify(cleanMap), 21600);
}

/**
 * Patches or inserts a JFIF APP0 marker with density units=1 and 300x300 DPI
 * on signed Google Apps Script byte arrays (-128..127).
 */
function patchDpi_(bytes) {
  if (!bytes || !bytes.length) {
    return bytes;
  }

  var u = new Array(bytes.length);
  for (var i = 0; i < bytes.length; i++) {
    u[i] = bytes[i] & 0xff;
  }

  if (u.length < 2 || u[0] !== 0xff || u[1] !== 0xd8) {
    return bytes;
  }

  var dpi = 300;
  var hi = (dpi >> 8) & 0xff;
  var lo = dpi & 0xff;

  var pos = 2;
  while (pos + 3 < u.length) {
    if (u[pos] !== 0xff) break;
    while (pos < u.length && u[pos] === 0xff) {
      pos++;
    }
    if (pos >= u.length) break;
    var markerByte = u[pos - 1];
    var marker = u[pos];
    if (markerByte !== 0xff) break;

    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      pos += 1;
      continue;
    }
    if (marker === 0xda) {
      break;
    }

    if (pos + 2 >= u.length) break;
    var segLen = (u[pos + 1] << 8) | u[pos + 2];
    if (segLen < 2 || pos + 1 + segLen > u.length) break;

    var segStart = pos - 1;
    if (
      segStart + 18 <= u.length &&
      u[segStart] === 0xff &&
      u[segStart + 1] === 0xe0 &&
      u[segStart + 4] === 0x4a &&
      u[segStart + 5] === 0x46 &&
      u[segStart + 6] === 0x49 &&
      u[segStart + 7] === 0x46 &&
      u[segStart + 8] === 0x00 &&
      segLen >= 14
    ) {
      u[pos + 10] = 0x01;
      u[pos + 11] = hi;
      u[pos + 12] = lo;
      u[pos + 13] = hi;
      u[pos + 14] = lo;

      var outSame = new Array(u.length);
      for (var k = 0; k < u.length; k++) {
        outSame[k] = u[k] > 127 ? u[k] - 256 : u[k];
      }
      return outSame;
    }

    pos = pos + 1 + segLen;
  }

  var app0 = [
    0xff, 0xe0,
    0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01,
    0x01,
    hi, lo,
    hi, lo,
    0x00, 0x00
  ];

  var combined = [0xff, 0xd8].concat(app0).concat(u.slice(2));
  var signedOut = new Array(combined.length);
  for (var m = 0; m < combined.length; m++) {
    signedOut[m] = combined[m] > 127 ? combined[m] - 256 : combined[m];
  }
  return signedOut;
}

/**
 * Server state storage helpers using ScriptProperties.
 */
function prepLoadServerStates_() {
  var raw = PropertiesService.getScriptProperties().getProperty(PREP_SERVER_STATE_PROP);
  if (!raw) return {};
  try {
    var parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function prepSaveServerStates_(states) {
  // Finished galleries are removed by the worker; keep this value compact.
  var compact = {};
  Object.keys(states || {}).forEach(function (id) {
    var entry = states[id];
    if (!entry || !entry.running) return;
    compact[id] = {
      running: true,
      startedAt: entry.startedAt || null,
      skippedCount: Math.max(0, Number(entry.skippedCount || (entry.skipped && entry.skipped.length) || 0)),
      skipped: Array.isArray(entry.skipped) ? entry.skipped.slice(0, 20) : [],
      emailedDone: Boolean(entry.emailedDone)
    };
  });
  PropertiesService.getScriptProperties().setProperty(PREP_SERVER_STATE_PROP, JSON.stringify(compact));
}

function prepEnsureTrigger_() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === PREP_TRIGGER_HANDLER) {
      return;
    }
  }
  ScriptApp.newTrigger(PREP_TRIGGER_HANDLER)
    .timeBased()
    .everyMinutes(5)
    .create();
}

function prepDeleteTriggerIfIdle_(states) {
  var anyRunning = false;
  for (var gid in states) {
    if (Object.prototype.hasOwnProperty.call(states, gid) && states[gid] && states[gid].running) {
      anyRunning = true;
      break;
    }
  }
  if (anyRunning) return;

  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === PREP_TRIGGER_HANDLER) {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
}

/**
 * Route: prepStatus
 * Returns { ok:true, total, done, skipped:[names], server:{ running, startedAt }, pending:[{id,name}] }
 */
function prepStatus_(p) {
  var auth = prepAuthorize_(p);
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    var g = auth.gallery;
    var manifest = loadManifest_(g, true);
    var photos = prepCollectPhotos_(manifest);
    var webMap = webMapLoad_(g);
    var states = prepLoadServerStates_();
    var srv = states[g.galleryId] || { running: false, startedAt: null, skipped: [] };

    var doneCount = 0;
    var pending = [];
    for (var i = 0; i < photos.length; i++) {
      var ph = photos[i];
      if (webMap[ph.id]) {
        doneCount++;
      } else if ((Array.isArray(webMap.__skippedIds) ? webMap.__skippedIds : []).indexOf(ph.id) === -1) {
        pending.push(ph);
      }
    }

    return {
      ok: true,
      total: photos.length,
      done: doneCount,
      skipped: Array.isArray(webMap.__skippedNames) ? webMap.__skippedNames.slice(0, 20) : (Array.isArray(srv.skipped) ? srv.skipped.slice(0, 20) : []),
      skippedCount: Math.max(Number(webMap.__skippedCount || 0), Number(srv.skippedCount || 0), Array.isArray(srv.skipped) ? srv.skipped.length : 0),
      server: {
        running: Boolean(srv.running),
        startedAt: srv.startedAt || null
      },
      pending: pending
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'Error reading prep status' };
  }
}


/** Step 124: a prep photo must be in this wedding's current raw manifest. */
function prepPhotoAllowed_(g, photoId) {
  var id = String(photoId || '').trim();
  if (!id || !g) return false;
  var manifest = loadManifest_(g, true);
  var photos = prepCollectPhotos_(manifest);
  for (var i = 0; i < photos.length; i++) {
    if (photos[i].id === id) return true;
  }
  return false;
}

/**
 * Route: prepGet
 * Returns { ok:true, name, mime, data: base64 } for one original photo.
 * Refuses files over 40 MB.
 */
function prepGet_(p) {
  var auth = prepAuthorize_(p);
  if (!auth.ok) return { ok: false, error: auth.error };

  var photoId = p && p.photoId ? String(p.photoId).trim() : '';
  if (!photoId) {
    return { ok: false, error: 'Missing photoId' };
  }
  if (!prepPhotoAllowed_(auth.gallery, photoId)) {
    return { ok: false, error: 'Photo is not part of this wedding.' };
  }

  try {
    var file = DriveApp.getFileById(photoId);
    var sizeBytes = file.getSize();
    if (sizeBytes > PREP_MAX_ORIG_BYTES) {
      return { ok: false, error: 'Photo is larger than 40 MB limit' };
    }
    var blob = file.getBlob();
    var bytes = blob.getBytes();
    if (bytes.length > PREP_MAX_ORIG_BYTES) {
      return { ok: false, error: 'Photo is larger than 40 MB limit' };
    }
    return {
      ok: true,
      name: file.getName(),
      mime: blob.getContentType() || 'image/jpeg',
      data: Utilities.base64Encode(bytes)
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'Could not fetch original photo' };
  }
}

/**
 * Saves JPEG bytes as the web copy of originalId into "PicGrades web (2048)",
 * replacing any prior copy for that originalId and updating web map.
 */
function prepSaveWebCopyBytes_(g, originalId, fileName, jpegBytes, lockAlreadyHeld) {
  var lock = null;
  if (!lockAlreadyHeld) {
    lock = LockService.getScriptLock();
    lock.waitLock(30000);
  }
  try {
    var folder = prepGetWebFolder_(g, true);
    // Critical: reload from Drive AFTER acquiring the lock. Cache may be stale
    // when a browser upload and the time trigger overlap.
    var map = webMapLoadFresh_(g);
    var skippedIds = Array.isArray(map.__skippedIds) ? map.__skippedIds : [];
    map.__skippedIds = skippedIds.filter(function (id) { return id !== originalId; });
    var existingWebId = map[originalId];
    if (existingWebId) {
      try {
        var oldFile = DriveApp.getFileById(existingWebId);
        var parents = oldFile.getParents();
        var belongsToWebFolder = false;
        while (parents.hasNext()) {
          if (parents.next().getId() === folder.getId()) {
            belongsToWebFolder = true;
            break;
          }
        }
        if (belongsToWebFolder) oldFile.setTrashed(true);
      } catch (e) {
        // Ignore missing or inaccessible prior copies; never trash outside our folder.
      }
    }

    var safeName = String(fileName || (originalId + '.jpg')).replace(/[\\/\\u0000-\\u001f]/g, '_').trim().slice(0, 160) || (originalId + '.jpg');
    var blob = Utilities.newBlob(jpegBytes, 'image/jpeg', safeName);
    var createdFile = folder.createFile(blob);
    var webId = createdFile.getId();
    map[originalId] = webId;
    webMapSave_(g, map);
    return webId;
  } finally {
    if (lock) lock.releaseLock();
  }
}

/**
 * Route: prepPut
 * Saves p.data (base64 JPEG) into "PicGrades web (2048)" and updates web map.
 */
function prepPut_(p) {
  var auth = prepAuthorize_(p);
  if (!auth.ok) return { ok: false, error: auth.error };

  var params = p || {};
  var photoId = String(params.photoId || '').trim();
  var base64Data = String(params.data || '');
  if (base64Data.length > 16 * 1024 * 1024) {
    return { ok: false, error: 'Web photo is too large to save.' };
  }
  if (!photoId || !base64Data) {
    return { ok: false, error: 'Missing photoId or data' };
  }
  if (!prepPhotoAllowed_(auth.gallery, photoId)) {
    return { ok: false, error: 'Photo is not part of this wedding.' };
  }

  try {
    var decodedBytes = Utilities.base64Decode(base64Data);
    if (!decodedBytes || decodedBytes.length < 4 || (decodedBytes[0] & 0xff) !== 0xff || (decodedBytes[1] & 0xff) !== 0xd8) {
      return { ok: false, error: 'Please upload a JPEG web copy.' };
    }
    var patchedBytes = patchDpi_(decodedBytes);
    var fileName = String(params.fileName || (photoId + '.jpg'));
    var webId = prepSaveWebCopyBytes_(auth.gallery, photoId, fileName, patchedBytes);
    return { ok: true, webId: webId };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'Could not save web copy' };
  }
}

/**
 * Route: prepServerStart
 * Marks server mode running for the gallery and ensures a 5-minute trigger exists.
 */
function prepServerStart_(p) {
  var auth = prepAuthorize_(p);
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    var g = auth.gallery;
    var photos = prepCollectPhotos_(loadManifest_(g, true));
    var webMap = webMapLoad_(g);
    var skippedIds = Array.isArray(webMap.__skippedIds) ? webMap.__skippedIds : [];
    var hasPending = photos.some(function (photo) { return !webMap[photo.id] && skippedIds.indexOf(photo.id) === -1; });
    if (!hasPending) {
      return { ok: true, server: { running: false, startedAt: null } };
    }
    var states = prepLoadServerStates_();
    var nowIso = new Date().toISOString();
    states[g.galleryId] = {
      running: true,
      startedAt: (states[g.galleryId] && states[g.galleryId].startedAt) || nowIso,
      skipped: (states[g.galleryId] && states[g.galleryId].skipped) || [],
      skippedCount: Number((states[g.galleryId] && states[g.galleryId].skippedCount) || 0),
      emailedDone: false
    };
    prepSaveServerStates_(states);
    prepEnsureTrigger_();

    return {
      ok: true,
      server: {
        running: true,
        startedAt: states[g.galleryId].startedAt
      }
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'Could not start server mode' };
  }
}

/** Step 144: start Prepare on server for a wedding by itself (its folder has big photos). Nothing to do → nothing starts. */
function prepAutoStart_(galleryId) {
  var g = findGallery_(galleryId); if (!g) return false;
  var photos = prepCollectPhotos_(loadManifest_(g, true)), webMap = webMapLoad_(g);
  var skippedIds = Array.isArray(webMap.__skippedIds) ? webMap.__skippedIds : [];
  if (!photos.some(function (ph) { return !webMap[ph.id] && skippedIds.indexOf(ph.id) === -1; })) return false;
  var states = prepLoadServerStates_(), was = states[g.galleryId] || {};
  if (was.running) return true;
  states[g.galleryId] = { running: true, startedAt: new Date().toISOString(), skipped: was.skipped || [], skippedCount: Number(was.skippedCount || 0), emailedDone: false, auto: true };
  prepSaveServerStates_(states); prepEnsureTrigger_();
  return true;
}

function prepSendCompletionEmailOnce_(g, stateEntry, totalCount, doneCount) {
  if (!stateEntry || stateEntry.emailedDone) return;
  var order = readTable_('Orders').filter(function (o) { return String(o.orderId) === String(g.orderId || ''); })[0];
  var recipient = String(g.coupleEmail || g.email || (order && order.email) || '').trim();
  if (!recipient) {
    stateEntry.emailedDone = true;
    return;
  }
  var title = g.title || g.name || g.galleryId;
  sendEmail_(recipient, 'Web photos ready for ' + title, title,
    ['Your web photos are ready (' + doneCount + ' of ' + totalCount + ' prepared) for your gallery.'],
    'prep_complete', g.galleryId);
  stateEntry.emailedDone = true;
}

/**
 * Time-driven worker running every 5 minutes while any gallery has server mode active.
 * Stops per-gallery work after 4.5 minutes per run and deletes trigger when all done.
 */
function prepServerRun_() {
  // Claim the worker with a short script-lock section. Never hold the global
  // Apps Script lock while processing photos: unrelated routes use the same lock.
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  var cache = CacheService.getScriptCache();
  var runningKey = 'prep:running';
  try {
    if (cache.get(runningKey)) return;
    cache.put(runningKey, '1', 330); // worker budget is 270s; TTL also recovers after an abrupt stop
  } finally {
    lock.releaseLock();
  }

  try {
    var startMs = Date.now();
    var states = prepLoadServerStates_();
    var changed = false;

    for (var galleryId in states) {
      if (!Object.prototype.hasOwnProperty.call(states, galleryId)) continue;
      var entry = states[galleryId];
      if (!entry || !entry.running) continue;
      if (Date.now() - startMs >= PREP_SERVER_BUDGET_MS) break;

      var g = findGallery_(galleryId);
      if (!g) {
        delete states[galleryId];
        changed = true;
        continue;
      }

      var photos = prepCollectPhotos_(loadManifest_(g, true));
      var webMap = webMapLoadFresh_(g);
      entry.skipped = Array.isArray(entry.skipped) ? entry.skipped.slice(0, 20) : [];
      entry.skippedCount = Math.max(Number(entry.skippedCount || 0), entry.skipped.length);

      for (var i = 0; i < photos.length; i++) {
        if (Date.now() - startMs >= PREP_SERVER_BUDGET_MS) break;
        var ph = photos[i];
        if (webMap[ph.id] || (Array.isArray(webMap.__skippedIds) && webMap.__skippedIds.indexOf(ph.id) > -1)) continue;
        var success = false;
        for (var attempt = 0; attempt < 2; attempt++) {
          try {
            var url = 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(ph.id) + '=s2048';
            var resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
            if (resp.getResponseCode() !== 200) throw new Error('HTTP ' + resp.getResponseCode());
            var blob = resp.getBlob();
            var contentType = String((blob && blob.getContentType && blob.getContentType()) ||
              (resp.getHeaders && resp.getHeaders()['Content-Type']) || '').split(';')[0].trim().toLowerCase();
            var fetchedBytes = blob && blob.getBytes ? blob.getBytes() : [];
            if (contentType.indexOf('image/') !== 0) throw new Error('Unexpected image content type: ' + contentType);
            if (!fetchedBytes || fetchedBytes.length < 4 || (fetchedBytes[0] & 0xff) !== 0xff || (fetchedBytes[1] & 0xff) !== 0xd8) {
              throw new Error('Server returned a non-JPEG response');
            }
            var patched = patchDpi_(fetchedBytes);
            // Save acquires the script lock only for its own short map transaction.
            prepSaveWebCopyBytes_(g, ph.id, ph.name, patched);
            webMap = webMapLoadFresh_(g);
            success = true;
            changed = true;
            break;
          } catch (err) {
            // Retry the failed fetch or save once before reporting it as skipped.
          }
        }
        if (!success) {
          // Persist a terminal skip under the same short map lock used by web-copy saves.
          var mapLock = LockService.getScriptLock();
          mapLock.waitLock(30000);
          try {
            webMap = webMapLoadFresh_(g);
            var skippedIds = Array.isArray(webMap.__skippedIds) ? webMap.__skippedIds : [];
            if (skippedIds.indexOf(ph.id) === -1) {
              skippedIds.push(ph.id);
              webMap.__skippedIds = skippedIds;
              webMap.__skippedCount = Number(webMap.__skippedCount || 0) + 1;
              webMap.__skippedNames = Array.isArray(webMap.__skippedNames) ? webMap.__skippedNames.slice(0, 20) : [];
              if (webMap.__skippedNames.length < 20) webMap.__skippedNames.push(ph.name);
              webMapSave_(g, webMap);
            }
            entry.skippedCount = Number(webMap.__skippedCount || 0);
            entry.skipped = Array.isArray(webMap.__skippedNames) ? webMap.__skippedNames.slice(0, 20) : [];
          } finally {
            mapLock.releaseLock();
          }
          changed = true;
        }
      }

      var updatedMap = webMapLoadFresh_(g);
      var remaining = 0;
      var skippedAtEnd = Array.isArray(updatedMap.__skippedIds) ? updatedMap.__skippedIds : [];
      for (var j = 0; j < photos.length; j++) if (!updatedMap[photos[j].id] && skippedAtEnd.indexOf(photos[j].id) === -1) remaining++;
      if (remaining === 0) {
        var preparedCount = photos.filter(function (photo) { return !!updatedMap[photo.id]; }).length;
        prepSendCompletionEmailOnce_(g, entry, photos.length, preparedCount);
        delete states[galleryId];
        changed = true;
      }
    }

    if (changed) prepSaveServerStates_(states);
    prepDeleteTriggerIfIdle_(states);
  } finally {
    // No new worker can claim while this flag exists. Remove it directly so a
    // brief map-save lock cannot postpone the next scheduled batch.
    cache.remove(runningKey);
  }
}
