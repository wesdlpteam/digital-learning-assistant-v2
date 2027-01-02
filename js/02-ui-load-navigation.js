function esc(s){
  return cleanTextCorruption_(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function linkify(s){ return esc(cleanTextCorruption_(s)).replace(/(https?:\/\/[^\s)&<]+)/g, '<a href="$1" target="_blank" style="color:var(--mint);text-decoration:none;word-break:break-all">$1</a>'); }
function caCol(ca){ return CAMPUS_COL[normCa(ca)]||CAMPUS_COL[ca]||'#818cf8'; }

const STUDIO_MOBILE_NAV_QUERY = '(max-width: 900px)';

function studioUsesMobileNav_(){
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(STUDIO_MOBILE_NAV_QUERY).matches;
}

function setStudioDrawerOpen(open, restoreFocus){
  if(typeof document === 'undefined') return;
  const mobile = studioUsesMobileNav_();
  const shouldOpen = !!open && mobile && document.body.classList.contains('app-mode');
  const toggle = document.getElementById('mobile-nav-toggle');
  const backdrop = document.getElementById('mobile-nav-backdrop');
  const sidebar = document.getElementById('sidebar');

  document.body.classList.toggle('mobile-nav-open', shouldOpen);
  if(toggle){
    toggle.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    toggle.setAttribute('aria-label', shouldOpen ? 'Close navigation' : 'Open navigation');
  }
  if(backdrop){
    backdrop.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
    backdrop.tabIndex = shouldOpen ? 0 : -1;
  }
  if(sidebar){
    if(mobile){
      if(!shouldOpen && sidebar.contains(document.activeElement) && toggle) toggle.focus();
      sidebar.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
    }
    else sidebar.removeAttribute('aria-hidden');
  }
  if(!shouldOpen && restoreFocus && toggle) toggle.focus();
}

function toggleStudioDrawer(){
  setStudioDrawerOpen(!document.body.classList.contains('mobile-nav-open'));
}

function closeStudioDrawer(restoreFocus){
  setStudioDrawerOpen(false, restoreFocus);
}

function initStudioMobileNavigation_(){
  const toggle = document.getElementById('mobile-nav-toggle');
  const backdrop = document.getElementById('mobile-nav-backdrop');
  if(toggle) toggle.addEventListener('click', toggleStudioDrawer);
  if(backdrop) backdrop.addEventListener('click', () => closeStudioDrawer(true));
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && document.body.classList.contains('mobile-nav-open')) closeStudioDrawer(true);
  });
  if(typeof window.matchMedia === 'function'){
    const media = window.matchMedia(STUDIO_MOBILE_NAV_QUERY);
    const sync = () => setStudioDrawerOpen(document.body.classList.contains('mobile-nav-open'));
    if(typeof media.addEventListener === 'function') media.addEventListener('change', sync);
    else if(typeof media.addListener === 'function') media.addListener(sync);
  }
  setStudioDrawerOpen(false);
}

if(typeof document !== 'undefined'){
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initStudioMobileNavigation_);
  else initStudioMobileNavigation_();
}

function showScreen(id){
  closeStudioDrawer();
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.body.classList.remove('app-mode');
  document.getElementById('app-content').style.display='none';
  const el=document.getElementById('screen-'+id);
  if(el) el.classList.add('active');
}

function showApp(){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById('app-content').style.display='block';
  document.body.classList.add('app-mode');
  closeStudioDrawer();
}

let _progressTimer = null;
function showProgress(pct){
  const bar = document.getElementById('global-progress-bar');
  if(!bar) return;
  if(pct === null){
    bar.style.width = '100%';
    setTimeout(()=>{ bar.style.transition='none'; bar.style.width='0%'; setTimeout(()=>bar.style.transition='width .3s ease',50); }, 300);
  } else {
    bar.style.width = (pct||10)+'%';
  }
}
function startProgress(){
  showProgress(10);
  let p=10;
  _progressTimer = setInterval(()=>{ if(p<85){p+=2; showProgress(p);} },400);
}
function stopProgress(){
  clearInterval(_progressTimer);
  showProgress(null);
}

function setStatus(msg,type,html){
  const el=document.getElementById('status-bar'); if(!el) return;
  if(html){ el.innerHTML=msg; } else { el.textContent=msg; }
  el.style.color=type==='error'?'#f87171':type==='loading'?'#fbbf24':'#34d399';
  showAwayStatus_(el,type);
}

