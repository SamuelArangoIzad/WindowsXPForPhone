// G3.5 - Classic Start menu
import { openWindow } from '../core/window-manager.js';
export function initializeStartMenu() {
    const button = document.getElementById('start-button');
    const menu = document.getElementById('start-menu');
    const content = menu.querySelector('.menu-content');
    const original = new Map([...content.querySelectorAll('[data-app]')].map(b=>[b.dataset.app,b]));
    function collapse() { for(const b of content.querySelectorAll('.start-category')) { b.setAttribute('aria-expanded','false'); b.nextElementSibling.hidden=true; } }
    function close() { menu.hidden=true; button.setAttribute('aria-expanded','false'); collapse(); }
    function item(id,label,icon) {
        const b=original.get(id)||document.createElement('button');
        b.type='button'; b.removeAttribute('data-app'); b.className='start-item';
        const img=document.createElement('img');img.src='./assets/icons/system/'+icon+'.svg';img.alt='';
        const span=document.createElement('span');span.textContent=label;b.replaceChildren(img,span);
        b.addEventListener('click',()=>{close();openWindow(id);});return b;
    }
    function group(label,icon,items) {
        const b=document.createElement('button');b.type='button';b.className='start-category';b.setAttribute('aria-expanded','false');
        const img=document.createElement('img');img.src='./assets/icons/system/'+icon+'.svg';img.alt='';
        const text=document.createElement('span');text.textContent=label;
        const arrow=document.createElement('span');arrow.className='start-arrow';arrow.textContent='▸';b.append(img,text,arrow);
        const panel=document.createElement('div');panel.className='start-submenu';panel.hidden=true;panel.append(...items);
        b.addEventListener('click',()=>{const show=panel.hidden;collapse();panel.hidden=!show;b.setAttribute('aria-expanded',String(show));});
        content.append(b,panel);
    }
    content.replaceChildren();
    group('Programas','folder',[item('notepad','Bloc de notas','notepad'),item('calculator','Calculadora','file'),item('paint','Paint','paint'),item('terminal','Símbolo del sistema','computer')]);
    group('Juegos','folder',[item('mines','Buscaminas','file'),item('solitaire','Solitario','file')]);
    content.append(item('media','Reproductor multimedia','media'));
    group('Documentos','folder',[item('documents','Mis documentos','folder')]);
    group('Configuración','computer',[item('settings','Panel de control','computer')]);
    content.append(item('computer','Mi PC','computer'),item('recycle-bin','Papelera de reciclaje','bin-empty'));
    button.addEventListener('click',()=>{if(menu.hidden){collapse();menu.hidden=false;button.setAttribute('aria-expanded','true');}else close();});
    document.addEventListener('click',e=>{if(!menu.contains(e.target)&&!button.contains(e.target))close();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();button.focus();}});
    menu.querySelector('#fullscreen-button').addEventListener('click',close);
}
