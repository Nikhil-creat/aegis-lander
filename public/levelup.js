// Level flow, briefings, world scenery, wind indicator and card design.
(()=>{
const mk=(tag,id,p,html='')=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html;p.append(e);return e};
const stars=()=>{try{return JSON.parse(localStorage.getItem('aegis-stars'))||[]}catch{return[]}};
const nextLevel=()=>{const st=stars(),i=LEVELS.findIndex((_,k)=>!st[k]);return i<0?LEVELS.length-1:i};
const WORLD={'9.81':['Earth',0x2b5aa8,0x2f5d50,'#38e1ff'],'3.71':['Mars',0x8a3f2a,0x9a4a2c,'#ff8a5c'],'1.62':['Moon',0x0b0d1c,0x6b7080,'#c9d2ff']};
const info=i=>WORLD[LEVELS[i][1].split(',')[0]];

mk('style','lux',document.head,`
.box{backdrop-filter:blur(12px);box-shadow:0 20px 60px #0009,inset 0 1px 0 #ffffff1f}
#hero{min-height:68px!important;font-size:19px!important;font-weight:800;border:0;color:#140d02;background:linear-gradient(100deg,#ffb020,#ff6fae,#38e1ff,#ffb020)!important;background-size:300% 100%!important;animation:flow 5s linear infinite}@keyframes flow{to{background-position:300% 0}}
#launch{background:var(--panel)!important;color:var(--ink)!important;border-color:var(--line)!important}
#levels button{position:relative;border-left:4px solid var(--w)!important;background:linear-gradient(135deg,color-mix(in srgb,var(--w) 22%,transparent),var(--panel))!important}
#levels button:disabled::after{content:'🔒';position:absolute;right:8px;top:8px}
#brief .chips{display:grid;grid-template-columns:1fr 1fr;gap:8px}#brief .chips div{background:#0006;border-radius:12px;padding:10px}#brief .chips b{display:block;font-size:22px;color:var(--ok)}
#wind{position:fixed;left:50%;top:88px;transform:translateX(-50%);z-index:2;pointer-events:none;background:#0a0f1fe0;border-radius:20px;padding:2px 12px}#wind i{display:inline-block;font-style:normal}
@media(prefers-reduced-motion:reduce){#hero{animation:none}}`);

const box=$('menu').firstElementChild,hero=mk('button','hero',box);box.insertBefore(hero,$('levels'));
$('launch').textContent='Free flight (practice, no unlock)';
const brief=mk('div','brief',document.body,'<div class="box"><h1 id="btitle"></h1><div id="bsub"></div><div class="chips" id="chips"></div><button class="go" id="bgo">Launch</button><button id="bback">Back</button></div>');brief.className='panel';
function briefing(i){window.lvl=i;const L=LIM(),lv=LEVELS[i],hz=[lv[2]==='1'&&'crosswind',lv[2]==='2'&&'weak engine',lv[6]&&'shifting gusts',lv[5]<7000&&'low fuel'].filter(Boolean);
 $('btitle').textContent=`Level ${i+1}: ${lv[0]}`;$('bsub').textContent=`${info(i)[0]} · ${hz.join(', ')||'calm conditions'}`;
 $('chips').innerHTML=[['Max sink',L.vs+' m/s'],['Max drift',L.hs+' m/s'],['Pad radius',L.pad+' m'],['Max tilt',L.tilt+'°']].map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('');
 $('bgo').onclick=()=>$('lv'+i).onclick();show('brief')}
$('bback').onclick=()=>show('menu');hero.onclick=()=>briefing(nextLevel());
$('levels').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled){e.stopPropagation();briefing(+b.id.slice(2))}},true);

function paint(){const i=nextLevel();hero.textContent=`▶ Play level ${i+1}: ${LEVELS[i][0]}`;LEVELS.forEach((_,k)=>$('lv'+k)?.style.setProperty('--w',info(k)[3]))}
paint();setInterval(()=>{if($('menu').classList.contains('on'))paint()},500);

// scenery follows the world; the green ring is the real landing limit
const padRing=new THREE.Mesh(new THREE.RingGeometry(.95,1,96),new THREE.MeshBasicMaterial({color:0x4ade80,side:THREE.DoubleSide}));padRing.rotation.x=-Math.PI/2;padRing.position.y=.5;scene.add(padRing);
const N=250,pos=new Float32Array(N*3).map(()=>(Math.random()-.5)*300),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
const dust=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffe0c0,size:1.2,transparent:true,opacity:.6}));dust.frustumCulled=false;scene.add(dust);
let seen='';const wind=mk('div','wind',document.body);
setInterval(()=>{const key=$('world').value;if(key!==seen){seen=key;const w=WORLD[key.split(',')[0]];scene.background=new THREE.Color(w[1]);scene.fog.color.set(w[1]);ground.material.color.set(w[2])}
 padRing.scale.setScalar(LIM().pad);const v=Math.hypot(s.wind.x,s.wind.z);wind.hidden=!(run&&!paused&&v>1);
 if(!wind.hidden)wind.innerHTML=`Wind <i style="transform:rotate(${Math.atan2(s.wind.z,s.wind.x)*57.3}deg)">➜</i> ${v.toFixed(0)} m/s`},120);
(function frame(){requestAnimationFrame(frame);dust.visible=run&&!paused&&Math.hypot(s.wind.x,s.wind.z)>1;if(!dust.visible)return;
 for(let k=0;k<N;k++){pos[k*3]+=s.wind.x*.08;pos[k*3+2]+=s.wind.z*.08;if(Math.abs(pos[k*3])>150)pos[k*3]*=-.98;if(Math.abs(pos[k*3+2])>150)pos[k*3+2]*=-.98}
 dust.position.set(s.p.x,s.p.y,s.p.z);geo.attributes.position.needsUpdate=true})();

const _land=land;land=()=>{_land();if(window.lvl<0){$('rtext').textContent+=window.lvl===-2?'':' This was free flight, so no level unlocks.'}else if(auto)$('rtext').textContent+=' Autopilot landings do not unlock levels.';paint()};
})();
