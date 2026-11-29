/* typesh!t: the after-game report. Every keystroke of a run is kept in RUN, and this turns it into
   a speed chart, a rhythm histogram, a keyboard of the round, a comparison with your past runs and plain-language insights. */
let RUN={ev:[],words:[]};
function runReset(){RUN={ev:[],words:[]}}
function runKey(ch,ok,untimed){RUN.ev.push({t:performance.now(),k:ch||'',ok:!!ok,u:!!untimed})}
function runWord(w,ms,ok){if(ms>0)RUN.words.push({w,ms,ok})}

const fmtT=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const isLetter=k=>/^[a-z]$/.test(k);
const med=a=>{if(!a.length)return 0;const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length/2)]};

function analyse(){
  const ev=RUN.ev;
  if(ev.length<8)return null;
  const timed=ev.filter(e=>!e.u);
  const t0=ev[0].t,dur=Math.max(.5,(ev[ev.length-1].t-t0)/1000),secs=Math.max(1,Math.ceil(dur));
  const ok=Array(secs).fill(0),raw=Array(secs).fill(0),err=Array(secs).fill(0);
  ev.forEach(e=>{const s=Math.min(secs-1,Math.floor((e.t-t0)/1000));raw[s]++;e.ok?ok[s]++:err[s]++});
  const roll=(a,i)=>{let n=0,c=0;for(let j=Math.max(0,i-2);j<=i;j++){n+=a[j];c++}return n/c*12};
  const wpm=ok.map((_,i)=>Math.round(roll(ok,i))),rawW=raw.map((_,i)=>Math.round(roll(raw,i)));
  const keys={},pairs={},iv=[];let streak=0,bestStreak=0,pauses=0;
  ev.forEach((e,i)=>{
    const k=e.k.toLowerCase();
    if(k){const r=keys[k]||(keys[k]={n:0,m:0,t:0,c:0});r.n++;if(!e.ok)r.m++}
    if(e.ok){streak++;bestStreak=Math.max(bestStreak,streak)}else streak=0;
    const p=ev[i-1];
    if(p&&e.ok&&p.ok&&!e.u&&!p.u){
      const d=e.t-p.t;
      if(d>=1000)pauses++;
      if(d>15&&d<1500){
        iv.push(d);if(k){keys[k].t+=d;keys[k].c++}
        const pk=p.k.toLowerCase();
        if(isLetter(pk)&&isLetter(k)){const q=pairs[pk+k]||(pairs[pk+k]=[0,0]);q[0]+=d;q[1]++}
      }
    }
  });
  const half=Math.floor(secs/2),sum=(a,b,c)=>a.slice(b,c).reduce((x,y)=>x+y,0);
  const h1=half>=3?sum(ok,0,half)/half*12:0,h2=half>=3?sum(ok,half,secs)/(secs-half)*12:0;
  let errPeak={n:0,at:0};
  for(let i=0;i<secs;i++){const n=sum(err,Math.max(0,i-2),i+1);if(n>errPeak.n)errPeak={n,at:Math.max(0,i-2)}}
  const m=med(iv),mean=iv.length?iv.reduce((a,b)=>a+b,0)/iv.length:0;
  const sd=iv.length?Math.sqrt(iv.reduce((a,b)=>a+(b-mean)**2,0)/iv.length):0;
  const slowPairs=Object.entries(pairs).filter(([,v])=>v[1]>=2).map(([p,v])=>[p,Math.round(v[0]/v[1])]).sort((a,b)=>b[1]-a[1]);
  const fastPairs=slowPairs.slice().reverse();
  const caps=ev.filter(e=>/^[A-Z]$/.test(e.k)),punc=ev.filter(e=>/^[^a-zA-Z ]$/.test(e.k)&&e.k);
  return {ev,timed:timed.length>=8,secs,dur,wpm,rawW,err,ok,keys,iv,median:m,consistency:mean?Math.max(0,Math.round(100*(1-sd/mean))):0,
    bestStreak,pauses,h1:Math.round(h1),h2:Math.round(h2),errPeak,slowPairs,fastPairs,
    peak:Math.max(...wpm),peakAt:wpm.indexOf(Math.max(...wpm)),errors:ev.filter(e=>!e.ok).length,
    pairData:pairs,caps:caps.length?pct(caps.filter(e=>e.ok).length,caps.length):null,punc:punc.length?pct(punc.filter(e=>e.ok).length,punc.length):null,
    lower:ev.filter(e=>isLetter(e.k)),words:RUN.words};
}

