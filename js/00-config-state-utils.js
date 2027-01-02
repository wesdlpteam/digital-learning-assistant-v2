let DATA = [];
// App version. BUMP THIS on every deploy, and keep it identical to the ?v=
// stamp on the <script src="js/..."> tags in DLA_Studio.html. Bumping the
// number changes every code file's web address, which forces browsers to
// download the new code instead of reusing a stale cached copy.
const APP_VERSION = '5.131';

// Reliable "get the latest version" action used by the ↻ latest button.
// Reloads the whole app from the network with a one-off unique address so the
// browser cannot reuse a cached page; the fresh page then pulls the
// version-stamped (and therefore fresh) code files.
function forceLatestVersion(){
  const base = location.href.split('#')[0].split('?')[0];
  // Keep a #tab link (e.g. #shoutouts from the Teams reminder) so the fresh page opens on that tab.
  location.replace(base + '?v=' + Date.now() + (location.hash || ''));
}

// Show the running code's version in the bottom-left + setup labels so the
// curator can tell at a glance whether they are on the latest version.
function stampVersionLabels(){
  try{
    const a = document.getElementById('dla-version-label');
    if(a) a.textContent = '● DLA Studio v' + APP_VERSION + (window.DLA_TEST_BACKEND ? ' · TEST backend' : '');
    const b = document.getElementById('setup-version-label');
    if(b) b.textContent = 'v' + APP_VERSION;
    // Status bar shows the REAL configured model, so the label can never go
    // stale again after a model switch (was hardcoded 'GPT-4.1 via GAS').
    const c = document.getElementById('ai-model-label');
    if(c && typeof OPENAI_MODEL === 'string') c.textContent = OPENAI_MODEL + ' via GAS';
  }catch(e){}
}
if(typeof document !== 'undefined'){
  if(document.readyState !== 'loading') stampVersionLabels();
  else document.addEventListener('DOMContentLoaded', stampVersionLabels);
}

const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzIoUL_vbTaH4P7PXuX8HeU9Xh6HuiEWJ05k7q50aJjCg7oeF-ELrlLuPx8uxPFHmE-eA/exec';
// Testing switch: open the Studio with ?backend=test and every backend call
// goes to the TEST copy of the backend instead of the live one. It runs the
// same real data (it reads and writes the real Drive files), but new backend
// code can be tried there before the live deployment is bumped. The version
// label bottom-left then says "TEST backend". Never applies in the demo
// build, where SCRIPT_URL is blocked.
const SCRIPT_URL_TEST_ = 'https://script.google.com/macros/s/AKfycbwIbXeHVGcmkTcu2-k3e5fbAEDcVOjcMHi5NPHwxhZoHCmj_S97ejDB13lxylZzYpl24Q/exec';
(function(){
  try{
    if(typeof location === 'undefined' || !/[?&]backend=test(&|$)/.test(location.search)) return;
    if(SCRIPT_URL.indexOf('sandbox:') === 0) return;
    const realFetch = window.fetch.bind(window);
    window.fetch = function(input, init){
      if(typeof input === 'string' && input.indexOf(SCRIPT_URL) === 0) input = SCRIPT_URL_TEST_ + input.slice(SCRIPT_URL.length);
      return realFetch(input, init);
    };
    window.DLA_TEST_BACKEND = true;
    stampVersionLabels();
  }catch(e){}
})();
let DRIVE_TOKEN = null;
let CURRENT_USER_EMAIL = '';
let DRIVE_FILE_ID = null;
let CURRENT_ENTRY_IDX = null;
let PREV_TAB = 'dashboard';
let AUDIT_VIEW = 'tools';
let AUDIT_YEAR_CAMPUS = '';
const CHANGE_HISTORY = [];
const MAX_HISTORY = 20;

