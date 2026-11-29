/* typesh!t: the stats tab. One scrolling page: overview first (headline numbers with trends and plain-language highlights),
   then progress, keys, habits and games sections. Every chart is inline SVG drawn from localStorage. */
const SPEED=['classic','ghost','death','race','sentences','chase','quake','blackout'];
const ROWS=['qwertyuiop','asdfghjkl','zxcvbnm'];
const FINGERS=[['pinky','qaz'],['ring','wsx'],['middle','edc'],['index','rfvtgb'],['thumbs',' '],['index','yhnujm'],['middle','ik'],['ring','ol'],['pinky','p']];
const RANGES=[['7','7 days'],['30','30 days'],['all','all time']];
let kbMetric='miss', wipeArmed=false;

const day=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const dur=s=>s>=3600?Math.floor(s/3600)+'h '+Math.round(s%3600/60)+'m':s>=60?Math.round(s/60)+'m':Math.round(s)+'s';
const hr=h=>(h%12||12)+(h<12?'am':'pm');
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const tip=s=>`data-tip="${esc(s)}"`;
const svg=(w,h,body,label)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const empty=t=>`<p class="cap emptynote">${t}</p>`;
const modeLabel=m=>MODES[m]?MODES[m].label:m;
const ago=t=>{const s=(Date.now()-t)/1000;return s<90?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':s<172800?'yesterday':Math.round(s/86400)+' days ago'};
const SV=()=>store.statsView||(store.statsView={tab:'overview',range:'30',game:'all'});

/* ---------- sample data, shown until you have played ---------- */
function sampleData(){
  const r=mulberry(11),now=Date.now(),hist=[],keys={},words={},pairs={};
  const modes=['classic','classic','classic','ghost','rain','death','bomb','memory','race','sentences','scramble','chase','classic','practice'];
  for(let i=0;i<120;i++){
    const d=new Date(now-(58-Math.floor(i*58/120))*864e5);
    if(r()<.2)continue;
    const h=r()<.7?19+Math.floor(r()*4):Math.floor(8+r()*10);
    d.setHours(h,Math.floor(r()*60));
    if(d>now)continue;
    const m=modes[Math.floor(r()*modes.length)];
    const w=Math.round(44+i*.28+(r()-.5)*15+(h>=20?5:h<12?-5:0));
    const a=Math.round(Math.min(100,89+r()*10-(w>68?2:0)));
    hist.push({d:+d,m,o:m==='classic'?30:'',s:SPEED.includes(m)?w:m==='practice'?1+Math.floor(r()*3):Math.round(8+r()*25),w:m==='memory'?0:w,a,t:m==='classic'?30:Math.round(20+r()*50),c:Math.round(48+i*.12+(r()-.5)*14),g:Math.round(60000/(w*5)*(.9+r()*.2))});
  }
  const freq='etaoinshrdlcumwfgypbvkjxqz';
  [...freq].forEach((c,i)=>{
    const n=Math.round(2400/(i+2)+40),hard='qzxpbvy'.includes(c);
    keys[c]={n,m:Math.round(n*(hard?.07+r()*.08:.01+r()*.04)),t:0,c:n};
    keys[c].t=Math.round(n*(hard?190+r()*70:105+r()*60));
  });
  keys[' ']={n:1900,m:38,t:1900*96,c:1900};
  [['through',14,6],['because',18,5],['government',7,4],['which',22,4],['between',12,3],['people',25,3],['should',19,2],['their',9,2]].forEach(([w,n,m])=>words[w]=[n,m]);
  [['br',310],['ce',290],['un',270],['my',260],['ed',250],['ny',240],['gr',230],['ol',220],['th',95],['he',100],['in',105],['er',110]].forEach(([p,ms])=>pairs[p]=[ms*12,12]);
  const gaps=Array.from({length:21},(_,i)=>Math.round(400*Math.exp(-((i-5)**2)/7)+(i>14?8:0)));
  hist.sort((a,b)=>a.d-b.d);
  return {hist,keys,words,pairs,gaps,mp:{races:9,wins:4},sample:true};
}

/* ---------- filters ---------- */
function filtered(D){
  const v=SV(),now=Date.now(),days=v.range==='all'?0:+v.range;
  const game=e=>v.game==='all'?true:v.game==='speed'?SPEED.includes(e.m):e.m===v.game;
  const H=D.hist.filter(game);
  const F=days?H.filter(e=>e.d>now-days*864e5):H;
  const P=days?H.filter(e=>e.d>now-2*days*864e5&&e.d<=now-days*864e5):[];
  return {H,F,P,days};
}
const speedOf=L=>L.filter(e=>e.w>0);

/* ---------- small pieces ---------- */
function spark(vals){
  const v=vals.map(x=>x==null?null:x),known=v.filter(x=>x!=null);
  if(known.length<2)return '<svg class="spark" viewBox="0 0 120 34"></svg>';
  const lo=Math.min(...known),hi=Math.max(...known),sp=(hi-lo)||1,n=v.length;
  const X=i=>2+i*116/(n-1),Y=x=>30-(x-lo)/sp*26;
  let pts=[];v.forEach((x,i)=>{if(x!=null)pts.push([X(i),Y(x)])});
  const line=pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
  return `<svg class="spark" viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true"><polygon class="area" points="${pts[0][0]},32 ${line} ${pts[pts.length-1][0]},32"/><polyline class="ln" points="${line}"/><circle class="peak" cx="${pts[pts.length-1][0]}" cy="${pts[pts.length-1][1]}" r="2.6"/></svg>`;
}
function buckets(L,days,fn){
  const now=new Date();now.setHours(23,59,59,999);
  if(days){
    const out=[];for(let i=days-1;i>=0;i--){const end=+now-i*864e5,start=end-864e5;const b=L.filter(e=>e.d>start&&e.d<=end);out.push(b.length?fn(b):null)}return out;
  }
  const out=[];for(let i=11;i>=0;i--){const end=+now-i*7*864e5,start=end-7*864e5;const b=L.filter(e=>e.d>start&&e.d<=end);out.push(b.length?fn(b):null)}return out;
}
function delta(now,prev,unit,goodUp=true,label){
  if(prev==null||now==null||!isFinite(prev)||!isFinite(now))return `<span class="delta flat">${label?'no earlier data':''}</span>`;
  const d=Math.round((now-prev)*10)/10;
  if(Math.abs(d)<(unit==='%'?.5:1))return `<span class="delta flat">◆ level ${label}</span>`;
  const up=d>0,good=up===goodUp;
  return `<span class="delta ${good?'up':'down'}">${up?'▲':'▼'} ${Math.abs(Math.round(d))}${unit} ${label}</span>`;
}
const kpi=(name,value,unit,deltaHTML,sparkVals)=>`<div class="kpi"><small>${name}</small><b>${value}<span>${unit}</span></b>${deltaHTML}${spark(sparkVals)}</div>`;

/* ---------- charts ---------- */
function trend(sp,big){
  if(sp.length<2)return empty('finish two speed tests in this range to draw this.');
  const W=big?960:720,H=big?260:200,l=30,r=56,t=14,b=20,top=Math.ceil(Math.max(...sp.map(e=>e.w))/20)*20;
  const x=i=>l+i*(W-l-r)/(sp.length-1),y=v=>H-b-v/top*(H-t-b);
  const id='tg'+(++gid);
  let g=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.3"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>`;
  for(let v=0;v<=top;v+=top/4)g+=`<line class="grid" x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l-6}" y="${y(v)+3}" text-anchor="end">${v}</text>`;
  const roll=sp.map((_,i)=>avg(sp.slice(Math.max(0,i-9),i+1).map(e=>e.w)));
  const line=roll.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ');
  g+=`<polygon points="${x(0)},${H-b} ${line} ${x(sp.length-1)},${H-b}" fill="url(#${id})"/>`;
  let best=0;
  g+=sp.map((e,i)=>{const pb=e.w>best;if(pb)best=e.w;return `<circle class="${pb&&i>0?'pbdot':'dot'}" cx="${x(i).toFixed(1)}" cy="${y(e.w).toFixed(1)}" r="${pb&&i>0?4:2.5}"/><circle class="hit" cx="${x(i).toFixed(1)}" cy="${y(e.w).toFixed(1)}" r="8" ${tip(`${e.w} wpm · ${e.a}%${pb&&i>0?' · new best':''}\n${modeLabel(e.m)} · ${new Date(e.d).toLocaleDateString()}`)}/>`}).join('');
  g+=`<polyline class="ln thick" points="${line}"/>`;
  const last=roll[roll.length-1];
  g+=`<circle class="peak" cx="${x(sp.length-1)}" cy="${y(last)}" r="5"/><text class="ink" x="${W-r+8}" y="${y(last)+4}">${Math.round(last)}</text>`;
  g+=`<text x="${l}" y="${H-3}">${new Date(sp[0].d).toLocaleDateString('en',{month:'short',day:'numeric'}).toLowerCase()}</text><text x="${W-r}" y="${H-3}" text-anchor="end">latest</text>`;
  return svg(W,H,g,'Speed of every test in order with a rolling average')+
    `<p class="cap">each dot is one test and ringed dots are new personal bests. the line is your average over the last 10.</p>`;
}

function consistencyChart(F){
  const c=F.filter(e=>e.c!=null);
  if(c.length<3)return empty('rhythm consistency is recorded from every game from now on. play a few to draw this.');
  const W=720,H=170,l=30,r=50,t=12,b=18,x=i=>l+i*(W-l-r)/(c.length-1),y=v=>H-b-v/100*(H-t-b);
  let g='';[0,25,50,75,100].forEach(v=>g+=`<line class="grid" x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l-6}" y="${y(v)+3}" text-anchor="end">${v}</text>`);
  const roll=c.map((_,i)=>avg(c.slice(Math.max(0,i-7),i+1).map(e=>e.c)));
  g+=c.map((e,i)=>`<circle class="dot" cx="${x(i).toFixed(1)}" cy="${y(e.c).toFixed(1)}" r="2.5"/><circle class="hit" cx="${x(i).toFixed(1)}" cy="${y(e.c).toFixed(1)}" r="8" ${tip(`${e.c}% consistent\n${modeLabel(e.m)} · ${new Date(e.d).toLocaleDateString()}`)}/>`).join('');
  g+=`<polyline class="ln thick" points="${roll.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')}"/><text class="ink" x="${W-r+8}" y="${y(roll[roll.length-1])+4}">${Math.round(roll[roll.length-1])}%</text>`;
  const d=Math.round(roll[roll.length-1]-roll[Math.min(roll.length-1,7)]);
  return svg(W,H,g,'Rhythm consistency per game')+`<p class="cap">how even the gaps between your keystrokes are, per game. 100% would be a metronome.${c.length>10&&Math.abs(d)>=3?` you are ${d>0?'steadier':'less steady'} than when this range began.`:''}</p>`;
}

function clock(sp){
  if(!sp.length)return empty('play a speed test to draw this.');
  const S=240,c=S/2,r0=30,R=96,by=Array.from({length:24},()=>[]);
  sp.forEach(e=>by[new Date(e.d).getHours()].push(e.w));
  const means=by.map(avg),top=Math.max(...means),maxN=Math.max(...by.map(a=>a.length));
  const pt=(r,a)=>(c+r*Math.cos(a)).toFixed(1)+' '+(c+r*Math.sin(a)).toFixed(1);
  let g=`<circle cx="${c}" cy="${c}" r="${R}" fill="none" class="grid"/><circle cx="${c}" cy="${c}" r="${r0}" fill="none" class="grid"/>`;
  by.forEach((a,h)=>{
    if(!a.length)return;
    const a0=(h/24)*2*Math.PI-Math.PI/2+.02,a1=((h+1)/24)*2*Math.PI-Math.PI/2-.02,r1=r0+means[h]/top*(R-r0);
    g+=`<path class="mark" style="opacity:${(.35+.65*a.length/maxN).toFixed(2)}" d="M${pt(r0,a0)}L${pt(r1,a0)}A${r1} ${r1} 0 0 1 ${pt(r1,a1)}L${pt(r0,a1)}A${r0} ${r0} 0 0 0 ${pt(r0,a0)}Z" ${tip(`${hr(h)} to ${hr((h+1)%24)}\n${Math.round(means[h])} wpm average · ${a.length} test${a.length>1?'s':''}`)}/>`;
  });
  g+=`<text x="${c}" y="${c-R-6}" text-anchor="middle">12am</text><text x="${c+R+6}" y="${c+3}">6am</text><text x="${c}" y="${c+R+14}" text-anchor="middle">12pm</text><text x="${c-R-6}" y="${c+3}" text-anchor="end">6pm</text>`;
  const bestH=means.indexOf(top);
  g+=`<text class="ink" x="${c}" y="${c+4}" text-anchor="middle" style="font-size:12px">${hr(bestH)}</text>`;
  return svg(S+200,S+16,`<g transform="translate(100 8)">${g}</g>`,'Average speed by hour of day')+
    `<p class="cap">a 24 hour clock. longer wedges are faster hours, fainter ones have fewer tests. you peak around ${hr(bestH)} at ${Math.round(top)} wpm.</p>`;
}

function weekday(F){
  if(F.length<3)return empty('play on a few different days to draw this.');
  const names=['sun','mon','tue','wed','thu','fri','sat'],by=names.map(()=>[]);
  F.forEach(e=>by[new Date(e.d).getDay()].push(e));
  const order=[1,2,3,4,5,6,0],top=Math.max(...by.map(a=>a.length),1),W=460,H=170,b=22,t=18,bw=(W-20)/7;
  let g='';
  order.forEach((d,i)=>{
    const n=by[d].length,h=n/top*(H-b-t),x=10+i*bw,s=speedOf(by[d]);
    g+=`<g ${tip(`${names[d]}\n${n} game${n===1?'':'s'}${s.length?` · ${Math.round(avg(s.map(e=>e.w)))} wpm average`:''}`)}><rect class="cell" x="${x+bw*.18}" y="${t}" width="${bw*.64}" height="${H-b-t}" rx="5"/>${n?`<rect class="mark" x="${x+bw*.18}" y="${(H-b-h).toFixed(1)}" width="${bw*.64}" height="${h.toFixed(1)}" rx="5"/>`:''}<text x="${x+bw/2}" y="${H-6}" text-anchor="middle">${names[d]}</text>${n?`<text class="ink" x="${x+bw/2}" y="${(H-b-h-5).toFixed(1)}" text-anchor="middle">${n}</text>`:''}</g>`;
  });
  const busiest=order.reduce((a,d)=>by[d].length>by[a].length?d:a,1);
  return svg(W,H,g,'Games played per weekday')+`<p class="cap">games played on each day of the week. ${names[busiest]} is your busiest.</p>`;
}

function keyboard(keys){
  const ks=Object.keys(keys).filter(k=>keys[k].n>=3);
  if(!ks.length)return empty('type a little to light up the keyboard.');
  const val=k=>{const d=keys[k];if(!d||d.n<3)return null;return kbMetric==='miss'?d.m/d.n:kbMetric==='speed'?(d.c?d.t/d.c:null):d.n};
  const vs=ks.filter(k=>k!==' ').map(val).filter(v=>v!==null),lo=kbMetric==='speed'?Math.min(...vs):0,hi=Math.max(...vs,1e-9);
  const K=40,G=4,off=[0,14,36];let g='';
  const key=(k,x,y,w)=>{
    const d=keys[k],v=val(k),o=v===null?0:Math.min(1,.12+.88*((v-lo)/((hi-lo)||1)));
    const t=d?`${k===' '?'space':k}\n${d.n.toLocaleString()} presses · ${pct(d.n-d.m,d.n)}% accurate${d.c?` · ${Math.round(d.t/d.c)} ms`:''}`:`${k===' '?'space':k}\nnot typed yet`;
    return `<g data-k="${k}" ${tip(t)}><rect class="key" x="${x}" y="${y}" width="${w}" height="${K}" rx="6"/><rect class="${kbMetric==='miss'?'miss':'mark'}" style="opacity:${o.toFixed(2)}" x="${x}" y="${y}" width="${w}" height="${K}" rx="6"/>${k===' '?'':`<text class="kl" x="${x+w/2}" y="${y+K/2+4.5}" text-anchor="middle">${k}</text>`}</g>`;
  };
  ROWS.forEach((row,r)=>[...row].forEach((k,i)=>g+=key(k,off[r]+i*(K+G),r*(K+G),K)));
  g+=key(' ',110,3*(K+G),216);
  const rank=ks.filter(k=>k!==' '&&val(k)!==null).sort((a,b)=>val(b)-val(a)).slice(0,3);
  const cap={miss:`the redder the key, the more often you miss it. your shakiest: ${rank.map(k=>`<b class="ink">${k}</b> ${pct(keys[k].n-keys[k].m,keys[k].n)}%`).join(', ')}.`,
    speed:`stronger colour means a slower key. slowest: ${rank.map(k=>`<b class="ink">${k}</b> ${Math.round(val(k))} ms`).join(', ')}.`,
    use:`stronger colour means more presses. most used: ${rank.map(k=>`<b class="ink">${k}</b>`).join(', ')}.`}[kbMetric];
  return svg(436,4*(K+G),g,'Keyboard heatmap')+`<p class="cap">${cap}</p>`;
}

function fingers(keys){
  const f=FINGERS.map(([name,ks])=>{const o={name,n:0,m:0,t:0,c:0};[...ks].forEach(k=>{const d=keys[k];if(d){o.n+=d.n;o.m+=d.m;o.t+=d.t;o.c+=d.c}});return o});
  const total=f.reduce((a,x)=>a+x.n,0);
  if(!total)return empty('type a little to see which fingers do the work.');
  const top=Math.max(...f.map(x=>x.n)),W=436,H=176,cw=32,base=H-22,xs=[14,54,94,134,202,270,310,350,390];
  let g=`<text x="${xs[0]}" y="10">left hand</text><text x="${xs[8]+cw}" y="10" text-anchor="end">right hand</text>`;
  f.forEach((x,i)=>{
    const h=Math.max(cw,x.n/top*(base-30));
    g+=`<g ${tip(`${i<4?'left ':i>4?'right ':''}${x.name}\n${Math.round(100*x.n/total)}% of keys · ${pct(x.n-x.m,x.n)}% accurate${x.c?` · ${Math.round(x.t/x.c)} ms`:''}`)}>
      <path class="mark" d="M${xs[i]} ${base}V${base-h+cw/2}a${cw/2} ${cw/2} 0 0 1 ${cw} 0V${base}Z"/>
      <text class="ink" x="${xs[i]+cw/2}" y="${base-h-5}" text-anchor="middle">${Math.round(100*x.n/total)}%</text>
      <text x="${xs[i]+cw/2}" y="${H-8}" text-anchor="middle">${x.name}</text></g>`;
  });
  const real=f.filter(x=>x.n>20&&x.name!=='thumbs'),worst=real.slice().sort((a,b)=>b.m/b.n-a.m/a.n)[0],wi=f.indexOf(worst);
  return svg(W,H,g,'Share of keystrokes per finger')+
    `<p class="cap">each finger's share of your keystrokes on a standard touch typing layout.${worst?` least accurate: ${wi<4?'left':'right'} ${worst.name} at ${pct(worst.n-worst.m,worst.n)}%.`:''}</p>`;
}

function pairRows(pairs){
  const ps=Object.entries(pairs||{}).filter(([,v])=>v[1]>=4).map(([p,v])=>[p,Math.round(v[0]/v[1]),v[1]]);
  if(ps.length<4)return empty('letter pair timings are recorded from every game from now on. play a few to fill this in.');
  ps.sort((a,b)=>b[1]-a[1]);const slow=ps.slice(0,6),fast=ps[ps.length-1],top=slow[0][1];
  return `<div class="rows">${slow.map(([p,ms,n])=>`<div class="rowi nem"><span>${p[0]} → ${p[1]}</span><i><b style="width:${Math.max(4,100*ms/top)}%"></b></i><small>${ms} ms · seen ${n} times${FINGER[p[0]]&&FINGER[p[0]]===FINGER[p[1]]?' · same finger':''}</small></div>`).join('')}</div>
    <p class="cap">the time from one letter to the next. your quickest pair is <b class="ink">${fast[0][0]} → ${fast[0][1]}</b> at ${fast[1]} ms.</p>`;
}

function rhythmAll(gaps){
  if(!gaps||gaps.reduce((a,b)=>a+b,0)<40)return empty('your all-time rhythm builds up from every game from now on.');
  const W=460,H=170,l=8,r=8,t=22,b=22,nb=gaps.length,top=Math.max(...gaps),bw=(W-l-r)/nb;
  let g='',tot=gaps.reduce((a,b)=>a+b,0),run=0,medBin=0;
  for(let i=0;i<nb;i++){run+=gaps[i];if(run>=tot/2){medBin=i;break}}
  gaps.forEach((c,i)=>{const h=c/top*(H-t-b);if(c)g+=`<rect class="mark" style="opacity:${(.35+.65*c/top).toFixed(2)}" x="${(l+i*bw+1).toFixed(1)}" y="${(H-b-h).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${h.toFixed(1)}" rx="2" ${tip(`${i===nb-1?'500+':i*25+' to '+(i*25+24)} ms\n${c.toLocaleString()} keystrokes`)}/>`});
  [0,100,200,300,400,500].forEach(v=>g+=`<text x="${l+v/25*bw}" y="${H-6}" text-anchor="middle">${v}${v===500?'+':''}</text>`);
  const mx=l+(medBin+.5)*bw;
  g+=`<line class="dash" x1="${mx}" x2="${mx}" y1="${t-4}" y2="${H-b}"/><text class="ink" x="${mx}" y="${t-8}" text-anchor="middle">typical ${medBin*25}-${medBin*25+24} ms</text>`;
  return svg(W,H,g,'All-time gaps between keystrokes')+`<p class="cap">every gap between your correct keystrokes, all time. a narrow hill means a steady rhythm.</p>`;
}

function calendar(hist){
  const WK=26,C=13,G=3,by={};
  hist.forEach(e=>{const k=day(e.d);(by[k]||(by[k]={n:0,t:0})).n++;by[k].t+=e.t});
  const today=new Date();today.setHours(12,0,0,0);
  const start=new Date(today);start.setDate(start.getDate()-start.getDay()-(WK-1)*7);
  const top=Math.max(1,...Object.values(by).map(d=>d.t));
  let g='',lastM=-1;
  for(let w=0;w<WK;w++)for(let d=0;d<7;d++){
    const dt=new Date(start);dt.setDate(start.getDate()+w*7+d);
    if(dt>today)continue;
    const v=by[day(dt)],x=26+w*(C+G),y=14+d*(C+G);
    if(d===0&&dt.getMonth()!==lastM&&dt.getDate()<=7){lastM=dt.getMonth();g+=`<text x="${x}" y="9">${dt.toLocaleString('en',{month:'short'}).toLowerCase()}</text>`}
    const label=dt.toLocaleDateString('en',{weekday:'short',month:'short',day:'numeric'});
    g+=`<g ${tip(v?`${label}\n${v.n} game${v.n>1?'s':''} · ${dur(v.t)}`:`${label}\nno typing`)}><rect class="cell" x="${x}" y="${y}" width="${C}" height="${C}" rx="3"/>${v?`<rect class="mark" style="opacity:${(.25+.75*v.t/top).toFixed(2)}" x="${x}" y="${y}" width="${C}" height="${C}" rx="3"/>`:''}</g>`;
  }
  ['mon','wed','fri'].forEach((n,i)=>g+=`<text x="0" y="${14+(1+i*2)*(C+G)+10}">${n}</text>`);
  const active=Object.keys(by).filter(k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)>=start}).length;
  return svg(26+WK*(C+G),14+7*(C+G),g,'Typing time per day for the last 26 weeks')+
    `<p class="cap">the last six months. stronger colour means more time at the keys. ${active} active day${active===1?'':'s'}.</p>`;
}

