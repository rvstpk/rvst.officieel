/* COMMUNITY: partners/sponsors-logo's + berichten tussen gebruikers en admins
   1) Admins zien in de footer een plus-vakje om een logo toe te voegen (en een kruisje om te verwijderen).
   2) Ingelogde gebruikers krijgen rechtsonder een knop "Berichten" in dezelfde stijl als index.html:
      - Categorieën: Vragen en ideeën voor evenementen, Bugs en problemen melden, Sponsor worden
      - Admins moeten een ticket eerst claimen; alleen degene die het ticket behandelt kan antwoorden of toestemming vrijgeven
      - Snelle teksten voor admins ("Hallo hoe kan ik u helpen?")
      - OneSignal pushmeldingen bij nieuwe berichten en antwoorden */
import {getApps,getApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getFirestore,collection,doc,setDoc,addDoc,updateDoc,deleteDoc,onSnapshot,query,where,orderBy,runTransaction} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const css=`
#chat-fab{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:60;display:none;align-items:center;gap:8px;font:800 .95rem Archivo,system-ui,sans-serif;color:#fff;cursor:pointer;padding:12px 20px;border-radius:999px;border:2px solid rgba(255,255,255,.22);background:#0c1233;box-shadow:0 10px 28px rgba(12,18,51,.35);transition:transform .2s}
#chat-fab:hover{transform:translateY(-2px)}#chat-fab:active{transform:scale(.97)}
#chat-fab.on{display:flex}
#chat-fab b{min-width:22px;height:22px;display:none;place-items:center;border-radius:999px;background:#f5c24a;color:#0c1233;font-size:.78rem;padding:0 6px}
#chat-fab b.has{display:grid}

#chatd{width:min(560px,calc(100% - 24px));max-height:calc(100% - 24px);padding:0;border:0;border-radius:28px;color:#0c1233;font-family:Archivo,system-ui,sans-serif;overflow:hidden;background:#fff;box-shadow:0 30px 80px rgba(12,18,51,.5);margin:auto}
#chatd[open]{display:flex;flex-direction:column}
#chatd::backdrop{background:rgba(12,18,51,.72)}
.cm-h{position:relative;flex:none;display:flex;align-items:center;justify-content:space-between;padding:14px 16px 14px 22px;background:#0c1233;color:#fff;font:800 .95rem Archivo,sans-serif;letter-spacing:.08em}
.cm-h span{display:flex;align-items:center;gap:8px}
.cm-h span::before{content:"";width:10px;height:10px;border-radius:50%;background:#f5c24a}
.cm-x{width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:1.4rem;cursor:pointer;line-height:1}
.cm-x:hover{background:rgba(255,255,255,.24)}

.cm-b{flex:1;min-height:0;overflow-y:auto;padding:16px 20px 22px}
.cm-intro{margin:2px 0 14px;color:#2b3358;line-height:1.5;font-size:.95rem}
.cm-note{margin:12px 0 0;padding:11px 14px;border-radius:16px;background:#f3f5ff;border:1.5px solid #dfe4ff;font-size:.88rem;font-weight:600;color:#2b3358}

.cm-th{display:flex;flex-direction:column;gap:10px;max-height:min(44vh,360px);overflow-y:auto;padding:4px 2px 8px}
.cm-m{max-width:86%;padding:11px 14px;border-radius:18px;font-size:.95rem;line-height:1.45;overflow-wrap:anywhere;white-space:pre-wrap;border:1.5px solid #dfe4ff;background:#f3f5ff;color:#0c1233}
.cm-m.me{align-self:flex-end;color:#fff;border-color:#2f4bd6;background:#4a6cff}
.cm-m small{display:block;margin-bottom:4px;font-size:.75rem;font-weight:700;color:#5d668f;white-space:normal}
.cm-m.me small{color:rgba(255,255,255,.85)}
.cm-m i{font-style:normal;display:inline-block;margin-right:6px;padding:2px 9px;border-radius:999px;background:#fff;color:#2f4bd6;font-weight:800;font-size:.72rem;border:1px solid #dfe4ff}
.cm-m.me i{background:rgba(12,18,51,.35);color:#fff;border-color:transparent}

.cm-seg{display:flex;flex-wrap:wrap;gap:6px;padding:5px;margin-top:12px;border-radius:18px;background:#f3f5ff}
.cm-seg button{flex:1 1 auto;font:800 .84rem Archivo,sans-serif;color:#5d668f;background:none;border:0;border-radius:14px;padding:10px 10px;cursor:pointer;text-align:center}
.cm-seg button[aria-pressed="true"]{background:#0c1233;color:#fff}

#chatd label{display:block;margin:12px 0 6px;font-weight:700;font-size:.85rem;color:#0c1233}
#chatd textarea{width:100%;font:inherit;font-size:1rem;color:#0c1233;background:#f3f5ff;border:1.5px solid #dfe4ff;border-radius:14px;padding:12px 14px;min-height:96px;resize:vertical;margin-top:10px}
#chatd textarea:focus{outline:3px solid rgba(74,108,255,.35);border-color:#4a6cff}
.cm-cnt{display:block;text-align:right;font-size:.78rem;color:#5d668f;font-weight:600;margin-top:4px}

.cm-quick{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.cm-quick button{font:700 .84rem Archivo,sans-serif;color:#0c1233;background:#f3f5ff;border:1.5px solid #dfe4ff;border-radius:999px;padding:8px 14px;cursor:pointer}
.cm-quick button:hover{background:#dfe4ff}

.cm-btns{display:grid;grid-template-columns:1fr;gap:10px;margin-top:12px}
.cm-btns.two{grid-template-columns:1fr 1fr}
.cm-go{font:800 1rem Archivo,sans-serif;color:#0c1233;padding:13px 20px;border-radius:999px;cursor:pointer;border:2px solid transparent;background:#f5c24a;box-shadow:0 6px 16px rgba(224,165,38,.45)}
.cm-go:disabled{opacity:.6;cursor:wait}
.cm-no{font:800 .95rem Archivo,sans-serif;color:#0c1233;padding:12px 18px;border-radius:999px;cursor:pointer;border:2px solid #dfe4ff;background:#fff}
.cm-no:hover{background:#f3f5ff}
.cm-st{min-height:1.3em;margin-top:10px;font-size:.9rem;font-weight:700;text-align:center;color:#2f4bd6}

.cm-it{display:flex;align-items:center;gap:12px;width:100%;margin-top:10px;padding:12px 14px;text-align:left;font:inherit;color:#0c1233;cursor:pointer;border-radius:18px;border:1.5px solid #dfe4ff;background:#fff;box-shadow:0 4px 12px rgba(12,18,51,.06)}
.cm-it:hover{border-color:#4a6cff;background:#f8f9ff}
.cm-av{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:800 1.15rem Archivo,sans-serif;color:#fff;background:#4a6cff;box-shadow:0 0 0 2.5px #f5c24a}
.cm-it span.t{flex:1;min-width:0}
.cm-it strong{display:block;font:800 1.05rem Archivo,sans-serif;color:#0c1233}
.cm-it em{display:block;font-style:normal;font-size:.86rem;color:#5d668f;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cm-it small{flex:none;color:#5d668f;font-weight:700;font-size:.76rem}
.cm-dot{flex:none;width:12px;height:12px;border-radius:50%;background:#ff2d2d;box-shadow:0 0 8px rgba(255,45,45,.6)}

.cm-top{display:flex;align-items:center;gap:12px;margin-bottom:12px;padding:10px 12px;border-radius:18px;background:#f3f5ff;border:1px solid #dfe4ff}
.cm-top strong{display:block;font:800 1.2rem Archivo,sans-serif;color:#0c1233}
.cm-top small{color:#5d668f;font-weight:600}
.cm-back{font:800 .88rem Archivo,sans-serif;color:#0c1233;cursor:pointer;margin-bottom:10px;padding:8px 15px;border-radius:999px;border:1.5px solid #dfe4ff;background:#fff}
.cm-back:hover{background:#f3f5ff}
.cm-empty{padding:24px 0;text-align:center;color:#5d668f;font-weight:600}

.cm-lock{flex:none;display:inline-flex;align-items:center;gap:4px;margin-top:4px;padding:2px 10px;border-radius:999px;font-size:.74rem;font-weight:800;color:#0c1233;background:#f5c24a;white-space:nowrap}
.cm-lock.other{color:#fff;background:#0c1233}
.cm-claim{margin-top:14px;padding:14px;border-radius:18px;border:1.5px solid #dfe4ff;background:#f3f5ff;text-align:center}
.cm-claim p{margin:0 0 10px;font-size:.92rem;font-weight:600;line-height:1.45;color:#0c1233}
.cm-claim .cm-btns{margin-top:0}
.cm-mine{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding:10px 14px;border-radius:16px;background:#f3f5ff;border:1.5px solid #dfe4ff;font-size:.88rem;font-weight:700;color:#0c1233}
.cm-mine button{font:800 .82rem Archivo,sans-serif;color:#0c1233;cursor:pointer;padding:7px 13px;border-radius:999px;border:1.5px solid #dfe4ff;background:#fff}
.cm-mine button:hover{background:#dfe4ff}
@media (prefers-reduced-motion:reduce){#chat-fab{transition:none}}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const ini=n=>String(n||"?").trim().split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase();
const fmt=ms=>new Date(ms).toLocaleString("nl-NL",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const PHRE=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
const phOk=x=>typeof x==="string"&&x.length<300000&&PHRE.test(x);
function phSet(e,src,txt){if(phOk(src)){e.style.backgroundImage='url("'+src+'")';e.style.backgroundSize="cover";e.style.backgroundPosition="center";e.textContent=""}else{e.style.backgroundImage="";e.textContent=txt}}
const nameOf=x=>((x.first||"")+" "+(x.last||"")).trim()||"Gebruiker";

/* Categorieën gelijk aan "Neem contact met ons op" in index.html */
const TY={
 evenementen:"Vragen en ideeën voor evenementen",
 bugs:"Bugs en problemen melden",
 sponsor:"Sponsor worden"
};
const PH={
 evenementen:"Heb je een vraag of een tof idee voor een 1v1, Penalty King Battle of ander evenement? Laat het weten!",
 bugs:"Wat ging er mis en waar zag je het op de website? Beschrijf het zo duidelijk mogelijk.",
 sponsor:"Wil je RVST sponsoren? Vertel wie je bent en hoe we kunnen samenwerken."
};
const QUICK_REPLIES=["Hallo hoe kan ik u helpen?"];
const MAX=600;

/* ---------- state ---------- */
let db,auth,uid=null,ME=null,subs=[],roleSubs=[],roleOf=null;
let PART=[],MY=null,MSGS=[],CH=[],ALLP=[],sel=null,tsub=null;
let type="evenementen",draft="",status="",busy=false,filter="open";
const isAdm=()=>!!(ME&&ME.admin===true);
const okMe=()=>!!(uid&&ME!==null);

function triggerPush(detail){
 try{window.dispatchEvent(new CustomEvent("rvst-push",{detail}))}catch(e){}
}

/* ---------- DOM ---------- */
const fab=h("button");fab.id="chat-fab";fab.type="button";fab.append("Berichten ",Object.assign(h("b"),{id:"chat-badge"}));document.body.appendChild(fab);
const dlg=document.createElement("dialog");dlg.id="chatd";dlg.setAttribute("aria-label","Berichten");document.body.appendChild(dlg);

/* Na "Afgehandeld" begint de chat opnieuw: berichten van voor dat moment worden niet meer getoond */
const clearedOf=c=>(c&&c.clearedMs)||0;
const visible=c=>MSGS.filter(m=>m.ms>clearedOf(c));
const needs=c=>c.lastFrom==="user"&&!c.done;
/* Ticket-vergrendeling: alleen de admin die het ticket heeft geclaimd mag antwoorden of vrijgeven */
const claimedBy=c=>c&&c.claimedBy||null;
const claimedOther=c=>!!(c&&claimedBy(c)&&claimedBy(c)!==uid);
const claimedMine=c=>!!(c&&claimedBy(c)&&claimedBy(c)===uid);
const needsMe=c=>needs(c)&&!claimedOther(c);
const seenKey=()=>"cs_"+uid;
const seenMs=()=>{try{return parseInt(localStorage.getItem(seenKey())||"0",10)||0}catch(e){return 0}};
function badgeN(){
 if(!okMe())return 0;
 if(isAdm())return CH.filter(needsMe).length;
 return MY&&MY.lastFrom==="admin"&&MY.ms>seenMs()?1:0;
}
function renderFab(){
 fab.classList.toggle("on",okMe());
 const n=badgeN(),b=document.getElementById("chat-badge");b.textContent=n;b.classList.toggle("has",n>0);
}
fab.onclick=()=>openChat();
function openChat(){if(!okMe())return;if(isAdm())leaveThread();render(true);if(!dlg.open)dlg.showModal();markSeen()}
function markSeen(){if(!isAdm()&&MY&&dlg.open){try{localStorage.setItem(seenKey(),String(MY.ms||Date.now()))}catch(e){}renderFab()}}
document.addEventListener("click",e=>{
 const b=e.target.closest&&e.target.closest("[data-open-chat]");if(!b)return;
 if(okMe())openChat();else{const a=document.getElementById("acc");if(a)a.click()}
});

/* ---------- venster ---------- */
function render(force){
 if(!dlg.open&&!force)return;
 const ta=dlg.querySelector("textarea"),had=ta&&document.activeElement===ta,pos=had?ta.selectionStart:0;
 dlg.textContent="";
 const head=h("div","cm-h");head.append(h("span",null,"BERICHTEN"));
 const x=h("button","cm-x","×");x.type="button";x.setAttribute("aria-label","Sluiten");x.onclick=()=>dlg.close();head.appendChild(x);dlg.appendChild(head);
 const body=h("div","cm-b");dlg.appendChild(body);
 if(isAdm())sel?viewThread(body):viewList(body);else viewUser(body);
 const th=dlg.querySelector(".cm-th");if(th)th.scrollTop=th.scrollHeight;
 if(had){const n=dlg.querySelector("textarea");if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}}
}
dlg.addEventListener("close",()=>{if(!isAdm())return;leaveThread()});

function thread(body,adminView,list){
 const th=h("div","cm-th");
 list.forEach(m=>{
  const mine=adminView?m.from==="admin":m.from==="user";
  const b=h("div","cm-m"+(mine?" me":""));
  const s=h("small");
  if(m.from==="user"&&TY[m.type])s.appendChild(h("i",null,TY[m.type]));
  s.append((m.from==="admin"?(m.name||"Beheerder"):(adminView?(m.name||"Gebruiker"):"Jij"))+" · "+fmt(m.ms));
  b.appendChild(s);b.append(m.text);
  th.appendChild(b);
 });
 body.appendChild(th);
}

function composer(body,adm){
 if(adm){
  const c=CH.find(a=>a.id===sel);
  if(!claimedMine(c)){
   const box=h("div","cm-claim");
   if(claimedOther(c)){
    /* Alleen degene die het ticket behandelt kan toestemming vrijgeven; andere admins kunnen dit niet overnemen */
    box.appendChild(h("p",null,"🔒 "+(c.claimedByName||"Een andere beheerder")+" behandelt dit ticket al. Alleen "+(c.claimedByName||"die beheerder")+" kan het ticket vrijgeven om jou toegang te geven."));
   }else{
    box.appendChild(h("p",null,"Claim dit ticket voordat je antwoordt. Zo weet iedereen dat jij dit bericht behandelt en kan niemand anders ertussen komen."));
    const bt=h("div","cm-btns"),cl=h("button","cm-go","Ticket claimen");cl.type="button";cl.disabled=busy;cl.onclick=()=>claimChat();
    bt.appendChild(cl);box.appendChild(bt);
   }
   body.appendChild(box);body.appendChild(h("p","cm-st",status));
   return;
  }
  const mine=h("div","cm-mine");mine.appendChild(h("span",null,"🔒 Jij behandelt dit ticket"));
  const rl=h("button",null,"Toestemming vrijgeven");rl.type="button";rl.onclick=releaseChat;mine.appendChild(rl);body.appendChild(mine);

  /* Snelle teksten voor admins */
  body.appendChild(h("label",null,"Snelle teksten"));
  const qr=h("div","cm-quick");
  QUICK_REPLIES.forEach(txt=>{
   const qb=h("button",null,txt);qb.type="button";
   qb.onclick=()=>{
    draft=txt;
    const ta=dlg.querySelector("textarea");
    if(ta){ta.value=txt;ta.dispatchEvent(new Event("input"));ta.focus();}
   };
   qr.appendChild(qb);
  });
  body.appendChild(qr);
 }
 if(!adm){
  body.appendChild(h("label",null,"Kies een onderwerp"));
  const seg=h("div","cm-seg");
  Object.keys(TY).forEach(k=>{const b=h("button",null,TY[k]);b.type="button";b.setAttribute("aria-pressed",type===k);b.onclick=()=>{type=k;status="";render()};seg.appendChild(b)});
  body.appendChild(seg);
 }
 const ta=h("textarea");ta.maxLength=MAX;ta.value=draft;ta.placeholder=adm?"Schrijf je antwoord…":(PH[type]||"Schrijf je bericht…");ta.setAttribute("aria-label",adm?"Antwoord":"Je bericht");
 const cnt=h("span","cm-cnt",draft.length+"/"+MAX);
 ta.oninput=()=>{draft=ta.value;cnt.textContent=draft.length+"/"+MAX};
 body.append(ta,cnt);
 const btns=h("div","cm-btns"+(adm?" two":""));
 const go=h("button","cm-go",adm?"Antwoord sturen":"Versturen");go.type="button";go.disabled=busy;go.onclick=()=>adm?sendAdmin():sendUser();btns.appendChild(go);
 if(adm){const c=CH.find(a=>a.id===sel),dn=h("button","cm-no",c&&c.done?"Heropenen":"Afgehandeld");dn.type="button";dn.onclick=toggleDone;btns.appendChild(dn)}
 body.appendChild(btns);
 body.appendChild(h("p","cm-st",status));
}

function viewUser(body){
 const vis=visible(MY);
 if(!vis.length){
  if(MY&&MY.done)body.appendChild(h("p","cm-note","Je vraag is afgehandeld. Heb je nog een vraag? Stuur gerust een nieuw bericht."));
  else body.appendChild(h("p","cm-intro","Stuur een bericht naar de beheerders van RVST. Hun antwoord verschijnt hier én je krijgt een melding als je meldingen hebt aangezet."));
 }else thread(body,false,vis);
 composer(body,false);
}
function viewList(body){
 const need=CH.filter(needsMe).length;
 const seg=h("div","cm-seg");
 [["open","Te beantwoorden ("+need+")"],["all","Alle gesprekken"]].forEach(a=>{const b=h("button",null,a[1]);b.type="button";b.setAttribute("aria-pressed",filter===a[0]);b.onclick=()=>{filter=a[0];render()};seg.appendChild(b)});
 body.appendChild(seg);
 const list=CH.filter(c=>filter==="all"||needs(c));
 if(!list.length){body.appendChild(h("p","cm-empty",filter==="all"?"Er zijn nog geen berichten.":"Alle gesprekken zijn beantwoord."));return}
 list.forEach(c=>{
  const it=h("button","cm-it");it.type="button";
  const av=h("span","cm-av"),p=ALLP.find(a=>a.id===c.id);phSet(av,p&&p.photo,ini(c.name));
  const t=h("span","t");t.append(h("strong",null,c.name||"Gebruiker"),h("em",null,(TY[c.type]?TY[c.type]+": ":"")+(c.last||"")));
  it.append(av,t,h("small",null,fmt(c.ms)));
  if(claimedBy(c)&&!c.done){const lk=h("span","cm-lock"+(claimedOther(c)?" other":""),"🔒 "+(claimedOther(c)?(c.claimedByName||"Beheerder"):"Jij"));t.appendChild(lk)}
  if(needsMe(c))it.appendChild(h("span","cm-dot"));
  else if(c.done){it.appendChild(h("small",null,"✓"))}
  it.onclick=()=>openThread(c.id);
  body.appendChild(it);
 });
}
function viewThread(body){
 const c=CH.find(a=>a.id===sel)||{name:"Gebruiker"},p=ALLP.find(a=>a.id===sel);
 const back=h("button","cm-back","← Alle gesprekken");back.type="button";back.onclick=()=>{leaveThread();render()};body.appendChild(back);
 const top=h("div","cm-top"),av=h("span","cm-av");phSet(av,p&&p.photo,ini(c.name));
 const t=h("div");t.appendChild(h("strong",null,c.name||"Gebruiker"));
 t.appendChild(h("small",null,[p&&p.age?p.age+" jaar":"",TY[c.type]||""].filter(Boolean).join(" · ")));
 top.append(av,t);body.appendChild(top);
 const vis=visible(c);
 if(vis.length)thread(body,true,vis);else if(!c.done)body.appendChild(h("p","cm-empty","Berichten laden…"));
 if(c.done)body.appendChild(h("p","cm-note","Afgehandeld. De chat is leeg gemaakt. Zodra de gebruiker opnieuw schrijft, begint er een nieuw gesprek bovenaan."));
 composer(body,true);
}

/* ---------- gesprekken ---------- */
function openThread(id){
 leaveThread();sel=id;MSGS=[];draft="";status="";
 tsub=onSnapshot(query(collection(db,"msgs"),where("uid","==",id)),s=>{MSGS=s.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,b)=>a.ms-b.ms);render()},()=>{status="Berichten laden mislukt.";render()});
 render();
}
function leaveThread(){if(tsub){tsub();tsub=null}sel=null;if(isAdm()){MSGS=[]}}
async function sendUser(){
 const text=draft.trim();
 if(!text){status="Schrijf eerst een bericht.";render();return}
 busy=true;status="Versturen…";render();
 const ms=Date.now(),name=nameOf(ME);
 try{
  const m={uid,from:"user",name,text:text.slice(0,MAX),type,ms};
  await addDoc(collection(db,"msgs"),m);
  /* Nieuw onderwerp (andere categorie) of heropend gesprek: ticket loslaten zodat elke beheerder het kan claimen */
  const chat={uid,name,last:text.slice(0,90),lastFrom:"user",type,ms,done:false};
  if(MY&&MY.claimedBy&&(MY.done||(MY.type&&MY.type!==type)))Object.assign(chat,{claimedBy:null,claimedByName:null,claimedMs:null});
  await setDoc(doc(db,"chats",uid),chat,{merge:true});
  /* Stuur pushmelding via OneSignal naar beheerders */
  const admIds=ALLP.filter(a=>a.admin===true&&a.id!==uid).map(a=>a.id);
  if(admIds.length){
   triggerPush({title:"Nieuw bericht van "+name,text:(TY[type]?TY[type]+": ":"")+text.slice(0,120),all:false,to:admIds});
  }
  draft="";status="Verstuurd! De beheerders reageren hier.";
 }catch(e){console.error(e);status="Versturen mislukt. Probeer het later opnieuw."}
 busy=false;render();
}
async function sendAdmin(){
 const text=draft.trim();
 if(!text||!sel){status="Schrijf eerst een antwoord.";render();return}
 const cc=CH.find(a=>a.id===sel);
 if(!claimedMine(cc)){status=claimedOther(cc)?"Dit ticket wordt al behandeld door "+(cc.claimedByName||"een andere beheerder")+".":"Claim het ticket eerst.";render();return}
 busy=true;status="Versturen…";render();
 const ms=Date.now(),admName=nameOf(ME);
 try{
  await addDoc(collection(db,"msgs"),{uid:sel,from:"admin",name:admName,text:text.slice(0,MAX),type:"antwoord",ms});
  await setDoc(doc(db,"chats",sel),{uid:sel,last:text.slice(0,90),lastFrom:"admin",ms},{merge:true});
  /* Stuur directe melding + OneSignal pushmelding naar de gebruiker die de vraag stelde */
  await addDoc(collection(db,"notifications"),{
   text:"💬 Antwoord van "+admName+" op je bericht: "+text.slice(0,180),
   all:false,
   to:[sel],
   createdMs:ms,
   by:uid,
   byName:admName
  }).catch(()=>{});
  triggerPush({title:"RVST · Antwoord op je bericht",text:admName+": "+text.slice(0,140),all:false,to:[sel]});
  draft="";status="Verstuurd!";
 }catch(e){console.error(e);status="Versturen mislukt. Controleer de Firestore-regels."}
 busy=false;render();
}
async function claimChat(){
 const id=sel;if(!id)return;
 busy=true;status="Ticket claimen…";render();
 try{
  const ref=doc(db,"chats",id);
  await runTransaction(db,async tx=>{
   const sn=await tx.get(ref);if(!sn.exists())throw new Error("weg");
   const d=sn.data();
   if(d.claimedBy&&d.claimedBy!==uid){const e=new Error("al geclaimd");e.code="claimed";throw e}
   tx.update(ref,{claimedBy:uid,claimedByName:nameOf(ME),claimedMs:Date.now()});
  });
  status="Je hebt dit ticket geclaimd. Alleen jij kunt nu antwoorden of toegang vrijgeven.";
 }catch(e){console.error(e);status=e&&e.code==="claimed"?"Een andere beheerder was je net voor.":"Claimen mislukt. Probeer het opnieuw."}
 busy=false;render();
}
async function releaseChat(){
 const id=sel;if(!id)return;
 const c=CH.find(a=>a.id===id);
 if(!claimedMine(c)){status="Alleen degene die dit ticket behandelt mag toegang vrijgeven.";render();return}
 try{
  await updateDoc(doc(db,"chats",id),{claimedBy:null,claimedByName:null,claimedMs:null});
  status="Toegang vrijgegeven. Een andere beheerder kan dit ticket nu overnemen.";
 }catch(e){console.error(e);status="Vrijgeven mislukt."}
 render();
}
async function toggleDone(){
 const c=CH.find(a=>a.id===sel);if(!c||!claimedMine(c))return;
 try{await updateDoc(doc(db,"chats",sel),c.done?{done:false,clearedMs:null}:{done:true,clearedMs:Date.now(),claimedBy:null,claimedByName:null,claimedMs:null})}catch(e){console.error(e);status="Opslaan mislukt.";render()}
}

/* ---------- partners en sponsors ---------- */
function toLogo(file){
 return new Promise((res,rej)=>{
  const fr=new FileReader();fr.onerror=rej;
  fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{
   const iw=im.naturalWidth||im.width||300,ih=im.naturalHeight||im.height||200;
   let W=600,q=.92,d="";
   for(let k=0;k<7;k++){
    const H=Math.round(W*2/3),pad=Math.round(W*.04),c=document.createElement("canvas");
    c.width=W;c.height=H;
    const r=Math.min((W-2*pad)/iw,(H-2*pad)/ih),w=Math.max(1,Math.round(iw*r)),h2=Math.max(1,Math.round(ih*r));
    const x=c.getContext("2d");x.imageSmoothingQuality="high";
    x.drawImage(im,Math.round((W-w)/2),Math.round((H-h2)/2),w,h2);
    d=c.toDataURL("image/webp",q);if(!/^data:image\/webp/.test(d))d=c.toDataURL("image/png");
    if(d.length<150000)break;W=Math.round(W*.8);q=Math.max(.5,q-.08);
   }
   phOk(d)?res(d):rej(new Error("te groot"));
  };im.src=fr.result};
  fr.readAsDataURL(file);
 });
}
function renderPartners(){
 document.querySelectorAll("ul.slots[data-kind]").forEach(ul=>{
  const kind=ul.dataset.kind,label=kind==="sponsor"?"Sponsor":"Partner";
  ul.textContent="";
  PART.filter(p=>p.kind===kind&&phOk(p.img)).sort((a,b)=>a.ms-b.ms).forEach(p=>{
   const li=h("li","slot-i"),im=document.createElement("img");im.src=p.img;im.alt=label+"logo";im.loading="lazy";
   if(/^https:\/\/\S+$/i.test(p.url||"")){const a=document.createElement("a");a.href=p.url;a.target="_blank";a.rel="noopener";a.style.cssText="display:grid;place-items:center;width:100%;height:100%";a.appendChild(im);li.appendChild(a)}else li.appendChild(im);
   if(ME&&ME.owner===true&&isAdm()){const lb=h("button","slot-l","\uD83D\uDD17");lb.type="button";lb.setAttribute("aria-label","Link van "+label.toLowerCase()+" instellen");lb.onclick=async()=>{const v=prompt("Link voor deze "+label.toLowerCase()+" (https://...). Laat leeg om de link te verwijderen.",p.url||"");if(v===null)return;const t=v.trim();if(t&&!/^https:\/\/\S+$/i.test(t)){alert("De link moet met https:// beginnen.");return}try{await updateDoc(doc(db,"partners",p.id),{url:t})}catch(e){console.error(e);alert("Link opslaan mislukt. Controleer de Firestore-regels.")}};li.appendChild(lb)}
   if(isAdm()){const x=h("button","slot-x","×");x.type="button";x.setAttribute("aria-label",label+" verwijderen");x.onclick=async()=>{if(!confirm(label+" verwijderen?"))return;try{await deleteDoc(doc(db,"partners",p.id))}catch(e){console.error(e);alert("Verwijderen mislukt.")}};li.appendChild(x)}
   ul.appendChild(li);
  });
  if(isAdm()){
   const li=h("li","slot-a"),b=h("button","slot-p","+");b.type="button";b.setAttribute("aria-label",label+"foto toevoegen");
   const f=document.createElement("input");f.type="file";f.accept="image/*";f.hidden=true;
   b.onclick=()=>f.click();
   f.onchange=async()=>{
    const file=f.files&&f.files[0];f.value="";if(!file)return;
    b.disabled=true;b.textContent="…";
    try{const img=await toLogo(file);await setDoc(doc(collection(db,"partners")),{kind,img,ms:Date.now(),by:uid})}
    catch(e){console.error(e);alert("Foto toevoegen mislukt. Kies een andere afbeelding of controleer de Firestore-regels.")}
    b.disabled=false;b.textContent="+";
   };
   li.append(b,f);ul.appendChild(li);
  }
 });
}

/* ---------- Firebase ---------- */
function clearRole(){roleSubs.forEach(f=>f());roleSubs=[];roleOf=null;CH=[];ALLP=[];MY=null;MSGS=[];leaveThread()}
function setupRole(){
 const r=!uid?null:isAdm()?"admin":"user";
 if(r===roleOf)return;
 clearRole();roleOf=r;if(!r)return;
 const map=s=>s.docs.map(d=>Object.assign({id:d.id},d.data()));
 if(r==="admin"){
  roleSubs.push(onSnapshot(query(collection(db,"chats"),orderBy("ms","desc")),s=>{CH=map(s);renderFab();render()},()=>{}));
  roleSubs.push(onSnapshot(collection(db,"players"),s=>{ALLP=map(s);render()},()=>{}));
 }else{
  roleSubs.push(onSnapshot(doc(db,"chats",uid),d=>{MY=d.exists()?d.data():null;markSeen();renderFab();render()},()=>{}));
  roleSubs.push(onSnapshot(query(collection(db,"msgs"),where("uid","==",uid)),s=>{MSGS=map(s).sort((a,b)=>a.ms-b.ms);render()},()=>{}));
  roleSubs.push(onSnapshot(query(collection(db,"players"),where("admin","==",true)),s=>{ALLP=map(s)},()=>{}));
 }
}
function start(){
 const app=getApp();db=getFirestore(app);auth=getAuth(app);
 onSnapshot(collection(db,"partners"),s=>{PART=s.docs.map(d=>Object.assign({id:d.id},d.data()));renderPartners()},()=>{});
 onAuthStateChanged(auth,u=>{
  subs.forEach(f=>f());subs=[];clearRole();uid=u?u.uid:null;ME=null;
  if(dlg.open)dlg.close();renderFab();renderPartners();
  if(!u)return;
  subs.push(onSnapshot(doc(db,"players",uid),d=>{ME=d.exists()?d.data():{};setupRole();renderFab();renderPartners();render()},()=>{}));
 });
}
let tries=0;(function wait(){if(getApps().length)start();else if(tries++<150)setTimeout(wait,100)})();