// Bulk-work flag. While a long bulk job is running (it holds unit numbers across
// waits), the live Drive sync must not reshuffle DATA underneath it. Jobs call
// dlaBulkBusyBegin_/End_ (one entry per running job, so nested jobs do not switch
// it off early). Each job has its own start time and time limit (20 minutes unless
// the job asks for longer): a hung job is ignored once ITS limit passes, and never
// keeps live sync paused forever or lets a newer job's pause lapse early.
// The poller asks dlaBulkBusyNow_(), not the raw flag.
window.DLA_BULK_BUSY = false;
window.DLA_BULK_FLOWS_ = [];
function bulkBusyActive_(flows, nowMs, defaultMaxMs){
  const dflt = defaultMaxMs || 20 * 60 * 1000;
  return (Array.isArray(flows) ? flows : []).some(function(f){
    if(!f) return false;
    if(!f.since) return true;
    return (nowMs - f.since) <= (f.maxMs || dflt);
  });
}
function dlaBulkBusyBegin_(maxMs){
  const id = (window.DLA_BULK_FLOW_SEQ_ || 0) + 1;
  window.DLA_BULK_FLOW_SEQ_ = id;
  const flows = window.DLA_BULK_FLOWS_ || (window.DLA_BULK_FLOWS_ = []);
  flows.push({ id: id, since: Date.now(), maxMs: maxMs || 0 });
  window.DLA_BULK_BUSY = true;
  return id;
}
function dlaBulkBusyEnd_(id){
  const flows = window.DLA_BULK_FLOWS_ || (window.DLA_BULK_FLOWS_ = []);
  let at = -1;
  if(id === undefined) at = flows.length - 1;
  else for(let i = 0; i < flows.length; i++){ if(flows[i].id === id){ at = i; break; } }
  if(at >= 0) flows.splice(at, 1);
  window.DLA_BULK_BUSY = flows.length > 0;
}
function dlaBulkBusyNow_(){
  const flows = window.DLA_BULK_FLOWS_ || [];
  if(!flows.length) return false;
  const now = Date.now();
  const live = flows.filter(function(f){ return bulkBusyActive_([f], now); });
  if(live.length !== flows.length){
    try{ console.warn('DLA: a bulk job has been marked busy past its time limit. It is being ignored for live sync.'); }catch(e){}
    window.DLA_BULK_FLOWS_ = live;
  }
  window.DLA_BULK_BUSY = live.length > 0;
  return live.length > 0;
}
function dlaWithBulkBusy_(fn, maxMs){
  return async function(){
    const id = dlaBulkBusyBegin_(maxMs);
    try{ return await fn.apply(this, arguments); }
    finally{ dlaBulkBusyEnd_(id); }
  };
}

// Time limits for Google Drive requests (see driveFetch_ in js/08). Whole data.json
// (about 11 MB) downloads and uploads get longer, because on slow school wifi they
// can take over a minute; small calls (modified-time checks etc.) stay short.
const DRIVE_FULL_FILE_TIMEOUT_MS_ = 180000;
const DRIVE_SMALL_CALL_TIMEOUT_MS_ = 60000;

const CLIENT_ID = '334712966315-9diac0qcv57168kn378i5js2ikgqqvpt.apps.googleusercontent.com';
const ANALYTICS_SHEET_ID = '1R4P4FJlc8SyRFlVWoM0HpHmfCNMNVOpI8cuEILFxBNY';
const OPENAI_MODEL = 'gpt-6.1-sol';         // main model (Bulk AI Edit, Fix All, regenerate, scoring)
const OPENAI_FAST_MODEL = 'gpt-6.1-sol';    // feedback & single-suggestion regen — balanced intelligence and cost
const YR = ["3 Year Old Kinder","4 Year Old Kinder","Prep","Year 1","Year 2","Year 3","Year 4","Year 5","Year 6"];
const CAMPUS_COL = { Elsternwick:'#818cf8', 'Glen Waverley':'#34d399', 'St Kilda':'#fb923c', 'St Kilda Road':'#fb923c' };

