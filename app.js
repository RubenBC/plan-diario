{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('plan.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('plan.'+k,JSON.stringify(v))}catch(e){}}};
const pad=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const add=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
const diff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const isDate=s=>/^\d{4}-\d\d-\d\d$/.test(s);
const NOW=new Date(),TODAY=ymd(NOW);
const EX=window.EX,SESS=window.SESSIONS;
const art=k=>window.ART&&k?window.ART(k,S.bil):'';
const IMG={curl:'img/curl.webp'};
const picOf=k=>IMG[k]?`<img class="exImg" src="${IMG[k]}" alt="" loading="lazy">`:'';
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
const kgTxt=k=>String(k).replace('.',',')+' kg';

/* ---------- versión ---------- */
const APP_VERSION='v9';
function showUpdateBanner(){if($('#upd'))return;const b=document.createElement('div');b.id='upd';b.className='upd';
  b.innerHTML='<span>Hay una versión nueva de la app.</span><button>Actualizar</button>';b.querySelector('button').onclick=()=>location.replace(location.pathname+'?r='+Date.now());document.body.appendChild(b)}
async function checkForUpdate(){try{const r=await fetch(location.pathname+'?chk='+Date.now(),{cache:'no-store'});if(!r.ok)return;const m=(await r.text()).match(/app\.js\?v=(\d+)/);if(m&&('v'+m[1])!==APP_VERSION)showUpdateBanner()}catch(e){}}
setInterval(checkForUpdate,20*60*1000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkForUpdate()});
const mdInline=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function changelogToHtml(md){let o='',ul=false;md.split('\n').forEach(l=>{
  if(l.startsWith('## ')){if(ul){o+='</ul>';ul=false}o+='<h3>'+mdInline(l.slice(3))+'</h3>'}
  else if(l.startsWith('- ')){if(!ul){o+='<ul>';ul=true}o+='<li>'+mdInline(l.slice(2))+'</li>'}});
  return o+(ul?'</ul>':'')}
async function openChangelog(){sheet(`<h2>Changelog</h2><p class="mute">Versión instalada: <b>${APP_VERSION}</b></p><div class="cl" id="clBody">Cargando…</div><button class="tonal" style="width:100%;margin-top:14px" id="clX">Cerrar</button>`);$('#clX').onclick=closeSheet;
  try{const r=await fetch('CHANGELOG.md?v='+APP_VERSION,{cache:'no-cache'});if(!r.ok)throw 0;$('#clBody').innerHTML=changelogToHtml(await r.text())}catch(e){$('#clBody').textContent='No se ha podido cargar (¿sin conexión?).'}}

/* ---------- estado ---------- */
const START='2027-01-02';
const S={kg:store.get('kg',1.5),hold:store.get('hold',30),bil:store.get('bil',false),voice:store.get('voice',true),sound:store.get('sound',true)};
const D={tests:store.get('tests',{}),dias:store.get('dias',{}),over:store.get('over',{}),cal:store.get('cal',null)};
$('#date').textContent=cap(NOW.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}));
const syncTxt=(t,ic)=>{$('#syncTxt').textContent=t;$('#sync .ms').textContent=ic||'sync'};

/* ---------- base de datos (Supabase) ---------- */
const SB_URL='https://gucyvkcsbwxprbfdcfha.supabase.co',SB_KEY='sb_publishable_t32NKHn4L03LjMuyvGIXfQ_QJv5PGu5';
let SB=null,ON=false;const P={set:'settings',tests:'test',dias:'dia',cfg:'config'};
async function put(path,data){if(!ON)return false;for(let a=0;a<2;a++){try{const{error}=await SB.from('plan_datos').upsert({clave:path,valor:data,updated_at:new Date().toISOString()});if(!error)return true}catch(e){}await new Promise(r=>setTimeout(r,800))}return false}
let stT=null;function saveSettings(){['kg','hold','bil','voice','sound'].forEach(k=>store.set(k,S[k]));clearTimeout(stT);stT=setTimeout(()=>put(P.set,{kg:S.kg,hold:S.hold,bil:S.bil,voice:S.voice}),600)}
function saveDia(d){store.set('dias',D.dias);put(P.dias+'/'+d,{d,items:D.dias[d].items})}
function saveOver(){store.set('over',D.over);put(P.cfg,{over:D.over})}
function applyRows(rows){
  rows.forEach(({clave:k,valor:v})=>{v=v||{};
    if(k==='settings'){if(typeof v.kg==='number')S.kg=v.kg;if(typeof v.hold==='number')S.hold=v.hold;if(typeof v.bil==='boolean')S.bil=v.bil;if(typeof v.voice==='boolean')S.voice=v.voice}
    else if(k==='config'){if(v.over&&typeof v.over==='object')D.over=v.over}
    else if(k==='libres'){if(Array.isArray(v.libres))D.cal={libres:v.libres,at:v.at}}
    else if(k.startsWith('test/')){const d=k.slice(5);if(isDate(d))D.tests[d]=v}
    else if(k.startsWith('dia/')){const d=k.slice(4);if(isDate(d))D.dias[d]={items:v.items||{}}}});
  store.set('tests',D.tests);store.set('dias',D.dias);store.set('over',D.over);store.set('cal',D.cal);
}
async function loadAll(){
  syncTxt('Cargando tus datos…');
  try{const{data,error}=await SB.from('plan_datos').select('clave,valor').limit(5000);if(error)throw error;
    applyRows(data||[]);ON=true;syncTxt('Datos al día'+(D.cal?' · libres cargados':''),'cloud_done');render()}
  catch(e){syncTxt('Sin conexión: uso lo guardado en el móvil.','cloud_off');render()}
}
function loginScreen(msg){
  let o=$('#login');if(!o){o=document.createElement('div');o.id='login';document.body.appendChild(o)}
  o.style.cssText='position:fixed;inset:0;z-index:60;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:24px';
  o.innerHTML=`<form id="lgF" style="width:100%;max-width:360px;display:flex;flex-direction:column;gap:12px">
   <span class="ms" style="font-size:48px;color:var(--p);margin:0 auto">fitness_center</span>
   <h2 style="text-align:center;margin:0">Mi plan diario</h2>
   <p class="mute" style="text-align:center;margin:0">Entra con tu usuario de Supabase (el mismo de Gastos).</p>
   <input id="lgE" type="email" autocomplete="username" placeholder="Correo" value="rbcheca@gmail.com" style="font:inherit;padding:14px 16px;border-radius:12px;border:1px solid var(--ol);background:var(--bg);color:var(--ink)">
   <input id="lgP" type="password" autocomplete="current-password" placeholder="Contraseña" style="font:inherit;padding:14px 16px;border-radius:12px;border:1px solid var(--ol);background:var(--bg);color:var(--ink)">
   <p id="lgM" style="color:var(--bad);margin:0;min-height:1.2em;text-align:center">${esc(msg||'')}</p>
   <button class="filled" type="submit" style="width:100%">Entrar</button></form>`;
  $('#lgF').onsubmit=async ev=>{ev.preventDefault();$('#lgM').textContent='Entrando…';
    const{error}=await SB.auth.signInWithPassword({email:$('#lgE').value.trim(),password:$('#lgP').value});
    if(error){$('#lgM').textContent='Correo o contraseña incorrectos.';return}
    o.remove();loadAll()};
}
async function initDB(){
  if(!window.supabase){syncTxt('Sin conexión: uso lo guardado en el móvil.','cloud_off');return}
  SB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
  const{data}=await SB.auth.getSession();
  if(data&&data.session)loadAll();else loginScreen();
}
const RANGE0=add(TODAY,-28),RANGE1=add(TODAY,56);
const loadCal=()=>loadAll();

