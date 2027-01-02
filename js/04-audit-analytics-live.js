/* =============================================================
   04-audit-analytics-live.js  -  Live Analytics (ECharts)

   Reads the raw rows from the analytics Google Sheet, builds one model
   with js/03-analytics-model.js, and draws the four sub-tabs from it:
     Overview    is the DLA being used? (also the leadership snapshot)
     Adoption    which teams need a nudge?
     Engagement  which ideas and tools get used?
     Feedback    what teachers wrote, and every "I Used This" row

   Rebuilt 2026-10-09: docs/superpowers/specs/2026-10-09-analytics-rebuild-design.md
   The sheet's own Dashboard tab (old formulas) is no longer read.

   The sandbox demo (tools/browser/studio-shim.js) replaces
   readMultipleRanges, readSheetRange and getAnalyticsSheetTz, and serves
   sample rows keyed by the exact range strings in ANALYTICS_RANGES.
   ECharts is loaded via CDN in DLA_Studio.html.
   ============================================================= */

/* ---------- Palette + chart defaults ---------- */
const ANALYTICS_PALETTE = {
  lime:   '#C5E84A',
  gold:   '#D4A017',
  blue:   '#60B8F0',
  purple: '#9B8BFF',
  orange: '#F5A623',
  salmon: '#FF8080',
  green:  '#52B95C',
  dim:    '#888888',
  border: '#2e2e2e',
  card:   '#1a1a1a',
  card2:  '#222222',
  text:   '#ffffff'
};
// Keys are the canonical names amCampus() returns (js/03).
const CAMPUS_COLOURS = {
  'Elsternwick':       '#818cf8',
  'Glen Waverley':     '#34d399',
  'St Kilda Road':     '#fb923c',
  'Campus not chosen': '#4b5563'
};
const CAMPUS_SHORT = { 'Elsternwick': 'EL', 'Glen Waverley': 'GW', 'St Kilda Road': 'STK' };

// All ECharts instances we own. Keyed by DOM id so we can re-init and resize cleanly.
const ECHART_INSTANCES = {};
let ECHART_RESIZE_TIMER = null;

function echartsReady_(){ return typeof window !== 'undefined' && window.echarts; }

// Studio's CSS uses body{zoom:0.9} below 1400px. ECharts reads mouse events in
// pre-zoom internal coords but reads the chart's bounding rect in post-zoom CSS
// pixels, so the axis pointer drifts ~(1-zoom) to the left/right of the cursor.
// Applying the inverse zoom to the chart host cancels the parent's scaling for
// just that subtree, which keeps event coords consistent. Re-evaluated on every
// mount so it adapts to the responsive breakpoints.
function compensateBodyZoom_(el){
  const bodyZoom = parseFloat(getComputedStyle(document.body).zoom || '1') || 1;
  const factor = bodyZoom && bodyZoom !== 1 ? (1 / bodyZoom) : 1;
  el.style.zoom = factor === 1 ? '' : factor.toFixed(4);
}

function mountChart_(id, option){
  if(!echartsReady_()) return null;
  const el = document.getElementById(id);
  if(!el) return null;
  compensateBodyZoom_(el);
  let inst = ECHART_INSTANCES[id];
  if(!inst || inst.isDisposed()){
    el.innerHTML = '';   // clear any "No data yet" message left in the host
    inst = window.echarts.init(el, null, { renderer:'svg' });
    ECHART_INSTANCES[id] = inst;
  } else {
    inst.resize();
  }
  inst.setOption(option, true);
  return inst;
}

function disposeChart_(id){
  const inst = ECHART_INSTANCES[id];
  if(inst && !inst.isDisposed()) inst.dispose();
  delete ECHART_INSTANCES[id];
}

function resizeAllCharts_(){
  Object.entries(ECHART_INSTANCES).forEach(([id, inst]) => {
    if(!inst || inst.isDisposed()) return;
    const el = document.getElementById(id);
    if(el) compensateBodyZoom_(el);
    inst.resize();
  });
}

function scheduleChartResize_(){
  clearTimeout(ECHART_RESIZE_TIMER);
  ECHART_RESIZE_TIMER = setTimeout(resizeAllCharts_, 120);
}

// Standard look for any chart's grid + axes. Keeps every panel visually consistent.
function chartBase_(){
  return {
    backgroundColor: 'transparent',
    textStyle: { fontFamily: 'Inter, system-ui, sans-serif', color: ANALYTICS_PALETTE.text },
    grid: { left: 56, right: 18, top: 28, bottom: 36, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(20,20,20,0.96)',
      borderColor: ANALYTICS_PALETTE.border,
      borderWidth: 1,
      textStyle: { color: ANALYTICS_PALETTE.text, fontSize: 12 },
      axisPointer: { lineStyle: { color: ANALYTICS_PALETTE.dim } }
    },
    legend: {
      textStyle: { color: ANALYTICS_PALETTE.dim, fontSize: 11 },
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 10,
      top: 2,
      right: 12
    }
  };
}

function axisStyle_(opts){
  return Object.assign({
    axisLine:  { lineStyle: { color: ANALYTICS_PALETTE.border } },
    axisTick:  { show: false },
    axisLabel: { color: ANALYTICS_PALETTE.dim, fontSize: 11 },
    splitLine: { lineStyle: { color: ANALYTICS_PALETTE.border, opacity: 0.4 } }
  }, opts || {});
}

/* ---------- Sub-tab switching ---------- */
let CURRENT_ANALYTICS_SUBTAB = 'overview';

function setAnalyticsSubtab(name){
  CURRENT_ANALYTICS_SUBTAB = name;
  document.querySelectorAll('.analytics-subtab').forEach(t => {
    t.classList.toggle('active', t.dataset.subtab === name);
  });
  document.querySelectorAll('.analytics-subpanel').forEach(p => {
    p.style.display = (p.dataset.subpanel === name) ? 'block' : 'none';
  });
  // ECharts canvases freeze if they were sized while hidden — resize on reveal.
  setTimeout(resizeAllCharts_, 30);
}

window.addEventListener('resize', scheduleChartResize_);
window.addEventListener('orientationchange', scheduleChartResize_);

/* ---------- Small helpers ---------- */
// Made once. Making a date format for every row was most of the wait when Analytics opened.
const DAY_FORMAT_ = new Intl.DateTimeFormat('en-AU', { day:'numeric', month:'short' });
const DATE_FORMAT_ = new Intl.DateTimeFormat('en-AU', { day:'numeric', month:'short', year:'2-digit' });
const TIME_FORMAT_ = new Intl.DateTimeFormat('en-AU', { hour:'numeric', minute:'2-digit' });
const write_ = (format, d) => isNaN(d) ? 'Invalid Date' : format.format(d);
function fmtDay_(d){ return d ? write_(DAY_FORMAT_, d) : ''; }
function fmtWhen_(d){
  if(!d) return 'date unknown';
  return write_(DATE_FORMAT_, d) + ', ' + write_(TIME_FORMAT_, d);
}
function plural_(n, one, many){ return n + ' ' + (n === 1 ? one : (many || one + 's')); }
function windowStart_(m, n){ return new Date(m.now.getTime() - (n || 1) * AM_WINDOW_DAYS * AM_DAY_MS); }
function campusColour_(c){ return CAMPUS_COLOURS[c] || ANALYTICS_PALETTE.lime; }
function byNewest_(a, b){ return (b.ts ? b.ts.getTime() : 0) - (a.ts ? a.ts.getTime() : 0); }

/* ---------- Sheet reads ---------- */
// Open-ended ranges: the old fixed A1:F5000 caps would silently drop the
// newest rows once a sheet outgrew them.
const ANALYTICS_RANGES = {
  analytics:    'Analytics!A:F',
  used:         'Used!A:G',
  feedback:     'Feedback!A:G',
  intent:       'Intent!A:G',
  interactions: 'Interactions!A:G'
};
// Raw cell values, not display text: timestamps arrive as serial numbers
// whatever format a cell has (half the Analytics column displays date-only).
const ANALYTICS_READ_OPTS = 'valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER';

