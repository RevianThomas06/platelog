(()=>{
"use strict";
const P=PlateLog,$=id=>document.getElementById(id), key="platelog.demo.v1";
const mk=(t,s,c)=>{const x=document.createElement(t);if(s!=null)x.textContent=s;if(c)x.className=c;return x;};
let items=P.demo(), which="Recent events",method="manual",guess="", imageReady=true,storage=true;
try{let raw=localStorage.getItem(key);if(raw){const a=JSON.parse(raw);if(Array.isArray(a)&&a.length<=1000)items=a.map(P.validate);}}catch(e){storage=false;}
const say=(id,s,warn=false)=>{$(id).textContent=s;$(id).dataset.tone=warn?"warn":"good";};
function save(next){
 if(storage){try{localStorage.setItem(key,JSON.stringify(next));}catch(e){throw Error("Browser storage is full or unavailable. No event was saved.");}}
 items=next; render();
}
const raw=document.createElement("canvas");raw.width=720;raw.height=210;
const rc=raw.getContext("2d",{willReadFrequently:true}),sc=$("image").getContext("2d");
const W=raw.width,H=raw.height;
function sample(hard){
 rc.fillStyle="#172b3d";rc.fillRect(0,0,W,H);rc.fillStyle="#f8ead0";rc.fillRect(26,16,668,178);
 rc.textAlign="center";rc.textBaseline="middle";rc.font="800 88px Arial";rc.fillStyle="#142332";
 const str=hard?"ZZ09PQ8052":"ZZ08LM4826";[...str].forEach((c,i)=>rc.fillText(c,76+63*i,107));
 if(hard){rc.fillStyle="#f8ead0";rc.fillRect(262,63,95,89);rc.globalAlpha=.55;rc.fillStyle="#fff7ca";rc.fillRect(430,47,92,109);rc.globalAlpha=1;}
 $("side").value=5;$("top").value=22;$("bottom").value=22;
 clearGuess();imageReady=true;paint();
}
function clearGuess(){guess="";method="manual";$("plate").value="";say("ocr","Image ready. Select Read plate to review the result.");}
function crop(){
 const x=Math.round(W*Number($("side").value)/100), y=Math.round(H*Number($("top").value)/100);
 return [x,y,W-x*2,H-y-Math.round(H*Number($("bottom").value)/100)];
}
function paint(){
 sc.drawImage(raw,0,0);const [x,y,w,h]=crop();
 if(h>=12){sc.strokeStyle="#1b6892";sc.lineWidth=2;sc.setLineDash([9,6]);sc.strokeRect(x,y,w,h);sc.setLineDash([]);}
}
function mask(dat,w,h){
 const gray=new Uint8Array(w*h), bins=new Uint32Array(256);
 for(let i=0;i<gray.length;i++){const k=i*4,v=(dat[k]*77+dat[k+1]*150+dat[k+2]*29)>>8;gray[i]=v;bins[v]++;}
 let num=gray.length,all=0,sum=0,count=0,best=-1,cut=128;
 for(let i=0;i<256;i++)all+=bins[i]*i;
 for(let i=0;i<256;i++){count+=bins[i];sum+=bins[i]*i;if(!count||count===num)continue;const d=sum/count-(all-sum)/(num-count),score=count*(num-count)*d*d;if(score>best){best=score;cut=i;}}
 return gray.map(v=>v<=cut?1:0);
}
const templates={};
function build(){
 const cn=document.createElement("canvas");cn.width=160;cn.height=130;
 const ctx=cn.getContext("2d",{willReadFrequently:true});
 for(const ch of P.chars){
  templates[ch]=[];
  for(const f of ["800 88px Arial","700 88px Arial","700 88px monospace"]){
   ctx.fillStyle="#fff";ctx.fillRect(0,0,160,130);ctx.fillStyle="#000";ctx.font=f;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(ch,80,65);
   const m=mask(ctx.getImageData(0,0,160,130).data,160,130),b=P.bounds(m,160,130);if(b)templates[ch].push(P.shape(m,160,b));
  }
 }
}
function read(){
 if(!imageReady)return;
 if(!Object.keys(templates).length)build();
 const [x,y,w,h]=crop();if(w<20||h<22){say("ocr","The crop is too small. Open Adjust crop and include the whole plate.",true);return;}
 const bits=mask(rc.getImageData(x,y,w,h).data,w,h),r=P.recognize(bits,w,h,templates);
 if(!r.text||r.score<74||r.margin<.035||!P.isDemo(r.text)){
  guess="";method="manual";$("plate").value="";say("ocr","Needs manual review. The reader couldn't reliably identify a fictional plate. Adjust the crop, retake the test photo, or type the confirmed plate.",true);return;
 }
 guess=r.text;method="ocr";$("plate").value=P.shown(guess);say("ocr","Suggested: "+P.shown(guess)+" · Shape match "+r.score+"%. Confirm every character before logging.");
}
function loadPhoto(f){
 if(!f)return;if(!f.type.startsWith("image/")||f.size>12*1024*1024){say("ocr","Choose an image under 12 MB.",true);return;}
 const u=URL.createObjectURL(f),img=new Image();
 img.onload=()=>{try{
  const scale=Math.min(W/img.width,H/img.height),w=img.width*scale,h=img.height*scale;
  rc.fillStyle="#fafafa";rc.fillRect(0,0,W,H);rc.drawImage(img,(W-w)/2,(H-h)/2,w,h);
  $("side").value=5;$("top").value=5;$("bottom").value=5;imageReady=true;clearGuess();paint();$("crop").open=true;
 }finally{URL.revokeObjectURL(u);}};
 img.onerror=()=>{URL.revokeObjectURL(u);say("ocr","This image couldn't be opened. Try a JPEG or PNG.",true);};img.src=u;
}
function human(t){return new Date(t).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});}
function duration(v){if(v===null)return "—";if(v<60)return Math.round(v)+" min";return Math.floor(v/60)+"h "+Math.floor(v%60)+"m";}
function grid(headers,rows){
 if(!rows.length)return mk("p","No matching records.","empty");
 const wrap=mk("div",null,"tablebox"),t=mk("table"),thead=mk("thead"),tr=mk("tr"),body=mk("tbody");
 headers.forEach(x=>{const th=mk("th",x);th.scope="col";tr.append(th);});thead.append(tr);
 for(const row of rows){const tr=mk("tr");row.forEach((x,i)=>tr.append(mk("td",x,i===0?"id":null)));body.append(tr);}
 t.append(thead,body);wrap.append(t);return wrap;
}
function render(){
 const now=Date.now(), result=P.reviewQueue(items,now,Number($("limit").value)), filter=P.plate($("filter").value);
 const matches=p=>p.includes(filter);
 $("queueStatus").textContent=result.flagged.length+" open stays at or above the review window";
 $("kpis").replaceChildren();
 for(const [l,v] of [["Currently logged inside",result.parked.size],["Completed visits",result.sessions.length],["Median completed stay",duration(result.median)],["Exceptions to review",result.exceptions.length]]){
  const el=mk("div",null,"kpi");el.append(mk("b",v),mk("span",l));$("kpis").append(el);
 }
 $("tabs").replaceChildren();for(const label of ["Recent events","Inside now","Completed visits","Review stays"]){
  const b=mk("button",label);b.type="button";b.setAttribute("aria-pressed",String(which===label));b.onclick=()=>{which=label;render();};$("tabs").append(b);
 }
 let table;if(which==="Review stays")table=grid(["Plate","Gate","Open for"],result.flagged.filter(e=>matches(e.plate)).map(e=>[P.shown(e.plate),e.gate,duration((now-e.time)/60000)]));
 else if(which==="Inside now")table=grid(["Plate","Entry gate","Time inside"],[...result.parked.values()].filter(e=>matches(e.plate)).map(e=>[P.shown(e.plate),e.gate,duration((now-e.time)/60_000)]));
 else if(which==="Completed visits")table=grid(["Plate","Entry","Exit","Stay"],result.sessions.filter(e=>matches(e.plate)).slice(-12).reverse().map(e=>[P.shown(e.plate),human(e.entry.time),human(e.exit.time),duration(e.mins)]));
 else table=grid(["Plate","Event","Checkpoint","Time"],[...items].sort((a,b)=>b.time-a.time).filter(e=>matches(e.plate)).slice(0,12).map(e=>[P.shown(e.plate),e.direction==="ENTRY"?"Entry":"Exit",e.gate,human(e.time)]));
 $("body").replaceChildren(table);
 const issues=result.exceptions.filter(e=>matches(e.plate)).slice(-9).reverse();
 $("issues").replaceChildren(...(issues.length?issues.map(e=>{const box=mk("article",null,"issue");box.append(mk("h3",e.type),mk("p",P.shown(e.plate)+" · "+e.gate,"id fine"),mk("p",e.details,"muted fine"));return box;}):[mk("p","No matching exceptions.","empty")]));
}
$("limit").onchange=render;
$("queueLink").onclick=()=>{which="Review stays";$("filter").value="";render();$("filter").focus()};
$("clean").onclick=()=>sample(false);$("difficult").onclick=()=>{sample(true);say("ocr","Glare sample loaded. Try Read plate and see how it handles missing characters.");};
$("read").onclick=read;$("photo").onchange=e=>loadPhoto(e.target.files?.[0]);$("filter").oninput=render;
for(const id of ["side","top","bottom"])$(id).oninput=()=>{clearGuess();paint();};
$("add").onsubmit=e=>{e.preventDefault();try{
 const v=P.plate($("plate").value), r=P.register(items,{plate:v,gate:$("gate").value,direction:$("direction").value,time:Date.now(),method:method==="ocr"&&v===guess?"ocr":"manual"});
 if(r.duplicate){say("post","Duplicate ignored: same plate, checkpoint and direction within 90 seconds.",true);return;}
 save(r.items);say("post","Event recorded for "+P.shown(v)+(storage?".":" in this session only; export it before closing."));
}catch(err){say("post",err.message,true);}};
$("csv").onclick=()=>{const url=URL.createObjectURL(new Blob([P.csv(items)],{type:"text/csv"}));const a=mk("a");a.href=url;a.download="platelog-demo.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1700);};
$("reset").onclick=()=>{if(!window.confirm("Replace this browser’s event log with fictional demo records?"))return;try{save(P.demo());$("filter").value="";which="Recent events";sample(false);say("post","Fictional demo restored.");render();}catch(e){say("post",e.message,true);}};
sample(false);render();
})();
