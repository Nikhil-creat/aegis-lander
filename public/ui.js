// Shared brand element, themes, fault reporting and device features.
(()=>{
customElements.define('aegis-brand',class extends HTMLElement{connectedCallback(){this.innerHTML='<img src="logo.svg" alt=""><span>AEGIS-LANDER</span>'}});
const get=(k,d)=>{try{return localStorage.getItem(k)||d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const BG={'':0x0a0f1f,aurora:0x06141a,nebula:0x130a22};
function theme(t){document.documentElement.dataset.t=t;put('aegis-theme',t);if(typeof scene!=='undefined'){scene.background=new THREE.Color(BG[t]??BG['']);if(scene.fog)scene.fog.color.copy(scene.background)}}
function fault(msg){let b=document.getElementById('fault');if(!b){b=document.createElement('div');b.id='fault';b.onclick=()=>b.remove();document.body.append(b)}b.textContent=msg+' (tap to close)'}
addEventListener('error',e=>fault('Error: '+e.message));
const game=!!document.getElementById('menu');
const brand=document.createElement('aegis-brand');
if(game){const h=document.querySelector('#menu h1');h.replaceWith(brand)}else document.querySelector('header .brand').replaceWith(brand);
if(typeof ren!=='undefined'){const c=ren.domElement;
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();if(game)pause();fault('The graphics stopped. Close other tabs, then reload.')});
 c.addEventListener('webglcontextrestored',()=>location.reload());
 if(ren.getContext().isContextLost())fault('Graphics unavailable. Reload the page.')}
if(game){
 const box=document.querySelector('#settings .box'),done=document.getElementById('close');
 const pick=(text,key,opts,apply)=>{const l=document.createElement('label');l.textContent=text;const s=document.createElement('select');for(const [v,n] of opts)s.add(new Option(n,v));s.value=get(key,opts[0][0]);s.onchange=()=>{put(key,s.value);apply(s.value)};l.append(s);box.insertBefore(l,done);apply(s.value)};
 pick('Colour theme','aegis-theme',[['','Midnight'],['aurora','Aurora'],['nebula','Nebula']],theme);
 pick('Graphics','aegis-gfx',[['1.5','Balanced'],['1','Battery saver'],['2','Sharp']],v=>{window.maxRatio=+v;size()});
 let lock;document.getElementById('launch').addEventListener('click',async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch{}});
}else theme(get('aegis-theme',''));
})();
