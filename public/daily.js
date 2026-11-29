/* typesh!t: the daily tab. Four games, same puzzles for everyone, new ones at midnight.
   typdle (5 letters, 6 guesses), typetexto (find the word by meaning), typillion (rare answers score more), typhabet (one alphabet run a day). */
/* shared:start  (this block is identical in public/daily.js and src/worker.js; change both together) */
const DAY_MS = 864e5, DAY_SHIFT = 6 * 36e5;   // days roll over at midnight UTC-6
const dayNum = (t = Date.now()) => Math.floor((t - DAY_SHIFT) / DAY_MS);
function seeded(a) { a >>>= 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ABC_LETTERS = "abcdefghijklmnopqrstuvwxyz";
const dleAnswer = (data, day) => data.typdle[(day * 7919) % data.typdle.length];
const textoSecret = (data, day) => data.texto.secrets[(day * 31 + 7) % data.texto.secrets.length];
function illionPrompts(data, day) {
  const r = seeded(day * 40503 + 11), idx = data.trivia.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, 7).map((i) => data.trivia[i]);
}
const ILLION_POINTS = [10, 30, 60, 100];
const normAns = (s) => String(s).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
// an answer counts if it matches an accepted answer exactly, as a plural, or within a small typo
function scoreAnswer(prompt, text) {
  const t = normAns(text);
  let best = null;
  if (t) prompt.tiers.forEach((list, tier) => list.forEach((entry) => entry.split("|").forEach((alias) => {
    const a = normAns(alias);
    const d = a === t || a + "s" === t || a === t + "s" || a + "es" === t || a === t + "es" ? 0 : (a.length >= 5 && t.length >= 5 ? lev(a, t) : 9);
    if ((d === 0 || d === 1 || (d === 2 && a.length >= 9)) && (!best || d < best.d)) best = { d, tier, pts: ILLION_POINTS[tier], match: entry.split("|")[0] };
  })));
  return best ? { pts: best.pts, tier: best.tier, match: best.match } : { pts: 0, tier: -1, match: "" };
}
/* shared:end */

const dayLabel=n=>new Date(n*DAY_MS).toLocaleDateString('en',{timeZone:'UTC',month:'short',day:'numeric'}).toLowerCase();
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function untilNext(){const ms=(dayNum()+1)*DAY_MS+DAY_SHIFT-Date.now(),h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?`${h}h ${m}m`:`${m}m`}

const DICON={
  dle:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.3h18M3 14.6h18M9 4v16M15 4v16"/>',
  texto:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  illion:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  abc:'<path d="M4 18l4-12 4 12M5.5 14h5M14 8h6l-6 10h6"/>'
};
const DGAMES={dle:'typdle',texto:'typetexto',illion:'typillion',abc:'typhabet'};
let DICT=null, DATA=null, dLoad='', dTick=0, dgame=DGAMES[store.dgame]?store.dgame:'dle', D={state:'idle'};
function loadDaily(){
  if(dLoad)return;dLoad='loading';
  const get=src=>new Promise(done=>{const s=document.createElement('script');s.src=src;s.onload=s.onerror=done;document.head.appendChild(s)});
  Promise.all([get('words.js'),get('daily-data.js')]).then(()=>{
    if(self.WORDLIST&&self.DAILYDATA){DICT=new Set(self.WORDLIST.split(' '));DATA=self.DAILYDATA;dLoad='ok'}else dLoad='failed';
    if(view==='daily')drawDaily();
  });
}
/* today's saved progress: {dle:{}, texto:{}, illion:{}, abc:{}} */
function dayRec(){
  const day=dayNum(),r=store.daily[day]||(store.daily[day]={});
  if(r.words||r.guess){delete r.words;delete r.t0;delete r.done;delete r.score;delete r.guess}   /* typeguess was retired */
  return r;
}
const statRow=tiles=>`<div class="tiles">${tiles.map(([k,v,b])=>`<div class="stat ${b?'':'s'}"><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
const rankTile=g=>g.rank?[['rank today',`${g.rank}/${g.players}`]]:[];
const sentNote=g=>g.sent?'':`<p class="cap">${apiDown?'saved on this device. it posts to the leaderboard once the site is deployed and online.':'posting your score…'}</p>`;
const foot=()=>`<div class="frow"><a class="btn soft" href="#ranks">see the leaderboard</a><span>new puzzles in ${untilNext()}</span></div>`;

