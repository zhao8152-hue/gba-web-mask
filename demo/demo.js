// A sample cartridge. Only this page knows about the gallery or the key test.
(() => {
  const device=document.querySelector('gba-mask');
  const canvas=device.screen, ctx=canvas.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const names=['樱月古塔','极光雪屋','霓虹列车','落日沙海','丛林遗迹','鲸影珊瑚'];
  const levels=[100,55,25,3];
  const labels={up:'↑',down:'↓',left:'←',right:'→',a:'A',b:'B',l:'L',r:'R',start:'START',select:'SELECT'};
  const layers=Array.from({length:4},()=>{
    const c=document.createElement('canvas');
    c.width=240;c.height=150;
    return c;
  });
  const seen=new Set();
  let scene=0,testing=false,timer;
  ctx.scale(2,2);
  ctx.imageSmoothingEnabled=false;
  function gallery(index){
    scene=(index+names.length)%names.length;
    for(const c of layers)c.getContext('2d').clearRect(0,0,240,150);
    paintWorld(layers[0],scene,...layers.slice(1));
  }
  function rect(x,y,w,h,color){
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  }
  function panel(x,y,w,h,color,r=2){
    rect(x+r,y,w-2*r,h,color);rect(x,y+r,w,h-2*r,color);
    if(r>1)rect(x+1,y+1,w-2,h-2,color);
  }
  function caption(text,x,y,size,color){
    ctx.fillStyle=color;
    ctx.font='900 '+size+'px "Segoe UI", "Microsoft YaHei",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text,x,y);
  }
  const letters={
    A:[14,31,27,27,31,27,27], R:[30,31,27,30,28,30,27],
    C:[15,31,24,24,24,31,15], D:[30,31,27,27,27,31,30],
    E:[31,31,24,30,24,31,31], P:[30,17,17,30,16,16,16],
    O:[14,17,17,17,17,17,14], K:[17,18,20,24,20,18,17],
    T:[31,4,4,4,4,4,4]
  };
  function word(text,y,scale,gap,paint){
    const stride=5*scale+gap, left=Math.round(120-(stride*text.length-gap)/2);
    function pass(dx,dy,spread,color){
      for(let j=0;j<7*scale;j++){
        const offset=scale===5?4-Math.floor(j/4):0;
        [...text].forEach((ch,i)=>{
          const row=letters[ch][Math.floor(j/scale)];
          for(let bit=0;bit<5;bit++){
            if(row&(16>>bit))rect(left+stride*i+bit*scale+offset+dx-spread,y+j+dy-spread,
              scale+spread*2,1+2*spread,color);
          }
        });
      }
    }
    const depth=scale===5?6:2;
    pass(0,depth,scale===5?3:2,'#150d38');
    pass(0,0,scale===5?3:2,'#24103b');
    if(scale===5){
      pass(0,5,0,'#7e2543');pass(0,3,0,'#d74a24');pass(0,1,0,'#ff9332');
    }
    pass(0,0,0,paint);
  }
  // Bake the stepped pixel edges and extrusion once.
  const logo=document.createElement('canvas');
  logo.width=480;logo.height=320;
  const gold=ctx.createLinearGradient(0,45,0,80);
  ['#fffdeb','#ffef9c','#ffce3e','#ffb01f','#ff7d26'].forEach((v,i)=>gold.addColorStop(i/4,v));
  for(const x of [39,174])for(let j=0;j<3;j++){
    const w=27-5*j,xx=x+(x<120?5*j:0);
    rect(xx-1,23+j*5, w+2,5,'#181441');rect(xx,24+j*5,w,2,'#72ffe0');
  }
  word('POCKET',22,2,6,'#bafff4');
  word('ARCADE',45,5,5,gold);
  logo.getContext('2d').drawImage(canvas,0,0);
  function title(t){
    ctx.drawImage(logo,0,0,240,160);
    for(const [x,y] of [[31,52],[202,34],[149,81],[65,77]]){
      const s=2+Math.round(Math.sin(t*4+x));
      rect(x-s,y,s*2+1,1,'#ffffde');rect(x,y-s,1,s*2+1,'#ffffde');
    }
    panel(70,103,100,27,'#120d32',4);
    panel(72,105,96,23,'#168689',3);
    panel(72,104,96,20,'#dcfff7',3);
    panel(74,106,92,17,'#74f9d4');
    for(let j=-4;j<=4;j++)rect(89,j+114,7-Math.abs(j)*1.5,1,'#212448');
    caption('S T A R T',128,114,12,'#161443');
    panel(82,137,76,13,'#10102dbb');
    caption('L',89,143,8,'#fff');caption('R',151,143,8,'#fff');
    names.forEach((_,i)=>rect(98+8*i,141,4,4,i===scene?'#79ffcd':'#8a88ab'));
  }
  function test(){
    panel(14,12,212,136,'#121333eb',4);
    caption('按键测试',120,31,13,'#f4fdff');
    Object.entries(labels).forEach(([key,label],i)=>{
      const x=24+(i%5)*39,y=47+Math.floor(i/5)*32;
      const held=device.isDown(key),used=seen.has(key);
      panel(x,y+2,36,25,used?'#23bda7':'#48518a');
      panel(x,y+(held?2:0),36,25,held?'#ffde66':used?'#94ffe3':'#272953');
      caption(label,x+18,y+13+(held?2:0),label.length>1?8:14,used||held?'#191633':'#e4e5ff');
    });
    caption(seen.size+' / 10    ·    点击屏幕返回',120,126,10,'#a9fff6');
  }
  function draw(){
    clearTimeout(timer);
    const moving=device.settings.motion&&!reduce.matches&&!testing&&!device.suspended;
    const t=moving?performance.now()/1000:0;
    ctx.clearRect(0,0,240,160);
    layers.forEach((layer,i)=>ctx.drawImage(layer,-8+Math.round(i*2*Math.sin(t*.45)),0,256,160));
    rect(0,0,240,160,'#16103629');
    if(testing)test();else title(t);
    if(moving)timer=setTimeout(draw,100);
  }
  function toggle(key){
    if(device.suspended)return;
    testing=!testing;
    seen.clear();
    if(testing && typeof key==='string')seen.add(key);
    device.notify('');
    draw();
  }
  device.addEventListener('gba-input',({detail:{key,down}})=>{
    if(down&&key==='start'&&(!testing||seen.has('start'))){toggle(key);return;}
    if(testing){
      if(down)seen.add(key);
    }else if(down){
      if(key==='a')toggle(key);
      else if(key==='select'){
        device.setBattery(levels[(levels.indexOf(device.battery)+1)%levels.length]);
        device.notify('模拟电量 '+device.battery+'%');
      }else{
        gallery(scene+(['left','l','up','b'].includes(key)?-1:1));
        device.notify(names[scene],1000);
      }
    }
    draw();
  });
  canvas.addEventListener('click',toggle);
  for(const event of ['gba-settings','gba-pause','gba-resume'])device.addEventListener(event,draw);
  reduce.addEventListener('change',draw);
  gallery(0);draw();
})();
