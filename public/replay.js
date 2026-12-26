// Watch the last flight again.
(()=>{
let tape=[],next=0,timer=null;
const _step=step;step=dt=>{if(s.t<dt)  {tape=[];next=0}_step(dt);if(s.t>=next){next=s.t+.05;tape.push([s.p.clone(),s.q.clone(),s.v.clone(),s.thr,s.fuel])}};
const make=(text,id,parent)=>{const b=document.createElement('button');b.id=id;b.textContent=text;parent.append(b);return b};
const watch=make('Watch replay','watch',$('result').firstElementChild);$('result').firstElementChild.insertBefore(watch,$('home'));
const stop=make('Stop replay','stop',document.body);stop.style.cssText='position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:12';stop.hidden=true;
function end(){clearInterval(timer);timer=null;stop.hidden=true;show('result')}
watch.onclick=()=>{if(!tape.length)return;let i=0;show('');boom=0;stop.hidden=false;clearInterval(timer);
 timer=setInterval(()=>{const f=tape[i++];if(!f)return end();s.p.copy(f[0]);s.q.copy(f[1]);s.v.copy(f[2]);s.thr=f[3];s.fuel=f[4]},50)};
stop.onclick=end;
})();
