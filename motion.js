'use strict';
function createMotion(){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const moods=["neutral","happy","sad","angry","surprised","love","laugh","sleepy"];
 function mood(text){
  const s=String(text||"").toLowerCase();
  if(/(?:😢|😭|😔|😞|🥺|☹|🙁|💔|:\(|\b(?:sad|sedih|nangis|galau|kecewa|menangis)\b)/u.test(s))return "sad";
  if(/(?:😡|😠|🤬|\b(?:marah|kesal|geram|ngeselin)\b)/u.test(s))return "angry";
  if(/(?:😱|😮|😲|🤯|\b(?:kaget|astaga|wow|anjay)\b)/u.test(s))return "surprised";
  if(/(?:❤️|❤|💕|😍|🥰|😘|\b(?:love|sayang|cinta)\b)/u.test(s))return "love";
  if(/(?:😂|🤣|😆|\b(?:wkwk+|haha+|ngakak|lol)\b)/u.test(s))return "laugh";
  if(/(?:😴|🥱|\b(?:ngantuk|tidur|sleepy)\b)/u.test(s))return "sleepy";
  if(/(?:😀|😃|😄|😊|😁|🥳|\b(?:senang|happy|mantap|keren|gg|yeay)\b)/u.test(s))return "happy";
  return "neutral";
 }
 const cycle=(t,fps,n)=>Math.floor(Math.max(0,t)*fps)%n;
 const walk=[[-3,2,0],[-2,3,1],[0,1,2],[2,-1,1],[3,-2,0],[2,-3,1],[0,-1,2],[-2,1,1]];
 const dance=[[-3,1,0],[-4,2,2],[-2,4,4],[0,3,6],[3,1,3],[4,-2,1],[2,-4,3],[0,-3,6],[-3,2,4],[-4,1,2],[1,3,1],[0,0,0]];
 function pose(action,t,phase=0){
  let f=0,p={frame:0,legL:0,legR:0,armL:0,armR:0,bob:0,hip:0,head:0,headScale:1,blink:false};
  if(action==="walk"){f=cycle(t,10,8);let a=walk[f];Object.assign(p,{frame:f,legL:a[0],legR:a[1],armL:a[1],armR:a[0],bob:a[2]});}
  else if(action==="dance"||action==="coins"){f=cycle(t,12,12);let a=dance[f];Object.assign(p,{frame:f,legL:a[0],legR:a[1],armL:-4-a[2],armR:-4-a[2]+(f%2)*3,bob:a[2],hip:a[0],head:a[1]*.3});}
  else if(action==="hearts"){f=cycle(t,10,8);let a=[0,2,4,2,0,-2,-4,-2][f];Object.assign(p,{frame:f,hip:a,head:-a*.35,armL:-Math.abs(a),armR:-Math.abs(a),legL:a>0?1:0,legR:a<0?1:0,bob:Math.abs(a)*.2});}
  else if(action==="gift"){f=cycle(t,8,8);let a=[0,2,5,7,7,5,3,0][f];Object.assign(p,{frame:f,armL:-a,armR:-a,bob:[0,1,2,3,2,1,0,0][f]});}
  else if(action==="peek"){f=Math.min(7,Math.floor(t*8));let a=[1,1.12,1.28,1.48,1.72,1.72,1.4,1.1][f];if(t>3)a=1+Math.max(0,4-t)*.7;Object.assign(p,{frame:f,headScale:a,bob:1,armL:-2,armR:-2});}
  else if(action==="levelup"){f=cycle(t,10,8);Object.assign(p,{frame:f,bob:[0,2,4,6,4,2,1,0][f],armL:-5,armR:-5});}
  else if(action==="chat"){f=cycle(t,8,6);Object.assign(p,{frame:f,bob:[0,1,0,1,2,0][f],armR:[0,-1,-3,-2,-1,0][f]});}
  else{f=cycle(t+phase,4,4);Object.assign(p,{frame:f,bob:[0,1,1,0][f],blink:Math.floor((t+phase)*5)%23===0});}
  return p;
 }
 function layout(w,h,count,requested=1,space=12,maxRows=3){
  if(w<56||h<100||count<1)return {slots:[],scale:1,capacity:0,cols:0,rows:0};
  const scale=clamp(Number(requested)||1,.5,2);
  const s=clamp(Math.min(scale*1.35,w/105,h/135),.45,2.7);
  const cw=Math.max(92,Math.ceil(48*s+space+22)),ch=Math.ceil(68*s+65);
  const cols=Math.max(1,Math.floor(w/cw)),rows=Math.max(1,Math.min(maxRows,Math.floor(h/ch)));
  const capacity=cols*rows,n=Math.min(count,capacity),usedRows=Math.ceil(n/cols),cellW=w/cols,cellH=Math.min(ch,h/usedRows);
  const slots=[];
  for(let i=0;i<n;i++){const row=Math.floor(i/cols),col=i%cols;const left=col*cellW,top=h-(row+1)*cellH;slots.push({i,row,col,left,top,w:cellW,h:cellH,x:left+cellW/2,y:top+cellH-32});}
  return {slots,scale:s,capacity,cols,rows:usedRows};
 }
 function direction(dx,dy,old="front"){if(Math.abs(dx)<.25&&Math.abs(dy)<.25)return old;if(Math.abs(dx)>Math.abs(dy)*1.25)return dx<0?"left":"right";return dy<0?"back":"front";}
 return {moods,mood,pose,layout,direction,clamp};
}
const ViewerMotion=createMotion();
if(typeof module!=='undefined')module.exports=ViewerMotion;