function getGASToken(){ return localStorage.getItem('dla_shared_secret') || ''; }
function withGASToken(payload){
  const out = Object.assign({}, payload);
  // Send the verified Google OAuth token to GAS so the backend can enforce the DLP staff allowlist.
  // This token is already required for Drive access and includes userinfo.email scope.
  if(DRIVE_TOKEN) out.googleAccessToken = DRIVE_TOKEN;
  const token = getGASToken();
  if(token) out.token = token; // optional emergency/shared-secret fallback
  return out;
}
// 2026-08-07: Teachers type Lines of Inquiry one per line in the public
// "Edit unit details" form, but the Studio only split on semicolons and
// bullets, so a whole set arrived as a single numbered row (Elsternwick Year 4
// "How the World Works"). index.html has always handled line breaks; this is
// the same rule, shared, so the two surfaces cannot drift apart again.
function splitLinesOfInquiry(text){
  if(typeof DlaPractice!=='undefined')return DlaPractice.lines(text);
  return String(text == null ? '' : text)
    .replace(/\u2022/g,'\u2022')
    .split(/\s*(?:;|\u2022|\u00e2\u20ac\u00a2|\?{2,}|\r?\n+)\s*/g)
    .map(function(l){return l.trim().replace(/^[-\u2013\u2014\u2022]+\s*/,'');})
    .filter(Boolean);
}
function normalizeSmartQuotes_(value){
  // Curly/smart quotes are the one kind of punctuation that gets lossy-transcoded
  // to "?" somewhere on the save pipeline (U+201C/U+201D -> "?"). Plain ASCII quotes
  // can never be corrupted that way, so we convert smart quotes -> straight BEFORE
  // text is built or stored — matching the curly->straight normalisation the server
  // AI paths already do (gas_backend Code.js diversityCallOnce_/inspiringCallOnce_).
  return String(value == null ? '' : value)
    .replace(/[‘’‚‛`´]/g, "'")
    .replace(/[“”„‟]/g, '"');
}
function wiseCardIsScrambled_(desc){
  // Detects a Wise Discussion Chatbot description whose quote characters were
  // lossy-transcoded to "?". Signature that appears ONLY in corrupted text:
  //   "??"           — a real "?" followed by a mangled close-quote  (clean: ?")
  //   space-?-letter — a mangled open-quote before a word            (clean: space-"-letter)
  // A genuine "?" is always preceded by a letter, so a SPACE before "?" only
  // happens when an opening quote was destroyed. Drives the self-hiding fix button.
  return /\?\?|\s\?[A-Za-z]/.test(String(desc == null ? '' : desc));
}
function cleanTextCorruption_(value){
  // Some AI/backend responses arrive with stray question marks where punctuation
  // should be. Keep real question marks at sentence ends, but repair obvious
  // mid-word apostrophes and isolated dash placeholders before display/save.
  let s = normalizeSmartQuotes_(value);
  const urls = [];
  s = s.replace(/https?:\/\/\S+/g, function(url){
    const token = `__DLA_URL_${urls.length}__`;
    urls.push(url);
    return token;
  });
  s = s.replace(/\uFFFD/g, '');
  // A capital after the question mark is a new sentence, so "at school? The class" is left alone.
  const next = put => (m, word, ch) => /[a-z]/.test(ch) ? word + put + ch : m;
  s = s.replace(/\b(students|learners|teachers|teams|groups|children|communities|families|parents|humans|elephants|animals)\?\s*([a-z])/gi, next('’ '));
  s = s.replace(/\b(student|learner|teacher|team|group|child|community|family|parent|human|elephant|animal|school|unit|world)\?\s*([a-z])/gi, next('’s '));
  s = s.replace(/([A-Za-z])\?([A-Za-z])/g, '$1’$2');
  s = s.replace(/([A-Za-z0-9)\]\}"”’])\s+\?\s+([A-Za-z0-9(\[\{"“])/g, '$1 — $2');
  s = s.replace(/\s+([,.;:])/g, '$1');
  s = s.replace(/ {2,}/g, ' ');
  s = s.replace(/__DLA_URL_(\d+)__/g, function(_, i){ return urls[Number(i)] || ''; });
  return s;
}
function cleanMinecraftLessonUrl_(url){
  return String(url || '').trim()
    .replace(/watr-humans-and-elephants/gi, 'water-humans-and-elephants');
}
// KEEP IN SYNC with stripTwistLabel_ in gas_backend/Code.js (tests/strip-twist.test.mjs checks both).
function stripTwistLabel_(value) {
  let s = String(value || '');
  s = s.replace(/(^|[.!?]\s+)(?:and |but )?(?:here(?:'|’)?s |here is )?the (?:real |big )?twist(?:\s*[:—]\s*|\s+is(?:\s+that)?\s+)/gi, function (m, lead) { return lead; });
  // 2026-07-07: stock lead-in clauses from pre-ban regens ("To add a digital
  // twist, " / "As a playful twist, " / "To stretch their thinking, " ...).
  // Strip the clause, keep the sentence. Mid-sentence nouns ("adding a sensory
  // twist to their designs") and titles ("Ada Twist, Scientist") don't match.
  s = s.replace(/(^|[.!?]\s+)(?:as|in|for)\s+(?:a|an|the)\s+(?:[\w-]+\s+)?twist(?:\s+of\s+[\w-]+)?\s*[,:]\s*/gi, function (m, lead) { return lead; });
  s = s.replace(/(^|[.!?]\s+)to\s+add\s+(?:a|an|the)\s+(?:[\w-]+\s+)?twist\s*[,:]\s*/gi, function (m, lead) { return lead; });
  s = s.replace(/(^|[.!?]\s+)to\s+bring\s+in\s+(?:a|an)\s+[\w-]+\s+twist\s*[,:]\s*/gi, function (m, lead) { return lead; });
  s = s.replace(/(^|[.!?]\s+)a\s+twist\s+of\s+[\w-]+\s*[,:]\s*/gi, function (m, lead) { return lead; });
  s = s.replace(/(^|[.!?]\s+)to\s+stretch\s+their\s+(?:thinking|learning)\s*[,:]\s*/gi, function (m, lead) { return lead; });
  s = s.replace(/(^|[.!?]\s+)(?:to\s+)?take\s+it\s+further\s*[,:]\s*/gi, function (m, lead) { return lead; });
  s = s.replace(/(^|[.!?]\s+)for\s+an\s+extra\s+challenge\s*[,:]\s*/gi, function (m, lead) { return lead; });
  s = s.replace(/(^|[.!?]\s+)([a-z])/g, function (m, lead, ch) { return lead + ch.toUpperCase(); });
  return s.replace(/ {2,}/g, ' ').trim();
}
function cleanSuggestionText_(value){
  return stripTwistLabel_(cleanTextCorruption_(value)
    .replace(/\bWatr Humans and Elephants\b/gi, 'Water Humans and Elephants')
    .replace(/\bWatr Humans And Elephants\b/gi, 'Water Humans and Elephants')
    .trim());
}
function cleanSuggestionObject_(s){
  const out = Object.assign({}, s || {});
  if(out.t != null) out.t = cleanSuggestionText_(out.t);
  if(out.tool != null) out.tool = cleanSuggestionText_(out.tool);
  if(out.technology != null) out.technology = cleanSuggestionText_(out.technology);
  if(out.name != null) out.name = cleanSuggestionText_(out.name);
  if(out.d != null) out.d = cleanSuggestionText_(out.d);
  if(out.desc != null) out.desc = cleanSuggestionText_(out.desc);
  if(out.description != null) out.description = cleanSuggestionText_(out.description);
  if(out.integration_idea != null) out.integration_idea = cleanSuggestionText_(out.integration_idea);
  if(out.activity != null) out.activity = cleanSuggestionText_(out.activity);
  if(out.suggestion != null) out.suggestion = cleanSuggestionText_(out.suggestion);
  if(out.url != null) out.url = cleanMinecraftLessonUrl_(out.url);
  if(out.lessonUrl != null) out.lessonUrl = cleanMinecraftLessonUrl_(out.lessonUrl);
  if(out.why != null) out.why = cleanSuggestionText_(out.why);
  if(Array.isArray(out.ref)){
    out.ref = out.ref.filter(r=>r && typeof r.url==='string').map(r=>({
      label:String(r.label||'').trim(),url:cleanMinecraftLessonUrl_(r.url)
    }));
  }else if(out.ref != null) out.ref = cleanSuggestionText_(out.ref);
  if(out.diff && typeof out.diff === 'object'){
    out.diff = Object.assign({}, out.diff);
    if(out.diff.support != null) out.diff.support = cleanSuggestionText_(out.diff.support);
    if(out.diff.stretch != null) out.diff.stretch = cleanSuggestionText_(out.diff.stretch);
  }
  if(Array.isArray(out.urls)) out.urls = out.urls.map(cleanMinecraftLessonUrl_).filter(Boolean);
  if(out.stem === true) out.stem = true;
  return out;
}
function cleanChangeObject_(c){
  const out = cleanSuggestionObject_(c);
  if(out.reason != null) out.reason = cleanSuggestionText_(out.reason);
  if(out.auditReason != null) out.auditReason = cleanSuggestionText_(out.auditReason);
  if(out.flagReason != null) out.flagReason = cleanSuggestionText_(out.flagReason);
  if(out.reviewReason != null) out.reviewReason = cleanSuggestionText_(out.reviewReason);
  if(out.problem != null) out.problem = cleanSuggestionText_(out.problem);
  if(out.whyBetter != null) out.whyBetter = cleanSuggestionText_(out.whyBetter);
  if(out.improvementRationale != null) out.improvementRationale = cleanSuggestionText_(out.improvementRationale);
  if(out.remainingConcern != null) out.remainingConcern = cleanSuggestionText_(out.remainingConcern);
  if(out.remainingConcerns != null) out.remainingConcerns = cleanSuggestionText_(out.remainingConcerns);
  return out;
}

function cleanJSON(s){
  // Strip code fences, collapse newlines inside string values (so unescaped
  // newlines from the model don't break JSON.parse), and drop trailing commas.
  // The string-matching regex handles escaped quotes via `(?:[^"\\]|\\.)*` so
  // AI output like `"He said \"hi\""` doesn't split at the inner quote.
  return s
    .replace(/```json|```/g, '')
    .replace(/"((?:[^"\\]|\\.)*)"/g, (_, inner) => '"' + inner.replace(/[\n\r]+/g, ' ') + '"')
    .replace(/,\s*([\]}])/g, '$1')
    .trim();
}