/* ---------- planificación ---------- */
const isLibre=d=>D.over[d]?D.over[d]==='libre':!!(D.cal&&D.cal.libres.includes(d));
function buildPlan(){
  const plan={},days=[];for(let d=RANGE0;d<=RANGE1;d=add(d,1))days.push(d);
  const blocks=[];let cur=null;
  days.forEach(d=>{if(isLibre(d)){if(cur&&diff(cur[cur.length-1],d)===1)cur.push(d);else{cur=[d];blocks.push(cur)}}});
  blocks.forEach((b,bi)=>{
    const pull=b[0];plan[pull]='pull';
    let push=b[1]||add(b[0],1);plan[push]='push';
    let pierna=b.length>=4?b[3]:null;if(pierna)plan[pierna]='pierna';
    const nextPull=blocks[bi+1]?blocks[bi+1][0]:add(b[b.length-1],8);
    const W=[];for(let d=add(b[b.length-1],1);d<nextPull;d=add(d,1))if(!isLibre(d)&&!plan[d])W.push(d);
    if(!pierna){pierna=W.find(d=>diff(push,d)>=2)||W.find(d=>diff(push,d)>=1);if(pierna)plan[pierna]='pierna'}
    if(W.length>=3){let best=null,bs=-1;
      W.forEach(d=>{if(d===pierna||Math.abs(diff(d,pierna||'1900-01-01'))<1)return;const s=Math.min(diff(pull,d),diff(d,nextPull));if(diff(d,nextPull)<2)return;if(pierna&&Math.abs(diff(d,pierna))<2)return;if(s>bs){bs=s;best=d}});
      if(best)plan[best]='refuerzo'}
  });
  days.forEach(d=>{if(d<START&&isGym(plan[d]))delete plan[d]});
  let lastF=null;days.forEach(d=>{if(!plan[d]){plan[d]='casa';if(!lastF||diff(lastF,d)>=2){plan[d]='casa+f';lastF=d}}});
  return plan;
}
let PLAN={};
const LBL={pull:'Pull',push:'Push + core',pierna:'Pierna + core',refuerzo:'Refuerzo suave',casa:'Paseo',['casa+f']:'Paseo + fuerza del codo'};
const isGym=t=>['pull','push','pierna','refuerzo'].includes(t);

/* ---------- tareas del día ---------- */
function tasks(d){
  const t=PLAN[d]||'casa',gym=isGym(t);
  const m=[{k:'test',ic:'traffic',t:'Test del codo',s:'1 min · hueso, mesa y botella',act:'test'},
    gym?{k:'iso',ic:'front_hand',t:'Isométricos del codo',s:'Hoy en el calentamiento del gimnasio · 2 × 30 s',act:'isogym',auto:true}
       :{k:'iso',ic:'front_hand',t:'Isométricos del codo',s:`Flexión ${S.hold>=40?'5 × '+S.hold:'5 × 30'} s · pronación 3 × 30 s · ~${minOf(isoSegs(false))} min`,act:'iso'},
    {k:'hombro',ic:'accessibility_new',t:'Hombro con toalla',s:`4 ejercicios × 30 s, descanso 30 s · ~${minOf(shoulderSegs())} min`,act:'hombro'}];
  const a=gym?[{k:'gym',t:SESS[t].t}]:[{k:'paseo',ic:'directions_walk',t:'Paseo rápido',s:'40 min a buen ritmo · se apunta en Lyfta',act:'paseo',auto:true}].concat(t==='casa+f'?[{k:'fuerza',ic:'fitness_center',t:'Bloque de fuerza del codo',s:`Curl de muñeca, pronación, supinación y pelota · ~${minOf(forceSegs())} min`,act:'fuerza'}]:[]);
  const n=[{k:'drenaje',ic:'airline_seat_legroom_extra',t:'Drenaje de piernas',s:'Piernas en la pared, bombas de tobillo, respiración · ~10 min',act:'drenaje'}];
  return{t,gym,m,a,n};
}
const doneOf=d=>(D.dias[d]&&D.dias[d].items)||{};
function required(d){const T=tasks(d);return[...T.m.filter(x=>!x.auto),...T.a.filter(x=>x.k!=='gym'&&!x.auto),...T.n].map(x=>x.k)}
function progressOf(d){const r=required(d),dn=doneOf(d);const c=r.filter(k=>dn[k]).length;return{c,n:r.length}}
function setDone(d,k,v){D.dias[d]=D.dias[d]||{items:{}};const it={...D.dias[d].items};if(v)it[k]=true;else delete it[k];D.dias[d]={items:it};saveDia(d);render()}

