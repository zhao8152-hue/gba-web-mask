'use strict';

// Illustrative front layer. Dimensions match the case and control centers.
// Hidden connections continue through plated vias. This is not a device netlist.
function boardLayout() {
  const parts=[], tracks=[], vias=[], pads=[], labels=[];
  const part=(id,x,y,type,info,caption)=>parts.push({id,x,y,type,info,caption});
  const trace=(...points)=>tracks.push(points);
  const via=(...points)=>{trace(...points);vias.push(points.at(-1));};
  function chip(id,x,y,count,name) {
    const reach=2*count+10;
    part(id,x,y,'ic',count,name);
    return (side,i)=>{
      const off=i*4-2*(count-1);
      return [x+(side==='W'?-reach:side==='E'?reach:off),y+(side==='N'?-reach:side==='S'?reach:off)];
    };
  }
  // Each passive has two end pads, one reference and two short fanouts.
  function passive(id,x,y) {
    part(id,x,y,'smd');
    via([x,y-5],[x,y-11]);via([x,y+5],[x,y+11]);
  }
  function header(id,x,y,n,dir) {
    part(id,x,y,'flex',n,dir);
    for(let j=0;j<n;j++)via([x+5*j,y+dir*5],[x+5*j,y+dir*16]);
  }
  function fan(pin,side,n,dir,length,bend) {
    for(let j=0;j<n;j++){
      const [x,y]=pin(side,j),a=x+dir*(length+(bend>0?-1:2)*j);
      via([x,y],[a,y],[a+dir*Math.abs(bend),y+bend],[a+dir*(Math.abs(bend)+6),y+bend]);
    }
  }

  const left=chip('U1',159,111,8,'I/O L'),right=chip('U2',888,137,8,'I/O R');
  const amp=chip('U3',803,346,6,'AMP'),power=chip('U4',75,342,6,'PWR');
  // L/R plungers under the keycaps. Feed and return go to the input ICs.
  part('SW1',105,101,'switch');
  part('SW2',888,93,'switch');
  trace([118,97],left('W',0));trace([118,105],left('W',2));
  trace([875,97],[875,104],[874,105],right('N',0));
  trace([901,97],[901,104],[902,105],right('N',7));
  via([875,89],[868,89]);via([901,89],[908,89]);
  via([92,97],[85,97]);via([92,105],[85,105]);
  fan(left,'E',8,1,12,-12);fan(right,'W',8,-1,14,21);
  for(let j=0;j<8;j++){
    const [x,y]=left('N',j);via([x,y],[x,y-10-j%2*3]);
    const [a,b]=right('E',j);via([a,b],[a+12+j%2*3,b]);
  }
  for(let j=0;j<4;j++){
    const [x,y]=left('S',j);
    via([x,y],[x,140+j],[x-9,149+j]);
    const [a,b]=right('S',j);
    via([a,b],[a,172+j*2],[a-13,185+j*2]);
  }
  for(const [x,y,r] of [[120,237,81],[831,262,45],[927,219,45],[92,397,28],[171,380,28]])pads.push([x,y,r]);
  for(let j=0;j<6;j++){
    const [x,y]=power('E',j);
    via([x,y],[x+37+j*2,y],[x+52+j*2,y-15],[217,y-15]);
    const [a,b]=amp('N',j);
    via([a,b],[a,313-j%2*3]);
  }
  fan(amp,'W',6,-1,11,-12);
  // Two audio outputs terminate at the speaker solder pads.
  trace(amp('S',0),[793,388],[803,398],[820,398]);
  trace(amp('S',4),[809,380],[818,389],[820,389]);
  part('SP1',884,392,'speaker',50);
  part('J3',820,389,'audio');
  for(const [id,x,y] of [
    ['C1',116,134],['C2',97,134],['C3',40,187],['C4',44,291],
    ['R1',210,158],['R2',210,197],['R3',210,236],['R4',210,275],
    ['C5',940,150],['C6',851,88],['R5',790,176],['R6',790,218],
    ['C7',846,320],['C8',865,320],['R7',899,316],['R8',918,316],
    ['C9',41,342],['C10',127,370],['C11',214,445],['C12',786,450],
  ])passive(id,x,y);
  // Separate test vias carry signals from inner layers around the two
  // mounting posts and to the spaces beside the display ribbon.
  const link=(x,y,dx,dy,run)=>{
    vias.push([x,y]);
    via([x,y],[x+dx,y],[x+dx+Math.sign(dx)*Math.abs(dy),y+dy],[x+dx+Math.sign(dx)*(Math.abs(dy)+run),y+dy]);
  };
  for(let i=0;i<5;i++){
    link(236,49+i*4,18+2*i,-10,25);
    link(768,48+i*4,-18-2*i,-10,36);
    link(206,405+i*4,15+2*i,-12,43);
    link(794,419+i*4,-14-2*i,-11,35);
    link(326,474+i*4,12-i,16,19);
    link(677,476+i*4,-13+i,15,32);
    link(39,152+i*4,28+2*i,-14,6);
    link(966,133+i*4,-4-i,6,2);
  }
  header('J1',303,44,22,1);header('J2',451,502,20,-1);
  labels.push([419,48,'LCD'],[376,505,'PKT  •  REV 02'],[562,505,'EXT']);
  // Top-side test pads and their individual returns.
  for(let i=0;i<9;i++){
    part('TP'+(i+1),600+10*i,43,'test');
    via([600+10*i,43],[600+10*i,53],[607+10*i,60]);
  }
  for(const [x,y] of [[60,126],[940,116],[51,391],[951,370],[219,65],[781,65],[285,476],[715,476]])part('',x,y,'post');
  return {parts,tracks,vias,pads,labels};
}