/* ---------- charts ---------- */
let gid=0;
function speedChart(A,avg){
  if(!A.timed||A.secs<4)return '';
  const W=960,H=230,l=34,r=64,t=18,b=26,n=A.secs;
  const top=Math.max(40,Math.ceil(Math.max(...A.wpm,...A.rawW,avg)/20)*20);
  const x=i=>l+(n===1?0:i*(W-l-r)/(n-1)),y=v=>H-b-v/top*(H-t-b);
  const id='sg'+(++gid);
  let g=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.38"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>`;
  for(let v=0;v<=top;v+=top/4)g+=`<line class="grid" x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l-8}" y="${y(v)+3}" text-anchor="end">${v}</text>`;
  const step=n>40?10:n>16?5:n>8?2:1;
  for(let i=0;i<n;i+=step)g+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle">${fmtT(i)}</text>`;
  const pts=A.wpm.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  g+=`<polygon points="${x(0)},${H-b} ${pts} ${x(n-1)},${H-b}" fill="url(#${id})"/>`;
  g+=`<polyline class="rawln" points="${A.rawW.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>`;
  g+=`<line class="dash" x1="${l}" x2="${W-r}" y1="${y(avg)}" y2="${y(avg)}"/><text class="ink" x="${W-r+8}" y="${y(avg)+4}">avg ${avg}</text>`;
  g+=`<polyline class="ln thick" points="${pts}"/>`;
  A.err.forEach((e,i)=>{if(e)g+=`<g class="errx" transform="translate(${x(i).toFixed(1)},${(t+2).toFixed(1)})"><path d="M-3.5,-3.5L3.5,3.5M3.5,-3.5L-3.5,3.5"/>${e>1?`<text x="6" y="3.5">${e}</text>`:''}</g>`});
  const px=x(A.peakAt),py=y(A.peak);
  g+=`<circle class="peak" cx="${px}" cy="${py}" r="5"/><text class="ink" x="${Math.min(W-r-4,Math.max(l+4,px))}" y="${Math.max(t+14,py-10)}" text-anchor="middle">peak ${A.peak}</text>`;
  for(let i=0;i<n;i++){const w=(W-l-r)/Math.max(1,n-1);g+=`<rect class="hit" x="${(x(i)-w/2).toFixed(1)}" y="${t}" width="${w.toFixed(1)}" height="${H-t-b}" ${tip(`${fmtT(i)}\n${A.wpm[i]} wpm · raw ${A.rawW[i]}${A.err[i]?` · ${A.err[i]} error${A.err[i]>1?'s':''}`:''}`)}/>`}
  return `<section class="card wide"><h3><span>speed over time</span><span class="legend"><i class="lg-a"></i>wpm <i class="lg-r"></i>raw <i class="lg-e"></i>errors</span></h3>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Speed each second of the run">${g}</svg>
    <p class="cap">a rolling three second average. raw counts every key you pressed, mistakes included.</p></section>`;
}