function normaliseChangeIndex(v, fallback){
  if(v == null) return fallback;
  const n = Number(v);
  if(Number.isFinite(n)) return n;
  const m = String(v).match(/\d+/);
  return m ? Number(m[0]) : fallback;
}

function normaliseChanges(raw){
  return raw.filter(c=>c&&(c.entryIdx!=null||c.entry_idx!=null)).map(c=>{
    c = cleanChangeObject_(c);
    return {
      entryIdx:normaliseChangeIndex(c.entryIdx!=null?c.entryIdx:c.entry_idx, 0),
      sugIdx:normaliseChangeIndex(c.sugIdx!=null?c.sugIdx:c.sug_idx, 0),
      t:cleanSuggestionText_(c.t||c.tool||c.technology||c.name||''),
      d:cleanSuggestionText_(c.d||c.desc||c.description||c.integration_idea||c.activity||c.suggestion||''),
      url:c.url||c.lessonUrl||''
    };
  });
}

// Shared AI safety helpers used by Bulk AI and per-suggestion feedback.
const AI_FORBIDDEN_TOOL_KEYWORDS = ['chatgpt','gemini','claude ai','copilot','google docs','google slides','google sheets','wevideo','flipgrid'];
function compactForPrompt(value, max){
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length > max ? text.slice(0, max - 1).trim() + '…' : text;
}
function proposalToolParts(toolName){
  const raw = String(toolName || '').trim();
  if(!raw) return [];
  const parts = raw.split(/\s*(?:\+|&|\/|\band\b|\bwith\b)\s*/i).map(p=>p.trim()).filter(Boolean);
  return parts.length ? parts : [raw];
}
function toolContainsForbiddenKeyword(toolName){
  const t = String(toolName || '').toLowerCase();
  return AI_FORBIDDEN_TOOL_KEYWORDS.some(k => t.includes(k));
}
function toolViolatesInventoryBan(toolName){
  const raw = String(toolName || '').toLowerCase();
  const normalised = normaliseToolName(toolName || '').toLowerCase();
  return (TOOL_INVENTORY?.banned || []).some(b => {
    const bRaw = String(b || '').toLowerCase();
    const bNorm = normaliseToolName(b || '').toLowerCase();
    return normalised === bNorm || normalised.includes(bNorm) || raw.includes(bRaw);
  });
}
function isAiToolSafeForEntry(toolName, entry){
  if(!String(toolName || '').trim()) return false;
  if(toolContainsForbiddenKeyword(toolName)) return false;
  if(toolViolatesInventoryBan(toolName)) return false;
  if(entry && !isToolAgeAppropriate(toolName, entry.yl)) return false;
  return true;
}
function wouldDupeToolProposalInEntry(entry, toolName, excludeSugIdx){
  const newKeys = proposalToolParts(toolName).map(toolKey).filter(Boolean);
  if(!newKeys.length) return false;
  return getSugs(entry).some((s,i) => {
    if(i === excludeSugIdx) return false;
    const existingKeys = proposalToolParts(sugTool(s)).map(toolKey).filter(Boolean);
    return existingKeys.some(k => newKeys.includes(k));
  });
}

