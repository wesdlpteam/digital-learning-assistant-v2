function initBulkTools(){
  const campuses=[...new Set(DATA.map(e=>e.ca))].sort();
  const yrs=[...new Set(DATA.map(e=>e.yl))].sort((a,b)=>YR.indexOf(a)-YR.indexOf(b));
  ['compare-year'].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    while(el.options.length>1) el.remove(1);
    yrs.forEach(y=>el.add(new Option(y,y)));
  });
  updateCompareThemes();
  renderCoverageHeatmap();

  ['export-campus'].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    while(el.options.length>1) el.remove(1);
    campuses.forEach(c=>el.add(new Option(c,c)));
  });
  ['export-year'].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    while(el.options.length>1) el.remove(1);
    yrs.forEach(y=>el.add(new Option(y,y)));
  });
}

// Shared description quality + ordering instructions — referenced by all suggestion-generating prompts
// KEEP IN SYNC with gas_backend INSPIRING_DESCRIPTION_RULES. The audit grader and
// all Studio edit paths assume one shared style (twist ban, single-tool reality
// check, banned-phrase list). Update both copies together.
const SUGGESTION_STYLE = `DESCRIPTION QUALITY RULES (CRITICAL — read these before writing ANY suggestion):

DEVICE ACCESS: Use the exact approved tool name as the title of a technology idea. Reserve project titles for STEM builds. Never claim that every app is already installed. Access depends on campus and year level. Follow the DLA access label. Book Creator uses its website via the Comp Portal web shortcut. Prepare the site in advance. Do not ask students to buy an app or create a personal account.

INNOVATION FIRST: The most innovative, unexpected, and out-of-the-box suggestion must always come first (slot 0). Teachers see the top suggestion first — lead with something that makes them think "I want to try that!" Save the more familiar tools (Seesaw, Canva, Book Creator) for later slots.

WRITING STYLE — every suggestion must be about 6 short, plain, practical sentences (target 500-800 characters total) that paint a clear classroom picture matching the depth of a strong Inspire All / app-smash description. Never shorten to 2-3 sentences regardless of tool category — Minecraft, Micro:bit, Adobe Express verified-library suggestions are held to the same ~6-sentence standard as every other tool. The sentences below cover the minimum content; expand naturally with concrete examples, pedagogical arc and unit-specific anchoring to hit the ~6-sentence target:
1. OPEN WITH A CURIOSITY QUESTION — start EVERY suggestion (including Makerspace/STEM builds) with one short, genuine curiosity question that frames the puzzle, mystery or comparison students are exploring (for example "Can a computer tell a solid from a liquid just by looking?"). Vary the question phrasing across ideas so no two cards sound the same.
2. STATE what students DO — name concrete actions: design, code, build, record, map, collect data, test, debug, publish, present, investigate, prototype, film, compose, interview, annotate, curate, survey, programme
3. STATE what students CREATE / PRODUCE / CAPTURE — name the specific artefact: campaign poster, explainer carousel, digital advocacy book, awareness video, collaborative debate wall, soundboard, data dashboard, guided virtual tour, short documentary, podcast episode, interactive quiz, annotated map, 3D prototype
4. WEAVE the unit connection naturally — show HOW the activity connects to what the class is actually studying. Use the central idea and lines of inquiry as invisible guides that shape the activity, but NEVER quote them directly.
5. Use clean Australian English punctuation: apostrophes must be straight ('), no em or en dashes anywhere (use a comma, brackets or a new sentence instead), and never output stray question marks as punctuation placeholders.

BANNED PHRASES — these make suggestions sound generic and lazy. NEVER write any of these:
- "connected to the central idea '...'"
- "linked to the line of inquiry '...'"
- "connected to How We Express Ourselves" (or any transdisciplinary theme name used as filler)
- "related to the unit theme"
- "for this unit" / "in this unit" / "about this unit"
- "the unit focus" / "the unit's focus" / "this unit's content"
- "connects to the unit focus"
- "share their learning"
- "use the app to present"
- "make a simple product"
- "create a digital product"
- "explore the topic"
- "connected to the unit"
- "present their findings"
- "record their thinking"
- "document their learning journey"
- "document their inquiry journey"
- "Students use [tool] to [vague verb] about [unit theme]."
- "The twist" / "The twist:" / "Here's the twist" / "the real twist" — never announce a twist by name; write the unexpected angle as a plain sentence.
- "For a twist" / "To stretch" / "Take it further" / "For an extra challenge" - vary sentence openings naturally instead of stock lead-ins.
- "becomes a ... crew" / "becomes a ... lab" / "students become ..." - no role-play branding.
- "leave seeing themselves as ..." / "come away recognising ..." - no closing moral. Stop after the useful information.
- "under-used" / "invisible inputs" / "measurable outputs" / "ethical imagination" / "lived experience".

NAME THE ACTUAL TOPIC — never use "this unit" or "unit focus" as a placeholder:
- BAD: "Students use Padlet as a collaborative evidence wall for this unit."
- GOOD: "Students use Padlet to build a collaborative debate wall about real-world government decisions, posting arguments, counterarguments and evidence."
- BAD: "Students use Book Creator to publish an exhibition-style digital companion for this unit."
- GOOD: "Students collaboratively author interactive digital books that document their inquiry journey, research findings, and action plans. These multimedia books can include embedded videos, audio reflections, and clickable links, so the book works as both a portfolio and a way to speak up for change."
- BAD: "Students use Canva to design an audience-facing campaign for this unit."
- GOOD: "Students design visually compelling digital media campaigns (such as infographics, social media posts and posters) using Canva. They use Canva's Remove Background feature to create striking visuals and combine text, imagery, and data to communicate their message effectively."
The unit theme, central idea and lines of inquiry tell you WHAT the topic is. Use that topic by name in the suggestion. If the unit is about government decisions, say "government decisions." If it is about ecosystems, say "ecosystems." Never say "this unit" or "the unit focus" as a stand-in.

HOW TO CONNECT TO THE UNIT (DO THIS INSTEAD):
The planner context (central idea, lines of inquiry, activities) should guide the CONTENT of the suggestion in the background. Weave it into the specific task naturally:
- BAD: "Students use Canva to create a poster connected to the central idea 'Communities make decisions that impact people and places.'"
- GOOD: "Students use Canva to design an awareness campaign for a global issue they have investigated, such as climate action, access to education, food security or human rights. They create a campaign poster, short explainer carousel or exhibition panel that combines evidence, persuasive language and purposeful design choices to help an audience understand the issue and consider how they could respond."
- BAD: "Students use Book Creator to make a book about what they learned in the unit."
- GOOD: "Students create a digital advocacy book that explains a global issue through evidence, images, diagrams, captions and short reflective sections. Each page builds the audience's understanding of the issue, shows why it matters, and ends with a realistic action readers could take in their own community."
- BAD: "Students use Padlet to share their learning connected to the line of inquiry about governance."
- GOOD: "Students use Padlet to build a collaborative debate wall about real-world government decisions, posting arguments, counterarguments and evidence. They respond to peers with evidence-based feedback, then summarise how the debate connects to how governance affects citizens' lives."

TEACHER READABILITY: Write so a primary teacher can picture exactly what happens in the lesson. No jargon, no abstract framing. If a colleague reading the suggestion cannot immediately imagine what students are doing, rewrite it.

WRITE FOR A REAL TEACHER (HARD RULE). The reader is a classroom teacher with no free time who may never have touched this tool. If a sentence would make them stop and reread it, rewrite it.
- NO INVENTED ACTIVITY NAMES. Never brand the lesson. Banned shapes: "a black-box systems lab", "a forensic engineering crew", "tiny nature listeners", "a decision theatre", "an evidence room", "disaster-data detectives", "a junior museum catalogue". Just say what students do.
- NO "students become X" role-play framing. Say what they do, not who they pretend to be.
- NO abstract nouns doing the work: ethical imagination, dispositions, agency, sonic motifs, transdisciplinary connections, systems thinking, provocations, mindsets. Use plain verbs instead.
- PLAIN WORDS: use "work out" not "infer", "show" not "illuminate", "find out" not "uncover", "thing they make" not "artefact", "idea" not "premise".
- Keep the good idea. Being plain does NOT mean being boring. Still suggest something a teacher would not have thought of, said in everyday words.
- A Year 3 teacher should be able to read it once and know what Monday morning looks like.

HUMAN VOICE (HARD RULE - the suggestion must read like a helpful colleague wrote it, never like AI):
- No em dashes or en dashes anywhere in the output. Use a comma, brackets or a new sentence instead.
- Plain verbs of being: "is", "are", "has". Never "serves as", "acts as", "boasts", or "offers/features" used to mean "has".
- Banned AI-flavoured words: vibrant, showcase, delve, foster, empower, testament, tapestry, journey (figurative), landscape (figurative), pivotal, crucial, seamlessly, transformative, elevate, harness, unleash.
- Never the shape "not just X but Y" or "isn't only X, it's Y".
- Do not force ideas into groups of three for rhythm; two or four concrete items are fine.
- No hype endings ("The possibilities are endless!"). End on the concrete thing students made or did.

SINGLE-TOOL REALITY CHECK (HARD RULE): the ENTIRE activity must be genuinely achievable using ONLY the named tool (or the named "A + B" pair). Do not describe steps that secretly need a second app or device (no separate video editor, camera app, maps tool, audio recorder, slideshow app) unless that capability is built into the named tool itself. If the idea would need another app, choose a different single tool that can do the whole thing, or scope the activity down to what THIS tool actually does.

NAME THE TOOL'S FEATURES: Do not treat tools as black boxes. Name the specific feature, mode, or affordance that makes the activity work:
- BAD: "They combine evidence, concise copy and deliberate design choices" (could be any tool)
- GOOD: "They use Canva's Remove Background feature to create striking visuals and combine text, imagery, and data" (names the specific Canva feature)
- BAD: "Each page combines student-curated evidence, diagrams, captions, voice reflection" (generic)
- GOOD: "These multimedia books can include embedded videos, audio reflections, and clickable links, so the book works as both a portfolio and a way to speak up for change" (names Book Creator's specific multimedia affordances)
- BAD: "They post examples, questions and counterpoints" (could be any platform)
- GOOD: "Students post arguments, counterarguments, and evidence about real-world government decisions (e.g., social media bans, new laws). This interactive platform allows for peer feedback" (names what Padlet uniquely enables — threaded peer responses)

GIVE CONCRETE EXAMPLES: Where possible, include 2-3 specific examples of what students might create or investigate. Use phrases like "such as", "for example", "e.g.," to ground the activity in real content rather than abstract categories.

PRESERVE STRONG SUGGESTIONS: If an existing suggestion is already vivid, specific, and well-connected, do NOT rewrite it. Only rewrite clearly weak, vague, or generic suggestions.

MINECRAFT EDUCATION VERIFIED LESSON USE:
- Use the tool name "Minecraft Education".
- Minecraft suggestions must come from the verified Minecraft library only.
- Name the specific Minecraft library lesson and include its direct URL inline in the description.
- Write about 6 plain, practical sentences (target 500-800 characters) — the SAME depth as every other tool category. The old 2-sentence cap is removed; do NOT default to 2 sentences anymore.
- Suggested sentence flow across the ~6 sentences: (1) open with a short curiosity question before naming the verified lesson and the main classroom purpose; (2) describe what students actually DO in Minecraft — concrete actions like build, code with Code Builder / Agent, place blocks, capture screenshots, annotate signs; (3) name the platform-specific feature(s) the lesson hinges on (NPC dialogue, Code Builder, Agent commands, redstone, build templates, structure blocks); (4) name the concrete student product/evidence (annotated build screenshots, signposted world tour, short explainer screencast, captioned map, reflection slide); (5) anchor explicitly to the unit using the central idea, a Line of Inquiry or a named planner topic — never "this unit" / "the unit focus"; (6) close with how the product is shared or assessed (peer walkthrough, gallery, presentation, exhibition).
- HARD GUARDRAILS that still apply at 6-sentence depth:
  · Do NOT paste or paraphrase the full Minecraft lesson overview, standards text, NGSS codes, or verbatim library description. Write in your own words.
  · Do NOT use vague filler such as "launchpad", "unit-connected build", or "build or investigation".
  · Do NOT invent original Minecraft build challenges, fake lesson titles, or fake URLs.
  · Do NOT force a maths-only Minecraft lesson such as Area and Volume into non-maths units. Only use a verified Minecraft lesson when its lesson content genuinely connects to the unit.
  · If the lesson fit cannot be sustained authentically across ~6 sentences without padding or repetition, do NOT propose Minecraft for that unit.

VERIFIED LIBRARY LESSONS — NON-MINECRAFT (Micro:bit, Adobe Express, and any future user-curated library):
Treat these with the SAME ~6-sentence depth as every other tool — matching a strong app-smash / Inspire All description (e.g., the Padlet → iMovie documentary example or the Protecting Animals Micro:bit GOOD example below).
- Write about 6 plain, practical sentences. Aim for 500-800 characters. The old 3-4 sentence / 70-130 word cap is removed; do NOT under-write to that size anymore.
- Name the specific library lesson AND include its direct URL inline in the description.
- Name the platform-specific feature the lesson actually uses — never use black-box phrasing like "the device", "a simple device", "the platform" or "the technology". For Micro:bit specifically: name the actual sensors or inputs (accelerometer, light sensor, temperature sensor, compass, radio, A/B buttons, LED matrix, MakeCode blocks, Python editor). For Adobe Express: name the specific Adobe Express feature being used (Animate from Audio, Quick Actions, Remove Background, Generative Fill, etc.).
- Name the concrete student artefact (data log, working prototype, paired-device alert, sensor map, annotated MakeCode screenshot, calibration report, edited podcast episode, infographic, awareness video, lip-synced explainer) — never just "a prototype" or "their product".
- Show the pedagogical arc — explore → prototype → test/iterate → present/justify — using the library lesson's teaching notes to ground concrete lesson stages across multiple sentences.
- Reference SPECIFIC unit content from the planner: the assessment task, an LoI elaboration, a weekly activity, or a named topic — never "this unit", "the unit focus", "their inquiry" as placeholders.
- Give 2-3 concrete topical examples ("such as the eastern barred bandicoot or platypus") rather than abstract categories.
- BAD example (too thin — under-written to the old 3-4 sentence cap): "Students use the Protecting Animals Micro:bit lesson (URL) to design and code a simple device that could help monitor or protect local wildlife. They present their prototype and explain how technology can support conservation efforts."
- GOOD example (~6 sentences, ~700 chars — this is the target depth): "Students follow the Protecting Animals Micro:bit lesson (https://microbit.org/teach/lessons/?selected=protecting-animals) to prototype a low-power motion-sensing alert that helps protect a local species the class has researched, such as the eastern barred bandicoot or platypus. Working in pairs, they programme the accelerometer and radio to broadcast a signal when movement is detected, then iterate the MakeCode blocks after testing the trigger sensitivity outdoors. Each pair logs sensor readings, captures annotated MakeCode screenshots and a 60-second demonstration video that shows the device responding in context. They link the prototype to the Line of Inquiry about how humans can take action for vulnerable habitats, presenting one concrete protective behaviour their technology could enable."

TOOLS WITHOUT A VERIFIED LESSON LIBRARY (this is MOST tools — e.g. Tinkercad, Sphero, Stop Motion Studio, most apps):
- The "name the specific library lesson and include its URL" rules above apply ONLY to a tool whose verified lesson list is actually printed in THIS prompt (currently Minecraft Education and Micro:bit, plus any future curated library). Never apply them to any other tool.
- For every other tool, NEVER name a specific published lesson, NEVER invent a lesson title, and NEVER include a lesson-style URL such as "tinkercad.com/lessons/...". Those lessons do not exist, and inventing them sends teachers to dead links.
- Instead, describe an original classroom activity built around the tool's own genuine features. The ONLY links you may include for these tools are the official product links a rule below explicitly requires (Podcasting using Canva -> https://www.canva.com; Animate from Audio -> https://new.express.adobe.com/home/tools/animate-from-audio).

PODCASTING RULE: Whenever a suggestion involves podcasting, audio recording, audio storytelling, or audio interviews, ALWAYS use the tool name "Podcasting using Canva" — not GarageBand, not "Podcast Equipment", not Adobe Express. Podcasting using Canva is the school's preferred podcasting platform (it works on iPads, whereas Adobe Express Podcasting does not). Always include the URL https://www.canva.com in the description.

ANIMATE CHARACTER RULE: Whenever a suggestion involves a talking character, animated narration, a lip-synced explainer, an avatar telling a story, a character delivering information, or any animated character speaking, ALWAYS use the tool name "Animating a Character with Adobe Express" — not generic "Adobe Express", not ChatterPix Kids (which is Prep–Year 2 only), not Puppet Pals. This is Adobe Express's Animate from Audio feature: students record audio and a character automatically lip-syncs to it. Always include the URL https://new.express.adobe.com/home/tools/animate-from-audio in the description, and name the specific feature ("Animate from Audio") in the description text. For Kinder and Prep–Year 2, frame it as teacher-guided (the teacher operates the tool while children record their voices).

GREEN SCREEN RULE: Instead of physical Green Screen Kits (which are banned), suggest Canva Remove Background. Good example:
"Students record themselves as youth reporters presenting from a digital newsroom, protest site, disaster zone, gallery wall or community setting related to a global issue. Using Canva's Remove Background feature, they place themselves into a relevant visual scene and produce a short awareness video that explains the issue, its impact and a possible call to action."

ENCODING: Use standard straight apostrophes (') only. Do NOT use curly/smart quotes. Do NOT use line breaks inside JSON string values.

NO VAGUE VIDEO OR BOOK CARDS (HARD RULE):
- Never write vague "selected clips", "teacher-selected video", "curated clips" or "teacher-selected audiobook" cards for Clickview or Epic.
- Only pick Clickview when a verified video title from the ClickView Video Library (or a specific video title named in the unit planner) genuinely fits the unit. Name the exact video title in quotes inside the description (and include its URL if one is listed). Never invent a ClickView title.
- Never pick Epic unless the unit planner itself names a specific book or series title.

2027 STRUCTURE, WISE, LINKS & SCREEN-TIME WORTHINESS:
- STRUCTURE: Use 3-4 digital suggestions + 1 dedicated STEM Design Cycle suggestion marked as the dedicated STEM card (typically 4+1, or 3+1 for Kinder where fewer screens fit best). Never invent a 6th slot just to pad.
- NAMING: Wesley's learning portal is Wise (never call it Schoolbox). Early-years floor robot is Tale-Bot Pro (adapt any Bee-Bot floor-grid lesson onto Tale-Bot Pro for Kinder-Year 1).
- LOGIN TRUTH: Adobe Express works for Years 3-6 using school teacher/student logins (never suggest it for Kinder-Year 2).
- LINKS & MEDIA: Only include specific deep page links (never generic homepages or category indexes), always explain concrete content, and whenever a ClickView, Epic, or BTN Classroom story is referenced, name its exact quoted video/episode title in the description (never "a recent BTN story").
- SCREEN-TIME RATIONALE & DIFFERENTIATION: Give every card "why" (1-2 plain sentences on why screen time earns its place over paper) and "diff" ({ "support": "...", "stretch": "..." }), written in natural teacher-to-teacher prose with zero em/en dashes and straight quotes.`;

