import {xpConfirm,xpPrompt,xpAlert} from '../../src/js/services/dialogs.js';
export function mountPaint(content) {
 const win=content.closest('.classic-window');
 content.classList.add('paint-content'); content.replaceChildren();
 const canvas=document.createElement('canvas'); canvas.width=640; canvas.height=480; canvas.tabIndex=0; canvas.setAttribute('aria-label','Lienzo de dibujo');
 const ctx=canvas.getContext('2d');
 const status=t=>win.querySelector('.window-status').textContent=t;
 const bar=document.createElement('div');bar.className='paint-bar';
 const tools=document.createElement('div');tools.className='paint-tools';
 const palette=document.createElement('div');palette.className='paint-palette';
 let tool='pen',color='#000000',size=3,drag=null,history=[],redo=[],dirty=false;
 win.hasUnsavedChanges98=()=>dirty||drag!==null;
 function snapshot(){return ctx.getImageData(0,0,canvas.width,canvas.height);}
 function remember(image){history.push(image);if(history.length>16)history.shift();redo=[];dirty=true;}
 function clear(){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);}
 function button(parent,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b;}
 function undo(){if(drag||!history.length)return;redo.push(snapshot());ctx.putImageData(history.pop(),0,0);dirty=true;status('Deshacer');}
 function redoAction(){if(drag||!redo.length)return;history.push(snapshot());ctx.putImageData(redo.pop(),0,0);dirty=true;status('Rehacer');}
 button(bar,'Nuevo',async()=>{if(drag)return;if(dirty&&!await xpConfirm('Descartar el dibujo actual?'))return;clear();history=[];redo=[];dirty=false;status('Lienzo nuevo');});
 button(bar,'Deshacer',undo);button(bar,'Rehacer',redoAction);
 button(bar,'Exportar PNG',()=>{canvas.toBlob(blob=>{if(!blob){status('No se pudo exportar');return;}const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Dibujo.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('PNG generado');},'image/png');});
 const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';input.hidden=true;content.append(input);
 button(bar,'Abrir imagen',async()=>{if(!drag&&(!dirty||await xpConfirm('Reemplazar el dibujo actual?')))input.click();});
 input.onchange=async()=>{const file=input.files[0];input.value='';if(!file)return;try{const image=await createImageBitmap(file);if(drag){image.close();return;}remember(snapshot());clear();const scale=Math.min(canvas.width/image.width,canvas.height/image.height);ctx.drawImage(image,0,0,image.width*scale,image.height*scale);image.close();status('Imagen importada');}catch(e){status('No se pudo abrir la imagen');}};
 for(const [id,label] of [['pen','Lápiz'],['brush','Pincel'],['eraser','Borrador'],['line','Línea'],['rect','Rectángulo'],['ellipse','Elipse']]){const b=button(tools,label,()=>{if(drag)return;tool=id;tools.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));status(label);});b.setAttribute('aria-pressed',String(id===tool));}
 const width=document.createElement('select');width.setAttribute('aria-label','Grosor');for(const n of [1,3,5,10,20]){const o=document.createElement('option');o.value=n;o.textContent=n+' px';width.append(o);}width.value='3';width.onchange=()=>size=Number(width.value);tools.append(width);
 const picker=document.createElement('input');picker.type='color';picker.value=color;picker.setAttribute('aria-label','Color personalizado');picker.oninput=()=>color=picker.value;palette.append(picker);
 for(const hex of ['#000000','#ffffff','#808080','#c0c0c0','#800000','#ff0000','#808000','#ffff00','#008000','#00ff00','#008080','#00ffff','#000080','#0000ff','#800080','#ff00ff']){const b=button(palette,'',()=>{color=hex;picker.value=hex;});b.style.background=hex;b.title=hex;b.setAttribute('aria-label','Color '+hex);}
 const area=document.createElement('div');area.className='paint-area';area.append(canvas);content.append(bar,tools,area,palette);clear();status('640 × 480 píxeles');
 function point(e){const r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(canvas.width,(e.clientX-r.left)*canvas.width/r.width)),y:Math.max(0,Math.min(canvas.height,(e.clientY-r.top)*canvas.height/r.height))};}
 function stroke(a,b){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();if(a.x===b.x&&a.y===b.y){ctx.beginPath();ctx.arc(a.x,a.y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();}}
 function draw(p){const d=drag;ctx.strokeStyle=ctx.fillStyle=d.tool==='eraser'?'#ffffff':d.color;ctx.lineWidth=d.tool==='brush'?d.size*2:d.tool==='eraser'?d.size*3:d.size;ctx.lineCap='round';ctx.lineJoin='round';if(['pen','brush','eraser'].includes(d.tool)){stroke(d.last,p);d.last=p;return;}ctx.putImageData(d.before,0,0);const a=d.start;ctx.beginPath();if(d.tool==='line'){stroke(a,p);}else if(d.tool==='rect'){ctx.strokeRect(a.x,a.y,p.x-a.x,p.y-a.y);}else{ctx.ellipse((a.x+p.x)/2,(a.y+p.y)/2,Math.abs(p.x-a.x)/2,Math.abs(p.y-a.y)/2,0,0,Math.PI*2);ctx.stroke();}}
 canvas.addEventListener('pointerdown',e=>{if(drag||e.button!==0)return;e.preventDefault();canvas.focus();const p=point(e);drag={id:e.pointerId,start:p,last:p,before:snapshot(),tool,color,size};canvas.setPointerCapture(e.pointerId);draw(p);});
 canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)draw(point(e));});
 canvas.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;draw(point(e));remember(drag.before);drag=null;status('Dibujo modificado');});
 function cancel(e){if(drag?.id===e.pointerId){ctx.putImageData(drag.before,0,0);drag=null;}}
 canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('lostpointercapture',cancel);
 content.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();if(e.key.toLowerCase()==='y'||e.shiftKey)redoAction();else undo();}});
 const close=win.querySelector('[data-action="close"]');let approved=false;close.addEventListener('click',async e=>{if(!dirty||approved)return;e.preventDefault();e.stopImmediatePropagation();if(await xpConfirm('Cerrar Paint y descartar el lienzo? Exporte PNG para conservarlo.')){approved=true;close.click();approved=false;}},true);
}