// 2026-05-25: Collect the distinct slot-1 tool labels currently in use by
// other units in the same campus + year level. Used for prompt injection and
// for the post-parse opener-diversity check. Matching by (ca|yl|th) follows
// the convention noted in CLAUDE.md that ca|yl|th is unique per entry.
function siblingOpenersForEntry_(entry){
  if(!entry || !Array.isArray(window.DATA)) return [];
  const ca = entry.ca || '';
  const yl = entry.yl || '';
  const th = entry.th || '';
  const set = new Set();
  window.DATA.forEach(e => {
    if(!e || e.ca !== ca || e.yl !== yl) return;
    if((e.th || '') === th) return;
    const s0 = Array.isArray(e.s) && e.s[0];
    const t = s0 && typeof s0.t === 'string' ? s0.t.trim() : '';
    if(t) set.add(t);
  });
  return Array.from(set);
}

// 2026-05-25: Post-parse opener-diversity check. Returns the duplicated
// slot-1 tool label if `sugs[0].t` matches any sibling's slot-1 tool in the
// same campus+year level, else null. Wire into the regen retry loops.
function openerDupesSiblingInYear_(entry, sugs){
  if(!entry || !Array.isArray(sugs) || !sugs.length) return null;
  const opener = sugs[0] && typeof sugs[0].t === 'string' ? sugs[0].t.trim() : '';
  if(!opener) return null;
  const siblings = siblingOpenersForEntry_(entry).map(s => s.toLowerCase());
  return siblings.includes(opener.toLowerCase()) ? opener : null;
}

