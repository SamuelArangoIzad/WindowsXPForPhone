export function createCalculator() {
 let display='0', left=null, op=null, fresh=true, memory=0, lastOp=null, lastRight=null;
 const number=()=>Number(display);
 const show=n=>{display=Number.isFinite(n)?String(Number(n.toPrecision(12))):'Error';};
 const calculate=(a,b,o)=>({'+':()=>a+b,'-':()=>a-b,'*':()=>a*b,'/':()=>a/b}[o]());
 function press(k){
  if(k==='C'){display='0';left=null;op=null;lastOp=null;lastRight=null;fresh=true;return;}
  if(k==='MC'){memory=0;return;}
  if(k==='MR'){show(memory);fresh=true;return;}
  if(display==='Error'){if(k==='CE'||/^\d$/.test(k)||k==='.')press('C');else return;}
  if(k==='M+'||k==='MS'){const v=k==='MS'?number():memory+number();if(Number.isFinite(v))memory=v;return;}
  if(k==='CE'){display='0';fresh=true;return;}
  if(/^\d$/.test(k)||k==='.'){if(fresh){display='0';fresh=false;}if(k==='.' ){if(!display.includes('.'))display+='.';}else if(display.length<15){display=display==='0'?k:display+k;}return;}
  if(k==='Backspace'){if(!fresh)display=display.slice(0,-1);if(!display||display==='-')display='0';return;}
  if(k==='+/-'){show(-number());return;}
  if(k==='sqrt'||k==='1/x'||k==='%'){const n=number();show(k==='sqrt'?Math.sqrt(n):k==='1/x'?1/n:((op==='+'||op==='-')&&left!==null?left*n/100:n/100));fresh=false;return;}
  if(['+','-','*','/'].includes(k)){if(op&&!fresh)show(calculate(left,number(),op));if(display==='Error'){left=null;op=null;return;}left=number();op=k;fresh=true;lastOp=null;return;}
  if(k==='='){if(op){lastRight=number();lastOp=op;show(calculate(left,lastRight,op));left=null;op=null;}else if(lastOp)show(calculate(number(),lastRight,lastOp));fresh=true;}
 }
 return {press,get display(){return display;},get memory(){return memory;}};
}
export function mountCalculator(content){
 const calc=createCalculator();content.classList.add('calculator-content');content.replaceChildren();content.tabIndex=0;
 const screen=document.createElement('output');screen.className='calc-display';screen.setAttribute('aria-live','polite');
 const mem=document.createElement('span');mem.className='calc-memory';
 const keys=document.createElement('div');keys.className='calc-grid';
 const buttons=['MC','MR','MS','M+','Backspace','CE','C','+/-','7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+','sqrt','%','1/x'];
 const refresh=()=>{screen.textContent=calc.display;mem.textContent=calc.memory!==0?'M':'';};
 const run=k=>{calc.press(k);refresh();};
 for(const k of buttons){const b=document.createElement('button');b.type='button';b.textContent=({'Backspace':'←','sqrt':'√','*':'×','/':'÷'}[k]||k);b.setAttribute('aria-label',k);if(!/^\d$/.test(k)&&k!=='.')b.className='calc-function';b.addEventListener('click',()=>run(k));keys.append(b);}
 content.append(screen,mem,keys);refresh();
 content.addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&['Enter',' '].includes(e.key))return;const k=({Enter:'=',Escape:'C',Delete:'CE',',':'.'}[e.key]||e.key);if(buttons.includes(k)){e.preventDefault();e.stopPropagation();run(k);}});
}
