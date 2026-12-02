// G7.1.11: original synthesized system sounds, no external audio.
const key='xp-sounds-enabled', eventKey='xp-sound-events.v1';
let ctx;
export const soundEvents=Object.freeze({startup:'Inicio de sesión',shutdown:'Apagado',notice:'Notificación',warning:'Advertencia',error:'Error',empty:'Vaciar papelera'});
const patterns={startup:[330,440,554,660],shutdown:[554,440,330],notice:[660,880],warning:[440,330],error:[220,165],empty:[880,440,220]};
export function getSoundEvents(){let saved={};try{saved=JSON.parse(localStorage.getItem(eventKey)||'{}')||{};}catch{}return Object.fromEntries(Object.keys(soundEvents).map(k=>[k,saved[k]!==false]));}
export function setSoundEvents(events){localStorage.setItem(eventKey,JSON.stringify(Object.fromEntries(Object.keys(soundEvents).map(k=>[k,events[k]!==false]))));}
export function soundsEnabled(){try{return localStorage.getItem(key)!=='false';}catch{return true;}}
export function setSoundsEnabled(value){try{localStorage.setItem(key,String(value));}catch{}}
export async function playSound(kind,{preview=false}={}){
 if(!Object.hasOwn(patterns,kind)||!soundsEnabled()||getVolume()===0||(!preview&&!getSoundEvents()[kind]))return false;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
  ctx ||= new Audio();if(ctx.state==='suspended')await ctx.resume();
  if(ctx.state!=='running'||!soundsEnabled()||getVolume()===0)return false;
  const start=ctx.currentTime,level=Math.max(.001,.055*getVolume()/100);
  patterns[kind].forEach((freq,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain(),t=start+i*.12;osc.type=kind==='error'?'triangle':'sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(level,t+.02);gain.gain.exponentialRampToValueAtTime(.001,t+.16);osc.connect(gain);gain.connect(ctx.destination);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(t);osc.stop(t+.17);});return true;
 }catch(e){console.debug('Audio no disponible',e);return false;}
}
export function getVolume(){try{const v=localStorage.getItem('xp-volume');return v===null?100:Math.max(0,Math.min(100,Number(v)||0));}catch{return 100;}}
export function setVolume(v){try{localStorage.setItem('xp-volume',String(Math.max(0,Math.min(100,Number(v)||0))));}catch{}}
