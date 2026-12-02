// G7.1.12: virtual power lifecycle; never controls the host OS.
import {playSound,soundsEnabled,setSoundsEnabled} from './audio.js';
import {pendingPowerChanges98,closeAllForPower98} from '../core/window-manager.js';
import {showLocalWelcome} from '../components/login98.js';
import {xpConfirm} from './dialogs.js';
export function initializePower(){
 const trigger=document.getElementById('restart-button'),desktop=document.getElementById('desktop');
 let busy=false;
 trigger.textContent='Apagar...';
 const sound=document.createElement('button');sound.type='button';
 const update=()=>{sound.textContent='Sonidos: '+(soundsEnabled()?'Activados':'Desactivados');sound.setAttribute('aria-pressed',String(soundsEnabled()));};update();
 trigger.before(sound);sound.addEventListener('click',()=>{setSoundsEnabled(!soundsEnabled());update();if(soundsEnabled())void playSound('notice');});
 const dialog=document.createElement('dialog');dialog.className='xp-dialog xp-power-dialog';dialog.setAttribute('aria-labelledby','power98-title');
 dialog.innerHTML=`<header id="power98-title">Cerrar WindowsXPForPhone<button type="button" aria-label="Cerrar">×</button></header><form method="dialog"><div class="xp-power-body"><strong>¿Qué desea hacer?</strong><label><input type="radio" name="power" value="off" checked> Apagar el sistema</label><label><input type="radio" name="power" value="restart"> Reiniciar el sistema</label><label><input type="radio" name="power" value="logout"> Cerrar sesión</label><label><input type="radio" name="power" value="sleep"> Suspender (virtual)</label><p id="power98-note" role="status"></p></div><footer><button value="accept">Aceptar</button><button value="cancel" autofocus>Cancelar</button></footer></form>`;
 document.body.append(dialog);dialog.querySelector('header button').onclick=()=>dialog.close('cancel');
 const note=()=>{dialog.querySelector('#power98-note').textContent=dialog.querySelector('input:checked').value==='sleep'?'Las ventanas se conservarán; la reproducción multimedia se pausará.':'Las aplicaciones se cerrarán. Guarde sus documentos y exporte los dibujos antes de continuar.';};
 dialog.addEventListener('change',note);
 dialog.addEventListener('cancel',e=>{e.preventDefault();dialog.close('cancel');});
 trigger.addEventListener('click',()=>{if(busy||dialog.open)return;document.getElementById('start-menu').hidden=true;document.getElementById('start-button').setAttribute('aria-expanded','false');dialog.returnValue='cancel';note();dialog.showModal();});
 const focusStart=()=>document.getElementById('start-button')?.focus();
 function screen(message,button,action){const off=document.createElement('section');off.className='xp-power-off power98-screen';off.setAttribute('aria-label',message);const p=document.createElement('p');p.textContent=message;off.append(p);if(button){const b=document.createElement('button');b.type='button';b.textContent=button;b.onclick=()=>action(off);off.append(b);document.body.append(off);b.focus();}else{p.setAttribute('role','status');document.body.append(off);}return off;}
 function pauseMedia(){desktop.querySelectorAll('audio,video').forEach(m=>m.pause());}
 dialog.addEventListener('close',async()=>{
  if(dialog.returnValue!=='accept'||busy){focusStart();return;}
  busy=true;const mode=dialog.querySelector('input:checked').value;
  try{
   if(mode!=='sleep'){
    const pending=pendingPowerChanges98();
    if(pending.length&&!await xpConfirm('Cambios pendientes en:\n'+pending.join('\n')+'\n\n¿Descartar los cambios y continuar?','Cerrar WindowsXPForPhone')){busy=false;focusStart();return;}
   }
   pauseMedia();desktop.inert=true;desktop.hidden=true;
   if(mode==='sleep'){
    screen('Sistema virtual suspendido','Reanudar',off=>{off.remove();desktop.inert=false;desktop.hidden=false;busy=false;focusStart();});return;
   }
   void playSound('shutdown');closeAllForPower98();
   if(mode==='logout'){showLocalWelcome();busy=false;return;}
   if(mode==='restart'){screen('Reiniciando WindowsXPForPhone...',null);setTimeout(()=>location.reload(),800);return;}
   screen('Ahora puede apagar su sistema virtual.','Encender',()=>location.reload());
  }catch(err){console.error(err);desktop.inert=false;desktop.hidden=false;busy=false;focusStart();}
 });
}
