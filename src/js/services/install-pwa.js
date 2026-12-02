// G5.4 installation detection
// G5.3: installation entry, independent of platform-specific prompts.
import {xpAlert} from './dialogs.js';
let pending=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
let button;
function refresh(){if(button){button.disabled=standalone();button.querySelector('span').textContent=standalone()?'Aplicación instalada':'Instalar aplicación';}}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pending=e;refresh();});
window.addEventListener('appinstalled',()=>{pending=null;refresh();});
for(const mode of ['standalone','fullscreen']) matchMedia('(display-mode: '+mode+')').addEventListener?.('change',refresh);
async function install(){
 if(standalone())return;
 if(pending){const event=pending;pending=null;try{await event.prompt();const result=await event.userChoice;if(result.outcome==='accepted')await xpAlert('Solicitud de instalación aceptada.','Instalación');}catch(e){await xpAlert('No se pudo iniciar la instalación. Utilice el menú del navegador.','Instalación');}finally{refresh();}return;}
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 await xpAlert(!isSecureContext?'Abra la aplicación mediante HTTPS para instalarla.':ios?'En Safari, pulse Compartir y después Añadir a pantalla de inicio. Abra la aplicación desde el nuevo icono.':'Abra el menú del navegador y busque Instalar aplicación o Añadir a pantalla de inicio. Si no aparece, compruebe que la aplicación está servida mediante HTTPS y que el Service Worker está activo.','Instalar WindowsXPForPhone');
}
function mount(){
 const menu=document.getElementById('start-menu');const content=menu?.querySelector('.menu-content');if(!content||document.getElementById('xp-install-pwa'))return;
 button=document.createElement('button');button.type='button';button.id='xp-install-pwa';button.className='start-item';
 const img=document.createElement('img');img.src='./assets/icons/system/computer.svg';img.alt='';button.append(img,document.createElement('span'));content.append(button);refresh();
 button.addEventListener('click',()=>{menu.hidden=true;document.getElementById('start-button')?.setAttribute('aria-expanded','false');void install();});
}
// Kernel may initialize its menu asynchronously; observe replacement of menu content.
function init(){mount();const menu=document.getElementById('start-menu');if(menu)new MutationObserver(()=>{if(!document.getElementById('xp-install-pwa'))mount();}).observe(menu,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
