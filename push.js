/* Draait elke paar minuten via GitHub Actions (gratis): stuurt OneSignal-pushmeldingen voor nieuwe items in Firestore. */
const admin=require("firebase-admin");
admin.initializeApp({credential:admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
const db=admin.firestore();
const OS_APP="5133139a-03ca-487c-8fcb-3a964300c9f5",KEY=process.env.ONESIGNAL_KEY;
const CUT=Date.now()-24*3600*1000;

async function push({text,title,all,to,sendAfter}){
 if(!all&&!(to&&to.length))return true;
 const t=String(title||"RVST").slice(0,80),c=String(text||"").slice(0,500);
 const body={app_id:OS_APP,target_channel:"push",headings:{en:t,nl:t},contents:{en:c,nl:c}};
 if(all)body.included_segments=["Total Subscriptions"];else body.include_aliases={external_id:to.slice(0,2000)};
 if(sendAfter)body.send_after=sendAfter;
 const r=await fetch("https://api.onesignal.com/notifications?c=push",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Key "+KEY},body:JSON.stringify(body)});
 const j=await r.json().catch(()=>({}));
 console.log(r.status,JSON.stringify(j).slice(0,200));
 return r.ok;
}
function amsterdam(y,m,d,h,mi){
 const guess=Date.UTC(y,m-1,d,h,mi);
 const f=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Amsterdam",hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"});
 const p=Object.fromEntries(f.formatToParts(new Date(guess)).map(x=>[x.type,x.value]));
 return new Date(guess-(Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute)-guess));
}
const fresh=async(col,field)=>(await db.collection(col).where(field,">",CUT).get()).docs.filter(d=>!d.data().pushed);
const done=d=>d.ref.update({pushed:true}).catch(e=>console.error(e));

(async()=>{
 if(!KEY)throw new Error("ONESIGNAL_KEY ontbreekt");
 /* meldingen uit het admin paneel, antwoorden op berichten en nieuwe evenementen */
 for(const d of await fresh("notifications","createdMs")){
  const n=d.data();if(!n.text){await done(d);continue}
  const reply=String(n.text).startsWith("💬");
  if(await push({text:n.text,title:reply?"RVST · Antwoord op je bericht":"RVST",all:n.all===true,to:Array.isArray(n.to)?n.to:[]}))await done(d);
 }
 /* nieuwe berichten van gebruikers -> alle beheerders */
 const msgs=(await fresh("msgs","ms")).filter(d=>d.data().from==="user");
 if(msgs.length){
  const adm=(await db.collection("players").where("admin","==",true).get()).docs.map(x=>x.id);
  for(const d of msgs){const m=d.data();
   if(await push({title:"Nieuw bericht van "+(m.name||"een gebruiker"),text:m.text,all:false,to:adm.filter(i=>i!==m.uid)}))await done(d)}
 }
 for(const d of (await fresh("msgs","ms")))if(d.data().from!=="user")await done(d);
 /* herinnering op datum en tijd van een nieuw evenement */
 for(const d of await fresh("events","ms")){
  const e=d.data(),m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(e.date||"");
  if(!m){await done(d);continue}
  const tm=/^(\d{2}):(\d{2})$/.exec(e.time||""),at=amsterdam(+m[1],+m[2],+m[3],tm?+tm[1]:12,tm?+tm[2]:0);
  if(at.getTime()<Date.now()+60000){await done(d);continue}
  if(await push({title:"RVST Evenement begint!",text:"⏰ Herinnering: "+(e.title||"evenement")+(e.time?" begint om "+e.time:" is vandaag")+"! Kijk op RVST.",all:true,sendAfter:at.toISOString()}))await done(d);
 }
})().catch(e=>{console.error(e);process.exit(1)});
