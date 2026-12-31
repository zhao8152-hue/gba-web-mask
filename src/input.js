// Shared keyboard ownership, independent input state for each console.
const instances = new Set();
let active;
const directions = ['up', 'down', 'left', 'right'];
const buttons = [...directions, 'a', 'b', 'l', 'r', 'start', 'select'];
const keys = {
  ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right',
  KeyW:'up', KeyS:'down', KeyA:'left', KeyD:'right',
  KeyZ:'a', Enter:'a', KeyX:'b', Escape:'b',
  KeyQ:'l', KeyE:'r', Space:'start', KeyI:'select', ShiftRight:'select'
};
const shortcuts = {KeyV:'styleBtn', KeyM:'sound', KeyH:'help', KeyF:'full', KeyG:'zoom'};

function activate(host) {
  if (active !== host) active?.releaseAll();
  active = host;
}

function bindInputs(host, signal) {
  const root = host.shadowRoot;
  const pad = root.getElementById('pad');
  const on = (target, type, fn, opts = {}) => target.addEventListener(type, fn, {...opts, signal});
  instances.add(host);
  if (!active) active = host;
  on(host,'focusin',()=>activate(host));
  // Keep Space and Enter available for the game after using the mouse.
  on(root.querySelector('nav'),'mousedown',e=>{
    if(e.button===0 && e.target.closest('button')) e.preventDefault();
  });
  on(host,'pointerdown',()=>activate(host),{capture:true});
  on(window,'keydown',e=>{
    if (host !== active || host.hasAttribute('no-keyboard') || host.suspended ||
        e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.defaultPrevented) return;
    const target=e.composedPath()[0];
    if (target.isContentEditable || target.closest?.('input,textarea,select,[role=textbox],dialog')) return;
    if (target.closest?.('button,a') && ['Enter','Space'].includes(e.code)) return;
    const key=keys[e.code], shortcut=shortcuts[e.code];
    if (!key && !shortcut) return;
    e.preventDefault();
    if (e.repeat) return;
    if (key) host.setInput('keyboard:'+e.code,key);
    else root.getElementById(shortcut).click();
  });
  on(window,'keyup',e=>host.setInput('keyboard:'+e.code,null));

  const id=e=>'pointer:'+e.pointerId;
  for (const el of root.querySelectorAll('[data-key]')) {
    on(el,'pointerdown',e=>{
      if (e.button!==0 || host.suspended) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      host.setInput(id(e),el.dataset.key);
    });
    for (const name of ['pointerup','pointercancel','lostpointercapture'])
      on(el,name,e=>host.setInput(id(e),null));
  }
  // Native keyboard activation and screen readers synthesize a click
  // without a preceding pointer sequence.
  on(root,'click',e=>{
    const el=e.target.closest('[data-key],[data-dir]');
    if (!el || e.detail || host.suspended) return;
    host.setInput('assist',el.dataset.key||el.dataset.dir);
    host.setInput('assist',null);
  });

  const vector=(x,y)=>Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up');
  let finger=null;
  function slide(e) {
    if (finger!==e.pointerId) return;
    const r=pad.getBoundingClientRect();
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    host.setInput(id(e),Math.hypot(x,y)>r.width*.13?vector(x,y):null);
  }
  on(pad,'pointerdown',e=>{
    if (e.button!==0 || finger!==null || host.suspended) return;
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    finger=e.pointerId;
    slide(e);
  });
  on(pad,'pointermove',slide);
  for (const name of ['pointerup','pointercancel','lostpointercapture']) on(pad,name,e=>{
    if (finger===e.pointerId) {finger=null;host.setInput(id(e),null);}
  });

  // Swipes are opt-in so games can own all LCD touches themselves.
  let swipe;
  const lcd=root.querySelector('.lcd');
  on(lcd,'pointerdown',e=>{
    if (!host.hasAttribute('swipe') || swipe || host.suspended || e.button!==0) return;
    lcd.setPointerCapture(e.pointerId);
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  on(lcd,'pointermove',e=>{
    if (swipe?.id!==e.pointerId) return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
    if (Math.hypot(dx,dy)<14) return;
    swipe.x=e.clientX;swipe.y=e.clientY;
    host.setInput(id(e),vector(dx,dy));
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) on(lcd,name,e=>{
    if (swipe?.id===e.pointerId) {swipe=null;host.setInput(id(e),null);}
  });
  on(host,'gba-pause',()=>{finger=null;swipe=null;});
  on(window,'blur',()=>{
    if(host.screen?.tagName==='IFRAME' && document.activeElement===host.screen) host.releaseAll();
    else host.block('blur',true);
  });
  on(window,'focus',()=>host.block('blur',false));
  on(document,'visibilitychange',()=>host.block('hidden',document.hidden));
  on(document,'fullscreenchange',()=>root.getElementById('full').setAttribute('aria-pressed',document.fullscreenElement===host));
  signal.addEventListener('abort',()=>{
    instances.delete(host);
    if (active===host) active=instances.values().next().value;
  },{once:true});
}
