// ===== Stanze (poligonali), pareti e prospetti. Misure di parete in cm, stanze in unità del disegno (y a schermo) =====
let STANZE=[],POLY=null,VTX=[],KU=1,nst=1,EDITST=null,EDSEL=-1,EDDRAG=null,PMODE=false,BOXPOS={};
const $=id=>document.getElementById(id);
const uid=()=>Date.now()*1000+Math.floor(Math.random()*1000);
const pxu=()=>{const m=svg.getScreenCTM();return m?1/m.a:1}; // unità del disegno per pixel
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function aggancia(p){let best=null,d=22*pxu();VTX.forEach(v=>{const q=dist(v,p);if(q<d){d=q;best=v}});return best?{x:best.x,y:best.y}:{x:p.x,y:p.y}}
function dentro(p,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c}return c}
function lati(St){return St.pts.map((a,i)=>{const b=St.pts[(i+1)%St.pts.length];return{a,b,lung:+(dist(a,b)*KU).toFixed(2)}})}
const largh=(St,i)=>Math.round(dist(St.pts[i],St.pts[(i+1)%St.pts.length])*KU*100);
const area2=P=>P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p.x*q.y-q.x*p.y},0);
// proiezione di un punto su un lato: t = 0..1 lungo a→b, d = distanza
function proietta(p,l){const ax=l.b.x-l.a.x,ay=l.b.y-l.a.y,L2=ax*ax+ay*ay||1,t=Math.max(0,Math.min(1,((p.x-l.a.x)*ax+(p.y-l.a.y)*ay)/L2));return{t,d:Math.hypot(p.x-l.a.x-ax*t,p.y-l.a.y-ay*t)}}
function latoVicino(St,p){let r=null;lati(St).forEach((l,i)=>{const q=proietta(p,l);if(!r||q.d<r.d)r={St,i,d:q.d,t:q.t}});return r}
// stanza che contiene il punto; tolleranza 30 cm per i punti messi proprio sul muro
function stanzaAt(p){const s=STANZE.find(S=>dentro(p,S.pts));if(s)return s;let b=null;STANZE.forEach(S=>{const q=latoVicino(S,p);if(q.d*KU<.3&&(!b||q.d<b.d))b=q});return b&&b.St}
function baricentro(St){const P=St.pts,A=area2(P);let x=0,y=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length],c=p.x*q.y-q.x*p.y;x+=(p.x+q.x)*c;y+=(p.y+q.y)*c});
  const c=A?{x:x/(3*A),y:y/(3*A)}:P[0];if(dentro(c,P))return c;return (RLAB||[]).find(r=>dentro(r,P))||c}
// Vista dall'interno: true se l'estremo b del lato sta a SINISTRA di chi guarda la parete
const giraPar=St=>area2(St.pts)<0;

// ----- dati delle pareti -----
function altezzaStanza(St){const t=TXT.find(t=>/ht\s*=?\s*[\d.,]+/i.test(t.t)&&dentro(t,St.pts));if(t){const v=parseFloat(t.t.match(/([\d.,]+)/)[1].replace(',','.'));if(v>1.5&&v<10)return Math.round(v*100);if(v>150&&v<1000)return Math.round(v)}return 270}
function normalizza(St){if(!St.H)St.H=altezzaStanza(St);const v=St.pw||{};St.pw=St.pts.map((_,i)=>{const D=v[i]||{H:St.H,el:[]};if(!D.id)D.id=uid();if(!D.H)D.H=St.H;D.el=D.el||[];return D});return St}
const pareteDati=(St,i)=>St.pw[i];
const TIPI={porta:{n:'🚪 Porta',s:'Porta',col:'#60a5fa'},finestra:{n:'🪟 Finestra',s:'Finestra',col:'#38bdf8'},trave:{n:'▬ Trave',s:'Trave',col:'#f59e0b'},pilastro:{n:'▮ Pilastro',s:'Pilastro',col:'#a78bfa'},
  s503:{n:'503',s:'503',col:'#e8590c',box:1,cap:3},s504:{n:'504',s:'504',col:'#e8590c',box:1,cap:4},s506:{n:'506',s:'506',col:'#e8590c',box:1,cap:7}};
// misure esterne BTicino 503E, 504E, 506L (cm). Modificabili per lavoro da «Dati del lavoro»
const SCAT0={marca:'BTicino 503E / 504E / 506L',s503:[10.8,7.4],s504:[13.5,7.4],s506:[18.4,9]};
const misScat=t=>((LAV&&LAV.scat)||SCAT0)[t];
// moduli di ogni frutto (indicativi: si cambiano toccando il frutto)
const MOD={interr:1,interr2:1,deviat:1,invert:1,pulsante:1,tirante:1,dimmer:1,tapp:1,presa16:1,presa:1,schuko:2,usb:1,pcom:1,pded:2,tv:1,sat:1,dati:1,tel:1,pcamp:1,segnap:2,termo:2,crono:3};
const modDi=it=>it.m||MOD[it.t]||1;
const frutti=e=>items.filter(i=>i.box===e.id);
const modUsati=e=>frutti(e).reduce((s,i)=>s+modDi(i),0);
function geoBox(St,i,e){const l=lati(St)[i],L=dist(l.a,l.b)||1,f=giraPar(St),o=f?l.b:l.a,s=f?-1:1,ux=(l.b.x-l.a.x)/L,uy=(l.b.y-l.a.y)/L,d=(e.x+e.w/2)/100/KU;
  return{x:o.x+s*ux*d,y:o.y+s*uy*d,ux:s*ux,uy:s*uy,nx:-s*uy,ny:s*ux,St,i,e}}
// le scatole comandano: i frutti seguono posizione e quota della loro scatola
function sincScatole(){BOXPOS={};STANZE.forEach(St=>St.pw&&St.pw.forEach((D,i)=>D.el.forEach(e=>{if(TIPI[e.t].box)BOXPOS[e.id]=geoBox(St,i,e)})));
  let sciolti=0;items.forEach(i=>{if(!i.box)return;const B=BOXPOS[i.box];if(!B){delete i.box;i.x=rnd(i.x+sciolti++*26*S);return} // scatola eliminata: i frutti restano in pianta, affiancati
    i.x=rnd(B.x);i.y=rnd(B.y);i.h=Math.round(B.e.y+B.e.h/2)})}
// posizione di disegno: i frutti dello stesso gruppo si affiancano (file da 3), staccati dal muro verso l'interno. s = unità disegno per unità simbolo
function pos(i,s=S){const B=i.box&&BOXPOS[i.box];if(!B&&i.mx==null)return i;const F=gruppo(i),k=F.indexOf(i),r=Math.floor(k/3),n=k%3-(Math.min(3,F.length-r*3)-1)/2,o=((B?20:16)+r*24)*s,V=B||{x:i.x,y:i.y,nx:i.mx,ny:i.my,ux:i.my,uy:-i.mx};return{x:V.x+V.ux*n*24*s+V.nx*o,y:V.y+V.uy*n*24*s+V.ny*o}}
// il simbolo guarda la stanza, con il piede verso il muro; le scritte restano sempre dritte
const angolo=(nx,ny)=>Math.round(Math.atan2(nx,-ny)*180/Math.PI);
const angItem=i=>{const B=i.box&&BOXPOS[i.box];return B?angolo(B.nx,B.ny):i.mx!=null?angolo(i.mx,i.my):0};
const simb=(t,a)=>a?`<g transform="rotate(${a})">${T[t].d.replace(/<text y="(-?[\d.]+)"/g,(m,y)=>`<text transform="rotate(${-a} 0 ${y-2.5})" y="${y}"`)}</g>`:T[t].d;

