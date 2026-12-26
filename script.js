// Set each flag to false only after replacing that sample file.
const sampleGold = true;
const sampleMarkets = true;
const $ = id => document.getElementById(id);
const root = document.documentElement;
const days = ['Mon','Tue','Wed','Thu','Fri'];
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const assets = ['XAUUSD','DXY','US10Y','Silver'];
const avg = a => a.reduce((x,y)=>x+y,0)/a.length;
let gold, markets, first, last;
async function read(file,header){
  const response = await fetch('./data/'+file+'.csv',{cache:'no-cache'});
  if(!response.ok) throw Error('Cannot load '+file+'.csv');
  const lines = (await response.text()).trim().replaceAll('"','').split(/\r?\n/);
  return parseCSV(lines,file,header);
}
function parseCSV(lines,file,header){
  if(lines.shift().toLowerCase().replaceAll(' ','')!==header || !lines.length)
    throw Error('Check the header and rows of '+file+'.csv');
  const seen = new Set();
  return lines.map((line,i)=>{
    const [time,...fields]=line.split(',').map(x=>x.trim());
    const t=Date.parse(time), nums=fields.map(Number);
    const [o,h,l,c]=nums;
    if(!time.endsWith('Z') || !Number.isFinite(t) || t%3600000 || seen.has(t) ||
       fields.length!==header.split(',').length-1 || fields.includes('') ||
       !nums.every(Number.isFinite) || o<=0 ||
       (file==='xauusd' ? l<=0 || h<Math.max(o,c) || l>Math.min(o,c) : l<=0))
      throw Error('Check '+file+'.csv line '+(i+2)+' for an invalid or duplicate candle.');
    seen.add(t);
    return [t,...nums];
  }).sort((a,b)=>a[0]-b[0]);
}
// Combine hourly candles in fixed UTC windows, preserving first open and last close.
function bars(rows,hours){
  const result=[];
  for(const [t,o,h,l,c] of rows){
    const start=t-t%(hours*3600000);
    let bar=result.at(-1);
    if(!bar || bar.start!==start){
      bar={start,o,h,l};
      result.push(bar);
    }
    bar.h=Math.max(h,bar.h);
    bar.l=Math.min(l,bar.l);
    bar.c=c;
    bar.end=t;
    bar.date=new Date(start);
  }
  return result;
}
function summarize(groups,metric){
  return groups.map(row=>row.map(a=>[a.length ? avg(a.map(b=>
    metric===1 ? b.h-b.l : metric===2 ? 100*(b.c/b.o-1) : 100*(b.c>b.o)
  )) : null,a.length]));
}
function correlations(data){
  const changes=[];
  let prev;
  for(const b of data){
    const other=markets.get(b.end);
    if(!other) continue;
    const values=[b.c,...other];
    if(prev) changes.push(values.map((v,i)=>i===2?v-prev[i]:v/prev[i]-1));
    prev=values;
  }
  const centered=assets.map((_,i)=>{
    const a=changes.map(r=>r[i]), m=avg(a);
    return a.map(v=>v-m);
  });
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  return centered.map(a=>centered.map(b=>{
    const divisor=Math.sqrt(dot(a,a)*dot(b,b));
    return [changes.length>=3 && divisor ? dot(a,b)/divisor:null,changes.length];
  }));
}
const icons={
 hours:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
 months:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 14h1m5 0h1M8 17h1',
 corr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
};
function draw(id,title,desc,x,y,cells,metric,height){
  const section=$(id);
  if(!section.querySelector('.plot')){
    section.innerHTML='<h2><svg viewBox="0 0 24 24"><path d="'+icons[id]+'"/></svg><span></span></h2><div class="desc"></div><div class="key"></div><div class="scroll"><div class="plot"></div></div>';
  }
  section.querySelector('h2 span').textContent=title;
  section.querySelector('.desc').textContent=desc;
  const z=cells.map(row=>row.map(c=>c[0]));
  const values=z.flat().filter(v=>v!==null);
  const extent=Math.max(.0001,...values.map(Math.abs));
  let low=-1, high=1;
  if(metric===1){low=Math.min(...values);high=Math.max(...values)}
  if(metric===2){low=-extent;high=extent}
  if(metric===3){const d=Math.max(1,...values.map(v=>Math.abs(v-50)));low=50-d;high=50+d}
  if(low===high){low-=.01;high+=.01}
  const digits=metric===2&&extent<1?3:metric===3?1:2;
  const fmt=v=>v===null?'–':(metric===1?'$':'')+Number(v.toFixed(digits)).toFixed(digits)+(metric>1?'%':'');
  section.querySelector('.key').innerHTML=values.length?fmt(low)+'<i></i>'+fmt(high):'Insufficient data';
  const host=section.querySelector('.plot');
  const small=section.clientWidth<465;
  host.style.minWidth=(x.length*(small?52:67)+(id==='corr'?58:40))+'px';
  const annotations=[];
  cells.forEach((row,i)=>row.forEach(([v],j)=>{
    if(v===null) annotations.push({x:x[j],y:y[i],text:'–',showarrow:false,font:{color:'#8999ae'}});
  }));
  const color=getComputedStyle(root).getPropertyValue('--sub');
  const axis={type:'category',fixedrange:true,showgrid:false,tickmode:'linear',ticks:'',tickfont:{size:small?10:12,color},showline:false};
  Plotly.react(host,[{type:'heatmap',x,y,z,zmin:low,zmax:high,
    colorscale:[[0,'#c13d56'],[.25,'#783345'],[.5,'#293448'],[.75,'#11645c'],[1,'#008664']],
    showscale:false,xgap:3,ygap:3,text:z.map(row=>row.map(fmt)),texttemplate:'%{text}',
    textfont:{size:small?10:13,color:'#fff'},customdata:cells.map(row=>row.map(c=>c[1])),
    hovertemplate:'%{y} · %{x}<br>%{text} · %{customdata} observations<extra></extra>'
  }],{annotations,height:height*y.length+38,margin:{t:34,b:4,l:id==='corr'?small?50:65:small?36:49,r:1},
    paper_bgcolor:'transparent',plot_bgcolor:'transparent',xaxis:{...axis,side:'top',tickangle:0},
    yaxis:{...axis,autorange:'reversed'},hoverlabel:{bgcolor:'#0c1729',font:{color:'white'}}},
    {displayModeBar:false,responsive:true,scrollZoom:false});
}
function render(){
  if(!gold || $('stats').hidden)return;
  const start=$('from').valueAsNumber, end=$('to').valueAsNumber;
  const rows=gold.filter(([t])=>t>=start && t<end+86400000 && new Date(t).getUTCDay()%6);
  $('notice').textContent=rows.length?'':'Choose a valid date range containing weekday candles.';
  document.querySelector('.grid').style.display=rows.length?'':'none';
  $('quote').style.visibility=rows.length?'':'hidden';
  if(!rows.length){$('csvPanel').hidden=true;return}
  $('csvPanel').hidden=!imported;
  if(imported){
    const candles=bars(rows,+$('frame').value).slice(-150);
    const tone=getComputedStyle(root).getPropertyValue('--sub');
    $('csvLabel').textContent='Your CSV · '+candles.length+' most recent candles · UTC';
    Plotly.react($('candles'),[{type:'candlestick',x:candles.map(b=>b.date.toISOString().slice(0,16).replace('T',' ')),
      open:candles.map(b=>b.o),high:candles.map(b=>b.h),low:candles.map(b=>b.l),close:candles.map(b=>b.c),
      increasing:{line:{color:'#0abd93'}},decreasing:{line:{color:'#ed4567'}}}],
      {height:340,margin:{t:12,b:65,l:5,r:64},paper_bgcolor:'transparent',plot_bgcolor:'transparent',font:{color:tone},
      xaxis:{type:'category',nticks:innerWidth<620?3:7,rangeslider:{visible:false},showgrid:false,tickangle:-12},
      yaxis:{side:'right',gridcolor:'#8198ab33'}},{responsive:true,displayModeBar:false});
  }
  const prices=rows.slice(-100).map(r=>r[4]);
  const min=Math.min(...prices),span=Math.max(...prices)-min||1;
  const path=prices.map((v,i)=>i*152/Math.max(1,prices.length-1)+','+(44-40*(v-min)/span)).join(' ');
  $('spark').innerHTML='<defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".3"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="0,48 '+path+' 152,48" fill="url(#fade)"/><polyline fill="none" stroke="currentColor" stroke-width="1.8" points="'+path+'"/>';
  $('price').textContent=prices.at(-1).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const hours=+$('frame').value, data=bars(rows,hours);
  const years=[...new Set(data.map(b=>b.date.getUTCFullYear()))];
  const groups=(n,m)=>Array.from({length:n},()=>Array.from({length:m},()=>[]));
  const byDay=groups(24/hours,5), byMonth=groups(12,years.length);
  for(const b of data){
    byDay[b.date.getUTCHours()/hours][b.date.getUTCDay()-1].push(b);
    byMonth[b.date.getUTCMonth()][years.indexOf(b.date.getUTCFullYear())].push(b);
  }
  const k=$('metric').selectedIndex,a=k||1,m=k||2;
  const names=['','Average range (USD)','Average return (%)','Win rate (%)'];
  const frame=$('frame').selectedOptions[0].text;
  draw('hours',hours===24?'Weekday patterns':'Trading hours',names[a]+' · '+frame+' candles · UTC',days,
    byDay.map((_,i)=>hours===24?'Day':String(i*hours).padStart(2,'0')+':00'),summarize(byDay,a),a,hours===1?37:55);
  draw('months','Monthly seasonality',names[m]+' · '+frame+' candles by month and year',years.map(String),months,summarize(byMonth,m),m,32);
  if(imported || !markets || sampleGold!==sampleMarkets){
    $('corr').textContent='Correlation unavailable. Supply matching gold and market data for the same timestamps.';
  }else draw('corr','Market correlation','Pearson correlation · '+frame+' changes · '+(sampleMarkets?'Sample data':'Imported data'),assets,assets,correlations(data),0,46);
}
function theme(light){
  root.classList.toggle('light',light);
  $('theme').setAttribute('aria-pressed',String(!light));
  try{localStorage.setItem('light',String(light))}catch{}
  render();
}
try{theme(localStorage.getItem('light')==='true')}catch{}
$('theme').onclick=()=>theme(!root.classList.contains('light'));
$('filters').onchange=render;
$('filters').onreset=()=>setTimeout(render,0);
let timer;
window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(render,150)});
async function init(){
  $('source').textContent=sampleGold?'Sample data':'Imported data';
  if(!window.Plotly) throw Error('Plotly could not load. Check your internet connection and reload.');
  const [prices,other]=await Promise.all([read('xauusd','datetime,open,high,low,close'),
    read('markets','datetime,dxy,us10y,silver').catch(e=>{console.warn(e);return null})]);
  markets=other&&new Map(other.map(([t,...v])=>[t,v]));
  original=prices;
  $('upload').disabled=false;
  useHistory(prices,false);
}
function useHistory(prices,local){
  imported=local;
  gold=prices;
  $('restore').hidden=!local;
  document.querySelector('.download').hidden=local;
  $('csvPanel').hidden=!local;
  $('source').textContent=local?'Your CSV':sampleGold?'Sample data':'Imported data';
  const date=r=>new Date(r[0]).toISOString().slice(0,10);
  first=date(gold[0]);last=date(gold.at(-1));
  for(const input of [$('from'),$('to')]){
    input.min=first;input.max=last;input.value=input.defaultValue=input.id==='from'?first:last;
  }
  $('coverage').textContent=first+' – '+last+'  ·  UTC';
  render();
}
// Synthetic 10-second snapshots. Separate from the OHLC statistics.
const canvas=$('book'), ctx=canvas.getContext('2d');
const N=360, levels=96, px=r=>(2323+r*.1).toFixed(2);
let seed=93;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const path=[42,52,39,31,48,57,44,62,71,59,46,41,51,44,63,68,54,70,65,76,69,57,63,48,50,39,31,38,22,30,27,37,44,38,56,49,61];
const tape=[];
let noise=0;
for(let t=0;t<N;t++){
 const k=Math.floor(t/10),f=(t%10)/10;
 noise=noise*.69+4*(rand()-.5);
 const p=Math.round(path[k]*(1-f)+path[k+1]*f+noise);
 const up=rand() < (p > (tape.at(-1)?.p ?? p) ? .76 : .24);
 const size=Math.round(3+rand()**5*125+rand()*11);
 tape.push({p,up,size,depth:new Float32Array(levels)});
}
// Persistent orders change size in blocks and disappear when price crosses them.
for(let r=0;r<levels;r++){
 let v=0,until=0,next=0,depth=0;
 for(let t=0;t<N;t++){
  if(t>=until){
   until=t+Math.floor(4+rand()**2*68);
   v=rand()<.5?0:5+rand()**2*43;
   if(rand()<.089)v=53+rand()*44;
   if([8,19,35,53,74,86].includes(r))v=rand()<.28?20:72+rand()*26;
   next=t;
  }
  if(t>=next){next=t+2+Math.floor(rand()*13);depth=v*(.65+rand()*.46)}
  const dist=Math.abs(tape[t].p-r);
  if(dist===0){until=t+1;depth=0}
  tape[t].depth[r]=Math.min(100,depth*Math.min(1,dist/3));
 }
}
const palette=['#060b16','#091426','#0b233c','#093857','#075786','#0479ab','#40bcdf','#c0f3ff','#fff95c','#ffda32','#ff8825'];
function heat(v){
 const a=Math.min(9.999,v/10),i=Math.floor(a);
 const rgb=[1,3,5].map(j=>{
  const channel=n=>parseInt(palette[n].slice(j,j+2),16);
  return Math.round(channel(i)+(channel(i+1)-channel(i))*(a-i));
 });
 return 'rgb('+rgb.join(',')+')';
}
const colors=Array.from({length:101},(_,i)=>heat(i));
const clock=i=>new Date((13*3600+i*10)*1000).toISOString().slice(11,19);
let end=N,count=180,playing=null,hover=null;
function paint(){
 if($('flow').hidden)return;
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 }
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const profile=w>720?85:0,W=w-64-profile,H=h-100,dx=W/count,dy=H/levels;
 const start=Math.max(0,end-count), part=tape.slice(start,end),current=part.at(-1);
 const X=i=>(i+.5)*dx,Y=r=>H-(r+.5)*dy;
 const green='#16ddaa',red='#ff4268',intensity=+$('intensity').value/100;
 function rect(x,y,a,b,c){ctx.fillStyle=c;ctx.fillRect(x,y,a,b)}
 function label(str,x,y,align='center',color='#9cabbe'){
  ctx.fillStyle=color;ctx.font='11px monospace';ctx.textAlign=align;ctx.fillText(str,x,y);
 }
 rect(0,0,w,h,'#060b16');
 part.forEach((s,i)=>{
  for(let r=0;r<levels;r++){
   let v=s.depth[r];
   if(v>0)rect(Math.floor(i*dx),Math.floor(H-(r+1)*dy),Math.ceil(dx)+.5,Math.ceil(dy),colors[Math.min(100,Math.round(v*intensity))]);
  }
 });
 for(let r=0;r<levels;r+=5){
  rect(0,Y(r),W,1,'#7792b51c');
  if(Y(r)>8&&Math.abs(r-current.p)*dy>14)label(px(r),w-7,Y(r)+4,'right');
 }
 if(profile)for(let r=0;r<levels;r++){
  rect(W+profile-4-current.depth[r]*.75,Y(r)-dy/2,current.depth[r]*.75,dy-.6,r>current.p?'#fc456aaa':'#13cfa3aa');
 }
 const step=(w<600?60:count===90?12:18)*count/180;
 for(let i=0;i<count;i++){
  if((start+i)%step!==0||i*dx>W-23)continue;
  rect(i*dx,0,1,h-27,'#86a6c124');
  label(clock(start+i).slice(0,5),Math.max(21,i*dx),h-10);
 }
 label('UTC',w-10,h-10,'right');
 rect(0,H,W,1,'#273752');
 
 part.forEach((s,i)=>{
  let a=s.size*.44;
  rect(i*dx,h-28-a,Math.max(1,dx*.82),a,s.up?'#0c997e':'#c53658');
 });
 label('VOL','8',H+15,'left');
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
 ctx.beginPath();
 part.forEach((s,i)=>{
  if(i)ctx.lineTo(i*dx,Y(part[i-1].p));
  ctx.lineTo(i*dx,Y(s.p));ctx.lineTo((i+1)*dx,Y(s.p));
 });
 ctx.strokeStyle='#050b17';ctx.lineWidth=3.6;ctx.stroke();
 ctx.strokeStyle='#eef8ff';ctx.lineWidth=1.45;ctx.stroke();
 if($('trades').checked)part.forEach((s,i)=>{
  if(s.size<23)return;
  const x=X(i),y=Y(s.p),rad=Math.sqrt(s.size)*Math.min(1.38,Math.sqrt(dx)*.54),c=s.up?green:red;
  let g=ctx.createRadialGradient(x-rad*.28,y-rad*.32,0,x,y,rad);
  g.addColorStop(0,c+'ff');g.addColorStop(1,c+'90');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle=c;ctx.lineWidth=.85;ctx.stroke();
 });
 ctx.restore();
 const c=current.up?green:red;
 ctx.setLineDash([4,4]);ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(0,Y(current.p));ctx.lineTo(w,Y(current.p));ctx.stroke();ctx.setLineDash([]);
 rect(w-63,Y(current.p)-10,63,20,c);label(px(current.p),w-8,Y(current.p)+4,'right','#05101b');
 const prices=part.map(s=>s.p),change=(current.p-prices[0])*.1;
 $('tick').textContent=px(current.p);
 $('change').textContent=(change>=0?'+':'')+change.toFixed(2)+' USD';
 $('change').className=change>=0?'buy':'sell';
 $('hi').textContent=px(Math.max(...prices));$('lo').textContent=px(Math.min(...prices));
 for(const id of ['bid','ask'])$(id).textContent=part.reduce((a,s)=>a+(s.up===(id==='bid')?s.size:0),0).toLocaleString('en-US');
 const tip=$('tip');tip.hidden=true;
 if(hover&&hover.x>=0&&hover.x<part.length*dx&&hover.y>=0&&hover.y<H){
  const {x,y}=hover,i=Math.floor(x/dx),s=part[i],r=levels-1-Math.floor(y/dy);
  rect(x,0,1,h-26,'#ffffff88');rect(0,y,W,1,'#ffffff88');
  tip.textContent=clock(start+i)+' UTC  ·  $'+px(r)+'\nDepth '+Math.round(s.depth[r])+' units\n'+(s.up?'Buy ':'Sell ')+s.size+' at $'+px(s.p);
  tip.hidden=false;tip.style.left=Math.max(0,Math.min(x+14,w-tip.offsetWidth-5))+'px';tip.style.top=Math.max(0,y-82)+'px';
 }
}
canvas.onpointermove=canvas.onpointerdown=e=>{hover={x:e.offsetX,y:e.offsetY};paint()};
canvas.onpointerleave=()=>{hover=null;paint()};
function pause(){clearInterval(playing);playing=null;$('play').textContent='▶  Replay'}
$('play').onclick=()=>{
 if(playing){pause();return}
 if(end===N)end=count===N?1:count;
 $('play').textContent='Ⅱ  Pause';paint();
 playing=setInterval(()=>{end++;paint();if(end===N)pause()},160);
};
document.querySelectorAll('#ranges button').forEach(btn=>btn.onclick=()=>{
 pause();end=N;count=parseInt(btn.textContent)*6;
 document.querySelector('#ranges .chosen').classList.remove('chosen');btn.classList.add('chosen');paint();
});
$('intensity').oninput=$('trades').onchange=paint;
window.addEventListener('resize',paint);
let requested=false,original,imported=false,interval='15',loadId=0;
$('template').href=URL.createObjectURL(new Blob(['datetime,open,high,low,close\n2025-01-02T09:00:00Z,2650,2655,2649,2653\n2025-01-02T10:00:00Z,2653,2654,2648,2650\n'],{type:'text/csv'}));
$('upload').onclick=()=>$('local').click();
$('restore').onclick=()=>{useHistory(original,false);$('importMsg').textContent='Original data restored.'};
$('local').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
  if(f.size>15000000)throw Error('Choose a CSV under 15 MB.');
  const lines=(await f.text()).trim().replaceAll('"','').split(/\r?\n/);
  const rows=parseCSV(lines,'xauusd','datetime,open,high,low,close');
  if(!rows.some((r,i)=>i&&r[0]-rows[i-1][0]===3600000))throw Error('Include at least two consecutive hourly candles.');
  useHistory(rows,true);
  $('importMsg').textContent=rows.length.toLocaleString()+' rows loaded for this session. Correlation requires matching market data.';
 }catch(err){$('importMsg').textContent=err.message+' See Example CSV.'}
 e.target.value='';
};
function loadChart(){
 const id=++loadId,host=$('widget'),status=$('tvStatus');
 status.textContent='Connecting to TradingView…';
 const fallback=()=>{if(id===loadId)status.textContent='Chart unavailable here. Check your connection or use Open in TradingView above.'};
 host.innerHTML='<div class="tradingview-widget-container" style="height:100%;width:100%"><div class="tradingview-widget-container__widget" style="height:calc(100% - 32px);width:100%"></div><div class="tradingview-widget-copyright"><a href="https://www.tradingview.com/symbols/XAUUSD/?exchange=OANDA" rel="noopener nofollow" target="_blank">XAUUSD chart by TradingView</a></div></div>';
 const box=host.firstChild;
 const watch=new MutationObserver(()=>{
  const iframe=box.querySelector('iframe');
  if(!iframe)return;
  watch.disconnect();
  iframe.addEventListener('load',()=>{if(id===loadId)status.textContent='If the chart is blank, use Open in TradingView above.'});
 });
 watch.observe(box,{childList:true,subtree:true});
 const script=document.createElement('script');
 script.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
 script.async=true;script.onerror=()=>{
  fallback();
  host.innerHTML='<div class="blocked"><h2>TradingView could not connect</h2><p>Check your internet connection and press Reload, or open the gold chart directly.</p><a class="external" target="_blank" rel="noopener" href="https://www.tradingview.com/symbols/XAUUSD/?exchange=OANDA">View XAUUSD on TradingView ↗</a><a href="#statistics">Use my hourly CSV instead</a></div>';
 };
 script.textContent=JSON.stringify({autosize:true,symbol:'OANDA:XAUUSD',interval,timezone:$('zone').value,theme:root.classList.contains('light')?'light':'dark',style:'1',locale:'en',allow_symbol_change:false,hide_top_toolbar:true,hide_side_toolbar:true,calendar:false,save_image:false});
 box.appendChild(script);
 setTimeout(()=>{watch.disconnect();if(id===loadId&&status.textContent.startsWith('Connecting'))fallback()},12500);
}
$('refresh').onclick=$('zone').onchange=loadChart;
$('theme').addEventListener('click',()=>{if(!$('market').hidden)loadChart()});
document.querySelectorAll('#intervals button').forEach(button=>button.onclick=()=>{
 interval=button.dataset.i;
 document.querySelector('#intervals .chosen').classList.remove('chosen');
 button.classList.add('chosen');loadChart();
});
function switchView(){
 const stats=location.hash==='#statistics',demo=location.hash==='#liquidity';
 $('stats').hidden=!stats;$('flow').hidden=!demo;$('market').hidden=stats||demo;
 document.querySelector('.download').hidden=!stats||imported;
 for(const [id,on] of [['marketNav',!stats&&!demo],['liqNav',demo],['statNav',stats]]){
  $(id).classList.toggle('active',on);
  if(on)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current');
 }
 window.scrollTo(0,0);
 pause();
 if(!stats&&!demo){loadChart();return}
 $('widget').replaceChildren();loadId++;
 if(demo){paint();return}
 if(requested){render();return}
 requested=true;
 const lib=document.createElement('script');
 lib.src='https://cdn.plot.ly/plotly-2.35.2.min.js';
 lib.onload=lib.onerror=()=>init().catch(e=>{requested=false;$('coverage').textContent='Load failed';$('notice').textContent=e.message+' Check your connection and reload.'});
 document.head.appendChild(lib);
}
window.addEventListener('hashchange',switchView);
switchView();