/* ---------- HOY ---------- */
function itemHTML(x,dn){return `<button class="item${dn[x.k]?' done':''}" data-k="${x.k}" data-act="${x.act}"><span class="lead"><span class="ms${dn[x.k]?' fill':''}">${dn[x.k]?'check':x.ic}</span></span><span class="tx"><b>${x.t}</b><span>${x.s}</span></span>${x.auto?'':`<span class="tr" data-chk="${x.k}" role="checkbox" aria-checked="${!!dn[x.k]}" aria-label="Marcar hecho"><span class="ms${dn[x.k]?' fill':''}" data-chk="${x.k}" style="${dn[x.k]?'color:var(--ok)':''}">${dn[x.k]?'check_circle':'radio_button_unchecked'}</span></span>`}</button>`}
function renderHoy(){
  const T=tasks(TODAY),dn=doneOf(TODAY),lib=isLibre(TODAY),pr=progressOf(TODAY);
  $('#hero').className='hero'+(lib?'':' trabajo');
  $('#heroChips').innerHTML=`<span class="chip"><span class="ms">${lib?'beach_access':'restaurant'}</span>${lib?'Día libre':'Día de trabajo'}</span>`+(T.gym?`<span class="chip"><span class="ms">fitness_center</span>Gimnasio</span>`:`<span class="chip"><span class="ms">directions_walk</span>Sin gimnasio</span>`);
  $('#heroTitle').textContent=T.gym?'Hoy toca '+SESS[T.t].t:(T.t==='casa+f'?'Hoy: paseo y fuerza del codo':'Hoy: paseo y movilidad');
  $('#heroSub').textContent=TODAY<START?'Recuperación: el gimnasio empieza el 2 de enero.':T.gym?(lib?'Por la mañana lo corto; el gimnasio cuando quieras.':'Por la mañana lo corto; el gimnasio después del turno.'):'Por la mañana lo corto; lo demás después del turno.';
  $('#heroBar').style.width=(pr.n?100*pr.c/pr.n:0)+'%';$('#heroCount').textContent=`${pr.c} de ${pr.n} hechas`;
  $('#pmTitle').textContent=lib?'En tu día libre':'Después del trabajo';$('#pmIc').textContent=lib?'beach_access':'sunny';$('#tmA').textContent=lib?(T.gym?'Gimnasio cuando quieras':'Cuando quieras'):'≈ 17:00';$('#tmM').textContent=lib?'Sin prisa':'≈ 6:30';
  $('#morning').innerHTML=T.m.map(x=>itemHTML(x,dn)).join('');
  $('#night').innerHTML=T.n.map(x=>itemHTML(x,dn)).join('');
  if(T.gym){const s=SESS[T.t];
    $('#afternoon').innerHTML=`<div class="gym"><div class="hd"><div><h3>${s.t}</h3><div class="sub">${s.sub}</div></div><span class="lyfta"><span class="ms" style="font-size:18px">smartphone</span>En Lyfta</span></div>
      <div class="warm"><b>Calentamiento</b><ul>${s.warm.map(w=>'<li>'+w+'</li>').join('')}</ul></div>
      <ul class="exl">${s.ex.map((e,i)=>`<li><span class="n">${i+1}</span><span class="tx"><b>${EX[e[0]].es}</b><span>${EX[e[0]].en}</span></span><span class="dose">${e[1]}<small>${e[2]}</small></span><button class="ibtn" data-info="${e[0]}" aria-label="Cómo se hace"><span class="ms">info</span></button></li>`).join('')}</ul>
      <ul class="notes">${s.notes.map(n=>'<li>'+n+'</li>').join('')}</ul>
      <p class="mute" style="margin:10px 2px 0;font-size:14px">Los pesos y las series los apuntas en Lyfta. Aquí solo tienes la referencia.</p><div class="btnrow"><button class="tonal" id="isoGym" style="width:100%"><span class="ms">timer</span>Isométricos del calentamiento 2 × 30 s</button></div></div>`;
    $('#isoGym').onclick=()=>startPlayer(isoSegs(true),'Isométricos (calentamiento)',null);
  }else $('#afternoon').innerHTML=`<div class="list">${T.a.map(x=>itemHTML(x,dn)).join('')}</div>`;
  $$('#v-hoy .item').forEach(b=>b.onclick=e=>{
    const k=b.dataset.k;if(e.target.dataset.chk){setDone(TODAY,k,!doneOf(TODAY)[k]);return}
    const a=b.dataset.act;
    if(a==='test')openTest();else if(a==='drenaje')openDrenaje();else openTask(a);
  });
  $$('#v-hoy [data-info]').forEach(b=>b.onclick=()=>openInfo(b.dataset.info));
  const pend=l=>l.filter(x=>!x.auto&&x.k!=='gym'&&!dn[x.k]).length,h=new Date().getHours()+new Date().getMinutes()/60;
  const st=[{id:'tlM',p:pend(T.m),end:lib?12:13},{id:'tlA',p:T.gym?(h<20.5?1:0):pend(T.a),end:20.5},{id:'tlN',p:pend(T.n),end:99}];
  let cur=st.findIndex(x=>x.p>0&&h<x.end);if(cur<0)cur=st.findIndex(x=>x.p>0);if(cur<0)cur=2;
  st.forEach((x,i)=>{const el=$('#'+x.id);el.classList.toggle('cur',i===cur);el.classList.toggle('past',x.p===0&&!(T.gym&&x.id==='tlA'))});
}

/* ---------- segmentos de temporizador ---------- */
const sidesFor=bilOk=>(S.bil&&bilOk)?['Los dos brazos']:['Brazo derecho','Brazo izquierdo'];
function holdBlock(key,sets,hold,rest,sides){const out=[];
  for(let s=1;s<=sets;s++)sides.forEach((side,si)=>{const b={key,set:s,sets,side};
    out.push({...b,kind:'prep',label:'Prepárate',dur:s===1&&si===0?8:4});out.push({...b,kind:'work',label:'Aguanta',dur:hold});
    const last=s===sets&&si===sides.length-1;
    if(sides.length>1&&si===0)out.push({...b,kind:'rest',label:'Cambia de lado',dur:5});else if(!last)out.push({...b,kind:'rest',label:'Descansa',dur:sides.length>1?Math.max(10,rest-hold):rest});});
  return out}