// The status line sits at the top of the page. When it is scrolled out of sight, the same
// message shows in a small box at the bottom of the screen, so a failed save is never missed.
let AWAY_STATUS=null;
function statusLineInSight_(line){
  return line.getBoundingClientRect().bottom > (window.innerWidth<=900 ? 60 : 0); // the phone header covers the top 60 pixels
}
function hideAwayStatus_(){
  if(!AWAY_STATUS) return;
  clearTimeout(AWAY_STATUS.timer);
  AWAY_STATUS.box.hidden=true;
}
function showAwayStatus_(line,type){
  const words=(line.textContent||'').trim();
  if(!words || statusLineInSight_(line)) return hideAwayStatus_();
  if(!AWAY_STATUS){
    const box=document.createElement('div'), text=document.createElement('span'), close=document.createElement('button');
    box.id='status-away'; box.hidden=true; box.setAttribute('role','status');
    close.type='button'; close.textContent='Close'; close.addEventListener('click',hideAwayStatus_);
    box.append(text,close); document.body.appendChild(box);
    AWAY_STATUS={box,text,timer:null,since:0};
    window.addEventListener('scroll',()=>{ if(!AWAY_STATUS.box.hidden && statusLineInSight_(line)) hideAwayStatus_(); },{passive:true});
  }
  const s=AWAY_STATUS;
  // A quick follow-up message does not wipe an error before it can be read.
  if(type!=='error' && !s.box.hidden && s.box.dataset.type==='error' && Date.now()-s.since<6000) return;
  clearTimeout(s.timer);
  s.box.dataset.type=type||'success'; s.text.textContent=words; s.box.hidden=false; s.since=Date.now();
  if(type!=='error') s.timer=setTimeout(hideAwayStatus_,type==='loading'?15000:5000);
}

// Put a failed save in the status bar in plain English. Used as .catch(showSaveError_)
// on every un-awaited saveToDrive() call so a failed save is never silent.
function showSaveError_(err){
  const raw = err && err.message ? err.message : String(err || 'Unknown error');
  const msg = /^(Not connected|Save failed)/.test(raw) ? raw : 'Save failed: ' + raw;
  try{ setStatus(msg, 'error'); }catch(e){}
  try{ console.error('DLA save error:', err); }catch(e){}
}

async function reconnectDrive(){
  const el=document.getElementById('status-bar');
  if(el){ el.textContent='Reconnecting to Drive…'; el.style.color='#fbbf24'; }
  try{
    const tok=await getDriveToken();
    DRIVE_TOKEN=tok;
    getDriveFileModified().then(meta=>{ if(meta) LAST_KNOWN_MODIFIED=meta.modifiedTime; });
    startConflictPolling();
    setStatus('Reconnected to Drive ✓');
  }catch(e){
    setStatus('Could not reconnect — check your Google account','error');
  }
}

function showBackendScreen(){
  if(typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 600px)').matches){
    showBackendSettingsSheet_();
    return;
  }
  const current = getGASToken();
  const msg = 'Optional backend shared secret. Leave blank unless you have set DLA_SHARED_SECRET in Apps Script Script Properties.';
  const next = prompt(msg, current);
  if(next === null) return;
  if(next.trim()){
    localStorage.setItem('dla_shared_secret', next.trim());
    setStatus('Backend shared secret saved locally');
  } else {
    localStorage.removeItem('dla_shared_secret');
    setStatus('Backend shared secret cleared');
  }
}

