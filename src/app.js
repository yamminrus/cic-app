
const ADD = {
 en:{rcA:"Where", rcB:"real people", rcC:"find", rcD:"real connection.", rcTap:"Tap to bring us together", rcAgain:"Tap again to see us scattered", ageH:"Your birthday", ageP:"Some parts of the app depend on age. Pick the month and year you were born. It stays on this phone and is never sent anywhere.", ageM:"Month", ageY:"Year", ageGo:"Continue", ageCancel:"Not now", agePick:"Please pick a month and a year.", ageNo:"This part of the app is for ages {n} and up. Ask a parent or guardian.",
     instH:"Put the app on your phone", instIOS:"On iPhone: tap the Share button in Safari, then Add to Home Screen.",
     instAnd:"Tap Install. The app opens from your home screen, even with no signal.", instBtn:"Install the app",
     shareH:"Share the app", shareP:"Send the app link to family and friends.", shareBtn:"Share the link",
     shareDone:"Link copied. Paste it into a text.", annK:"Announcement", months:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
     foodNextL:"Next distribution", giveGo:"Opening the church's giving page..."},
 ht:{rcA:"Kote", rcB:"vrè moun", rcC:"jwenn", rcD:"vrè koneksyon.", rcTap:"Tape pou mete nou ansanm", rcAgain:"Tape ankò pou wè nou gaye", ageH:"Dat ou fèt", ageP:"Gen kèk pati nan app la ki depann de laj. Chwazi mwa ak ane ou fèt. Sa rete sou telefòn sa a, li pa janm voye okenn kote.", ageM:"Mwa", ageY:"Ane", ageGo:"Kontinye", ageCancel:"Pa kounye a", agePick:"Tanpri chwazi yon mwa ak yon ane.", ageNo:"Pati sa a nan app la se pou moun {n} an oswa plis. Mande yon paran oswa yon gadyen.",
     instH:"Mete app la sou telefòn ou", instIOS:"Sou iPhone: peze bouton Pataje nan Safari, apre sa Add to Home Screen.",
     instAnd:"Peze Enstale. App la ap louvri sou ekran ou, menm san siyal.", instBtn:"Enstale app la",
     shareH:"Pataje app la", shareP:"Voye lyen app la bay fanmi ak zanmi.", shareBtn:"Pataje lyen an",
     shareDone:"Lyen an kopye. Kole l nan yon tèks.", annK:"Anons", months:["Jan","Fev","Mas","Avr","Me","Jen","Jiy","Out","Sep","Okt","Nov","Des"],
     foodNextL:"Pwochen distribisyon", giveGo:"N ap louvri paj pou bay legliz la..."},
 es:{rcA:"Donde", rcB:"personas reales", rcC:"encuentran", rcD:"conexión real.", rcTap:"Toque para unirnos", rcAgain:"Toque otra vez para vernos dispersos", ageH:"Su fecha de nacimiento", ageP:"Algunas partes de la app dependen de la edad. Elija el mes y el año en que nació. Se queda en este teléfono y nunca se envía a ningún lugar.", ageM:"Mes", ageY:"Año", ageGo:"Continuar", ageCancel:"Ahora no", agePick:"Por favor elija un mes y un año.", ageNo:"Esta parte de la app es para personas de {n} años o más. Pregunte a su padre, madre o tutor.",
     instH:"Ponga la app en su teléfono", instIOS:"En iPhone: toque el botón Compartir en Safari y luego Agregar a inicio.",
     instAnd:"Toque Instalar. La app se abre desde su pantalla de inicio, aun sin señal.", instBtn:"Instalar la app",
     shareH:"Compartir la app", shareP:"Envíe el enlace de la app a familiares y amigos.", shareBtn:"Compartir el enlace",
     shareDone:"Enlace copiado. Péguelo en un mensaje.", annK:"Anuncio", months:["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"],
     foodNextL:"Próxima distribución", giveGo:"Abriendo la página de ofrendas de la iglesia..."}
};
for (const l of Object.keys(ADD)) Object.assign(S[l], ADD[l]);
// Languages offered. To add one: a block in S and ADD, a button in body.html, and its fields in content.json.
const LANGS=['en','ht','es'];