function repBlock(key,sets,reps,phases,rest,sides){const out=[],work=reps*phases.reduce((a,p)=>a+p[1],0);
  for(let s=1;s<=sets;s++)sides.forEach((side,si)=>{const b={key,set:s,sets,side};
    out.push({...b,kind:'prep',label:'Prepárate',dur:s===1&&si===0?8:4});
    for(let r=1;r<=reps;r++)phases.forEach(([l,d],pi)=>out.push({...b,kind:'work',label:l,dur:d,rep:r,reps,first:pi===0}));
    const last=s===sets&&si===sides.length-1;
    if(sides.length>1&&si===0)out.push({...b,kind:'rest',label:'Cambia de lado',dur:5});else if(!last)out.push({...b,kind:'rest',label:'Descansa',dur:sides.length>1?Math.max(15,rest-work):rest});});
  return out}
const join=(...bl)=>{const o=[];bl.forEach((b,i)=>{o.push(...b);if(i<bl.length-1){const l=b[b.length-1];o.push({...l,kind:'rest',label:'Siguiente ejercicio',dur:20,rep:null})}});return o};
const isoSegs=short=>join(holdBlock('iflex',short?2:5,short?30:S.hold,60,sidesFor(true)),holdBlock('ipron',short?2:3,30,45,sidesFor(true)));
const shoulderSegs=()=>{const L=[['ttrac'],['tbaja'],['tdiag',1],['tfrente']],o=[];
  L.forEach(([key,diag],n)=>{const b={key,set:1,sets:1,side:'Con toalla'};
    o.push({...b,kind:'prep',label:'Prepárate',dur:n===0?8:4});
    if(diag){o.push({...b,side:'Mano derecha arriba',kind:'work',label:'Muévete despacio',dur:15});o.push({...b,side:'Mano izquierda arriba',kind:'work',label:'Cambia de mano',dur:15})}
    else o.push({...b,kind:'work',label:'Aguanta',dur:30});
    if(n<L.length-1)o.push({...b,kind:'rest',label:'Descansa',dur:30})});
  return o};
const lumbarSegs=()=>{const o=[],B=(key,side)=>({key,set:1,sets:1,side});
  o.push({...B('gatovaca',''),kind:'prep',label:'Prepárate',dur:6},{...B('gatovaca',''),kind:'work',label:'Despacio',dur:45});
  o.push({...B('rodpecho',''),kind:'rest',label:'Túmbate boca arriba',dur:8},{...B('rodpecho',''),kind:'work',label:'Aguanta',dur:30});
  o.push({...B('rotlumb','Hacia la izquierda'),kind:'rest',label:'Suelta las rodillas',dur:5});
  [['Hacia la izquierda'],['Hacia la derecha']].forEach(([sd],si)=>{if(si)o.push({...B('rotlumb',sd),kind:'rest',label:'Cambia de lado',dur:4});
    for(let r=1;r<=6;r++)[['Deja caer',3],['Vuelve',2]].forEach(([l,d],pi)=>o.push({...B('rotlumb',sd),kind:'work',label:l,dur:d,rep:r,reps:6,first:pi===0}))});
  return o};
const forceSegs=()=>join(repBlock('curl',3,15,S.bil?[['Sube',2],['Baja despacio',4]]:[['Sube con ayuda',2],['Baja despacio',4]],60,sidesFor(true)),repBlock('pron',3,12,[['Baja hacia fuera',3],['Vuelve arriba',2]],60,sidesFor(true)),repBlock('sup',3,12,[['Baja hacia dentro',3],['Vuelve arriba',2]],60,sidesFor(true)),repBlock('pelota',3,10,[['Aprieta',5],['Suelta',2]],45,sidesFor(true)));
const minOf=segs=>Math.max(1,Math.round(segs.reduce((a,s)=>a+s.dur,0)/60));

/* ---------- sonido ---------- */
let ac=null;
function beep(f=880,ms=120,v=.25){if(!S.sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(ac.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+ms/1000);o.stop(ac.currentTime+ms/1000+.02)}catch(e){}}
function say(t){if(!S.voice)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='es-ES';u.rate=1.05;speechSynthesis.speak(u)}catch(e){}}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}

/* ---------- reproductor ---------- */
let segs=[],i=0,left=0,lastT=0,paused=false,timer=null,wake=null,lastSec=-1,doneKey=null,title='';
function startPlayer(list,t,key){segs=list;i=0;paused=false;doneKey=key;title=t;$('#pauseIc').textContent='pause';$('#play').classList.remove('hide');document.body.style.overflow='hidden';
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>wake=w).catch(()=>{})}catch(e){}
  beep(660,80);enter();lastT=performance.now();clearInterval(timer);timer=setInterval(tick,100)}
function enter(){const s=segs[i];left=s.dur;lastSec=-1;const ex=s.key?EX[s.key]:null;
  $('#play').dataset.k=s.kind;$('#pName').textContent=ex?ex.es:(s.name||title);
  $('#pSub').textContent=s.key==='curl'?kgTxt(S.kg):(ex?ex.en:'');
  $('#pInfo').classList.toggle('hide',!ex);$('#pImg').innerHTML=s.key&&IMG[s.key]?picOf(s.key):'';$('#pImg').classList.toggle('hide',!(s.key&&IMG[s.key]));$('#play').classList.toggle('wimg',!!(s.key&&IMG[s.key]));
  $('#pSide').textContent=s.side||'';$('#pSide').classList.toggle('hide',!s.side);$('#pSet').textContent=s.sets>1?'Serie '+s.set+' de '+s.sets:'';$('#pSet').classList.toggle('hide',!(s.sets>1));
  $('#pPh').textContent=s.label;$('#pRep').textContent=s.rep?('Repetición '+s.rep+' de '+s.reps):(s.kind==='work'&&s.dur<=60?'Respira normal':'');
  $('#pAll').style.width=(i/segs.length*100)+'%';
  const nxE=segs.slice(i+1).find(x=>x.key&&x.key!==s.key),nxS=segs[i+1];
  const stepTxt=nxS?(nxS.kind==='rest'?(nxS.label==='Siguiente ejercicio'?'Descanso':nxS.label)+' '+nxS.dur+' s':nxS.key===s.key?(nxS.side&&nxS.side!==s.side?nxS.side:(nxS.set!==s.set?'Serie '+nxS.set:nxS.label)):'Siguiente ejercicio'):'Fin';
  $('#pNext').innerHTML=`<div class="nx1">Ahora sigue: ${esc(stepTxt)}</div><div class="nx2">${nxE?`<span class="ms">skip_next</span>Siguiente ejercicio: <b>${esc(EX[nxE.key].es)}</b>`:'<span class="ms">flag</span>Es el último ejercicio'}</div>`;
  if(s.kind==='work'){if(!s.rep){beep(990,200);buzz(150);say(s.dur>600?'Adelante':'Aguanta')}else{beep(s.first?880:600,90);say(s.label.split(' ')[0])}}
  else if(s.kind==='rest'){beep(520,250);buzz([80,60,80]);say(s.label)}
  else say(s.set===1&&ex?ex.es+(s.side?'. '+s.side:''):(s.side||'Prepárate'));
  draw()}
