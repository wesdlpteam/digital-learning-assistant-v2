// Small, local, explainable checks shared by teachers and Studio. No requests here.
var DlaPractice=(function(){
  'use strict';
  const clean=x=>String(x||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  const normal=x=>clean(x).toLowerCase();
  // Keep source names intact for saved lessons, moderation and analytics.
  const headings=new Map([
    ['Animating a Character with Adobe Express','Adobe Express'],['Podcasting using Canva','Canva'],
    ['Slow Motion Physical Analysis','iPad Camera'],['Wise Discussion Chatbots','WiSE Chatbots'],
    ['Clickview','ClickView'],['IMovie','iMovie'],['Micro:bit','micro:bit']
  ]);
  const displayName=t=>headings.get(t)||t;
  const tools=s=>String(s.t||'').split(/\s+\+\s+/).map(t=>t.trim()).filter(Boolean);
  const toolKey=t=>normal(t).replace(/^microsoft (excel|forms)$/,'$1').replace(/^tale-bot pro$/,'tale bot pro').replace(/^aqua - adobe for kids$/,'aqua adobe for kids');
  const year=yl=>/3 year old/i.test(yl)?-2:/4 year old/i.test(yl)?-1:/prep/i.test(yl)?0:Number((/year\s*([1-6])$/i.exec(yl)||[])[1]);
  const campus=c=>/^st\.? kilda( road| rd)?$/i.test(c)?'St Kilda Road':c;
  const unitKey=u=>[campus(u.ca),u.yl,u.th].join('|');
  // A change detector, never an authorisation or identity check. Bind public
  // teaching aids to lesson text so they cannot slide to a different activity.
  function stamp(...values){
    let hash=2166136261;
    for(const char of JSON.stringify(values))hash=Math.imul(hash^char.codePointAt(0),16777619);
    return (hash>>>0).toString(36);
  }
  function version(u,s){return stamp(unitKey(u),u.ci,s.t,s.d);}
  function cue(row,pack){
    const unit=pack?.[unitKey(row.u)];
    if(!unit||unit.ci!==stamp(row.u.ci))return null;
    const key=version(row.u,row.s),task=unit.tasks?.[key];
    if(!task)return null;
    return {task,goal:unit.goal,example:unit.example,model:unit.models?.[key]||'',
      prompt:unit.prompt,alternative:unit.alternatives?.[key],round:unit.rounds?.[key],teaching:unit.teaching?.[key]};
  }
  function lines(lo){
    return String(lo||'').replace(/\)\s+\?\s+(?=[A-Z])/g,'); ').split(/\s*(?:;|•|â€¢|\?{2,}|\r?\n+|\s\|\s)\s*/g)
      .map(s=>s.replace(/^[-–—•]+\s*/,'').trim()).filter(Boolean);
  }
  function words(s){
    const ignore=/^(after|before|sentence|such|also|word|then|into|work|some|first|second|choose|record|next|their|there|have|find|look|write|classroom|pair|photo|image|name|task|small|detail|link|begin|classmate|about|together|that|with|from|they|their|what|where|when|which|people|thing|different|using|used|about|other|more|into|have|there|through|form|change|function|connection|causation|responsibility|perspective|reflection|children|student|make|some|help|each|work|class|group|idea|time|show|understand|question|example|world|part|create|share|relationship|affect|impact|play|role|local|community)$/;
    return [...new Set((normal(s).match(/[a-z]{4,}/g)||[]).map(w=>w.replace(/ies$/,'y').replace(/([^s])s$/,'$1')).filter(w=>!ignore.test(w)))];
  }
  function overlap(text,context){
    const set=new Set(words(text));
    return words(context).filter(w=>set.has(w));
  }
  function matchingLine(u,s){
    const scored=lines(u.lo).map(line=>({line,n:overlap(s.d+' '+(s.why||''),line.replace(/\([^)]*\)$/,'')).length})).sort((a,b)=>b.n-a.n);
    return scored[0]?.n && scored[0].n>(scored[1]?.n||0)?scored[0].line:'';
  }
  function resource(link,label){
    let url;
    try{url=new URL(String(link||'').trim());}catch(e){return null;}
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return null;
    const host=url.hostname.replace(/^www\./,'');
    const school=/(^|\.)sharepoint\.com$/.test(host);
    const text=clean(label);
    let kind='Supporting resource';
    if(/(^|\.)abc\.net\.au$|(^|\.)clickview\.com\.au$/.test(host))kind='Video or story';
    else if(/teacher guide|how[- ]to|tutorial|quick start/i.test(text))kind='Teacher guide';
    else if(/^(edutopia\.org|classtechtips\.com|ditchthattextbook\.com|cultofpedagogy\.com)$/.test(host))kind='Teaching example';
    else if(/\/lessons?\/|\/lesson-plans?\/|\/teaching-resources\/|\/teach\/activities\//.test(url.pathname)||/\blesson plan\b/i.test(text))kind='Lesson resource';
    else if(/phet\.colorado\.edu|musiclab\.chromeexperiments\.com/.test(host))kind='Interactive';
    else if(school||/\.pdf$/i.test(url.pathname))kind='Document';
    const generic=/^\/(?:(?:en|en-au|education|lessons|resources|explore)\/?)?$/i.test(url.pathname)&&!url.search;
    return {url:String(link).trim().replace(/^https?:/i,url.protocol),host,kind,school,label:text||host,generic,insecure:url.protocol!=='https:'};
  }
  function resources(s){
    const links=new Map();
    const refs=Array.isArray(s.ref)?s.ref:[];
    for(const r of [{url:s.url,label:typeof s.ref==='string'?s.ref:''},...refs]){
      const ref=resource(r?.url,r?.label);
      if(!ref)continue;
      const key=ref.url.replace(/\/+$/,'');
      if(!links.has(key))links.set(key,ref);
      else if(r.label)Object.assign(links.get(key),ref,{url:links.get(key).url});
    }
    return [...links.values()];
  }
  function eligibility(s,yl,inv={}){
    const result=[],level=year(yl);
    const names=xs=>new Set((Array.isArray(xs)?xs:[]).map(x=>toolKey(x?.name||x?.tool||x?.t||x)));
    const banned=names(inv.banned),approved=names(inv.approved);
    for(const t of tools(s)){
      const k=toolKey(t),range=inv.ageRanges?.[k]||inv.ageRanges?.[normal(t)];
      if(banned.has(k))result.push(t+' is banned');
      else if(approved.size&&!approved.has(k))result.push(t+' is outside the approved tool list');
      if(range&&(level<range.min||level>range.max))result.push(t+' is outside its age range');
    }
    return result;
  }
  const goals={research:'Investigate',data:'Analyse data',create:'Create and explain',discuss:'Discuss and reflect',code:'Code and debug',design:'Design and test'};
  const stages=['Tuning in','Finding out','Sorting out','Going further','Making conclusions','Taking action'];
  function profile(s,build){
    const t=normal(s.t),d=normal(s.d);
    let purpose='create';
    if(build||/tinkercad|3d print|minecraft|delightex|merge cube/.test(t))purpose='design';
    else if(/excel|forms|teachable machine|geoboard/.test(t))purpose='data';
    else if(/robot|sphero|tale-bot|micro:bit|lego|ozobot|scratch|bloxels/.test(t))purpose='code';
    else if(/padlet|wise discussion|popplet/.test(t))purpose='discuss';
    else if(/maps|mapmaker|dollar street|seek|field guide|stellarium|epic|clickview|magnifiers|slow motion/.test(t))purpose='research';
    const stage=/campaign|petition|take action|persuade|send .*council/.test(d)?5:
      purpose==='data'||/sort into|categorise|classify/.test(d)?2:
      purpose==='research'?1:purpose==='design'||purpose==='code'?3:
      /what .*already know|initial idea|starting idea|predict|wonder about/.test(d)?0:
      /investigate|interview/.test(d)?1:4;
    const group=/\bpairs?\b|with a partner|in twos/.test(d)?'pair':
      /small group|group of|teams?\b|groups\b|trios?\b/.test(d)?'group':
      /whole class|as a class|on the board|on the big screen/.test(d)?'class':
      /each (child|student)|individually|independently/.test(d)?'solo':'';
    const special=/robot|sphero|tale-bot|micro:bit|lego|ozobot|magnifier|podcast equipment|insta360|3d print|merge cube/.test(t);
    const extended=build||special||/excursion|guest|field trip|over (a|several|two) (week|day)|school grounds|on a walk|around the school|community walk|episode|green screen/.test(d);
    const starter=!extended&&/seesaw|piccollage|book creator|popplet|chatterpix|clickview|google maps|freeform|sketchbook|dollar street/.test(t);
    const prep=extended||/prepare|print out|before class|before the lesson|set up|pre-load|permission|visit |pre-record/.test(d);
    const demo=/clickview|google maps|dollar street|field guide|stellarium|epic|slow motion/.test(t);
    return {purpose,stage:stages[stage],group,special,extended,starter,prep,demo};
  }
  const skills=[
    ['Original Works','Creative Communicator',/record|photograph|film|draw|narrat|animat|compose|make a book|poster|collage|storyboard|podcast/],
    ['Collaboration','Creative Communicator',/partner|pairs?\b|collaborat|team|small group|classmate|share[d]? (board|book)/],
    ['Critically Curate','Engineering Knowledge',/investigat|search|research|evidence|check (an?|the) (source|claim)|reliable|source|identify|compare/],
    ['Design Thinking','Engineering Knowledge',/prototype|redesign|improv|refine|rebuild|test (their|a|the)|try again/],
    ['Thinking Process','Systems Thinking',/\bcode\b|coding|debug|program|sequence of (steps|commands)|algorithm|loop|robot/],
    ['Data Management','Systems Thinking',/spreadsheet|data set|collect data|chart|survey|organise (their|the) files|folder|table of|tally/],
    ['Safe and secure','Principled Practice',/privacy|private|permission|consent|anonym|personal information|says yes|safe sharing/],
    ['Academic Integrity','Principled Practice',/acknowledg|credit|attribute|copyright|cite|reference list/],
    ['Self-Regulated Learning','Engineering Knowledge',/reflect|feedback|set a goal|self.assess|next time/]
  ];
  function skillMatches(s){
    const source=normal(s.t+' '+s.d);
    return skills.filter(([, ,pattern])=>pattern.test(source)).map(([sub,domain])=>({sub,domain}));
  }
  // The refreshed 2027 set ends with the explicit STEM card. Older
  // exports also left the previous build behind as a bare title/description.
  // Keep it in Studio for review without treating its title as an app.
  function olderBuild(u,index){
    const items=u?.s,tail=items?.[index];
    return !!(!u?._pilot&&index>0&&index===items?.length-1&&items[index-1]?.stem&&
      tail?.t&&!tail.stem&&!tail.why&&!tail.diff&&!tail.ref&&!tail.url&&!tail.activity&&!tail.stage&&
      !(typeof DlaAccess!=='undefined'&&DlaAccess.items(tail.t,u.ca,u.yl).length));
  }
  function teacherRows(u){
    return list(u).filter(r=>!r.extra).map((r,seq)=>({...r,seq}));
  }
  function list(u){
    const items=Array.isArray(u?.s)?u.s:[];
    const flag=items.findIndex(s=>s?.stem);
    const stemAt=flag>=0?flag:(u?._pilot?.n||5);
    const rows=[];
    function add(s,index,stem){
      if(!s?.t || /Planner Needed|^\(empty\)$/i.test(s.t))return;
      const extra=olderBuild(u,index);
      const prof=profile(s,stem||extra);
      const phase=stem?(u._pilot?.stem?'Pilot v3 STEM':'STEM Design Cycle'):(u._pilot&&s.stage&&s.activity?'Pilot v3':'Suggestion');
      const key=unitKey(u)+'|'+s.t+'|'+phase;
      const independence=/independent|on their own|individually|each (child|student) (chooses|decides|selects)/i.test(s.d)?'Apply independently':
        /teacher (shows|models|leads)|with support|model for|as a class|guided|teacher-led/i.test(s.d)?'Introduce':'Practise';
      rows.push({u,s,index,seq:rows.length,stem,extra,phase,key,prof,skills:skillMatches(s),independence,
        line:matchingLine(u,s),refs:resources(s),label:stem?'STEM challenge':'Idea '+(rows.length+1)});
    }
    items.forEach((s,i)=>{if(flag>=0?!s?.stem:i<stemAt)add(s,i,false);});
    if(items[stemAt])add(items[stemAt],stemAt,true);
    return rows;
  }
  function accessChecks(row){
    if(row.stem||row.extra||typeof DlaAccess==='undefined')return [];
    return tools(row.s).filter(t=>{
      const item=DlaAccess.assignment(t,row.u.ca,row.u.yl);
      return !item||item.check;
    });
  }
  function adaptedProfile(row,pack,mode){
    const c=cue(row,pack),round=c?.round,level=year(row.u.yl);
    if(!round)return null;
    const effort=round.effort,action=round.action;
    const task=mode==='offline'?round.offline:c.alternative;
    if(!task||!Object.hasOwn(goals,round.focus))return null;
    const prompt=task+' '+round.check;
    const evidence=!!(c.teaching?.caution||c.teaching?.sourcePlan);
    const stage=/campaign|proposal|invite .*action|protect .*habitat|visitors to protect/i.test(prompt)?5:
      /\b(?:sort |tally|rank |count |compare (the|both|two))/i.test(prompt)?2:
      /what might|guess the|guess which|spot a clue/i.test(task)?0:
      {research:1,data:2,code:3,design:3,discuss:4,create:4}[round.focus];
    const time=level<0?'5–10 min':level<=1?(effort===1?'5–10 min':'10 min'):
      ['','10 min','10–15 min','15–20 min'][effort];
    return {purpose:round.focus,stage:stages[stage],effort,action,evidence,time,
      line:matchingLine(row.u,{d:task}),usesCamera:mode==='offline'&&/\bCamera\b/.test(task),
      group:level<0?'class':/tally|vote|votes|team|classmates|three people/i.test(task)?'group':
        ['sound','play'].includes(action)?'class':['trace','hide','choice'].includes(action)?'pair':'solo'};
  }
  function rankAdaptation(row,prefs,pack){
    const p=adaptedProfile(row,pack,prefs.device);
    const changes=[prefs.device==='paper'?'Adapted for talk, movement or drawing':'Adapted for iPads without Wi-Fi'];
    if(!p)return {row,score:-50,reasons:[],changes:[...changes,'Check the original activity before teaching'],purpose:''};
    const reasons=[p.time+(prefs.device==='paper'?'':p.usesCamera?' · Camera':' · Notes')];
    let score=p.evidence?-3:0;
    if(p.evidence)changes.push('Check the source guidance');
    if(prefs.stage){
      if(prefs.stage===p.stage){score+=7;reasons.push(p.stage);}
      else changes.push('Suggested stage: '+p.stage.toLowerCase());
    }
    if(prefs.line){
      if(prefs.line===p.line){score+=8;reasons.push('Inquiry wording matches');}
      else changes.push('Check the inquiry link');
    }
    if(prefs.group){
      if(p.group===prefs.group){score+=4;reasons.push(({solo:'Start independently',pair:'Partner check',class:'Can model as a class',group:'Suits a group'})[p.group]);}
      else if(prefs.group==='pair')score+=1;
      else changes.push('Adapt the partner check');
    }
    if(prefs.time==='short')score+=4-p.effort;
    if(prefs.time==='lesson')score+=p.effort===2?2:0;
    if(prefs.time==='long'){score+=2*p.effort;changes.push('Return to the full activity in a later session');}
    if(prefs.confidence==='new'){score+=3*(3-p.effort);if(p.effort===1)reasons.push('Simple first step');}
    if(prefs.confidence==='stretch'){score+=3*p.effort;if(p.effort===3)reasons.push('More scope to experiment');}
    if(prefs.prep){score+=2*(3-p.effort)-(p.evidence?5:0)-(p.usesCamera?1:0);}
    return {row,score,reasons,changes,purpose:p.purpose};
  }
  function rank(rows,prefs={},inv={},pack={}){
    const eligible=rows.filter(r=>!r.extra&&(r.stem||(!eligibility(r.s,r.u.yl,inv).length&&(!accessChecks(r).length||['paper','offline'].includes(prefs.device)))));
    if(['paper','offline'].includes(prefs.device)){
      return eligible.map(row=>rankAdaptation(row,prefs,pack))
        .filter(m=>!prefs.purpose||m.purpose===prefs.purpose)
        .sort((a,b)=>b.score-a.score||a.row.seq-b.row.seq);
    }
    return eligible.map(row=>{
      const {prof:p}=row;
      let score=0;
      const reasons=[],changes=[];
      function test(condition,points,why,change){
        if(condition){score+=points;reasons.push(why);}
        else{score-=points/2;changes.push(change);}
      }
      if(prefs.purpose)test(prefs.purpose===p.purpose,9,goals[p.purpose],'Main focus is '+goals[p.purpose].toLowerCase());
      if(prefs.stage)test(prefs.stage===p.stage,7,p.stage,'Best suited to '+p.stage.toLowerCase());
      if(prefs.line)test(prefs.line===row.line,8,'Inquiry wording matches','Check the inquiry link');
      if(prefs.group)test(p.group===prefs.group,4,'Grouping fits','Adjust how students work together');
      if(prefs.device==='shared')test(['pair','group','class'].includes(p.group)||p.demo,5,'Suits shared iPads','Take turns using one iPad');
      if(prefs.device==='class')test(p.demo||p.group==='class',6,'Works as a demonstration','Model one example for the class');
      if(prefs.device==='own')test(!p.special&&!row.stem,3,'No specialist kit identified','Check materials or equipment');
      if(prefs.time==='short')test(p.starter&&!p.prep,6,'Easy to shorten','Start with one small part');
      if(prefs.time==='lesson')test(!p.extended,4,'No extended setup identified','Allow more than one session');
      if(prefs.time==='long')test(p.extended,3,'Room for a longer project','Add feedback and a second attempt');
      if(prefs.confidence==='new')test(p.starter,4,'Simple starting point','Rehearse the tool first');
      if(prefs.confidence==='stretch')test(!p.starter,3,'More scope to experiment','Extend with a new audience');
      if(prefs.prep)test(!p.prep&&!p.special,5,'Little setup indicated','Check equipment or setup first');
      return {row,score,reasons,changes};
    }).sort((a,b)=>b.score-a.score||a.row.seq-b.row.seq);
  }
  function review(row,inventory={},report=null){
    const {s,u,refs,prof,stem,extra}=row;
    const d=clean(s.d),flags=stem||extra?[]:eligibility(s,u.yl,inventory);
    const toolConflict=flags.length>0, rubric=[];
    function add(name,max,level,reason){
      const points=Math.round(max*level);
      rubric.push({name,max,points,reason});
      if(points<max)flags.push(reason);
    }
    const matches=overlap(d,u.ci+' '+(u.lo||''));
    add('Unit connection',20,matches.length>=2?1:matches.length ? .7 : .4,matches.length>=2?'Shared terms include '+matches.slice(0,3).join(', '):'Check how the task connects to the central idea or inquiry.');
    const evidence=/explain|evidence|reason|justif|test|reflect|compare|predict|argue|question|because|interpret|discuss|retell|describe|decide|improv|tell|defend|notice/i.test(d);
    add('Evidence of learning',20,evidence?1:.45,evidence?'Students explain, interpret or test an idea.':'Name what students will show to demonstrate learning.');
    const access=accessChecks(row);
    const practical=!toolConflict&&!access.length&&d.length>60;
    add('Feasibility',15,practical?1:0,practical?(prof.special||stem?'Check equipment before teaching.':'No tool or age conflict identified.'):access.length?'Confirm student access to '+access.join(' and ')+' at this campus and year level.':'Check the age band, tool and setup.');
    add('Value of technology',15,clean(s.why).length>=24?1:.35,clean(s.why).length>=24?'Includes a reason for using the tool.':'Explain what the tool helps students do.');
    const choice=/choose|own |decide|pick|design|invent|their |change |create|select|suggest/i.test(d);
    add('Student agency',10,choice?1:.5,choice?'There is a sign of student input.':'Give students a choice or a design decision.');
    const unsafe=[s,...(Array.isArray(s.ref)?s.ref:[])].some(r=>r?.url&&!resource(r.url,r.label));
    const sourceProblem=unsafe||refs.some(r=>r.insecure||r.generic||['access','missing'].includes(report?.checks?.[r.url]));
    const needs=!refs.length&&/linked (lesson|resource|video)|watch the clip|read the article|from the digital technologies hub|from abc education/i.test(d);
    add('Sources',10,sourceProblem?0:needs ? .5 : 1,sourceProblem?'Check the link or replace it with a direct resource.':needs?'A resource is mentioned but no link is attached.':refs.length?'Specific link supplied. Check the teaching fit.':'No external resource appears essential.');
    const diff=!!(clean(s.diff?.support)&&clean(s.diff?.stretch));
    add('Differentiation',5,diff?1:0,diff?'Support and extension are present.':'Add support and an extension.');
    const clear=d.length>=80&&d.length<=1100&&!/�|â€¢|\[insert/i.test(d);
    add('Clarity',5,clear?1:.2,clear?'Description is within the review length.':'Check length, placeholders and unusual symbols.');
    if(extra)flags.push('Older build after the STEM challenge. Compare both before changing either.');
    if(refs.some(r=>report?.checks?.[r.url]==='check'))flags.push('A public resource could not be checked automatically.');
    return {score:rubric.reduce((n,c)=>n+c.points,0),rubric,flags};
  }
  const ratings=['Worked well','Needed changes','Need support'];
  const barriers=['Time','Devices','Internet','Tool access','Setup','Student readiness','Other'];
  const durations=['Up to 20 min','21–40 min','41–60 min','Several sessions'];
  const prefix='DLA reflection v1 ';
  function reflection(raw){
    if(typeof raw!=='string'||!raw.startsWith(prefix))return null;
    try{
      const v=JSON.parse(raw.slice(prefix.length));
      if(!v||typeof v.note!=='string'||v.note.length>1600)return null;
      return {note:v.note,rating:ratings.includes(v.rating)?v.rating:'',minutes:durations.includes(v.minutes)?v.minutes:'',
        barrier:barriers.includes(v.barrier)?v.barrier:'',share:v.share===true,version:typeof v.version==='string'?v.version:''};
    }catch(e){return null;}
  }
  function cleanTip(text){
    if(typeof text!=='string')return '';
    const t=text.replace(/\s+/g,' ').trim();
    if(t.length<16||t.length>250||/[<>@]|https?:|www\.|\b\w+\.(com|net|org|au|edu)\b|\d(?:[\d ()+-]*\d){6}/i.test(t))return '';
    return t;
  }
  function tip(row){
    const v=row&&Object.prototype.hasOwnProperty.call(row,'reviewedTip')?row.reviewedTip:row?.s?.classTip;
    return v?.approved===true&&v.version===version(row.u,row.s)?cleanTip(v.text):'';
  }
  // Monday 4 January 2027 starts block zero. Local dates keep a full fortnight stable.
  function fortnight(rows,inventory={},date=new Date()){
    const dateKey=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate());
    const period=Math.floor((dateKey-Date.UTC(2027,0,4))/(14*86400000));
    const choices=rows.filter(r=>!r.stem&&!r.extra&&!eligibility(r.s,r.u.yl,inventory).length&&!accessChecks(r).length&&r.s.d)
      .sort((a,b)=>a.key.localeCompare(b.key));
    if(!choices.length)return null;
    const offset=parseInt(stamp(choices[0].u.ca,choices[0].u.yl),36);
    return choices[((period+offset)%choices.length+choices.length)%choices.length];
  }
  return {adaptedProfile,displayName,ratings,barriers,durations,prefix,reflection,tip,cleanTip,fortnight,list,teacherRows,olderBuild,stamp,version,cue,rank,review,accessChecks,eligibility,tools,toolKey,resource,resources,lines,overlap,year,campus,unitKey,skills,stages,goals};
})();