function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }

function recordChange(idx, oldSugs, newSugs){
  CHANGE_HISTORY.unshift({ idx, oldSugs, newSugs, ts: Date.now() });
  if(CHANGE_HISTORY.length > MAX_HISTORY) CHANGE_HISTORY.pop();
}

// Ctrl/Cmd+U (keydown handler in js/08). Restores the most recent per-unit
// suggestion change recorded by recordChange. Skips entries without idx/oldSugs
// (e.g. the diversify batch marker js/06 pushes) — those aren't restorable.
async function undoLastChange(){
  const pos = CHANGE_HISTORY.findIndex(en => en && typeof en.idx === 'number' && Array.isArray(en.oldSugs));
  if(pos === -1){ if(typeof setStatus === 'function') setStatus('Nothing to undo — no suggestion change recorded this session'); return; }
  const h = CHANGE_HISTORY[pos];
  if(!DATA[h.idx]){ if(typeof setStatus === 'function') setStatus('Undo failed: unit no longer exists', 'error'); return; }
  CHANGE_HISTORY.splice(pos, 1);
  DATA[h.idx].s = JSON.parse(JSON.stringify(h.oldSugs));
  if(typeof CURRENT_ENTRY_IDX !== 'undefined' && CURRENT_ENTRY_IDX === h.idx && typeof renderEntry === 'function') renderEntry(h.idx);
  if(typeof saveToDrive === 'function'){
    try{ await saveToDrive(); }
    catch(saveErr){ showSaveError_(saveErr); return; }
  }
  if(typeof setStatus === 'function') setStatus('↶ Undid last suggestion change to "' + (DATA[h.idx].th || 'unit') + '"');
}

// ========== SNAPSHOT / UNDO SYSTEM ==========
let SNAPSHOTS = [];
const MAX_SNAPSHOTS = 20;
const SNAPSHOT_KEY = 'dla_snapshots_v1';

