const KEY = "windowsxpforphone.fs.v1";
const seed = () => [
 {id:"docs",parent:"root",name:"Mis documentos",type:"folder"},
 ...["Windows","Archivos de programa","Usuarios"].map((name,i)=>({id:"sys"+i,parent:"root",name,type:"folder"})),
 ...["Imagenes","Musica","Videos"].map((name,i)=>({id:"media"+i,parent:"docs",name,type:"folder"})),
 {id:"welcome",parent:"docs",name:"Bienvenida.txt",type:"file",text:"Bienvenido a WindowsXPForPhone. Puedes editar o eliminar este documento virtual."}
];
let records;
try { const raw=localStorage.getItem(KEY); records=raw===null?seed():JSON.parse(raw); if(!Array.isArray(records)) throw Error("Datos invalidos"); } catch(e) { console.error(e); records=seed(); }
const get=id=>records.find(x=>x.id===id);
function change(fn){const old=structuredClone(records);try{fn();localStorage.setItem(KEY,JSON.stringify(records));}catch(e){records=old;throw e;}window.dispatchEvent(new Event("virtual-fs-change"));}
function validName(name,parent,except){name=name.trim();if(!name||/[\\/:*?"<>|]/.test(name)||name.length>100||name==='.'||name==='..')throw Error("Nombre invalido");if(records.some(x=>x.parent===parent&&!x.deleted&&x.id!==except&&x.name.toLowerCase()===name.toLowerCase()))throw Error("Ya existe ese nombre");return name;}
export const fs={
 transfer(id,dest,copy=false){
  const x=get(id); if(!x||x.deleted)throw Error('Elemento no disponible');
  const seen=new Set(); let p=dest;
  while(p!=='root'){const a=get(p);if(!a||a.deleted||a.type!=='folder'||seen.has(p)||p===id)throw Error('Destino no valido');seen.add(p);p=a.parent;}
  if(!copy&&x.parent===dest)return id;
  validName(x.name,dest,copy?null:id);
  if(!copy){change(()=>{x.parent=dest;});return id;}
  const nodes=structuredClone(records), visited=new Set();
  const clone=(item,parent)=>{if(visited.has(item.id))throw Error('Ciclo de carpetas');visited.add(item.id);const fresh=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random();records.push({...item,id:fresh,parent});if(item.type==='folder')for(const child of nodes.filter(a=>a.parent===item.id&&!a.deleted))clone(child,fresh);return fresh;};
  let result;change(()=>{result=clone(x,dest);});return result;
 },
 rename(id,name){change(()=>{const x=get(id);if(!x||x.deleted)throw Error("Elemento no disponible");x.name=validName(name,x.parent,id);});},
 get, list:parent=>records.filter(x=>x.parent===parent&&!x.deleted), trash:()=>records.filter(x=>x.deleted),
 create(parent,name,type){if(parent!=="root"&&(!get(parent)||get(parent).type!=="folder"||get(parent).deleted))throw Error("Carpeta no disponible");name=validName(name,parent);const id=globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random();change(()=>records.push({id,parent,name,type,text:""}));return id;},
 save(id,text){change(()=>{const x=get(id);if(!x||x.deleted||x.type!=="file")throw Error("Archivo no disponible");x.text=text;});},
 remove(id){change(()=>{const x=get(id);if(!x||x.deleted)throw Error("Elemento no disponible");x.deleted=true;x.deletedAt=new Date().toISOString();});},
 restore(id){change(()=>{const x=get(id);if(!x?.deleted)throw Error("Elemento no disponible");let p=x.parent;while(p!=="root"){const a=get(p);if(!a||a.deleted){x.parent="root";break;}p=a.parent;}validName(x.name,x.parent,x.id);delete x.deleted;delete x.deletedAt;});},
 purge(id){change(()=>{if(!get(id)?.deleted)throw Error("Elemento no disponible");const ids=new Set([id]);let n;do{n=ids.size;records.forEach(x=>{if(ids.has(x.parent))ids.add(x.id);});}while(n!==ids.size);records=records.filter(x=>!ids.has(x.id));});},
 empty(){change(()=>{const ids=new Set(records.filter(x=>x.deleted).map(x=>x.id));let n;do{n=ids.size;records.forEach(x=>{if(ids.has(x.parent))ids.add(x.id);});}while(n!==ids.size);records=records.filter(x=>!ids.has(x.id));});}
};