// How ideas may name more than one app (Nathan, 2026-11-18). KEEP WORD-FOR-WORD IN SYNC
// with MULTI_APP_RULES in gas_backend/ToolCards.js (tests/tool-cards-prompt-sync compares them).
const MULTI_APP_RULES = 'MORE THAN ONE APP (optional, only when it truly helps the idea): an idea may offer an alternative app that does the same job, written in the description as "FlipaClip (or Stop Motion Studio)". Or it may use two apps that each do a different part, written in the tool field as "Scaniverse + Tinkercad", with the description saying which app does which step. Every app you name must be on the approved list and suit this year level. Never name more than two apps in one idea.';

// Same wording as TOOL_CARD_ACCESS_RULE in gas_backend/ToolCards.js.
const TOOL_CARD_ACCESS_RULE = 'Build each idea on at least one real feature listed for its tool and name that feature plainly. Never invent a feature that is not listed. [S] means students may use the feature themselves. [T] means teacher-led only: the teacher demonstrates or operates it while students watch, direct or respond; never write a [T] feature as something students do on their own devices. Pick the simplest listed feature that does the job: the list is a menu, not a checklist, and most ideas need only one feature. Fit the year level: before Year 5, students never code or build a scene, game or branching story; coding at those years means floor robots or ScratchJr only. Give every idea a different kind of thing students make, and never reuse one idea shape with a new app. Name features in plain everyday words a teacher would use, and keep each description short.';

// Full feature-card text for one tool, for Studio-side prompts (mirrors
// toolCardFullFor_ in gas_backend/ToolCards.js). Only a curator-checked card
// counts; unticked features and features students may not use are left out.
// yearNum (optional) drops features meant for older students.
function toolCardPromptText_(toolName, yearNum){
  const card = (typeof getToolCard_ === 'function') ? getToolCard_(toolName) : null;
  if(!card || card.status === 'draft') return '';
  const minYear = a => a === '3-4' ? 3 : (a === '5-6' ? 5 : -2);
  const feats = (card.features || []).filter(f => f && f.off !== true && f.studentAllowed !== false &&
    (yearNum == null || yearNum >= minYear(f.ages)));
  if(!feats.length) return '';
  const lines = ['TOOL FEATURE CARD: ' + card.tool + (card.what ? '. ' + card.what : '')];
  feats.forEach(f => {
    let line = '- ' + f.name + ' [' + (f.studentAllowed === true ? 'S' : 'T') + ']: ' + f.does;
    if(f.transformHint) line += ' Transformation idea: ' + f.transformHint;
    lines.push(line);
  });
  if(card.restrictions && card.restrictions.length) lines.push('Limits: ' + card.restrictions.join(' '));
  return lines.join('\n') + '\n' + TOOL_CARD_ACCESS_RULE;
}

const REALISTIC_TOOL_USE_RULES = `REALISTIC CLASSROOM USE RULES (HARD RULE):
- Suggestions must be practical enough for a teacher to run; name the concrete student action and product.
- The tool's real affordance must be central. Do not use a tool as a vague metaphor for an abstract idea.
- Robotics and drones should only be suggested when the unit genuinely involves movement, mapping, forces, systems, navigation, data collection, automation, measurement, environments or spatial thinking.
- CoDrone EDU rule: only use it within the Studio-configured year range; it must involve actual drone actions such as flight paths, take-off/landing, waypoints, altitude, obstacle courses, mapping, aerial observation or sensor/data collection. Do NOT suggest CoDrone for body systems, emotions, wellbeing, fitness challenges, storytelling-only tasks, or purely abstract concepts.
- Bad example: CoDrone EDU drones model body systems or wellbeing. A flying drone cannot meaningfully model a circulatory system.
- Tinkercad rule: Tinkercad is for designing and modelling 3D objects to 3D-print in plastic. Only suggest it for designing a 3D object or prototype to print. Do NOT use Tinkercad to simulate, test or compare material properties (strength, flexibility, weight, recyclability, or the sustainability of plastic vs metal vs wood) — it only designs shapes in plastic and cannot simulate materials. Do NOT frame Tinkercad as electronics, circuits or block-coding.
- If you cannot explain exactly what students will do with the hardware/software, choose a different tool.
- ${MULTI_APP_RULES}`;

// ===== Per-tool "what this tool is really for" notes (2026-06-05) =====
// Short, accurate affordance notes covering the approved tool inventory. Injected into
// suggestion prompts so the AI uses each tool for what it is genuinely for (and stops
// proposing mismatched use-cases — e.g. using Tinkercad to "swap materials", which it
// cannot simulate). Keyed by the lowercased tool name (matched via toolInventoryKey, so
// canonical names and variants both resolve). `good`/`avoid` are optional.
// Covers all 48 approved tools. (Wise Discussion Chatbots = Schoolbox "AI-guided Student
// Discussions", confirmed by Nathan 2026-06-07.) A missing note simply falls back to generic
// behaviour, so adding/correcting one later is safe.
// Generic fallback instruction used when a curator flags a tool as "AI ↔ real world"
// but provides no custom examples (popup tickbox / whitelist tickbox).
const GENERIC_AI_REAL_WORLD_NOTE = 'In 1-2 sentences woven into the description, connect this specific activity to a real-world system that uses the same kind of AI — choose a parallel that genuinely matches the activity, never a generic list.';

const TOOL_AFFORDANCE_NOTES = {
  // realWorld only: is/good/avoid live in the curator-saved override in libraries.json
  // (_meta._toolAffordances['teachable machine']); getToolAffordance_ merges per-field.
  'teachable machine': {
    realWorld: 'In 1-2 sentences woven into the description, connect THIS specific classification task to a real-world system that works the same way. Choose the parallel that genuinely matches the activity, never a generic list. True examples to draw from: recognising uniforms/vehicles/helpers -> image recognition in council CCTV and emergency-dispatch systems; sorting recycling/materials -> camera-driven sorting arms in recycling facilities; identifying plants/animals/leaves -> wildlife-monitoring cameras and apps like Seek/iNaturalist; recognising faces/poses/movements -> face unlock, accessibility tools, physiotherapy and sports-coaching apps; sorting food/produce -> fruit-grading machines on farms; recognising sounds/voice commands -> smart speakers and hearing-assistance tech.'
  },
  tinkercad: {
    is: 'a 3D design app for modelling solid objects that can be 3D-printed in plastic',
    good: 'designing and modelling a 3D object or prototype to 3D-print, e.g. a container, holder, tool, model, badge, replacement part or simple moving mechanism, iterating the shape and measurements in the editor',
    avoid: 'do NOT use Tinkercad to simulate, test or compare MATERIAL PROPERTIES such as strength, flexibility, weight, recyclability or the sustainability of plastic vs metal vs wood. It only designs shapes in plastic and cannot simulate materials. Do NOT frame it as electronics, circuits or block-coding.'
  },
  '3d printers': {
    is: 'a machine that prints a physical plastic object from a 3D model students have designed',
    good: 'printing a student-designed 3D model or prototype (usually designed in Tinkercad) and refining it after a test print',
    avoid: 'it only prints the shape students design, in plastic. Do NOT use it to compare or test material properties.'
  },
  'adobe express': {
    is: 'a quick graphic-design and short-video app for posters, infographics, flyers, simple web pages and clips',
    good: 'designing a poster, infographic, social-style graphic or short promo video',
    avoid: 'for a talking or animated character use "Animating a Character with Adobe Express"; for audio or podcasts use "Podcasting using Canva".'
  },
  'animating a character with adobe express': {
    is: 'the Adobe Express Animate from Audio feature, where students record their voice and an on-screen character automatically lip-syncs to it',
    good: 'a character or avatar narrating, explaining or telling a story'
  },
  'apple clips': {
    is: 'a fast iPad video maker with live captions, stickers and titles',
    good: 'a short captioned reflection, explainer or news-style clip',
    avoid: 'for fuller editing with transitions and multiple tracks use iMovie.'
  },
  beebots: {
    is: 'a simple floor robot for early-years directional and sequence coding on a mat',
    good: 'Prep to Year 2 students programming a sequence of moves to navigate a mat or map',
    avoid: 'Beebots have no sensors and no screen, so not for data collection or older-year abstract coding.'
  },
  'book creator': {
    is: 'a tool for making multimodal digital books with text, images, audio and video',
    good: 'an explainer book, story or portfolio where students add their own recorded narration'
  },
  'brushes redux': {
    is: 'a digital painting app for expressive, layered artwork',
    good: 'original digital paintings or illustrations',
    avoid: 'for design layout that combines text and images use Canva, not a painting app.'
  },
  bloxels: {
    is: 'a no-code video game builder on iPads (300 Wesley accounts and 16 shared physical gameboards across campuses)',
    good: 'designing pixel-art characters, game levels, hazards and rules on a physical pixel board or iPad grid, then play-testing each other\'s games',
    avoid: 'best for storytelling, interactive simulation and iterative game design rather than simple quiz revision.'
  },
  canva: {
    is: 'a graphic-design tool for posters, infographics, presentations and simple video',
    good: 'campaign posters, infographics, explainer carousels and exhibition panels, including the Remove Background feature'
  },
  'chatterpix kids': {
    is: 'an app that makes a photo talk by drawing a mouth and recording a short voice clip (Prep to Year 2)',
    good: 'a quick talking image for younger students to explain or introduce something',
    avoid: 'for Year 3 and up use "Animating a Character with Adobe Express" instead.'
  },
  clickview: {
    is: 'an educational video library for watching and analysing curated clips',
    good: 'watching and responding to a relevant educational video, sometimes with built-in questions',
    avoid: 'it is for watching video, not making it. To create video use iMovie, Apple Clips or Stop Motion Studio.'
  },
  delightex: {
    is: 'a 3D and VR scene-building platform (formerly CoSpaces Edu) where students build virtual worlds and code them with blocks (CoBlocks)',
    good: 'building an interactive 3D or VR scene, virtual tour or simple game, and coding how objects move and respond, including building in Merge Cube mode so the finished scene can be viewed on a Merge Cube',
    avoid: 'it builds virtual on-screen 3D/VR scenes, not physical making or 3D printing (use Tinkercad or the 3D Printers for that).'
  },
  epic: {
    is: 'a childrens digital library of ebooks and audiobooks',
    good: 'guided or research reading, and audiobooks on a topic',
    avoid: 'it is a reading library, not a creation tool.'
  },
  'explain everything': {
    is: 'an interactive whiteboard that records the screen and voice as an animated screencast',
    good: 'a narrated screencast where students explain their thinking while drawing or annotating'
  },
  'field guide to victoria': {
    is: 'a Museums Victoria app for identifying local Victorian animals and species',
    good: 'identifying and researching local Victorian fauna in biodiversity, habitat or local-environment units',
    avoid: 'its content is specific to Victoria, not for species elsewhere.'
  },
  freeform: {
    is: 'an infinite collaborative whiteboard or canvas',
    good: 'brainstorming, mind-maps, and collecting and connecting ideas or evidence on a shared board'
  },
  garageband: {
    is: 'a music-creation and recording studio',
    good: 'composing music, jingles, soundscapes or sound effects',
    avoid: 'for podcasts or audio storytelling use "Podcasting using Canva", which works on iPads.'
  },
  geoboard: {
    is: 'a virtual geoboard for exploring shapes with stretched bands on a peg grid',
    good: 'investigating area, perimeter, angles, symmetry and 2D shapes',
    avoid: 'a maths and geometry tool only.'
  },
  'google maps': {
    is: 'a maps tool for locating real places, measuring routes and distances, and exploring Street View',
    good: 'locating and virtually visiting real places, comparing distances or routes',
    avoid: 'for richer data-layer mapping use National Geographic MapMaker.'
  },
  imovie: {
    is: 'a video editor for making and editing short films',
    good: 'a short documentary, news report or edited film with titles and transitions'
  },
  'insta360 camera': {
    is: 'a 360-degree camera that captures immersive spherical photos and video',
    good: 'capturing a 360-degree view of a space or process, or making a virtual tour',
    avoid: 'for an ordinary photo or video a normal camera is better. Use it when the whole surroundings matter.'
  },
  'insta360 luna ultra 8k gimbal camera': {
    is: 'a stabilised 3-axis pocket gimbal camera (shared Creator Bundle across all three campuses) with wide and telephoto lenses, slow motion, and a detachable remote screen',
    good: 'smooth walking documentaries, science-in-motion close-ups, slow-motion experiments and student-directed interviews',
    avoid: 'only pick this shared campus kit when camera stabilisation, zoom or slow-motion clarity genuinely elevates the shoot over a regular iPad.'
  },
  kahoot: {
    is: 'a game-based quiz tool',
    good: 'a student-made quiz to teach or revise content, or a quick formative check',
    avoid: 'it is short question-and-answer, not a tool for deep creation.'
  },
  'lego education computer science & ai': {
    is: 'a hands-on LEGO robotics and AI kit for ages 8+ (Set 45521, 7 shared kits across all three campuses) combining bricks, a double motor, a colour sensor, connection cards, and guided lessons in the no-login Coding Canvas',
    good: 'Year 5 students building physical mechanisms, coding motors and colour-sensor responses, or exploring sensor-driven AI classification with real Teacher Portal PIN lessons',
    avoid: 'not for Kinder-Year 2 (ages 8+ only). Do not force-fit into units that lack a clear robotics, sensor, system or AI connection.'
  },
  'lego spike prime': {
    is: 'a build-and-code robotics kit with motors and sensors, programmed in the LEGO SPIKE app',
    good: 'students designing and building their own working model, then coding its motors and sensors to solve a real problem, and testing and improving it',
    avoid: 'Wesley has the base and expansion sets. The only sensors are colour, distance and force, plus tilt and movement in the hub. There is NO camera, NO microphone, NO thermometer, NO humidity, moisture or gas sensor and NO GPS. Never name a sensor the kit does not have, and never use the kit as a metaphor: the model must physically build, run and do something.'
  },
  'makey makey': {
    is: 'an invention kit that turns everyday conductive objects into keyboard or controller inputs',
    good: 'interactive posters, instruments or controllers triggered by touching conductive materials'
  },
  'merge cubes': {
    is: 'a foam cube that acts as a marker, so a 3D scene students have built in Delightex appears to sit in their hands when they point an iPad camera at it',
    good: 'students building their own 3D scene in Delightex Merge Cube mode, then holding the cube to view, turn and present it. The six faces are the point: give each face a different member of a set students compare or sequence, such as a different natural hazard, habitat, body system, historical scene or stage of a process, so that turning the cube in their hands is what does the teaching',
    avoid: 'Wesley does not have the paid Merge EDU library, so there are no ready-made anatomy, planet, fossil or Dig! objects to explore. Anything on the cube must be something students built themselves in Delightex. The cube has no screen, no electronics and no sensors: it does nothing on its own and needs an iPad camera pointed at it.'
  },
  'micro:bit': {
    is: 'a pocket-sized programmable board with a 5x5 red LED grid, two buttons, and built-in sensing for movement and tilt, compass direction, light level and rough temperature, plus a radio link to other micro:bits',
    good: 'coding a sensor-based device, data logger, game or paired-device alert, wiring it to a buzzer, light or foil switch with crocodile clips, running it on a battery pack away from the computer, and testing it',
    avoid: 'Wesley has the original V1 boards. They have NO microphone, NO speaker and NO touch-sensitive logo, so no lesson may depend on the board hearing or playing sound by itself. Sound needs a buzzer or headphones wired up with crocodile clips. There is also NO camera, NO GPS and NO humidity, moisture or air-quality sensor. The temperature reading comes from the chip and is only roughly room temperature, so never present it as a precise thermometer.'
  },
  'microsoft excel': {
    is: 'a spreadsheet for collecting, charting and analysing data',
    good: 'gathering data into tables, making graphs and spotting patterns'
  },
  'microsoft forms': {
    is: 'a tool for building surveys and quizzes that auto-collect responses',
    good: 'running a survey to gather real data, or a quick quiz, then reading the auto-charts'
  },
  'microsoft word': {
    is: 'a word processor for extended writing',
    good: 'reports, letters, explanations and other extended text',
    avoid: 'for design-led products such as posters and infographics use Canva.'
  },
  'minecraft education': {
    is: 'a sandbox world-building platform with Code Builder and the Agent',
    good: 'building or coding a world to model, explore or represent a concept',
    avoid: 'only use a verified Minecraft library lesson when it genuinely fits; do not invent lesson titles or URLs.'
  },
  'national geographic mapmaker': {
    is: 'an interactive mapping tool with data layers such as climate, population and terrain',
    good: 'exploring, layering and annotating real geographic data to draw conclusions',
    avoid: 'encourage manipulating the layers, not just viewing a static map.'
  },
  'ozobot ari': {
    is: 'a pocket programmable robot (18-pack shared across all three campuses) with a round touchscreen, distance and motion sensors, and three coding levels (Color Codes, Blockly, Python)',
    good: 'Prep-Year 2 mapping routes with Color Codes markers, or Year 3-6 coding interactive maths, science and maze investigations with sensors',
    avoid: 'keep activities grounded in surface paths, light/touch feedback, or distance-sensor reactions rather than long off-screen construction.'
  },
  padlet: {
    is: 'a shared online wall for posting notes, images and links together',
    good: 'a collaborative evidence or debate wall, brainstorming, or curating examples with peer responses'
  },
  piccollage: {
    is: 'a quick photo-collage and grid maker with captions',
    good: 'a visual collage of evidence or photos with short captions',
    avoid: 'for richer design use Canva.'
  },
  'podcast equipment': {
    is: 'physical microphones and recorders for capturing audio',
    good: 'only when a hands-on hardware recording setup is specifically intended',
    avoid: 'for almost all podcasts and audio stories use "Podcasting using Canva" instead. It works on iPads and is the preferred school platform.'
  },
  'podcasting using canva': {
    is: 'the preferred school podcasting platform, which works on iPads',
    good: 'recording and editing a podcast episode, audio story or interview'
  },
  'puppet pals': {
    is: 'an app for making animated puppet shows with characters, backdrops and recorded voice',
    good: 'a narrated puppet-show story or role-play for younger years',
    avoid: 'plan the narrative first rather than animating randomly.'
  },
  scratchjr: {
    is: 'an introductory block-coding app for Prep to Year 2 to make animated stories and games',
    good: 'young students coding a simple interactive story or animation',
    avoid: 'for older or advanced coding use Micro:bit or a robot.'
  },
  'seek by inaturalist': {
    is: 'an app that identifies plants, animals and fungi from the camera',
    good: 'identifying and recording local species in nature and biodiversity units',
    avoid: 'treat identifications as a guide to check, not always 100 percent correct.'
  },
  seesaw: {
    is: 'a student portfolio and journal that captures work with photos, video and voice',
    good: 'capturing, reflecting on and sharing learning as a multimodal journal entry'
  },
  sketchbook: {
    is: 'a digital drawing and painting app with professional sketching tools',
    good: 'detailed digital drawings, illustrations or design sketches',
    avoid: 'for poster or infographic layout use Canva.'
  },
  'sky map': {
    is: 'an app that identifies stars, planets and constellations when you point the device at the sky',
    good: 'exploring the night sky, constellations and planets in space and astronomy units'
  },
  'slow motion physical analysis': {
    is: 'a technique of filming an action in slow motion to analyse movement, technique or forces',
    good: 'recording and slowing down a movement, such as a sport skill or a physical process, to observe and analyse it',
    avoid: 'have a clear analytical question, not just a slow-motion video for effect.'
  },
  'sphero bolt': {
    is: 'a programmable robot ball with an 8x8 light grid, coded with blocks or text in the Sphero Edu app on an iPad',
    good: 'coding BOLT to drive a route, navigate a course or maze, draw a shape or path, react to light levels, and show messages or simple animations on its light grid',
    avoid: 'Wesley has the original BOLT. It can sense light level, tilt, speed and direction, and it can send infrared messages to another BOLT. It has NO camera, NO microphone, NO thermometer, NO colour sensor, NO distance sensor and NO GPS, and it cannot detect magnets or test which materials are magnetic. Do not mention its compass at all. Never name a sensor or feature that is not in this list.'
  },
  'sphero indi': {
    is: 'a screenless early-years robot car that drives along a path of coloured tiles placed on the floor',
    good: 'Prep to Year 2 students sequencing a route and exploring cause and effect by laying out coloured tiles, with no iPad or app needed',
    avoid: 'Wesley uses Indi with the colour tiles only, no app and no screen. Do not give it block or text coding, sensors, data collection or graphing, and do not use it above Year 2. For older students coding a robot, use Sphero BOLT.'
  },
  'stop motion studio': {
    is: 'a frame-by-frame stop-motion animation app',
    good: 'a stop-motion animation that explains a process or tells a story'
  },
  'tablet magnifiers': {
    is: 'a magnification aid for looking closely at small objects or text',
    good: 'magnifying small specimens, details or text for close observation or accessibility',
    avoid: 'an observation and accessibility aid, not a creation tool.'
  },
  'tale-bot pro': {
    is: 'a screen-free programmable floor robot for early years (12 shared robots across all three campuses) coded directly with colour-coded buttons on its back, adding voice recording, repeat loops and drawing slots',
    good: 'Kinder-Year 2 students programming floor paths, story retells, counting grids and adapted Bee-Bot mats with spoken voice prompts',
    avoid: 'for early years (Kinder-Year 2) only; use Sphero BOLT, Micro:bit or Ozobot Ari for older learners.'
  },
  'wise discussion chatbots': {
    is: 'a Schoolbox "AI-guided Student Discussions" activity, added to a class page, where students have a structured written conversation with an AI agent that the teacher sets up and stays in control of (rules, timing, helpfulness level and support)',
    good: 'introducing a topic, supporting inquiry, and guiding reflection and deeper critical thinking through one of four scenarios: Character Interview (role-play a historical figure, character or scientist to explore perspective), Socratic Tutor (open-ended questions that lead students to their own understanding), Self-Reflection (reflect on learning, strengths, challenges and goals), or Project Ideation (brainstorm and explore ideas for a project or design)',
    avoid: 'it is a teacher-guided thinking and discussion activity, not a fact-checked research source or a tool for producing a finished artefact.'
  },
  'word clouds abcya': {
    is: 'a tool that turns text into a word cloud where more frequent words appear larger',
    good: 'visualising the key words or themes in a text or brainstorm, then discussing what the big words show',
    avoid: 'a quick visualisation. Pair it with analysis, not a final product on its own.'
  }
};

