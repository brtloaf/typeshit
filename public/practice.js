/* typesh!t: the practice tab. Six units of lessons on a map. Each lesson is a short game:
   earn up to three stars, collect xp, level up, and beat the boss at the end of a unit to open the next one. */
const PR_BLOCK=new Set(atob('ZmFnIGZhZ3MgZmFnZ290IGZhZ2dvdHMgZHlrZSBkeWtlcyBraWtlIGtpa2VzIHNwaWMgc3BpY3MgY2hpbmsgY2hpbmtzIGdvb2sgZ29va3MgbmlnZ2VyIG5pZ2dlcnMgbmlnZ2EgcmV0YXJkIHJldGFyZHMgcmV0YXJkZWQgdHJhbm55IHRyYW5uaWVzIHdldGJhY2sgd2V0YmFja3MgY29vbiBjb29ucyBzbHV0IHNsdXRzIHdob3JlIHdob3JlcyBjdW50IGN1bnRzIHR3YXQgdHdhdHMgcmFwZSByYXBlZCByYXBlcyByYXBpc3QgamFwIGphcHMgcGFraSBwYWtpcyBob21vIGhvbW9zIG5lZ3JvIG5lZ3JvZXMgZ3lwIGd5cHBlZCBzcGF6IGhvbmt5IGhvbmtpZXMgZGFnbyBkYWdvcyB3b3Agd29wcyBrcmF1dCBrcmF1dHMgZ3JpbmdvIGdyaW5nb3MgdGl0cyB0aXR0eSBkaWxkbyBkaWxkb3MgY29jayBjb2NrcyBwZW5pcyB2YWdpbmEgYW51cyBhbmFsIHBvcm4gcG9ybm8gbmF6aSBuYXppcyBoaXRsZXI=').split(' '));   /* never show these in drills */
const FINGER={};
[['left pinky','1qaz'],['left ring','2wsx'],['left middle','3edc'],['left index','45rtfgvb'],['right index','67yuhjnm'],['right middle','8ik,'],['right ring','9ol.'],['right pinky',"0-p;'/"],['thumbs',' ']].forEach(([f,ks])=>[...ks].forEach(k=>FINGER[k]=f));
const SHIFTED={'!':'1','?':'/','"':"'",':':';','_':'-','@':'2','#':'3','$':'4','%':'5','&':'7','(':'9',')':'0'};
const baseKey=c=>SHIFTED[c]||c.toLowerCase();
const needsShift=c=>!!SHIFTED[c]||(c>='A'&&c<='Z');
const LEFTKEYS=new Set('12345qwertasdfgzxcvb');
const HOME='asdfghjkl',TOPR='qwertyuiop',BOTR='zxcvbnm',ABC26='abcdefghijklmnopqrstuvwxyz';

