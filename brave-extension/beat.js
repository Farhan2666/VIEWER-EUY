'use strict';
function createBeatTracker(){
 let smooth=0,bassSmooth=0,baseline=.02,previous=0,lastBeat=0,period=500,count=0,lastTime=0;
 function sample(bins,sampleRate,fftSize,now){
  let bass=0,total=0,n=0;const width=sampleRate/fftSize,max=Math.min(bins.length,Math.ceil(8000/width));
  for(let i=1;i<max;i++){const v=bins[i]/255;total+=v*v;n++;if(i*width>=40&&i*width<=220)bass+=v*v;}
  const raw=Math.sqrt(total/Math.max(1,n)),low=Math.sqrt(bass/Math.max(1,Math.floor(220/width)-Math.ceil(40/width)+1));
  smooth+= (raw-smooth)*.18;bassSmooth+=(low-bassSmooth)*.25;baseline+=(low-baseline)*.025;
  if(low>.10&&low>baseline*1.16&&low-previous>.025&&now-lastBeat>260){
   const gap=now-lastBeat;if(lastBeat&&gap>=300&&gap<=1000){period+= (gap-period)*.24;count=Math.min(8,count+1);}else count=Math.max(0,count-1);lastBeat=now;
  }previous=low;lastTime=now;
  return {energy:Math.min(1,smooth*1.5),bass:Math.min(1,bassSmooth),period,beatAge:lastBeat?Math.max(0,now-lastBeat):10000,confidence:now-lastBeat<period*3?count/8:0};
 }return {sample};
}
if(typeof module!=='undefined')module.exports={createBeatTracker};
