// ===== Inserimento: tavolozza fissa → tocco sul muro. Aggancio, scatole e collegamenti automatici =====
// Regole d'uso (tutto qui):
//  1. scegli un simbolo nella tavolozza: resta attivo finché non ne scegli un altro o premi la mano
//  2. tocca il muro: il punto si attacca alla parete, girato verso la stanza, alla sua quota abituale
//  3. tocca un punto già messo: il nuovo frutto entra nella stessa scatola
let armed=null,ALTRO='pulsante',AGG=false,ULTIMO=null,QH={},SEG=[];
const PAL=['presa16','schuko','presa','interr','deviat','invert','luce','applique','tv','dati'];
const LIBERI=new Set(['luce','faretto','led','emerg','wifi','fumo','allarme','aspir','rele','domot']); // a soffitto o senza parete
const aMuro=t=>!LIBERI.has(t);
const cm=v=>Math.round(v*KU*100);

// ----- muri letti dal disegno: servono anche se le stanze non sono ancora state disegnate -----
function leggiMuri(ents){SEG=[];const no=/test|quot|serram|infiss|arred|porte|finestr|retin|assi/i,add=(a,b)=>{if(a&&b&&isFinite(a.x)&&isFinite(b.x)&&Math.hypot(a.x-b.x,a.y-b.y)*KU>=.2)SEG.push({a:{x:a.x,y:-a.y},b:{x:b.x,y:-b.y}})};
  ents.forEach(e=>{if(no.test(e.layer||'')||!e.vertices)return;if(e.type==='LINE')add(e.vertices[0],e.vertices[1]);
    else if(e.type==='LWPOLYLINE'||e.type==='POLYLINE'){const v=e.vertices;for(let i=1;i<v.length;i++)add(v[i-1],v[i]);if(e.shape&&v.length>2)add(v[v.length-1],v[0])}})}
const lontano=()=>Math.max(46*pxu(),.5/KU);
function puntoSu(l,t){return{x:l.a.x+(l.b.x-l.a.x)*t,y:l.a.y+(l.b.y-l.a.y)*t}}
// c'è un'altra faccia parallela entro lo spessore di un muro, da quel lato?
function facciaOltre(l,q,nx,ny){const L=dist(l.a,l.b);return SEG.some(s=>{if(s===l)return false;const M=dist(s.a,s.b),c=Math.abs(((s.b.x-s.a.x)*(l.b.x-l.a.x)+(s.b.y-s.a.y)*(l.b.y-l.a.y))/(L*M));if(c<.98)return false;
  const r=proietta(q,s),z=puntoSu(s,r.t),d=(z.x-q.x)*nx+(z.y-q.y)*ny;return d*KU>.03&&d*KU<.45&&Math.abs(r.d-d)*KU<.05})}
// aggancio alla parete: punto sul muro, normale verso la stanza, distanza dagli estremi in cm
// preciso = trascinamento: basta superare la metà del muro per passare dall'altra parte; col tocco si tollera l'errore del dito
function muro(p,max=lontano(),preciso=false){const inSt=St=>{const q=latoVicino(St,p);if(q.d>max)return null;const W=largh(St,q.i),c=Math.round(giraPar(St)?W*(1-q.t):W*q.t),g=geoBox(St,q.i,{x:c,w:0});return{x:g.x,y:g.y,nx:g.nx,ny:g.ny,St,i:q.i,c,W}},D=dentroA(p),v=D||stanzaAt(p);
  if(D||(v&&!preciso&&latoVicino(v,p).d<=14*pxu()))return inSt(v);
  let b=null;SEG.forEach(l=>{const r=proietta(p,l);if(r.d<=max&&(!b||r.d<b.r.d))b={l,r}});if(!b)return v?inSt(v):null;
  const{l,r}=b,q=puntoSu(l,r.t),L=dist(l.a,l.b);let nx=-(l.b.y-l.a.y)/L,ny=(l.b.x-l.a.x)/L;if((p.x-q.x)*nx+(p.y-q.y)*ny<0){nx=-nx;ny=-ny}
  if(facciaOltre(l,q,nx,ny)&&!facciaOltre(l,q,-nx,-ny)){nx=-nx;ny=-ny} // tocco dentro lo spessore del muro
  const ds=dentroA({x:q.x-nx*.1/KU,y:q.y-ny*.1/KU});if(ds&&facciaOltre(l,q,nx,ny)){const m=inSt(ds);if(m)return m} // nello spessore, ma più vicino alla stanza
  const di=dentroA({x:q.x+nx*.1/KU,y:q.y+ny*.1/KU});if(di){const m=inSt(di);if(m&&m.nx*nx+m.ny*ny>.7)return m}
  const W=cm(L);let c=Math.round(W*r.t);if((l.b.x-l.a.x)*-ny+(l.b.y-l.a.y)*nx>0)c=W-c;return{x:q.x,y:q.y,nx,ny,c,W}}