// ----- disegno di una stanza nuova -----
const polyBar=document.createElement('div');polyBar.id='polybar';polyBar.style.display='none';$('stage').appendChild(polyBar);
function polyUI(){if(POLY&&POLY.naming)return;$('stz').classList.toggle('on',!!POLY);
  if(EDITST){polyBar.style.display='flex';polyBar.innerHTML=`<span>✏ <b>${esc(EDITST.nome)}</b>: trascina gli angoli, tocca ＋ per aggiungerne uno</span><button id="pb-z">↶</button><button id="pb-r">Nome</button><button id="pb-d" ${EDSEL<0||EDITST.pts.length<4?'disabled':''}>🗑 Angolo</button><button id="pb-f">✓ Fine</button>`;
    $('pb-z').onclick=()=>annulla();$('pb-f').onclick=()=>modificaStanza(null);$('pb-d').onclick=()=>rimuoviAngolo(EDITST,EDSEL);
    $('pb-r').onclick=async()=>{const n=await scrivi('Nome della stanza',EDITST.nome);if(n){snap();EDITST.nome=n;aggiorna()}};return}
  if(!POLY){polyBar.style.display='none';return}
  polyBar.style.display='flex';
  polyBar.innerHTML=`<span>🧱 Tocca gli angoli della stanza (${POLY.pts.length})</span><button id="pb-u">↶ Punto</button><button id="pb-ok" ${POLY.pts.length<3?'disabled':''}>✓ Chiudi</button><button id="pb-x">✕</button>`;
  $('pb-u').onclick=()=>{POLY.pts.pop();disegnaStanze()};$('pb-ok').onclick=chiudiPoly;$('pb-x').onclick=()=>{POLY=null;disegnaStanze()}}
function modo(m){ // una sola modalità alla volta: stanza, pareti, collega, modifica
  POLY=m==='stanza'?{pts:[]}:null;PMODE=m==='pareti';COLL=m==='collega';if(m!=='modifica'){EDITST=null;EDSEL=-1}
  linkFrom=null;armed=null;AGG=false;document.body.classList.remove('cat');document.body.classList.toggle('mod',!!m);chip.style.display='none';$('pmod').classList.toggle('on',PMODE);$('colb').classList.toggle('on',COLL);polyUI();disegnaStanze();draw()}
$('stz').onclick=()=>modo(POLY?null:'stanza');
$('colb').onclick=()=>modo(COLL?null:'collega');
$('pmod').onclick=()=>{if(!STANZE.length){flash('Prima disegna le stanze con 🧱 Stanza');return}modo(PMODE?null:'pareti');if(PMODE)flash('Tocca una parete per aprirla')};
// quota di sovrapposizione (0..1) rispetto alla più piccola delle due: due stanze confinanti danno circa 0
function sovrapp(A,B){const X=A.map(p=>p.x),Y=A.map(p=>p.y),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0,h=Math.max(...Y)-y0,N=40;let n=0;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const p={x:x0+(i+.5)*w/N,y:y0+(j+.5)*h/N};if(dentro(p,A)&&dentro(p,B))n++}
  return n*w*h/N/N/(Math.min(Math.abs(area2(A)),Math.abs(area2(B)))/2||1)}
const doppiaDi=(P,no)=>STANZE.filter(s=>s!==no).map(s=>({s,q:sovrapp(P,s.pts)})).filter(o=>o.q>.15).sort((a,b)=>b.q-a.q).map(o=>o.s)[0];
// true = si può continuare
async function avvisoDoppia(){const L=POLY,S=!L.ok&&L.pts.length>2&&doppiaDi(L.pts);if(!S)return true;L.naming=1;
  const c=await chiedi('Qui c\'è già una stanza',`Stai disegnando sopra «${S.nome}». Due stanze nello stesso posto creano pareti doppie e scatole contate due volte.`,[['✏ Modifica «'+S.nome+'»','mod','on'],['Annulla il disegno',null],['Creala lo stesso','si']]);
  if(POLY!==L)return false;L.naming=0;if(c==='si'){L.ok=1;return true}
  if(c==='mod')modificaStanza(S);else{POLY={pts:[]};disegnaStanze()}return false}
function tapPoly(p){if(POLY.naming)return;const q=aggancia(p);
  // si chiude solo se il primo punto è davvero il più vicino al tocco: le rientranze piccole hanno angoli a pochi cm
  const d0=POLY.pts.length>=3?dist(p,POLY.pts[0]):1e99;if(d0<22*pxu()&&d0<=dist(p,q)+1e-9){chiudiPoly();return}
  if(POLY.pts.length&&dist(q,POLY.pts[POLY.pts.length-1])<1e-6)return;
  POLY.pts.push(q);disegnaStanze();if(POLY.pts.length>2)avvisoDoppia()}
async function chiudiPoly(){if(POLY.naming)return;const P=POLY.pts;if(P.length<3||!await avvisoDoppia())return;const L=(RLAB||[]).find(r=>dentro(r,P));if(L){salvaStanza(P,L.n);return}
  POLY.naming=1;polyBar.innerHTML=`<span>Nome stanza:</span><input id="pb-n" value="Stanza ${nst}" style="width:150px"><button id="pb-s">✓ Salva</button><button id="pb-x">✕</button>`;
  const i=$('pb-n');i.focus();i.select();const ok=()=>salvaStanza(P,i.value.trim()||('Stanza '+nst));$('pb-s').onclick=ok;i.onkeydown=e=>{if(e.key==='Enter')ok()};
  $('pb-x').onclick=()=>{POLY=null;disegnaStanze()}}
function salvaStanza(P,nome){snap();const base=nome;for(let n=2;STANZE.some(s=>s.nome===nome);n++)nome=base+' ('+n+')';STANZE.push(normalizza({id:nst++,nome,pts:P.map(p=>({x:p.x,y:p.y}))}));const N=STANZE[STANZE.length-1];assorbi(N);const na=mettiProposte(N);POLY={pts:[]};aggiorna();flash(`Stanza "${nome}": ${P.length} pareti${na?`, ${na} ${na>1?'aperture lette':'apertura letta'} dal disegno`:''}. Puoi disegnare la prossima`)}
const aggiorna=()=>{draw();disegnaStanze()};

// ----- modifica degli angoli -----
function modificaStanza(St){if(!St){modo(null);return}modo('modifica');EDITST=St;EDSEL=-1;disegnaStanze()}
const daA=(e,W,f)=>f?W-e.x-e.w:e.x; // distanza dall'estremo a (e viceversa)
function sistema(St){St.pw.forEach((D,i)=>{const W=largh(St,i);D.el.forEach(e=>{if(e.tutta){e.x=0;e.w=W}e.w=Math.min(e.w,W);e.x=Math.max(0,Math.min(e.x,W-e.w))})})}
function aggiungiAngolo(St,i){snap();const f=giraPar(St),W=largh(St,i),l=lati(St)[i],m={x:(l.a.x+l.b.x)/2,y:(l.a.y+l.b.y)/2},D=St.pw[i],h=W/2,A=[],B=[];
  D.el.forEach(e=>{const a=daA(e,W,f);if(a+e.w/2<h)A.push([e,a]);else B.push([e,a-h])});
  const metti=(X)=>X.map(([e,a])=>{e.w=Math.min(e.w,h);e.x=Math.max(0,Math.min(h-e.w,f?h-a-e.w:a));return e});
  St.pts.splice(i+1,0,m);D.el=metti(A);St.pw.splice(i+1,0,{id:uid(),H:D.H,solo:D.solo,el:metti(B)});EDSEL=i+1;aggiorna()}
