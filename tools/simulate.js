const E=require('../src/engine.js');
const pick=(S,a)=>a[Math.floor(E.rnd(S)*a.length)];
const PREPS=['base','depth','sources','guide','slides_pub','slides_web','design'];
const cfgs=[];['quiet','lively','mixed'].forEach(c=>[15,30].forEach(z=>cfgs.push([c,z])));
const okSlots=(prep,ids)=>ids.filter(i=>E.allowed(i,prep));
function randPlan(S){
  const prep=PREPS.filter(()=>E.rnd(S)<.4);
  const ids=okSlots(prep,E.SLOT_IDS);
  return {prep,opening:pick(S,['question','story','straight']),slots:[0,1,2].map(()=>pick(S,ids)),homework:pick(S,[null,'recall','sourceq','essay','project'].filter(i=>!i||E.allowed(i,prep))),feedback:pick(S,['answers','comments']),post:pick(S,[null,'essay_test','exam'])};
}
function arch(name,S){
  const w=S.week, P=(a)=>pick(S,a);
  const fallback=(prep,list)=>{const o=okSlots(prep,list); return o.length?P(o):'lecture';};
  const mk=(prep,opening,slotPools,hw,fb,post)=>({prep,opening,slots:slotPools.map(p=>fallback(prep,p)),homework:(hw&&E.allowed(hw,prep))?hw:null,feedback:fb,post});
  switch(name){
    case 'slacker': { const prep=P([[],[],['base'],['slides_pub'],['base','slides_pub']]); return mk(prep,'straight',[['lecture','video'],['video','kahoot','quiz','lecture'],['kahoot','quiz','lecture']],P([null,null,'recall']),'answers',null); }
    case 'idol': { const prep=P([['design'],['design','slides_web'],['design','base']]); return mk(prep,P(['question','story']),[['roleplay','kahoot'],['video','roleplay','discussion'],['discussion','kahoot','roleplay']],null,'answers',null); }
    case 'grinder': { const prep=P([['depth','sources'],['base','depth','sources'],['depth','sources','guide']]); return mk(prep,'story',[['sources'],['lecture','sources'],['lecture','quiz']],P(['essay','sourceq']),'comments',P(['essay_test','exam',null])); }
    case 'grinderfull': { const prep=['base','depth','sources','guide','design']; return mk(prep,'story',[['sources'],['discussion','debate'],['lecture','quiz']],'essay','comments',w===4?'exam':'essay_test'); }
    case 'artiste': { const prep=['design','slides_web']; return mk(prep,P(['question','story']),[['roleplay','discussion'],['debate','roleplay'],['discussion','kahoot']],'project','answers',null); }
    case 'textbook': { const prep=P([['base'],['base','slides_pub'],['base','guide']]); return mk(prep,'straight',[['lecture'],['lecture'],['quiz','lecture']],'recall',P(['answers','comments']),w===4?'exam':P([null,'exam'])); }
    case 'newbie': { const prep=P([['base'],['slides_pub'],['base','slides_pub'],[]]); const pool=['lecture','video','quiz','kahoot']; return mk(prep,P(['straight','question','story']),[pool,pool,pool],P([null,'recall','recall']),P(['answers','comments']),P([null,null,'exam'])); }
    case 'funseeker': { const prep=P([['design'],['design','slides_web']]); const pool=['roleplay','kahoot','video','discussion','debate']; return mk(prep,P(['story','question']),[pool,pool,pool],P([null,null,'recall','project']),'answers',P([null,null,'exam'])); }
    case 'balanced': { const prep=['base','guide','design']; const pools={1:[['lecture'],['sources','video'],['kahoot','quiz']],2:[['lecture'],['sources','discussion'],['quiz','kahoot']],3:[['video'],['discussion','sources'],['quiz']],4:[['sources'],['debate','discussion'],['quiz']]}[w]; if(w!==1&&E.rnd(S)<.6) prep.push('sources'); return mk(prep,w===1?'story':'question',pools,w===4?'essay':'sourceq','comments',w===4?'exam':null); }
    case 'casual': { const n=1+Math.floor(E.rnd(S)*3); const pool=['base','guide','sources','design','depth','slides_web'].slice(); const prep=[]; for(let i=0;i<n;i++){ prep.push(pool.splice(Math.floor(E.rnd(S)*pool.length),1)[0]); } const ids=okSlots(prep,E.SLOT_IDS); return {prep,opening:pick(S,['question','story','straight']),slots:[0,1,2].map(()=>pick(S,ids)),homework:pick(S,[null,'recall','sourceq','essay','project'].filter(i=>!i||E.allowed(i,prep))),feedback:pick(S,['answers','comments']),post:pick(S,[null,'essay_test','exam'])}; }
    default: return randPlan(S);
  }
}
function run(name){
  const out={n:0,pass:0,burn:0,head:{},k:0,t:0,i:0,r:0,en:0,pa:0,life:0,ot:0,top:{}};
  for(const [c,z] of cfgs) for(let s=1;s<=60;s++){
    const S=E.createGame(c,s*11+z,z);
    while(!S.finished){
      S.weekEvents.forEach(id=>{ if(!S.eventChoices[id]) S.eventChoices[id]=(E.EVENTS[id].safeguard&&name!=='random'&&name!=='casual')?'report':pick(S,E.EVENTS[id].options).id; });
      let pl=arch(name,S); let v=E.validate(S,pl);
      let guard=0; while(!v.ok&&guard++<10){ pl.prep.pop(); pl.slots=pl.slots.map((x,i)=>E.allowed(x,pl.prep)?x:'lecture'); if(pl.homework&&!E.allowed(pl.homework,pl.prep)) pl.homework=null; v=E.validate(S,pl); }
      if(!v.ok){ pl={prep:[],opening:'straight',slots:['lecture','quiz','kahoot'],homework:null,feedback:'answers',post:null}; }
      E.resolveWeek(S,pl); E.advance(S);
    }
    const R=E.report(S), ev=E.evaluate(S);
    out.n++; out.pass+=ev.status==='passed'; out.burn+=S.burnout;
    out.head[R.head.key]=(out.head[R.head.key]||0)+1;
    out.k+=S.cls.k; out.t+=S.cls.t; out.i+=S.cls.i; out.r+=S.cls.r; out.en+=S.res.energy; out.pa+=S.res.passion; out.life+=S.lifeTotal; out.ot+=S.overtimeTotal;
  }
  return out;
}
const names=['random','casual','slacker','idol','grinder','grinderfull','artiste','textbook','balanced','newbie','funseeker'];
const keys=['slacker','idol','grinder','artiste','textbook','hex','out'];
const res={}; names.forEach(n=>res[n]=run(n));
const pct=(x,n)=>(x/n*100).toFixed(0).padStart(3)+'%';
console.log('玩法       通过  累垮 | '+keys.map(k=>k.padEnd(8)).join(' ')+'| 知识 思维 兴趣 融洽 精力 热情 生活 加班');
names.forEach(nm=>{const o=res[nm],n=o.n; console.log(nm.padEnd(9),pct(o.pass,n),pct(o.burn,n),'|',keys.map(k=>pct(o.head[k]||0,n).padEnd(8)).join(' '),'|',[o.k,o.t,o.i,o.r,o.en,o.pa,o.life,o.ot].map(v=>(v/n).toFixed(1).padStart(4)).join(' '));});
// overall (equal-weight mix of all 7 playstyles)
const tot={}; let N=0; names.filter(n=>n!=='random'&&n!=='casual'&&n!=='newbie'&&n!=='funseeker').forEach(nm=>{N+=res[nm].n; keys.forEach(k=>tot[k]=(tot[k]||0)+(res[nm].head[k]||0));});
console.log('混合(7种玩法各360局,共'+N+'局):',keys.map(k=>k+' '+pct(tot[k],N)).join('  '));
console.log('通过率',pct(names.filter(n=>n!=='random'&&n!=='casual'&&n!=='newbie'&&n!=='funseeker').reduce((a,n)=>a+res[n].pass,0),N),'累垮率',pct(names.filter(n=>n!=='random'&&n!=='casual'&&n!=='newbie'&&n!=='funseeker').reduce((a,n)=>a+res[n].burn,0),N));