function showBackendSettingsSheet_(){
  closeStudioDrawer();
  document.getElementById('backend-settings-overlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'backend-settings-overlay';
  overlay.className = 'studio-sheet-overlay';
  overlay.innerHTML = `
    <div class="studio-sheet-card" role="dialog" aria-modal="true" aria-labelledby="backend-settings-title">
      <div class="studio-sheet-header">
        <div>
          <div class="label" style="margin-bottom:4px">Backend / AI settings</div>
          <h2 id="backend-settings-title">Shared secret</h2>
        </div>
        <button type="button" class="studio-sheet-close" aria-label="Close backend settings">&times;</button>
      </div>
      <p class="studio-sheet-copy">Optional. Leave this blank unless DLA_SHARED_SECRET has also been set in Apps Script Script Properties.</p>
      <label class="label" for="backend-secret-input">Shared secret</label>
      <input id="backend-secret-input" class="inp" type="password" autocomplete="off" placeholder="Leave blank to clear the saved secret">
      <div class="studio-sheet-actions">
        <button type="button" class="btn" data-backend-clear>Clear</button>
        <button type="button" class="btn-pri" data-backend-save>Save settings</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const input = overlay.querySelector('#backend-secret-input');
  const close = () => {
    overlay.remove();
    if(studioUsesMobileNav_()) document.getElementById('mobile-nav-toggle')?.focus();
  };
  input.value = getGASToken();
  overlay.querySelector('.studio-sheet-close').addEventListener('click', close);
  overlay.addEventListener('click', e => { if(e.target === overlay) close(); });
  overlay.addEventListener('keydown', e => {
    if(e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    close();
  });
  overlay.querySelector('[data-backend-clear]').addEventListener('click', () => { input.value = ''; input.focus(); });
  overlay.querySelector('[data-backend-save]').addEventListener('click', () => {
    const next = input.value.trim();
    if(next){
      localStorage.setItem('dla_shared_secret', next);
      setStatus('Backend shared secret saved locally');
    } else {
      localStorage.removeItem('dla_shared_secret');
      setStatus('Backend shared secret cleared');
    }
    close();
  });
  setTimeout(() => input.focus(), 0);
}

// Asks the backend whether this Google account may use the Studio.
// Returns {status:'ok', email} | {status:'denied', email} | {status:'unreachable'}.
// Only an explicit ok:true counts as ok. A network failure, timeout, unreadable
// reply or any other backend error is 'unreachable' (never treated as allowed).
async function checkStudioAccess_(token){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(), 30000);
  try{
    const r=await fetch(SCRIPT_URL,{
      method:'POST',
      headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({ action:'checkAccess', googleAccessToken:token }),
      signal:controller.signal
    });
    const result=JSON.parse(await r.text());
    if(result && result.ok===true){
      return { status:'ok', email:String(result.email||'').toLowerCase().trim() };
    }
    const msg=String((result && result.error) || '');
    if(/^Access denied for /.test(msg)){
      return { status:'denied', email:msg.replace(/^Access denied for /,'').trim() };
    }
    return { status:'unreachable' };
  }catch(e){
    return { status:'unreachable' };
  }finally{
    clearTimeout(timer);
  }
}

// opts.fresh = ask Google for a new token even though one is stored. The stored token
// is left untouched until the new one arrives (other requests keep using it).
async function getDriveToken(opts){
  
  if(DRIVE_TOKEN && !(opts && opts.fresh)) return DRIVE_TOKEN;
  return new Promise((resolve,reject)=>{
    const client=google.accounts.oauth2.initTokenClient({
      client_id:CLIENT_ID,
      scope:'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/spreadsheets.readonly https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/userinfo.email',
      callback:async (resp)=>{
        if(resp.error){ reject(new Error(resp.error)); return; }
        
        // ACCESS CHECK: the backend decides who may use the Studio (it verifies
        // the Google token against its own staff list). Nothing is granted unless
        // the backend says ok; a failed check never lets anyone in.
        const access=await checkStudioAccess_(resp.access_token);
        if(access.status==='denied'){
          // Clear any stored hint so retrying shows the full account picker
          localStorage.removeItem('dla_user_email');
          showAccessDenied(access.email || '(no email)');
          reject(new Error('Access restricted to approved Wesley College DLP staff'));
          return;
        }
        if(access.status!=='ok'){
          reject(new Error('Could not check your access just now. Please try again.'));
          return;
        }
        const email=access.email;
        
        DRIVE_TOKEN=resp.access_token;
        CURRENT_USER_EMAIL=email;
        localStorage.setItem('dla_user_email', email);
        resolve(resp.access_token);
      },
      // Popup blocked or closed: fail straight away instead of waiting for a timeout.
      error_callback:(err)=>{
        reject(new Error('Google sign-in could not open'+(err&&err.type?' ('+err.type+')':'')+'. Allow pop-ups for this site, then try again.'));
      }
    });
    
    
    const hint = localStorage.getItem('dla_user_email') || '';
    client.requestAccessToken({ prompt: hint ? '' : 'select_account', login_hint: hint });
  });
}

function showAccessDenied(email){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById('app-content').style.display='none';
  document.body.classList.remove('app-mode');
  
  let el=document.getElementById('screen-denied');
  if(!el){
    el=document.createElement('div');
    el.id='screen-denied';
    el.style.cssText='min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px;text-align:center';
    el.innerHTML=`<div style="font-size:48px;margin-bottom:20px">🔒</div>
      <h2 style="font-size:24px;font-weight:900;color:var(--text);margin-bottom:10px">Access Restricted</h2>
      <p style="font-size:15px;color:var(--dim);margin-bottom:6px">DLA Studio is restricted to approved Wesley College DLP staff.</p>
      <p style="font-size:13px;color:var(--dim);margin-bottom:6px">If you need access, contact Nathan Benn.</p>
      <p style="font-size:13px;color:#FF8080;margin-bottom:30px">Signed in as: ${esc(email)}</p>
      <button class="btn-pri" onclick="location.reload()" style="padding:12px 28px">Try a different account</button>`;
    document.getElementById('main').appendChild(el);
  }
  el.style.display='flex';
}

// Only supported links can change the start tab after sign-in.
function studioStartTab_(hash){
  const t=String(hash||'').replace(/^#/,'').toLowerCase();
  if(t==='analytics') return 'live';
  return t==='shoutouts' ? t : 'dashboard';
}

async function loadFromDrive(){
  startProgress();
  const btn=document.getElementById('btn-drive');
  const err=document.getElementById('load-err');
  btn.disabled=true; btn.textContent='Connecting…'; err.style.display='none';
  try{
    const tok=await getDriveToken();
    DRIVE_FILE_ID='1x6h0G43CCUiY1H635Rbv2zI8T-6-wTXV';
    // 2026-05-26: Cache-bust query param + no-cache header. Without these
    // Google's CDN happily serves a stale media response for several minutes
    // after the underlying file changes — manifested as "fixes didn't stick"
    // when in fact Drive was already clean.
    // Time-limited (driveFetch_): this runs inside the save queue, so a stalled download
    // must end with a clear message instead of holding up every save behind it.
    DRIVE_TOKEN = tok;
    const r2=await driveFetch_(`https://www.googleapis.com/drive/v3/files/${DRIVE_FILE_ID}?alt=media&supportsAllDrives=true&_=${Date.now()}`,{headers:{'Cache-Control':'no-cache'}},{timeoutMs:DRIVE_FULL_FILE_TIMEOUT_MS_});
    if(!r2.ok) throw new Error(`Failed to load canonical data.json (HTTP ${r2.status})`);
    // 2026-05-27: Fetch mtime BEFORE ingest so the cache stamp written
    // by ingest is fresh. Same reason as reloadFromDrive — otherwise
    // the next session's init-time staleness check has nothing valid
    // to compare against.
    DRIVE_TOKEN = tok;
    const initMeta = await getDriveFileModified();
    if(initMeta) LAST_KNOWN_MODIFIED = initMeta.modifiedTime;
    let loaded;
    try{ loaded = await r2.json(); }
    catch(je){ throw (je && je.name === 'AbortError') ? new Error('Google Drive did not finish sending data.json in time. Check your connection and try again.') : je; }
    ingest(loaded);
    LIBRARIES_READY = false;
    ensureLibrariesLoaded().catch(e => console.warn('Libraries preload failed:', e)); // Load lesson libraries after Drive auth
  }catch(e){
    err.textContent=e.message; err.style.display='block';
    btn.disabled=false; btn.textContent='↑ Load from Google Drive';
  }
}