function rhythmChart(A){
  if(A.iv.length<12)return '';
  const W=460,H=180,l=8,r=8,t=24,b=24,step=25,maxB=500,nb=maxB/step+1;
  const bins=Array(nb).fill(0);A.iv.forEach(d=>bins[Math.min(nb-1,Math.floor(d/step))]++);
  const top=Math.max(...bins),bw=(W-l-r)/nb;
  let g='';
  bins.forEach((c,i)=>{
    const h=c/top*(H-t-b),x0=l+i*bw+1;
    if(c)g+=`<rect class="mark" style="opacity:${(.35+.65*c/top).toFixed(2)}" x="${x0.toFixed(1)}" y="${(H-b-h).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${h.toFixed(1)}" rx="2" ${tip(`${i===nb-1?maxB+'+':i*step+' to '+(i*step+step-1)} ms\n${c} keystroke${c>1?'s':''}`)}/>`;
  });
  [0,100,200,300,400,500].forEach(v=>g+=`<text x="${l+v/step*bw}" y="${H-6}" text-anchor="middle">${v}${v===500?'+':''}</text>`);
  const mx=l+Math.min(A.median,maxB)/step*bw;
  g+=`<line class="dash" x1="${mx}" x2="${mx}" y1="${t-6}" y2="${H-b}"/><text class="ink" x="${mx}" y="${t-10}" text-anchor="${mx>W-90?'end':mx<90?'start':'middle'}">median ${Math.round(A.median)} ms</text>`;
  const kps=(1000/A.median).toFixed(1);
  return `<section class="card"><h3><span>rhythm</span><span class="dim">${A.consistency}% consistent</span></h3>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Time between keystrokes">${g}</svg>
    <p class="cap">time between correct keystrokes. a tall, narrow hill means a steady rhythm. your typical gap is ${Math.round(A.median)} ms, about ${kps} keys a second.</p></section>`;
}

function roundKeyboard(A){
  const ks=A.keys,letters=Object.keys(ks).filter(isLetter);
  if(letters.length<4)return '';
  const K=34,G=4,off=[0,12,30];let g='';
  const maxN=Math.max(...letters.map(k=>ks[k].n));
  const key=(k,x0,y0,w)=>{
    const d=ks[k],miss=d&&d.m,o=d?(k===' '?.22:.12+.5*Math.min(1,d.n/maxN)):0;
    const t=d?`${k===' '?'space':k}\n${d.n} press${d.n>1?'es':''} · ${pct(d.n-d.m,d.n)}% right${d.c?` · ${Math.round(d.t/d.c)} ms`:''}`:`${k}\nnot used this round`;
    return `<g ${tip(t)}><rect class="key" x="${x0}" y="${y0}" width="${w}" height="${K}" rx="6"/>${d?`<rect class="mark" style="opacity:${o.toFixed(2)}" x="${x0}" y="${y0}" width="${w}" height="${K}" rx="6"/>`:''}${miss?`<rect class="missring" x="${x0+1}" y="${y0+1}" width="${w-2}" height="${K-2}" rx="5"/><text class="misscount" x="${x0+w-5}" y="${y0+11}" text-anchor="end">${d.m}</text>`:''}${k===' '?'':`<text class="kl" x="${x0+w/2}" y="${y0+K/2+4.5}" text-anchor="middle">${k}</text>`}</g>`;
  };
  ROWS.forEach((row,r)=>[...row].forEach((k,i)=>g+=key(k,off[r]+i*(K+G),r*(K+G),K)));
  g+=key(' ',96,3*(K+G),186);
  const trouble=letters.filter(k=>ks[k].m).sort((a,b)=>ks[b].m-ks[a].m||ks[a].n-ks[b].n).slice(0,3);
  const slow=letters.filter(k=>ks[k].c>=2).sort((a,b)=>ks[b].t/ks[b].c-ks[a].t/ks[a].c).slice(0,3);
  return `<section class="card"><h3><span>keys this round</span><span class="legend"><i class="lg-a"></i>used <i class="lg-m"></i>missed</span></h3>
    <svg viewBox="0 0 ${10*(K+G)+12} ${4*(K+G)}" role="img" aria-label="Keyboard showing the keys used and missed this round">${g}</svg>
    <p class="cap">${trouble.length?`missed most: ${trouble.map(k=>`<b class="ink">${k}</b> ×${ks[k].m}`).join(', ')}. `:'no missed letters. '}${slow.length?`slowest to reach: ${slow.map(k=>`<b class="ink">${k}</b> ${Math.round(ks[k].t/ks[k].c)} ms`).join(', ')}.`:''}</p></section>`;
}