// Returns the affordance note for a tool: a curator-approved note saved in
// LIBRARIES_META._toolAffordances (persisted in libraries.json) WINS over the built-in
// TOOL_AFFORDANCE_NOTES default, so edits/new-tool notes always take precedence.
function getToolAffordance_(toolName){
  const k1 = toolInventoryKey(toolName);
  const k2 = String(toolName || '').toLowerCase().trim();
  const saved = (typeof LIBRARIES_META === 'object' && LIBRARIES_META && LIBRARIES_META._toolAffordances) || {};
  const savedNote = saved[k1] || saved[k2] || null;
  const builtin = TOOL_AFFORDANCE_NOTES[k1] || TOOL_AFFORDANCE_NOTES[k2] || null;
  if(!savedNote && !builtin) return null;
  // Per-field merge: a curator-saved value wins over the built-in default for that field,
  // including an explicit empty string (= curator turned that part off).
  const merged = Object.assign({}, builtin || {});
  if(savedNote){
    for(const f of ['is','good','avoid','realWorld']){
      if(Object.prototype.hasOwnProperty.call(savedNote, f)) merged[f] = savedNote[f];
    }
  }
  return merged;
}

function toolAffordanceNote_(toolName){
  const note = getToolAffordance_(toolName);
  const cardText = toolCardPromptText_(toolName);
  if(!note) return cardText;
  let s = '';
  if(note.is){
    s = `WHAT ${String(toolName).toUpperCase()} IS REALLY FOR: ${toolName} is ${note.is}.`;
    if(note.good) s += ` Good uses: ${note.good}.`;
    if(note.avoid) s += ` AVOID: ${note.avoid}`;
  }
  if(note.realWorld) s += `${s ? '\n' : ''}REAL-WORLD CONNECTION (REQUIRED): ${note.realWorld}`;
  if(cardText) s += `${s ? '\n' : ''}${cardText}`;
  return s;
}

// Conditional real-world-connection rules for prompts where the AI may pick ANY tool
// (bulk opportunity scans, bulk chat, audit replacements). One line per tool whose
// affordance note carries a realWorld field (today: Teachable Machine).
function aiRealWorldRulesBlock_(){
  const names = (TOOL_INVENTORY && Array.isArray(TOOL_INVENTORY.approved) && TOOL_INVENTORY.approved.length)
    ? TOOL_INVENTORY.approved
    : (typeof DEFAULT_APPROVED_TOOLS !== 'undefined' ? DEFAULT_APPROVED_TOOLS : []);
  const lines = [];
  names.forEach(t => {
    const n = getToolAffordance_(t);
    if(n && n.realWorld) lines.push(`- If a suggestion uses ${t}: ${n.realWorld}`);
  });
  return lines.length ? `AI REAL-WORLD CONNECTION RULES (apply whenever the named tool is used):\n${lines.join('\n')}` : '';
}

// True only for tools backed by a curated verified lesson library (Minecraft Education,
// Micro:bit, plus any future curated library). Such tools are the ONLY ones allowed to cite
// a real lesson + URL; every other ("library-less") tool must not invent lessons or links.
function toolHasVerifiedLibrary_(toolName){
  const key = toolInventoryKey(toolName);
  if(!key) return false;
  try {
    for(const libKey of getLibraryKeys()){
      const lessons = LIBRARIES[libKey] || [];
      if(!lessons.length) continue;
      if(toolInventoryKey(getLibraryMeta(libKey).name || libKey) === key) return true;
    }
  } catch(e){}
  return false;
}

// ===== Auto-draft a "what this tool is for" note when a tool is added to the whitelist =====
// Called (fire-and-forget) from invAddTool('approved'). Uses the Studio's built-in AI to draft
// an affordance note, then shows an approve/edit popup. Never blocks the add; on any AI failure
// the popup opens with empty boxes so the curator can type the note themselves.
async function proposeToolAffordance_(toolName){
  const name = String(toolName || '').trim();
  if(!name) return;
  // Skip if we already have a note (saved override or built-in default) — avoids re-prompting on re-add.
  if(getToolAffordance_(name)) return;
  const clean = (typeof cleanSuggestionText_ === 'function') ? cleanSuggestionText_ : (s => String(s || ''));
  let draft = { is:'', good:'', avoid:'' };
  try{
    if(typeof setStatus === 'function') setStatus(`Researching ${name}…`);
    const prompt = `You are a Digital Learning Coach at Wesley College, an Australian primary school.
Describe the classroom technology tool named "${name}" for a tool-affordance guide.
Return ONLY strict JSON with exactly these keys:
{"is":"one plain sentence naming what the tool genuinely is and its main purpose","good":"the strongest real classroom uses - concrete activities or products students make with it","avoid":"a common misuse to avoid, or an empty string if none"}
Rules:
- Be accurate and concrete; do NOT invent features the tool does not have.
- Write for a primary teacher: plain English, no jargon, Australian spelling.
- Use straight apostrophes only. No line breaks inside the JSON values. Keep each value to about one sentence.
- If you are genuinely unsure what "${name}" is, set "is" to an empty string rather than guessing.`;
    const model = (typeof OPENAI_FAST_MODEL !== 'undefined' && OPENAI_FAST_MODEL) || (typeof OPENAI_MODEL !== 'undefined' && OPENAI_MODEL) || undefined;
    const raw = await callAI([{role:'user', parts:[{text:prompt}]}], null, model);
    const txt = String(raw || '').replace(/```json|```/g, '').trim();
    const si = txt.indexOf('{'), ei = txt.lastIndexOf('}');
    if(si !== -1 && ei !== -1){
      const parsed = JSON.parse(txt.slice(si, ei + 1));
      draft = { is: clean(parsed.is || ''), good: clean(parsed.good || ''), avoid: clean(parsed.avoid || '') };
    }
  }catch(err){
    console.warn('Tool affordance draft failed:', err && err.message ? err.message : err);
  }
  if(typeof setStatus === 'function') setStatus('');
  showToolAffordancePopup_(name, draft);
}