function ingest(arr, skipCache){
  DATA=Array.isArray(arr)?arr:Object.values(arr);
  if(!skipCache){
    try{
      localStorage.setItem('dla_data', JSON.stringify(DATA));
      if(DRIVE_FILE_ID) localStorage.setItem('dla_file_id', DRIVE_FILE_ID);
      // 2026-05-27: Stamp the cache with Drive's modifiedTime so the
      // init flow can detect staleness across sessions (e.g. when the
      // gas_backend Inspire All / Sweep writes to Drive while the
      // Studio tab is closed, localStorage stays at the old version).
      // Best-effort — if we don't have a fresh mtime yet, leave any
      // existing one in place rather than blanking it.
      if(LAST_KNOWN_MODIFIED) localStorage.setItem('dla_data_mtime', LAST_KNOWN_MODIFIED);
    }catch(e){ /* storage full — skip cache */ }
  }
  
  const campuses=[...new Set(DATA.map(e=>e.ca))].sort();
  const yrs=[...new Set(DATA.map(e=>e.yl))].sort((a,b)=>YR.indexOf(a)-YR.indexOf(b));
  ['f-campus'].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    while(el.options.length>1) el.remove(1);
    campuses.forEach(c=>el.add(new Option(c,c)));
  });
  ['f-year'].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    while(el.options.length>1) el.remove(1);
    yrs.forEach(y=>el.add(new Option(y,y)));
  });
  
  const allTools=[...new Set(DATA.flatMap(e=>getSugs(e).map(s=>sugTool(s)).filter(Boolean)))].sort();
  const toolEl=document.getElementById('f-tool');
  if(toolEl){ while(toolEl.options.length>1) toolEl.remove(1); allTools.forEach(t=>toolEl.add(new Option(t,t))); }
  
  getDriveFileModified({interactive:false}).then(meta=>{ if(meta) LAST_KNOWN_MODIFIED=meta.modifiedTime; });
  startConflictPolling();
  
  const campuses2=[...new Set(DATA.map(e=>e.ca))].sort();
  const yrs2=[...new Set(DATA.map(e=>e.yl))].sort((a,b)=>YR.indexOf(a)-YR.indexOf(b));
  const qc=document.getElementById('q-campus');
  const qy=document.getElementById('q-year');
  if(qc){ while(qc.options.length>1) qc.remove(1); campuses2.forEach(c=>qc.add(new Option(c,c))); }
  if(qy){ while(qy.options.length>1) qy.remove(1); yrs2.forEach(y=>qy.add(new Option(y,y))); }
  showApp();
  
  const emailEl=document.getElementById('sidebar-user-email');
  if(emailEl&&CURRENT_USER_EMAIL) emailEl.textContent=CURRENT_USER_EMAIL;
  // A link ending #shoutouts (the Teams reminder) opens that tab once, then the hash is cleared.
  const startTab=studioStartTab_(window.location&&window.location.hash);
  if(startTab!=='dashboard'){ try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} }
  switchTab(startTab,document.querySelector('.nav-item[data-tab="'+startTab+'"]'));
  renderDashboard();
  // Fetch pending teacher submissions now that sign-in is complete. The blind
  // 1.5s startup timer in js/06 can fire before auth and fail (then never
  // retries), so guarantee a post-auth fetch here to populate the dashboard
  // banner + browse review card.
  if(typeof loadUoiProposals==='function') loadUoiProposals();
}

