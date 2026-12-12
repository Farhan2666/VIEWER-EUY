'use strict';
function createPixelArt(){
 const W=48,H=64,INK="#201c2b";
 const hair=["#754637","#dce2ed","#473252","#293c66","#58774a","#3b303a","#be4337","#468bcd","#936b3d","#393340","#a54c52","#604763","#b78b45","#5a5268","#dcae62","#d77f9a","#ebddeb","#7054aa","#473744","#a48fbe","#d9bdaa","#e0ae54","#4b82cc","#a869bd","#527b56","#c777a5","#e8c2c6","#d65f79","#597e9c","#925847"];
 const clothes=["#b34f4d","#6c83ac","#b8894c","#536caa","#72935d","#544d63","#b44c46","#4f7eb7","#a97b4e","#574a7d","#913d55","#7c7699","#bc9a50","#697797","#b6a04a","#d87396","#bdadcd","#7761b4","#685468","#b595c5","#a79171","#d8ae60","#5b9ada","#b77fcb","#689c73","#bb6f9e","#d9aaa9","#b95c79","#6e98bd","#b67b5f"];
 const skins=["#edba96","#e4a983","#f4c9a5","#ca946c","#f0c3a1","#b77c5b"];
 const tiers=[null,["#644433","#a9754a","#edcf92"],["#304e40","#58855b","#c2d599"],["#343c62","#617cb2","#9bdded"],["#4a365d","#8a65a5","#f7d58c"],["#294977","#6793df","#ffe2a1"],["#713653","#cc7795","#fff0b8"]];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number(n)||0)),I=Math.round;
 const rgb=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
 const shade=(s,k)=>"#"+rgb(s).map(n=>clamp(I(n*k),0,255).toString(16).padStart(2,"0")).join("");
 function surface(w,h){
  const data=new Uint8ClampedArray(w*h*4),colors=new Map();
  function color(s){if(!colors.has(s))colors.set(s,rgb(s));return colors.get(s);}
  function rect(x,y,a,b,s){x=I(x);y=I(y);a=I(a);b=I(b);if(a<=0||b<=0)return;const c=color(s);for(let yy=Math.max(0,y);yy<Math.min(h,y+b);yy++)for(let xx=Math.max(0,x);xx<Math.min(w,x+a);xx++){const k=(yy*w+xx)*4;data[k]=c[0];data[k+1]=c[1];data[k+2]=c[2];data[k+3]=255;}}
  function line(x,y,u,v,s,width=1){x=I(x);y=I(y);u=I(u);v=I(v);let dx=Math.abs(u-x),dy=-Math.abs(v-y),sx=x<u?1:-1,sy=y<v?1:-1,e=dx+dy;for(let i=0;i<512;i++){rect(x-Math.floor(width/2),y-Math.floor(width/2),width,width,s);if(x===u&&y===v)break;let t=2*e;if(t>=dy){e+=dy;x+=sx;}if(t<=dx){e+=dx;y+=sy;}}}
  function poly(points,s,edge=INK){const p=points.map(q=>q.map(I)),min=Math.max(0,Math.min(...p.map(q=>q[1]))),max=Math.min(h-1,Math.max(...p.map(q=>q[1])));for(let y=min;y<=max;y++){const xs=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[c,d]=p[i];if((b<=y&&d>y)||(d<=y&&b>y))xs.push(a+(y-b)*(c-a)/(d-b));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const a=Math.ceil(xs[i]),b=Math.floor(xs[i+1]);rect(a,y,b-a+1,1,s);}}if(edge)for(let i=0;i<p.length;i++)line(...p[i],...p[(i+1)%p.length],edge);}
  function ellipse(x,y,rx,ry,s,edge=INK){for(let yy=-ry;yy<=ry;yy++){const a=I(rx*Math.sqrt(Math.max(0,1-yy*yy/(ry*ry||1))));rect(x-a,y+yy,2*a+1,1,s);if(edge){rect(x-a,y+yy,1,1,edge);rect(x+a,y+yy,1,1,edge);}}if(edge){rect(x-rx*.25,y-ry,I(rx*.5)+1,1,edge);rect(x-rx*.25,y+ry,I(rx*.5)+1,1,edge);}}
  function star(x,y,s){rect(x-1,y-4,3,9,s);rect(x-4,y-1,9,3,s);rect(x-2,y-2,5,5,s);rect(x,y,1,1,"#ffffff");}
  return {w,h,data,rect,line,poly,ellipse,star};
 }
 const haircut=[
 [[-12,-7],[-12,-13],[-7,-18],[1,-19],[8,-17],[13,-12],[13,-5],[8,-8],[4,-3],[0,-8],[-4,-4],[-7,-8]],
 [[-13,-6],[-15,-12],[-9,-13],[-11,-18],[-3,-16],[1,-21],[5,-16],[12,-18],[11,-12],[15,-10],[10,-4],[4,-8],[0,-3],[-5,-8]],
 [[-13,-6],[-12,-14],[-6,-18],[6,-18],[13,-12],[13,-4],[7,-7],[1,-5],[-5,-7],[-9,-3]],
 [[-13,-5],[-12,-13],[-5,-18],[7,-17],[13,-11],[12,-3],[5,-5],[2,-9],[-2,-4],[-8,-8]],
 [[-13,-6],[-13,-12],[-5,-20],[5,-20],[13,-12],[13,2],[9,5],[7,-7],[0,-11],[-7,-7],[-9,5],[-13,2]],
 [[-13,-5],[-14,-12],[-9,-16],[-4,-14],[0,-19],[6,-14],[12,-16],[14,-9],[10,-3],[5,-8],[1,-4],[-4,-9],[-9,-4]],
 [[-13,-5],[-14,-12],[-9,-18],[-4,-15],[1,-21],[6,-15],[12,-18],[13,-10],[9,-3],[4,-6],[0,-2],[-5,-7],[-9,-4]],
 [[-13,-5],[-12,-15],[-5,-19],[6,-18],[13,-12],[13,-4],[7,-7],[2,-2],[-3,-7],[-7,-4]],
 [[-12,-5],[-12,-13],[-7,-17],[7,-17],[13,-12],[12,-5],[6,-7],[0,-7],[-5,-5],[-9,-6]],
 [[-13,-4],[-12,-15],[-7,-18],[4,-19],[12,-14],[14,-7],[10,1],[6,-6],[1,-4],[-2,-8],[-7,-4]],
 [[-13,-5],[-13,-14],[-8,-18],[6,-19],[13,-11],[13,-2],[7,-6],[2,-8],[-4,-3],[-8,-9]],
 [[-12,-4],[-13,-14],[-7,-19],[3,-19],[10,-15],[14,-7],[11,4],[8,-2],[5,-8],[-2,-5],[-6,-8]],
 [[-13,-5],[-12,-12],[-7,-16],[7,-16],[12,-11],[13,-5],[8,-8],[0,-6],[-7,-8]],
 [[-12,-4],[-12,-15],[-7,-18],[5,-18],[11,-13],[13,-5],[9,-2],[4,-8],[-1,-5],[-7,-7]],
 [[-13,-5],[-14,-12],[-7,-17],[-2,-20],[1,-15],[7,-18],[12,-13],[14,-6],[8,-5],[3,-8],[-2,-4],[-7,-8]]
 ];
 function avatar(v,p={},dir="front",mood="neutral",action="idle",phase=0,gold=0){
  const a=surface(W,H),{rect:r,line:l,poly:P,ellipse:e,star}=a;
  const id=clamp(Math.floor(v.base),0,29),out=Number.isInteger(v.outfit)?v.outfit:id,female=v.gender==="female"||v.gender!=="male"&&id>=15,back=dir==="back",side=dir==="left"||dir==="right",faceSide=dir==="left"?-1:1;
  const tier=out===60?6:out>=30?clamp(out-29,1,5):0;
  const base=clothes[out>=0&&out<30?out:id],palette=tiers[tier]||[shade(base,.58),base,shade(base,1.36)],dark=palette[0],mid=palette[1],light=palette[2];
  const skin=skins[id%skins.length],skinShadow=shade(skin,.78),hairColor=gold>.2?"#e8bd49":hair[id],hairDark=shade(hairColor,.54),hairLight=shade(hairColor,1.25);
  const z=((Number(phase)||0)%1+1)%1,walk=action==="walk",dance=action==="dance",jump=action==="jump"||action==="cheer"||action==="victory",sit=action==="sit"||action==="sleep";
  let bob=clamp(p.bob,-3,7),air=clamp(p.air,0,8),hip=clamp(p.hip,-6,6),sl=clamp(p.strideL,-9,9),sr=clamp(p.strideR,-9,9),ll=clamp(-p.legL,0,8),lr=clamp(-p.legR,0,8);
  if(walk){const q=Math.sin(z*Math.PI*2);sl=q*5;sr=-q*5;ll=Math.max(0,q)*4;lr=Math.max(0,-q)*4;bob=Math.abs(q)*1.4;air=0;}
  if(jump)air=Math.max(air,Math.sin(z*Math.PI)*5);
  if(dance){sl*=.9;sr*=.9;}
  if(sit){bob=-5;air=0;sl=-2;sr=2;ll=1;lr=1;}
  const cx=24+I(hip*.65),hy=25-I(bob*.75)-I(air)+(sit?3:0),shoulder=hy+8,waist=hy+22,shoeY=57-I(air);
  const armL=clamp(p.armL,-12,5),armR=clamp(p.armR,-12,5),forward=side?faceSide*2:0;
  const foot=(sign,stride,lift)=>{const fx=24+sign*5+I(stride)+forward,fy=shoeY-I(lift),kx=cx+sign*4+I(stride*.4),ky=waist+6;
   l(cx+sign*4,waist,kx,ky,INK,7);l(kx,ky,fx,fy-3,INK,7);l(cx+sign*4,waist,kx,ky,dark,5);l(kx,ky,fx,fy-3,dark,5);l(kx-1,ky,fx-1,fy-4,mid,2);
   P([[fx-4,fy-4],[fx+2,fy-4],[fx+5,fy-1],[fx+5,fy+2],[fx-4,fy+2]],"#39364a");r(fx-3,fy-3,4,2,tier>=4?light:shade(mid,1.3));r(fx-4,fy+1,8,1,"#88849a");};
  const arm=(sign,value,far=false)=>{const sx=cx+sign*(side?6:9),sy=shoulder+2,angle=clamp(-value*.13,-.6,1.65),ex=sx+I(sign*(3+Math.sin(angle)*5)),ey=sy+I(6*Math.cos(angle)),hx=ex+I(sign*(1+Math.sin(angle)*4)),ey2=ey+I(6*Math.cos(angle)-Math.max(0,angle-.55)*7);
   l(sx,sy,ex,ey,INK,7);l(sx,sy,ex,ey,far?dark:mid,5);l(ex,ey,hx,ey2,INK,6);l(ex,ey,hx,ey2,tier>=4?light:dark,4);e(hx,ey2,3,3,skin,INK);r(hx-1,ey2-1,2,1,shade(skin,1.12));return [hx,ey2];};
  if(tier===2||tier>=4||female&&id%3===1){
   const swing=I(Math.sin(z*Math.PI*2)*3);
   P([[cx-10,shoulder],[cx+10,shoulder],[cx+12+swing,waist+11],[cx+3+swing,waist+13],[cx-13+swing,waist+10]],dark);
   P([[cx-7,shoulder+2],[cx+7,shoulder+2],[cx+8+swing,waist+8],[cx-8+swing,waist+9]],mid,null);
   l(cx-8+swing,waist+8,cx+8+swing,waist+7,light);
  }
  const farSign=side?-faceSide:-1;foot(farSign,farSign<0?sl:sr,farSign<0?ll:lr);foot(-farSign,farSign<0?sr:sl,farSign<0?lr:ll);
  arm(farSign,farSign<0?armL:armR,true);
  P([[cx-8,shoulder-2],[cx+8,shoulder-2],[cx+10,shoulder+5],[cx+7,waist-1],[cx+5,waist+2],[cx-5,waist+2],[cx-8,waist-1],[cx-10,shoulder+4]],mid);
  r(cx-7,shoulder+3,2,Math.max(1,waist-shoulder-4),dark);r(cx+5,shoulder+3,2,Math.max(1,waist-shoulder-4),dark);
  r(cx-6,waist-3,12,3,dark);r(cx-2,waist-3,4,3,light);
  if(tier===0){if(id%3===0){l(cx-5,shoulder,cx+3,waist-5,light,2);r(cx+2,shoulder+3,4,3,dark);}else if(id%3===1){r(cx-2,shoulder,4,waist-shoulder-4,light);r(cx-5,shoulder+3,2,3,dark);}else{r(cx-6,shoulder+4,12,2,light);r(cx-1,shoulder+7,2,3,dark);}}
  if(tier===1){l(cx-6,shoulder,cx+5,waist-5,light,3);r(cx-5,waist-7,5,4,"#6e4a36");}
  if(tier===2){P([[cx-10,shoulder-1],[cx,shoulder+5],[cx+10,shoulder-1],[cx+7,shoulder+6],[cx,shoulder+9],[cx-7,shoulder+6]],dark);r(cx-1,shoulder+5,3,3,light);}
  if(tier===3){r(cx-6,shoulder+2,4,2,light);r(cx+2,shoulder+2,4,2,light);r(cx-2,shoulder+5,4,5,"#c5e5ee");r(cx-1,shoulder+6,2,3,dark);}
  if(tier>=4){P([[cx-10,shoulder-2],[cx-3,shoulder-2],[cx-5,shoulder+4],[cx-12,shoulder+4]],light);P([[cx+3,shoulder-2],[cx+10,shoulder-2],[cx+12,shoulder+4],[cx+5,shoulder+4]],light);P([[cx,shoulder+2],[cx+5,shoulder+5],[cx,shoulder+10],[cx-5,shoulder+5]],dark);P([[cx,shoulder+3],[cx+3,shoulder+5],[cx,shoulder+8],[cx-3,shoulder+5]],tier===6?"#ffc0dc":"#a9e8ff",null);r(cx-5,waist-2,10,2,light);}
  if(female&&tier!==3&&id%2===0){P([[cx-6,waist-3],[cx+6,waist-3],[cx+9,waist+4],[cx-9,waist+4]],mid);l(cx-8,waist+3,cx+8,waist+3,light);}
  const hand=arm(-farSign,farSign<0?armR:armL);
  // Every directional head is drawn from clean geometry rather than mirrored source pixels.
  const hx=cx+I(clamp(p.head,-4,4)*.35),headW=side?10:12,neckY=hy+6;
  if(female){const long=id%4!==1;P([[hx-11,hy-14],[hx+10,hy-14],[hx+13,hy-7],[hx+12,hy+(long?8:3)],[hx+6,hy+(long?10:4)],[hx-6,hy+(long?10:4)],[hx-13,hy+(long?8:3)],[hx-13,hy-7]],hairDark);}
  r(hx-3,neckY-1,6,4,skinShadow);
  P([[hx-headW+2,hy-13],[hx+headW-2,hy-13],[hx+headW,hy-8],[hx+headW,hy+1],[hx+headW-4,hy+6],[hx-4,hy+7],[hx-headW,hy+1],[hx-headW,hy-8]],back?hairDark:skin);
  if(!back){r(hx-headW+1,hy-3,2,5,skinShadow);r(hx-6,hy+4,12,2,skinShadow);r(hx-5,hy-11,8,2,shade(skin,1.1));
   if(side){const ex=hx+faceSide*5;r(ex-1,hy-3,3,4,INK);r(ex,hy-3,1,1,"#ffffff");r(hx+faceSide*(headW-1),hy,2,2,skin);r(hx+faceSide*5,hy+4,3,1,"#9d5a59");}
   else{for(const ex of [hx-5,hx+5]){r(ex-1,hy-3,3,4,INK);if(!p.blink&&mood!=="sleepy"){r(ex,hy-2,1,2,tier===6?"#bb638d":"#567a93");r(ex-1,hy-3,1,1,"#ffffff");}else r(ex-1,hy-1,3,1,skin);}r(hx-8,hy+1,2,1,"#d68e86");r(hx+7,hy+1,2,1,"#d68e86");r(hx-1,hy+4,mood==="laugh"||p.talk?3:2,mood==="laugh"||p.talk?2:1,"#955b5d");if(mood==="angry"){l(hx-7,hy-5,hx-3,hy-4,INK);l(hx+3,hy-4,hx+7,hy-5,INK);}}
  }
  const hairShape=haircut[id%15].map(([x,y])=>[hx+(side?I(x*.84):x),hy+y]);
  if(back){P([[hx-11,hy-16],[hx+7,hy-17],[hx+12,hy-12],[hx+13,hy+1],[hx+8,hy+6],[hx-8,hy+6],[hx-13,hy],[hx-13,hy-11]],hairColor);l(hx-8,hy-12,hx-8,hy+2,hairLight,2);l(hx+5,hy-12,hx+8,hy+3,hairDark,2);}
  else{P(hairShape,hairColor);l(hx-7,hy-14,hx-2,hy-16,hairLight,2);l(hx+1,hy-15,hx+5,hy-13,hairLight,2);l(hx-10,hy-9,hx-7,hy-12,hairDark,2);if(side){P([[hx-faceSide*10,hy-11],[hx-faceSide*3,hy-12],[hx-faceSide*4,hy+1],[hx-faceSide*10,hy+4]],hairColor);}}
  if(id===2||tier>=4){const metal=tier>=4?light:"#e1b36c";P([[hx-9,hy-15],[hx-11,hy-21],[hx-4,hy-17],[hx,hy-23],[hx+4,hy-17],[hx+11,hy-21],[hx+9,hy-14]],metal);r(hx-1,hy-19,3,3,tier===6?"#d96db6":"#78b9df");r(hx-8,hy-15,16,1,shade(metal,1.12));}
  else if(id===4||tier===2){P([[hx-13,hy-4],[hx-14,hy-15],[hx,hy-23],[hx+14,hy-15],[hx+13,hy-4],[hx+10,hy-12],[hx,hy-18],[hx-10,hy-12]],mid);l(hx-12,hy-13,hx,hy-21,light,2);}
  else if(id===12||id===27){P([[hx-13,hy-13],[hx-8,hy-16],[hx-6,hy-22],[hx+6,hy-22],[hx+9,hy-16],[hx+14,hy-13],[hx+14,hy-11],[hx-14,hy-11]],"#c39a53");r(hx-8,hy-16,16,2,"#6c4b3e");}
  else if(id===8||id===13||tier===3){l(hx-11,hy-12,hx-8,hy-17,dark,3);l(hx-8,hy-17,hx+8,hy-17,dark,3);l(hx+8,hy-17,hx+11,hy-11,dark,3);r(hx-13,hy-9,4,7,light);r(hx+9,hy-9,4,7,light);}
  else if(id>=15){if(id%5===0){e(hx-11,hy-9,4,4,hairColor);e(hx+11,hy-9,4,4,hairColor);}if(id%5===1){P([[hx+8,hy-15],[hx+14,hy-17],[hx+13,hy-10],[hx+8,hy-11]],"#efb2cc");}if(id%5===2){star(hx+8,hy-13,"#f2cb82");}if(id%5===3){r(hx-8,hy-15,16,2,"#e4a2c4");}if(id%5===4){e(hx-9,hy-14,3,3,"#f3bdcf");}}
  const maxAcc=clamp(Math.floor(v.level||1),0,50),acc=v.accessory===-1?0:v.accessory>0?Math.min(maxAcc,v.accessory):maxAcc;
  if(acc){const kind=Math.floor((acc-1)/5),col=["#edcb7e","#8bd8eb","#efa0bd","#b8b0f4","#97d4aa"][(acc-1)%5];if(kind===0){r(cx-6,shoulder-2,12,2,col);r(cx+4,shoulder,3,5,col);}else if(kind===1)star(hx+8,hy-10,col);else if(kind===2)r(cx+5,shoulder+3,3,3,col);else if(kind===3)r(hx-10,hy-11,20,2,col);else if(kind===4&&!back){r(hx-9,hy-3,18,1,INK);r(hx-8,hy-2,6,3,col);r(hx+2,hy-2,6,3,col);}else if(kind===5){P([[hx-10,hy-13],[hx-7,hy-19],[hx+7,hy-19],[hx+10,hy-13],[hx+13,hy-12],[hx-13,hy-12]],col);}else if(kind===6){r(hx-12,hy-9,4,7,col);r(hx+8,hy-9,4,7,col);}else if(kind===7)star(cx,shoulder+5,col);else if(kind===8){P([[hx-8,hy-15],[hx-8,hy-20],[hx-3,hy-16],[hx,hy-22],[hx+3,hy-16],[hx+8,hy-20],[hx+8,hy-15]],col);}else if(kind===9){r(hx-8,Math.max(1,hy-25),16,1,col);r(hx-10,Math.max(2,hy-24),2,2,col);r(hx+8,Math.max(2,hy-24),2,2,col);}}
  if(tier===6){for(const sign of [-1,1]){star(cx+sign*18,shoulder+2-I(Math.sin(z*6.28)*2),"#f7d0ed");}}
  if(["attack","combo","jump_attack","beam","kamehameha"].includes(action)){const [x,y]=hand,angle=-1.3+z*2.8,xx=x+I(Math.sin(angle)*17),yy=y-I(Math.cos(angle)*17);l(x,y,xx,yy,INK,5);l(x,y,xx,yy,"#c5dbea",3);l(x+1,y,xx+1,yy,"#ffffff");r(x-3,y-1,7,2,light);}
  if(/^giftfx[0-9]$/.test(action)){const n=Number(action.slice(-1)),x=hand[0],y=hand[1]-5;switch(n){case 0:l(x,y,x,y+7,"#66a36c",2);e(x,y,4,4,"#e46588");r(x-1,y-1,2,2,"#f8bbc7");break;case 1:P([[x-5,y-2],[x-3,y-4],[x,y-2],[x+3,y-4],[x+5,y-2],[x+5,y+1],[x,y+5],[x-5,y+1]],"#f17d9c");break;case 2:star(x,y,"#ffe19a");break;case 3:r(x-2,y-3,4,9,"#8dd0e1");r(x,y-3,5,2,"#8dd0e1");break;case 4:e(x,y,5,5,"#dfad43");e(x,y,3,3,"#ffe094");break;case 5:star(x,y,"#ffe8a2");break;case 6:e(x,y,5,5,"#9977cb");e(x-1,y-1,2,2,"#e4c5ff",null);break;case 7:star(x,y,"#eea7d4");star(x+6,y-5,"#9be3e3");break;case 8:P([[x,y-6],[x+4,y-1],[x,y+6],[x-4,y-1]],"#9ce3ed");l(x,y-5,x,y+4,"#e7ffff");break;case 9:P([[x-6,y+3],[x-6,y-3],[x-2,y],[x,y-5],[x+2,y],[x+6,y-3],[x+6,y+3]],"#eac975");break;}}
  return a;
 }
 function boss(kind,action="idle",phase=0){
  const a=surface(112,112),{rect:r,line:l,poly:P,ellipse:e,star}=a,k=clamp(Math.floor(kind),0,5),u=clamp(phase,0,1),pulse=Math.sin(u*Math.PI),s=Math.sin(u*Math.PI*2),attack=action==="attack",dy=I(attack?-5*pulse:2*s),xx=I(action==="hurt"?4*s:0),y=n=>n+dy,x=n=>n+xx;
  const pal=[["#22544d","#398d72","#9bddad"],["#3f3e52","#72778b","#c0c8ce"],["#6b293b","#c4543f","#ffbd75"],["#484459","#a9a2ab","#e9e3cf"],["#39294e","#74529e","#d09de5"],["#455583","#8c9bd3","#fff0b0"]][k],[d,m,h]=pal;
  const points=q=>q.map(([a,b])=>[x(a),y(b)]);
  const Q=(q,c,edge=INK)=>P(points(q),c,edge),R=(a,b,c,f,col)=>r(x(a),y(b),c,f,col),E=(a,b,c,f,col,edge=INK)=>e(x(a),y(b),c,f,col,edge);
  if(k===0){
   const squish=I(attack?7*pulse:2*s);Q([[10,91],[10,76],[17,59],[31,49+squish],[46,38+squish],[65,37+squish],[84,49+squish],[98,65],[102,83],[95,97],[78,103],[29,103]],m);
   Q([[17,87],[23,66],[36,55+squish],[53,46+squish],[70,49+squish],[88,64],[96,85],[82,96],[30,96]],h,null);Q([[20,86],[34,91],[72,92],[92,83],[82,98],[30,98]],d,null);
   E(42,74,5,7,INK);E(70,74,5,7,INK);R(40,70,3,3,"#ffffff");R(68,70,3,3,"#ffffff");R(49,85,14,3,d);Q([[35,40],[34,25],[45,31],[55,18],[65,31],[78,25],[76,40]],"#e4b763");R(52,29,6,6,"#de738f");R(39,36,33,3,"#fff0b0");
  }else if(k===1){
   const arm=I(attack?15*pulse:2*s);
   for(const sign of [-1,1]){const cx=56+sign*31;Q([[cx-10,48-arm],[cx+10,45-arm],[cx+14,65-arm],[cx+9,87-arm],[cx-12,88-arm],[cx-15,67-arm]],d);Q([[cx-9,51-arm],[cx+7,49-arm],[cx+10,65-arm],[cx-7,72-arm]],m);R(cx-8,51-arm,12,3,h);}
   Q([[32,46],[43,37],[69,37],[82,46],[86,69],[73,87],[40,87],[27,68]],m);Q([[37,50],[49,43],[68,43],[77,52],[68,73],[43,74]],d);Q([[56,49],[64,59],[56,69],[48,59]],"#81d5cf");Q([[38,80],[52,82],[50,103],[26,103],[29,93]],d);Q([[62,82],[78,80],[85,94],[86,103],[61,103]],d);
   Q([[35,28],[43,16],[67,16],[78,28],[73,44],[40,44]],m);R(44,21,23,3,h);R(42,32,9,4,"#ffdf80");R(61,32,9,4,"#ffdf80");R(49,40,15,2,d);l(x(34),y(57),x(45),y(64),h,2);l(x(69),y(77),x(79),y(68),h,2);
  }else if(k===3){
   const arm=I(attack?14*pulse:2*s);for(const sign of [-1,1]){const cx=56+sign*30;l(x(56+sign*13),y(48),x(cx),y(62-arm),INK,10);l(x(56+sign*13),y(48),x(cx),y(62-arm),h,6);l(x(cx),y(62-arm),x(cx+sign*6),y(78-arm),INK,9);l(x(cx),y(62-arm),x(cx+sign*6),y(78-arm),h,5);}
   Q([[38,42],[74,42],[80,73],[66,86],[45,86],[32,73]],d);for(let j=0;j<4;j++){l(x(40),y(48+j*6),x(72),y(48+j*6),h,3);R(53,46+j*6,6,4,m);}for(const sign of [-1,1]){l(x(56+sign*9),y(82),x(56+sign*17),y(101),h,7);R(56+sign*17-6,100,12,4,m);}
   Q([[35,21],[43,14],[69,14],[78,24],[76,42],[65,49],[47,49],[35,40]],h);E(45,32,7,6,INK);E(66,32,7,6,INK);R(44,31,3,3,"#b4e39c");R(65,31,3,3,"#b4e39c");Q([[56,36],[52,41],[60,41]],d,null);R(46,44,20,4,d);for(let i=0;i<5;i++)R(47+i*4,43,2,5,h);Q([[33,20],[34,6],[46,13],[56,3],[66,13],[78,6],[79,20]],"#d9b566");R(52,12,7,6,"#ac5d9b");if(attack)l(x(87),y(66-arm),x(102),y(28-arm),"#d2e1e7",6);
  }else{
   const wing=I(attack?14*pulse:8*s),cel=k===5,demon=k===4;
   if(cel){for(const sign of [-1,1])for(let j=0;j<4;j++){const bx=56+sign*(18+j*6),by=36+j*5-wing;Q([[56+sign*9,54],[bx,by-17],[bx+sign*8,by],[bx,by+19]],j%2?h:m);}}
   else for(const sign of [-1,1]){Q([[56+sign*10,54],[56+sign*44,20-wing],[56+sign*49,45-wing],[56+sign*43,69],[56+sign*22,79]],d);Q([[56+sign*13,54],[56+sign*40,29-wing],[56+sign*39,57-wing],[56+sign*24,72]],m);l(x(56+sign*13),y(54),x(56+sign*40),y(29-wing),h,2);}
   Q([[68,77],[87,85],[100,78],[108,86],[104,101],[91,106],[69,96]],m);Q([[39,47],[55,39],[73,46],[82,72],[73,92],[58,99],[35,91],[29,71]],m);Q([[49,55],[64,55],[72,73],[65,89],[44,89],[38,74]],h,null);for(let j=0;j<3;j++)R(46,67+j*7,19,1,d);
   Q([[35,27],[44,18],[68,18],[78,28],[76,47],[66,55],[46,55],[36,47]],m);
   for(const sign of [-1,1])Q([[56+sign*12,24],[56+sign*27,demon?5:11],[56+sign*24,27],[56+sign*17,31]],h);
   E(44,35,5,4,INK);E(67,35,5,4,INK);R(43,33,4,2,cel?"#aeffff":"#ffe294");R(66,33,4,2,cel?"#aeffff":"#ffe294");Q([[43,45],[69,45],[65,51],[47,51]],d);R(47,45,3,3,"#fff0c3");R(62,45,3,3,"#fff0c3");
   if(demon){star(x(56),y(61),"#dd98fb");Q([[47,16],[56,8],[65,16],[56,23]],"#c190e1");}
   if(cel){star(x(56),y(9),"#fff2b7");R(40,13,32,2,"#fff2b7");}
   if(attack){const len=I(22*pulse);Q([[49,52],[63,52],[72,52+len],[56,60+len],[40,52+len]],cel?"#a4e9ed":demon?"#c997e9":"#f0a050",null);}
  }
  if(action==="hurt"&&u<.65)for(let i=0;i<a.data.length;i+=4)if(a.data[i+3]){a.data[i]=I(a.data[i]*.65+255*.35);a.data[i+1]=I(a.data[i+1]*.65+190*.35);}
  if(action==="death"||action==="escape"){for(let i=3;i<a.data.length;i+=4)a.data[i]=I(a.data[i]*(1-u));}
  return a;
 }
 const cache=new Map(),maxCache=384;
 function tile(key,make){if(typeof document==="undefined")return null;if(cache.has(key)){const v=cache.get(key);cache.delete(key);cache.set(key,v);return v;}const a=make(),c=document.createElement("canvas");c.width=a.w;c.height=a.h;c.getContext("2d").putImageData(new ImageData(a.data,a.w,a.h),0,0);cache.set(key,c);while(cache.size>maxCache)cache.delete(cache.keys().next().value);return c;}
 function draw(ctx,v,p={},dir="front",mood="neutral",action="idle",phase=0,gold=0){
  const fields=["bob","air","hip","strideL","strideR","legL","legR","armL","armR","head","sittingBlend"],q=Object.fromEntries(fields.map(k=>[k,I((Number(p[k])||0)*.75)/.75]));q.blink=!!p.blink;q.talk=!!p.talk;
  const ph=Math.floor(((Number(phase)||0)%1+1)%1*20)/20,gl=Math.round(clamp(gold,0,1)*4)/4,key=JSON.stringify([v.base,v.outfit,v.gender,v.level>50?50:v.level,v.accessory,dir,mood,action,ph,gl,q]);
  const c=tile(key,()=>avatar(v,q,dir,mood,action,ph,gl));if(!c)return false;ctx.imageSmoothingEnabled=false;ctx.drawImage(c,-20,-48,40,53.333333);return true;
 }
 function drawBoss(ctx,id,action,phase,x,y,size){const ph=action==="death"||action==="escape"?Math.floor(clamp(phase,0,1)*20)/20:Math.floor(((Number(phase)||0)%1+1)%1*20)/20,c=tile("boss:"+id+":"+action+":"+ph,()=>boss(id,action,ph));if(!c)return false;ctx.imageSmoothingEnabled=false;ctx.drawImage(c,x-size/2,y-size,size,size);return true;}
 return {avatar,boss,draw,drawBoss,surface,cacheLimit:maxCache,hair,clothes};
}
const ViewerPixelArt=createPixelArt();if(typeof module!=='undefined')module.exports=ViewerPixelArt;