let C = JSON.parse(document.getElementById('content-fallback').textContent);
let st={}; try{st=JSON.parse(localStorage.getItem('cic_app')||'{}')}catch(e){st={}}
function save(k,v){st[k]=v;try{localStorage.setItem('cic_app',JSON.stringify(st))}catch(e){}}
const navLang=(navigator.language||'').slice(0,2);
let lang = LANGS.includes(st.lang)?st.lang:(LANGS.includes(navLang)?navLang:'en'), amt=25, fundI=0, freqI=0, whoI=0;
const T=k=>S[lang][k]??S.en[k];
const L=o=>o[lang]??o.en;
const Lf=(o,base)=>o[base+'_'+lang]??o[base+'_en'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tel=p=>'tel:+1'+String(p).replace(/\D/g,'');
const safeUrl=u=>/^https:\/\//.test(u||'')?u:'';
function hm(t){let [h,m]=t.split(':').map(Number);return `${h>12?h-12:(h||12)}:${String(m).padStart(2,'0')} ${h>=12?'PM':'AM'}`}
function parseLocal(s){const [d,t]=s.split('T');const [y,mo,da]=d.split('-').map(Number);const [h,mi]=(t||'0:0').split(':').map(Number);return new Date(y,mo-1,da,h,mi)}
function fmtDate(s){const d=parseLocal(s);return `${T('days')[d.getDay()]}, ${T('months')[d.getMonth()]} ${d.getDate()} · ${hm(d.getHours()+':'+d.getMinutes())}`}
const sampleTag=o=>o.sample?`<span class="sample">${T('sample')}</span>`:'';

function setLang(l){if(!LANGS.includes(l))return;lang=l;save('lang',l);render();rcHintSet()}
const readOn=()=>!!(C.links&&C.links.show_read&&safeUrl(C.links.read_taste));
function go(v){
  if(v==='grow'&&!readOn()) v='more';
  document.querySelectorAll('.view').forEach(x=>x.classList.remove('on'));
  document.getElementById('v-'+v).classList.add('on');
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.remove('on'));
  const tabFor={events:'more',groups:'more',food:'more',kids:'more',grow:'more',connect:'more'}[v]||v;
  const tb=document.getElementById('tb-'+tabFor); if(tb) tb.classList.add('on');
  document.getElementById('scroll').scrollTop=0;
  if(location.hash!=='#'+v) history.replaceState(null,'','#'+v);
}
let tt; function toast(h){const t=document.getElementById('toast');t.textContent=h;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3600)}
/* Age rules. Each feature has a minimum age, set by the church office in content.json "age_rules".
   0 means everyone. A feature can be switched on for the church and still be closed to younger users.
   The birth month and year are asked only when someone first opens an age-limited feature,
   are kept on this phone only, and are never sent anywhere. */
const AGE_DEFAULT={prayer_send:13,prayer_reply:13,give:18,instagram:13,youtube_channel:13,livestream:0,read:13};
function ageRule(k){const r=C.age_rules||{};const v=Object.prototype.hasOwnProperty.call(r,k)?r[k]:AGE_DEFAULT[k];const n=Math.floor(+v);return n>0&&n<100?n:0}
function myAge(){const y=+st.by,m=+st.bm; if(!y||!m) return null; const n=new Date(); return n.getFullYear()-y-((n.getMonth()+1)<m?1:0)}
let ageNext=null;
function needAge(k,then){const min=ageRule(k); if(!min) return then(); const a=myAge();
  if(a===null){ageNext={k,then};openAge();return}
  if(a<min){toast(T('ageNo').replace('{n}',min));return}
  return then()}