/* ---------- text makers ---------- */
let prDictArr=null;
/* the big dictionary has odd words in it, so it only fills in when the everyday list runs short */
const prDict=()=>DICT?(prDictArr||(prDictArr=[...DICT].filter(w=>w.length>=3&&w.length<=9&&/[aeiouy]/.test(w)&&!/(.)\1\1/.test(w)&&!/^[ivxlcdm]+$/.test(w)&&!PR_BLOCK.has(w)))):[];
const CURATED=[...new Set(ALL)].filter(w=>!PR_BLOCK.has(w));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function pickN(pool,n){const out=[];for(let i=0;i<n&&pool.length;i++){let w,t=0;do{w=pool[Math.floor(Math.random()*pool.length)]}while((w===out[out.length-1]||w===out[out.length-2])&&++t<8);out.push(w)}return out}
function groups(keys,n,focus=keys){
  const out=[];
  for(let i=0;i<n;i++){let g='';const len=ri(2,4);for(let j=0;j<len;j++)g+=(Math.random()<.6?focus:keys)[Math.floor(Math.random()*(Math.random()<.6?focus:keys).length)];out.push(g)}
  return out.map(g=>[...g].map(c=>c).join(''));
}
/* real words made only from the allowed letters, leaning on ones that use the focus letters */
function words(allowed,n,focus='',min=2,max=9){
  const ok=w=>w.length>=min&&w.length<=max&&[...w].every(c=>allowed.includes(c));
  const hasF=w=>!focus||[...focus].some(c=>w.includes(c));
  const cur=CURATED.filter(w=>ok(w)&&hasF(w)),ext=cur.length>=40?[]:shuf(prDict().filter(w=>ok(w)&&hasF(w)&&w.length<=7)).slice(0,Math.max(30,120-cur.length*3));
  let pool=cur.concat(cur,cur,ext);
  if(pool.length<6)pool=pool.concat(CURATED.filter(ok),shuf(prDict().filter(ok)).slice(0,200));
  if(pool.length<6)return groups(allowed.replace(/[^a-z;]/g,''),n,focus||allowed);
  return pickN(pool,n);
}
const cap1=w=>w[0].toUpperCase()+w.slice(1);
const PROPER="Paris London Tokyo Texas Ohio Monday Friday Sunday April June July Alice James Maria Oscar Nina Leo Rosa Omar Mars Venus Pacific Africa Canada Berlin Chicago Boston Dallas Kyoto Lima Oslo Nile Everest".split(' ');
/* everyday words made only from home row letters */
const HOMEWORDS='add ads all alas as ash ask asks dad dads dash fad fads fall falls flag flags flash flask gag gal gas glad glass had half hall halls has hash jag lad lads lag lags lash lass sad saga salad salads salsa sash shall gash gals flasks dash lash'.split(' ');
const SAMEFINGER="decide number brief great under funny myth jump hunt nurse music minimum column older solo polo kids bright after free true street cedar receive any many anyone lumber humming hymn ground grunt frown fresh bread broken sunny hunger ninety numb kiln ceded debt hurry".split(' ');
const PAIRS=/th|he|in|er|an|re|on|at|en|nd/;
const CHUNKS='the and ing ion tion ent her for ter was you ith ver all thi tha ere ate his con'.split(' ');
function oneHand(n){
  const L=new Set('qwertasdfgzxcvb'),Rt=new Set('yuiophjklnm');
  const pool=CURATED.concat(prDict());
  const left=pool.filter(w=>w.length>=4&&[...w].every(c=>L.has(c))),right=pool.filter(w=>w.length>=3&&[...w].every(c=>Rt.has(c)));
  const star=['stewardesses','aftereffects','monopoly','lollipop'].filter(w=>!DICT||DICT.has(w));
  const a=pickN(left,n),b=pickN(right,n),out=[];
  for(let i=0;i<n;i++)out.push(i%2?b[i]:a[i]);
  star.forEach((w,i)=>out.splice(4+i*6,0,w));
  return out.slice(0,n);
}
function numbers(n){
  const T=[()=>`room ${ri(100,999)}`,()=>`${ri(2,99)} ${rnd(['cats','dogs','days','keys','miles','songs','boxes','people','tacos'])}`,()=>`in ${ri(1900,2030)}`,
    ()=>`call ${ri(200,999)} ${ri(1000,9999)}`,()=>`${ri(1,12)} to ${ri(1,12)}`,()=>`page ${ri(1,400)}`,()=>`${ri(10,99)} percent`,()=>`top ${ri(3,50)}`,()=>`${ri(1,9)}0${ri(0,9)} ${rnd(['main','oak','elm','pine'])} st`];
  return Array.from({length:n},()=>rnd(T)()).join(' ').split(' ');
}
function capitals(n){return Array.from({length:n},()=>Math.random()<.4?rnd(PROPER):Math.random()<.5?cap1(rnd(COMMON.filter(w=>w.length>2))):rnd(COMMON))}
function punctuated(n){return words(ABC26,n,'xz',2,8).map(w=>Math.random()<.3?w+rnd([',',',','.']):w)}
function sentences(k){return shuf(SENT).slice(0,k).join(' ').split(' ')}
function weakLetters(){
  const ks=Object.entries(store.keys).filter(([k,v])=>/[a-z]/.test(k)&&v.n>=10);
  if(ks.length<6)return '';
  const sc=([k,v])=>(v.m/v.n)*4+(v.c?v.t/v.c/1000:0);
  return ks.sort((a,b)=>sc(b)-sc(a)).slice(0,5).map(x=>x[0]).join('');
}

/* ---------- the lessons ---------- */
const PR_UNITS=[
  {name:'home row',desc:'where your fingers live',boss:'the home row hydra'},
  {name:'reaching up',desc:'the top row, one finger at a time',boss:'the top row titan'},
  {name:'reaching down',desc:'the bottom row and the last few letters',boss:'the bottom row beast'},
  {name:'patterns',desc:'the letter pairs and chunks english is built from',boss:'the bigram basilisk'},
  {name:'precision',desc:'clean, steady, capitalised and punctuated',boss:'the glass golem'},
  {name:'speed',desc:'bursts, numbers and stamina',boss:'the qwerty kraken'}];
