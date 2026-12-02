import {playSound,soundsEnabled,setSoundsEnabled} from './audio.js';
export function initializePower(){
 const trigger=document.getElementById('restart-button'),desktop=document.getElementById('desktop');
 trigger.textContent='Apagar...';
 const sound=document.createElement('button');sound.type='button';
 const update=()=>{sound.textContent='Sonidos: '+(soundsEnabled()?'Activados':'Desactivados');sound.setAttribute('aria-pressed',String(soundsEnabled()));};update();
 trigger.before(sound);sound.addEventListener('click',()=>{setSoundsEnabled(!soundsEnabled());update();if(soundsEnabled())void playSound('notice');});
 // Browsers require a user gesture before audio can play.
 document.addEventListener('pointerdown',()=>{void playSound('startup');},{once:true});
 const dialog=document.createElement('dialog');dialog.className='xp-dialog xp-power-dialog';
 dialog.innerHTML=`<header>Cerrar WindowsXPForPhone<button type="button" aria-label="Cerrar">×</button></header><form method="dialog"><div class="xp-power-body"><strong>¿Qué desea hacer?</strong><label><input type="radio" name="power" value="off" checked> Apagar el sistema</label><label><input type="radio" name="power" value="restart"> Reiniciar el sistema</label><p>Guarde sus documentos y dibujos antes de continuar. Las aplicaciones abiertas se cerrarán y los cambios no guardados se perderán.</p></div><footer><button value="accept">Aceptar</button><button value="cancel" autofocus>Cancelar</button></footer></form>`;
 document.body.append(dialog);dialog.querySelector('header button').onclick=()=>dialog.close('cancel');
 dialog.addEventListener('cancel',e=>{e.preventDefault();dialog.close('cancel');});
 trigger.addEventListener('click',()=>{document.getElementById('start-menu').hidden=true;document.getElementById('start-button').setAttribute('aria-expanded','false');dialog.returnValue='cancel';dialog.showModal();});
 dialog.addEventListener('close',()=>{if(dialog.returnValue!=='accept')return;const restart=dialog.querySelector('input:checked').value==='restart';void playSound('shutdown');desktop.inert=true;desktop.hidden=true;const off=document.createElement('section');off.className='xp-power-off';off.innerHTML='<p>Ahora puede apagar su sistema virtual.</p><button type="button">Encender</button>';document.body.append(off);const on=off.querySelector('button');on.onclick=()=>location.reload();on.focus();if(restart){on.disabled=true;off.querySelector('p').textContent='Reiniciando WindowsXPForPhone...';setTimeout(()=>location.reload(),800);}});
}