function openAge(){
  const ms=document.getElementById('ageM'), ys=document.getElementById('ageY'), y0=new Date().getFullYear();
  ms.innerHTML=`<option value="">${esc(T('ageM'))}</option>`+T('months').map((x,i)=>`<option value="${i+1}">${esc(x)}</option>`).join('');
  let yo=`<option value="">${esc(T('ageY'))}</option>`; for(let y=y0;y>=y0-100;y--) yo+=`<option value="${y}">${y}</option>`; ys.innerHTML=yo;
  document.getElementById('ageBox').hidden=false; ms.focus();
}
function ageClose(){document.getElementById('ageBox').hidden=true; ageNext=null}
function ageSave(){const m=+document.getElementById('ageM').value, y=+document.getElementById('ageY').value;
  if(!m||!y){toast(T('agePick'));return}
  save('bm',m); save('by',y); const nx=ageNext; ageClose(); if(nx) needAge(nx.k,nx.then)}
function openLink(key,demoMsg){const u=safeUrl(C.links[key]); if(!u){toast(T(demoMsg));return} needAge(key,()=>window.open(u,'_blank','noopener'))}
function openRead(){const u=safeUrl(C.links.read_taste); if(u) needAge('read',()=>window.open(u,'_blank','noopener'))}

function chips(id,arr,sel,fn){
  const el=document.getElementById(id); el.innerHTML='';
  arr.forEach((a,i)=>{const b=document.createElement('button');b.className='chip'+(i===sel?' on':'');b.textContent=a;b.onclick=()=>fn(i);el.appendChild(b)});
}
function toggleChip(id){return i=>document.getElementById(id).children[i].classList.toggle('on')}
function pickAmt(v,typed){amt=parseFloat(v)||0; if(!typed) document.getElementById('otherAmt').value=''; renderGive()}
function renderGive(){
  const el=document.getElementById('amounts'); el.innerHTML='';
  [10,25,50,100,250].forEach(a=>{const b=document.createElement('button');b.className='chip'+(a===amt?' on':'');b.textContent='$'+a;b.onclick=()=>pickAmt(a);el.appendChild(b)});
  const f=document.getElementById('fund'); f.innerHTML=T('funds').map((x,i)=>`<option value="${i}"${i===fundI?' selected':''}>${esc(x)}</option>`).join('');
  f.onchange=()=>{fundI=+f.value;renderGive()};
  chips('freqs',T('freqs'),freqI,i=>{freqI=i;renderGive()});
  document.getElementById('giveBtn').textContent=`${T('giveBtnA')} $${amt||0} · ${T('freqs')[freqI]}`;
  const h=st.gifts||[]; document.getElementById('history').innerHTML = h.length? h.slice(-5).reverse().map(g=>`<li><b>$${esc(g.a)} · ${esc(T('funds')[g.f])}</b><span>${esc(g.d)}</span></li>`).join('') : `<li><span>${T('histNone')}</span></li>`;
}
const giveOn=()=>!!safeUrl(C.links.giving);
function give(){
  const u=safeUrl(C.links.giving);
  if(u){needAge('give',()=>{toast(T('giveGo')); window.open(u,'_blank','noopener')}); return}
  if(!amt) return;
  const g=st.gifts||[]; g.push({a:amt,f:fundI,d:new Date().toLocaleDateString()}); save('gifts',g);
  toast(T('giveToast').replace('{a}','$'+amt).replace('{f}',T('funds')[fundI])); renderGive();
}

