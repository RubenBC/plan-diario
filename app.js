/* Mi plan diario · v15 */
(()=>{
const APP_VERSION='v15';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('plan.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('plan.'+k,JSON.stringify(v))}catch(e){}}};
const pad=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const add=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
const diff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const isDate=s=>/^\d{4}-\d\d-\d\d$/.test(s);
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
const num=n=>String(n).replace('.',',');
const NOW=new Date(),TODAY=ymd(NOW),GYMEX=window.EX,SESS=window.SESSIONS;

/* ---------- iconos (dibujados aquí: no dependen de internet) ---------- */
const IC={
 gear:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
 hoy:'<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4M16 3v4M8 14l3 3 5-6"/>',
 ej:'<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',
 sem:'<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>',
 prog:'<path d="M4 20h16M6 16l4-5 4 3 5-8"/>',
 play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>',pause:'<path d="M9 6v12M15 6v12" stroke-width="4"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="3"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/>',
 down:'<path d="M6 9l6 6 6-6"/>',up:'<path d="M6 15l6-6 6 6"/>',left:'<path d="M15 6l-6 6 6 6"/>',right:'<path d="M9 6l6 6-6 6"/>',
 prev:'<path d="M18 6l-9 6 9 6zM6 6v12"/>',next:'<path d="M6 6l9 6-9 6zM18 6v12"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',edit:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
 foto:'<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.500-2h5L16 6"/>',
 test:'<path d="M12 21s-8-5-8-11a4.500 4.500 0 018-2.800A4.500 4.500 0 0120 10c0 6-8 11-8 11z"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* ---------- estado ---------- */
const START='2026-12-28',ANCLA='2026-11-18'; // ANCLA fija: el "un día sí y otro no" no baila al pasar los días
const S=Object.assign({voice:true,sound:true},store.get('ajustes',{}));
const D={ej:store.get('ej',[]),tests:store.get('tests',{}),dias:store.get('dias',{}),over:store.get('over',{}),cal:store.get('cal',null)};
const VIEJO={iso:['iflex','ipron'],hombro:['ttrac','tbaja','tdiag','tfrente'],fuerza:['curl','pron','sup','pelota']};
function normDia(v){const o={};Object.entries((v&&v.items)||{}).forEach(([k,x])=>{if(x)(VIEJO[k]||[k]).forEach(z=>o[z]=true)});return{items:o,...(Array.isArray(v&&v.req)?{req:v.req}:{})}}
Object.keys(D.dias).forEach(k=>D.dias[k]=normDia(D.dias[k]));
const guardaLocal=()=>['ej','tests','dias','over','cal'].forEach(k=>store.set(k,D[k]));
function aviso(t){$('#sync').textContent=t||'';$('#sync').classList.toggle('hide',!t)}

/* ---------- fotos: caché en el dispositivo (IndexedDB) ---------- */
let idbP=null;const idb=()=>idbP||(idbP=new Promise((ok,no)=>{const r=indexedDB.open('plan',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
const idbOp=async(m,...a)=>{try{const db=await idb();return await new Promise((ok,no)=>{const r=db.transaction('img',m==='get'?'readonly':'readwrite').objectStore('img')[m](...a);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}catch(e){return undefined}};
const URLS={};
async function fotoURL(p){if(URLS[p])return URLS[p];let b=await idbOp('get',p);
  if(!b&&ON){try{const{data}=await SB.storage.from('ejercicios').download(p);if(data){b=data;idbOp('put',b,p)}}catch(e){}}
  return b?(URLS[p]=URL.createObjectURL(b)):null}
function foto(e,cls,vacio){const m=(e&&e.img)||'';
  if(m.startsWith('art:'))return`<div class="${cls} dib">${window.ART(m.slice(4),e.lados==='juntos')}</div>`;
  if(m.startsWith('st:'))return`<div class="${cls}"><img data-st="${esc(m.slice(3))}" alt=""></div>`;
  if(m)return`<div class="${cls}"><img src="${esc(m)}" alt=""></div>`;
  return vacio??`<div class="${cls}">${ic('ej')}</div>`}
function hidrata(root=document){root.querySelectorAll('img[data-st]').forEach(async im=>{const u=await fotoURL(im.dataset.st);if(u)im.src=u;else im.replaceWith(Object.assign(document.createElement('span'),{className:'sm mute',textContent:'Sin conexión'}));im.removeAttribute('data-st')})}
/* Reduce cualquier foto a 1000 px de lado mayor y la guarda en WebP */
async function reducir(file){
  let src;try{src=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){src=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('formato'));i.src=URL.createObjectURL(file)})}
  const k=Math.min(1,1000/Math.max(src.width,src.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(src.width*k));c.height=Math.max(1,Math.round(src.height*k));
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);
  const enc=(t,q)=>new Promise(r=>c.toBlob(r,t,q));let b=await enc('image/webp',.82);if(!b||b.type!=='image/webp')b=await enc('image/jpeg',.82);
  if(b.size>250e3)b=await enc(b.type,.65);return{blob:b,w:c.width,h:c.height}}
const peso=n=>n>=1e6?num((n/1e6).toFixed(1))+' MB':Math.max(1,Math.round(n/1e3))+' KB';

/* ---------- Supabase, con cola: sin conexión no se pierde nada ---------- */
const SB_URL='https://gucyvkcsbwxprbfdcfha.supabase.co',SB_KEY='sb_publishable_t32NKHn4L03LjMuyvGIXfQ_QJv5PGu5';
let SB=null,ON=false,subiendo=null;
const pend=store.get('pend',{}),pimg=store.get('pimg',{sube:[],borra:[]});
const hayPend=()=>Object.keys(pend).length+pimg.sube.length+pimg.borra.length;
function put(k,v){pend[k]=v;store.set('pend',pend);return flush()}
function flush(){return subiendo=(subiendo||Promise.resolve()).then(flush1).catch(()=>false)}
async function flush1(){if(!ON)return false;let ok=true;
  for(const p of [...pimg.sube]){const b=await idbOp('get',p);let e=null;if(b){try{e=(await SB.storage.from('ejercicios').upload(p,b,{contentType:b.type})).error}catch(x){e=x}}
    if(!e||/exist|duplicate/i.test(e.message||''))pimg.sube=pimg.sube.filter(z=>z!==p);else ok=false}
  if(pimg.borra.length){try{const{error}=await SB.storage.from('ejercicios').remove(pimg.borra);if(!error)pimg.borra=[];else ok=false}catch(x){ok=false}}
  store.set('pimg',pimg);
  for(const k of Object.keys(pend)){const v=pend[k],j=JSON.stringify(v);let e=null;
    try{e=(v===null?await SB.from('plan_datos').delete().eq('clave',k):await SB.from('plan_datos').upsert({clave:k,valor:v,updated_at:new Date().toISOString()})).error}catch(x){e=x}
    if(e)ok=false;else if(JSON.stringify(pend[k])===j)delete pend[k]}
  store.set('pend',pend);aviso(ok?'':'Guardado en este dispositivo. Se subirá cuando haya conexión.');return ok}
function applyRows(rows){const ej=[];
  rows.forEach(({clave:k,valor:v})=>{if(k in pend)return;v=v||{};
    if(k.startsWith('ej/'))ej.push({...v,id:k.slice(3)});
    else if(k==='settings'){SET0=v;['voice','sound'].forEach(z=>{if(typeof v[z]==='boolean')S[z]=v[z]});store.set('ajustes',S)}
    else if(k==='config')D.over=v.over||{};
    else if(k==='libres'){if(Array.isArray(v.libres))D.cal={libres:v.libres}}
    else if(k.startsWith('test/')&&isDate(k.slice(5)))D.tests[k.slice(5)]=v;
    else if(k.startsWith('dia/')&&isDate(k.slice(4)))D.dias[k.slice(4)]=normDia(v)});
  Object.keys(pend).filter(k=>k.startsWith('ej/')&&pend[k]).forEach(k=>ej.push(pend[k]));
  D.ej=ej;guardaLocal()}
let SET0={};
async function loadAll(){
  try{ON=true;await flush();const{data,error}=await SB.from('plan_datos').select('clave,valor').limit(5000);if(error)throw error;
    applyRows(data||[]);if(!hayPend())aviso('');render()}
  catch(e){ON=false;aviso('Sin conexión. Puedes usar la app: se guarda en este dispositivo.');render()}}
function loginScreen(){const o=$('#login');o.classList.remove('hide');
  o.innerHTML=`<form id="lgF"><h1>Mi plan diario</h1><p class="mute">Entra con tu usuario de siempre.</p>
   <label><b>Correo</b><input id="lgE" type="email" autocomplete="username" required></label>
   <label><b>Contraseña</b><input id="lgP" type="password" autocomplete="current-password" required></label>
   <p id="lgM" class="danger" role="alert"></p><button class="filled wide">Entrar</button></form>`;
  $('#lgF').onsubmit=async ev=>{ev.preventDefault();$('#lgM').textContent='Entrando…';
    const{error}=await SB.auth.signInWithPassword({email:$('#lgE').value.trim(),password:$('#lgP').value});
    if(error){$('#lgM').textContent=/fetch|network/i.test(error.message)?'No hay conexión.':'Correo o contraseña incorrectos.';return}
    o.classList.add('hide');o.innerHTML='';loadAll()}}
async function initDB(){if(!window.supabase){aviso('No se ha podido cargar la base de datos.');return}
  SB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
  let ses=null;try{ses=(await SB.auth.getSession()).data.session}catch(e){}
  if(ses)loadAll();else if(!navigator.onLine&&D.ej.length)aviso('Sin conexión. Puedes usar la app: se guarda en este dispositivo.');else loginScreen()}
addEventListener('online',()=>{if(SB)initDB()});

/* ---------- qué toca cada día ---------- */
const isGym=t=>['pull','push','pierna','refuerzo'].includes(t);
const isLibre=d=>D.over[d]?D.over[d]==='libre':!!(D.cal&&D.cal.libres.includes(d));
let PLAN={};
function buildPlan(){
  const plan={},days=[],fin=add(TODAY,56);for(let d=ANCLA;d<=fin;d=add(d,1))days.push(d);
  const blocks=[];let cur=null;
  days.forEach(d=>{if(isLibre(d)){if(cur&&diff(cur[cur.length-1],d)===1)cur.push(d);else{cur=[d];blocks.push(cur)}}});
  blocks.forEach((b,bi)=>{
    const pull=b[0];plan[pull]='pull';const push=b[1]||add(b[0],1);plan[push]='push';
    let pierna=b.length>=4?b[3]:null;if(pierna)plan[pierna]='pierna';
    const nextPull=blocks[bi+1]?blocks[bi+1][0]:add(b[b.length-1],8),W=[];
    for(let d=add(b[b.length-1],1);d<nextPull;d=add(d,1))if(!isLibre(d)&&!plan[d])W.push(d);
    if(!pierna){pierna=W.find(d=>diff(push,d)>=2)||W.find(d=>diff(push,d)>=1);if(pierna)plan[pierna]='pierna'}
    if(W.length>=3){let best=null,bs=-1;
      W.forEach(d=>{if(d===pierna||diff(d,nextPull)<2||(pierna&&Math.abs(diff(d,pierna))<2))return;const s=Math.min(diff(pull,d),diff(d,nextPull));if(s>bs){bs=s;best=d}});
      if(best)plan[best]='refuerzo'}});
  days.forEach(d=>{if(d<START&&isGym(plan[d]))delete plan[d]});
  let last=null;days.forEach(d=>{if(!plan[d]){plan[d]='casa';if(!last||diff(last,d)>=2){plan[d]='casa+';last=d}}});
  return plan}
const orden=(a,b)=>(a.orden||0)-(b.orden||0);
const activos=m=>D.ej.filter(e=>e.activo!==false&&(!m||e.momento===m)).sort(orden);
const toca=(e,d)=>{const t=PLAN[d]||'casa';return e.dias==='diario'||(e.dias==='singim'&&!isGym(t))||(e.dias==='alterno'&&t==='casa+')};
const delDia=(d,m)=>activos(m).filter(e=>toca(e,d));
const hechos=d=>(D.dias[d]&&D.dias[d].items)||{};
const requeridos=d=>['test',...delDia(d).map(e=>e.id)];
function progreso(d){const r=(d<TODAY&&D.dias[d]&&D.dias[d].req)||requeridos(d),h=hechos(d);return{c:r.filter(k=>h[k]).length,n:r.length}}
function saveDia(){D.dias[TODAY]={items:hechos(TODAY),req:requeridos(TODAY)};store.set('dias',D.dias);put('dia/'+TODAY,{d:TODAY,...D.dias[TODAY]})}
function marca(k,v){const it={...hechos(TODAY)};if(v)it[k]=true;else delete it[k];D.dias[TODAY]={items:it};saveDia();render()}
function saveEj(e){const i=D.ej.findIndex(x=>x.id===e.id);if(i<0)D.ej.push(e);else D.ej[i]=e;store.set('ej',D.ej);put('ej/'+e.id,e);if(D.dias[TODAY])saveDia()}

/* ---------- textos y duración de un ejercicio ---------- */
const dosis=e=>[e.modo==='reps'?`${e.series} × ${e.reps} repeticiones`:(e.series>1?`${e.series} × ${e.seg} s`:`${e.seg} segundos`),e.kg?num(e.kg)+' kg':'',e.lados==='cada'?'cada lado':''].filter(Boolean).join(' · ');
const DIAS={diario:['Cada día',''],alterno:['Un día sí y otro no','Se salta los días de gimnasio, para que el codo descanse'],singim:['Solo días sin gimnasio','']};
function segsDe(e){
  const out=[],cada=e.lados==='cada',lados=cada?['Lado derecho','Lado izquierdo']:[''],n=Math.max(1,e.series||1);
  const fases=(e.fases&&e.fases.length?e.fases:[['Sube',2],['Baja',3]]).filter(f=>f[1]>0),trabajo=e.modo==='reps'?e.reps*fases.reduce((a,f)=>a+f[1],0):e.seg;
  for(let s=1;s<=n;s++)lados.forEach((lado,li)=>{const b={e,set:s,sets:n,lado};
    if(s===1&&li===0)out.push({...b,kind:'prep',label:'Prepárate',dur:6});
    if(e.modo==='reps')for(let r=1;r<=e.reps;r++)fases.forEach((f,i)=>out.push({...b,kind:'work',label:f[0],dur:f[1],rep:r,first:!i}));
    else if(e.lados==='mitad'){const m=Math.ceil(e.seg/2);out.push({...b,kind:'work',label:'Muévete despacio',dur:m},{...b,kind:'work',label:'Cambia de lado',dur:Math.max(1,e.seg-m)})}
    else out.push({...b,kind:'work',label:'Aguanta',dur:e.seg});
    if(cada&&li===0)out.push({...b,lado:lados[1],kind:'rest',label:'Cambia de lado',dur:6});
    else if(s<n)out.push({...b,set:s+1,lado:lados[0],kind:'rest',label:'Descansa',dur:Math.max(5,cada?Math.max(10,e.descanso-trabajo):e.descanso)})});
  out[out.length-1].fin=e.id;return out}
function segsLista(l){const o=[];l.forEach((e,i)=>{let s=segsDe(e);if(i){const a=l[i-1];o.push({...s[0],kind:'rest',label:'Descansa',dur:a.series===1?Math.max(10,a.descanso):20,nuevo:true});s=s.slice(1)}else s[0].nuevo=true;o.push(...s)});return o}
const minutos=l=>Math.max(1,Math.round(segsLista(l).reduce((a,s)=>a+s.dur,0)/60));

/* ---------- HOY ---------- */
const fila=(e,h)=>`<div class="r${h[e.id]?' done':''}"><button class="open" data-ej="${esc(e.id)}">${foto(e,'th')}<span class="nm"><b>${esc(e.nombre)}</b><span>${esc(dosis(e))}</span></span></button>${chk(e.id,h[e.id],e.nombre)}</div>`;
const chk=(k,v,n)=>`<button class="ck" role="checkbox" aria-checked="${!!v}" data-ck="${esc(k)}" aria-label="Hecho: ${esc(n)}"><i>${ic('check')}</i></button>`;
function renderHoy(){
  const t=PLAN[TODAY]||'casa',gym=isGym(t),lib=isLibre(TODAY),h=hechos(TODAY),pr=progreso(TODAY),M=delDia(TODAY,'manana'),T=delDia(TODAY,'tarde');
  const pm=M.filter(e=>!h[e.id]),pt=T.filter(e=>!h[e.id]),hora=NOW.getHours();
  const act=(pm.length&&(hora<14||!pt.length))?'manana':pt.length?'tarde':null;
  const cabeza=(tit,l,m)=>`<div class="sech"><h2>${tit}</h2>${l.length&&m!==act?`<button class="tonal" data-go="${m}">${ic('play')}${minutos(l)} min</button>`:''}</div>`;
  const calent=activos().filter(e=>e.calent&&!toca(e,TODAY));
  const rec=gym?`<div class="rec"><h3>Gimnasio: ${SESS[t].t}</h3><p>${lib?'Cuando quieras.':'Después del turno.'} Se apunta en Lyfta.</p>
     ${calent.length?`<button class="tonal wide" id="calB" style="margin-top:.7rem">${ic('play')}Codo para calentar · ${minutos(calent.map(corto))} min</button>`:''}
     <details><summary>${ic('down')}Ver calentamiento y pesos</summary><ul class="sm mute" style="margin:0 0 .6rem;padding-left:1.2rem">${SESS[t].warm.concat(SESS[t].notes).map(x=>`<li>${x}</li>`).join('')}</ul>
     <ul class="gl">${SESS[t].ex.map(x=>`<li><button data-gym="${x[0]}"><span>${GYMEX[x[0]].es}</span><span>${x[1]}${x[2]?'<br>'+x[2]:''}</span></button></li>`).join('')}</ul></details></div>`
   :`<div class="rec"><h3>Paseo rápido, 40 min</h3><p>Que puedas hablar, pero no cantar. Se apunta en Lyfta.</p><button class="tonal wide" id="pasB" style="margin-top:.7rem">${ic('play')}Poner temporizador</button></div>`;
  $('#v-hoy').innerHTML=`<section class="res"><b>${pr.c===pr.n?'Todo hecho por hoy':`${pr.c} de ${pr.n} hechos`}</b><div class="bar"><i style="width:${100*pr.c/pr.n}%"></i></div><p>${lib?'Día libre':'Día de trabajo'} · ${gym?'gimnasio: '+SESS[t].t:'sin gimnasio'}</p>${TODAY<START?'<p>Empiezas en serio el lunes 28.</p>':''}</section>
   ${cabeza('Al levantarte',pm,'manana')}<div class="rows"><div class="r${h.test?' done':''}"><button class="open" id="tstB"><span class="th">${ic('test')}</span><span class="nm"><b>Test del codo</b><span>1 minuto, antes de empezar</span></span></button>${chk('test',h.test,'Test del codo')}</div>${M.map(e=>fila(e,h)).join('')}</div>
   ${cabeza(lib?'Más tarde':'Después del trabajo',pt,'tarde')}<div class="rows">${rec}${T.map(e=>fila(e,h)).join('')}</div>
   ${D.ej.length?'':'<p class="vac" style="margin-top:1rem">Aún no hay ejercicios cargados. Si tienes conexión, salen en un momento.</p>'}`;
  $('#goBar').classList.toggle('hide',!act);
  if(act){const l=act==='manana'?pm:pt;$('#goBtn').innerHTML=`${ic('play')}<span>Empezar · ${minutos(l)} min</span>`;$('#goBtn').onclick=()=>startPlayer(l)}
  $$('[data-go]').forEach(b=>b.onclick=()=>startPlayer(b.dataset.go==='manana'?pm:pt));
  $$('#v-hoy [data-ck]').forEach(b=>b.onclick=()=>marca(b.dataset.ck,!h[b.dataset.ck]));
  $$('#v-hoy [data-ej]').forEach(b=>b.onclick=()=>detalle(b.dataset.ej));
  $$('#v-hoy [data-gym]').forEach(b=>b.onclick=()=>infoGym(b.dataset.gym));
  $('#tstB').onclick=openTest;if($('#calB'))$('#calB').onclick=()=>startPlayer(calent.map(corto),{sinMarcar:true});
  if($('#pasB'))$('#pasB').onclick=()=>startSegs([{e:{id:'',nombre:'Paseo rápido',img:'',notar:''},set:1,sets:1,lado:'',kind:'work',label:'A buen ritmo',dur:2400,nuevo:true}],{sinMarcar:true})}
const corto=e=>({...e,series:Math.min(2,e.series),seg:Math.min(30,e.seg||30)});

/* ---------- hojas y botón Atrás de Android ---------- */
let guarda=null,centinela=false;
function capa(){if(!centinela){history.pushState({c:1},'');centinela=true}}
function sheet(t,html,opt={}){$('#sheet').innerHTML=`<div class="sh"><h2>${t}</h2><button class="icbtn" id="shX" aria-label="Cerrar">${ic('x')}</button></div>`+html;guarda=opt.guarda||null;$('#scrim').classList.remove('hide');document.body.style.overflow='hidden';$('#sheet').scrollTop=0;$('#shX').onclick=()=>closeSheet();capa();hidrata($('#sheet'))}
function closeSheet(f){if(!f&&guarda&&guarda()&&!confirm('¿Salir sin guardar los cambios?'))return false;guarda=null;$('#scrim').classList.add('hide');$('#sheet').innerHTML='';if(!timer)document.body.style.overflow='';return true}
$('#scrim').onclick=e=>{if(e.target.id==='scrim')closeSheet()};
addEventListener('popstate',()=>{centinela=false;
  if(!$('#scrim').classList.contains('hide')){closeSheet();if(timer||!$('#scrim').classList.contains('hide'))capa()}
  else if(timer)stop();else if(view!=='hoy')go('hoy');else history.back()});
const lista=(a,t)=>a&&a.length?`<${t}>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</${t}>`:'';
const explica=e=>`${(e.como||[]).length?'<h3>Cómo se hace</h3>'+lista(e.como,'ol'):''}${e.notar?`<p class="note"><b>Qué deberías notar.</b> ${esc(e.notar)}</p>`:''}${(e.errores||[]).length?'<h3>Errores típicos</h3>'+lista(e.errores,'ul'):''}<h3>Siempre</h3><ul><li>Respira normal, nunca aguantes el aire.</li><li>Si el dolor pasa de 3 sobre 10, deja ese ejercicio hoy.</li></ul>`;
function detalle(id,soloInfo){const e=D.ej.find(x=>x.id===id);if(!e)return;const h=hechos(TODAY)[id];
  sheet(esc(e.nombre),`${e.otro?`<p class="mute">${esc(e.otro)}</p>`:''}<p style="margin-top:.3rem"><b>${esc(dosis(e))}</b></p>${foto(e,'pic',soloInfo?'':`<button class="pic no" id="dF"><span>${ic('foto')}Añadir una foto</span></button>`)}${explica(e)}
   <div class="foot">${soloInfo?'<button class="filled" id="dV">Volver al temporizador</button>':`<button class="line" id="dE">${ic('edit')}Editar</button><button class="tonal" id="dH">${h?'Desmarcar':'Ya hecho'}</button><button class="filled" id="dS">${ic('play')}Empezar</button>`}</div>`);
  if(soloInfo){$('#dV').onclick=()=>closeSheet();return}
  $('#dE').onclick=()=>editor(e);if($('#dF'))$('#dF').onclick=()=>editor(e);
  $('#dH').onclick=()=>{closeSheet();marca(id,!h)};$('#dS').onclick=()=>{closeSheet();startPlayer([e])}}
function infoGym(k){const x=GYMEX[k];sheet(x.es,`<p class="mute">${x.en}</p>${explica({como:x.how,notar:x.feel,errores:x.errs})}`)}

/* ---------- EJERCICIOS: añadir, quitar, ordenar ---------- */
function renderEj(){
  const bloque=(m,t)=>{const l=activos(m);return`<div class="sech"><h2>${t}</h2></div><div class="rows">${l.map((e,i)=>`<div class="r"><button class="open" data-ed="${esc(e.id)}">${foto(e,'th')}<span class="nm"><b>${esc(e.nombre)}</b><span>${esc(dosis(e))}</span><span>${DIAS[e.dias][0]}</span></span></button><div class="ord" style="flex-direction:column"><button class="icbtn" data-up="${esc(e.id)}" ${i?'':'disabled'} aria-label="Subir ${esc(e.nombre)}">${ic('up')}</button><button class="icbtn" data-dn="${esc(e.id)}" ${i<l.length-1?'':'disabled'} aria-label="Bajar ${esc(e.nombre)}">${ic('down')}</button></div></div>`).join('')||'<p class="vac">Nada aquí todavía.</p>'}</div>`};
  const q=D.ej.filter(e=>e.activo===false);
  $('#v-ej').innerHTML=`<button class="filled wide" id="nuevo">${ic('plus')}Añadir ejercicio</button><p class="mute sm" style="margin-top:.6rem">Toca un ejercicio para cambiarlo, ponerle foto o quitarlo.</p>
   ${bloque('manana','Al levantarte')}${bloque('tarde','Por la tarde')}
   ${q.length?`<details style="margin-top:1.4rem"><summary>${ic('down')}Quitados (${q.length})</summary><div class="rows">${q.map(e=>`<div class="rec"><b>${esc(e.nombre)}</b><div class="btns" style="margin-top:.6rem"><button class="tonal" data-re="${esc(e.id)}">Volver a poner</button><button class="line danger" data-bo="${esc(e.id)}">Borrar del todo</button></div></div>`).join('')}</div></details>`:''}`;
  $('#nuevo').onclick=()=>editor(null);
  $$('[data-ed]').forEach(b=>b.onclick=()=>editor(D.ej.find(e=>e.id===b.dataset.ed)));
  const mueve=(id,s)=>{const e=D.ej.find(x=>x.id===id),l=activos(e.momento),i=l.indexOf(e);l.splice(i,1);l.splice(i+s,0,e);l.forEach((x,n)=>{const o=(n+1)*10;if(x.orden!==o)saveEj({...x,orden:o})});render()};
  $$('[data-up]').forEach(b=>b.onclick=()=>mueve(b.dataset.up,-1));$$('[data-dn]').forEach(b=>b.onclick=()=>mueve(b.dataset.dn,1));
  $$('[data-re]').forEach(b=>b.onclick=()=>{const e=D.ej.find(x=>x.id===b.dataset.re);saveEj({...e,activo:true});render()});
  $$('[data-bo]').forEach(b=>b.onclick=()=>{const e=D.ej.find(x=>x.id===b.dataset.bo);if(!confirm(`¿Borrar «${e.nombre}» y su foto para siempre?`))return;D.ej=D.ej.filter(x=>x!==e);store.set('ej',D.ej);quitaFoto(e.img);put('ej/'+e.id,null);render()})}
function quitaFoto(m){if(!(m||'').startsWith('st:'))return;const p=m.slice(3);idbOp('delete',p);if(pimg.sube.includes(p))pimg.sube=pimg.sube.filter(x=>x!==p);else pimg.borra.push(p);store.set('pimg',pimg)}
function editor(orig){
  const e=orig?JSON.parse(JSON.stringify(orig)):{id:'e'+Date.now().toString(36),nombre:'',otro:'',momento:'manana',dias:'diario',modo:'tiempo',series:1,seg:30,reps:10,descanso:30,lados:'juntos',kg:0,como:[],notar:'',errores:[],img:'',activo:true};
  e.seg=e.seg||30;e.reps=e.reps||10;e.fases=e.fases&&e.fases.length===2?e.fases:[['Sube',2],['Baja despacio',3]];
  const antes=JSON.stringify(e);let nueva=null,msg='',ocupado=false;
  const op=(k,l,c)=>`<div class="op ${c||''}">${l.map(([v,t,s])=>`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${e[k]===v}">${t}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>`;
  const paso=(k,t,txt)=>`<div class="row"><span>${t}</span><span class="st"><button type="button" data-m="${k}" aria-label="Menos">${ic('minus')}</button><b>${txt}</b><button type="button" data-p="${k}" aria-label="Más">${ic('plus')}</button></span></div>`;
  const lee=()=>{const v=s=>$(s)?$(s).value:null,ls=s=>v(s).split('\n').map(x=>x.trim()).filter(Boolean);if(!$('#eN'))return;
    e.nombre=v('#eN').trim();e.como=ls('#eC');e.notar=v('#eQ').trim();e.errores=ls('#eR');
    if($('#f0'))e.fases=[0,1].map(i=>[v('#f'+i).trim()||(i?'Vuelve':'Ve'),Math.min(60,Math.max(1,Math.round(+v('#s'+i))||1))])};
  const pinta=()=>{const sc=$('#sheet').scrollTop,ab=$('#eD')&&$('#eD').open;
    sheet(orig?'Editar ejercicio':'Nuevo ejercicio',`
     ${nueva?`<div class="pic"><img src="${nueva.url}" alt="Foto elegida"></div>`:foto(e,'pic',`<button type="button" class="pic no" id="fV"><span>${ic('foto')}Toca para poner una foto</span></button>`)}
     <input type="file" id="fI" accept="image/*" class="hide"><p class="sm mute" id="fM" role="status">${msg}</p>
     ${nueva||e.img?`<div class="btns" style="margin-top:.4rem"><button type="button" class="tonal" id="fC">${ic('foto')}Cambiar foto</button><button type="button" class="line" id="fQ">Quitar foto</button></div>`:''}
     <label class="f"><b>Nombre</b><input type="text" id="eN" maxlength="80" value="${esc(e.nombre)}"></label>
     <div class="f"><b>Cuándo</b>${op('momento',[['manana','Al levantarte'],['tarde','Por la tarde']],'c2')}</div>
     <div class="f"><b>Qué días</b>${op('dias',Object.entries(DIAS).map(([k,v])=>[k,...v]))}</div>
     <div class="f"><b>Cómo se mide</b>${op('modo',[['tiempo','Aguantar segundos'],['reps','Repeticiones']],'c2')}</div>
     <div class="f">${paso('series','Series',e.series)}${e.modo==='tiempo'?paso('seg','Tiempo',e.seg+' s'):paso('reps','Repeticiones',e.reps)}${paso('descanso','Descanso',e.descanso+' s')}${paso('kg','Peso',e.kg?num(e.kg)+' kg':'Sin peso')}</div>
     ${e.modo==='reps'?`<div class="f"><b>Ritmo de cada repetición (segundos)</b>${[0,1].map(i=>`<div class="fase"><input type="text" id="f${i}" maxlength="24" value="${esc(e.fases[i][0])}" aria-label="Movimiento ${i+1}"><input type="number" id="s${i}" inputmode="numeric" min="1" max="60" value="${e.fases[i][1]}" aria-label="Segundos del movimiento ${i+1}"></div>`).join('')}</div>`:''}
     <div class="f"><b>Brazos o lados</b>${op('lados',[['juntos','Los dos a la vez'],['cada','Primero uno y luego el otro']].concat(e.modo==='tiempo'?[['mitad','Cambiar a mitad de tiempo']]:[]))}</div>
     <details id="eD" class="f" ${ab?'open':''}><summary>${ic('down')}Explicación (opcional)</summary>
      <label class="f" style="margin-top:.3rem"><b>Cómo se hace, un paso por línea</b><textarea id="eC">${esc((e.como||[]).join('\n'))}</textarea></label>
      <label class="f"><b>Qué deberías notar</b><textarea id="eQ" style="min-height:5rem">${esc(e.notar)}</textarea></label>
      <label class="f"><b>Errores típicos, uno por línea</b><textarea id="eR">${esc((e.errores||[]).join('\n'))}</textarea></label></details>
     ${orig?`<button type="button" class="line danger wide" id="eX" style="margin-top:1.2rem">Quitar ejercicio</button>`:''}
     <p class="danger" id="eM" role="alert" style="margin-top:.6rem"></p>
     <div class="foot"><button type="button" class="line" id="eC2">Cancelar</button><button type="button" class="filled" id="eS">Guardar</button></div>`,
     {guarda:()=>{lee();return !!nueva||JSON.stringify(e)!==antes}});
    $('#sheet').scrollTop=sc;
    const pick=()=>$('#fI').click();['#fV','#fC'].forEach(s=>{if($(s))$(s).onclick=pick});
    $('#fI').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;ocupado=true;$('#fM').textContent='Preparando la foto…';
      try{const r=await reducir(f);if(!$('#eN'))return;lee();if(nueva)URL.revokeObjectURL(nueva.url);nueva={...r,url:URL.createObjectURL(r.blob)};msg=`Foto lista: de ${peso(f.size)} a ${peso(r.blob.size)}.`}
      catch(x){if(!$('#eN'))return;lee();msg='No se puede abrir esa imagen. Prueba con JPG o PNG.'}
      ocupado=false;pinta()};
    if($('#fQ'))$('#fQ').onclick=()=>{lee();nueva=null;e.img='';msg='';pinta()};
    $$('#sheet [data-k]').forEach(b=>b.onclick=()=>{lee();e[b.dataset.k]=b.dataset.v;if(e.modo==='reps'&&e.lados==='mitad')e.lados='juntos';pinta()});
    const LIM={series:[1,10,1],seg:[5,300,5],reps:[1,50,1],descanso:[0,300,5],kg:[0,50,.5]};
    const mv=(k,s)=>{lee();const[a,z,p]=LIM[k];e[k]=+Math.min(z,Math.max(a,(e[k]||0)+s*p)).toFixed(1);pinta()};
    $$('#sheet [data-m]').forEach(b=>b.onclick=()=>mv(b.dataset.m,-1));$$('#sheet [data-p]').forEach(b=>b.onclick=()=>mv(b.dataset.p,1));
    $('#eC2').onclick=()=>closeSheet();
    if($('#eX'))$('#eX').onclick=()=>{if(!nueva||confirm('¿Quitarlo? La foto nueva no se guardará.')){saveEj({...orig,activo:false});closeSheet(true);render()}};
    $('#eS').onclick=async()=>{lee();if(ocupado){$('#eM').textContent='Espera a que termine la foto.';return}
      if(!e.nombre){$('#eM').textContent='Ponle un nombre al ejercicio.';$('#eN').focus();return}
      if(e.modo!=='reps')delete e.fases;
      if(nueva){const p=e.id+'-'+Date.now().toString(36)+(nueva.blob.type==='image/webp'?'.webp':'.jpg');await idbOp('put',nueva.blob,p);URLS[p]=nueva.url;pimg.sube.push(p);store.set('pimg',pimg);e.img='st:'+p}
      if(orig&&orig.img!==e.img)quitaFoto(orig.img);
      if(!orig||orig.momento!==e.momento)e.orden=Math.max(0,...activos(e.momento).map(x=>x.orden||0))+10;
      saveEj(e);closeSheet(true);render()}};
  pinta()}

/* ---------- sonido ---------- */
let ac=null;
function beep(f=880,ms=120,v=.25){if(!S.sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(ac.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+ms/1000);o.stop(ac.currentTime+ms/1000+.02)}catch(e){}}
function say(t){if(!S.voice)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='es-ES';u.rate=1.05;speechSynthesis.speak(u)}catch(e){}}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}

/* ---------- temporizador ---------- */
let segs=[],i=0,left=0,lastT=0,paused=false,timer=null,wake=null,lastSec=-1,popt={},ids=[];
const startPlayer=(l,o)=>startSegs(segsLista(l),o);
function startSegs(l,o){segs=l;popt=o||{};ids=[...new Set(segs.map(s=>s.e.id))];i=0;paused=false;$('#play').classList.remove('hide');document.body.style.overflow='hidden';capa();despierta();
  $('#pause').innerHTML=ic('pause');beep(660,80);clearInterval(timer);timer=setInterval(tick,100);lastT=performance.now();enter()}
function despierta(){try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>wake=w).catch(()=>{})}catch(e){}}
function enter(quiet){const s=segs[i],e=s.e;left=s.dur;lastSec=-1;$('#play').dataset.k=s.kind;
  $('#pCount').textContent=ids.length>1?`Ejercicio ${ids.indexOf(e.id)+1} de ${ids.length}`:'';
  $('#pName').textContent=e.nombre;$('#pTags').textContent=[s.lado,s.sets>1?`Serie ${s.set} de ${s.sets}`:'',e.kg?num(e.kg)+' kg':''].filter(Boolean).join(' · ');
  const pi=$('#pImg');if(pi.dataset.id!==e.id+e.img){pi.dataset.id=e.id+e.img;pi.className='pimg'+(e.img?(e.img.startsWith('art:')?' dib':''):' hide');pi.innerHTML=e.img?foto(e,'x').replace(/^<div[^>]*>|<\/div>$/g,''):'';hidrata(pi)}
  $('#pInfo').classList.toggle('hide',!e.id);
  $('#pPh').textContent=s.nuevo&&s.kind==='rest'?'Descansa y prepárate':s.label;
  $('#pRep').textContent=s.rep?`Repetición ${s.rep} de ${e.reps}`:s.kind==='work'?'Respira normal':'';
  $('#pAll').style.width=100*i/segs.length+'%';
  const nx=segs.slice(i+1).find(x=>x.e.id!==e.id);$('#pNext').textContent=nx?'Después: '+nx.e.nombre:'Es el último';$('#pNext').classList.toggle('hide',ids.length<2);
  if(!quiet){if(s.kind==='work'){if(s.rep){beep(s.first?880:600,90);say(s.label.split(' ')[0])}else{beep(990,200);buzz(150);say(s.dur>600?'Adelante':s.label)}}
    else if(s.kind==='rest'){beep(520,250);buzz([80,60,80]);say(s.nuevo?'Descansa. Ahora viene: '+e.nombre:s.label)}
    else say(e.nombre+(s.lado?'. '+s.lado:''))}
  draw();encaja()}
/* Si el texto no cabe a lo alto, lo reduce hasta que quepa. El tamaño se mantiene durante todo el ejercicio. */
let kId='',kV=1;
function encaja(re){const b=$('.pbody'),t=$('.ptxt');if(re||kId!==segs[i].e.id){kId=segs[i].e.id;kV=1}t.style.setProperty('--k',kV);
  while(kV>.55&&(b.scrollHeight>b.clientHeight+1||t.getBoundingClientRect().height>b.clientHeight)){kV-=.05;t.style.setProperty('--k',kV)}}
addEventListener('resize',()=>{if(timer)encaja(true)});
function draw(){const s=segs[i],sec=Math.ceil(Math.max(0,left));$('#pSec').textContent=s.dur>=120?Math.floor(sec/60)+':'+pad(sec%60):sec;$('#pBar').style.width=100*Math.max(0,left)/s.dur+'%'}
function tick(){const t=performance.now();const dt=(t-lastT)/1000;lastT=t;if(paused)return;left-=dt;
  while(left<=0){const sobra=left;if(!next(sobra<-2))return;left+=sobra}
  const s=segs[i],sec=Math.ceil(left);
  if(sec!==lastSec){lastSec=sec;if(s.dur>=5&&sec<=3&&sec>0)beep(sec===1?1040:760,70,.18);if(s.dur>=1200&&sec===Math.round(s.dur/2)){say('Mitad del paseo');beep(880,200)}}
  draw()}
function next(quiet,saltado){const f=segs[i].fin;if(f&&!saltado&&!popt.sinMarcar&&!hechos(TODAY)[f])marca(f,true);if(i<segs.length-1){i++;enter(quiet);return true}finish(saltado);return false}
$('#skip').onclick=()=>next(false,true);
$('#back').onclick=()=>{let j=i;const ini=k=>k===0||segs[k-1].set!==segs[k].set||segs[k-1].e.id!==segs[k].e.id;if(ini(j)&&j>0)j--;while(!ini(j))j--;i=j;enter()};
function stop(){clearInterval(timer);timer=null;try{speechSynthesis.cancel()}catch(e){}try{wake&&wake.release()}catch(e){}wake=null;$('#play').classList.add('hide');document.body.style.overflow='';render()}
function finish(saltado){stop();beep(660,120);setTimeout(()=>beep(990,220),160);if(saltado&&!popt.sinMarcar)return;say('Terminado');const p=progreso(TODAY);
  sheet('Terminado',`<p>${popt.sinMarcar?'Buen trabajo.':`Llevas ${p.c} de ${p.n} por hoy.`}</p><button class="filled wide" style="margin-top:1rem" id="okB">Volver</button>`);$('#okB').onclick=()=>closeSheet()}
function pausa(v){paused=v;$('#pause').innerHTML=ic(v?'play':'pause');$('#pause').setAttribute('aria-label',v?'Seguir':'Pausa');lastT=performance.now();if(v)try{speechSynthesis.cancel()}catch(e){}}
$('#quit').onclick=stop;$('#pause').onclick=()=>pausa(!paused);$('#pInfo').onclick=()=>{pausa(true);detalle(segs[i].e.id,true)};

/* ---------- test del codo ---------- */
const TESTS=[{k:'hueso',t:'Hueso',pic:'hueso',d:'Con el pulgar, aprieta el bulto de la parte interna del codo (el lado que mira a tu cuerpo) y luego un dedo más abajo. Es la prueba menos fiable.'},{k:'mesa',t:'Mesa',pic:'iflex',d:'Codo a 90°, antebrazo en el muslo, palma arriba bajo el borde de la mesa. Empuja hacia arriba 3 segundos con fuerza media, sin mover la muñeca.'},{k:'botella',t:'Botella',pic:'botella',d:'Botella de 1,5-2 L cogida por encima (nudillos al techo). Codo pegado: súbela doblando el codo a 90°, muñeca recta, y aguanta 3 segundos. Tres veces.'}];
const LIGHTS=[{l:'Verde',s:'casi no lo noto',n:[0,1,2],def:1,col:'#1b7a36'},{l:'Amarillo',s:'se nota, sigo igual',n:[3,4],def:3,col:'#965200'},{l:'Rojo',s:'me frena',n:[5,6,7],def:5,col:'#b3261e'}];
const luz=n=>n==null?null:LIGHTS[n<=2?0:n<=4?1:2];
let T={},tp=0;
function openTest(){const v=D.tests[TODAY]||{};T={};TESTS.forEach(x=>T[x.k]={...(v[x.k]||{})});tp=0;pintaTest()}
function pintaTest(){const pasos=`<div class="steps">${[0,1,2,3].map(k=>`<i class="${k<=tp?'on':''}"></i>`).join('')}</div>`;
  if(tp<3){const x=TESTS[tp];
    sheet(`Prueba ${tp+1} de 3: ${x.t}`,pasos+`<div class="pic dib">${window.ART(x.pic,false)}</div><p>${x.d}</p>`+['D','I'].map(sd=>{const v=T[x.k][sd],L=luz(v);return`<h3>${sd==='D'?'Brazo derecho':'Brazo izquierdo'}</h3><div class="lights">${LIGHTS.map((o,n)=>`<button data-sd="${sd}" data-l="${n}" aria-pressed="${L===o}" style="border-color:${o.col};${L===o?'background:'+o.col:''}"><b>${o.l}</b>${o.s}</button>`).join('')}</div>${L?`<div class="nums" role="group" aria-label="Número exacto">${L.n.map(n=>`<button data-sd="${sd}" data-n="${n}" aria-pressed="${v===n}">${n===7?'7+':n}</button>`).join('')}</div>`:''}`}).join('')+`<div class="foot"><button class="line" id="tA">${tp?'Anterior':'Cancelar'}</button><button class="filled" id="tN">Siguiente</button></div>`);
    const re=()=>{const s=$('#sheet').scrollTop;pintaTest();$('#sheet').scrollTop=s};
    $$('#sheet [data-l]').forEach(b=>b.onclick=()=>{const o=LIGHTS[b.dataset.l],c=T[x.k][b.dataset.sd];T[x.k][b.dataset.sd]=o.n.includes(c)?c:o.def;re()});
    $$('#sheet [data-n]').forEach(b=>b.onclick=()=>{T[x.k][b.dataset.sd]=+b.dataset.n;re()});
    $('#tA').onclick=()=>{if(tp){tp--;pintaTest()}else closeSheet()};$('#tN').onclick=()=>{tp++;pintaTest()}}
  else{const c=r=>['D','I'].map(s=>r[s]==null?'':`<span class="pt" style="background:${luz(r[s]).col}">${s==='D'?'Der.':'Izq.'} ${r[s]===7?'7+':r[s]}</span>`).join(' ')||'<span class="mute">Sin apuntar</span>';
    const alguno=TESTS.some(x=>T[x.k].D!=null||T[x.k].I!=null);
    sheet('Resumen de hoy',pasos+TESTS.map(x=>`<div class="row"><span>${x.t}</span><span>${c(T[x.k])}</span></div>`).join('')+(alguno?'':'<p class="danger" style="margin-top:.8rem">No has apuntado ningún brazo.</p>')+`<div class="foot"><button class="line" id="tA">Cambiar</button><button class="filled" id="tS" ${alguno?'':'disabled style="opacity:.4"'}>Guardar</button></div>`);
    $('#tA').onclick=()=>{tp=alguno?2:0;pintaTest()};$('#tS').onclick=()=>{D.tests[TODAY]={...T,d:TODAY};store.set('tests',D.tests);put('test/'+TODAY,D.tests[TODAY]);closeSheet();marca('test',true)}}}

/* ---------- SEMANA ---------- */
const lunes=()=>add(TODAY,-((NOW.getDay()+6)%7));
function renderSem(){let h='<p class="mute" style="margin-bottom:.8rem">Toca un día para cambiarlo entre libre y trabajo.</p><div class="rows">';
  for(let k=0;k<14;k++){const d=add(lunes(),k),t=PLAN[d]||'casa',lib=isLibre(d),p=progreso(d),x=parse(d);
    h+=`<button class="day${d===TODAY?' today':''}" data-d="${d}"><span class="dt"><span>${x.toLocaleDateString('es-ES',{weekday:'short'})}</span><b>${x.getDate()}</b></span><span class="nm"><b>${isGym(t)?'Gimnasio: '+SESS[t].t:'Paseo'}</b><span>${d<=TODAY&&p.c?`${p.c} de ${p.n} hechos`:`En casa: ${delDia(d).length} ejercicios`}</span></span><span class="tag${lib?' lib':''}">${lib?'Libre':'Trabajo'}</span></button>`}
  $('#v-sem').innerHTML=h+'</div>';
  $$('.day').forEach(b=>b.onclick=()=>{const d=b.dataset.d,lib=isLibre(d);
    sheet(cap(parse(d).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})),`<p>Ahora es ${lib?'día libre':'día de trabajo'}${D.over[d]?', cambiado a mano':''}.</p><div class="btns"><button class="filled" id="oC">Cambiar a ${lib?'trabajo':'libre'}</button>${D.over[d]?'<button class="tonal" id="oX">Volver al cuadrante</button>':''}</div>`);
    const g=()=>{store.set('over',D.over);put('config',{over:D.over});closeSheet();render()};
    $('#oC').onclick=()=>{D.over[d]=lib?'trabajo':'libre';g()};if($('#oX'))$('#oX').onclick=()=>{delete D.over[d];g()}})}

