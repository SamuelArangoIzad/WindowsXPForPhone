// G7.1.4: desktop shortcuts and mouse arrangement; touch keeps existing gestures.
import {openWindow} from '../core/window-manager.js';
import {xpPrompt,xpAlert} from '../services/dialogs.js';
const KEY='xpforphone.desktop98.v1';
const catalog={computer:'Mi PC',documents:'Mis documentos',notepad:'Bloc de notas',calculator:'Calculadora',paint:'Paint',terminal:'MS-DOS',settings:'Panel de control',mines:'Buscaminas',solitaire:'Solitario',media:'Reproductor multimedia'};
export function initializeDesktop98(){
 const desktop=document.getElementById('desktop'), area=desktop.querySelector('.desktop-icons');
 const fine=matchMedia('(min-width:761px) and (pointer:fine)');
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(_){}
 let positions=saved.positions&&typeof saved.positions==='object'?saved.positions:{};
 let shortcuts=Array.isArray(saved.shortcuts)?saved.shortcuts.filter(s=>s&&typeof s.id==='string'&&/^custom-[a-z0-9-]+$/.test(s.id)&&Object.hasOwn(catalog,s.app)&&typeof s.label==='string').slice(0,20):[];
 const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify({positions,shortcuts}));}catch(_){}};
 const icons=()=>[...area.querySelectorAll('.desktop-icon')];
 const select=b=>icons().forEach(i=>{i.classList.toggle('desktop98-selected',i===b);i.setAttribute('aria-pressed',String(i===b));});
 function layout(){
  const active=fine.matches&&area.clientWidth>=80&&area.clientHeight>=78;
  area.classList.toggle('desktop98-arranged',active);
  const rows=Math.max(1,Math.floor(area.clientHeight/78)), cols=Math.max(1,Math.floor(area.clientWidth/80));
  // Keep overflow accessible via normal scrolling rather than overlap.
  if(icons().length>rows*cols){area.classList.remove('desktop98-arranged');}
  const arranged=area.classList.contains('desktop98-arranged'), occupied=new Set();
  icons().forEach((b,i)=>{
   b.style.removeProperty('left');b.style.removeProperty('top');if(!arranged)return;
   const p=positions[b.dataset.desktop98Id];let c=p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?Math.max(0,Math.min(cols-1,Math.round(p.x/80))):Math.floor(i/rows),r=p&&Number.isFinite(p.y)?Math.max(0,Math.min(rows-1,Math.round(p.y/78))):i%rows;
   if(occupied.has(c+','+r)||c>=cols){for(let n=0;n<rows*cols;n++){const cc=Math.floor(n/rows),rr=n%rows;if(!occupied.has(cc+','+rr)){c=cc;r=rr;break;}}}
   occupied.add(c+','+r);b.style.left=c*80+'px';b.style.top=r*78+'px';
  });
 }
 function add(s){const b=document.createElement('button');b.type='button';b.className='desktop-icon';b.dataset.app=s.app;b.dataset.desktop98Id=s.id;const icon=document.createElement('span');icon.className='icon desktop98-shortcut-icon';const label=document.createElement('span');label.textContent=s.label.slice(0,40);b.append(icon,label);area.append(b);}
 icons().forEach(b=>b.dataset.desktop98Id=b.dataset.app);shortcuts.forEach(add);
 area.addEventListener('click',e=>{const b=e.target.closest('.desktop-icon');if(!b)return;select(b);if(e.detail===0||!fine.matches)openWindow(b.dataset.app);});
 area.addEventListener('dblclick',e=>{const b=e.target.closest('.desktop-icon');if(b&&fine.matches)openWindow(b.dataset.app);});
 desktop.addEventListener('click',e=>{if(e.target===desktop||e.target===area||e.target.id==='window-layer')select(null);});
 let drag=null, suppress=0;
 area.addEventListener('pointerdown',e=>{const b=e.target.closest('.desktop-icon');if(!b||e.button!==0||e.pointerType!=='mouse'||!area.classList.contains('desktop98-arranged'))return;drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,left:b.offsetLeft,top:b.offsetTop,moved:false};});
 document.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;select(drag.b);drag.b.style.left=Math.max(0,Math.min(area.clientWidth-80,drag.left+dx))+'px';drag.b.style.top=Math.max(0,Math.min(area.clientHeight-78,drag.top+dy))+'px';});
 function finish(e){if(!drag||drag.id!==e.pointerId)return;if(drag.moved){if(e.type==='pointerup'){icons().forEach(b=>positions[b.dataset.desktop98Id]={x:b.offsetLeft,y:b.offsetTop});persist();}suppress=performance.now()+400;layout();}drag=null;}
 document.addEventListener('pointerup',finish);document.addEventListener('pointercancel',finish);
 area.addEventListener('click',e=>{if(performance.now()<suppress){e.preventDefault();e.stopImmediatePropagation();}},true);
 area.addEventListener('dblclick',e=>{if(performance.now()<suppress){e.preventDefault();e.stopImmediatePropagation();}},true);
 desktop.addEventListener('desktop98-arrange',()=>{positions={};persist();layout();});
 desktop.addEventListener('desktop98-refresh',layout);
 desktop.addEventListener('desktop98-create',async()=>{if(shortcuts.length>=20){await xpAlert('Límite de 20 accesos personalizados.');return;}const app=await xpPrompt('Aplicación: '+Object.keys(catalog).join(', '),'paint');if(!app)return;if(!Object.hasOwn(catalog,app.trim())){await xpAlert('Aplicación no reconocida.');return;}const label=await xpPrompt('Nombre del acceso directo',catalog[app.trim()]);if(!label?.trim())return;const s={id:'custom-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),app:app.trim(),label:label.trim().slice(0,40)};shortcuts.push(s);add(s);persist();layout();});
 desktop.addEventListener('desktop98-remove',e=>{const b=e.detail;if(!b?.dataset.desktop98Id?.startsWith('custom-'))return;shortcuts=shortcuts.filter(s=>s.id!==b.dataset.desktop98Id);delete positions[b.dataset.desktop98Id];b.remove();persist();layout();});
 new ResizeObserver(layout).observe(area);fine.addEventListener?.('change',layout);layout();
}