function rimuoviAngolo(St,j){if(St.pts.length<4||j<0)return;snap();const n=St.pts.length,p=(j-1+n)%n,f=giraPar(St),W1=largh(St,p),W2=largh(St,j),A=St.pw[p].el.map(e=>[e,daA(e,W1,f)]),B=St.pw[j].el.map(e=>[e,daA(e,W2,f)+W1]);
  const D=St.pw[p];St.pts.splice(j,1);St.pw.splice(j,1);const i=St.pw.indexOf(D),W=largh(St,i);
  D.el=[...A,...B].map(([e,a])=>{e.w=Math.min(e.w,W);e.x=Math.max(0,Math.min(W-e.w,f?W-a-e.w:a));return e});EDSEL=-1;sistema(St);aggiorna()}
// intercetta i tocchi sulle maniglie prima dello spostamento vista; restituisce true se il tocco è stato usato
function presaMan(e){if(!EDITST)return false;const p=pt(e),r=24*pxu();let j=-1,d=r;EDITST.pts.forEach((v,i)=>{const q=dist(v,p);if(q<d){d=q;j=i}});
  if(j>=0){snap();EDSEL=j;EDDRAG={j,id:e.pointerId};disegnaStanze();return true}
  let m=-1;d=r;lati(EDITST).forEach((l,i)=>{if(dist(l.a,l.b)<50*pxu())return;const q=dist({x:(l.a.x+l.b.x)/2,y:(l.a.y+l.b.y)/2},p);if(q<d){d=q;m=i}});
  if(m>=0){aggiungiAngolo(EDITST,m);EDDRAG={j:m+1,id:e.pointerId};return true}return false}
function muoviMan(e){if(!EDDRAG||EDDRAG.id!==e.pointerId)return false;EDITST.pts[EDDRAG.j]=aggancia(pt(e));disegnaStanze();return true}
function lasciaMan(e){if(!EDDRAG||EDDRAG.id!==e.pointerId)return false;EDDRAG=null;sistema(EDITST);aggiorna();return true}

function disegnaStanze(){let g=$('stanze');if(!g){g=document.createElementNS(NS,'g');g.id='stanze';g.style.pointerEvents='none';svg.insertBefore(g,syms)}
  const k=pxu(),fs=13*k,r=6*k;let h='';
  STANZE.forEach(St=>{h+=`<polygon points="${St.pts.map(p=>p.x+','+p.y).join(' ')}" fill="rgba(34,197,94,.10)" stroke="#22c55e" stroke-width="${3*k}" stroke-linejoin="round"/>`;
    lati(St).forEach(l=>{const m={x:(l.a.x+l.b.x)/2,y:(l.a.y+l.b.y)/2};
      if(PMODE)h+=`<line x1="${l.a.x}" y1="${l.a.y}" x2="${l.b.x}" y2="${l.b.y}" stroke="#22c55e" stroke-width="${7*k}" stroke-opacity=".45" stroke-linecap="round"/>`;
      if(EDITST!==St&&dist(l.a,l.b)>34*k)h+=`<text x="${m.x}" y="${m.y}" font-size="${fs}" class="mis" stroke-width="${3*k}">${l.lung}</text>`})});
  if(EDITST){const P=EDITST.pts;lati(EDITST).forEach(l=>{const m={x:(l.a.x+l.b.x)/2,y:(l.a.y+l.b.y)/2},L=dist(l.a,l.b);if(L>50*k)h+=`<circle cx="${m.x}" cy="${m.y}" r="${r*1.3}" fill="#14171d" stroke="#22c55e" stroke-width="${1.5*k}"/><path d="M${m.x-4*k} ${m.y}H${m.x+4*k}M${m.x} ${m.y-4*k}V${m.y+4*k}" stroke="#22c55e" stroke-width="${2*k}"/><text x="${m.x}" y="${m.y-14*k}" font-size="${fs}" class="mis" stroke-width="${3*k}">${l.lung}</text>`});
    P.forEach((p,i)=>h+=`<circle cx="${p.x}" cy="${p.y}" r="${r*1.5}" fill="${i===EDSEL?'#e8590c':'#fff'}" stroke="#e8590c" stroke-width="${3*k}"/>`)}
  if(POLY&&POLY.pts.length){const P=POLY.pts;h+=`<polyline points="${P.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="#e8590c" stroke-width="${3*k}" stroke-dasharray="${6*k} ${4*k}"/>`;
    P.forEach((p,i)=>h+=`<circle cx="${p.x}" cy="${p.y}" r="${i?r:r*1.6}" fill="${i?'#e8590c':'#fff'}" stroke="#e8590c" stroke-width="${2*k}"/>`)}
  g.innerHTML=h;polyUI()}
let _aperte=new Set();
function elencoStanze(){const el=$('stzl');if(!el)return;const np=proposte().length;
  el.innerHTML=`<h3>Stanze (${STANZE.length})</h3>`+(STANZE.length?`<button id="pport" style="width:100%;margin-bottom:6px">🚪 Proponi porte e finestre dal disegno</button>${np?`<div class="hint" style="color:#f59e0b">${np} proposte da confermare <button id="pok" class="mini">✓ Tutte</button> <button id="pno" class="mini">✕ Togli</button></div>`:''}`:'<div class="hint">Premi 🧱 Stanza e tocca gli angoli: si agganciano da soli agli spigoli del disegno.</div>')+
  STANZE.map(St=>`<details data-std="${St.id}" ${_aperte.has(St.id)?'open':''}><summary><b>${esc(St.nome)}</b> · ${St.pts.length} pareti${(d=>d?`<br><span class="avv">⚠ sovrapposta a ${esc(d.nome)}</span>`:'')(doppiaDi(St.pts,St))}</summary><div class="fila">${lati(St).map((l,i)=>{const n=St.pw[i].el.length;return `<button class="mini" data-pw="${St.id}:${i}">P${i+1} · ${l.lung}${n?' · '+n+'●':''}</button>`}).join('')}</div><div class="fila"><button class="mini" data-est="${St.id}">✏ Modifica</button><button class="mini" data-dst="${St.id}">🗑 Elimina</button></div></details>`).join('');
  el.querySelectorAll('[data-std]').forEach(d=>d.ontoggle=()=>d.open?_aperte.add(+d.dataset.std):_aperte.delete(+d.dataset.std));
  const st=id=>STANZE.find(x=>x.id==id);
  el.querySelectorAll('[data-pw]').forEach(b=>b.onclick=()=>{const[a,i]=b.dataset.pw.split(':');apriPros(st(a),+i)});
  el.querySelectorAll('[data-est]').forEach(b=>b.onclick=()=>modificaStanza(st(b.dataset.est)));
  el.querySelectorAll('[data-dst]').forEach(b=>b.onclick=async()=>{const s=st(b.dataset.dst);if(await chiedi('Eliminare «'+s.nome+'»?','Si eliminano anche porte, finestre e scatole delle sue pareti. I frutti restano in pianta come punti singoli. Puoi tornare indietro con ↶ Annulla.',[['Elimina',1,'on'],['No',0]])){snap();STANZE=STANZE.filter(x=>x!==s);if(EDITST===s)modo(null);aggiorna()}});
  if($('pport'))$('pport').onclick=proponiAperture;
  if($('pok'))$('pok').onclick=()=>{snap();proposte().forEach(o=>delete o.e.prop);aggiorna()};
  if($('pno'))$('pno').onclick=()=>{snap();proposte().forEach(o=>o.D.el=o.D.el.filter(x=>x!==o.e));aggiorna()}}