const PR_GOALS=[[90,12],[92,18],[93,24],[94,30],[95,32],[95,40]];
const STREAM=n=>()=>words(ABC26,n,'',2,9);
const PR_LESSONS=[
  {u:0,id:'fj',name:'f and j',keys:'fj',gen:()=>groups('fj',22),tip:'feel the little bumps on f and j? they are there so your index fingers can find home without looking. every lesson starts from here: left index on f, right index on j, thumbs over the space bar.'},
  {u:0,id:'asdf',name:'left hand home',keys:'asdf',gen:()=>groups('asdf',24),tip:'your left hand owns a, s, d and f: pinky, ring, middle, index. rest them lightly, like a piano you do not want to wake up. press, then let the finger float back.'},
  {u:0,id:'jkl',name:'right hand home',keys:'jkl;',gen:()=>groups('jkl;',24),tip:'the right hand mirrors the left: j, k, l and the semicolon. the semicolon is your right pinky\'s home, even if it rarely gets pressed.'},
  {u:0,id:'homewords',name:'home row words',keys:HOME,gen:()=>pickN(HOMEWORDS,24),tip:'g and h are the stretch keys: your index fingers slide one key inward to reach them. on qwerty only about a third of what you type sits on the home row, so these fingers must always come back here.'},
  {u:0,id:'b0',boss:true,keys:HOME,gen:()=>pickN(HOMEWORDS,160),tip:'a beast that only speaks in home row. every clean word cuts it down. every typo heals it.'},

  {u:1,id:'ei',name:'e and i',keys:'ei',gen:()=>words(HOME+'ei',24,'ei'),tip:'your middle fingers reach straight up: d to e, k to i. move the finger, not the hand, and come straight back down.'},
  {u:1,id:'rtyu',name:'r t y u',keys:'rtyu',gen:()=>words(HOME+'eirtyu',24,'rtyu'),tip:'each index finger covers two columns, so they do more work than any other finger. r and t belong to the left index, y and u to the right.'},
  {u:1,id:'wqop',name:'w q o p',keys:'wqop',gen:()=>words(HOME+'eirtyuwqop',24,'wqop'),tip:'ring fingers and pinkies are the weakest and least independent. go slower here than feels necessary. accuracy now buys speed later.'},
  {u:1,id:'topwords',name:'top and home',keys:TOPR,gen:()=>words(HOME+TOPR,28),tip:'everything above the home row is open. read a word ahead while your fingers finish the current one.'},
  {u:1,id:'b1',boss:true,keys:TOPR,gen:()=>words(HOME+TOPR,160),tip:'it stands on the top row and swings at your pinkies. keep them clean.'},

  {u:2,id:'cvbnm',name:'c v b n m',keys:'cvbnm',gen:()=>words(HOME+TOPR+'cvbnm',26,'cvbnm'),tip:'curl down. the left index takes v and b, the right index takes n and m. b is the classic mix-up: it sits near the middle but belongs to the left hand.'},
  {u:2,id:'xz',name:'x z , .',keys:'xz,.',gen:()=>punctuated(24),tip:'z and x belong to your left pinky and ring finger. the comma and period belong to your right middle and ring fingers.'},
  {u:2,id:'all',name:'every letter',keys:ABC26,gen:()=>words(ABC26,30),tip:'all 26 letters are yours now. aim for a smooth, even rhythm rather than bursts.'},
  {u:2,id:'b2',boss:true,keys:BOTR,gen:STREAM(170),tip:'it lurks under the home row. it is slower than the others, and hits much harder.'},

  {u:3,id:'pairs',name:'top letter pairs',keys:'thiner',gen:()=>pickN(CURATED.filter(w=>PAIRS.test(w)),30),tip:'th is the most common letter pair in english, followed by he, in, er and an. drill them until each one is a single movement instead of two.'},
  {u:3,id:'chunks',name:'building blocks',keys:'thigon',gen:()=>{const o=[];for(let i=0;i<15;i++){const c=rnd(CHUNKS);const m=CURATED.filter(w=>w.includes(c)&&w!==c);o.push(c,m.length?rnd(m):c)}return o},tip:'fast typists do not spell. they fire off the, and, ing and tion as single bursts. this lesson pairs each chunk with a word that contains it.'},
  {u:3,id:'onehand',name:'one hand only',keys:'qwertasdfgzxcvb',gen:()=>oneHand(24),tip:'stewardesses is one of the longest words you can type with the left hand alone. one handed words are slow because the hands cannot take turns. keep the rhythm even through them.'},
  {u:3,id:'samefinger',name:'same finger',keys:'decunm',gen:()=>pickN(SAMEFINGER,26),tip:'some pairs make one finger do two jobs in a row, like the e and d in decide or the u and n in under. they are the hardest pairs on qwerty. keep the finger loose and let it travel.'},
  {u:3,id:'b3',boss:true,keys:'thiner',gen:()=>pickN(CURATED.filter(w=>PAIRS.test(w)),170),tip:'it hisses in pairs: th, he, in, er. strike before it strikes twice.'},

  {u:4,id:'glass',name:'glass keyboard',type:'glass',keys:'',gen:()=>pickN(COMMON,30),tip:'three cracks and the glass shatters. go at whatever speed keeps you clean. accuracy builds the muscle memory that speed is made of.'},
  {u:4,id:'flow',name:'slow is smooth',type:'flow',keys:'',gen:()=>pickN(COMMON,30),tip:'even keystrokes beat fast bursts with pauses in between. this lesson scores how steady your rhythm is, not how fast you go.'},
  {u:4,id:'caps',name:'capitals',keys:'',gen:()=>capitals(24),tip:'use the shift key on the opposite hand from the letter: right shift for a, left shift for j. both hands stay home.'},
  {u:4,id:'punct',name:'real sentences',keys:'',gen:()=>sentences(2),tip:'capitals, commas, apostrophes, quotes. real writing is messy. read each sentence once before you start.'},
  {u:4,id:'b4',boss:true,heal:6,keys:'',gen:()=>sentences(9),tip:'made of glass and grudges. typos heal it twice as much as the other bosses.'},

  {u:5,id:'sprint',name:'sprint',type:'timed',secs:15,keys:'',gen:()=>pickN(COMMON.filter(w=>w.length<=4),80),tip:'fifteen seconds, short words, everything you have.'},
  {u:5,id:'hundred',name:'the hundred',keys:'',gen:()=>pickN(COMMON.slice(0,100),35),tip:'the hundred most common words make up about half of everything written in english. type them enough and they stop being letters.'},
  {u:5,id:'numbers',name:'number row',keys:'1234567890',gen:()=>numbers(10),tip:'the number row is the longest reach on the board. keep your wrists still, stretch the finger, and come back home.'},
  {u:5,id:'haul',name:'the long haul',type:'timed',secs:60,keys:'',gen:STREAM(220),tip:'a full minute. most people fade after thirty seconds. hold your pace all the way to the end.'},
  {u:5,id:'b5',boss:true,keys:'',gen:()=>shuf(STREAM(140)().concat(sentences(4))),tip:'the qwerty layout goes back to the sholes and glidden typewriter of the 1870s. its kraken has been waiting ever since.'}
];
PR_LESSONS.forEach((l,i)=>{l.n=i;if(l.boss){l.name=PR_UNITS[l.u].boss;l.type='boss'}l.type=l.type||'drill'});
const PR_EXTRA=[
  {id:'weak',name:'weak keys',type:'drill',u:-1,keys:'',gen:()=>words(ABC26,30,weakLetters()||'qzxj'),tip:'built from your own stats: the letters you miss most and reach slowest. it changes as you improve.'},
  {id:'free',name:'free practice',type:'drill',u:-1,keys:'',gen:()=>words(ABC26,40),tip:'no stars, no pressure. just words.'}
];
const prFind=id=>PR_LESSONS.find(l=>l.id===id)||PR_EXTRA.find(l=>l.id===id);