async function readSheetRange(range){
  const token = await getDriveToken();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${ANALYTICS_SHEET_ID}/values/${encodeURIComponent(range)}?${ANALYTICS_READ_OPTS}`;
  const r = await fetch(url, { headers: { 'Authorization': 'Bearer ' + token } });
  const d = await r.json();
  if(d.error) throw new Error(d.error.message);
  return d.values || [];
}

async function readMultipleRanges(ranges){
  const token = await getDriveToken();
  const params = ranges.map(r => 'ranges=' + encodeURIComponent(r)).join('&');
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${ANALYTICS_SHEET_ID}/values:batchGet?${params}&${ANALYTICS_READ_OPTS}`;
  const r = await fetch(url, { headers: { 'Authorization': 'Bearer ' + token } });
  const d = await r.json();
  if(d.error) throw new Error(d.error.message);
  return d.valueRanges.map(vr => vr.values || []);
}

// Serial timestamps are wall clock in the spreadsheet's own timezone
// (America/Los_Angeles as of Oct 2026), so the model needs it.
async function getAnalyticsSheetTz(){
  const token = await getDriveToken();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${ANALYTICS_SHEET_ID}?fields=properties.timeZone`;
  const r = await fetch(url, { headers: { 'Authorization': 'Bearer ' + token } });
  const d = await r.json();
  if(d && d.error) throw new Error(d.error.message);
  const tz = d && d.properties && d.properties.timeZone;
  if(!tz) throw new Error('The spreadsheet time zone is unavailable. Press Refresh to try again.');
  // Validate even when there are no serial timestamps. A guessed timezone
  // can move visits into the wrong reporting period.
  new Intl.DateTimeFormat('en-AU', { timeZone: tz });
  return tz;
}

/* ---------- Load + render ---------- */
// Plain words for a screen that could not load: what happened, what to do next, then the technical detail.
function loadErrorHtml_(what, err, retry){
  const raw=err && err.message ? err.message : String(err || '');
  const next=/failed to fetch|networkerror|load failed/i.test(raw) ? `Check your internet connection, then ${retry}.`
    : /401|expired|invalid authentication|unauthenticated|credential/i.test(raw) ? 'Your Google sign-in may have run out. Reload the page and sign in again.'
    : /403|permission/i.test(raw) ? 'Your Google account may not have access. Check you are signed in with your Wesley account.'
    : `Wait a minute, then ${retry}.`;
  return `<div role="alert" style="font-size:14px;line-height:1.6"><div style="color:#FF8080;font-weight:700">${esc(what)}</div><div style="color:var(--text)">${esc(next)}</div>${raw ? `<div style="color:var(--dim);font-size:12px;margin-top:6px">Details: ${esc(raw)}</div>` : ''}</div>`;
}

async function loadLiveAnalytics(){
  const loading = document.getElementById('live-loading');
  const contentEl = document.getElementById('live-content');
  const lastUpdated = document.getElementById('live-last-updated');
  const btn = document.getElementById('btn-refresh-live');
  const dot = document.getElementById('live-dot');

  if(loading){
    // Keep the original loading message so a retry after an error does not show the old error.
    if(loading.dataset.origHtml === undefined) loading.dataset.origHtml = loading.innerHTML;
    else loading.innerHTML = loading.dataset.origHtml;
    loading.style.display = 'block';
  }
  if(contentEl) contentEl.style.display = 'none';
  if(btn) btn.disabled = true;
  if(dot) dot.style.background = '#fbbf24';

  try{
    // A missing optional tab fails a batched read. Keep these independent
    // and distinguish a failed read (null) from a successfully empty tab ([]).
    const optional = range => readSheetRange(range).catch(err => {
      console.info(range + ' unavailable:', (err && err.message) || err);
      return null;
    });
    const [tz, [analyticsRows, usedRows, feedbackRows], intentRows, interactionRows] = await Promise.all([
      getAnalyticsSheetTz(),
      readMultipleRanges([ANALYTICS_RANGES.analytics, ANALYTICS_RANGES.used, ANALYTICS_RANGES.feedback]),
      optional(ANALYTICS_RANGES.intent),
      optional(ANALYTICS_RANGES.interactions)
    ]);
    const unavailable = { intent: intentRows === null, interactions: interactionRows === null };
    const missing = [];
    if(unavailable.intent) missing.push('Intent');
    if(unavailable.interactions) missing.push('Interactions');
    // Bulk chat (js/09) reads this for its "suggestions are ignored" hint.
    window._usedRowsCache = usedRows;
    window._analyticsModel = buildAnalyticsModel(
      { analytics: analyticsRows, used: usedRows, intent: intentRows, interactions: interactionRows, feedback: feedbackRows },
      {
        tz, unavailable,
        now: new Date(),
        units: (typeof DATA !== 'undefined' && Array.isArray(DATA)) ? DATA : [],
        normaliseTool: (typeof normaliseToolName === 'function') ? normaliseToolName : null
      }
    );

    // Show the panel BEFORE drawing. ECharts measures its host when it mounts,
    // and a hidden host measures 0px wide (the old squashed growth chart).
    if(loading) loading.style.display = 'none';
    if(contentEl) contentEl.style.display = 'block';
    renderAnalyticsDashboard_();
    setTimeout(resizeAllCharts_, 30);

    if(dot) dot.style.background = missing.length ? '#fbbf24' : 'var(--lime)';
    if(lastUpdated) lastUpdated.textContent = 'Last updated ' + new Date().toLocaleTimeString('en-AU') +
      (missing.length ? '. Partial data. Could not read ' + missing.join(' and ') + '. Press Refresh to retry.'
                      : '. Press Refresh for the newest clicks.');
  }catch(e){
    window._analyticsModel = null;
    if(lastUpdated) lastUpdated.textContent = 'Refresh failed. Press Refresh to try again.';
    if(loading) loading.innerHTML = loadErrorHtml_('The analytics could not be loaded.', e, 'press Refresh');
    if(dot) dot.style.background = '#FF8080';
    console.error(e);
  }
  if(btn) btn.disabled = false;
}

// One failing panel must not blank the rest of the page.
function renderAnalyticsDashboard_(){
  const m = window._analyticsModel;
  if(!m) return;
  [
    ['insights',      () => renderInsights(m)],
    ['ai summary',    () => restoreCachedAISummary_()],
    ['weekly update', () => renderWeeklyUpdate_(m)],
    ['plan list',     () => renderPlanFollowups_(m)],
    ['kpi strip',     () => renderKpiStrip(m)],
    ['growth chart',  () => renderGrowthChart(m)],
    ['team grid',     () => renderTeamGrid(m)],
    ['campus bar',    () => renderCampusBar(m)],
    ['used by team',  () => renderUsedByTeam(m)],
    ['steps',         () => renderEngagementSteps(m)],
    ['interactions',  () => renderInteractionsCard(m)],
    ['tool rankings', () => renderToolRankings(CURRENT_RANKING_SCOPE)],
    ['top pages',     () => renderTopPages(m)],
    ['latest used',   () => renderLatestUsed(m)],
    ['feedback',      () => renderFeedbackList(m)],
    ['click audit',   () => renderUsedAudit(m)]
  ].forEach(([name, fn]) => {
    try { fn(); } catch(e){ console.error('[analytics] ' + name + ' failed:', e); }
  });
}

// Tools the audited suggestion library offers, against how often teachers
// marked them used. scope: 'all' or a campus in any spelling.
function suggestionUsage_(m, scope){
  const campus = scope && scope !== 'all' ? amCampus(scope) : null;
  const tidy = t => (typeof normaliseToolName === 'function') ? (normaliseToolName(t) || t) : t;
  const suggested = Object.create(null);
  if(typeof DATA !== 'undefined' && Array.isArray(DATA)){
    DATA.forEach(e => {
      if(!e || !e.audited) return;
      if(campus && amCampus(e.ca) !== campus) return;
      const sugs = (typeof getSugs === 'function') ? getSugs(e) : (e.sg || []);
      (sugs || []).forEach(s => {
        const tool = tidy(s && s.t ? String(s.t).trim() : '');
        if(tool) suggested[tool] = (suggested[tool] || 0) + 1;
      });
    });
  }
  const used = Object.create(null);
  m.used.forEach(e => { if(e.tool && (!campus || e.campus === campus)) used[e.tool] = (used[e.tool] || 0) + 1; });
  return Object.keys(suggested)
    .map(tool => ({ tool, suggested: suggested[tool], used: used[tool] || 0 }))
    .sort((a, b) => b.suggested - a.suggested || a.tool.localeCompare(b.tool));
}

/* ========================= OVERVIEW ========================= */

/* ---------- Insights ----------
   Rule-based and free. Each rule gives zero or one card, most actionable
   first. Percent changes obey AM_MIN_FOR_PCT, so tiny numbers never
   produce a dramatic headline. */
function showAnalyticsDetail_(target){
  if(target === 'adoption'){
    setAnalyticsSubtab('adoption');
    return;
  }
  setAnalyticsSubtab('engagement');
  const m = window._analyticsModel;
  if(target === 'plans' || target === 'actions'){
    const plans = target === 'plans';
    const filter = document.getElementById(plans ? 'live-plan-campus' : 'live-action-campus');
    if(filter) filter.value = 'all';
    if(plans) renderPlanFollowups_(m);
    else renderInteractionsCard(m);
  } else if(target === 'tools') setRankingScope('all');
  const card = document.getElementById('engagement-' + target);
  if(card){
    card.focus({preventScroll:true});
    card.scrollIntoView({block:'start'});
  }
}

function renderInsights(m){
  const el = document.getElementById('live-insights'); if(!el) return;
  const countEl = document.getElementById('live-insights-count');
  const h = amHeadline(m);
  const ins = [];
  const plansReady = !m.unavailable?.intent;
  const teams = plansReady ? amTeamActivity(m) : [];

  if(h.visits.cur || h.visits.prev){
    const trend = h.visits.pct;
    const title = trend == null || Math.abs(trend) < 15
      ? 'Visits in the last four weeks'
      : `Visits ${trend > 0 ? 'up' : 'down'} ${Math.abs(trend)}%`;
    ins.push({icon:trend < 0 ? '↘' : trend > 0 ? '↗' : '↔', tone:trend >= 15 ? 'positive' : 'neutral', title,
      body:`${plural_(h.visits.cur, 'visit')} in the last four weeks, compared with ${h.visits.prev} in the previous four. Visits that reached a unit went from ${h.unitVisits.prev} to ${h.unitVisits.cur}.`});
  } else if(h.visits.allTime){
    ins.push({icon:'◷',tone:'warning',title:'No recent visits recorded',
      body:'Check the school calendar and tracking before drawing conclusions about usage.'});
  }

  if(plansReady){
    const { recent } = amPlanGroups(m, 'all');
    if(recent.length){
      const teamCount = new Set(recent.map(p => p.team)).size;
      ins.push({icon:'◷', tone:'warning', title:`Check in with ${plural_(teamCount,'team')}`,
        body:`${recent[0].team} marked ${recent[0].tool || 'an idea'} to try. No matching “Used” click has been recorded since. Ask how it went or offer help.`,
        action:{label:'See follow-ups',target:'plans'}});
    }
  }
  if(!m.unavailable?.interactions){
    const stats = amActionStats(m,'all');
    const labels = new Map(INTERACTION_LABELS);
    if(stats.recent){
      const top = stats.kinds.filter(a => a.recent).slice(0,2);
      ins.push({icon:'◉',tone:'neutral',title:plural_(stats.recent,'in-page action') + ' in four weeks',
        body:top.map(a => (labels.get(a.kind) || a.kind) + ' · ' + a.recent).join('  /  '),
        action:{label:'Explore actions by campus',target:'actions'}});
    }
  }
  const quiet = teams.filter(t => t.status === 'quiet').sort((a,b) => b.last - a.last);
  const never = teams.filter(t => t.status === 'never').length;
  if(quiet.length || never){
    const names = quiet.slice(0, 2).map(t => t.campus + ' ' + t.year);
    ins.push({icon:'◎',tone:'neutral',title:'Team activity',
      body:(quiet.length ? `${plural_(quiet.length,'team')} last active two to six weeks ago, including ${names.join(' and ')}. ` : '') +
        (never ? `${never} of ${teams.length} teams have no recorded year-level views, unit views or plan and use clicks.` : ''),
      action:{label:'See team grid',target:'adoption'}});
  }
  const byTeam = new Map();
  m.used.forEach(e => byTeam.set(e.team, (byTeam.get(e.team) || 0) + 1));
  const ranking = [...byTeam].sort((a,b) => b[1] - a[1]);
  if(ranking.length >= 4 && ranking[0][1] >= 5 && ranking[0][1] > ranking[1][1] &&
      ranking[0][1] >= 2 * ranking[Math.floor(ranking.length / 2)][1]){
    ins.push({icon:'★', tone:'positive', title:ranking[0][0] + ' leads on “Used” clicks',
      body:`${ranking[0][1]} clicks recorded all-time. Ask the team which activities they would recommend to colleagues.`,
      action:{label:'See team activity',target:'adoption'}});
  }
  // Visits can be attributed to a campus even when no optional reports arrive.
  const from = windowStart_(m);
  const gap = AM_CAMPUSES.map(campus => {
    const recent = e => e.campus === campus && e.ts && e.ts >= from;
    return { campus, visits:m.visits.filter(recent).length, used:m.used.some(recent) };
  }).filter(x => x.visits >= AM_MIN_FOR_PCT && !x.used).sort((a,b) => b.visits - a.visits)[0];
  if(gap){
    ins.push({icon:'◌',tone:'neutral',title:gap.campus + ' visits',
      body:`${gap.visits} visits in four weeks with no “Used” clicks recorded. Check whether teams know where to find the optional button.`,
      action:{label:'See team activity',target:'adoption'}});
  }
  const dead = suggestionUsage_(m, 'all').filter(t => t.suggested >= 5 && !t.used);
  if(dead.length >= 3){
    ins.push({icon:'◇', tone:'neutral', title:`${dead.length} tools with no “Used” clicks`,
      body:`${dead.slice(0, 3).map(t => t.tool).join(', ')} each appear at least five times in the library. Ask whether the suggestions fit the unit before revising them.`,
      action:{label:'Review tools',target:'tools'}});
  }
  if(!ins.length){
    ins.push({icon:'◷',tone:'neutral',title:'No recent trends to show',
      body:'Refresh after the next session to check for activity.'});
  }
  if(countEl) countEl.textContent = plural_(ins.length, 'insight');
  el.innerHTML = '<div class="insights-grid">' + ins.map(i => `
    <div class="insight-card insight-${i.tone}">
      <div class="insight-head">
        <span class="insight-icon" aria-hidden="true">${i.icon}</span>
        <span class="insight-title">${esc(i.title)}</span>
      </div>
      <div class="insight-body">${esc(i.body)}</div>
      ${i.action ? `<button type="button" class="insight-action" onclick="showAnalyticsDetail_('${i.action.target}')">${esc(i.action.label)} →</button>` : ''}
    </div>
  `).join('') + '</div>';
}

/* ---------- AI executive summary ----------
   Sends counts only to the gas_backend callAI proxy: no rows, no names,
   no feedback text. Cached in sessionStorage so a page reload does not
   spend another call. */
function canSummariseAnalytics_(m){
  return !!m && !(m.unavailable && (m.unavailable.intent || m.unavailable.interactions));
}

function buildAISummaryBrief_(){
  const m = window._analyticsModel;
  if(!canSummariseAnalytics_(m)) return {};
  const h = amHeadline(m);
  const since = windowStart_(m);
  const recent = list => list.filter(e => e.ts && e.ts >= since);
  const tally = (list, key) => list.reduce((o, e) => { const k = e[key]; if(k) o[k] = (o[k] || 0) + 1; return o; }, Object.create(null));
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, count]) => ({ name, count }));
  const teams = amTeamActivity(m);
  const status = s => teams.filter(t => t.status === s).length;
  const actions = amActionStats(m, 'all');
  const labels = new Map(INTERACTION_LABELS);
  return {
    period: 'last 28 days unless noted',
    today: m.now.toLocaleDateString('en-AU', { timeZone:'Australia/Melbourne' }),
    definitions: {
      visit: 'one sitting at the DLA, however many pages it covers',
      team: 'one campus and year level, for example Glen Waverley Year 4',
      clicks: 'Optional anonymous reports. Counts cannot establish classroom use, unique people or individual follow-through.',
      openAfterAWeek: 'All-time plans at least a week old with no matching use report from the same team.'
    },
    visits: { last28: h.visits.cur, previous28: h.visits.prev, allTime: h.visits.allTime, byCampusLast28: tally(recent(m.visits), 'campus') },
    inPageActions: { last28: actions.recent, distinctRecordedSessions: actions.sessions,
      counts: actions.kinds.filter(a => a.recent && labels.has(a.kind))
        .map(a => ({ action: labels.get(a.kind), clicks: a.recent, recordedSessions: a.sessions })) },
    visitsReachingAUnit: { last28: h.unitVisits.cur, previous28: h.unitVisits.prev },
    teams: { total: teams.length, activeLast14Days: status('active'), quiet2to6Weeks: status('quiet'), notSeenFor6WeeksOrNever: status('idle') + status('never') },
    goingToTry: { last28: h.intents.cur, previous28: h.intents.prev, allTime: h.intents.allTime, openAfterAWeek: amOpenIntents(m, 7).length },
    used: { last28: h.used.cur, previous28: h.used.prev, allTime: h.used.allTime,
      topToolsLast28: top(tally(recent(m.used), 'tool'), 8), topTeamsLast28: top(tally(recent(m.used), 'team'), 5) },
    writtenFeedback: { allTime: m.feedback.length, last28: recent(m.feedback).length },
    frequentlySuggestedWithoutUseClicks: suggestionUsage_(m, 'all').filter(t => t.suggested >= 5 && !t.used).slice(0, 6)
      .map(t => ({ tool: t.tool, suggested: t.suggested }))
  };
}

let analyticsSummaryPending = false;
async function generateAISummary(){
  const btn   = document.getElementById('btn-ai-summary');
  const wrap  = document.getElementById('live-ai-summary');
  const snapshot = window._analyticsModel;
  if(!wrap || analyticsSummaryPending || !canSummariseAnalytics_(snapshot)) return;
  if(typeof callAI !== 'function'){
    wrap.style.display = 'block';
    wrap.innerHTML = `<div class="ai-summary-card ai-error">AI proxy is not available in this session. Sign in via the Studio first.</div>`;
    return;
  }
  const brief = buildAISummaryBrief_();
  analyticsSummaryPending = true;
  const originalLabel = btn ? btn.textContent : '';
  if(btn){ btn.disabled = true; btn.textContent = 'Drafting…'; }
  wrap.style.display = 'block';
  wrap.innerHTML = `<div class="ai-summary-card ai-loading">
    <div class="ai-spinner"></div>
    <div>Reading the dashboard numbers and drafting a one-paragraph briefing…</div>
  </div>`;

  const system = `You are a clear, calm internal analyst writing a one-paragraph executive briefing for Wesley College's Digital Learning Programs (DLP) team about adoption of the Digital Learning Assistant (DLA). Your audience is school leadership: no jargon, no AI buzzwords. Lead with the most important fact. Be specific (cite numbers from the brief). End with ONE concrete suggested action. Write plain Australian English. Do not use em dashes.`;

  const userText = `Here is the latest analytics snapshot as JSON. Write a single tight paragraph (max ~140 words) summarising what it shows and what to do next. Do not invent numbers: only use what is in the brief. If the data is sparse, say so plainly. Small numbers are normal for a new tool, so do not dramatise small changes.

If a campus is missing from byCampusLast28, that means zero. Call it out only if it is meaningful.

BRIEF:
\`\`\`json
${JSON.stringify(brief, null, 2)}
\`\`\`

Return plain prose. No headings, no bullets, no quotes.`;

  try {
    const fastModel = (typeof OPENAI_FAST_MODEL !== 'undefined' && OPENAI_FAST_MODEL) ? OPENAI_FAST_MODEL : 'gpt-6.1-sol';
    const raw = await callAI([{ role: 'user', parts: [{ text: userText }] }], system, fastModel);
    if(snapshot !== window._analyticsModel) return; // refreshed while drafting
    const summary = String(raw || '').trim();
    const cleaned = (typeof cleanTextCorruption_ === 'function') ? cleanTextCorruption_(summary) : summary;
    const ts = new Date().toLocaleString('en-AU', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
    wrap.innerHTML = `
      <div class="ai-summary-card">
        <div class="ai-summary-head">
          <span class="ai-summary-icon">✨</span>
          <span class="ai-summary-title">AI executive summary</span>
          <span class="ai-summary-ts">${esc(ts)}</span>
        </div>
        <div class="ai-summary-body">${esc(cleaned)}</div>
        <div class="ai-summary-foot">
          <span>Drafted by ${esc(fastModel)} from the dashboard numbers. Sense-check before sharing.</span>
          <button class="btn-sm" onclick="generateAISummary()" style="margin-left:auto">↻ Redraft</button>
        </div>
      </div>`;
    try { sessionStorage.setItem('dla_ai_summary_cache', JSON.stringify({ ts, text: cleaned, model: fastModel, brief })); } catch(_){}
  } catch(e){
    if(snapshot !== window._analyticsModel) return;
    console.error(e);
    wrap.innerHTML = `<div class="ai-summary-card ai-error">
      <b>Could not draft summary:</b> ${esc(e.message || String(e))}
      <div style="margin-top:8px;font-size:11px;opacity:.7">If this is the first AI call this session, check you're signed in to the Studio.</div>
    </div>`;
  } finally {
    analyticsSummaryPending = false;
    if(btn){ btn.disabled = !canSummariseAnalytics_(window._analyticsModel); btn.textContent = originalLabel || '✨ AI exec summary'; }
  }
}

// A refresh can both change the counts and remove a source. Never leave
// a previous briefing visible alongside a different set of figures.
function restoreCachedAISummary_(){
  const ready = canSummariseAnalytics_(window._analyticsModel);
  const btn = document.getElementById('btn-ai-summary');
  if(btn){
    btn.disabled = analyticsSummaryPending || !ready;
    btn.title = ready ? '' : 'Refresh to load all sheets before drafting a summary.';
  }
  const wrap = document.getElementById('live-ai-summary'); if(!wrap) return;
  wrap.style.display = 'none';
  wrap.innerHTML = '';
  if(!ready) return;
  try {
    const raw = sessionStorage.getItem('dla_ai_summary_cache');
    if(!raw) return;
    const { ts, text, model, brief } = JSON.parse(raw);
    if(!text || JSON.stringify(brief) !== JSON.stringify(buildAISummaryBrief_())) return;
    wrap.style.display = 'block';
    wrap.innerHTML = `
      <div class="ai-summary-card">
        <div class="ai-summary-head">
          <span class="ai-summary-icon">✨</span>
          <span class="ai-summary-title">AI executive summary</span>
          <span class="ai-summary-ts">${esc(ts || '')}</span>
        </div>
        <div class="ai-summary-body">${esc(text)}</div>
        <div class="ai-summary-foot">
          <span>Cached from this session · drafted by ${esc(model || 'AI')}</span>
          <button class="btn-sm" onclick="generateAISummary()" style="margin-left:auto">↻ Redraft</button>
        </div>
      </div>`;
  } catch(_){}
}

/* ---------- Weekly update for Teams ----------
   Only aggregate the required sheets. Dates are local to the campuses,
   independently of the sheet's storage and the viewer's browser. */
function buildWeeklyUpdate_(m){
  const week = 7 * AM_DAY_MS, end = +m.now, start = end - week;
  const visits = m.visits.filter(v => v.ts && v.ts >= start && v.ts <= end);
  const units = visits.filter(v => v.hasUnit).length;
  const previous = amCountBetween(m.visits, start - week, start - 1);
  const views = amCountBetween(m.pageViews, start, end);
  const clicks = amCountBetween(m.used, start, end);
  const stamp = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Melbourne', day: 'numeric', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
  });
  const unitLine = units ? plural_(units, 'visit') + ' included a unit page this week.'
    : 'No visits included a unit page this week.';
  return 'DLA weekly update · ' + stamp.format(start) + ' to ' + stamp.format(end) + '\n\n'
    + 'The DLA recorded ' + plural_(visits.length, 'visit') + ', compared with ' + previous
    + ' in the previous seven days. ' + unitLine + '\n\n'
    + 'This week’s totals include ' + plural_(views, 'page view') + ' and '
    + plural_(clicks, 'click') + ' on the optional “I Used This” button.';
}

