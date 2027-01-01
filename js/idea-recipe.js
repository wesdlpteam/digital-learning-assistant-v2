// How a Wesley lesson idea is written. The 2027 ideas were made by tools/lib/v4-refresh-prompts.mjs and checked by
// tools/lib/check-v4-cards.mjs. This is the same recipe for one idea at a time, used by the Bulk chat (js/13-assistant.js).
// tests/idea-recipe.test.mjs keeps the sites and lessons below the same as data/.
(function(){
  const SITES = ["aamt.edu.au","abc.net.au","adobe.com","aiatsis.gov.au","amaze.org","apple.com","artsandculture.google.com","australian.museum","autodraw.com","bloxels.com","bookcreator.com","canva.com","classtechtips.com","clickview.com.au","climatekids.nasa.gov","commonsense.org","controlaltachieve.com","csermoocs.adelaide.edu.au","cultofpedagogy.com","dataschools.education","digitaltechnologieshub.edu.au","ditchthattextbook.com","edu.bloxelsbuilder.com","edu.matatalab.com","education.lego.com","education.minecraft.net","edutopia.org","esafety.gov.au","gambay.com.au","gapminder.org","helloruby.com","homeandcity.nasa.gov","inaturalist.org","kamiapp.com","kids.nationalgeographic.com","learninginhand.com","library.gov.au","matatastudio.com","microbit.org","museumsvictoria.com.au","musiclab.chromeexperiments.com","nationalgeographic.org","ozobot.com","padlet.com","phet.colorado.edu","pz.harvard.edu","quickdraw.withgoogle.com","rbg.vic.gov.au","rdn.bc.ca","scitech.org.au","scratchjr.org","seesaw.com","spaceplace.nasa.gov","spencerauthor.com","sphero.com","teach.legoeducation.com","teachablemachine.withgoogle.com","teachermagazine.com","theiet.org","thenational.academy","tinkercad.com","toytheater.com","uwa.edu.au","victoriancollections.net.au","web.seesaw.me","wesleycollegemelbourne.sharepoint.com"];
  const LESSONS = [
    {"tool":"Book Creator","title":"Global Pen Pal Project (Book Creator + Kami)","ages":"Year 2 to Year 6","url":"https://www.kamiapp.com/blog/classroom-pen-pal-program/"},
    {"tool":"Ozobot Ari","title":"The Wizard of Ozo (Digital Technologies Hub)","ages":"Year 1 to Year 4","url":"https://www.digitaltechnologieshub.edu.au/teach-and-assess/classroom-resources/lesson-ideas/the-wizard-of-ozo/"},
    {"tool":"Microsoft Excel","title":"Data Detective (Digital Technologies Hub)","ages":"Year 3 to Year 4","url":"https://www.digitaltechnologieshub.edu.au/teach-and-assess/classroom-resources/lesson-ideas/data-detective/"},
    {"tool":"Micro:bit","title":"Make It Code It: Thermometer & Max-Min Thermometer","ages":"Year 3 to Year 6","url":"https://microbit.org/projects/make-it-code-it/thermometer/"},
    {"tool":"Micro:bit","title":"Water Moisture Sensor (CSER Adelaide)","ages":"Year 3 to Year 6","url":"https://csermoocs.adelaide.edu.au/ua/media/301/Micro-bits%20%285-6%20%26%207-8%29%20-%20Water%20Moisture%20Sensor.pdf"},
    {"tool":"ScratchJr","title":"ScratchJr Spooky Forest (Tap-to-Trigger Scene)","ages":"Prep to Year 2","url":"https://www.scratchjr.org/teach/activities/spooky-forest"},
    {"tool":"Wise Discussion Chatbots","title":"BTN Media Literacy Special (Episode 29, 2025) & DT Hub Guide","ages":"Year 5 to Year 6","url":"https://www.abc.net.au/btn/classroom/media-literacy-special-episode-29-2025/105914070"},
    {"tool":"Clickview","title":"eSafety Cybersmart Challenge & BTN Media Literacy Week","ages":"Year 5 to Year 6","url":"https://www.esafety.gov.au/educators/classroom-resources/cybersmart-challenge"},
    {"tool":"Tale-Bot Pro","title":"Buzzing with Bee-Bots (Adapted for Tale-Bot Pro)","ages":"Prep to Year 2","url":"https://www.digitaltechnologieshub.edu.au/teach-and-assess/classroom-resources/lesson-ideas/buzzing-with-bee-bots/"},
    {"tool":"Tale-Bot Pro","title":"Getting to Know Bee-Bot (Adapted for Tale-Bot Pro)","ages":"Prep to Year 2","url":"https://www.digitaltechnologieshub.edu.au/teach-and-assess/classroom-resources/lesson-ideas/getting-to-know-bee-bot/"},
    {"tool":"Tale-Bot Pro","title":"Bee-Bot Ruler (Adapted for Tale-Bot Pro)","ages":"Year 1 to Year 2","url":"https://www.digitaltechnologieshub.edu.au/teach-and-assess/classroom-resources/lesson-ideas/bee-bot-ruler/"},
    {"tool":"LEGO Education Computer Science & AI","title":"Space Scanner (Coding Canvas PIN 1221)","ages":"Year 3 to Year 6","url":"https://teach.legoeducation.com/en-us/computer-science/lesson/space-scanner"},
    {"tool":"LEGO Education Computer Science & AI","title":"Buzz and Bloom (Coding Canvas PIN 1207)","ages":"Year 3 to Year 6","url":"https://teach.legoeducation.com/en-us/computer-science/lesson/buzz-and-bloom"},
    {"tool":"LEGO Education Computer Science & AI","title":"Secret Solver (Coding Canvas PIN 1216)","ages":"Year 3 to Year 6","url":"https://teach.legoeducation.com/en-us/computer-science/lesson/secret-solver"},
    {"tool":"LEGO Education Computer Science & AI","title":"Strike a Pose (Coding Canvas PIN 1228)","ages":"Year 3 to Year 6","url":"https://teach.legoeducation.com/en-us/computer-science/lesson/strike-a-pose"},
    {"tool":"LEGO Education Computer Science & AI","title":"Copy That (Coding Canvas PIN 1229)","ages":"Year 3 to Year 6","url":"https://teach.legoeducation.com/en-us/computer-science/lesson/copy-that"},
    {"tool":"Minecraft Education","title":"Matter: Changing States (Dairycraft Processing Plant)","ages":"Year 3 to Year 5","url":"https://education.minecraft.net/en-us/lessons/matter-changing-states"},
    {"tool":"Micro:bit","title":"Micro:bit Data Monsters (Data Education in Schools)","ages":"Year 3 to Year 6","url":"https://dataschools.education/resource/microbit-data-monsters/"},
    {"tool":"Unplugged","title":"Data Selfie (Hello Ruby)","ages":"Prep to Year 2","url":"https://www.helloruby.com/play/27"},
    {"tool":"Unplugged","title":"NAIDOC Making Tracks (AAMT)","ages":"Prep to Year 2","url":"https://aamt.edu.au/wp-content/uploads/2023/07/4.-NAIDOC-Making-tracks.pdf"},
    {"tool":"Seesaw","title":"30 Ideas for Camera, Markup and Voice (Apple Education Community)","ages":"Kinder to Year 6","url":"https://education.apple.com/resource/250019816"}
  ];
  const RULES = `Write like a practical, warm primary digital learning coach talking to a busy teacher on Monday morning.
- text: 5 to 7 plain sentences, 420 to 900 characters. Say exactly what students do, in order, so the idea works on its own. Speak to the teacher about the students, never to the students ("Students post their claim", not "Post your claim").
- Vary how ideas open and end. Do not start with the same two words as the unit's other ideas. Rarely open with a question. Never end on a sales line for the tool.
- why: one or two plain sentences, 8 to 32 words in total, on why the screen time earns its place. Never write RAT, Replacement, Amplification or Transformation.
- support and stretch: one concrete idea each, 8 to 30 words.
- No em dashes or en dashes. Straight quotes only. No buzzwords (vibrant, showcase, delve, foster, empower, seamlessly, transformative, elevate, harness, unleash, tapestry, testament) and never "not just ... but". Never write "in this unit" or "for this unit".
- Devices: Prep to Year 6 students each have an iPad. Kinder shares class iPads led by the teacher. Never mention laptops, Chromebooks or desktop computers. Apps are already installed and photo permission is handled, so never mention either.
- The learning platform is Wise, never Schoolbox. Seesaw is for Prep to Year 4 only. Kinder, Year 5 and Year 6 never use Seesaw.
- Adobe Express is for Years 3 to 6. ChatterPix Kids is for Prep to Year 2. Tale-Bot Pro is for Kinder to Year 1 and replaces Bee-Bots, which are never named. Ozobot Ari is for Year 2 up, and Year 2 uses marker colour codes only.
- Never force a robot or kit onto a unit it does not suit.
- When an idea uses a ClickView, BTN or ABC video, put its exact title in quotes in the text. Never write "a BTN story" or "a selected clip".
- Never name teaching blogs (Edutopia, Class Tech Tips, Ditch That Textbook and so on) in the text.`;
  const RESEARCH = `- Search first. Run one or two web searches for every idea, across the allowed sites, for a real classroom activity or resource that suits this unit, this age and this tool. Build the idea on what you find.
- links: put the page you used in "links" as {"label":"plain title of the page","url":"https://..."}. Use only the exact page addresses from your search results or the lists you are given. Link to a specific lesson, video or resource, never a home page, a list of lessons, or a "10 ways to" article. If nothing truly fits, leave links empty. No link is better than a poor one.`;

  const BLOG = /(?:^|\.)(classtechtips\.com|ditchthattextbook\.com|edutopia\.org|cultofpedagogy\.com|learninginhand\.com|controlaltachieve\.com|spencerauthor\.com|teachermagazine\.com)$/i;
  function linkFault(url){
    let u; try { u = new URL(url); } catch(e){ return 'the link is not a web address'; }
    const host = u.hostname.toLowerCase(); if(u.protocol !== 'https:' || !SITES.some(s => host === s || host.endsWith('.' + s))) return `the link ${url} is not on a trusted site`;
    if(!u.searchParams.has('selected') && /^\/(?:(?:en|en-au|en-us|au_en)\/?)?$|(?:^|\/)(?:learn|lessons|resources|education|educators|classroom-resources|teach\/activities|cwists\/category|btn|available-moocs|lessonplans|teach-with-ipad|explore)\/?$/i.test(u.pathname)) return `the link ${url} is a home page or a list, not one resource`;
    if(BLOG.test(host) && /\/(?:\d+-(?:ways|tips|websites|apps|must-have|useful|strategies|ideas|locations)|sel-projects|book-creator-elementary|book-creator-activity-ideas|book-creator\/|websites-to-make-|elementary-student-strategies-for-self-regulation)/i.test(u.pathname)) return `the link ${url} is a round-up article, not one activity`;
    return '';
  }
  const count = t => String(t || '').trim().split(/\s+/).filter(Boolean).length;
  const sentences = t => (String(t).replace(/\be\.g\./gi, 'eg').replace(/\bi\.e\./gi, 'ie').replace(/\b(?:Mr|Mrs|Ms|Dr)\./g, m => m.slice(0, -1)).match(/[.!?](?=["']?(?:\s+[A-Z0-9"']|\s*$))/g) || []).length;
  // idea: {t,d,why,diff,url,ref}. year: -2 to 6. others: the unit's other descriptions. free: the curator asked for another length or style.
  function check(idea, year, others, free){
    const d = String(idea.d || ''), diff = idea.diff || {}, all = [idea.t, d, idea.why, diff.support, diff.stretch].filter(Boolean).join(' '), out = [], two = t => String(t).trim().toLowerCase().split(/\s+/).slice(0, 2).join(' ');
    if(/[\u2013\u2014\u2018\u2019\u201c\u201d]/.test(all)) out.push('it has a long dash or curly quotes');
    const buzz = /\b(?:vibrant|showcas(?:e|ing)|delv(?:e|ing)|foster(?:ing)?|empower(?:ing)?|testament|tapestry|seamlessly|transformative|elevat(?:e|ing)|harness(?:ing)?|unleash(?:ing)?)\b/i.exec(all); if(buzz) out.push(`it uses the buzzword "${buzz[0]}"`);
    if(/\b(?:not just|isn't only|not only)\b[\s\S]{1,40}\bbut\b/i.test(all)) out.push('it uses "not just ... but"');
    if(/\b(?:for this unit|in this unit|about this unit|this unit's focus|connected to the central idea|linked to the line of inquiry)\b/i.test(all)) out.push('it talks about "this unit"');
    if(/\b(?:RAT|Replacement|Amplification|Transformation)\b/.test([idea.why, diff.support, diff.stretch].join(' '))) out.push('the why or tips use RAT words');
    if(/\b(?:laptops?|chromebooks?|desktop computers?)\b/i.test(d)) out.push('it mentions laptops or desktops, but students use iPads');
    if(/\bschoolbox\b/i.test(all)) out.push('it says Schoolbox instead of Wise');
    if(/\bbee-?bots?\b/i.test(all)) out.push('it names Bee-Bots, which Tale-Bot Pro has replaced');
    if((year < 0 || year >= 5) && /\bseesaw\b/i.test(all)) out.push('Seesaw is for Prep to Year 4 only');
    if(/\b(?:a|an|some)\s+(?:recent|short|selected|chosen|relevant|quick)?\s*(?:btn|abc|clickview)\s+(?:story|stories|video|videos|clip|clips|episode|episodes)\b/i.test(d)) out.push('it does not name the exact video');
    if((/\bclickview\b|^epic$/i.test(idea.t) || /^https:\/\/(?:www\.|education\.)?abc\.net\.au\/(?:btn|education)\//i.test(idea.url || '')) && !/"[^"\n]{3,}"|'[^'\n]{3,}'/.test(d)) out.push('it does not give the exact title of the video or book in quotes');
    if(/\b(?:Class Tech Tips|Learning in Hand|Ditch That Textbook|Control Alt Achieve|John Spencer|Edutopia|Cult of Pedagogy|Teacher Magazine)\b/i.test(all)) out.push('it names a teaching blog');
    if(/ozobot ari/i.test(idea.t) && year === 2 && /\b(blockly|python|touchscreen)\b/i.test(d)) out.push('Year 2 uses Ozobot colour codes only');
    if(!free){
      const n = sentences(d); if(n < 5 || n > 7 || d.length < 420 || d.length > 900) out.push(`the text must be 5 to 7 sentences and 420 to 900 characters (it is ${n} sentences and ${d.length} characters)`);
      if(count(idea.why) < 8 || count(idea.why) > 32) out.push(`the why must be 8 to 32 words (it is ${count(idea.why)})`);
      ['support', 'stretch'].forEach(k => { if(count(diff[k]) < 8 || count(diff[k]) > 30) out.push(`the ${k} tip must be 8 to 30 words (it is ${count(diff[k])})`); });
      if((others || []).some(o => two(o) === two(d))) out.push(`another idea here already starts with "${two(d)}"`);
      if(/^[^.!?]*\?/.test(d) && (others || []).filter(o => /^[^.!?]*\?/.test(o)).length >= 2) out.push('too many ideas here open with a question');
    }
    [...new Set([idea.url].concat((Array.isArray(idea.ref) ? idea.ref : []).map(r => r.url)).filter(Boolean))].forEach(u => { const f = linkFault(u); if(f) out.push(f); });
    return out;
  }
  window.DlaRecipe = { SITES, LESSONS, RULES, RESEARCH, check, linkFault };
})();
