// Teacher preparation and notes stay in this browser.
var DlaLessons=(function(){
  'use strict';
  const P=DlaPractice;
  const esc=x=>escapeHtml(String(x??''));
  const modes={full:'Full lesson',short:'20 minutes',offline:'Offline iPads',paper:'No devices'};
  const cueURL=new URL('js/class-cues.json?v=2026-12-13-2',location.href).href;
  let pack={},loading;
  function warm(){
    if(!loading)loading=fetch(cueURL).then(r=>{if(!r.ok)throw Error();return r.json();})
      .then(data=>{pack=data||{};}).catch(()=>{loading=null;});
    return loading;
  }
  function unit(){return gu(S.ca,S.yl)[S.ui];}
  function ideaRows(){return P.teacherRows(unit());}
  function openRow(row){
    if(!row)return;
    if(S.v==='detail'&&row.u===unit()){
      document.querySelector('[data-seq-jump="'+row.seq+'"]')?.click();
    }else TeacherSpace.jump(TeacherSpace.resolve(row.key));
  }
  // Copy only the unit route, public activity version and chosen format.
  // A name, note, browser state or an existing query must never travel with it.
  function urlFor(row,mode){
    const url=new URL((_basePath||'')+'/',location.href);
    const ca=CM[row.u.ca]||S.ca;
    const theme=TH_SLUG[row.u.th]||gu(ca,row.u.yl).indexOf(row.u);
    if(!/^https?:$/.test(url.protocol)||!Object.hasOwn(modes,mode)||theme===-1)return '';
    if(/^(127\.0\.0\.1|localhost)$/.test(url.hostname))url.pathname+='index.html';
    if(typeof _pilotMode!=='undefined'&&_pilotMode==='v3')url.searchParams.set('pilot','v3');
    url.searchParams.set('lesson',mode+'.'+P.version(row.u,row.s));
    url.hash=[ca,slugYL(row.u.yl),theme].join('/');
    return url.href;
  }
  function sharedTarget(rows,token){
    const match=/^(full|short|paper|offline)\.([0-9a-z]{1,7})$/.exec(token||'');
    if(!match)return null;
    const found=rows.filter(row=>P.version(row.u,row.s)===match[2]);
    return found.length===1?{seq:found[0].seq,mode:match[1]}:null;
  }
  function openShared(){
    const url=new URL(location.href);
    const token=url.searchParams.get('lesson');
    if(!token||S.v!=='detail')return;
    url.searchParams.delete('lesson');
    history.replaceState(null,'',url.pathname+url.search+url.hash);
    const target=sharedTarget(ideaRows(),token);
    if(!target){
      document.querySelector('.dl-bar')?.insertAdjacentHTML('beforebegin','<p class="dl-consider" role="status">This lesson link has changed. Choose a current idea from this unit.</p>');
      return;
    }
    document.querySelector('[data-seq-jump="'+target.seq+'"]')?.click();
    prepare(target.seq,target.mode);
  }
  async function copyLink(row,mode,status){
    const url=urlFor(row,mode);
    if(!url){status.textContent='A link is unavailable for this idea. Use Print / PDF instead.';return;}
    const local=/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
    try{
      await navigator.clipboard.writeText(url);
      status.textContent=local?'Preview link copied for this computer only. Your note stays here.':'Lesson link copied. Your note stays in this browser.';
    }catch(e){
      const input=document.createElement('input');
      input.readOnly=true;
      input.value=url;
      input.setAttribute('aria-label','Lesson link without my note');
      status.textContent=local?'Copy this preview link for this computer.':'Copy this link. Your note stays in this browser.';
      status.appendChild(input);
      input.select();
    }
  }
  function select(label,name,items,value=''){
    return '<label class="dl-field"><span>'+esc(label)+'</span><select name="'+name+'">'+
      Object.entries(items).map(([k,v])=>'<option value="'+esc(k)+'"'+(k===String(value)?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
  }
  function param(items){return Object.fromEntries(items.map(k=>[k,k]));}
  function toolbar(u){
    const rows=P.teacherRows(u);
    if(!rows.length)return '';
    warm();
    const n=rows.filter(r=>P.tip(r)).length;
    return '<nav class="dl-bar" aria-label="Lesson tools">'+
      '<button type="button" class="dl-match" onclick="DlaLessons.find()">'+nico('search',16)+' Find an idea</button>'+
      '<button type="button" onclick="DlaLessons.prepareCurrent()">'+nico('layers',16)+' Lesson prep</button>'+
      (n?'<button type="button" onclick="DlaLessons.tips()">'+nico('chat',15)+' Teacher tips ('+n+')</button>':'')+
      '</nav>';
  }
  function find(){
    const el=TeacherSpace.panel('Find an idea',true);
    trackInteraction('idea_match',unit().th);
    const body=el.querySelector('.dla-panel-content'),u=unit(),rows=ideaRows();
    const inquiry=P.lines(u.lo);
    const inv=window.DLA_INVENTORY;
    const form='<p class="dla-meta">'+esc(u.yl)+' · '+esc(u.th)+'</p>'+
      '<form class="dl-filter"><div class="dl-grid">'+
        select('Learning focus','purpose',{'':'Any focus',...P.goals})+
        select('Time available','time',{'':'Flexible',short:'20 minutes',lesson:'One lesson',long:'Several sessions'},'lesson')+
        select('Devices','device',{'':'Flexible',own:'One iPad each',shared:'Shared iPads',class:'Teacher demonstration',offline:'iPads without internet',paper:'No devices'})+
        select('Grouping','group',{'':'Any grouping',solo:'Individual',pair:'Pairs',group:'Small groups',class:'Whole class'})+
        select('My confidence','confidence',{'':'Any level',new:'I’m new to this',stretch:'Ready to experiment'})+
        select('Inquiry stage','stage',{'':'Any stage',...param(P.stages)})+
        '</div>'+(inquiry.length?select('Line of inquiry','line',{'':'Any line',...param(inquiry)}):'')+
        '<label class="dl-check"><input name="prep" type="checkbox"> Keep preparation to a minimum</label>'+
        '<div class="dl-actions"><button class="dla-action dl-primary" type="submit">Show matches</button><button type="reset" class="dla-action">Reset</button></div></form>';
    body.innerHTML=form+'<div class="dl-matches" aria-live="polite"></div>';
    const formEl=body.querySelector('form'),results=body.querySelector('.dl-matches');
    const prepLabel={full:'Prepare full lesson',short:'Prepare 20-minute lesson',paper:'Prepare without devices',offline:'Prepare for offline iPads'};
    formEl.onreset=()=>{results.innerHTML='';};
    formEl.onsubmit=async e=>{
      e.preventDefault();
      await warm();
      if(!el.open)return;
      const prefs=Object.fromEntries(new FormData(formEl));
      const matches=P.rank(rows,prefs,window.DLA_INVENTORY||inv||{},pack).slice(0,3);
      const format=['paper','offline'].includes(prefs.device)?prefs.device:prefs.time==='short'?'short':'full';
      const filters=Array.from(formEl.querySelectorAll('select')).filter(x=>x.value).map(x=>x.selectedOptions[0].textContent);
      if(prefs.prep)filters.push('Minimal preparation');
      formEl.hidden=true;
      results.innerHTML='<div class="dl-filter-summary"><span>'+esc(filters.join(' · ')||'All options')+'</span><button type="button" class="dla-action" data-refine>Edit filters</button></div><h3 tabindex="-1">'+(matches.length?'Closest matches':'No match for these filters. Try another learning focus.')+'</h3>'+
        '<p class="dla-meta">Based on the activity descriptions. Time and setup are estimates. Check requirements before teaching.</p>'+
        matches.map(({row,reasons,changes,purpose})=>{
          const task=plan(row,pack,format).task;
          const adapted=format==='paper'||format==='offline';
          const openButton='<button type="button" class="dla-action'+(adapted?'':' dl-primary')+'" data-view data-seq="'+row.seq+'">'+(adapted?'Original idea':'Open idea')+'</button>';
          const prepButton='<button type="button" class="dla-action'+(adapted?' dl-primary':'')+'" data-teach data-seq="'+row.seq+'" data-format="'+format+'">'+prepLabel[format]+'</button>';
          if(adapted)changes=changes.filter(x=>!x.startsWith('Adapted for '));
          return '<article class="dl-result"><div class="dla-overline">'+esc(row.label)+' · '+esc(P.goals[purpose??row.prof.purpose]||'Review this activity')+'</div><h4>'+esc(P.displayName(row.s.t))+'</h4><p>'+esc(task)+'</p>'+
            (reasons.length?'<p class="dl-reason">'+esc(reasons.join(' · '))+'</p>':'')+
            (changes.length?'<p class="dl-consider">'+esc(changes.join(' · '))+'</p>':'')+
            '<div class="dl-actions">'+(adapted?prepButton+openButton:openButton+prepButton)+'</div></article>';
        }).join('');
      const heading=results.querySelector('h3');
      el.scrollTop=0;heading.focus({preventScroll:true});
    };
    results.onclick=e=>{
      const btn=e.target.closest('button');if(!btn)return;
      const prefs=Object.fromEntries(new FormData(formEl));
      const a=btn.dataset;
      if('refine' in a){formEl.hidden=false;results.innerHTML='';el.scrollTop=0;formEl.querySelector('select').focus();return;}
      const row=rows.find(r=>r.seq===Number(a.seq));
      if(!row)return;
      el.close();
      if('view' in a)openRow(row);else prepare(row.seq,a.format,prefs);
    };
    formEl.oninput=()=>{results.innerHTML='';};
  }
  function shortText(d){
    const t=String(d||'').replace(/\s+/g,' ').trim();
    return (t.match(/^.{12,190}?[.?!](?=\s|$)/)||[])[0]|| (t.length>175?t.slice(0,170).replace(/\s\S*$/,'')+'…':t);
  }
  function link(ref){
    return '<a class="dl-ref" target="_blank" rel="noopener noreferrer" href="'+esc(ref.url)+'"><span><strong>'+esc(ref.label)+'</strong>'+
      '<small>'+esc(ref.kind)+' · '+esc(ref.school?'Wesley SharePoint · School access may be required':ref.host)+'</small></span>'+nico('externalLink',15)+'</a>';
  }
  // The class can use these after the teacher opens or prints the plan.
  // No online resource or original app is needed for the first attempt.
  function alternative(row,cue,mode,packForPlan){
    const level=P.year(row.u.yl),kinder=level<0,paper=mode==='paper';
    const custom=cue?.teaching||{},round=cue?.round,building=row.stem||row.extra;
    const profile=P.adaptedProfile(row,packForPlan,mode);
    const timing=(profile?.time||(kinder?'5–10 min':'10–15 min'))+(kinder?' · With an adult':' · Partners');
    const fallback=kinder?'Show one part of the story or idea with your hands. Can a friend copy it?':
      building?'Sketch one part of “'+row.s.t+'”. Predict where it might fail.':
      cue?.example?'Make your own version of the example. Change one detail that matters.':
      'Read the original idea together. Pick one thing you could show with a sketch or movement. Give a partner two clues to work it out.';
    const task=(paper?custom.paper||cue?.alternative:round?.offline)||cue?.prompt||fallback;
    const setup=paper?(kinder?'Draw for the children if needed. They can point, move or talk.':'Use paper and a pencil if needed.'):
      round?.offline?'':'Use Camera to photograph a drawing or object. Point to a useful clue on the screen and try again.';
    const check=(!paper&&custom.offlineCheck)||custom.check||round?.check||
      (kinder?'Copy their move. Let them correct you or show one more way.':building?'Ask a tester to point to the weak spot. Change one part and explain how to test it.':
        'A partner explains what the clues showed. Revise the less clear clue and try again.');
    const source=custom.source&&P.resource(custom.source.url,custom.source.label);
    const later=custom.later||(building?'Build and test the part you planned. Compare the result with your prediction.':
      kinder?'Revisit the idea with an adult. Invite the child to choose what to show next.':
      'Take the revised idea back to '+P.displayName(row.s.t)+'. What can the tool help you show or check?');
    return {task,setup,timing,check,profile,source,starter:custom.starter,sourcePlan:[custom.caution,custom.sourcePlan].filter(Boolean).join(' '),later,
      help:custom.help,more:custom.more,goal:custom.goal||cue?.goal,prompt:custom.prompt||cue?.prompt,
      example:custom.model||cue?.model||(!building&&cue?.example)||'',needsReview:!cue?.alternative||!round||(!paper&&!round.offline)};
  }
  function reviewAlert(model){
    return model.needsReview?'<p class="dl-consider"><b>Check before teaching</b> This version has no matching preparation notes. Use the original idea below to check the task and timing.</p>':'';
  }
  function briefing(model){
    const {timing,task,setup,starter,source,check,sourcePlan}=model;
    return '<strong>'+esc(timing)+'</strong>'+
      (starter?'<p><b>Read aloud</b> '+esc(starter)+(source?' <a class="dl-source" href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.label)+'</a>':'')+'</p>':'')+
      '<p class="dl-prompt">'+esc(task)+'</p>'+
      (setup?'<p>'+esc(setup)+'</p>':'')+
      (check?'<p class="dl-round"><b>Try it together</b> '+esc(check)+'</p>':'')+
      (sourcePlan?'<p><b>Source check</b> '+esc(sourcePlan)+'</p>':'');
  }
  function plan(row,data,mode){
    const {u,s}=row,kinder=P.year(u.yl)<0;
    const cue=P.cue(row,data);
    if(mode==='paper'||mode==='offline')return alternative(row,cue,mode,data);
    const custom=cue?.teaching||{},building=row.stem||row.extra;
    const question=(String(s.d||'').match(/^[^.!?]{3,220}\?/)||[])[0];
    let task=cue?.task||(row.stem&&question)||(building?'Plan and test one part of “'+s.t+'”.':shortText(s.d));
    const example=cue?.model||(!building&&cue?.example)||'';
    let timing='45–60 min · Allow time to model, try and share.';
    let setup=custom.setup||(building?'Lay out materials for one test. Check the build and tools before class.':row.refs.length?'Open the linked resource before class and choose one example to share.':'Pick a starting example and check that students can open '+s.t+'.');
    if(kinder){
      timing='10–15 min · Play, talk and show one discovery.';
      setup=building?'Prepare a small supervised play area. Model one move and let children try it with you.':'Use one shared iPad with an adult. Start with an object or a gesture. Invite children to point or tell you what to capture.';
    }
    if(mode==='short'){
      timing='20 min · 3 min to model, 12 min for one attempt, 5 min to share.';
      task=custom.quick||task;
      setup=custom.setup||(building?'Choose one feature to sketch and test. Save the full build for later.':'Have one example ready and the tool open. Keep the first attempt small. Ask pairs to compare one detail.');
    }
    if(kinder&&mode==='short'){
      timing='Up to 20 min · 3 min to show, 12 min to play, 5 min to share.';
      setup=building?'Model one part with safe materials. Keep the build small and work beside the children.':'Keep the shared iPad with an adult. Invite one idea from each child through play, pointing or talking.';
    }
    return {task,example,timing,setup,sourcePlan:custom.caution,goal:custom.goal||cue?.goal,prompt:custom.prompt||cue?.prompt,needsReview:!cue};
  }

  function tips(){
    const el=TeacherSpace.panel('Teacher tips');
    const rows=ideaRows().filter(r=>P.tip(r));
    const body=el.querySelector('.dla-panel-content');
    body.innerHTML='<p class="dla-meta">Classroom suggestions shared by colleagues and reviewed by the Digital Learning &amp; Practice team.</p>'+
      rows.map((r,i)=>'<article class="dl-result"><h3>'+esc(P.displayName(r.s.t))+'</h3><p>'+esc(P.tip(r))+'</p><button class="dla-action" type="button" data-tip="'+i+'">Open idea</button></article>').join('');
    body.onclick=e=>{const b=e.target.closest('[data-tip]');if(b){el.close();openRow(rows[b.dataset.tip]);}};
  }
  function prepareCurrent(){
    const i=document.querySelector('.c5-card-wrap.is-current')?.getAttribute('data-seq-card');
    prepare(Number(i)||0);
  }
  function fromHelper(seq){
    const mode=document.getElementById('copilotMode')?.value;
    closeCopilotInstructions();
    setTimeout(()=>prepare(seq,mode in modes?mode:'full'),190);
  }
  function activity(row,prefs,mode,model){
    const line=prefs.line||(model.profile?model.profile.line:row.line);
    const level=P.year(row.u.yl),profile=model.profile||row.prof;
    const offline=mode==='paper'||mode==='offline';
    const labels=level<0?'Invite one child or a small group to try this with an adult.':offline?({class:'Model one round together. Have the class suggest a change and test it again.',solo:'Try the first part alone. Ask a classmate or teacher to check it.',group:'Rotate the roles of maker, tester and reporter after each round.'})[prefs.group]||'One partner tries, the other checks. Switch roles for the next attempt.':
      ({solo:'Each student makes one response.',pair:'Work in pairs. Swap who explains and who records.',group:'Choose a maker, checker and reporter. Rotate roles.',class:'Model one example together, then invite another solution.'})[prefs.group||row.prof.group]||
      'Give everyone a first attempt before sharing.';
    const scope=level>=0&&typeof getWesleyDigitalSkillsScope==='function'&&getWesleyDigitalSkillsScope(row.u.yl);
    const skills=(scope?.domains||[]).flatMap(d=>d.skills).filter(x=>row.skills.some(v=>v.sub.toLowerCase()===x.sub.toLowerCase()));
    const focus={research:'Research',design:'Thinking',code:'Thinking',discuss:'Social',create:'Communication',data:'Research'}[profile.purpose];
    const help=model.help||(offline?(level<=1?'Show the first move. Let a child answer with a gesture, a sound or a drawing.':row.stem?'Sketch one part of the design together. Label what that part has to do.':'Model a response and let students point to a detail or tell a partner.'):row.s.diff?.support||'Rehearse just the first step as a class.');
    const more=model.more||(offline?(level<=1?'Try it another way. Show a friend what changed.':row.stem?'Change one part of the design. What result would change your mind?':'Compare two responses. What would make one explanation stronger?'):row.s.diff?.stretch||'Try a different solution. Explain which version works better.');
    return '<div class="dl-info">'+
      (!row.stem&&model.goal?'<p><b>Learning goal</b> '+esc(model.goal)+'</p>':'')+
      (!row.stem&&model.prompt?'<p><b>Discussion starter</b> '+esc(model.prompt)+'</p>':'')+
      '<p><b>Central idea</b> '+esc(row.u.ci||row.u.th)+'</p>'+
      (line?'<p><b>'+(prefs.line?'Selected line of inquiry':'Possible line of inquiry')+'</b> '+esc(line)+'</p>':'')+
      '<p><b>Suggested inquiry stage</b> '+esc(profile.stage)+' · '+esc(focus)+' skills</p>'+
      '<p><b>Grouping</b> '+esc(labels)+'</p>'+
      (prefs.device==='shared'&&!offline?'<p><b>Shared iPads</b> Swap the iPad after each turn so both partners can try the key step.</p>':'')+
      (prefs.device==='class'&&!offline?'<p><b>Demonstration</b> Operate the tool yourself. Pause before each change and ask the class to predict its effect.</p>':'')+
      '<p><b>Support</b> '+esc(help)+'</p><p><b>Stretch</b> '+esc(more)+'</p>'+
      (model.later?'<p><b>Next lesson</b> '+esc(model.later)+'</p>':'')+
      (mode==='offline'?'<p><b>On the iPad</b> Use Notes locally or Camera. Keep student names and faces out. For comparisons, save a screenshot of each version and swipe in Photos. If needed, switch to No devices.</p>':'')+
      (!offline&&skills.length?'<h4>Possible Wesley Digital Skills</h4>'+skills.slice(0,3).map(s=>'<p><b>'+esc(s.sub)+'</b> '+esc(s.desc)+'</p>').join(''):'')+
      '</div>';
  }
  function printLesson(row,mode,note,model,info){
    const print=document.createElement('section');
    print.className='dl-paper';
    print.innerHTML='<h1>'+esc(P.displayName(row.s.t))+'</h1><p>'+esc([row.u.yl,row.u.th,modes[mode]].join(' · '))+'</p>'+
      '<h2>Lesson prep</h2>'+reviewAlert(model)+briefing(model)+
      (model.needsReview?'<h2>Original idea</h2><p>'+esc(row.s.d)+'</p>':'')+
      (model.example?'<p><b>Example</b> '+esc(model.example)+'</p>':'')+
      (note?'<p class="dl-print-note"><b>My note</b> '+esc(note)+'</p>':'')+
      (P.tip(row)&&!model.check?'<p><b>Teacher tip</b> '+esc(P.tip(row))+'</p>':'')+info+
      (row.refs.length?'<h2>Resources</h2>'+row.refs.map(ref=>'<p><a href="'+esc(ref.url)+'">'+esc(ref.label)+'</a> · '+esc(ref.host)+'</p>').join(''):'');
    document.querySelector('.dl-paper')?.remove();
    document.body.appendChild(print);
    const done=()=>print.remove();
    window.addEventListener('afterprint',done,{once:true});
    try{window.print();}catch(e){done();throw e;}
  }
  async function prepare(seq=0,mode='full',prefs={}){
    const rows=ideaRows();
    if(!rows[seq])return;
    trackInteraction('prepare_lesson',rows[seq].s.t);
    const el=TeacherSpace.panel('Lesson prep',true),body=el.querySelector('.dla-panel-content');
    body.innerHTML='<p class="dla-meta" role="status">Preparing lesson…</p>';
    await warm();
    if(!el.open)return;
    const cache=new Map(),dirty=new Set();
    el.beforeClose=()=>!dirty.size||window.confirm('Discard unsaved lesson notes?');
    function leaving(e){if(dirty.size){e.preventDefault();e.returnValue='';}}
    window.addEventListener('beforeunload',leaving);
    el.addEventListener('close',()=>window.removeEventListener('beforeunload',leaving),{once:true});
    function draw(){
      const row=rows[seq],model=plan(row,pack,mode);
      const info=activity(row,prefs,mode,model);
      const saved=TeacherSpace.lesson(row);
      const note=cache.get(seq)??saved?.values?.note??'';
      const tip=P.tip(row);
      const hasLinks=row.refs.length>0;
      const warning=P.eligibility(row.s,row.u.yl,window.DLA_INVENTORY);
      const access=P.accessChecks(row);
      if(access.length&&!['paper','offline'].includes(mode))warning.push('Confirm student access to '+access.join(' and '));
      body.innerHTML='<form class="dl-prep"><div class="dl-grid dl-pair">'+
        select('Idea','idea',Object.fromEntries(rows.map(r=>[r.seq,(r.stem?'STEM':r.label)+' · '+P.displayName(r.s.t)])),seq)+select('Lesson format','format',modes,mode)+'</div>'+
        '<div class="dl-brief">'+briefing(model)+
        (tip&&!model.check?'<p><b>Teacher tip</b> '+esc(tip)+'</p>':'')+
        reviewAlert(model)+
        (row.extra?'<p class="dl-consider">Older build. Check the fit with this unit and the materials before trying it.</p>':'')+
        (!model.check&&warning.length&&!row.stem&&!row.extra?'<p class="dl-consider">'+esc(warning.join('. '))+'. Check with your campus team before using it.</p>':'')+
        '</div><details class="dl-context"><summary>Teaching notes</summary>'+
        (model.example?'<p><b>Example</b> '+esc(model.example)+'</p>':'')+info+'</details>'+
        '<details class="dl-context"><summary>Original idea'+(hasLinks?' &amp; resources ('+row.refs.length+')':'')+'</summary>'+
        '<div class="dl-info">'+(!row.stem&&window.DlaAccess?DlaAccess.html(row.s.t,row.u.ca,row.u.yl):'')+'<p>'+esc(row.s.d)+'</p>'+row.refs.map(link).join('')+'</div></details>'+
        (!saved||typeof saved.values.note!=='string'?TeacherSpace.previous(row.key):'')+
        '<details class="dl-context dl-note"'+(note?' open':'')+'><summary>'+(note?'My note':'Add a note')+'</summary>'+
        '<label class="dl-field"><span>Anyone using this browser can reopen a saved note. Leave out names.</span><textarea aria-label="My lesson note" name="note" maxlength="700" rows="2" placeholder="What do I need to remember?">'+esc(note)+'</textarea></label></details>'+
        '<div class="dl-foot"><div class="dl-actions"><button class="dla-action dl-primary" type="submit" value="save">Save lesson</button>'+
        '<button class="dla-action" type="submit" value="print">Print / PDF</button><button type="button" class="dla-action" data-copy-lesson title="Copy a link without my note">Copy link</button></div><p class="dl-status" role="status">'+
        (saved?.mode===mode&&!dirty.has(seq)?'Saved version loaded.':model.check?'For offline use, print or save a PDF while connected.':'Saves one version of this idea in this browser.')+'</p></div></form>';
      const form=body.querySelector('form');
      const status=body.querySelector('.dl-status');
      form.querySelector('[data-copy-lesson]').onclick=()=>copyLink(row,mode,status);
      form.onchange=e=>{
        const action=e.target.name;
        if(action!=='idea'&&action!=='format')return;
        cache.set(seq,form.elements.note.value);
        seq=Number(form.elements.idea.value);mode=form.elements.format.value;
        draw();el.scrollTop=0;body.querySelector('[name="'+action+'"]').focus({preventScroll:true});
      };
      form.oninput=e=>{
        if(e.target.name!=='note')return;
        if(e.target.value===(TeacherSpace.lesson(row)?.values?.note||''))dirty.delete(seq);else dirty.add(seq);
        status.textContent=dirty.has(seq)?'Unsaved note.':'';
      };
      form.onsubmit=e=>{
        e.preventDefault();
        const values={note:form.elements.note.value.trim()};
        if(e.submitter?.value==='print'){
          try{printLesson(row,mode,values.note,model,info);}catch(err){status.textContent='Printing is unavailable here. Save the lesson to reopen it.';}
          return;
        }
        const prior=TeacherSpace.lesson(row);
        if((!prior||typeof prior.values.note!=='string')&&TeacherSpace.hasLesson(row.key)&&!window.confirm('Replace the older saved copy? Review and copy anything you still need first.'))return;
        if(prior&&prior.mode!==mode&&!window.confirm('Replace the saved '+modes[prior.mode].toLowerCase()+' version in this browser?'))return;
        TeacherSpace.saveLesson(row,mode,values);
        cache.set(seq,values.note);form.elements.note.value=values.note;dirty.delete(seq);
        status.textContent=TeacherSpace.temporary()?'Storage unavailable. Saved for this visit only.':model.check?'Saved in this browser. Use Print / PDF for an offline copy.':'Saved in this browser. Reopen from My saved ideas.';
      };
    }
    draw();
  }
  return {toolbar,find,plan,prepare,prepareCurrent,fromHelper,tips,urlFor,sharedTarget,openShared};
})();
