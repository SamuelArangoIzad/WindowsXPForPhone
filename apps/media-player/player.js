import { onUnmount } from "../../src/js/services/lifecycle.js";
// G3.15: reproductor local, sin transferencia de archivos
export function mountMediaPlayer(content){
 content.classList.add('retro-media');content.replaceChildren();
 const win=content.closest('.classic-window');
 const el=(tag,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;return n;};
 const button=(label,fn)=>{const b=el('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);return b;};
 const input=el('input');input.type='file';input.accept='audio/*,video/*';input.multiple=true;input.hidden=true;
 const video=el('video','media-screen');video.playsInline=true;video.preload='metadata';
 const status=el('div','media-status'),list=el('select','media-list');list.size=4;list.setAttribute('aria-label','Lista de reproduccion');
 const progress=el('input');progress.type='range';progress.min='0';progress.max='1000';progress.value='0';progress.setAttribute('aria-label','Progreso');
 const volume=el('input');volume.type='range';volume.min='0';volume.max='1';volume.step='.05';volume.value='.7';volume.setAttribute('aria-label','Volumen');video.volume=.7;
 const time=el('span');const toolbar=el('div','media-controls');let files=[],current=-1,url=null,disposed=false;
 const fmt=n=>Number.isFinite(n)?`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`:'--:--';
 function update(){const d=video.duration;progress.disabled=!Number.isFinite(d)||d<=0;progress.value=progress.disabled?0:Math.round(video.currentTime/d*1000);time.textContent=fmt(video.currentTime)+' / '+fmt(d);}
 function release(){video.pause();video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);url=null;}
 function refresh(){list.replaceChildren();files.forEach((f,i)=>{const opt=el('option');opt.value=String(i);opt.textContent=f.name;list.append(opt);});list.selectedIndex=current;}
 async function play(){if(current<0){if(files.length)load(0);else status.textContent='Seleccione archivos primero.';return;}try{await video.play();}catch(e){if(!disposed)status.textContent='No se pudo reproducir. Verifique el formato o pulse Reproducir.';}}
 function load(i){if(i<0||i>=files.length)return;release();current=i;url=URL.createObjectURL(files[i]);video.src=url;video.hidden=files[i].type.startsWith('audio/');status.textContent=files[i].name;refresh();play();}
 input.addEventListener('change',()=>{const added=Array.from(input.files);input.value='';if(!added.length)return;files.push(...added);refresh();if(current<0)load(0);});
 list.addEventListener('change',()=>load(list.selectedIndex));
 toolbar.append(button('Abrir archivos',()=>input.click()),button('Anterior',()=>load(Math.max(0,current-1))),button('Reproducir',play),button('Pausa',()=>video.pause()),button('Detener',()=>{video.pause();if(Number.isFinite(video.duration))video.currentTime=0;}),button('Siguiente',()=>load(current+1)),button('Quitar',()=>{const i=list.selectedIndex;if(i<0)return;if(i===current){release();current=-1;video.hidden=false;status.textContent='Seleccione un archivo.';}else if(i<current)current--;files.splice(i,1);refresh();update();}));
 const mute=button('Silencio',()=>{video.muted=!video.muted;mute.textContent=video.muted?'Activar sonido':'Silencio';});
 const volrow=el('div','media-controls');const label=el('span');label.textContent='Volumen';volrow.append(label,volume,mute);
 volume.addEventListener('input',()=>video.volume=Number(volume.value));progress.addEventListener('input',()=>{if(Number.isFinite(video.duration))video.currentTime=Number(progress.value)/1000*video.duration;});
 for(const ev of ['timeupdate','loadedmetadata','durationchange','emptied'])video.addEventListener(ev,update);
 video.addEventListener('ended',()=>{if(current+1<files.length)load(current+1);else status.textContent='Reproduccion finalizada.';});
 video.addEventListener('error',()=>{if(url)status.textContent='Formato no compatible o archivo dañado.';});
 status.textContent='Seleccione archivos locales.';status.setAttribute('role','status');
 const heading=el('div','media-heading');heading.textContent='Reproductor multimedia';const seek=el('div','media-seek');seek.append(progress,time);content.append(input,heading,video,status,seek,toolbar,volrow,list);update();
 onUnmount(content,()=>{disposed=true;release();files.length=0;current=-1;});
}
