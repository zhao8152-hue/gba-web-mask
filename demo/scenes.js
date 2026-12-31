// Paint the four 240 × 150 layers once per scene change.
function paintWorld(canvas,index,middle,near,front) {
  let c=canvas.getContext('2d');
  function layer(target){c=target.getContext('2d');}
  function halo(x,y,r,col) {
    for(let i=5;i>0;i--)disk(x,y,Math.round(r*i/5),col);
  }
  function mist(y,color){
    for(let j=0;j<13;j++)box(0,y-j*2,240,2,color+(35-j*2).toString(16).padStart(2,'0'));
  }
  let seed=107+index;
  const rnd=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*n)|0;
  function box(x,y,w,h,color) {
    c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));
  }
  function ramp(y,h,...stops) {
    const grad=c.createLinearGradient(0,y,0,y+h);
    stops.forEach((s,i)=>grad.addColorStop(i/(stops.length-1),s));
    box(0,y,240,h,grad);
  }
  function disk(x,y,r,color) {
    for(let j=-r;j<=r;j++){
      const span=Math.round(Math.sqrt(r*r-j*j));
      box(x-span,y+j,2*span+1,1,color);
    }
  }
  function line(x,y,u,v,w,color) {
    const n=Math.max(1,Math.abs(x-u),Math.abs(y-v));
    for(let j=0;j<=n;j++)box(x+(u-x)*j/n,y+(v-y)*j/n,w,w,color);
  }
  function stars(count,h,color) {
    for(let i=0;i<count;i++){
      const x=rnd(240),y=rnd(h);
      box(x,y,1,1,color);
      if(i%13===0){box(x-1,y,3,1,color);box(x,y-1,1,3,color);}
    }
  }
  function clouds(y,color) {
    for(let i=0;i<19;i++){
      const x=rnd(240),v=y+rnd(35),w=5+rnd(40);
      box(x,v,w,1,color);box(x+3,v-1,w*.55,1,color);
    }
  }
  function ridge(y,a,color,rough=3) {
    const phase=rnd(50);
    for(let x=0;x<240;x+=2){
      const h=y+a*(.5*Math.sin(x*.052+phase)+.24*Math.cos(x*.124)+.15*Math.sin(x*.18))+rnd(rough);
      box(x,h,2,151-h,color);
    }
  }
  function water(y,light,dark,x,color) {
    ramp(y,150-y,light,dark);
    for(let i=0;i<200;i++) {
      const k=rnd(150-y);
      box(rnd(240),y+k,1+rnd(13),1,i%3?'#0f15373b':'#ccdfff35');
      if(i%4===0)box(x+rnd(18+k)-12-k/2,y+k,2+rnd(14),1,color);
    }
  }
  function pine(x,y,h,col,snow) {
    box(x-1,y-h,2,h,col);
    for(let i=1;i<h*.91;i++){
      const w=Math.floor(i*.27*(.66+.34*(i%9)/8));
      box(x-w,y-h+i,w*2+1,1,col);
      if(snow && i%9===7)box(x-w,y-h+i,w,1,snow);
    }
  }
  function leaves(x,y,n,shades) {
    for(let i=0;i<n;i++){
      const a=x+rnd(24)-12,b=y+rnd(13)-6;
      disk(a,b,2+rnd(4),shades[0]);
      box(a-2,b-3,5,2,shades[1]);box(a-3,b,3,2,shades[2]);
      box(a+3,b-4,2,1,shades[2]);
    }
  }
  // Scan-convert projected faces on the pixel grid. This keeps subpixel
  // antialiasing out of the silhouettes, even on a diagonal roof or bridge.
  function face(points,col) {
    const ys=points.map(p=>p[1]);
    const end=Math.min(150,Math.ceil(Math.max(...ys)));
    for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<end;y++) {
      const scan=y+.5,hits=[];
      for(let i=0;i<points.length;i++){
        const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length];
        if((y1>scan)!==(y2>scan))hits.push(Math.round(x1+(scan-y1)*(x2-x1)/(y2-y1)));
      }
      hits.sort((a,b)=>a-b);
      for(let k=0;k+1<hits.length;k+=2)box(hits[k],y,hits[k+1]-hits[k],1,col);
    }
  }
  // Project an oblique block with a top, side and front. Y denotes the
  // front upper edge. The depth vector points away from the observer.
  function block(x,y,w,h,dx,dz,top,front,side) {
    const a=dx>0?x+w:x;
    face([[x,y],[x+dx,y-dz],[x+w+dx,y-dz],[x+w,y]],top);
    face([[a,y],[a+dx,y-dz],[a+dx,y-dz+h],[a,y+h]],side);
    box(x,y,w,h,front);
  }
  // Ground plane in one-point perspective. The row depths follow 1 / z.
  function ground(vx,vy,z0,z1,half,colors){
    const point=(column,z)=>[vx+half*column/z,vy+75/z];
    for(let z=z1;z>z0;z-=.5){
      for(let col=-8;col<8;col++){
        const a=point(col,z),b=point(col+1,z),d=point(col,z-.5),e=point(col+1,z-.5);
        if(d[0]>240||e[0]<0)continue;
        face([a,b,e,d],colors[(col+8+z*2)%2]);
        line(...a,...b,1,colors[2]);line(...a,...d,1,colors[2]);
      }
    }
  }
  function shadeRock(x,y,w,h,colors){
    const [sun,top,side,dark]=colors;
    face([[x-w,y],[x-w*.7,y-h*.76],[x+.1*w,y-h],[x+w*.8,y-h*.63],[x+w,y],[x+w*.2,y+h*.13]],side);
    face([[x+.1*w,y-h],[x+w*.8,y-h*.63],[x+w,y],[x+w*.2,y+h*.13],[x+w*.35,y-h*.54]],dark);
    face([[x-w*.7,y-h*.76],[x+.1*w,y-h],[x+w*.8,y-h*.63],[x+w*.35,y-h*.54],[x-w*.5,y-h*.48]],top);
    line(x-w*.7,y-h*.76,x+.1*w,y-h,1,sun);
  }
  function lantern(x,y,s,metal,lit) {
    const w=3*s;
    halo(x,y-w*2,6*s,'#ff9f4521');
    block(x-w,y-s,w*2,2*s,s,s,metal,'#241839','#14182e');
    box(x-w+1,y-6*s,w*2-2,s*5,lit);
    box(x-w+2,y-5*s,2*s,3*s,'#fff6bd');
    box(x-w,y-6*s,s,5*s,metal);box(x+w-s,y-6*s,s,5*s,metal);
    block(x-w-1,y-7*s,w*2+2,s,s,s,'#ebaa77',metal,'#25172f');
    face([[x-w-2,y-7*s],[x,y-10*s],[x+w+2,y-7*s]],metal);
  }
  if(index===0) {
    ramp(0,93,'#15194b','#5146a0','#c478ab','#ffbf90');
    stars(67,48,'#ffdfdd');
    disk(183,35,27,'#ffbada20');disk(183,35,22,'#ffacc637');disk(183,35,18,'#fff3cc');
    clouds(35,'#ffd3e568');
    ridge(75,23,'#8e5998');ridge(83,15,'#574687');ridge(89,10,'#343769');
    water(93,'#885596','#242556',183,'#ffdca4aa');
    mist(92,'#ffbada');
    layer(middle);
    for(let i=0;i<22;i++)pine(132+rnd(110),96,5+rnd(14),'#282751');
    const roof='#20173d';
    // The lantern side of the pagoda faces out across the water.
    face([[0,95],[57,82],[109,95],[75,104],[0,104]],'#161535');
    line(47,17,47,40,1,roof);box(45,24,5,2,'#fff0a0');box(46,29,3,3,'#f1ae6b');
    for(let j=3;j>=0;j--){
      const y=33+14*j,w=9+j*3,x=43-w;
      block(x,y+6,2*w,17,10,4,'#b05569','#542148','#291634');
      for(let k=x+2;k<43+w-1;k+=5) {
        box(k,y+11,3,6,'#ff936c');box(k,y+12,2,3,'#ffd891');
      }
      for(let i=0;i<2;i++)box(44+w+i*5,y+10-i*2,3,5,'#ff9160');
      const l=x-8,r=51+w;
      face([[l,y+8],[43,y-1],[52,y-4],[r+11,y+4],[r,y+10],[43,y+11]],'#130f30');
      face([[l,y+7],[43,y-2],[52,y-5],[r+11,y+3],[r,y+7],[43,y+9]],'#664580');
      face([[43,y-2],[52,y-5],[r+11,y+3],[r,y+7]],'#3d285a');
      for(let k=-2;k<=2;k++)line(43+k,y,43+k*w/2,y+8,1,'#483158');
      line(l,y+6,43,y+9,1,'#d881a4');line(43,y+9,r+3,y+6,1,'#ffbd99');
      line(r+2,y+6,r+11,y+3,1,'#bf6d90');
      for(const u of [l,r+3])box(u,y+4,2,3,roof);
    }
    for(let x=0;x<92;x+=2){
      const top=88+Math.floor(x*.14+Math.sin(x/10)*2)+rnd(2);
      box(x,top,2,102-top,roof);
    }
    for(let i=0;i<48;i++)box(rnd(83),101+rnd(6),3+rnd(11),1,roof);
    for(let i=0;i<9;i++)pine(65+rnd(21),100,5+rnd(11),roof);
    for(let i=0;i<25;i++)box(18+rnd(45),102+rnd(26),rnd(12)+3,1,'#241e4caa');
    for(let i=0;i<9;i++)pine(2+rnd(24),99,16+rnd(27),roof);
    // A low bridge recedes toward the far bank.
    for(let i=0;i<4;i++){
      const x=145+i*19;
      for(let j=0;j<19;j++){
        const rise=Math.round(4*Math.sin(j/19*Math.PI));
        box(x+j,89,1,7-rise,'#251f4b');
      }
      box(x+1,87,1,3,'#39204b');box(x,86,3,2,'#ffc98a');
    }
    box(145,88,77,1,'#ef8e93');
    layer(near);
    line(234,0,215,20,5,roof);line(216,20,177,12,3,roof);line(0,55,22,1,5,roof);
    const sakura=['#922e70','#e46390','#ffabc4'];
    for(const x of [1,14,29,166,187,207,228,238])leaves(x,rnd(13),14,sakura);
    leaves(236,31,11,sakura);
    // Foreshortened timber railing with a hanging paper lamp.
    for(let i=0;i<4;i++){
      const x=234-13*i,y=110+5*i,h=36-5*i;
      box(x-2,y,6,h,roof);box(x-2,y,1,h,'#b15578');box(x-3,y-3,8,4,'#31204a');
    }
    line(186,132,239,111,3,roof);line(186,132,239,111,1,'#d37380');
    line(200,136,239,124,2,roof);
    box(224,17,1,39,roof);
    halo(224,62,19,'#ff824517');
    box(220,51,9,23,roof);box(218,54,13,16,'#c3385a');box(219,55,11,14,'#ff7b51');
    box(221,55,5,14,'#ffcb70');box(222,57,2,8,'#fff7a5');
    for(let y=56;y<69;y+=4)box(218,y,13,1,'#ad375575');
    box(223,74,3,7,'#f17b65');box(222,79,5,3,'#bd385c');
    ridge(145,11,roof);
    for(const x of [0,16,32,207,232])leaves(x,144,9,['#5d2867','#a64280','#ec7595']);
  } else if(index===1) {
    ramp(0,110,'#061137','#104488','#258b99');
    for(let x=0;x<240;x++){
      const v=32+16*Math.sin(x*.036)+9*Math.sin(x*.065),h=rnd(19)+27;
      for(let k=0;k<h;k++)box(x,v-k,1,1,'rgba(91,255,191,'+(.62*(1-k/h)**2)+')');
      box(x,v+1,1,2,'#9affdf5c');
    }
    stars(100,80,'#c4faff');
    for(const [a,b,r] of [[0,44,67],[60,56,55],[189,38,79],[130,74,53],[230,61,57]]) {
      for(let i=-r;i<=r;i++){
        const y=b+Math.abs(i)*.83+rnd(3);
        box(a+i,y,1,87,i<0?'#497bbb':'#2a5087');
        box(a+i,y,1,Math.max(1,20-Math.abs(i)*.72+rnd(4)+Math.sin(i*.65)*4),i<0?'#bfedf3':'#81bbeb');
      }
    }
    mist(99,'#9ae7ff');
    layer(middle);
    for(let x=0;x<240;x+=4)pine(x,117,13+rnd(27),'#193666');
    ridge(112,9,'#83aedb');
    // Cabin with a pitched roof, side wall and light spreading over snow.
    face([[150,112],[203,102],[239,119],[177,124]],'#314976');
    block(146,91,40,24,19,8,'#542f43','#633645','#301f3a');
    for(let j=0;j<6;j++){
      box(146,92+j*4,40,1,'#40203a');line(186,92+j*4,204,84+j*4,1,'#191c38');
    }
    face([[142,94],[166,71],[190,94]],'#673545');
    face([[166,71],[185,63],[210,86],[190,94]],'#769ccb');
    face([[166,71],[185,63],[195,72],[175,80]],'#add9f5');
    for(let k=0;k<4;k++)line(173+k*4,78+k*4,191+k*4,70+k*4,1,'#5287bc');
    line(189,94,209,86,3,'#243459');
    line(142,93,166,70,4,'#edfcff');line(166,70,189,93,4,'#c0e3ff');
    line(166,70,185,62,2,'#ebfbff');line(185,62,208,85,2,'#acd8ff');
    block(189,67,6,12,3,2,'#d3f7ff','#773b48','#35233a');
    for(const x of [150,174,192]){
      const y=x===192?93:98;
      halo(x+4,y+4,14,'#ff884025');box(x,y,8,9,'#ff9b48');
      box(x+1,y+1,6,4,'#ffe893');box(x+3,y,1,9,'#73404c');box(x,y+4,8,1,'#73404c');
    }
    box(162,99,8,16,'#200f32');box(164,82,5,6,'#ffc96a');
    block(159,114,14,3,5,3,'#ffd099','#9b7799','#50629e');
    face([[162,115],[171,115],[199,139],[121,140]],'#ffd89c55');
    for(let i=0;i<32;i++){
      const x=165-i*1.65+Math.sin(i*.17)*9,w=2+Math.floor(i*i/30);
      box(x-w,117+i,w*2,1,i<9?'#fbc491':'#bedbee');
    }
    for(let i=0;i<4;i++)disk(191-i*3,61-5*i,2+i,'#c2e2ff47');
    layer(near);
    for(const [x,h] of [[1,118],[24,90],[41,62],[54,39],[207,47],[225,88],[240,102]])pine(x,147,h,'#102549','#4582aa');
    for(let j=0;j<6;j++) {
      const x=12+24*j,y=116+4*j;
      box(x,y,4,19,'#171d41');box(x-1,y,6,3,'#dbffff');
      line(x,y+5,x+22,y+9,2,'#242c54');line(x,y+4,x+22,y+8,1,'#c3e1ff');
    }
    for(let i=0;i<2;i++){
      for(let x=0;x<240;x++) {
        const y=125+Math.floor(Math.sin(x/27)*4+32*Math.sin(x/85))+i*6;
        box(x,y,1,28,i?'#25477d':'#96cbe9');
      }
    }
  } else if(index===2) {
    ramp(0,111,'#251450','#9c3d99','#ff617f','#ffb561');
    disk(79,52,31,'#ff968533');
    for(let i=-25;i<=25;i++) {
      if(i>0 && i%5<1+Math.floor(i/12))continue;
      const w=Math.floor(Math.sqrt(625-i*i));
      box(79-w,52+i,2*w,1,i<0?'#ffe594':'#ffb072');
    }
    clouds(22,'#ff9aab68');
    for(let k=0;k<3;k++){
      const col=['#873665','#492359','#1f183c'][k];
      for(let x=0;x<240;){
        const w=6+rnd(13),y=58+17*k-rnd(32)+Math.floor(15*Math.sin(x/70));
        box(x,y,w,112-y,col);box(x+2,y-3,w/2,4,col);
        if(x%3===0)box(x+3,y-13,1,14,col);
        for(let j=y+4;j<108;j+=4) for(let u=x+2;u<x+w-2;u+=4)
          if(rnd(5)===1)box(u,j,2,2,k===2?'#ff9683':'#eb84b5');
        x+=w+1;
      }
    }
    water(111,'#7a366e','#13183f',79,'#ff8b8799');
    mist(108,'#fe759c');
    layer(middle);
    for(const x of [9,176,216]){
      const y=x===176?28:x===9?53:16;
      const dx=x<120?10:-11;
      block(x,y,19,113-y,dx,6,'#af619d','#251844','#161739');
      block(x+4,y-7,9,7,dx/2,3,'#ff9fb0','#6e2a6a','#192451');
      box(x+9,y-18,1,12,'#18132e');box(x+9,y-18,2,2,'#ffaf87');
      box(x,y+3,2,47,'#50c9ee');
      for(let i=y+3;i<102;i+=5){
        box(x+6,i,10,2,rnd(3)?'#4e3a85':'#fd6cb2');
        line(x<120?x+19:x-1,i,x<120?x+27:x-9,i-4,1,'#1a5080');
      }
    }
    // The viaduct converges on a single point on the distant bank.
    const trackY=x=>99+x*.17;
    face([[0,98],[240,139],[240,150],[0,101]],'#1a1435');
    face([[0,97],[240,131],[240,139],[0,99]],'#434576');
    line(0,98,239,138,1,'#ff72b7');
    for(const x of [18,46,86,150,225]){
      const y=trackY(x);
      box(x,y+1,3+Math.floor(x/38),52,'#130f2e');
      line(x,y+12,x+10,y+4,2,'#130f2e');
    }
    for(let car=0;car<4;car++){
      const x=[44,66,95,133][car],r=[65,94,132,184][car];
      const low=u=>98+u*.16,high=u=>94+u*.094;
      face([[x,high(x)],[r,high(r)],[r,low(r)],[x,low(x)]],'#683366');
      line(x,high(x),r,high(r),2,'#ffb9d9');line(x,low(x)-1,r,low(r)-1,1,'#f04e88');
      for(let j=0;j<5;j++){
        const u=x+(j+.18)*(r-x)/5;
        box(u,high(u)+2,(r-x)/7,1+u*.027,'#8ef5ff');
      }
    }
    face([[184,111],[189,110],[196,116],[196,126],[184,128]],'#242346');
    box(187,115,7,5,'#88f5ff');box(188,123,5,2,'#ffffc7');
    halo(191,123,10,'#8beaff25');
    layer(near);
    // Near roofs and cables surround a distant elevated railway.
    for(const x of [0,214]){
      box(x,87,26,65,'#100f2b');box(x,85,26,3,'#492253');
      box(x,84,26,1,'#ff6ca4');
      for(let j=0;j<4;j++){
        box(x+3+j*6,92,2,55,'#231833');
        for(let k=0;k<6;k++)box(x+3+j*6,95+k*7,2,3,rnd(3)?'#1f3258':'#ba5790');
      }
    }
    for(let i=0;i<2;i++)for(let x=0;x<240;x++)box(x,21+i*6+19*Math.sin(x/76)-x*.06,1,1,'#21143a');
    for(const x of [12,229]){
      box(x,3,3,95,'#17142e');box(x-7,13,16,2,'#17142e');box(x-4,6,2,24,'#17142e');
      box(x-5,45,11,31,'#201135');box(x-4,46,9,29,'#ed4598');box(x-3,47,7,27,'#440f54');
      for(let i=0;i<3;i++){box(x-2,50+i*8,5,2,'#93f8ff');box(x,49+i*8,1,6,'#93f8ff');}
    }
    ridge(148,7,'#110f2c');
  } else if(index===3) {
    ramp(0,105,'#582c77','#cf556f','#f6a153','#ffe498');
    disk(53,46,30,'#ffbf643d');disk(53,46,23,'#fff3a9');
    clouds(23,'#ffd1828c');
    ridge(86,11,'#cb6258');
    for(const [x,y,w] of [[56,62,40],[158,30,76],[211,60,58]]){
      for(let k=0;k<w;k++){
        box(x-k,y+k,2*k+1,1,'#7c3a54');
        box(x-k,y+k,k*1.31+1,1,k<8?'#ffe18d':'#ec8751');
        if(k%5===0)box(x-k+rnd(k),y+k,rnd(k*.32),1,'#b5534b');
      }
    }
    mist(101,'#ffcc6d');
    layer(middle);
    for(let i=0;i<4;i++){
      const x=89+11*i;box(x,86,4,17,'#74324d');box(x-1,86,6,2,'#ffb061');
    }
    ridge(101,9,'#ba4f47');ridge(113,19,'#f38a4b');ridge(121,15,'#873550');
    for(let x=0;x<240;x++){
      const y=111+Math.sin(x/26)*8+Math.sin(x/47)*4;
      box(x,y,1,2,'#ffc467');box(x,y+3,1,13,'#9d3d50');
    }
    ground(125,100,1.5,5,34,['#91404b','#ac5050','#73324b']);
    // Rows of pillars grow out of the shadows toward the viewer.
    for(const sign of [-1,1])for(let i=0;i<4;i++){
      const w=[4,7,11,17][i],x=120+sign*[28,50,84,116][i],y=[114,119,129,145][i];
      const dx=-sign*Math.ceil(w*.75),h=w*5;
      face([[x,y],[x+w,y],[x+w*3,y+w],[x+w*2,y+w]],'#461d40aa');
      block(x-w,y-w*.5,w*2,w*.65,dx,w*.46,'#d56b54','#71304a','#3e1f40');
      block(x-w*.5,y-h,w,h-w*.5,dx,w*.46,'#f69159','#59274b','#993947');
      box(x-w*.5,y-h,2,h-w*.5,'#f48153');
      for(let j=1;j<5;j++)box(x-w*.5,y-h+j*w,w,1,'#3a1a3c');
      block(x-w,y-h,w*2,w*.45,dx,w*.46,'#ffae63','#7d2f44','#44203d');
      if(i>1)box(x-2,y-h+w,4,6,'#ff9e54');
    }
    layer(near);
    ridge(146,15,'#281939');
    for(const [x,y] of [[40,120],[19,106],[222,124]]){
      line(x-3,150,x,y,3,'#321939');
      line(x,y,x+7,y-42,3,'#321939');
      for(let k=-3;k<4;k++){
        for(let j=0;j<18;j++)box(x+7+k*j*.42,y-42-Math.sin(j/6)*10+j*.35+Math.abs(k),3,4,'#321939');
      }
    }
  } else if(index===4) {
    ramp(0,116,'#48bbab','#b6e6ae','#287f81');
    for(let i=0;i<23;i++){
      const x=rnd(240),y=25+rnd(57),r=9+rnd(17);
      disk(x,y,r,'#459b80');box(x-r,y,2*r,90,'#398d79');
    }
    ridge(66,12,'#246460');
    for(const [x,y,w] of [[26,62,32],[61,66,7],[157,68,17],[176,57,35]]){
      box(x,y,w,117-y,'#55c7be');
      for(let u=0;u<w;u+=2)box(x+u,y+rnd(6),1,51-rnd(15),'#bdf4db');
    }
    water(113,'#2eaf9e','#0c3b52',173,'#90e3c988');
    for(const x of [22,45,60,171,189,209])disk(x,113,5+rnd(4),'#81d9ba');
    mist(103,'#a1f5c4');
    for(let j=0;j<4;j++){
      for(let y=0;y<85;y++)box(93+23*j-y*.55,20+y,4+j*3,1,'#e3ff9a1a');
    }
    layer(middle);
    // Moss-covered arch, projecting into the pool.
    const stone=['#80bc6a','#396660','#163a42'];
    for(let j=0;j<6;j++){
      const y=98+j*j*1.8,w=5+j*4,x=Math.round(115+Math.sin(j*1.8)*6);
      face([[x-w,y],[x+w,y],[x+w+12,y+j+6],[x-w+6,y+j+7]],'#07253e80');
      block(x-w,y,w*2,2+j,4+j,2+j,...stone);
      box(x-w,y,w+2,1,'#c2ea84');
    }
    for(const x of [76,142]){
      block(x-5,102,29,13,10,7,...stone);
      for(let j=6;j>=0;j--){
        const y=38+j*9;
        block(x,y,18,9,10,7,'#89ba62',j%2?'#446c59':'#397050','#19403c');
        box(x,y,3,8,'#70955d');box(x,y+8,18,1,'#153637');
        if(j%3===0)box(x+6,y+2,5,4,'#23504c');
      }
      block(x-5,43,28,8,10,7,...stone);
    }
    block(67,32,101,12,13,8,...stone);
    block(104,29,24,20,10,6,...stone);
    for(let i=0;i<3;i++)box(109+5*i,34,3,8,'#a2ee88');
    for(const x of [70,96,140,157,173]){
      leaves(x,27,8,['#215b47','#419459','#a8cf68']);
      for(let k=0;k<4;k++)box(x+k*3,31,1,rnd(29),'#224c3d');
    }
    for(const x of [84,151]){
      box(x-2,77,6,7,'#78ffcf');halo(x,80,14,'#abff8029');
    }
    layer(near);
    for(let i=0;i<28;i++){
      const x=rnd(240);box(x,0,1,5+rnd(43),'#123642');
      if(x<24||x>204)box(x,0,7,147,'#103343');
    }
    for(let x=0;x<252;x+=14)leaves(x,6+rnd(18),16,['#0c3841','#215949','#439462']);
    ridge(140,12,'#092f3a');
    for(const x of [0,16,25,46,189,211,227,237])leaves(x,134+rnd(16),12,['#0e4944','#18835d','#65bd60']);
  } else {
    ramp(0,150,'#47dedb','#1286ad','#144781','#231844');
    for(let i=0;i<19;i++){
      const a=rnd(280),s=rnd(17);
      for(let y=1;y<94;y++)box(a-y*.56,y,s,1,'rgba(153,255,243,'+(.13*(1-y/94))+')');
    }
    for(let i=0;i<130;i++)box(rnd(240),rnd(12),4+rnd(16),1,'#bfffff77');
    ridge(103,22,'#104271');ridge(122,16,'#152e5e');
    // A whale silhouette and a shoal.
    const blue='#143a68';
    for(let x=-28;x<28;x++){
      const r=Math.sqrt(784-x*x);
      box(156+x,45-r*.34-x*.12,1,r*.57,blue);
    }
    line(172,40,196,44,6,blue);line(192,45,204,34,4,blue);line(190,44,206,49,3,blue);
    line(149,49,163,59,4,blue);box(136,46,2,1,'#6fbbcd');
    for(let i=0;i<14;i++){
      const x=14+rnd(70),y=37+rnd(29)+Math.floor(x/6);
      box(x,y,6,2,blue);box(x+2,y-1,3,4,blue);box(x-2,y-1,2,4,blue);
    }
    mist(106,'#6bcddd');
    layer(middle);
    // Submerged terraces, lit along their upper edges by ripples.
    const reef=['#458cb0','#2b467b','#162758'];
    for(const [x,y,w,h] of [[3,112,40,27],[35,124,35,16],[161,119,55,33],[196,97,45,45],[120,139,70,17]]){
      block(x,y,w,h,13,8,...reef);
      for(let k=0;k<9;k++)box(x+rnd(w),y-rnd(5),rnd(8)+2,1,'#69e4f295');
      for(let k=0;k<6;k++)box(x+3+rnd(w-4),y+1,2,rnd(h),'#162c5e83');
    }
    for(const [x,y,h] of [[29,111,27],[43,109,16],[169,118,22],[196,105,35]]){
      block(x,y-h,8,h,5,4,...reef);
      block(x-2,y-h-2,12,5,5,4,'#54b3c4','#335689','#1e396d');
      box(x+2,y-h+4,1,h-5,'#538ab5');
    }
    ridge(140,13,'#100f39');
    layer(near);
    for(let i=0;i<34;i++){
      const x=rnd(240),h=rnd(30)+Math.abs(x-120)*.3;
      const a=['#393075','#ae467f','#28639a','#117e84'][rnd(4)];
      box(x,145-h,3,h,a);
      for(let j=0;j<4;j++){
        const s=j%2?1:-1, y=145-rnd(h);
        line(x,y,x+s*6,y-6,2,a);box(x+s*6,y-12,2,7,a);
        box(x+s*6,y-12,2,2,'#ffacbd');
      }
    }
    for(const x of [4,15,22,217,228,236]){
      const h=32+rnd(44);
      for(let j=0;j<h;j++){
        const u=x+Math.sin(j/8)*4;
        box(u,140-j,4,2,'#0b2543');
        if(j%9===0)line(Math.round(u),140-j,Math.round(u)+(j%2?-7:7),132-j,3,'#105063');
      }
    }
    for(const [x,y,r] of [[32,39,7],[205,70,11],[45,79,4]]){
      halo(x,y,r*2,'#5dfdec10');
      for(let i=0;i<r;i++){
        const w=Math.floor(Math.sqrt(r*r-i*i));box(x-w,y-i,w*2,1,i>r*.65?'#98e6fb':'#706ac4');
      }
      for(let i=-2;i<=2;i++)for(let j=0;j<r*1.8;j++)box(x+i*r*.36+Math.sin(j/3+i),y+j,1,1,'#86bee8');
      box(x-r,y,2*r,2,'#b7fff5');
    }
    ridge(146,9,'#141136');
  }
  // Closest plane: ledges and objects that occlude the middle distance.
  // Arrange these along the margins, outside the title menu controls.
  layer(front);
  if(index===0){
    // Planks, reflected highlights and lanterns on a pier.
    for(let i=0;i<7;i++){
      const x=74-i*15,y=105+i*7;
      face([[x,y],[x+31,y+2],[x+16,y+10],[x-15,y+7]],i%2?'#5c3053':'#693555');
      line(x,y,x+26,y+2,1,'#e48680');
      face([[x+31,y+2],[x+16,y+10],[x+16,y+14],[x+31,y+6]],'#1c1735');
    }
    for(const [x,y,s] of [[60,112,1],[23,130,2],[212,135,2]]){
      block(x-3*s,y-8*s,6*s,10*s,3*s,2*s,'#a05866','#482039','#271631');
      lantern(x,y-8*s,s,'#43213a','#fe9955');
    }
    for(let x=0;x<=240;x+=19)if(x<64||x>185)leaves(x,149,12,['#321e53','#a04070','#f47895']);
  }else if(index===1){
    const ice=['#ffffff','#ccf5ff','#5185bb','#254579'];
    for(const [x,y,w,h] of [[-3,150,35,37],[31,149,29,22],[65,152,31,12],[203,150,41,19],[235,143,28,35]])shadeRock(x,y,w,h,ice);
    for(const [x,y,s] of [[42,134,1],[22,143,2],[217,140,2]]){
      block(x-2*s,y-14*s,4*s,17*s,2*s,2*s,'#abcdff','#38273e','#191731');
      lantern(x,y-14*s,s,'#3f3051','#ffb759');
      box(x-3*s,y-22*s,6*s,2,'#e6fcff');
    }
    for(const x of [2,239])pine(x,150,85,'#0e2041','#8fcef1');
  }else if(index===2){
    // Rooftop parapets and ventilation stacks.
    for(const [x,y,dx] of [[-8,127,20],[199,136,22],[6,147,34]]){
      block(x,y,52,30,dx,14,'#433064','#1b1639','#10142d');
      line(x,y,x+51,y,1,'#fd69aa');
      for(let j=0;j<4;j++)box(x+4,y+5+j*3,23,1,'#62437c');
    }
    for(const [x,y] of [[14,107],[207,118]]){
      block(x,y,16,17,6,4,'#9475ac','#392247','#211938');
      for(let j=0;j<3;j++)box(x+2,y+3+j*3,12,1,'#120d24');
      box(x+1,y+14,12,1,'#67eeff');
    }
  }else if(index===3){
    const sandstone=['#ffb458','#cc6042','#78304b','#3e1c3e'];
    for(const [x,y,w,h] of [[15,126,25,17],[26,146,34,19],[63,151,24,15],[196,151,42,15],[228,133,26,26],[226,150,20,16]])shadeRock(x,y,w,h,sandstone);
    for(const [x,y] of [[21,126],[206,131]]){
      block(x,y-31,12,33,5,4,'#ff9a51','#7c3045','#3b173b');
      block(x-3,y-36,18,6,5,4,'#ffb656','#a03e46','#522039');
      box(x+3,y-26,2,13,'#ea8546');box(x+3,y-24,6,2,'#ea8546');
      halo(x+8,y-43,18,'#ff9c491f');
      face([[x,y-39],[x+3,y-53],[x+6,y-47],[x+10,y-56],[x+14,y-39]],'#ff782f');
      face([[x+3,y-39],[x+8,y-49],[x+11,y-39]],'#fff998');
    }
  }else if(index===4){
    for(const [x,y] of [[-6,129],[16,143],[179,148],[208,124]]){
      block(x,y,40,30,15,10,'#5c9a61','#224749','#112d38');
      for(let k=0;k<6;k++)box(x+rnd(36),y,2,rnd(17),'#437d4d');
      leaves(x+14,y-7,7,['#175643','#3a9061','#99d651']);
    }
    for(const x of [14,222]){
      for(let i=0;i<4;i++)block(x-9,104-i*8,17,8,6,4,'#68a967','#285451','#142f38');
      block(x-12,72,23,9,6,4,'#91c865','#345a46','#103b38');
      box(x-4,86,8,8,'#7cffab');halo(x,89,20,'#65ffb420');
      leaves(x,71,9,['#1b5846','#499952','#acda73']);
    }
  }else{
    const basalt=['#5cc7c9','#315684','#26244d','#161234'];
    for(const [x,y,w,h] of [[6,130,36,31],[31,151,35,30],[74,152,34,12],[200,154,42,25],[230,138,32,40]])shadeRock(x,y,w,h,basalt);
    for(const [x,y] of [[20,122],[45,141],[208,138],[229,108]]){
      for(let i=0;i<5;i++){
        const u=x+6*i-12,h=7+rnd(17);
        box(u-2,y-h,6,h,'#85345f');box(u-2,y-h,2,h,'#fa6779');
        box(u-3,y-h,8,3,'#ffae97');box(u-2,y-h+1,5,1,'#73234b');
      }
    }
  }
  return canvas;
}