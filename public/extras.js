// Gamepad, vibration, warnings, AI coach, achievements and help.
(()=>{
const mk=(tag,id,html,p=document.body)=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html;p.append(e);return e};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const pref=get('aegis-extra',{vibe:true,talk:false,provider:'all',pilot:'Pilot'});
const buzz=p=>{if(pref.vibe)navigator.vibrate?.(p);navigator.getGamepads?.()[0]?.vibrationActuator?.playEffect('dual-rumble',{duration:200,strongMagnitude:.8,weakMagnitude:.4}).catch(()=>{})};
const say=t=>{if(pref.talk&&window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(t))}};
mk('style','xs','#warn{position:fixed;top:25%;left:0;right:0;text-align:center;font-size:28px;color:#ff8a3d;pointer-events:none;text-shadow:0 0 14px #000}#tip{position:fixed;top:84px;left:12px;right:130px;max-width:420px;background:#0b1a30dd;border-left:3px solid #5fd4c4;padding:6px 10px;pointer-events:none}#tip:empty{display:none}#coach{width:76px;height:56px;padding:0}@media(orientation:landscape){#tip{left:190px;right:140px}}',document.head);
mk('div','warn','');mk('div','tip','');
const coach=mk('button','coach','Ask AI');coach.className='ctl';
DEF.pos.coach=[82,38];cfg.pos.coach??=[82,38];place();drag(coach);

let asking=false,advice='',hold=0;
coach.onclick=async()=>{if(asking||!run||editing)return;asking=true;$('tip').textContent='AI is thinking…';
 try{const j=await post('/api/copilot',{provider:pref.provider,question:'Give one short landing instruction now.',state:{alt:Math.round(s.p.y),sink:Math.round(-s.v.y),drift:Math.round(Math.hypot(s.v.x,s.v.z)),toPad:Math.round(Math.hypot(s.p.x,s.p.z)),fuel:Math.round(s.fuel),engine:s.eng}});advice=j.advice+' ['+j.source+']';say(j.advice)}
 catch{advice='AI is unreachable. Follow the warnings on screen.'}hold=performance.now()+7000;asking=false};

const local=()=>{const vs=-s.v.y,d=Math.hypot(s.p.x,s.p.z),a=600000*s.eng/(25000+s.fuel)-s.g,need=vs*vs/(2*Math.max(a,.5));
 if(s.p.y<need*1.35&&vs>8)return['BURN NOW','Push thrust to full'];
 if(s.p.y<40&&tilt()>8)return['LEVEL OUT','Release the joystick'];
 if(s.fuel<1500)return['LOW FUEL','Stop steering and land'];
 if(s.p.y<60&&vs>6)return['TOO FAST','Add thrust'];
 if(d>25&&s.p.y>100)return['','Steer the orange dot into the circle'];
 return['',vs<0?'Climbing: reduce thrust':'Keep sink under 4 m/s near the ground']};

let held={},lastWarn='';
function pad(){const g=navigator.getGamepads?.()[0];if(!g)return;const dz=v=>Math.abs(v)<.12?0:v,x=dz(g.axes[0]),y=dz(g.axes[1]),t=g.buttons[7]?.value||0;
 if(x||y||held.stick){inp.x=x;inp.y=y;knob();held.stick=x||y;if(x||y)setAuto(false)}
 if(t>.02||held.thr){inp.t=t;fill();held.thr=t>.02;if(held.thr)setAuto(false)}
 [[0,()=>setAuto(!auto)],[9,()=>paused?$('resume').click():pause()],[3,()=>coach.click()],[2,()=>{if(!run)$('launch').click()}]].forEach(([i,fn])=>{const on=g.buttons[i]?.pressed;if(on&&!held[i])fn();held[i]=on})}
setInterval(()=>{const live=run&&!paused,[w,tip]=live?local():['',''];
 $('warn').textContent=w;$('tip').textContent=!live?'':asking?'AI is thinking…':performance.now()<hold?'AI: '+advice:tip;
 if(w&&w!==lastWarn){buzz([80,40,80]);say(w)}lastWarn=w},200);
(function frame(){pad();requestAnimationFrame(frame)})();

