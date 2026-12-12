'use strict';
function createWardrobeArt(){
 const C=typeof module!=='undefined'?require('./cosmetics'):ViewerCosmetics;
 const ink='#252033',gold='#f5d28a',white='#fff4dc';
 const colors=['#d9a78c','#81cae0','#a18de5','#ee9bc1','#f5d47e','#d57964','#83d6d1','#c6b5ff','#f4ae6d','#e3ecff','#b6a0ff','#fff0cb','#d88baa'];
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 const shade=(h,m)=>'#'+rgb(h).map(n=>Math.min(255,Math.max(0,Math.round(n*m))).toString(16).padStart(2,'0')).join('');
 const r=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 function line(c,x,y,u,v,col,w=1){x=Math.round(x);y=Math.round(y);u=Math.round(u);v=Math.round(v);const dx=Math.abs(u-x),dy=-Math.abs(v-y),sx=x<u?1:-1,sy=y<v?1:-1;let e=dx+dy;for(let i=0;i<120;i++){r(c,x-Math.floor(w/2),y-Math.floor(w/2),w,w,col);if(x===u&&y===v)break;const t=2*e;if(t>=dy){e+=dy;x+=sx;}if(t<=dx){e+=dx;y+=sy;}}}
 function poly(c,p,col,edge=ink){for(let y=Math.min(...p.map(q=>q[1]));y<=Math.max(...p.map(q=>q[1]));y++){const xs=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[d,e]=p[i];if((b<=y&&e>y)||(e<=y&&b>y))xs.push(a+(y-b)*(d-a)/(e-b));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const x=Math.ceil(xs[i]);r(c,x,y,Math.floor(xs[i+1])-x+1,1,col);}}if(edge)for(let i=0;i<p.length;i++)line(c,...p[i],...p[(i+1)%p.length],edge);}
 function gem(c,x,y,col=gold){poly(c,[[x,y-3],[x+3,y],[x,y+3],[x-3,y]],col);r(c,x,y-1,1,1,white);}
 function spark(c,x,y,col){r(c,x-1,y-3,3,7,col);r(c,x-3,y-1,7,3,col);r(c,x,y,1,1,white);}
 // All clothing artwork is confined to y >=31; the original head pixels are untouched.
 function garment(c,v,dir){
  const s=C.current(v);if(!s)return false;const q=s.gift?10:s.rank,k=s.variant,m=s.color,d=shade(m,.48),h=shade(m,1.32),accent=q>=4?gold:shade(m,1.65),female=v.gender==='female',back=dir==='back';
  for(const x of [19,29]){poly(c,[[x-4,43],[x+4,43],[x+3,49],[x+5,52],[x+5,54],[x-5,54],[x-5,51],[x-3,48]],d);r(c,x-2,45,4,4,m);r(c,x-4,51,8,2,q>=5?accent:h);r(c,x-3,53,6,1,h);}
  for(const x of [12,36]){poly(c,[[x-3,31],[x+3,31],[x+4,35],[x+3,41],[x+2,43],[x-3,43],[x-4,39]],d);r(c,x-2,33,5,5,m);r(c,x-2,33,2,4,h);r(c,x-3,40,6,2,accent);if(q>=6)r(c,x-2,39,4,1,white);}
  const hem=female?46:44;poly(c,[[18,31],[30,31],[33,34],[31,40],[female?35:32,hem],[28,hem+1],[24,hem],[20,hem+1],[female?13:16,hem],[17,40],[15,34]],d);
  poly(c,[[19,32],[29,32],[31,35],[29,40],[female?32:30,hem-1],[24,hem-2],[female?16:18,hem-1],[19,39],[17,35]],m,null);
  if(k===0){line(c,19,33,22,40,h,2);line(c,25,33,29,40,d,2);r(c,18,42,12,2,d);r(c,22,42,4,2,accent);}
  if(k===1){poly(c,[[17,31],[22,31],[24,35],[20,38],[15,35]],h);poly(c,[[26,31],[31,31],[33,35],[28,38],[24,35]],h);line(c,18,34,29,42,accent,2);}
  if(k===2){r(c,18,33,12,2,h);r(c,22,35,4,8,d);r(c,23,36,2,5,accent);r(c,18,39,3,3,h);r(c,27,39,3,3,h);}
  if(k===3){poly(c,[[18,32],[24,35],[30,32],[31,37],[24,41],[17,37]],h);r(c,22,36,4,3,d);line(c,19,40,29,42,accent);}
  if(q===2){if(k===1)line(c,17,34,31,41,'#bd7f89',2);else if(k===2){r(c,17,33,14,2,accent);r(c,18,37,12,2,accent);}else{gem(c,24,36,accent);}}
  if(q===3){r(c,17,33,2,7,'#81ecdf');r(c,29,33,2,7,'#81ecdf');r(c,21,40,6,2,accent);}
  if(q>=4){const width=q>=7?6:4;for(const x of [15,33]){poly(c,[[x-width,31],[x+width,31],[x+width+1,34],[x,38],[x-width-1,35]],d);poly(c,[[x-width+1,31],[x+width-1,31],[x+width,34],[x,36],[x-width,34]],h);line(c,x-width+1,32,x+width-1,32,accent);if(q>=8)r(c,x-1,33,3,2,white);}
   poly(c,[[24,32],[30,35],[27,41],[24,44],[21,41],[18,35]],d);poly(c,[[24,33],[28,35],[24,40],[20,35]],q>=7?h:accent);gem(c,24,36,back?h:accent);r(c,18,43,12,2,accent);}
  if(q>=6){for(const x of [18,30]){line(c,x,38,x-1,43,accent);r(c,x-1,40,2,2,white);}if(q>=9){line(c,18,44,24,46,accent);line(c,30,44,24,46,accent);}}
  if(female){for(const x of [17,31]){poly(c,[[x-3,43],[x+3,43],[x+4,47],[x,49],[x-4,47]],d);line(c,x-2,46,x+2,47,h);if(q>=4)r(c,x-2,47,5,1,accent);}}
  if(back){r(c,21,33,6,2,d);gem(c,24,38,q>=5?accent:h);}
  return true;
 }
 function gear(v){const out=C.equipped(v),s=C.current(v);if(!s)return out;const q=s.gift?10:s.rank;const defaults=s.gift?{head:s.variant===2?13:12,back:s.variant===2?13:12,aura:11}:q>=5?{head:Math.min(11,q+1),back:Math.min(11,q+1),aura:q>=6?Math.min(10,q-1):0}:q>=4?{head:5,back:5}:q===3?{head:4}:{};for(const [slot,n] of Object.entries(defaults))if(!Object.hasOwn(v.gear||{},slot)&&C.allowed(v,C.item(slot,n)))out[slot]=n;return out;}
 function back(c,n,hip,bob,phase){if(!n)return;const m=colors[(n-1)%colors.length],d=shade(m,.48),h=shade(m,1.25),swing=Math.round(Math.sin((phase||0)*6.283)*2);c.save();c.translate(Math.round(hip),-Math.round(bob));if(n<=5){poly(c,[[15,32],[33,32],[35+swing,49],[24+swing,53],[13+swing,49]],d);poly(c,[[18,33],[30,33],[32+swing,48],[24+swing,50],[16+swing,48]],m);line(c,17+swing,48,31+swing,48,h);if(n===1||n===4){r(c,17,34,14,11,d);r(c,19,35,10,7,m);r(c,22,39,4,2,h);}if(n===2)line(c,19,43,30,30,h,3);}else{for(const sign of [-1,1]){const wing=n===6||n===13;const p=(x,y)=>[24+x*sign,y+swing];poly(c,[p(7,37),p(17,25),p(28,20),p(25,34),p(28,42),p(17,49),p(7,44)],d);for(let j=0;j<4;j++){const a=12+j*4;poly(c,[p(7,38),p(a,27+j*2),p(a+4,23+j*3),p(a+2,39+j),p(a-2,44+j)],j%2?h:m);if(!wing)line(c,...p(a,29+j*2),...p(a-2,42+j),white);}if(wing)line(c,...p(7,38),...p(28,20),h,2);}}c.restore();}
 function head(c,n){if(!n)return;const m=colors[(n-1)%colors.length],d=shade(m,.5);if(n===1){r(c,-12,-15,24,3,d);r(c,-11,-15,22,1,m);}else if(n===2||n===3){poly(c,[[-14,-15],[-10,-22],[10,-22],[14,-15],[16,-13],[-16,-13]],m);r(c,-10,-16,20,2,d);}else if(n===4){line(c,-13,-10,-9,-20,d,3);line(c,-9,-20,9,-20,d,3);line(c,9,-20,13,-10,d,3);r(c,-15,-12,5,8,m);r(c,10,-12,5,8,m);}else if(n===12){r(c,-10,-27,20,2,gold);r(c,-12,-25,2,2,white);r(c,10,-25,2,2,white);}else if(n===13){poly(c,[[-12,-15],[-16,-25],[-7,-19],[-5,-14]],m);poly(c,[[12,-15],[16,-25],[7,-19],[5,-14]],m);}else{const ht=Math.min(10,4+Math.floor(n/2));poly(c,[[-13,-15],[-13,-15-ht],[-6,-19],[0,-20-ht],[6,-19],[13,-15-ht],[13,-15]],n>=9?gold:m);r(c,-11,-16,22,2,white);gem(c,0,-19,m);if(n>=8){gem(c,-8,-19,m);gem(c,8,-19,m);}}}
 function face(c,n,dir){if(!n||dir==='back')return;const m=colors[(n-1)%colors.length];if(n===3||n===6){poly(c,[[-9,-7],[9,-7],[8,-1],[0,3],[-8,-1]],shade(m,.55));r(c,-6,-5,12,1,m);}else{for(const x of [-6,6]){r(c,x-4,-11,8,6,ink);r(c,x-3,-10,6,4,m);r(c,x-3,-10,2,1,white);}r(c,-2,-9,4,2,ink);if(n===7){r(c,2,-11,8,6,'#e4c77b');r(c,3,-10,6,4,m);}}}
 function neck(c,n,hip,bob){if(!n)return;const m=colors[(n-1)%colors.length],x=24+Math.round(hip),y=31-Math.round(bob);poly(c,[[x-8,y],[x+8,y],[x+5,y+4],[x,y+6],[x-5,y+4]],shade(m,.65));line(c,x-7,y+1,x,y+4,m);line(c,x,y+4,x+7,y+1,m);if(n>=3)gem(c,x,y+4,n>=4?gold:m);}
 function hand(c,n){if(!n)return;const m=colors[(n-1)%colors.length];if(n===1){line(c,1,12,1,-1,'#73a468',2);gem(c,1,-2,'#ea7896');}else if(n===2){r(c,-3,4,8,9,ink);r(c,-2,5,6,7,gold);r(c,0,5,2,7,white);r(c,-1,2,4,2,ink);}else if(n===5){r(c,-4,8,10,6,ink);r(c,-3,9,8,4,m);r(c,-2,10,3,1,white);}else{line(c,1,16,1,-9,ink,n===4||n===7||n===8||n===11?5:3);line(c,1,15,1,-8,m,n===4||n===7||n===8||n===11?3:1);if([4,7,8,11].includes(n)){r(c,-4,5,10,2,gold);line(c,1,-9,1,2,white);}else gem(c,1,-10,n>=9?gold:m);}}
 function aura(c,n,phase){if(!n)return;const m=colors[(n-1)%colors.length],count=n>=8?8:5;for(let i=0;i<count;i++){const a=i*6.283/count+(phase||0)*6.283,x=Math.round(24+Math.cos(a)*(n>=8?28:22)),y=Math.round(34+Math.sin(a)*17);if(n>=4)spark(c,x,y,m);else r(c,x,y,2,2,m);}if(n>=9){for(let i=0;i<8;i++){const a=i*6.283/8;r(c,24+Math.cos(a)*26,55+Math.sin(a)*5,3,1,m);}}}
 function pet(c,n,phase){if(!n)return;const m=colors[(n-1)%colors.length],d=shade(m,.55),x=46+Math.round(Math.sin((phase||0)*6.283)*2),y=49-Math.round(Math.max(0,Math.sin((phase||0)*6.283))*3);if(n===4){poly(c,[[x-6,y+5],[x-6,y],[x-3,y-4],[x+3,y-4],[x+6,y],[x+6,y+5]],m);}else{poly(c,[[x-7,y+5],[x-7,y],[x-5,y-4],[x+4,y-4],[x+7,y],[x+7,y+5]],m);if(n===3){r(c,x-5,y-12,3,9,d);r(c,x+2,y-12,3,9,d);r(c,x-4,y-11,1,6,m);r(c,x+3,y-11,1,6,m);}else{poly(c,[[x-6,y-3],[x-6,y-9],[x-1,y-5]],d);poly(c,[[x+6,y-3],[x+6,y-9],[x+1,y-5]],d);}if(n>=7){poly(c,[[x-5,y],[x-12,y-5],[x-12,y+2],[x-6,y+4]],d);poly(c,[[x+5,y],[x+12,y-5],[x+12,y+2],[x+6,y+4]],d);}}
  r(c,x-4,y-1,2,2,ink);r(c,x+2,y-1,2,2,ink);r(c,x-1,y+3,3,1,white);if(n>=10)spark(c,x,y-10,gold);
 }
 return {garment,gear,back,head,face,neck,hand,aura,pet};
}
const ViewerWardrobeArt=createWardrobeArt();if(typeof module!=='undefined')module.exports=ViewerWardrobeArt;
