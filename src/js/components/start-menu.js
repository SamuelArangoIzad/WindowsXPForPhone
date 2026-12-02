// G7.1.6 - hierarchical Start menu, local actions only.
import { resolveApplicationCommand } from '../core/application-registry.js';
import { openWindow } from '../core/window-manager.js';
import { xpAlert, xpPrompt } from '../services/dialogs.js';
import { fs } from '../services/filesystem.js';
export function initializeStartMenu() {
 const button=document.getElementById('start-button'),menu=document.getElementById('start-menu'),content=menu.querySelector('.menu-content');
 let serial=0;
 const groups=[];
 function collapse(entry){ entry.panel.hidden=true;entry.button.setAttribute('aria-expanded','false');for(const child of groups.filter(g=>g.parent===entry.panel))collapse(child); }
 function close(){menu.hidden=true;button.setAttribute('aria-expanded','false');groups.filter(g=>g.parent===content).forEach(collapse);}
 function action(label,icon,fn){const b=document.createElement('button');b.type='button';b.className='start-item';const img=document.createElement('img');img.src='./assets/icons/system/'+icon+'.svg';img.alt='';const span=document.createElement('span');span.textContent=label;b.append(img,span);b.addEventListener('click',()=>{close();button.focus();void fn();});return b;}
 function app(id,label,icon='file'){return action(label,icon,()=>openWindow(id));}
 function group(parent,label,icon,build){const b=document.createElement('button');b.type='button';b.className='start-category';b.setAttribute('aria-expanded','false');const img=document.createElement('img');img.src='./assets/icons/system/'+icon+'.svg';img.alt='';const span=document.createElement('span');span.textContent=label;const arrow=document.createElement('span');arrow.className='start-arrow';arrow.textContent='▸';arrow.setAttribute('aria-hidden','true');b.append(img,span,arrow);const panel=document.createElement('div');panel.className='start-submenu';panel.id='start98-sub-'+(++serial);panel.hidden=true;b.setAttribute('aria-controls',panel.id);const entry={button:b,panel,parent};groups.push(entry);parent.append(b,panel);build(panel);
 function expand(){groups.filter(g=>g.parent===parent&&g!==entry).forEach(collapse);panel.hidden=false;b.setAttribute('aria-expanded','true');}
 b.addEventListener('click',()=>{if(panel.hidden)expand();else collapse(entry);});
 b.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();expand();panel.querySelector('button:not(:disabled)')?.focus();}});return entry;}
 async function search(){const query=await xpPrompt('Nombre o fragmento del archivo:', '', 'Buscar archivos y carpetas');if(!query?.trim())return;const needle=query.trim().toLocaleLowerCase(),matches=[],seen=new Set();const stack=[{id:'root',path:'C:'}];while(stack.length){const {id,path}=stack.pop();if(seen.has(id))continue;seen.add(id);for(const x of fs.list(id)){const full=path+' / '+x.name;if(x.name.toLocaleLowerCase().includes(needle))matches.push(full);if(x.type==='folder')stack.push({id:x.id,path:full});}}await xpAlert(matches.length?matches.slice(0,30).join('\n')+(matches.length>30?'\n... '+matches.length+' resultados':''):'No se encontraron coincidencias.','Buscar archivos y carpetas');}
 async function run(){const input=await xpPrompt('Escriba un comando virtual: notepad, calc, mspaint, cmd, explorer, control, media, mines, solitaire, taskmgr o msinfo32.', '', 'Ejecutar');if(!input?.trim())return;const id=resolveApplicationCommand(input);if(id)openWindow(id);else await xpAlert('Comando virtual no reconocido. No se ejecutan programas del dispositivo.','Ejecutar');}
 content.replaceChildren();
 group(content,'Programas','folder',p=>{group(p,'Accesorios','folder',a=>a.append(app('notepad','Bloc de notas','notepad'),app('calculator','Calculadora'),app('paint','Paint','paint'),app('terminal','MS-DOS','computer')));group(p,'Juegos','folder',a=>a.append(app('mines','Buscaminas'),app('solitaire','Solitario')));group(p,'Multimedia','media',a=>a.append(app('media','Reproductor multimedia','media')));p.append(app('computer','Mi PC','computer'));});
 group(content,'Documentos','folder',p=>p.append(app('documents','Mis documentos','folder'),app('recycle-bin','Papelera de reciclaje','bin-empty')));
 group(content,'Configuración','computer',p=>p.append(app('settings','Panel de control','computer'),app('task-manager','Administrador de tareas','computer'),app('system-diagnostics','Diagnóstico del sistema','computer')));
 group(content,'Buscar','folder',p=>p.append(action('Archivos y carpetas','file',search)));
 content.append(action('Ayuda','file',()=>xpAlert('Use Programas para abrir aplicaciones, Documentos para acceder a sus archivos y Ejecutar para comandos virtuales. El escritorio y los archivos se guardan en este navegador.','Ayuda de WindowsXPForPhone')),action('Ejecutar...','computer',run));
 button.addEventListener('click',()=>{if(menu.hidden){groups.filter(g=>g.parent===content).forEach(collapse);menu.hidden=false;button.setAttribute('aria-expanded','true');content.querySelector('button')?.focus();}else close();});
 document.addEventListener('click',e=>{if(!menu.contains(e.target)&&!button.contains(e.target))close();});
 document.addEventListener('keydown',e=>{if(menu.hidden)return;if(e.key==='Escape'){e.preventDefault();close();button.focus();return;}if(!menu.contains(e.target))return;if(e.key==='ArrowLeft'){const entry=groups.find(g=>g.panel===e.target.closest('.start-submenu'));if(entry){e.preventDefault();collapse(entry);entry.button.focus();}return;}if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){const visible=[...menu.querySelectorAll('button:not(:disabled)')].filter(b=>!b.closest('[hidden]')&&b.getClientRects().length);if(!visible.length)return;e.preventDefault();let i=visible.indexOf(e.target);i=e.key==='Home'?0:e.key==='End'?visible.length-1:(i+(e.key==='ArrowDown'?1:-1)+visible.length)%visible.length;visible[i].focus();}});
 menu.querySelector('#fullscreen-button').addEventListener('click',close);
}