// ----- locale di un punto: stanza disegnata, altrimenti il nome sul disegno più vicino senza muri in mezzo -----
const dentroLoc=i=>i.mx!=null?{x:i.x+i.mx*.2/KU,y:i.y+i.my*.2/KU}:i;
// stanza disegnata a cui appartiene un punto: conta il lato del muro da cui guarda
const dentroA=p=>STANZE.find(s=>dentro(p,s.pts));
function stanzaDi(i){const p=dentroLoc(i);if(i.mx==null)return stanzaAt(p);const s=dentroA(p)||stanzaAt(p);if(!s||dentro(p,s.pts))return s;const g=geoBox(s,latoVicino(s,p).i,{x:0,w:0});return g.nx*i.mx+g.ny*i.my>.7?s:null}
const _taglia=(p,q,l)=>{const o=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);return o(p,q,l.a)*o(p,q,l.b)<0&&o(l.a,l.b,p)*o(l.a,l.b,q)<0};
function etichettaDi(p){let b=null,d=1e99;(RLAB||[]).forEach(l=>{const D=dist(l,p)*KU;if(D>=d||D>9)return;const q=D+3*SEG.reduce((n,s)=>n+(_taglia(p,l,s)?1:0),0);if(q<d){d=q;b=l}});return b}
function locKey(i){const B=i.box&&BOXPOS[i.box];if(B)return's'+B.St.id;const p=dentroLoc(i),St=stanzaDi(i);if(St)return's'+St.id;const r=roomAt(p);return r?'e'+r.n+r.x:null}

// ----- gruppi: frutti nella stessa scatola (stanza disegnata) o affiancati sul muro (senza stanza) -----
const gruppo=i=>i.box?items.filter(o=>o.box===i.box):i.gr?items.filter(o=>o.gr===i.gr&&!o.box):[i];
function adatta(e){if(!e.auto)return;const n=modUsati(e),t=n<=3?'s503':n<=4?'s504':'s506';if(t===e.t)return;const c=e.x+e.w/2,y=e.y+e.h/2,B=BOXPOS[e.id];e.t=t;[e.w,e.h]=misScat(t);e.x=c-e.w/2;e.y=y-e.h/2;
  if(B)e.x=Math.max(0,Math.min(largh(B.St,B.i)-e.w,e.x))}
function togliVuota(id){const B=BOXPOS[id];if(!B||!B.e.auto)return;if(frutti(B.e).length)adatta(B.e);else{const D=B.St.pw[B.i];D.el=D.el.filter(x=>x!==B.e)}}
// posto libero più vicino al tocco: salta porte, finestre e altre scatole
function postoVicino(D,el,W,c){const ok=x=>x>=0&&x+el.w<=W&&!D.el.some(o=>o.t!=='trave'&&sov({...el,x},o));for(let d=0;d<=W;d+=1)for(const s of[1,-1]){const x=c-el.w/2+s*d;if(ok(x))return Math.round(x*10)/10}return Math.max(0,Math.min(W-el.w,c-el.w/2))}
function nuovoPunto(t,o){const it={id:nid++,t,x:0,y:0,h:'',note:'',...o};it.x=rnd(it.x);it.y=rnd(it.y);items.push(it);return it}
function mettiMuro(t,M,h,vicino){
  if(M.St&&MOD[t]){const D=M.St.pw[M.i],[w,a]=misScat('s503');let e=vicino&&vicino.box&&BOXPOS[vicino.box]&&BOXPOS[vicino.box].e;
    if(!e){const z={x:M.c-w/2,w,y:(+h||0)-a/2,h:a};e=D.el.find(o=>TIPI[o.t].box&&sov(o,z))}
    const m=MOD[t];if(e&&modUsati(e)+m>(e.auto?7:TIPI[e.t].cap)){M={...M,c:e.x+e.w/2};h=e.y+e.h/2;e=null}
    if(!e){e={id:uid(),t:'s503',w,h:a,y:Math.max(0,(+h||0)-a/2),auto:1};e.x=postoVicino(D,e,M.W,M.c);D.el.push(e)}
    const it=nuovoPunto(t,{box:e.id});sincScatole();adatta(e);sincScatole();return it}
  let g=vicino&&!vicino.box&&vicino.gr?vicino:null;if(!g)g=items.find(o=>o.gr&&!o.box&&o.h===h&&dist(o,M)*KU<.12&&o.mx*M.nx+o.my*M.ny>.9);
  return g?nuovoPunto(t,{x:g.x,y:g.y,mx:g.mx,my:g.my,gr:g.gr,h:g.h}):nuovoPunto(t,{x:M.x,y:M.y,mx:rnd(M.nx),my:rnd(M.ny),gr:uid(),h})}
