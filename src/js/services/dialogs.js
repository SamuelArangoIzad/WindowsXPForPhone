import {playSound} from './audio.js';
// G3.10: dialogos internos, asincronos y serializados.
let queue=Promise.resolve();
function ask(kind,message,value='',title='WindowsXPForPhone',sound){
 const run=()=>new Promise(resolve=>{
  const old=document.activeElement, d=document.createElement('dialog');d.className='xp-dialog dialog98';d.setAttribute('aria-labelledby','dialog98-title');d.setAttribute('aria-describedby','dialog98-message');
  const head=document.createElement('header');head.id='dialog98-title';head.textContent=title;
  const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','Cerrar');head.append(x);
  const body=document.createElement('div');body.className='xp-dialog-body';
  const symbol=document.createElement('span');symbol.className='xp-dialog-symbol';symbol.textContent=kind==='alert'?'!':'?';
  const text=document.createElement('div');text.id='dialog98-message';const messageText=document.createElement('div');messageText.className='dialog98-message';messageText.textContent=String(message);text.append(messageText);body.append(symbol,text);
  const input=document.createElement('input');input.value=value;input.setAttribute('aria-label',String(message));
  if(kind==='prompt')text.append(input);
  const foot=document.createElement('footer');const yes=document.createElement('button');yes.textContent=kind==='confirm'?'Sí':'Aceptar';foot.append(yes);
  const no=document.createElement('button');no.textContent=kind==='confirm'?'No':'Cancelar';if(kind!=='alert')foot.append(no);
  d.append(head,body,foot);document.body.append(d);
  let finished=false;const finish=ok=>{if(finished)return;finished=true;const result=kind==='prompt'?(ok?input.value:null):kind==='confirm'?ok:undefined;d.close();d.remove();if(old?.isConnected)old.focus({preventScroll:true});resolve(result);};
  yes.onclick=()=>finish(true);no.onclick=x.onclick=()=>finish(false);d.addEventListener('cancel',e=>{e.preventDefault();finish(false);});
  d.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target===input){e.preventDefault();finish(true);}});
  try{d.showModal();}catch(e){d.remove();resolve(kind==='confirm'?false:kind==='prompt'?null:undefined);return;}if(sound)void playSound(sound);else if(kind==='confirm')void playSound('warning');else if(kind==='alert')void playSound('notice');if(kind==='prompt'){input.focus();input.select();}else if(kind==='confirm')no.focus();else yes.focus();
 });
 const result=queue.then(run);queue=result.catch(()=>{});return result;
}
export const xpConfirm=(message,title='Confirmar operación')=>ask('confirm',message,'',title);
export const xpPrompt=(message,value='',title='WindowsXPForPhone')=>ask('prompt',message,value,title);
export const xpAlert=(message,title='WindowsXPForPhone')=>ask('alert',message,'',title);

export const xpError=(message,title='Error')=>ask('alert',message,'',title,'error');
