// Match result image: a 1080-wide PNG for Instagram, WhatsApp and the like, in Feed (1080×1350) or Story (1080×1920).
// rcMatchData(id) turns a finished tournament match into card data; rcDraw(data, opts) paints it on a canvas;
// with no photo added, the two players high-fiving (img/result-players.jpg) fill the photo area;
// the dialog (#rcDlg) lets people pick the size, add the winners' photo (only used in this browser, never uploaded)
// and share or download it. The standalone "Share a result" page (js/matchcard.js) uses the same renderer.
const RC_SIZES={feed:[1080,1350],story:[1080,1920]};
const RC_QR_SRC="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js";
const RC_QR_SRI="sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k";
const RC_FONT='"Barlow Condensed", "Archivo", system-ui, sans-serif';
const RC_TEXT='"Archivo", system-ui, sans-serif';
const RC_FACES=[["600","normal","SemiBold"],["700","normal","Bold"],["800","normal","ExtraBold"],["500","italic","MediumItalic"],["700","italic","BoldItalic"],["800","italic","ExtraBoldItalic"],["900","italic","BlackItalic"]];
const RC_RTL=/[֐-ࣿיִ-﷿ﹰ-﻿]/;

/* ---------- loading: fonts from fonts/, the QR library from the CDN (fixed version, checked by hash) ---------- */
let rcReadyP=null,rcDefaultImg=null;
function rcReady(){
  if(rcReadyP)return rcReadyP;
  const players=rcLoadImg("img/result-players.jpg").then(i=>{rcDefaultImg=i});
  const fonts=(typeof FontFace==="function"&&document.fonts)?Promise.all(RC_FACES.map(([w,st,f])=>{
    const face=new FontFace("Barlow Condensed",`url(fonts/BarlowCondensed-${f}.ttf)`,{weight:w,style:st});
    return face.load().then(x=>document.fonts.add(x)).catch(()=>{})})).then(()=>document.fonts.ready):Promise.resolve();
  const qr=window.qrcode?Promise.resolve():new Promise(res=>{
    const s=document.createElement("script");s.src=RC_QR_SRC;s.integrity=RC_QR_SRI;s.crossOrigin="anonymous";
    s.onload=res;s.onerror=res;document.head.appendChild(s)});
  rcReadyP=Promise.all([fonts,qr,players]);
  return rcReadyP
}
// Images (profile photos) must allow being drawn on a canvas that is then exported; if not, they're skipped
function rcLoadImg(src){
  return new Promise(res=>{if(!src){res(null);return}
    const img=new Image();img.crossOrigin="anonymous";const t=setTimeout(()=>res(null),5000);
    img.onload=()=>{clearTimeout(t);res(img)};img.onerror=()=>{clearTimeout(t);res(null)};img.src=src})
}