// ----- porte e finestre proposte dalle quote del disegno (due numeri vicini: larghezza e altezza, es. 90 / 217) -----
const proposte=()=>STANZE.flatMap(St=>St.pw.flatMap((D,i)=>D.el.filter(e=>e.prop).map(e=>({St,D,i,e}))));
function quoteAperture(){const N=TXT.filter(t=>/^\d{2,3}$/.test(t.t)).map(t=>{const w=t.h*t.t.length*.35,a=(t.r||0)*Math.PI/180;return{v:+t.t,a,x:t.x+Math.cos(a)*w-Math.sin(a)*t.h*.5,y:t.y-Math.sin(a)*w-Math.cos(a)*t.h*.5}}),usati=new Set(),out=[];
  N.forEach(a=>{if(a.v<50||a.v>400)return;let b=null,d=.6/KU;N.forEach(c=>{if(c===a||usati.has(c)||c.v<140||c.v>320)return;const q=dist(a,c);if(q<d&&(c.y>a.y-.05/KU||c.x>a.x+.1/KU)){d=q;b=c}});
    if(!b||usati.has(a))return;usati.add(a);usati.add(b);out.push({w:a.v,h:b.v,a:a.a,x:(a.x+b.x)/2,y:(a.y+b.y)/2})});return out}
// centro del varco: dove si interrompono le linee del muro intorno alla quota (più preciso della scritta). In cm dall'estremo a
function varco(l,c,w){const L=dist(l.a,l.b),ux=(l.b.x-l.a.x)/L,uy=(l.b.y-l.a.y)/L,F={};
  SEG.forEach(s=>{const M=dist(s.a,s.b);if(Math.abs((s.b.x-s.a.x)*ux+(s.b.y-s.a.y)*uy)/M<.995)return;const o=((s.a.x-l.a.x)*-uy+(s.a.y-l.a.y)*ux)*KU;if(Math.abs(o)>.5)return;
    const t=[s.a,s.b].map(p=>((p.x-l.a.x)*ux+(p.y-l.a.y)*uy)*KU*100).sort((a,b)=>a-b),k=Math.round(o*50);(F[k]=F[k]||[]).push(t)});
  let b=null;Object.values(F).forEach(T=>{if(T.some(t=>t[0]<c-5&&t[1]>c+5))return;const a=Math.max(...T.map(t=>t[1]).filter(v=>v<=c+5)),z=Math.min(...T.map(t=>t[0]).filter(v=>v>=c-5)),g=z-a;
    if(isFinite(g)&&g>w-12&&g<w+30&&(!b||Math.abs(g-w)<Math.abs(b.g-w)))b={g,m:(a+z)/2}});return b?b.m:c}
// aperture lette dal disegno, con la posizione su ogni parete
function aperture(){const cand=[];
  quoteAperture().forEach(q=>{const porta=q.h>=195,max=porta?.95:1.4,L=[];
    STANZE.forEach(St=>lati(St).forEach((l,i)=>{const W=largh(St,i);if(W<q.w*.9)return;const an=Math.atan2(l.b.y-l.a.y,l.b.x-l.a.x);
      if(Math.abs(Math.cos(an+q.a))>.35)return; // la quota è scritta lungo l'asse dell'apertura: il muro è perpendicolare alla scritta
      const r=proietta(q,l);if(r.d*KU<=max&&r.t>0&&r.t<1)L.push({St,i,l,q,d:r.d,t:r.t,W,an})}));
    L.sort((a,b)=>a.d-b.d);if(!L.length)return;const due=[L[0]];
    // una porta interna si vede da tutte e due le stanze
    if(porta){const s=L.find(o=>o.St!==L[0].St&&Math.abs(Math.sin(o.an-L[0].an))<.1);if(s)due.push(s)}
    due.forEach(c=>{const w=Math.min(q.w,c.W),ax=Math.max(0,Math.min(c.W-w,varco(c.l,c.t*c.W,w)-w/2)),H=c.St.pw[c.i].H;
      cand.push({St:c.St,i:c.i,d:c.d,t:porta?'porta':'finestra',x:Math.round(giraPar(c.St)?c.W-ax-w:ax),y:porta?0:Math.max(0,Math.min(100,H-q.h)),w,h:Math.min(q.h,H)})})});
  return cand.sort((a,b)=>a.d-b.d)}
const apre=e=>e.t==='porta'||e.t==='finestra';
function mettiProposte(St){let n=0;aperture().forEach(c=>{if(St&&c.St!==St)return;const D=c.St.pw[c.i];if(D.el.some(e=>apre(e)&&e.x<c.x+c.w&&c.x<e.x+e.w))return;
  D.el.push({id:uid(),t:c.t,x:c.x,y:c.y,w:c.w,h:c.h,prop:1});n++});(St?[St]:STANZE).forEach(s=>s.ap=1);return n}
function proponiAperture(){if(!quoteAperture().length){flash('In questo disegno non trovo quote di porte e finestre (es. 90 / 217)');return}
  snap();const n=mettiProposte();aggiorna();flash(n?`${n} aperture proposte (in tratteggio nel prospetto): controllale e conferma`:'Nessuna nuova apertura da proporre')}
// apertura del disegno che corrisponde a una messa a mano ma in un altro punto o di un'altra misura
function daDisegno(St,i,e){if(!apre(e)||e.prop)return null;const c=aperture().filter(c=>c.St===St&&c.i===i&&c.t===e.t&&e.x<c.x+c.w&&c.x<e.x+e.w).sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x))[0];
  return c&&(Math.abs(c.x-e.x)>2||Math.abs(c.w-e.w)>2||Math.abs(c.h-e.h)>2)?c:null}

// ===== Prospetto della parete, vista dall'interno della stanza =====
let ULT={};try{ULT=JSON.parse(localStorage.getItem('electricus-ult')||'{}')}catch(_){}
const memo=e=>{ULT[e.t]={w:e.w,h:e.h,y:e.y};try{localStorage.setItem('electricus-ult',JSON.stringify(ULT))}catch(_){}};
const PROS=document.createElement('div');PROS.id='pros';
PROS.innerHTML=`<div class="riga"><button id="pr-prev">◀</button><b id="pr-tit"></b><button id="pr-next">▶</button><label>Altezza <input id="pr-h" type="number" inputmode="numeric"> cm</label><label><input id="pr-solo" type="checkbox"> solo questa parete</label><button id="pr-z">⤢ Tutta</button><button id="pr-u">↶ Annulla</button><button id="pr-x">✕ Chiudi</button></div>
<div id="pr-add" class="riga"></div><div id="pr-warn"></div><svg id="pr-svg"><g id="pr-g"></g></svg><div id="pr-form"></div>`;
document.body.appendChild(PROS);
$('pr-add').innerHTML=Object.entries(TIPI).map(([k,v])=>`<button data-add="${k}" style="border-color:${v.col}">＋ ${v.n}</button>`).join('')+'<button id="pr-cp">📋 Copia scatole</button><button id="pr-pa">Incolla</button><button id="pr-ca" class="on">🧲 Aggancio</button>';
let CALA=true; // calamita accesa
let PV=null,PCLIP=null,prDrag=null,GUIDA=null;const prsvg=$('pr-svg'),prg=$('pr-g'),PT2=new Map();
function tapParete(p){const c=STANZE.map(St=>({...latoVicino(St,p),in:dentro(p,St.pts)})).filter(o=>o.d<30*pxu()).sort((a,b)=>(b.in-a.in)||a.d-b.d)[0];
  if(c)apriPros(c.St,c.i);else flash('Nessuna parete qui: tocca vicino a un lato verde')}
