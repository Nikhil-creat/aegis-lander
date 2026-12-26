const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const DEF={size:1,opacity:.85,sens:1,zoom:1,volume:.5,pos:{stick:[20,80],thr:[86,74],auto:[55,90],cut:[55,72],pause:[12,31]},keys:{thrustUp:'w',thrustDown:'s',left:'a',right:'d',forward:'ArrowUp',back:'ArrowDown',autopilot:'p',pause:'Escape'}};
const copy=o=>JSON.parse(JSON.stringify(o));let cfg=copy(DEF);
try{Object.assign(cfg,JSON.parse(localStorage.getItem('aegis-ui')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('aegis-ui',JSON.stringify(cfg))}catch{}};
const G={kp:.04,kd:.35,kv:1.5},inp={x:0,y:0,t:0},keys={};let s,auto=false,run=false,paused=false;
try{Object.assign(G,JSON.parse(localStorage.getItem('aegis-gains')||'{}'))}catch{}
function step(dt){
 const m=25000+s.fuel,up=V(0,1,0).applyQuaternion(s.q),Tm=600000*s.eng,lo=Math.min(.4,.7*m*s.g/Tm);let tq=V();
 if(auto){const n=()=>(Math.random()-.5)*s.noise,h=Math.max(0,s.p.y+n()*10);
  const a=clamp(.7*(Tm/m-s.g),.5,Math.min(4,s.g*.4)),vt=-Math.min(60,1.5+Math.sqrt(2*a*Math.max(0,h-4)));
  const ax=clamp((h>30?-G.kp*(s.p.x+n()):0)-G.kd*s.v.x,-.25*s.g,.25*s.g),az=clamp((h>30?-G.kp*(s.p.z+n()):0)-G.kd*s.v.z,-.25*s.g,.25*s.g);
  const des=V(ax,s.g,az).normalize();
  s.thr=clamp(m*(s.g+(h>4&&vt>-60?a:0)+G.kv*(vt-s.v.y-n()))/(Tm*Math.max(up.y,.5)),lo,1);if(window.brain)s.thr=clamp(window.brain(Math.max(0,s.p.y),s.v.y,s.g,Tm/m)/Math.max(up.y,.5),lo,1);
  tq=up.clone().cross(des).multiplyScalar(4).addScaledVector(s.w,-3);
 }else{
  s.thr=inp.t>.02?lo+(1-lo)*inp.t:0;
  const k=.45*cfg.sens,des=V(inp.x*k,1,inp.y*k).normalize();tq=up.clone().cross(des).multiplyScalar(4).addScaledVector(s.w,-3);
 }
 if(s.fuel<=0)s.thr=0;
 s.w.addScaledVector(tq,dt);const r=s.w.length();
 if(r>1e-6)s.q.premultiply(new THREE.Quaternion().setFromAxisAngle(s.w.clone().divideScalar(r),r*dt)).normalize();
 const rel=s.v.clone().sub(s.wind),acc=rel.multiplyScalar(-.5*s.rho*40*rel.length()/m).addScaledVector(up,s.thr*Tm/m);acc.y-=s.g;
 s.v.addScaledVector(acc,dt);s.p.addScaledVector(s.v,dt);s.fuel=Math.max(0,s.fuel-s.thr*Tm/(300*9.81)*dt);s.t+=dt;
 if(s.p.y<=0)land();
}

function LIM(){const i=window.lvl>=0?window.lvl:0;return{vs:+(4-i*.1).toFixed(1),hs:+(2-i*.05).toFixed(2),tilt:Math.round(8-i*.2),pad:25-i}}
const tilt=()=>V(0,1,0).applyQuaternion(s.q).angleTo(V(0,1,0))*180/Math.PI;
// scene
const ren=new THREE.WebGLRenderer({antialias:true}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,1,8000);
document.body.prepend(ren.domElement);scene.background=new THREE.Color(0x24407e);scene.fog=new THREE.Fog(0x24407e,900,3800);
scene.add(new THREE.HemisphereLight(0xe8f0ff,0x44598a,1.25));const sun=new THREE.DirectionalLight(0xffd9b0,.8);sun.position.set(1,1,1);scene.add(sun);
const add=(g,c,p=scene,o={})=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,metalness:.3,roughness:.5,...o}));p.add(m);return m};
const ground=add(new THREE.CircleGeometry(3000,64),0x2b4576);ground.rotation.x=-Math.PI/2;ground.position.y=-1;
scene.add(new THREE.GridHelper(3000,100,0x2f5585,0x223c60));
add(new THREE.CylinderGeometry(25,27,1,64),0x33465f).position.y=-.4;
[24,14,5].forEach((r,i)=>{const t=add(new THREE.TorusGeometry(r,.6,8,64),i?0xff8a3d:0x5fd4c4,scene,{emissive:i?0x883300:0x116655});t.rotation.x=Math.PI/2;t.position.y=.2});
add(new THREE.CylinderGeometry(3,3,1200,16,1,true),0x5fd4c4,scene,{transparent:true,opacity:.12,emissive:0x5fd4c4,depthWrite:false}).position.y=600;
const rocket=new THREE.Group();scene.add(rocket);
add(new THREE.CylinderGeometry(2,2,22,32),0xf2f6fc,rocket).position.y=15;add(new THREE.ConeGeometry(2,6,32),0xff8a3d,rocket).position.y=29;
add(new THREE.CylinderGeometry(2.05,2.05,3,32),0x14304f,rocket).position.y=22;add(new THREE.CylinderGeometry(1.2,1.7,3,24),0x444c5c,rocket).position.y=2.5;
for(let i=0;i<4;i++){const h=new THREE.Group();h.rotation.y=i*Math.PI/2+Math.PI/4;rocket.add(h);const l=add(new THREE.BoxGeometry(.6,9,.6),0x93a9c6,h);l.position.set(3.4,3.6,0);l.rotation.z=.5;add(new THREE.BoxGeometry(2.2,2,.3),0x444c5c,h).position.set(3,24,0)}
const flame=add(new THREE.ConeGeometry(1.5,14,24),0xffc266,rocket,{emissive:0xff6a00,transparent:true,opacity:.9});flame.rotation.x=Math.PI;
const cloud=(n,size,color,fill)=>{const a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(fill(),i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));const p=new THREE.Points(g,new THREE.PointsMaterial({color,size,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));p.frustumCulled=false;scene.add(p);return p};
const R=n=>(Math.random()-.5)*n;cloud(1200,5,0xcfe0ff,()=>[R(6000),200+Math.random()*2500,-800-Math.random()*2000]);
const parts=cloud(300,3.5,0xff8a3d,()=>[0,-999,0]),vel=Array.from({length:300},()=>V());let boom=0,pi=0;
function emit(p,v){const a=parts.geometry.attributes.position;pi=(pi+1)%300;a.setXYZ(pi,p.x,p.y,p.z);vel[pi].copy(v)}
// sound
let ac,vol;function sound(){if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R(2);const n=ac.createBufferSource(),f=ac.createBiquadFilter();n.buffer=b;n.loop=true;f.frequency.value=250;vol=ac.createGain();vol.gain.value=0;n.connect(f).connect(vol).connect(ac.destination);n.start()}ac.resume()}
// flow
const show=id=>document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('on',p.id===id));
const world=()=>$('world').selectedOptions[0].text+' / '+$('mission').selectedOptions[0].text;
const best=()=>{let b=0;try{b=+localStorage.getItem('aegis-best-'+world())||0}catch{}return b};
const showBest=()=>$('best').textContent=`Best for ${world()}: ${best()||'none yet'}`;
function reset(){const [g,rho]=$('world').value.split(',').map(Number),m=+$('mission').value;
 s={p:V(m?120:60,m?900:500,-60),v:V(0,-40,0),q:new THREE.Quaternion(),w:V(),fuel:12000,thr:0,t:0,g,rho,eng:m===2?.8:1,wind:m===1?V(14,0,-6):V(),noise:0};inp.x=inp.y=inp.t=0;knob();fill()}