function drawDaily(){
  clearInterval(dTick);
  const el=$('#daily'),day=dayNum(),rec=dayRec();
  for(const k of Object.keys(store.daily))if(+k<day-40)delete store.daily[k];
  loadDaily();
  el.innerHTML=`<h2>${DGAMES[dgame]} <span class="dim">daily · ${dayLabel(day)}</span></h2>
    <div id="dbody"></div>`;
  setSide(Object.keys(DGAMES).map(k=>({id:k,label:DGAMES[k]+(rec[k]&&rec[k].done?' ✓':''),icon:DICON[k],on:k===dgame})),g=>{if(g===dgame)return;dgame=g;store.dgame=g;D={state:'idle'};save();drawDaily()},'Daily games');
  const body=$('#dbody');
  if(dLoad!=='ok'){body.innerHTML=`<p>${dLoad==='failed'?'could not load the word lists. reload the page to try again.':'loading the word lists…'}</p>`;D={state:'idle'};return}
  ({dle:drawDle,texto:drawTexto,illion:drawIllion,abc:drawAbc})[dgame](body,rec,day);
}
function dailyFinish(game,g){
  g.done=true;save();
  store.hist.push({d:Date.now(),m:'daily',o:game,s:g.v||0,w:0,a:100,t:g.secs||0});save();
  dailySend(game);
}
const sending=new Set(),lastTry={};
async function dailySend(game){
  const day=dayNum(),g=dayRec()[game];
  if(!g||!g.done||g.sent||sending.has(game)||Date.now()-(lastTry[game]||0)<60000)return;
  sending.add(game);lastTry[game]=Date.now();
  await ensureUser();
  if(store.auth&&store.auth.token){
    const body={game,day,secs:g.secs};
    if(game==='abc'){body.times=g.times;body.miss=g.miss}else if(game==='illion')body.answers=g.a.map(x=>x.t);else body.guesses=game==='dle'?g.g:g.g.map(x=>x.w);
    const r=await api('daily',body);
    if(!r.error){g.sent=true;g.rank=r.rank;g.players=r.players}else if(!r.offline)g.sent=true;
  }
  sending.delete(game);save();
  if(g.sent&&view==='daily'&&dgame===game)drawDaily();   /* only redraw when there is a rank to show */
}