function loadSnapshots(){
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if(raw) SNAPSHOTS = JSON.parse(raw) || [];
  } catch(e){ SNAPSHOTS = []; }
}
function saveSnapshotsToStorage(){
  if(SNAPSHOTS.length > MAX_SNAPSHOTS) SNAPSHOTS = SNAPSHOTS.slice(0, MAX_SNAPSHOTS);
  // Try to save; if localStorage quota is exceeded, drop the oldest snapshot
  // and retry until it fits. Previously this swallowed quota errors silently,
  // which left new snapshots in memory but never persisted (so the panel only
  // showed entries from before data.json grew past the per-origin quota).
  while(SNAPSHOTS.length){
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(SNAPSHOTS));
      return;
    } catch(e){
      const quota = /quota|maximum.*storage|exceeded|NS_ERROR_DOM_QUOTA/i.test((e && (e.name + ' ' + e.message)) || '');
      if(!quota){ console.warn('Snapshot save failed:', e.message); return; }
      const removed = SNAPSHOTS.pop();
      console.warn('Snapshot quota exceeded; dropped oldest snapshot to make room:', removed && removed.name);
    }
  }
}
function entrySnapshotKey_(e){
  if(!e) return '';
  // Prefer a stable id if entries carry one; otherwise compose from the unit
  // identity fields. ca|yl|th is unique per planner entry in this corpus.
  if(e.id) return 'id:' + String(e.id);
  if(e._id) return 'id:' + String(e._id);
  return [e.ca || '', e.yl || '', e.th || ''].join('|');
}
function createSnapshot(name){
  // Only the suggestions field (`s`) changes between snapshots in practice.
  // Persisting just that field per entry keeps a 20-snapshot history well
  // under the ~5-10MB localStorage cap, even with a multi-MB data.json.
  const sByKey = {};
  let dropped = 0;
  for(const e of DATA){
    const key = entrySnapshotKey_(e);
    if(!key){ dropped++; continue; }
    if(Object.prototype.hasOwnProperty.call(sByKey, key)){ dropped++; continue; }
    sByKey[key] = JSON.parse(JSON.stringify(e.s || []));
  }
  if(dropped) console.warn('createSnapshot: skipped', dropped, 'entries (missing or duplicate key)');
  const snap = {
    id: 's_' + Date.now() + '_' + Math.random().toString(36).slice(2,7),
    name: name || ('Snapshot ' + new Date().toLocaleString('en-AU')),
    ts: Date.now(),
    format: 'sugs-v1',
    sByKey,
    entryCount: Object.keys(sByKey).length
  };
  SNAPSHOTS.unshift(snap);
  saveSnapshotsToStorage();
  return snap;
}
function restoreSnapshot(id){
  const snap = SNAPSHOTS.find(s => s.id === id);
  if(!snap){ alert('Snapshot not found'); return; }
  if(!confirm(`Restore "${snap.name}"?\n\nThis will replace the current suggestions with the snapshot from ${new Date(snap.ts).toLocaleString('en-AU')}.\n\nA new snapshot of the CURRENT state will be saved first so you can re-undo.`)) return;
  createSnapshot('Before restoring: ' + snap.name);

  if(snap.format === 'sugs-v1' && snap.sByKey){
    // New compact format: patch the suggestions field per entry by key.
    let restored = 0, missing = 0;
    for(const entry of DATA){
      const key = entrySnapshotKey_(entry);
      const sugs = key && snap.sByKey[key];
      if(sugs){
        entry.s = JSON.parse(JSON.stringify(sugs));
        restored++;
      } else {
        missing++;
      }
    }
    setStatus(`Restored snapshot: ${snap.name} (${restored} entries restored${missing ? `, ${missing} not in snapshot` : ''})`);
  } else if(Array.isArray(snap.data)){
    // Legacy full-DATA format — pre-2026-05-20 snapshots still restore.
    DATA.length = 0;
    snap.data.forEach(e => DATA.push(JSON.parse(JSON.stringify(e))));
    setStatus(`Restored snapshot: ${snap.name}`);
  } else {
    alert('Snapshot is in an unrecognised format and cannot be restored.');
    return;
  }

  saveToDrive().catch(showSaveError_);
  if(typeof renderBrowse === 'function') renderBrowse();
  if(typeof renderAuditChart === 'function') renderAuditChart();
  if(typeof renderBulkWelcome === 'function') renderBulkWelcome();
  if(typeof renderSnapshotsList === 'function') renderSnapshotsList();
}
function deleteSnapshot(id){
  const snap = SNAPSHOTS.find(s => s.id === id);
  if(!snap) return;
  if(!confirm(`Delete snapshot "${snap.name}"?\n\nThis cannot be undone.`)) return;
  SNAPSHOTS = SNAPSHOTS.filter(s => s.id !== id);
  saveSnapshotsToStorage();
  renderSnapshotsList();
}
function createManualSnapshot(){
  const name = prompt('Name this snapshot:', 'Manual snapshot ' + new Date().toLocaleString('en-AU'));
  if(!name) return;
  createSnapshot(name);
  renderSnapshotsList();
  setStatus('Snapshot saved ✓');
}
function renderSnapshotsList(){
  const container = document.getElementById('snapshots-list');
  if(!container) return;
  if(!SNAPSHOTS.length){
    container.innerHTML = '<div style="color:var(--dim);font-size:13px;padding:10px 0">No snapshots yet. A snapshot is created automatically before every Bulk AI Edit.</div>';
    return;
  }
  container.innerHTML = SNAPSHOTS.map(snap => {
    const age = Math.round((Date.now() - snap.ts) / 60000);
    const ageStr = age < 1 ? 'just now' : age < 60 ? age + 'm ago' : age < 1440 ? Math.round(age/60) + 'h ago' : Math.round(age/1440) + 'd ago';
    const entryCount = typeof snap.entryCount === 'number'
      ? snap.entryCount
      : (snap.sByKey ? Object.keys(snap.sByKey).length : (snap.data || []).length);
    return `<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--card2);border:1px solid var(--border);border-radius:10px;margin-bottom:6px">
      <span style="font-size:16px">📸</span>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:700;color:var(--text)">${esc(snap.name)}</div>
        <div style="font-size:11px;color:var(--dim)">${ageStr} · ${entryCount} entries</div>
      </div>
      <button class="btn-sm" onclick="restoreSnapshot('${snap.id}')" style="color:var(--lime);border-color:var(--lime)">↺ Restore</button>
      <button class="btn-sm" onclick="deleteSnapshot('${snap.id}')" style="color:#FF8080">✕</button>
    </div>`;
  }).join('');
}

