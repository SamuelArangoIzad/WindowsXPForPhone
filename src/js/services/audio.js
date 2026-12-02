// G3.12: sonidos sintetizados originales.
const key='xp-sounds-enabled';
let ctx;
export function soundsEnabled(){try{return localStorage.getItem(key)!=='false';}catch{return true;}}
export function setSoundsEnabled(value){try{localStorage.setItem(key,String(value));}catch{}}
export async function playSound(kind){
 if(!soundsEnabled() || getVolume()===0)return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  ctx ||= new Audio();if(ctx.state==='suspended')await ctx.resume();
  const notes=({startup:[392,523.25,659.25,783.99],shutdown:[659.25,523.25,392],notice:[523.25,659.25]})[kind]||[440];
  const start=ctx.currentTime;
  notes.forEach((freq,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain(),t=start+i*.14;osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.001,.055*getVolume()/100),t+.025);gain.gain.exponentialRampToValueAtTime(.001,t+.19);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.2);});
 }catch(e){console.debug('Audio no disponible',e);}
}

export function getVolume(){try{const v=localStorage.getItem('xp-volume');return v===null?100:Math.max(0,Math.min(100,Number(v)||0));}catch{return 100;}}
export function setVolume(v){try{localStorage.setItem('xp-volume',String(Math.max(0,Math.min(100,Number(v)||0))));}catch{}}
