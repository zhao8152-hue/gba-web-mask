const finishes = [
  ['purple','经典紫','#7060d8'],['clear','透明紫','#ac80eb'],
  ['ice','冰川蓝','#85cfee'],['pearl','珍珠白','#eeeefa'],['black','曜石黑','#343643']
];
const defaults = {skin:'purple',glass:68,frost:22,display:'lcd',motion:true,volume:68,muted:false};

function clean(input,base=defaults) {
  const next={...base};
  if (finishes.some(([key])=>key===input?.skin)) next.skin=input.skin;
  if (['lcd','hd'].includes(input?.display)) next.display=input.display;
  for(const key of ['glass','frost','volume']){
    if(Number.isFinite(input?.[key])) next[key]=Math.max(0,Math.min(100,Math.round(input[key])));
  }
  for(const key of ['motion','muted'])if(typeof input?.[key]==='boolean')next[key]=input[key];
  return next;
}

class GbaMask extends HTMLElement {
  #root=this.attachShadow({mode:'open'});
  #get=id=>this.#root.getElementById(id);
  #held=new Map();
  #blocks=new Set();
  #prefs={...defaults};
  #audio=keySound();
  #events;
  #initialized=false;
  #notice;
  #pad;
  #shell;
  #reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  #travel='';
  #battery=100;
  #zoom=false;