// quando si disegna una stanza, i punti già messi sui suoi muri entrano nelle scatole delle pareti
function assorbi(St){const visti=new Set();items.filter(i=>i.gr&&!i.box&&MOD[i.t]).forEach(i=>{if(i.box||visti.has(i.gr))return;visti.add(i.gr);const q=latoVicino(St,i);if(q.d*KU>.4)return;const W=largh(St,q.i),c=giraPar(St)?W*(1-q.t):W*q.t,g=geoBox(St,q.i,{x:c,w:0});if(g.nx*i.mx+g.ny*i.my<.7)return;
  const F=gruppo(i).filter(o=>MOD[o.t]),D=St.pw[q.i],n=F.reduce((s,o)=>s+modDi(o),0);if(n>7)return;const[w,h]=misScat('s503'),e={id:uid(),t:'s503',w,h,y:Math.max(0,(+i.h||0)-h/2),auto:1};e.x=postoVicino(D,e,W,c);D.el.push(e);F.forEach(o=>{o.box=e.id;delete o.gr;delete o.mx;delete o.my});sincScatole();adatta(e)});sincScatole()}

// ----- quota abituale: l'ultima usata per quel simbolo in quel tipo di locale -----
const QI={tv:30,sat:30,dati:30,tel:30,segnap:30,applique:180,termo:150,crono:150,citof:140,pcamp:110}; // valori di partenza, si cambiano dalla barra
const tipoLoc=p=>{const r=roomAt(p);return r?r.k:'_'};
const quotaDi=(t,p)=>{const q=QH[t+'|'+tipoLoc(p)];return q!=null?q:QI[t]!=null?QI[t]:G[T[t].g][2]};
function cambiaQuota(i,v){const B=i.box&&BOXPOS[i.box];if(B){B.e.y=Math.max(0,v-B.e.h/2);sincScatole()}else gruppo(i).forEach(o=>o.h=v);if(v!=='')gruppo(i).forEach(o=>QH[o.t+'|'+tipoLoc(dentroLoc(o))]=v)}

// ----- collegamenti automatici comando ↔ luce nello stesso locale -----
const legato=i=>links.some(l=>l.a===i.id||l.b===i.id);
const doppio=i=>i.t==='deviat'||i.t==='invert';
function collegaAuto(i){if(!needs(i)||i.t==='rele')return;const R=locKey(i);if(!R)return;
  const qui=items.filter(o=>o!==i&&needs(o)&&o.t!=='rele'&&okLink(i,o)&&locKey(o)===R),lega=o=>links.push({a:i.id,b:o.id}),liberi=qui.filter(o=>!legato(o));
  if(isCmd(i)){if(liberi.length){liberi.forEach(lega);return}
    if(doppio(i)){const c=[...items].reverse().find(o=>o!==i&&doppio(o)&&legato(o)&&locKey(o)===R);if(c)links.filter(l=>l.a===c.id||l.b===c.id).map(l=>items.find(o=>o.id===(l.a===c.id?l.b:l.a))).forEach(o=>o&&okLink(i,o)&&lega(o))}return}
  const dev=liberi.filter(doppio);if(dev.length){dev.forEach(lega);return}if(liberi.length){lega(liberi[0]);return}
  const u=ULTIMO&&items.find(o=>o.id===ULTIMO);if(u&&u.t===i.t&&locKey(u)===R)links.filter(l=>l.a===u.id||l.b===u.id).forEach(l=>links.push({a:i.id,b:l.a===u.id?l.b:l.a}))} // luci in serie: stesso comando

// ----- regole dei punti di comando: 1 = interruttore, 2 = due deviatori, 3 o più = due deviatori + invertitori -----
const COM=new Set(['interr','interr2','deviat','invert','dimmer']);
function circuitoDi(i){const v=new Set([i.id]);for(let n=-1;n!==v.size;){n=v.size;links.forEach(l=>{if(v.has(l.a)||v.has(l.b)){v.add(l.a);v.add(l.b)}})}return items.filter(o=>v.has(o.id))}
const conta=C=>nomiGr(C);
// tipi corretti per i comandi del circuito; i già deviatori restano agli estremi, l'ultimo arrivato va in mezzo
function tipiGiusti(C){const n=C.length,R=new Map(),p={dimmer:0,deviat:1,interr:2,interr2:2,invert:3};
  if(n===1)R.set(C[0],C[0].t==='invert'?'interr':C[0].t);else[...C].sort((a,b)=>p[a.t]-p[b.t]||a.id-b.id).forEach((c,k)=>R.set(c,k<2?(c.t==='dimmer'?'dimmer':'deviat'):'invert'));return R}
