const T=require("node:test"),a=require("node:assert/strict"),P=require("./engine.cjs");
const time=1_800_000_000_000,plate="ZZ08LM4826";
const event=(direction,ms=0,gate=P.keys[0])=>({plate,direction,gate,time:time+ms});
T("normalizes only fictional plates",()=>{a.equal(P.validate({...event("ENTRY"),plate:"zz08 lm-4826"}).plate,plate);a.throws(()=>P.validate({...event("ENTRY"),plate:"TN09AB1234"}),/fictional/);});
T("rejects unknown checkpoints and directions",()=>{a.throws(()=>P.validate(event("ENTRY",0,"Unapproved gate")));a.throws(()=>P.validate(event("OTHER")));});
T("90-second duplicate boundary inclusive",()=>{const logs=P.register([],event("ENTRY")).items;a.equal(P.register(logs,event("ENTRY",90000)).duplicate,true);a.equal(P.register(logs,event("ENTRY",90001)).duplicate,false);});
T("a different checkpoint or direction is not a duplicate",()=>{const logs=P.register([],event("ENTRY")).items;a.equal(P.register(logs,event("ENTRY",1000,P.keys[1])).duplicate,false);a.equal(P.register(logs,event("EXIT",1000)).duplicate,false);});
T("pairs an entry with an exit and measures dwell",()=>{let r=P.reconcile([event("EXIT",120000,P.keys[1]),event("ENTRY")].map(P.validate),time+120001);a.equal(r.parked.size,0);a.equal(r.sessions.length,1);a.equal(r.median,2);a.equal(r.latest.get(plate).direction,"EXIT");});
T("unmatched exit does not decrement occupancy",()=>{let r=P.reconcile([P.validate(event("EXIT"))],time+1);a.equal(r.parked.size,0);a.equal(r.exceptions[0].type,"Exit without entry");});
T("a repeated entry keeps the first entry time",()=>{let r=P.reconcile([event("ENTRY"),event("ENTRY",300000,P.keys[1])].map(P.validate),time+300001);a.equal(r.parked.get(plate).time,time);a.equal(r.exceptions[0].type,"Repeated entry");});
T("threshold creates a review flag, not a fabricated exit",()=>{let r=P.reconcile([P.validate(event("ENTRY"))],time+180000,180000);a.equal(r.parked.size,1);a.equal(r.sessions.length,0);a.equal(r.exceptions[0].type,"Long stay / check exit");});
T("seed counts are coherent",()=>{const r=P.reconcile(P.demo(time),time);a.equal(r.parked.size,3);a.equal(r.median,62);a.equal(r.exceptions.length,2);});
T("export includes ISO time and provenance, no image column",()=>{const s=P.csv([P.validate(event("ENTRY"))]);a.match(s,/observed_at,read_method/);a.ok(s.includes(new Date(time).toISOString()));a.ok(!s.includes("image"));});
T("empty mask yields no guess",()=>a.equal(P.recognize(new Uint8Array(100*30),100,30,{}).text,""));
T("partial mask yields no guess",()=>{const m=new Uint8Array(100*30);for(let y=3;y<28;y++)for(let x=3;x<14;x++)m[y*100+x]=1;a.equal(P.recognize(m,100,30,{}).count,1);});


T("review window includes exact threshold and excludes completed stays",()=>{
 const entries=[event("ENTRY")];
 a.equal(P.reviewQueue(entries,time+3600000,1).flagged.length,1);
 a.equal(P.reviewQueue(entries,time+3599999,1).flagged.length,0);
 a.equal(P.reviewQueue([...entries,event("EXIT",500000)],time+3600000,1).flagged.length,0);
 a.throws(()=>P.reviewQueue(entries,time,0));
});