function apriPros(St,i,selId=null){if(!St)return;if(!St.ap&&mettiProposte(St))aggiorna();PV={St,i,sel:selId,vb:null};PROS.style.display='flex';rp()}
const vaiPar=d=>{const n=PV.St.pts.length;PV.i=(PV.i+d+n)%n;PV.sel=null;PV.arm=null;PV.vb=null;rp()};
// ▶ porta alla parete che si vede a destra
$('pr-prev').onclick=()=>vaiPar(giraPar(PV.St)?1:-1);$('pr-next').onclick=()=>vaiPar(giraPar(PV.St)?-1:1);
$('pr-x').onclick=()=>{PROS.style.display='none';PV=null;aggiorna()};
$('pr-u').onclick=()=>annulla();$('pr-z').onclick=()=>{PV.vb=null;rp(1)};
const PD=()=>pareteDati(PV.St,PV.i),LW=()=>largh(PV.St,PV.i);
function cambiaH(D,v){D.H=v;D.el.forEach(x=>{if(x.t==='trave')x.y=v-x.h;if(x.t==='pilastro')x.h=v})}
$('pr-h').onfocus=()=>snap();
$('pr-h').oninput=e=>{const v=+e.target.value;if(!(v>=150&&v<=1000))return;if(PD().solo)cambiaH(PD(),v);else{PV.St.H=v;PV.St.pw.forEach(D=>{if(!D.solo)cambiaH(D,v)})}rp(1);salva()};
$('pr-solo').onchange=e=>{snap();const D=PD();D.solo=e.target.checked;if(!D.solo)cambiaH(D,PV.St.H);rp();salva()};
$('pr-ca').onclick=()=>{CALA=!CALA;$('pr-ca').classList.toggle('on',CALA)};
$('pr-add').onclick=e=>{const b=e.target.closest('[data-add]');if(!b)return;
  if(TIPI[b.dataset.add].box){PV.arm=PV.arm===b.dataset.add?null:b.dataset.add;PV.sel=null;rp();return} // le scatole si mettono premendo sulla parete
  PV.arm=null;snap();const t=b.dataset.add,T=TIPI[t],D=PD(),W=LW(),H=D.H,u=ULT[t]||{};let el;
  if(t==='porta')el={w:u.w||80,h:u.h||210,y:0};else if(t==='finestra')el={w:u.w||120,h:u.h||140,y:u.y!=null?u.y:90};
  else if(t==='trave')el={w:W,h:u.h||30,y:H-(u.h||30),x:0,tutta:1};else el={w:u.w||30,h:H,y:0};
  el.t=t;el.id=uid();el.w=Math.min(el.w,W);if(el.x==null)el.x=libero(D,el,W);D.el.push(el);PV.sel=el.id;dopo()};
// primo posto libero partendo dal centro, così due scatole non nascono una sull'altra
function libero(D,el,W){const c=(W-el.w)/2;for(let d=0;d<=W;d+=el.w+2)for(const s of[1,-1]){const x=c+s*d;if(x>=0&&x+el.w<=W&&!D.el.some(o=>o.t!=='trave'&&sov({...el,x},o)))return Math.round(x)}return Math.max(0,Math.round(c))}
const dopo=soloDis=>{sincScatole();rp(soloDis);salva()};
const sov=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
// ----- calamite: posizione dell'asse (cx,cy) agganciata alle scatole vicine, alle quote abituali e alla parete -----
const QUOTE=[30,45,90,110,120];
function calamita(el,cx,cy,k){const D=PD(),W=LW(),H=D.H,t=9*k,B=D.el.filter(o=>o!==el&&TIPI[o.t].box).map(o=>({x:o.x+o.w/2,y:o.y+o.h/2,w:o.w,h:o.h})),A=D.el.filter(o=>o.t==='porta'||o.t==='finestra'),lim=()=>{cx=Math.max(el.w/2,Math.min(W-el.w/2,cx));cy=Math.max(el.h/2,Math.min(H-el.h/2,cy))};
  cx=Math.round(cx);cy=Math.round(cy);const G={};lim();if(!CALA)return{cx,cy,G};
  // peso basso = vince a parità di distanza
  const scegli=(C,v,ok)=>{let b=null;C.forEach(c=>{const d=Math.abs(c.v-v);if(d<=t&&(!ok||ok(c.v))){const p=d+c.p*k;if(!b||p<b.q)b={...c,q:p}}});return b};
  const Y=[];B.forEach(o=>Y.push({v:o.y,p:0,n:'stessa altezza',da:o.x}));
  PV.St.pw.forEach(P=>{if(P!==D)P.el.forEach(o=>{if(TIPI[o.t].box)Y.push({v:o.y+o.h/2,p:2,n:'come le altre pareti'})})});QUOTE.forEach(q=>Y.push({v:q,p:3,n:'quota abituale'}));
  const y=scegli(Y.filter(c=>c.v>=el.h/2&&c.v<=H-el.h/2),cy);if(y){cy=y.v;G.y=y}
  const X=[];B.forEach(o=>{X.push({v:o.x,p:0,n:'stessa mezzeria',da:o.y});if(Math.abs(o.y-cy)<(o.h+el.h)/2)[-1,1].forEach(s=>X.push({v:o.x+s*(o.w+el.w)/2,p:1,n:'affiancata',da:o.y}));X.push({v:W-o.x,p:4,n:'simmetrica'})});
  const xs=[...new Set(B.map(o=>o.x))].sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++){const a=xs[i-1],b=xs[i];X.push({v:(a+b)/2,p:2,n:'a metà tra le due'},{v:b+(b-a),p:3,n:'stessa distanza'},{v:a-(b-a),p:3,n:'stessa distanza'})}
  A.forEach(a=>X.push({v:a.x+a.w/2,p:3,n:'centro '+TIPI[a.t].s.toLowerCase()}));
  const sx=Math.max(0,...A.filter(a=>a.x+a.w<=cx).map(a=>a.x+a.w)),dx=Math.min(W,...A.filter(a=>a.x>=cx).map(a=>a.x));X.push({v:(sx+dx)/2,p:3,n:sx||dx<W?'centro del tratto libero':'centro parete'});
  const x=scegli(X,cx,v=>v>=el.w/2-.01&&v<=W-el.w/2+.01&&!B.some(o=>Math.abs(o.x-v)<(o.w+el.w)/2-.1&&Math.abs(o.y-cy)<(o.h+el.h)/2-.1));if(x){cx=x.v;G.x=x}
  return{cx,cy,G}}
const copiaEl=e=>({...e,fr:frutti(e).map(i=>({t:i.t,m:i.m,note:i.note}))});
function incollaEl(c,dx=0){const D=PD(),W=LW(),{fr,...e}=JSON.parse(JSON.stringify(c));e.id=uid();delete e.prop;e.x=Math.max(0,Math.min(W-e.w,e.x+dx));D.el.push(e);(fr||[]).forEach(f=>items.push({id:nid++,t:f.t,x:0,y:0,h:'',note:f.note||'',m:f.m,box:e.id}));PV.sel=e.id}
$('pr-cp').onclick=()=>{const b=PD().el.filter(e=>TIPI[e.t].box);if(!b.length){flash2('Su questa parete non ci sono scatole');return}PCLIP=b.map(copiaEl);rp();flash2(`${b.length} scatole copiate: vai su un'altra parete e premi Incolla`)};
$('pr-pa').onclick=()=>{if(!PCLIP)return;snap();PCLIP.forEach(c=>incollaEl(c));dopo()};
const flash2=t=>{const w=$('pr-warn');w.textContent=t;w.style.color='#fde047'};
function avvisi(St,i){const D=pareteDati(St,i),W=largh(St,i),out=[],bad=new Set();
  D.el.forEach((e,n)=>{const T=TIPI[e.t];if(e.x<-.5||e.x+e.w>W+.5||e.y<-.5||e.y+e.h>D.H+.5){out.push(`${T.s} fuori dalla parete`);bad.add(e.id)}
    if(!T.box)return;const o=D.el.filter((x,m)=>x!==e&&sov(e,x)&&(!TIPI[x.t].box||m>n));if(o.length){out.push(`${T.s} sovrapposta a: ${o.map(x=>TIPI[x.t].s.toLowerCase()).join(', ')}`);bad.add(e.id);o.forEach(x=>TIPI[x.t].box&&bad.add(x.id))}
    if(modUsati(e)>T.cap){out.push(`${T.s}: ${modUsati(e)} moduli su ${T.cap}`);bad.add(e.id)}});return{out,bad}}
