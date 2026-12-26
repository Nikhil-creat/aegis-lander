// Flight data center, daily challenge and neural throttle pilot.
(()=>{
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const mk=(tag,p,text='',id='')=>{const e=document.createElement(tag);e.textContent=text;if(id)e.id=id;p.append(e);return e};
mk('style',document.head,'#data table{width:100%;font-size:12px;border-collapse:collapse}#data td,#data th{padding:4px;border-bottom:1px solid var(--line);text-align:left}#kpi{display:grid;grid-template-columns:1fr 1fr;gap:8px}#kpi div{background:#0005;border-radius:10px;padding:8px}#kpi b{display:block;font-size:24px;color:var(--ok)}#trend{width:100%;background:#0005;border-radius:10px}');
const panel=mk('div',document.body,'','data');panel.className='panel';
panel.innerHTML='<div class="box"><h1>Flight data</h1><div id="kpi"></div><small>Touchdown sink speed, last 30 flights. Red line is the limit.</small><canvas id="trend" width="600" height="180" role="img" aria-label="Sink speed trend"></canvas><table id="rows2"></table><button id="analyse">AI analysis of my flying</button><div id="aout"></div><button id="arep" hidden>Report AI response</button><button id="csv">Export CSV</button><button id="json">Export JSON</button><button class="go" id="dback">Back</button></div>';
const box=$('menu').firstElementChild,opts=$('opts');
const dailyBtn=mk('button',box,'Daily challenge','daily');box.insertBefore(dailyBtn,opts);
const dataBtn=mk('button',box,'Flight data center','odata');box.insertBefore(dataBtn,opts);
const pilotBtn=mk('button',box,'Train neural pilot','neural');box.insertBefore(pilotBtn,opts);

// neural network: 4 inputs, two tanh layers, imitates the guidance law
const rnd=()=>Math.random()*2-1,layer=(i,o)=>({w:Array.from({length:o},()=>Array.from({length:i+1},()=>rnd()/Math.sqrt(i))),m:Array.from({length:o},()=>Array(i+1).fill(0))});
const run1=(net,x)=>{const acts=[x];net.forEach((l,k)=>{const a=acts[k];acts.push(l.w.map(w=>{let z=w[a.length];for(let i=0;i<a.length;i++)z+=w[i]*a[i];return k<net.length-1?Math.tanh(z):z}))});return acts};
const feat=(h,vy,g,tw)=>[Math.sqrt(h)/15-1,vy/30+1,g/5-1,tw/10-1,clamp((vy+1.5+Math.sqrt(.8*g*Math.max(0,h-6)))/5,-3,3)];
const teacher=(h,vy,g,tw)=>{const a=Math.min(clamp(.7*(tw-g),.5,4),g*.4),vt=-Math.min(60,1.5+Math.sqrt(2*a*Math.max(0,h-6)));return{vt,u:clamp((g+(h>6&&vt>-60?a:0)+1.5*(vt-vy))/tw,0,1)}};
const sample=()=>{const g=[9.81,3.71,1.62][Math.random()*3|0],tw=g>5?12+Math.random()*7:12+Math.random()*7,h=Math.random()**3*900,vy=teacher(h,0,g,tw).vt+rnd()*(Math.random()<.7?4:30);return{x:feat(h,vy,g,tw),y:teacher(h,vy,g,tw).u}};
function train(net,steps,rate){let loss=0;for(let n=0;n<steps;n++){const {x,y}=sample(),a=run1(net,x),out=a[net.length][0];loss+=(out-y)**2;
 let d=[clamp(out-y,-1,1)];for(let k=net.length-1;k>=0;k--){const l=net[k],inA=a[k],back=Array(inA.length).fill(0);l.w.forEach((w,j)=>{for(let i=0;i<=inA.length;i++){if(i<inA.length)back[i]+=d[j]*w[i];l.m[j][i]=.9*l.m[j][i]-rate*d[j]*(i<inA.length?inA[i]:1);w[i]+=l.m[j][i]}});d=back.map((v,i)=>k?v*(1-inA[i]**2):v)}}return loss/steps}
const use=net=>{window.brain=(h,vy,g,tw)=>run1(net,feat(h,vy,g,tw))[3][0]};
window.trainPilot=async(progress=()=>{})=>{const net=[layer(5,20),layer(20,20),layer(20,1)];let loss;for(let e=0;e<60;e++){loss=train(net,4000,e<30?.004:e<48?.0015:.0004);progress(e,loss);await new Promise(r=>setTimeout(r))}use(net);put('aegis-net2',net.map(l=>({w:l.w,m:l.w.map(w=>w.map(()=>0))})));return loss};
const saved=get('aegis-net2',null);if(saved){use(saved);pilotBtn.textContent='Neural pilot ready (retrain)'}
pilotBtn.onclick=async()=>{pilotBtn.disabled=true;const loss=await trainPilot(e=>pilotBtn.textContent=`Training ${Math.round((e+1)/.6)}%`);pilotBtn.disabled=false;pilotBtn.textContent=`Neural pilot ready, error ${Math.sqrt(loss).toFixed(3)} (retrain)`};

// daily challenge: same conditions for everyone on a given date
const today=()=>window.testDate||new Date().toISOString().slice(0,10);
function daily(){let h=[...today()].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);const r=()=>(h=(h*1664525+1013904223)>>>0)/4294967296;
 $('world').value=['9.81,1.225','3.71,0.02','1.62,0'][r()*3|0];$('mission').value=r()<.25?'2':'0';
 const x=40+r()*50,y=500+r()*250,fuel=8500+r()*1500,gust=r()*9;$('launch').click();s.p.set(x,y,-x/2);s.fuel=fuel;LEVELS[-2]=['Daily '+today(),0,0,0,0,0,gust];window.lvl=-2}
dailyBtn.onclick=daily;const again=$('again').onclick;$('again').onclick=()=>window.lvl===-2?daily():again();

let start_t=0;const _land=land;land=()=>{const rec={time:new Date().toISOString(),level:LEVELS[window.lvl]?.[0]||'Free flight',world:$('world').selectedOptions[0].text,sink:+(-s.v.y).toFixed(2),drift:+Math.hypot(s.v.x,s.v.z).toFixed(2),tilt:+tilt().toFixed(1),miss:+Math.hypot(s.p.x,s.p.z).toFixed(1),fuel:Math.round(s.fuel),seconds:+s.t.toFixed(1),pilot:auto?(window.brain?'neural':'autopilot'):window.assisted?'assisted':'manual'};
 _land();rec.result=$('rtitle').textContent;put('aegis-log',[...get('aegis-log',[]),rec].slice(-200))};

const good=r=>!['Crashed','Missed the pad'].includes(r.result);
const avg=(a,k)=>a.length?a.reduce((t,r)=>t+r[k],0)/a.length:0;
function draw(){const log=get('aegis-log',[]),won=log.filter(good);
 $('kpi').innerHTML=[['Flights',log.length],['Success',log.length?Math.round(won.length/log.length*100)+'%':'0%'],['Avg sink',avg(log,'sink').toFixed(1)+' m/s'],['Best miss',won.length?Math.min(...won.map(r=>r.miss))+' m':'none']].map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('');
 const c=$('trend').getContext('2d'),last=log.slice(-30),top=Math.max(8,...last.map(r=>r.sink));c.clearRect(0,0,600,180);
 last.forEach((r,i)=>{c.fillStyle=good(r)?'#4ade80':'#ff5d6c';const h=Math.max(3,r.sink/top*170);c.fillRect(i*20+3,180-h,14,h)});c.fillStyle='#ff5d6c';c.fillRect(0,180-4/top*170,600,2);
 const t=$('rows2');t.innerHTML='<tr><th>Level</th><th>Result</th><th>Sink</th><th>Miss</th><th>Pilot</th></tr>';
 log.slice(-8).reverse().forEach(r=>{const tr=mk('tr',t);[r.level,r.result,r.sink,r.miss,r.pilot].forEach(v=>mk('td',tr,v))})}
dataBtn.onclick=()=>{draw();show('data')};$('dback').onclick=()=>show('menu');
const save=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()};
$('csv').onclick=()=>{const log=get('aegis-log',[]);if(log.length)save('aegis-flights.csv',[Object.keys(log[0]),...log.map(Object.values)].map(r=>r.join(',')).join('\n'),'text/csv')};
$('json').onclick=()=>save('aegis-flights.json',JSON.stringify(get('aegis-log',[]),null,1),'application/json');
$('analyse').onclick=async()=>{const log=get('aegis-log',[]).slice(-20);if(!log.length){$('aout').textContent='Fly first.';return}$('aout').textContent='Analysing…';
 const summary=`My last ${log.length} landings: ${log.filter(good).length} succeeded, avg sink ${avg(log,'sink').toFixed(1)} (limit 4), drift ${avg(log,'drift').toFixed(1)} (limit 2), tilt ${avg(log,'tilt').toFixed(0)} (limit 8), miss ${avg(log,'miss').toFixed(0)} m (limit 25). Main weakness and one drill?`;
 try{const j=await post('/api/copilot',{provider:window.aiProvider||'all',question:summary,state:{}});$('aout').textContent=j.advice+' ['+j.source+']';$('arep').hidden=false}catch{$('aout').textContent='AI unavailable right now.'}};
$('arep').onclick=()=>post('/api/report',{text:$('aout').textContent}).then(()=>$('arep').textContent='Reported').catch(()=>{});
})();
(()=>{const lab=document.createElement('label');lab.textContent='Neural pilot flies Auto';const cb=document.createElement('input');cb.type='checkbox';cb.checked=true;lab.append(cb);
document.querySelector('#settings .box').insertBefore(lab,$('close'));let kept;
try{cb.checked=localStorage.getItem('aegis-usenet')!=='0'}catch{}
const apply=()=>{if(cb.checked){window.brain=window.brain||kept}else{kept=window.brain||kept;window.brain=null}};
cb.onchange=()=>{try{localStorage.setItem('aegis-usenet',cb.checked?'1':'0')}catch{}apply()};apply();
$('neural').addEventListener('click',()=>{cb.checked=true;try{localStorage.setItem('aegis-usenet','1')}catch{}})})();
