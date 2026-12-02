// G5.4: fullscreen is separate from PWA installation.
import {xpAlert} from './dialogs.js';
const active=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let initialized=false;
export function initializeFullscreen(){
 if(initialized)return;
 const button=document.getElementById('fullscreen-button');if(!button)return;
 initialized=true;
 const refresh=()=>{
  const label=active()?'Salir de pantalla completa':'Pantalla completa';
  button.setAttribute('aria-pressed',String(active()));button.setAttribute('aria-label',label);button.title=label;
  const span=button.querySelector('span');if(span)span.textContent=label;
  else if(!button.children.length)button.textContent=label;
  document.documentElement.classList.toggle('xp-fullscreen',active());
  document.documentElement.classList.toggle('xp-installed',installed());
 };
 button.addEventListener('click',async()=>{
  try{
   if(active()){
    const exit=document.exitFullscreen||document.webkitExitFullscreen;
    if(exit)await exit.call(document);
   }else{
    const el=document.documentElement;const request=el.requestFullscreen||el.webkitRequestFullscreen;
    if(request)await request.call(el);
    else await xpAlert(installed()?'La aplicación ya se ejecuta sin barra de direcciones. Este dispositivo no admite ocultar más elementos del sistema.':'La pantalla completa no está disponible en este navegador. Utilice Inicio → Instalar aplicación para abrir el escritorio en modo independiente.','Pantalla completa');
   }
  }catch(e){await xpAlert('No se pudo cambiar el modo de pantalla. Puede utilizar la aplicación instalada o intentar nuevamente.','Pantalla completa');}
  finally{refresh();}
 });
 for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,refresh);
 matchMedia('(display-mode: standalone)').addEventListener?.('change',refresh);
 refresh();
}