  constructor(){
    super();
    this.#root.innerHTML=markup;
    mountBoard(this.#root);
    // Indented markup supplies whitespace text nodes to the unnamed slot.
    // Only an actual element should replace the built-in canvas.
    const content=this.#root.querySelector('.lcd slot:not([name])');
    const fallback=this.#root.querySelector('.lcd canvas');
    const sync=()=>{
      fallback.hidden=content.assignedElements().length>0;
      content.hidden=!fallback.hidden;
    };
    content.addEventListener('slotchange',sync);
    sync();
    this.#pad=this.#get('pad');
    this.#shell=this.#root.querySelector('.console');
    for(const [key,name,color] of finishes){
      const btn=document.createElement('button');
      btn.textContent=name;
      btn.dataset.skin=key;
      btn.style.setProperty('--paint',color);
      btn.onclick=()=>this.configure({skin:key});
      this.#get('finishes').append(btn);
    }
    for(const el of this.#root.querySelectorAll('[data-display]'))
      el.onclick=()=>this.configure({display:el.dataset.display});
    for(const key of ['glass','frost','volume']){
      const el=this.#get(key);
      el.oninput=()=>this.configure({[key]:el.valueAsNumber});
    }
    this.#get('volume').onchange=()=>this.#click();
    this.#get('motion').onchange=e=>this.configure({motion:e.target.checked});
    this.#get('reset').onclick=()=>this.configure(defaults);
    this.#get('styleBtn').onclick=()=>this.openSettings();
    this.#get('help').onclick=()=>this.openHelp();
    this.#get('sound').onclick=()=>{
      this.configure({muted:!this.#prefs.muted});
      this.#click();
    };
    this.#get('zoom').onclick=()=>this.setZoom(!this.#zoom);
    this.#get('shrink').onclick=()=>this.setZoom(false);
    this.#get('full').onclick=async()=>{
      try{
        if(document.fullscreenElement===this)await document.exitFullscreen();
        else await this.requestFullscreen();
      }catch{this.notify('此浏览器不支持全屏');}
    };
    for(const [id,closers] of [['guide',['close']],['styles',['styleClose','done']]]){
      const dialog=this.#get(id);
      const close=()=>{dialog.close();this.block(id,false);};
      for(const name of closers)this.#get(name).onclick=close;
      dialog.onclick=e=>{
        if(e.target!==dialog)return;
        const r=dialog.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
      };
      dialog.onclose=()=>{if(!dialog.open)this.block(id,false);};
    }
  }

  connectedCallback(){
    if(this.#events)return;
    if(!this.#initialized){
      let saved;
      try {if(this.storageKey)saved=JSON.parse(localStorage.getItem(this.storageKey));}catch{}
      this.#prefs=clean(saved,this.#prefs);
      this.#initialized=true;
      this.#get('pad').dataset.tilt='';
      this.#get('battery').title='电量 100%';
      this.#root.querySelector('.lcd').classList.add('boot');
    }
    this.#apply();
    this.#events=new AbortController();
    bindInputs(this,this.#events.signal);
    this.#reduce.addEventListener('change',()=>this.#apply(),{signal:this.#events.signal});
    this.block('hidden',document.hidden);
  }
  disconnectedCallback(){
    this.releaseAll();
    this.#events?.abort();this.#events=null;
    this.#audio.close();
    for(const id of ['guide','styles'])if(this.#get(id).open)this.#get(id).close();
    for(const k of ['blur','hidden','guide','styles'])this.#blocks.delete(k);
    clearTimeout(this.#notice);this.#get('toast').hidden=true;
  }
  get storageKey(){return this.getAttribute('storage-key')||'';}
  get screen(){
    return this.#root.querySelector('slot[name=screen]').assignedElements()[0]||
      this.#root.querySelector('.lcd slot:not([name])').assignedElements()[0]||
      this.#root.querySelector('.lcd canvas');
  }
  get settings(){return {...this.#prefs};}
  get suspended(){return this.#blocks.size>0;}
  get pressed(){return [...new Set(this.#held.values())];}
  get battery(){return this.#battery;}
  get zoomed(){return this.#zoom;}
  isDown(key){return this.pressed.includes(key);}
  #emit(name,detail){
    this.dispatchEvent(new CustomEvent('gba-'+name,{detail,bubbles:true,composed:true}));
  }
  #click(){if(!this.hasAttribute('external-audio')&&!this.#prefs.muted)this.#audio.play(this.#prefs.volume);}

  configure(changes){
    this.#prefs=clean(changes,this.#prefs);
    this.#apply();
    try{if(this.storageKey)localStorage.setItem(this.storageKey,JSON.stringify(this.#prefs));}catch{}
    this.#emit('settings',this.settings);
  }
  #apply(){
    const s=this.#prefs, shell=this.#shell, f=s.frost/100;
    shell.dataset.shell=s.skin;
    shell.style.setProperty('--board',s.glass*.0087);
    shell.style.setProperty('--gloss',1-.91*f);
    shell.style.setProperty('--grain',.145*f);
    shell.style.setProperty('--haze',.105*f);
    this.#get('boardBlur').setAttribute('stdDeviation',(3.25*f*f).toFixed(3));
    shell.classList.toggle('lit',s.glass>=53);
    shell.classList.toggle('hd',s.display==='hd');
    shell.classList.toggle('still',!s.motion||this.#reduce.matches);
    for(const el of this.#root.querySelectorAll('[data-skin]'))el.setAttribute('aria-pressed',s.skin===el.dataset.skin);
    for(const el of this.#root.querySelectorAll('[data-display]'))el.setAttribute('aria-pressed',s.display===el.dataset.display);
    for(const [id,out] of [['glass','percent'],['frost','frostPercent'],['volume','vol']]){
      this.#get(id).value=s[id];
      this.#get(out).textContent=s[id]+'%';
    }
    this.#get('motion').checked=s.motion;
    const sound=this.#get('sound');
    sound.setAttribute('aria-pressed',!s.muted);
    const label=this.hasAttribute('external-audio')?'声音':'按键音';
    sound.setAttribute('aria-label',label);
    sound.title=(s.muted?'打开':'关闭')+label+' M';
    if(s.muted||!s.volume)this.#audio.mute();
  }

  #dialog(id){
    if(!this.isConnected||this.#root.querySelector('dialog[open]'))return;
    activate(this);
    this.#get(id).showModal();
    this.block(id,true);
  }
  openSettings(){this.#dialog('styles');}
  openHelp(){this.#dialog('guide');}
  block(reason,on){
    const was=this.suspended;
    if(on)this.#blocks.add(reason);else this.#blocks.delete(reason);
    if(was===this.suspended)return;
    if(!was)this.releaseAll();
    this.#emit(was?'resume':'pause',{reason});
  }
  // Track the physical sources, so releasing a keyboard button while
  // another finger holds the same action never produces a false key-up.
  setInput(source,key){
    if(key&&(!buttons.includes(key)||this.suspended||!this.isConnected))return;
    const old=this.#held.get(source);
    if((old??null)===key)return;
    if(old){
      this.#held.delete(source);
      if(!this.isDown(old))this.#signal(old,false,source);
    }
    if(key&&!this.suspended&&this.isConnected){
      const was=this.isDown(key);
      this.#held.set(source,key);
      if(!was){this.#click();this.#signal(key,true,source);}
    }
    this.#tilt();
  }
  #signal(key,down,source){
    for(const el of this.#root.querySelectorAll('[data-key="'+key+'"]'))el.classList.toggle('pressed',down);
    this.#tilt();
    this.#emit('input',{key,down,source:source.split(':')[0],pressed:this.pressed});
  }
  #tilt(){
    const dir=[...this.#held.values()].reverse().find(k=>directions.includes(k));
    this.#pad.dataset.tilt=dir||this.#travel;
  }
  releaseAll(){
    for(const id of [...this.#held.keys()])this.setInput(id,null);
    this.indicate(null);
  }
  // Feedback from the game never generates a new input event.
  indicate(direction){
    this.#travel=directions.includes(direction)?direction:'';
    this.#shell.classList.toggle('auto',!!this.#travel);
    this.#tilt();
  }
  setBattery(percent){
    if(!Number.isFinite(percent))return;
    const n=Math.max(0,Math.min(100,Math.round(percent))),led=this.#get('battery');
    this.#battery=n;
    const hue=n>=80?108:n>=40?31+(n-40)*77/40:n*31/40;
    led.style.setProperty('--led-hue',Math.round(hue));
    led.title='电量 '+n+'%';
    led.setAttribute('aria-label',led.title);
  }
  setPower(state){
    if(!['on','warning','off'].includes(state))return;
    this.#get('powerFX').hidden=state==='on';
    if(state==='on')delete this.#shell.dataset.cut;
    else this.#shell.dataset.cut=state;
    this.block('power',state!=='on');
  }
  setZoom(value){
    this.#zoom=!!value;
    this.#shell.classList.toggle('zoomed',this.#zoom);
    const btn=this.#get('zoom');
    btn.setAttribute('aria-pressed',this.#zoom);
    btn.title=this.#zoom?'返回掌机 G':'放大屏幕 G';
    btn.setAttribute('aria-label',this.#zoom?'返回掌机':'放大屏幕');
    this.#emit('zoom',{zoomed:this.#zoom});
  }
  notify(text,ms=2000){
    const toast=this.#get('toast');
    clearTimeout(this.#notice);
    toast.textContent=text;toast.hidden=!text;
    if(ms>0)this.#notice=setTimeout(()=>toast.hidden=true,ms);
  }
}
customElements.define('gba-mask', GbaMask);