function erroreCirc(G){if(!G.some(isLoad))return null;const C=G.filter(i=>COM.has(i.t)),P=G.filter(i=>i.t==='pulsante'),R=G.some(i=>i.t==='rele');
  if(C.length&&(P.length||R))return{msg:'pulsanti e relè non si mescolano con interruttori e deviatori sulla stessa luce'};
  if(P.length&&!R)return{msg:'con i pulsanti serve un relè passo-passo collegato',lieve:1};
  if(!C.length)return null;const t=tipiGiusti(C),da=C.filter(c=>t.get(c)!==c.t);
  if(da.length)return{msg:`${C.length===1?'1 punto':C.length+' punti'} di comando: ora ${conta(C)}, ${C.length===1?'serve 1 interruttore':C.length===2?'servono 2 deviatori':`servono 2 deviatori + ${C.length-2} ${C.length>3?'invertitori':'invertitore'}`}`,fix:()=>da.forEach(c=>c.t=t.get(c)),n:C.length};
  if(C.length===1&&C[0].t==='deviat')return{msg:'c\'è un solo deviatore: manca il secondo (o basta un interruttore)',lieve:1};return null}
function erroriCirc(){const v=new Set(),L=circuiti(),out=[];items.forEach(i=>{if(!L[i.id]||v.has(i.id))return;const G=circuitoDi(i);G.forEach(o=>v.add(o.id));const e=erroreCirc(G);if(e)out.push({...e,let:L[i.id],ids:new Set(G.map(o=>o.id))})});return out}
// collegamento fatto a mano: se i comandi non tornano, propone la correzione
async function collega(a,b){const l={a:a.id,b:b.id},prima=erroreCirc(circuitoDi(a))||erroreCirc(circuitoDi(b));links.push(l);const e=erroreCirc(circuitoDi(a));draw();if(!e||e.lieve||(prima&&!prima.lieve&&!isCmd(a)&&!isCmd(b)))return;
  const via=()=>{links=links.filter(x=>x!==l);draw()};
  if(!e.fix){via();await chiedi('Collegamento non corretto','In questo circuito '+e.msg+'.',[['Ho capito',1,'on']]);return}
  const giusto=e.n===2?'2 deviatori':`2 deviatori + ${e.n-2} ${e.n>3?'invertitori':'invertitore'}`;
  if(await chiedi(`${e.n} punti di comando sulla stessa luce`,`Un interruttore comanda da un punto solo. Per accendere e spegnere da ${e.n} punti servono ${giusto}.`,[['✓ Usa '+giusto,1,'on'],['Non collegare',null]])){e.fix();draw();flash('Comandi sistemati: '+giusto)}else via()}

// ----- inserimento -----
// a soffitto: calamita sul centro stanza e sull'allineamento con le altre luci
function soffitto(p){const St=stanzaAt(p),k=pxu(),q={x:p.x,y:p.y};if(St){const b=baricentro(St);if(dist(b,p)<26*k)return{...b,centro:1}}
  items.forEach(o=>{if(aMuro(o.t))return;if(Math.abs(o.x-p.x)<9*k)q.x=o.x;if(Math.abs(o.y-p.y)<9*k)q.y=o.y});return q}
function centroLoc(p){const St=stanzaAt(p);if(St)return baricentro(St);const r=roomAt(p);if(!r)return p;return r.w?{x:r.x+r.w/2,y:r.y+r.h/2}:{x:r.x,y:r.y}}
function inserisci(A,p,vicino){snap();const made=[],N=A.parts.filter(o=>aMuro(o.t)).length;let g=vicino&&aMuro(vicino.t)?vicino:null,M=g?null:muro(p),n=0;
  if(g){const B=g.box&&BOXPOS[g.box];M=B?{St:B.St,i:B.i,W:largh(B.St,B.i),c:B.e.x+B.e.w/2}:g.mx!=null?{x:g.x,y:g.y,nx:g.mx,ny:g.my}:muro(p)}
  const loc=M&&M.nx!=null?{x:M.x+M.nx*.2/KU,y:M.y+M.ny*.2/KU}:p;
  A.parts.forEach(o=>{let it;const t=o.t;
    if(!aMuro(t)){const c=o.c?centroLoc(loc):soffitto(p);it=nuovoPunto(t,{x:c.x,y:c.y,h:A.h!=null&&!o.c?A.h:quotaDi(t,loc)})}
    else{const h=g&&!A.sep?g.h:A.h!=null?A.h:quotaDi(t,loc);
      if(!M)it=nuovoPunto(t,{x:p.x+n*24*S,y:p.y,h});
      else if(A.sep){const m=M.St?{...M,c:Math.max(5,Math.min(M.W-5,M.c+(n-(N-1)/2)*60))}:{...M,x:M.x-M.ny*(n-(N-1)/2)*.6/KU,y:M.y+M.nx*(n-(N-1)/2)*.6/KU};it=mettiMuro(t,m,h,null)}
      else{it=mettiMuro(t,M,h,g);g=it}n++}
    if(o.m)it.m=o.m;made.push(it)});
  sincScatole();made.forEach(i=>{collegaAuto(i);ULTIMO=i.id;const e=legato(i)&&erroreCirc(circuitoDi(i));if(e&&e.fix){e.fix();flash(`${e.n} punti di comando sulla stessa luce: ${e.n>2?'2 deviatori + '+(e.n-2)+(e.n>3?' invertitori':' invertitore'):'2 deviatori'}`)}});sel=made[made.length-1];draw();return made}