function rp(soloDisegno){if(!PV)return;const{St,i}=PV,D=PD(),W=LW(),H=D.H,n=St.pts.length,f=giraPar(St);
  $('pr-tit').textContent=`${St.nome} · Parete ${i+1} di ${n} · ${(W/100).toFixed(2)} m`;if(document.activeElement!==$('pr-h'))$('pr-h').value=H;$('pr-solo').checked=!!D.solo;$('pr-pa').disabled=!PCLIP;
  const sx=f?(i+1)%n:(i-1+n)%n,dx=f?(i-1+n)%n:(i+1)%n,m=45,vb=PV.vb||[-m,-H-m,W+2*m,H+2*m+30];prsvg.setAttribute('viewBox',vb.join(' '));
  const M=prsvg.getScreenCTM(),k=M&&M.a?1/M.a:1,fs=14*k;
  const tx=(x,y,t,c='#9ca3af',a='middle',z=1)=>`<text x="${x}" y="${y}" font-size="${fs*z}" fill="${c}" text-anchor="${a}" dominant-baseline="middle" pointer-events="none">${esc(t)}</text>`;
  let h=`<rect x="0" y="${-H}" width="${W}" height="${H}" fill="#1b2029" stroke="#9ca3af" stroke-width="${2*k}"/><line x1="${-m}" y1="0" x2="${W+m}" y2="0" stroke="#6b7280" stroke-width="${3*k}"/>`+
    tx(-8*k,-H/2,`◀ P${sx+1}`,undefined,'end')+tx(W+8*k,-H/2,`P${dx+1} ▶`,undefined,'start')+tx(W/2,16*k,W+' cm');
  // quote gialle: si toccano per scrivere la misura
  const quo=(q,x,y,v)=>`<g data-quo="${q}"><rect x="${x-24*k}" y="${y-17*k}" width="${48*k}" height="${34*k}" fill="transparent"/><rect x="${x-19*k}" y="${y-10*k}" width="${38*k}" height="${20*k}" rx="${5*k}" fill="#2a2f3a"/>${tx(x,y,v,'#fde047')}</g>`;
  document.querySelectorAll('#pr-add [data-add]').forEach(b=>b.classList.toggle('on',PV.arm===b.dataset.add));
  const A=avvisi(St,i);
  [...D.el].sort((a,b)=>(TIPI[a.t].box?1:0)-(TIPI[b.t].box?1:0)).forEach(e=>{const T=TIPI[e.t],s=e.id===PV.sel,bad=A.bad.has(e.id),cx=e.x+e.w/2,cy=-(e.y+e.h/2);
    // area di tocco minima 40 px anche per le scatole piccole
    if(T.box){const q=Math.max(e.w,40*k),r=Math.max(e.h,40*k);h+=`<rect data-e="${e.id}" x="${cx-q/2}" y="${cy-r/2}" width="${q}" height="${r}" fill="transparent"/>`}
    h+=`<rect data-e="${e.id}" x="${e.x}" y="${-(e.y+e.h)}" width="${e.w}" height="${e.h}" fill="${T.col}" fill-opacity="${T.box?.9:.22}" stroke="${bad?'#ef4444':s?'#fff':T.col}" stroke-width="${(s||bad?3:1.5)*k}" ${e.prop?`stroke-dasharray="${6*k} ${4*k}"`:''}/>`;
    if(T.box){const F=frutti(e),u=e.w/T.cap;if(u/k>9&&F.length){let x=e.x;F.forEach(it=>{const w=u*modDi(it);h+=`<g pointer-events="none" transform="translate(${x+w/2} ${cy}) scale(${Math.min(w,e.h)/27})" style="color:#fff">${T_(it.t)}</g>`;x+=w})}
      h+=tx(cx,cy-e.h/2-9*k,T.n+(F.length?` · ${modUsati(e)}/${T.cap}M`:''),'#fdba74','middle',.8)}
    else h+=tx(cx,cy,e.t==='trave'?'trave h '+Math.round(e.y):Math.round(e.w)+'×'+Math.round(e.h)+(e.prop?' ?':''),'#e5e7eb','middle',.85);
    if(s){const qy=e.y+(T.box?e.h/2:0),qx=T.box?cx:e.x,c='#fde047';
      h+=`<path d="M0 ${-12*k}H${W}${qy>0?`M${qx} 0V${-qy}`:''}" fill="none" stroke="${c}" stroke-width="${k}" stroke-dasharray="${4*k}" pointer-events="none"/>`+quo('sx',qx/2,-12*k,Math.round(qx))+(qy>0?quo('terra',qx+20*k,-qy/2,Math.round(qy)):'');
      const qr=W-(T.box?qx:e.x+e.w);h+=quo('dx',W-qr/2,-12*k,Math.round(qr));
      if(T.box)[-1,1].forEach(v=>{const o=D.el.filter(o=>o!==e&&TIPI[o.t].box&&(o.x+o.w/2-cx)*v>1&&Math.abs(o.y+o.h/2-qy)<20).sort((a,b)=>(a.x-b.x)*v)[0];if(!o)return;const ox=o.x+o.w/2,yy=-qy+e.h/2+12*k;
        h+=`<path d="M${ox} ${yy}H${cx}M${ox} ${yy-4*k}v${8*k}M${cx} ${yy-4*k}v${8*k}" stroke="#22d3ee" stroke-width="${k}" pointer-events="none"/>`+tx((ox+cx)/2,yy+10*k,Math.round(Math.abs(ox-cx)*10)/10,'#22d3ee')})}});
  // dove il disegno mostra un'apertura messa a mano altrove
  if(!prDrag)D.el.forEach(e=>{const c=daDisegno(St,i,e);if(c)h+=`<rect x="${c.x}" y="${-c.y-c.h}" width="${c.w}" height="${c.h}" fill="none" stroke="#fbbf24" stroke-width="${2*k}" stroke-dasharray="${3*k} ${5*k}" pointer-events="none"/>`+tx(c.x+c.w/2,-c.y-c.h-10*k,'nel disegno è qui','#fbbf24','middle',.85)});
  if(GUIDA){const c='#22d3ee',L=(d)=>`<path d="${d}" stroke="${c}" stroke-width="${1.5*k}" fill="none" pointer-events="none"/>`;
    if(GUIDA.y)h+=L(`M0 ${-GUIDA.y.v}H${W}`)+tx(W-6*k,-GUIDA.y.v+12*k,`${GUIDA.y.n} · ${Math.round(GUIDA.y.v)}`,c,'end');
    if(GUIDA.x)h+=L(`M${GUIDA.x.v} 0V${-H}`)+tx(GUIDA.x.v,-H+12*k,GUIDA.x.n,c)}
  prg.innerHTML=h;const w=$('pr-warn');w.style.color='#fca5a5';w.textContent=A.out.map(t=>'⚠ '+t).join(' · ');if(!soloDisegno)form()}
