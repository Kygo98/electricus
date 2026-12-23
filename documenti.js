// ===== Documenti: PDF, DXF, Excel, verbale. Tutto generato sul dispositivo, senza internet =====
// Caratteri: PDF e DXF usano la codifica Windows-1252
const CP={'€':128,'‚':130,'„':132,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'™':153};
const latin=s=>[...String(s)].map(c=>{const n=c.charCodeAt(0);return CP[c]?String.fromCharCode(CP[c]):n<32?' ':n<256&&c.length===1?c:c==='→'?'>':c==='×'?'x':''}).join('');
const byteDi=s=>{const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)&255;return b};

// ----- simboli → tratti elementari (servono uguali per PDF e DXF) -----
const arco=(cx,cy,r,a0,da,n)=>Array.from({length:n+1},(_,i)=>[cx+r*Math.cos(a0+da*i/n),cy+r*Math.sin(a0+da*i/n)]);
function trattiPath(d){const tk=d.match(/[MLAZH]|-?\d*\.?\d+/g)||[],out=[];let i=0,p=null,x=0,y=0,c='';const n=()=>+tk[i++];
  while(i<tk.length){if(/[A-Z]/.test(tk[i]))c=tk[i++];if(c==='Z'){if(p)p.chiuso=true;p=null;continue}
    if(c==='M'){x=n();y=n();p={pts:[[x,y]]};out.push(p);c='L'}
    else if(c==='L'){if(!p){p={pts:[[x,y]]};out.push(p)}x=n();y=n();p.pts.push([x,y])}
    else if(c==='A'){const r=n();n();n();const la=n(),sw=n(),X=n(),Y=n(),dx=(X-x)/2,dy=(Y-y)/2,q=Math.hypot(dx,dy),R=Math.max(r,q),h=Math.sqrt(Math.max(0,R*R-q*q)),s=la===sw?-1:1,cx=x+dx-(q?s*h*dy/q:0),cy=y+dy+(q?s*h*dx/q:0);
      const a0=Math.atan2(y-cy,x-cx);let da=Math.atan2(Y-cy,X-cx)-a0;if(sw&&da<=0)da+=2*Math.PI;if(!sw&&da>=0)da-=2*Math.PI;p.pts.push(...arco(cx,cy,R,a0,da,16).slice(1));x=X;y=Y}
    else break}
  return out}
const _tratti={};
function tratti(k){if(_tratti[k])return _tratti[k];const doc=new DOMParser().parseFromString(`<svg xmlns="${NS}">${T[k].d}</svg>`,'image/svg+xml'),out=[];
  [...doc.documentElement.children].forEach(e=>{const a=(n,v=0)=>e.hasAttribute(n)?+e.getAttribute(n):v,pieno=e.getAttribute('fill')==='currentColor';
    if(e.tagName==='line')out.push({pts:[[a('x1'),a('y1')],[a('x2'),a('y2')]]});
    else if(e.tagName==='rect'){const x=a('x'),y=a('y'),w=a('width'),h=a('height');out.push({pts:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],chiuso:true,pieno})}
    else if(e.tagName==='circle')out.push({pts:arco(a('cx'),a('cy'),a('r'),0,2*Math.PI,24).slice(0,-1),chiuso:true,pieno,cerchio:[a('cx'),a('cy'),a('r')]});
    else if(e.tagName==='path')trattiPath(e.getAttribute('d')).forEach(p=>out.push({...p,pieno}));
    else if(e.tagName==='text')out.push({testo:e.textContent,y:a('y'),h:a('font-size')})});
  return _tratti[k]=out}

// ----- disegno DXF → tratti, con blocchi, rotazioni e layer spenti rispettati -----
function trattiDxf(fn){const spenti=new Set([...document.querySelectorAll('[data-ly]')].filter(c=>!c.checked).map(c=>c.dataset.ly));
  if(!DXFP){ // piantina di esempio
    ESEMPIO_L.forEach(l=>fn({pts:[[l[0],l[1]],[l[2],l[3]]]}));ROOMS.forEach(r=>fn({testo:r.n,x:r.x+r.w/2-30,y:r.y+r.h/2,h:13,ang:0}));return}
  const giro=(ents,m,liv)=>(ents||[]).forEach(e=>{if(spenti.has(e.layer||'0'))return;const P=(x,y)=>[m[0]*x+m[2]*y+m[4],-(m[1]*x+m[3]*y+m[5])],sc=Math.hypot(m[1],m[3]);
    if((e.type==='LINE'||e.type==='LWPOLYLINE'||e.type==='POLYLINE')&&e.vertices){const v=e.vertices.filter(q=>q&&isFinite(q.x));if(v.length>1)fn({pts:v.map(q=>P(q.x,q.y)),chiuso:!!e.shape})}
    else if(e.type==='CIRCLE')fn({pts:arco(e.center.x,e.center.y,e.radius,0,2*Math.PI,36).map(q=>P(...q))});
    else if(e.type==='ARC'){let da=e.endAngle-e.startAngle;if(da<0)da+=2*Math.PI;fn({pts:arco(e.center.x,e.center.y,e.radius,e.startAngle,da,Math.max(4,Math.ceil(da*6))).map(q=>P(...q))})}
    else if(e.type==='TEXT'||e.type==='MTEXT'){const p=e.startPoint||e.position;if(!p)return;const q=P(p.x,p.y);fn({testo:clean(e.text),x:q[0],y:q[1],h:(e.textHeight||e.height||250)*sc,ang:(e.rotation||0)+Math.atan2(m[1],m[0])*180/Math.PI})}
    else if(e.type==='INSERT'&&liv<5){const b=(DXFP.blocks||{})[e.name];if(!b)return;const a=(e.rotation||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),X=e.xScale||1,Y=e.yScale||1,bp=b.position||{x:0,y:0};
      const n=[c*X,s*X,-s*Y,c*Y,0,0];n[4]=e.position.x-n[0]*bp.x-n[2]*bp.y;n[5]=e.position.y-n[1]*bp.x-n[3]*bp.y;
      giro(b.entities,[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]],liv+1)}});
  giro(DXFP.entities,[1,0,0,1,0,0],0)}