function arm(a){armed=a;AGG=false;if(a){sel=null;linkFrom=null}anteprima(null);document.body.classList.remove('cat');draw()}
const armSym=k=>{if(!PAL.includes(k))ALTRO=k;arm({parts:[{t:k}],k,name:T[k].n})};
// scelta dalla tavolozza: con «＋ stessa scatola» attivo il frutto entra subito, senza toccare la pianta
function scegli(k){if(AGG&&sel&&aMuro(k)){if(!PAL.includes(k))ALTRO=k;document.body.classList.remove('cat');inserisci({parts:[{t:k}]},sel,sel);AGG=true;dock();return}
  if(armed&&armed.k===k&&!armed.name.startsWith('Copia')&&!armed.kit){arm(null);return}armSym(k)}
function ripeti(i){const F=gruppo(i);arm({parts:F.map(o=>({t:o.t,m:o.m})),h:i.h,k:i.t,name:'Copia di '+nomiGr(F)})}
function elimina(i){snap();const b=i.box;items=items.filter(o=>o!==i);if(b)togliVuota(b);sel=null;AGG=false;draw()}

// ----- tocco su un simbolo o sul disegno -----
function tapPunto(tgt,e){if(linkFrom){if(tgt===linkFrom){linkFrom=null;draw();return}
    if(!okLink(linkFrom,tgt)){if(COLL){linkFrom=sel=tgt;draw()}else flash('Collegamento non ammesso: un comando va collegato a un punto luce o a una presa comandata');return}
    snap();const k=links.findIndex(l=>(l.a==linkFrom.id&&l.b==tgt.id)||(l.b==linkFrom.id&&l.a==tgt.id));if(k>=0){links.splice(k,1);flash('Collegamento tolto')}else{collega(linkFrom,tgt);return}draw();return}
  if(COLL){linkFrom=sel=tgt;draw();return}
  if(armed&&aMuro(tgt.t)&&armed.parts.some(o=>aMuro(o.t))){inserisci(armed,pt(e),tgt);return}
  if(armed)arm(null);AGG=false;sel=tgt;draw()}
function vicinoA(e,r=26){const p=pt(e),k=pxu();let b=null,d=r*k;items.forEach(i=>{const q=dist(pos(i),p);if(q<d){d=q;b=i}});return b}
function onTap(e){const p=pt(e);if(document.body.classList.contains('cat')){document.body.classList.remove('cat');return}
  if(PMODE){tapParete(p);return}if(POLY){tapPoly(p);return}if(EDITST)return;
  const g=e.target.closest('.sym'),tgt=g?items.find(i=>i.id==g.dataset.id):armed?null:vicinoA(e);
  if(tgt){tapPunto(tgt,e);return}
  if(linkFrom||COLL){linkFrom=null;draw();return}
  if(armed){inserisci(armed,p);return}
  const sc=e.target.closest('[data-scat]');if(sc){const B=BOXPOS[sc.dataset.scat];if(B){apriPros(B.St,B.i,B.e.id);return}}
  AGG=false;sel=null;draw()}

// ----- trascinare un punto: scorre sui muri e mostra le distanze dagli angoli -----
let drag=null;
svg.addEventListener('pointerdown',e=>{const g=e.target.closest('.sym');if(!g)return;if(POLY||PMODE||EDITST){onTap(e);return}
  drag={it:items.find(i=>i.id==g.dataset.id),x:e.clientX,y:e.clientY,pid:e.pointerId,mv:false};try{svg.setPointerCapture(e.pointerId)}catch(_){}});