/* ---------- progress, xp and levels ---------- */
const PRS=()=>store.learn||(store.learn={stars:{},best:{},xp:0,days:[],tgt:'std'});
const lvlOf=xp=>{let L=1;while(xp>=25*(L+1)*L)L++;return L};
const lvlStart=L=>25*L*(L-1);
const RANKS=[[1,'hunt and peck'],[3,'two finger wonder'],[5,'home row hero'],[7,'keysmith'],[9,'touch typist'],[12,'speed demon'],[15,'keyboard wizard'],[20,'typesh!t legend']];
const rankOf=L=>RANKS.filter(r=>L>=r[0]).pop()[1];
const unitOpen=u=>u<=0||(PRS().stars[PR_LESSONS.find(l=>l.boss&&l.u===u-1).id]||0)>0;
function goals(l){
  const [acc,w]=PR_GOALS[Math.max(0,l.u)];
  if(PRS().tgt!=='mine')return {acc,wpm:w};
  const sp=store.hist.filter(e=>['classic','sentences','race'].includes(e.m)&&e.w>0).slice(-15).map(e=>e.w);
  if(sp.length<3)return {acc,wpm:w};
  const avg=sp.reduce((a,b)=>a+b,0)/sp.length;
  return {acc,wpm:Math.max(w,Math.round(avg*(.5+Math.max(0,l.u)*.08)))};
}
function streak(){
  const ds=new Set(PRS().days);let n=0,d=dayNum();if(!ds.has(d))d--;
  while(ds.has(d)){n++;d--}return n;
}
const starStr=n=>'★'.repeat(n)+'☆'.repeat(3-n);

/* ---------- on-screen keyboard with finger hints ---------- */
function kbHTML(next,focus=''){
  const nb=next?baseKey(next):'',fing=nb?FINGER[nb]:'',sh=next&&needsShift(next)?(LEFTKEYS.has(nb)?'rs':'ls'):'';
  const key=k=>`<span class="pk${k===nb?' next':''}${focus.includes(k)?' focus':''}${fing&&FINGER[k]===fing&&k!==nb?' fing':''}">${k}</span>`;
  const rows=['1234567890-','qwertyuiop','asdfghjkl;\'','zxcvbnm,./'];
  return `<div class="pkb">${rows.map((r,i)=>`<div style="padding-left:${[0,.9,1.25,1.8][i]}em">${i===3?`<span class="pk wide${sh==='ls'?' next':''}">shift</span>`:''}${[...r].map(key).join('')}${i===3?`<span class="pk wide${sh==='rs'?' next':''}">shift</span>`:''}</div>`).join('')}
    <div style="padding-left:4.2em"><span class="pk space${nb===' '?' next':''}">space</span></div></div>
    <div class="cap pfinger">${next?(nb===' '?'thumb':fing)+(sh?' + '+(sh==='ls'?'left':'right')+' shift':''):'&nbsp;'}</div>`;
}