/* ---------- data ---------- */
function rcInitials(name,players){
  const src=(players&&players.length>1?players.map(p=>p.name):String(name||"").split(/\s*&\s*|\s+/)).filter(Boolean);
  return (src.length>1?src[0][0]+src[1][0]:(src[0]||"?").slice(0,2)).toUpperCase()
}
// "1A" → "1st Group A"; knockout winners/losers ("W:qf1") have no seed label
function rcSeed(ref){const m=/^(\d+)([A-Z])$/.exec(ref||"");return m?ord(+m[1])+" Group "+m[2]:""}
// Sets in any of these shapes: [[6,4],[7,6,5]] or ["6-4","7-6(5)"]; the third number is the tie-break points of the set's loser
function rcNormSets(list){
  return (list||[]).map(x=>{
    if(Array.isArray(x))return [+x[0],+x[1],x[2]==null||x[2]===""?null:+x[2]];
    const m=/^\s*(\d+)\s*[-–:]\s*(\d+)\s*(?:\((\d+)\))?\s*$/.exec(String(x));return m?[+m[1],+m[2],m[3]==null?null:+m[3]]:null
  }).filter(s=>s&&Number.isFinite(s[0])&&Number.isFinite(s[1]))
}
// Who won: with one score, the higher one; with sets, whoever won more sets. null = draw or not finished.
function rcWinner(sets){
  if(!sets.length)return null;
  if(sets.length===1){const [a,b]=sets[0];return a===b?null:a>b?0:1}
  let wa=0,wb=0;sets.forEach(([a,b])=>{if(a>b)wa++;else if(b>a)wb++});return wa===wb?null:wa>wb?0:1
}
function rcUrl(){return (typeof tournamentUrl==="function"&&tournamentUrl())||location.origin+location.pathname}
function rcSiteText(){return (location.host+location.pathname).replace(/\/(index\.html)?$/,"")}
// A tournament match as card data; null when it can't be shared (not played, a draw, teams unknown)
function rcMatchData(id){
  const m=allMatches().byId[id],s=m&&score(id);if(!m||!s||s.a===s.b)return null;
  const who=i=>{const p=(typeof playersOf==="function"?playersOf(i):[])||[];return p};
  let teams;
  if(m.am){
    teams=[m.pa,m.pb].map(pair=>{const players=pair.map(i=>({name:teamName(i),photo:(who(i)[0]||{}).photoURL||""}));
      return {name:pairName(pair),sub:"",players,initials:rcInitials("",players)}});
  }else{
    const A=matchTeam(id,"a"),B=matchTeam(id,"b");if(A==null||B==null)return null;
    teams=[[A,m.sourceA],[B,m.sourceB]].map(([t,ref])=>{const players=who(t).map(p=>({name:p.name,photo:p.photoURL||""}));
      return {name:teamName(t),sub:m.ko?rcSeed(ref):"",players,initials:rcInitials(teamName(t),players)}});
  }
  const sets=[[s.a,s.b,null]];
  return {teams,sets,winner:rcWinner(sets),
    stage:m.am?"Round "+m.round:m.ko?koTitle(id):"Group "+m.group,court:courtName(m.court),
    tournament:tName(),date:(state.settings&&state.settings.date)||todayStr(),url:rcUrl(),
    cta:["SCAN TO FOLLOW ","LIVE"],
    info:[{icon:"stage",label:"Stage",value:m.am?"Round "+m.round:m.ko?koTitle(id):"Group "+m.group},{icon:"court",label:"Court",value:courtName(m.court)},{icon:"cup",label:"Tournament",value:tName()}]}
}
function rcShareable(id){return !!rcMatchData(id)}
// Show the share buttons only next to finished, decided matches (and the final in the ranking)
function rcSyncButtons(){
  document.querySelectorAll("[data-share]").forEach(b=>{b.hidden=!rcShareable(b.dataset.share)});
  const f=$("rcFinalBtn");if(f){const ok=!isAm()&&!!allMatches().byId.final&&rcShareable("final");f.hidden=!ok}
}
const rcBtn=id=>`<button type="button" class="rcbtn" data-share="${id}" hidden onclick="openResultCard('${id}')" aria-label="Share result image" title="Share result image"><svg class="ic" aria-hidden="true"><use href="#i-share"></use></svg><span>Share result image</span></button>`;

/* ---------- text fitting ---------- */
// Shrink to fit one line down to 70% of the size, then cut with an ellipsis. measure(text, size) → width.
function rcFit(text,maxW,size,measure){
  const min=Math.ceil(size*0.7);let s=size;text=String(text);
  while(s>min&&measure(text,s)>maxW)s--;
  if(measure(text,s)<=maxW)return {text,size:s};
  let t=text;while(t.length>1&&measure(t+"…",s)>maxW)t=t.slice(0,-1);
  return {text:t.trimEnd()+"…",size:s}
}

