/* ADMIN-PANEEL + MELDINGEN
   - Admins krijgen linksonder een knop "Admin" met een paneel in dezelfde stijl als index.html:
       1) Gebruikers: alle gebruikers met hun kaart, en alleen de hoofdbeheerder kan beheerders toevoegen of verwijderen
       2) Melding sturen (naar 1, meerdere of alle gebruikers + OneSignal push op telefoon + automatische reminder rond datum/tijd evenement)
       3) Activiteit van gebruikers (inloggen, liken, delen, opslaan, reageren, profiel bewerken) in dezelfde kaartenstijl */
import {getApps,getApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getFirestore,collection,doc,getDoc,setDoc,addDoc,updateDoc,deleteDoc,onSnapshot,query,where,orderBy,limit} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const css=`
#adm-fab{position:fixed;left:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:60;display:none;align-items:center;gap:8px;font:800 .95rem Archivo,system-ui,sans-serif;color:#fff;cursor:pointer;padding:12px 20px;border-radius:999px;border:2px solid rgba(255,255,255,.22);background:#0c1233;box-shadow:0 10px 28px rgba(12,18,51,.35);transition:transform .2s}
#adm-fab:hover{transform:translateY(-2px)}#adm-fab:active{transform:scale(.97)}
#adm-fab.on{display:flex}
#adm-fab b{min-width:22px;height:22px;display:none;place-items:center;border-radius:999px;background:#f5c24a;color:#0c1233;font-size:.78rem;padding:0 6px}
#adm-fab b.has{display:grid}

#adminp,#notif{width:min(560px,calc(100% - 24px));max-height:calc(100% - 24px);padding:0;border:0;border-radius:28px;color:#0c1233;font-family:Archivo,system-ui,sans-serif;background:#fff;box-shadow:0 30px 80px rgba(12,18,51,.5);overflow-y:auto;margin:auto}
#adminp::backdrop,#notif::backdrop{background:rgba(12,18,51,.72)}
.ap-h{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;padding:14px 16px 14px 22px;background:#0c1233;color:#fff;font:800 .95rem Archivo,sans-serif;letter-spacing:.08em}
.ap-h span{display:flex;align-items:center;gap:8px}
.ap-h span::before{content:"";width:10px;height:10px;border-radius:50%;background:#f5c24a}
.ap-x{width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:1.4rem;cursor:pointer;line-height:1}
.ap-x:hover{background:rgba(255,255,255,.24)}

.ap-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:14px 16px 4px;padding:5px;border-radius:999px;background:#f3f5ff}
.ap-tab{font:800 .88rem Archivo,sans-serif;color:#5d668f;cursor:pointer;padding:10px 8px;border-radius:999px;border:0;background:transparent;display:flex;align-items:center;justify-content:center;gap:6px;transition:background .15s,color .15s}
.ap-tab[aria-pressed="true"]{background:#0c1233;color:#fff}

.ap-b{padding:14px 20px 24px}
.ap-b h3{margin:4px 0 8px;font:800 1.45rem/1.15 Archivo,sans-serif;color:#0c1233}
.ap-b h4{margin:20px 0 8px;font:800 1rem Archivo,sans-serif;color:#0c1233}
.ap-sum{margin:0 0 14px;padding:11px 14px;border-radius:16px;background:#f3f5ff;border:1px solid #dfe4ff;font-size:.9rem;line-height:1.45;color:#2b3358}
.ap-b label{display:block;margin:12px 0 6px;font-weight:700;font-size:.85rem;color:#0c1233}
.ap-b textarea,.ap-b input[type=search],.ap-key{width:100%;font:inherit;font-size:1rem;color:#0c1233;background:#f3f5ff;border:1.5px solid #dfe4ff;border-radius:14px;padding:12px 14px}
.ap-b textarea:focus,.ap-b input[type=search]:focus,.ap-key:focus{outline:3px solid rgba(74,108,255,.35);border-color:#4a6cff}
.ap-b textarea{min-height:110px;resize:vertical}
.ap-cnt{display:block;text-align:right;font-size:.78rem;color:#5d668f;font-weight:600;margin-top:4px}

.ap-seg{display:flex;gap:4px;padding:5px;border-radius:999px;background:#f3f5ff}
.ap-seg button{flex:1;font:800 .9rem Archivo,sans-serif;color:#5d668f;background:none;border:0;border-radius:999px;padding:10px 8px;cursor:pointer}
.ap-seg button[aria-pressed="true"]{background:#0c1233;color:#fff}

.ap-list{max-height:210px;overflow-y:auto;margin-top:8px;border:1.5px solid #dfe4ff;border-radius:16px;background:#fff}
.ap-list label{display:flex;align-items:center;gap:10px;margin:0;padding:10px 13px;border-bottom:1px solid #dfe4ff;font-size:.92rem;font-weight:600;cursor:pointer}
.ap-list label:last-child{border:0}
.ap-list input{width:18px;height:18px;accent-color:#4a6cff}
.ap-list small{color:#5d668f;margin-left:auto;font-weight:700}

.ap-go,.ap-yes{font:800 1rem Archivo,sans-serif;color:#0c1233;padding:13px 20px;border-radius:999px;cursor:pointer;border:2px solid transparent;background:#f5c24a;box-shadow:0 6px 16px rgba(224,165,38,.45)}
.ap-go{width:100%;margin-top:14px}.ap-go:disabled,.ap-yes:disabled,.ap-no:disabled{opacity:.6;cursor:wait}
.ap-no{font:800 .95rem Archivo,sans-serif;color:#0c1233;padding:12px 18px;border-radius:999px;cursor:pointer;border:2px solid #dfe4ff;background:#fff}
.ap-no:hover{background:#f3f5ff}
.ap-st{min-height:1.3em;margin-top:10px;font-size:.9rem;font-weight:700;text-align:center;color:#2f4bd6}

.ap-row{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-bottom:1px solid #dfe4ff;font-size:.93rem}
.ap-row span:first-child{color:#5d668f}.ap-row span:last-child{text-align:right;overflow-wrap:anywhere;font-weight:700;color:#0c1233}
.ap-empty{padding:22px 12px;text-align:center;color:#5d668f;font-weight:600}
.ap-hist{padding:12px 14px;margin-top:8px;border-radius:16px;background:#f3f5ff;border:1px solid #dfe4ff;font-size:.9rem;color:#0c1233}
.ap-hist small{display:block;color:#5d668f;font-weight:600;margin-bottom:4px}
.ap-del{margin-top:8px;font:700 .8rem Archivo,sans-serif;color:#d4182f;cursor:pointer;padding:6px 12px;border-radius:999px;border:1.5px solid #ff2d2d;background:#fff}

.nt-i{margin-bottom:12px;padding:14px 16px;border-radius:18px;border:1.5px solid #dfe4ff;background:#f3f5ff}
.nt-i small{display:block;color:#5d668f;font-weight:700;margin-bottom:6px;font-size:.78rem}
.nt-i p{margin:0;font-size:1rem;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;color:#0c1233}

/* Gebruikers- en activiteitskaarten (behouden inklapbare kaart-opbouw in RVST-kleuren) */
.ap-u{margin-top:10px;border-radius:18px;border:1.5px solid #dfe4ff;border-left:6px solid var(--c,#4a6cff);background:#fff;box-shadow:0 4px 14px rgba(12,18,51,.08);overflow:hidden}
.ap-u summary{list-style:none;display:flex;align-items:center;gap:12px;padding:12px 14px;cursor:pointer;background:#fff}
.ap-u summary:hover{background:#f8f9ff}
.ap-u summary::-webkit-details-marker{display:none}
.ap-av{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:800 1.15rem Archivo,sans-serif;color:#fff;background:#4a6cff;box-shadow:0 0 0 2.5px #f5c24a}
.ap-ut{min-width:0;flex:1;display:grid}
.ap-ut strong{font:800 1.05rem Archivo,sans-serif;color:#0c1233;overflow-wrap:anywhere}
.ap-ut small{color:#5d668f;font-weight:600;overflow-wrap:anywhere}
.ap-ug{flex:none;font:800 .82rem Archivo,sans-serif;padding:5px 12px;border-radius:999px;background:var(--c,#4a6cff);color:#fff}
.ap-card{padding:0 14px 16px;background:#fafbff;border-top:1px solid #dfe4ff}
.ap-ch{margin:0 -14px 14px;padding:9px 14px;font:800 .76rem Archivo,sans-serif;letter-spacing:.16em;color:#0c1233;background:#f5c24a}
.ap-ctop{display:flex;align-items:center;gap:14px;margin-bottom:10px}
.ap-ctop .ap-av{width:76px;height:76px;font-size:2rem}
.ap-big{font:800 1.05rem Archivo,sans-serif;color:#2f4bd6}
.ap-cname{font:800 1.35rem Archivo,sans-serif;color:#0c1233;overflow-wrap:anywhere}

.ap-role{margin:0 0 14px;padding:14px;border-radius:18px;border:1.5px solid #dfe4ff;background:#f3f5ff}
.ap-role h4{margin:0 0 6px}
.ap-role p{margin:8px 0 0;font-size:.88rem;line-height:1.45;color:#2b3358}
.ap-adm-box{margin-top:14px;padding:12px 14px;border-radius:16px;background:#fff;border:1.5px solid #dfe4ff}
.ap-adm-box h4{margin:0 0 6px;font-size:.95rem}
.ap-adm-box p{margin:0 0 10px;font-size:.86rem;color:#5d668f;line-height:1.4}
.ap-adm-btn{width:100%;font:800 .92rem Archivo,sans-serif;padding:11px 16px;border-radius:999px;cursor:pointer;border:2px solid transparent}
.ap-adm-btn.mk{background:#0c1233;color:#fff}
.ap-adm-btn.rm{background:#fff;color:#d4182f;border-color:#ff2d2d}

.ap-chk-box{margin-top:12px;padding:12px 14px;border-radius:16px;background:#f3f5ff;border:1.5px solid #dfe4ff}
.ap-chk{display:flex;align-items:center;gap:10px;margin:0;font-size:.92rem;font-weight:700;cursor:pointer;color:#0c1233}
.ap-chk input{width:20px;height:20px;accent-color:#4a6cff;flex:none}
.ap-qr{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px}
.ap-qr button{font:700 .85rem Archivo,sans-serif;color:#0c1233;background:#f3f5ff;border:1.5px solid #dfe4ff;border-radius:999px;padding:9px 14px;cursor:pointer}
.ap-qr button:hover{background:#dfe4ff}
.ap-qr select{width:100%;margin-bottom:2px;padding:11px 13px;border-radius:14px;border:1.5px solid #dfe4ff;background:#f3f5ff;color:#0c1233;font:inherit}
.ap-qn{display:block;margin-top:4px;font-size:.82rem;font-weight:600;color:#2f4bd6}
.ap-link{margin-top:8px;background:none;border:0;color:#2f4bd6;font:700 .82rem Archivo,sans-serif;text-decoration:underline;cursor:pointer;padding:0}
.ap-lock{margin:12px 0 0;padding:10px 12px;border-radius:14px;background:#fff;border:1.5px dashed #b9c3ff;font-size:.86rem;line-height:1.4;color:#2b3358;text-align:center;font-weight:600}
.ap-act-item{padding:10px 12px;margin-top:8px;border-radius:14px;background:#fff;border:1px solid #dfe4ff;font-size:.88rem}
.ap-act-item small{display:block;color:#5d668f;font-weight:700;margin-bottom:2px}
.ap-act-item span{color:#0c1233;font-weight:600}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const ini=n=>String(n||"?").trim().split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase();
const fmtDate=ms=>new Date(ms).toLocaleString("nl-NL",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const PHRE=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
const phOk=x=>typeof x==="string"&&x.length<300000&&PHRE.test(x);
function phSet(e,src,txt){if(phOk(src)){e.style.backgroundImage='url("'+src+'")';e.style.backgroundSize="cover";e.style.backgroundPosition="center";e.textContent=""}else{e.style.backgroundImage="";e.textContent=txt}}
const roleColor=p=>p.owner===true?"#e0a526":p.admin===true?"#0c1233":"#4a6cff";
const roleLabel=p=>p.owner===true?"👑 Hoofdbeheerder":p.admin===true?"🛠️ Beheerder":"Gebruiker";

/* ---------- PUSHMELDINGEN (OneSignal) ---------- */
const OS_APP="5133139a-03ca-487c-8fcb-3a964300c9f5";
const PUSH_URL="";
const KEYNAME="tsl_onesignal_key";
let PUSHON=true;
/* De sleutel staat in deze browser én (alleen leesbaar voor admins) in Firebase, zodat hij ook werkt in de website op je beginscherm en op andere apparaten */
let KEYMEM="";
const localKey=()=>{try{return localStorage.getItem(KEYNAME)||""}catch(e){return ""}};
const getKey=()=>localKey()||KEYMEM;
const keyRef=()=>doc(db,"adminkeys","onesignal");
const setKey=v=>{
 try{v?localStorage.setItem(KEYNAME,v):localStorage.removeItem(KEYNAME)}catch(e){}
 KEYMEM=v||"";
 try{if(db&&isAdmin())(v?setDoc(keyRef(),{key:v,by:uid,ms:Date.now()}):deleteDoc(keyRef())).catch(e=>console.error(e))}catch(e){}
};
const pushReady=()=>!!(PUSH_URL||getKey());
async function sendPush(text,all,to,opts){
 const title=(opts&&opts.title)||"RVST";
 try{
  let r,j;
  if(PUSH_URL){
   const tok=await auth.currentUser.getIdToken();
   r=await fetch(PUSH_URL,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok},body:JSON.stringify({text,all,to,title,url:location.href.split("#")[0],sendAfter:opts&&opts.sendAfter})});
  }else{
   const body={app_id:OS_APP,target_channel:"push",headings:{en:title,nl:title},contents:{en:text.slice(0,500),nl:text.slice(0,500)},url:location.href.split("#")[0]};
   if(all)body.included_segments=["Total Subscriptions"];else body.include_aliases={external_id:to};
   if(opts&&opts.sendAfter)body.send_after=opts.sendAfter;
   r=await fetch("https://api.onesignal.com/notifications?c=push",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Key "+getKey()},body:JSON.stringify(body)});
  }
  j=await r.json().catch(()=>({}));
  if(r.ok&&(j.ok!==false)){
   if(opts&&opts.sendAfter)return " Automatische pushmelding ingepland voor "+opts.sendAfter+".";
   const n=typeof j.recipients==="number"?j.recipients:null;
   if(n===0)return " Pushmelding: nog niemand heeft meldingen aan staan.";
   return " Pushmelding verstuurd"+(n!==null?" naar "+n+(n===1?" telefoon":" telefoons"):"")+".";
  }
  const why=r.status===401||r.status===403?"sleutel niet geaccepteerd":(j.error||(j.errors&&JSON.stringify(j.errors).slice(0,120))||r.status);
  return " Pushmelding mislukt ("+why+").";
 }catch(e){console.error(e);return " Pushmelding mislukt (geen verbinding of geblokkeerd)."}
}

/* ---------- DOM ---------- */
const fab=h("button");fab.id="adm-fab";fab.type="button";fab.append("Admin ",Object.assign(h("b"),{id:"adm-badge"}));document.body.appendChild(fab);
const ap=document.createElement("dialog");ap.id="adminp";document.body.appendChild(ap);
const nt=document.createElement("dialog");nt.id="notif";document.body.appendChild(nt);

/* ---------- state ---------- */
let DRAFT="",LASTST="",db,auth,uid=null,ME=null,ALL=[],EM={},HIST=[],EVT=[],tab="usr",mode="all",SEL=new Set(),filter="",subs=[],lastSeen=0,A=[],B=[],seen=new Set();
let EV=[],evF="",usrF="";const USROPEN=new Set(),ACTOPEN=new Set();
const EVL={
 login:"Ingelogd",
 like:"Post geliket",
 deel:"Post gedeeld",
 opslaan:"Post opgeslagen",
 reactie:"Reactie geplaatst",
 profiel:"Profiel geopend",
 bewerkt:"Profiel bewerkt",
 beheer:"Beheer"
};
const isAdmin=()=>!!(ME&&ME.admin===true);
const isOwner=()=>!!(ME&&ME.admin===true&&ME.owner===true);
let adminSubs=false;
const ERR={};
const lerr=k=>e=>{ERR[k]=(e&&e.code)||"fout";console.error(k,e);refreshPanel()};
const lok=k=>{if(ERR[k]){delete ERR[k]}};
function errBox(body,keys){const bad=keys.filter(k=>ERR[k]);if(bad.length)body.appendChild(h("p","ap-lock","⚠️ Laden mislukt ("+bad.map(k=>k+": "+ERR[k]).join(", ")+"). Controleer de Firestore-regels voor deze lijst."))}
const nameOf=x=>((x.first||"")+" "+(x.last||"")).trim()||"Gebruiker";

/* ---------- ADMIN PANEEL ---------- */
function renderBadge(){
 fab.classList.toggle("on",isAdmin());
 refreshPanel();
}
function refreshPanel(){
 if(!ap.open)return;
 const a=document.activeElement;
 if(a&&ap.contains(a)&&/^(TEXTAREA|INPUT)$/.test(a.tagName))return;
 renderPanel(true);
}
fab.onclick=()=>{renderPanel();ap.showModal()};
function renderPanel(keepScroll){
 const sc=ap.scrollTop;ap.innerHTML="";
 const head=h("div","ap-h");head.append(h("span",null,"ADMIN PANEEL"));
 const x=h("button","ap-x","×");x.type="button";x.setAttribute("aria-label","Sluiten");x.onclick=()=>ap.close();head.appendChild(x);ap.appendChild(head);
 const tabs=h("div","ap-tabs");
 const mkT=(id,label)=>{const b=h("button","ap-tab",label);b.type="button";b.setAttribute("aria-pressed",tab===id);b.onclick=()=>{tab=id;if(id==="msg")LASTST="";renderPanel()};tabs.appendChild(b)};
 mkT("usr","Gebruikers");mkT("msg","Melding sturen");mkT("act","Activiteit");
 ap.appendChild(tabs);
 const body=h("div","ap-b");ap.appendChild(body);
 tab==="usr"?renderUsr(body):tab==="act"?renderAct(body):renderMsg(body);
 if(keepScroll)ap.scrollTop=sc;
}
function row(parent,k,v){const r=h("div","ap-row");r.append(h("span",null,k),h("span",null,v));parent.appendChild(r)}

function renderMsg(body){
 body.appendChild(h("h3",null,"Gebruikers melding sturen"));errBox(body,["players","notifications"]);
 body.appendChild(h("p","ap-sum","Schrijf een melding en stuur die naar één gebruiker, meerdere gebruikers of de hele website. Als pushmeldingen aan staan, wordt er ook direct een melding via OneSignal naar telefoons gestuurd."));
 {
  const dd=(d,t)=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||"");if(!m)return "";return new Date(+m[1],+m[2]-1,+m[3]).toLocaleDateString("nl-NL",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+(t&&/^\d{2}:\d{2}$/.test(t)?" om "+t:"")};
  const today=new Date().toISOString().slice(0,10);
  const evs=[...EVT].sort((a,b)=>{const ua=(a.date||"")>=today,ub=(b.date||"")>=today;if(ua!==ub)return ua?-1:1;return ua?String(a.date||"").localeCompare(String(b.date||"")):(b.ms||0)-(a.ms||0)});
  body.appendChild(h("label",null,"Sneltoetsen"));
  const qr=h("div","ap-qr"),note=h("small","ap-qn","");
  const sel=h("select");sel.setAttribute("aria-label","Kies evenement");
  evs.forEach(e=>{const o=h("option",null,(e.title||"Evenement")+(e.date?" · "+dd(e.date):""));o.value=e.id;sel.appendChild(o)});
  if(evs.length)qr.appendChild(sel);
  const fill=t=>{DRAFT=t;const ta=document.getElementById("ap-text");ta.value=t;ta.dispatchEvent(new Event("input"));mode="all";note.textContent="Je kunt de tekst nog aanpassen voor je verstuurt."};
  const cur=()=>evs.find(e=>e.id===sel.value)||evs[0];
  const q=(label,fn)=>{const b=h("button",null,label);b.type="button";b.onclick=()=>{note.textContent="";fn()};qr.appendChild(b)};
  q("📅 Datum reminder",()=>{const e=cur();if(!e){note.textContent="Er zijn nog geen evenementen.";return}fill("Herinnering: "+(e.title||"evenement")+(e.date?" is op "+dd(e.date,e.time):"")+". Zet het in je agenda!")});
  q("🆕 Nieuw evenement",()=>{const e=cur();if(!e){note.textContent="Er zijn nog geen evenementen.";return}fill("Nieuw evenement: "+(e.title||"")+(e.date?" op "+dd(e.date,e.time):"")+". Kijk snel op de website!")});
  q("🔄 Website-update",()=>fill("De website van RVST is bijgewerkt! Ververs de pagina om de nieuwste versie te zien."));
  body.appendChild(qr);body.appendChild(note);
 }
 body.appendChild(Object.assign(h("label",null,"Je bericht"),{htmlFor:"ap-text"}));
 const ta=h("textarea");ta.id="ap-text";ta.maxLength=1000;ta.value=DRAFT;ta.placeholder="Bijvoorbeeld: Vandaag om 16:00 begint de nieuwe Penalty King Battle!";body.appendChild(ta);
 const cnt=h("small","ap-cnt",DRAFT.length+" / 1000");ta.oninput=()=>{DRAFT=ta.value;cnt.textContent=ta.value.length+" / 1000"};body.appendChild(cnt);
 body.appendChild(h("label",null,"Naar wie?"));
 const seg=h("div","ap-seg"),b1=h("button",null,"Hele website"),b2=h("button",null,"Kies gebruikers");b1.type=b2.type="button";seg.append(b1,b2);body.appendChild(seg);
 const pick=h("div");body.appendChild(pick);
 const sync=()=>{b1.setAttribute("aria-pressed",mode==="all");b2.setAttribute("aria-pressed",mode==="pick");pick.innerHTML="";if(mode==="pick")buildPick(pick)};
 b1.onclick=()=>{mode="all";sync()};b2.onclick=()=>{mode="pick";sync()};sync();
 {const box=h("div","ap-chk-box");
  if(pushReady()){
   const pc=h("label","ap-chk"),pi=h("input");pi.type="checkbox";pi.checked=PUSHON;pi.onchange=()=>{PUSHON=pi.checked};
   pc.append(pi,h("span",null,"Ook als OneSignal pushmelding op telefoons sturen"));box.appendChild(pc);
   if(!PUSH_URL){const cl=h("button","ap-link","OneSignal-sleutel wissen");cl.type="button";cl.onclick=()=>{setKey("");refreshPanel()};box.appendChild(cl)}
   {const dg=h("p","ap-sum"),tb=h("button","ap-no","Test pushmelding naar mezelf");tb.type="button";tb.style.marginTop="8px";
    tb.onclick=async()=>{
     tb.disabled=true;dg.textContent="Testen…";let info="";
     await new Promise(res=>{
      if(!window.OneSignalDeferred){info="OneSignal niet geladen op deze pagina. ";return res()}
      const t=setTimeout(()=>{info="OneSignal reageert niet. ";res()},4000);
      window.OneSignalDeferred.push(OS=>{try{info="Toestemming: "+OS.Notifications.permission+" · aangemeld voor meldingen: "+OS.User.PushSubscription.optedIn+" · abonnement: "+(OS.User.PushSubscription.id?"ja":"nee")+" · gekoppeld aan jouw account: "+(OS.User.externalId===uid?"ja":"nee ("+(OS.User.externalId||"geen")+")")+". "}catch(e){info="OneSignal-fout: "+e.message+". "}clearTimeout(t);res()});
     });
     try{
      const body={app_id:OS_APP,target_channel:"push",headings:{en:"RVST test",nl:"RVST test"},contents:{en:"Dit is een testmelding.",nl:"Dit is een testmelding."},include_aliases:{external_id:[uid]}};
      const r=await fetch("https://api.onesignal.com/notifications?c=push",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Key "+getKey()},body:JSON.stringify(body)});
      const txt=await r.text();
      dg.textContent=info+"OneSignal antwoord ("+r.status+"): "+txt.slice(0,350);
     }catch(e){dg.textContent=info+"Versturen naar OneSignal geblokkeerd of geen verbinding: "+(e&&e.message||e)}
     tb.disabled=false;
    };
    box.append(tb,dg)}
  }else{
   box.appendChild(h("p","ap-sum","Plak hieronder 1 keer je OneSignal REST API-sleutel (OneSignal > Settings > Keys & IDs) om pushmeldingen naar telefoons te sturen. Hij blijft alleen in deze browser."));
   const ki=h("input","ap-key");ki.type="password";ki.autocomplete="off";ki.placeholder="OneSignal REST API-sleutel";ki.setAttribute("aria-label","OneSignal REST API-sleutel");
   const kb=h("button","ap-no","Sleutel opslaan");kb.type="button";kb.style.marginTop="8px";kb.onclick=()=>{const v=ki.value.trim();if(v.length<20)return;setKey(v);refreshPanel()};
   box.append(ki,kb);
  }
  body.appendChild(box)}
 const go=h("button","ap-go","Verstuur melding");go.type="button";body.appendChild(go);
 const sts=h("div","ap-st",LASTST);body.appendChild(sts);
 go.onclick=async()=>{
  const text=ta.value.trim();
  if(!text){sts.textContent=LASTST="Schrijf eerst een bericht.";return}
  const all=mode==="all",to=all?[]:[...SEL];
  if(!all&&!to.length){sts.textContent=LASTST="Kies minstens één gebruiker.";return}
  go.disabled=true;sts.textContent=LASTST="Versturen…";
  try{
   const nref=await addDoc(collection(db,"notifications"),{text,all,to,createdMs:Date.now(),by:uid,byName:nameOf(ME)});
   if(all||to.includes(uid)){SELF.add(nref.id);showNotes()}
   const pushTxt=(PUSHON&&pushReady())?await sendPush(text,all,to):"";
   DRAFT="";ta.value="";cnt.textContent="0 / 1000";const n=all?"de hele website":to.length+(to.length===1?" gebruiker":" gebruikers");SEL.clear();sts.textContent=LASTST="Verstuurd naar "+n+"."+pushTxt;sync();
  }catch(e){sts.textContent=LASTST=e&&e.code==="permission-denied"?"Geen toestemming. Controleer de Firestore-regels.":"Versturen mislukt. Probeer het opnieuw."}
  go.disabled=false;
 };
 body.appendChild(h("h4",null,"Eerder verstuurd"));
 const hist=[...HIST].sort((a,b)=>b.createdMs-a.createdMs).slice(0,8);
 if(!hist.length)body.appendChild(h("div","ap-empty","Nog geen meldingen verstuurd."));
 hist.forEach(n=>{const d=h("div","ap-hist"),to=n.all?"Hele website":(n.to||[]).map(i=>{const p=ALL.find(x=>x.id===i);return p?nameOf(p):"?"}).join(", ");d.append(h("small",null,fmtDate(n.createdMs)+(n.byName?" · van "+n.byName:"")+" · naar: "+to),h("div",null,n.text));
  const del=h("button","ap-del","Verwijderen");del.type="button";
  del.onclick=()=>{
   if(!del.dataset.sure){del.dataset.sure="1";del.textContent="Zeker weten? Tik nogmaals";return}
   del.disabled=true;del.textContent="Verwijderen…";
   deleteDoc(doc(db,"notifications",n.id)).catch(()=>{del.disabled=false;del.textContent="Verwijderen mislukt, probeer opnieuw";delete del.dataset.sure});
  };
  d.appendChild(del);body.appendChild(d)});
}

function logAdm(detail){
 try{setDoc(doc(collection(db,"activity")),{uid,name:nameOf(ME),type:"beheer",detail:String(detail).slice(0,200),ms:Date.now()}).catch(()=>{})}catch(e){}
}

function userCard(p){
 const c=roleColor(p);
 const d=document.createElement("details");d.className="ap-u";d.style.setProperty("--c",c);d.open=USROPEN.has(p.id);
 d.addEventListener("toggle",()=>{d.open?USROPEN.add(p.id):USROPEN.delete(p.id)});
 const sm=document.createElement("summary"),sa=h("div","ap-av");phSet(sa,p.photo,ini(nameOf(p)));
 const t=h("div","ap-ut");t.append(h("strong",null,nameOf(p)),h("small",null,(p.age?p.age+" jaar · ":"")+(EM[p.id]||"Gebruiker")));
 sm.append(sa,t,h("span","ap-ug",roleLabel(p)));d.appendChild(sm);

 const card=h("div","ap-card");card.appendChild(h("div","ap-ch","GEBRUIKERSKAART"));
 const top=h("div","ap-ctop"),av=h("div","ap-av");phSet(av,p.photo,ini(nameOf(p)));
 const nm=h("div");nm.append(h("div","ap-big",roleLabel(p)),h("div","ap-cname",nameOf(p)));
 top.append(av,nm);card.appendChild(top);

 row(card,"Naam",p.first||"-");
 row(card,"Leeftijd",p.age?p.age+" jaar":"-");
 row(card,"E-mail",EM[p.id]||"onbekend");
 row(card,"Rol",roleLabel(p));

 /* Alleen owners mogen admins toevoegen of verwijderen */
 const admBox=h("div","ap-adm-box");
 admBox.appendChild(h("h4",null,"Beheerdersrechten"));
 if(p.owner===true){
  admBox.appendChild(h("p",null,"👑 Dit account is hoofdbeheerder (owner)."));
 }else if(isOwner()){
  const makeAdmin=p.admin!==true;
  admBox.appendChild(h("p",null,makeAdmin
   ?"Maak deze gebruiker beheerder zodat die meldingen kan sturen en vragen van gebruikers kan beantwoorden."
   :"Deze gebruiker is nu beheerder. Je kunt de beheerdersrechten hier weer intrekken."));
  const btn=h("button","ap-adm-btn "+(makeAdmin?"mk":"rm"),makeAdmin?"🛠️ Toevoegen als beheerder":"Beheerder verwijderen");
  btn.type="button";
  btn.onclick=async()=>{
   const vraag=makeAdmin
    ?"Weet je zeker dat je "+nameOf(p)+" beheerder wilt maken?"
    :"Weet je zeker dat je "+nameOf(p)+" als beheerder wilt verwijderen?";
   if(!confirm(vraag))return;
   btn.disabled=true;btn.textContent="Opslaan…";
   try{
    await updateDoc(doc(db,"players",p.id),{admin:makeAdmin});
    logAdm((makeAdmin?"beheerder toegevoegd: ":"beheerder verwijderd: ")+nameOf(p));
   }catch(e){
    btn.disabled=false;
    btn.textContent=makeAdmin?"🛠️ Toevoegen als beheerder":"Beheerder verwijderen";
    alert("Opslaan mislukt. Controleer de Firestore-regels.");
   }
  };
  admBox.appendChild(btn);
 }else{
  admBox.appendChild(h("p",null,"🔒 Alleen de hoofdbeheerder (owner) mag beheerders toevoegen of verwijderen."));
 }
 card.appendChild(admBox);
 d.appendChild(card);return d;
}

function renderUsr(body){
 body.appendChild(h("h3",null,"Gebruikers"));errBox(body,["players","private"]);
 {const adm=ALL.filter(x=>x.admin===true),own=adm.filter(x=>x.owner===true),oth=adm.filter(x=>x.owner!==true);
  const r=h("div","ap-role");r.appendChild(h("h4",null,"Rollen"));
  r.appendChild(h("div","ap-row")).append(h("span",null,"👑 Hoofdbeheerder"),h("span",null,own.length?own.map(nameOf).join(", "):"Nog niet ingesteld"));
  r.appendChild(h("div","ap-row")).append(h("span",null,"🛠️ Beheerders"),h("span",null,oth.length?oth.map(nameOf).join(", "):"-"));
  r.appendChild(h("p",null,"Alleen de hoofdbeheerder (owner) kan beheerders toevoegen of verwijderen en evenementen plaatsen. Beheerders sturen meldingen, beantwoorden vragen en bekijken activiteit."));
  body.appendChild(r)}
 body.appendChild(h("p","ap-sum","Tik op een gebruiker om de kaart te openen."));
 const s=h("input");s.type="search";s.placeholder="Zoek gebruiker op naam of rol…";s.value=usrF;s.setAttribute("aria-label","Zoek gebruiker");body.appendChild(s);
 const box=h("div");body.appendChild(box);
 const draw=()=>{box.innerHTML="";const q=usrF.toLowerCase().trim();
  const arr=ALL.filter(p=>!q||(nameOf(p)+" "+roleLabel(p)+" "+(EM[p.id]||"")).toLowerCase().includes(q))
   .sort((a,b)=>(b.owner===true)-(a.owner===true)||(b.admin===true)-(a.admin===true)||nameOf(a).localeCompare(nameOf(b),"nl"));
  box.appendChild(h("h4",null,arr.length+(arr.length===1?" gebruiker":" gebruikers")));
  if(!arr.length){box.appendChild(h("div","ap-empty","Geen gebruikers gevonden."));return}
  arr.forEach(p=>box.appendChild(userCard(p)));
 };
 s.oninput=()=>{usrF=s.value;draw()};draw();
}

function renderAct(body){
 body.appendChild(h("h3",null,"Gebruikersactiviteit"));
 body.appendChild(h("p","ap-sum","Hier zie je per gebruiker (in dezelfde kaartstijl) wat zij op de website doen: inloggen, posts liken, delen, opslaan, reageren en het profiel bewerken."));
 const s=h("input");s.type="search";s.placeholder="Filter op naam of actie (bijv. like, deel, opslaan)…";s.value=evF;s.setAttribute("aria-label","Filter");body.appendChild(s);
 const box=h("div");body.appendChild(box);
 const draw=()=>{
  box.innerHTML="";
  const q=evF.toLowerCase().trim();
  const byUser=new Map();
  EV.forEach(e=>{
   if(e.type==="beheer")return;
   const match=!q||((e.name||"")+" "+(EVL[e.type]||e.type)+" "+(e.detail||"")).toLowerCase().includes(q);
   if(!match)return;
   let u=byUser.get(e.uid);
   if(!u){
    const prof=ALL.find(p=>p.id===e.uid)||{id:e.uid,first:e.name||"Gebruiker"};
    u={uid:e.uid,prof,name:nameOf(prof)||e.name||"Gebruiker",items:[],lastMs:e.ms||0};
    byUser.set(e.uid,u);
   }
   u.items.push(e);
   if((e.ms||0)>u.lastMs)u.lastMs=e.ms||0;
  });
  const users=[...byUser.values()].sort((a,b)=>b.lastMs-a.lastMs);
  box.appendChild(h("h4",null,users.length+(users.length===1?" actieve gebruiker":" actieve gebruikers")));
  if(!users.length){box.appendChild(h("div","ap-empty","Nog geen activiteit gevonden."));return}

  users.forEach(u=>{
   const p=u.prof,c=roleColor(p);
   const d=document.createElement("details");d.className="ap-u";d.style.setProperty("--c",c);d.open=ACTOPEN.has(u.uid);
   d.addEventListener("toggle",()=>{d.open?ACTOPEN.add(u.uid):ACTOPEN.delete(u.uid)});
   const sm=document.createElement("summary"),sa=h("div","ap-av");phSet(sa,p.photo,ini(u.name));
   const t=h("div","ap-ut");
   t.append(h("strong",null,u.name),h("small",null,"Laatst actief: "+fmtDate(u.lastMs)));
   sm.append(sa,t,h("span","ap-ug",u.items.length+(u.items.length===1?" actie":" acties")));
   d.appendChild(sm);

   const card=h("div","ap-card");card.appendChild(h("div","ap-ch","ACTIVITEITENKAART"));
   const top=h("div","ap-ctop"),av=h("div","ap-av");phSet(av,p.photo,ini(u.name));
   const nm=h("div");nm.append(h("div","ap-big",roleLabel(p)),h("div","ap-cname",u.name));
   top.append(av,nm);card.appendChild(top);

   const likes=u.items.filter(x=>x.type==="like").length;
   const shares=u.items.filter(x=>x.type==="deel").length;
   const saves=u.items.filter(x=>x.type==="opslaan").length;
   row(card,"Likes gegeven",String(likes));
   row(card,"Posts gedeeld",String(shares));
   row(card,"Posts opgeslagen",String(saves));

   u.items.slice(0,40).forEach(e=>{
    const it=h("div","ap-act-item");
    it.append(
     h("small",null,fmtDate(e.ms)),
     h("span",null,(EVL[e.type]||e.type)+(e.detail?": "+e.detail:""))
    );
    card.appendChild(it);
   });
   d.appendChild(card);
   box.appendChild(d);
  });
 };
 s.oninput=()=>{evF=s.value;draw()};draw();
}

function buildPick(box){
 const s=h("input");s.type="search";s.placeholder="Zoek gebruiker…";s.value=filter;s.setAttribute("aria-label","Zoek gebruiker");box.appendChild(s);
 const list=h("div","ap-list");box.appendChild(list);
 const draw=()=>{list.innerHTML="";const q=filter.toLowerCase();const arr=ALL.filter(p=>p.id!==uid&&(nameOf(p)+" "+(EM[p.id]||"")).toLowerCase().includes(q));
  if(!arr.length){list.appendChild(h("div","ap-empty","Geen gebruikers gevonden."));return}
  arr.forEach(p=>{const l=h("label"),c=h("input");c.type="checkbox";c.checked=SEL.has(p.id);c.onchange=()=>{c.checked?SEL.add(p.id):SEL.delete(p.id);cnt.textContent=SEL.size+" geselecteerd"};l.append(c,h("span",null,nameOf(p)),h("small",null,roleLabel(p)));list.appendChild(l)})};
 const cnt=h("small","ap-cnt",SEL.size+" geselecteerd");box.appendChild(cnt);
 s.oninput=()=>{filter=s.value;draw()};draw();
}

/* ---------- MELDINGEN ONTVANGEN (alle gebruikers) ---------- */
function ready(){return uid&&ME!==null}
function unread(){const m=new Map();[...A,...B].forEach(n=>m.set(n.id,n));return [...m.values()].filter(n=>n.createdMs>lastSeen&&!seen.has(n.id)&&(n.by!==uid||SELF.has(n.id))).sort((a,b)=>a.createdMs-b.createdMs)}
let shown=[];
/* Meldingen die je zelf via het admin paneel stuurt en die ook voor jou bedoeld zijn (hele website of jezelf gekozen) */
const SELF=new Set();
function persist(){
 try{localStorage.setItem("nt_"+uid,String(lastSeen))}catch(e){}
 setDoc(doc(db,"notifReads",uid),{lastSeen}).catch(()=>{});
}
function markSeen(list){
 list.forEach(n=>seen.add(n.id));
 lastSeen=Math.max(lastSeen,...list.map(n=>n.createdMs));
 persist();
}
function showNotes(){
 const ids=new Set([...A,...B].map(n=>n.id));
 shown=shown.filter(n=>ids.has(n.id));
 const fresh=ready()?unread():[];
 if(fresh.length){shown=shown.concat(fresh);markSeen(fresh)}
 if(!shown.length){if(nt.open)nt.close();return}
 if(!ready()&&!nt.open)return;
 nt.innerHTML="";
 const head=h("div","ap-h");head.append(h("span",null,shown.length>1?"MELDINGEN VAN DE BEHEERDER":"MELDING VAN DE BEHEERDER"));nt.appendChild(head);
 const b=h("div","ap-b");
 shown.forEach(n=>{const i=h("div","nt-i");i.append(h("small",null,(n.byName?"Van "+n.byName+" · ":"")+fmtDate(n.createdMs)),h("p",null,n.text));b.appendChild(i)});
 const ok=h("button","ap-go","Begrepen");ok.type="button";
 ok.onclick=()=>{shown=[];nt.close()};
 b.appendChild(ok);nt.appendChild(b);
 if(!nt.open)nt.showModal();
}
nt.addEventListener("cancel",e=>e.preventDefault());
setInterval(()=>{if((unread().length||shown.length)&&!nt.open)showNotes()},1500);

/* ---------- Automatische reminder rond datum & tijd van evenementen ---------- */
function eventDueMs(ev){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(ev.date||"");
 if(!m)return null;
 const tm=/^(\d{2}):(\d{2})$/.exec(ev.time||"");
 const hh=tm?+tm[1]:12,mm=tm?+tm[2]:0;
 return new Date(+m[1],+m[2]-1,+m[3],hh,mm,0,0).getTime();
}
function checkScheduledEvents(){
 if(!uid||!EVT.length)return;
 const now=Date.now();
 EVT.forEach(ev=>{
  const due=eventDueMs(ev);
  if(!due)return;
  /* Trigger tussen 15 min vóór tot 60 min na het geplande tijdstip */
  if(now>=due-900000&&now<=due+3600000){
   const k="ev_rem_"+uid+"_"+ev.id;
   try{if(localStorage.getItem(k))return;localStorage.setItem(k,"1")}catch(e){}
   const tijd=ev.time?" om "+ev.time:"";
   const txt="⏰ Het evenement "+(ev.title||"RVST")+" begint bijna"+tijd+"! Kijk snel op de website.";
   const id="auto_"+ev.id;
   if(![...A,...B].some(x=>x.id===id)){
    A=A.concat([{id,text:txt,createdMs:now,by:"system",byName:"RVST"}]);
    showNotes();
   }
  }
 });
}
setInterval(checkScheduledEvents,20000);

/* ---------- Firebase ---------- */
function start(){
 const app=getApp();db=getFirestore(app);auth=getAuth(app);
 onAuthStateChanged(auth,async u=>{
  subs.forEach(f=>f());subs=[];uid=u?u.uid:null;ME=null;adminSubs=false;ALL=[];EM={};HIST=[];EVT=[];A=[];B=[];seen=new Set();shown=[];SEL.clear();
  if(ap.open)ap.close();if(nt.open)nt.close();renderBadge();
  if(!u)return;
  let ls=Date.parse((u.metadata&&u.metadata.creationTime)||0)||0;
  try{const d=await getDoc(doc(db,"notifReads",u.uid));if(d.exists()&&typeof d.data().lastSeen==="number")ls=Math.max(ls,d.data().lastSeen)}catch(e){}
  try{const l=parseInt(localStorage.getItem("nt_"+u.uid)||"0",10);if(l>ls)ls=l}catch(e){}
  if(uid!==u.uid)return;lastSeen=ls;
  const map=s=>s.docs.map(d=>Object.assign({id:d.id},d.data()));
  subs.push(onSnapshot(query(collection(db,"notifications"),where("all","==",true)),s=>{A=map(s);showNotes()},()=>{}));
  subs.push(onSnapshot(query(collection(db,"notifications"),where("to","array-contains",u.uid)),s=>{B=map(s);showNotes()},()=>{}));
  subs.push(onSnapshot(query(collection(db,"events"),orderBy("ms","desc")),s=>{EVT=map(s);checkScheduledEvents()},()=>{}));
  const kick=()=>{
   if(!isAdmin()||adminSubs)return;adminSubs=true;
   subs.push(onSnapshot(keyRef(),d=>{
    KEYMEM=d.exists()&&typeof d.data().key==="string"?d.data().key:"";
    if(!d.exists()&&localKey())setDoc(keyRef(),{key:localKey(),by:uid,ms:Date.now()}).catch(()=>{});
    refreshPanel();
   },()=>{}));
   subs.push(onSnapshot(collection(db,"players"),s=>{lok("players");ALL=map(s);renderBadge()},lerr("players")));
   subs.push(onSnapshot(collection(db,"private"),s=>{lok("private");EM={};s.docs.forEach(x=>EM[x.id]=x.data().email);renderBadge()},lerr("private")));
   subs.push(onSnapshot(collection(db,"notifications"),s=>{lok("notifications");HIST=map(s);refreshPanel()},lerr("notifications")));
   subs.push(onSnapshot(query(collection(db,"activity"),orderBy("ms","desc"),limit(300)),s=>{EV=map(s);refreshPanel()},()=>{}));
  };
  subs.push(onSnapshot(doc(db,"players",u.uid),d=>{
   ME=d.exists()?d.data():{};
   kick();
   renderBadge();showNotes();
  },()=>{}));
 });
}

/* Wanneer owner een nieuw evenement plaatst: directe push + ingeplande OneSignal push op datum & tijd */
window.addEventListener("rvst-new-event",e=>{
 const det=e.detail||{};
 if(!isAdmin()||!pushReady())return;
 if(det.text)sendPush(det.text,true,[],{title:"Nieuw RVST evenement"}).catch(()=>{});
 if(det.date){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(det.date);
  if(m){
   const tm=/^(\d{2}):(\d{2})$/.exec(det.time||"");
   const dtObj=new Date(+m[1],+m[2]-1,+m[3],tm?+tm[1]:12,tm?+tm[2]:0,0,0);
   if(dtObj.getTime()>Date.now()+60000){
    const remTxt="⏰ Herinnering: "+(det.title||"evenement")+(det.time?" begint om "+det.time:" is vandaag")+"! Kijk op RVST.";
    sendPush(remTxt,true,[],{title:"RVST Evenement begint!",sendAfter:dtObj.toISOString()}).catch(()=>{});
   }
  }
 }
});

/* Pushmelding voor chat-berichten en antwoorden vanuit community.js */
window.addEventListener("rvst-push",e=>{
 const det=e.detail||{};
 if(!pushReady()||!det.text)return;
 sendPush(det.text,!!det.all,det.to||[],{title:det.title||"RVST Berichten"}).catch(()=>{});
});

let tries=0;(function wait(){if(getApps().length)start();else if(tries++<150)setTimeout(wait,100)})();