/* ---------- typdle: five letters, six guesses, timed from your first key ---------- */
function dleMarks(guess,answer){
  const m=Array(5).fill('a'),left=[...answer];
  for(let i=0;i<5;i++)if(guess[i]===answer[i]){m[i]='c';left[i]=null}
  for(let i=0;i<5;i++)if(m[i]!=='c'){const j=left.indexOf(guess[i]);if(j>=0){m[i]='p';left[j]=null}}
  return m;
}
function drawDle(el,rec,day){
  if(rec.dle&&(rec.dle.g.some(w=>w.length!==5)||rec.dle.cur.length>5))delete rec.dle;   /* progress from the old six-letter version */
  const answer=dleAnswer(DATA,day),g=rec.dle||(rec.dle={g:[],cur:'',done:false});
  const keyState={};
  g.g.forEach(w=>dleMarks(w,answer).forEach((m,i)=>{const c=w[i],was=keyState[c];if(m==='c'||(m==='p'&&was!=='c')||(m==='a'&&!was))keyState[c]=m}));
  const rows=Array.from({length:6},(_,r)=>{
    const w=g.g[r]||(r===g.g.length&&!g.done?g.cur:''),marks=g.g[r]?dleMarks(g.g[r],answer):[];
    return `<div class="drow">${Array.from({length:5},(_,i)=>`<span class="dcell ${marks[i]||''}${w[i]&&!marks[i]?' fill':''}">${w[i]||''}</span>`).join('')}</div>`;
  }).join('');
  const kbRows=['qwertyuiop','asdfghjkl','↵zxcvbnm⌫'].map(r=>`<div>${[...r].map(c=>`<button class="dkey ${keyState[c]||''}" data-k="${c}">${c}</button>`).join('')}</div>`).join('');
  const won=g.done&&g.g[g.g.length-1]===answer;
  el.innerHTML=`<p class="dleintro">guess the 5 letter word in 6 tries. the clock starts on your first key and counts on the leaderboard.</p>
    <div class="dlewrap"><div id="dhud" class="hudline"></div><div class="dgrid">${rows}</div><div id="dmsg" class="cap">${D.msg||''}</div>`+
    (g.done?`</div>`+statRow([[won?'solved in':'the word was',won?`${g.g.length}/6`:answer,1],['time',mmss(g.secs)],...(won?[]:[['guesses','6/6']]),...rankTile(g)])+foot()+sentNote(g):`<div class="dkeys">${kbRows}</div><div class="dkeylegend"><span><i class="dkey c">a</i>right spot</span><span><i class="dkey p">a</i>in the word</span><span><i class="dkey a">a</i>not in the word</span><span><i class="dkey">a</i>not tried yet</span></div></div>`);
  D={state:g.done?'done':'dle',msg:''};
  const hud=()=>{const s=g.done?g.secs:g.t0?(Date.now()-g.t0)/1000:0;$('#dhud').innerHTML=`${g.g.length}/6<small>guesses</small><small>${mmss(s)}</small>`};
  hud();
  if(g.done)return dailySend('dle');
  D.char=c=>{if(!/^[a-z]$/.test(c)||g.cur.length>=5)return;if(!g.t0){g.t0=Date.now();ensureUser()}g.cur+=c;blip(true);save();drawDaily()};
  D.back=all=>{g.cur=all?'':g.cur.slice(0,-1);save();drawDaily()};
  D.enter=()=>{
    const w=g.cur;
    if(w.length<5){D.msg='5 letters';blip(false)}
    else if(!DICT.has(w)&&!DATA.typdle.includes(w)){D.msg=`${w} is not in the dictionary`;blip(false)}
    else if(g.g.includes(w)){D.msg='already tried that';blip(false)}
    else{
      g.g.push(w);g.cur='';
      if(w===answer||g.g.length===6){g.secs=Math.max(1,Math.round((Date.now()-g.t0)/1000));g.v=w===answer?g.g.length:0;dailyFinish('dle',g)}
    }
    const msg=D.msg;save();drawDaily();D.msg='';if(msg)$('#dmsg').textContent=msg;
  };
  el.querySelector('.dkeys').onclick=e=>{const k=e.target.dataset.k;if(!k)return;k==='↵'?D.enter():k==='⌫'?D.back():D.char(k);focusKb()};
  focusKb();
  dTick=setInterval(()=>{if(view!=='daily'||dgame!=='dle')return clearInterval(dTick);hud()},500);
}