const shareOn=()=>!!(C.links&&C.links.prayer_share&&safeUrl(C.links.prayer_api));
const api=p=>safeUrl(C.links.prayer_api).replace(/\/$/,'')+p;
let liveWall=null;
async function loadWall(){
  try{const r=await fetch(api('/api/wall'),{cache:'no-store',credentials:'omit'}); if(!r.ok) throw 0;
    liveWall=((await r.json()).items||[]).slice(0,100)}catch(e){liveWall=liveWall||[]; toast(T('pErr'))}
  renderWall();
}
async function post(p,b){const r=await fetch(api(p),{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return r}
const seedWall=[{n:"Marie",t:"Healing for my mother after her surgery.",c:7},{n:"Jean",t:"Mwen bezwen travay. Priye pou mwen.",c:12},{n:"Guest",t:"Thank you God for a safe trip home.",c:4}];
const wallData=()=>st.wall||seedWall.map(x=>({...x}));
function renderWall(){
  if(shareOn()){
    if(liveWall===null){loadWall();return}
    const tr=x=>!st.trOff&&x.lang!=='en'&&x.en?`<p class="tr">${esc(T('trLabel'))}: ${esc(x.en)}</p>`:'';
    const reps=p=>(p.replies||[]).map(r=>`<div class="reply"><small>${esc(r.name)}</small><p>${esc(r.text)}</p>${tr(r)}<button class="linkbtn" data-act="reportReply" data-arg="${+r.id}">${esc(T('report'))}</button></div>`).join('');
    const box=p=>openReplies.has(+p.id)?`<div class="replyBox"><input id="rp-${+p.id}" maxlength="200" placeholder="${esc(T('replyPh'))}"><button class="btn" style="min-height:40px" data-act="sendReply" data-arg="${+p.id}">${esc(T('send'))}</button></div>`:'';
    document.getElementById('wall').innerHTML=liveWall.length?liveWall.map(p=>`<div class="card pray"><small>${esc(p.name)}</small><p style="color:var(--ink)">${esc(p.text)}</p>${tr(p)}<div class="row"><small>${T('prayedN').replace('{n}',+p.prayed||0)}</small><button class="btn ghost" style="min-height:40px" data-act="prayed" data-arg="${+p.id}">🙏 ${T('prayed')}</button></div>${(p.replies||[]).length?`<div class="replies">${reps(p)}</div>`:''}<button class="linkbtn" data-act="toggleReply" data-arg="${+p.id}">💬 ${esc(T('reply'))}${(p.replies||[]).length?' ('+p.replies.length+')':''}</button>${box(p)}</div>`).join(''):`<p class="note">${esc(T('wallEmpty'))}</p>`;
    return;
  }
  document.getElementById('wall').innerHTML=wallData().map((p,i)=>`<div class="card pray"><small>${esc(p.n)}</small><p style="color:var(--ink)">${esc(p.t)}</p><div class="row"><small>${T('prayedN').replace('{n}',p.c)}</small><button class="btn ghost" style="min-height:40px" data-act="prayed" data-arg="${i}">🙏 ${T('prayed')}</button></div></div>`).join('');
}
const openReplies=new Set();
function toggleReply(id){needAge('prayer_reply',()=>toggleReplyNow(id))}
function toggleReplyNow(id){id=+id; openReplies.has(id)?openReplies.delete(id):openReplies.add(id); renderWall(); const i=document.getElementById('rp-'+id); if(i) i.focus()}
function sendReply(id){needAge('prayer_reply',()=>sendReplyNow(id))}
async function sendReplyNow(id){id=+id; const i=document.getElementById('rp-'+id); const t=i?i.value.trim():''; if(t.length<2){toast(T('pEmpty'));return}
  const n=(document.getElementById('pName').value.trim()||'Guest').slice(0,40); const lg=document.getElementById('pLang').value;
  try{const r=await post('/api/reply',{request_id:id,name:n,text:t,lang:['en','ht','es','fr'].includes(lg)?lg:'en'});
    if(r.status===429){toast(T('pSlow'));return} if(!r.ok) throw 0; const j=await r.json();
    const p=(liveWall||[]).find(x=>x.id===id); if(p&&j.reply){(p.replies=p.replies||[]).push(j.reply)} openReplies.delete(id); renderWall(); toast(T('replySent'))
  }catch(e){toast(T('pErr'))}}
async function reportReply(id){try{await post('/api/report',{reply_id:+id}); toast(T('reported'))}catch(e){toast(T('pErr'))}}
async function prayedShared(id){const p=(liveWall||[]).find(x=>x.id===id); try{const r=await post('/api/prayed',{id}); const j=await r.json(); if(p&&j.counted){p.prayed++;renderWall()}}catch(e){toast(T('pErr'))}}
function prayed(i){if(shareOn()) return prayedShared(i);const w=wallData();w[i].c++;save('wall',w);renderWall()}
function whoPick(i){whoI=i;chips('pWho',T('who'),whoI,whoPick)}
function addPrayer(){
  const t=document.getElementById('pText').value.trim(); if(!t){toast(T('pEmpty'));return}
  const n=document.getElementById('pName').value.trim()||'Guest';
  if(shareOn()) return needAge('prayer_send',()=>sendPrayerNow(n,t));
  if(whoI===1){const w=wallData();w.unshift({n,t,c:0});save('wall',w);renderWall();toast(T('pThanks'))}
  else toast(T('pPrivate'));
  document.getElementById('pText').value='';
}
async function sendPrayerNow(n,t){
  {
    const lg=document.getElementById('pLang').value;
    try{const r=await post('/api/request',{name:n,text:t,lang:['en','ht','es','fr'].includes(lg)?lg:'en',audience:whoI===1?'wall':'pastors'});
      if(r.status===429){toast(T('pSlow'));return}
      if(!r.ok) throw 0;
      toast(T(whoI===1?'pSentWall':'pPrivate')); document.getElementById('pText').value='';
    }catch(e){toast(T('pErr'))}
  }
}
function upcoming(){const now=new Date(Date.now()-6*36e5);return C.events.map((e,i)=>({...e,i})).filter(e=>parseLocal(e.start)>now).sort((a,b)=>parseLocal(a.start)-parseLocal(b.start))}
function renderEvents(){
  const ev=upcoming();
  document.getElementById('events').innerHTML=ev.map(e=>{const d=parseLocal(e.start);
   return `<div class="card ev"><div class="date"><b>${d.getDate()}</b><span>${T('months')[d.getMonth()]}</span></div><div style="flex:1"><h3>${esc(L(e))}${sampleTag(e)}</h3><p>${esc(fmtDate(e.start))}</p><button class="btn ghost" style="margin-top:8px;min-height:40px" data-act="ics" data-arg="${e.i}">${T('addCal')}</button></div></div>`}).join('');
}
function ics(i){
  const e=C.events[i]; const d=parseLocal(e.start); const p=n=>String(n).padStart(2,'0');
  const dt=`${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
  const clean=s=>String(s).replace(/[\\;,]/g,m=>'\\'+m).replace(/\r?\n/g,' ');
  const body=`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//CIC app//EN\r\nBEGIN:VEVENT\r\nUID:cic-${i}-${dt}@cic\r\nDTSTAMP:${dt}\r\nDTSTART;TZID=America/New_York:${dt}\r\nDURATION:PT${e.hours||2}H\r\nSUMMARY:${clean(L(e))}\r\nLOCATION:${clean(C.church.address)}\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/calendar'}));a.download='cic-event.ics';a.click();
}
function renderGroups(){
  document.getElementById('groups').innerHTML=C.groups.map(g=>`<div class="card"><h3>${esc(L(g))}</h3><p>${esc(Lf(g,'d'))}</p><button class="btn ghost" style="margin-top:10px;min-height:40px" data-act="toastT" data-arg="joined">${T('join')}</button></div>`).join('');
}
function renderSermons(){
  document.getElementById('sermons').innerHTML=C.sermons.map((s,i)=>`<li><b>▶ ${esc(L(s))}${sampleTag(s)}</b><span><button class="btn ghost" style="min-height:36px;padding:0 12px" data-act="playSermon" data-arg="${i}">${T('liveBtn').split(' ')[0]}</button></span></li>`).join('');
}
function playSermon(i){const u=safeUrl(C.sermons[i].url); if(u) window.open(u,'_blank','noopener'); else toast(T('sermonNote'))}
function renderChurch(){
  const c=C.church;
  document.getElementById('cShort').textContent=c.short;
  document.getElementById('cPlace').textContent=Lf(c,'place');
  document.getElementById('mapsLink').href=safeUrl(c.maps_url)||'#';
  document.querySelectorAll('.addr').forEach(e=>e.textContent=c.address);
  const o=document.getElementById('officeTel'); o.textContent=c.office_phone; o.href=tel(c.office_phone);
  document.querySelectorAll('.plPhone').forEach(e=>e.textContent=C.prayer_line.phone);
  document.querySelectorAll('.plTel').forEach(e=>e.href=tel(C.prayer_line.phone));
  document.getElementById('plSched').textContent=L(C.prayer_line);
  document.getElementById('leaders').innerHTML=C.leaders.map(x=>`<li><b>${esc(x.name)}</b><span>${esc(L(x))}</span></li>`).join('');
  document.getElementById('affil').textContent=Lf(c,'affiliation');
  {const A=C.about||{}, li=x=>(x||[]).map(t=>`<li>${esc(t)}</li>`).join(''), sec=(h,body)=>`<details><summary>${esc(h)}</summary>${body}</details>`;
   document.getElementById('about').innerHTML=`<h3>${esc(A.tagline||'')}</h3><p>${esc(A.welcome||'')}</p><p><b>${esc(A.vision||'')}</b></p>`
    +sec('Our purpose',`<p><b>${esc(A.purpose_title||'')}</b></p><p>${esc(A.purpose||'')}</p><ul class="plainlist">${li(A.pillars)}</ul>`)
    +sec('Ministries',(A.ministries||[]).map(m=>`<p><b>${esc(m.name)}</b>${m.when?`<br><small>${esc(m.when)}</small>`:''}<br>${esc(m.text)}</p>`).join(''))
    +sec('What we value',`<ol>${li(A.values)}</ol>`)
    +sec('What we believe',`<ol>${li(A.faith)}</ol>`)
    +sec('Other ways to give',`<p><i>${esc(A.give_verse||'')}</i></p><ul class="plainlist">${li(A.give_ways)}</ul>`)
    +sec('Planning your first visit',`<ul class="plainlist">${li(A.first_visit)}</ul>`)
    +`<p style="font-size:14px">Email: ${esc(A.email||'')}</p><button class="btn ghost" data-act="openLink" data-arg="connect_card" data-arg2="demoLink">Fill out a Connect Card</button>`}
  document.getElementById('sundayList').innerHTML=C.sunday.map(x=>`<li><b>${esc(L(x))}</b><span>${esc(hm(x.time))}</span></li>`).join('')+`<li><b>${T('w5')}</b><span>${T('w5s')}</span></li>`;
  document.getElementById('readTaste').href=safeUrl(C.links.read_taste)||'#';
  document.querySelectorAll('.readOpt').forEach(e=>e.hidden=!readOn());
  document.querySelectorAll('.shareOpt').forEach(e=>e.hidden=!shareOn());
  document.querySelectorAll('.giveLive').forEach(e=>e.hidden=!giveOn());
  document.querySelectorAll('.giveDemo').forEach(e=>e.hidden=giveOn());
  {const dm=document.querySelector('.demo[data-t]'); if(dm){dm.dataset.t=giveOn()?'demoLive':'demo'; dm.textContent=T(dm.dataset.t)}}
  {const ts=document.getElementById('trShow'); if(ts) ts.checked=!st.trOff}
  const pl=document.getElementById('pLang'); if(pl&&!pl.dataset.set){pl.value=LANGS.includes(lang)?lang:'en'}
  {const pn=document.getElementById('pNoteP'); if(pn){pn.dataset.t=shareOn()?'pShareNote':'pNote'; pn.textContent=T(pn.dataset.t)}}
  const f=C.food_next; document.getElementById('foodNext').innerHTML= f? `${T('foodNextL')}: ${esc(fmtDate(f.start))}${sampleTag(f)}`:'';
  document.getElementById('annBox').innerHTML=(C.announcements||[]).map(a=>`<div class="card ann"><div class="kicker" style="color:var(--navy)">${T('annK')}${sampleTag(a)}</div><p style="color:var(--ink);margin-top:4px">${esc(L(a))}</p></div>`).join('');
}
function shareNotes(){const v=document.getElementById('notes').value; if(navigator.clipboard) navigator.clipboard.writeText(v).catch(()=>{}); toast(T('shared'))}
function shareApp(){
  const url=location.href.split('#')[0];
  if(navigator.share) navigator.share({title:C.church.name,url}).catch(()=>{});
  else {if(navigator.clipboard) navigator.clipboard.writeText(url).catch(()=>{}); toast(T('shareDone'))}
}

/* next worship service, computed in Eastern time */
function nowET(){return new Date(new Date().toLocaleString('en-US',{timeZone:'America/New_York'}))}
function tick(){
  const n=nowET(); const svc=C.sunday.filter(x=>x.worship); let best=null;
  for(let add=0;add<8 && !best;add++){
    const d=new Date(n); d.setDate(n.getDate()+add);
    if(d.getDay()!==0) continue;
    for(const x of svc){const [h,m]=x.time.split(':').map(Number);const s=new Date(d);s.setHours(h,m,0,0);const end=new Date(s.getTime()+75*60000);
      if(end>n){best={s,x,live:s<=n};break}}
  }
  if(!best) return;
  document.getElementById('countdown').textContent= best.live? T('now') : (()=>{let ms=best.s-n;const D=Math.floor(ms/864e5);ms-=D*864e5;const H=Math.floor(ms/36e5);ms-=H*36e5;const M=Math.floor(ms/6e4);return (D?D+T('d')+' ':'')+H+T('h')+' '+M+T('m')})();
  document.getElementById('nextLabel').textContent=`${L(best.x)} · ${T('days')[best.s.getDay()]} ${hm(best.x.time)}`;
  document.getElementById('liveState').textContent= best.live? T('liveOn'):T('liveOff');
}
function renderQR(){
  let seed=412; const q=document.getElementById('qr'); q.innerHTML='';
  for(let r=0;r<21;r++)for(let c=0;c<21;c++){
    const fin=(r<7&&c<7)||(r<7&&c>13)||(r>13&&c<7);
    let on; if(fin){const rr=r%14,cc=c%14;const a=rr>6?rr-14:rr,b=cc>6?cc-14:cc;const x=Math.max(Math.abs(a-3),Math.abs(b-3));on=x!==2&&x<=3}
    else{seed=(seed*1103515245+12345)&0x7fffffff;on=(seed>>16)&1}
    const d=document.createElement('div');d.style.background=on?'#0F2233':'#fff';q.appendChild(d)}
}

/* install */
let deferred=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
function renderInstall(){
  const card=document.getElementById('installCard');
  if(standalone() || st.instDismissed){card.hidden=true;return}
  if(deferred){card.hidden=false;document.getElementById('instP').textContent=T('instAnd');document.getElementById('instBtn').hidden=false}
  else if(isIOS){card.hidden=false;document.getElementById('instP').textContent=T('instIOS');document.getElementById('instBtn').hidden=true}
  else card.hidden=true;
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;renderInstall()});
async function doInstall(){if(!deferred)return;deferred.prompt();const r=await deferred.userChoice.catch(()=>null);deferred=null;if(r&&r.outcome==='accepted')save('instDismissed',true);renderInstall()}

function render(){
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-act="setLang"]').forEach(b=>b.classList.toggle('on',b.dataset.arg===lang));
  document.querySelectorAll('[data-t]').forEach(el=>{el.textContent=T(el.dataset.t)});
  document.querySelectorAll('[data-ph]').forEach(el=>{el.placeholder=T(el.dataset.ph)});
  const v=VERSES[nowET().getDay()]; document.getElementById('verse').textContent='"'+v[0]+'"'; document.getElementById('verseRef').textContent=v[1];
  renderChurch(); renderGive(); renderWall(); renderEvents(); renderGroups(); renderSermons(); renderInstall();
  chips('pWho',T('who'),whoI,whoPick);
  chips('volRoles',T('vol'),-1,toggleChip('volRoles'));
  chips('cWant',T('want'),-1,toggleChip('cWant'));
  tick();
}