let LAST_KNOWN_MODIFIED = null;
let SAVE_USER_TAG = null; 

// cfg.interactive=false: background callers (pollers) never trigger a sign-in refresh.
async function getDriveFileModified(cfg){
  if(!DRIVE_FILE_ID||!DRIVE_TOKEN) return null;
  try{
    const r=await driveFetch_(`https://www.googleapis.com/drive/v3/files/${DRIVE_FILE_ID}?fields=modifiedTime,lastModifyingUser`, undefined, cfg);
    if(!r.ok) return null;
    const d=await r.json();
    return d;
  }catch{ return null; }
}

async function saveToDrive(){
  if(!DRIVE_FILE_ID||!DRIVE_TOKEN){
    const notConnected = new Error('Not connected to Google Drive. Sign in again, then save.');
    showSaveError_(notConnected);
    throw notConnected;
  }

  
  const meta=await getDriveFileModified();
  if(meta&&LAST_KNOWN_MODIFIED&&meta.modifiedTime!==LAST_KNOWN_MODIFIED){
    const who=meta.lastModifyingUser?.displayName||'someone else';
    const when=new Date(meta.modifiedTime).toLocaleTimeString('en-AU',{hour:'2-digit',minute:'2-digit'});
    const confirmed=confirm(`⚠ Conflict detected!

${who} saved changes at ${when}.

If you save now, their changes will be overwritten.

Save anyway?`);
    if(!confirmed){ setStatus('Save cancelled — reload to get latest changes','error'); return; }
  }

  startProgress();
  try{
    await fetch(`https://www.googleapis.com/upload/drive/v3/files/${DRIVE_FILE_ID}?uploadType=media`,{
      method:'PATCH',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+DRIVE_TOKEN},
      body:JSON.stringify(DATA,null,2)
    });
    
    const updated=await getDriveFileModified();
    if(updated) LAST_KNOWN_MODIFIED=updated.modifiedTime;
    const now=new Date().toLocaleTimeString('en-AU',{hour:'2-digit',minute:'2-digit'});
    setStatus(`Saved to Drive at ${now}`);
    try{
      localStorage.setItem('dla_data', JSON.stringify(DATA));
      if(LAST_KNOWN_MODIFIED) localStorage.setItem('dla_data_mtime', LAST_KNOWN_MODIFIED);
    }catch(e){}
    updateConflictBar(null);
  stopProgress();
  }catch(e){ stopProgress(); setStatus('Drive save failed: '+e.message,'error'); }
}

