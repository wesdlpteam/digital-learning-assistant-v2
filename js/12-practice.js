// Lesson review reads the open Studio corpus. Everything is advisory except the
// deliberate, confirmed save/removal of a short, moderated classroom tip.
var DlaPracticeStudio=(function(){
  'use strict';
  const P=DlaPractice,day=86400000;
  const e=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const safeCampus=c=>P.campus(c)||'';
  const model=()=>window._analyticsModel;
  const demo=()=>typeof SCRIPT_URL!=='undefined'&&SCRIPT_URL.startsWith('sandbox:');
  const inv=()=>typeof TOOL_INVENTORY!=='undefined'?TOOL_INVENTORY:{};
  const phase=f=>String(f.phase||'').replace(/ #\d+$/,'');
  const key=(ca,yr,th,t,ph)=>[safeCampus(ca),yr,th,P.toolKey(t),ph].join('|');
  const eventKey=f=>key(f.campus,f.year,f.theme,f.tool,phase(f));
  const rowKey=r=>key(r.u.ca,r.u.yl,r.u.th,r.s.t,r.phase);
  const label=r=>[safeCampus(r.u.ca),r.u.yl,r.u.th,r.label].join(' · ');
  const short=(s,n=174)=>s.length>n?s.slice(0,n-1).replace(/\s\S*$/,'')+'…':s;
  const count=(items,key)=>items.reduce((m,item)=>{const k=key(item);if(k)m.set(k,(m.get(k)||0)+1);return m;},new Map());
  const sorted=map=>[...map].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])));
  function feedbackText(raw){
    const v=P.reflection(raw);
    if(!v)return raw;
    return [v.rating,v.minutes,v.barrier?'Barrier – '+v.barrier:'',v.note,v.share?'Offered for review':'Private feedback'].filter(Boolean).join(' · ');
  }
  function eligibleTip(f,rows){
    const v=P.reflection(f.text);
    if(!v?.share||!v.note.trim()||!v.version)return null;
    const matches=rows.filter(r=>rowKey(r)===eventKey(f)&&P.version(r.u,r.s)===v.version);
    return matches.length===1?matches[0]:null;
  }
  function evaluate(units,inventory,report,tips){
    const rows=units.flatMap(u=>P.list(u));
    const links=count(rows.flatMap(r=>r.refs),ref=>ref.url.replace(/\/+$/,''));
    const repeats=count(rows,r=>String(r.s.d||'').toLowerCase().replace(/\s+/g,' ').trim());
    return rows.map((r,i)=>{
      const score=P.review(r,inventory,report);
      const broken=r.refs.some(ref=>['check','access','missing'].includes(report?.checks?.[ref.url]));
      const shared=r.refs.some(ref=>links.get(ref.url.replace(/\/+$/,''))>=3);
      const school=r.refs.some(ref=>ref.school);
      const repeated=repeats.get(String(r.s.d||'').toLowerCase().replace(/\s+/g,' ').trim())>1;
      const redirect=r.refs.some(ref=>report?.checks?.[ref.url]==='redirect');
      const access=P.accessChecks(r);
      const outside=!r.extra&&!r.stem&&P.eligibility(r.s,r.u.yl,inventory).length>0;
      r.reviewedTip=tips===undefined?r.s.classTip:tips?.[slot(r)];
      const stale=!!r.reviewedTip&&!P.tip(r);
      const source=score.rubric.find(x=>x.name==='Sources');
      const alerts=[];
      if(r.extra)alerts.push('Older project after the current STEM challenge. Hidden from teachers.');
      if(stale)alerts.push('The tip no longer matches. It is hidden from teachers.');
      if(access.length)alerts.push('The 2026 matrix does not confirm student access to '+access.join(' and ')+'. Check locally before recommending this idea.');
      if(outside)alerts.push('Check the tool list or age range.');
      if(broken)alerts.push('Open the public link to check access and relevance.');
      if(repeated)alerts.push('The same description appears more than once.');
      return {...r,i,score,broken,shared,school,redirect,repeated,access,outside,stale,alerts,sourceIssue:source.points<source.max};
    });
  }
  // Checking every activity is slow, and a filter or a tab changes none of them. Keep the last result until a unit, the tool list, the link report or a tip changes.
  let kept=null;
  function checked(units,inventory,report,tips){
    const key=JSON.stringify([units,inventory,report,tips===undefined?'none':{tips}]);
    if(!kept||kept.key!==key||kept.units.length!==units.length||kept.units.some((u,i)=>u!==units[i]))kept={key,units:[...units],rows:evaluate(units,inventory,report,tips)};
    return kept.rows;
  }
  function suggest(target,rows,library={},report={}){
    const pool=new Map(),existing=new Set(target.refs.map(x=>x.url));
    const context=[target.u.ci,target.u.lo,target.s.d].join(' ');
    function add(ref,words,from,year){
      if(!ref||ref.generic||ref.insecure||ref.school||existing.has(ref.url)||['missing','access','check'].includes(report?.checks?.[ref.url]))return;
      const common=P.overlap(context,words);
      if(common.length<2)return;
      const score=common.length+(year===target.u.yl?2:0);
      if((pool.get(ref.url)?.score||0)>=score)return;
      pool.set(ref.url,{ref,from,common:common.slice(0,4),score});
    }
    for(const r of rows){
      if(r.key===target.key||r.outside||r.extra)continue;
      if(Math.abs(P.year(r.u.yl)-P.year(target.u.yl))>2)continue;
      for(const ref of r.refs)add(ref,ref.label+' '+r.s.d,label(r),r.u.yl);
    }
    for(const [lib,lessons] of Object.entries(library||{})){
      if(!Array.isArray(lessons))continue;
      for(const l of lessons){
        if(!l?.url)continue;
        const min=Number((/^(\d+)/.exec(l.ages)||[])[1]);
        if(min>P.year(target.u.yl)+6)continue;
        add(P.resource(l.url,l.title),l.title+' '+l.desc,lib+' library'+(l.ages?' · ages '+l.ages:''));
      }
    }
    return [...pool.values()].sort((a,b)=>b.score-a.score).slice(0,3);
  }
  function metrics(m,rows,scope={}){
    const end=+m.now,start=end-28*day;
    const includes=f=>(!scope.ca||safeCampus(f.campus)===scope.ca)&&(!scope.yl||f.year===scope.yl);
    const recent=f=>includes(f)&&f.ts&&+f.ts>start&&+f.ts<=end;
    const previous=f=>includes(f)&&f.ts&&+f.ts>start-28*day&&+f.ts<=start;
    const current=m.used.filter(recent),plans=m.intents.filter(recent);
    const paired=amPlanPairs(m);
    const used=count(current,eventKey),available=new Set(rows.map(rowKey));
    const tried=new Set([...used.keys()].filter(k=>available.has(k)));
    const tools=new Map();
    for(const r of rows){
      if(r.stem||r.extra)continue;
      const n=used.get(rowKey(r))||0;
      for(const t of new Set(P.tools(r.s))){
        const k=P.toolKey(t);
        if(!tools.has(k))tools.set(k,{t,shown:0,reports:0,tried:0});
        const val=tools.get(k);
        val.shown++;val.reports+=n;if(n)val.tried++;
      }
    }
    const feedback=m.feedback.filter(recent).map(f=>({f,v:P.reflection(f.text)}));
    const open=amOpenIntents(m,7).filter(recent);
    return {current,previous:m.used.filter(previous),plans,paired:plans.filter(f=>paired.has(f)),open,used,tried,
      opportunities:available.size,tools:[...tools.values()].sort((a,b)=>a.tried/a.shown-b.tried/b.shown||b.shown-a.shown),
      topics:sorted(count(open,f=>f.tool)),feedback,ratings:sorted(count(feedback,x=>x.v?.rating)),
      barriers:sorted(count(feedback,x=>x.v?.barrier)),times:sorted(count(feedback,x=>x.v?.minutes)),
      features:count(m.interactions.filter(recent),f=>f.kind)};
  }
  function progression(rows,m){
    const byYear=[...new Set(rows.map(r=>r.u.yl))].sort((a,b)=>P.year(a)-P.year(b));
    const used=m?.used;
    return P.skills.map(([sub,domain])=>({sub,domain,cells:byYear.map(yl=>{
      const hits=rows.filter(r=>r.u.yl===yl&&r.skills.some(s=>s.sub===sub));
      const levels=count(hits,r=>r.independence);
      const reports=used?hits.filter(r=>used.has(rowKey(r))).length:null;
      return {yl,hits,levels,reports};
    })}));
  }
  function message(row,context){
    const unit=row.u,tool=row.s.t;
    const prompt=P.cue(row,context)?.task||short(row.s.d,200);
    const ca={Elsternwick:'EL','St Kilda Road':'SKR','Glen Waverley':'GW'}[safeCampus(unit.ca)];
    const theme={'Who We Are':'WWA','How We Express Ourselves':'HWEO','Where We Are in Place and Time':'WWAIPAT',
      'How We Organise Ourselves':'HWOO','Sharing the Planet':'STP','How the World Works':'HTWW','How the World Works (Solar System)':'HTWWSS','How the World Works (Materials)':'HTWWM'}[unit.th];
    const year=/^(Prep|Year [1-6]|[34] Year Old Kinder)$/.test(unit.yl)?unit.yl.replace(/\s+/g,''):'';
    const link='https://wesdlpteam.github.io/digital-learning-assistant-v2/'+(ca&&theme&&year?'#'+ca+'/'+year+'/'+theme:'');
    const tip=P.tip(row);
    return ['Idea of the fortnight · '+unit.yl+' · '+unit.th,
      'Try '+tool+' with your class. '+prompt,
      tip?'A tip shared by a Wesley colleague — '+tip:'What did students notice? Share a useful change through Feedback so another team can try it.',
      'Open '+row.label+' in the DLA. '+link].join('\n\n');
  }
  const state={view:'lessons',ca:'',yl:'',focus:'priority',q:'',skill:'',limit:12};
  let report=null,examples={},rows=[],reviewPromise,siteData,actions=[],grid=[],draftCache=new Map(),refreshing=false;
  const button=(attr,label,primary=false)=>'<button type="button" class="pr-button'+(primary?' pr-primary':'')+'" '+attr+'>'+e(label)+'</button>';
  const stat=(n,title,desc)=>'<div class="pr-stat"><strong>'+e(n)+'</strong><div>'+e(title)+'</div><small>'+e(desc)+'</small></div>';
  const chip=(text,warn=false)=>'<span class="pr-chip'+(warn?' pr-warn':'')+'">'+e(text)+'</span>';
  function select(label,name,options,value){
    return '<label class="pr-field"><span>'+e(label)+'</span><select name="'+name+'">'+Object.entries(options).map(([k,v])=>'<option value="'+e(k)+'"'+(k===value?' selected':'')+'>'+e(v)+'</option>').join('')+'</select></label>';
  }
  const opts=values=>Object.fromEntries([...new Set(values)].filter(Boolean).map(v=>[v,v]));
  const filter=r=>(!state.ca||safeCampus(r.u.ca)===state.ca)&&(!state.yl||r.u.yl===state.yl);
  const status={ok:'Responded',check:'Check manually',missing:'Missing',access:'Check access',redirect:'Redirected'};
  function source(ref){
    const state=ref.school?'School access':status[report?.checks?.[ref.url]]||'Unchecked';
    return '<div class="pr-source"><a target="_blank" rel="noopener noreferrer" href="'+e(ref.url)+'">'+e(ref.label)+' ↗</a>'+
      '<small>'+e(ref.host)+' · '+e(ref.kind)+' · '+e(state)+'</small></div>';
  }
  function detail(r){
    const rubric=r.score.rubric.map(x=>'<li><b>'+e(x.name)+'</b><span>'+x.points+' / '+x.max+'</span><small>'+e(x.reason)+'</small></li>').join('');
    const link=r.refs.map(source).join('');
    const options=suggest(r,rows,typeof LIBRARIES==='undefined'?{}:LIBRARIES,report);
    const alternate=options.map(({ref,from,common})=>source(ref)+'<p class="pr-note">'+e(from)+' · Overlap includes '+e(common.join(', '))+'</p>').join('');
    return '<div class="pr-inside"><p>'+e(r.s.d)+'</p>'+
      (r.s.why?'<p class="pr-note">'+e(r.s.why)+'</p>':'')+
      (r.line?'<p><b>Possible inquiry connection</b> '+e(r.line)+'</p>':'')+
      '<div class="pr-chips">'+[r.prof.stage,r.independence,...r.skills.map(s=>s.sub)].map(t=>chip(t)).join('')+'</div>'+
      (r.alerts.length?'<p class="pr-caution">'+e(r.alerts.join(' '))+'</p>':'')+
      '<div class="pr-columns"><div><h4>What to check</h4><ul class="pr-rubric">'+rubric+'</ul></div>'+
      '<div><h4>Attached resources</h4>'+(link||'<p class="pr-note">No linked resource. A self-contained activity may work without one.</p>')+
      '<h4>Possible alternatives</h4><p class="pr-note">Similar wording in the library. Open and check access, age, evidence and fit before editing.</p>'+
      (alternate||'<p>No close match found.</p>')+'</div></div>'+
      button('data-open="'+r.i+'"','Open activity in Studio',true)+'</div>';
  }
  function item(r){
    const caution=r.broken||r.access.length||r.outside||r.stale||r.sourceIssue;
    const issues=[r.broken&&'Check link',r.access.length>0&&'Check student app access',r.outside&&'Tool check',r.shared&&'Repeated link',r.repeated&&'Repeated text',
      r.stale&&'Old tip',r.extra&&'Older build',r.school&&'School access',r.redirect&&'Redirect'].filter(Boolean);
    return '<details class="pr-row" data-row="'+r.i+'"><summary><span class="pr-row-title"><small>'+e(label(r))+'</small>'+
      '<strong>'+e(r.s.t)+'</strong><span>'+e(issues.join(' · ')||r.score.flags[0]||'All text checks met. Confirm in context.')+'</span></span>'+
      chip(r.score.score+' / 100',caution||r.score.score<70)+'</summary></details>';
  }
  function lessons(group){
    const categorized={priority:'Review first',all:'All activities',links:'Access or source checks',reused:'Repeated links',school:'School resources',
      redirect:'Redirects',noref:'No linked resource',weak:'Below 70 points',duplicate:'Repeated wording',access:'Check student app access',eligibility:'Tool or age mismatch',legacy:'Older builds (hidden)'};
    const cases={priority:r=>r.stale||r.access.length||r.repeated||r.broken||r.sourceIssue||r.outside||r.score.score<70,
      links:r=>r.broken||r.sourceIssue,reused:r=>r.shared,school:r=>r.school,redirect:r=>r.redirect,noref:r=>!r.refs.length,
      weak:r=>r.score.score<70,duplicate:r=>r.repeated,access:r=>r.access.length>0,eligibility:r=>r.outside,legacy:r=>r.extra};
    const shortlist=group.filter(cases[state.focus]||(()=>true)).filter(r=>!state.q||[r.u.th,r.s.t,r.s.d,...r.refs.map(x=>x.host+' '+x.label)].join(' ').toLowerCase().includes(state.q.toLowerCase()))
      .sort((a,b)=>(b.alerts.length-a.alerts.length)||(a.score.score-b.score.score));
    const links=[...new Set(group.flatMap(r=>r.refs.filter(x=>!x.school).map(x=>x.url)))];
    const checked=links.filter(url=>report?.checks?.[url]).length;
    const date=report?.checkedAt?new Date(report.checkedAt).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'}):'no report loaded';
    return '<div class="pr-stats">'+stat(group.length,'Activities',new Set(group.map(r=>P.unitKey(r.u))).size+' populated units')+
      stat(group.filter(r=>r.refs.length).length,'With a resource','At least one direct link')+
      stat(checked+' / '+links.length,'Public links checked',date)+stat(group.filter(r=>r.broken||r.sourceIssue).length,'Source checks','Activities to open manually')+'</div>'+
      '<p class="pr-note">Scores highlight wording for a human review. A high score cannot confirm good teaching or a working resource. School links are never tested automatically. Repeated means three or more activities across the library.</p>'+
      '<form class="pr-filters">'+select('Show','focus',categorized,state.focus)+'<label class="pr-field pr-stretch"><span>Find a unit, tool or source</span><input type="search" name="q" value="'+e(state.q)+'" placeholder="Search activities"></label>'+
        '<button class="pr-button" type="submit">Search</button></form><h3>'+shortlist.length+' '+(shortlist.length===1?'activity':'activities')+'</h3>'+
      (shortlist.length?shortlist.slice(0,state.limit).map(item).join(''):'<p class="pr-note">No matches in this selection. Choose All activities or clear the filters.</p>')+
      (shortlist.length>state.limit?button('data-more','Show 12 more'):'');
  }
  function skills(group,stats){
    grid=progression(group,stats);
    const cols=grid[0]?.cells||[];
    const active=state.skill?state.skill.split('|').map(Number):[];
    const cell=grid[active[0]]?.cells?.[active[1]];
    return '<h3>Digital skills across year levels</h3><p class="pr-note">Each cell counts activities with related wording'+(stats?', then how many of these have a use report in the last 28 days':'')+
      '. Open a cell to review the suggested level of independence. One activity can cover several skills. A gap is a prompt to check the unit, and a click cannot show student mastery.</p>'+
      '<div class="pr-scroll" tabindex="0" aria-label="Skill opportunities"><table><thead><tr><th>Possible skill</th>'+cols.map(c=>'<th scope="col">'+e(c.yl)+'</th>').join('')+'</tr></thead><tbody>'+
      grid.map((g,i)=>'<tr><th scope="row">'+e(g.sub)+'<small>'+e(g.domain)+'</small></th>'+
        g.cells.map((c,j)=>'<td><button class="pr-cell'+(!c.hits.length?' pr-none':'')+'" type="button" data-cell="'+i+'|'+j+'" aria-pressed="'+(state.skill===i+'|'+j)+'" aria-label="'+e(c.yl+' '+g.sub+', '+c.hits.length+' possibilities'+(stats?', '+c.reports+' tried':''))+'">'+c.hits.length+(stats?' <span>· '+c.reports+'</span>':'')+'</button></td>').join('')+'</tr>').join('')+
      '</tbody></table></div><div id="pr-skill-result" tabindex="-1">'+(cell?'<h3>'+e(cell.yl)+' · '+e(grid[active[0]].sub)+'</h3>'+
      '<div class="pr-chips">'+['Introduce','Practise','Apply independently'].map(l=>chip(l+' · '+(cell.levels.get(l)||0))).join('')+'</div>'+
      (!cell.hits.length?'<p class="pr-note">No clear examples found. Check the wording before planning a new activity.</p>':
        cell.hits.slice(0,state.limit).map(item).join('')+(cell.hits.length>state.limit?button('data-more','Show 12 more'):'')):'')+'</div>';
  }
  function chips(items){
    return items.length?'<div class="pr-chips">'+items.map(([k,n])=>chip(k+' · '+n)).join('')+'</div>':'<p class="pr-note">No reports in this period.</p>';
  }
  function adoption(group,stats){
    if(!stats)return '<p class="pr-note">Load activity to see team trends and ideas for coaching.</p>';
    const s=stats, tools=s.tools.slice(0,state.limit);
    const open=s.topics.slice(0,6);
    const leaders=new Map();
    for(const f of s.current){
      const id=safeCampus(f.campus)+' · '+f.year;
      const match=group.find(r=>rowKey(r)===eventKey(f));
      if(!match||match.stem||match.extra)continue;
      if(!leaders.has(id))leaders.set(id,{tools:new Set(),creative:new Set(),collab:new Set()});
      const team=leaders.get(id);
      for(const t of P.tools(match.s))team.tools.add(P.toolKey(t));
      if(match.skills.some(x=>x.sub==='Original Works'))team.creative.add(match.key);
      if(match.skills.some(x=>x.sub==='Collaboration'))team.collab.add(match.key);
    }
    const notes=[...leaders].filter(([,v])=>v.tools.size>=2||v.creative.size||v.collab.size)
      .sort((a,b)=>b[1].tools.size-a[1].tools.size).slice(0,5);
    return '<h3>Team activity over 28 days</h3><div class="pr-stats">'+stat(s.current.length,'Use reports',s.previous.length+' in the previous 28 days')+
      stat(s.tried.size+' / '+s.opportunities,'Activities tried','Current activity titles matched')+
      stat(s.paired.length+' / '+s.plans.length,'Plans followed by use','Same team and activity')+
      stat(s.open.length,'Plans to revisit','7–28 days old, no later use')+'</div>'+
      '<p class="pr-note">Reports are anonymous team actions. Several teachers may share one mark. Each use can follow just one earlier plan. Counts do not measure individual teachers or learning outcomes.</p>'+
      '<div class="pr-columns"><div class="pr-box"><h4>Where coaching may help</h4>'+chips(open)+'<p>Ask what stopped the team trying one of these planned activities.</p>'+
        '<h4>Reported barriers</h4>'+chips(s.barriers)+'</div><div class="pr-box"><h4>Classroom feedback</h4>'+chips(s.ratings)+
        '<h4>Time teachers reported</h4>'+chips(s.times)+'</div></div>'+
      '<h3>How staff opened the DLA</h3><p class="pr-note">Feature clicks recorded since these controls were added.</p>'+
      chips([['continue_unit','Continue'],['open_saved','Saved'],['idea_match','Find an idea'],['prepare_lesson','Prepare']].map(([k,l])=>[l,s.features.get(k)||0]))+
      '<h3>Ideas for team recognition</h3><p class="pr-note">Ask teams what they tried before sharing a story. Creativity and collaboration come from activity wording.</p>'+
      (notes.length?notes.map(([k,v])=>'<p class="pr-line"><b>'+e(k)+'</b> · '+v.tools.size+' distinct tools · '+v.creative.size+' creative activities · '+v.collab.size+' collaborative activities</p>').join(''):'<p>No matching use reports yet.</p>')+
      '<h3>Use by tool</h3><p class="pr-note">Start with tools that appear often but have few reports. A combined idea counts once for each tool. Older builds and STEM titles are excluded from this comparison.</p>'+
      '<div class="pr-scroll"><table><thead><tr><th>Tool</th><th>Available ideas</th><th>Ideas tried</th><th>Use reports</th></tr></thead><tbody>'+
      tools.map(t=>'<tr><th scope="row">'+e(t.t)+'</th><td>'+t.shown+'</td><td>'+t.tried+'</td><td>'+t.reports+'</td></tr>').join('')+'</tbody></table></div>'+
      (tools.length<s.tools.length?button('data-more','Show 12 more'):'');
  }
  // Keep an editor's unsent rewording in this tab only. Consent is rechecked
  // on every render and never copied into a different submission.
  const tipDrafts=new Map();
  const draftId=f=>JSON.stringify([eventKey(f),f.ts,f.text]);
  function reviewTips(group){
    actions=[];
    const approved=group.filter(r=>r.reviewedTip);
    const candidates=(model()?.feedback||[]).filter(f=>(!state.ca||safeCampus(f.campus)===state.ca)&&(!state.yl||f.year===state.yl)&&P.reflection(f.text)?.share)
      .sort((a,b)=>+b.ts-+a.ts);
    const queue=candidates.slice(0,state.limit).map(f=>{
      const r=eligibleTip(f,group),v=P.reflection(f.text);
      const idx=actions.push({r,f})-1;
      const pending=tipDrafts.get(draftId(f))||'';
      const date=f.ts?f.ts.toLocaleDateString('en-AU'):'';
      return '<details class="pr-row"><summary><span class="pr-row-title"><small>'+e([f.campus,f.year,f.theme,date].filter(Boolean).join(' · '))+'</small><strong>'+e(f.tool)+'</strong>'+
        '<span>'+e([v.rating,v.minutes,v.barrier].filter(Boolean).join(' · '))+'</span></span>'+chip(r?(P.tip(r)?'Tip in place':'For review'):'Lesson changed',!r)+'</summary>'+
        '<div class="pr-inside"><h4>Private submission</h4><p>'+e(v.note)+'</p>'+
        (!r?'<p class="pr-caution">Cannot approve this submission. The exact activity is unavailable or has changed.</p>':
        '<p class="pr-note">'+e(r.s.d)+'</p>'+(P.tip(r)?'<p><b>Current tip</b> '+e(P.tip(r))+'</p>':'')+
        '<form data-approval="'+idx+'"><label class="pr-field"><span>Write a standalone tip without names, classes, contact details or links</span>'+
        '<textarea name="tip" rows="3" minlength="16" maxlength="250" required>'+e(pending)+'</textarea></label>'+
        '<p class="pr-preview" aria-live="polite">'+(pending?'Public preview · '+e(pending):'Public preview will appear here.')+'</p>'+
        '<label class="pr-confirm"><input type="checkbox" name="checked" required> I checked permission, removed identifying details and verified the advice against this lesson.</label>'+
        '<button type="submit" class="pr-button pr-primary"'+(blocked()?' disabled':'')+'>'+(P.tip(r)?'Replace approved tip':'Approve tip for publication')+'</button></form>')+'</div></details>';
    }).join('');
    return '<h3>Teacher tips for review</h3><p class="pr-note">Only submissions offered for sharing are shown. The submission remains private. Reword one useful detail for teachers. A confirmed save adds only that edited tip to the next public data update.</p>'+
      (demo()?'<p class="pr-caution">Sample data. Approval and removal are disabled in this preview.</p>':
        button('data-readtips'+(tipBusy?' disabled':''),tipBusy?'Checking tips…':'Refresh tips')+
        (tipError?'<p class="pr-caution">'+e(tipError)+'</p>':''))+
      (queue||'<p class="pr-note">'+(model()?'No tips offered for this selection.':'Load activity to review submitted tips.')+'</p>')+
      (candidates.length>state.limit?button('data-more','Show 12 more'):'')+
      '<h3>Tips on current activities</h3>'+
      (approved.length?approved.map(r=>'<div class="pr-box"><small>'+e(label(r))+'</small><h4>'+e(r.s.t)+'</h4><p>'+e(P.tip(r)||'Hidden because the lesson changed or the tip needs another check.')+'</p>'+
        button('data-remove="'+r.i+'"'+(blocked()?' disabled':''),'Remove tip')+'</div>').join(''):(!approvals&&!demo()?'':'<p class="pr-note">No tips on these activities yet.</p>'));
  }
  function draft(group){
    if(!state.ca||!state.yl)return '<h3>Idea of the fortnight</h3><p class="pr-note">Select one campus and one year to preview the idea those teachers see on their next visit. You can then edit and copy a short Teams message.</p>';
    const chosen=P.fortnight(group,inv());
    if(!chosen)return '<p class="pr-note">No eligible activities in this year.</p>';
    const draft=message(chosen,examples);
    const key=P.stamp(chosen.key,draft);
    const campus=safeCampus(chosen.u.ca);
    const dest=targetDraft(campus);
    return '<h3>Idea of the fortnight</h3><p class="pr-note">The same pick appears on the DLA home page for a fortnight after a visit to this campus and year. Changes to the library may change the pick.</p>'+
      item(chosen)+'<div class="pr-box"><label class="pr-field"><span>Editable Teams draft</span><textarea name="draft" data-draft="'+e(key)+'" rows="10">'+e(draftCache.get(key)??draft)+'</textarea></label>'+
      '<p class="pr-note">Review the text and open the link before sharing. No new post is sent or scheduled here.</p>'+
      '<div class="pr-controls">'+button('data-copy','Copy message',true)+
      (dest?button('data-append','Add to open Shoutouts draft'):'')+'</div>'+
      '<p class="pr-note">'+(dest?'Adding text changes the open draft only. Continue in Shoutouts to check it.':'Open an editable draft for this campus in Shoutouts to add the message there. You can also paste it into Teams.')+'</p></div>';
  }
  function targetDraft(campus){
    if(demo())return null;
    const card=[...document.querySelectorAll('.shout-card[data-campus]')].find(c=>safeCampus(c.dataset.campus)===campus);
    const box=card?.querySelector('textarea.shout-body');
    return box&&!box.readOnly&&!box.disabled?box:null;
  }
  function notify(msg){
    const status=document.getElementById('pr-status');
    if(status){status.textContent=msg;status.scrollIntoView({block:'nearest'});}
  }
  let approvals=null,tipBusy=false,tipError='';
  const slot=r=>JSON.stringify([P.unitKey(r.u),r.index]);
  const blocked=()=>demo()||tipBusy||!approvals;
  async function tipRequest(payload){
    if(demo()||!DRIVE_TOKEN)throw Error('Connect Studio to review public tips.');
    const timer=new AbortController();
    const stop=setTimeout(()=>timer.abort(),25000);
    try{
      const resp=await fetch(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify(withGASToken(payload)),signal:timer.signal});
      if(!resp.ok)throw Error('Studio could not reach the review service.');
      const result=await resp.json();
      if(!result?.ok||!result.tips||typeof result.tips!=='object'||Array.isArray(result.tips))throw Error(result?.error||'Check the Studio review service.');
      return result.tips;
    }finally{clearTimeout(stop);}
  }
  async function getApprovals(){
    if(demo()||tipBusy)return;
    tipBusy=true;tipError='';
    try{approvals=await tipRequest({action:'reviewedTips'});}
    catch(err){approvals=null;tipError='Could not load approved tips. '+(err.message||'Try again.');}
    finally{tipBusy=false;}
  }
  async function moderate(r,f,text,control){
    if(!r||blocked())return;
    const current=DATA.flatMap(u=>P.list(u)).filter(x=>x.key===r.key&&x.index===r.index&&P.version(x.u,x.s)===P.version(r.u,r.s));
    if(current.length!==1||current[0].s!==r.s||f&&(!eligibleTip(f,current)||!(model()?.feedback||[]).some(x=>draftId(x)===draftId(f)))){
      return notify('This activity or submission changed. Reopen Lesson review and check it again.');
    }
    if(f&&(!P.cleanTip(text)||text.toLowerCase().replace(/\s/g,'')===P.reflection(f.text).note.toLowerCase().replace(/\s/g,''))){
      return notify('Rewrite the tip in 16–250 characters. Remove names, contact details, links and angle brackets.');
    }
    if(!DRIVE_TOKEN||!DRIVE_FILE_ID)return notify('Connect Studio to its Drive file to manage public tips.');
    const approve=f?P.cleanTip(text):'';
    if(!window.confirm((f?'Approve this edited tip for the next public update?\n\n'+approve:'Remove this tip at the next public update?')+'\n\n'+r.s.t))return;
    control.disabled=true;tipBusy=true;
    notify('Saving the reviewed change…');
    let msg='';
    try{
      // Never send the raw note, writer, feedback history or local unit edits.
      approvals=await tipRequest({action:'editReviewedTip',unit:P.unitKey(r.u),index:r.index,
        version:P.version(r.u,r.s),before:r.reviewedTip||null,checked:true,text:approve,remove:!f});
      if(f)tipDrafts.delete(draftId(f));
      msg=f?'Edited tip saved for the next public update.':'Tip removed for the next public update.';
      tipError='';
    }catch(err){
      // A lost response is ambiguous. Reload before allowing another write.
      approvals=null;
      tipError='Could not confirm this change. Refresh tips before trying again. '+(err?.message||'');
    }finally{tipBusy=false;draw();notify(msg||tipError);}
  }
  function host(){return document.getElementById('pr-root');}
  function draw(){
    const root=host();
    if(!root)return;
    const sections={lessons:'Activities',skills:'Skills',adoption:'Team use',tips:'Teacher tips',draft:'Fortnightly idea'};
    rows=checked(DATA,inv(),report,demo()?undefined:approvals);
    const years=[...new Set(DATA.map(u=>u.yl))].sort((a,b)=>P.year(a)-P.year(b));
    const archive=state.view==='lessons'&&state.focus==='legacy';
    const group=rows.filter(r=>filter(r)&&r.extra===archive);
    const stats=model()?metrics(model(),group,state):null;
    const views={lessons,skills,adoption,tips:reviewTips,draft};
    root.innerHTML='<nav aria-label="Lesson review views" class="pr-tabs">'+Object.entries(sections).map(([id,title])=>button('data-view="'+id+'" aria-pressed="'+(state.view===id)+'"',title)).join('')+'</nav>'+
      '<div class="pr-filters">'+select('Campus','ca',{'':'All campuses',...opts(DATA.map(u=>safeCampus(u.ca)))},state.ca)+
      select('Year level','yl',{'':'All year levels',...opts(years)},state.yl)+button('data-reset','Reset')+
      (['adoption','skills','tips'].includes(state.view)?button('data-refresh'+(refreshing?' disabled':''),refreshing?'Loading…':model()?'Refresh activity':'Load activity'):'')+'</div>'+
      (demo()?'<p class="pr-caution">Sandbox preview · sample team activity</p>':'')+
      '<div id="pr-status" role="status"></div>'+
      ((group.length||state.view==='lessons')?views[state.view](group,stats):'<p class="pr-note">No activities in this selection. Try another campus or year.</p>');
  }
  function listen(root){
    root.oninput=event=>{
      const el=event.target;
      if(el.name==='draft')draftCache.set(el.dataset.draft,el.value);
      if(el.name==='tip'){
        const action=actions[el.form.dataset.approval];
        if(action)tipDrafts.set(draftId(action.f),el.value);
        el.form.elements.checked.checked=false;
        el.form.querySelector('.pr-preview').textContent='Public preview · '+el.value;
      }
    };
    root.onchange=event=>{
      const el=event.target;
      if(!['ca','yl','focus'].includes(el.name))return;
      const search=root.querySelector('[name=q]');
      if(search)state.q=search.value.trim();
      state[el.name]=el.value;state.skill='';state.limit=12;draw();
      root.querySelector('[name="'+el.name+'"]')?.focus({preventScroll:true});
    };
    root.onsubmit=event=>{
      event.preventDefault();
      const form=event.target,idx=form.dataset.approval;
      if(idx!==undefined){
        const {r,f}=actions[idx]||{};
        if(form.elements.checked.checked)moderate(r,f,form.elements.tip.value.trim(),form.querySelector('button'));
      }else{
        state.q=form.elements.q.value.trim();state.limit=12;draw();
        root.querySelector('[name=q]')?.focus({preventScroll:true});
      }
    };
    root.onclick=async event=>{
      const b=event.target.closest('button[type="button"]');
      if(!b||b.disabled)return;
      const a=b.dataset;
      let focus='';
      if('readtips' in a||a.view==='tips'){
        state.view='tips';state.limit=12;
        const request=getApprovals();draw();
        await request;
        if(state.view!=='tips')return;
        focus='[data-view="tips"]';
      }else if('view' in a){state.view=a.view;state.limit=12;focus='[data-view="'+state.view+'"]';}
      else if('reset' in a){Object.assign(state,{ca:'',yl:'',skill:'',focus:'priority',q:'',limit:12});focus='[data-reset]';}
      else if('more' in a){state.limit+=12;}
      else if('cell' in a){state.skill=a.cell;state.limit=12;focus='#pr-skill-result';}
      else if('open' in a){
        const r=rows[a.open],idx=DATA.indexOf(r.u);
        if(idx<0||r.u.s[r.index]!==r.s){draw();return notify('The library changed. Select the activity again.');}
        await openEntry(idx);
        const idea=document.getElementById('s'+idx+'_'+r.index);
        if(idea){idea.tabIndex=-1;idea.focus({preventScroll:true});idea.scrollIntoView({block:'center'});}
        return;
      }else if('refresh' in a){
        if(refreshing)return;
        const prev=model();refreshing=true;b.disabled=true;b.textContent='Loading…';
        try{await loadLiveAnalytics();}finally{refreshing=false;draw();}
        if(!model()||prev===model())notify('Activity could not be refreshed. Check the Analytics tab.');
        else notify('Team activity refreshed.');
        return;
      }else if('remove' in a){return moderate(rows[a.remove],null,'',b);}
      else if('copy' in a||'append' in a){
        const field=root.querySelector('[name=draft]'),text=field.value.trim();
        if(!text)return notify('Enter a message first.');
        if('copy' in a){
          try{await navigator.clipboard.writeText(text);notify('Message copied. Review it before sharing.');}
          catch(err){field.focus();field.select();notify('Message selected. Use your keyboard to copy.');}
        }else{
          const box=targetDraft(state.ca);
          if(!box)return notify('Reopen an editable Shoutouts draft first.');
          if(box.value.includes(text))return notify('This message is already in the open draft.');
          box.value=(box.value.trimEnd()+'\n\n'+text).trim();
          box.dispatchEvent(new Event('input',{bubbles:true}));
          // Reveal the existing editor without reloading or posting its draft.
          document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id==='panel-shoutouts'));
          document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.tab==='shoutouts'));
          PREV_TAB='shoutouts';box.focus();box.scrollTop=box.scrollHeight;
        }
        return;
      }else return;
      draw();if(focus)root.querySelector(focus)?.focus({preventScroll:true});
      if('cell' in a)root.querySelector(focus)?.scrollIntoView({block:'start'});
    };
    root.addEventListener('toggle',event=>{
      const d=event.target;
      if(!d.matches('details[data-row]')||!d.open||d.querySelector('.pr-inside'))return;
      d.insertAdjacentHTML('beforeend',detail(rows[d.dataset.row]));
    },true);
  }
  function load(){
    if(!siteData){
      const json=name=>fetch('js/'+name+'.json?v='+APP_VERSION).then(r=>{if(!r.ok)throw Error('Missing '+name);return r.json();}).catch(()=>null);
      siteData=Promise.all([json('resource-health'),json('class-cues')]).then(([health,pack])=>{report=health;examples=pack||{};});
    }
    return siteData;
  }
  async function open(){
    const root=host();if(!root)return;
    if(!root.dataset.ready){listen(root);root.dataset.ready='1';}
    root.innerHTML='<p class="pr-note" role="status">Checking lesson text and resources…</p>';
    const local=load();
    const lib=typeof ensureLibrariesLoaded==='function'&&!demo()?ensureLibrariesLoaded().catch(()=>null):null;
    const present=Promise.all([local,lib,state.view==='tips'?getApprovals():null]);reviewPromise=present;
    await present;
    if(present===reviewPromise)draw();
  }
  return {open,evaluate,checked,metrics,progression,eligibleTip,feedbackText,suggest,message};
})();