function start(){reset();sound();setAuto(false);run=true;paused=false;boom=0;show('');$('resume').hidden=true}
function land(){run=false;s.p.y=0;const vs=-s.v.y,hs=Math.hypot(s.v.x,s.v.z),d=Math.hypot(s.p.x,s.p.z),L=LIM(),ok=vs<=L.vs&&hs<=L.hs&&tilt()<=L.tilt&&d<=L.pad;
 const score=ok?Math.max(1,Math.round(1000-vs*50-hs*50-d*8+s.fuel/40)):0;
 if(!ok&&(vs>L.vs||hs>L.hs||tilt()>L.tilt)){boom=1;for(let i=0;i<300;i++)emit(s.p,V(R(60),Math.random()*45,R(60)))}
 if(ok&&!auto&&score>best())try{localStorage.setItem('aegis-best-'+world(),score)}catch{}
 $('rtitle').textContent=ok?(score>900?'Perfect landing':'Landed'):vs<=L.vs&&hs<=L.hs&&tilt()<=L.tilt?'Missed the pad':'Crashed';
 $('rtext').textContent=`Score ${score}${auto?' (autopilot, not saved as best)':''}. Sink ${vs.toFixed(1)} m/s (max ${L.vs}), drift ${hs.toFixed(1)} m/s (max ${L.hs}), tilt ${tilt().toFixed(0)}° (max ${L.tilt}), ${d.toFixed(0)} m from centre (max ${L.pad}).`;
 $('dtext').textContent='';$('report').hidden=true;setTimeout(()=>show('result'),ok?900:1500)}
