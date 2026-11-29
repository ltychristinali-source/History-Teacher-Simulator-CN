// 不限定玩法的随机模拟：每局先抽一组“个人偏好”，再随机排课。node tools/simulate_free.js [局数]
const E=require('../src/engine.js');
const N=+process.argv[2]||1000;
const pick=(S,a)=>a[Math.floor(E.rnd(S)*a.length)];
const PREPS=['base','depth','sources','guide','slides_pub','slides_web','design'];
const cfgs=[];['quiet','lively','mixed'].forEach(c=>[15,30].forEach(z=>cfgs.push([c,z])));
const stats={n:0,head:{},pass:{},status:{},safeFail:0,burn:0,nan:0,rejected:0,evFreq:{},evCount:0,hexNotPassed:0,artisteLowT:0,grinderNoSrc:0,top:[],byHead:{},wk:{}};
for(let g=0;g<N;g++){
  const [c,z]=cfgs[g%cfgs.length];
  const S=E.createGame(c,g*7919+13,z);
  // personal propensities
  const pp={}; PREPS.forEach(a=>pp[a]=E.rnd(S)); const hwp=E.rnd(S), postp=E.rnd(S), cmt=E.rnd(S), safe=E.rnd(S)<.8;
  while(!S.finished){
    S.weekEvents.forEach(id=>{ stats.evFreq[id]=(stats.evFreq[id]||0)+1; stats.evCount++; if(!S.eventChoices[id]){const e=E.EVENTS[id]; S.eventChoices[id]=(e.safeguard&&safe)?'report':pick(S,e.options).id;} });
    let pl;
    for(let t=0;t<30;t++){
      const prep=PREPS.filter(a=>E.rnd(S)<pp[a]);
      const ids=E.SLOT_IDS.filter(i=>E.allowed(i,prep));
      const hws=[null,'recall','sourceq','essay','project'].filter(i=>!i||E.allowed(i,prep));
      pl={prep,opening:pick(S,['question','story','straight']),slots:[0,1,2].map(()=>pick(S,ids)),homework:E.rnd(S)<hwp?pick(S,hws):null,feedback:E.rnd(S)<cmt?'comments':'answers',post:E.rnd(S)<postp?pick(S,['essay_test','exam']):null};
      if(E.validate(S,pl).ok) break; pl=null; stats.rejected++;
    }
    if(!pl) pl={prep:[],opening:'straight',slots:['lecture','quiz','kahoot'],homework:null,feedback:'answers',post:null};
    E.resolveWeek(S,pl); E.advance(S);
  }
  const R=E.report(S), P=E.profile(S); stats.n++;
  const k=R.head.key; stats.head[k]=(stats.head[k]||0)+1; stats.status[R.status]=(stats.status[R.status]||0)+1;
  if(S.safeFail) stats.safeFail++; if(S.burnout) stats.burn++;
  if([S.cls.i,S.cls.r,S.cls.k,S.cls.t,S.res.energy,S.res.passion].some(v=>!isFinite(v))) stats.nan++;
  if(k==='hex'&&R.status!=='passed') stats.hexNotPassed++;
  if(k==='artiste'&&S.cls.t<4.5) stats.artisteLowT++;
  if(k==='grinder'&&P.sourcesW<4&&P.depthW<2) stats.grinderNoSrc++;
  stats.top.push(R.blend[0].pct);
  const b=stats.byHead[k]=stats.byHead[k]||{n:0,k:0,t:0,i:0,r:0,life:0,ot:0,en:0};
  b.n++;b.k+=S.cls.k;b.t+=S.cls.t;b.i+=S.cls.i;b.r+=S.cls.r;b.life+=S.lifeTotal;b.ot+=S.overtimeTotal;b.en+=S.res.energy;
  stats.pass[k]=(stats.pass[k]||0)+(R.status==='passed');
  stats.wk[S.history.length]=(stats.wk[S.history.length]||0)+1;
}
const pc=x=>(x/stats.n*100).toFixed(1)+'%';
console.log('局数',stats.n);
console.log('最终结局：',Object.entries(stats.head).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+pc(v)).join('  '));
console.log('状态：',Object.entries(stats.status).map(([k,v])=>k+' '+pc(v)).join('  '));
console.log('安全守护失误',pc(stats.safeFail),'累垮',pc(stats.burn),'NaN',stats.nan,'无法通过校验重抽次数',stats.rejected);
console.log('异常：hex非通过',stats.hexNotPassed,'艺术家思维<4.5',stats.artisteLowT,'卷王无史料无论文',stats.grinderNoSrc);
console.log('各结局均值（知识 思维 兴趣 融洽 精力 生活块 加班块）：');
Object.entries(stats.byHead).forEach(([k,b])=>console.log(' ',k.padEnd(9),String(b.n).padStart(4),[b.k,b.t,b.i,b.r,b.en,b.life,b.ot].map(v=>(v/b.n).toFixed(1).padStart(5)).join(' ')));
console.log('第一名占比均值',(stats.top.reduce((a,b)=>a+b,0)/stats.top.length).toFixed(0)+'%','；≥90%占',(stats.top.filter(x=>x>=90).length/stats.n*100).toFixed(0)+'%','；<50%占',(stats.top.filter(x=>x<50).length/stats.n*100).toFixed(0)+'%');
console.log('突发事件出现次数（每局均值',(stats.evCount/stats.n).toFixed(1)+'）：',Object.entries(stats.evFreq).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join('  '));
console.log('结束周数分布',JSON.stringify(stats.wk));