function sposta(it,p){const M=aMuro(it.t)?muro(p,lontano(),true):null,sc=drag&&drag.scat;
  // rientra in una stanza disegnata: riprende la sua scatola
  if(sc&&!it.box&&M&&M.St){M.St.pw[M.i].el.push(sc);gruppo(it).forEach(o=>{o.box=sc.id;delete o.gr;delete o.mx;delete o.my});sincScatole()}
  let B=it.box&&BOXPOS[it.box];
  // esce dalle stanze disegnate: i frutti restano insieme sul muro, senza prospetto
  if(B&&!(M&&M.St)&&!dentroA(p)){const F=gruppo(it),g=uid(),D=B.St.pw[B.i];if(drag)drag.scat=B.e;F.forEach(o=>{delete o.box;o.gr=g});D.el=D.el.filter(x=>x!==B.e);sincScatole();B=null}
  if(B){if(!M||!M.St)return null;const D=B.St.pw[B.i],N=M.St.pw[M.i];if(D!==N){D.el=D.el.filter(x=>x!==B.e);N.el.push(B.e)}B.e.x=Math.max(0,Math.min(M.W-B.e.w,M.c-B.e.w/2));sincScatole();return M}
  const q=M||(aMuro(it.t)?p:soffitto(p));gruppo(it).forEach(o=>{o.x=rnd(q.x);o.y=rnd(q.y);if(M){o.mx=rnd(M.nx);o.my=rnd(M.ny);o.gr=o.gr||it.gr||(it.gr=uid())}else{delete o.mx;delete o.my}});return M||q}
svg.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pid)return;if(!drag.mv){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8||COLL||linkFrom)return;snap();drag.mv=true;sel=drag.it}
  const M=sposta(drag.it,pt(e));draw();misura(M)});
const fineDrag=e=>{if(!drag||e.pointerId!==drag.pid)return;const d=drag;drag=null;misura(null);if(!d.mv){if(e.type==='pointerup')tapPunto(d.it,e);return}
  const St=d.it.gr&&stanzaDi(d.it);if(St)assorbi(St);draw();if(d.scat&&!d.it.box)flash('Ora è in: '+nomeStanza(d.it)+(links.some(l=>l.a===d.it.id||l.b===d.it.id)?'. Il collegamento resta':''))};
svg.addEventListener('pointerup',fineDrag);svg.addEventListener('pointercancel',fineDrag);

// ----- anteprima agganciata (mouse, o simbolo trascinato dalla tavolozza) -----
const strato=id=>{let g=$(id);if(!g){g=document.createElementNS(NS,'g');g.id=id;g.style.pointerEvents='none';svg.appendChild(g)}return g};
function misura(M){const g=strato('misg');if(!M||M.W==null){g.innerHTML=M&&M.centro?`<text x="${M.x}" y="${M.y-24*S}" class="mis" font-size="${14*S}" stroke-width="${3*S}">centro stanza</text>`:'';return}
  g.innerHTML=`<text x="${M.x+M.nx*46*S}" y="${M.y+M.ny*46*S-(Math.abs(M.nx)>.5?0:4*S)}" class="mis" font-size="${14*S}" stroke-width="${3*S}">◂ ${M.c} · ${M.W-M.c} ▸</text>`}
function anteprima(p){const g=strato('ant');if(!p||!armed){g.innerHTML='';if(!drag)misura(null);return}
  const t=armed.k,M=aMuro(t)?muro(p):null,q=M?{x:M.x+M.nx*16*S,y:M.y+M.ny*16*S}:aMuro(t)?p:soffitto(p);g.innerHTML=`<g opacity=".6" transform="translate(${q.x},${q.y}) scale(${S})" style="color:${T[t].c}">${simb(t,M?angolo(M.nx,M.ny):0)}</g>`;misura(M||q)}
svg.addEventListener('pointermove',e=>{if(armed&&!drag&&e.pointerType==='mouse')anteprima(pt(e))});
svg.addEventListener('pointerleave',()=>anteprima(null));

// ----- kit: gruppi che si dicono in una frase. c = al centro del locale, sep = punti separati lungo il muro -----
const KITS=[{n:'Ingresso locale',d:'Interruttore + luce al centro',p:[{t:'interr'},{t:'luce',c:1}]},{n:'Comodino',d:'Bipasso + deviatore',p:[{t:'presa16'},{t:'deviat'}]},
  {n:'Postazione TV',d:'3 bipasso + TV + dati',p:[{t:'presa16'},{t:'presa16'},{t:'presa16'},{t:'tv'},{t:'dati'}]},{n:'Scrivania',d:'2 bipasso + Schuko + dati',p:[{t:'presa16'},{t:'presa16'},{t:'schuko'},{t:'dati'}]},
  {n:'Piano lavoro cucina',d:'2 bipasso + Schuko a 110',h:110,p:[{t:'presa16'},{t:'presa16'},{t:'schuko'}]},{n:'Zona cottura',d:'Induzione, forno, cappa',sep:1,p:[{t:'piano'},{t:'pded'},{t:'presa'}]},
  {n:'Elettrodomestici',d:'Frigo, lavastoviglie, lavatrice',sep:1,p:[{t:'schuko'},{t:'pded'},{t:'pded'}]},{n:'Bagno',d:'Interruttore, luce al centro, specchio',sep:1,p:[{t:'interr'},{t:'applique'},{t:'luce',c:1}]}];