function histogram(sp){
  if(sp.length<3)return empty('finish three speed tests in this range to draw this.');
  const ws=sp.map(e=>e.w).sort((a,b)=>a-b),lo=Math.floor(ws[0]/10)*10,hi=Math.floor(ws[ws.length-1]/10)*10+10;
  const bins=[];for(let v=lo;v<hi;v+=10)bins.push(ws.filter(w=>w>=v&&w<v+10).length);
  const W=460,H=170,l=6,b=18,t=16,bw=(W-2*l)/bins.length,top=Math.max(...bins),med=ws[Math.floor(ws.length/2)];
  let g=`<line class="grid" x1="${l}" x2="${W-l}" y1="${H-b}" y2="${H-b}"/>`;
  bins.forEach((n,i)=>{
    const h=n/top*(H-b-t-12),x=l+i*bw+1;
    if(n)g+=`<rect class="mark" x="${x.toFixed(1)}" y="${(H-b-h).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${h.toFixed(1)}" rx="3" ${tip(`${lo+i*10} to ${lo+i*10+9} wpm\n${n} test${n>1?'s':''}`)}/>`;
    g+=`<text x="${l+i*bw}" y="${H-5}" text-anchor="middle">${lo+i*10}</text>`;
  });
  g+=`<text x="${W-l}" y="${H-5}" text-anchor="middle">${hi}</text>`;
  const mx=l+(med-lo)/10*bw;
  g+=`<line class="dash" x1="${mx}" x2="${mx}" y1="${t}" y2="${H-b}"/><text class="ink" x="${mx}" y="${t-4}" text-anchor="${mx>W-70?'end':mx<70?'start':'middle'}">median ${med}</text>`;
  return svg(W,H,g,'How often you hit each speed')+`<p class="cap">how often you land in each 10 wpm band. a narrow hill means you are consistent.</p>`;
}

