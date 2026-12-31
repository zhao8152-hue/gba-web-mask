'use strict';
// Visual clearance tests in the SVG's native viewBox. No electrical simulation.
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','src','board.js'),'utf8');
const {parts,tracks,vias,pads}=vm.runInNewContext(src+'\nboardLayout()');
const ids=parts.map(p=>p.id).filter(Boolean);
assert.equal(ids.length,new Set(ids).size,'duplicate silkscreen reference');
const bounds=parts.map(({id,x,y,type,info:n})=>{
  const [w,h]=({ic:[2*n+10,2*n+10],smd:[3,6],post:[13,13],speaker:[n,n],
    test:[3,3],switch:[14,8],audio:[4,9],flex:[5*n/2+3,7]})[type];
  if(type==='flex')x+=2.5*(n-1);
  if(type==='audio')y+=4;
  return {id:id||'post '+x,x,y,w,h};
});
for(const [i,p] of bounds.entries()){
  for(const q of bounds.slice(i+1))assert(Math.abs(q.x-p.x)>=q.w+p.w||Math.abs(q.y-p.y)>=q.h+p.h,p.id+' overlaps '+q.id);
  for(const [x,y,r] of pads){
    const dx=Math.max(0,Math.abs(x-p.x)-p.w),dy=Math.max(0,Math.abs(y-p.y)-p.h);
    assert(Math.hypot(dx,dy)>=r,p.id+' overlaps control pad');
  }
}
const occupied=new Map();
for(const [i,t] of tracks.entries()){
  for(const [x,y] of [t[0],t.at(-1)]){
    assert(vias.some(([u,v])=>u===x&&v===y)||bounds.some(p=>Math.abs(p.x-x)<=p.w&&Math.abs(p.y-y)<=p.h),'unattached trace '+i);
  }
  for(let j=1;j<t.length;j++){
    const [x,y]=t[j-1],[a,b]=t[j];
    const dx=a-x,dy=b-y,n=2*Math.max(Math.abs(dx),Math.abs(dy));
    assert(n>0&&(!dx||!dy||Math.abs(dx)===Math.abs(dy)),'invalid bend '+i);
    for(let k=0;k<=n;k++){
      const u=x+k*dx/n,v=y+k*dy/n,key=u+','+v;
      assert(!occupied.has(key)||occupied.get(key)===i,'trace intersection '+key);
      occupied.set(key,i);
      for(const [cx,cy,r] of pads)assert(Math.hypot(cx-u,cy-v)>=r,'trace under control '+i);
      for(const p of bounds){
        if(t.some(([a,b])=>Math.abs(a-p.x)<=p.w&&Math.abs(b-p.y)<=p.h))continue;
        assert(Math.abs(u-p.x)>=p.w||Math.abs(v-p.y)>=p.h,'trace '+i+' across '+p.id);
      }
    }
  }
}
console.log('PASS: '+ids.length+' unique references, '+tracks.length+' visible traces, control and footprint clearance.');
