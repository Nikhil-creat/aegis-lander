// First-run guide, pause tools, back button, music, progress reset, range limit.
(()=>{
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const mk=(tag,id,text,p)=>{const e=document.createElement(tag);e.id=id;e.textContent=text;p?.append(e);return e};
const box=$('menu').firstElementChild,grid=$('levels');
const restart=mk('button','restart','Restart flight');restart.onclick=()=>$('again').onclick();
box.insertBefore($('resume'),grid);box.insertBefore(restart,grid);$('resume').className='go';
setInterval(()=>restart.hidden=$('resume').hidden,200);

const intro=mk('div','intro','',document.body);intro.className='panel';
intro.innerHTML='<div class="box"><h1>Your first landing</h1><p>1. Slide <b>THRUST</b> up to slow down.</p><p>2. Use the <b>joystick</b> to move the orange radar dot into the circle.</p><p>3. Release the joystick and touch down under 4 m/s.</p><button class="go" id="got">Got it</button></div>';
$('got').onclick=()=>{put('aegis-intro','1');show('menu')};if(!get('aegis-intro'))show('intro');

history.replaceState({},'');$('menu').addEventListener('click',()=>setTimeout(()=>{if(run&&!paused&&!history.state.fly)history.pushState({fly:1},'')}));
addEventListener('popstate',()=>{if(run&&!paused)pause()});

let ac,timer,n=0;const notes=[220,277,330,440,330,277,247,370];
function music(on){clearInterval(timer);if(!on)return;ac??=new (window.AudioContext||window.webkitAudioContext)();
 timer=setInterval(()=>{if(document.hidden)return;ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='triangle';o.frequency.value=notes[n++%8];g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.5)},330)}
const set=document.querySelector('#settings .box'),label=mk('label','mlab','Music');const cb=document.createElement('input');cb.type='checkbox';cb.checked=get('aegis-music')==='1';
cb.onchange=()=>{put('aegis-music',cb.checked?'1':'0');music(cb.checked)};label.append(cb);set.insertBefore(label,$('close'));
if(cb.checked)addEventListener('pointerdown',()=>music(true),{once:true});

const wipe=mk('button','wipe','Erase my progress');set.insertBefore(wipe,$('close'));let armed=false;
wipe.onclick=()=>{if(!armed){armed=true;wipe.textContent='Tap again to erase everything';return}try{Object.keys(localStorage).filter(k=>k.startsWith('aegis')).forEach(k=>localStorage.removeItem(k))}catch{}location.reload()};

setInterval(()=>{if(run&&!paused&&(s.p.y>2500||Math.hypot(s.p.x,s.p.z)>1500)){run=false;$('rtitle').textContent='Signal lost';$('rtext').textContent='The booster flew out of range. Use less thrust and smaller tilts.';show('result')}},300);
})();