const T_=k=>T[k].d;
function form(){const f=$('pr-form'),D=PD(),e=D.el.find(x=>x.id===PV.sel);
  if(PV.arm){f.innerHTML=`<div class="riga"><b style="color:#fdba74">Scatola ${TIPI[PV.arm].n}</b><span>Premi sulla parete dove va e, senza staccare il dito, trascinala: si aggancia ad altezza e mezzeria delle vicine</span></div>`;return}
  const nP=D.el.filter(x=>x.prop).length,fuori=e?[]:D.el.filter(x=>daDisegno(PV.St,PV.i,x));
  if(!e){f.innerHTML=(nP?`<div class="riga"><b style="color:#60a5fa">🚪 ${nP} ${nP>1?'aperture lette':'apertura letta'} dal disegno</b><button id="pr-si" class="on">✓ Conferma</button><button id="pr-no">✕ Togli</button></div>`:'')+(fuori.length?`<div class="riga"><b style="color:#fbbf24">⚠ ${fuori.map(x=>TIPI[x.t].s).join(', ')}: posizione diversa dal disegno</b><button id="pr-dis" class="on">📐 Metti come nel disegno</button></div>`:'')+`<div class="riga"><span class="hint">Scegli una scatola e premi sulla parete. Trascina un elemento per spostarlo, tocca una quota gialla per scriverla. Due dita per ingrandire.</span></div>`+htmlAlleg({w:D.id});legaAlleg(f,{w:D.id},()=>form());const fa=(q,fn)=>{if($(q))$(q).onclick=()=>{snap();fn();dopo()}};
    fa('pr-si',()=>D.el.forEach(x=>delete x.prop));fa('pr-no',()=>D.el=D.el.filter(x=>!x.prop));fa('pr-dis',()=>fuori.forEach(x=>{const c=daDisegno(PV.St,PV.i,x);if(c)Object.assign(x,{x:c.x,w:c.w,h:c.h})}));return}
  const T=TIPI[e.t],ch=(fld,vals)=>vals.map(v=>`<button class="mini" data-ch="${fld}:${v}">${v}</button>`).join(''),
   inp=(fld,lab,v)=>`<label>${lab} <input data-f="${fld}" type="number" inputmode="decimal" value="${Math.round(v*10)/10}"></label>`;let h=`<div class="riga"><b style="color:${T.col}">${T.n}</b>`;
  if(e.prop)h+=`<button id="pr-conf" class="on">✓ Conferma proposta</button>`;
  const cd=daDisegno(PV.St,PV.i,e);if(cd)h+=`<button id="pr-dd" class="on">📐 Come nel disegno</button>`;
  if(T.box)h+=inp('cx','asse da sx',e.x+e.w/2)+inp('cy','asse da terra',e.y+e.h/2)+ch('cy',[30,40,110,120]);
  else if(e.t==='porta')h+=inp('x','da sx',e.x)+inp('w','larg.',e.w)+ch('w',[60,70,80,90])+inp('h','alt.',e.h)+ch('h',[200,210,220]);
  else if(e.t==='finestra')h+=inp('x','da sx',e.x)+inp('w','larg.',e.w)+inp('h','alt.',e.h)+inp('y','davanzale',e.y)+ch('y',[0,90,100,110]);
  else if(e.t==='trave')h+=inp('x','da sx',e.x)+inp('w','lungh.',e.w)+inp('y','h da terra',e.y)+inp('h','spessore',e.h);
  else h+=inp('x','da sx',e.x)+inp('w','larg.',e.w);
  if(T.box)h+=`<button id="pr-dup">⧉ Duplica</button><button id="pr-al">≡ Allinea altezze</button>`;
  h+=`<button id="pr-del" style="margin-left:auto">🗑 Elimina</button></div>`;
  if(T.box){const F=frutti(e),rapidi=['presa16','presa','schuko','interr','deviat','invert','pulsante','tv','dati'];
    h+=`<div class="riga"><b>Frutti ${modUsati(e)}/${T.cap}M</b>${F.map(i=>`<span class="frutto"><button class="mini" data-mod="${i.id}" title="Cambia moduli" style="color:${T_c(i.t)}">${ico(i.t)} ${esc(SH[i.t]||i.t)} ${modDi(i)}M</button><button class="mini" data-fx="${i.id}">✕</button></span>`).join('')||'<span class="hint">vuota</span>'}</div>
    <div class="riga">${rapidi.map(k=>`<button class="mini" data-fr="${k}">＋ ${SH[k]}</button>`).join('')}<select id="pr-fr"><option value="">＋ altro…</option>${Object.keys(MOD).filter(k=>!rapidi.includes(k)).map(k=>`<option value="${k}">${T[k]?SH[k]||k:k}</option>`).join('')}</select><span class="hint">Tipo:</span>${Object.keys(TIPI).filter(k=>TIPI[k].box&&k!==e.t).map(k=>`<button class="mini" data-tipo="${k}">→ ${TIPI[k].n}</button>`).join('')}</div>`}
  f.innerHTML=h;let primo=true;
  const set=(fld,v,live)=>{if(v===''||v==null)return;v=+v;if(!isFinite(v))return;const H=D.H;if(primo){snap();primo=!live}
    if(fld==='cx')e.x=v-e.w/2;else if(fld==='cy')e.y=v-e.h/2;else e[fld]=v;
    if(e.t==='trave'){if(fld==='y')e.h=Math.max(1,H-e.y);if(fld==='h')e.y=H-e.h;if(fld==='x'||fld==='w')delete e.tutta}if(e.t==='pilastro')e.h=H;memo(e);dopo(live)};
  f.querySelectorAll('[data-f]').forEach(i=>{i.oninput=()=>set(i.dataset.f,i.value,1);i.onkeydown=k=>{if(k.key==='Enter')i.blur()}});
  f.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{const[a,v]=b.dataset.ch.split(':');set(a,v)});
  const su=(q,fn)=>f.querySelectorAll(q).forEach(b=>b.onclick=()=>{snap();fn(b);dopo()}),it=id=>items.find(i=>i.id==id);
  su('#pr-conf',()=>delete e.prop);su('#pr-dd',()=>Object.assign(e,{x:cd.x,w:cd.w,h:cd.h}));su('#pr-dup',()=>incollaEl(copiaEl(e),e.x+2*e.w+2<=LW()?e.w+2:-e.w-2));
  su('#pr-al',()=>{const y=e.y+e.h/2;D.el.forEach(x=>{if(TIPI[x.t].box)x.y=y-x.h/2})});
  su('#pr-del',()=>{items=items.filter(i=>i.box!==e.id);D.el=D.el.filter(x=>x!==e);PV.sel=null});
  su('[data-fr]',b=>nuovoFrutto(e,b.dataset.fr));su('[data-fx]',b=>items=items.filter(i=>i.id!=b.dataset.fx));
  su('[data-mod]',b=>{const x=it(b.dataset.mod);x.m=modDi(x)%3+1});
  su('[data-tipo]',b=>{const c=e.x+e.w/2,y=e.y+e.h/2;e.t=b.dataset.tipo;delete e.auto;[e.w,e.h]=misScat(e.t);e.x=c-e.w/2;e.y=y-e.h/2});
  if($('pr-fr'))$('pr-fr').onchange=x=>{if(x.target.value){snap();nuovoFrutto(e,x.target.value);dopo()}}}
