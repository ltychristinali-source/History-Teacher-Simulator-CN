/* 实习周（Placement Weeks）：纯规则引擎（不含 DOM）。浏览器中为全局 Engine，Node 中为 module.exports。 */
(function (root) {
  'use strict';

  const VARS = ['i', 'r', 'k', 't', 'v'];
  const LABEL = { i: '兴趣', r: '融洽度', k: '知识', t: '思维', v: '现实关联' };
  const HIDDEN = ['k', 't', 'v'];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r1 = (x) => Math.round(x * 10) / 10;

  function rnd(S) {
    S.seed = (Math.imul(S.seed, 1664525) + 1013904223) >>> 0;
    return S.seed / 4294967296;
  }

  const TOTAL_BLOCKS = 14, LESSON_BLOCKS = 2, ADMIN_BLOCKS = 2, MAX_OVERTIME = 4;

  const WEEKS = [
    { n: 1, title: '1492年之前', sub: '地理大发现及其背景', type: '叙事型背景课',
      openings: { question: '“这是一幅1490年的世界地图。缺了什么？水手们以为大海的那一头有什么？”', story: '从一位在里斯本（Lisbon）的热那亚（Genoa）水手讲起：他四处搜集领航员口中关于风向和大西洋岛屿的故事。', straight: '点明目标：课末你能描述1490年的西班牙（Spain）、葡萄牙（Portugal）与大西洋世界。' },
      brief: '你的第一节课。学生几乎一无所知。教学目标：帮他们建立一幅共同的图景，能够描述哥伦布（Columbus）出发之前的西班牙、葡萄牙与大西洋世界。' },
    { n: 2, title: '为什么向西航行？', sub: '远航的成因', type: '因果分析课',
      openings: { question: '“西班牙刚打完一场长仗，手头很紧。为什么要资助一个外乡人的冒险计划？”', story: '从哥伦布在宫廷里苦等多年讲起，直到一位王室顾问改变了伊莎贝拉女王（Queen Isabella）的心意。', straight: '点明目标：解释各种动机，再把它们归入“上帝、黄金与荣耀”（God, gold and glory）。' },
      brief: '今天学生要解释西班牙为什么支持哥伦布。历史思维（historical thinking）从因果分析开始真正发挥作用。' },
    { n: 3, title: '航行与相遇', sub: '登陆之后发生了什么', type: '事件叙事课',
      openings: { question: '“你站在1492年10月的海滩上。你看到了什么？又是谁在向我们讲述这一切？”', story: '从第一次登陆讲起，借助船上的航海日志，再问：岸上的人可能看到了什么？', straight: '点明目标：梳理几次航行，并追踪随之跨越大洋的植物、动物与疾病。' },
      brief: '一节故事丰富的课：几次航行、最初的相遇，以及植物、动物和疾病的流动。' },
    { n: 4, title: '赢家与输家', sub: '哥伦布大交换（Columbian Exchange）的后果', type: '评价与价值争议课',
      openings: { question: '“谁从哥伦布大交换（Columbian Exchange）中获益？又是谁付出了代价？”', story: '把一位甘蔗种植园的劳工、一位安第斯（Andes）的土豆农民和一位西班牙白银商人并排放在一起。', straight: '点明目标：权衡得失，再论证你自己的判断。' },
      brief: '最难的一节课：学生要权衡谁得益、谁受损，以及我们如何评判。答案本身有争议，所以班级既需要证据，也需要一个可以放心争论的环境。' }
  ];

  const ASSETS = {
    base:       { name: '读课本和教师用书', cost: 1,   blurb: '稳妥扎实地打好内容基础。' },
    depth:      { name: '读学术论文', cost: 3,   blurb: '内容知识很深。很慢，但能提升你自己的技能。', skill: 0.6 },
    sources:    { name: '准备教科书之外的史料', cost: 2,   blurb: '让史料探究和史料分析题发挥全部威力。' },
    guide:      { name: '阅读教学参考、教辅书', cost: 1, blurb: '帮你预判学生会在哪里卡住。' },
    slides_pub: { name: '直接用出版社现成的幻灯片', cost: 0.5, blurb: '几乎不费力。与你班级的契合度低。' },
    slides_web: { name: '从网络下载同行幻灯片', cost: 1.5, blurb: '素材很多，质量参差。可以勉强代替史料。' },
    design:     { name: '自己设计历史戏剧、历史辩论、小组讨论活动', cost: 2,   blurb: '与班级最契合。还会给你角色分工、任务和备用方案。' }
  };
  const CONTENT_ASSETS = ['base', 'depth', 'slides_pub', 'slides_web', 'design'];

  const NOTES = {
    retrieval: '提取练习（Retrieval practice，Roediger 与 Karpicke，2006）：主动回忆比重复阅读更能巩固记忆。但低风险的回忆多半只能暴露事实掌握情况，看不出理解程度。',
    cogload: '认知负荷（Cognitive load）：新手面对清晰的路线图、一次只讲一个想法时表现更好。长时间同一种输入会让安静的学生掉队。',
    situational: '情境兴趣（Situational interest，Hidi 与 Renninger）可以被游戏和谜题迅速激发，但如果不和内容与个人意义挂钩，很快就会消退。公开排行榜还可能打击成绩较弱的学生。',
    scaffolding: '支架式教学（Scaffolding，Wood、Bruner 与 Ross，1976）：高于学生当前水平的任务需要结构和支持，否则他们会停滞不前。',
    sourcing: '历史思维（Historical thinking，例如 Wineburg）：溯源、互证、情境化地解读证据都是可以教的，但需要好的材料、充分的准备和教师的示范。',
    feedback: '反馈（Feedback，Hattie 与 Timperley，2007）：指出如何改进的评语，比单纯的分数或范文更有用。但详细评语会占用教师的时间。',
    discussion: '对话式教学（Dialogic talk）需要有东西可谈。学生什么都不知道时就讨论，往往原地打转。',
    roleplay: '角色扮演（Role play）可以培养共情与换位思考，但没有证据支撑时，它可能把编造的“事实”固化下来，还会让害羞的学生难堪。',
    participation: '结构化的小组分工（Structured group roles）可以减少搭便车，帮助安静的学生参与。开放式讨论则偏向自信的少数人。',
    media: '电影和纪录片都是一种诠释。如果没有观看任务或批判性的引导，学生会把故事和偏见一起吸收。',
    slides: '照着现成幻灯片念，很少契合你的班级。根据学生调整材料，比材料的数量重要得多。',
    debate: '课堂辩论（Classroom debate）：辩论能训练论证与换位思考，但需要证据作支撑，否则容易沦为各执一词；安静的学生也容易被边缘化。',
    workload: '工作负荷与身心健康（Workload and wellbeing）：长期加班会降低教学质量，也是新教师早早离开这一行的主要原因。',
    safeguarding: '学生保护（Safeguarding）：学校里的每一位成年人都必须通过指定流程及时上报学生的福利隐患。这从不是可选项，也从来不该由你自己去调查。',
    assessment: '形成性评价（Formative assessment）让你获得调整教学的信息，但任务决定你能看到什么。回忆类任务显示知识，推理类任务显示思维，而自信的学生可能让整个班级看起来比实际更好。',
    homework: '作业类型会塑造学生对“历史是什么”的看法。反复布置回忆类作业，会让他们对这门学科的看法越来越窄。',
    project: '真实情境任务（Authentic tasks）能把历史与当下联系起来，但会拉大家庭资源的差距。要搭好支架，并把评价标准讲清楚。',
    novelty: '反复使用同一种活动，会降低它的新鲜感效应（Novelty effect）。兴奋感的峰值消退得很快；持久的兴趣需要有意义且多样的参与。',
    depth: '学科知识（Subject knowledge）：广泛阅读让你能解释成因、回答追问，并把一节课的各个部分串起来。',
    unprepared: '备课（Preparation）：哪怕只有一个基本计划，也会改变一节课的感觉。学生很快就能察觉老师是在凭薄弱的知识临场发挥。',
    behaviour: '课堂行为（Behaviour）：轻度的捣乱放任不管，往往会蔓延；平静的私下谈话通常比转交给上级更能修复问题。',
    parent: '家校沟通（Communication with parents）：及时、礼貌的回复和导师的支持能保护关系，而且没有哪位实习教师需要独自处理投诉。',
    tech: '应急预案（Contingency planning）：技术总会出故障。准备一个不需要屏幕的备用活动，是基本的职业习惯。',
    creative: '有新意而无内容（Novelty without content）：一节全是巧妙活动的课，可能让学习脱胎换骨，也可能彻底翻车。没有扎实的学科知识作锚，结果全凭运气。内容知识才是把创意变成学习的东西。',
    roadmap: '再说认知负荷（Cognitive load）：尽早讲明目标和结构，对新手和吃力的学生有帮助，但对自信、活跃的学生来说可能显得平淡。'
  };

  /* ---------- line helper ---------- */
  function L(text, d, tone, note, extra) {
    return { text: text, d: d || {}, tone: tone || 'info', note: note || null, extra: extra || null };
  }

  /* ---------- options ---------- */
  const O = {};
  function def(o) { o.topic = o.topic || [1, 1, 1, 1]; o.energy = o.energy || 0; o.prep = o.prep || 0; o.mark = o.mark || 0; O[o.id] = o; }

  // Openings
  def({ id: 'question', cat: 'opening', name: '一个引人入胜的问题', blurb: '“今天晚饭的食材里，有多少来自美洲？”',
    d: { i: 2, t: 1, v: 1 }, prep: 0.5,
    fx(c) {
      const o = [];
      if (c.has('depth') || c.has('design')) o.push(L('你在课末回到开场的问题，学生看到整节课是连成一体的。', { t: 1 }, 'good', 'depth'));
      if (c.w === 4) o.push(L('开放性问题很适合有争议的话题。', { t: 1 }, 'good'));
      if (c.skill < 3 && !c.has('guide') && !c.has('design')) o.push(L('这个问题冷启动很难回答。开场拖沓，挤占了课堂时间。', { r: -1 }, 'bad', 'scaffolding', { halfSlot: true }));
      return o;
    } });
  def({ id: 'story', cat: 'opening', name: '一个案例或故事', blurb: '从一位水手、女王的顾问或一位原住民（Indigenous）见证者讲起。',
    d: { i: 2, r: 1, k: 1 }, prep: 1,
    fx(c) {
      const o = [];
      if (c.has('sources')) o.push(L('你用一份真实史料来构建故事，它成了探究中的第一份文本。', {}, 'good', 'sourcing', { sourceBonus: true }));
      else if (c.has('slides_web') && !c.has('depth')) o.push(L('从网站上摘来的一个细节是错的，还被一位学生当场指了出来。', { r: -1 }, 'bad', 'slides'));
      const consolidates = c.plan.slots.some(function (s) { return s === 'lecture' || s === 'discussion'; });
      if (!consolidates) o.push(L('学生记住了故事，却说不清它如何串在一起。', { k: -1 }, 'bad', 'cogload'));
      return o;
    } });
  def({ id: 'straight', cat: 'opening', name: '开门见山', blurb: '先讲明目标和提纲，然后开始。',
    d: { i: -1, k: 2, t: 1 }, prep: 0,
    fx(c) {
      const o = [];
      if (c.plan.slots[0] === 'lecture') o.push(L('路线图让讲授更容易跟上。', { k: 1 }, 'good', 'roadmap'));
      if (c.comp.weak > 0.33) o.push(L('吃力的学生喜欢提前知道接下来要发生什么。', { k: 1 }, 'good', 'roadmap'));
      if (c.comp.active > 0.4) o.push(L('比较活跃的学生觉得太平淡。', { i: -1 }, 'bad', 'roadmap'));
      if ((c.S.usage.straight || []).length >= 2) o.push(L('连着三次平淡的开场。兴趣在下滑。', { i: -1 }, 'bad', 'novelty'));
      return o;
    } });

  // Classroom activities
  def({ id: 'lecture', cat: 'slot', name: '教师讲授', blurb: '清楚、有条理地讲明白。',
    d: { i: -1, k: 3 }, energy: 0.5, topic: [1, 0.9, 1, 0.8],
    fx(c) {
      const o = [];
      if (c.has('slides_pub') && !c.has('base') && !c.has('design') && !c.has('depth')) o.push(L('你基本上是在照着出版社的幻灯片念。学生看得出来。', { k: -1, r: -1 }, 'bad', 'slides'));
      if (c.uses >= 1) o.push(L('第二段老师一直讲。比较安静的学生开始走神。', { i: -1 }, 'bad', 'cogload'));
      if (c.has('depth')) o.push(L('你更广的阅读让你能解释成因，也能应对课上的旁支提问。', { t: 1, r: 1 }, 'good', 'depth'));
      return o;
    } });
  def({ id: 'sources', cat: 'slot', name: '史料探究', blurb: '学生审视原始证据。',
    d: { k: 1, t: 3, v: 1 }, energy: 1, topic: [0.8, 1.2, 1, 1.1],
    requires(a) { return a.has('sources') || a.has('slides_web'); }, needShort: '需要史料', needLabel: '需要准备史料（或下载网络幻灯片）',
    mult(c) { return (!c.has('sources') && c.has('slides_web')) ? 0.5 : 1; },
    fx(c) {
      const o = [];
      const webOnly = !c.has('sources') && c.has('slides_web');
      if (webOnly) o.push(L('摘录来自网络：质量参差，出处交代得很薄。', {}, 'bad', 'sourcing'));
      if (c.comp.weak > 0.35 && !c.has('guide')) o.push(L('文本对一部分学生来说太难，他们放弃了。', { i: -1, r: -1 }, 'bad', 'scaffolding'));
      const scaffold = c.prev.some(function (x) { return x === 'lecture' || x === 'video'; }) || c.openingId === 'story';
      if (!scaffold) o.push(L('学生是“冷启动”接触材料的，只是扫了一眼。', { t: -1 }, 'bad', 'sourcing'));
      if (c.has('depth')) o.push(L('你示范了该问：谁写的、为什么写、写给谁看。', { t: 1 }, 'good', 'sourcing'));
      if (c.flags.sourceBonus) o.push(L('开场故事里的那份史料，为探究提供了锚点。', { t: 1 }, 'good', 'sourcing'));
      return o;
    } });
  def({ id: 'video', cat: 'slot', name: '影片片段', blurb: '一段纪录片或动画节选。',
    d: { i: 1, r: 1, k: 1, v: 1 }, prep: 0.5, topic: [1, 1, 1.2, 0.9], tech: true,
    fx(c) {
      const o = [];
      if (c.has('design') || c.has('guide')) o.push(L('一项观看任务让学生带着目的去看。', { k: 1 }, 'good', 'media'));
      else o.push(L('没有观看任务。学生看了，乐了，忘了。', { k: -1 }, 'bad', 'media'));
      if (c.w >= 3 && !c.has('depth') && !c.has('sources')) o.push(L('影片一边倒的叙事无人质疑，就这样留在了学生脑子里。', { t: -1 }, 'bad', 'media'));
      if (c.has('depth')) o.push(L('你暂停片段，问这是谁的故事。', { t: 1 }, 'good', 'media'));
      if (c.techHit) o.push(L('片段一直在缓冲，注意力散了。', {}, 'bad', 'tech'));
      return o;
    } });
  def({ id: 'discussion', cat: 'slot', name: '小组讨论', blurb: '分成小组，围绕一个问题争论。',
    d: { i: 1, r: 1, t: 2, v: 1 }, prep: 1, energy: 1, topic: [0.8, 1.2, 0.9, 1.3],
    requires(a) { return a.has('design'); }, needShort: '需先设计活动', needLabel: '需要先在备课中设计活动材料',
    fx(c) {
      const o = [];
      const scaffolded = c.prev.some(function (x) { return x === 'lecture' || x === 'sources' || x === 'video'; }) || c.openingId === 'story';
      if (scaffolded) o.push(L('前面的输入让学生有了可以争论的东西。', { t: 1 }, 'good', 'discussion'));
      else if (c.W.k < 4) o.push(L('学生可说的太少，讨论原地打转。', { t: -1 }, 'bad', 'discussion'));
      if (c.has('design')) o.push(L('每个小组里的角色分工把比较安静的学生拉了进来。', { r: 1 }, 'good', 'participation'));
      else if (c.comp.quiet > 0.33) o.push(L('总是那几个人在说话。', { r: -1 }, 'bad', 'participation'));
      if (c.size >= 28 && !c.has('design')) o.push(L('六七个人一组，有人被藏了起来，几乎不开口。', { r: -1 }, 'bad', 'participation'));
      if (c.size <= 15) o.push(L('小班里每个学生都得发言，想法一个接一个地生长。', { t: 1 }, 'good', 'discussion'));
      return o;
    } });
  def({ id: 'roleplay', cat: 'slot', name: '角色扮演（历史戏剧）', blurb: '王室、水手、原住民（Indigenous）首领：每人演一个角色。',
    d: { i: 2, r: 1, t: 1, v: 1 }, prep: 2, energy: 2, topic: [0.5, 0.8, 1, 1.5],
    requires(a) { return a.has('design'); }, needShort: '需先设计活动', needLabel: '需要先在备课中设计活动材料',
    fx(c) {
      const o = [];
      if (c.has('sources')) o.push(L('以史料为依据的台词，让角色扮演不至于胡编。', { t: 1 }, 'good', 'roleplay'));
      else if (c.skill < 4 && !c.has('design')) o.push(L('编出来的细节变成了“事实”。', { k: -1 }, 'bad', 'roleplay'));
      if (c.comp.quiet > 0.33 && !c.has('design')) o.push(L('有些学生被推上台，缩成一团。', { r: -1 }, 'bad', 'participation'));
      if (c.w === 4) o.push(L('权衡王室、水手与原住民（Indigenous peoples）的立场，把当下带进了教室。', { v: 2 }, 'good', 'roleplay'));
      if (c.w === 1) o.push(L('在背景课上搞角色扮演，显得很牵强。', {}, 'bad', 'roleplay'));
      if (c.size >= 28 && !c.has('design')) o.push(L('三十个学生一起上，噪音飙升，场面失控。', { r: -1 }, 'bad', 'roleplay'));
      if (c.size <= 15) o.push(L('阵容小，每个人都有角色。', { r: 1 }, 'good', 'participation'));
      return o;
    } });

  def({ id: 'debate', cat: 'slot', name: '历史辩论', blurb: '分成正反两方，用证据为立场辩护。',
    d: { i: 1, r: 0.5, t: 2.5, v: 1 }, prep: 2, energy: 2, topic: [0.4, 1, 0.9, 1.5],
    requires(a) { return a.has('design'); }, needShort: '需先设计活动', needLabel: '需要先在备课中设计活动材料',
    fx(c) {
      const o = [];
      if (c.has('sources')) o.push(L('辩词以史料为据，论证扎实。', { t: 1 }, 'good', 'debate'));
      else if (c.skill < 4) o.push(L('双方各执一词，却拿不出证据，辩论变成了吵架。', { t: -1 }, 'bad', 'debate'));
      if (c.comp.quiet > 0.33) o.push(L('安静的学生插不上嘴，辩论被几个人垄断。', { r: -1 }, 'bad', 'participation'));
      if (c.w === 4) o.push(L('辩论得失与价值，正中本课的核心。', { v: 1, t: 1 }, 'good', 'debate'));
      if (c.w === 1) o.push(L('在背景课上辩论，显得很牵强。', {}, 'bad', 'debate'));
      if (c.size >= 28) o.push(L('三十个人一起辩，场面容易失控。', { r: -1 }, 'bad', 'debate'));
      if (c.size <= 15) o.push(L('小班辩论，每个人都得表态。', { t: 1 }, 'good', 'debate'));
      return o;
    } });

  // In-lesson assessment
  def({ id: 'quiz', cat: 'slot', name: '小测验', blurb: '纸上十道题。显示学生到底知道什么。',
    d: { i: -1, k: 2 }, mark: 0.2, reveals: [{ v: 'k', noise: 0 }], assess: true,
    fx(c) {
      const o = [];
      if (c.prevId === 'lecture' || c.prevId === 'video') o.push(L('教完立刻提取，能强化记忆。', { k: 1 }, 'good', 'retrieval'));
      if (c.comp.weak > 0.35) o.push(L('低分让吃力的学生很受伤。', { i: -1 }, 'bad', 'assessment'));
      o.push(L('你现在清楚地看到全班记住了什么。但这很少告诉你他们的思考。', {}, 'info', 'assessment'));
      return o;
    } });
  def({ id: 'kahoot', cat: 'slot', name: 'Kahoot 抢答测验', blurb: '节奏快、有竞争，顺便看看学生记住了多少。',
    d: { i: 2, r: 1, k: 1 }, prep: 0.5, topic: [1, 0.8, 1, 0.7], tech: true, reveals: [{ v: 'k', noise: 1 }], assess: true,
    fx(c) {
      const o = [];
      if (c.prevId === 'lecture') o.push(L('讲授之后紧接着测验，让知识点记得更牢。', { k: 1 }, 'good', 'retrieval'));
      if (c.has('guide')) o.push(L('你的题目对准了真正的误解，所以学生必须动脑。', { t: 1 }, 'good', 'retrieval'));
      if (c.comp.weak > 0.35 && !c.has('guide')) o.push(L('公开的排行榜让成绩较弱的学生泄了气。', { r: -1 }, 'bad', 'situational'));
      if (c.size >= 28) o.push(L('大班就爱共同抢答的那股热闹劲儿。', { i: 1 }, 'good', 'situational'));
      if (c.techHit) o.push(L('Wi-Fi 闪了一下，测验卡住了。', {}, 'bad', 'tech'));
      return o;
    } });

  // Homework
  def({ id: 'recall', cat: 'homework', name: '练习册', blurb: '',
    d: { i: -1, k: 2 }, mark: 0.5, reveals: [{ v: 'k', noise: 1.5 }],
    fx(c) {
      const o = [];
      if (c.comp.weak > 0.35) o.push(L('吃力的学生从清晰的回忆任务中受益最多。', { k: 1 }, 'good', 'homework'));
      if (c.lessonUsed('quiz')) o.push(L('小测验前先练习，分数上去了。', { k: 1 }, 'good', 'retrieval'));
      if ((c.S.usage.recall || []).length >= 2) o.push(L('历史在他们眼里正变成“只是背东西”。', { i: -1 }, 'bad', 'homework'));
      return o;
    } });
  def({ id: 'sourceq', cat: 'homework', name: '史料分析题', blurb: '',
    d: { k: 1, t: 2 }, mark: 1, reveals: [{ v: 't', noise: 1.5 }], feedbackCost: 1,
    requires(a) { return a.has('sources') || a.has('slides_web'); }, needShort: '需要史料', needLabel: '需要准备史料（或下载网络幻灯片）',
    fx(c) {
      const o = [];
      if (c.lessonUsed('sources')) o.push(L('你在课上练过这个，所以能迁移。', { t: 1 }, 'good', 'sourcing'));
      if (c.feedback === 'comments') o.push(L('你写的评语让学生觉得被看见了。', { r: 1 }, 'good', 'feedback'));
      else o.push(L('只给范文：学生学到的是套路，不是思考。', { t: -1 }, 'bad', 'feedback'));
      if (c.comp.weak > 0.35 && !c.has('guide')) o.push(L('有些学生无从下手，觉得很挫败。', { r: -1 }, 'bad', 'scaffolding'));
      return o;
    } });
  def({ id: 'essay', cat: 'homework', name: '小论文写作', blurb: '',
    d: { i: -1, k: 1, t: 2, v: 1 }, mark: 2, reveals: [{ v: 't', noise: 1.5 }, { v: 'v', noise: 1.5 }], feedbackCost: 1,
    fx(c) {
      const o = [];
      if (c.feedback === 'comments') o.push(L('针对个人的评语让学生知道如何改进。', { t: 1, r: 1 }, 'good', 'feedback'));
      else o.push(L('只打分：学生几乎不知道怎么改进。', { t: -1 }, 'bad', 'feedback'));
      if (c.comp.weak > 0.35 && !c.has('guide')) o.push(L('较弱的学生写不出字，信心受挫。', { r: -1 }, 'bad', 'scaffolding'));
      return o;
    } });
  def({ id: 'project', cat: 'homework', name: '探究式项目', blurb: '',
    d: { i: 1, r: 1, t: 1, v: 2 }, prep: 1, mark: 2, reveals: [{ v: 'v', noise: 0.5 }],
    fx(c) {
      const o = [];
      if (c.openingId === 'question') o.push(L('它和开场的问题衔接得很好。', { v: 1 }, 'good', 'project'));
      if (c.comp.weak > 0.35 && !c.has('design')) o.push(L('各家的资源差别很大，有些学生没法完成。', { r: -1 }, 'bad', 'project'));
      o.push(L('学生下节课要上台展示。', {}, 'info', 'project', { rapportBonus: 1 }));
      return o;
    } });

  // Post assessment
  def({ id: 'essay_test', cat: 'post', name: '论文', blurb: '一篇批改打分的长文写作。',
    d: { i: -1, r: -1, k: 1, t: 1 }, mark: 2, reveals: [{ v: 't', noise: 0 }], assess: true,
    fx(c) {
      const o = [];
      if (c.has('guide') || c.has('design')) o.push(L('你事先公布了评分标准，所以大家觉得公平。', { r: 1, t: 1 }, 'good', 'assessment'));
      else if (c.comp.weak > 0.35) o.push(L('较弱的学生得分很低，信心受到打击。', { i: -1, r: -1 }, 'bad', 'assessment'));
      o.push(L('你现在能看到学生到底是怎么推理的。', {}, 'info', 'assessment'));
      return o;
    } });

  def({ id: 'exam', cat: 'post', name: '试卷测评', blurb: '一份覆盖本单元知识点的书面试卷。',
    d: { i: -1, r: -1, k: 2, t: 0.5 }, mark: 2, reveals: [{ v: 'k', noise: 0 }, { v: 't', noise: 1 }], assess: true,
    fx(c) {
      const o = [];
      if (c.has('guide')) o.push(L('你参照教学参考出题，覆盖全面，难度适中。', { k: 1 }, 'good', 'assessment'));
      if (c.comp.weak > 0.35) o.push(L('成绩较弱的学生分数很低，信心受到打击。', { i: -1, r: -1 }, 'bad', 'assessment'));
      o.push(L('试卷能清楚地显示学生的知识掌握，却很少反映他们的思考。', {}, 'info', 'assessment'));
      return o;
    } });

  const SLOT_IDS = Object.keys(O).filter(function (k) { return O[k].cat === 'slot'; });

  /* ---------- events ---------- */
  const EV = {
    welfare: { id: 'welfare', title: '一句令人担心的话', tag: '突发！', safeguard: true,
      text: '下课后，一位学生说了一句话，让你担心他在家里的处境。学校的政策很明确：当天就告诉学校安全守护负责人（Designated Safeguarding Lead，DSL）。',
      options: [
        { id: 'report', label: '当天上报学校安全守护负责人（DSL）', blocks: 1.5, energy: -1, passion: -0.3,
          result: '你如实转述了听到的内容和时间。后续由 DSL 接手。调查这件事不是你的职责。', note: 'safeguarding' },
        { id: 'wait', label: '先观察几天，看看情况再说', blocks: 0, unsafe: true,
          result: '几天后你才想起这件事。年级主任认定：这是一次严重的安全守护（safeguarding）失误。', note: 'safeguarding' },
        { id: 'promise', label: '私下答应替他保密，自己多关心他', blocks: 0.5, unsafe: true,
          result: '你答应了保密，这是一个不该做出的承诺。事情后来被发现，学校认定这是严重的安全守护（safeguarding）失误。', note: 'safeguarding' }] },
    disclosure: { id: 'disclosure', title: '作业里的一句话', tag: '突发！', safeguard: true,
      text: '批改时，你在一位学生作业的末尾看到一句话，暗示家里有人对他动手。旁边还写着：“请不要告诉别人。”学校政策规定：任何类似的披露都要当天报告 DSL。',
      options: [
        { id: 'report', label: '当天上报 DSL，并如实转交原文', blocks: 1.5, energy: -1, passion: -0.3,
          result: '你把原文和发现的时间一并交给了 DSL。你没有追问学生，后续交给专业人员处理。', note: 'safeguarding' },
        { id: 'talk', label: '课后私下聊聊，安慰他，不上报', blocks: 1, unsafe: true,
          result: '你想保护他的信任，却没走流程。事情后来暴露，学校认定这是严重的安全守护（safeguarding）失误。', note: 'safeguarding' },
        { id: 'ignore', label: '当作创意写作，批个分就过去', blocks: 0, unsafe: true,
          result: '你选择当作没看见。后来学校发现了这页作业，认定这是严重的安全守护（safeguarding）失误。', note: 'safeguarding' }] },
    online: { id: 'online', title: '网上的陌生人', tag: '突发！', safeguard: true,
      text: '一位学生无意间说，网上有个自称成年人的“朋友”一直让他保密，还要他发照片。学校政策规定：这类情况必须当天报告 DSL，由 DSL 决定是否联系家长。',
      options: [
        { id: 'report', label: '当天上报 DSL，不自己调查', blocks: 1.5, energy: -1, passion: -0.3,
          result: '你转述了听到的内容，没有自己追问细节。DSL 接手并与家长联系。', note: 'safeguarding' },
        { id: 'parent', label: '自己联系家长，说一下情况', blocks: 1, unsafe: true,
          result: '你绕过了流程，让情况变得更复杂。学校认定这是严重的安全守护（safeguarding）失误。', note: 'safeguarding' },
        { id: 'advise', label: '劝他别再聊了，就当提醒', blocks: 0.5, unsafe: true,
          result: '你以为一句提醒就够了。后来情况恶化，学校认定这是严重的安全守护（safeguarding）失误。', note: 'safeguarding' }] },
    behaviour: { id: 'behaviour', title: '一位学生总是捣乱', tag: '突发！',
      text: '一位学生连着两节课插嘴、干扰别人。你怎么应对？',
      options: [
        { id: 'restorative', label: '下课后私下和这位学生谈谈', blocks: 1, energy: -0.5, d: { r: 1 }, result: '下一节课，这位学生平静了些，对你也友善了一点。', note: 'behaviour' },
        { id: 'refer', label: '转交给年级主任（head of year）', blocks: 0.5, d: { r: -0.5 }, result: '有效，但学生看到你在推责任。', note: 'behaviour' },
        { id: 'ignore', label: '希望它自己平息', blocks: 0, passion: -0.5, d: { i: -1 }, result: '并没有。捣乱蔓延开来，气氛低落。', note: 'behaviour' }] },
    parent: { id: 'parent', title: '一封家长来信', tag: '突发！',
      text: '一位家长写道：“这么多作业真的有必要吗？”语气很冲。',
      options: [
        { id: 'reply', label: '自己认真回复', blocks: 1, passion: -0.3, d: { r: 0.5 }, result: '一封礼貌而具体的回复让事情平息下来。', note: 'parent' },
        { id: 'mentor', label: '请导师（mentor）帮忙把措辞改一改', blocks: 0.5, skill: 0.2, result: '导师向你说明了学校政策，并润色了你的回复。', note: 'parent' },
        { id: 'ignore', label: '先放一放', blocks: 0, passion: -0.5, d: { r: -1 }, result: '家长把事情捅到了年级主任那里。信任受损。', note: 'parent' }] },
    cover: { id: 'cover', title: '你能代一节课吗？', tag: '突发！',
      text: '一位同事生病了，教研组需要有人在一个空堂代课。',
      options: [
        { id: 'accept', label: '答应', blocks: 2, passion: -0.3, skill: 0.4, result: '你积累了课堂经验，也赢得了好感，代价是这一周的时间。', note: 'workload' },
        { id: 'decline', label: '礼貌地拒绝', blocks: 0, passion: 0.2, result: '导师表示理解。你保住了自己的时间。', note: 'workload' }] },
    tech: { id: 'tech', title: '信息设备不靠谱', tag: '突发！',
      text: '这周投影仪和 Wi-Fi 都不稳定。除非你有自己的材料，否则任何依赖屏幕的环节都可能卡顿。',
      options: [{ id: 'ok', label: '明白了', blocks: 0, result: '你记了下来，并据此安排。', note: 'tech' }], flag: 'tech' },
    observation: { id: 'observation', title: '导师将听你的课', tag: '突发！',
      text: '导师会来听这节课并给你反馈。一节好课会提振你的精神，一节糟糕的课则会让你心头沉重。',
      options: [{ id: 'ok', label: '明白了', blocks: 0, result: '这周你会被听课。', note: null }], flag: 'observed' },
    fire: { id: 'fire', title: '消防演习', tag: '突发！',
      text: '一节课进行到一半，消防警报响了。整个年级在操场站了二十分钟，课上的内容被打断了。',
      options: [
        { id: 'catchup', label: '课后抽时间把内容补回来', blocks: 1, energy: -0.3, result: '你利用课后时间补上了被打断的部分。', note: 'workload' },
        { id: 'skip', label: '压缩内容，接受进度落后', blocks: 0, d: { k: -0.5 }, result: '进度落后了一点，学生记住的少了些。' }] },
    sick: { id: 'sick', title: '你有点感冒', tag: '突发！',
      text: '起床时你嗓子疼，脑袋发沉。今天还有课。',
      options: [
        { id: 'rest', label: '请半天假休息', blocks: 0.5, energy: 1, d: { r: -0.2 }, result: '你休息好了，代课老师放了一张练习单。' },
        { id: 'push', label: '带病上课', blocks: 0, energy: -1.5, passion: -0.3, result: '你撑了下来，但声音沙哑，一整天都没缓过劲。' }] },
    photocopy: { id: 'photocopy', title: '复印机坏了', tag: '突发！',
      text: '办公室的复印机坏了，你准备好的学习单印不出来。',
      options: [
        { id: 'queue', label: '去另一栋楼排队复印', blocks: 0.5, energy: -0.3, result: '你排了半天队，总算印出来了。' },
        { id: 'oral', label: '改成口头讲解和板书', blocks: 0, d: { i: -0.4 }, result: '没有学习单，课堂略显枯燥。' }] },
    meeting: { id: 'meeting', title: '临时教研会', tag: '突发！',
      text: '教研组临时加开一个会，占掉了下午的一大块时间。',
      options: [
        { id: 'attend', label: '认真参加并做记录', blocks: 1.5, skill: 0.3, result: '你学到了一些同事的做法，也付出了时间。', note: 'workload' },
        { id: 'half', label: '参加，同时偷偷备课', blocks: 1, passion: -0.2, result: '你一边开会一边写教案，两头都没做好。', note: 'workload' }] },
    quarrel: { id: 'quarrel', title: '两位学生吵起来了', tag: '突发！',
      text: '课间，两位学生因为一件小事吵了起来，下节课还在互相瞪眼。',
      options: [
        { id: 'mediate', label: '课后把两人叫来调解', blocks: 1, energy: -0.3, d: { r: 0.5 }, result: '两人握手言和，对你也多了一分信任。' },
        { id: 'head', label: '交给年级主任处理', blocks: 0.5, d: { r: -0.3 }, result: '问题解决了，但学生觉得你不愿意管。' }] },
    praise: { id: 'praise', title: '一张小卡片', tag: '突发！',
      text: '一位学生在课后悄悄塞给你一张手绘的小卡片，上面写着“谢谢老师”。',
      options: [{ id: 'ok', label: '收下，笑一笑', blocks: 0, passion: 0.6, result: '你把卡片夹在教案本里，一整周心里都暖暖的。' }] },
    plagiarism: { id: 'plagiarism', title: '两份一模一样的作业', tag: '突发！',
      text: '你发现两位学生交上来的练习几乎一模一样。',
      options: [
        { id: 'talk', label: '分别私下问清楚情况', blocks: 1, energy: -0.3, d: { r: 0.3 }, result: '你没有直接指责，学生承认是一起写的。你重申了规则。' },
        { id: 'zero', label: '直接给两人零分', blocks: 0, d: { r: -0.6, i: -0.3 }, result: '规则立住了，但班里气氛有点冷。' }] },
    phones: { id: 'phones', title: '课堂上的手机', tag: '突发！',
      text: '几个学生在课上偷偷看手机，其他人也注意到了。',
      options: [
        { id: 'quiet', label: '收起手机，课后单独谈', blocks: 0.5, d: { r: -0.1 }, result: '课堂没有被打断，学生也收敛了。' },
        { id: 'loud', label: '当堂严厉批评', blocks: 0, d: { r: -0.8, i: -0.3 }, result: '手机收起来了，气氛也僵住了。' }] },
    gift: { id: 'gift', title: '同事借来的旧教具', tag: '突发！',
      text: '一位同事把自己用了多年的教具箱借给你，里面有地图、卡片和一套旧模型。',
      options: [{ id: 'ok', label: '道谢并收下', blocks: 0, skill: 0.3, passion: 0.2, result: '你从里面挑了几件好用的，课堂更生动了一点。' }] }
  };

  /* ---------- classes ---------- */
  const CLASSES = {
    quiet: { id: 'quiet', name: '安静', comp: { weak: 0.17, quiet: 0.5, active: 0.33 }, start: { i: 4.5, r: 4.5, k: 1.5, t: 1.5, v: 1 },
      blurb: '礼貌、爱观察、不爱主动发言。' },
    lively: { id: 'lively', name: '活泼', comp: { weak: 0.3, quiet: 0.12, active: 0.58 }, start: { i: 6, r: 3.5, k: 1, t: 1, v: 1 },
      blurb: '吵闹、反应快、容易被带偏。精力充沛，批改的作业也堆得飞快。' },
    mixed: { id: 'mixed', name: '混合水平', comp: { weak: 0.4, quiet: 0.28, active: 0.32 }, start: { i: 5, r: 4, k: 1, t: 1, v: 1 },
      blurb: '有些已经很自信，有些远远落后。少数人需要额外的帮助才能起步。' }
  };
  const SIZES = [15, 30];
  function className(S) { return S.size + '人班 · ' + CLASSES[S.classId].name; }
  const FLOOR = { k: 5, t: 4 };

  /* ---------- game creation ---------- */
  function createGame(classId, seed, size) {
    const C = CLASSES[classId];
    const S = {
      seed: (seed == null ? Math.floor(Math.random() * 1e9) : seed) >>> 0,
      classId: classId, size: size || 24, week: 1,
      cls: Object.assign({}, C.start),
      known: { k: null, t: null, v: null },
      res: { energy: 7, passion: 7, skill: 2 },
      comp: null, carry: { marking: 0, rapportBonus: 0 },
      usage: {}, history: [], notes: {}, lifeTotal: 0, overtimeTotal: 0, eventLog: [],
      burnout: false, finished: false, welfareWeek: 2, weekEvents: [], eventChoices: {}
    };
    const j = function () { return (rnd(S) - 0.5) * 0.08; };
    const weak = Math.max(0.05, C.comp.weak + j()), quiet = Math.max(0.05, C.comp.quiet + j());
    S.comp = { weak: Math.round(weak * 100) / 100, quiet: Math.round(quiet * 100) / 100, active: Math.max(0.1, Math.round((1 - weak - quiet) * 100) / 100) };
    S.welfareWeek = rnd(S) < 0.5 ? 2 : 3;
    S.safeEvent = SAFE[Math.floor(rnd(S) * SAFE.length) % SAFE.length];
    S.safeFail = false;
    startWeek(S);
    return S;
  }

  function pickOne(S, arr) { return arr[Math.floor(rnd(S) * arr.length) % arr.length]; }

  const MINOR = ['behaviour', 'parent', 'cover', 'tech', 'fire', 'sick', 'photocopy', 'meeting', 'quarrel', 'praise', 'plagiarism', 'phones', 'gift'];
  const SAFE = ['welfare', 'disclosure', 'online'];
  function startWeek(S) {
    const w = S.week, ev = [];
    const used = S.history.reduce(function (a, h) { return a.concat(h.eventIds); }, []);
    function add(id) { if (ev.indexOf(id) < 0) ev.push(id); }
    function minor() {
      const pool = MINOR.filter(function (x) { return used.indexOf(x) < 0 && ev.indexOf(x) < 0; });
      if (pool.length) add(pickOne(S, pool));
    }
    if (w === 1) { if (rnd(S) < 0.5) minor(); }
    if (w === 2) { if (S.welfareWeek === 2) add(S.safeEvent); minor(); if (rnd(S) < 0.4) minor(); }
    if (w === 3) { add('observation'); if (S.welfareWeek === 3) add(S.safeEvent); minor(); }
    if (w === 4) { minor(); if (rnd(S) < 0.5) minor(); }
    S.weekEvents = ev;
    S.eventChoices = {};
    ev.forEach(function (id) { if (EV[id].options.length === 1) S.eventChoices[id] = EV[id].options[0].id; });
  }

  /* ---------- budget ---------- */
  function prepBlocks(plan) {
    let total = 0, assets = 0, activity = 0;
    (plan.prep || []).forEach(function (a) { assets += ASSETS[a].cost; });
    const hasDesign = (plan.prep || []).indexOf('design') >= 0;
    const seen = {};
    [plan.opening].concat(plan.slots || []).concat([plan.homework, plan.post]).forEach(function (id) {
      if (!id || seen[id]) return; seen[id] = 1;
      const p = O[id].prep || 0;
      activity += Math.max(0, p - (hasDesign && p > 0 ? 0.5 : 0));
    });
    total = assets + activity;
    return { assets: assets, activity: activity, total: total };
  }
  function markBlocks(plan, size) {
    let m = 0;
    [plan.homework, plan.post].forEach(function (id) { if (id) { m += O[id].mark; if (plan.feedback === 'comments' && O[id].feedbackCost) m += O[id].feedbackCost; } });
    (plan.slots || []).forEach(function (id) { if (id && O[id].mark) m += O[id].mark; });
    return r1(m * (0.5 + 0.5 * (size || 20) / 20));
  }
  function eventCost(S) {
    let b = 0;
    S.weekEvents.forEach(function (id) {
      const oid = S.eventChoices[id]; if (!oid) return;
      const o = EV[id].options.filter(function (x) { return x.id === oid; })[0]; b += o.blocks || 0;
    });
    return b;
  }
  function budget(S, plan) {
    const ev = eventCost(S), marking = S.carry.marking;
    const free = TOTAL_BLOCKS - LESSON_BLOCKS - ADMIN_BLOCKS - marking - ev;
    const p = prepBlocks(plan);
    const life = Math.max(0, r1(free - p.total)), overtime = Math.max(0, r1(p.total - free));
    return { total: TOTAL_BLOCKS, lesson: LESSON_BLOCKS, admin: ADMIN_BLOCKS, marking: marking, events: ev, free: r1(free), prep: r1(p.total), prepAssets: r1(p.assets), prepActivity: r1(p.activity), life: life, overtime: overtime, markNext: markBlocks(plan, S.size) };
  }
  function allowed(id, prep) {
    const o = O[id]; if (!o || !o.requires) return true;
    return o.requires({ has: function (a) { return (prep || []).indexOf(a) >= 0; } });
  }
  function validate(S, plan) {
    const errs = [];
    const has = function (a) { return (plan.prep || []).indexOf(a) >= 0; };
    if (!plan.opening) errs.push('请选择一种开场。');
    if (!plan.slots || plan.slots.some(function (s) { return !s; })) errs.push('请填满三个课堂环节。');
    [plan.opening].concat(plan.slots || []).concat([plan.homework, plan.post]).forEach(function (id) {
      if (id && O[id].requires && !O[id].requires({ has: has })) errs.push(O[id].name + O[id].needLabel + '。');
    });
    S.weekEvents.forEach(function (id) { if (!S.eventChoices[id]) errs.push('请回应：' + EV[id].title + '。'); });
    const b = budget(S, plan);
    if (b.overtime > MAX_OVERTIME) errs.push('加班不能超过 ' + MAX_OVERTIME + ' 个时间块。');
    return { ok: errs.length === 0, errs: errs, budget: b };
  }

  /* ---------- lesson resolution ---------- */
  function applyD(W, d) { VARS.forEach(function (v) { if (d[v]) W[v] = clamp(r1(W[v] + d[v]), 0, 10); }); }
  const SC = { i: 0.55, r: 0.55, k: 0.42, t: 0.42, v: 0.5 };
  // scale an item-level delta and apply diminishing returns on gains; returns the actual change applied
  function applyItemD(W, d) {
    const out = {};
    VARS.forEach(function (v) {
      if (!d[v]) return;
      let x = d[v] * SC[v];
      if (v === 'i' && x < 0) x *= 0.75;
      if (x > 0) x = x * Math.max(0.25, 1 - W[v] / 13);
      x = r1(x);
      if (x === 0) x = d[v] > 0 ? 0.1 : -0.1;
      const nv = clamp(r1(W[v] + x), v === 'i' ? 1 : 0, 10);
      out[v] = r1(nv - W[v]); W[v] = nv;
    });
    return out;
  }
  function addD(a, d) { VARS.forEach(function (v) { if (d[v]) a[v] = r1((a[v] || 0) + d[v]); }); }

  function resolveWeek(S, plan) {
    const val = validate(S, plan);
    if (!val.ok) throw new Error(val.errs.join(' '));
    const w = S.week, bud = val.budget;
    const before = Object.assign({}, S.cls);
    const rep = { week: w, before: before, eventLines: [], items: [], notes: [], reveals: [], signals: [], budget: bud, plan: JSON.parse(JSON.stringify(plan)), eventIds: S.weekEvents.slice() };
    const W = Object.assign({}, S.cls);
    const flags = { tech: false, observed: false, sourceBonus: false, halfSlot: false, bias: 0 };
    let eResEnergy = 0, eResPassion = 0, eResSkill = 0, nuisance = 0;

    // events
    S.weekEvents.forEach(function (id) {
      const e = EV[id], oid = S.eventChoices[id], o = e.options.filter(function (x) { return x.id === oid; })[0];
      if (e.flag) flags[e.flag] = true;
      if (o.d) applyD(W, o.d);
      eResEnergy += o.energy || 0; eResPassion += o.passion || 0; eResSkill += o.skill || 0;
      if (o.passion && o.passion < 0) nuisance += 1;
      if (o.unsafe) S.safeFail = true;
      S.eventLog.push({ week: w, id: id, choice: oid });
      rep.eventLines.push({ title: e.title, tag: e.tag, choice: o.label, result: o.result, d: o.d || {}, passion: o.passion || 0, skill: o.skill || 0, energy: o.energy || 0 });
      if (o.note) S.notes[o.note] = (S.notes[o.note] || []).concat([w]);
    });

    const assets = plan.prep || [];
    const has = function (a) { return assets.indexOf(a) >= 0; };
    const skill = S.res.skill;
    const q = clamp(0.75 + 0.05 * skill, 0.75, 1.15);
    const hasContent = CONTENT_ASSETS.some(has);
    const unprepared = !hasContent;
    const webGood = has('slides_web') ? rnd(S) < 0.5 : null;
    const webOnly = has('slides_web') && !has('base') && !has('depth') && !has('design');
    // low passion dampens every positive classroom gain: full effect at passion >= 6, down to x0.6 at 0
    const pf = clamp(0.6 + 0.4 * S.res.passion / 6, 0.6, 1);
    if (pf < 0.97) rep.passionMult = Math.round(pf * 100) / 100;
    const fit = has('design') ? 1.1 : (has('base') || has('depth') ? 1 : (webOnly ? (webGood ? 1.0 : 0.75) : 0.9));
    let teachEnergy = 1 + (S.size >= 28 ? 0.3 : S.size <= 15 ? -0.2 : 0);

    function runItem(id, ctx, slotIndex) {
      const o = O[id];
      const uses = ctx.lessonIds.filter(function (x) { return x === id; }).length;
      const repF = [1, 0.5, 0][Math.min(uses, 2)];
      const lastWeekUsed = (S.usage[id] || []).indexOf(w - 1) >= 0;
      const techHit = !!(flags.tech && o.tech && !has('design'));
      const c = { S: S, W: W, w: w, size: S.size, plan: plan, has: has, skill: skill, comp: S.comp, flags: flags, feedback: plan.feedback,
        openingId: plan.opening, prev: ctx.lessonIds.slice(), prevId: ctx.lessonIds[ctx.lessonIds.length - 1], uses: uses, techHit: techHit,
        lessonUsed: function (x) { return ctx.lessonIds.indexOf(x) >= 0; } };
      const extraMult = o.mult ? o.mult(c) : 1;
      let mult = q * fit * repF * (o.topic[w - 1] || 1) * extraMult * (techHit ? 0.5 : 1) * (unprepared ? 0.7 : 1) * pf;
      if (slotIndex === 2 && flags.halfSlot) mult *= 0.5;
      const rawBase = {};
      VARS.forEach(function (v) {
        let x = o.d[v] || 0;
        if (x > 0) { x = x * mult; if (v === 'i' && lastWeekUsed) x *= 0.7; }
        if (x) rawBase[v] = x;
      });
      const dBase = applyItemD(W, rawBase);
      const lines = o.fx ? o.fx(c) : [];
      const dTot = Object.assign({}, dBase);
      lines.forEach(function (ln) {
        ln.d = applyItemD(W, ln.d); addD(dTot, ln.d);
        if (ln.note) { S.notes[ln.note] = (S.notes[ln.note] || []).concat([w]); }
        if (ln.extra) {
          if (ln.extra.halfSlot) flags.halfSlot = true;
          if (ln.extra.sourceBonus) flags.sourceBonus = true;
          if (ln.extra.bias) flags.bias = ln.extra.bias;
          if (ln.extra.rapportBonus) S.carry.rapportBonus = ln.extra.rapportBonus;
        }
      });
      teachEnergy += o.energy || 0;
      ctx.lessonIds.push(id);
      rep.items.push({ id: id, cat: o.cat, name: o.name, base: dBase, lines: lines, total: dTot, repeated: uses > 0 });
      if (o.reveals) ctx.reveals = ctx.reveals.concat(o.reveals.map(function (r) { return { v: r.v, noise: r.noise, bias: (id === 'exit' ? flags.bias : 0) }; }));
    }

    const ctx = { lessonIds: [], reveals: [] };
    if (unprepared) { rep.notes.push('unprepared'); S.notes.unprepared = (S.notes.unprepared || []).concat([w]); applyD(W, { r: -1 }); rep.unpreparedHit = true; }
    if (webGood !== null) {
      const wl = webGood ? L('下载来的同行幻灯片思路清晰、重点突出，正好用得上。', applyItemD(W, { k: 1, t: 0.5, r: 0.5 }), 'good', 'slides')
                         : L('下载来的幻灯片错漏不少，课上才发现，只好边讲边改。', applyItemD(W, { k: -1, r: -1 }), 'bad', 'slides');
      S.notes.slides = (S.notes.slides || []).concat([w]);
      rep.items.push({ id: 'webslides', cat: 'prep', name: '下载的同行幻灯片', base: {}, lines: [wl], total: wl.d, repeated: false });
    }
    runItem(plan.opening, ctx, -1);
    plan.slots.forEach(function (id, idx) { runItem(id, ctx, idx); });
    const afterLesson = Object.assign({}, W);
    if (plan.homework) runItem(plan.homework, ctx, 3);
    if (plan.post) runItem(plan.post, ctx, 3);
    // creativity gamble: several student-centred activities with no content anchor
    const CENTRED = ['video', 'roleplay', 'debate', 'discussion'];
    const centred = plan.slots.filter(function (id) { return CENTRED.indexOf(id) >= 0; }).length + (plan.homework === 'project' ? 1 : 0);
    const anchored = plan.slots.some(function (id) { return id === 'lecture' || id === 'sources'; }) || has('depth');
    if (centred >= 2 && !anchored) {
      const pClick = (has('design') || has('guide')) ? 0.45 : 0.35, pFlat = (has('design') || has('guide')) ? 0.30 : 0.25;
      const roll = rnd(S); let out = 'flop';
      if (roll < pClick) out = 'click'; else if (roll < pClick + pFlat) out = 'flat';
      let ln;
      if (out === 'click') ln = L('成了！学生在走廊里还在聊这节课。', applyItemD(W, { i: 2, r: 1.5, k: 1.5, t: 2.5, v: 1.5 }), 'good', 'creative');
      else if (out === 'flop') ln = L('活动很可爱，但没人说得出自己学到了什么。', applyItemD(W, { k: -2.5, t: -1.5, r: -1 }), 'bad', 'creative');
      else ln = L('还行。算不上杰作，也不算灾难。', {}, 'info', 'creative');
      S.notes.creative = (S.notes.creative || []).concat([w]);
      rep.gamble = out;
      rep.items.push({ id: 'gamble', cat: 'gamble', name: '创意的赌局', base: {}, lines: [ln], total: ln.d, repeated: false });
    }
    const hwUsed = [plan.opening].concat(plan.slots).concat([plan.homework, plan.post]).filter(Boolean);
    hwUsed.forEach(function (id) { S.usage[id] = (S.usage[id] || []).concat([w]); });

    // rapport bonus carried from a project presented this week
    if (S.carry.rapportBonus && w > 1 && S.history.length && S.history[S.history.length - 1].plan.homework === 'project') {
      applyD(W, { r: S.carry.rapportBonus });
      rep.presentBonus = S.carry.rapportBonus;
    }
    S.carry.rapportBonus = (plan.homework === 'project') ? 1 : 0;

    // reveals
    const byVar = {};
    ctx.reveals.forEach(function (r) { if (!byVar[r.v] || r.noise < byVar[r.v].noise) byVar[r.v] = r; });
    Object.keys(byVar).forEach(function (v) {
      const r = byVar[v];
      const shown = clamp(r1(W[v] + (r.bias || 0) + (rnd(S) * 2 - 1) * r.noise), 0, 10);
      S.known[v] = { val: shown, week: w, exact: r.noise === 0 };
      rep.reveals.push({ v: v, val: shown, exact: r.noise === 0 });
    });

    // signals (fuzzy)
    if (W.i >= 7) rep.signals.push('学生身体前倾，教室里嗡嗡作响。');
    else if (W.i <= 3.5) rep.signals.push('一个个脑袋垂了下去，不时瞟向时钟。');
    if (W.r >= 6.5) rep.signals.push('学生和你开玩笑，随意地提问。');
    else if (W.r <= 3) rep.signals.push('气氛拘谨，很少有人主动开口。');
    if (W.k < 3) rep.signals.push('很多学生记不住关键术语。');
    else if (W.k >= 6) rep.signals.push('大多数学生能自信地回答事实性问题。');
    if (W.t < 3) rep.signals.push('回答停留在“发生了什么”，很少触及“为什么”。');
    else if (W.t >= 5.5) rep.signals.push('有几位学生开始质疑彼此的推理。');

    // resources
    const gain = (W.i - before.i) + (W.r - before.r);
    const learn = (W.k - before.k) + (W.t - before.t) + (W.v - before.v);
    let bonusP = 0;
    if (gain >= 2) bonusP += 0.8; else if (gain >= 0.8) bonusP += 0.4; else if (gain <= -0.8) bonusP -= 1;
    if (learn >= 2.5) bonusP += 0.4;
    let obs = 0;
    if (flags.observed) { obs = (gain + learn >= 5) ? 1 : (gain + learn <= 2 ? -1 : 0); rep.observation = obs; }
    const workBlocks = bud.prep + S.carry.marking + bud.events;
    const eDelta = 4.8 - 0.35 * workBlocks - 1.0 * bud.overtime - 0.6 * teachEnergy + 0.6 * bud.life + eResEnergy;
    const pDelta = 0.35 * bud.life - 0.5 * bud.overtime - 0.6 - 0.2 * nuisance + eResPassion + bonusP + obs;
    let sDelta = 0.35 + eResSkill;
    (plan.prep || []).forEach(function (a) { sDelta += ASSETS[a].skill || 0; });
    if (plan.feedback === 'comments' && (plan.homework === 'essay' || plan.homework === 'sourceq')) sDelta += 0.2;
    S.res.energy = clamp(r1(S.res.energy + eDelta), 0, 10);
    S.res.passion = clamp(r1(S.res.passion + pDelta), 0, 10);
    S.res.skill = clamp(r1(S.res.skill + sDelta), 0, 10);
    rep.resDelta = { energy: r1(eDelta), passion: r1(pDelta), skill: r1(sDelta) };
    rep.res = Object.assign({}, S.res);
    if (bud.overtime > 0) S.notes.workload = (S.notes.workload || []).concat([w]);
    S.lifeTotal = r1(S.lifeTotal + bud.life); S.overtimeTotal = r1(S.overtimeTotal + bud.overtime);

    S.cls = W;
    rep.after = Object.assign({}, W);
    rep.afterLesson = afterLesson;
    S.carry.marking = bud.markNext;
    if (S.res.energy <= 0 || S.res.passion <= 0) { S.burnout = true; rep.burnout = S.res.energy <= 0 ? 'energy' : 'passion'; }
    S.history.push(rep);
    return rep;
  }

  function advance(S) {
    if (S.burnout || S.week >= 4) { S.finished = true; return; }
    S.week += 1;
    const c = S.cls;
    c.i = r1(5 + (c.i - 5) * 0.6);
    c.r = r1(4.5 + (c.r - 4.5) * 0.8);
    c.k = r1(c.k * 0.92); c.t = r1(c.t * 0.95); c.v = r1(c.v * 0.95);
    startWeek(S);
  }

  // pass line floats slightly with class size: small classes -0.3, large classes +0.3
  function floorFor(S) { const d = S.size <= 15 ? -0.3 : 0.3; return { k: r1(FLOOR.k + d), t: r1(FLOOR.t + d) }; }
  function evaluate(S) {
    const rows = [];
    const F = floorFor(S);
    rows.push({ label: '学生的知识', actual: S.cls.k, target: F.k, ok: S.cls.k >= F.k });
    rows.push({ label: '学生的历史思维（historical thinking）', actual: S.cls.t, target: F.t, ok: S.cls.t >= F.t });
    rows.push({ label: '学生保护（safeguarding）', text: S.safeFail ? '处理失误' : '合规', ok: !S.safeFail });
    const pass = !S.burnout && rows.every(function (r) { return r.ok; });
    return { rows: rows, pass: pass, status: S.burnout ? 'ended' : (S.safeFail ? 'failed' : (pass ? 'passed' : 'notyet')) };
  }

  /* ---------- behaviour profile (for reports and simulation) ---------- */
  function profile(S) {
    const H = S.history, n = Math.max(1, H.length);
    const P = { weeks: H.length, prepAvg: 0, lifeAvg: 0, overtimeAvg: 0, transmit: 0, engage: 0, inquire: 0, checks: 0, variety: 0,
      hw: { none: 0, recall: 0, sourceq: 0, essay: 0, project: 0 }, comments: 0, commentable: 0, post: 0,
      depthW: 0, sourcesW: 0, designW: 0, guideW: 0, borrowedW: 0, unpreparedW: 0, routineW: 0, fun: 0, srcSlots: 0, lec: 0,
      openings: { question: 0, story: 0, straight: 0 }, good: 0, bad: 0,
      badNotes: {}, cover: 0, behaviour: { restorative: 0, refer: 0, ignore: 0 }, parent: { reply: 0, mentor: 0, ignore: 0 }, mentorObsPositive: 0 };
    const seen = {};
    H.forEach(function (rep) {
      const pl = rep.plan;
      P.prepAvg += rep.budget.prep / n; P.lifeAvg += rep.budget.life / n; P.overtimeAvg += rep.budget.overtime / n;
      P.openings[pl.opening]++;
      pl.slots.forEach(function (id) {
        if (id === 'lecture') P.transmit++;
        else if (id === 'video' || id === 'roleplay') P.engage++;
        else if (id === 'sources' || id === 'discussion' || id === 'debate') P.inquire++;
        else if (id === 'quiz' || id === 'kahoot') P.checks++;
        if (id === 'roleplay' || id === 'discussion' || id === 'debate' || id === 'kahoot' || id === 'video') P.fun++;
        if (id === 'sources') P.srcSlots++;
        if (id === 'lecture') P.lec++;
        seen[id] = 1;
      });
      P.hw[pl.homework || 'none']++;
      if (pl.homework && O[pl.homework].feedbackCost) { P.commentable++; if (pl.feedback === 'comments') P.comments++; }
      if (pl.post) { P.post++; P.checks++; }
      const has = function (a) { return pl.prep.indexOf(a) >= 0; };
      if (has('depth')) P.depthW++; if (has('sources')) P.sourcesW++; if (has('design')) P.designW++; if (has('guide')) P.guideW++;
      if ((has('slides_pub') || has('slides_web')) && !has('base') && !has('design') && !has('depth')) P.borrowedW++;
      if (pl.prep.every(function (a) { return a === 'base' || a === 'slides_pub' || a === 'guide'; })) P.routineW++;
      if (rep.unpreparedHit) P.unpreparedW++;
      if (rep.observation === 1) P.mentorObsPositive++;
      rep.items.forEach(function (it) { it.lines.forEach(function (l) {
        if (l.tone === 'good') P.good++;
        if (l.tone === 'bad') { P.bad++; if (l.note) P.badNotes[l.note] = (P.badNotes[l.note] || 0) + 1; }
      }); });
    });
    P.variety = Object.keys(seen).length;
    S.eventLog.forEach(function (e) {
      if (e.id === 'cover' && e.choice === 'accept') P.cover++;
      if (e.id === 'behaviour') P.behaviour[e.choice]++;
      if (e.id === 'parent') P.parent[e.choice]++;
    });
    return P;
  }

  /* ---------- teacher types and external feedback ---------- */
  const CENT = {"F": ["prep", "ot", "life", "depthW", "designW", "borrowedW", "transmit", "engage", "inquire", "hwNone", "restor", "i", "r", "k", "t"], "mu": [4.667600694444442, 1.0267416666666682, 13.207891666666624, 1.04375, 1.2246666666666666, 0.45408333333333334, 3.2595, 3.54225, 2.031416666666667, 1.0403333333333333, 0.40258333333333335, 4.208983333333327, 5.41207500000002, 5.454691666666642, 4.766975000000032], "sd": [1.8497519617367697, 1.5545189136963888, 7.940844428489899, 1.2389522212920732, 1.3453097133793983, 0.8961352175766504, 3.1445709441757503, 3.253569569566157, 2.2970480326531955, 1.1966090525377444, 0.5805256189150242, 2.172335756139078, 1.8816278497101864, 1.9638681198572328, 1.7018960562008683], "cent": {"Slacker": [-1.5442930116401632, -0.6604883720747093, 2.060457819989247, -0.8424457231381436, -0.9103232173878401, 2.5954974439644096, 1.2441018937456714, -0.31931595266462875, -0.8843596815519279, 2.3535952091959254, -0.3891588231521896, -1.0400402701478184, -1.158965449518921, 0.1329731177089811, -1.6474615609558958], "Idol": [-0.5096197535607926, -0.6181387211612993, 0.5083348968342676, -0.8424457231381436, -0.9103232173878401, 0.3469528488205773, -0.8711840338898937, 2.0555116025663454, -0.6304105585727461, 0.7588109065983915, 0.8309997887229926, 1.4322601794898633, 0.06710058705432066, -2.260772140675146, -1.1438076136166477], "Grinder": [1.5313070363147052, 1.8510067485495931, -1.399459688039747, 0.8390826663591486, 0.6865829165437513, -0.5067129652166501, -0.4477028371520342, -0.5949106948376762, 0.12926010359640253, -0.7426541398646404, -0.15948190797568576, -0.07103720786741072, 0.34292558617938096, 0.11693334412057425, 1.0309237121781607], "Artiste": [-0.4996334296620581, -0.6346497243022239, 0.4279907966890735, -0.8424457231381436, 0.8191422309973488, -0.5067129652166501, -0.9660565422955002, 1.5079079234157904, 0.336047246593736, 0.0011142597747407208, 0.2740332694199644, 1.625447013284171, 1.1054745320585198, -1.4828855549008824, 0.03585706646279661], "Textbook": [-1.5343817728835276, -0.6604883720747093, 1.8564912669038234, -0.8424457231381436, -0.9103232173878401, -0.5067129652166501, 1.521299222774334, -0.7885441753979209, -0.8843596815519279, -0.43762552652938835, -0.16809479229480478, -1.7526372964708858, -0.32148138827054606, 1.5495651851041394, -1.5279869710756908]}};
  const TYPES = {
    slacker: { name: '摸鱼大师（Clock-Out Champ）', tag: '铃声一响，工牌一摘，跑得比学生还快。',
      mentor: '你的时间观念无可挑剔，每节课都和你一起准点收工。但学生学到了什么？',
      pupil: '上课好轻松，如果考试也这么轻松就好了。',
      colleague: '开会从不留下，我们是真的不知道你在忙什么。',
      blind: '高效不等于有效。备课极少，学生的思考也就极少。' },
    idol: { name: '偶像练习生（Pupil Magnet）', tag: '走廊里全是粉丝，就是没人记得年代。',
      mentor: '学生都知道你最好说话，你是他们心中的人气王，但他们学到了什么？',
      pupil: '史上最好的老师！！等等，这节课讲的是什么来着？',
      colleague: '你的学生是走廊里最吵的，也是回头来问我们“你到底教了他们什么”的那一批。',
      blind: '被喜欢是手段，不是目的。融洽的关系只有在学习建立其上时才有意义。' },
    grinder: { name: '卷王（Grindset Goblin）', tag: '睡了4小时，读了11篇论文。',
      mentor: '你非常努力，请注意休息和享受生活。',
      pupil: '老师好聪明。就是总是很累。能来节好玩的课吗？',
      colleague: '谁都知道你早上7点就在楼里了，歇一天吧。',
      blind: '空杯子倒不出水，加班换来了深度，代价是其他的一切。' },
    artiste: { name: '教学艺术家（Pinterest Teacher）', tag: '每节课都是作品，只是偶尔忘了讲知识点。',
      mentor: '有些课令人难忘，有些课过于注重活动，教学内容的锚点在哪里？',
      pupil: '角色扮演超级好玩！等等，那是为了讲什么？',
      colleague: '你的活动好玩极了。我们偷学了三个点子。',
      blind: '创意需要内容作锚。没有锚，每节课都是一次抛硬币。' },
    textbook: { name: '课本搬运工（Human PowerPoint）', tag: '第47页，然后是第48页。',
      mentor: '内容准确清晰，学生上课无聊但考试高分。',
      pupil: '我不喜欢他的课堂，但我确实成绩不错。',
      colleague: '靠谱。从没人投诉过，也从没人要求过更多。',
      blind: '有知识没思考，教学的意义止步于让学生学会所有的知识内容，而非思考本身。' },
    hex: { name: '六边形战士（Built Different）', tag: '知识、思维、兴趣、身体，一个都没落下。',
      mentor: '我没有任何意见，你已经是一个成熟的教师了，欢迎你。',
      pupil: '又好玩，又真的听懂了？这是谁？',
      colleague: '你的秘诀是什么？',
      blind: '也许你只是碰上了一个乖班级。下次换个班试试。' },
    safe: { name: '特殊结局（安全守护失误 / Safeguarding Slip）', tag: '',
      mentor: '你在课堂上的投入我都看在眼里，',
      pupil: '老师走得很突然。我们不太清楚发生了什么。',
      colleague: '这件事我们谁都不想看到。请把学校的安全守护政策再读一遍。',
      blind: '学生保护不是风格问题，而是底线。任何时候，先上报，再谈其他。' },
    retake: { name: '特殊结局（重修 / Back to Pedagogy 101）', tag: '',
      mentor: '学生的知识或历史思维还没有达到及格线，这次实习不能通过。',
      pupil: '老师人挺好的。就是考试的时候，我们好像还是没学会。',
      colleague: '你很努力，但我们都看得出来，课堂上还缺了点东西。',
      blind: '及格线看的是学生学到了什么，而不是教师做了什么。' },
    out: { name: '特殊结局（累垮 / Out of Battery）', tag: '实习提前结束，请先充电。',
      mentor: '我送你回家。',
      pupil: '老师走了。我们来了个代课老师，还有一张练习单。',
      colleague: '我们都经历过。下学期再回来吧。',
      blind: '永远不要因为工作把自己耗到归零。' }
  };
  // feature weights: [prep, ot, life, depthW, designW, borrowedW, transmit, engage, inquire, hwNone, restor, i, r, k, t]
  const STYLE_W = [0.6, 1.6, 1.2, 0.9, 1.1, 1, 1, 1, 1, 1, 1, 1.5, 1.4, 1.2, 1.7];
  const STYLE_KEYS = { Slacker: 'slacker', Idol: 'idol', Grinder: 'grinder', Artiste: 'artiste', Textbook: 'textbook' };

  function features(S) {
    const P = profile(S), N = S.cls;
    return { prep: P.prepAvg, ot: S.overtimeTotal, life: S.lifeTotal, depthW: P.depthW, designW: P.designW, borrowedW: P.borrowedW,
      transmit: P.transmit, engage: P.engage, inquire: P.inquire, hwNone: P.hw.none, restor: P.behaviour.restorative, i: N.i, r: N.r, k: N.k, t: N.t };
  }
  function styleBlend(S) {
    const P = profile(S), N = S.cls, n = Math.max(1, P.weeks);
    const acad = (P.depthW + P.sourcesW) / n, design = P.designW / n, routine = P.routineW / n;
    const hwNone = P.hw.none / n, hwRecall = P.hw.recall / n, hwHeavy = (P.hw.sourceq + P.hw.essay + P.hw.project) / n;
    const post = Math.min(1, P.post / n), cmt = P.commentable ? P.comments / P.commentable : 0;
    const fun = P.fun / (3 * n), lec = P.lec / (3 * n), srcs = P.srcSlots / (3 * n);
    const ot = P.overtimeAvg, life = Math.min(1.5, P.lifeAvg / 6), prep = P.prepAvg;
    const sc = {
      slacker: 1.6 * routine + 1.4 * hwNone + 0.6 * hwRecall + 1.0 * (1 - post) + 0.6 * life - 0.7 * ot - 1.4 * acad - 1.2 * design - 1.0 * hwHeavy - 0.2 * prep,
      textbook: 1.4 * routine + 1.5 * hwRecall + 1.4 * lec + 0.5 * post + 0.5 * cmt + 0.5 * Math.min(ot, 1) + 0.15 * prep - 1.0 * design - 1.0 * acad - 1.0 * fun - 0.8 * hwNone,
      idol: 1.7 * fun + 1.5 * design + 1.2 * hwNone + 0.9 * (1 - post) + 0.3 * (N.i - 5) + 0.3 * (N.r - 5) - 1.4 * acad - 1.0 * hwHeavy - 0.6 * ot - 0.8 * lec,
      grinder: 2.2 * (P.depthW + 0.4 * P.sourcesW) / n + 1.5 * hwHeavy + 0.9 * post + 0.9 * cmt + 0.8 * srcs + 0.7 * Math.min(ot, 1.5) + 0.2 * prep - 1.0 * routine - 0.8 * fun - 0.4 * hwNone - 0.8 * life - ((P.sourcesW < n && P.depthW < 2) || P.hw.none > 2 || P.post < 1 ? 6 : 0),
      artiste: 1.0 * design + 1.0 * fun + 0.5 * acad + 0.6 * (P.hw.project / n) + 0.4 * hwHeavy + 0.5 * (P.variety / 8) - 0.5 * routine - 0.5 * lec + 0.7 * (N.t - 5) + 0.25 * (N.i - 5) - (N.t < 4.5 ? 1.5 : 0) - (P.designW < 2 ? 4 : 0)
    };
    let sum = 0; const d = {};
    Object.keys(sc).forEach(function (k) { d[k] = Math.exp(sc[k] * 1.4); sum += d[k]; });
    return Object.keys(d).map(function (k) { return { key: k, pct: d[k] / sum }; }).sort(function (a, b) { return b.pct - a.pct; });
  }

  function report(S) {
    const ev = evaluate(S), P = profile(S), N = S.cls, R = S.res;
    const blend = styleBlend(S);
    const top = blend[0].key;
    const hex = ev.status === 'passed' && R.energy >= 4.5 && R.passion >= 7.5 && N.k >= 6.5 && N.t >= 5.5 && N.i >= 5 && N.r >= 5.5 && S.overtimeTotal <= 2;
    const headKey = ev.status === 'ended' ? 'out' : (ev.status === 'failed' ? 'safe' : (ev.status === 'notyet' ? 'retake' : (hex ? 'hex' : top)));
    const T = TYPES[headKey];
    const notes = S.notes;
    // blend shown as whole percentages that add to 100
    const pcts = blend.map(function (b) { return Math.round(b.pct * 100); });
    const bl = blend.slice(0, 3).map(function (b, i) { return { key: b.key, name: TYPES[b.key].name, pct: pcts[i] }; });

    // mentor
    const rating = ev.status === 'ended' ? '实习未完成' : (ev.status === 'failed' ? '不合格' : (hex ? '卓越' : (ev.pass ? '稳健' : '不合格')));
    const mentor = [T.mentor];
    if (S.safeFail) mentor[0] += '但是最让我担心的不是你的课，而是你对学生保护事件的处理。这一条不能让步，所以这次实习不能通过。';
    if (headKey === 'retake') mentor.push('回去把这个单元再备一遍，下次重点看学生到底学会了什么。');
    if (P.unpreparedW > 0) mentor.push('有' + (P.unpreparedW === 1 ? '一节课' : P.unpreparedW + '节课') + '的计划显得单薄，学生都注意到了。');
    if (P.mentorObsPositive > 0) mentor.push('你被听课的那节课是真正的亮点。');
    else if (S.history.some(function (h) { return h.observation === -1; })) mentor.push('被听课的那节课没能展现你最好的一面。听课前要多下功夫准备。');
    if (P.checks === 0) mentor.push('你从来没检查过学生学会了什么。那你怎么知道呢？');
    else if (P.checks >= 8) mentor.push('你经常检查学生的理解，效果看得出来。');

    // pupils (three voices)
    const lively = headKey === 'hex' ? (N.i >= 5.5 ? '你的课是我这一周里最棒的部分。' : '有些课很好。有些课，我走神了。') : T.pupil;
    let quiet;
    if (N.r >= 6) quiet = '这个月我居然大声说了句话。这可是头一回。';
    else if (notes.participation) quiet = '回答问题的永远是那三个人。我一直是隐形的。';
    else if (N.r < 4) quiet = '我不确定我要是答错了，你会不会认真听。';
    else quiet = '还行吧。我喜欢你让我们先想一分钟再回答。';
    let weak;
    if (N.k >= 5 && N.t >= 4) weak = '我本来以为跟不上，结果跟上了。差不多吧。';
    else if (notes.scaffolding) weak = '有些任务我连开头都不会，只好抄旁边同学的。';
    else if (N.k < 3) weak = '我到现在还是没法把这些事件按顺序排出来。';
    else weak = '我最后还是搞懂了，只是需要更多时间。';
    const pupils = [{ who: '一位活泼的学生', text: lively }, { who: '一位安静的学生', text: quiet }, { who: '一位学习吃力的学生', text: weak }];

    // colleagues
    const colleagues = [T.colleague];
    if (P.cover > 0) colleagues.push('谢谢你帮忙代课。大家都看在眼里。');
    if (P.behaviour.restorative > 0) colleagues.push('你私下谈过话的那位学生，已经好转了。');
    if (P.behaviour.ignore > 0) colleagues.push('年级主任说，有一次课堂行为问题被放着没管，结果蔓延开了。');
    else if (P.behaviour.refer > 0 && !P.behaviour.restorative) colleagues.push('你把一次行为问题转交了出去。可以理解，但学生都看到了。');
    if (P.parent.ignore > 0) colleagues.push('一封家长邮件搁置太久，年级主任不得不出面。');
    if (P.borrowedW >= 2) colleagues.push('有人的旧幻灯片出现在了你的课上。请带点饼干来。');
    if (S.eventLog.some(function (e) { return EV[e.id].safeguard && e.choice === 'report'; })) colleagues.push('你当天就把学生保护方面的担忧上报了。做得完全正确。');
    if (S.safeFail) colleagues.push('学生保护方面的一次失误，让学校不得不介入。这是红线，而不是风格问题。');

    return { status: ev.status, pass: ev.pass, head: { key: headKey, name: T.name, tag: T.tag }, blend: bl, style: TYPES[top].name,
      rating: rating, mentor: mentor, pupils: pupils, colleagues: colleagues, blind: T.blind, rows: ev.rows };
  }

  const api = { VARS: VARS, LABEL: LABEL, HIDDEN: HIDDEN, WEEKS: WEEKS, ASSETS: ASSETS, OPTIONS: O, EVENTS: EV, CLASSES: CLASSES, FLOOR: FLOOR, floorFor: floorFor, profile: profile, NOTES: NOTES, SLOT_IDS: SLOT_IDS,
    TOTAL_BLOCKS: TOTAL_BLOCKS, MAX_OVERTIME: MAX_OVERTIME,
    createGame: createGame, SIZES: SIZES, className: className, allowed: allowed, budget: budget, validate: validate, resolveWeek: resolveWeek, advance: advance, evaluate: evaluate, openingText: function (w, id) { return WEEKS[w - 1].openings[id]; }, rnd: rnd, report: report, TYPES: TYPES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : this);