/* ---------- PROGRESO ---------- */
let mv=new Date(NOW.getFullYear(),NOW.getMonth(),1);
function renderProg(){const lleno=d=>{const p=progreso(d);return p.n&&p.c===p.n};let sem=0,racha=0;
  for(let k=0;k<7;k++)if(lleno(add(lunes(),k)))sem++;let d=lleno(TODAY)?TODAY:add(TODAY,-1);while(lleno(d)&&racha<999){racha++;d=add(d,-1)}
  const hueco=(mv.getDay()+6)%7,nd=new Date(mv.getFullYear(),mv.getMonth()+1,0).getDate();
  let c=['L','M','X','J','V','S','D'].map(x=>`<span class="h">${x}</span>`).join('')+'<span></span>'.repeat(hueco);
  for(let n=1;n<=nd;n++){const k=ymd(new Date(mv.getFullYear(),mv.getMonth(),n)),a=Object.keys(hechos(k)).length;c+=`<span class="${lleno(k)?'on':a?'half':''}${k===TODAY?' hoy':''}">${n}</span>`}
  const ks=Object.keys(D.tests).filter(isDate).sort(),f=r=>r&&(r.D!=null||r.I!=null)?`${r.D??'–'} / ${r.I??'–'}`:'–',fe=k=>k.slice(8)+'/'+k.slice(5,7);
  $('#v-prog').innerHTML=`<div class="kp"><div class="card"><b>${sem}</b>${sem===1?'día completo':'días completos'} esta semana</div><div class="card"><b>${racha}</b>${racha===1?'día seguido':'días seguidos'}</div></div>
   <div class="card"><h3>Dolor al hacer fuerza</h3><p class="mute sm">El más alto entre la mesa y la botella, de 0 a 7.</p><div class="fig"><svg id="chart" role="img" aria-label="Gráfica del dolor"></svg></div><div class="leg"><span><i style="background:var(--p)"></i>Derecho</span><span><i style="background:var(--b)"></i>Izquierdo</span><span>Zona verde: 0 a 2</span></div></div>
   <div class="card"><div class="mh"><button class="icbtn" id="mA" aria-label="Mes anterior">${ic('left')}</button><h3>${cap(mv.toLocaleDateString('es-ES',{month:'long',year:'numeric'}))}</h3><button class="icbtn" id="mS" aria-label="Mes siguiente">${ic('right')}</button></div><div class="cal">${c}</div><p class="mute sm" style="margin-top:.6rem">Oscuro: día completo. Claro: a medias.</p></div>
   <div class="card"><h3>Últimos tests</h3><p class="mute sm">Derecho / izquierdo</p><ul class="tl">${ks.slice(-14).reverse().map(k=>{const v=D.tests[k];return`<li><b>${fe(k)}</b> · hueso ${f(v.hueso)} · mesa ${f(v.mesa)} · botella ${f(v.botella)}</li>`}).join('')||'<li>Aún no hay tests.</li>'}</ul></div>`;
  $('#mA').onclick=()=>{mv=new Date(mv.getFullYear(),mv.getMonth()-1,1);renderProg()};$('#mS').onclick=()=>{mv=new Date(mv.getFullYear(),mv.getMonth()+1,1);renderProg()};
  grafica(ks.slice(-21),fe)}