function renderWeeklyUpdate_(m){
  const preview = document.getElementById('weekly-preview');
  if(!preview) return;
  preview.value = buildWeeklyUpdate_(m);
  document.getElementById('weekly-copy-status').textContent = '';
  document.getElementById('btn-copy-weekly').disabled = false;
}

async function copyWeeklyUpdate_(){
  const preview = document.getElementById('weekly-preview');
  const status = document.getElementById('weekly-copy-status');
  const text = preview.value;
  if(!text) return;
  status.textContent = '';
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = preview.value === text ? 'Update copied.' : 'Preview refreshed. Copy again for the latest figures.';
  } catch (_) {
    preview.focus();
    preview.select();
    status.textContent = 'Automatic copy unavailable. Use Copy or press Ctrl+C or ⌘C on the selected text.';
  }
}


/* ---------- Headline numbers ---------- */
function renderKpiStrip(m){
  const el = document.getElementById('live-kpi-strip'); if(!el) return;
  const h = amHeadline(m);
  const versus = c => c.pct !== null
    ? `${c.pct >= 0 ? '▲' : '▼'} ${Math.abs(c.pct)}% on the 4 weeks before`
    : `${c.prev} in the 4 weeks before`;
  const kpis = [
    { lbl: 'Visits',                num: h.visits.cur,      sub: versus(h.visits),  extra: `${h.visits.allTime} all-time`,  col: ANALYTICS_PALETTE.blue },
    { lbl: 'Reached a unit',       num: h.unitVisits.cur, sub: versus(h.unitVisits), extra: `${h.unitVisits.allTime} visits all-time`, col: ANALYTICS_PALETTE.purple },
    { lbl: 'Teams active',          needsIntent: true, num: h.teamsActive.cur, sub: `of ${h.teamsActive.total} teams`, extra: '', col: ANALYTICS_PALETTE.lime },
    { lbl: '"Going to try" clicks', needsIntent: true, num: h.intents.cur,     sub: versus(h.intents), extra: `${h.intents.allTime} all-time`, col: ANALYTICS_PALETTE.gold },
    { lbl: '"Used" clicks',         num: h.used.cur,        sub: versus(h.used),    extra: `${h.used.allTime} all-time`,    col: ANALYTICS_PALETTE.lime }
  ];
  if(m.unavailable && m.unavailable.intent){
    for(const kpi of kpis.filter(k => k.needsIntent)){
      kpi.num = '—';
      kpi.sub = 'Intent data unavailable';
      kpi.extra = '';
    }
  }
  el.innerHTML = kpis.map(k => `
    <div class="kpi-card">
      <div class="kpi-lbl">${esc(k.lbl)}</div>
      <div class="kpi-num" style="color:${k.col}">${esc(String(k.num))}</div>
      <div class="kpi-sub">${esc(k.sub)}</div>
      ${k.extra ? `<div class="kpi-extra" style="color:${k.col}">${esc(k.extra)}</div>` : ''}
    </div>
  `).join('');
}