function historyCard(o,past,lower,unit){
  if(past.length<2)return '';
  const vals=past.slice(-19).map(e=>e.s).concat(o.score),n=vals.length;
  const W=460,H=150,l=8,r=56,t=22,b=18,lo=Math.min(...vals),hi=Math.max(...vals),span=(hi-lo)||1;
  const x=i=>l+i*(W-l-r)/(n-1),y=v=>{const f=(v-lo)/span;return H-b-(lower?1-f:f)*(H-t-b)};
  const avg=past.reduce((a,e)=>a+e.s,0)/past.length;
  let g=`<line class="dash" x1="${l}" x2="${W-r}" y1="${y(avg)}" y2="${y(avg)}"/><text class="ink" x="${W-r+6}" y="${y(avg)+4}">avg ${+avg.toFixed(lower&&avg<10?2:0)}</text>`;
  g+=`<polyline class="ln" points="${vals.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>`;
  const shown=past.slice(-19);
  vals.forEach((v,i)=>{const cur=i===n-1,when=cur?'this run':new Date(shown[i].d).toLocaleDateString('en',{month:'short',day:'numeric'}).toLowerCase();
    g+=`<circle class="${cur?'peak':'dot'}" cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${cur?6:3.5}"/><circle class="hit" cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="10" ${tip(`${when}\n${v} ${unit}`)}/>`});
  g+=`<text class="ink" x="${x(n-1)}" y="${Math.max(12,y(o.score)-12)}" text-anchor="end">now ${o.score}</text>`;
  const better=past.filter(e=>lower?o.score<e.s:o.score>e.s).length,share=Math.round(100*better/past.length);
  return `<section class="card"><h3><span>you vs you</span><span class="dim">last ${n} runs</span></h3>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Your recent results in this mode">${g}</svg>
    <p class="cap">${lower?'lower is better here. ':''}this run beat <b class="ink">${share}%</b> of your ${past.length} earlier ${past.length===1?'run':'runs'} in this mode.</p></section>`;
}

function wordsCard(A){
  const ws=A.words.filter(w=>w.w.length>=3);
  if(ws.length<6)return '';
  const rate=w=>Math.round((w.w.length+1)*12000/w.ms);
  const s=ws.slice().sort((a,b)=>rate(a)-rate(b)),slow=s.slice(0,5),fast=s[s.length-1];
  const top=Math.max(...ws.map(rate));
  return `<section class="card"><h3><span>slowest words</span><span class="dim">wpm per word</span></h3>
    <div class="rows">${slow.map(w=>`<div class="rowi${w.ok?'':' nem'}"><span>${esc(w.w)}</span><i><b style="width:${Math.max(3,100*rate(w)/top)}%"></b></i><small>${rate(w)} wpm${w.ok?'':' · typo'}</small></div>`).join('')}</div>
    <p class="cap">fastest word: <b class="ink">${esc(fast.w)}</b> at ${rate(fast)} wpm. words you slow down on are worth a few repeats in free practice.</p></section>`;
}