function grafica(ks,fe){const sv=$('#chart'),W=sv.clientWidth||320,H=sv.clientHeight||200,pl=22,pr=20,pt=10,pb=26,y=v=>pt+(H-pt-pb)*(1-v/7);
  // el eje es el calendario: dos tests separados dos semanas no salen pegados
  const t0=ks[0],tot=ks.length>1?diff(t0,ks[ks.length-1]):1,x=k=>ks.length<2?W/2:pl+diff(t0,k)*(W-pl-pr)/tot;
  let g=`<rect x="${pl}" y="${y(2)}" width="${W-pl-pr}" height="${y(0)-y(2)}" fill="var(--p)" opacity=".16"/>`+[0,2,4,7].map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${pl-8}" y="${y(v)+4}" font-size="13" text-anchor="end" fill="var(--mute)">${v}</text>`).join('');
  if(!ks.length){sv.innerHTML=g;return}
  const val=(k,s)=>{const v=D.tests[k],a=[v.mesa&&v.mesa[s],v.botella&&v.botella[s]].filter(n=>typeof n==='number');return a.length?Math.max(...a):null};
  [['D','var(--p)',5],['I','var(--b)',3]].forEach(([s,c,r])=>{const P=ks.map(k=>[x(k),val(k,s)]).filter(p=>p[1]!=null).map(p=>[p[0].toFixed(1),y(p[1]).toFixed(1)]);g+=`<polyline fill="none" stroke="${c}" stroke-width="${r===5?4:2}" stroke-linejoin="round" points="${P.map(p=>p.join()).join(' ')}"/>`+P.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${c}"/>`).join('')});
  let ult=1e9;[...ks].reverse().forEach(k=>{if(ult-x(k)>=48){ult=x(k);g+=`<text x="${x(k)}" y="${H-6}" font-size="13" text-anchor="middle" fill="var(--mute)">${fe(k)}</text>`}});sv.innerHTML=g}
addEventListener('resize',()=>{if(view==='prog')renderProg()});

/* ---------- ajustes, versión ---------- */
function ajustes(){const sn=(k,t)=>`<div class="f"><b>${t}</b><div class="op c2"><button data-k="${k}" data-v="1" aria-pressed="${S[k]}">Sí</button><button data-k="${k}" data-v="0" aria-pressed="${!S[k]}">No</button></div></div>`;
  sheet('Ajustes',sn('voice','Voz que dice cada fase')+sn('sound','Pitidos')+`<div class="btns"><button class="tonal" id="aR">Recargar datos</button><button class="tonal" id="aC">Cambios de la app</button></div><p class="mute sm" style="margin-top:1rem">Versión ${APP_VERSION}. Los pesos y tiempos se cambian en cada ejercicio.</p>`);
  $$('#sheet [data-k]').forEach(b=>b.onclick=()=>{S[b.dataset.k]=b.dataset.v==='1';store.set('ajustes',S);SET0={...SET0,...S};put('settings',SET0);ajustes();if(S[b.dataset.k])b.dataset.k==='voice'?say('Voz activada'):beep()});
  $('#aR').onclick=()=>{closeSheet();if(SB)loadAll()};$('#aC').onclick=cambios}
async function cambios(){sheet('Cambios de la app','<div class="cl" id="clB">Cargando…</div>');
  try{const r=await fetch('CHANGELOG.md',{cache:'no-cache'});if(!r.ok)throw 0;const md=await r.text();if(!$('#clB'))return;
    $('#clB').innerHTML=md.split(/\n(?=## )/).slice(1).map(b=>{const[t,...l]=b.split('\n');return`<h3>${esc(t.slice(3))}</h3><ul>${l.filter(x=>x.startsWith('- ')).map(x=>`<li>${esc(x.slice(2)).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}</li>`).join('')}</ul>`}).join('')}
  catch(e){if($('#clB'))$('#clB').textContent='No se ha podido cargar. ¿Tienes conexión?'}}
async function mira(){try{const r=await fetch('index.html?chk='+Date.now(),{cache:'no-store'});if(!r.ok)return;const m=(await r.text()).match(/app\.js\?v=(\d+)/);
  if(m&&+m[1]>+APP_VERSION.slice(1)&&!$('.upd')){const b=document.createElement('div');b.className='upd';b.innerHTML='<span>Hay una versión nueva.</span><button>Actualizar</button>';b.lastChild.onclick=()=>location.replace(location.pathname+'?r='+Date.now());document.body.append(b)}}catch(e){}}
setInterval(mira,20*60*1000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(timer){despierta();return}
  if(ymd(new Date())!==TODAY&&$('#scrim').classList.contains('hide')){location.reload();return}mira();if(ON&&hayPend())flush()});

/* ---------- navegación ---------- */
let view='hoy';const V={hoy:['Hoy','hoy'],ej:['Ejercicios','ej'],sem:['Semana','sem'],prog:['Progreso','prog']},R={hoy:renderHoy,ej:renderEj,sem:renderSem,prog:renderProg};
$('#nav').innerHTML=Object.entries(V).map(([k,v])=>`<button data-v="${k}">${ic(v[1])}<span>${v[0]}</span></button>`).join('');
function go(v){view=v;if(v!=='hoy')capa();$$('#nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));Object.keys(V).forEach(x=>$('#v-'+x).classList.toggle('hide',x!==v));$('#title').textContent=V[v][0];render();scrollTo(0,0)}
function render(){PLAN=buildPlan();$('#goBar').classList.add('hide');R[view]();hidrata()}
$$('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.v));
$('#ver').textContent=APP_VERSION;$('#ver').onclick=cambios;$('#setBtn').innerHTML=ic('gear');$('#setBtn').onclick=ajustes;$('#quit').innerHTML=ic('x');$('#pInfo').innerHTML=ic('info');$('#back').innerHTML=ic('prev')+'<span>Atrás</span>';$('#skip').innerHTML=ic('next')+'<span>Saltar</span>';
$('#date').textContent=cap(NOW.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}));
go('hoy');initDB();mira();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
