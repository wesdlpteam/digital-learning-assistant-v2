// Read-only DLA subset of App Matrix 2026, after changes. Refresh with
// tools/import-ipad-access.py. The workbook and Intune export stay private.
// Each row is type, staff (EL/GW/SKR), then one string per campus in the
// same order, ECLC/Prep/Y1…Y6. R = pushed, A = Comp Portal, U = removed.
// A blank means there is no class assignment we can confirm.
var DlaAccess=(function(){
  'use strict';
  const matrix={
    "Adobe Express: AI Photo, Video":["app","AAA","ARAAAAAA","ARAAAAAA","ARAAAAAA"],
    "Aqua - Adobe for Kids":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Bloxels: Build Your Own Games":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Book Creator for iPad":["app","UUU","UUUUUUUU","UUUUUUUU","UUUUUUUU"],
    "Book Creator Web version":["web","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Brushes Redux":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Canva: AI Photo, Video Editing":["app","AAA","ARRAAAAA","ARRAAAAA","ARRAAAAA"],
    "ChatterPix Kids":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "ClickView":["app","AAA","RAAAAAAA","RAAAAAAA","RAAAAAAA"],
    "Delightex Edu":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Epic - Kids' Books & Reading":["app","AAA","RRAAAAAA","RRAAAAAA","RRAAAAAA"],
    "Field Guide to Victorian Fauna":["app","AAA","RRAAAAAA","RRAAAAAA","ARRAAAAA"],
    "FlipaClip: 2D Animation Maker":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "GarageBand":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Geoboard, by MLC":["app","---","--------","-----R--","--------"],
    "Google Maps":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "iMovie":["app","AAA","RRRRRRRR","RRRRRRRR","RRRRRRRR"],
    "micro:bit":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Microsoft Excel":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Minecraft Education":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Padlet":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "PicCollage EDU Collage Maker":["app","AAA","ARAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Popplet":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Puppet Pals":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Scaniverse - 3D Scanner":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "ScratchJr":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Seesaw":["app","AAA","-RRRRR--","-RRRRR--","-RRRRR--"],
    "Sketchbook®":["app","AAA","--------","---R----","AAAAAAAA"],
    "Sphero Edu":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Spike™ LEGO® Education":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Stellarium Mobile - Star Map":["app","---","--------","---R----","--------"],
    "Stop Motion Studio":["app","AAA","ARRAAAAA","AAAAAAAA","AAAAAAAA"],
    "TH!NGS for MERGE Cube":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "Tinkercad":["app","AAA","AAAAAAAA","AAAAAAAA","AAAAAAAA"],
    "WiSE":["web","RRR","RRRRRRRR","RRRRRRRR","RRRRRRRR"]
  };

  const adobe='Adobe Express: AI Photo, Video',canva='Canva: AI Photo, Video Editing';
  const installed=(name,web='',label='')=>({name,web,label});
  const site=(web,webLabel='Open website')=>({web,webLabel});
  const kit=(equipment)=>({equipment});
  const catalogue={
    '3D Printers':kit('3D printer'),
    'Adobe Express':installed(adobe,'https://new.express.adobe.com/'),
    'Animating a Character with Adobe Express':{...installed(adobe,'','Adobe Express'),...site('https://new.express.adobe.com/home/tools/animate-from-audio','Website · Animate characters')},
    'Aqua - Adobe for Kids':installed('Aqua - Adobe for Kids'),
    'Bloxels':installed('Bloxels: Build Your Own Games','https://play.bloxels.com/'),
    'Book Creator':{...installed('Book Creator Web version'),...site('https://app.bookcreator.com/')},
    'Brushes Redux':installed('Brushes Redux'),
    'Canva':installed(canva,'https://www.canva.com/'),
    'ChatterPix Kids':installed('ChatterPix Kids'),
    'Clickview':installed('ClickView','https://online.clickview.com.au/'),
    'Delightex':installed('Delightex Edu','https://edu.delightex.com/','Delightex Edu'),
    'Dollar Street':site('https://www.gapminder.org/dollar-street'),
    'Epic':installed("Epic - Kids' Books & Reading","https://www.getepic.com/sign-in"),
    'Field Guide to Victoria':installed('Field Guide to Victorian Fauna','','Field Guide to Victorian Fauna'),
    'FlipaClip':installed('FlipaClip: 2D Animation Maker'),
    'Freeform':{ipad:'Freeform'},
    'GarageBand':installed('GarageBand'),
    'Geoboard':installed('Geoboard, by MLC','https://apps.mathlearningcenter.org/geoboard/'),
    'Google Maps':installed('Google Maps','https://www.google.com/maps'),
    'IMovie':installed('iMovie'),
    'Insta360 camera':kit('Insta360 camera'),
    'Insta360 Luna Ultra 8K Gimbal Camera':kit('Insta360 camera'),
    'LEGO Education Computer Science & AI':{...kit('LEGO kit'),...site('https://teach.legoeducation.com/')},
    'Lego Spike':{...kit('SPIKE kit'),...installed('Spike™ LEGO® Education','','SPIKE')},
    'Lego Spike Prime':{...kit('SPIKE Prime kit'),...installed('Spike™ LEGO® Education','','SPIKE')},
    'Merge Cubes':{...kit('MERGE Cube'),...installed('TH!NGS for MERGE Cube','','TH!NGS for MERGE Cube')},
    'Micro:bit':{...kit('micro:bit'),...installed('micro:bit'),...site('https://makecode.microbit.org/','Website · MakeCode')},
    'Microsoft Excel':installed('Microsoft Excel','https://www.microsoft365.com/launch/excel'),
    'Microsoft Forms':site('https://forms.office.com/'),
    'Minecraft Education':installed('Minecraft Education'),
    'National Geographic MapMaker':site('https://www.arcgis.com/apps/instant/atlas/index.html?appid=0cd1cdee853c413a84bfe4b9a6931f0d'),
    'Ozobot Ari':kit('Ozobot Ari robot'),
    'Padlet':installed('Padlet','https://padlet.com/'),
    'PicCollage':installed('PicCollage EDU Collage Maker','','PicCollage EDU'),
    'Podcast Equipment':kit('Podcast kit'),
    'Podcasting using Canva':installed(canva,'https://www.canva.com/','Canva'),
    'Popplet':installed('Popplet'),
    'Puppet Pals':installed('Puppet Pals'),
    'Scaniverse':installed('Scaniverse - 3D Scanner'),
    'ScratchJr':installed('ScratchJr'),
    'Seek by iNaturalist':{ipad:'Seek'},
    'Seesaw':installed('Seesaw','https://app.seesaw.me/'),
    'Sketchbook':installed('Sketchbook®'),
    'Slow Motion Physical Analysis':{feature:'iPad Camera · Slo-mo'},
    'Sphero BOLT':{...kit('BOLT robot'),...installed('Sphero Edu','','Sphero Edu')},
    'Sphero Indi':kit('Indi robot and colour tiles'),
    'Stellarium':installed('Stellarium Mobile - Star Map','https://stellarium.com/sky/','Stellarium Mobile'),
    'Stop Motion Studio':installed('Stop Motion Studio'),
    'Tablet Magnifiers':kit('Tablet magnifier'),
    'Tale-Bot Pro':kit('Tale-Bot Pro robot'),
    'Teachable Machine':site('https://teachablemachine.withgoogle.com/'),
    'Tinkercad':installed('Tinkercad','https://www.tinkercad.com/'),
    'Wise Discussion Chatbots':{...installed('WiSE'),...site('https://wise.wesleycollege.net/','Website · Open WiSE')}
  };

  const names=new Map(Object.keys(catalogue).map(t=>[DlaPractice.toolKey(t),t]));
  for(const [key,target] of Object.entries({'scratch jr':'ScratchJr','adobe express character animator':'Animating a Character with Adobe Express',
    'national geographic map maker':'National Geographic MapMaker','cospaces':'Delightex','delightex (cospaces)':'Delightex'}))names.set(key,target);
  const campuses=['Elsternwick','Glen Waverley','St Kilda Road'];
  const groups=['ECLC','Prep','Year 1','Year 2','Year 3','Year 4','Year 5','Year 6'];
  function assignment(tool,ca,yl){
    const t=names.get(DlaPractice.toolKey(tool));
    if(!t)return null;
    const item=catalogue[t],data=matrix[item.name];
    const campus=campuses.indexOf(DlaPractice.campus(({EL:'Elsternwick',GW:'Glen Waverley',SKR:'St Kilda Road'})[ca]||ca));
    const group=groups.indexOf(/^(?:3|4) Year Old Kinder$/i.test(yl)?'ECLC':yl);
    const staff=(campus>=0&&data?.[1][campus])||'-';
    const student=(campus>=0&&group>=0&&data?.[2+campus][group])||'-';
    const type=data?.[0]||(item.ipad?'app':item.feature?'feature':item.equipment?'equipment':'web');
    const web=item.web||'';
    return {...item,t,type,student,staff,web,check:type==='app'&&student!=='A'&&student!=='R'&&!web};
  }
  function describe(item){
    const {student,staff,type,web,feature,label}=item;
    if(feature)return feature;
    if(type==='web'){
      if(student==='R')return 'Website shortcut on student iPads';
      if(student==='A')return 'Web shortcut in Comp Portal';
      return '';
    }
    if(type!=='app')return '';
    const app=label?label+' app':'iPad app';
    if(student==='R'&&staff==='R')return app+' · Installed automatically';
    if(student==='R')return app+' · Auto-installed for students'+(staff==='A'?' · Staff via Comp Portal':'');
    if(student==='A'&&staff==='R')return app+' · Students via Comp Portal · Auto-installed for staff';
    if(student==='A')return app+' · '+(staff==='A'?'Comp Portal':'Students via Comp Portal');
    if(web)return staff==='A'?app+' · Staff via Comp Portal':'';
    if(staff==='A'||staff==='R')return app+' · '+(staff==='A'?'Staff via Comp Portal':'Auto-installed for staff')+' · Check student access';
    return app+' · Check availability with your campus';
  }
  function items(tool,ca,yl){
    return String(tool||'').split(/\s+\+\s+/).map(t=>assignment(t,ca,yl)).filter(Boolean);
  }
  function forPrompt(tool,ca,yl){
    const parts=items(tool,ca,yl).map(item=>[item.t,describe(item),item.equipment&&'Equipment · '+item.equipment,item.web&&'Website '+item.web].filter(Boolean).join(' — '));
    return parts.length?'Access for this class (2026 assignments). Check before teaching. '+parts.join('. '):'';
  }
  function html(tool,ca,yl){
    const list=items(tool,ca,yl);
    if(!list.length)return '';
    return '<div class="dla-access">'+list.map(item=>{
      const summary=describe(item);
      const parts=[];
      if(list.length>1)parts.push('<b>'+escapeHtml(item.t)+'</b>');
      if(item.equipment)parts.push('<span>'+nico('layers',15)+'Equipment · '+escapeHtml(list.length>1?'Check with your campus':item.equipment)+'</span>');
      if(summary)parts.push('<span>'+nico(item.type==='web'?'display':'tablet',15)+escapeHtml(summary)+'</span>');
      if(item.web){
        const label=item.webLabel||'Open website';
        parts.push('<a target="_blank" rel="noopener noreferrer" href="'+escapeHtml(item.web)+'" aria-label="'+
          escapeHtml(label+' for '+item.t+' (opens in a new tab)')+'">'+escapeHtml(label)+nico('externalLink',14)+'</a>');
      }
      return '<div class="dla-access-line">'+parts.join('')+'</div>';
    }).join('')+'</div>';
  }
  return {assignment,describe,html,items,forPrompt};
})();