/* ---------- Visits over time ----------
   Top: visits per week (or month) stacked by campus. Bottom, on its own
   axis so small numbers stay readable: "going to try" and "used" clicks. */
let CURRENT_GROWTH_BUCKET = 'week';
let CURRENT_GROWTH_CAMPUS = 'all';

// Shows which filter button is chosen, by colour and to screen readers.
function markChosen_(cls, key, value){
  document.querySelectorAll('.' + cls).forEach(b => {
    const on = b.dataset[key] === value;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

function setGrowthBucket(bucket){
  CURRENT_GROWTH_BUCKET = bucket === 'month' ? 'month' : 'week';
  markChosen_('growth-bucket', 'bucket', CURRENT_GROWTH_BUCKET);
  if(window._analyticsModel) renderGrowthChart(window._analyticsModel);
}

function setGrowthCampus(campus){
  CURRENT_GROWTH_CAMPUS = campus || 'all';
  markChosen_('growth-campus', 'campus', CURRENT_GROWTH_CAMPUS);
  if(window._analyticsModel) renderGrowthChart(window._analyticsModel);
}

function renderGrowthChart(m){
  const id = 'live-growth-chart';
  const chartEl = document.getElementById(id);
  const emptyEl = document.getElementById('live-growth-empty');
  const noteEl  = document.getElementById('live-growth-trend');
  const s = amSeries(m, { bucket: CURRENT_GROWTH_BUCKET, campus: CURRENT_GROWTH_CAMPUS });
  const names = Object.keys(s.visits).filter(n => n !== AM_NO_CAMPUS);
  const sum = a => a.reduce((x, y) => x + y, 0);
  const totalVisits = names.reduce((a, n) => a + sum(s.visits[n]), 0);
  const showIntent = !(m.unavailable && m.unavailable.intent);
  const totalUsed = sum(s.used), totalIntents = showIntent ? sum(s.intents) : null;

  if(!totalVisits && !totalUsed && !totalIntents){
    disposeChart_(id);
    if(chartEl) chartEl.style.display = 'none';
    if(emptyEl){
      emptyEl.style.display = 'block';
      emptyEl.textContent = CURRENT_GROWTH_CAMPUS === 'all' ? 'No visits recorded yet.' : `No visits recorded yet for ${CURRENT_GROWTH_CAMPUS}.`;
    }
    if(noteEl) noteEl.innerHTML = '';
    return;
  }
  if(emptyEl) emptyEl.style.display = 'none';
  if(chartEl) chartEl.style.display = 'block';

  const monthly = CURRENT_GROWTH_BUCKET === 'month';
  const labels = s.starts.map(d => monthly
    ? d.toLocaleDateString('en-AU', { month:'short', year:'2-digit' })
    : d.toLocaleDateString('en-AU', { day:'numeric', month:'short' }));
  const unit = monthly ? 'month' : 'week';
  if(noteEl) noteEl.innerHTML = `
    <span><b>${totalVisits}</b> visits</span>
    <span>${showIntent ? '<b>' + totalIntents + '</b> "going to try"' : 'Intent data unavailable'}</span>
    <span><b>${totalUsed}</b> "used"</span>
    <span style="margin-left:auto">per ${unit}, last ${plural_(labels.length, unit)}. The paler bar is this ${unit} so far.</span>`;

  // The last bar is still filling up, so it is drawn paler and is not read as a drop.
  const soFar = list => list.map((v, i) => i === list.length - 1 ? { value: v, itemStyle: { opacity: .45 } } : v);
  const visitSeries = names.filter(n => s.visits[n].some(v => v)).map(n => ({
    name: n, type: 'bar', stack: 'visits', xAxisIndex: 0, yAxisIndex: 0, barMaxWidth: 28,
    itemStyle: { color: CAMPUS_COLOURS[n] || '#555' }, emphasis: { focus: 'series' },
    data: soFar(s.visits[n])
  }));
  const clickSeries = [
    { name: '"Going to try"', type: 'bar', xAxisIndex: 1, yAxisIndex: 1, barMaxWidth: 12,
      itemStyle: { color: ANALYTICS_PALETTE.gold }, data: soFar(s.intents) },
    { name: '"Used"', type: 'bar', xAxisIndex: 1, yAxisIndex: 1, barMaxWidth: 12,
      itemStyle: { color: ANALYTICS_PALETTE.lime }, data: soFar(s.used) }
  ];
  if(!showIntent) clickSeries.shift();
  const base = chartBase_();
  const opt = Object.assign(base, {
    legend: [
      Object.assign({}, base.legend, { data: visitSeries.map(x => x.name), left: 0, right: 'auto', top: 0 }),
      Object.assign({}, base.legend, { data: clickSeries.map(x => x.name), left: 0, right: 'auto', top: '64%' })
    ],
    grid: [
      { left: 8, right: 12, top: 36, height: '48%', containLabel: true },
      { left: 8, right: 12, top: '74%', bottom: 8, containLabel: true }
    ],
    tooltip: Object.assign(base.tooltip, {
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,255,255,0.04)' } }
    }),
    axisPointer: { link: [{ xAxisIndex: 'all' }] },
    xAxis: [
      axisStyle_({ type: 'category', gridIndex: 0, data: labels, axisLabel: { show: false } }),
      axisStyle_({ type: 'category', gridIndex: 1, data: labels })
    ],
    yAxis: [
      axisStyle_({ type: 'value', gridIndex: 0, minInterval: 1 }),
      axisStyle_({ type: 'value', gridIndex: 1, minInterval: 1, splitNumber: 2 })
    ],
    series: visitSeries.concat(clickSeries)
  });
  mountChart_(id, opt);
}

/* ========================= ADOPTION ========================= */

/* ---------- Team grid: last activity per campus and year level ---------- */
// A touch screen cannot hover, so pressing a team writes its counts under the table.
function showTeamCounts_(el, target){
  const cell = target.closest('.team-cell[title]'), line = el.querySelector('.team-detail');
  if(!cell || !line) return;
  const old = el.querySelector('.team-cell.team-picked');
  if(old) old.classList.remove('team-picked');
  cell.classList.add('team-picked');
  line.textContent = cell.title;
}
function renderTeamGrid(m){
  const el = document.getElementById('live-reach-matrix'); if(!el) return;
  if(m.unavailable && m.unavailable.intent){
    el.innerHTML = '<div class="empty-msg">Team activity needs the Intent sheet. Press Refresh to retry.</div>';
    return;
  }
  const teams = amTeamActivity(m);
  if(!teams.length){
    el.innerHTML = '<div class="empty-msg">No teams found in the unit data yet.</div>';
    return;
  }
  const extras = (list, known) => [...new Set(list)].filter(x => known.indexOf(x) < 0);
  const campuses = AM_CAMPUSES.filter(c => teams.some(t => t.campus === c)).concat(extras(teams.map(t => t.campus), AM_CAMPUSES));
  const years = AM_YEARS.filter(y => teams.some(t => t.year === y)).concat(extras(teams.map(t => t.year), AM_YEARS));
  const byKey = {};
  teams.forEach(t => { byKey[t.key] = t; });
  const count = s => teams.filter(t => t.status === s).length;

  let html = `<div class="reach-summary"><b>${count('active')} of ${teams.length} teams</b> active in the last 2 weeks · ${count('quiet')} quiet (2 to 6 weeks) · ${count('idle') + count('never')} not seen for 6+ weeks or never</div>`;
  html += '<div class="table-scroll"><table class="reach-table team-grid"><thead><tr><th></th>';
  campuses.forEach(c => { html += `<th style="color:${campusColour_(c)}">${esc(c)}</th>`; });
  html += '</tr></thead><tbody>';
  years.forEach(y => {
    html += `<tr><th>${esc(y)}</th>`;
    campuses.forEach(c => {
      const t = byKey[amTeamKey(c, y)];
      if(!t){ html += '<td class="team-cell team-none">·</td>'; return; }
      const tip = `${y} ${c}: ${plural_(t.views, 'year-level or unit page view')}, ${t.intents} "going to try", ${t.used} "used"` +
        (t.last ? `. Last active ${fmtDay_(t.last)}.` : '. Never seen.');
      html += `<td class="team-cell team-${t.status}" title="${esc(tip)}">${esc(t.last ? fmtDay_(t.last) : 'Never')}</td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table></div>';
  html += '<p class="team-detail" role="status"></p>';
  html += '<div class="team-legend"><span><span class="team-key team-active"></span>active in the last 2 weeks</span>' +
    '<span><span class="team-key team-quiet"></span>2 to 6 weeks ago</span>' +
    '<span><span class="team-key team-idle"></span>longer ago, or never</span></div>';
  el.innerHTML = html;
  el.onclick = e => showTeamCounts_(el, e.target);
}

/* ---------- Visits by campus ---------- */
function renderCampusBar(m){
  const id = 'live-campus-chart';
  const host = document.getElementById(id);
  const rows = amCampusTotals(m).filter(r => r.campus !== AM_NO_CAMPUS);
  if(!rows.some(r => r.visits)){
    disposeChart_(id);
    if(host){ host.style.height = ''; host.innerHTML = '<div class="empty-msg">No visits recorded yet.</div>'; }
    return;
  }
  const labels = rows.map(r => r.campus);
  const base = chartBase_();
  const opt = Object.assign(base, {
    legend: { show: false },
    grid: { left: 12, right: 40, top: 8, bottom: 24, containLabel: true },
    tooltip: Object.assign(base.tooltip, {
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,255,255,0.04)' } },
      formatter: params => {
        const r = rows[params[0].dataIndex];
        return `<b>${esc(r.campus)}</b><br/>Visits: <b>${r.visits}</b><br/>Page views: ${r.pageViews}<br/>Avg time per page: ${r.avgSeconds ? r.avgSeconds + 's' : 'n/a'}`;
      }
    }),
    xAxis: axisStyle_({ type: 'value', minInterval: 1 }),
    yAxis: axisStyle_({ type: 'category', data: labels, inverse: true,
      axisLabel: { color: ANALYTICS_PALETTE.text, fontWeight: 600, fontSize: 12 } }),
    series: [{
      name: 'Visits', type: 'bar', barWidth: 22,
      data: rows.map(r => ({ value: r.visits, itemStyle: { color: campusColour_(r.campus), borderRadius: [0, 6, 6, 0] } })),
      label: { show: true, position: 'right', color: ANALYTICS_PALETTE.dim, fontSize: 11 }
    }]
  });
  if(host) host.style.height = Math.max(140, labels.length * 40 + 30) + 'px';
  mountChart_(id, opt);
}

/* ---------- Teams who clicked "I Used This" ---------- */
function renderUsedByTeam(m){
  const el = document.getElementById('live-used-by-team'); if(!el) return;
  const countEl = document.getElementById('live-used-by-team-count');
  if(!m.used.length){
    if(countEl) countEl.textContent = '';
    el.innerHTML = '<div class="empty-msg">No "I Used This" clicks yet.</div>';
    return;
  }
  const tally = {};
  m.used.forEach(e => {
    const t = tally[e.team] || (tally[e.team] = { team: e.team, campus: e.campus, count: 0, last: null });
    t.count++;
    if(e.ts && (!t.last || e.ts > t.last)) t.last = e.ts;
  });
  const sorted = Object.values(tally).sort((a, b) => b.count - a.count || a.team.localeCompare(b.team));
  const max = sorted[0].count;
  if(countEl) countEl.textContent = `${plural_(sorted.length, 'team')} · ${plural_(m.used.length, 'click')}`;
  el.innerHTML = sorted.map((t, idx) => {
    const col = campusColour_(t.campus);
    return `<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
      <div style="width:18px;font-size:11px;color:var(--dim);text-align:right;flex-shrink:0">${idx + 1}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600;margin-bottom:4px;gap:8px">
          <span style="color:${col};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.team)}</span>
          <span style="color:var(--dim);flex-shrink:0">${t.count} · last ${esc(t.last ? fmtDay_(t.last) : 'date unknown')}</span>
        </div>
        <div style="height:6px;background:var(--card2);border-radius:3px">
          <div style="height:100%;border-radius:3px;background:${col};width:${Math.round((t.count / max) * 100)}%"></div>
        </div>
      </div>
    </div>`;
  }).join('');
}

/* ========================= ENGAGEMENT ========================= */

/* ---------- Visits and clicks have different denominators ---------- */
function renderEngagementSteps(m){
  const el = document.getElementById('live-steps'); if(!el) return;
  const s = amSteps(m);
  const stats = [
    ['Visits', s.visits, ANALYTICS_PALETTE.blue],
    ['Visits reaching a unit', s.unitVisits, ANALYTICS_PALETTE.purple],
    ['“Going to try” clicks', m.unavailable?.intent ? null : s.intents, ANALYTICS_PALETTE.gold],
    ['“Used” clicks', s.used, ANALYTICS_PALETTE.lime]
  ];
  el.innerHTML = '<div class="step-row">' + stats.map(([label, value, colour]) => `
    <div class="step-box">
      <div class="step-lbl">${esc(label)}</div>
      <div class="step-num" style="color:${colour}">${value ? value.recent : '—'}</div>
      <div class="step-sub">${value ? value.allTime + ' all-time' : 'Intent data unavailable'}</div>
    </div>`).join('') + '</div>';
}

/* ---------- Team-level coaching follow-ups ---------- */
function renderPlanFollowups_(m){
  const el = document.getElementById('live-plan-list'); if(!el || !m) return;
  const filter = document.getElementById('live-plan-campus');
  if(filter) filter.disabled = !!m.unavailable?.intent;
  if(m.unavailable?.intent){
    el.innerHTML = '<div class="empty-msg">Plan data unavailable. Press Refresh to retry.</div>';
    return;
  }
  const { recent, older } = amPlanGroups(m, filter?.value);
  const rows = list => '<ul class="plan-items">' + list.map(p => {
    const age = Math.floor((m.now - p.latest) / AM_DAY_MS);
    return `<li>
      <div><strong>${esc(p.team)}</strong><small>${esc(p.theme || 'Unit unspecified')}</small></div>
      <div><strong>${esc(p.tool || 'Tool unspecified')}</strong><small>${esc(p.phase)}</small></div>
      <div><strong>${esc(plural_(p.count, 'plan click'))}</strong><small>${esc(fmtDay_(p.latest))} · ${age} days ago</small></div>
    </li>`;
  }).join('') + '</ul>';
  el.innerHTML = (recent.length ? rows(recent)
    : '<div class="empty-msg">No unmatched plans between one and six weeks old.</div>') +
    (older.length ? `<details class="plan-history"><summary>Older than six weeks · ${plural_(older.length, 'activity', 'activities')}</summary>${rows(older)}</details>` : '');
}

// Keep the named event list aligned with the teacher site and the collector.
const INTERACTION_LABELS = [
  ['tech_picker_open', 'Tool picker opened'],
  ['tech_picker_generate', 'Tool selected in picker'],
  ['tech_picker_regen', 'Regenerate clicked in tool picker'],
  ['tech_picker_custom', 'Custom regeneration clicked'],
  ['tech_chip_reopen', 'Saved picker result reopened'],
  ['copilot_open', '“How do I teach this?” opened'],
  ['stem_reveal', 'STEM activity revealed'],
  ['feedback_open', 'Feedback box opened'],
  ['uoi_submit', 'Unit details proposed'],
  ['why_screen_open', '“Why this earns screen time” opened'],
  ['diff_open', 'Differentiation opened'],
  ['planner_fit_open', '“See in planner” opened'],
  ['idea_match', '“Find an idea” opened'],
  ['prepare_lesson', 'Lesson prep opened'],
  ['open_saved', '“My saved ideas” opened'],
  ['continue_unit', 'Previous unit resumed']
];

function renderInteractionsCard(m){
  const el = document.getElementById('live-interactions'); if(!el || !m) return;
  const filter = document.getElementById('live-action-campus');
  if(filter) filter.disabled = !!m.unavailable?.interactions;
  if(m.unavailable?.interactions){
    el.innerHTML = '<div class="empty-msg">In-page actions unavailable. Press Refresh to retry.</div>';
    return;
  }
  const stats = amActionStats(m, filter?.value);
  if(!stats.total){
    el.innerHTML = '<div class="empty-msg">No in-page actions recorded for this selection.</div>';
    return;
  }
  const labels = new Map(INTERACTION_LABELS);
  const peak = stats.kinds[0].recent || 1;
  const rows = stats.kinds.map(a => {
    const width = (100 * a.recent / peak).toFixed(1);
    const date = a.latest ? a.latest.toLocaleDateString('en-AU', {day:'numeric', month:'short', year:'2-digit'}) : '—';
    return `<tr>
      <th scope="row">${esc(labels.get(a.kind) || a.kind)}</th>
      <td><div class="action-meter"><span aria-hidden="true"><i style="width:${width}%"></i></span>${a.recent}</div>
        ${a.sessions ? '<small>' + plural_(a.sessions, 'session') + '</small>' : ''}</td>
      <td>${a.total}</td><td>${esc(date)}</td>
    </tr>`;
  }).join('');
  el.innerHTML = `<div class="action-totals">
    <span><b>${stats.recent}</b> in the last 4 weeks · ${plural_(stats.sessions, 'recorded session')}</span>
    ${stats.unlinked ? '<span>' + plural_(stats.unlinked, 'recent action') + ' without a session ID</span>' : ''}
    <span>${plural_(stats.total, 'action')} total</span>
    <span>${plural_(stats.picker, 'picker submission event')} all-time</span>
  </div>
  <table class="action-table">
    <thead><tr><th scope="col">Action</th><th scope="col">4 weeks</th><th scope="col">All-time</th><th scope="col">Last seen</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

/* ---------- Tools teachers used or planned to try ---------- */
let CURRENT_RANKING_SCOPE = 'all';

function setRankingScope(scope){
  CURRENT_RANKING_SCOPE = scope || 'all';
  markChosen_('ranking-scope', 'scope', CURRENT_RANKING_SCOPE);
  renderToolRankings(CURRENT_RANKING_SCOPE);
}

function renderToolRankings(scope){
  const m = window._analyticsModel; if(!m) return;
  const mostId = 'rankings-most-used-chart';
  const host = document.getElementById(mostId);
  const showIntent = !(m.unavailable && m.unavailable.intent);
  const clicked = amToolUsage(m, scope), tools = clicked.slice(0, 12), rest = clicked.slice(12);
  const more = (n, html) => n ? `<details class="audit-more"><summary>${plural_(n, 'more tool')}</summary>${html}</details>` : '';
  const moreEl = document.getElementById('rankings-more');
  if(moreEl) moreEl.innerHTML = more(rest.length, rest.map(t => `<div class="rank-row"><span class="rank-body rank-tool">${esc(t.tool)}</span><span class="rank-count">${t.used} used${showIntent ? `, ${t.intents} going to try` : ''}</span></div>`).join(''));
  if(!tools.length){
    disposeChart_(mostId);
    if(host){
      host.style.height = '';
      host.innerHTML = showIntent ? '<div class="empty-msg">No "going to try" or "used" clicks yet for this campus.</div>'
                                  : '<div class="empty-msg">No "used" clicks for this campus. Intent data unavailable.</div>';
    }
  } else {
    const labels = tools.map(t => t.tool);
    const base = chartBase_();
    const opt = Object.assign(base, {
      legend: Object.assign(base.legend, { data: ['"Used"', '"Going to try"'] }),
      grid: { left: 12, right: 32, top: 28, bottom: 24, containLabel: true },
      tooltip: Object.assign(base.tooltip, {
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,255,255,0.04)' } }
      }),
      xAxis: axisStyle_({ type: 'value', minInterval: 1 }),
      yAxis: axisStyle_({ type: 'category', data: labels, inverse: true,
        axisLabel: { color: ANALYTICS_PALETTE.text, fontSize: 11, fontWeight: 600,
          formatter: v => v.length > 22 ? v.slice(0, 20) + '…' : v } }),
      series: [
        { name: '"Used"', type: 'bar', stack: 'clicks', barWidth: 14,
          itemStyle: { color: ANALYTICS_PALETTE.lime }, data: tools.map(t => t.used) },
        { name: '"Going to try"', type: 'bar', stack: 'clicks', barWidth: 14,
          itemStyle: { color: ANALYTICS_PALETTE.gold, borderRadius: [0, 4, 4, 0] }, data: tools.map(t => t.intents) }
      ]
    });
    if(!showIntent){
      opt.series.pop();
      opt.legend.data = opt.series.map(x => x.name);
    }
    if(host) host.style.height = Math.max(200, labels.length * 26 + 50) + 'px';
    mountChart_(mostId, opt);
  }

  const deadEl = document.getElementById('rankings-dead');
  if(!deadEl) return;
  const dead = suggestionUsage_(m, scope)
    .filter(t => t.suggested >= 3 && (t.used === 0 || t.suggested / t.used >= 10))
    .map(t => `<div class="dead-row">
        <div class="dead-tool">${esc(t.tool)}</div>
        <div class="dead-sub">Suggested ${t.suggested}× · ${plural_(t.used, 'use click')}</div>
      </div>`);
  deadEl.innerHTML = dead.length
    ? dead.slice(0, 8).join('') + more(dead.length - Math.min(8, dead.length), dead.slice(8).join(''))
    : '<div class="empty-msg">No tools meet this filter.</div>';
}

/* ---------- Top 10 unit pages ---------- */
function renderTopPages(m){
  const id = 'live-top-pages';
  const host = document.getElementById(id);
  const rows = amTopPages(m, 10);
  if(!rows.length){
    disposeChart_(id);
    if(host){ host.style.height = ''; host.innerHTML = '<div class="empty-msg">No unit pages viewed yet.</div>'; }
    return;
  }
  const labels = rows.map(r => `${r.page} (${CAMPUS_SHORT[r.campus] || r.campus} ${r.year})`);
  const base = chartBase_();
  const opt = Object.assign(base, {
    legend: { show: false },
    grid: { left: 12, right: 32, top: 8, bottom: 24, containLabel: true },
    tooltip: Object.assign(base.tooltip, {
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,255,255,0.04)' } },
      formatter: params => {
        const r = rows[params[0].dataIndex];
        return `<b>${esc(r.page)}</b><br/>${esc(r.campus)}, ${esc(r.year)}<br/>Views: <b>${r.views}</b><br/>Avg time: ${r.avgSeconds}s`;
      }
    }),
    xAxis: axisStyle_({ type: 'value', minInterval: 1 }),
    yAxis: axisStyle_({ type: 'category', data: labels, inverse: true,
      axisLabel: { color: ANALYTICS_PALETTE.text, fontSize: 11, fontWeight: 500,
        formatter: v => v.length > 40 ? v.slice(0, 38) + '…' : v } }),
    series: [{
      name: 'Views', type: 'bar', data: rows.map(r => r.views), barWidth: 16,
      itemStyle: { color: ANALYTICS_PALETTE.blue, borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right', color: ANALYTICS_PALETTE.dim, fontSize: 10 }
    }]
  });
  if(host) host.style.height = Math.max(180, labels.length * 28 + 40) + 'px';
  mountChart_(id, opt);
}

/* ---------- Latest "I Used This" clicks ---------- */
function renderLatestUsed(m){
  const el = document.getElementById('live-used'); if(!el) return;
  const list = m.used.slice().sort(byNewest_).slice(0, 15);
  if(!list.length){ el.innerHTML = '<div class="empty-msg">No tools marked as used yet.</div>'; return; }
  el.innerHTML = '<div style="display:flex;flex-direction:column;gap:6px">' + list.map(e => `
    <div style="display:flex;align-items:center;gap:10px;padding:9px 14px;background:var(--card2);border-radius:8px;font-size:12px;flex-wrap:wrap">
      <span style="color:var(--lime);font-size:16px">✓</span>
      <span style="color:${campusColour_(e.campus)};font-weight:700;min-width:100px">${esc(e.campus)}</span>
      <span style="color:var(--gold);font-weight:600;min-width:62px">${esc(e.year)}</span>
      <span style="flex:1;font-weight:600;min-width:120px">${esc(e.tool) || '(no tool)'}</span>
      <span style="color:var(--dim)">${esc(e.theme)}</span>
      <span style="color:var(--dim);flex-shrink:0">${esc(fmtWhen_(e.ts))}</span>
    </div>`).join('') + '</div>';
}

/* ========================= FEEDBACK & AUDIT ========================= */

function renderFeedbackList(m){
  const el = document.getElementById('live-feedback'); if(!el) return;
  const list = m.feedback.slice().sort(byNewest_).slice(0, 20);
  if(!list.length){ el.innerHTML = '<div class="empty-msg">No written feedback yet.</div>'; return; }
  el.innerHTML = list.map(f => `
    <div style="padding:10px 0;border-bottom:1px solid var(--border)">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;flex-wrap:wrap">
        <span style="font-size:11px;color:${campusColour_(f.campus)};font-weight:700">${esc(f.campus)}</span>
        <span style="font-size:11px;color:var(--gold);font-weight:600">${esc(f.year)}</span>
        <span style="font-size:11px;color:var(--dim)">${esc(f.theme)}</span>
        <span style="font-size:11px;color:var(--dim);margin-left:auto">${esc(fmtDay_(f.ts))}</span>
      </div>
      <div style="font-size:11px;color:#9B8BFF;margin-bottom:4px">${esc(f.tool)}${f.phase ? ' · ' + esc(f.phase) : ''}</div>
      <div style="font-size:13px;color:var(--text);line-height:1.5">${esc(typeof DlaPracticeStudio!=="undefined"?DlaPracticeStudio.feedbackText(f.text):f.text)}</div>
    </div>`).join('');
}

/* ---------- Click audit: every "I Used This" row ---------- */
let AUDIT_FILTERS = { campus: 'all', year: 'all', search: '' };

function renderUsedAudit(m){
  m = m || window._analyticsModel;
  if(!m) return;
  const el = document.getElementById('live-used-audit'); if(!el) return;
  const countEl = document.getElementById('live-used-audit-count');
  const events = m.used;

  const yearSel = document.getElementById('audit-year-filter');
  if(yearSel){
    const years = AM_YEARS.filter(y => events.some(e => e.year === y));
    yearSel.innerHTML = '<option value="all">All year levels</option>' + years.map(y => `<option value="${esc(y)}">${esc(y)}</option>`).join('');
    yearSel.value = years.indexOf(AUDIT_FILTERS.year) >= 0 ? AUDIT_FILTERS.year : 'all';
    AUDIT_FILTERS.year = yearSel.value;
  }

  const campus = AUDIT_FILTERS.campus === 'all' ? null : amCampus(AUDIT_FILTERS.campus);
  const q = AUDIT_FILTERS.search.trim().toLowerCase();
  const filtered = events
    .filter(e => !campus || e.campus === campus)
    .filter(e => AUDIT_FILTERS.year === 'all' || e.year === AUDIT_FILTERS.year)
    .filter(e => !q || [e.theme, e.tool, e.phase, e.team].some(v => String(v || '').toLowerCase().includes(q)))
    .sort(byNewest_);

  if(countEl) countEl.textContent = filtered.length === events.length
    ? plural_(filtered.length, 'click')
    : `${filtered.length} of ${plural_(events.length, 'click')}`;

  if(!filtered.length){
    el.innerHTML = '<div class="empty-msg">No matching clicks.</div>';
    return;
  }
  const cap = 300;
  el.innerHTML = filtered.slice(0, cap).map(e => `
    <div style="padding:8px 0;border-bottom:1px solid #2a2a2a;font-size:12px;line-height:1.5">
      <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:2px">
        <span style="color:${campusColour_(e.campus)};font-weight:600">${esc(e.team)}</span>
        <span style="color:var(--dim);font-size:11px;flex-shrink:0">${esc(fmtWhen_(e.ts))}</span>
      </div>
      <div style="color:var(--text)">${esc(e.theme) || '<span style="color:var(--dim)">(no theme)</span>'}</div>
      <div style="color:var(--dim);font-size:11px">${esc(e.tool) || 'no tool'}${e.phase ? ' · ' + esc(e.phase) : ''}</div>
    </div>`).join('') +
    (filtered.length > cap ? `<div style="color:var(--dim);font-size:11px;padding:8px 0;text-align:center">Showing the newest ${cap}. Narrow the filters to see the rest.</div>` : '');
}

function setAuditCampus(c){
  AUDIT_FILTERS.campus = c || 'all';
  markChosen_('audit-campus', 'campus', AUDIT_FILTERS.campus);
  renderUsedAudit();
}
function setAuditYear(y){ AUDIT_FILTERS.year = y || 'all'; renderUsedAudit(); }
function setAuditSearch(s){ AUDIT_FILTERS.search = s || ''; renderUsedAudit(); }