/* ---------- drawing ---------- */
// opts: {size:"feed"|"story", photo:Image|null, pos:{x,y,z}, badges:[[Image...],[Image...]] (players' photos per row)}
function rcDraw(d,opts){
  const size=opts&&opts.size==="story"?"story":"feed",[W,H]=RC_SIZES[size],story=size==="story";
  const c=document.createElement("canvas");c.width=W;c.height=H;
  const g=c.getContext&&c.getContext("2d");if(!g)return null;
  const M=64,NAVY="#050E2A",BLUE="#2F86FF";
  // layout: Story keeps the top ~200px and bottom ~250px free of key content (Instagram / WhatsApp cover them)
  const L=story?{head:262,photo:800,title:732,rows:792,rowH:142,gap:14,win:1182,info:1286,infoH:96,qr:1432,qrS:168}
               :{head:72,photo:560,title:478,rows:530,rowH:132,gap:12,win:906,info:1000,infoH:90,qr:1148,qrS:150};
  const font=(w,s,it,fam)=>{g.font=`${it?"italic ":""}${w} ${s}px ${fam||RC_FONT}`};
  const meas=(w,it,fam)=>(t,s)=>{font(w,s,it,fam);return g.measureText(t).width};
  const rr=(x,y,w,h,r)=>{g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)};
  const glow=(col,blur,fn)=>{g.save();g.shadowColor=col;g.shadowBlur=blur;fn();g.restore()};
  const lin=(x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach(([o,cl])=>q.addColorStop(o,cl));return q};
  const rad=(x,y,r0,r1,st)=>{const q=g.createRadialGradient(x,y,r0,x,y,r1);st.forEach(([o,cl])=>q.addColorStop(o,cl));return q};
  const text=(t,x,y,dir)=>{g.direction=dir||(RC_RTL.test(t)?"rtl":"ltr");g.fillText(t,x,y);g.direction="ltr"};
  const sp=(px)=>{try{g.letterSpacing=px+"px"}catch(e){}};

  /* background and the photo area */
  g.fillStyle=NAVY;g.fillRect(0,0,W,H);
  const PH=L.photo;
  g.save();g.beginPath();g.rect(0,0,W,PH);g.clip();
  const def=opts&&opts.photo?null:(opts&&"defaultPhoto" in opts?opts.defaultPhoto:rcDefaultImg);
  if(opts&&opts.photo){
    const p=opts.photo,pos=opts.pos||{x:0,y:0,z:1},k=Math.max(W/p.naturalWidth,PH/p.naturalHeight)*(pos.z||1);
    const w=p.naturalWidth*k,h=p.naturalHeight*k,x=Math.min(0,Math.max(W-w,(W-w)/2+(pos.x||0))),y=Math.min(0,Math.max(PH-h,(PH-h)*0.2+(pos.y||0)));  // heads are usually near the top
    g.drawImage(p,x,y,w,h);
  }else if(def){
    // the two players high-fiving, full width: Feed from the top, Story so they stand right above the title
    const k=W/def.naturalWidth,h=def.naturalHeight*k,y=story?PH-h:0;
    g.fillStyle=lin(0,0,0,PH,[[0,"#040A22"],[1,"#0A1640"]]);g.fillRect(0,0,W,PH);
    g.drawImage(def,0,y,W,h);
    if(y>0){g.fillStyle=lin(0,y,0,y+90,[[0,"#040A22"],[1,"rgba(4,10,34,0)"]]);g.fillRect(0,y-1,W,91)}
  }else{
    // stadium lights: no people
    g.fillStyle=lin(0,0,0,PH,[[0,"#061436"],[.6,"#0B2A6B"],[1,NAVY]]);g.fillRect(0,0,W,PH);
    [[.12,.3,1],[.32,.22,.8],[.5,.18,1.1],[.68,.22,.8],[.88,.3,1]].forEach(([x,y,s])=>{
      g.fillStyle=rad(W*x,PH*y,2,260*s,[[0,"rgba(210,230,255,.85)"],[.08,"rgba(140,185,255,.45)"],[.4,"rgba(60,120,255,.12)"],[1,"rgba(60,120,255,0)"]]);g.fillRect(0,0,W,PH);
      g.fillStyle="rgba(255,255,255,.95)";g.beginPath();g.arc(W*x,PH*y,6*s,0,7);g.fill()});
    g.save();g.strokeStyle=lin(0,PH*.42,0,PH,[[0,"rgba(156,194,255,0)"],[.5,"rgba(156,194,255,.14)"],[1,"rgba(156,194,255,.05)"]]);g.lineWidth=2;
    for(let x=-30;x<W;x+=54){g.beginPath();g.moveTo(x,PH*.42);g.lineTo(x,PH);g.stroke()}
    for(let y=PH*.42;y<PH;y+=54){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
    g.restore();
  }
  g.restore();
  // dark behind the header, fade into navy at the bottom of the photo
  g.fillStyle=lin(0,0,0,L.head+90,[[0,"rgba(5,14,42,.85)"],[1,"rgba(5,14,42,0)"]]);g.fillRect(0,0,W,L.head+90);
  g.fillStyle=lin(0,PH*.5,0,PH,[[0,"rgba(5,14,42,0)"],[.7,"rgba(5,14,42,.85)"],[1,NAVY]]);g.fillRect(0,PH*.5,W,PH*.5+2);
  // a dark band behind the header line, so it reads on any photo
  g.fillStyle=lin(0,L.head-110,0,L.head+90,[[0,"rgba(5,14,42,0)"],[.45,"rgba(5,14,42,.78)"],[.62,"rgba(5,14,42,.72)"],[1,"rgba(5,14,42,0)"]]);g.fillRect(0,Math.max(0,L.head-110),W,200);
  g.fillStyle=rad(W*.5,H*.62,20,H*.6,[[0,"rgba(30,80,200,.2)"],[1,"rgba(30,80,200,0)"]]);g.fillRect(0,0,W,H);

  /* decorations, kept clear of text: blue streak top-left, ball bottom-left, lime swoosh bottom-right */
  glow("#2F86FF",22,()=>{g.strokeStyle="rgba(70,150,255,.9)";g.lineCap="round";g.lineWidth=5;g.beginPath();g.moveTo(-10,story?150:120);g.lineTo(story?96:78,-10);g.stroke();
    g.lineWidth=2;g.beginPath();g.moveTo(-10,story?196:158);g.lineTo(story?124:100,-10);g.stroke()});
  const ballY=H-(story?40:30),ballR=story?95:72;
  glow("rgba(225,245,60,.55)",36,()=>{g.fillStyle=rad(10,ballY-20,8,ballR,[[0,"#F4FF79"],[1,"#B4C71C"]]);g.beginPath();g.arc(10,ballY,ballR,0,7);g.fill()});
  g.strokeStyle="rgba(255,255,255,.85)";g.lineWidth=5;g.beginPath();g.arc(-ballR*.75,ballY,ballR*.95,-.7,.7);g.stroke();
  glow("#D8F542",26,()=>{g.strokeStyle="#D8F542";g.lineCap="round";g.lineWidth=7;g.beginPath();g.moveTo(W-(story?190:150),H+10);g.quadraticCurveTo(W-40,H-(story?150:110),W+10,H-(story?250:190));g.stroke();
    g.lineWidth=3;g.beginPath();g.moveTo(W-(story?120:96),H+10);g.quadraticCurveTo(W-20,H-(story?100:70),W+10,H-(story?160:120));g.stroke()});

  /* header: ball logo + PADEL TOUR | Match Result ........ calendar + date */
  const hy=L.head;g.textBaseline="middle";g.textAlign="left";
  g.fillStyle="#E4F53B";g.beginPath();g.arc(M+20,hy,20,0,7);g.fill();
  g.strokeStyle="#0B3D91";g.lineWidth=3;g.beginPath();g.moveTo(M+7,hy-13);g.bezierCurveTo(M+17,hy-5,M+17,hy+5,M+7,hy+13);g.moveTo(M+33,hy-13);g.bezierCurveTo(M+23,hy-5,M+23,hy+5,M+33,hy+13);g.stroke();
  font(800,40,true);g.fillStyle="#FFFFFF";g.fillText("PADEL TOUR",M+54,hy+2);
  const lx=M+54+g.measureText("PADEL TOUR").width+22;
  g.fillStyle="rgba(255,255,255,.35)";g.fillRect(lx,hy-22,2,44);
  font(500,30,false,RC_TEXT);g.fillStyle="#E3EBFA";g.fillText("Match Result",lx+22,hy+2);
  const dd=new Date((d.date||todayStr())+"T00:00"),ds=isNaN(dd)?"":dd.toLocaleDateString("en-US",{day:"numeric",month:"long",year:"numeric"});
  if(ds){font(500,30,false,RC_TEXT);g.textAlign="right";g.fillStyle="#E3EBFA";g.fillText(ds,W-M,hy+2);
    const ix=W-M-g.measureText(ds).width-48;g.strokeStyle=BLUE;g.lineWidth=3;rr(ix,hy-15,30,28,5);g.stroke();
    g.beginPath();g.moveTo(ix,hy-6);g.lineTo(ix+30,hy-6);g.moveTo(ix+8,hy-20);g.lineTo(ix+8,hy-12);g.moveTo(ix+22,hy-20);g.lineTo(ix+22,hy-12);g.stroke()}

  /* MATCH RESULT */
  g.textBaseline="alphabetic";g.textAlign="left";
  let ts=story?136:126;font(900,ts,true);while(g.measureText("MATCH RESULT").width>W-2*M&&ts>60){ts-=2;font(900,ts,true)}
  const w1=g.measureText("MATCH ").width,w2=g.measureText("RESULT").width,tx=(W-w1-w2)/2,ty=L.title;
  glow("rgba(0,0,0,.55)",24,()=>{g.fillStyle="#FFFFFF";g.fillText("MATCH ",tx,ty)});
  glow("rgba(47,134,255,.65)",30,()=>{g.fillStyle=lin(0,ty-ts*.75,0,ty,[[0,"#5AA8FF"],[1,"#1E55E0"]]);g.fillText("RESULT",tx+w1,ty)});
  glow("#2F86FF",18,()=>{g.fillStyle=lin(W/2-230,0,W/2+230,0,[[0,"rgba(47,134,255,0)"],[.25,BLUE],[.75,BLUE],[1,"rgba(47,134,255,0)"]]);rr(W/2-230,ty+16,460,7,4);g.fill()});

  /* the two score rows */
  const sets=d.sets.length?d.sets:[[null,null,null]],n=sets.length,box=n>3?(story?92:86):(story?106:100),bg=n>3?12:16;
  const boxesW=n*box+(n-1)*bg;
  d.teams.forEach((t,k)=>{
    const y=L.rows+k*(L.rowH+L.gap),won=d.winner===k,cy=y+L.rowH/2;
    glow("rgba(0,0,0,.45)",30,()=>{rr(M,y,W-2*M,L.rowH,24);g.fillStyle="rgba(12,26,66,.78)";g.fill()});
    rr(M,y,W-2*M,L.rowH,24);g.strokeStyle=won?"rgba(80,150,255,.42)":"rgba(150,175,230,.16)";g.lineWidth=2;g.stroke();
    const bar=()=>{rr(M+14,y+20,7,L.rowH-40,4);g.fillStyle=won?BLUE:"#4A5675";g.fill()};won?glow(BLUE,18,bar):bar();
    // badge: the two linked players' photos, or the team's initials
    const bx=M+84,photos=(opts&&opts.badges&&opts.badges[k])||[];
    if(photos.length){
      photos.slice(0,2).forEach((p,i,a)=>{const r=a.length>1?34:46,px=bx+(a.length>1?(i?20:-20):0);
        g.save();g.beginPath();g.arc(px,cy,r,0,7);g.closePath();g.clip();const s=Math.max(2*r/p.naturalWidth,2*r/p.naturalHeight);
        g.drawImage(p,px-p.naturalWidth*s/2,cy-p.naturalHeight*s/2,p.naturalWidth*s,p.naturalHeight*s);g.restore();
        g.strokeStyle=won?BLUE:"#5B6886";g.lineWidth=3;g.beginPath();g.arc(px,cy,r,0,7);g.stroke()});
    }else{
      g.beginPath();g.arc(bx,cy,46,0,7);g.fillStyle="rgba(20,40,95,.55)";g.fill();g.strokeStyle=won?BLUE:"#5B6886";g.lineWidth=3;g.stroke();
      g.textAlign="center";g.textBaseline="middle";font(700,40,false);g.fillStyle=won?"#7FB4FF":"#FFFFFF";text(t.initials,bx,cy+2,"ltr");
    }
    // name and seed / group
    g.textAlign="left";g.textBaseline="alphabetic";
    const nx=bx+72,maxW=W-M-28-boxesW-nx-18,nf=rcFit(t.name,maxW,story?58:54,meas(800,true));
    font(800,nf.size,true);g.fillStyle="#FFFFFF";text(nf.text,nx,t.sub?cy+4:cy+18);
    if(t.sub){font(500,30,true);g.fillStyle="#AEBCDA";text(rcFit(t.sub,maxW,30,meas(500,true)).text,nx,cy+44)}
    // score boxes: blue for each set (or the score) this team won
    sets.forEach(([a,b,tb],i)=>{
      const v=k?b:a,o=k?a:b,x=W-M-28-boxesW+i*(box+bg),by=cy-box/2,wonSet=v!=null&&o!=null&&v>o;
      if(wonSet)glow("rgba(47,134,255,.85)",28,()=>{rr(x,by,box,box,16);g.fillStyle=lin(0,by,0,by+box,[[0,"#3D95FF"],[1,"#1557DB"]]);g.fill()});
      else{rr(x,by,box,box,16);g.fillStyle="rgba(4,10,30,.92)";g.fill();g.strokeStyle="rgba(255,255,255,.08)";g.lineWidth=2;g.stroke()}
      g.textAlign="center";g.textBaseline="middle";const vs=v==null?"–":String(v);
      let fs=box*(vs.length>2?.56:.74);font(700,fs,false);while(g.measureText(vs).width>box-14&&fs>20){fs-=2;font(700,fs,false)}
      g.fillStyle="#FFFFFF";g.fillText(vs,x+box/2,by+box/2+3);
      // tie-break points, small, on the set loser's box: 7–6(5)
      if(tb!=null&&v!=null&&o!=null&&v<o){font(700,26,false);g.fillStyle="#9FB4DA";g.fillText(String(tb),x+box-16,by+20)}
    });
  });

  /* winners: trophy and laurels, WINNERS, the name in gold */
  if(d.winner!=null){
    const wt=d.teams[d.winner],cy=L.win,trW=170;
    const wn=rcFit(wt.name,W-2*M-trW-40,story?88:82,meas(800,true));
    font(800,wn.size,true);const nw=g.measureText(wn.text).width;
    font(700,30,false);sp(7);const lw=g.measureText("WINNERS").width;sp(0);
    const gw=trW+26+Math.max(nw,lw),gx=Math.max(M,(W-gw)/2);
    rcTrophy(g,gx+trW/2,cy+6,1,glow,lin);
    const x0=gx+trW+26;g.textAlign="left";g.textBaseline="alphabetic";
    font(700,30,false);sp(7);g.fillStyle="#F2C94C";g.fillText("WINNERS",x0,cy-34);sp(0);
    font(800,wn.size,true);glow("rgba(255,200,40,.45)",22,()=>{g.fillStyle=lin(0,cy-50,0,cy+30,[[0,"#FFE98A"],[1,"#F3B80F"]]);text(wn.text,x0,cy+38)});
    glow("rgba(245,200,40,.8)",14,()=>{g.fillStyle=lin(x0,0,x0+nw,0,[[0,"#F3B80F"],[.7,"#F6CD45"],[1,"rgba(246,205,69,0)"]]);rr(x0,cy+54,nw,6,3);g.fill()});
  }

  /* info strip: Stage · Court · Tournament */
  const info=(d.info||[]).filter(x=>x&&x.value).slice(0,3);
  if(info.length){
    const y=L.info,h=L.infoH,sw=W-2*M,cw=sw/info.length;
    rr(M,y,sw,h,22);g.fillStyle="rgba(12,26,66,.78)";g.fill();g.strokeStyle="rgba(150,175,230,.18)";g.lineWidth=2;g.stroke();
    info.forEach((it,i)=>{
      const x=M+i*cw,cy=y+h/2;if(i){g.fillStyle="rgba(255,255,255,.12)";g.fillRect(x,y+16,2,h-32)}
      rcIcon(g,it.icon,x+44,cy);
      const tx=x+82,mw=cw-96;g.textAlign="left";g.textBaseline="alphabetic";
      font(500,24,false,RC_TEXT);g.fillStyle=it.icon==="cup"?"#5AA8FF":"#AEBCDA";g.fillText(rcFit(it.label,mw,24,meas(500,false,RC_TEXT)).text,tx,cy-6);
      const vf=rcFit(it.value,mw,32,meas(700,false,RC_TEXT));font(700,vf.size,false,RC_TEXT);g.fillStyle="#FFFFFF";text(vf.text,tx,cy+30);
    });
  }

  /* footer: QR code to the tournament + SCAN TO FOLLOW LIVE + the address */
  const qs=L.qrS,qy=L.qr;font(800,story?56:52,false);
  const [c1,c2]=d.cta||["SCAN TO FOLLOW ","LIVE"],ctaW=g.measureText(c1+c2).width;
  font(500,26,false,RC_TEXT);const site=rcSiteText(),siteW=Math.min(g.measureText(site).width,W-2*M-qs-40);
  const blockW=qs+34+Math.max(ctaW,siteW),qx=Math.max(M+60,(W-blockW)/2);
  const mods=rcQr(d.url);
  if(mods){
    glow("rgba(47,134,255,.9)",26,()=>{rr(qx,qy,qs,qs,18);g.fillStyle="#FFFFFF";g.fill()});
    rr(qx,qy,qs,qs,18);g.strokeStyle=BLUE;g.lineWidth=5;g.stroke();
    const N=mods.length,cell=(qs-28)/N;g.fillStyle="#061230";
    for(let r=0;r<N;r++)for(let q=0;q<N;q++)if(mods[r][q])g.fillRect(qx+14+q*cell,qy+14+r*cell,Math.ceil(cell),Math.ceil(cell));
  }
  const fx=mods?qx+qs+34:(W-Math.max(ctaW,siteW))/2;g.textAlign="left";g.textBaseline="alphabetic";
  font(800,story?56:52,false);g.fillStyle="#FFFFFF";g.fillText(c1,fx,qy+qs/2+6);
  g.fillStyle="#E4F53B";g.fillText(c2,fx+g.measureText(c1).width,qy+qs/2+6);
  font(500,26,false,RC_TEXT);g.fillStyle="#AEBCDA";g.fillText(rcFit(site,W-M-fx,26,meas(500,false,RC_TEXT)).text,fx,qy+qs/2+48);
  return c
}
// QR modules for a URL, made in the browser with qrcode-generator (no outside QR service)
function rcQr(url){
  if(!url||typeof window.qrcode!=="function")return null;
  try{const q=window.qrcode(0,"M");q.addData(url);q.make();const n=q.getModuleCount(),out=[];
    for(let r=0;r<n;r++){const row=[];for(let c=0;c<n;c++)row.push(q.isDark(r,c));out.push(row)}return out}catch(e){return null}
}
function rcIcon(g,kind,x,y){
  g.save();g.strokeStyle="#2F86FF";g.fillStyle="#2F86FF";g.lineWidth=4;g.lineJoin="round";
  if(kind==="stage"){[[-17,4,12],[-5,-6,22],[7,-16,32]].forEach(([dx,dy,h])=>{g.beginPath();if(g.roundRect)g.roundRect(x+dx,y+dy,10,h,3);else g.rect(x+dx,y+dy,10,h);g.fill()})}
  else if(kind==="court"){g.strokeRect(x-24,y-16,48,32);g.beginPath();g.moveTo(x,y-16);g.lineTo(x,y+16);g.moveTo(x-24,y);g.lineTo(x+24,y);g.stroke()}
  else{g.beginPath();g.moveTo(x-14,y-18);g.lineTo(x+14,y-18);g.quadraticCurveTo(x+14,y+4,x,y+6);g.quadraticCurveTo(x-14,y+4,x-14,y-18);g.fill();
    g.fillRect(x-3,y+5,6,8);g.fillRect(x-11,y+13,22,5);g.beginPath();g.arc(x-14,y-10,7,Math.PI*.5,Math.PI*1.5);g.arc(x+14,y-10,7,-Math.PI*.5,Math.PI*.5);g.stroke()}
  g.restore()
}
// A gold cup with two laurel branches growing up its sides
function rcTrophy(g,cx,cy,s,glow,lin){
  const gold=lin(cx-50*s,0,cx+50*s,0,[[0,"#B8860B"],[.35,"#FFE58A"],[.6,"#F5C518"],[1,"#A87405"]]);
  const R=78*s;
  [-1,1].forEach(side=>{
    const a0=side<0?Math.PI*0.56:Math.PI*0.44,a1=side<0?Math.PI*1.23:-Math.PI*0.23,N=8;
    g.strokeStyle="#B98A12";g.lineWidth=3.5*s;g.lineCap="round";g.beginPath();g.arc(cx,cy,R,a0,a1,side>0);g.stroke();
    for(let i=0;i<N;i++){
      const t=(i+0.5)/N,a=a0+(a1-a0)*t,x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R,grow=side<0?a+Math.PI/2:a-Math.PI/2,Lf=(25-9*t)*s,Wd=(10-3*t)*s;
      [[side<0?-0.62:0.62,"#F2C744"],[side<0?0.62:-0.62,"#D4A21C"]].forEach(([tilt,col])=>{g.save();g.translate(x,y);g.rotate(grow+tilt);g.fillStyle=col;g.beginPath();g.ellipse(Lf/2,0,Lf/2,Wd/2,0,0,7);g.fill();g.restore()});
    }
  });
  glow("rgba(255,200,40,.6)",40,()=>{
    g.fillStyle=gold;g.beginPath();g.moveTo(cx-42*s,cy-54*s);g.lineTo(cx+42*s,cy-54*s);g.bezierCurveTo(cx+42*s,cy+4*s,cx+18*s,cy+16*s,cx,cy+16*s);g.bezierCurveTo(cx-18*s,cy+16*s,cx-42*s,cy+4*s,cx-42*s,cy-54*s);g.fill();
    g.fillRect(cx-6*s,cy+14*s,12*s,22*s);g.beginPath();g.moveTo(cx-22*s,cy+36*s);g.lineTo(cx+22*s,cy+36*s);g.lineTo(cx+28*s,cy+48*s);g.lineTo(cx-28*s,cy+48*s);g.closePath();g.fill();
    g.fillStyle="#3A2A0A";g.fillRect(cx-34*s,cy+48*s,68*s,15*s);g.fillStyle=gold;g.fillRect(cx-34*s,cy+48*s,68*s,4*s);
  });
  g.strokeStyle=gold;g.lineWidth=7*s;
  g.beginPath();g.arc(cx-42*s,cy-32*s,16*s,Math.PI*.5,Math.PI*1.5);g.stroke();g.beginPath();g.arc(cx+42*s,cy-32*s,16*s,-Math.PI*.5,Math.PI*.5);g.stroke();
  g.fillStyle="rgba(255,255,255,.45)";g.beginPath();g.ellipse(cx-20*s,cy-28*s,6*s,19*s,.2,0,7);g.fill();
}