function scatter(sp){
  if(sp.length<3)return empty('finish three speed tests in this range to draw this.');
  const W=460,H=190,l=28,r=8,t=8,b=30;
  const a0=Math.min(90,Math.floor(Math.min(...sp.map(e=>e.a))/5)*5),top=Math.ceil(Math.max(...sp.map(e=>e.w))/20)*20;
  const x=a=>l+(a-a0)/(100-a0)*(W-l-r),y=v=>H-b-v/top*(H-t-b);
  let g='';
  for(let v=0;v<=top;v+=top/4)g+=`<line class="grid" x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l-6}" y="${y(v)+3}" text-anchor="end">${v}</text>`;
  for(let a=a0;a<=100;a+=(100-a0)/4)g+=`<text x="${x(a)}" y="${H-b+12}" text-anchor="middle">${Math.round(a)}%</text>`;
  g+=`<text x="${(l+W-r)/2}" y="${H-3}" text-anchor="middle">accuracy</text>`;
  g+=sp.map(e=>`<circle class="mark" style="opacity:.6" cx="${x(e.a).toFixed(1)}" cy="${y(e.w).toFixed(1)}" r="4" ${tip(`${e.w} wpm at ${e.a}%\n${modeLabel(e.m)}`)}/>`).join('');
  const hiA=sp.filter(e=>e.a>=97),loA=sp.filter(e=>e.a<97);
  const note=hiA.length>1&&loA.length>1?`at 97% or better you average ${Math.round(avg(hiA.map(e=>e.w)))} wpm, below it ${Math.round(avg(loA.map(e=>e.w)))}.`:'';
  return svg(W,H,g,'Speed against accuracy for every test')+`<p class="cap">speed (up) against accuracy (across) for every test. ${note}</p>`;
}