/* ---------- screens ---------- */
let PS={screen:'map'},prTick=0;
const UICON=n=>`<text x="12" y="16.6" text-anchor="middle" font-size="13" font-weight="700" stroke="none" fill="currentColor" font-family="ui-monospace,monospace">${n}</text>`;
function practiceSide(){
  const items=[{id:'x',label:'anytime',icon:'<path d="M12 12c-2-3-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1 6-4zm0 0c2 3 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1-6 4z"/>'}]
    .concat(PR_UNITS.map((u,i)=>({id:String(i),label:`${i+1}. ${u.name}${unitOpen(i)?'':' (locked)'}`,icon:UICON(i+1),dim:!unitOpen(i)})));
  if(PS.screen==='map')setSide(items.map(t=>({...t,target:'#pu-'+t.id})),null,'Practice units');
  else{const l=prFind(PS.id),u=l&&l.u>=0?String(l.u):'x';setSide(items.map(t=>({...t,on:t.id===u})),id=>{clearInterval(prTick);PS={screen:'map'};drawPractice();const n=$('#pu-'+id);if(n)n.scrollIntoView({block:'start'})},'Practice units')}
}
function drawPractice(){
  clearInterval(prTick);
  if(typeof loadDaily==='function')loadDaily();   /* the big dictionary gives the early lessons more real words */
  if(PS.screen==='intro')return prIntro();
  if(PS.screen==='done')return prDone();
  PS={screen:'map'};
  const P=PRS(),L=lvlOf(P.xp),into=P.xp-lvlStart(L),span=lvlStart(L+1)-lvlStart(L);
  const total=PR_LESSONS.reduce((a,l)=>a+(P.stars[l.id]||0),0),cleared=PR_LESSONS.filter(l=>P.stars[l.id]).length;
  const nextUp=PR_LESSONS.find(l=>unitOpen(l.u)&&!P.stars[l.id]);
  PS.nextUp=nextUp&&nextUp.id;
  const sk=streak(),weak=weakLetters();
  const num=l=>l.n+1-PR_LESSONS.filter(x=>x.boss&&x.n<l.n).length-PR_LESSONS.filter(x=>x.u<l.u&&!x.boss).length;
  const CROWN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>';
  const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const LOCK='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  /* level ring: how far into the current level you are */
  const R=26,C=2*Math.PI*R,ring=`<svg class="pring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${R}" class="pr-bg"/><circle cx="32" cy="32" r="${R}" class="pr-fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-into/span)).toFixed(1)}"/></svg>`;
  const hero=nextUp?(()=>{
    const g=goals(nextUp),u=PR_UNITS[nextUp.u],first=nextUp.tip.split('. ')[0].replace(/\.$/,'')+'.';
    return `<section class="phero${nextUp.boss?' boss':''}"><div class="phero-main">
      <small class="eyebrow">${nextUp.boss?'boss fight':'up next'} · unit ${nextUp.u+1}, ${u.name}</small>
      <h3>${esc(nextUp.name)}</h3><p>${esc(first)}</p>
      <ul class="pgoals">${goalLines(nextUp,g).map((t,i)=>`<li><span class="stars">${'★'.repeat(i+1)}</span>${t}</li>`).join('')}</ul></div>
      <button class="solid pgo" data-l="${nextUp.id}">${nextUp.boss?'fight':'start'} <kbd>enter</kbd></button></section>`;
  })():`<section class="phero done"><div class="phero-main"><small class="eyebrow">all clear</small><h3>every lesson has a star</h3>
      <p>go back for three stars on each, switch targets to your own speed below, or drill your weak keys.</p></div>
      <button class="solid pgo" data-l="weak">weak keys</button></section>`;
  const step=l=>{
    const s=P.stars[l.id]||0,b=P.best[l.id],isNext=l.id===PS.nextUp;
    return `<button class="pstep${l.boss?' boss':''}${s?' done':''}${isNext?' next':''}${s===3?' perfect':''}" data-l="${l.id}" aria-label="${esc(l.name)}, ${s} of 3 stars">
      <span class="pdot">${l.boss?CROWN:s===3?CHECK:num(l)}</span>
      <b>${esc(l.name)}</b><span class="stars" aria-hidden="true">${starStr(s)}</span><em>${b&&b.wpm?b.wpm+' wpm best':isNext?'up next':l.boss?'boss':'&nbsp;'}</em></button>`;
  };
  const unit=(u,i)=>{
    const open=unitOpen(i),ls=PR_LESSONS.filter(l=>l.u===i),got=ls.reduce((a,l)=>a+(P.stars[l.id]||0),0),max=ls.length*3;
    const complete=open&&ls.every(l=>P.stars[l.id]),current=nextUp&&nextUp.u===i;
    const state=!open?'locked':complete?'complete':current?'current':'open';
    const chip={locked:'locked',complete:got===max?'perfect':'complete',current:'in progress',open:'open'}[state];
    return `<section class="pu ${state}" id="pu-${i}">
      <div class="pu-head"><span class="pu-badge">${!open?LOCK:complete?CHECK:i+1}</span>
        <div class="pu-title"><h3>${u.name}</h3><p>${open?u.desc:`beat <b>${PR_UNITS[i-1].boss}</b> at the end of unit ${i} to open this`}</p></div>
        <div class="pu-prog"><span class="chip ${state}">${chip}</span><i><b style="width:${Math.round(100*got/max)}%"></b></i><small>${got}/${max} stars</small></div></div>
      <div class="ppath">${ls.map(l=>open?step(l):`<span class="pstep ghost${l.boss?' boss':''}"><span class="pdot">${l.boss?CROWN:num(l)}</span><b>${esc(l.name)}</b></span>`).join('')}</div></section>`;
  };
  $('#practice').innerHTML=`<div class="phead"><h2>practice</h2>
      <div class="ptargets"><span>targets</span><div class="bar"><button data-tgt="std" class="${P.tgt!=='mine'?'on':''}" title="goals made for learning">standard</button><button data-tgt="mine" class="${P.tgt==='mine'?'on':''}" title="speed goals raised to your recent pace">my speed</button></div></div></div>
    <div class="pprofile">
      <div class="plvl">${ring}<span class="plvl-n">${L}</span><div><b>${rankOf(L)}</b><small>level ${L} · ${span-into} xp to level ${L+1}</small></div></div>
      <div class="pchips"><div><small>stars</small><b>${total}<span>/${PR_LESSONS.length*3}</span></b></div><div><small>cleared</small><b>${cleared}<span>/${PR_LESSONS.length}</span></b></div><div><small>streak</small><b>${sk}<span> day${sk===1?'':'s'}</span></b></div></div>
    </div>
    ${hero}
    <section class="pquick" id="pu-x"><h4>quick practice <span class="dim">anytime, no stars</span></h4><div class="pquick-row">
      <button class="pqcard" data-l="weak"><b>weak keys</b><span>${weak?`built from your stats: ${[...weak].map(c=>`<kbd>${c}</kbd>`).join(' ')}`:'play a few games and this targets your shakiest letters'}</span></button>
      <button class="pqcard" data-l="free"><b>free practice</b><span>forty everyday words, no goals, no pressure</span></button></div></section>
    <div class="punits">${PR_UNITS.map(unit).join('')}</div>`;
  practiceSide();
}
$('#practice').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tgt){PRS().tgt=b.dataset.tgt;save();return drawPractice()}
  if(b.dataset.l){PS={screen:'intro',id:b.dataset.l};return drawPractice()}
  if(b.dataset.act)prAct(b.dataset.act);
});
function prAct(a){
  if(a==='map'){PS={screen:'map'};drawPractice()}
  else if(a==='start')prStart(PS.id);
  else if(a==='retry'){PS={screen:'intro',id:PS.id};prStart(PS.id)}
  else if(a==='next'){const l=prFind(PS.id),n=PR_LESSONS[(l.n??-2)+1];PS=n&&unitOpen(n.u)?{screen:'intro',id:n.id}:{screen:'map'};drawPractice()}
}