/* ---------- the share dialog ---------- */
let rc=null; // {data, size, photo, pos, profile, badges}
async function openResultCard(id){
  const data=rcMatchData(id);if(!data){toast("This match has no final result yet.");return}
  rc={data,size:rc&&rc.size||"feed",photo:null,pos:{x:0,y:0,z:1},profile:[],badges:[[],[]]};
  $("rcWho").textContent=data.teams.map(t=>t.name).join("  vs  ");
  $("rcMsg").textContent="Preparing the image…";rcControls();$("rcDlg").showModal();
  await rcReady();
  // linked players' profile photos go in the badges of the score rows
  const cur=rc;
  const imgs=await Promise.all(data.teams.map(t=>Promise.all(t.players.map(p=>rcLoadImg(p.photo)))));
  if(rc!==cur)return;
  rc.badges=imgs.map(l=>l.filter(Boolean));rc.profile=data.winner!=null?rc.badges[data.winner]:[];
  $("rcMsg").textContent="";rcPaint();
}
function rcControls(){
  document.querySelectorAll("#rcSize button").forEach(b=>b.classList.toggle("on",b.dataset.size===rc.size));
  const has=!!rc.photo;$("rcPhotoClear").hidden=!has;$("rcZoomRow").hidden=!has;$("rcDragHint").hidden=!has;
  $("rcZoom").value=String(rc.pos.z);
}
function rcPaint(){
  if(!rc)return;
  const opts={size:rc.size,photo:rc.photo,pos:rc.pos,profile:rc.profile,badges:rc.badges};
  let c=rcDraw(rc.data,opts);
  // a photo that can't be exported (no permission to read it) would block sharing: draw without the profile photos
  try{c&&c.toDataURL("image/png",0)}catch(e){rc.profile=[];rc.badges=[[],[]];c=rcDraw(rc.data,{...opts,profile:[],badges:[[],[]]})}
  const view=$("rcCanvas");if(!c||!view)return;
  view.width=c.width;view.height=c.height;view.getContext("2d").drawImage(c,0,0);rc.canvas=c;
}
function rcSize(k){if(!rc)return;rc.size=k;rcControls();rcPaint()}
function rcPickPhoto(el){
  const f=el.files&&el.files[0];el.value="";if(!f||!rc)return;
  const img=new Image();img.onload=()=>{rc.photo=img;rc.pos={x:0,y:0,z:1};rcControls();rcPaint()};
  img.onerror=()=>toast("That file couldn't be opened as a picture.");img.src=URL.createObjectURL(f);
}
function rcClearPhoto(){if(!rc)return;rc.photo=null;rc.pos={x:0,y:0,z:1};rcControls();rcPaint()}
function rcZoom(v){if(!rc)return;rc.pos.z=+v;rcPaint()}
// drag the picture to place the photo
(function(){
  let drag=null,raf=0;
  document.addEventListener("pointerdown",e=>{if(!rc||!rc.photo||e.target.id!=="rcCanvas")return;drag={x:e.clientX,y:e.clientY};e.target.setPointerCapture&&e.target.setPointerCapture(e.pointerId)});
  document.addEventListener("pointermove",e=>{if(!drag||!rc)return;const v=$("rcCanvas"),k=v.width/v.getBoundingClientRect().width;
    rc.pos.x+=(e.clientX-drag.x)*k;rc.pos.y+=(e.clientY-drag.y)*k;drag={x:e.clientX,y:e.clientY};
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;rcPaint()})});
  document.addEventListener("pointerup",()=>{drag=null});
  document.addEventListener("wheel",e=>{if(!rc||!rc.photo||e.target.id!=="rcCanvas")return;e.preventDefault();rc.pos.z=Math.max(1,Math.min(3,rc.pos.z-e.deltaY*0.002));$("rcZoom").value=String(rc.pos.z);rcPaint()},{passive:false});
})();
const rcFile=()=>"padel-result-"+String(rc&&rc.data.tournament||"match").replace(/[^\w-]+/g,"-").slice(0,30)+".png";
async function rcBlob(){return rc&&rc.canvas?await new Promise(r=>rc.canvas.toBlob(r,"image/png")):null}
async function rcShare(){
  const b=await rcBlob();if(!b)return;
  const f=new File([b],rcFile(),{type:"image/png"});
  let can=false;try{can=!!(navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){}
  if(can){try{await navigator.share({files:[f],title:rc.data.tournament,text:rc.data.url})}catch(e){}return}
  rcDownload(b);
  try{if(navigator.clipboard)await navigator.clipboard.writeText(rc.data.url)}catch(e){}
  toast("Image downloaded. The tournament link is copied too.")
}
async function rcDownload(blob){
  const b=blob||await rcBlob();if(!b)return;
  const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=rcFile();document.body.appendChild(a);a.click();a.remove()
}