function modeRows(F){
  const ms=[...new Set(F.map(e=>e.m))].map(k=>{const h=F.filter(e=>e.m===k);return {k,n:h.length,t:h.reduce((a,e)=>a+e.t,0)}});
  if(!ms.length)return empty('nothing played in this range yet.');
  const top=Math.max(...ms.map(m=>m.t));
  return `<div class="rows">${ms.sort((a,b)=>b.t-a.t).map(m=>`<div class="rowi"><span>${modeLabel(m.k)}</span><i><b style="width:${Math.max(2,100*m.t/top)}%"></b></i><small>${dur(m.t)} · ${m.n} game${m.n>1?'s':''}</small></div>`).join('')}</div>`;
}

function wordRows(words){
  const ws=Object.entries(words).filter(([,v])=>v[1]>0).sort((a,b)=>b[1][1]-a[1][1]||a[1][0]-b[1][0]).slice(0,8);
  if(!ws.length)return empty('no fumbled words yet. suspicious.');
  return `<div class="rows">${ws.map(([w,[n,m]])=>`<div class="rowi nem"><span>${esc(w)}</span><i><b style="width:${Math.max(2,100*m/n)}%"></b></i><small>fumbled ${m} of ${n}</small></div>`).join('')}</div>`;
}

function recent(F){
  const r=F.slice(-8).reverse();
  if(!r.length)return empty('nothing played in this range yet.');
  return `<div class="tblwrap"><table class="recent"><tbody>${r.map(e=>{const u=MODES[e.m]?MODES[e.m].unit:e.m==='practice'?'stars':'';
    return `<tr><td>${modeLabel(e.m)}${e.o!==''&&e.o!=null&&e.m!=='practice'&&e.m!=='daily'?` <span class="dim">${e.o}${typeof e.o==='number'&&e.m==='classic'?'s':''}</span>`:''}</td><td><b>${e.s}</b> <span class="dim">${u}</span></td><td>${e.w?e.w+' wpm':''}</td><td>${e.a!=null?e.a+'%':''}</td><td class="dim">${ago(e.d)}</td></tr>`}).join('')}</tbody></table></div>`;
}