function goalLines(l,g){
  if(l.type==='boss')return [`defeat it within 60 seconds`,`defeat it with ${g.acc}% accuracy`,`defeat it with ${g.acc}% and 15 seconds to spare`];
  if(l.type==='glass')return ['finish without shattering the glass',`finish at ${Math.round(g.wpm*.8)} wpm`,`finish at ${g.wpm} wpm`];
  if(l.type==='flow')return ['finish the lesson','keep your rhythm 55% steady',`keep it 65% steady with ${g.acc}% accuracy`];
  if(l.u<0)return [];
  return [l.type==='timed'?'keep typing until time runs out':'finish the lesson',`${g.acc}% accuracy`,`${g.acc}% accuracy and ${g.wpm} wpm`];
}
const lhead=l=>`<div class="lhead"><button data-act="map">&larr; map</button><h2>${esc(l.name)}</h2><span class="dim">${l.u<0?'anytime':`unit ${l.u+1} · ${PR_UNITS[l.u].name}`}</span></div>`;
function prIntro(){
  const l=prFind(PS.id),g=goals(l),P=PRS(),b=P.best[l.id],got=P.stars[l.id]||0;
  $('#practice').innerHTML=lhead(l)+`<div class="pintro">
    <div class="ptipcard"><small class="eyebrow">${l.boss?'boss':'the idea'}</small><p class="ltip">${esc(l.tip)}</p></div>
    ${l.u>=0?`<div class="pgoalcard"><small class="eyebrow">stars</small><ul class="pgoals">${goalLines(l,g).map((t,i)=>`<li class="${got>i?'got':''}"><span class="stars">${'★'.repeat(i+1)}</span>${t}</li>`).join('')}</ul>${b?`<p class="cap">your best: ${starStr(got)} · ${b.wpm} wpm · ${b.acc}%</p>`:''}</div>`:''}
    </div>
    ${l.keys?`<div class="pkbwrap"><small class="eyebrow">keys in this lesson</small>${kbHTML('',l.keys)}</div>`:''}
    <div class="frow"><button class="solid pgo" data-act="start">${l.boss?'fight':'start'} <kbd>enter</kbd></button><button data-act="map">back to the map <kbd>esc</kbd></button></div>`;
  practiceSide();
}

