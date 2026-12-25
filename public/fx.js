// Motion graphics, sound, game mode, credentials and glossary.
(()=>{
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const css=document.createElement('style');css.textContent=`
body{background:radial-gradient(ellipse at top,#1b355c,#0d1b2e 60%)}
header{position:sticky;top:0;z-index:5;background:#0d1b2ee8;border-bottom:1px solid #35547d}
h1{font-size:clamp(2rem,8vw,4rem);line-height:1.1}
.in{animation:up .6s ease both}@keyframes up{from{opacity:0;transform:translateY(24px)}}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.cards div{background:var(--panel);padding:12px;border-top:3px solid var(--go)}
body.play #fly{position:fixed;inset:0;z-index:20;background:var(--bg);overflow:auto}body.play #view{height:52vh;min-height:0}body.play #fly button,body.play #fly select{padding:8px 10px}
#exit{display:none}body.play #exit{display:inline-block}
@media(prefers-reduced-motion:reduce){.in{animation:none}}`;document.head.append(css);

const points=(n,size,color,fill)=>{const g=new THREE.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(fill(i),i*3);g.setAttribute('position',new THREE.BufferAttribute(a,3));
 const p=new THREE.Points(g,new THREE.PointsMaterial({color,size,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));p.frustumCulled=false;scene.add(p);return p};
const rnd=n=>(Math.random()-.5)*n;
points(900,4,0xcfe0ff,()=>[rnd(4000),150+Math.random()*2000,-600-Math.random()*1200]);
const fire=points(220,3,0xff8a3d,()=>[0,-999,0]),dust=points(260,4,0x93a9c6,()=>[0,-999,0]);
function move(cloud,spawn,on){const a=cloud.geometry.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);
 if(on&&Math.random()<.09)[x,y,z]=spawn();else{const d=spawn.drift(x,y,z);x=d[0];y=d[1];z=d[2]}a.setXYZ(i,x,y,z)}a.needsUpdate=true}
const jet=()=>[s.p.x+rnd(2),s.p.y,s.p.z+rnd(2)];jet.drift=(x,y,z)=>y<s.p.y-40?[x,-999,z]:[x+rnd(.8),y-1.6,z+rnd(.8)];
const puff=()=>[s.p.x+rnd(8),1,s.p.z+rnd(8)];puff.drift=(x,y,z)=>y<0||y>14?[x,-999,z]:[x+(x-s.p.x)*.04,y+.15,z+(z-s.p.z)*.04];

let ac,gain;function sound(){if(ac)return ac.resume();ac=new (window.AudioContext||window.webkitAudioContext)();
 const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const n=ac.createBufferSource(),f=ac.createBiquadFilter();n.buffer=b;n.loop=true;f.type='lowpass';f.frequency.value=220;gain=ac.createGain();gain.gain.value=0;n.connect(f).connect(gain).connect(ac.destination);n.start()}
$('start').addEventListener('click',sound);document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});

const _draw=draw;draw=()=>{const burn=run&&s.thr>0;if(!calm){move(fire,jet,burn);move(dust,puff,burn&&s.p.y<60)}
 if(gain)gain.gain.value=burn?s.thr*.35:0;
 ren.domElement.style.transform=!calm&&burn&&s.p.y<80?`translate(${rnd(4)}px,${rnd(4)}px)`:'';_draw()};

const row=$('start').parentElement,btn=(id,t,fn)=>{const b=document.createElement('button');b.id=id;b.textContent=t;b.onclick=fn;row.append(b)};
btn('game','Full screen',()=>{document.body.classList.add('play');document.documentElement.requestFullscreen?.().catch(()=>{});size()});
btn('exit','Exit',()=>{document.body.classList.remove('play');if(document.fullscreenElement)document.exitFullscreen();size()});

const add=(id,html,nav)=>{const e=document.createElement('section');e.id=id;e.innerHTML=html;$('about').before(e);const a=document.createElement('a');a.href='#'+id;a.textContent=nav;document.querySelector('nav').append(a)};
add('dev',`<h2>Built by Nikhil Chary Sriramoju</h2><div class="cards">
<div><b>Education</b><br>B.Tech, Computer Science and Engineering, Vaagdevi College of Engineering, 2023–2027 (expected)</div>
<div><b>Internships, 2026</b><br>Machine Learning Engineer Intern, Yuva Intern (NSDC)<br>Data Analytics Intern, Thiranex</div>
<div><b>Certifications</b><br>NASSCOM / Skill India Digital Hub: AI-Data Engineering and Cloud Infrastructure Analyst<br>IBM SkillsBuild: AI Fundamentals<br>Reliance Foundation: AI/ML Engineer Foundation</div></div>`,'Developer');
add('terms','<h2>Key terms</h2><div class="cards">'+[['6-DoF','Six degrees of freedom: movement on three axes and rotation about three.'],['Quaternion','A four-number way to store orientation without gimbal lock.'],['PD control','Corrects using the error and how fast it changes.'],['Suicide burn','A late, hard braking burn that reaches zero speed near the ground.'],['Monte Carlo','Testing with many random starting conditions.'],['Cross-entropy method','Keeps the best random candidates and samples again around them.'],['CEP','Radius that contains a given share of landings.'],['Safety gate','Rules that approve or veto AI commands.']].map(([a,b])=>`<div><b>${a}</b><br>${b}</div>`).join('')+'</div>','Terms');

const rep=document.createElement('button');rep.textContent='Report AI response';$('out').after(rep);
rep.onclick=()=>fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:$('out').textContent})}).then(r=>rep.textContent=r.ok?'Reported. Thank you.':'Report failed, try again').catch(()=>rep.textContent='Report failed, try again');
const pl=document.createElement('a');pl.href='privacy.html';pl.textContent='Privacy';document.querySelector('footer').append(pl);
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}));document.querySelectorAll('section').forEach(e=>io.observe(e));
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
})();