const foglio=$('tools');
foglio.innerHTML=`<div class="fila"><input id="q" placeholder="🔍 Cerca simbolo…"><span style="flex:1"></span><button id="cat-x">✕ Chiudi</button></div><div class="gr" data-gr><h3>Kit pronti</h3><div class="celle">${KITS.map((k,i)=>`<button data-kit="${i}" data-n="${k.n} ${k.d}"><b>${k.n}</b><small>${k.d}</small></button>`).join('')}</div></div>`+
  Object.keys(G).map(g=>`<div class="gr" data-gr><h3 style="color:${G[g][1]}">${G[g][0]}</h3><div class="celle">${Object.keys(T).filter(k=>T[k].g===g).map(k=>`<button data-k="${k}" data-n="${T[k].n}">${ico(k)}<span>${T[k].n}</span></button>`).join('')}</div></div>`).join('');
$('cat-x').onclick=()=>document.body.classList.remove('cat');
$('q').oninput=e=>{const v=e.target.value.toLowerCase();foglio.querySelectorAll('[data-gr]').forEach(d=>{let n=0;d.querySelectorAll('[data-n]').forEach(b=>{const ok=b.dataset.n.toLowerCase().includes(v);b.style.display=ok?'':'none';n+=ok});d.style.display=n?'':'none'})};
foglio.addEventListener('click',e=>{const b=e.target.closest('[data-k]'),k=e.target.closest('[data-kit]');if(b)scegli(b.dataset.k);else if(k){const K=KITS[k.dataset.kit];arm({parts:K.p,sep:K.sep,h:K.h,k:K.p[0].t,name:K.n,kit:1})}});

const nomiGr=F=>{const c={};F.forEach(o=>c[o.t]=(c[o.t]||0)+1);return Object.keys(c).map(k=>(c[k]>1?c[k]+' ':'')+(SH[k]||T[k].n)).join(' + ')};
// ----- tavolozza e barra del punto selezionato -----
const pal=$('pal'),info=$('info');let dragK=null;
function dock(){const a=armed&&!armed.kit&&!armed.name.startsWith('Copia')?armed.k:null;
  // i pulsanti si creano una volta sola: rifarli sotto il dito interromperebbe il trascinamento
  if(!pal.children.length)pal.innerHTML=`<button data-mano><span class="em">✋</span><small>Sposta</small></button>`+[...PAL,''].map(k=>`<button data-p="${k}"></button>`).join('')+`<button data-altro><span class="em"></span><small></small></button><button data-ann><span class="em">↶</span><small>Annulla</small></button>`;
  [...PAL,ALTRO].forEach((k,n)=>{const b=pal.children[n+1];if(b.dataset.p!==k){b.dataset.p=k;b.innerHTML=''}if(!b.innerHTML){b.style.setProperty('--c',T[k].c);b.innerHTML=ico(k)+`<small>${SH[k]||T[k].n}</small>`}b.classList.toggle('on',a===k)});
  pal.querySelector('[data-mano]').classList.toggle('on',!armed&&!AGG);const al=pal.querySelector('[data-altro]'),c=armed&&!a;al.classList.toggle('on',!!c);al.children[0].textContent=c?'⧉':'⋯';al.children[1].textContent=c?(armed.kit?'Kit':'Copia'):'Altro';
  pal.classList.toggle('agg',AGG);
  if(linkFrom&&!COLL){info.innerHTML=`<span>🔗 <b>${T[linkFrom.t].n}</b>: tocca i punti da collegare, o quelli da scollegare</span><button data-i="fine" class="on">✓ Fine</button>`;return}
  if(AGG&&sel){const F=gruppo(sel),B=sel.box&&BOXPOS[sel.box];info.innerHTML=`<span class="nome">＋ <b>Aggiungo qui:</b> ${nomiGr(F)}${B?` <small>· scatola ${TIPI[B.e.t].s}, ${modUsati(B.e)} moduli</small>`:''}<br><small>Ogni simbolo che tocchi qui sotto entra in questa scatola</small></span><button data-i="agg" class="on">✓ Fatto</button>`;return}
  if(sel){const i=sel,F=gruppo(i),B=i.box&&BOXPOS[i.box],con=links.filter(l=>l.a===i.id||l.b===i.id).length,g=T[i.t].g,V=g==='comandi'?[90,110,120]:g==='prese'?[30,45,90,110]:[30,110,180,220],lib=!aMuro(i.t),er=erroriCirc().find(x=>x.ids.has(i.id));
    info.innerHTML=(aMuro(i.t)&&(i.gr||i.box)?`<button data-i="agg">＋ Stessa scatola</button>`:'')+`<span class="nome">${ico(i.t)} <b>${F.length>1?nomiGr(F):T[i.t].n}</b><br><small>${esc(nomeStanza(i))}${B?' · '+TIPI[B.e.t].s:''}${needs(i)?er?` · <span class="avv">⚠ ${er.msg}</span>`:con?' · collegato a '+con:' · <span class="avv">da collegare</span>':''}</small></span>`+
      (lib?'':`<span class="qt">h ${V.map(v=>`<button data-q="${v}" class="${+i.h===v&&i.h!==''?'on':''}">${v}</button>`).join('')}<input id="iq" type="number" inputmode="numeric" value="${i.h}"></span>`)+
      `${er&&er.fix?'<button data-i="cor" class="on">🔧 Correggi</button>':''}<button data-i="rip">⧉ Ripeti</button>${needs(i)||isLoad(i)||isCmd(i)?'<button data-i="lega">🔗</button>':''}${B?'<button data-i="pros">📐</button>':''}<button data-i="via">🗑</button><button data-i="det">⋯</button>`;
    let primo=true;const q=$('iq');if(q)q.oninput=()=>{if(q.value===''||!isFinite(+q.value))return;if(primo){snap();primo=false}cambiaQuota(i,+q.value);salva()};if(q)q.onchange=()=>draw();return}
  if(armed){const m=armed.parts.some(o=>aMuro(o.t));info.innerHTML=`<span>${ico(armed.k)} <b>${armed.name}</b> — ${m?'tocca il muro dove va. Tocca un punto già messo per aggiungerlo nella stessa scatola':'tocca il soffitto dove va: vicino al centro stanza si aggancia da solo'}</span>`;return}
  const u=unlinked().length,nE=erroriCirc().filter(x=>!x.lieve).length;info.innerHTML=`<span>${items.length?`<b>${items.length}</b> punti${u?` · <span class="avv">${u} da collegare</span>`:''}${nE?` · <span class="avv">⚠ ${nE} ${nE>1?'circuiti':'circuito'} da correggere</span>`:''} — `:''}Scegli un simbolo e tocca il muro. Con ✋ tocchi un punto per modificarlo, o lo trascini</span>`}