function setAuto(v){auto=v;$('auto').textContent='Auto '+(v?'on':'off')}
function pause(){if(!run)return;paused=true;$('resume').hidden=false;show('menu')}
$('launch').onclick=$('again').onclick=start;$('resume').onclick=()=>{paused=false;show('')};$('home').onclick=()=>{show('menu');showBest()};
$('pause').onclick=pause;$('auto').onclick=()=>setAuto(!auto);$('cut').onclick=()=>{inp.t=0;setAuto(false);fill()};$('world').onchange=$('mission').onchange=showBest;
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac?.suspend()}});
const post=(u,b)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(async r=>{const j=await r.json();if(!r.ok)throw 0;return j});
$('deb').onclick=()=>post('/api/copilot',{provider:window.aiProvider||'all',question:'Post-flight debrief, one cause and one fix. '+$('rtext').textContent,state:{fuel:s.fuel,engine:s.eng}}).then(j=>{$('dtext').textContent=j.advice;$('report').hidden=false}).catch(()=>$('dtext').textContent='Debrief unavailable right now.');
$('report').onclick=()=>post('/api/report',{text:$('dtext').textContent}).then(()=>$('report').textContent='Reported').catch(()=>{});
// controls
function knob(){$('knob').style.transform=`translate(${inp.x*48}px,${inp.y*48}px)`}
function fill(){$('fill').style.height=inp.t*100+'%'}
function place(){document.documentElement.style.setProperty('--k',cfg.size);document.documentElement.style.setProperty('--o',cfg.opacity);
 for(const [id,[x,y]] of Object.entries(cfg.pos)){const el=$(id);if(el){el.style.left=x+'%';el.style.top=y+'%'}}}
let editing=false;
function drag(el,fn,end){el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);if(!editing)fn?.(e)});
 el.addEventListener('pointermove',e=>{if(!el.hasPointerCapture(e.pointerId))return;if(editing){cfg.pos[el.id]=[clamp(e.clientX/innerWidth*100,8,92),clamp(e.clientY/innerHeight*100,6,94)];place()}else fn?.(e)});
 ['pointerup','pointercancel'].forEach(n=>el.addEventListener(n,()=>{if(!editing)end?.()}))}
drag($('stick'),e=>{const r=$('stick').getBoundingClientRect();let x=(e.clientX-r.x-r.width/2)/(r.width/2),y=(e.clientY-r.y-r.height/2)/(r.height/2),l=Math.max(1,Math.hypot(x,y));inp.x=x/l;inp.y=y/l;setAuto(false);knob()},()=>{inp.x=inp.y=0;knob()});
drag($('thr'),e=>{const r=$('thr').getBoundingClientRect();inp.t=clamp((r.bottom-e.clientY)/r.height,0,1);setAuto(false);fill()});
['auto','cut','pause'].forEach(i=>drag($(i)));
document.addEventListener('click',e=>{if(editing&&e.target.closest('.ctl')){e.stopPropagation();e.preventDefault()}},true);
$('layout').onclick=()=>{editing=true;document.body.classList.add('edit');show('')};
$('done').onclick=()=>{editing=false;document.body.classList.remove('edit');save();show('settings')};
let waiting=null;
function rows(){$('rows').innerHTML=[['size','Control size',.6,1.4],['opacity','Control opacity',.3,1],['sens','Tilt sensitivity',.5,1.8],['zoom','Camera distance',.6,2],['volume','Volume',0,1]].map(([k,n,a,b])=>`<label>${n}<input type="range" data-s="${k}" min="${a}" max="${b}" step="0.05" value="${cfg[k]}"></label>`).join('')+'<p>Keyboard: tap an action, then press a key.</p>'+Object.entries(cfg.keys).map(([a,k])=>`<label>${a}<button data-b="${a}">${k===' '?'Space':k}</button></label>`).join('');
 document.querySelectorAll('[data-s]').forEach(i=>i.oninput=()=>{cfg[i.dataset.s]=+i.value;place();save()});document.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{waiting=b.dataset.b;b.textContent='Press a key'})}