function draw(){const s=segs[i],l=Math.max(0,left);const sec=Math.ceil(l);$('#pSec').textContent=s.dur>=120?Math.floor(sec/60)+':'+pad(sec%60):sec;$('#arc').style.strokeDashoffset=(282.74*(1-l/s.dur)).toFixed(2)}
function tick(){const t=performance.now(),dt=(t-lastT)/1000;lastT=t;if(paused)return;left-=dt;const s=segs[i],sec=Math.ceil(left);
  if(sec!==lastSec){lastSec=sec;if(s.dur>=5&&sec<=3&&sec>0)beep(sec===1?1040:760,70,.18);if(s.dur>=1200&&sec===Math.round(s.dur/2)){say('Mitad del paseo');beep(880,200)}}
  if(left<=0){next();return}draw()}
function next(){if(i<segs.length-1){i++;enter()}else finish()}
function back(){let j=i;if(segs[j].kind==='prep'&&j>0)j--;while(j>0&&segs[j].kind!=='prep')j--;i=j;enter()}
function stop(){clearInterval(timer);timer=null;try{speechSynthesis.cancel()}catch(e){};try{wake&&wake.release()}catch(e){};wake=null;$('#play').classList.add('hide');document.body.style.overflow=''}
function finish(){stop();beep(660,120);setTimeout(()=>beep(990,220),160);say('Terminado');if(doneKey)setDone(TODAY,doneKey,true);
  sheet(`<div style="text-align:center"><span class="ms fill" style="font-size:64px;color:var(--ok)">check_circle</span><h2 style="margin-top:8px">${esc(title)}: hecho</h2><p class="mute">Apuntado en tu día.</p></div><button class="filled" style="width:100%" id="okB">Volver</button>`);$('#okB').onclick=closeSheet}
$('#quit').onclick=stop;$('#skip').onclick=()=>next();$('#back').onclick=back;
$('#pause').onclick=()=>{paused=!paused;$('#pauseIc').textContent=paused?'play_arrow':'pause';$('#pause').setAttribute('aria-label',paused?'Seguir':'Pausa');if(!paused)lastT=performance.now();else try{speechSynthesis.cancel()}catch(e){}};
$('#pInfo').onclick=()=>{const s=segs[i];if(s.key){if(!paused)$('#pause').click();openInfo(s.key)}};

/* ---------- hojas ---------- */
function sheet(html){$('#sheet').innerHTML='<div class="handle"></div>'+html;$('#scrim').classList.remove('hide');$('#sheet').scrollTop=0}
function closeSheet(){$('#scrim').classList.add('hide')}
$('#scrim').onclick=e=>{if(e.target.id==='scrim')closeSheet()};
function openInfo(k){const x=EX[k];if(!x)return;
  sheet(`<h2>${x.es}</h2><div class="en">${x.en}</div>${IMG[k]?picOf(k):x.art?`<div class="pic">${art(x.art)}</div>`:''}<div class="lbl">Cómo se hace</div><ol>${x.how.map(h=>'<li>'+h+'</li>').join('')}</ol>${x.feel?`<div class="feel"><b>Qué deberías notar.</b> ${x.feel}</div>`:''}${x.errs.length?`<div class="lbl">Errores típicos</div><ul>${x.errs.map(h=>'<li>'+h+'</li>').join('')}</ul>`:''}<div class="lbl">Siempre</div><ul><li>Respiración fluida, nunca aguantar el aire.</li><li>Codo u hombro en rojo: ese ejercicio fuera hoy.</li></ul><button class="tonal" style="width:100%;margin-top:8px" id="cB">Cerrar</button>`);$('#cB').onclick=closeSheet}