window.aiProvider=pref.provider;
mk('style','ui','.panel{background:radial-gradient(circle at top,#1b355c,#081222 65%)}.box{background:#0f2340;border:1px solid #2f5585;border-radius:18px;padding:18px;animation:rise .3s ease}@keyframes rise{from{opacity:0;transform:translateY(16px)}}.box button,.box a.b{min-height:48px}.box label{min-height:44px;background:#14304f66;border-radius:10px;padding:4px 10px}input,select{font:inherit;color:#eaf1fb;background:#14304f;border:1px solid #5fd4c4;border-radius:10px;padding:8px;max-width:55%}input[type=checkbox]{width:24px;height:24px;accent-color:#5fd4c4}body:has(.panel.on) :is(.ctl,#top,#radar,#tip,#warn){visibility:hidden}@media(prefers-reduced-motion:reduce){.box{animation:none}}',document.head);
const BADGES={first:'First landing',soft:'Feather touch: sink under 2 m/s',bull:'Bullseye: within 5 m',manual:'Hands on: manual landing',wind:'Storm rider: land in Crosswind',engine:'Limp home: land with a weak engine'};
const _land=land;land=()=>{_land();const vs=-s.v.y,d=Math.hypot(s.p.x,s.p.z),ok=!['Crashed','Missed the pad'].includes($('rtitle').textContent),st=get('aegis-stats',{flights:0,landed:0,badges:[],top:[]});
 buzz(ok?60:[300,80,300]);say(ok?'Touchdown':'Vehicle lost');st.flights++;
 if(ok){st.landed++;const m=$('mission').value,won=['first',vs<2&&'soft',d<=5&&'bull',!auto&&'manual',m==='1'&&!auto&&'wind',m==='2'&&!auto&&'engine'].filter(Boolean),fresh=won.filter(b=>!st.badges.includes(b));st.badges.push(...fresh);
  if(fresh.length)$('rtext').textContent+=' New badge: '+fresh.map(b=>BADGES[b]).join(', ')+'.';
  if(!auto){const score=+$('rtext').textContent.match(/Score (\d+)/)[1];st.top=[...st.top,{n:pref.pilot,score,w:world()}].sort((a,b)=>b.score-a.score).slice(0,5)}}
 put('aegis-stats',st)};

const panel=(id,label)=>{const p=mk('div',id,'<div class="box"></div>');p.className='panel';const b=mk('button','open-'+id,label,$('opts').parentElement);$('opts').parentElement.insertBefore(b,$('best'));return[p.firstChild,b]};
const back='<button class="go" data-back>Back</button>';
const wire=box=>box.querySelector('[data-back]').onclick=()=>show('menu');
const [help,hb]=panel('help','How to play');
help.innerHTML=`<h1>How to play</h1><p>Slide THRUST up to brake. Use the joystick to move toward the pad. Release it to stand upright.</p><p>To win: sink under 4 m/s, drift under 2 m/s, tilt under 8°, within 25 m.</p><p>Gamepad: left stick steers, right trigger thrust, A autopilot, Y ask AI, X launch, Start pause.</p>${back}`;hb.onclick=()=>show('help');wire(help);
const [prof,pb]=panel('profile','Pilot profile and AI');
pb.onclick=()=>{const st=get('aegis-stats',{flights:0,landed:0,badges:[],top:[]});
 prof.innerHTML=`<h1>Pilot</h1><label>Call sign<input id="pname" maxlength="16"></label><label>AI model<select id="pprov"><option value="all">All combined</option><option value="groq">Groq</option><option value="gemini">Gemini</option><option value="anthropic">Claude</option></select></label><label>Vibration<input type="checkbox" id="pvibe"></label><label>Voice warnings<input type="checkbox" id="ptalk"></label><p>Flights ${st.flights}, landings ${st.landed}</p><div>${Object.entries(BADGES).map(([k,v])=>`<p>${st.badges.includes(k)?'★':'☆'} ${v}</p>`).join('')}</div><div id="top5"></div><button id="ptest">Test AI connections</button><div id="pout" style="white-space:pre-wrap"></div><button id="preport">Report last AI advice</button>${back}`;
 st.top.forEach((e,i)=>mk('p','t'+i,'',$('top5')).textContent=`${i+1}. ${e.n}: ${e.score}, ${e.w}`);
 $('pname').value=pref.pilot;$('pprov').value=pref.provider;$('pvibe').checked=pref.vibe;$('ptalk').checked=pref.talk;
 prof.onchange=()=>{Object.assign(pref,{pilot:$('pname').value||'Pilot',provider:$('pprov').value,vibe:$('pvibe').checked,talk:$('ptalk').checked});put('aegis-extra',pref);window.aiProvider=pref.provider};
 $('ptest').onclick=async()=>{$('pout').textContent='Testing…';try{const j=await post('/api/copilot',{provider:'all',question:'Connection test',state:{}});$('pout').textContent=j.providers.map(p=>`${p.ok?'✅':'❌'} ${p.name}: ${p.note}`).join('\n')}catch{$('pout').textContent='Backend unreachable or too many requests. Wait a minute.'}};
 $('preport').onclick=()=>{if(advice)post('/api/report',{text:advice}).then(()=>$('preport').textContent='Reported').catch(()=>{})};wire(prof);show('profile')};
})();