/* ---------- running a lesson ---------- */
let PR=null;
function prStart(id){
  clearInterval(prTick);
  const l=prFind(id),g=goals(l);
  const text=l.gen().join(' ');
  PR={l,g,text,i:0,errs:0,missed:new Set(),t0:0,last:0,combo:0,bestCombo:0,kt:{},km:{},iv:[],cracks:0,wordClean:true,end:0,
    hp:0,hpMax:Math.max(60,Math.round(g.wpm*5*.75)),heal:l.heal||3,secs:l.type==='boss'?60:l.secs||0};
  PR.hp=PR.hpMax;
  PS={screen:'run',id};
  $('#practice').innerHTML=lhead(l)+`<div id="lhud" class="hudline"></div>
    <div class="lbar${l.type==='boss'?' hp':''}"><b id="lprog"></b></div>
    <div class="ltext"><div id="linner">${prTextHTML(text)}</div></div>
    <div id="lkb">${kbHTML(text[0],l.keys)}</div>
    <p class="cap">${l.type==='boss'?'the clock starts on your first key. ':''}wrong keys do not move you forward. <kbd>tab</kbd> restart, <kbd>esc</kbd> back to the map.</p>`;
  practiceSide();
  PR.els=[...$('#linner').querySelectorAll('i')];
  prPaint();focusKb();
}
function prTextHTML(t){return t.split(' ').map(w=>`<span class="lw">${[...w].map(c=>`<i>${esc(c)}</i>`).join('')}</span>`).join('<i class="sp"> </i>')}
const prMin=()=>PR.t0?Math.max(.5,((PR.end||performance.now())-PR.t0)/1000)/60:1/60;
const prWpm=()=>PR.t0?Math.round(PR.i/5/prMin()):0;
const prAcc=()=>PR.i+PR.errs?Math.round(100*PR.i/(PR.i+PR.errs)):100;
function prSteady(){
  const v=PR.iv.filter(x=>x<1500);if(v.length<8)return 0;
  const m=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length);
  return Math.max(0,Math.round(100*(1-sd/m)));
}
function prLeft(){return PR.secs?Math.max(0,PR.secs-(PR.t0?(performance.now()-PR.t0)/1000:0)):0}
function prPaint(){
  const l=PR.l,el=PR.els[PR.i];
  PR.els.forEach((e,j)=>{if(j>=PR.i-1&&j<=PR.i+1)e.classList.toggle('cur',j===PR.i)});
  const bits=[];
  if(l.type==='boss')bits.push(`${PR.hp}<small>hp left</small>`,`<small>${Math.ceil(prLeft())}s</small>`);
  else if(l.type==='timed')bits.push(`${Math.ceil(prLeft())}<small>seconds</small>`);
  else bits.push(`${Math.round(100*PR.i/PR.text.length)}%<small>done</small>`);
  bits.push(`<small>${prWpm()} wpm</small>`,`<small>${prAcc()}%</small>`);
  if(l.type==='glass')bits.push(`<small class="${PR.cracks?'bad':''}">${'◆'.repeat(PR.cracks)}${'◇'.repeat(3-PR.cracks)}</small>`);
  if(l.type==='flow')bits.push(`<small>${PR.iv.length>=8?prSteady()+'% steady':'finding your rhythm'}</small>`);
  if(PR.combo>=10)bits.push(`<small class="combo">combo ${PR.combo}</small>`);
  $('#lhud').innerHTML=bits.join('');
  $('#lprog').style.transform=`scaleX(${l.type==='boss'?PR.hp/PR.hpMax:l.type==='timed'?prLeft()/PR.secs:PR.i/PR.text.length})`;
  if(el){
    const y=el.offsetTop,row=el.offsetHeight*1.5;
    $('#linner').style.transform=`translateY(${-Math.max(0,y-row)}px)`;
  }
  $('#lkb').innerHTML=kbHTML(PR.text[PR.i],l.keys);
}
function prType(ch){
  if(!PR||PS.screen!=='run')return;
  const now=performance.now(),want=PR.text[PR.i],l=PR.l;
  if(!PR.t0){PR.t0=now;PR.last=now;if(PR.secs)prTick=setInterval(()=>{prPaint();if(prLeft()<=0)prFinish(l.type==='boss'?'time':'')},200)}
  if(ch===want){
    const d=now-PR.last;PR.last=now;
    if(PR.i>0){PR.iv.push(d);if(d<1500){const k=baseKey(want);(PR.kt[k]||(PR.kt[k]=[0,0]))[0]+=d;PR.kt[k][1]++}}
    logKey(want,true);
    PR.els[PR.i].classList.add(PR.missed.has(PR.i)?'bad':'ok');
    PR.combo++;PR.bestCombo=Math.max(PR.bestCombo,PR.combo);
    PR.i++;
    if(l.type==='boss'&&(want===' '||PR.i===PR.text.length)){
      const ws=PR.text.lastIndexOf(' ',PR.i-2)+1,len=PR.i-ws;
      const dmg=PR.wordClean?len:Math.ceil(len/2);PR.hp=Math.max(0,PR.hp-dmg);PR.wordClean=true;
      const bar=$('#lprog').parentNode;bar.classList.remove('hit');void bar.offsetWidth;bar.classList.add('hit');
      if(PR.hp<=0)return prFinish('win');
    }
    if(PR.i>=PR.text.length){if(l.type==='boss'||l.type==='timed'){PR.text+=' '+l.gen().join(' ');$('#linner').innerHTML=prTextHTML(PR.text);PR.els=[...$('#linner').querySelectorAll('i')];PR.els.slice(0,PR.i).forEach((e,j)=>e.classList.add(PR.missed.has(j)?'bad':'ok'))}else return prFinish('')}
  }else{
    PR.errs++;PR.combo=0;PR.missed.add(PR.i);PR.wordClean=false;
    const k=baseKey(want);PR.km[k]=(PR.km[k]||0)+1;
    logKey(want,false);
    const e=PR.els[PR.i];e.classList.remove('flash');void e.offsetWidth;e.classList.add('flash');
    if(l.type==='boss')PR.hp=Math.min(PR.hpMax,PR.hp+PR.heal);
    if(l.type==='glass'&&++PR.cracks>3)return prFinish('shattered');
  }
  prPaint();
}

