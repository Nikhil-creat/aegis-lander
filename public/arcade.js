// Campaign, countdown, stars and motion effects.
const LEVELS=[ // name, world, mission, x, altitude, fuel
 ['First Light','9.81,1.225','0',25,350,12000],['Side Gust','9.81,1.225','1',80,600,11000],['Red Dust','3.71,0.02','0',140,700,9000],
 ['Silent Moon','1.62,0','0',120,500,7000],['Limp Home','9.81,1.225','2',100,700,9000],['Last Drop','9.81,1.225','1',60,600,6000],
 ['Gale Force','9.81,1.225','0',70,600,11000,16],['Red Storm','3.71,0.02','1',140,800,9000,14],['Far Side','1.62,0','2',150,650,7000],
 ['Tight Tank','9.81,1.225','0',50,650,5500],['Limp Gale','9.81,1.225','2',60,650,9500,10],['Grand Finale','9.81,1.225','2',80,800,8000,12]];
(()=>{
const el=(tag,id,p=document.body)=>{const e=document.createElement(tag);e.id=id;p.append(e);return e};
let stars;try{stars=JSON.parse(localStorage.getItem('aegis-stars'))||[]}catch{stars=[]}
let level=-1,token=0;
el('style','arc',document.head).textContent=`
#count{position:fixed;inset:0;display:grid;place-items:center;font:800 84px system-ui;color:#fff;text-shadow:0 0 30px #38e1ff;pointer-events:none;text-align:center}#count:empty{display:none}
#count b{animation:pop .9s ease-out}@keyframes pop{from{transform:scale(2.2);opacity:0}30%{opacity:1}}
#flash{position:fixed;inset:0;pointer-events:none;opacity:0}#flash.go{animation:fl .7s}@keyframes fl{from{opacity:.85}}
#rush{position:fixed;inset:0;pointer-events:none;opacity:0;background:repeating-conic-gradient(#fff0 0 4deg,#ffffff55 4.4deg,#fff0 5deg);mask:radial-gradient(#0000 35%,#000);-webkit-mask:radial-gradient(#0000 35%,#000);animation:sp .25s linear infinite}@keyframes sp{to{transform:scale(1.25) rotate(3deg)}}
#levels{display:grid;grid-template-columns:1fr 1fr;gap:8px}#levels button{min-height:72px;text-align:left}#levels small{display:block;color:#ffcf4d;font-size:18px}#levels button:disabled{opacity:.4}
#stars{font-size:52px;color:#ffcf4d;text-align:center;letter-spacing:8px}
@media(prefers-reduced-motion:reduce){#rush{display:none}#count b,#flash.go{animation:none}}`;
const count=el('div','count'),flash=el('div','flash'),rush=el('div','rush');
const box=$('menu').firstElementChild,grid=el('div','levels',box);box.insertBefore(grid,$('launch'));$('launch').textContent='Free flight';
const starBox=el('div','stars',$('result').firstElementChild);$('rtitle').after(starBox);
const next=el('button','next',starBox.parentElement);next.className='go';next.textContent='Next level';starBox.after(next);

function draw_levels(){grid.innerHTML='';LEVELS.forEach(([name],i)=>{const b=el('button','lv'+i,grid),n=stars[i]||0;b.innerHTML=`${i+1}. ${name}<small>${'★'.repeat(n)+'☆'.repeat(3-n)}</small>`;b.disabled=i>0&&!stars[i-1];b.onclick=()=>play(i)})}
function countdown(){const mine=++token;paused=true;['3','2','1','GO'].forEach((t,i)=>setTimeout(()=>{if(mine!==token)return;if($('menu').classList.contains('on')){count.innerHTML='';token++;return}
 count.innerHTML=`<b>${t}</b>`;navigator.vibrate?.(30);if(t==='GO'){paused=false;setTimeout(()=>count.innerHTML='',500)}},i*700))}
function play(i){level=i;window.lvl=i;if(i>=0){const [,w,m]=LEVELS[i];$('world').value=w;$('mission').value=m}
 start();if(i>=0){const [,,,x,y,fuel]=LEVELS[i];s.p.set(x,y,-x/2);s.fuel=fuel}countdown()}
$('launch').onclick=()=>play(-1);$('again').onclick=()=>play(level);next.onclick=()=>play(level+1);

// expanding shockwave on touchdown
const ring=new THREE.Mesh(new THREE.RingGeometry(.85,1,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);let wave=0;
const lamps=[...Array(12)].map((_,i)=>{const a=i*Math.PI/6,m=new THREE.Mesh(new THREE.SphereGeometry(1,12,12),new THREE.MeshBasicMaterial({color:0x38e1ff}));m.position.set(Math.cos(a)*29,1,Math.sin(a)*29);scene.add(m);return m});
const planet=new THREE.Mesh(new THREE.SphereGeometry(260,48,48),new THREE.MeshStandardMaterial({color:0xff9a6b,emissive:0x552233,fog:false}));planet.position.set(-900,500,-2600);scene.add(planet);
for(let i=0;i<70;i++){const h=20+Math.random()*120,a=Math.random()*Math.PI*2,r=500+Math.random()*900,t=new THREE.Mesh(new THREE.BoxGeometry(18,h,18),new THREE.MeshStandardMaterial({color:0x1c2c55,emissive:i%3?0x0d3a55:0x55340d}));t.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);scene.add(t)}

const _land=land;land=()=>{const speed=-s.v.y;_land();const title=$('rtitle').textContent,ok=!['Crashed','Missed the pad'].includes(title),d=Math.hypot(s.p.x,s.p.z);
 flash.style.background=ok?'#8ff6ff':'#ff6a3d';flash.classList.remove('go');void flash.offsetWidth;flash.classList.add('go');
 ring.position.set(s.p.x,1,s.p.z);ring.material.color.set(ok?0x38e1ff:0xff6a3d);wave=.01;
 count.innerHTML=`<b style="font-size:44px">${ok?'TOUCHDOWN':title.toUpperCase()}</b>`;setTimeout(()=>count.innerHTML='',900);
 const n=!ok||auto?0:Math.min(window.assisted?2:3,d<=5&&speed<2?3:d<=12&&speed<3?2:1);starBox.textContent=level<0?'':'★'.repeat(n)+'☆'.repeat(3-n);
 if(level>=0&&n>(stars[level]||0)){stars[level]=n;try{localStorage.setItem('aegis-stars',JSON.stringify(stars))}catch{}}
 next.hidden=!(level>=0&&level<LEVELS.length-1&&stars[level]);draw_levels()};

let last=0;(function frame(t){requestAnimationFrame(frame);const d=Math.min((t-last)/1000||0,.1);last=t;
 if(wave){wave+=d;ring.visible=true;ring.scale.setScalar(5+wave*70);ring.material.opacity=Math.max(0,1-wave);if(wave>1){wave=0;ring.visible=false}}
 lamps.forEach((m,i)=>m.visible=Math.sin(t/160-i*.55)>-.3);
 rush.style.opacity=run&&!paused?clamp((-s.v.y-35)/50,0,.7):0})(0);
draw_levels();
})();