const T_c=k=>T[k].c;
const nuovoFrutto=(e,t)=>{items.push({id:nid++,t,x:0,y:0,h:'',note:'',box:e.id});adatta(e)};
// porta un punto della pianta dentro una scatola della parete più vicina
function mettiInScatola(it){const St=stanzaAt(it);if(!St){flash('Prima disegna la stanza di questo punto con 🧱 Stanza');return}
  if(!MOD[it.t]){flash('Questo elemento non va in una scatola portafrutto');return}
  const q=latoVicino(St,it),W=largh(St,q.i),c=giraPar(St)?W*(1-q.t):W*q.t,D=St.pw[q.i],y=+it.h||(T[it.t].g==='comandi'?110:30);snap();
  let e=D.el.find(o=>TIPI[o.t].box&&Math.abs(o.x+o.w/2-c)<15&&Math.abs(o.y+o.h/2-y)<10&&modUsati(o)+modDi(it)<=TIPI[o.t].cap);
  if(!e){const[w,h]=misScat('s503');e={id:uid(),t:'s503',w,h,x:Math.max(0,Math.min(W-w,c-w/2)),y:y-h/2};D.el.push(e)}
  it.box=e.id;delete it.gr;delete it.mx;delete it.my;aggiorna();apriPros(St,q.i,e.id)}

// ----- tocchi nel prospetto: trascina elementi, sposta e ingrandisci la vista -----
const vbAtt=()=>{const v=prsvg.viewBox.baseVal;return[v.x,v.y,v.width,v.height]};
const puntoPr=(x,y)=>{const p=prsvg.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(prsvg.getScreenCTM().inverse())};
function zoomPr(x,y,f){const v=vbAtt(),p=puntoPr(x,y),W=LW(),w=v[2]*f;if(w<20||w>W*4+800)return;PV.vb=[p.x-(p.x-v[0])*f,p.y-(p.y-v[1])*f,w,v[3]*f];rp(1)}
prsvg.addEventListener('wheel',e=>{e.preventDefault();zoomPr(e.clientX,e.clientY,Math.exp(e.deltaY*.0015))},{passive:false});
prsvg.addEventListener('pointerdown',e=>{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();try{prsvg.setPointerCapture(e.pointerId)}catch(_){}
  PT2.set(e.pointerId,{x:e.clientX,y:e.clientY});if(PT2.size>1){if(prDrag&&prDrag.nuovo){const d=prDrag;prDrag=null;PD().el=PD().el.filter(x=>x!==d.el);hist.pop();PV.sel=null;PV.arm=d.el.t;GUIDA=null;sincScatole();rp();return} // due dita: era uno zoom
    if(prDrag&&prDrag.el&&prDrag.mv){prDrag=null;salva()}else prDrag=null;GUIDA=null;return}
  const r=e.target.closest('[data-e]'),D=PD(),qq=e.target.closest('[data-quo]');if(qq&&!PV.arm){prDrag={quo:qq.dataset.quo,x0:e.clientX,y0:e.clientY};return}
  if(PV.arm){const t=PV.arm,[w,h]=misScat(t),p=puntoPr(e.clientX,e.clientY);snap();const el={id:uid(),t,w,h,x:0,y:0};D.el.push(el);PV.arm=null;PV.sel=el.id;prDrag={el,nuovo:1,mv:1,x0:e.clientX,y0:e.clientY,ex:p.x-w/2,ey:-p.y-h/2,k:1/prsvg.getScreenCTM().a};muoviEl(e);return}
  if(!r){prDrag={vista:1,x0:e.clientX,y0:e.clientY};return}
  const el=D.el.find(x=>x.id==r.dataset.e);PV.sel=el.id;prDrag={el,x0:e.clientX,y0:e.clientY,ex:el.x,ey:el.y,k:1/prsvg.getScreenCTM().a};rp()});
prsvg.addEventListener('pointermove',e=>{if(!PT2.has(e.pointerId))return;const old=[...PT2.values()].map(p=>({...p}));PT2.set(e.pointerId,{x:e.clientX,y:e.clientY});const now=[...PT2.values()];
  const sposta=(dx,dy)=>{const v=vbAtt(),k=1/prsvg.getScreenCTM().a;PV.vb=[v[0]-dx*k,v[1]-dy*k,v[2],v[3]];rp(1)};
  if(now.length===2){const d0=dist(old[0],old[1]),d1=dist(now[0],now[1]);sposta((now[0].x+now[1].x-old[0].x-old[1].x)/2,(now[0].y+now[1].y-old[0].y-old[1].y)/2);if(d0>0&&d1>0)zoomPr((now[0].x+now[1].x)/2,(now[0].y+now[1].y)/2,d0/d1);return}
  if(!prDrag)return;if(!prDrag.mv){if(Math.hypot(e.clientX-prDrag.x0,e.clientY-prDrag.y0)<6)return;prDrag.mv=1;if(prDrag.el)snap()}
  if(prDrag.quo)return;if(prDrag.vista){sposta(e.clientX-old[0].x,e.clientY-old[0].y);return}
  muoviEl(e)});
function muoviEl(e){  const{el,k}=prDrag,D=PD(),W=LW(),B=TIPI[el.t].box;let x=Math.max(0,Math.min(W-el.w,Math.round(prDrag.ex+(e.clientX-prDrag.x0)*k))),y=el.y;
  if(B||el.t==='finestra')y=Math.max(0,Math.min(D.H-el.h,Math.round(prDrag.ey-(e.clientY-prDrag.y0)*k)));
  GUIDA=null;if(B){const c=calamita(el,prDrag.ex+(e.clientX-prDrag.x0)*k+el.w/2,prDrag.ey-(e.clientY-prDrag.y0)*k+el.h/2,k);x=c.cx-el.w/2;y=c.cy-el.h/2;GUIDA=c.G}
  if(el.t==='trave')delete el.tutta;el.x=x;el.y=y;sincScatole();rp(1)}
const prEnd=e=>{PT2.delete(e.pointerId);const d=prDrag;prDrag=null;GUIDA=null;if(!d||!PV)return;if(d.quo){if(!d.mv&&e.type==='pointerup')scriviQuota(d.quo);return}if(d.vista){if(!d.mv&&PV.sel){PV.sel=null;rp()}return}if(d.mv)memo(d.el);dopo()};
async function scriviQuota(q){const e=PD().el.find(x=>x.id===PV.sel);if(!e)return;const B=TIPI[e.t].box,W=LW(),mx=B?e.w/2:0,my=B?e.h/2:0,ora=q==='sx'?e.x+mx:q==='dx'?W-e.x-e.w+mx:e.y+my;
  const p=scrivi({sx:'Distanza da sinistra (cm)',dx:'Distanza da destra (cm)',terra:'Altezza da terra (cm)'}[q],String(Math.round(ora*10)/10)),i=DLG.querySelector('input');if(i){i.inputMode='decimal';i.select()}
  const t=await p;if(!t||!PV)return;const v=parseFloat(String(t).replace(',','.'));if(!isFinite(v)||v<0)return;snap();
  if(q==='terra')e.y=Math.max(0,Math.min(PD().H-e.h,v-my));else{const x=q==='sx'?v-mx:W-v-e.w+mx;e.x=Math.max(0,Math.min(W-e.w,x));delete e.tutta}memo(e);dopo()}
prsvg.addEventListener('pointerup',prEnd);prsvg.addEventListener('pointercancel',prEnd);window.addEventListener('resize',()=>PV&&rp(1));

// ===== Computo =====
const nomeStanza=i=>{const B=i.box&&BOXPOS[i.box];if(B)return B.St.nome;const p=dentroLoc(i),s=stanzaDi(i);if(s)return s.nome;const r=roomAt(p);return r?r.n:'Fuori stanza'};
function computo(){const nomi=[],tipi={},scat={};const add=(o,k,n)=>{if(!nomi.includes(n))nomi.push(n);(o[k]=o[k]||{tot:0,per:{}}).tot++;o[k].per[n]=(o[k].per[n]||0)+1};
  STANZE.forEach(s=>nomi.includes(s.nome)||nomi.push(s.nome));items.forEach(i=>add(tipi,i.t,nomeStanza(i)));Object.values(BOXPOS).forEach(B=>add(scat,B.e.t,B.St.nome));return{nomi,tipi,scat}}
