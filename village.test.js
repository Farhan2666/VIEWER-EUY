'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),W=require('./living-world'),V=require('./environment'),E=require('./engine'),L=require('./live'),{projection,validate}=require('./api/room');
test('timed appearances agree between clients and do not cross minute boundaries',()=>{
 for(const theme of ['mbg','kopdes','sd','palm']){
  const durations=new Set();
  for(let min=0;min<80;min++){
   let n=0;
   for(let j=0;j<240;j++){
    const now=min*60000+j*250,a=W.visitAt(theme,now);
    A.equal(a,W.visitAt(theme,now));if(a!==null){A.ok(a>=0&&a<12);n++;}
   }
   durations.add(n);A.equal(W.visitAt(theme,min*60000+59999),null);
  }
  A.deepEqual(durations,new Set([48,96]));
 }
 for(const theme of ['garden','battlefield','rooftop','village','beach','city','snow','constructor'])A.equal(W.visitAt(theme,14000),null);
});
test('new themes survive settings transport and have clear event entrances',()=>{
 for(const theme of ['mbg','kopdes','sd','palm']){
  const s=E.initial();Object.assign(s.settings,{environmentMode:'full',environmentAuto:false,environmentTheme:theme});
  A.ok(validate(s));for(const cfg of [projection(s).settings,L.settings(s.settings)])A.equal(V.resolve(cfg).theme,theme);
  const map=W.maps[theme];
  for(let y=theme==='palm'?55:79;y<=(theme==='palm'?76:118);y++)A.ok(map.walkable(240,y));
  if(theme!=='palm')A.equal(map.walkable(240,61),false);
 }
});