const TASKS={
 iso:{t:'Isométricos del codo',s:'Haces fuerza sin moverte. Calman y preparan el tendón.',key:'iso',segs:()=>isoSegs(false),ex:()=>[['iflex',`5 × ${S.hold} s`,(S.bil?'los dos brazos':'por brazo')+' · descanso 1 min'],['ipron','3 × 30 s',(S.bil?'los dos brazos':'por brazo')+' · descanso 45 s']]},
 isogym:{t:'Isométricos del codo (calentamiento)',s:'Hoy van en el calentamiento del gimnasio, versión corta.',key:'iso',segs:()=>isoSegs(true),ex:()=>[['iflex','2 × 30 s',S.bil?'los dos brazos':'por brazo'],['ipron','2 × 30 s',S.bil?'los dos brazos':'por brazo']]},
 hombro:{t:'Hombro con toalla',s:'Los ejercicios del fisio. Fuerza media, siempre en verde y respirando normal.',key:'hombro',segs:()=>shoulderSegs(),ex:()=>[['ttrac','30 s','descanso 30 s'],['tbaja','30 s','descanso 30 s'],['tdiag','30 s','15 s cada mano arriba'],['tfrente','30 s','']]},
 fuerza:{t:'Bloque de fuerza del codo',s:'Aquí sí hay movimiento: es lo que fortalece el tendón.',key:'fuerza',segs:()=>forceSegs(),ex:()=>[['curl','3 × 15',kgTxt(S.kg)+(S.bil?' · los dos brazos':' · por brazo')],['pron','3 × 12',S.bil?'los dos brazos':'por brazo'],['sup','3 × 12',S.bil?'los dos brazos':'por brazo'],['pelota','3 × 10','apretar 5 s']]},
 paseo:{t:'Paseo rápido',noDone:true,s:'40 minutos a buen ritmo: que puedas hablar, pero no cantar. Se apunta en Lyfta.',key:'paseo',segs:()=>[{key:null,name:'Paseo rápido',kind:'work',label:'A buen ritmo',dur:2400,set:1,sets:1,side:'40 min'}],ex:()=>[]},
 lumbar:{t:'Movilidad lumbar',s:'Lo justo para la rigidez de la mañana. Suave, sin dolor y respirando normal.',key:'lumbar',segs:()=>lumbarSegs(),ex:()=>[['gatovaca','45 s','siguiendo la respiración'],['rodpecho','30 s',''],['rotlumb','6 por lado','despacio']]},
};
function exCard(k,dose,note){const x=EX[k];return `<div class="xcard"><div class="xh"><div><b>${x.es}</b><span>${x.en}</span></div><div class="xd">${dose}<small>${note||''}</small></div></div>${picOf(k)}<details><summary><span class="ms">expand_more</span>Cómo se hace</summary>${!IMG[k]&&x.art?`<div class="pic">${art(x.art)}</div>`:''}<ol>${x.how.map(h=>'<li>'+h+'</li>').join('')}</ol>${x.feel?`<div class="feel"><b>Qué deberías notar.</b> ${x.feel}</div>`:''}${x.errs.length?`<div class="lbl">Errores típicos</div><ul>${x.errs.map(h=>'<li>'+h+'</li>').join('')}</ul>`:''}</details></div>`}
function openTask(a){const T=TASKS[a];if(!T)return;const dn=!!doneOf(TODAY)[T.key];const segs=T.segs?T.segs():null;
  sheet(`<h2>${T.t}</h2><p class="mute" style="margin:6px 0 4px">${T.s}${segs?` · unos ${minOf(segs)} min`:''}</p>${T.ex().map(e=>exCard(e[0],e[1],e[2])).join('')}
   <div class="btnrow">${segs?`<button class="filled" id="tkGo"><span class="ms">play_arrow</span>Empezar con temporizador</button>`:''}${T.noDone?'':`<button class="${dn?'tonal':'outl'}" id="tkDone"><span class="ms">${dn?'undo':'check'}</span>${dn?'Desmarcar':'Marcar hecho'}</button>`}</div>`);
  if(segs)$('#tkGo').onclick=()=>{closeSheet();startPlayer(T.segs(),T.t,T.key)};
  if(!T.noDone)$('#tkDone').onclick=()=>{setDone(TODAY,T.key,!dn);closeSheet()}}
function openDrenaje(){const dn=doneOf(TODAY).drenaje;
  sheet(`<h2>Drenaje de piernas</h2><div class="en">Para el linfedema · ~10 min</div><ol><li><b>Piernas en la pared:</b> túmbate con las piernas apoyadas en la pared, 5-10 minutos.</li><li><b>Bombas de tobillo:</b> en esa postura, sube y baja las puntas de los pies 20 veces, despacio.</li><li><b>Respiración diafragmática:</b> 10 respiraciones lentas, llenando la tripa al coger aire.</li><li>Mira la pierna derecha: si está más hinchada de lo normal, mañana más descanso.</li></ol><div class="btnrow"><button class="tonal" id="drT"><span class="ms">timer</span>Temporizador 10 min</button><button class="${dn?'outl':'filled'}" id="drD"><span class="ms">${dn?'undo':'check'}</span>${dn?'Desmarcar':'Hecho'}</button></div>`);
  $('#drT').onclick=()=>{closeSheet();startPlayer([{key:null,name:'Drenaje de piernas',kind:'work',label:'Piernas en la pared',dur:600,set:1,sets:1,side:'10 min'}],'Drenaje de piernas','drenaje')};
  $('#drD').onclick=()=>{setDone(TODAY,'drenaje',!dn);closeSheet()}}

/* ---------- test ---------- */
const TESTS=[{k:'hueso',t:'Hueso',pic:'hueso',d:'Con el pulgar, aprieta el bulto de la parte interna del codo y luego un dedo más abajo. Es la prueba menos fiable.'},{k:'mesa',t:'Mesa',pic:'iflex',d:'Codo a 90°, antebrazo en el muslo, palma arriba bajo el borde de la mesa. Empuja hacia arriba 3 s con fuerza media, sin mover la muñeca.'},{k:'botella',t:'Botella',pic:'botella',d:'Botella de 1,5-2 L cogida por encima (nudillos al techo). Codo pegado: súbela doblando el codo a 90°, muñeca recta, aguanta 3 s. Tres veces.'}];
const LIGHTS=[{c:'verde',l:'Verde',s:'casi no lo noto',n:[0,1,2],def:1,col:'#1e8e3e'},{c:'amarillo',l:'Amarillo',s:'se nota, sigo igual',n:[3,4],def:3,col:'#b06000'},{c:'rojo',l:'Rojo',s:'me frena',n:[5,6,7],def:5,col:'#ba1a1a'}];
const lightOf=n=>n==null?null:n<=2?LIGHTS[0]:n<=4?LIGHTS[1]:LIGHTS[2];
const normT=v=>{const o={};TESTS.forEach(x=>{const r=(v&&v[x.k])||{};o[x.k]={};['D','I'].forEach(s=>{if(typeof r[s]==='number')o[x.k][s]=r[s]})});return o};
let T={},tStep=0;
function openTest(){T=normT(D.tests[TODAY]);tStep=0;renderTest()}
function renderTest(){
  const steps=`<div class="tsteps">${[0,1,2,3].map(k=>`<i class="${k<=tStep?'on':''}"></i>`).join('')}</div>`;
  if(tStep<3){const x=TESTS[tStep];
    sheet(steps+`<div class="mute" style="font-weight:500">Prueba ${tStep+1} de 3 · una sola vez por brazo · fuerza media</div><h2>${x.t}</h2><div class="pic">${art(x.pic)}</div><p style="margin:0">${x.d}</p>`+
      ['D','I'].map(sd=>{const v=T[x.k][sd],L=lightOf(v);return `<div class="arm"><h3>${sd==='D'?'Brazo derecho':'Brazo izquierdo'}</h3><div class="lights">${LIGHTS.map(o=>`<button data-sd="${sd}" data-c="${o.c}" aria-pressed="${L===o}" style="${L===o?'background:'+o.col:'border-color:'+o.col}"><b>${o.l}</b>${o.s}</button>`).join('')}</div>${L?`<div class="nums">${L.n.map(n=>`<button data-sd="${sd}" data-n="${n}" aria-pressed="${v===n}">${n===7?'7+':n}</button>`).join('')}<span class="mute" style="font-size:13px">afina el número</span></div>`:''}</div>`}).join('')+
      `<div class="btnrow"><button class="outl" id="tP">${tStep?'Anterior':'Cancelar'}</button><button class="filled" id="tN">Siguiente</button></div>`);
    $$('#sheet .lights button').forEach(b=>b.onclick=()=>{const o=LIGHTS.find(z=>z.c===b.dataset.c),cur=T[x.k][b.dataset.sd];T[x.k][b.dataset.sd]=o.n.includes(cur)?cur:o.def;renderTest()});
    $$('#sheet .nums button').forEach(b=>b.onclick=()=>{T[x.k][b.dataset.sd]=+b.dataset.n;renderTest()});
    $('#tP').onclick=()=>{if(tStep){tStep--;renderTest()}else closeSheet()};$('#tN').onclick=()=>{tStep++;renderTest()};
  }else{const cell=r=>['D','I'].map(sd=>{const v=r[sd];return v==null?'<span class="mute">—</span>':`<span class="pt" style="background:${lightOf(v).col}">${sd} ${v===7?'7+':v}</span>`}).join(' ');
    sheet(steps+`<h2>Resumen de hoy</h2>${TESTS.map(x=>`<div class="sumr"><span>${x.t}</span><span>${cell(T[x.k])}</span></div>`).join('')}<p class="mute" id="tM" style="font-size:14px"></p><div class="btnrow"><button class="outl" id="tP">Cambiar</button><button class="filled" id="tS">Guardar</button></div>`);
    $('#tP').onclick=()=>{tStep=2;renderTest()};
    $('#tS').onclick=async()=>{D.tests[TODAY]={...T,d:TODAY};store.set('tests',D.tests);$('#tM').textContent='Guardando…';const ok=await put(P.tests+'/'+TODAY,D.tests[TODAY]);setDone(TODAY,'test',true);closeSheet();if(!ok)syncTxt('Test guardado solo en este móvil.','cloud_off')};
  }
}