document.getElementById('notes').value=st.notes||'';
render(); renderQR(); setInterval(tick,30000);
const start=(location.hash||'').slice(1); if(start && document.getElementById('v-'+start)) go(start);
addEventListener('hashchange',()=>{const v=location.hash.slice(1); if(v && document.getElementById('v-'+v)) go(v)});

/* live content: fetch the latest content.json when served over http(s) */
if(location.protocol.startsWith('http')){
  fetch('content.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.church){C=j;render()}}).catch(()=>{});
  if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
}

// One listener for every button: no inline handlers, so the page can run under a strict
// Content Security Policy. Only the actions named here can be triggered from the markup.
// One color per day, following the seven days of Genesis 1 (Sunday is the first day). Sunday is gold, Saturday red. All pass 3:1 contrast on white.
const DAYS=[
 {c:'#B8901A',t:'Sunday \u00b7 Day 1: Let there be light (Genesis 1:3)'},
 {c:'#1F5FA8',t:'Monday \u00b7 Day 2: the sky above (Genesis 1:8)'},
 {c:'#2E7D4F',t:'Tuesday \u00b7 Day 3: land and every green plant (Genesis 1:11)'},
 {c:'#4A3C9E',t:'Wednesday \u00b7 Day 4: sun, moon and stars (Genesis 1:16)'},
 {c:'#00727C',t:'Thursday \u00b7 Day 5: the seas and the birds (Genesis 1:20)'},
 {c:'#8B4A2B',t:'Friday \u00b7 Day 6: people formed from the earth (Genesis 2:7)'},
 {c:'#B03A2E',t:'Saturday \u00b7 Day 7: God rested (Genesis 2:2)'}];
function paintLogo(){const b=document.getElementById('cicLogo'),d=DAYS[new Date().getDay()]; if(!b) return; b.style.setProperty('--lg',d.c); const s=document.getElementById('cicDay'); if(s) s.textContent=d.t}
paintLogo();
const WELCOME=['Welcome','Byenvini','Bienvenidos']; let welcomeI=0;
function logoTap(){const b=document.getElementById('cicLogo'),w=document.getElementById('cicWelcome'); if(b.classList.contains('on')){welcomeI=(welcomeI+1)%WELCOME.length; w.textContent=WELCOME[welcomeI]} b.classList.add('on')}
function connectTap(){const r=document.getElementById('rc'),on=!r.classList.contains('joined');r.classList.toggle('joined',on);
  r.querySelectorAll('.rcDot').forEach((d,i)=>{const p=(on?d.dataset.x:d.dataset.s).split(',');d.style.transitionDelay=(on?i*60:0)+'ms';d.style.transform=`translate(${p[0]}px,${p[1]}px)`});
  rcHintSet()}
function rcHintSet(){const r=document.getElementById('rc'),h=document.getElementById('rcHint'); if(r&&h) h.textContent=T(r.classList.contains('joined')?'rcAgain':'rcTap')}
setTimeout(()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&document.getElementById('rc')&&!document.getElementById('rc').classList.contains('joined'))connectTap()},1800);
const ACTIONS={go,logoTap,connectTap,setLang,give,addPrayer,shareApp,shareNotes,doInstall,openLink,
  toastT:k=>toast(T(k)), ics:i=>ics(+i), playSermon:i=>playSermon(+i), prayed:i=>prayed(+i), toggleReply, sendReply, reportReply, ageSave, ageClose, openRead};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]'); if(!el) return;
  if(!Object.prototype.hasOwnProperty.call(ACTIONS,el.dataset.act)) return;
  if(el.tagName==='A') e.preventDefault(); ACTIONS[el.dataset.act](el.dataset.arg,el.dataset.arg2)});
document.addEventListener('change',e=>{if(e.target.id==='trShow'&&!!st.trOff===e.target.checked){save('trOff',!e.target.checked);renderWall()}});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.in;
  if(k==='plang') e.target.dataset.set='1'; else if(k==='trshow'){save('trOff',!e.target.checked);renderWall()} else if(k==='amt') pickAmt(e.target.value,true); else if(k==='notes') save('notes',e.target.value)});
rcHintSet();
