// "Share a match result" (#result): anyone, signed in or not, types four names and the set scores and gets an
// image for Instagram, WhatsApp and the like. Nothing is saved online; the form is remembered in this browser
// and an optional background photo never leaves the device.
let mc=null,mcPhoto=null,mcBlob=null,mcTimer=0;
const MC_KEY="padelMatchCard";
const MC_SIZES={post:[1080,1350,"Feed 4:5"],story:[1080,1920,"Story"]};  // same sizes as js/resultcard.js

function mcDefaults(){return {a1:"",a2:"",b1:"",b2:"",sets:[["",""],["",""],["",""]],title:"",venue:"",court:"",duration:"",date:todayStr(),size:"post"}}
function mcLoad(){
  let s=null;try{s=JSON.parse(localStorage.getItem(MC_KEY)||"null")}catch(e){}
  const d=mcDefaults();mc=s&&typeof s==="object"?{...d,...s,sets:Array.isArray(s.sets)&&s.sets.length?s.sets.slice(0,5).map(x=>[String(x[0]==null?"":x[0]),String(x[1]==null?"":x[1])]):d.sets}:d;
  if(!MC_SIZES[mc.size])mc.size="post";
  if(mc.title==="Match result")mc.title="";  // the old default; the image now always says MATCH RESULT
}
function mcSave(){try{localStorage.setItem(MC_KEY,JSON.stringify(mc))}catch(e){}}
function openResultPage(){if(location.hash!=="#result")location.hash="result";else showResultCard()}
function showResultCard(){
  showView("result");window.scrollTo(0,0);if(!mc)mcLoad();
  renderResultCard();mcRedraw(true);
}

/* ---------- the form ---------- */
function renderResultCard(){
  const f=mc,inp=(k,ph,lbl)=>`<label>${lbl}<input data-mc="${k}" value="${esc(f[k])}" placeholder="${ph}" maxlength="28" autocomplete="off"></label>`;
  const setRow=(s,i)=>`<div class="mc-set"><span>Set ${i+1}</span><input data-mcs="${i},0" inputmode="numeric" maxlength="2" value="${esc(s[0])}" aria-label="Set ${i+1}, team 1 games"><i>–</i><input data-mcs="${i},1" inputmode="numeric" maxlength="2" value="${esc(s[1])}" aria-label="Set ${i+1}, team 2 games">${i>0?`<button type="button" class="mc-x" onclick="mcRemoveSet(${i})" aria-label="Remove set ${i+1}">×</button>`:""}</div>`;
  $("resultBody").innerHTML=`<div class="mc-grid">
  <section class="card mc-form">
    <h2>The match</h2>
    <p class="note">No account needed. Type the names and the score; the image updates as you go.</p>
    <div class="mc-teams"><fieldset><legend>Team 1</legend>${inp("a1","Player 1","Player")}${inp("a2","Player 2","Partner")}</fieldset>
    <fieldset><legend>Team 2</legend>${inp("b1","Player 3","Player")}${inp("b2","Player 4","Partner")}</fieldset></div>
    <h3>Score</h3>
    <div class="mc-sets">${f.sets.map(setRow).join("")}</div>
    ${f.sets.length<5?'<button type="button" class="secondary mc-add" onclick="mcAddSet()">+ Add a set</button>':""}
    <h3>Details</h3>
    <div class="mc-row"><label>Date<input type="date" data-mc="date" value="${esc(f.date)}"></label>${inp("duration","e.g. 1h 12m","Match duration (optional)")}</div>
    <div class="mc-row">${inp("title","e.g. Padel Summer Cup","Tournament or event (optional)")}${inp("court","e.g. Court 1","Court (optional)")}</div>
    ${inp("venue","e.g. Padel Club Stuttgart","Club or venue (optional)")}
    <h3>Format</h3>
    <div class="seg mc-sizes" role="group" aria-label="Image format">${Object.entries(MC_SIZES).map(([k,v])=>`<button type="button" class="${f.size===k?"on":""}" onclick="mcSize('${k}')">${v[2]}</button>`).join("")}</div>
    <h3>Background photo <small class="note">optional</small></h3>
    <div class="mc-photo"><label class="secondary mc-file">${mcPhoto?"Change photo":"Add a photo"}<input type="file" accept="image/*" onchange="mcPickPhoto(this)" hidden></label>${mcPhoto?'<button type="button" class="secondary" onclick="mcClearPhoto()">Remove photo</button>':""}<p class="note">Your photo stays on this device; it's only used to draw the image.</p></div>
    <button type="button" class="mc-reset" onclick="mcReset()">Clear the form</button>
  </section>
  <section class="card mc-preview">
    <div class="mc-frame mc-${f.size}"><img id="mcImg" alt="Preview of the result image"></div>
    <p class="note" id="mcMsg" role="status"></p>
    <div class="mc-actions"><button type="button" class="primary" onclick="mcShare()">Share image</button><button type="button" class="secondary" onclick="mcDownload()">Download</button></div>
    <p class="note mc-how">On a phone, Share opens the share menu: pick Instagram, WhatsApp or any app. On a computer the image is downloaded.</p>
  </section></div>`;
}
// typing updates the form state and redraws shortly after; no full re-render, so focus stays put
document.addEventListener("input",e=>{
  const t=e.target;if(!mc||!t.closest||!t.closest("#resultBody"))return;
  if(t.dataset.mc){mc[t.dataset.mc]=t.value}
  else if(t.dataset.mcs){const [i,j]=t.dataset.mcs.split(",").map(Number);t.value=t.value.replace(/\D/g,"").slice(0,2);mc.sets[i][j]=t.value}
  else return;
  mcSave();mcRedraw()
});
function mcAddSet(){if(mc.sets.length<5){mc.sets.push(["",""]);mcSave();renderResultCard();mcRedraw(true)}}
function mcRemoveSet(i){mc.sets.splice(i,1);mcSave();renderResultCard();mcRedraw(true)}
function mcSize(k){mc.size=k;mcSave();renderResultCard();mcRedraw(true)}
function mcReset(){if(!confirm("Clear the names and the score?"))return;const keep=mc.size;mc=mcDefaults();mc.size=keep;mcSave();renderResultCard();mcRedraw(true)}
function mcPickPhoto(el){
  const file=el.files&&el.files[0];if(!file)return;
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{mcPhoto=img;renderResultCard();mcRedraw(true)};
  img.onerror=()=>toast("That file couldn't be opened as a picture.");
  img.src=url;
}
function mcClearPhoto(){mcPhoto=null;renderResultCard();mcRedraw(true)}

