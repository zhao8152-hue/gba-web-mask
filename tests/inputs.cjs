const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');

test('all physical keys are mapped to real controls',()=>{
  const {keys,buttons,shortcuts}=vm.runInNewContext(read('src/input.js')+'\n({keys,buttons,shortcuts})');
  const html=read('src/mask.html');
  assert.equal(buttons.length,10);
  for(const key of buttons){
    assert.ok(Object.values(keys).includes(key));
    assert.match(html,new RegExp('data-(?:key|dir)="'+key+'"'));
  }
  for(const id of Object.values(shortcuts))assert.ok(html.includes('id="'+id+'"'));
});

test('settings clamp numeric inputs and reject malformed saved state',()=>{
  const {clean,defaults}=vm.runInNewContext(read('src/mask.js')+'\n({clean,defaults})',
    {HTMLElement:class {},customElements:{define(){}}});
  const s=clean({glass:200,frost:-33,skin:'nope',display:'?',volume:NaN,motion:'true'});
  assert.deepEqual({...s},{...defaults,glass:100,frost:0});
  assert.equal(clean({skin:'ice'}).skin,'ice');
  assert.equal(clean(null).skin,defaults.skin);
});

test('standalone entry registers once without the demo',()=>{
  const registered=new Map();
  const sandbox=vm.createContext({HTMLElement:class {},customElements:{
    get:k=>registered.get(k),define:(k,v)=>{assert.ok(!registered.has(k));registered.set(k,v);}
  }});
  const source=read('gba-mask.js');
  assert.doesNotMatch(source,/paintWorld|snake-ai|snake-core|fetch\(/i);
  for(let i=0;i<2;i++)vm.runInContext(source,sandbox);
  assert.equal(typeof registered.get('gba-mask'),'function');
});

test('all six scenes can be drawn without the original game',()=>{
  const paint=vm.runInNewContext(read('demo/scenes.js')+'\npaintWorld');
  for(let i=0;i<6;i++){
    const layers=Array.from({length:4},()=>{
      const ctx={n:0,fillRect(){this.n++;},createLinearGradient(){return {addColorStop(){}}}};
      return {getContext:()=>ctx};
    });
    paint(layers[0],i,...layers.slice(1));
    for(const layer of layers)assert.ok(layer.getContext().n>0,'scene '+i);
  }
});