function gameCards(F,D){
  const ms=[...new Set(F.map(e=>e.m))];
  const P=store.learn;
  const extras=`<section class="gcard extra"><h3>everything else</h3><div class="gstats">
      <div><small>friend wins</small><b>${D.mp.wins}/${D.mp.races}</b></div>
      <div><small>secrets found</small><b>${D.sample?0:store.secrets.length}/${SECRETS}</b></div>
      ${P?`<div><small>practice level</small><b>${lvlOf(P.xp)}</b></div><div><small>practice stars</small><b>${PR_LESSONS.reduce((a,l)=>a+(P.stars[l.id]||0),0)}</b></div>`:''}
      <div><small>daily puzzles</small><b>${Object.values(store.daily||{}).reduce((a,d)=>a+Object.values(d).filter(g=>g&&g.done).length,0)}</b></div></div></section>`;
  if(!ms.length)return `<div class="gcards">${extras}</div>`;
  return `<div class="gcards">${ms.sort((a,b)=>F.filter(e=>e.m===b).length-F.filter(e=>e.m===a).length).map(m=>{
    const h=F.filter(e=>e.m===m),lower=MODES[m]&&MODES[m].lower,unit=MODES[m]?MODES[m].unit:m==='practice'?'stars':'';
    const best=lower?Math.min(...h.map(e=>e.s)):Math.max(...h.map(e=>e.s)),av=avg(h.map(e=>e.s));
    return `<section class="gcard"><h3>${modeLabel(m)}</h3><div class="gstats"><div><small>games</small><b>${h.length}</b></div><div><small>best</small><b>${best}<span> ${unit}</span></b></div><div><small>average</small><b>${+av.toFixed(lower&&av<10?2:0)}</b></div></div>
      ${spark(h.slice(-15).map(e=>e.s))}<p class="cap">last played ${ago(h[h.length-1].d)}</p></section>`}).join('')}${extras}</div>`;
}