function mountBoard(root) {
  const metal='#e4e7df', gold='#f3c877', silk='#c2e5d6', ink='#10182a';
  function build() {
    const {parts,tracks,vias,pads,labels}=boardLayout();
    let svg='';
    const path=(d,c,w=1)=>svg+='<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linejoin="round"/>';
    const box=(x,y,w,h,c,r=0)=>svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
    const dot=(x,y,r,c)=>svg+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
    const label=(x,y,t,size=7)=>svg+='<text x="'+x+'" y="'+y+'" font-family="monospace" font-weight="bold" font-size="'+size+'" fill="'+silk+'">'+t+'</text>';
    const id='wide';
    const outline='M30 125L51 97 252 28H747L946 96 970 119V392L941 420 737 492 623 517H377L263 492 59 420 30 393Z';
    svg+='<defs><clipPath id="'+id+'"><path d="'+outline+'"/></clipPath>'+
      '<linearGradient id="'+id+'Mask" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="#1b6260"/><stop offset=".5" stop-color="#134b4a"/><stop offset="1" stop-color="#0d3340"/></linearGradient></defs>'+
      '<path d="'+outline+'" fill="url(#'+id+'Mask)" stroke="#0a1c31" stroke-width="7"/><g clip-path="url(#'+id+')">';
    path(outline,'#86b8a7',2);
    for(const points of tracks) {
      const d='M'+points.join(' ');
      path(d,'#082e35',2.8);path(d,'#70bba2',1.3);
    }
    for(const [x,y] of vias){dot(x,y,1.7,'#c7c499');dot(x,y,.87,'#102630');}
    for(const [x,y,r] of pads){
      dot(x,y,r,'#0d2433');dot(x,y,r-2,'#607782');dot(x,y,r-4,'#2f4858');
    }
    for(const [x,y,t] of labels)label(x,y,t);
    for(const {id:ref,x,y,type,info:n,caption} of parts){
      svg+='<g transform="translate('+x+' '+y+')">';
      if(type==='ic'){
        const r=2*n+3;
        box(-r-2,-r+1,2*r+5,2*r+5,'#091526bc',3);
        for(let k=0;k<4;k++){
          svg+='<g transform="rotate('+90*k+')">';
          for(let i=0;i<n;i++){
            const a=4*i-r+4;
            box(a-.45,-r-8,2.9,10,'#17202c');box(a,-r-7,2,9,metal);
            box(a,-r-5,2,2,'#7b8794');box(a,-r-2,2,2,'#babbad');
          }
          svg+='</g>';
        }
        box(-r,-r,2*r,2*r,'#818892',2);box(1-r,1-r,2*r-1,2*r-1,ink,2);
        box(2-r,2-r,2*r-5,2*r-6,'#242836',2);
        dot(5-r,5-r,1.7,'#737c92');label(-8,0,ref,8);label(-10,9,caption,6);
      }else if(type==='smd'){
        box(-3,-6,7,14,'#051c2d',1);box(-3,-6,6,12,metal,1);
        box(-3,-3.5,6,7,ref[0]==='C'?'#ad814f':ink);
        box(-3,-3,1,6,'#ffffff59');label(5,2,ref,6);
      }else if(type==='switch'){
        box(-10,-13,20,8,'#141c2b',2);box(-14,-6,28,14,metal,2);
        box(-11,-6,22,14,'#222835',1);box(-10,-6,19,2,'#69717e');label(-7,4,ref);
      }else if(type==='post'){
        dot(0,0,13,'#072139');dot(0,0,11,'var(--mid)');dot(0,-1,9,'var(--hi)');
        dot(0,0,7,'#485468');dot(0,-1,6,metal);
        path('M-4 -1h8m-4 -4v8','#494956',2);
      }else if(type==='flex'){
        box(-5,-7,5*n+5,14,'#0c1626',2);box(-3,-6,5*n+1,12,'#95764a',1);
        for(let j=0;j<n;j++)box(j*5-1.5,-5,3,10,gold);
        box(-4,caption===1?-6:2,5*n+3,4,'#f5e2be');
        label(-18,3,ref);
      }else if(type==='speaker'){
        for(const [r,c] of [[0,'#0b172b'],[3,'#758993'],[5,'#132438'],[9,'#304457'],[13,'#19293c'],[22,'#0b1c31'],[26,'#344158']])dot(0,0,n-r,c);
      }else if(type==='audio'){
        label(-5,-9,ref);
        for(let i=0;i<2;i++){
          path('M0 '+9*i+'h7l12 '+(i?5:-5),i?'#151521':'#e49164',2.6);
          dot(0,9*i,3.6,gold);dot(0,9*i,2,metal);
        }
      }else if(type==='test'){
        dot(0,0,3.1,gold);dot(-.6,-.8,1.7,'#ffe2ac');
        if(ref==='TP1')label(-17,3,'TP1');
      }
      svg+='</g>';
    }
    return svg+'</g>';
  }
  root.getElementById('wideBoard').innerHTML=build();
}