let CONFLICT_POLL_INTERVAL=null;
function startConflictPolling(){
  if(CONFLICT_POLL_INTERVAL) return;
  CONFLICT_POLL_INTERVAL=setInterval(async()=>{
    if(document.hidden||!DRIVE_FILE_ID||!DRIVE_TOKEN) return;
    const meta=await getDriveFileModified({interactive:false});
    if(meta&&LAST_KNOWN_MODIFIED&&meta.modifiedTime!==LAST_KNOWN_MODIFIED){
      const who=meta.lastModifyingUser?.displayName||'Someone';
      const when=new Date(meta.modifiedTime).toLocaleTimeString('en-AU',{hour:'2-digit',minute:'2-digit'});
      updateConflictBar(`${who} updated the file at ${when} — your view may be out of date.`);
    }
  }, 60000);
}

function updateConflictBar(msg){
  if(msg){
    setStatus('⚠ '+msg+' — ', 'error', true);
    const el=document.getElementById('status-bar');
    if(el){
      const link=document.createElement('span');
      link.textContent='Reload latest';
      link.style.cssText='text-decoration:underline;cursor:pointer;font-weight:700';
      link.onclick=reloadFromDrive;
      el.appendChild(link);
    }
  }
}

async function reloadFromDrive(){
  if(!DRIVE_FILE_ID||!DRIVE_TOKEN) return;
  updateConflictBar(null);
  setStatus('Reloading…','loading');
  startProgress();
  try{
    // 2026-05-26: Cache-bust query param + no-cache header. Without these
    // Google's CDN serves a stale media response after recent Drive writes,
    // making reloadFromDrive return data that doesn't reflect the current
    // file. This was the root cause of the 2026-05-26 "fixes don't stick"
    // debug — Drive was clean, but the CDN kept replaying the pre-fix blob.
    const r=await driveFetch_(`https://www.googleapis.com/drive/v3/files/${DRIVE_FILE_ID}?alt=media&_=${Date.now()}`,{
      headers:{'Cache-Control':'no-cache'}
    });
    if(!r.ok) throw new Error(r.status===401 ? 'Google sign-in expired. Sign in again, then reload.' : `Could not read data.json from Drive (HTTP ${r.status})`);
    const arr=await r.json();
    // 2026-05-27: Fetch fresh mtime BEFORE ingest so the cache stamp
    // written by ingest reflects Drive's truth-at-fetch-time, not the
    // previously-stamped LAST_KNOWN_MODIFIED. Without this, the cache
    // mtime stays stale and the next init-time staleness check
    // re-triggers an unnecessary reload on every page open.
    const meta=await getDriveFileModified();
    if(meta) LAST_KNOWN_MODIFIED=meta.modifiedTime;
    // Route through ingest() so the localStorage cache (including its
    // mtime stamp) is refreshed. Previously this set DATA in-memory but
    // left dla_data pointing at the stale pre-reload snapshot, which
    // meant the next page refresh would re-load the OLD data.
    ingest(arr);
    const now=new Date().toLocaleTimeString('en-AU',{hour:'2-digit',minute:'2-digit'});
    setStatus(`Reloaded at ${now} — showing latest version`);
    renderDashboard();
    if(CURRENT_ENTRY_IDX!==null) renderEntry(CURRENT_ENTRY_IDX);
  stopProgress();
  }catch(e){ stopProgress(); setStatus('Reload failed: '+e.message,'error'); }
}