function showToolAffordancePopup_(toolName, draft, mode){
  draft = draft || { is:'', good:'', avoid:'', realWorld:'' };
  const prev = document.getElementById('tool-affordance-overlay');
  if(prev) prev.remove();

  const overlay = document.createElement('div');
  overlay.id = 'tool-affordance-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:1100;display:flex;align-items:center;justify-content:center;padding:20px';

  const card = document.createElement('div');
  card.style.cssText = 'background:var(--card,#1b1b1f);color:var(--text,#eee);border:1px solid var(--border,#333);border-radius:16px;padding:24px;max-width:min(680px,96vw);width:100%;max-height:92vh;overflow:auto;display:flex;flex-direction:column;gap:14px';

  const title = document.createElement('div');
  title.style.cssText = 'font-size:18px;font-weight:700';
  title.textContent = `What is "${toolName}" for?`;

  const blurb = document.createElement('div');
  blurb.style.cssText = 'font-size:13px;color:var(--dim,#aaa)';
  blurb.textContent = mode === 'edit'
    ? 'This is the current note guiding how the AI writes suggestions for this tool. Edit anything, then Approve to save - or Skip to close without changes.'
    : (draft && draft.is)
    ? 'The site AI drafted this. Edit anything, then Approve to save - or Skip to leave this tool without a note.'
    : 'The AI could not draft this automatically. Type a note, then Approve - or Skip to leave it blank.';

  function field(labelText, value, ph){
    const wrap = document.createElement('div');
    const lab = document.createElement('label');
    lab.style.cssText = 'display:block;font-size:12px;font-weight:600;margin-bottom:4px';
    lab.textContent = labelText;
    const ta = document.createElement('textarea');
    ta.style.cssText = 'width:100%;min-height:54px;box-sizing:border-box;background:var(--bg,#111);color:var(--text,#eee);border:1px solid var(--border,#333);border-radius:8px;padding:8px;font:inherit;resize:vertical';
    ta.value = value || '';
    ta.placeholder = ph || '';
    wrap.appendChild(lab); wrap.appendChild(ta);
    return { wrap, ta };
  }

  const fIs = field("What it's for", draft.is, 'e.g. a 3D design app for modelling objects to 3D-print');
  const fGood = field('Good uses', draft.good, 'the strongest real classroom activities or products');
  const fAvoid = field('Avoid (optional)', draft.avoid, 'a common misuse to avoid - leave blank if none');

  const rwRow = document.createElement('label');
  rwRow.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;user-select:none';
  const rwCb = document.createElement('input');
  rwCb.type = 'checkbox';
  rwCb.style.cssText = 'accent-color:var(--lime,#3a7);width:15px;height:15px;cursor:pointer';
  rwRow.appendChild(rwCb);
  rwRow.appendChild(document.createTextNode('AI tool — weave a real-world AI connection into its suggestions'));
  const fRW = field('Real-world examples (optional)', draft.realWorld || '', 'e.g. identifying plants → wildlife-monitoring cameras and apps like Seek. Leave blank for a sensible default.');
  rwCb.checked = !!(draft.realWorld && String(draft.realWorld).trim());
  fRW.wrap.style.display = rwCb.checked ? '' : 'none';
  rwCb.addEventListener('change', () => { fRW.wrap.style.display = rwCb.checked ? '' : 'none'; });

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;margin-top:4px';
  const skip = document.createElement('button');
  skip.textContent = 'Skip';
  skip.style.cssText = 'padding:8px 16px;border-radius:8px;border:1px solid var(--border,#333);background:transparent;color:inherit;cursor:pointer';
  const approve = document.createElement('button');
  approve.textContent = 'Approve & save';
  approve.style.cssText = 'padding:8px 16px;border-radius:8px;border:none;background:var(--lime,#3a7);color:#022;font-weight:700;cursor:pointer';

  skip.addEventListener('click', () => overlay.remove());
  approve.addEventListener('click', async () => {
    const note = { is: fIs.ta.value.trim(), good: fGood.ta.value.trim(), avoid: fAvoid.ta.value.trim() };
    // Unticked saves an explicit '' so it also suppresses any built-in realWorld default.
    note.realWorld = rwCb.checked ? (fRW.ta.value.trim() || GENERIC_AI_REAL_WORLD_NOTE) : '';
    if(!note.is){ if(typeof setStatus === 'function') setStatus("Add at least \"What it's for\", or click Skip.", 'error'); fIs.ta.focus(); return; }
    approve.disabled = true; approve.textContent = 'Saving…';
    try{ await saveToolAffordance_(toolName, note); }catch(e){}
    overlay.remove();
  });
  btnRow.appendChild(skip); btnRow.appendChild(approve);

  card.appendChild(title); card.appendChild(blurb);
  card.appendChild(fIs.wrap); card.appendChild(fGood.wrap); card.appendChild(fAvoid.wrap);
  card.appendChild(rwRow); card.appendChild(fRW.wrap);
  card.appendChild(btnRow);
  overlay.appendChild(card);
  overlay.addEventListener('click', e => { if(e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  setTimeout(() => { try{ fIs.ta.focus(); }catch(e){} }, 50);
}

async function saveToolAffordance_(toolName, note){
  const key = toolInventoryKey(toolName);
  if(!key || !note || !note.is) return;
  if(typeof LIBRARIES_META !== 'object' || !LIBRARIES_META) LIBRARIES_META = {};
  if(!LIBRARIES_META._toolAffordances || typeof LIBRARIES_META._toolAffordances !== 'object') LIBRARIES_META._toolAffordances = {};
  const entry = { is: String(note.is).trim() };
  if(note.good && String(note.good).trim()) entry.good = String(note.good).trim();
  if(note.avoid && String(note.avoid).trim()) entry.avoid = String(note.avoid).trim();
  // realWorld is stored even when '' — an explicit empty suppresses a built-in default
  // (per-field merge in getToolAffordance_).
  if(note.realWorld != null) entry.realWorld = String(note.realWorld).trim();
  LIBRARIES_META._toolAffordances[key] = entry;
  if(typeof setStatus === 'function') setStatus(`Saving note for ${toolName}…`);
  try{
    await saveLibraries();
    if(typeof setStatus === 'function') setStatus(`Saved what ${toolName} is for ✓`);
    if(typeof renderToolInventory === 'function') renderToolInventory();
  }catch(e){
    if(typeof setStatus === 'function') setStatus(`Could not save note: ${e && e.message ? e.message : e}`, 'error');
    throw e;
  }
}

// Whitelist-row tickbox: flag/unflag a tool for the AI real-world connection at any time.
// Saves into the same _toolAffordances override block; an explicit empty string suppresses
// a built-in default (per-field merge in getToolAffordance_).
async function invToggleAiRealWorld(toolName, on){
  const key = toolInventoryKey(toolName);
  if(!key) return;
  if(typeof LIBRARIES_META !== 'object' || !LIBRARIES_META) LIBRARIES_META = {};
  if(!LIBRARIES_META._toolAffordances || typeof LIBRARIES_META._toolAffordances !== 'object') LIBRARIES_META._toolAffordances = {};
  const saved = LIBRARIES_META._toolAffordances[key] || {};
  if(on){
    const builtin = TOOL_AFFORDANCE_NOTES[key] || TOOL_AFFORDANCE_NOTES[String(toolName).toLowerCase().trim()] || null;
    saved.realWorld = (saved.realWorld && String(saved.realWorld).trim()) || (builtin && builtin.realWorld) || GENERIC_AI_REAL_WORLD_NOTE;
  } else {
    saved.realWorld = '';
  }
  LIBRARIES_META._toolAffordances[key] = saved;
  if(typeof setStatus === 'function') setStatus(`Saving AI real-world setting for ${toolName}…`);
  try{
    await saveLibraries();
    if(typeof setStatus === 'function') setStatus(on ? `${toolName} suggestions will now weave in a real-world AI connection ✓` : `Real-world AI connection turned off for ${toolName} ✓`);
  }catch(e){
    if(typeof setStatus === 'function') setStatus(`Could not save: ${e && e.message ? e.message : e}`, 'error');
    if(typeof renderToolInventory === 'function') renderToolInventory();
  }
}

// Whitelist-row ✎ button: open the "What is this tool for?" popup pre-filled with the
// current note (saved override merged over built-in default) so it can be edited any time,
// not only when the tool is first added.
function invEditToolAffordance(toolName){
  const note = (typeof getToolAffordance_ === 'function') ? getToolAffordance_(toolName) : null;
  showToolAffordancePopup_(toolName, {
    is: (note && note.is) || '',
    good: (note && note.good) || '',
    avoid: (note && note.avoid) || '',
    realWorld: (note && note.realWorld) || ''
  }, 'edit');
}

// ========== CENTRALISED TOOL CONSTRAINTS — used by every AI suggestion path ==========

// Tool inventory — persisted to libraries.json under _meta._inventory
// Editable from the Tool Inventory card in the Bulk tab.
// Structure: { approved: [...], banned: [...], ageRanges: { [normalisedToolName]: { min: 0, max: 6 } } }
// If approved is non-empty, it takes precedence over the default approved list.
// If banned includes a tool, AI will never suggest it (even if approved).
// ageRanges are editable from the whitelist UI and are persisted with libraries.json.
let TOOL_INVENTORY = { approved: [], banned: [], ageRanges: {} };

// Default seeds used when nothing is persisted yet (first time a coordinator visits after this update).
// The coordinator can add/remove freely from the Tool Inventory card.
const DEFAULT_APPROVED_TOOLS = [
  // Microsoft M365 (Teams, PowerPoint, OneNote, Sway are BANNED — only Word, Excel, Forms allowed)
  'Microsoft Word', 'Microsoft Excel', 'Microsoft Forms',
  // Specialist platform
  'Wise Discussion Chatbots',
  // Robotics / STEM hardware (Lego Spike Essential is BANNED — only Prime allowed)
  'Bee-Bots', 'Tale-Bot Pro', 'Sphero Indi', 'Sphero BOLT', 'Lego Spike Prime',
  'LEGO Education Computer Science & AI', 'Ozobot Ari',
  'Micro:bit', 'CoDrone EDU', 'Makey Makey',
  // Maker / AV hardware (ClassVR, Green Screen Kits, Digital Cameras are BANNED)
  '3D Printers', 'Merge Cubes', 'Podcast Equipment', 'Insta360 Luna Ultra 8K Gimbal Camera', 'iPads', 'Laptops',
  // Core creation
  'Seesaw', 'Canva', 'Book Creator', 'Padlet', 'Bloxels',
  // Video / audio / animation
  'GarageBand', 'ScratchJR', 'Stop Motion Studio', 'ChatterPix Kids', 'iMovie',
  'Puppet Pals', 'Adobe Express', 'Podcasting using Canva', 'Animating a Character with Adobe Express',
  // Subject specific (Google Earth is BANNED. Google Maps is approved but VIEW-ONLY: students
  // have no Google login, so it is used for Street View walkthroughs; never name Street View as its own tool)
  'Google Maps', 'National Geographic MapMaker', 'Field Guide to Victoria', 'Sky Map', 'Geoboard',
  // Other
  'Clickview', 'Epic', 'PicCollage', 'Brushes Redux', 'Word Clouds ABCya',
  'Sketchbook', 'Explain Everything', 'Freeform', 'Delightex', 'Kahoot', 'Tinkercad',
  'Minecraft Education'
];

const DEFAULT_BANNED_TOOLS = [
  // AI chatbots
  'ChatGPT', 'Claude', 'Gemini', 'Copilot',
  // Google Suite
  'Google Docs', 'Google Slides', 'Google Sheets',
  // Microsoft banned
  'Microsoft Teams', 'Microsoft PowerPoint', 'Microsoft OneNote', 'Microsoft Sway',
  // Hardware banned
  'ClassVR', 'Green Screen Kits', 'Digital Cameras', 'Lego Spike Essential',
  // Other banned
  'WeVideo', 'Flipgrid', 'Flip', 'Google Earth', 'Banqer', 'Apple Keynote'
];

const DEFAULT_TOOL_AGE_RANGES = {
  // Prep–Year 4 portfolio
  'Seesaw': {min:0,max:4},
  // Kinder–Year 6 (kinder-appropriate per the GAS audit prompt rules)
  'Epic': {min:-2,max:6}, 'PicCollage': {min:-2,max:6},
  'Freeform': {min:-2,max:6}, 'Brushes Redux': {min:-2,max:6}, 'Book Creator': {min:-2,max:6},
  // All other Prep–Year 6
  'GarageBand': {min:0,max:6}, 'iMovie': {min:0,max:6}, 'Google Maps': {min:0,max:6},
  'Google Earth': {min:0,max:6}, 'Clickview': {min:0,max:6}, 'Green Screen': {min:0,max:6},
  'iPads': {min:0,max:6}, 'Laptops': {min:0,max:6}, 'Digital Cameras': {min:0,max:6},
  'Sketchbook': {min:0,max:6},
  'Delightex': {min:0,max:6}, 'Merge Cubes': {min:0,max:6}, 'Makey Makey': {min:0,max:6},
  'Word Clouds ABCya': {min:0,max:6}, 'Field Guide to Victoria': {min:0,max:6}, 'Sky Map': {min:0,max:6},
  'Geoboard': {min:0,max:6}, 'Podcasting using Canva': {min:0,max:6},
  'Animating a Character with Adobe Express': {min:-2,max:6},
  'Microsoft Excel': {min:0,max:6}, 'Microsoft Forms': {min:0,max:6}, 'Microsoft Sway': {min:0,max:6},
  'Wise Discussion Chatbots': {min:3,max:6},
  // Kinder–Year 2 (play-based hardware/apps for the youngest learners)
  'Bee-Bots': {min:-2,max:2}, 'Tale-Bot Pro': {min:-2,max:2}, 'ScratchJR': {min:-2,max:2}, 'ChatterPix Kids': {min:-2,max:2},
  'Puppet Pals': {min:-2,max:2}, 'Sphero Indi': {min:-2,max:2}, 'Ozobot Ari': {min:0,max:6}, 'Bloxels': {min:0,max:6},
  // Year 3+
  'Sphero BOLT': {min:3,max:6}, 'Lego Spike Essential': {min:3,max:6}, 'Micro:bit': {min:3,max:6},
  'LEGO Education Computer Science & AI': {min:5,max:5}, 'Insta360 Luna Ultra 8K Gimbal Camera': {min:3,max:6},
  'Scratch': {min:3,max:6}, 'Stop Motion Studio': {min:3,max:6}, 'Adobe Express': {min:3,max:6},
  'Canva': {min:3,max:6}, 'Padlet': {min:3,max:6},
  'Kahoot': {min:3,max:6}, 'Tinkercad': {min:3,max:6}, 'Explain Everything': {min:3,max:6},
  // Year 4+
  'Microsoft Teams': {min:4,max:6}, 'Microsoft Word': {min:4,max:6}, 'Microsoft PowerPoint': {min:4,max:6},
  'Microsoft OneNote': {min:4,max:6}, 'Lego Spike Prime': {min:4,max:6}, 'CoDrone EDU': {min:4,max:6},
  'Minecraft Education': {min:4,max:6},
  // Year 5+
  '3D Printers': {min:5,max:6}
};

function getDefaultToolAgeRange(toolName){
  const key = toolInventoryKey(toolName);
  const hit = Object.entries(DEFAULT_TOOL_AGE_RANGES).find(([name]) => toolInventoryKey(name) === key);
  return hit ? normaliseAgeRange(hit[1]) : { min: 0, max: 6 };
}

function getToolAgeRange(toolName){
  normaliseToolInventory();
  const key = toolInventoryKey(toolName);
  const stored = TOOL_INVENTORY.ageRanges && TOOL_INVENTORY.ageRanges[key];
  return stored ? normaliseAgeRange(stored) : getDefaultToolAgeRange(toolName);
}

function buildApprovedToolsList(){
  normaliseToolInventory();
  const tools = (TOOL_INVENTORY.approved && TOOL_INVENTORY.approved.length)
    ? TOOL_INVENTORY.approved
    : DEFAULT_APPROVED_TOOLS;
  return tools.join(', ');
}

function buildBannedToolsList(){
  normaliseToolInventory();
  return (TOOL_INVENTORY.banned && TOOL_INVENTORY.banned.length)
    ? TOOL_INVENTORY.banned.join(', ')
    : 'None configured';
}

function buildDynamicToolAgeGuide(){
  normaliseToolInventory();
  const tools = (TOOL_INVENTORY.approved && TOOL_INVENTORY.approved.length)
    ? TOOL_INVENTORY.approved
    : DEFAULT_APPROVED_TOOLS;
  const lines = tools.map(t => `- ${t}: ${ageRangeLabel(getToolAgeRange(t))}`).join('\n');
  return `TOOL AGE GUIDE (HARD RULE — match Australian year levels):
3 Year Old Kinder = ages 3-4 | 4 Year Old Kinder = ages 4-5 | Prep = ages 5-6 | Year 1 = 6-7 | Year 2 = 7-8 | Year 3 = 8-9 | Year 4 = 9-10 | Year 5 = 10-11 | Year 6 = 11-12
Current Studio-approved tool age ranges:
${lines || '- No approved tools configured.'}
NEVER propose a tool for a year level outside its configured range.`;
}

// Populate defaults if inventory hasn't been loaded from Drive yet
function seedDefaultInventoryIfEmpty(){
  normaliseToolInventory();
  if(!TOOL_INVENTORY.approved || TOOL_INVENTORY.approved.length === 0){
    TOOL_INVENTORY.approved = [...DEFAULT_APPROVED_TOOLS];
  }
  if(!TOOL_INVENTORY.banned || TOOL_INVENTORY.banned.length === 0){
    TOOL_INVENTORY.banned = [...DEFAULT_BANNED_TOOLS];
  }
  TOOL_INVENTORY.ageRanges = TOOL_INVENTORY.ageRanges || {};

  // New Wesley/Schoolbox tool: keep it available after this update unless the coordinator has explicitly banned it.
  const wiseTool = 'Wise Discussion Chatbots';
  const wiseKey = toolInventoryKey(wiseTool);
  const wiseAlreadyApproved = (TOOL_INVENTORY.approved || []).some(t => toolInventoryKey(t) === wiseKey);
  const wiseAlreadyBanned = (TOOL_INVENTORY.banned || []).some(t => toolInventoryKey(t) === wiseKey);
  if(wiseKey && !wiseAlreadyApproved && !wiseAlreadyBanned){
    TOOL_INVENTORY.approved.push(wiseTool);
    TOOL_INVENTORY.ageRanges[wiseKey] = getDefaultToolAgeRange(wiseTool);
    if(typeof TOOL_INVENTORY_CLEANUP_PENDING !== 'undefined') TOOL_INVENTORY_CLEANUP_PENDING = true;
  }

  // Migration: older Studio builds seeded Book Creator as Year 3+. Wesley uses
  // Book Creator with younger learners too, so treat the old seeded range as stale
  // and open it to Prep-Year 6. Coordinators can still narrow it again manually.
  const bookCreatorKey = toolInventoryKey('Book Creator');
  const bookCreatorRange = TOOL_INVENTORY.ageRanges && TOOL_INVENTORY.ageRanges[bookCreatorKey];
  if(bookCreatorKey && (!bookCreatorRange || (Number(bookCreatorRange.min) === 3 && Number(bookCreatorRange.max) === 6))){
    TOOL_INVENTORY.ageRanges[bookCreatorKey] = {min:0,max:6};
    if(typeof TOOL_INVENTORY_CLEANUP_PENDING !== 'undefined') TOOL_INVENTORY_CLEANUP_PENDING = true;
  }

  TOOL_INVENTORY.approved.forEach(tool => {
    const key = toolInventoryKey(tool);
    if(key && !TOOL_INVENTORY.ageRanges[key]) TOOL_INVENTORY.ageRanges[key] = getDefaultToolAgeRange(tool);
  });
}

// Treat inventory.banned as the runtime "not available" list
Object.defineProperty(window, 'NOT_AVAILABLE_AT_WESLEY', {
  get(){ return TOOL_INVENTORY.banned || []; },
  configurable: true
});

// Map year level string → numeric year for age filtering
function getYearNumber(yearLevel){
  const s = String(yearLevel || '').toLowerCase().trim();
  // Kinder year levels are stored as negative numbers so they slot in
  // before Prep on the same numeric scale. Mirror the GAS-side
  // getYearNumber_ so both halves of the system agree.
  if(s.includes('3 year old') || s.includes('3yo')) return -2;
  if(s.includes('4 year old') || s.includes('4yo')) return -1;
  if(s.includes('prep') || s === 'p' || s === 'f' || s.includes('foundation')) return 0;
  const m = s.match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

// Returns the approved tools that are age-appropriate AND available at Wesley,
// filtered by the unit's year level. Used to give the AI a constrained shortlist.
function getAgeAppropriateTools(yearLevel){
  const yr = getYearNumber(yearLevel);
  // Build from the master list, annotated with min-year
  // minYr = 0 means Prep & up
  const ALL = [
    // All ages
    {n:'Seesaw',      min:0}, {n:'Epic',         min:0}, {n:'GarageBand',   min:0},
    {n:'iMovie',      min:0}, {n:'PicCollage',   min:0}, {n:'Google Maps', min:0},
    {n:'Clickview',   min:0}, {n:'Green Screen', min:0},
    {n:'iPads',       min:0}, {n:'Freeform',     min:0}, {n:'Sketchbook',   min:0},
    {n:'Brushes Redux',min:0},{n:'Delightex',    min:0}, {n:'Merge Cubes',  min:0},
    {n:'Makey Makey', min:0}, {n:'Word Clouds ABCya', min:0},
    {n:'Field Guide to Victoria', min:0}, {n:'Sky Map', min:0},
    {n:'Geoboard',    min:0}, {n:'Podcasting using Canva', min:0},
    {n:'Animating a Character with Adobe Express', min:0},
    {n:'Book Creator', min:0},
    // Prep-Yr2 ONLY (max:2)
    {n:'Bee-Bots',      min:0, max:2},
    {n:'ScratchJR',     min:0, max:2},
    {n:'ChatterPix Kids',min:0, max:2},
    {n:'Puppet Pals',   min:0, max:2},
    {n:'Sphero Indi',   min:0, max:2},
    // Year 3+
    {n:'Sphero BOLT',      min:3},
    {n:'Lego Spike Essential', min:3},
    {n:'Micro:bit',        min:3},
    {n:'Scratch',          min:3},
    {n:'Stop Motion Studio', min:3},
    {n:'Adobe Express',    min:3},
    {n:'Canva',            min:3},
    {n:'Padlet',           min:3},
    {n:'Wise Discussion Chatbots', min:3},
    {n:'Kahoot',           min:3},
    {n:'Tinkercad',        min:3},
    {n:'Explain Everything', min:3},
    // Year 4+
    {n:'Microsoft Teams',   min:4},
    {n:'Microsoft Word',    min:4},
    {n:'Microsoft PowerPoint', min:4},
    {n:'Microsoft OneNote', min:4},
    {n:'Lego Spike Prime',  min:4},
    {n:'CoDrone EDU',       min:4},
    {n:'Minecraft Education',min:4},
    // Year 5+
    {n:'3D Printers', min:5},
  ];
  normaliseToolInventory();
  const isBanned = (tool) => (TOOL_INVENTORY.banned || []).some(na => toolInventoryKey(na) === toolInventoryKey(tool));
  const isInRange = (tool) => {
    const range = getToolAgeRange(tool);
    return yr >= range.min && yr <= range.max;
  };
  // First filter to age-appropriate tools that aren't banned, using editable Studio age ranges
  let filtered = ALL
    .filter(t => isInRange(t.n))
    .filter(t => !isBanned(t.n))
    .map(t => t.n);
  // If a custom whitelist is set, intersect with it
  if((TOOL_INVENTORY.approved || []).length){
    const approvedKeys = TOOL_INVENTORY.approved.map(toolInventoryKey);
    filtered = filtered.filter(t => approvedKeys.includes(toolInventoryKey(t)));
    // Allow any custom-approved tool through even if not in master list, but only inside its configured age range
    TOOL_INVENTORY.approved.forEach(customTool => {
      if(isBanned(customTool)) return;
      if(!isInRange(customTool)) return;
      if(!filtered.some(t => toolInventoryKey(t) === toolInventoryKey(customTool))){
        filtered.push(customTool);
      }
    });
  }
  return filtered;
}

// Check if a single tool is age-appropriate for a given year level
function isToolAgeAppropriate(toolName, yearLevel){
  const appropriate = getAgeAppropriateTools(yearLevel).map(t => t.toLowerCase());
  const normalised = normaliseToolName(toolName).toLowerCase();
  if(appropriate.includes(normalised)) return true;
  // Also accept partial matches for compound names
  return appropriate.some(a => normalised.includes(a) || a.includes(normalised));
}

function unitContextTextForRealism(entry){
  if(!entry) return '';
  return `${entry.th || ''} ${entry.ci || ''} ${entry.lo || ''} ${entry.plannerText || ''}`;
}
function realismResult(ok, reason){ return { ok, reason: reason || '' }; }
function dlaTextForFit_(value){
  return String(value || '').toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/&amp;/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function unitHasMathMeasurementContext_(entry){
  const unit = dlaTextForFit_(`${entry?.th || ''} ${entry?.ci || ''} ${entry?.lo || ''} ${entry?.plannerText || ''}`);
  return /\b(math|maths|mathematics|measure|measurement|area|volume|perimeter|geometry|geometric|shape|shapes|space|spatial|scale|map|mapping|coordinate|coordinates|angle|angles|length|width|height|capacity|data|graph|graphs|statistics|number|fractions?|decimal|probability|pattern|patterns|algebra|architect|architecture|blueprint|floorplan|floor plan)\b/i.test(unit);
}
function unitHasIdentityWellbeingContext_(entry){
  const unit = dlaTextForFit_(`${entry?.th || ''} ${entry?.ci || ''} ${entry?.lo || ''} ${entry?.plannerText || ''}`);
  return /\b(identity|identities|empathy|feelings|emotions|puberty|wellbeing|well being|relationships|friendship|friends|change|growth|personal|body|bodies|health|choices|resilience|belonging|culture|celebration|traditions|community|values|beliefs|perspective|perspectives)\b/i.test(unit);
}
function findCuratedLessonMention_(libraryKey, proposedTool, proposedDesc){
  const lessons = getLibraryLessons(libraryKey) || [];
  if(!lessons.length) return null;
  const hay = String((proposedTool || '') + ' ' + (proposedDesc || ''));
  const hayNorm = dlaTextForFit_(hay);
  const urls = (hay.match(/https?:\/\/[^\s)]+/g) || []).map(u => u.replace(/[.,;]+$/g, '').toLowerCase());
  return lessons.find(l => {
    if(!l) return false;
    const title = dlaTextForFit_(l.title || '');
    const url = String(l.url || '').toLowerCase();
    if(url && urls.some(u => u.includes(url) || url.includes(u))) return true;
    if(title && hayNorm.includes(title)) return true;
    if(url){
      const slug = dlaTextForFit_((url.split('/').filter(Boolean).pop() || '').replace(/-/g, ' '));
      if(slug && hayNorm.includes(slug)) return true;
    }
    return false;
  }) || null;
}
function curatedLessonLooksMathOnly_(lesson){
  const txt = dlaTextForFit_(`${lesson?.title || ''} ${lesson?.desc || ''} ${lesson?.subject || ''}`);
  const mathHits = /(\barea\b|\bvolume\b|perimeter|geometry|geometric|fractions?|decimals?|angles?|coordinates?|graphs?|probability|multiplication|division|algebra|measurement|mathematics|maths?)/i.test(txt);
  const widerContext = /(ecosystem|habitat|sustainability|climate|adaptation|culture|community|history|geography|water|weather|energy|forces?|materials?|animal|plants?|country|place|environment|civics|economy|story|narrative)/i.test(txt);
  return mathHits && !widerContext;
}
function minecraftDescriptionQuality_(desc){
  const text = String(desc || '').replace(/\s+/g, ' ').trim();
  if(!text) return { ok:false, reason:'Minecraft description is empty.' };
  if(text.length > 560) return { ok:false, reason:'Minecraft description is too long. Use two short classroom sentences, not the full lesson overview.' };
  if(/\b(NGSS|ACARA|Victorian Curriculum|HS-LS|MS-LS|K-ESS|standard[s]?|curriculum code[s]?)\b/i.test(text)){
    return { ok:false, reason:'Minecraft description appears to include standards/curriculum text rather than a practical classroom task.' };
  }
  if(/verified lesson focuses on|launchpad for a unit-connected build|unit-connected build or investigation|complex issues surrounding|students develop an understanding/i.test(text)){
    return { ok:false, reason:'Minecraft description is importing lesson-library wording or vague filler instead of a clear classroom activity.' };
  }
  if(/([A-Za-z])\?([A-Za-z])|([A-Za-z0-9)\]\}"”’])\s+\?\s+([A-Za-z0-9(\[\{"“])/i.test(text)){
    return { ok:false, reason:'Minecraft description contains punctuation corruption. It needs clean apostrophes and dashes.' };
  }
  const studentMentions = (text.match(/\bstudents\b/ig) || []).length;
  if(studentMentions > 3) return { ok:false, reason:'Minecraft description is repetitive. Use two concise sentences.' };
  if(!/(screenshot|sign|portfolio|brief|explanation|tour|map|model|reflection|evidence|annotat|journal|pitch|diagram|record)/i.test(text)){
    return { ok:false, reason:'Minecraft description needs a concrete student evidence/product such as screenshots, signs, a map, model, brief or explanation.' };
  }
  return { ok:true, reason:'' };
}

function checkMinecraftEducationFit(toolName, desc, entry){
  // 2026-05-28: Wesley relaxed the verified-lesson-only requirement for
  // Minecraft. Original AI-generated Minecraft classroom activities are now
  // allowed; the curated library is a reference, not a gate. If the AI
  // chooses to anchor on a verified lesson, the lesson-specific maths-only
  // and identity/wellbeing safety checks still apply.
  const quality = minecraftDescriptionQuality_(desc);
  if(!quality.ok) return quality;
  const lesson = findCuratedLessonMention_('minecraft', toolName, desc);
  if(lesson){
    if(curatedLessonLooksMathOnly_(lesson) && !unitHasMathMeasurementContext_(entry)){
      return { ok:false, reason:`Minecraft lesson "${lesson.title}" appears to be maths/measurement-focused and does not fit this unit context.` };
    }
    if(/\barea\b/i.test(lesson.title || '') && /\bvolume\b/i.test(lesson.title || '') && unitHasIdentityWellbeingContext_(entry) && !unitHasMathMeasurementContext_(entry)){
      return { ok:false, reason:`Minecraft lesson "${lesson.title}" is an Area and Volume maths lesson, not a fit for this identity/wellbeing unit.` };
    }
  }
  return { ok:true, reason:'' };
}

function toolInventoryBannedHit(toolName, desc){
  normaliseToolInventory();
  const banned = [
    ...(TOOL_INVENTORY && Array.isArray(TOOL_INVENTORY.banned) ? TOOL_INVENTORY.banned : []),
    ...(typeof DEFAULT_BANNED_TOOLS !== 'undefined' && Array.isArray(DEFAULT_BANNED_TOOLS) ? DEFAULT_BANNED_TOOLS : [])
  ];
  const haystacks = [toolName, desc].map(v => String(v || '')).filter(Boolean);
  for(const bannedName of banned){
    const bk = toolInventoryKey(bannedName);
    if(!bk) continue;
    for(const hay of haystacks){
      const hk = toolInventoryKey(hay);
      if(!hk) continue;
      // Exact and composite/app-smash catches, e.g. "ClassVR & Merge Cubes".
      if(hk === bk || hk.includes(bk) || bk.includes(hk)) return bannedName;
    }
  }
  return '';
}

function checkRealisticToolUse(toolName, desc, entry){
  const bannedHit = toolInventoryBannedHit(toolName, desc);
  if(bannedHit) return realismResult(false, `${bannedHit} is banned/not available at Wesley.`);
  const rawTool = String(toolName || '').trim();
  const t = normaliseToolName(rawTool).toLowerCase();
  const d = String(desc || '').toLowerCase();
  const unit = unitContextTextForRealism(entry).toLowerCase();
  const full = `${d} ${unit}`;
  const yr = getYearNumber(entry && entry.yl);
  if(!rawTool || !desc) return realismResult(false, 'Missing tool or description.');
  // Library-less tools must not cite a fabricated lesson link. Verified-library tools
  // (Minecraft, Micro:bit) and the official Canva/Adobe product links are exempt; any other
  // URL (e.g. an invented tinkercad.com/lessons/... link) is a hallucination and is rejected.
  if(!toolHasVerifiedLibrary_(rawTool)){
    const urls = String(desc).match(/https?:\/\/[^\s)"'<>]+/gi) || [];
    const allowedDomain = /(?:^|\/\/|\.)(?:canva\.com|adobe\.com|express\.adobe\.com|microbit\.org|education\.minecraft\.net)(?:[\/:?#]|$)/i;
    const badUrl = urls.find(u => !allowedDomain.test(u));
    if(badUrl) return realismResult(false, `${rawTool} has no verified lesson library, so it must not include a made-up lesson link like ${badUrl}. Describe an original activity using ${rawTool}'s real features, with no invented lesson name or URL.`);
  }
  if(t.includes('codrone')){
    const codroneRange = getToolAgeRange('CoDrone EDU');
    if(yr < codroneRange.min || yr > codroneRange.max) return realismResult(false, `CoDrone EDU is configured for ${ageRangeLabel(codroneRange)}.`);
    const concreteDroneAction = /(drone|fly|flight|hover|land|take[- ]?off|waypoint|route|path|altitude|obstacle|mission|coordinate|sequence|sensor|data|measure|map|aerial|photo|video)/i.test(d);
    if(!concreteDroneAction) return realismResult(false, 'CoDrone EDU suggestion does not describe an actual drone flight/coding/data task.');
    const abstractMisfit = /(body systems?|circulatory|digestive|respiratory|nervous|muscular|skeletal|heart|lungs|blood|wellbeing|fitness challenge|feelings?|emotion|identity|friendship|beliefs?)/i.test(d);
    const concreteCourseOrMap = /(flight path|route|pathway|map|mapping|course|obstacle course|mission|waypoint|model landscape|school grounds|aerial|survey)/i.test(d);
    if(abstractMisfit && !concreteCourseOrMap) return realismResult(false, 'CoDrone EDU was used for an abstract/body/wellbeing idea rather than a concrete flight, mapping or data task.');
    const unitFit = /(force|motion|movement|flight|map|mapping|navigation|coordinate|environment|survey|aerial|data|sensor|weather|microclimate|obstacle|route|mission|system|algorithm|automation|energy|sustainability|habitat|landform|place|space|distance|speed|angle|measurement|rescue|transport|journey)/i.test(full);
    if(!unitFit) return realismResult(false, 'CoDrone EDU does not appear to fit the unit context strongly enough.');
  }
  if(/minecraft/i.test(t)){
    const mcFit = checkMinecraftEducationFit(rawTool, desc, entry);
    if(!mcFit.ok) return realismResult(false, mcFit.reason);
  }
  if(/tinkercad/i.test(t)){
    // Tinkercad designs 3D shapes to print in plastic — it cannot simulate material properties.
    const materialMisuse = /(material propert|propert(?:y|ies)\s+of\s+(?:the\s+|different\s+)?materials?|swap(?:ping)?\s+(?:out\s+)?materials?|different\s+materials|compare\s+materials|which\s+material|sustainab\w*[^.]{0,30}material|recycl\w*[^.]{0,30}material|(?:plastic|metal|wood|glass)[^.]{0,40}\b(?:plastic|metal|wood|glass)\b|strength[^.]{0,30}flexib)/i.test(d);
    if(materialMisuse) return realismResult(false, 'Tinkercad designs 3D shapes to print in plastic; it cannot simulate or compare material properties (strength, flexibility, weight, sustainability). Re-frame as designing/modelling a 3D object to 3D-print, or choose a different tool.');
  }
  if(/(sphero|bee-bot|beebot|lego spike|micro:bit|makey makey|3d printer|tinkercad)/i.test(t)){
    const concreteHardwareAction = /(code|program|build|prototype|test|debug|measure|collect|sensor|circuit|route|path|navigate|drive|move|design|model|print|construct|iterate)/i.test(d);
    if(!concreteHardwareAction) return realismResult(false, `${rawTool} needs a concrete build/code/test action, not a vague activity.`);
  }
  return realismResult(true, '');
}

// Build a constraint block to inject into every regen/feedback prompt
function buildToolConstraints(yearLevel){
  const appropriate = getAgeAppropriateTools(yearLevel);
  const yr = getYearNumber(yearLevel);
  const yrLabel = yr === 0 ? 'Prep' : `Year ${yr}`;
  const unavailable = NOT_AVAILABLE_AT_WESLEY.length
    ? `\n\nTOOLS NOT AVAILABLE AT WESLEY (never suggest these): ${NOT_AVAILABLE_AT_WESLEY.join(', ')}`
    : '';
  return `${buildDynamicToolAgeGuide()}

THIS UNIT IS ${yrLabel.toUpperCase()} — you may ONLY choose from these age-appropriate tools:
${appropriate.join(', ')}${unavailable}

${REALISTIC_TOOL_USE_RULES}

CRITICAL: If you propose a tool NOT in the list above for this year level, your answer is rejected. Check your chosen tool against the list before responding.`;
}

// Detect if an instruction references a specific platform/library (Minecraft, Micro:bit, etc)
// and return its injected context. Shared between regen, feedback, and bulk AI.
function detectPlatformContext(text, yearLevel){
  if(!text) return { platform: null, contextBlock: '' };
  const platforms = (typeof buildKnownPlatforms === 'function') ? buildKnownPlatforms() : [];
  const platform = platforms.find(p => p.match.test(text));
  if(!platform) return { platform: null, contextBlock: '' };
  // Age-gate the platform itself
  const ageOK = isToolAgeAppropriate(platform.name, yearLevel);
  if(!ageOK){
    return {
      platform,
      contextBlock: `\n\nAGE CHECK: The teacher mentioned ${platform.name}, but this tool is NOT age-appropriate for ${yearLevel}. You MUST politely decline to use ${platform.name} and propose age-appropriate alternatives instead.`
    };
  }
  const ctx = typeof platform.context === 'string' ? platform.context : platform.context;
  if(/minecraft/i.test(platform.name || '')){
    return {
      platform,
      contextBlock: `\n\nDETECTED PLATFORM: ${platform.name}\n${ctx}\nMinecraft Education must use VERIFIED LESSON MODE only — choose a lesson from the curated Minecraft library when it genuinely matches the unit. Include the real lesson title and direct URL. Do NOT create original Minecraft build/challenge ideas, and do NOT invent fake lesson titles or fake URLs. Do not force a maths-only Minecraft lesson into a non-maths unit.`
    };
  }
  return {
    platform,
    contextBlock: `\n\nDETECTED PLATFORM: ${platform.name}\n${ctx}\nWhen suggesting ${platform.name}, name the specific lesson from the library above in every proposal. Only propose lessons whose minimum age allows this year level.`
  };
}


const WISE_DISCUSSION_CHATBOTS_CONTEXT = `WISE DISCUSSION CHATBOTS CONTEXT:
- Wesley uses Schoolbox under the name Wise.
- The approved tool name is "Wise Discussion Chatbots".
- Teachers create an AI Discussion chatbot by choosing a topic, connecting it to curriculum, and selecting a scenario.
- Available scenarios include Character Interview, Project Ideation, Self-Reflection, and Socratic Tutor.
- Use this when students should ask questions, test thinking, explore a perspective/persona, reflect on their learning, or develop project ideas through guided dialogue.
- A strong DLA suggestion MUST be specific: name the selected scenario, name the chatbot's role/persona as a concrete fictional character or expert (for example, "Dr Maya Chen, a wildlife ecologist" rather than "a relevant perspective"), include 1–2 example student questions/prompts, and specify the student product after the chat.
- Avoid generic wording such as "a relevant character", "a topic", or "explore perspectives". Make it easy for a teacher to imagine creating the Wise chatbot tomorrow.
- Good products include a reflection, question bank, comparison table, project proposal, exit ticket, revised inquiry plan, claim-evidence-reasoning response, or perspective summary.
- Keep the teacher in control: frame it as a teacher-created Wise chatbot with curriculum connection, not an open consumer AI assistant.`;


function buildGASRules(yearLevel){
  const allowedForYear = yearLevel
    ? `\n\nTHIS UNIT IS ${String(yearLevel).toUpperCase()} — only choose from these age-appropriate tools: ${getAgeAppropriateTools(yearLevel).join(', ')}`
    : '';
  return `You are an Expert Digital Learning Coach at Wesley College (MICROSOFT school).
APPROVED TOOLS ONLY — you may not invent or infer other tool names:
${buildApprovedToolsList()}

⛔ STRICTLY PROHIBITED — you will be rejected if you propose any of these:
${buildBannedToolsList()}
- ChatGPT, Claude, Gemini, Copilot, or any other consumer AI assistant (not approved for student use)
- Google Docs, Google Slides, Google Sheets (use Microsoft M365 equivalents — we are a Microsoft school)
- WeVideo, Flipgrid, any tool NOT explicitly listed above
- NEVER invent tool names. If unsure whether a tool is approved, DON'T USE IT.

${buildDynamicToolAgeGuide()}

${WISE_DISCUSSION_CHATBOTS_CONTEXT}${allowedForYear}
${SUGGESTION_STYLE}`;
}



// A pre-existing slot-1 clash is outside the scope of targeted Fix All jobs.
// Re-check opener diversity only when slot 1 is a requested replacement or
// the model changed it anyway. Incomplete units mark slot 1 as replaced.
function shouldCheckOpenerDupForFix_(currentSugs, parsed, replacedSlotIndexes){
  if(Array.isArray(replacedSlotIndexes) && replacedSlotIndexes.includes(0)) return true;
  const before = currentSugs && currentSugs[0] ? String(sugTool(currentSugs[0]) || '').trim().toLowerCase() : '';
  const after = parsed && parsed[0] ? String(sugTool(parsed[0]) || '').trim().toLowerCase() : '';
  return before !== after;
}

// Mirrors the dashboard age check: the STEM Design Cycle activity has a project
// name, and every other labelled tool with a configured range must fit.
function ageMismatchToolsInSuggestions_(sugs, yearLabel){
  const yv = yearLevelValueFromLabel(yearLabel);
  if(yv === null || !Array.isArray(sugs)) return [];
  return sugs
    .map((s,i)=>({i, tool:String(sugTool(s) || '').trim(), range:toolAgeRangeFor(sugTool(s))}))
    .filter(x=>!protectProject_(sugs,x.i) && x.tool && x.range && (yv < x.range.min || yv > x.range.max));
}

async function fixAllOfType(type){
  // Tool label/write-up mismatches go through the backend's zero-AI relabel
  // action (strict guards: no banned tools, no duplicates, age ranges
  // respected). Slots it can't safely relabel stay flagged — fix those with
  // the per-suggestion regenerate (↻) button in Browse.
  if(type==='toolmismatch'){
    try{
      setStatus('Checking which tool mismatches can be auto-fixed…','loading');
      const dryR=await fetch(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(withGASToken({action:'fixtoollabelmismatches',dryRun:true}))});
      const dry=await dryR.json();
      if(dry.error){ setStatus('Mismatch check failed: '+dry.error,'error'); return; }
      const planned=(dry.items||[]).filter(i=>i.status==='planned');
      const rest=(dry.items||[]).filter(i=>i.status!=='planned');
      if(!planned.length){
        alert('None of the flagged suggestions can be safely auto-relabelled.'+(rest.length?`\n\n${rest.length} need a fresh write-up instead — open the unit in Browse and hit the regenerate (↻) button on the flagged suggestion.`:''));
        setStatus('No auto-fixable tool mismatches.','success');
        return;
      }
      const lines=planned.map(i=>`• ${i.ca} / ${i.yl} / ${i.th}: "${i.from}" → "${i.to}"`).join('\n');
      if(!confirm(`Relabel ${planned.length} suggestion(s) to match what their write-up actually describes?\n\n${lines}${rest.length?`\n\n${rest.length} other flagged suggestion(s) can't be safely auto-fixed and need a per-suggestion regenerate instead.`:''}\n\nNo AI calls — the write-ups are kept, only the tool name changes.`)) return;
      const applyR=await fetch(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(withGASToken({action:'fixtoollabelmismatches',dryRun:false}))});
      const res=await applyR.json();
      if(res.error){ setStatus('Mismatch fix failed: '+res.error,'error'); return; }
      setStatus(`✓ Relabelled ${res.fixed} suggestion(s) to match their write-ups.`,'success');
      if(typeof loadFromDrive==='function') await loadFromDrive();
      if(typeof renderDashboard==='function') renderDashboard();
    }catch(err){ setStatus('Mismatch fix failed: '+err.message,'error'); }
    return;
  }
  const {incomplete,banned,duplicates,offWhitelist,ageMismatch}=getIssues();
  const typeMap={incomplete,banned,duplicate:duplicates,offwhitelist:offWhitelist,agemismatch:ageMismatch};
  const issues=typeMap[type]||[];
  if(!issues.length) return;

  const prog=document.getElementById('fix-all-progress');
  const bar=document.getElementById('fix-all-bar');
  const lbl=document.getElementById('fix-all-label');
  if(prog) prog.style.display='block';

  let done=0, fixed=0, failed=0, fixedSinceSave=0;
  // Save progress in small batches so an interruption (closed tab, sleeping
  // laptop) loses at most this many units of work instead of the whole run.
  // A re-run re-scans first, so anything already saved is skipped automatically.
  const SAVE_BATCH=5;

  const byEntry={};
  issues.forEach(iss=>{ if(!byEntry[iss.idx]) byEntry[iss.idx]=[]; byEntry[iss.idx].push(iss); });
  const entries=Object.keys(byEntry);

  for(const idxStr of entries){
    const idx=parseInt(idxStr);
    const e=DATA[idx];
    done++;
    if(bar) bar.style.width=`${Math.round((done/entries.length)*100)}%`;
    if(lbl) lbl.textContent=`${done}/${entries.length}: ${e.yl} — ${e.th}`;

    try{
      const currentSugs=getSugs(e);
      let prompt='';
      let replacedSlotIndexes=[];

      if(type==='incomplete'){
        replacedSlotIndexes=[0,1,2,3,4];
        prompt=`${buildGASRules(e.yl)}\n\nGenerate exactly 5 digital technology suggestions for this IB PYP unit.\nCampus: ${e.ca} | Year: ${e.yl} | Theme: "${e.th}"${e.ci?`\nCentral Idea: "${e.ci}"`:''}${e.plannerText?`\nPlanner: ${e.plannerText}`:''}\nEvery suggestion uses ONE approved tool (no "+" pairings). All 5 must use DIFFERENT tools.\nReturn ONLY JSON array: [{"t":"Tool Name","d":"Specific description for this unit."},...]`;

      } else if(type==='banned'||type==='offwhitelist'){
        // Name the offending tools explicitly. "Keep approved ones; replace the
        // rest" left detection to the model, which kept off-list tools it
        // assumed were fine (e.g. Microsoft Word at a "Microsoft school",
        // Word Clouds ABCya) — so flagged units saved "fixed" but stayed flagged.
        const badTools = currentSugs
          .map((s,i)=>({i, tool:sugTool(s)}))
          .filter(x => !protectProject_(currentSugs,x.i) && x.tool && (dashboardBannedToolMatch_(x.tool) || !isWhitelisted(x.tool)));
        replacedSlotIndexes=badTools.map(x=>x.i);
        const badToolDesc = badTools.length
          ? badTools.map(x=>`#${x.i+1} ${x.tool}`).join('; ')
          : 'any tool not on the approved list above';
        prompt=`${buildGASRules(e.yl)}\n\nSome suggestions in this unit use tools that are NOT approved. Replace ONLY those; keep every other suggestion exactly as it is. Return 6 total suggestions (the 6th must be a STEM Design Cycle activity).\nUnit: ${e.ca} | ${e.yl} | "${e.th}"${e.plannerText?`\nPlanner: ${e.plannerText}`:''}\nCurrent suggestions:\n${currentSugs.map((s,i)=>`${i+1}. ${sugTool(s)}: ${sugDesc(s)}`).join('\n')}\nTools to REPLACE (not approved): ${badToolDesc}\nEach replacement MUST be a tool copied verbatim from the APPROVED TOOLS list above.\nEvery suggestion uses ONE approved tool (no "+" pairings). All 6 must use DIFFERENT tools.\nReturn ONLY JSON array of exactly 6 (the 6th must be a STEM Design Cycle activity): [{"t":"Tool Name","d":"Specific description."},...]`;

      } else if(type==='duplicate'){
        const seenTools=new Set();
        replacedSlotIndexes=currentSugs.reduce((indexes,s,i)=>{
          const key=String(sugTool(s)||'').trim().toLowerCase();
          if(key && seenTools.has(key)) indexes.push(i);
          else if(key) seenTools.add(key);
          return indexes;
        },[]);
        prompt=`${buildGASRules(e.yl)}\n\nFix duplicate tools in this unit — each suggestion must use a DIFFERENT tool.\nUnit: ${e.ca} | ${e.yl} | "${e.th}"${e.plannerText?`\nPlanner: ${e.plannerText}`:''}\nCurrent suggestions:\n${currentSugs.map((s,i)=>`${i+1}. ${sugTool(s)}: ${sugDesc(s)}`).join('\n')}\nEvery suggestion uses ONE approved tool (no "+" pairings). All 6 must use DIFFERENT tools.\nReturn ONLY JSON array of exactly 6 (the 6th must be a STEM Design Cycle activity) with NO repeated tools: [{"t":"Tool Name","d":"Specific description."},...]`;

      } else if(type==='agemismatch'){
        const yv = yearLevelValueFromLabel(e.yl);
        const badList = ageMismatchToolsInSuggestions_(currentSugs,e.yl);
        replacedSlotIndexes=badList.map(x=>x.i);
        const badDesc = badList.map(x=>`#${x.i+1} ${x.tool} (allowed ${ageRangeLabel(x.range)})`).join('; ');
        const allowed = approvedToolsForYear_(yv);
        prompt=`${buildGASRules(e.yl)}\n\nSome suggestions in this unit use a tool whose allowed year-level range does NOT include ${e.yl}. Replace ONLY those tools; keep every other suggestion exactly as it is. Return 6 total suggestions (the 6th must be a STEM Design Cycle activity).\nUnit: ${e.ca} | ${e.yl} | "${e.th}"${e.plannerText?`\nPlanner: ${e.plannerText}`:''}\nCurrent suggestions:\n${currentSugs.map((s,i)=>`${i+1}. ${sugTool(s)}: ${sugDesc(s)}`).join('\n')}\nTools to REPLACE (wrong year level for ${e.yl}): ${badDesc}\nEach replacement MUST be an approved tool whose age range includes ${e.yl}. Approved tools that fit ${e.yl}: ${allowed.join(', ')}.\nEvery suggestion uses ONE approved tool (no "+" pairings). All 6 must use DIFFERENT tools.\nReturn ONLY JSON array of exactly 6 (the 6th must be a STEM Design Cycle activity): [{"t":"Tool Name","d":"Specific description."},...]`;
      }

      let sugs = null;
      let lastDupOpener = '';
      let lastFailReason = '';
      let lastOffTools = '';
      let lastAgeTools = [];
      for(let attempt=0; attempt<3; attempt++){
        let retryNote = '';
        if(attempt>0 && lastFailReason === 'opener-dup'){
          retryNote = `\n\nRETRY ${attempt}: Your previous response used "${lastDupOpener}" as the slot-1 tool, but another unit in this campus + year level already opens with that tool. Slot 1 MUST be a DIFFERENT tool that specifically suits THIS unit's theme.`;
        } else if(attempt>0 && lastFailReason === 'off-list'){
          retryNote = `\n\nRETRY ${attempt}: Your previous response used tool(s) that are NOT on the approved list: ${lastOffTools}. Slots 1-5 MUST each use a tool copied verbatim from the APPROVED TOOLS list. Replace the offending tool(s) with approved ones.`;
        } else if(attempt>0 && lastFailReason === 'wrong-age'){
          const allowed = approvedToolsForYear_(yearLevelValueFromLabel(e.yl));
          const wrongAgeDesc = lastAgeTools.map(x=>`${x.tool} (allowed ${ageRangeLabel(x.range)})`).join(', ');
          retryNote = `\n\nRETRY ${attempt}: Your previous response still used tool(s) outside ${e.yl}: ${wrongAgeDesc}. Replace them with tools from this age-appropriate approved list: ${allowed.join(', ')}.`;
        }
        const raw=await callAI([{role:'user',parts:[{text:prompt+retryNote}]}],null,OPENAI_MODEL);
        const clean=raw.replace(/```json|```/g,'').trim();
        const si=clean.indexOf('['),ei=clean.lastIndexOf(']');
        if(si===-1||ei===-1) throw new Error('No JSON array in response');
        const parsed=JSON.parse(clean.slice(si,ei+1));
        if(!parsed.length) throw new Error('Empty suggestions returned');
        const toolNames = parsed.map(s=>(s.t||'').toLowerCase().trim());
        const uniqueTools = new Set(toolNames);
        if(uniqueTools.size < toolNames.length){ if(attempt>=2) throw new Error('AI returned duplicates again after retry'); continue; }
        const openerDup = shouldCheckOpenerDupForFix_(currentSugs, parsed, replacedSlotIndexes)
          ? openerDupesSiblingInYear_(e, parsed)
          : null;
        if(openerDup){ lastDupOpener = openerDup; lastFailReason = 'opener-dup'; continue; }
        // Validate the AI's answer against the live whitelist — without this,
        // an off-list "fix" saves fine and the dashboard just re-flags it.
        // The STEM Design Cycle activity name is exempt from
        // the whitelist exactly like the dashboard scan in getIssues().
        const offListBack = parsed
          .map((s,i)=>({i, tool:(sugTool(s)||'').trim()}))
          .filter(x => !protectProject_(parsed,x.i) && x.tool && (dashboardBannedToolMatch_(x.tool) || !isWhitelisted(x.tool)));
        if(offListBack.length){
          lastOffTools = offListBack.map(x=>x.tool).join(', ');
          lastFailReason = 'off-list';
          if(attempt < 2) continue;
          throw new Error(`AI replacement still used non-approved tool(s): ${lastOffTools}`);
        }
        if(type==='agemismatch'){
          const wrongAgeBack = ageMismatchToolsInSuggestions_(parsed,e.yl);
          if(wrongAgeBack.length){
            lastAgeTools = wrongAgeBack;
            lastFailReason = 'wrong-age';
            if(attempt < 2) continue;
            const names = wrongAgeBack.map(x=>`${x.tool} (allowed ${ageRangeLabel(x.range)})`).join(', ');
            throw new Error(`AI replacement still used tool(s) outside ${e.yl}: ${names}`);
          }
        }
        sugs = parsed;
        break;
      }
      if(!sugs) throw new Error(
        lastFailReason === 'opener-dup' ? `Opener stayed identical to a sibling unit ("${lastDupOpener}") after 3 attempts`
        : 'Regen retry loop exhausted');

      recordChange(idx,getSugs(DATA[idx]),sugs);
      DATA[idx].s=sugs;
      DATA[idx].audited=false;
      fixed++;
      fixedSinceSave++;
      if(lbl) lbl.textContent=`${done}/${entries.length}: ✓ ${e.yl} — ${e.th}`;
    }catch(err){
      failed++;
      console.error('fixAllOfType error for entry',idx,err);
      if(lbl) lbl.textContent=`${done}/${entries.length}: ✗ ${e.yl} — ${e.th} (${err.message})`;
      await sleep(1000);
    }
    // Persist the batch as soon as it fills up so completed units survive an
    // interruption. saveToDrive uploads the whole corpus, so we batch rather
    // than save every unit to keep the upload count (and conflict checks) sane.
    if(fixedSinceSave>=SAVE_BATCH){
      if(lbl) lbl.textContent=`Saving progress — ${fixed} fixed so far…`;
      try{ await saveToDrive(); }
      catch(saveErr){
        showSaveError_(saveErr);
        if(lbl) lbl.textContent=`Stopped: Drive save failed after ${fixed} fix${fixed!==1?'es':''}. Fix the connection, then click Fix again.`;
        return;
      }
      fixedSinceSave=0;
    }
    if(done<entries.length) await sleep(2000);
  }

  if(lbl) lbl.textContent=`Saving ${fixed} fix${fixed!==1?'es':''}…`;
  // Save the final partial batch (anything fixed since the last batch save).
  if(fixedSinceSave>0){
    try{ await saveToDrive(); }
    catch(saveErr){
      showSaveError_(saveErr);
      if(lbl) lbl.textContent=`Drive save failed, ${fixedSinceSave} fix${fixedSinceSave!==1?'es':''} not saved yet. Fix the connection, then click Fix again.`;
      return;
    }
  }
  if(lbl) lbl.textContent=`Done — ${fixed} fixed, ${failed} failed`;
  renderDashboard();
  // Don't hide failures — "Fixed 5" with 10 silent failures looked like the
  // button only processed 5 at a time and needed repeated clicks.
  setStatus(failed>0
    ? `Fixed ${fixed} of ${entries.length} units — ${failed} unit${failed!==1?'s':''} couldn't be fixed automatically. Click the Fix button again to retry ${failed!==1?'them':'it'}.`
    : `Fixed ${fixed} ${type} issue${fixed!==1?'s':''}`,
    failed>0 ? 'error' : undefined);
}

// ========== LIBRARIES — stored in libraries.json on Drive/GitHub ==========

const LIBRARIES_GITHUB_URL = 'https://wesdlpteam.github.io/digital-learning-assistant-v2/libraries.json';
let LIBRARIES = { minecraft: [], microbit: [], clickview: [] };
let LIBRARIES_META = {};
let LIBRARIES_FILE_ID = null;

// Default metadata for known libraries — used when meta isn't in libraries.json
const LIBRARY_DEFAULTS = {
  minecraft: {
    name: 'Minecraft Education', icon: '⛏',
    urlPattern: 'education.minecraft.net',
    urlPrefix: 'https://education.minecraft.net/en-us/lessons/',
    urlHint: 'Paste a lesson URL from education.minecraft.net',
    subjects: ['MATHEMATICS','SCIENCE','LANGUAGE & LITERACY','SOCIAL STUDIES & HISTORY','CODING & COMPUTER SCIENCE','ARTS & DESIGN','SEL & LIFE SKILLS','BUILD CHALLENGES']
  },
  microbit: {
    name: 'Micro:bit', icon: '🔌',
    urlPattern: 'microbit.org',
    urlPrefix: 'https://microbit.org/teach/lessons/?selected=',
    urlHint: 'Paste a lesson URL from microbit.org',
    subjects: ['MATHEMATICS','SCIENCE','CODING & COMPUTER SCIENCE','SEL & LIFE SKILLS','ARTS & DESIGN']
  },
  clickview: {
    name: 'Clickview Videos', icon: '🎬',
    urlPattern: 'online.clickview.com.au',
    urlPrefix: 'https://online.clickview.com.au/',
    urlHint: 'Add verified ClickView video titles (and optional Wesley share links) from ClickView Australia',
    subjects: ['SCIENCE','SOCIAL STUDIES & HISTORY','LANGUAGE & LITERACY','SEL & LIFE SKILLS','ARTS & DESIGN','MATHEMATICS','DIGITAL CITIZENSHIP','OTHER']
  }
};

// Common subject list for custom libraries
const COMMON_SUBJECTS = ['MATHEMATICS','SCIENCE','LANGUAGE & LITERACY','SOCIAL STUDIES & HISTORY','CODING & COMPUTER SCIENCE','ARTS & DESIGN','SEL & LIFE SKILLS','BUILD CHALLENGES','DIGITAL CITIZENSHIP','OTHER'];

function getLibraryMeta(key){
  return LIBRARIES_META[key] || LIBRARY_DEFAULTS[key] || { name: key, icon: '📚', urlPattern: '', urlPrefix: '', urlHint: 'Paste a lesson URL', subjects: COMMON_SUBJECTS };
}

function getLibraryKeys(){
  // Return all library keys (excluding _meta), with known ones first
  const known = ['minecraft','microbit','clickview'];
  const all = Object.keys(LIBRARIES).filter(k => k !== '_meta' && Array.isArray(LIBRARIES[k]));
  const ordered = known.filter(k => all.includes(k));
  all.forEach(k => { if(!ordered.includes(k)) ordered.push(k); });
  return ordered;
}

// Load libraries.json — tries Drive (if authed), falls back to GitHub Pages, falls back to empty
async function refreshLibrariesFromDrive(){
  try { localStorage.removeItem('dla_libraries_backup'); } catch{}
  LIBRARIES_FILE_ID = null;
  LIBRARIES = {};
  LIBRARIES_META = {};
  TOOL_INVENTORY = { approved: [], banned: [], ageRanges: {} };
  LIBRARIES_READY = false;
  LIBRARIES_LOADED = false;
  LIBRARIES_LOADING_PROMISE = null;
  setStatus('Refreshing libraries from Drive…');
  await ensureLibrariesLoaded(true);
  renderLibraries();
  renderToolInventory();
  if(LIBRARIES_LOADED) setStatus('Libraries refreshed from Drive ✓');
  else setStatus('The lesson libraries could not be loaded. Check your internet connection, then reload the page.', 'error');
}

async function pullLibrariesFromGitHub(){
  const GITHUB_RAW = 'https://raw.githubusercontent.com/wesdlpteam/digital-learning-assistant-v2/main/libraries.json';
  if(!confirm(`This will:\n\n1. Fetch libraries.json from GitHub (${GITHUB_RAW})\n2. Overwrite the Drive copy with whatever GitHub has\n3. Discard any unsaved Studio changes\n\nUse this ONLY if you edited libraries.json directly in GitHub and need those edits back in Drive.\n\nContinue?`)) return;
  
  setStatus('Pulling libraries.json from GitHub…');
  try {
    // Cache-bust the GitHub fetch to avoid CDN staleness
    const url = GITHUB_RAW + '?cb=' + Date.now();
    const r = await fetch(url);
    if(!r.ok) throw new Error(`GitHub returned ${r.status}`);
    const githubData = await r.json();
    if(!githubData || typeof githubData !== 'object') throw new Error('Invalid JSON');
    
    // Summary of what we pulled
    const libKeys = Object.keys(githubData).filter(k => !k.startsWith('_'));
    if(!libKeys.some(k => Array.isArray(githubData[k]) && githubData[k].length)) throw new Error('The GitHub copy has no lessons in it, so nothing was changed');
    const summary = libKeys.map(k => {
      const lessons = githubData[k] || [];
      const withDesc = lessons.filter(l => l && l.desc).length;
      const withUrl = lessons.filter(l => l && l.url).length;
      return `${k}: ${lessons.length} lessons (${withDesc} with descriptions, ${withUrl} with URLs)`;
    }).join('\n');
    
    if(!confirm(`Pulled from GitHub:\n\n${summary}\n\nApply to Drive?`)){
      setStatus('GitHub pull cancelled');
      return;
    }
    
    // Load the GitHub data into memory
    LIBRARIES = {};
    LIBRARIES_META = githubData._meta || {};
    libKeys.forEach(k => { LIBRARIES[k] = githubData[k] || []; });
    loadToolInventoryFromMeta(LIBRARIES_META);
    LIBRARIES_LOADED = librariesHaveLessons();
    
    // Save to Drive (overwrites the Drive copy)
    await saveLibraries();
    
    // Re-render
    renderLibraries();
    renderToolInventory();
    setStatus(`GitHub pull complete ✓ ${libKeys.length} libraries synced to Drive`);
  } catch(e){
    console.error('GitHub pull failed:', e);
    setStatus(`GitHub pull failed: ${e.message}`, 'error');
    alert(`Failed to pull from GitHub:\n${e.message}\n\nCheck that:\n• The file exists at ${GITHUB_RAW}\n• You have internet connection\n• Your edits have been committed to the main branch`);
  }
}

async function loadLibraries(){
  function processLoaded(data){
    if(!data || typeof data !== 'object') return false;
    // Extract meta if present
    if(data._meta && typeof data._meta === 'object'){
      LIBRARIES_META = data._meta;
    }
    // Load persisted Tool Inventory, including editable age ranges, then seed defaults if needed
    loadToolInventoryFromMeta(LIBRARIES_META);
    // Copy lesson arrays
    const cleaned = {};
    Object.keys(data).forEach(k => {
      if(k === '_meta') return;
      if(Array.isArray(data[k])) cleaned[k] = data[k];
    });
    if(Object.keys(cleaned).length === 0) return false;
    LIBRARIES = cleaned;
    // Ensure known keys exist
    if(!LIBRARIES.minecraft) LIBRARIES.minecraft = [];
    if(!LIBRARIES.microbit) LIBRARIES.microbit = [];
    if(!LIBRARIES.clickview) LIBRARIES.clickview = [];
    LIBRARIES_LOADED = librariesHaveLessons();
    return true;
  }

  // Try Drive first — load by canonical file ID (matches gas_backend/Code.js LIBRARIES_JSON_FILE_ID)
  if(DRIVE_TOKEN){
    try {
      LIBRARIES_FILE_ID = '13QhwQsT_GFP8buqhJOVWwdIciwXILKnY';
      const r2 = await fetch(`https://www.googleapis.com/drive/v3/files/${LIBRARIES_FILE_ID}?alt=media&supportsAllDrives=true`,{
        headers:{'Authorization':'Bearer '+DRIVE_TOKEN}
      });
      if(r2.ok){
        const data = await r2.json();
        if(processLoaded(data)){
          const counts = getLibraryKeys().map(k => `${(LIBRARIES[k]||[]).length} ${getLibraryMeta(k).name}`).join(', ');
          console.log(`Libraries loaded from Drive — ${counts}`);
          return;
        }
      }
    } catch(e){ console.log('Libraries Drive load failed, trying GitHub:', e.message); }
  }
  // Fallback: GitHub Pages
  try {
    const r = await fetch(LIBRARIES_GITHUB_URL + '?t=' + Date.now());
    if(r.ok){
      const data = await r.json();
      if(processLoaded(data)){
        const counts = getLibraryKeys().map(k => `${(LIBRARIES[k]||[]).length} ${getLibraryMeta(k).name}`).join(', ');
        console.log(`Libraries loaded from GitHub — ${counts}`);
        return;
      }
    }
  } catch(e){ console.log('Libraries GitHub load failed:', e.message); }
  // Fallback: localStorage
  try {
    const backup = localStorage.getItem('dla_libraries_backup');
    if(backup){
      const data = JSON.parse(backup);
      if(processLoaded(data)){
        const counts = getLibraryKeys().map(k => `${(LIBRARIES[k]||[]).length} ${getLibraryMeta(k).name}`).join(', ');
        console.log(`Libraries restored from local backup — ${counts}`);
        setStatus('Libraries loaded from local backup — reconnect Drive to sync','error');
        return;
      }
    }
  } catch(e){ console.log('Libraries backup load failed:', e.message); }
  console.log('Libraries: using empty defaults');
}

let LIBRARIES_READY = false;
// True only once real libraries have arrived from Drive, the public copy or this browser's backup.
// LIBRARIES_READY is also true after every source has failed, when the libraries are empty.
let LIBRARIES_LOADED = false;
let LIBRARIES_LOADING_PROMISE = null;
function librariesHaveLessons(){
  return Object.keys(LIBRARIES || {}).some(k => k !== '_meta' && Array.isArray(LIBRARIES[k]) && LIBRARIES[k].length);
}
async function ensureLibrariesLoaded(force){
  if(!force && LIBRARIES_READY){
    normaliseToolInventory();
    return librariesHaveLessons();
  }
  if(LIBRARIES_LOADING_PROMISE) return LIBRARIES_LOADING_PROMISE;
  LIBRARIES_LOADING_PROMISE = loadLibraries().then(() => {
    LIBRARIES_READY = true;
    normaliseToolInventory();
    // The dashboard can render before tool age ranges have loaded, leaving the
    // "wrong year level" count stuck at a stale 0. Now that the ranges are
    // ready, redraw it so the count is correct.
    if(typeof renderDashboard === 'function'){ try { renderDashboard(); } catch(e){} }
    return librariesHaveLessons();
  }).catch(e => {
    LIBRARIES_READY = false;
    throw e;
  }).finally(() => {
    LIBRARIES_LOADING_PROMISE = null;
  });
  return LIBRARIES_LOADING_PROMISE;
}
async function ensureLibrariesLoadedForAI(){
  if(librariesHaveLessons() && LIBRARIES_READY) return true;
  setStatus('Loading lesson libraries for AI context…', 'loading');
  return ensureLibrariesLoaded().then((hasLessons) => {
    if(hasLessons){ renderToolInventory?.(); setStatus('Lesson libraries ready for AI ✓'); return true; }
    setStatus('AI ready — no lesson libraries found yet', 'loading'); return false;
  }).catch(e => { console.warn('Library preload failed:', e); setStatus('AI will continue without lesson-library context', 'error'); return false; });
}

// Saving before the libraries have loaded would replace the real ones with an empty set.
// Says so and returns false, so a button can stop before it changes anything.
function librariesCanSave_(){
  if(LIBRARIES_LOADED) return true;
  setStatus('Nothing was saved. The lesson libraries have not loaded.', 'error');
  alert('Nothing was saved.\n\nThe lesson libraries have not loaded, and saving now could replace them with an empty set.\n\nCheck your internet connection, reload the page, then make your change again.');
  return false;
}

// Save libraries.json to Drive (includes _meta)
async function saveLibraries(){
  if(!librariesCanSave_()) throw new Error('the lesson libraries have not loaded');
  // Sync TOOL_INVENTORY into LIBRARIES_META so it persists with libraries.json
  LIBRARIES_META._inventory = serialiseToolInventoryForMeta();
  const saveObj = { _meta: LIBRARIES_META };
  getLibraryKeys().forEach(k => { saveObj[k] = LIBRARIES[k] || []; });

  try { localStorage.setItem('dla_libraries_backup', JSON.stringify(saveObj)); } catch{}

  if(!DRIVE_TOKEN){
    try { DRIVE_TOKEN = await getDriveToken(); } catch{
      alert('⚠ Libraries NOT saved — Drive is disconnected.\n\nYour changes are backed up locally and will sync when Drive reconnects.\n\nClick "reconnect Drive" in the status bar or refresh the page.');
      setStatus('Libraries backed up locally — reconnect Drive to save','error');
      return;
    }
  }
  try {
    if(!LIBRARIES_FILE_ID){
      const createR = await fetch('https://www.googleapis.com/drive/v3/files',{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':'Bearer '+DRIVE_TOKEN},
        body:JSON.stringify({name:'libraries.json', mimeType:'application/json'})
      });
      if(createR.status === 401) throw new Error('Drive token expired');
      const created = await createR.json();
      if(!created.id) throw new Error('Drive file creation failed');
      LIBRARIES_FILE_ID = created.id;
    }
    const saveR = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${LIBRARIES_FILE_ID}?uploadType=media`,{
      method:'PATCH',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+DRIVE_TOKEN},
      body:JSON.stringify(saveObj, null, 2)
    });
    if(saveR.status === 401) throw new Error('Drive token expired');
    if(!saveR.ok) throw new Error(`Drive responded ${saveR.status}`);
    setStatus('Libraries saved to Drive ✓');

    // Auto-sync tool inventory to GAS so auditor/surgeon always use the same lists
    syncToolInventoryToGAS_().catch(err => console.warn('GAS inventory sync failed:', err.message));

  } catch(e){
    if(e.message.includes('expired') || e.message.includes('401')) DRIVE_TOKEN = null;
    alert(`⚠ Libraries save failed: ${e.message}\n\nYour changes are backed up locally. Refresh the page to reconnect Drive.`);
    setStatus('Libraries save failed — backed up locally', 'error');
  }
}

function getLibraryLessons(key){ return LIBRARIES[key] || []; }

// ===== AUTO-SYNC TOOL INVENTORY TO GAS =====
// Pushes the Studio's approved/banned lists to GAS Script Properties
// so the auditor, surgeon, and all GAS-side AI calls use the same lists.
// Called automatically every time saveLibraries() succeeds.
// Merged per-tool affordance notes for the approved list, keyed by lowercase
// tool name. Sent to the backend by syncToolInventoryToGAS_ so the server builds
// its prompts from the SAME notes the Studio shows, instead of its own hardcoded
// copy that silently drifted (Tinkercad circuits, 2026-08-07).
function buildToolNotesForSync_(){
  const out = {};
  const tools = (typeof TOOL_INVENTORY !== 'undefined' && Array.isArray(TOOL_INVENTORY.approved)) ? TOOL_INVENTORY.approved : [];
  for(const t of tools){
    const name = String(t && t.n ? t.n : t || '').trim();
    if(!name) continue;
    let a = null;
    try { a = (typeof getToolAffordance_ === 'function') ? getToolAffordance_(name) : null; } catch(e){ a = null; }
    if(!a && typeof TOOL_AFFORDANCE_NOTES === 'object' && TOOL_AFFORDANCE_NOTES) a = TOOL_AFFORDANCE_NOTES[name.toLowerCase().trim()];
    if(!a) continue;
    const entry = {};
    if(a.is) entry.is = a.is;
    if(a.good) entry.good = a.good;
    if(a.avoid) entry.avoid = a.avoid;
    if(a.realWorld) entry.realWorld = a.realWorld;
    if(Object.keys(entry).length) out[name.toLowerCase().trim()] = entry;
  }
  return out;
}

async function syncToolInventoryToGAS_() {
  if (!SCRIPT_URL) return;
  normaliseToolInventory();
  const body = withGASToken({
    action: 'syncToolInventory',
    approved: TOOL_INVENTORY.approved || [],
    banned: TOOL_INVENTORY.banned || [],
    ageRanges: TOOL_INVENTORY.ageRanges || {},
    // 2026-08-07: the per-tool notes now travel with the list. They used to live
    // ONLY here, so a rule like "Tinkercad is not for circuits" never reached the
    // server -- which is the side that actually writes the lesson ideas. One copy,
    // edited in Tool Inventory, used by both.
    notes: buildToolNotesForSync_()
  });
  try {
    const r = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    });
    const d = await r.json();
    if (d.error) console.warn('GAS inventory sync error:', d.error);
    else console.log('Tool inventory synced to GAS ✓', d.message || '');
  } catch (err) {
    console.warn('GAS inventory sync failed:', err.message);
  }
}

function buildLibraryContext(key){
  const lessons = getLibraryLessons(key);
  const meta = getLibraryMeta(key);
  if(!lessons.length) return `No ${meta.name} lessons have been curated in the Libraries panel yet.`;

  const bySubject = {};
  lessons.forEach(l => {
    const s = l.subject || 'OTHER';
    if(!bySubject[s]) bySubject[s] = [];
    const notes = (l.teaching_notes || '').trim();
    const notesLine = notes ? `\n    Teaching notes: ${notes}` : '';
    bySubject[s].push(`- ${l.title} (${l.desc || 'no description'}; ages ${l.ages})${l.url ? ' URL: '+l.url : ''}${notesLine}`);
  });
  const sections = Object.entries(bySubject)
    .map(([s, lines]) => `${s}:\n${lines.join('\n')}`)
    .join('\n\n');

  if(key === 'minecraft'){
    return `${meta.name.toUpperCase()} — VERIFIED LESSON LIBRARY (${lessons.length} lessons):
Use the verified lessons below when there is a genuine content match. Do NOT force a lesson just because it is in the library. Do NOT create original Minecraft Education build/challenge ideas, fake lesson titles, or fake URLs.

AGE GATING FOR VERIFIED LESSONS: Each lesson has a minimum age. Match against Australian year levels:
  Prep = ages 5-6 | Year 1 = 6-7 | Year 2 = 7-8 | Year 3 = 8-9 | Year 4 = 9-10 | Year 5 = 10-11 | Year 6 = 11-12
  "ages 5+" = all year levels | "ages 8+" = Year 3+ only | "ages 10+" = Year 5+ only | "ages 11+" = Year 6 only
  NEVER propose a verified lesson for a year level below its minimum age.

LESSON-FIT HARD RULE: If a verified lesson is mainly mathematics/measurement (for example Area and Volume), only use it for units that genuinely involve mathematics, measurement, geometry, spatial design, scale, mapping or data. Do not force maths-only lessons into identity, wellbeing, empathy, culture, change or relationship units.

VERIFIED LESSONS AVAILABLE:
${sections}

When suggesting ${meta.name}, use tool name "${meta.name}" and include the lesson's URL from the list above directly in the description.`;
  }

  return `${meta.name.toUpperCase()} — VERIFIED LESSON LIBRARY (${lessons.length} lessons):
IMPORTANT: ONLY propose lessons from the list below. Do NOT invent or guess lesson titles — every title here has been verified. If no lesson below connects to a unit, do not force a match — skip that entry.

AGE GATING (HARD RULE): Each lesson has a minimum age. Match against Australian year levels:
  Prep = ages 5-6 | Year 1 = 6-7 | Year 2 = 7-8 | Year 3 = 8-9 | Year 4 = 9-10 | Year 5 = 10-11 | Year 6 = 11-12
  "ages 5+" = all year levels | "ages 8+" = Year 3+ only | "ages 10+" = Year 5+ only | "ages 11+" = Year 6 only
  NEVER propose a lesson for a year level below its minimum age.

${sections}

When suggesting ${meta.name}, use tool name "${meta.name}" and include the lesson's URL from the list above directly in the description. Do NOT tell teachers to search the website — give them the direct link.`;
}

// Compact version for Bulk AI opportunity scans. Prevents OpenAI TPM/request-size errors
// when a lesson library (for example Micro:bit with 20+ lessons) is scanned against many units.
function buildLibraryContextCompact(key){
  const lessons = getLibraryLessons(key);
  const meta = getLibraryMeta(key);
  if(!lessons.length) return `No ${meta.name} lessons have been curated in the Libraries panel yet.`;
  const lines = lessons.map(l => {
    const bits = [
      `- ${l.title}`,
      l.subject ? `subject ${l.subject}` : '',
      l.ages ? `ages ${l.ages}` : '',
      l.desc ? compactForPrompt(l.desc, 95) : '',
      l.teaching_notes ? `notes ${compactForPrompt(l.teaching_notes, 140)}` : '',
      l.url ? `URL: ${l.url}` : ''
    ].filter(Boolean);
    return bits.join(' | ');
  }).join('\n');
  if(key === 'minecraft'){
    return `${meta.name.toUpperCase()} — Reference library (${lessons.length} lessons available):
The verified Minecraft Education lessons below are a STARTING POINT, not a hard constraint. You may propose original classroom-Minecraft activities that genuinely fit the unit's central idea and lines of inquiry — students don't have to follow a published lesson. If you DO reference a verified lesson, use its real title and URL (do not invent titles or URLs), and avoid maths-only lessons like Area and Volume unless the unit involves maths/measurement/spatial design. Respect each lesson's age range where mentioned.
${lines}`;
  }
  return `${meta.name.toUpperCase()} — VERIFIED LESSON LIBRARY (${lessons.length} lessons):\nUse ONLY these verified lessons. Do NOT invent lesson titles. Respect lesson age ranges. Include the lesson URL in the description.\n${lines}`;
}

// ============================================================================
// 2026-11-30: New Websites Review Queue UI (rendered in #website-queue-section)
// ============================================================================
function safeQueueUrl_(rawUrl){
  const s = String(rawUrl || '').trim();
  if(!s) return '';
  try{
    const parsed = new URL(s);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') ? parsed.href : '';
  }catch(e){
    return /^https?:\/\//i.test(s) ? s : '';
  }
}

let WEBSITE_QUEUE = {
  items: [],
  filter: 'pending',
  loading: false,
  error: '',
  loadedOnce: false,
  showAddForm: false
};

function renderWebsiteQueueHtml_(items, filter){
  const list = Array.isArray(items) ? items : [];
  const activeFilter = filter || 'pending';
  const counts = {
    pending: list.filter(it => it && it.status === 'pending').length,
    approved: list.filter(it => it && it.status === 'approved').length,
    rejected: list.filter(it => it && it.status === 'rejected').length,
    all: list.length
  };
  const visible = activeFilter === 'all'
    ? list
    : list.filter(it => it && it.status === activeFilter);

  const filterBtn = (key, label) => {
    const active = activeFilter === key;
    return `<button onclick="setWebsiteQueueFilter('${key}')" style="padding:5px 11px;border-radius:99px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;border:1px solid ${active ? 'var(--mint)' : 'var(--border)'};background:${active ? 'rgba(110,231,183,.14)' : 'transparent'};color:${active ? 'var(--mint)' : 'var(--dim)'}">${esc(label)} (${counts[key] || 0})</button>`;
  };

  const rowsHtml = !visible.length
    ? `<div style="padding:14px;border:1px dashed var(--border);border-radius:10px;color:var(--dim);font-size:12px">${WEBSITE_QUEUE.loading ? 'Loading review queue…' : `No ${activeFilter === 'all' ? '' : activeFilter + ' '}website candidates in this view.`}</div>`
    : visible.map(item => {
        const href = safeQueueUrl_(item.url);
        const statusColor = item.status === 'approved' ? '#34d399' : item.status === 'rejected' ? '#f87171' : '#fbbf24';
        const loginBadge = item.noStudentLogin === false
          ? '<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:99px;background:rgba(248,113,113,.14);color:#fca5a5;border:1px solid rgba(248,113,113,.3)">Check login</span>'
          : '<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:99px;background:rgba(52,211,153,.14);color:#6ee7b7;border:1px solid rgba(52,211,153,.3)">No login needed</span>';
        const statusBadge = `<span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;padding:2px 8px;border-radius:99px;border:1px solid ${statusColor};color:${statusColor}">${esc(item.status || 'pending')}</span>`;
        const linkHtml = href
          ? `<a href="${esc(href)}" target="_blank" rel="noopener" style="font-size:11px;color:var(--mint);text-decoration:none;word-break:break-all">${esc(href)} ↗</a>`
          : `<span style="font-size:11px;color:#f87171">Invalid or unsafe URL omitted</span>`;
        const unitMeta = item.suggestedForUnit
          ? `<div style="font-size:11px;color:var(--dim);margin-top:4px">Suggested for: <strong style="color:var(--text)">${esc(item.suggestedForUnit)}</strong></div>`
          : '';
        const rejectNote = item.status === 'rejected' && item.rejectionReason
          ? `<div style="font-size:11px;color:#fca5a5;margin-top:4px">Reason: ${esc(item.rejectionReason)}</div>`
          : '';
        const actions = item.status === 'pending'
          ? `<div style="display:flex;gap:6px;flex-shrink:0;align-items:center">
              <button class="btn-sm" style="border-color:#34d399;color:#34d399;font-weight:700" onclick="decideWebsiteQueueItem('${esc(item.id)}','approved')">Approve</button>
              <button class="btn-sm" style="border-color:#f87171;color:#f87171;font-weight:700" onclick="decideWebsiteQueueItem('${esc(item.id)}','rejected')">Reject</button>
            </div>`
          : `<div style="display:flex;gap:6px;flex-shrink:0;align-items:center">
              <button class="btn-sm" onclick="decideWebsiteQueueItem('${esc(item.id)}','pending')" title="Move back to pending review">Reopen</button>
            </div>`;
        return `<div style="background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:12px 14px;margin-bottom:8px;display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap">
          <div style="flex:1;min-width:240px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
              <strong style="font-size:13px;color:#fff">${esc(item.name || 'Untitled website')}</strong>
              ${loginBadge}
              ${statusBadge}
            </div>
            <div style="margin-bottom:6px">${linkHtml}</div>
            ${item.whyValuable ? `<div style="font-size:12px;color:var(--text);line-height:1.45">${esc(item.whyValuable)}</div>` : ''}
            ${unitMeta}
            ${rejectNote}
          </div>
          ${actions}
        </div>`;
      }).join('');

  const addFormHtml = WEBSITE_QUEUE.showAddForm
    ? `<div style="background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:12px 14px;margin-bottom:12px;display:grid;gap:8px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <input id="wq-add-name" placeholder="Website name (e.g. CS Unplugged)" style="padding:8px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:12px;font-family:inherit">
          <input id="wq-add-url" placeholder="https://..." style="padding:8px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:12px;font-family:inherit">
        </div>
        <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:8px">
          <input id="wq-add-why" placeholder="Why is this valuable for Wesley PYP teachers?" style="padding:8px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:12px;font-family:inherit">
          <input id="wq-add-unit" placeholder="Suggested unit (optional)" style="padding:8px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:12px;font-family:inherit">
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--dim);cursor:pointer">
            <input id="wq-add-nologin" type="checkbox" checked> No individual student login required
          </label>
          <div style="display:flex;gap:8px">
            <button class="btn-sm" onclick="toggleAddWebsiteForm(false)">Cancel</button>
            <button class="btn-pri" style="padding:6px 12px;font-size:12px" onclick="submitNewWebsiteCandidate()">Add to queue</button>
          </div>
        </div>
      </div>`
    : '';

  const errHtml = WEBSITE_QUEUE.error
    ? `<div style="font-size:11px;color:#fca5a5;margin-bottom:8px">${esc(WEBSITE_QUEUE.error)}</div>`
    : '';

  return `<div class="card" style="padding:16px 18px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px">
      <div>
        <div style="font-size:15px;font-weight:800;color:#fff">New Websites Review Queue</div>
        <div style="font-size:12px;color:var(--dim);margin-top:2px">Free educational sites surfaced during lesson refresh or added by coordinators. Approve vetted sites or reject unsuitable ones.</div>
      </div>
      <div style="display:flex;gap:6px;align-items:center">
        <button class="btn-sm" onclick="toggleAddWebsiteForm()">+ Add website</button>
        <button class="btn-sm" onclick="loadWebsiteQueue()" title="Reload queue from Drive">↻ Refresh</button>
      </div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
      ${filterBtn('pending', 'Pending')}
      ${filterBtn('approved', 'Approved')}
      ${filterBtn('rejected', 'Rejected')}
      ${filterBtn('all', 'All')}
    </div>
    ${errHtml}
    ${addFormHtml}
    ${rowsHtml}
  </div>`;
}

function renderWebsiteQueue(){
  const host = document.getElementById('website-queue-section');
  if(!host) return;
  host.innerHTML = renderWebsiteQueueHtml_(WEBSITE_QUEUE.items, WEBSITE_QUEUE.filter);
  if(!WEBSITE_QUEUE.loadedOnce && !WEBSITE_QUEUE.loading && typeof loadWebsiteQueue === 'function'){
    WEBSITE_QUEUE.loadedOnce = true;
    loadWebsiteQueue();
  }
}

function setWebsiteQueueFilter(nextFilter){
  WEBSITE_QUEUE.filter = nextFilter || 'pending';
  renderWebsiteQueue();
}

function toggleAddWebsiteForm(force){
  WEBSITE_QUEUE.showAddForm = typeof force === 'boolean' ? force : !WEBSITE_QUEUE.showAddForm;
  renderWebsiteQueue();
}

async function loadWebsiteQueue(){
  WEBSITE_QUEUE.loading = true;
  WEBSITE_QUEUE.error = '';
  const host = document.getElementById('website-queue-section');
  if(host) host.innerHTML = renderWebsiteQueueHtml_(WEBSITE_QUEUE.items, WEBSITE_QUEUE.filter);
  try{
    const resp = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(withGASToken({ action: 'websitequeuelist' }))
    });
    const res = await resp.json();
    if(res && res.error) throw new Error(res.reason || res.error);
    WEBSITE_QUEUE.items = Array.isArray(res && res.items) ? res.items : [];
  }catch(err){
    WEBSITE_QUEUE.error = 'Could not load website review queue: ' + ((err && err.message) || err);
  }finally{
    WEBSITE_QUEUE.loading = false;
    WEBSITE_QUEUE.loadedOnce = true;
    if(document.getElementById('website-queue-section')){
      document.getElementById('website-queue-section').innerHTML = renderWebsiteQueueHtml_(WEBSITE_QUEUE.items, WEBSITE_QUEUE.filter);
    }
  }
}

async function decideWebsiteQueueItem(id, status){
  let reason = '';
  if(status === 'rejected' && typeof window !== 'undefined' && typeof window.prompt === 'function'){
    const typed = window.prompt('Optional reason for rejecting this website (leave blank if none):', '');
    if(typed === null) return;
    reason = String(typed || '').trim();
  }
  const idx = WEBSITE_QUEUE.items.findIndex(it => it && it.id === id);
  const prev = idx !== -1 ? Object.assign({}, WEBSITE_QUEUE.items[idx]) : null;
  if(idx !== -1){
    WEBSITE_QUEUE.items[idx] = Object.assign({}, WEBSITE_QUEUE.items[idx], {
      status: status,
      rejectionReason: status === 'rejected' ? reason : ''
    });
    renderWebsiteQueue();
  }
  try{
    const resp = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(withGASToken({ action: 'websitequeuedecide', id, status, rejectionReason: reason }))
    });
    const res = await resp.json();
    if(res && res.error) throw new Error(res.reason || res.error);
    if(res && res.item && idx !== -1) WEBSITE_QUEUE.items[idx] = res.item;
    setStatus(`Website marked ${status}`);
  }catch(err){
    if(prev && idx !== -1) WEBSITE_QUEUE.items[idx] = prev;
    WEBSITE_QUEUE.error = 'Could not update website status: ' + ((err && err.message) || err);
    setStatus('Website review update failed', 'error');
  }
  renderWebsiteQueue();
}

