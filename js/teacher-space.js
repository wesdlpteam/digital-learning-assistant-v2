// Personal shortcuts belong to this browser. A team mark from the leaderboard
// is not evidence that the person here saved or used an idea.
var TeacherSpace = (function(){
  'use strict';
  let memory = null;
  const heading=t=>window.DlaPractice?DlaPractice.displayName(t):t;
  const scope = () => 'dla_space_v1:'+_basePath+(_pilotMode==='v3'?':pilot':'');
  const record = value => value && typeof value==='object' && !Array.isArray(value);
  const usable = u => !!(u && Array.isArray(u.s) && u.s.length && !unitNeedsPlannerPopup_(u));
  const personal = k => typeof k==='string' && k.length<=1000 && k.split('|').length>=5;
  function firstVisit(){
    const saves={};
    const legacy = AI_HOOK.startsWith('sandbox:') ? {} : _intentMap();
    for(const [k,v] of Object.entries(legacy)){
      if(v && personal(k) && k.includes('|Pilot v3')===(_pilotMode==='v3')) saves[k]='try';
    }
    return {saves};
  }
  function read(){
    if(memory) return memory;
    try {
      const data=JSON.parse(localStorage.getItem(scope())||'null');
      if(record(data) && record(data.saves)) return data;
    } catch(e){ if(!(e instanceof SyntaxError)) return memory=firstVisit(); }
    return firstVisit();
  }
  function write(data){
    if(memory){ memory=data; return; }
    try{ localStorage.setItem(scope(),JSON.stringify(data)); }
    catch(e){ memory=data; }
  }
  function keys(){
    const saves=read().saves;
    return Object.keys(saves).filter(k=>personal(k) && ['try','saved'].includes(saves[k])).reverse();
  }
  function change(key,kind){
    if(!personal(key))return;
    const data=read();
    if(kind==='undo' && data.saves[key]!=='try')return;
    if(kind==='try' && data.saves[key]==='saved')return;
    delete data.saves[key];
    if(!kind && record(data.lessons))delete data.lessons[key];
    if(kind==='saved'||kind==='try')data.saves[key]=kind;
    write(data);
    refreshCount();
  }
  function refreshCount(){
    const el=document.getElementById('dlaSavedCount');
    if(el)el.textContent=keys().length||'';
  }
  function locate(ca,yl,th){
    if(!Object.hasOwn(CN,ca)||typeof yl!=='string'||typeof th!=='string')return null;
    const units=gu(ca,yl);
    const ui=units.findIndex(u=>u.th===th);
    if(ui<0 || !usable(units[ui]))return null;
    return {ca,yl,th,ui,unit:units[ui]};
  }
  function remember(u){
    if(!usable(u) || !CM[u.ca])return;
    const data=read();
    data.last={ca:CM[u.ca],yl:u.yl,th:u.th};
    baseline(data,data.last);
    write(data);
  }
  function last(){
    const l=read().last;
    return record(l)?locate(l.ca,l.yl,l.th):null;
  }
  function forget(){
    const data=read();delete data.last;write(data);
    const box=document.getElementById('dlaResume');
    document.getElementById('dlaFollow')?.remove();
    if(box){box.remove();document.getElementById('dlaSavedBtn')?.focus();}
  }
  function resolve(key){
    if(!personal(key))return null;
    const parts=key.split('|'), campus=parts.shift(),yl=parts.shift(),th=parts.shift(),phase=parts.pop();
    const tool=parts.join('|');
    const ca=Object.keys(CN).find(k=>CN[k]===campus);
    const loc=locate(ca,yl,th);
    const item={campus,yl,th,tool,phase,seq:-1,loc,ca};
    if(!loc)return item;
    if(phase==='Teacher-picked tool'){item.picked=true;return item;}
    const {mainSugs,stemSug}=splitUnitSugs_(loc.unit);
    let seq=0;
    function match(s,stem,i){
      if(!s || !s.t || s.t.includes('Planner Needed'))return;
      const pilot=loc.unit._pilot;
      const p=stem ? (pilot?.stem?'Pilot v3 STEM':'STEM Design Cycle') :
        (pilot&&s.stage&&s.activity?'Pilot v3':'Suggestion');
      if(p===phase && tool===s.t){
        item.seq=seq;item.idea=s;item.label=stem?'STEM challenge':'Idea '+(i+1);
      }
      seq++;
    }
    mainSugs.forEach((s,i)=>match(s,false,i));
    match(stemSug,true);
    return item;
  }
  function header(){
    return '<button type="button" class="c5-dark-btn dla-saved-btn" id="dlaSavedBtn" aria-haspopup="dialog" onclick="TeacherSpace.show()">'+
      nico('bookmark',15)+'<span><span class="dla-wide">My saved ideas</span><span class="dla-compact">Saved</span></span><span id="dlaSavedCount">'+(keys().length||'')+'</span></button>';
  }
  function resume(){
    const l=last();
    if(!l)return '';
    return '<div id="dlaResume" class="dla-resume">'+
      '<button type="button" class="dla-resume-go" onclick="TeacherSpace.resumeUnit()">'+
      '<span class="dla-overline">Continue where I left off</span>'+
      '<strong>'+escapeHtml(l.th)+'</strong><span class="dla-resume-meta">'+escapeHtml(l.yl)+' · '+escapeHtml(CN[l.ca])+nico('chevronRight',19)+'</span></button>'+
      '<button type="button" class="dla-x" aria-label="Forget last unit on this browser" title="Forget last unit" onclick="TeacherSpace.forget()">×</button></div>';
  }
  function resumeUnit(){
    const l=last();
    if(!l){forget();return;}
    trackInteraction('continue_unit',l.th);
    visit(l);
    const heading=document.querySelector('.c5-bento-hero h1');
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
  }
  function visit(loc){
    S.ca=loc.ca;S.yl=loc.yl;
    navUnitTab_(loc.ui);
  }
  function jump(item){
    if(!item?.loc)return;
    visit(item.loc);
    if(item.picked){
      // A chosen tool is a shortcut, never an automatic AI request.
      const chip=[...document.querySelectorAll('.tech-chip-main')].find(b=>b.textContent.trim()==='🔧 '+item.tool);
      const target=chip||document.querySelector('.tech-prompt');
      if(target){target.scrollIntoView({block:'center'});target.focus({preventScroll:true});}
    }else{
      document.querySelector('[data-seq-jump="'+item.seq+'"]')?.click();
    }
  }
  // Native modal gives Escape and focus restoration even when the page scrolls.
  function panel(title,wide=false){
    const el=document.createElement('dialog');
    el.className='dla-panel'+(wide?' dla-roomy':'');
    el.setAttribute('role','dialog');
    el.setAttribute('aria-labelledby','dlaPanelTitle');
    el.innerHTML='<div class="dla-panel-body"><div class="dla-panel-head"><h2 id="dlaPanelTitle">'+escapeHtml(title)+'</h2>'+
      '<button type="button" class="dla-x" aria-label="Close" autofocus>×</button></div><div class="dla-panel-content"></div></div>';
    function close(){if(!el.beforeClose||el.beforeClose())el.close();}
    el.oncancel=e=>{if(el.beforeClose&&!el.beforeClose())e.preventDefault();};
    el.querySelector('.dla-x').onclick=close;
    el.onclick=e=>{if(e.target===el)close();};
    el.addEventListener('close',()=>el.remove(),{once:true});
    document.body.appendChild(el);
    el.showModal();
    return el;
  }
  function currentKey(){
    const active=document.querySelector('.c5-card-wrap.is-current .sg-intent[data-ikey]');
    if(!active)return '';
    try{return decodeURIComponent(active.dataset.ikey);}catch(e){return '';}
  }
  function hasLesson(key){return !!read().lessons?.[key];}
  function saveLesson(row,mode,values){
    change(row.key,'saved');
    const data=read();
    if(!record(data.lessons))data.lessons={};
    data.lessons[row.key]={version:DlaPractice.version(row.u,row.s),mode,values};
    write(data);
    refreshIntentButtons();
  }
  function lesson(row){
    const draft=storedLesson(row.key);
    return draft?.version===DlaPractice.version(row.u,row.s)?draft:null;
  }
  function storedLesson(key){
    const draft=read().lessons?.[key];
    if(!draft||!['full','short','paper','offline'].includes(draft.mode))return null;
    if(typeof draft.values?.note==='string')return draft.values.note.length<=700?draft:null;
    // Keep notes written with the earlier preview recoverable as plain text.
    if(!['goal','task','steps','example','success','exit'].every(k=>typeof draft.values?.[k]==='string'&&draft.values[k].length<=360))return null;
    return draft;
  }
  function markHere(key,value){
    if(!personal(key))return;
    const data=read();
    if(!record(data.here))data.here={};
    if(value)data.here[key]=true;else delete data.here[key];
    write(data);
  }
  function usedHere(key){return read().here?.[key]===true;}
  function usedKeys(){
    const log={..._usedMap(),...read().here};
    return Object.keys(log).filter(k=>!!log[k]&&personal(k)&&k.includes('|Pilot v3')===(_pilotMode==='v3')).reverse();
  }
  function group(loc){
    if(!loc||!window.DlaPractice)return [];
    return gu(loc.ca,loc.yl).filter(usable).flatMap(u=>DlaPractice.teacherRows(u));
  }
  function digest(r){
    return DlaPractice.stamp(r.u.ci,r.u.lo,r.s.d,r.s.why,r.s.diff,r.refs,DlaPractice.tip(r));
  }
  function baseline(data,loc){
    if(!window.DlaPractice)return;
    const key=loc.ca+'|'+loc.yl;
    if(!record(data.seen))data.seen={};
    if(!record(data.seen[key]))data.seen[key]=Object.fromEntries(group(loc).map(r=>[r.key,digest(r)]));
  }
  function changes(loc){
    if(!loc)return [];
    const seen=read().seen?.[loc.ca+'|'+loc.yl];
    return record(seen)?group(loc).filter(r=>seen[r.key]!==digest(r)):[];
  }
  function latest(){
    const loc=last(),rows=changes(loc);
    if(!rows.length)return;
    const el=panel('New for '+loc.yl);
    const body=el.querySelector('.dla-panel-content');
    body.innerHTML='<p class="dla-meta">New or updated activities for '+escapeHtml(CN[loc.ca])+' since you last checked in this browser.</p>'+
      rows.map((r,i)=>'<button class="dl-ref" type="button" data-new="'+i+'"><span>'+escapeHtml(heading(r.s.t))+'<small>'+escapeHtml(r.u.th)+' · '+escapeHtml(r.label)+'</small></span>'+nico('chevronRight',16)+'</button>').join('')+
      '<button class="dla-action" type="button" data-clear>Mark all as seen</button>';
    body.onclick=e=>{
      const btn=e.target.closest('button');if(!btn)return;
      const data=read(),seen=data.seen?.[loc.ca+'|'+loc.yl];
      const row=rows[btn.dataset.new];
      if(record(seen)){
        for(const r of (row?[row]:rows))seen[r.key]=digest(r);
        write(data);
      }
      el.close();if(row)jump(resolve(row.key));else R();
    };
  }
  function pick(){
    const loc=last();
    return loc&&window.DlaPractice?DlaPractice.fortnight(group(loc),window.DLA_INVENTORY):null;
  }
  function focusIdea(){
    const row=pick();
    if(row)jump(resolve(row.key));
  }
  function forYou(){
    const loc=last(),row=pick(),n=changes(loc).length;
    if(!row&&!n)return '';
    return '<div id="dlaFollow" class="dla-follow">'+
      (row?'<button type="button" class="dla-feature" onclick="TeacherSpace.focusIdea()">'+nico('bolt',19)+'<span><span class="dla-overline">Idea of the fortnight · '+escapeHtml(row.u.yl)+'</span><strong>'+escapeHtml(heading(row.s.t))+'</strong><span class="dla-meta">'+escapeHtml(row.u.th)+'</span></span>'+nico('chevronRight',19)+'</button>':'')+
      (n?'<button type="button" class="dla-feature" onclick="TeacherSpace.latest()">'+nico('layers',19)+'<span><span class="dla-overline">New for '+escapeHtml(loc.yl)+'</span><strong>'+n+' new or updated '+(n===1?'idea':'ideas')+'</strong><span class="dla-meta">'+escapeHtml(CN[loc.ca])+'</span></span>'+nico('chevronRight',19)+'</button>':'')+'</div>';
  }
  function clearShortcuts(){
    // The in-memory fallback may have started after an earlier successful
    // persistent save. Always try to clear BOTH copies, even after quota errors.
    let cleared=true;
    memory=null;
    try{
      try{localStorage.removeItem(scope());}catch(e){}
      localStorage.setItem(scope(),JSON.stringify({saves:{}}));
    }catch(e){
      memory={saves:{}};
      try{cleared=localStorage.getItem(scope())===null;}catch(err){cleared=false;}
    }
    for(const name of ['dla_intent_v1','dla_used_v1']){
      try{
        const marks=_markMap_(name);
        for(const key of Object.keys(marks))if(key.includes('|Pilot v3')===(_pilotMode==='v3'))delete marks[key];
        _markMap_(name,marks);
        if(Object.keys(_markMap_(name)).some(k=>k.includes('|Pilot v3')===(_pilotMode==='v3')))cleared=false;
      }catch(e){cleared=false;}
    }
    for(const prop of ['_pendingUsedKeys','_pendingUnusedKeys','_pendingIntentKeys','_pendingUnintentKeys'])window[prop]={};
    refreshCount();
    return cleared;
  }
  function previous(key){
    const draft=storedLesson(key);
    if(!draft)return '';
    const text=draft.values.note??['goal','task','steps','example','success','exit'].map(k=>draft.values[k]).join('\n\n');
    return '<details class="dl-context"><summary>Review older copy</summary><p class="dla-meta">This is a previous version. Copy anything you still need before saving a new one.</p>'+
      '<label class="dl-field">Earlier lesson notes<textarea readonly rows="8">'+escapeHtml(text)+'</textarea></label></details>';
  }
  function entry(k,i,saved){
    const item=resolve(k);
    const available=item.seq>=0||item.picked;
    const label=available ? (item.picked?'Tool shortcut':item.label) : 'No longer available';
    const e=escapeHtml;
    const canOpen=window.DlaPractice&&item.idea&&lesson({key:k,u:item.loc.unit,s:item.idea});
    const removeLabel='Remove '+e(heading(item.tool))+' from saved ideas';
    return '<li class="dla-entry"><div class="dla-entry-main"><button type="button" class="dla-entry-link" data-jump="'+i+'"'+(available?'':' disabled')+'>'+
      '<span><span class="dla-meta">'+e(item.campus)+' · '+e(item.yl)+' · '+e(label)+'</span>'+
      '<strong>'+e(heading(item.tool))+'</strong><span class="dla-meta">'+e(item.th)+'</span></span>'+
      (available?nico('chevronRight',18):'')+'</button>'+
      (canOpen?'<button type="button" class="dla-resume-plan" data-plan="'+i+'">'+nico('layers',16)+' Open saved lesson</button>':previous(k))+'</div>'+
      (saved?'<button type="button" class="dla-x" data-remove="'+i+'" aria-label="'+removeLabel+'" title="'+removeLabel+'">×</button>':'')+'</li>';
  }
  function show(){
    const el=panel('My saved ideas');
    trackInteraction('open_saved','');
    const body=el.querySelector('.dla-panel-content');
    const current=currentKey();
    let removed=null,saved=true;
    function draw(){
      const list=saved?keys():usedKeys(),active=resolve(current);
      const invite=active&&saved&&!list.includes(current);
      body.innerHTML='<div class="dl-tabs"><button type="button" data-saves aria-pressed="'+saved+'">Saved</button><button type="button" data-used aria-pressed="'+!saved+'">Used here</button></div>'+
        '<p class="dla-meta">'+(memory?'Available until this tab reloads. Storage is blocked or full.':'Anyone using this browser can see this list.')+
        (saved?' Choose Try to save an idea. Removing it also removes its lesson notes and keeps team points.':' These ideas were marked as used in this browser.')+'</p>'+
        (invite?'<button class="dla-action" type="button" data-save>'+nico('bookmark',15)+' Save '+escapeHtml(heading(active.tool))+' without logging a plan</button>':'')+
        (removed?'<div class="dla-undo" role="status">Removed. <button type="button" data-undo>Undo</button></div>':'')+
        (list.length?'<ul class="dla-list">'+list.map((k,i)=>entry(k,i,saved)).join('')+'</ul>':
        '<div class="dla-empty">'+nico(saved?'bookmark':'check',26)+'<strong>'+(saved?'No saved ideas yet':'No activities marked as used here')+'</strong><p>'+(saved?'Open a unit and choose an idea you’d like to teach.':'Choose I Used This after trying an idea.')+'</p></div>')+
        '<details class="dl-context dl-privacy"><summary>Using a shared computer?</summary><p class="dla-meta">Clear saved lessons, shortcuts and local Try and Used history from this browser. Team points and submitted feedback stay unchanged.</p><button class="dla-action" type="button" data-clear>Clear local history…</button></details>';
      body.onclick=e=>{
        const btn=e.target.closest('button');
        if(!btn)return;
        const a=btn.dataset;
        if('jump' in a){el.close();jump(resolve(list[a.jump]));return;}
        if('plan' in a){
          const k=list[a.plan],item=resolve(k);
          const draft=item?.idea&&lesson({key:k,u:item.loc.unit,s:item.idea});
          if(draft){el.close();visit(item.loc);DlaLessons.prepare(item.seq,draft.mode);}
          return;
        }
        if('clear' in a){
          if(!window.confirm('Clear saved lessons, shortcuts and local history in this browser? You cannot undo this.'))return;
          const cleared=clearShortcuts();el.close();
          if(!cleared)window.alert('Could not clear all saved data. Clear site data in this browser before sharing the computer.');
          S.v='home';S.ca=S.yl=S.ui=null;pushHash();R();
          document.getElementById('dlaSavedBtn')?.focus();return;
        }
        if('saves' in a||'used' in a){
          saved='saves' in a;draw();body.querySelector('[aria-pressed="true"]').focus();return;
        }
        if('remove' in a){
          const k=list[a.remove];
          removed={key:k,kind:read().saves[k],lesson:read().lessons?.[k]};
          change(k,null);
        }else if('undo' in a && removed){
          change(removed.key,removed.kind);
          if(removed.lesson){const d=read();d.lessons={...d.lessons,[removed.key]:removed.lesson};write(d);}
          removed=null;saved=true;
        }else if('save' in a){change(current,'saved');removed=null;}
        else return;
        refreshIntentButtons();draw();
        (body.querySelector('[data-undo],[data-jump]:enabled')||el.querySelector('.dla-x')).focus();
      };
    }
    draw();
  }
  window.addEventListener('storage',e=>{
    if(e.key===scope()||e.key===null){
      refreshCount();
      if(S.v==='home')R();
      else refreshIntentButtons();
    }
  });
  return {previous,hasLesson,saveLesson,lesson,markHere,usedHere,usedKeys,clearShortcuts,forYou,focusIdea,latest,changes,header,resume,resumeUnit,remember,forget,last,show,keys,change,resolve,jump,panel,currentKey,temporary:()=>!!memory};
})();
