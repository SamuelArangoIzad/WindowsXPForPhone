import {playSound} from '../services/audio.js';
import {xpConfirm,xpPrompt,xpAlert,xpError} from '../services/dialogs.js';
import { openWindow, windowCommand98, canArrange98, arrangeWindows98 } from '../core/window-manager.js';
import { fs } from '../services/filesystem.js';

export function initializeContextMenu() {
    const desktop = document.getElementById('desktop');
    const menu = document.createElement('div');
    menu.id = 'classic-context-menu';
    menu.setAttribute('role','menu');
    menu.hidden = true;
    desktop.append(menu);
    let previousFocus = null;
    let hold = null, suppressUntil = 0, suppressedTarget = null, lastTap = null, touchClick = null;
    function close(restore=false) {
        if(menu.hidden) return;
        menu.hidden=true;
        if(restore && previousFocus?.isConnected) previousFocus.focus();
    }
    function show(items,x,y,target) {
        previousFocus=target.closest('button') || document.activeElement;
        menu.replaceChildren();
        for(const [label,action,disabled] of items) {
            if(!label){const hr=document.createElement('hr');menu.append(hr);continue;}
            const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.textContent=label;b.disabled=Boolean(disabled);
            b.addEventListener('click',async()=>{close();try{await action();}catch(err){await xpError(err.message);}});menu.append(b);
        }
        const start=document.getElementById('start-menu');start.hidden=true;
        document.getElementById('start-button').setAttribute('aria-expanded','false');
        menu.hidden=false;
        const rect=desktop.getBoundingClientRect();
        menu.style.left=Math.max(0,Math.min(x-rect.left,desktop.clientWidth-menu.offsetWidth))+'px';
        menu.style.top=Math.max(0,Math.min(y-rect.top,desktop.clientHeight-menu.offsetHeight))+'px';
        menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    }
    function choices(target) {
        if(!target?.closest || !desktop.contains(target))return null;
        const title=target.closest('.window-titlebar');
        if(title){const win=title.closest('.classic-window');return [['Restaurar',()=>windowCommand98(win,'restore'),!win.classList.contains('maximized')],['Minimizar',()=>windowCommand98(win,'minimize')],['Maximizar',()=>windowCommand98(win,'maximize'),win.classList.contains('maximized')],['',null],['Cerrar',()=>windowCommand98(win,'close')]];}
        if(target.closest('#taskbar-apps,#arrange-windows98') || target.id==='taskbar')return [['Ventanas en cascada',()=>arrangeWindows98('cascade'),!canArrange98('cascade')],['Mosaico horizontal',()=>arrangeWindows98('horizontal'),!canArrange98('horizontal')],['Mosaico vertical',()=>arrangeWindows98('vertical'),!canArrange98('vertical')]];
        const icon=target.closest('.desktop-icon');
        if(icon){const id=icon.dataset.app;const items=[['Abrir',()=>openWindow(id)]];
            if(icon.dataset.desktop98Id?.startsWith('custom-'))items.push(['Eliminar acceso directo',()=>desktop.dispatchEvent(new CustomEvent('desktop98-remove',{detail:icon}))]);
            if(id==='recycle-bin')items.push(['Vaciar papelera',async()=>{if(await xpConfirm('Eliminar definitivamente todos los elementos de la papelera virtual?')){const had=fs.trash().length>0;fs.empty();if(had)void playSound('empty');}},!fs.trash().length]);
            return items;
        }
        const item=target.closest('.folder-item');
        const area=target.closest('.explorer98-items');
        const win=(item||area)?.closest('.classic-window');
        if(win && ['computer','documents','recycle-bin'].includes(win.dataset.app)) {
            if(item)item.click();
            const trash=win.dataset.app==='recycle-bin';
            const labels=item?(trash?['Restaurar','Eliminar','','Propiedades']:['Abrir','','Cortar','Copiar','Pegar','','Cambiar nombre','Eliminar','','Propiedades']):(trash?['Vaciar papelera']:['Nueva carpeta','Nuevo TXT','','Pegar','','Vista: iconos','Lista','Detalles']);
            return labels.map(label=>{if(!label)return ['',null];const b=[...win.querySelectorAll('.explorer-tools button')].find(x=>x.textContent===label);return [label,()=>{if(b?.isConnected)b.click();},!b||b.disabled];});
        }
        if(target===desktop || target.closest('.desktop-icons') && !icon || target.id==='window-layer') {
            return [['Organizar iconos',()=>desktop.dispatchEvent(new Event('desktop98-arrange'))],['Nuevo acceso directo',()=>desktop.dispatchEvent(new Event('desktop98-create'))],['Actualizar',()=>{window.dispatchEvent(new Event('virtual-fs-change'));desktop.dispatchEvent(new Event('desktop98-refresh'));}],['',null],['Nueva carpeta en Mis documentos',async()=>{const name=await xpPrompt('Nombre de carpeta');if(name)fs.create('docs',name,'folder');}],['Nuevo documento TXT',async()=>{const name=await xpPrompt('Nombre del documento','Nuevo.txt');if(name)fs.create('docs',name,'file');}],['',null],['Propiedades',()=>openWindow('settings')]];
        }
        return null;
    }
    document.getElementById('arrange-windows98')?.addEventListener('click',e=>{const r=e.currentTarget.getBoundingClientRect();show(choices(e.currentTarget),r.left,r.top-110,e.currentTarget);});
    desktop.addEventListener('contextmenu',ev=>{if(performance.now()<suppressUntil && suppressedTarget?.contains(ev.target)){ev.preventDefault();return;} const items=choices(ev.target);if(!items)return;ev.preventDefault();show(items,ev.clientX,ev.clientY,ev.target);});
    desktop.addEventListener('pointerdown',ev=>{
        if(ev.pointerType==='mouse'||ev.button!==0||!ev.isPrimary||!ev.target.closest('.desktop-icon,.folder-item')&&ev.target!==desktop)return;
        cancel();
        const target=ev.target,x=ev.clientX,y=ev.clientY;
        touchClick={target:target.closest('.desktop-icon,.folder-item'),time:performance.now()};
        hold={x,y,id:ev.pointerId,timer:setTimeout(()=>{hold=null;const items=choices(target);if(items){suppressedTarget=target.closest('.desktop-icon,.folder-item') || target; suppressUntil=performance.now()+1000;lastTap=null;show(items,x,y,target);}},550)};
    });
    function cancel(){if(hold){clearTimeout(hold.timer);hold=null;}}
    desktop.addEventListener('pointermove',ev=>{if(hold&&ev.pointerId===hold.id&&Math.hypot(ev.clientX-hold.x,ev.clientY-hold.y)>10)cancel();});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,cancel);
    desktop.addEventListener('pointerdown',ev=>{
        if(ev.pointerType==='mouse'){touchClick=null;lastTap=null;}
        if(!ev.isPrimary){cancel();touchClick=null;lastTap=null;}
    },true);
    desktop.addEventListener('pointermove',ev=>{if(hold && Math.hypot(ev.clientX-hold.x,ev.clientY-hold.y)>10){touchClick=null;lastTap=null;}},true);
    desktop.addEventListener('pointercancel',()=>{touchClick=null;lastTap=null;});
    desktop.addEventListener('click',ev=>{
        if(!ev.isTrusted)return;
        const now=performance.now();
        const icon=ev.target.closest('.desktop-icon,.folder-item');
        if(now<suppressUntil && suppressedTarget?.contains(ev.target) && !menu.contains(ev.target)){
            ev.preventDefault();ev.stopImmediatePropagation();suppressUntil=0;touchClick=null;return;
        }
        if(!icon || !touchClick || touchClick.target!==icon || now-touchClick.time>1500)return;
        touchClick=null;
        const double=lastTap?.target===icon && now-lastTap.time<400;
        lastTap=double?null:{target:icon,time:now};
        if(icon.matches('.desktop-icon')){
            desktop.querySelectorAll('.desktop-icon.xp-touch-selected').forEach(x=>x.classList.remove('xp-touch-selected'));
            icon.classList.add('xp-touch-selected');
            if(!double){ev.preventDefault();ev.stopImmediatePropagation();}
        }else if(double){
            ev.preventDefault();ev.stopImmediatePropagation();
            icon.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,cancelable:true}));
        }
        icon.dataset.xpTouchAt=String(now);
    },true);
    desktop.addEventListener('dblclick',ev=>{
        const icon=ev.target.closest('.desktop-icon,.folder-item');
        if(ev.isTrusted && icon && performance.now()-Number(icon.dataset.xpTouchAt||-10000)<500){ev.preventDefault();ev.stopImmediatePropagation();}
    },true);
    document.addEventListener('pointerdown',ev=>{if(!menu.contains(ev.target))close();},true);
    document.addEventListener('keydown',ev=>{
        if(document.querySelector('dialog[open]')){close();return;}
        if(ev.key==='Escape'){close(true);return;}
        if(ev.key==='ContextMenu'||ev.shiftKey&&ev.key==='F10'){const t=document.activeElement;const items=choices(t);if(items){ev.preventDefault();const r=t.getBoundingClientRect();show(items,r.left,r.bottom,t);}}
        if(!menu.hidden&&['ArrowDown','ArrowUp','Home','End'].includes(ev.key)){ev.preventDefault();const bs=[...menu.querySelectorAll('button:not(:disabled)')];const i=bs.indexOf(document.activeElement);bs[ev.key==='Home'?0:ev.key==='End'?bs.length-1:(i+(ev.key==='ArrowDown'?1:-1)+bs.length)%bs.length]?.focus();}
    });
    window.addEventListener('resize',()=>close());
}
