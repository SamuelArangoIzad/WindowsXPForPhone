import {soundEvents,getSoundEvents,setSoundEvents,playSound} from '../../src/js/services/audio.js';
const KEY = 'windowsxpforphone.appearance.v1';
const defaults = {wallpaper:'none', color:'#008080', scheme:'classic', effects:'on', cursor:'classic'};
const wallpapers = {'classic-blue':'classic-blue.svg','green-hills':'green-hills.svg','none':null};
const schemes = {classic:['#c0c0c0','#000080','#1084d0'],green:['#c1cbbb','#205231','#719c65'],blue:['#c3cddd','#17386d','#5989c5']};
function read(){try {const p=JSON.parse(localStorage.getItem(KEY)||'{}');return {wallpaper:Object.hasOwn(wallpapers,p.wallpaper)?p.wallpaper:defaults.wallpaper,color:/^#[0-9a-f]{6}$/i.test(p.color)?p.color:defaults.color,scheme:Object.hasOwn(schemes,p.scheme)?p.scheme:defaults.scheme,effects:p.effects==='off'?'off':'on',cursor:p.cursor==='system'?'system':'classic'};}catch{return {...defaults};}}
export function applyAppearance(p=read()){
 const d=document.getElementById('desktop');const file=wallpapers[p.wallpaper];const colors=schemes[p.scheme]||schemes.classic;
 document.documentElement.dataset.effects98=p.effects==='off'?'off':'on';
 document.documentElement.dataset.cursor98=p.cursor==='system'?'system':'classic';
 d.style.backgroundImage=file?`url("${new URL('../../assets/wallpapers/'+file,import.meta.url).href}")`:'none';
 d.style.backgroundColor=p.color;
 for(const [i,key] of ['--settings-face','--settings-title','--settings-gradient'].entries())d.style.setProperty(key,colors[i]);
}
export function mountSettings(content){
 const win=content.closest('.classic-window'); const saved=read();let draft={...saved}, soundDraft=getSoundEvents();
 const status=msg=>win.querySelector('.window-status').textContent=msg;
 content.classList.add('settings-content');content.replaceChildren();
 const heading=document.createElement('h3');heading.textContent='Propiedades de pantalla';content.append(heading);
 const tabs=document.createElement('div');tabs.className='settings-tabs';content.append(tabs);
 const panel=document.createElement('div');panel.className='settings-panel';content.append(panel);
 const footer=document.createElement('div');footer.className='settings-actions';content.append(footer);
 function button(parent,label,fn){const b=document.createElement('button');b.type='button';b.className='classic-command';b.textContent=label;b.addEventListener('click',fn);parent.append(b);return b;}
 function field(label,node){const l=document.createElement('label');l.textContent=label;l.append(node);panel.append(l);}
 function select(label,values,key){const el=document.createElement('select');for(const [value,name] of values){const o=document.createElement('option');o.value=value;o.textContent=name;el.append(o);}el.value=draft[key];el.onchange=()=>{draft[key]=el.value;};field(label,el);}
 let active='Fondo';
 function render(tab){active=tab;panel.replaceChildren();for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===tab));
 if(tab==='Fondo'){select('Fondo de escritorio',[['classic-blue','Azul geometrico'],['green-hills','Colinas verdes'],['none','Sin imagen']],'wallpaper');const color=document.createElement('input');color.type='color';color.value=draft.color;color.oninput=()=>{draft.color=color.value;};field('Color (visible sin imagen)',color);}
 else if(tab==='Sonidos'){for(const [key,label] of Object.entries(soundEvents)){const row=document.createElement('div');row.className='sound98-row';const check=document.createElement('input');check.type='checkbox';check.checked=soundDraft[key];check.onchange=()=>{soundDraft[key]=check.checked;};const l=document.createElement('label');l.append(check,document.createTextNode(label));row.append(l);button(row,'Probar',async()=>{const ok=await playSound(key,{preview:true});status(ok?'Reproduciendo '+label:'Audio no disponible o silenciado');});panel.append(row);}}
 else if(tab==='Efectos'){select('Animaciones',[['on','Activadas'],['off','Desactivadas']],'effects');select('Cursores',[['classic','Clásicos'],['system','Del sistema']],'cursor');}
 else if(tab==='Apariencia'){select('Esquema de colores',[['classic','Windows 98 Classic'],['green','Verde clasico'],['blue','Azul clasico']],'scheme');}
 else {const info=[['Resolucion de pantalla',`${screen.width} x ${screen.height} px CSS`],['Area disponible',`${innerWidth} x ${innerHeight} px CSS`],['Densidad',String(devicePixelRatio)],['Idioma',navigator.language],['Navegador',navigator.userAgent]];for(const [label,value] of info){const p=document.createElement('p');const b=document.createElement('strong');b.textContent=label+': ';p.append(b,document.createTextNode(value));panel.append(p);}}
 }
 for(const tab of ['Fondo','Apariencia','Efectos','Sonidos','Sistema'])button(tabs,tab,()=>render(tab));
 button(footer,'Aplicar',()=>{try{localStorage.setItem(KEY,JSON.stringify(draft));applyAppearance(draft);setSoundEvents(soundDraft);status('Configuracion guardada');}catch(e){status('No se pudo guardar: '+e.message);}});
 button(footer,'Restaurar',()=>{draft={...defaults};soundDraft=Object.fromEntries(Object.keys(soundEvents).map(k=>[k,true]));render(active);status('Pulse Aplicar para guardar');});
 button(footer,'Cancelar cambios',()=>{draft=read();soundDraft=getSoundEvents();render(active);status('Cambios sin aplicar descartados');});render(active);
}
