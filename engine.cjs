(function(g){
"use strict";
const keys=["North Gate","South Gate"];
const chars="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const plate=s=>String(s??"").toUpperCase().replace(/[ -]/g,"").trim();
const isDemo=s=>/^ZZ\d{2}[A-Z]{2}\d{4}$/.test(plate(s));
const shown=s=>s.replace(/^(ZZ\d{2})([A-Z]{2})(\d{4})$/,"$1 $2 $3");
function validate(e){
 if(!e||!isDemo(e.plate))throw Error("The demo only accepts fictional ZZ plates in the format ZZ 00 AA 1234.");
 if(!keys.includes(e.gate)||!["ENTRY","EXIT"].includes(e.direction))throw Error("Choose a checkpoint and a direction.");
 const time=Number(e.time);if(!Number.isFinite(time)||time<1)throw Error("The event time is invalid.");
 return {plate:plate(e.plate),gate:e.gate,direction:e.direction,time,method:e.method==="ocr"?"ocr":"manual"};
}
function register(items,draft){
 const e=validate(draft);
 if(items.length>=1000)throw Error("The local log is full. Export it before starting a new one.");
 if(items.some(x=>x.plate===e.plate&&x.gate===e.gate&&x.direction===e.direction&&Math.abs(e.time-x.time)<=90_000))return {items,duplicate:true};
 return {items:[...items,e],duplicate:false};
}
function reconcile(items,now=Date.now(),dwellLimit=6*60*60_000){
 const chronological=[...items].sort((a,b)=>a.time-b.time), parked=new Map(), sessions=[], exceptions=[], latest=new Map();
 for(const e of chronological){
  latest.set(e.plate,e);
  const entry=parked.get(e.plate);
  if(e.direction==="ENTRY"){
   if(entry)exceptions.push({plate:e.plate,type:"Repeated entry",time:e.time,gate:e.gate,details:"An earlier entry is still open."});
   else parked.set(e.plate,e);
  }else{
   if(!entry)exceptions.push({plate:e.plate,type:"Exit without entry",time:e.time,gate:e.gate,details:"No open entry matches this exit."});
   else {sessions.push({plate:e.plate,entry,exit:e,mins:(e.time-entry.time)/60_000});parked.delete(e.plate);}
  }
 }
 for(const [p,e] of parked)if(now-e.time>=dwellLimit)exceptions.push({plate:p,type:"Long stay / check exit",time:e.time,gate:e.gate,details:"Open longer than the configured threshold; confirm before treating this as a missed exit."});
 const a=sessions.map(x=>x.mins).sort((x,y)=>x-y),i=Math.floor(a.length/2);
 return {parked,sessions,exceptions,latest,median:a.length?(a.length%2?a[i]:(a[i-1]+a[i])/2):null};
}
function demo(now=Date.now()){
 const m=60_000,d=(p,g,x,k)=>validate({plate:p,gate:g,direction:x,time:now-k*m});
 return [d("ZZ01AB1234",keys[0],"ENTRY",480),d("ZZ02CD2468",keys[0],"ENTRY",165),d("ZZ02CD2468",keys[1],"EXIT",103),d("ZZ03EF9753",keys[1],"EXIT",76),d("ZZ04GH0182",keys[0],"ENTRY",32),d("ZZ05JK6719",keys[1],"ENTRY",19)];
}
function csv(items){
 return "plate,checkpoint,direction,observed_at,read_method\n"+[...items].sort((a,b)=>b.time-a.time).map(e=>[e.plate,e.gate,e.direction,new Date(e.time).toISOString(),e.method].join(",")).join("\n")+"\n";
}
function bounds(bitmap,w,h,x0=0,x1=w){
 let left=x1,right=x0-1,top=h,bottom=-1;
 for(let y=0;y<h;y++)for(let x=x0;x<x1;x++)if(bitmap[y*w+x]){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=y;}
 return right<left?null:{left,right,top,bottom};
}
function shape(data,w,b){
 const W=14,H=20,res=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const X=b.left+Math.min(b.right-b.left,Math.floor((x+.5)*(b.right-b.left+1)/W)),Y=b.top+Math.min(b.bottom-b.top,Math.floor((y+.5)*(b.bottom-b.top+1)/H));
  res[y*W+x]=data[Y*w+X];
 }
 return res;
}
function recognize(data,w,h,templates){
 if(w<20||h<12)return {text:"",score:0};
 let groups=[],start=-1;
 for(let x=0;x<=w;x++){
  let count=0;if(x<w)for(let y=0;y<h;y++)count+=data[y*w+x];
  if(count>1&&start<0)start=x;
  if(count<=1&&start>=0){if(x-start>1)groups.push([start,x]);start=-1;}
 }
 groups=groups.map(([l,r])=>bounds(data,w,h,l,r)).filter(b=>b&&b.bottom-b.top>=h*.23);
 if(groups.length!==10)return {text:"",score:0,count:groups.length};
 let text="",sum=0,margin=0;
 for(let j=0;j<groups.length;j++){
  const b=groups[j],actual=shape(data,w,b),match=[];
  for(const c of j===2||j===3||j>=6?chars.slice(26):chars.slice(0,26)){
   if(!templates[c])continue; let best=1;
   for(const pattern of templates[c]){let mismatches=0;for(let i=0;i<actual.length;i++)mismatches+=actual[i]!==pattern[i];best=Math.min(best,mismatches/actual.length);}
   match.push({c,best});
  }
  match.sort((a,b)=>a.best-b.best);if(!match.length)return {text:"",score:0};
  text+=match[0].c;sum+=match[0].best;margin+=(match[1]?.best??1)-match[0].best;
 }
 return {text,score:Math.round((1-sum/groups.length)*100),margin:margin/groups.length,count:groups.length};
}
function reviewQueue(items,now,hours){
 if(!Number.isInteger(hours)||hours<1||hours>48)throw Error("Choose a review window from 1 to 48 hours.");
 const data=reconcile(items,now,hours*3600000);
 const flagged=[...data.parked.values()].filter(e=>now-e.time>=hours*3600000).sort((a,b)=>a.time-b.time);
 return {...data,flagged};
}
const api={reviewQueue,keys,chars,plate,isDemo,shown,validate,register,reconcile,demo,csv,bounds,shape,recognize};
if(typeof module==="object"&&module.exports)module.exports=api;else g.PlateLog=api;
})(globalThis);