async function submitNewWebsiteCandidate(){
  const name = (document.getElementById('wq-add-name')?.value || '').trim();
  const rawUrl = (document.getElementById('wq-add-url')?.value || '').trim();
  const whyValuable = (document.getElementById('wq-add-why')?.value || '').trim();
  const suggestedForUnit = (document.getElementById('wq-add-unit')?.value || '').trim();
  const noStudentLogin = !!document.getElementById('wq-add-nologin')?.checked;
  const url = safeQueueUrl_(rawUrl);
  if(!name || !url){
    WEBSITE_QUEUE.error = 'Enter a website name and a valid https:// or http:// URL.';
    renderWebsiteQueue();
    return;
  }
  WEBSITE_QUEUE.error = '';
  try{
    const resp = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(withGASToken({
        action: 'websitequeueadd',
        item: { name, url, whyValuable, suggestedForUnit, noStudentLogin, status: 'pending' }
      }))
    });
    const res = await resp.json();
    if(res && res.error) throw new Error(res.reason || res.error);
    if(Array.isArray(res && res.items)) WEBSITE_QUEUE.items = res.items;
    WEBSITE_QUEUE.showAddForm = false;
    setStatus('Website added to review queue');
  }catch(err){
    WEBSITE_QUEUE.error = 'Could not add website: ' + ((err && err.message) || err);
  }
  renderWebsiteQueue();
}