/* ---------- the result ---------- */
function mcScore(){
  const sets=mc.sets.map(([a,b])=>[a===""?null:+a,b===""?null:+b]).filter(([a,b])=>a!=null||b!=null);
  let wa=0,wb=0;sets.forEach(([a,b])=>{if(a!=null&&b!=null){if(a>b)wa++;else if(b>a)wb++}});
  return {sets,wa,wb,winner:wa>wb?"a":wb>wa?"b":null}
}
function mcRedraw(now){
  clearTimeout(mcTimer);
  mcTimer=setTimeout(async()=>{
    if(view!=="result")return;
    await rcReady();
    const c=drawMatchCard();
    mcBlob=await new Promise(r=>c.toBlob(r,"image/png"));
    const img=$("mcImg");if(!img||!mcBlob)return;
    if(img.dataset.url)URL.revokeObjectURL(img.dataset.url);
    img.dataset.url=URL.createObjectURL(mcBlob);img.src=img.dataset.url;
  },now?0:180);
}
const mcFileName=()=>"padel-result-"+(mc.date||todayStr())+".png";
function mcCanShare(){try{return !!(mcBlob&&navigator.canShare&&navigator.canShare({files:[new File([mcBlob],mcFileName(),{type:"image/png"})]}))}catch(e){return false}}
async function mcShare(){
  if(!mcBlob)return;
  if(!mcNamesOk()){$("mcMsg").textContent="Type at least one name for each team first.";return}
  if(mcCanShare()){
    try{await navigator.share({files:[new File([mcBlob],mcFileName(),{type:"image/png"})],title:mc.title||"Match result"})}catch(e){}
    return
  }
  mcDownload();toast("Image downloaded. Post it from your phone or computer.")
}
function mcDownload(){
  if(!mcBlob)return;
  const a=document.createElement("a");a.href=URL.createObjectURL(mcBlob);a.download=mcFileName();document.body.appendChild(a);a.click();a.remove()
}
function mcNamesOk(){return (mc.a1.trim()||mc.a2.trim())&&(mc.b1.trim()||mc.b2.trim())}

/* ---------- drawing: the same card as tournament matches (js/resultcard.js) ---------- */
function mcCardData(){
  const team=(a,b,ph)=>{const l=[a,b].map(x=>x.trim()).filter(Boolean),players=l.map(name=>({name,photo:""}));
    return {name:l.length?l.join(" & "):ph,sub:"",players,initials:rcInitials(l.join(" & ")||ph,players)}};
  const sets=rcNormSets(mc.sets.filter(([a,b])=>a!==""&&b!=="").map(([a,b])=>[a,b]));
  return {teams:[team(mc.a1,mc.a2,"Team A"),team(mc.b1,mc.b2,"Team B")],sets,winner:rcWinner(sets),
    tournament:mc.title.trim()||"Match result",date:mc.date||todayStr(),url:location.origin+location.pathname,cta:["SCAN TO PLAY ON ","PADEL TOUR"],
    info:[{icon:"stage",label:"Match duration",value:mc.duration.trim()},{icon:"court",label:"Court",value:mc.court.trim()},{icon:"cup",label:mc.title.trim()?"Tournament":"Club",value:mc.title.trim()||mc.venue.trim()}]}
}
function drawMatchCard(){
  return rcDraw(mcCardData(),{size:mc.size==="story"?"story":"feed",photo:mcPhoto,pos:{x:0,y:0,z:1}})
}
