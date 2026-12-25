// Add-on features. Hooks into the simulator's globals.
(()=>{
const el=(t,h,p)=>{const e=document.createElement(t);e.innerHTML=h;p&&p.append(e);return e};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

const sec=el('section',`<h2>Mission lab</h2><p id="burn">Burn timer appears in flight.</p>
<div class="row"><button id="vox">Voice callouts: off</button><button id="listen">Voice command</button><button id="csv">Export telemetry</button><button id="deb">AI debrief</button></div>
<canvas id="chart" width="600" height="180" style="width:100%;background:var(--panel)" aria-label="Altitude and sink rate chart"></canvas>
<p>Orange: altitude. Teal: sink rate.</p><pre id="debout">Finish a flight, then ask for a debrief.</pre>
<h2>Leaderboard (this device)</h2><pre id="board"></pre>
<h2>Tech and skills</h2><p>Three.js 3D rendering, quaternion flight dynamics, PD guidance, serverless APIs, multi-provider LLM integration, safety gating, Web Speech.</p>`);
sec.id='lab';$('about').before(sec);
el('a','Mission lab',document.querySelector('nav')).href='#lab';
const status=el('small','Checking AI…',document.querySelector('header'));
fetch('/api/health').then(r=>r.json()).then(j=>{const on=Object.keys(j.providers).filter(k=>j.providers[k]);status.textContent=on.length?'AI online: '+on.join(', '):'AI offline: add a key'}).catch(()=>status.textContent='Backend not reachable');

let voice=false;const say=t=>{if(voice&&window.speechSynthesis)speechSynthesis.speak(new SpeechSynthesisUtterance(t))};
$('vox').onclick=()=>{voice=!voice;$('vox').textContent='Voice callouts: '+(voice?'on':'off');say('Callouts on')};
$('listen').onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){$('msg').textContent='Voice commands are not supported in this browser.';return}
 const r=new R();r.lang='en-IN';r.onresult=e=>{const t=e.results[0][0].transcript.toLowerCase();
 if(t.includes('launch'))$('start').click();else if(t.includes('auto'))$('auto').click();$('msg').textContent='Heard: '+t};r.start()};

const ghost=mesh(new THREE.CylinderGeometry(2,2,26,16),0x5fd4c4,0);ghost.material.transparent=true;ghost.material.opacity=.3;ghost.visible=false;
const mark=mesh(new THREE.TorusGeometry(5,.5,8,32),0xffd23d,.3);mark.rotation.x=Math.PI/2;mark.visible=false;
let log=[],next=0,best=null,called=new Set(),last='';
const world=()=>$('body').selectedOptions[0].text;
function chart(){const c=$('chart'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
 [[1,'#ff8a3d'],[2,'#5fd4c4']].forEach(([i,col])=>{const max=Math.max(1,...log.map(r=>Math.abs(r[i])));g.strokeStyle=col;g.lineWidth=2;g.beginPath();
 log.forEach((r,n)=>g.lineTo(n/Math.max(1,log.length-1)*c.width,c.height-4-Math.max(0,r[i])/max*(c.height-8)));g.stroke()})}
function board(){const l=store.get('aegis-board',[]);$('board').textContent=l.length?l.map((e,i)=>`${i+1}. ${e.score} points, ${e.world}, ${e.mode}`).join('\n'):'No landings yet.'}

const _reset=reset;reset=()=>{_reset();log=[];next=0;called=new Set();last='';best=store.get('aegis-ghost-'+world(),null);ghost.visible=false;mark.visible=false};
const _step=step;window.rawStep=_step;step=dt=>{_step(dt);if(s.t<next)return;next+=.1;
 log.push([+s.t.toFixed(1),s.p.y,-s.v.y,s.p.x,s.p.z,s.thr,s.fuel]);
 if(best){const p=best.path[Math.min(log.length-1,best.path.length-1)];ghost.position.set(p[0],p[1]+13,p[2]);ghost.visible=true}
 const vs=-s.v.y,y=Math.max(0,s.p.y),a=600000*s.eng/(25000+s.fuel)-s.g;
 if(run&&vs>0){const t=(-vs+Math.sqrt(vs*vs+2*s.g*y))/s.g;mark.position.set(s.p.x+s.v.x*t,.3,s.p.z+s.v.z*t);mark.visible=true;
  const left=a>0?(y-vs*vs/(2*a))/vs:0;$('burn').textContent=left>0?`Full-throttle burn needed in ${left.toFixed(1)} s`:'Burn now'}
 for(const h of [500,200,100,50,10])if(y<h&&!called.has(h)){called.add(h);say(h+' metres')}
 if(log.length%5===0)chart()};
const _land=land;land=()=>{_land();chart();mark.visible=false;
 const vs=-s.v.y,hs=Math.hypot(s.v.x,s.v.z),d=Math.hypot(s.p.x,s.p.z),ok=vs<=4&&hs<=2&&tilt()<=8&&d<=25,mode=auto?'autopilot':'manual';
 last=$('msg').textContent;say(ok?'Touchdown confirmed':'Vehicle lost');if(!ok)return;
 const score=Math.round(1000-vs*50-hs*50-d*8+s.fuel/40);
 const l=[...store.get('aegis-board',[]),{score,world:world(),mode}].sort((a,b)=>b.score-a.score).slice(0,5);store.set('aegis-board',l);board();
 if(!best||score>best.score)store.set('aegis-ghost-'+world(),{score,path:log.map(r=>[Math.round(r[3]),Math.round(r[1]),Math.round(r[4])])})};

$('csv').onclick=()=>{const a=el('a','');a.href=URL.createObjectURL(new Blob(['time_s,alt_m,sink_mps,x_m,z_m,throttle,fuel_kg\n'+log.map(r=>r.join(',')).join('\n')],{type:'text/csv'}));a.download='aegis-flight.csv';a.click()};
$('deb').onclick=async()=>{if(!last){$('debout').textContent='Finish a flight first.';return}$('debout').textContent='Analysing…';
 try{const r=await fetch('/api/copilot',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider:$('prov').value,question:'Post-flight debrief: give the main cause and one fix. '+last,state:{fuel:s.fuel,engine:s.eng,noise:s.noise}})});
 const j=await r.json();$('debout').textContent=r.ok?j.advice:j.error}catch{$('debout').textContent='Debrief unavailable. Check your connection.'}};
reset();board();
})();
