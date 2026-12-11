'use strict';
function createWardrobe(){
 const tiers=[{name:"Basic",min:1,color:"#6d7892"},{name:"Adventurer",min:10,color:"#a87950"},{name:"Forest cloak",min:20,color:"#547444"},{name:"Street gamer",min:30,color:"#536fa6"},{name:"Royal guard",min:40,color:"#544575"},{name:"Legend",min:50,color:"#3c4c91"}];
 const accessoryNames=["Pita / scarf","Jepit bintang","Pin kecil","Bandana","Kacamata","Topi","Headphone","Bros permata","Mahkota","Halo"];
 const shades=["#f2c85a","#75bfe0","#e883a0","#b5a0e4","#7dc69b"];
 const tier=id=>id===60?6:Math.max(0,Math.min(5,id-29));
 const outfitName=id=>id<30?"Basic "+(id+1):id===60?"Gift exclusive":tiers[tier(id)].name+" · Lv "+tiers[tier(id)].min;
 const accessoryLevel=v=>Math.max(0,Math.min(50,Math.floor(Number(v.level)||1)));
 const selectedAccessory=v=>v.accessory===-1?0:v.accessory>0?Math.min(accessoryLevel(v),v.accessory):accessoryLevel(v);
 const accessoryName=n=>n<=0?"Tanpa aksesori":accessoryNames[Math.min(9,Math.floor((n-1)/5))]+" · "+n;
 // Seal interior transparent holes; never fill the outside background or deliberate gaps between shoes.
 function seal(input,w=24,h=44){
  const out=new Uint8ClampedArray(input),outside=new Uint8Array(w*h),q=[];
  const push=(x,y)=>{if(x<0||x>=w||y<0||y>=h)return;const k=y*w+x;if(!outside[k]&&input[k*4+3]<128){outside[k]=1;q.push(k);}};
  for(let x=0;x<w;x++){push(x,0);push(x,h-1)}for(let y=0;y<h;y++){push(0,y);push(w-1,y)}
  for(let i=0;i<q.length;i++){const k=q[i],x=k%w,y=Math.floor(k/w);push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1)}
  const nearest=(x,y)=>{for(let r=1;r<=5;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;let a=x+dx,b=y+dy;if(a>=0&&a<w&&b>=0&&b<h&&input[(b*w+a)*4+3]>=128)return input.slice((b*w+a)*4,(b*w+a)*4+3)}return [40,32,42]};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=y*w+x,p=k*4;if(input[p+3]>=128){out[p+3]=255;continue}if(!outside[k]){out.set(nearest(x,y),p);out[p+3]=255}else{out[p+3]=0}}
  // Bridge small interior gaps within the head/torso, even if a narrow crack touches the outside. Preserve the shoe gap.
  if(w===24&&h===44)for(let y=7;y<=35;y++){let prev=-1;for(let x=0;x<w;x++){let p=(y*w+x)*4;if(out[p+3]===255){if(prev>=0&&x-prev>=2&&x-prev<=4){for(let j=prev+1;j<x;j++){const k=(y*w+j)*4;if(out[k+3]===0&&((y>0&&out[k-w*4+3]===255)||(y<h-1&&out[k+w*4+3]===255))){out.set(nearest(j,y),k);out[k+3]=255;}}}prev=x;}}}
  return out;
 }
 // Reconstruct a continuous opaque core, including wide cracks that connect to the exterior.
 function solidCore(input,w=24,h=44){
  const out=seal(input,w,h);if(w!==24||h!==44)return out;
  const rows=[];for(let y=0;y<h;y++){let lo=w,hi=-1;for(let x=0;x<w;x++)if(out[(y*w+x)*4+3]){lo=Math.min(lo,x);hi=Math.max(hi,x)}rows.push({lo,hi});}
  const head=rows.slice(8,26).filter(r=>r.hi-r.lo>=5),body=rows.slice(26,36).filter(r=>r.hi-r.lo>=3);if(!head.length||!body.length)return out;
  const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)],hc=median(head.map(r=>Math.round((r.lo+r.hi)/2))),bc=median(body.map(r=>Math.round((r.lo+r.hi)/2)));
  for(let y=9;y<=36;y++){
   const r=rows[y],center=y<26?hc:bc,half=y<26?3:y<29?2:3;
   let left=Math.max(0,Math.min(r.hi>=r.lo?r.lo+1:center-half,center-half)),right=Math.min(w-1,Math.max(r.hi>=r.lo?r.hi-1:center+half,center+half));
   for(let x=left;x<=right;x++){let p=(y*w+x)*4;if(out[p+3])continue;let best=null,dist=Infinity;
    for(let yy=Math.max(0,y-4);yy<=Math.min(h-1,y+4);yy++)for(let xx=Math.max(0,x-5);xx<=Math.min(w-1,x+5);xx++){let k=(yy*w+xx)*4,d=Math.abs(yy-y)*2+Math.abs(xx-x);if(input[k+3]>=128&&d<dist){best=input.slice(k,k+3);dist=d;}}
    out.set(best||[42,32,48],p);out[p+3]=255;
   }
  }
  return out;
 }
 function bounds(data,w=24,h=44,y0=0,y1=h){let x0=w,x1=-1,a=h,b=-1;for(let y=y0;y<Math.min(h,y1);y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=128){x0=Math.min(x0,x);x1=Math.max(x1,x);a=Math.min(a,y);b=Math.max(b,y)}return x1<0?null:{x0,x1,y0:a,y1:b,cx:Math.round((x0+x1)/2)}}
 function costume(ctx,id,cx,gender,back=false){
  const k=tier(id);if(!k)return;const female=gender==="female",ink="#231e2b",gold="#e5bc65",white="#f4e6d6",p=tiers[k]?.color||"#b04768";
  const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(cx+x,y,w,h)};
  // Distinct silhouettes, not just color replacement. Shared neck and shoe positions.
  if(k===1){r(-6,27,13,11,ink);r(-5,28,11,8,p);r(-3,28,3,7,white);r(1,28,2,7,"#7d563f");r(-5,35,11,2,"#5a3b32");r(1,35,3,3,gold);if(female){r(-7,37,15,2,ink);r(-6,37,13,1,p);}}
  if(k===2){r(-7,26,15,12,ink);r(-6,27,13,10,p);r(-8,34,17,4,ink);r(-7,34,15,3,"#49673b");r(-5,28,2,8,gold);r(4,28,2,8,gold);r(-1,29,3,2,gold);}
  if(k===3){r(-6,27,13,11,ink);r(-5,28,11,9,p);r(-2,28,5,8,white);r(-6,30,2,5,"#91b4dd");r(5,30,2,5,"#91b4dd");r(-5,36,11,1,"#27384e");if(!back)r(2,30,3,2,"#c5e4ff");}
  if(k>=4){r(-8,27,17,12,ink);r(-7,28,15,10,k===6?"#a54461":p);r(-8,34,3,5,k===5?"#596bcb":"#835b9c");r(6,34,3,5,k===5?"#596bcb":"#835b9c");r(-7,28,4,2,gold);r(4,28,4,2,gold);r(-5,31,2,6,gold);r(4,31,2,6,gold);r(-4,36,9,1,gold);if(k===5||k===6){r(-7,27,15,2,white);r(-8,37,4,2,white);r(5,37,4,2,white);}if(!back){r(-1,30,3,4,ink);r(0,31,1,2,k===6?"#ff97b2":"#9cddff");}}
  if(female&&k>=3){r(-6,37,13,2,ink);r(-5,37,11,1,k===6?"#a54461":p)}
 }
 function accessory(ctx,n,cx,top,back=false){
  if(n<=0)return;let k=Math.min(9,Math.floor((n-1)/5)),col=shades[(n-1)%5],ink="#272330",r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(cx+x,top+y,w,h)};
  if(k===0){r(-5,23,11,2,ink);r(-4,23,9,1,col);r(3,24,2,4,col)}
  else if(k===1){r(4,7,5,2,ink);r(5,5,1,6,col);r(3,7,5,1,col)}
  else if(k===2){r(3,24,4,4,ink);r(4,25,2,2,col)}
  else if(k===3){r(-7,8,15,3,ink);r(-6,9,13,1,col);r(6,10,2,4,col)}
  else if(k===4&&!back){r(-7,16,15,4,ink);r(-6,17,4,2,col);r(3,17,4,2,col)}
  else if(k===5){r(-7,1,15,5,ink);r(-5,1,11,3,col);r(-8,5,17,2,col)}
  else if(k===6){r(-8,4,17,2,ink);r(-7,5,15,1,col);r(-9,10,4,8,ink);r(6,10,4,8,ink);r(-8,11,2,6,col);r(7,11,2,6,col)}
  else if(k===7){r(-2,23,5,5,ink);r(-1,24,3,3,col);r(0,24,1,1,"#fff")}
  else if(k===8){r(-6,1,13,5,ink);for(let x of [-5,0,5])r(x,-1,2,5,col);r(-5,4,11,1,"#eac56d")}
  else if(k===9){r(-7,-3,15,2,ink);r(-6,-3,13,1,col);r(-8,-2,2,2,col);r(7,-2,2,2,col)}
 }
 return {tiers,tier,outfitName,accessoryLevel,selectedAccessory,accessoryName,seal,solidCore,bounds,costume,accessory};
}
const ViewerWardrobe=createWardrobe();
if(typeof module!=='undefined')module.exports=ViewerWardrobe;