/* ---------- SEMANA ---------- */
function renderSem(){
  const mon=add(TODAY,-((NOW.getDay()+6)%7));let h='';
  for(let k=0;k<14;k++){const d=add(mon,k),t=PLAN[d]||'casa',lib=isLibre(d),pr=progressOf(d),dt=parse(d);
    h+=`<button class="day${d===TODAY?' today':''}" data-d="${d}" style="width:100%;text-align:left"><span class="dt"><span>${dt.toLocaleDateString('es-ES',{weekday:'short'})}</span><b>${dt.getDate()}</b></span><span class="tx"><b>${isGym(t)?SESS[t].t:LBL[t]}</b><span>${isGym(t)?(lib?'Gimnasio en tu día libre':'Gimnasio después del turno'):'Sin gimnasio'}${D.over[d]?' · cambiado a mano':''}</span></span>${d<=TODAY&&pr.c?`<span class="ms ${pr.c===pr.n?'fill ok':''}" style="${pr.c===pr.n?'':'color:var(--onv)'}">${pr.c===pr.n?'check_circle':'timelapse'}</span>`:''}<span class="tag ${lib?'libre':'trab'}">${lib?'Libre':'Trabajo'}</span></button>`}
  $('#days').innerHTML=h;
  $$('#days .day').forEach(b=>b.onclick=()=>{const d=b.dataset.d,lib=isLibre(d);
    sheet(`<h2>${cap(parse(d).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}))}</h2><p class="mute">Ahora: ${lib?'día libre':'día de trabajo'}${D.over[d]?' (cambiado a mano)':D.cal?' (del cuadrante)':''}.</p><div class="btnrow" style="flex-direction:column"><button class="${lib?'outl':'filled'}" id="oL">Marcar como libre</button><button class="${lib?'filled':'outl'}" id="oT">Marcar como trabajo</button>${D.over[d]?'<button class="tonal" id="oX">Quitar el cambio</button>':''}</div>`);
    $('#oL').onclick=()=>{D.over[d]='libre';saveOver();closeSheet();render()};$('#oT').onclick=()=>{D.over[d]='trabajo';saveOver();closeSheet();render()};
    if($('#oX'))$('#oX').onclick=()=>{delete D.over[d];saveOver();closeSheet();render()};});
}

