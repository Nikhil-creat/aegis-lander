// Landing assist, speed gauge, gusts, ranks and motion effects.
(()=>{
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const mk=(tag,id,p=document.body)=>{const e=document.createElement(tag);e.id=id;p.append(e);return e};
let assist=get('aegis-assist')!=='0';
const safe=()=>{const a=clamp(.6*(600000*s.eng/(25000+s.fuel)-s.g),.4,s.g*.4);return{a,v:Math.min(60,2.5+Math.sqrt(2*a*Math.max(0,s.p.y-6)))}};
const _step=step;step=dt=>{
 const L=LEVELS[window.lvl];if(L&&L[6])s.wind.set(L[6]*Math.sin(s.t*.9),0,L[6]*.5*Math.cos(s.t*.6));
 const mine=inp.t;
 if(assist&&!auto){window.assisted=true;const {a,v}=safe(),vs=-s.v.y;if(vs>v-1){const m=25000+s.fuel,T=600000*s.eng,lo=Math.min(.4,.7*m*s.g/T);
  inp.t=Math.max(inp.t,clamp((m*(s.g+(s.p.y>6?a:0)+2*(vs-v))/T-lo)/(1-lo),.03,1))}}
 _step(dt);inp.t=mine};

const set=document.querySelector('#settings .box'),lab=mk('label','alab',set);lab.textContent='Landing assist (max 2 stars)';
const cb=mk('input','acb',lab);cb.type='checkbox';cb.checked=assist;cb.onchange=()=>{assist=cb.checked;put('aegis-assist',assist?'1':'0')};set.insertBefore(lab,$('close'));

mk('style','ups',document.head).textContent=`
#gauge{position:fixed;top:70px;left:12px;right:136px;max-width:420px;height:8px;border-radius:4px;background:#0008;pointer-events:none}#gauge i{display:block;height:100%;border-radius:4px;transition:width .15s}
#menu::before{content:'';position:fixed;inset:-200px;pointer-events:none;background-image:radial-gradient(#fff 1px,#0000 2px),radial-gradient(#38e1ff 1px,#0000 2px);background-size:90px 90px,140px 140px;opacity:.25;animation:drift 18s linear infinite}@keyframes drift{to{transform:translate(90px,180px)}}
#menu .box{position:relative}#levels button{animation:rise .4s both}
#levels button:not(:disabled):active,.box button:active{transform:scale(.96)}
#rank{height:10px;background:#0006;border-radius:5px;overflow:hidden}#rank i{display:block;height:100%;background:var(--go);transition:width .6s}
#stars span{display:inline-block;animation:star .6s both}@keyframes star{from{transform:scale(3) rotate(-90deg);opacity:0}}
.bit{position:fixed;top:-12px;width:8px;height:14px;z-index:20;pointer-events:none;animation:fall 2s ease-in forwards}@keyframes fall{to{transform:translateY(105vh) rotate(720deg)}}
.quake{animation:quake .5s}@keyframes quake{20%{transform:translate(-10px,6px)}40%{transform:translate(9px,-7px)}60%{transform:translate(-6px,-4px)}80%{transform:translate(4px,3px)}}
@media(prefers-reduced-motion:reduce){#menu::before,#levels button,#stars span,.quake{animation:none}.bit{display:none}}`;
const gauge=mk('div','gauge');const bar=mk('i','gbar',gauge);$('tip')&&($('tip').style.top='88px');
setInterval(()=>{gauge.hidden=!(run&&!paused);if(gauge.hidden)return;const r=Math.max(0,-s.v.y)/safe().v;bar.style.width=Math.min(100,r*75)+'%';bar.style.background=r>1.1?'#ff5d6c':'#4ade80'},100);

const rankText=mk('div','ranktext'),rank=mk('div','rank'),rankFill=mk('i','rfill',rank);$('levels').before(rankText,rank);
function ranks(){let st=[];try{st=JSON.parse(get('aegis-stars'))||[]}catch{}const n=st.reduce((a,b)=>a+(b||0),0),all=LEVELS.length*3;
 rankText.textContent=`Rank: ${['Cadet','Pilot','Captain','Commander'][Math.min(3,Math.floor(n/9))]} · ${n}/${all} stars`;rankFill.style.width=n/all*100+'%'}
ranks();

const _start=start;const _land=land;land=()=>{const vs=-s.v.y,hs=Math.hypot(s.v.x,s.v.z),lean=tilt();_land();
 const title=$('rtitle').textContent,ok=!['Crashed','Missed the pad'].includes(title);$('rtitle').style.color=ok?'var(--ok)':'#ff5d6c';
 if(!ok)$('rtext').textContent+=' Fix: '+(vs>LIM().vs?'brake a little longer before touchdown.':hs>LIM().hs?'stop sideways motion higher up.':lean>LIM().tilt?'release the joystick before landing.':'move over the pad earlier.');
 const st=$('stars');st.innerHTML=[...st.textContent].map((c,i)=>`<span style="animation-delay:${.3+i*.25}s">${c}</span>`).join('');
 document.body.classList.remove('quake');void document.body.offsetWidth;if(!ok)document.body.classList.add('quake');
 else for(let i=0;i<40;i++){const b=mk('div','');b.className='bit';b.style.left=Math.random()*100+'vw';b.style.background=['#ffb020','#38e1ff','#ff6fae','#4ade80'][i%4];b.style.animationDelay=Math.random()*.6+'s';setTimeout(()=>b.remove(),2800)}
 window.assisted=false;ranks()};
document.addEventListener('click',e=>{if(e.target.closest('#launch,#again,#next,#restart,#levels button'))window.assisted=assist},true);
$('world').closest('label').firstChild.textContent='Free flight world';
})();