/* ---------- highlights: plain-language trends, overview first ---------- */
function highlights(D,F,P,days){
  const out=[],sp=speedOf(F),pp=speedOf(P),lbl=days?`the ${days} days before`:'';
  if(days&&sp.length>=2&&pp.length>=2){
    const d=Math.round(avg(sp.map(e=>e.w))-avg(pp.map(e=>e.w)));
    if(d>=2)out.push(['up',`you are <em>${d} wpm faster</em> on average than ${lbl}.`]);
    else if(d<=-2)out.push(['down',`your average speed is <em>${-d} wpm lower</em> than ${lbl}. short dips are normal; check your accuracy.`]);
    else out.push(['flat',`your speed is <em>holding steady</em> compared with ${lbl}.`]);
  }else if(!days&&sp.length>=20){
    const d=Math.round(avg(sp.slice(-10).map(e=>e.w))-avg(sp.slice(0,10).map(e=>e.w)));
    if(d)out.push([d>0?'up':'down',`your last 10 tests average <em>${Math.abs(d)} wpm ${d>0?'more':'less'}</em> than your first 10.`]);
  }
  const best={};let pbs=0;
  D.hist.forEach(e=>{const k=e.m+':'+e.o,lower=MODES[e.m]&&MODES[e.m].lower;if(e.m==='practice'||e.m==='daily')return;if(best[k]!=null&&(lower?e.s<best[k]:e.s>best[k])&&F.includes(e))pbs++;if(best[k]==null||(lower?e.s<best[k]:e.s>best[k]))best[k]=e.s});
  if(pbs)out.push(['up',`you set <em>${pbs} new personal best${pbs>1?'s':''}</em> ${days?`in the last ${days} days`:'along the way'}.`]);
  if(sp.length>=8){const by=Array.from({length:24},()=>[]);sp.forEach(e=>by[new Date(e.d).getHours()].push(e.w));const m=by.map(a=>a.length>=2?avg(a):0),h=m.indexOf(Math.max(...m));if(m[h])out.push(['info',`you type fastest around <em>${hr(h)}</em>, averaging ${Math.round(m[h])} wpm.`])}
  const ks=Object.entries(D.keys).filter(([k,v])=>/[a-z]/.test(k)&&v.n>=20);
  if(ks.length>=6){const [k,v]=ks.sort((a,b)=>b[1].m/b[1].n-a[1].m/a[1].n)[0];out.push(['info',`your shakiest key is <em>${k}</em> at ${pct(v.n-v.m,v.n)}% right. the weak keys lesson in practice is built around it.`])}
  const t=F.reduce((a,e)=>a+e.t,0),tp=P.reduce((a,e)=>a+e.t,0);
  if(days&&t)out.push([t>=tp?'up':'down',`you typed for <em>${dur(t)}</em>${tp?`, ${t>=tp?'up':'down'} from ${dur(tp)} ${lbl}`:''}.`]);
  return out.slice(0,4);
}