/* ---------- PROGRESO ---------- */
let mView=new Date(NOW.getFullYear(),NOW.getMonth(),1);
function renderProg(){
  const mon=add(TODAY,-((NOW.getDay()+6)%7));let full=0,gym=0;
  for(let k=0;k<7;k++){const d=add(mon,k);const p=progressOf(d);if(p.n&&p.c===p.n)full++;if(doneOf(d).gym)gym++}
  $('#kDays').textContent=full;$('#kGym').textContent=gym;
  $('#mTitle').textContent=cap(mView.toLocaleDateString('es-ES',{month:'long',year:'numeric'}));
  const first=(mView.getDay()+6)%7,nd=new Date(mView.getFullYear(),mView.getMonth()+1,0).getDate();
  let c=['L','M','X','J','V','S','D'].map(x=>`<div class="h">${x}</div>`).join('')+'<div></div>'.repeat(first);
  for(let d=1;d<=nd;d++){const key=ymd(new Date(mView.getFullYear(),mView.getMonth(),d));const p=progressOf(key);const any=Object.keys(doneOf(key)).length;
    c+=`<div class="x${p.n&&p.c===p.n?' on':any?' half':''}${key===TODAY?' today':''}">${d}</div>`}
  $('#cal').innerHTML=c;
  const keys=Object.keys(D.tests).filter(isDate).sort();
  const f=r=>r&&(r.D!=null||r.I!=null)?`D ${r.D??'-'} · I ${r.I??'-'}`:'—';
  $('#tests').innerHTML=keys.slice().reverse().slice(0,14).map(d=>{const v=D.tests[d]||{};return `<li><b>${esc(d.slice(8)+'/'+d.slice(5,7))}</b> · hueso ${esc(f(v.hueso))} · mesa ${esc(f(v.mesa))} · botella ${esc(f(v.botella))}</li>`}).join('')||'<li class="mute">Aún no hay tests.</li>';
  drawChart(keys.slice(-21));
}
function drawChart(keys){const sv=$('#chart');if($('#v-prog').classList.contains('hide'))return;
  const W=sv.clientWidth||320,H=sv.clientHeight||200,pl=24,pr=8,pt=8,pb=22,yv=v=>pt+(H-pt-pb)*(1-v/7),xs=k=>pl+(keys.length<2?(W-pl-pr)/2:k*(W-pl-pr)/(keys.length-1));
  const val=(d,sd)=>{const v=D.tests[d]||{},a=[v.mesa&&v.mesa[sd],v.botella&&v.botella[sd]].filter(n=>typeof n==='number');return a.length?Math.max(...a):null};
  let g=`<rect x="${pl}" y="${yv(2)}" width="${W-pl-pr}" height="${yv(0)-yv(2)}" fill="var(--ok)" opacity=".14"/>`;
  [0,2,4,7].forEach(v=>g+=`<line x1="${pl}" x2="${W-pr}" y1="${yv(v)}" y2="${yv(v)}" stroke="var(--olv)"/><text x="${pl-6}" y="${yv(v)+4}" font-size="11" text-anchor="end" fill="var(--onv)">${v}</text>`);
  if(!keys.length){sv.innerHTML=g+`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="14" fill="var(--onv)">Haz el test unos días para ver la línea</text>`;return}
  [['D','var(--p)'],['I','var(--t)']].forEach(([sd,col])=>{const pts=keys.map((d,k)=>[xs(k),val(d,sd)]).filter(p=>p[1]!=null);
    if(pts.length>1)g+=`<polyline fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" points="${pts.map(p=>p[0].toFixed(1)+','+yv(p[1]).toFixed(1)).join(' ')}"/>`;pts.forEach(p=>g+=`<circle cx="${p[0].toFixed(1)}" cy="${yv(p[1]).toFixed(1)}" r="4" fill="${col}"/>`)});
  const st=Math.ceil(keys.length/(W<420?4:7));keys.forEach((d,k)=>{if(k%st===0||k===keys.length-1)g+=`<text x="${xs(k)}" y="${H-6}" font-size="11" text-anchor="middle" fill="var(--onv)">${esc(d.slice(8)+'/'+d.slice(5,7))}</text>`});
  sv.innerHTML=g}
const ro=new ResizeObserver(()=>drawChart(Object.keys(D.tests).filter(isDate).sort().slice(-21)));ro.observe($('#chart'));
$('#mPrev').onclick=()=>{mView=new Date(mView.getFullYear(),mView.getMonth()-1,1);renderProg()};
$('#mNext').onclick=()=>{mView=new Date(mView.getFullYear(),mView.getMonth()+1,1);renderProg()};

/* ---------- AJUSTES ---------- */
function openSet(){const seg=(id,a,b,v)=>`<span class="seg" id="${id}"><button data-v="1" aria-pressed="${v}">${a}</button><button data-v="0" aria-pressed="${!v}">${b}</button></span>`;
  sheet(`<h2 style="margin-bottom:6px">Ajustes</h2>
   <div class="row"><span>Peso del curl de muñeca</span><span class="step"><button id="kM" aria-label="Menos"><span class="ms">remove</span></button><b>${kgTxt(S.kg)}</b><button id="kP" aria-label="Más"><span class="ms">add</span></button></span></div>
   <div class="row"><span>Aguante del isométrico de flexión</span><span class="step"><button id="hM" aria-label="Menos"><span class="ms">remove</span></button><b>${S.hold} s</b><button id="hP" aria-label="Más"><span class="ms">add</span></button></span></div>
   <div class="row"><span>Ejercicios del codo</span>${seg('sB','Dos brazos','Uno a uno',S.bil)}</div>
   <div class="row"><span>Voz que dice cada fase</span>${seg('sV','Sí','No',S.voice)}</div>
   <div class="row"><span>Pitidos</span>${seg('sS','Sí','No',S.sound)}</div>
   <div class="row"><span>Datos</span><button class="tonal" id="rc"><span class="ms" style="vertical-align:middle">refresh</span> Recargar</button></div>
   <div class="row"><span>Versión ${APP_VERSION}</span><button class="tonal" id="clB"><span class="ms" style="vertical-align:middle">history</span> Changelog</button></div>
   <button class="filled" style="width:100%;margin-top:12px" id="cS">Listo</button>`);
  const re=()=>{saveSettings();openSet();render()};
  $('#kM').onclick=()=>{S.kg=Math.max(.5,+(S.kg-.5).toFixed(1));re()};$('#kP').onclick=()=>{S.kg=Math.min(10,+(S.kg+.5).toFixed(1));re()};
  $('#hM').onclick=()=>{S.hold=Math.max(20,S.hold-5);re()};$('#hP').onclick=()=>{S.hold=Math.min(45,S.hold+5);re()};
  $$('#sB button').forEach(b=>b.onclick=()=>{S.bil=b.dataset.v==='1';re()});$$('#sV button').forEach(b=>b.onclick=()=>{S.voice=b.dataset.v==='1';re();say('Voz activada')});
  $$('#sS button').forEach(b=>b.onclick=()=>{S.sound=b.dataset.v==='1';re();beep()});
  $('#rc').onclick=()=>{closeSheet();loadCal()};$('#clB').onclick=openChangelog;$('#cS').onclick=closeSheet}
$('#setBtn').onclick=openSet;

/* ---------- navegación ---------- */
let view='hoy';
function go(v){view=v;$$('nav.nb button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));['hoy','sem','prog'].forEach(x=>$('#v-'+x).classList.toggle('hide',x!==v));$('#title').textContent={hoy:'Hoy',sem:'Semana',prog:'Progreso'}[v];render();scrollTo(0,0)}
$$('nav.nb button').forEach(b=>b.onclick=()=>go(b.dataset.v));
function render(){PLAN=buildPlan();if(view==='hoy')renderHoy();if(view==='sem')renderSem();if(view==='prog')renderProg()}

$('#appVersion').textContent=APP_VERSION;$('#appVersion').onclick=openChangelog;
render();initDB();checkForUpdate();
}
