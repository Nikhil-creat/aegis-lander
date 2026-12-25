// Headless Monte Carlo benchmark and autopilot gain tuning (cross-entropy method).
(()=>{
const sec=document.createElement('section');sec.id='bench';
sec.innerHTML='<h2>Autopilot lab</h2><p>Test the autopilot on repeatable random starts, or let it search for better control gains.</p><div class="row"><button id="bRun">Run 100 flights</button><button id="bTune">Tune autopilot</button><button id="bReset">Restore default gains</button></div><pre id="bOut">No results yet.</pre>';
$('about').before(sec);
const link=document.createElement('a');link.href='#bench';link.textContent='Autopilot lab';document.querySelector('nav').append(link);
const DEF={...G};try{Object.assign(G,JSON.parse(localStorage.getItem('aegis-gains')||'{}'))}catch{}
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};
function fly(seed){const r=rng(seed),u=n=>(r()*2-1)*n,keep=[s,auto,land];let done=false;
 reset0();s.p.set(u(150),1000,u(150));s.v.set(u(8),-60+u(10),u(8));s.wind.set(u(10),0,u(10));s.fuel=12000+u(1000);auto=true;land=()=>{done=true};
 for(let i=0;i<24000&&!done;i++)rawStep(1/120);
 const vs=-s.v.y,hs=Math.hypot(s.v.x,s.v.z),d=Math.hypot(s.p.x,s.p.z),ok=done&&vs<=4&&hs<=2&&tilt()<=8&&d<=25;
 const out={ok,d,vs,fuel:s.fuel,cost:(ok?0:100)+Math.min(d,200)+Math.abs(vs)*5+hs*5-s.fuel/500};[s,auto,land]=keep;return out}
function reset0(){const [g,rho]=$('body').value.split(',').map(Number);s={p:V(),v:V(),q:new THREE.Quaternion(),w:V(),fuel:0,thr:0,t:0,g,rho,eng:1,wind:V(),noise:0}}
const wait=()=>new Promise(r=>setTimeout(r));
async function batch(n,base){const a=[];for(let i=0;i<n;i++){a.push(fly(base+i));if(i%5===4)await wait()}return a}
const mean=(a,f)=>a.reduce((x,y)=>x+f(y),0)/a.length;
function card(a){const d=a.map(x=>x.d).sort((x,y)=>x-y),q=p=>d[Math.floor(p*(d.length-1))].toFixed(1);
 return `Success: ${(mean(a,x=>+x.ok)*100).toFixed(0)}%\nMiss distance: half within ${q(.5)} m, 95% within ${q(.95)} m\nAverage sink at touchdown: ${mean(a,x=>x.vs).toFixed(1)} m/s\nAverage fuel left: ${mean(a,x=>x.fuel).toFixed(0)} kg`}
const busy=v=>['bRun','bTune','bReset','start','body'].forEach(i=>$(i).disabled=v);
async function job(fn){if(run){$('bOut').textContent='Wait for the current flight to finish.';return}busy(true);try{await fn()}finally{busy(false)}}
$('bRun').onclick=()=>job(async()=>{$('bOut').textContent='Flying…';$('bOut').textContent=card(await batch(100,1000))});
$('bReset').onclick=()=>{Object.assign(G,DEF);try{localStorage.removeItem('aegis-gains')}catch{}$('bOut').textContent='Default gains restored.'};
$('bTune').onclick=()=>job(async()=>{const start={...G},keys=Object.keys(G);let mu={...G},sd={kp:.02,kd:.12,kv:.5};
 for(let it=0;it<5;it++){const pop=[];for(let c=0;c<14;c++){const g={};keys.forEach(k=>g[k]=Math.max(.005,mu[k]+sd[k]*Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.283*Math.random())));
   Object.assign(G,g);const cost=mean(await batch(8,it*50),x=>x.cost);Object.assign(G,start);pop.push({g,cost})}
  const top=pop.sort((a,b)=>a.cost-b.cost).slice(0,4);keys.forEach(k=>{mu[k]=mean(top,x=>x.g[k]);sd[k]=Math.sqrt(mean(top,x=>(x.g[k]-mu[k])**2))+sd[k]*.1});
  $('bOut').textContent=`Tuning: round ${it+1} of 5`}
 const before=mean(await batch(60,9000),x=>x.cost);Object.assign(G,mu);const test=await batch(60,9000),better=mean(test,x=>x.cost)<before;
 if(better){try{localStorage.setItem('aegis-gains',JSON.stringify(G))}catch{}}else Object.assign(G,start);
 $('bOut').textContent=(better?'Better gains saved.\n':'No improvement, kept previous gains.\n')+card(better?test:await batch(60,9000))});
})();