info.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.q){snap();cambiaQuota(sel,+b.dataset.q);draw();return}
  switch(b.dataset.i){case'cor':{const x=erroriCirc().find(x=>x.ids.has(sel.id));if(x&&x.fix){snap();x.fix();draw()}break}case'agg':AGG=!AGG;if(AGG)armed=null;dock();break;case'rip':ripeti(sel);break;case'lega':{const s=sel;arm(null);linkFrom=sel=s;draw();break}case'fine':linkFrom=null;draw();break;
    case'pros':{const B=BOXPOS[sel.box];apriPros(B.St,B.i,B.e.id);break}case'via':elimina(sel);break;case'det':pannello()}});
pal.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-p]');if(b)dragK={k:b.dataset.p,x:e.clientX,y:e.clientY,pid:e.pointerId,mv:false}});
pal.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p){if(!b._no)scegli(b.dataset.p)}else if('mano'in b.dataset)arm(null);else if('altro'in b.dataset)document.body.classList.toggle('cat');else if('ann'in b.dataset)annulla()});
// trascinare dalla tavolozza al muro: si vede dove si aggancia prima di lasciare
const sullaPianta=e=>{const r=svg.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom};
document.addEventListener('pointermove',e=>{if(!dragK||e.pointerId!==dragK.pid)return;if(!dragK.mv&&Math.hypot(e.clientX-dragK.x,e.clientY-dragK.y)>12){dragK.mv=true;armSym(dragK.k)}if(dragK.mv)anteprima(sullaPianta(e)?pt(e):null)});
document.addEventListener('pointerup',e=>{if(!dragK||e.pointerId!==dragK.pid)return;const d=dragK;dragK=null;if(!d.mv)return;anteprima(null);if(sullaPianta(e)){const v=vicinoA(e,18);inserisci(armed,pt(e),v&&aMuro(v.t)&&aMuro(d.k)?v:null)}});
document.addEventListener('pointercancel',()=>{if(dragK){dragK=null;anteprima(null)}});

function pannello(v){document.body.classList.toggle('lat',v);fitSym()}
$('latb').onclick=()=>pannello();if(innerWidth>=1100)document.body.classList.add('lat');
