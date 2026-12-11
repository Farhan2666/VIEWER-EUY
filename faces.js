'use strict';
function createFaces(){
 const landmarks=[[13,2,20,2,5,"dmbn8n8n8nblbl"],[14,2,21,1,8,"emco9o9o9ocmdm"],[13,2,20,2,3,"dmcn9n9n9ncmcm"],[13,2,20,1,5,"dlcn8n8n8nblcl"],[12,2,19,2,11,"9lam8m8m8malal"],[12,2,19,1,8,"ckam7m7m7makbk"],[11,2,18,2,10,"bkal7l7l7l9k9k"],[11,1,17,2,8,"bj9k6k6k6k8j9j"],[10,2,17,1,5,"ai9k5k5k5k8i8i"],[9,2,16,1,8,"9h7j4j4j4j7h7h"],[8,2,15,2,3,"8h7i4i4i4i6h8h"],[8,2,15,2,5,"8h7i3i3i3i6g7g"],[7,2,14,2,8,"7g6h3h3h3h5g5g"],[7,2,14,1,14,"7f5h2h2h2h5f5f"],[7,2,13,2,8,"7f5g2g2g2g5f5f"],[14,2,21,1,5,"emcmcocobobocm"],[14,2,21,2,8,"eneoco9ococodn"],[14,2,20,2,3,"9m9n9o9o9o9o9m"],[14,2,21,2,7,"ananao9oaoaoan"],[13,2,20,2,11,"9m9n9n8n9n9n9m"],[13,2,20,1,8,"dlcnbnbnbnbnbl"],[12,2,19,1,10,"ckbkamamamamak"],[11,2,18,2,15,"bk9k9l6l9l9l9k"],[11,2,18,2,5,"bk9k8l8l8l8l9j"],[10,2,17,2,8,"aj8k8k8k8k8k8j"],[9,2,16,2,3,"5i5j5j4j4j5j5i"],[8,2,15,2,5,"8h7h6i3i6i6i7h"],[8,2,15,2,8,"8h7i5i5i5i5i6g"],[7,2,14,2,14,"7g6g5h5h5h5h5g"],[8,1,14,2,7,"3g3g3h3h3h3h3g"]];
 const palette=[[0,0,0],[24,20,26],[91,78,87],[239,225,219],[244,209,172],[150,97,93],[79,57,76],[223,160,156],[53,52,75],[78,49,54],[155,173,214],[218,161,109],[91,101,149],[159,154,164],[104,152,169],[149,105,158]];
 const ink=[46,31,38],mouth=[132,57,65],tongue=[238,133,143],tear=[77,174,235],shine=[179,232,255],pink=[231,93,130];
 function pixels(input,id,mood="neutral",dir="front",blink=false,talk=false){
  const out=new Uint8ClampedArray(input),a=landmarks[id];if(!a||out.length!==24*44*4)return out;
  const [l,lw,r,rw,hair,mask]=a,cx=Math.floor((l+lw-1+r)/2);
  const src=(x,y)=>Array.from(input.slice((y*24+x)*4,(y*24+x)*4+3));
  const put=(x,y,c)=>{if(x<0||x>=24||y<18||y>24)return;let p=(y*24+x)*4;if(input[p+3]<128)return;out[p]=c[0];out[p+1]=c[1];out[p+2]=c[2];};
  const bar=(x,y,w,c)=>{for(let j=0;j<w;j++)put(x+j,y,c)};
  if(dir==="back"){
   for(let y=18;y<=24;y++){let lo=parseInt(mask[(y-18)*2],36),hi=parseInt(mask[(y-18)*2+1],36);for(let x=lo;x<hi;x++)put(x,y,palette[hair]);}
   return out;
  }
  if(mood==="neutral"&&!blink&&!talk)return out;
  const skin=src(cx,21),skin2=src(cx,22);
  // Only the annotated eye rectangles are erased. No guessed face bounding box.
  if(blink||["happy","laugh","love","sad","sleepy"].includes(mood)){
   for(const [x,w] of [[l,lw],[r,rw]])for(let y=18;y<=21;y++)bar(x,y,w,skin);
   for(const [x,w] of [[l,lw],[r,rw]]){
    const mid=x+Math.floor((w-1)/2);
    if(mood==="love"){
     bar(mid-1,18,3,pink);bar(mid-1,19,3,pink);put(mid,20,pink);put(mid,18,[255,188,201]);
    }else if(mood==="happy"||mood==="laugh"){
     put(mid,19,ink);put(mid-1,20,ink);put(mid+1,20,ink);
    }else{
     bar(mid-1,20,3,ink);
     if(mood==="sad"){put(mid,21,shine);put(mid,22,tear);put(mid,23,tear);put(mid,24,shine);}
    }
   }
  }
  if(mood==="angry"){put(l,18,ink);put(l+1,19,ink);put(r+rw-1,18,ink);put(r,19,ink);}
  if(["happy","laugh","love"].includes(mood)){bar(cx-1,23,3,mouth);bar(cx,24,1,tongue);}
  else if(mood==="sad"){put(cx,23,mouth);put(cx-1,24,mouth);put(cx+1,24,mouth);}
  else if(mood==="surprised"){bar(cx,22,1,mouth);bar(cx-1,23,3,mouth);put(cx,24,tongue);}
  else if(mood==="angry"){bar(cx-1,23,3,mouth);put(cx-1,22,mouth);}
  else if(talk){bar(cx,23,1,mouth);}
  else if(mood==="sleepy"){put(cx,23,mouth);}
  return out;
 }
 return {landmarks,pixels};
}
const ViewerFaces=createFaces();
if(typeof module!=='undefined')module.exports=ViewerFaces;