function downloadJSON(){
  const b=new Blob([JSON.stringify(DATA,null,2)],{type:'application/json'});
  const u=URL.createObjectURL(b);
  const a=document.createElement('a');
  a.href=u; a.download='data.json'; a.click();
  URL.revokeObjectURL(u);
}

// OpenAI chat-completions adapter.
// Accepts Gemini-style message shape — [{role:'user', parts:[{text:'...'}]}] —
// for minimal diff against call sites, and converts internally to OpenAI format.
async function callAI(contents, systemPrompt, model, _attempt=0){
  const body = withGASToken({
    action: 'callAI',
    contents: contents || [],
    systemPrompt: systemPrompt || '',
    model: model || OPENAI_MODEL,
    maxTokens: 4096,
    temperature: 0.2
  });

  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(), 90000);

  let r, text;
  try {
    r = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    text = await r.text();
  } catch(fetchErr) {
    clearTimeout(timeout);
    if(fetchErr.name === 'AbortError') throw new Error('Request timed out after 90s — try narrowing the request.');
    throw new Error('Could not reach the Apps Script AI backend. Check the GAS deployment URL and access permissions. ' + (fetchErr.message || fetchErr));
  }
  clearTimeout(timeout);

  let d;
  try { d = JSON.parse(text); }
  catch(e){
    const preview = String(text || '').slice(0, 220);
    throw new Error('Apps Script returned a non-JSON response. Check the web app deployment. ' + preview);
  }

  if(!r.ok || d.error){
    const errMsg = d.error || ('Apps Script error ' + r.status);
    if((/rate|429|500|502|503|temporar|overload/i.test(errMsg)) && !/tokens per min|TPM|too large|maximum context/i.test(errMsg) && _attempt < 3){
      const delay = [15000, 30000, 60000][_attempt];
      console.log(`AI backend busy — retrying in ${delay/1000}s (attempt ${_attempt+1}/3)`);
      await new Promise(res=>setTimeout(res, delay));
      return callAI(contents, systemPrompt, model, _attempt+1);
    }
    throw new Error(errMsg);
  }

  const out = d.text || d.content || d.message;
  if(!out) throw new Error('Empty response from Apps Script AI backend — try rephrasing your instruction.');
  return out;
}