/* ---------- page ---------- */
function statsHTML(D){
  const v=SV(),{H,F,P,days}=filtered(D),sp=speedOf(F),pp=speedOf(P);
  const games=[['all','all games'],['speed','speed tests'],...[...new Set(D.hist.map(e=>e.m))].map(m=>[m,modeLabel(m)])];
  if(!games.some(g=>g[0]===v.game))v.game='all';
  const lab=days?`vs ${days} days before`:'since you started';
  const first10=speedOf(H).slice(0,10),aw=sp.length?Math.round(avg(sp.map(e=>e.w))):0;
  const pw=days?(pp.length?avg(pp.map(e=>e.w)):null):(first10.length>=5&&sp.length>=15?avg(first10.map(e=>e.w)):null);
  const aa=sp.length?Math.round(avg(sp.map(e=>e.a))):0,pa=days?(pp.length?avg(pp.map(e=>e.a)):null):(first10.length>=5&&sp.length>=15?avg(first10.map(e=>e.a)):null);
  const secs=F.reduce((a,e)=>a+e.t,0),psecs=P.reduce((a,e)=>a+e.t,0);
  const days2=new Set(D.hist.map(e=>day(e.d)));let streak=0;const d0=new Date();if(!days2.has(day(d0)))d0.setDate(d0.getDate()-1);while(days2.has(day(d0))){streak++;d0.setDate(d0.getDate()-1)}
  const kpis=[
    kpi('average speed',aw||'–','wpm',delta(aw||null,pw,'',true,lab),buckets(sp,days,b=>avg(b.map(e=>e.w)))),
    kpi('best speed',sp.length?Math.max(...sp.map(e=>e.w)):'–','wpm',`<span class="delta flat">${days?`in the last ${days} days`:'all time'}</span>`,buckets(sp,days,b=>Math.max(...b.map(e=>e.w)))),
    kpi('accuracy',aa||'–','%',delta(aa||null,pa,'%',true,lab),buckets(sp,days,b=>avg(b.map(e=>e.a)))),
    kpi('time typing',dur(secs),'',days?delta(secs/60,psecs/60,' min',true,lab):`<span class="delta flat">${F.length} games</span>`,buckets(F,days,b=>b.reduce((a,e)=>a+e.t,0))),
    kpi('games',F.length,'',days?delta(F.length,P.length,'',true,lab):`<span class="delta flat">${days2.size} active days</span>`,buckets(F,days,b=>b.length)),
    kpi('day streak',streak,streak===1?'day':'days',`<span class="delta flat">${streak?'keep it going':'play today to start one'}</span>`,[])
  ];
  const card=(title,body,cls='',extra='')=>`<section class="card ${cls}"><h3><span>${title}</span>${extra}</h3>${body}</section>`;
  const allTime='<span class="dim">all time</span>';
  const toggle=`<div class="bar">${[['miss','misses'],['speed','speed'],['use','usage']].map(([k,l])=>`<button data-kb="${k}" class="${k===kbMetric?'on':''}">${l}</button>`).join('')}</div>`;
  const hl=highlights(D,F,P,days);
  const sec=(title,hint,html)=>`<section class="ssec" id="ss-${title}"><div class="ssec-head"><h3>${title}</h3>${hint?`<p>${hint}</p>`:''}</div>${html}</section>`;
  const body=
    sec('overview','',`<div class="kpis">${kpis.join('')}</div>
      ${hl.length?`<div class="highlights"><ul>${hl.map(([k,t])=>`<li class="${k}"><span class="hi-ic" aria-hidden="true">${{up:'▲',down:'▼',flat:'◆',info:'●'}[k]}</span><span>${t}</span></li>`).join('')}</ul></div>`:''}
      <div class="cards">${card('recent games',recent(F),'wide')}</div>`)+
    sec('progress','how your speed and rhythm are changing',`<div class="cards">${card('speed over time',trend(sp,true),'wide')}${card('rhythm consistency',consistencyChart(F),'wide')}${card('speed distribution',histogram(sp))}${card('speed vs accuracy',scatter(sp))}</div>`)+
    sec('keys','collected across every game you play, so these always cover all time',`<div class="cards">${card('keyboard heatmap',keyboard(D.keys),'',toggle)}${card('finger workload',fingers(D.keys))}${card('slowest letter pairs',pairRows(D.pairs))}${card('rhythm',rhythmAll(D.gaps))}${card('nemesis words',wordRows(D.words))}</div>`)+
    sec('habits','when and how much you type',`<div class="cards">${card('activity',calendar(D.hist),'wide cal')}${card('when you type fastest',clock(sp))}${card('busiest days',weekday(F))}${card('time per game',modeRows(F),'wide')}</div>`)+
    sec('games','every game you have played in this range',gameCards(F,D));
  return `<div class="shead"><h2>stats</h2>
      <div class="sfilters"><div class="bar strip seg" role="tablist" aria-label="Time range">${RANGES.map(([k,l])=>`<button data-range="${k}" class="${v.range===k?'on':''}">${l}</button>`).join('')}</div>
      <label class="sel"><span class="sr">game</span><select id="sgame">${games.map(([k,l])=>`<option value="${k}"${v.game===k?' selected':''}>${l}</option>`).join('')}</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></label></div></div>
    ${D.sample?`<p class="sample"><b>sample data.</b> this is what the page looks like after a few weeks. play a game and your own numbers replace it.</p>`:''}
    <div class="sbody">${body}</div>
    ${D.sample?'':`<button id="wipe" class="soft">${wipeArmed?'click again to erase everything':'erase my stats'}</button>`}`;
}