// ========== PLAYBOOKS SYSTEM ==========
let PLAYBOOKS = [];
const PLAYBOOK_KEY = 'dla_playbooks_v1';
const SEED_PLAYBOOKS = [
  { name: 'Diversify most overused tool', prompt: 'Find the most overused tool in the library and propose replacements for the worst offenders using underused alternatives.' },
  { name: 'Scan for Minecraft opportunities', prompt: 'Find opportunities to use verified Minecraft Education lessons from the curated library wherever they genuinely connect to the unit.' },
  { name: 'Scan for Micro:bit opportunities', prompt: 'Find opportunities to use Micro:bit wherever a curated lesson genuinely connects to the unit.' },
  { name: 'Bulk up weak/generic descriptions', prompt: 'Scan the entire library for vague, brief, generic, or weakly-connected descriptions and improve the description using the same tool.' },
  { name: 'Boost hands-on STEM (Year 4+)', prompt: 'Find Year 4, 5 and 6 entries where a hands-on STEM tool (Sphero BOLT, Lego Spike Prime, Micro:bit, CoDrone, 3D Printers) could genuinely connect but is missing.' }
];

function loadPlaybooks(){
  try {
    const raw = localStorage.getItem(PLAYBOOK_KEY);
    if(raw){
      PLAYBOOKS = JSON.parse(raw) || [];
    } else {
      PLAYBOOKS = SEED_PLAYBOOKS.map((p,i) => ({ ...p, id:'pb_seed_'+i, seed:true }));
      savePlaybooks();
    }
  } catch(e){ PLAYBOOKS = SEED_PLAYBOOKS.map((p,i) => ({ ...p, id:'pb_seed_'+i, seed:true })); }
}
function savePlaybooks(){
  try { localStorage.setItem(PLAYBOOK_KEY, JSON.stringify(PLAYBOOKS)); }
  catch(e){ console.warn('Playbook save failed:', e.message); }
}
function savePlaybookFromChat(){
  const lastUser = [...(typeof bulkChatMemory !== 'undefined' ? bulkChatMemory : [])].reverse().find(m => m.role === 'user');
  const input = document.getElementById('bulk-chat-input');
  const fromInput = input?.value?.trim() || '';
  const prompt_ = fromInput || (lastUser?.content || '');
  if(!prompt_){ alert('Type a request in the chat first, or send one, then save it as a playbook.'); return; }
  const name = prompt('Name this playbook:', prompt_.slice(0, 40));
  if(!name) return;
  PLAYBOOKS.unshift({ id: 'pb_' + Date.now() + '_' + Math.random().toString(36).slice(2,6), name, prompt: prompt_ });
  savePlaybooks();
  renderPlaybooksList();
  setStatus('Playbook saved ✓');
}
function runPlaybook(id){
  const pb = PLAYBOOKS.find(p => p.id === id);
  if(!pb) return;
  if(typeof bulkChatQuickStart === 'function') bulkChatQuickStart(pb.prompt);
}
function deletePlaybook(id){
  const pb = PLAYBOOKS.find(p => p.id === id);
  if(!pb) return;
  if(!confirm(`Delete playbook "${pb.name}"?`)) return;
  PLAYBOOKS = PLAYBOOKS.filter(p => p.id !== id);
  savePlaybooks();
  renderPlaybooksList();
}
function renderPlaybooksList(){
  const container = document.getElementById('playbooks-list');
  if(!container) return;
  if(!PLAYBOOKS.length){
    container.innerHTML = '<div style="color:var(--dim);font-size:13px;padding:10px 0">No playbooks yet.</div>';
    return;
  }
  container.innerHTML = PLAYBOOKS.map(pb => {
    const seed = pb.seed ? ' <span style="font-size:9px;padding:2px 6px;border-radius:20px;background:rgba(212,160,23,0.15);color:var(--gold);font-weight:700;letter-spacing:.5px">TEMPLATE</span>' : '';
    return `<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--card2);border:1px solid var(--border);border-radius:10px;margin-bottom:6px">
      <span style="font-size:16px">${pb.seed ? '📘' : '📖'}</span>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:700;color:var(--text)">${esc(pb.name)}${seed}</div>
        <div style="font-size:11px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(pb.prompt)}</div>
      </div>
      <button class="btn-sm" onclick="runPlaybook('${pb.id}')" style="color:var(--gold);border-color:var(--gold)">▶ Run</button>
      ${pb.seed ? '' : `<button class="btn-sm" onclick="deletePlaybook('${pb.id}')" style="color:#FF8080">✕</button>`}
    </div>`;
  }).join('');
}

loadSnapshots();
loadPlaybooks();

// ========== TOOL INVENTORY UI ==========
const YEAR_LEVEL_CHOICES = [
  { value: -2, label: '3 Year Old Kinder' },
  { value: -1, label: '4 Year Old Kinder' },
  { value: 0, label: 'Prep' },
  { value: 1, label: 'Year 1' },
  { value: 2, label: 'Year 2' },
  { value: 3, label: 'Year 3' },
  { value: 4, label: 'Year 4' },
  { value: 5, label: 'Year 5' },
  { value: 6, label: 'Year 6' }
];