// 2026-06-07: live quality grader — POSTs one suggestion to the shared server
// grader (action 'gradesuggestion') and returns {pass, reasons, note}. Any
// failure returns pass:true so the curator is never blocked.
async function gradeSuggestionLive(entry, sugIdx, t, d) {
  try {
    const body = withGASToken({
      action: 'gradesuggestion',
      ca: entry.ca || '', yl: entry.yl || '', th: entry.th || '',
      ci: entry.ci || '', lo: entry.lo || '', sugIdx: sugIdx, t: t || '', d: d || ''
    });
    const r = await fetch(SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const j = JSON.parse(await r.text());
    return (typeof j.pass === 'boolean') ? j : { pass: true, reasons: [], note: '' };
  } catch (e) { console.warn('gradeSuggestionLive failed, passing by default:', e.message); return { pass: true, reasons: [], note: '' }; }
}

function switchTab(tab,btn){
  closeStudioDrawer();
  document.querySelectorAll('.nav-item').forEach(n=>{ n.classList.remove('active'); n.removeAttribute('aria-current'); });
  if(btn){ btn.classList.add('active'); btn.setAttribute('aria-current','page'); }
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  const panel=document.getElementById('panel-'+tab);
  if(panel) panel.classList.add('active');
  PREV_TAB=tab; CURRENT_ENTRY_IDX=null;
  window.scrollTo({top:0,behavior:'instant'});
  // Always re-scan the dashboard when it's shown so whitelist/banned/age changes
  // made on the Bulk tab are reflected immediately (no stale "off whitelist" flags).
  if(tab==='dashboard' && typeof renderDashboard==='function') renderDashboard();
  if(tab==='browse') renderBrowse();
  if((tab==='dashboard'||tab==='browse') && typeof loadUoiProposals==='function') loadUoiProposals();
  if(tab==='audit') renderAudit();
  if(tab==='practice') DlaPracticeStudio.open();
  if(tab==='live') loadLiveAnalytics();
  if(tab==='shoutouts' && typeof loadShoutouts==='function') loadShoutouts();
  if(tab==='tools'){
    initBulkTools();
    renderBulkWelcome();
    renderSnapshotsList();
    renderPlaybooksList();
    if(typeof renderMaintenanceBox === 'function') renderMaintenanceBox();
    if(typeof pollSuggestionAudit === 'function') pollSuggestionAudit();
    ensureLibrariesLoaded().then(() => {
      renderToolInventory();
      renderBulkWelcome();
    }).catch(e => setStatus(`Libraries failed to load: ${e.message}`, 'error'));
  }
  if(tab==='libraries'){
    const shelf=document.getElementById('lib-sections');
    if(shelf && !shelf.querySelector('.card')) shelf.innerHTML='<div style="color:var(--dim);font-size:14px">Loading the lesson libraries…</div>';
    ensureLibrariesLoaded().then(() => renderLibraries()).catch(e => setStatus(`Libraries failed to load: ${e.message}`, 'error'));
  }

}

async function deleteEntry(idx){
  const e = DATA[idx];
  if(!e) return;
  if(!confirm(`Delete "${e.th}" (${e.ca} ${e.yl})?\n\nThis cannot be undone.`)) return;
  DATA.splice(idx, 1);
  let saveErr = null;
  try{ await saveToDrive(); }catch(err){ saveErr = err; }
  if(saveErr) showSaveError_(saveErr);
  else setStatus(`"${e.th}" deleted`);
  closeEntry();
  renderBrowse();
  renderDashboard();
}

// The browser's own Back button used to leave the Studio while a unit was open. Now it closes the unit.
function rememberUnitOpen_(){
  if(history.state && history.state.dlaUnit) return;
  history.scrollRestoration='manual'; // closeEntry puts the list back where it was
  history.pushState({dlaUnit:true},'');
}
function browserBack_(){
  if(CURRENT_ENTRY_IDX===null) return;
  // A pop-up may hold unsaved words, so leave it and the unit as they are.
  if(document.querySelector('body>[id$="-overlay"],.tech-overlay')){ rememberUnitOpen_(); return; }
  closeEntry();
}
if(typeof window!=='undefined' && window.addEventListener) window.addEventListener('popstate',browserBack_);

let LIST_PLACE=null; // where the curator was in the list, so Back can return there
// The units in the list on screen (Browse with its filters, or the Dashboard), in order
function listedUnits_(){
  const rows=[...document.querySelectorAll('.panel.active :is(#browse-list,#issues-list) .row')];
  return [...new Set(rows.map(r=>parseInt((r.getAttribute('onclick')||'').match(/openEntry\((\d+)\)/)?.[1],10)).filter(i=>i>=0))];
}
function showUnitSteps_(idx){
  const box=document.getElementById('entry-steps'); if(!box) return;
  const units=LIST_PLACE?.units||[], at=units.indexOf(idx);
  const step=(name,label,i)=>{
    const u=DATA[i];
    return `<button type="button" class="back-btn" data-step="${name}" ${u?`aria-label="${label} unit: ${esc(u.th)}, ${esc(u.ca)} ${esc(u.yl)}" title="${esc(u.th)}, ${esc(u.ca)} ${esc(u.yl)}" onclick="openEntry(${i})"`:'disabled'}>${label}</button>`;
  };
  box.innerHTML=at<0||units.length<2?'':step('previous','Previous',units[at-1])+`<span>${at+1} of ${units.length}</span>`+step('next','Next',units[at+1]);
}
async function openEntry(idx){
  if(!document.getElementById('panel-entry').classList.contains('active')) LIST_PLACE={y:window.scrollY,el:document.activeElement,units:typeof listedUnits_==='function'?listedUnits_():[]};
  const step=document.activeElement?.dataset?.step; // stay on Next when Next was pressed
  // Render immediately — don't wait for Drive
  CURRENT_ENTRY_IDX=idx;
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  document.getElementById('panel-entry').classList.add('active');
  renderEntry(idx);
  window.scrollTo({top:0,behavior:'instant'});
  if(typeof showUnitSteps_==='function') showUnitSteps_(idx);
  ((step&&document.querySelector(`#entry-steps [data-step="${step}"]:not(:disabled)`))||document.querySelector('#panel-entry .back-btn'))?.focus({preventScroll:true});
  if(typeof history!=='undefined') rememberUnitOpen_();
}