$('opts').onclick=()=>{rows();show('settings')};$('close').onclick=()=>show('menu');
$('swap').onclick=()=>{for(const p of Object.values(cfg.pos))p[0]=100-p[0];place();save()};
$('reset').onclick=()=>{cfg=copy(DEF);place();save();rows()};
onkeydown=e=>{if(e.target.tagName==='INPUT')return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(waiting){cfg.keys[waiting]=k;waiting=null;save();rows();return}keys[k]=1;
 if(k===cfg.keys.autopilot)setAuto(!auto);if(k===cfg.keys.pause)pause()};
onkeyup=e=>keys[e.key.length===1?e.key.toLowerCase():e.key]=0;
function keyboard(dt){const K=cfg.keys,d=(a,b)=>(keys[K[a]]?1:0)-(keys[K[b]]?1:0),t=d('thrustUp','thrustDown');
 if(t){inp.t=clamp(inp.t+t*dt*.8,0,1);setAuto(false);fill()}
 const x=d('right','left'),y=d('back','forward');if(x||y){inp.x=x;inp.y=y;setAuto(false);knob();keys.used=1}else if(keys.used){inp.x=inp.y=0;knob();keys.used=0}}
// frame
const radar=$('radar').getContext('2d');
function hud(){const vs=-s.v.y,h=Math.hypot(s.v.x,s.v.z),c=ok=>ok?'#5fd4c4':'#ff8a3d';
 $('top').innerHTML=[['ALT m',s.p.y.toFixed(0),true],['SINK m/s',vs.toFixed(1),s.p.y>60||vs<=LIM().vs],['DRIFT m/s',h.toFixed(1),s.p.y>60||h<=LIM().hs],['FUEL %',(s.fuel/120).toFixed(0),s.fuel>2000]].map(([n,v,ok])=>`<div class="tile"><small>${n}</small><b style="color:${c(ok)}">${v}</b></div>`).join('');
 radar.clearRect(0,0,110,110);radar.strokeStyle='#5fd4c4';radar.beginPath();radar.arc(55,55,10,0,7);radar.stroke();
 radar.fillStyle='#ff8a3d';radar.beginPath();radar.arc(55+clamp(s.p.x/3,-50,50),55+clamp(s.p.z/3,-50,50),5,0,7);radar.fill()}
let last=0,bank=0;reset();place();showBest();
function loop(t){requestAnimationFrame(loop);const d=Math.min((t-last)/1000,.1);last=t;
 if(run&&!paused){keyboard(d);bank+=d;while(bank>=1/120&&run){step(1/120);bank-=1/120}}
 const burn=run&&!paused&&s.thr>0;rocket.position.copy(s.p);rocket.quaternion.copy(s.q);rocket.visible=!boom;
 flame.visible=burn;flame.scale.y=.4+s.thr+Math.random()*.15;flame.position.y=1-7*flame.scale.y;
 if(vol)vol.gain.value=burn?s.thr*cfg.volume:0;
 if(burn)for(let i=0;i<4;i++)emit(s.p,V(R(8),s.p.y<15?Math.random()*5:s.v.y-60,R(8)));
 const a=parts.geometry.attributes.position;for(let i=0;i<300;i++){a.setXYZ(i,a.getX(i)+vel[i].x*d,Math.max(a.getY(i)<-900?-999:.5,a.getY(i)+vel[i].y*d),a.getZ(i)+vel[i].z*d);vel[i].multiplyScalar(.97)}a.needsUpdate=true;
 const tall=cam.aspect<1?1.35:1,z=cfg.zoom*tall;cam.position.set(s.p.x,s.p.y+40+30*z,s.p.z+130*z);cam.lookAt(s.p.x,s.p.y-8,s.p.z);
 hud();ren.render(scene,cam)}
function size(){ren.setPixelRatio(Math.min(devicePixelRatio,window.maxRatio||1.5));ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();requestAnimationFrame(loop);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