/* ---------- typetexto: every guess gets a number for how close its meaning is. 1 is the word ---------- */
let textoCache=null;
function textoRanks(day){
  if(textoCache&&textoCache.day===day)return textoCache;
  const s=textoSecret(DATA,day),cats=DATA.texto.cats,r=seeded(day*977+3),order=[s.w],seen=new Set(order);
  const add=ws=>ws.forEach(w=>{if(!seen.has(w)){seen.add(w);order.push(w)}});
  const mix=ws=>{const a=ws.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  add(s.close);
  add(mix(s.near.flatMap(c=>cats[c])));
  add(mix(s.far.flatMap(c=>cats[c])));
  add(mix(Object.values(cats).flat()));
  const map=new Map(order.map((w,i)=>[w,i+1]));
  return textoCache={day,secret:s.w,order,map};
}
function textoRank(T,w){
  if(T.map.has(w))return T.map.get(w);
  let h=2166136261;for(const c of w+T.secret)h=Math.imul(h^c.charCodeAt(0),16777619);
  return T.order.length+1+((h>>>0)%42000);
}
function drawTexto(el,rec,day){
  const T=textoRanks(day),g=rec.texto||(rec.texto={g:[],done:false,hints:0});
  const best=g.g.length?Math.min(...g.g.map(x=>x.r)):0,last=g.g[g.g.length-1];
  const band=r=>r===1?'hit':r<=60?'hot':r<=700?'warm':'cold';
  const row=x=>`<div class="trow ${band(x.r)}${x===last?' last':''}"><i style="width:${Math.max(2,100*(1-Math.log(x.r)/Math.log(45000)))}%"></i><span>${esc(x.w)}${x.h?' <small>hint</small>':''}</span><b>${x.r}</b></div>`;
  const found=g.done&&!g.gaveUp;
  el.innerHTML=`<p>find the secret word. every guess gets a number for how close its meaning is: 1 is the word itself, bigger is further away. unlimited guesses. fewer guesses rank higher, then time.</p>
    <div id="dhud" class="hudline"></div>`+
    (g.done?statRow([[found?'found in':'the word was',found?`${g.g.length} guesses`:T.secret,1],['time',mmss(g.secs||0)],['hints',g.hints],...rankTile(g)])+foot()+sentNote(g)
      :`<form id="tform" class="frow"><input type="text" id="tin" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type a word" aria-label="Your guess">
        <button class="solid" type="submit">guess</button><button class="soft" type="button" id="thint">hint</button><button type="button" id="tgive">give up</button></form><div id="dmsg" class="cap"></div>`)+
    (last&&!g.done&&g.g.length>1?`<div class="tlist">${row(last)}</div>`:'')+
    `<div class="tlist">${g.g.slice().sort((a,b)=>a.r-b.r).map(row).join('')}</div>`;
  D={state:g.done?'done':'texto'};
  const hud=()=>{const s=g.done?g.secs||0:g.t0?(Date.now()-g.t0)/1000:0;$('#dhud').innerHTML=`${g.g.length}<small>guesses</small><small>${best?'best '+best:''}</small><small>${mmss(s)}</small>`};
  hud();
  if(g.done)return dailySend('texto');
  const push=(w,h)=>{
    if(!g.t0){g.t0=Date.now();ensureUser()}
    const r=textoRank(T,w);g.g.push(h?{w,r,h:1}:{w,r});blip(r<=700);
    if(r===1){g.secs=Math.max(1,Math.round((Date.now()-g.t0)/1000));g.v=g.g.length;dailyFinish('texto',g)}
    save();drawDaily();
  };
  $('#tform').onsubmit=e=>{
    e.preventDefault();
    let w=$('#tin').value.toLowerCase().replace(/[^a-z]/g,'');if(!w)return;
    if(!T.map.has(w)){const base=[w.replace(/ies$/,'y'),w.replace(/es$/,''),w.replace(/s$/,'')].find(b=>b!==w&&T.map.has(b));if(base)w=base}
    if(g.g.some(x=>x.w===w)){$('#dmsg').textContent=`you already tried ${w} (${g.g.find(x=>x.w===w).r})`;$('#tin').value='';return}
    if(!T.map.has(w)&&!DICT.has(w)){$('#dmsg').textContent=`${w} is not a word i know`;blip(false);return}
    push(w);
  };
  $('#thint').onclick=()=>{
    const target=Math.max(2,Math.floor((best||600)/2));
    for(let r=target;r>=2;r--){const w=T.order[r-1];if(!g.g.some(x=>x.w===w)){g.hints++;return push(w,true)}}
    $('#dmsg').textContent='no closer hint left. you are right next to it.';
  };
  let sure=false;
  $('#tgive').onclick=e=>{
    if(!sure){sure=true;e.target.textContent='click again to give up';return}
    if(!g.t0)g.t0=Date.now();
    g.gaveUp=true;g.secs=Math.max(1,Math.round((Date.now()-g.t0)/1000));g.v=0;dailyFinish('texto',g);drawDaily();
  };
  $('#tin').focus();
  dTick=setInterval(()=>{if(view!=='daily'||dgame!=='texto')return clearInterval(dTick);hud()},500);
}

/* close-but-not-quite answers: the accepted spellings within a few typos of what was typed, or that start with it */
function levFull(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
function illionSuggest(prompt,text){
  const t=normAns(text);if(t.length<3)return [];
  const lim=t.length<=4?1:t.length<=7?2:3,out=new Map();
  prompt.tiers.forEach(list=>list.forEach(entry=>entry.split('|').forEach(alias=>{
    const a=normAns(alias),shown=entry.split('|')[0];
    let d=levFull(t,a);
    if(t.length>=4&&a.startsWith(t))d=Math.min(d,.5);
    if(d<=lim&&(!out.has(shown)||out.get(shown)>d))out.set(shown,d);
  })));
  return [...out].sort((x,y)=>x[1]-y[1]).slice(0,3).map(x=>x[0]);
}

/* ---------- typillion: seven prompts, no clock. the rarer your answer, the more it scores ---------- */
const TIERS=['everyone says it','solid','rare','one in a typillion'];
function drawIllion(el,rec,day){
  const ps=illionPrompts(DATA,day),g=rec.illion||(rec.illion={a:[],done:false}),n=g.a.length,total=g.a.reduce((s,x)=>s+x.pts,0);
  const line=(x,i)=>`<div class="irow t${x.tier}"><span>${esc(ps[i].q)}</span><b>${esc(x.match||x.t||'no answer')}</b><em>${x.tier<0?'not on the list':TIERS[x.tier]}</em><i>+${x.pts}</i></div>`;
  D={state:g.done?'done':'illion'};
  if(g.done){
    el.innerHTML=statRow([['points',total,1],['out of',700],['best answer',esc((g.a.slice().sort((a,b)=>b.pts-a.pts)[0]||{}).match||'none')],...rankTile(g)])+
      `<div class="ilist">${g.a.map(line).join('')}</div>
      <p class="cap">answers that would have scored 100: ${ps.map(p=>`${p.q.replace(/^an? /,'')}: ${p.tiers[3].slice(0,3).map(e=>e.split('|')[0]).join(', ')}`).join('. ')}.</p>`+foot()+sentNote(g);
    return dailySend('illion');
  }
  el.innerHTML=`<p>seven prompts, the same for everyone, one answer each and no time limit. the obvious answer scores 10. the rarer your answer, the more it is worth, up to 100. an answer that is not on the list scores 0.</p>
    <div class="hudline">${total}<small>points</small><small>prompt ${n+1} of 7</small></div>
    <div class="iprompt">name <b>${esc(ps[n].q)}</b></div>
    <form id="iform" class="frow"><input type="text" id="iin" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="your answer" aria-label="Your answer">
      <button class="solid" type="submit">lock it in</button></form>
    <div id="dmsg" class="cap">take your time. you cannot change an answer once it is locked in.</div>
    <div class="ilist">${g.a.map(line).reverse().join('')}</div>`;
  let offered='';
  $('#iform').onsubmit=e=>{
    e.preventDefault();
    const t=$('#iin').value.trim();if(!t){$('#dmsg').textContent='type an answer first.';return}
    /* not an accepted answer as typed, but close to one: offer the right spelling once before locking it in */
    if(scoreAnswer(ps[n],t).pts===0&&offered!==t.toLowerCase()){
      const sug=illionSuggest(ps[n],t);
      if(sug.length){
        offered=t.toLowerCase();
        $('#dmsg').innerHTML=`<span class="isug">did you mean ${sug.map(s=>`<button type="button" class="soft" data-sug="${esc(s)}">${esc(s)}</button>`).join(' ')}<span class="dim">or press enter again to keep “${esc(t)}”</span></span>`;
        $('#dmsg').querySelectorAll('[data-sug]').forEach(b=>b.onclick=()=>{$('#iin').value=b.dataset.sug;offered='';$('#iform').requestSubmit()});
        return;
      }
    }
    if(!n)ensureUser();
    const s=scoreAnswer(ps[n],t);g.a.push({t,pts:s.pts,tier:s.tier,match:s.match});blip(s.pts>0);
    if(g.a.length===7){g.v=g.a.reduce((a,x)=>a+x.pts,0);dailyFinish('illion',g)}
    save();drawDaily();
  };
  $('#iin').oninput=()=>{if(offered){offered='';$('#dmsg').textContent='take your time. you cannot change an answer once it is locked in.'}};
  $('#iin').focus();
}

/* ---------- typhabet: a to z, once a day, same for everyone ---------- */
function drawAbc(el,rec,day){
  let g=rec.abc;
  /* a run that was started and never finished (the page was closed or reloaded) counts as a miss */
  if(g&&g.started&&!g.done&&D.state!=='abc'){g.dnf=true;g.secs=0;g.v=0;g.done=true;save()}
  const fmt=ms=>(ms/1000).toFixed(2)+'s';
  if(g&&g.done){
    D={state:'done'};
    if(g.dnf){el.innerHTML=`<p>you left in the middle of today's run, so it did not count. there is a new run tomorrow.</p>`+foot();return}
    const gaps=g.times.slice(1).map((t,i)=>[ABC_LETTERS[i]+'→'+ABC_LETTERS[i+1],t-g.times[i]]),slow=gaps.slice().sort((a,b)=>b[1]-a[1]).slice(0,3),top=Math.max(...gaps.map(x=>x[1]));
    el.innerHTML=statRow([['time',fmt(g.v),1],['per letter',Math.round(g.v/25)+' ms'],['accuracy',Math.round(2600/(26+g.miss))+'%'],...rankTile(g)])+
      `<div class="abcbars" aria-label="Time between each pair of letters">${gaps.map(([p,ms])=>`<span ${tip(`${p}
${Math.round(ms)} ms`)}><i style="height:${Math.max(6,100*ms/top)}%"></i><b>${p[2]}</b></span>`).join('')}</div>
      <p class="cap">each bar is the time to reach that letter. slowest: ${slow.map(([p,ms])=>`<b class="ink">${p}</b> ${Math.round(ms)} ms`).join(', ')}.</p>`+foot()+sentNote(g);
    bindTips(el);
    return dailySend('abc');
  }
  if(!g||!g.started){
    D={state:'abc',i:0,times:[],miss:0,t0:0};
    el.innerHTML=`<p>one run a day, the same for everyone: type the alphabet from a to z as fast as you can. the clock starts on your first key and wrong keys do not stop it. you only get one try, so warm up first.</p>
      <div id="abcrow" class="abcrow">${[...ABC_LETTERS].map(c=>`<i>${c}</i>`).join('')}</div>
      <div id="dhud" class="hudline">0.00<small>seconds</small></div><div id="dmsg" class="cap">press <kbd>a</kbd> to start. leaving the page mid-run uses up today's try.</div>`;
  }
  const paint=()=>{const row=$('#abcrow');if(row)[...row.children].forEach((x,i)=>{x.className=i<D.i?'ok':i===D.i?'cur':''})};
  paint();
  D.char=c=>{
    if(!/^[a-z]$/.test(c))return;
    const want=ABC_LETTERS[D.i],now=performance.now();
    if(c!==want){if(D.i){D.miss++;blip(false);const r=$('#abcrow');r.classList.remove('shake');void r.offsetWidth;r.classList.add('shake')}return}
    if(!D.i){D.t0=now;rec.abc=g={started:true,done:false};save();ensureUser();
      dTick=setInterval(()=>{if(view!=='daily'||dgame!=='abc')return;$('#dhud').innerHTML=`${((performance.now()-D.t0)/1000).toFixed(2)}<small>seconds</small>`},40)}
    D.times.push(Math.round(now-D.t0));D.i++;blip(true);paint();
    if(D.i===26){
      clearInterval(dTick);
      for(let k=1;k<26;k++)if(D.times[k]-D.times[k-1]<20)D.times[k]=D.times[k-1]+20;
      Object.assign(g,{times:D.times,miss:D.miss,v:D.times[25],secs:Math.max(1,Math.round(D.times[25]/1000))});
      D.state='done';dailyFinish('abc',g);drawDaily();
    }
  };
  D.back=()=>{};
  focusKb();
}

/* keys while the daily tab is open. returns true when the key was used */
function dailyKey(e){
  if(e.target.tagName==='INPUT'&&e.target!==kb)return false;
  if(D.state==='ready'){if(e.key==='Enter'){D.start();return true}return false}
  if((D.state!=='abc'&&D.state!=='dle')||e.metaKey||(e.ctrlKey&&e.key!=='Backspace'))return false;
  if(D.state==='abc'){if(e.key.length===1&&e.key!==' '){D.char(e.key.toLowerCase());return true}return e.key==='Tab'||e.key==='Enter'||e.key===' '}
  if(e.key==='Enter')D.enter();
  else if(e.key==='Backspace')D.back(e.ctrlKey||e.altKey);
  else if((e.key==='Tab'||e.key===' ')&&D.shuffle)D.shuffle();
  else if(e.key.length===1&&e.key!==' ')D.char(e.key.toLowerCase());
  else return false;
  return true;
}
const dailyChar=c=>{if(D.char)D.char(c)}, dailyBack=()=>{if(D.back)D.back()};
