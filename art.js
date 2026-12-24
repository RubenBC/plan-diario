/* Dibujos de cada ejercicio (SVG). Brazo derecho de ejemplo. */
window.ART=(()=>{
let n=0;
const SK='#d9a27c',SKD='#b97f5a',PANT='#56636f',WOOD='#8b6b4a',MET='#8f979d',RED='var(--work)',GR='var(--mute)';
const head=(id,c)=>`<marker id="${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`;
const T=(x,y,t,o='')=>`<text x="${x}" y="${y}" font-size="11.5" font-family="Barlow,system-ui,sans-serif" fill="var(--ink)" ${o}>${t}</text>`;
const svg=(body,defs)=>`<svg viewBox="0 0 240 160" role="img" style="width:100%;height:auto;display:block"><defs>${defs}</defs>${body}</svg>`;
const thigh=()=>`<rect x="6" y="112" width="156" height="30" rx="15" fill="${PANT}"/>`+T(14,154,'muslo','fill="var(--mute)" font-size="10"');
const forearm=()=>`<rect x="26" y="92" width="132" height="22" rx="11" fill="${SK}"/><circle cx="34" cy="103" r="12" fill="${SKD}"/>`+T(50,88,'antebrazo','fill="var(--mute)" font-size="10"');
const P=(a,r,cx=120,cy=108)=>[(cx+r*Math.sin(a*Math.PI/180)).toFixed(1),(cy-r*Math.cos(a*Math.PI/180)).toFixed(1)];
const arc=(a1,a2,r,c,id,cx,cy)=>{const p1=P(a1,r,cx,cy),p2=P(a2,r,cx,cy);return `<path d="M${p1} A${r} ${r} 0 0 ${a2>a1?1:0} ${p2}" fill="none" stroke="${c}" stroke-width="3" marker-end="url(#${id})"/>`};
// vista desde tus ojos, mirando el puño de frente: martillo con ángulo a (0 = vertical, + = hacia fuera)
const hammer=(a,ghost)=>`<g transform="rotate(${a} 120 108)" ${ghost?'opacity=".28"':''}><rect x="116.5" y="36" width="7" height="72" rx="3" fill="${WOOD}"/><rect x="99" y="26" width="42" height="15" rx="3" fill="${MET}"/></g>`;
const fist=()=>`<circle cx="120" cy="114" r="20" fill="${SK}"/><rect x="104" y="94" width="11" height="18" rx="5.5" fill="${SKD}"/>`+T(102,150,'tu puño','fill="var(--mute)" font-size="10"');
const body=()=>`<rect x="0" y="16" width="26" height="140" rx="6" fill="${PANT}"/>`+T(-118,17,'tu cuerpo','transform="rotate(-90)" fill="#fff" font-size="10.5"')+T(196,150,'fuera →','fill="var(--mute)" font-size="10.5"');
const D={
 iflex(){const i='a'+(++n);return svg(thigh()+forearm()+
   `<rect x="118" y="70" width="122" height="12" fill="${WOOD}"/><rect x="226" y="82" width="9" height="74" fill="${WOOD}"/>`+T(176,64,'mesa','fill="var(--mute)" font-size="10"')+
   `<rect x="150" y="84" width="54" height="16" rx="8" fill="${SK}"/><rect x="150" y="96" width="30" height="8" rx="4" fill="${SKD}"/>`+
   `<line x1="190" y1="146" x2="190" y2="106" stroke="${RED}" stroke-width="3.5" marker-end="url(#${i})"/>`+T(198,128,'empuja','fill="'+RED+'" font-weight="700"')+
   T(8,22,'Palma arriba, debajo de la mesa.','font-weight="700"')+T(8,38,'Empuja hacia arriba: nada se mueve.'),head(i,RED))},
 ipron(){const i='a'+(++n),g='a'+(++n);return svg(body()+hammer(0,1)+hammer(30)+fist()+
   arc(36,58,96,GR,g)+T(150,112,'el peso tira','fill="var(--mute)"')+T(150,125,'hacia fuera','fill="var(--mute)"')+
   T(150,98,'tú aguantas','fill="'+RED+'" font-weight="700"')+
   T(36,22,'Inclínalo hacia fuera','font-weight="700"')+T(36,38,'y aguanta 30 s'),head(i,RED)+head(g,'var(--mute)'))},
 curl(bil){const i='a'+(++n),g='a'+(++n);
   const hand=(a,gh)=>`<g transform="rotate(${a} 152 103)" ${gh?'opacity=".3"':''}><rect x="150" y="94" width="30" height="18" rx="8" fill="${SK}"/><rect x="178" y="88" width="8" height="30" rx="3" fill="var(--ink)"/><rect x="174" y="82" width="16" height="9" rx="2" fill="var(--ink)"/><rect x="174" y="115" width="16" height="9" rx="2" fill="var(--ink)"/></g>`;
   return svg(thigh()+forearm()+hand(-45,1)+hand(55)+arc(-38,48,46,RED,i,152,103)+
   T(176,150,'baja en 4 s','fill="'+RED+'" font-weight="700"')+
   T(8,22,bil?'Las dos muñecas a la vez.':'Muñeca por fuera de la rodilla.','font-weight="700"')+T(8,38,bil?'Sube en 2 s, baja en 4 s.':'Sube con ayuda, baja sola en 4 s.'),head(i,RED)+head(g,'var(--mute)'))},
 pron(){const i='a'+(++n);return svg(body()+hammer(0,1)+hammer(90)+fist()+arc(14,78,64,RED,i)+
   T(176,30,'baja hacia','fill="'+RED+'" font-weight="700"')+T(176,43,'fuera, 3 s','fill="'+RED+'" font-weight="700"')+
   T(32,12,'La palma acaba hacia el techo','fill="var(--mute)" font-size="10"'),head(i,RED))},
 sup(){const i='a'+(++n);return svg(body()+hammer(0,1)+hammer(-90)+fist()+arc(-14,-78,64,RED,i)+
   T(150,30,'baja hacia','fill="'+RED+'" font-weight="700"')+T(150,43,'dentro, 3 s','fill="'+RED+'" font-weight="700"')+
   T(32,12,'La palma acaba hacia el suelo','fill="var(--mute)" font-size="10"'),head(i,RED))}
,
 pelota(){const i='a'+(++n),j='a'+(++n);return svg(
   `<rect x="6" y="84" width="150" height="24" rx="12" fill="${SK}"/><circle cx="18" cy="96" r="14" fill="${SKD}"/>`+T(40,78,'brazo estirado','fill="var(--mute)" font-size="10"')+
   `<path d="M150 84 h30 a14 14 0 0 1 0 28 h-30 z" fill="${SK}"/><circle cx="182" cy="86" r="17" fill="#3fa7d6"/><path d="M152 108 h34 a10 10 0 0 0 10 -10" fill="none" stroke="${SKD}" stroke-width="7" stroke-linecap="round"/>`+
   `<line x1="182" y1="44" x2="182" y2="64" stroke="${RED}" stroke-width="3" marker-end="url(#${i})"/><line x1="182" y1="136" x2="182" y2="114" stroke="${RED}" stroke-width="3" marker-end="url(#${j})"/>`+
   T(196,58,'aprieta','fill="'+RED+'" font-weight="700"')+T(196,71,'5 s','fill="'+RED+'" font-weight="700"')+
   T(8,22,'Palma arriba, brazo estirado.','font-weight="700"')+T(8,38,'Aprieta a media fuerza y suelta.'),head(i,RED)+head(j,RED))},
 botella(){return svg(
   `<rect x="20" y="20" width="36" height="96" rx="16" fill="${PANT}"/>`+T(22,134,'codo pegado','fill="var(--mute)" font-size="10"')+
   `<rect x="44" y="92" width="120" height="22" rx="11" fill="${SK}"/><circle cx="48" cy="103" r="13" fill="${SKD}"/>`+
   `<rect x="160" y="88" width="30" height="28" rx="10" fill="${SK}"/><rect x="164" y="84" width="22" height="8" rx="3" fill="${SKD}"/>`+
   `<rect x="166" y="116" width="18" height="10" rx="2" fill="#7cc4e8"/><rect x="160" y="124" width="30" height="30" rx="6" fill="#7cc4e8" opacity=".85"/>`+
   T(96,60,'palma abajo,','font-weight="700"')+T(96,74,'muñeca recta','font-weight="700"')+T(8,14,'Sube doblando el codo a 90° y aguanta 3 s.','fill="var(--mute)" font-size="10"'))},
 hueso(){return svg(
   `<path d="M24 64 L110 92" stroke="${SK}" stroke-width="26" stroke-linecap="round"/><path d="M110 92 L220 92" stroke="${SK}" stroke-width="22" stroke-linecap="round"/>`+
   `<circle cx="112" cy="104" r="9" fill="${SKD}"/><circle cx="112" cy="104" r="16" fill="none" stroke="${RED}" stroke-width="2.5" stroke-dasharray="4 3"/>`+
   `<ellipse cx="126" cy="128" rx="16" ry="9" fill="${SKD}" transform="rotate(-30 126 128)"/>`+
   T(132,140,'aprieta aquí','fill="'+RED+'" font-weight="700"')+T(132,153,'y 1 dedo más abajo','fill="'+RED+'" font-weight="700"')+
   T(8,22,'Bulto de la parte interna del codo','font-weight="700"')+T(8,38,'(el lado que mira a tu cuerpo).'))}
};
return (k,bil)=>D[k]?D[k](bil):'';
})();
