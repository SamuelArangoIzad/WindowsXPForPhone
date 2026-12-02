import {fs} from '../../src/js/services/filesystem.js';
import {xpConfirm} from '../../src/js/services/dialogs.js';
export function createShell(confirmAction=async()=>false){
 let cwd='root';
 const live=id=>{const seen=new Set();while(id!=='root'){if(seen.has(id))return false;seen.add(id);const x=fs.get(id);if(!x||x.deleted||x.type!=='folder')return false;id=x.parent;}return true;};
 const path=()=>{if(!live(cwd))cwd='root';let id=cwd,parts=[];while(id!=='root'){const x=fs.get(id);parts.unshift(x.name);id=x.parent;}return 'C:\\'+parts.join('\\');};
 function resolve(arg){let id=cwd;let p=arg.replace(/\//g,'\\');if(/^C:/i.test(p)){p=p.slice(2);id='root';}if(p.startsWith('\\'))id='root';for(const part of p.split('\\').filter(Boolean)){if(part==='.')continue;if(part==='..'){id=fs.get(id)?.parent||'root';continue;}const x=fs.list(id).find(x=>x.name.toLowerCase()===part.toLowerCase());if(!x)throw Error('Ruta no encontrada: '+part);id=x.id;}return id;}
 function target(arg){if(!arg)throw Error('Indique un nombre.');const p=arg.replace(/\//g,'\\');const i=p.lastIndexOf('\\');const parent=i>=0?resolve(p.slice(0,i+1)):cwd;const name=p.slice(i+1);if(!live(parent))throw Error('Carpeta no disponible.');return [parent,name];}
 async function run(line){path();const m=line.trim().match(/^(\S+)(?:\s+(.*))?$/);if(!m)return '';const cmd=m[1].toUpperCase();const arg=(m[2]||'').trim().replace(/^"(.*)"$/,'$1');switch(cmd){
 case 'HELP':return 'DIR  CD  CLS  HELP  MKDIR (MD)  TYPE  DEL  VER\nDATE  TIME  ECHO  TREE  TRASH  RESTORE\nUse comillas para nombres con espacios. DEL mueve archivos a la papelera.';
 case 'VER':return 'WindowsXPForPhone [Version 0.1.0 - MS-DOS virtual]';
 case 'DATE':return new Date().toLocaleDateString('es-CO');case 'TIME':return new Date().toLocaleTimeString('es-CO');case 'ECHO':return arg;
 case 'CD':if(!arg)return path();{const id=resolve(arg);if(!live(id))throw Error('No es una carpeta disponible.');cwd=id;return '';}
 case 'DIR':{const id=arg?resolve(arg):cwd;if(!live(id))throw Error('No es una carpeta.');const rows=fs.list(id);return rows.map(x=>(x.type==='folder'?'<DIR>    ':'         ')+x.name).join('\n')+'\n'+rows.length+' objeto(s)';}
 case 'MD':case 'MKDIR':{const [p,n]=target(arg);fs.create(p,n,'folder');return 'Carpeta creada.';}
 case 'TYPE':{if(!arg)throw Error('Indique un archivo.');const x=fs.get(resolve(arg));if(!x||x.deleted||x.type!=='file')throw Error('No es un archivo.');return x.text||'';}
 case 'DEL':{if(!arg)throw Error('Indique un archivo.');const x=fs.get(resolve(arg));if(!x||x.deleted||x.type!=='file')throw Error('DEL solo admite archivos.');if(await confirmAction('Mover '+x.name+' a la papelera?')){fs.remove(x.id);return 'Archivo eliminado.';}return 'Operacion cancelada.';}
 case 'TRASH':return fs.trash().map(x=>x.id+'  '+x.name).join('\n')||'Papelera vacia.';
 case 'RESTORE':{const rows=fs.trash().filter(x=>x.id===arg||x.name.toLowerCase()===arg.toLowerCase());if(rows.length!==1)throw Error('Indique un ID unico de TRASH.');fs.restore(rows[0].id);return 'Elemento restaurado.';}
 case 'TREE':{const id=arg?resolve(arg):cwd;if(!live(id))throw Error('No es una carpeta.');const out=[];function walk(p,depth){if(depth>20||out.length>500)return;for(const x of fs.list(p)){out.push('  '.repeat(depth)+x.name+(x.type==='folder'?'\\':''));if(x.type==='folder')walk(x.id,depth+1);}}walk(id,0);return out.join('\n')||'(vacio)';}
 default:return 'Comando no reconocido. Escriba HELP.';}}
 return {path,run};
}
export function mountTerminal(content){
 const shell=createShell(xpConfirm);content.classList.add('dos-content');content.replaceChildren();const log=document.createElement('pre');log.className='dos-log';log.setAttribute('role','log');const form=document.createElement('form');const prompt=document.createElement('label');const input=document.createElement('input');input.type='text';input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-label','Comando MS-DOS');const enter=document.createElement('button');enter.textContent='Enter';enter.type='submit';form.append(prompt,input,enter);content.append(log,form);let history=[],pos=0,busy=false;const write=t=>{log.textContent+=(t+'\n');if(log.textContent.length>50000)log.textContent=log.textContent.slice(-40000);log.scrollTop=log.scrollHeight;};const refresh=()=>prompt.textContent=shell.path()+'>';write('WindowsXPForPhone - MS-DOS virtual\nEscriba HELP para consultar comandos.\n');refresh();form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const line=input.value;input.value='';if(!line.trim())return;history.push(line);pos=history.length;busy=true;input.disabled=true;try{if(line.trim().toUpperCase()==='CLS')log.textContent='';else{write(shell.path()+'>'+line);const result=await shell.run(line);if(result)write(result);}}catch(e){write('Error: '+e.message);}finally{busy=false;input.disabled=false;refresh();input.focus();}});input.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();pos=Math.max(0,Math.min(history.length,pos+(e.key==='ArrowUp'?-1:1)));input.value=history[pos]||'';}});
}
