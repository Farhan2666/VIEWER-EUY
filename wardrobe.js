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
 // Palette and silhouette layers at the original roster resolution; retain character IDs.
 const rigPalettes=[['#59465b','#a78664','#e9c698'],['#49352c','#9d7350','#e9c486'],['#273c32','#537859','#c5d59b'],['#30364e','#526c9c','#88d2dc'],['#322b4e','#6b5287','#edc878'],['#202f54','#496fbc','#ffe0a1'],['#492e49','#ad5879','#f7d9a4']];
 function rigOutfit(c,v){
  const id=v.outfit??v.base;if(id===v.base)return;
  const k=tier(id),pal=rigPalettes[k]||rigPalettes[0],d=c.getImageData(0,0,48,56),p=d.data;
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),shades=pal.map(rgb);
  for(let y=31;y<49;y++)for(let x=7;x<41;x++){const i=(y*48+x)*4,r=p[i],g=p[i+1],b=p[i+2],l=(r+g+b)/3;if(p[i+3]<150||l<35||(r>160&&r>g*1.15&&g>b*1.1&&g>85))continue;const a=shades[l<80?0:l<160?1:2];for(let j=0;j<3;j++)p[i+j]=a[j];}
  c.putImageData(d,0,0);if(id<30)return;
  const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const [dark,mid,light]=pal;
  r(16,32,16,12,dark);r(17,33,14,10,mid);r(23,33,2,9,light);r(16,42,16,3,dark);r(22,42,4,3,light);
  if(k===1){r(17,34,3,7,light);r(28,37,3,4,'#664534');}
  if(k===2){r(13,31,7,5,dark);r(28,31,7,5,dark);r(14,32,5,3,mid);r(29,32,5,3,mid);r(21,32,6,3,light);}
  if(k===3){r(15,34,5,3,light);r(28,34,5,3,light);r(18,40,3,2,'#b9e2eb');r(27,40,3,2,'#b9e2eb');}
  if(k>=4){r(12,31,8,6,dark);r(28,31,8,6,dark);r(13,32,6,3,light);r(29,32,6,3,light);r(21,35,6,5,dark);r(23,36,2,3,k===6?'#fca6c4':'#9dd8ff');r(16,45,5,4,mid);r(27,45,5,4,mid);}
  if(k>=5){r(16,31,16,2,light);r(18,46,3,3,light);r(27,46,3,3,light);}
 }
 function rigCape(c,v,hip,bob,action,phase,dir){
  const k=tier(v.outfit??v.base);if((v.outfit??v.base)<30||![2,4,5,6].includes(k))return;
  // Match the new garment palettes; cape is attached behind the shoulder pivot.
  const capeColors={2:['#252d32','#4b7858','#d2d99f'],4:['#2d253b','#775d92','#e6c47f'],5:['#222c44','#6a91be','#e5bc67'],6:['#422d48','#f0c9d6','#f9e2a6']};
  const [dark,mid,light]=capeColors[k],swing=Math.round(Math.sin((Number(phase)||0)*Math.PI*2)*(action==='idle'?1:3));c.save();c.translate(Math.round(hip),-Math.round(bob));
  c.fillStyle=dark;c.beginPath();c.moveTo(16,30);c.lineTo(32,30);c.lineTo(36+swing,49);c.lineTo(25+swing,52);c.lineTo(12+swing,49);c.closePath();c.fill();
  c.fillStyle=mid;c.beginPath();c.moveTo(18,31);c.lineTo(30,31);c.lineTo(33+swing,48);c.lineTo(25+swing,50);c.lineTo(15+swing,48);c.closePath();c.fill();
  c.fillStyle=light;c.fillRect(19,32,10,2);c.fillRect(16+swing,48,3,1);c.fillRect(29+swing,48,3,1);if(k>=4){c.fillRect(24+swing,47,1,3);c.fillRect(22+swing,48,5,1);}c.restore();
 }
 return {tiers,tier,outfitName,accessoryLevel,selectedAccessory,accessoryName,seal,solidCore,bounds,costume,accessory,rigOutfit,rigCape,rigPalettes};
}
const ViewerWardrobe=createWardrobe();
if(typeof module!=='undefined')module.exports=ViewerWardrobe;