/* ---------- what stood out ---------- */
function insights(A,o,past,lower){
  const out=[],avgW=o.wpm||Math.round(A.ok.reduce((a,b)=>a+b,0)/A.dur*12);
  if(past.length>=3&&!lower){
    const avg=past.reduce((a,e)=>a+e.s,0)/past.length,d=Math.round(o.score-avg);
    if(d>=3)out.push(`you beat your average for this mode by <em>${d}</em>. that's real progress, not luck: it happened over a full run.`);
    else if(d<=-3)out.push(`this one came in <em>${-d} under</em> your average. one rough run says little; your trend is in the chart.`);
  }
  if(A.h1&&A.h2&&A.secs>=10){
    const ch=(A.h2-A.h1)/Math.max(1,A.h1);
    if(ch<=-.08)out.push(`you <em>faded</em> in the second half, from ${A.h1} to ${A.h2} wpm. the long haul lesson in practice builds stamina.`);
    else if(ch>=.08)out.push(`you <em>warmed up</em> as you went, from ${A.h1} to ${A.h2} wpm. a few seconds of warm-up before a serious run might help.`);
    else out.push(`you held a <em>steady pace</em> from start to finish, about ${A.h1} wpm in the first half and ${A.h2} in the second.`);
  }
  if(A.timed&&A.peak>=avgW*1.3&&A.peak-avgW>=12)out.push(`your fastest three seconds hit <em>${A.peak} wpm</em>, ${(A.peak/Math.max(1,avgW)).toFixed(1)}× your average. your fingers already have that speed; smoother rhythm is what unlocks it.`);
  if(A.errPeak.n>=3)out.push(`your mistakes bunched up around <em>${fmtT(A.errPeak.at)}</em>, ${A.errPeak.n} in three seconds. errors tend to cascade, so after a slip, ease off for a word.`);
  if(A.slowPairs.length&&A.median){const [p,ms]=A.slowPairs[0];if(ms>A.median*1.6)out.push(`your slowest letter pair was <em>${p[0]}→${p[1]}</em> at ${ms} ms, ${(ms/A.median).toFixed(1)}× your typical keystroke.${FINGER[p[0]]&&FINGER[p[0]]===FINGER[p[1]]?' both letters are on the same finger, which makes it a classic slow pair.':''}`)}
  if(A.pauses>=2)out.push(`you stopped for over a second <em>${A.pauses} times</em>. reading one word ahead keeps your fingers fed.`);
  if(A.caps!==null&&A.caps<A.punc+0&&A.caps<90)out.push(`capital letters were your weak spot at <em>${A.caps}%</em> right. use the shift key on the opposite hand.`);
  else if(A.punc!==null&&A.punc<88)out.push(`punctuation caught you: <em>${A.punc}%</em> right on symbols, against ${o.acc??''}% overall.`);
  if(A.bestStreak>=25)out.push(`longest clean run: <em>${A.bestStreak} keys</em> without a single mistake.`);
  if(o.acc!=null&&o.acc<92&&!lower)out.push(`at ${o.acc}% accuracy, slowing down a notch usually raises your real speed, because fewer keys go to waste.`);
  if(o.acc===100&&A.ev.length>=40)out.push(`<em>not one mistake.</em> next time, try pushing the pace a little.`);
  return out.slice(0,5);
}

/* ---------- the whole report ---------- */
/* keep what the stats tab needs: this run's consistency and typical gap, plus all-time letter pair and rhythm totals */
function runSave(A){
  const last=store.hist[store.hist.length-1];
  if(last&&A.iv.length>=12){last.c=A.consistency;last.g=Math.round(A.median)}
  const P=store.pairs||(store.pairs={});
  Object.entries(A.pairData).forEach(([p,[t,n]])=>{const q=P[p]||(P[p]=[0,0]);q[0]+=Math.round(t);q[1]+=n});
  const G=store.gaps||(store.gaps=Array(21).fill(0));
  A.iv.forEach(d=>G[Math.min(20,Math.floor(d/25))]++);
  save();
}
function resultsReport(o,past){
  const A=analyse();if(!A)return '';
  runSave(A);
  const lower=!!MODES[mode].lower,unit=MODES[mode].unit;
  const avgW=o.wpm||Math.round(A.ok.reduce((a,b)=>a+b,0)/A.dur*12);
  const ins=insights(A,o,past,lower);
  const stood=ins.length?`<section class="insights card"><h3><span>what stood out</span></h3><ul>${ins.map(t=>`<li>${t}</li>`).join('')}</ul></section>`:'';
  const left=[roundKeyboard(A),stood].filter(Boolean),right=[historyCard(o,past,lower,unit),rhythmChart(A),wordsCard(A)].filter(Boolean);
  if(!left.length&&!right.length)return `<div class="report"><div class="cards">${speedChart(A,avgW)}</div></div>`;
  return `<div class="report"><div class="cards">${speedChart(A,avgW)}</div>
    <div class="rcols"><div class="rcol">${left.join('')}</div><div class="rcol">${right.join('')}</div></div></div>`;
}
function bindTips(el){
  const tipEl=$('#tip');
  el.onmousemove=el.ontouchstart=e=>{
    const t=e.target.closest&&e.target.closest('[data-tip]'),p=e.touches?e.touches[0]:e;
    if(!t){tipEl.style.display='none';return}
    tipEl.textContent=t.dataset.tip;tipEl.style.display='block';
    const w=tipEl.offsetWidth;
    tipEl.style.left=Math.max(8,Math.min(innerWidth-w-8,p.clientX+14))+'px';
    tipEl.style.top=(p.clientY+16)+'px';
  };
  el.onmouseleave=()=>tipEl.style.display='none';
}