function drawStats(){
  const el=$('#stats');
  const real=store.hist.length;
  el.innerHTML=statsHTML(real?{hist:store.hist,keys:store.keys,words:store.words,pairs:store.pairs,gaps:store.gaps,mp:store.mp}:sampleData());
  el.querySelectorAll('.strip').forEach(s=>{if(typeof stripEdges==='function'){stripEdges(s);s.onscroll=()=>stripEdges(s)}});
  bindTips(el);
  const SICON={overview:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
    progress:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',keys:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    habits:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    games:'<path d="M6 8h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-2a4 4 0 0 1 4-4z"/><path d="M7 11v2M6 12h2M16 12h.01M18 11h.01"/>'};
  setSide(Object.keys(SICON).map(k=>({id:k,label:k,icon:SICON[k],target:'#ss-'+k})),null,'Stats sections');
}
$('#stats').addEventListener('click',e=>{
  const b=e.target.closest('button'),hk=e.target.closest&&e.target.closest('[data-k]');
  if(hk&&typeof heatKey==='function')heatKey(hk.dataset.k);
  if(!b)return;
  const v=SV(),d=b.dataset;
  if(d.kb){kbMetric=d.kb}
  else if(d.range){v.range=d.range}
  else if(b.id==='wipe'){
    if(!wipeArmed){wipeArmed=true;return drawStats()}
    wipeArmed=false;const keep={mode:store.mode,opt:store.opt,name:store.name,cfg:store.cfg,secrets:store.secrets,daily:store.daily,auth:store.auth,learn:store.learn,statsView:store.statsView};
    store=Object.assign(BLANK(),keep);
  }else return;
  save();drawStats();
});
$('#stats').addEventListener('change',e=>{if(e.target.id==='sgame'){SV().game=e.target.value;save();drawStats()}});