// ===== PDF: misure in millimetri dall'angolo in alto a sinistra =====
const _mis=document.createElement('canvas').getContext('2d');
class Pdf{constructor(){this.pag=[];this.img=[]}
  pagina(w,h){this.w=w;this.h=h;this.o=[];this.pag.push({w,h,o:this.o});return this}
  _x(v){return(v*72/25.4).toFixed(2)}_y(v){return((this.h-v)*72/25.4).toFixed(2)}
  _c(c){return[1,3,5].map(i=>(parseInt(c.slice(i,i+2),16)/255).toFixed(3)).join(' ')}
  poli(pts,{chiuso,pieno,col='#000000',sp=.2,tratto}={}){if(pts.length<2)return;const P=pts.map((p,i)=>`${this._x(p[0])} ${this._y(p[1])} ${i?'l':'m'}`).join(' ');
    this.o.push(`${this._c(col)} RG ${this._c(col)} rg ${this._x(sp)} w [${tratto?tratto.map(t=>this._x(t)).join(' '):''}] 0 d ${P} ${pieno?'b':chiuso?'s':'S'}`)}
  linea(a,b,c,d,o){this.poli([[a,b],[c,d]],o)}
  rett(x,y,w,h,o){this.poli([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{chiuso:true,...o})}
  larg(t,mm,g){_mis.font=(g?'bold ':'')+'100px Helvetica, Arial, sans-serif';return _mis.measureText(latin(t)).width/100*mm}
  // y = linea di base; mm = corpo
  testo(t,x,y,mm=3,{g,al='sx',col='#000000',ang=0}={}){t=latin(t);if(!t.trim())return;const L=this.larg(t,mm,g),d=al==='c'?L/2:al==='dx'?L:0,a=ang*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    this.o.push(`BT ${this._c(col)} rg /${g?'F2':'F1'} ${this._x(mm)} Tf ${c.toFixed(4)} ${s.toFixed(4)} ${(-s).toFixed(4)} ${c.toFixed(4)} ${this._x(x-d*c)} ${this._y(y+d*s)} Tm (${t.replace(/[\\()]/g,'\\$&')}) Tj ET`)}
  righe(t,larg,mm,g){const out=[];String(t).split('\n').forEach(r=>{let c='';r.split(' ').forEach(p=>{const n=c?c+' '+p:p;if(c&&this.larg(n,mm,g)>larg){out.push(c);c=p}else c=n});out.push(c)});return out}
  ritaglia(x,y,w,h){this.o.push(`q ${this._x(x)} ${this._y(y+h)} ${this._x(w)} ${this._x(h)} re W n`)}fineRitaglio(){this.o.push('Q')}
  foto(url,x,y,w,h){const b=byteDi(atob(url.split(',')[1]));let i=2,W=0,H=0;while(i<b.length-9){if(b[i]!==255){i++;continue}const m=b[i+1];if(m>=0xC0&&m<=0xCF&&![0xC4,0xC8,0xCC].includes(m)){H=b[i+5]*256+b[i+6];W=b[i+7]*256+b[i+8];break}i+=2+b[i+2]*256+b[i+3]}
    if(!W)return;const k=Math.min(w/W,h/H);this.img.push({b,W,H});this.o.push(`q ${this._x(W*k)} 0 0 ${this._x(H*k)} ${this._x(x+(w-W*k)/2)} ${this._y(y+(h+H*k)/2)} cm /I${this.img.length} Do Q`)}
  simbolo(k,x,y,s,col,ang=0){const c=col||T[k].c,A=ang*Math.PI/180,ca=Math.cos(A),sa=Math.sin(A);tratti(k).forEach(t=>{if(t.testo!=null)this.testo(t.testo,x-(t.y-2.5)*sa*s,y+((t.y-2.5)*ca+2.5)*s,t.h*s,{al:'c',col:c});else this.poli(t.pts.map(p=>[x+(p[0]*ca-p[1]*sa)*s,y+(p[0]*sa+p[1]*ca)*s]),{chiuso:t.chiuso,pieno:t.pieno,col:c,sp:Math.max(.15,1.6*s)})})}
  blob(){const pz=[],off=[];let n=0;const sc=s=>{const b=typeof s==='string'?byteDi(s):s;pz.push(b);n+=b.length},ogg=(i,...c)=>{off[i]=n;sc(i+' 0 obj\n');c.forEach(sc);sc('\nendobj\n')};
    const P=this.pag.length,I=this.img.length,primaP=5,primaI=5+2*P,tot=5+2*P+I;sc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    ogg(1,'<</Type/Catalog/Pages 2 0 R>>');ogg(2,`<</Type/Pages/Count ${P}/Kids[${this.pag.map((_,i)=>primaP+2*i+' 0 R').join(' ')}]>>`);
    ogg(3,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');ogg(4,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
    const X=I?`/XObject<<${this.img.map((_,i)=>`/I${i+1} ${primaI+i} 0 R`).join(' ')}>>`:'';
    this.pag.forEach((p,i)=>{const s=p.o.join('\n');ogg(primaP+2*i,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${(p.w*72/25.4).toFixed(2)} ${(p.h*72/25.4).toFixed(2)}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>${X}>>/Contents ${primaP+2*i+1} 0 R>>`);ogg(primaP+2*i+1,`<</Length ${s.length}>>\nstream\n`,s,'\nendstream')});
    this.img.forEach((m,i)=>ogg(primaI+i,`<</Type/XObject/Subtype/Image/Width ${m.W}/Height ${m.H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${m.b.length}>>\nstream\n`,m.b,'\nendstream'));
    const x=n;sc(`xref\n0 ${tot}\n0000000000 65535 f \n${Array.from({length:tot-1},(_,i)=>String(off[i+1]).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${tot}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(pz,{type:'application/pdf'})}}

const FORMATI={A4:[297,210],A3:[420,297],A2:[594,420],A1:[841,594]},SCALE=[20,25,50,100,200,500];
const confermati=D=>D.el.filter(e=>!e.prop);
// zona da stampare (unità del disegno, y a schermo): stanze e punti rilevati, oppure tutta la pianta
function zona(tutta){const v=VIEWS.pianta;if(tutta||!(STANZE.length||items.length))return[v[0],-v[3],v[2],-v[1]];const X=[],Y=[];STANZE.forEach(s=>s.pts.forEach(p=>{X.push(p.x);Y.push(p.y)}));items.forEach(i=>{X.push(i.x);Y.push(i.y)});const m=1.2/KU;return[Math.min(...X)-m,Math.min(...Y)-m,Math.max(...X)+m,Math.max(...Y)+m]}
const CARTH=26;
function scalaChe(fmt,z){const[W,H]=FORMATI[fmt],w=(z[2]-z[0])*KU*1000,h=(z[3]-z[1])*KU*1000;return SCALE.find(n=>w/n<=W-20&&h/n<=H-20-CARTH)}
function cartiglio(p,x,y,w,titolo,dx){const c=LAV.cant;p.rett(x,y,w,CARTH,{sp:.35});const a=w*.45,b=w*.75;p.linea(x+a,y,x+a,y+CARTH);p.linea(x+b,y,x+b,y+CARTH);
  const r=(X,i,l,v,L)=>{p.testo(l,X+2,y+4+i*7.6,1.9,{col:'#666666'});p.testo(p.righe(v||'-',L-4,3)[0],X+2,y+7.4+i*7.6,3)};
  r(x,0,'LAVORO',LAV.nome,a);r(x,1,'CANTIERE',c.indirizzo,a);r(x,2,'COMMITTENTE',c.committente,a);r(x+a,0,'DIRETTORE LAVORI',c.dl,b-a);r(x+a,1,'IMPRESA',c.impresa,b-a);r(x+a,2,'DATA SOPRALLUOGO',c.data,b-a);
  p.testo(titolo,x+b+2,y+7,3.6,{g:1});dx.forEach((t,i)=>p.testo(t,x+b+2,y+13+i*5,3))}
function tavola(p,fmt,N,tutta){const[W,H]=FORMATI[fmt];p.pagina(W,H);const z=zona(tutta),k=KU*1000/N,aw=W-20,ah=H-20-CARTH,ox=10+(aw-(z[2]-z[0])*k)/2,oy=10+(ah-(z[3]-z[1])*k)/2,X=x=>ox+(x-z[0])*k,Y=y=>oy+(y-z[1])*k;
  p.rett(10,10,aw,H-20,{sp:.35});p.ritaglia(10,10,aw,ah);const vis=t=>{const a=X(t.x),b=Y(t.y);return a>-60&&a<W+20&&b>-20&&b<H+20}; // tutto ciò che cade sul foglio, non solo nella zona dei punti
  trattiDxf(t=>{if(t.testo!=null){if(vis(t))p.testo(t.testo,X(t.x),Y(t.y),t.h*k,{col:'#777777',ang:t.ang})}else p.poli(t.pts.map(q=>[X(q[0]),Y(q[1])]),{chiuso:t.chiuso,col:'#8a8a8a',sp:.13})});
  const s=5/24,su=s/k; // simboli da 5 mm sulla carta, a qualunque scala
  Object.values(BOXPOS).forEach(B=>{if(B.e.prop)return;const L=Math.max(B.e.w/100/KU*k,3)/2,q=[[-L,0],[L,0],[L,1.2],[-L,1.2]].map(([a,b])=>[X(B.x)+B.ux*a+B.nx*b,Y(B.y)+B.uy*a+B.ny*b]);p.poli(q,{chiuso:true,pieno:true,col:'#c2410c'})});
  const C=circuiti();links.forEach(l=>{const a=items.find(i=>i.id===l.a),b=items.find(i=>i.id===l.b);if(!a||!b)return;const A=pos(a,su),B=pos(b,su),cx=(A.x+B.x)/2-(B.y-A.y)*.2,cy=(A.y+B.y)/2+(B.x-A.x)*.2;
    p.poli(Array.from({length:17},(_,i)=>{const t=i/16,u=1-t;return[X(u*u*A.x+2*u*t*cx+t*t*B.x),Y(u*u*A.y+2*u*t*cy+t*t*B.y)]}),{col:'#e8590c',sp:.2,tratto:[1.2,1]})});
  items.forEach(i=>{const q=pos(i,su),x=X(q.x),y=Y(q.y);p.simbolo(i.t,x,y,s,null,angItem(i));if(C[i.id])p.testo(C[i.id],x-3.4,y+3.4,2.2,{g:1,col:'#c2410c'});if(i.h!==''&&!i.box)p.testo('h'+i.h,x+2.8,y+3.2,1.7,{col:'#444444'})});
  p.fineRitaglio();cartiglio(p,10,H-10-CARTH,aw,'IMPIANTO ELETTRICO',[`Pianta - scala 1:${N}`,`Formato ${fmt} - stampare al 100%`,'Quote da pavimento in cm'])}
// pagine A4 di testo con salto pagina automatico
class Flusso{constructor(p,tit){this.p=p;this.tit=tit;this.nuova()}nuova(){this.p.pagina(210,297);this.y=16;this.p.testo(this.tit,15,this.y,5,{g:1});this.p.testo(LAV.nome,195,this.y,3,{al:'dx',col:'#666666'});this.p.linea(15,this.y+2.5,195,this.y+2.5,{sp:.3});this.y+=11}
  spazio(h){if(this.y+h>283)this.nuova()}titolo(t){this.spazio(16);this.y+=3;this.p.testo(t,15,this.y,4,{g:1});this.y+=6.5}
  par(t,o={}){this.p.righe(t,(o.w||180)-(o.dx||0),3.3,o.g).forEach(r=>{this.spazio(5);this.p.testo(r,15+(o.dx||0),this.y,3.3,o);this.y+=4.9})}}
function pagLegenda(p){const C=computo(),F=new Flusso(p,'Legenda e computo');F.titolo('Simboli usati');
  if(!Object.keys(C.tipi).length)F.par('Nessun punto inserito.');
  Object.keys(T).filter(k=>C.tipi[k]).forEach(k=>{F.spazio(9);p.simbolo(k,20,F.y,.24);p.testo(T[k].n,30,F.y+1,3.3);p.testo(T[k].u==='U'?'':'simbolo convenzionale',120,F.y+1,2.6,{col:'#666666'});p.testo(String(C.tipi[k].tot),192,F.y+1,3.5,{g:1,al:'dx'});p.linea(15,F.y+4.2,195,F.y+4.2,{sp:.08,col:'#cccccc'});F.y+=8.6});
  p.testo('Totale punti: '+items.length,192,F.y+1,3.6,{g:1,al:'dx'});F.y+=6;
  if(Object.keys(C.scat).length){F.titolo('Scatole a parete ('+(((LAV.scat||SCAT0).marca)||'marca da definire')+')');Object.keys(C.scat).forEach(k=>F.par(`${TIPI[k].s}: ${C.scat[k].tot}`))}
  F.titolo('Computo per stanza');C.nomi.forEach(n=>{const r=[...Object.keys(C.tipi).filter(k=>C.tipi[k].per[n]).map(k=>`${C.tipi[k].per[n]} x ${T[k].n}`),...Object.keys(C.scat).filter(k=>C.scat[k].per[n]).map(k=>`${C.scat[k].per[n]} x scatola ${TIPI[k].s}`)];if(!r.length)return;F.par(n,{g:1});F.par(r.join(', '),{dx:4});F.y+=1.5});
  const nt=items.filter(i=>i.note);if(nt.length){F.titolo('Note sui punti');nt.forEach(i=>F.par(`${T[i.t].n} n. ${i.id} (${nomeStanza(i)}): ${i.note}`))}
  const u=unlinked().length,er=erroriCirc();if(u||er.length){F.titolo('Da completare');if(u)F.par('Punti senza collegamento comando-luce: '+u);er.forEach(x=>F.par(`Circuito ${x.let}: ${x.msg}`))}}
const elencoPareti=()=>STANZE.flatMap(St=>St.pw.map((D,i)=>({St,D,i,el:confermati(D)})).filter(o=>o.el.length));
function pagProspetti(p){const L=elencoPareti();let y=999;
  L.forEach(({St,D,i,el})=>{const W=largh(St,i),box=el.filter(e=>TIPI[e.t].box).sort((a,b)=>a.x-b.x),N=[20,25,50,100,200].find(n=>W*10/n<=160&&D.H*10/n<=95)||200,k=10/N,h=D.H*k,serve=h+36+box.length*4.6;
    if(y+serve>285){p.pagina(210,297);p.testo('Prospetti delle pareti',15,16,5,{g:1});p.testo(LAV.nome,195,16,3,{al:'dx',col:'#666666'});p.linea(15,18.5,195,18.5,{sp:.3});y=24}
    p.testo(`${St.nome} - parete ${i+1} di ${St.pts.length}`,15,y+4,4,{g:1});p.testo(`scala 1:${N} - vista dall'interno - altezza ${D.H} cm`,195,y+4,2.8,{al:'dx',col:'#666666'});
    const ox=30,oy=y+9+h,X=v=>ox+v*k,Y=v=>oy-v*k;p.rett(ox,oy-h,W*k,h,{sp:.35});p.linea(ox-5,oy,ox+W*k+5,oy,{sp:.5});
    el.filter(e=>!TIPI[e.t].box).forEach(e=>{const w=e.w*k,q=e.h*k;p.rett(X(e.x),Y(e.y+e.h),w,q,{sp:.2,col:'#555555'});if(e.t==='porta'||e.t==='finestra')p.poli([[X(e.x),Y(e.y)],[X(e.x+e.w/2),Y(e.y+e.h)],[X(e.x+e.w),Y(e.y)]],{sp:.08,col:'#999999'});
      p.testo(TIPI[e.t].s,X(e.x+e.w/2),Y(e.y+e.h/2)+(q>8?-.5:.8),2.3,{al:'c',col:'#555555'});if(q>8)p.testo(e.t==='trave'?'h '+Math.round(e.y):`${Math.round(e.w)}x${Math.round(e.h)}`,X(e.x+e.w/2),Y(e.y+e.h/2)+2.6,2.3,{al:'c',col:'#555555'})});
    box.forEach((e,j)=>{p.rett(X(e.x),Y(e.y+e.h),e.w*k,e.h*k,{sp:.3,col:'#c2410c'});p.testo(lettera(j).toUpperCase(),X(e.x+e.w/2),Y(e.y+e.h)-1,2.8,{g:1,al:'c',col:'#c2410c'})});
    // quote orizzontali in catena, da sinistra
    const xs=[...new Set([0,W,...el.filter(e=>e.t!=='trave').flatMap(e=>TIPI[e.t].box?[e.x+e.w/2]:[e.x,e.x+e.w])].map(v=>Math.round(v*2)/2))].sort((a,b)=>a-b),qy=oy+7;p.linea(ox,qy,X(W),qy,{sp:.12});
    xs.forEach(v=>{p.linea(X(v),qy-1.2,X(v),qy+1.2,{sp:.2});p.linea(X(v),oy+1,X(v),qy-1.5,{sp:.06,col:'#999999'})});let alt=0;xs.slice(1).forEach((v,j)=>{const d=v-xs[j],s=String(Math.round(d*10)/10),st=p.larg(s,2.2)>d*k-1;alt=st?1-alt:0;p.testo(s,X(xs[j]+d/2),alt?qy+4.2:qy-1,2.2,{al:'c'})});
    p.testo('totale '+W,X(W)+3,qy+.8,2.4);
    // quote verticali: ogni altezza da pavimento
    const ys=[...new Set(el.flatMap(e=>TIPI[e.t].box?[e.y+e.h/2]:e.t==='trave'?[e.y]:e.t==='finestra'?[e.y,e.y+e.h]:e.t==='porta'?[e.h]:[]).map(Math.round))].filter(v=>v>0).sort((a,b)=>a-b);p.linea(ox-6,oy,ox-6,oy-h,{sp:.12});let ul=999;
    ys.forEach(v=>{p.linea(ox-7.2,Y(v),ox-1,Y(v),{sp:.1});const t=Math.min(Y(v)+.8,ul-2.5);ul=t;p.testo(String(v),ox-8,t,2.3,{al:'dx'})});
    y=oy+17;box.forEach((e,j)=>{const F=frutti(e);p.testo(p.righe(`${lettera(j).toUpperCase()}: ${TIPI[e.t].s}, asse ${Math.round(e.x+e.w/2)} cm da sinistra, ${Math.round(e.y+e.h/2)} cm da terra - ${F.length?F.map(f=>T[f.t].n).join(' + ')+` (${modUsati(e)}/${TIPI[e.t].cap} moduli)`:'vuota'}`,165,2.9)[0],30,y,2.9);y+=4.6});y+=8});
  return L.length}

// ===== DXF: simboli come blocchi, circuiti, scatole e prospetti in scala reale =====
function creaDxf(){const o=[],P=(...a)=>o.push(...a),n=v=>(Math.round(v*1e6)/1e6).toString(),mt=1/KU,u=.35/24/KU; // un simbolo misura 35 cm reali
  const LY={EL_COMANDI:3,EL_PRESE:5,EL_LUCI:2,EL_SPECIALI:6,EL_SICUREZZA:1,EL_QUADRI:8,EL_COLLEGAMENTI:30,EL_SCATOLE:30,EL_TESTI:7,EL_PROSPETTI:7,EL_QUOTE:4};
  const linea=(l,a,b)=>P('0','LINE','8',l,'10',n(a[0]),'20',n(a[1]),'30','0','11',n(b[0]),'21',n(b[1]),'31','0'),poli=(l,p,c)=>{for(let i=1;i<p.length;i++)linea(l,p[i-1],p[i]);if(c)linea(l,p[p.length-1],p[0])};
  const solido=(l,p)=>{for(let i=1;i<p.length-1;i++)P('0','SOLID','8',l,...[p[0],p[i],p[i+1],p[i+1]].flatMap((q,j)=>[String(10+j),n(q[0]),String(20+j),n(q[1]),String(30+j),'0']))};
  const testo=(l,t,x,y,h,c)=>{t=latin(t);if(t.trim())P('0','TEXT','8',l,'10',n(x),'20',n(y),'30','0','40',n(h),'1',t,...(c?['72','1','11',n(x),'21',n(y),'31','0']:[]))};
  P('0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','9','$DWGCODEPAGE','3','ANSI_1252','0','ENDSEC','0','SECTION','2','TABLES','0','TABLE','2','LTYPE','70','1','0','LTYPE','2','CONTINUOUS','70','0','3','Solid line','72','65','73','0','40','0','0','ENDTAB','0','TABLE','2','LAYER','70',String(Object.keys(LY).length+1),'0','LAYER','2','0','70','0','62','7','6','CONTINUOUS');
  Object.entries(LY).forEach(([k,c])=>P('0','LAYER','2',k,'70','0','62',String(c),'6','CONTINUOUS'));P('0','ENDTAB','0','TABLE','2','STYLE','70','1','0','STYLE','2','STANDARD','70','0','40','0','41','1','50','0','71','0','42','1','3','txt','4','','0','ENDTAB','0','ENDSEC','0','SECTION','2','BLOCKS');
  const usati=[...new Set(items.map(i=>i.t))];usati.forEach(k=>{const N='EL_'+k.toUpperCase();P('0','BLOCK','8','0','2',N,'70','0','10','0','20','0','30','0','3',N,'1','');
    tratti(k).forEach(t=>{if(t.testo!=null){testo('0',t.testo,0,-t.y,t.h*.75,1);return}const p=t.pts.map(q=>[q[0],-q[1]]);if(t.cerchio)P('0','CIRCLE','8','0','10',n(t.cerchio[0]),'20',n(-t.cerchio[1]),'30','0','40',n(t.cerchio[2]));else poli('0',p,t.chiuso);if(t.pieno)solido('0',p)});P('0','ENDBLK','8','0')});
  P('0','ENDSEC','0','SECTION','2','ENTITIES');const C=circuiti();
  items.forEach(i=>{const q=pos(i,u),l='EL_'+T[i.t].g.toUpperCase();P('0','INSERT','8',l,'2','EL_'+i.t.toUpperCase(),'10',n(q.x),'20',n(-q.y),'30','0','41',n(u),'42',n(u),'43',n(u),'50',n(-angItem(i)));
    if(i.h!=='')testo('EL_TESTI','h'+i.h,q.x+13*u,-q.y-12*u,7*u);if(C[i.id])testo('EL_TESTI',C[i.id],q.x-19*u,-q.y-12*u,9*u);if(i.note)testo('EL_TESTI',i.note,q.x+13*u,-q.y+7*u,6*u)});
  links.forEach(l=>{const a=items.find(i=>i.id===l.a),b=items.find(i=>i.id===l.b);if(a&&b){const A=pos(a,u),B=pos(b,u);linea('EL_COLLEGAMENTI',[A.x,-A.y],[B.x,-B.y])}});
  Object.values(BOXPOS).forEach(B=>{const L=B.e.w/200*mt,s=.05*mt;poli('EL_SCATOLE',[[-L,0],[L,0],[L,s],[-L,s]].map(([a,b])=>[B.x+B.ux*a+B.nx*b,-(B.y+B.uy*a+B.ny*b)]),1)});
  // prospetti a destra della tavola
  const X0=VIEWS.tavola[2]+2*mt;let yy=VIEWS.tavola[3];const c=mt/100;
  elencoPareti().forEach(({St,D,i,el})=>{const W=largh(St,i),y0=yy-(D.H+40)*c,p=(x,y)=>[X0+x*c,y0+y*c],R=(l,e)=>poli(l,[p(e.x,e.y),p(e.x+e.w,e.y),p(e.x+e.w,e.y+e.h),p(e.x,e.y+e.h)],1);
    testo('EL_TESTI',`${St.nome} - parete ${i+1}`,...p(0,D.H+12),12*c);R('EL_PROSPETTI',{x:0,y:0,w:W,h:D.H});
    el.forEach(e=>{const b=TIPI[e.t].box;R(b?'EL_SCATOLE':'EL_PROSPETTI',e);const cx=e.x+e.w/2,cy=e.y+e.h/2;if(b){testo('EL_TESTI',TIPI[e.t].s+(frutti(e).length?' '+frutti(e).map(f=>SH[f.t]||f.t).join('+'):''),...p(cx,e.y+e.h+3),5*c,1);testo('EL_QUOTE',`x${Math.round(cx)} h${Math.round(cy)}`,...p(cx,e.y-8),5*c,1)}else testo('EL_TESTI',`${TIPI[e.t].s} ${Math.round(e.w)}x${Math.round(e.h)}`,...p(cx,cy),7*c,1)});
    linea('EL_QUOTE',p(0,-15),p(W,-15));[0,W].forEach(v=>linea('EL_QUOTE',p(v,-19),p(v,-11)));testo('EL_QUOTE',String(W),...p(W/2,-13),7*c,1);yy=y0-60*c});
  P('0','ENDSEC','0','EOF');return new Blob([byteDi(o.join('\r\n')+'\r\n')],{type:'application/dxf'})}

// ===== Excel (.xlsx) =====
const _crc=(()=>{const t=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0});return b=>{let c=~0;for(const x of b)c=t[(c^x)&255]^(c>>>8);return~c>>>0}})();
function zip(files){const pz=[],ind=[];let off=0;const n2=v=>[v&255,v>>8&255],n4=v=>[v&255,v>>>8&255,v>>>16&255,v>>>24&255],enc=new TextEncoder();
  files.forEach(([nome,s])=>{const b=enc.encode(s),f=enc.encode(nome),h=[...n2(20),...n2(0x800),...n2(0),...n2(0),...n2(0x21),...n4(_crc(b)),...n4(b.length),...n4(b.length),...n2(f.length),...n2(0)];pz.push(new Uint8Array([80,75,3,4,...h]),f,b);ind.push(new Uint8Array([80,75,1,2,...n2(20),...h,...n2(0),...n2(0),...n2(0),...n4(0),...n4(off)]),f);off+=30+f.length+b.length});
  const L=ind.reduce((s,x)=>s+x.length,0);return new Blob([...pz,...ind,new Uint8Array([80,75,5,6,0,0,0,0,...n2(files.length),...n2(files.length),...n4(L),...n4(off),0,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function creaXlsx(){const X=t=>esc(String(t).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')),col=i=>{let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
  const foglio=(righe,larg)=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${larg.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${righe.map((r,y)=>`<row r="${y+1}">${r.map((v,x)=>{const a=`r="${col(x)}${y+1}"${y&&!(v&&v.g)?'':' s="1"'}`;return v===''||v==null?'':v.f?`<c ${a}><f>${v.f}</f><v>${v.v}</v></c>`:typeof v==='number'?`<c ${a}><v>${v}</v></c>`:`<c ${a} t="inlineStr"><is><t xml:space="preserve">${X(v.t!=null?v.t:v)}</t></is></c>`}).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const C=computo(),n=C.nomi.length,r1=[['Elemento',...C.nomi,'Totale']];const riga=(nome,o)=>{const y=r1.length+1;r1.push([nome,...C.nomi.map(s=>o.per[s]||''),n?{f:`SUM(B${y}:${col(n)}${y})`,v:o.tot}:o.tot])};
  Object.keys(T).filter(k=>C.tipi[k]).forEach(k=>riga(T[k].n,C.tipi[k]));Object.keys(C.scat).forEach(k=>riga('Scatola '+TIPI[k].s,C.scat[k]));
  const L=circuiti(),r2=[['N.','Elemento','Stanza','Parete','Quota (cm)','In scatola','Circuito','Collegato a','Nota']];items.forEach(i=>{const B=i.box&&BOXPOS[i.box];r2.push([i.id,T[i.t].n,nomeStanza(i),B?B.i+1:'',i.h,B?TIPI[B.e.t].s:'',L[i.id]||'',links.filter(l=>l.a===i.id||l.b===i.id).map(l=>{const o=items.find(x=>x.id===(l.a===i.id?l.b:l.a));return T[o.t].n+' n. '+o.id}).join(', '),i.note])});
  const r3=[['Stanza','Parete','Scatola','Asse da sinistra (cm)','Asse da terra (cm)','Moduli usati','Moduli disponibili','Frutti']];Object.values(BOXPOS).forEach(({St,i,e})=>r3.push([St.nome,i+1,TIPI[e.t].s,Math.round(e.x+e.w/2),Math.round(e.y+e.h/2),modUsati(e),TIPI[e.t].cap,frutti(e).map(f=>T[f.t].n).join(' + ')]));
  const F=[['Computo per stanza',foglio(r1,[34,...C.nomi.map(()=>14),10])],['Punti',foglio(r2,[6,34,18,8,11,11,9,40,40])],['Scatole',foglio(r3,[18,8,9,20,18,13,17,50])]],R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',M='http://schemas.openxmlformats.org/spreadsheetml/2006/main',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',CT='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return zip([['[Content_Types].xml',`${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}styles+xml"/>${F.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${CT}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels',`${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',`${H}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${F.map((f,i)=>`<sheet name="${f[0]}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',`${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${F.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId9" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',`${H}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...F.map((f,i)=>[`xl/worksheets/sheet${i+1}.xml`,f[1]])])}

// ===== Verbale di sopralluogo: fotografa lo stato, elenca le differenze dal verbale precedente, raccoglie le firme =====
const istantanea=()=>({punti:items.map(i=>({id:i.id,t:i.t,x:i.x,y:i.y,h:i.h,s:nomeStanza(i)}))});
function differenze(a,b){const A=new Map(a.punti.map(p=>[p.id,p])),B=new Map(b.punti.map(p=>[p.id,p])),d=p=>`${T[p.t]?T[p.t].n:p.t} n. ${p.id} (${p.s})`,out=[];
  b.punti.forEach(p=>{const o=A.get(p.id);if(!o)out.push('Aggiunto: '+d(p));else if(o.t!==p.t)out.push(`Sostituito: ${d(o)} con ${T[p.t].n}`);else{const m=dist(o,p)*KU;if(m>.1)out.push(`Spostato di ${m.toFixed(2)} m: ${d(p)}`);if(String(o.h)!==String(p.h))out.push(`Quota da ${o.h===''?'-':o.h} a ${p.h===''?'-':p.h} cm: ${d(p)}`)}});
  a.punti.forEach(p=>{if(!B.has(p.id))out.push('Eliminato: '+d(p))});return out}
function firma(cv){const x=cv.getContext('2d'),S=[];let c=null;const p=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  const dis=()=>{const r=cv.getBoundingClientRect();cv.width=r.width*2;cv.height=r.height*2;x.lineWidth=4;x.lineCap='round';x.strokeStyle='#111';S.forEach(s=>{x.beginPath();s.forEach((q,i)=>x[i?'lineTo':'moveTo'](q[0]*cv.width,q[1]*cv.height));x.stroke()})};
  cv.onpointerdown=e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}c=[p(e)];S.push(c)};cv.onpointermove=e=>{if(c){c.push(p(e));dis()}};cv.onpointerup=cv.onpointercancel=()=>c=null;return{S,pulisci(){S.length=0;dis()}}}
function verbale(){const prec=LAV.verbali[LAV.verbali.length-1],ist=istantanea(),dif=prec&&prec.ist?differenze(prec.ist,ist):null;
  dialogo(`<div data-fermo></div><h2>📝 Verbale di sopralluogo n. ${LAV.verbali.length+1}</h2><label class="campo">Data e ora<input id="vb-d" value="${esc(quandoTxt(Date.now()))}"></label><label class="campo">Presenti<textarea id="vb-p" rows="2" placeholder="Nome, ruolo"></textarea></label><label class="campo">Osservazioni e disposizioni<textarea id="vb-n" rows="5"></textarea></label>
  <p class="hint">${dif?`Modifiche dal verbale n. ${LAV.verbali.length} (${esc(prec.data)}): <b>${dif.length}</b>, elencate in automatico.`:'È il primo verbale: i prossimi elencheranno da soli le modifiche rispetto a questo.'}</p>
  <div class="firme"><div>Direttore lavori<canvas id="vb-f1"></canvas><button class="mini" id="vb-c1">Cancella</button></div><div>Impresa / committente<canvas id="vb-f2"></canvas><button class="mini" id="vb-c2">Cancella</button></div></div>
  <p class="hint">Firma disegnata a mano: non è una firma digitale. Dopo il salvataggio il verbale non si modifica più.</p><div class="fila"><button id="vb-ok" class="on">✓ Salva e crea PDF</button><button id="vb-no">Annulla</button></div>`);
  const a=firma($('vb-f1')),b=firma($('vb-f2'));$('vb-c1').onclick=()=>a.pulisci();$('vb-c2').onclick=()=>b.pulisci();$('vb-no').onclick=()=>chiudiDlg();
  $('vb-ok').onclick=async()=>{const C=computo(),da=prec?prec.quando:0,v={n:LAV.verbali.length+1,quando:Date.now(),data:$('vb-d').value,presenti:$('vb-p').value,note:$('vb-n').value,firme:[a.S,b.S],cant:{...LAV.cant},ist,dif,conta:Object.keys(C.tipi).map(k=>[T[k].n,C.tipi[k].tot]),scat:Object.keys(C.scat).map(k=>['Scatola '+TIPI[k].s,C.scat[k].tot]),foto:LAV.alleg.filter(x=>x.tipo==='foto'&&x.quando>da).map(x=>x.id)};
    LAV.verbali.push(v);_sporco=true;if(!await salvaOra()){LAV.verbali.pop();return}chiudiDlg();await pdfVerbale(v)}}
async function pdfVerbale(v){const p=new Pdf(),F=new Flusso(p,'Verbale di sopralluogo n. '+v.n);[['Data',v.data],['Lavoro',LAV.nome],['Cantiere',v.cant.indirizzo],['Committente',v.cant.committente],['Direttore lavori',v.cant.dl],['Impresa',v.cant.impresa],['Presenti',v.presenti]].forEach(([l,t])=>{const y=F.y;F.par(t||'-',{dx:36});p.testo(l,15,y,3.3,{g:1})});
  F.titolo('Osservazioni e disposizioni');F.par(v.note||'Nessuna.');if(v.dif){F.titolo('Modifiche dal verbale precedente');if(v.dif.length)v.dif.forEach(d=>F.par('- '+d));else F.par('Nessuna modifica ai punti.')}
  F.titolo('Stato dei punti');const c=[...v.conta,...v.scat];F.par(c.length?c.map(x=>x[1]+' x '+x[0]).join(', ')+'.':'Nessun punto inserito.');
  let col=0,mancanti=0;const foto=[];for(const id of v.foto||[]){const d=await dbGet(`all:${LAV.id}:${id}`),a=LAV.alleg.find(x=>x.id===id);if(d&&a)foto.push([d,a]);else mancanti++}
  if(foto.length||mancanti){F.titolo('Foto');if(mancanti)F.par(mancanti+' foto eliminate dopo il verbale.')}foto.forEach(([d,a])=>{if(!col)F.spazio(78);const x=15+col*92;p.foto(d,x,F.y-3,88,66);p.testo(p.righe(`${a.dove} - ${quandoTxt(a.quando)}`,88,2.7)[0],x,F.y+67,2.7);if(col)F.y+=78;col=1-col});if(col)F.y+=78;
  F.spazio(45);F.y+=6;['Direttore lavori','Impresa / committente'].forEach((t,i)=>{const x=15+i*95;p.testo(t,x,F.y,3.3,{g:1});(v.firme[i]||[]).forEach(s=>p.poli(s.map(q=>[x+q[0]*80,F.y+3+q[1]*27]),{sp:.4}));p.linea(x,F.y+31,x+80,F.y+31)});
  await consegna(p.blob(),`${nomeFile(LAV.nome)}_verbale_${v.n}.pdf`)}

// ===== Finestra Esporta =====
$('espb').onclick=()=>{const u=unlinked().length,np=proposte().length,z=zona(false),f0=Object.keys(FORMATI).find(f=>(scalaChe(f,z)||999)<=50)||'A3';
  const b=dialogo(`<h2>📤 Esporta</h2>${u?`<p class="avv">⚠ ${u} punti senza collegamento. Puoi esportare lo stesso. <button class="mini" id="ex-u">Mostrameli</button></p>`:''}${np?`<p class="avv">⚠ ${np} porte e finestre proposte e non confermate: non entrano nei documenti.</p>`:''}
  <h3>Tavola PDF</h3><div class="riga"><label>Formato <select id="ex-f">${Object.keys(FORMATI).map(f=>`<option ${f===f0?'selected':''}>${f}</option>`).join('')}</select></label><label>Scala <select id="ex-s"></select></label><label><input type="checkbox" id="ex-t"> Tutta la pianta</label></div>
  <div class="riga"><label><input type="checkbox" id="ex-l" checked> Legenda e computo</label><label><input type="checkbox" id="ex-p" checked> Prospetti quotati</label><button id="ex-pdf" class="on">Crea PDF</button></div>
  <h3>Altri documenti</h3><div class="fila"><button id="ex-dxf">📐 DXF per il CAD</button><button id="ex-xls">📊 Excel</button><button id="ex-ver">📝 Nuovo verbale</button><button id="ex-bk">💾 Copia del lavoro</button></div>
  ${LAV.verbali.length?`<h3>Verbali salvati</h3><div class="fila">${LAV.verbali.map((v,i)=>`<button class="mini" data-vb="${i}">N. ${i+1} · ${esc(v.data)}</button>`).join('')}</div>`:''}<div class="fila"><button id="ex-x">Chiudi</button></div>`);
  const agg=()=>{const m=scalaChe($('ex-f').value,zona($('ex-t').checked)),s=$('ex-s'),v=SCALE.filter(n=>m&&n>=m);s.innerHTML=v.map(n=>`<option value="${n}">1:${n}</option>`).join('')||'<option value="">non ci sta</option>';$('ex-pdf').disabled=!v.length};agg();$('ex-f').onchange=$('ex-t').onchange=agg;
  const crea=(fn,nome)=>async()=>{let f;try{f=fn()}catch(e){flash('Documento non creato: '+(e&&e.message||e));return}if(await consegna(f,nomeFile(LAV.nome)+nome))flash('Documento creato')};
  $('ex-pdf').onclick=crea(()=>{const p=new Pdf();tavola(p,$('ex-f').value,+$('ex-s').value,$('ex-t').checked);if($('ex-l').checked)pagLegenda(p);if($('ex-p').checked)pagProspetti(p);return p.blob()},'_impianto.pdf');
  $('ex-dxf').onclick=crea(creaDxf,'_impianto.dxf');$('ex-xls').onclick=crea(creaXlsx,'_computo.xlsx');$('ex-ver').onclick=verbale;$('ex-bk').onclick=()=>salvaSuFile(LAV.id);$('ex-x').onclick=()=>chiudiDlg();
  if($('ex-u'))$('ex-u').onclick=()=>{chiudiDlg();modo('collega')};b.querySelectorAll('[data-vb]').forEach(x=>x.onclick=()=>pdfVerbale(LAV.verbali[+x.dataset.vb]).catch(e=>flash('Verbale non creato: '+(e&&e.message||e))))};