/* ---------- results ---------- */
function prFinish(how){
  clearInterval(prTick);
  const l=PR.l,g=PR.g;PR.end=performance.now();
  if(!PR.t0)PR.t0=PR.end;
  const wpm=prWpm(),acc=prAcc(),steady=prSteady(),left=prLeft();
  let stars=0;
  if(l.type==='boss')stars=how==='win'?1+(acc>=g.acc)+(acc>=g.acc&&left>=15):0;
  else if(l.type==='glass')stars=how==='shattered'?0:1+(wpm>=Math.round(g.wpm*.8))+(wpm>=g.wpm);
  else if(l.type==='flow')stars=1+(steady>=55)+(steady>=65&&acc>=g.acc);
  else stars=1+(acc>=g.acc)+(acc>=g.acc&&wpm>=g.wpm);
  const P=PRS(),prev=P.stars[l.id]||0,isNew=!P.best[l.id];
  let xp=l.u<0?10:(isNew?20:5)+stars*10+Math.max(0,stars-prev)*10+Math.floor(PR.bestCombo/20);
  if(l.type==='boss'&&stars&&!prev)xp+=40;
  if(how==='shattered'||(l.type==='boss'&&!stars))xp=5;
  const L0=lvlOf(P.xp);P.xp+=xp;const L1=lvlOf(P.xp);
  if(l.u>=0)P.stars[l.id]=Math.max(prev,stars);
  const b=P.best[l.id]||{wpm:0,acc:0};P.best[l.id]={wpm:Math.max(b.wpm,stars?wpm:0),acc:Math.max(b.acc,stars?acc:0)};
  const today=dayNum();if(!P.days.includes(today)){P.days.push(today);P.days=P.days.slice(-400)}
  store.hist.push({d:Date.now(),m:'practice',o:l.id,s:stars,w:wpm,a:acc,t:Math.round(prMin()*60)});
  save();
  const slow=Object.entries(PR.kt).filter(([k,v])=>v[1]>=2&&k!==' ').map(([k,v])=>[k,Math.round(v[0]/v[1])]).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const miss=Object.entries(PR.km).sort((a,b)=>b[1]-a[1]).slice(0,3);
  PS={screen:'done',id:l.id,res:{how,stars,prev,wpm,acc,steady,left,xp,L0,L1,slow,miss,combo:PR.bestCombo}};
  drawPractice();
  if(L1>L0){toast(`level ${L1}: ${rankOf(L1)}`);confetti()}
  else if(l.type==='boss'&&stars&&!prev){toast(`${l.name} defeated. unit ${l.u+2<=6?l.u+2+' is open':'complete'}`);confetti()}
  else if(stars===3&&prev<3)confetti();
}
function coach(r,l,g){
  const fing=k=>FINGER[k]||'';
  const nm=k=>k===' '?'space':esc(k);
  const out=[];
  if(r.miss.length)out.push(`most missed: ${r.miss.map(([k,n])=>`<b>${nm(k)}</b> ×${n} <span class="dim">(${fing(k)})</span>`).join(', ')}.`);
  if(r.slow.length)out.push(`slowest: ${r.slow.map(([k,ms])=>`<b>${esc(k)}</b> ${ms} ms <span class="dim">(${fing(k)})</span>`).join(', ')}.`);
  let tip;
  if(r.how==='shattered')tip='the glass broke. drop your speed by a fifth and see if it holds.';
  else if(l.type==='flow'&&r.steady<55)tip='your rhythm swings a lot. try typing to an imaginary beat, slow enough that you never have to stop and look.';
  else if(r.acc<g.acc)tip='slow down by about 10%. every mistake you skip now is one your fingers do not have to unlearn later.';
  else if(r.wpm<g.wpm&&l.u>=0)tip='you are clean, so push the pace a little. read the next word while your fingers finish this one.';
  else if(r.miss.length&&r.miss[0][1]>=3)tip=`${nm(r.miss[0][0])} keeps catching you. it belongs to your ${fing(r.miss[0][0])}; try the weak keys lesson after this.`;
  else tip='that was clean and quick. try targets based on your speed for a harder version.';
  out.push(tip);
  return out.map(t=>`<p>${t}</p>`).join('');
}
function prDone(){
  const l=prFind(PS.id),r=PS.res,g=goals(l),P=PRS(),L=r.L1,into=P.xp-lvlStart(L),span=lvlStart(L+1)-lvlStart(L);
  const head=l.type==='boss'?(r.how==='win'?`${l.name} is defeated`:`${l.name} survived`):r.how==='shattered'?'the glass shattered':l.u<0?'done':r.stars===3?'perfect':'lesson complete';
  const next=l.u>=0&&PR_LESSONS[l.n+1]&&unitOpen(PR_LESSONS[l.n+1].u)&&r.stars;
  $('#practice').innerHTML=lhead(l)+`
    <div class="pres"><div class="bigstars">${l.u<0?'':['☆☆☆','★☆☆','★★☆','★★★'][r.stars].split('').map((s,i)=>`<span class="${s==='★'?'on':''}" style="animation-delay:${i*.15}s">${s}</span>`).join('')}</div>
      <div><b class="pheadline">${head}</b><div class="dim">+${r.xp} xp${r.L1>r.L0?` · level ${r.L1}!`:''}</div></div></div>
    <div class="tiles">${[['wpm',r.wpm,1],['accuracy',r.acc+'%'],['best combo',r.combo],...(l.type==='flow'?[['steadiness',r.steady+'%']]:[]),...(l.type==='boss'&&r.how==='win'?[['time left',Math.floor(r.left)+'s']]:[])].map(([k,v,b])=>`<div class="stat ${b?'':'s'}"><small>${k}</small><b>${v}</b></div>`).join('')}</div>
    <div class="pxp"><i><b style="width:${Math.round(100*into/span)}%"></b></i><small>level ${L} · ${rankOf(L)} · ${into}/${span} xp</small></div>
    <div class="pcoach">${coach(r,l,g)}</div>
    <div class="frow">${next?`<button class="solid" data-act="next">next lesson <kbd>enter</kbd></button>`:''}<button class="${next?'soft':'solid'}" data-act="retry">try again <kbd>tab</kbd></button><button data-act="map">back to the map <kbd>esc</kbd></button></div>`;
  practiceSide();
}

/* keys while the practice tab is open. returns true when the key was used */
function practiceKey(e){
  if(e.target.tagName==='INPUT'&&e.target!==kb)return false;
  if(e.metaKey||e.ctrlKey||e.altKey)return false;
  const s=PS.screen;
  if(e.key==='Escape'){if(s!=='map')prAct('map');return true}
  if(s==='map'){if(e.key==='Enter'&&PS.nextUp){PS={screen:'intro',id:PS.nextUp};drawPractice();return true}return false}
  if(s==='intro'){if(e.key==='Enter'){prStart(PS.id);return true}return false}
  if(s==='done'){
    if(e.key==='Enter'){prAct(document.querySelector('[data-act=next]')?'next':'retry');return true}
    if(e.key==='Tab'){prAct('retry');return true}
    return false;
  }
  if(e.key==='Tab'){prStart(PS.id);return true}
  if(e.key==='Backspace')return true;
  if(e.key.length===1){prType(e.key);return true}
  return false;
}
