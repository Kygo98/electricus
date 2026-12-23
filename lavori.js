// ===== Finestre di dialogo interne (alert/confirm/prompt sono bloccati in alcune app) =====
const DLG=document.createElement('div');DLG.id='dlg';DLG.style.display='none';document.body.appendChild(DLG);
let _dlgFine=null;
function dialogo(html,alChiudere){DLG.innerHTML=`<div class="box">${html}</div>`;DLG.style.display='flex';_dlgFine=alChiudere||null;return DLG.firstChild}
function chiudiDlg(v){DLG.style.display='none';DLG.innerHTML='';const f=_dlgFine;_dlgFine=null;if(f)f(v)}
DLG.addEventListener('click',e=>{if(e.target===DLG&&!DLG.querySelector('[data-fermo]'))chiudiDlg()});
const chiedi=(tit,testo,bott)=>new Promise(ok=>{const b=dialogo(`<h2>${esc(tit)}</h2><p>${esc(testo)}</p><div class="fila">${bott.map((x,i)=>`<button data-r="${i}" class="${x[2]||''}">${esc(x[0])}</button>`).join('')}</div>`,ok);b.querySelectorAll('[data-r]').forEach(x=>x.onclick=()=>chiudiDlg(bott[x.dataset.r][1]))});
const scrivi=(tit,val='')=>new Promise(ok=>{const b=dialogo(`<h2>${esc(tit)}</h2><input id="dl-t" value="${esc(val)}" style="width:100%"><div class="fila"><button id="dl-ok" class="on">✓ Salva</button><button id="dl-no">Annulla</button></div>`,ok),i=$('dl-t');i.focus();i.select();
  const v=()=>chiudiDlg(i.value.trim());$('dl-ok').onclick=v;i.onkeydown=e=>{if(e.key==='Enter')v()};$('dl-no').onclick=()=>chiudiDlg()});

// ===== Archivio sull'iPad (IndexedDB) =====
// chiavi: job:<id> = lavoro · dxf:<id> = disegno originale · all:<id>:<n> = foto/audio · attivo = ultimo aperto · corrente = vecchio formato (fino a v9)
let LAV=null,DXFRAW=null,_db=null,_tmr=null,_pronto=false,_sporco=false;
function db(){return _db||(_db=new Promise((ok,ko)=>{const r=indexedDB.open('electricus',1);r.onupgradeneeded=()=>r.result.createObjectStore('lavori');r.onsuccess=()=>ok(r.result);r.onerror=()=>{_db=null;ko(r.error)}}))}
async function dbTx(modo,fn){const d=await db();return new Promise((ok,ko)=>{const t=d.transaction('lavori',modo),s=t.objectStore('lavori'),q=fn(s);t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error||new Error('spazio esaurito'))})}
const dbSet=(k,v)=>dbTx('readwrite',s=>s.put(v,k)),dbGet=k=>dbTx('readonly',s=>s.get(k)),dbDel=k=>dbTx('readwrite',s=>s.delete(k));
const tra=p=>IDBKeyRange.bound(p,p+'\uffff');
const vuotoCant=()=>({indirizzo:'',committente:'',impresa:'',dl:'',data:new Date().toLocaleDateString('it-IT')});
const nuovoLav=nome=>({id:Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),nome,cant:vuotoCant(),scat:null,alleg:[],verbali:[],creato:Date.now(),backup:0});
const stato=()=>({...LAV,dxfNome:DXFNAME,items,links,nid,stanze:STANZE,nst,quando:Date.now()});
const vuoto=()=>!DXFRAW&&!items.length&&!STANZE.length;
function indicaSalvato(t){$('sav').textContent=t}
function salva(){if(!_pronto||!LAV)return;_sporco=true;indicaSalvato('…');clearTimeout(_tmr);_tmr=setTimeout(salvaOra,400)}
async function salvaOra(){clearTimeout(_tmr);if(!_sporco||!LAV)return true;if(vuoto()&&!LAV.salvato){_sporco=false;indicaSalvato('');return true}
  _sporco=false;LAV.salvato=1;try{await dbSet('job:'+LAV.id,stato());if(!_sporco)indicaSalvato('✓ salvato');return true}catch(e){_sporco=true;indicaSalvato('⚠ non salvato');flash('Salvataggio non riuscito: '+(e&&e.message||e)+'. Salva il lavoro su file da 📁 Lavori');return false}}
// quando si chiude o si passa a un'altra app si salva subito, senza aspettare
document.addEventListener('visibilitychange',()=>{if(document.hidden)salvaOra()});window.addEventListener('pagehide',()=>salvaOra());
const _draw=draw;draw=function(){_draw();salva()};

function intestazione(){$('meta').textContent=LAV?LAV.nome+(LAV.cant.indirizzo?' – '+LAV.cant.indirizzo:'')+(DXFNAME?' · '+DXFNAME:''):''}
const leggiDxf=raw=>new (DxfParser.default||DxfParser)().parseSync(raw);
// ripulisce ciò che arriva dall'archivio o da un file esterno
function pulisci(L){const n=v=>typeof v==='number'&&isFinite(v),A=v=>Array.isArray(v)?v:[],t=v=>v==null?'':String(v);
  const it=A(L.items).filter(i=>i&&Object.prototype.hasOwnProperty.call(T,i.t)&&n(i.x)&&n(i.y)&&n(i.id)).map(i=>{const o={id:i.id,t:i.t,x:i.x,y:i.y,h:i.h===''||i.h==null?'':+i.h||0,note:t(i.note)};if(n(i.box))o.box=i.box;if(n(i.m))o.m=i.m;if(n(i.gr))o.gr=i.gr;if(n(i.mx)&&n(i.my)){o.mx=i.mx;o.my=i.my}return o});
  const st=A(L.stanze).filter(s=>s&&n(s.id)&&A(s.pts).length>2&&s.pts.every(p=>p&&n(p.x)&&n(p.y))).map(s=>({id:s.id,nome:t(s.nome),H:n(s.H)?s.H:0,...(s.ap?{ap:1}:{}),pts:s.pts.map(p=>({x:p.x,y:p.y})),pw:Object.fromEntries(Object.entries(s.pw||{}).filter(([,D])=>D).map(([i,D])=>[i,{id:n(D.id)?D.id:0,H:n(D.H)?D.H:0,solo:!!D.solo,el:A(D.el).filter(e=>e&&Object.prototype.hasOwnProperty.call(TIPI,e.t)&&[e.x,e.y,e.w,e.h].every(n)&&!(e.auto&&!it.some(i=>i.box===e.id))).map(e=>{const o={id:n(e.id)?e.id:uid(),t:e.t,x:e.x,y:e.y,w:e.w,h:e.h};if(e.prop)o.prop=1;if(e.auto)o.auto=1;if(e.tutta)o.tutta=1;return o})}]))}));
  const c=L.cant||{},V=vuotoCant();
  return{items:it,links:A(L.links).filter(l=>l&&n(l.a)&&n(l.b)).map(l=>({a:l.a,b:l.b})),stanze:st,nid:1+Math.max(n(L.nid)?L.nid-1:0,0,...it.map(i=>i.id)),nst:1+Math.max(n(L.nst)?L.nst-1:0,0,...st.map(s=>s.id)),
    nome:t(L.nome)||'Lavoro',cant:Object.fromEntries(Object.keys(V).map(k=>[k,t(c[k])])),scat:L.scat&&['s503','s504','s506'].every(k=>A(L.scat[k]).length===2&&L.scat[k].every(v=>n(v)&&v>0))?{marca:t(L.scat.marca),s503:L.scat.s503,s504:L.scat.s504,s506:L.scat.s506}:null,
    alleg:A(L.alleg).filter(a=>a&&n(a.id)&&(a.tipo==='foto'||a.tipo==='audio')).map(a=>({id:a.id,tipo:a.tipo,su:a.su&&n(a.su.p)?{p:a.su.p}:a.su&&n(a.su.w)?{w:a.su.w}:{},quando:n(a.quando)?a.quando:0,mini:/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(a.mini)?a.mini:'',dove:t(a.dove)})),
    verbali:A(L.verbali),creato:n(L.creato)?L.creato:Date.now(),backup:n(L.backup)?L.backup:0}}
// mette un lavoro sullo schermo. dxf già letto (così se il file è rotto non si tocca il lavoro aperto)
function mostra(rec,raw,dxf,dxfNome){_pronto=false;PROS.style.display='none';PV=null;PCLIP=null;const P=pulisci(rec);
  if(!(dxf&&loadDxf(dxf,dxfNome)))pianoEsempio();DXFRAW=dxf?raw:null;
  LAV={id:rec.id,nome:P.nome,cant:P.cant,scat:P.scat,alleg:P.alleg,verbali:P.verbali,creato:P.creato,backup:P.backup,salvato:rec.salvato};
  items=P.items;links=P.links;nid=P.nid;nst=P.nst;STANZE=P.stanze.map(normalizza);hist=[];sel=null;_pronto=true;modo(null);intestazione()}
async function apriLavoro(id){if(!await salvaOra())return;const rec=await dbGet('job:'+id);if(!rec){flash('Lavoro non trovato');return}
  const raw=await dbGet('dxf:'+id);let dxf=null;if(raw)try{dxf=leggiDxf(raw)}catch(e){flash('Il disegno di questo lavoro non si legge: '+e.message);return}
  mostra(rec,raw,dxf,rec.dxfNome);await dbSet('attivo',id);return true}
async function tuttiLavori(){return(await dbTx('readonly',s=>s.getAll(tra('job:'))))||[]}

// ----- apertura di un DXF: nuovo lavoro oppure aggiornamento della pianta -----
async function testoFile(f){const b=await f.arrayBuffer();try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(_){return new TextDecoder('windows-1252').decode(b)}}
$('dxff').onchange=async ev=>{const f=ev.target.files[0];ev.target.value='';if(!f)return;
  if(/\.dwg$/i.test(f.name)){chiedi('File DWG','Il formato DWG non si può leggere direttamente. Dal CAD usa «Salva con nome» e scegli DXF, poi apri quello.',[['Ho capito',1,'on']]);return}
  let raw,dxf;try{raw=await testoFile(f);dxf=leggiDxf(raw);if(!dxf||!(dxf.entities||[]).length)throw new Error('nessun elemento nel disegno')}catch(e){flash('Errore DXF: '+(e&&e.message||e));return}
  let come='nuovo';if(!vuoto()){come=await chiedi('Apri '+f.name,`È aperto il lavoro «${LAV.nome}», che resta salvato. Vuoi iniziare un nuovo lavoro o usare questo disegno come nuova pianta dello stesso lavoro? Nel secondo caso punti e stanze restano dove sono.`,[['Nuovo lavoro','nuovo','on'],['Aggiorna la pianta','pianta'],['Annulla',null]]);if(!come)return}
  if(!await salvaOra())return;
  const rec=come==='pianta'?stato():{...nuovoLav(f.name.replace(/\.dxf$/i,'')),salvato:1};
  try{await dbSet('dxf:'+rec.id,raw)}catch(e){flash('Spazio non sufficiente per salvare il disegno: '+(e&&e.message||e));return}
  mostra(rec,raw,dxf,f.name);_sporco=true;await salvaOra();await dbSet('attivo',LAV.id);chiudiDlg();if(come==='nuovo')datiLavoro()};

// ----- elenco dei lavori -----
const quandoTxt=t=>t?new Date(t).toLocaleString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'mai';
$('lavb').onclick=elencoLavori;
async function elencoLavori(){await salvaOra();const L=(await tuttiLavori()).sort((a,b)=>b.quando-a.quando);
  const b=dialogo(`<h2>📁 Lavori</h2><div class="fila"><button id="lv-dxf" class="on">📐 Nuovo da DXF</button><button id="lv-imp">📂 Apri lavoro da file</button><button id="lv-dati">✏ Dati del lavoro aperto</button></div>
  ${L.length?L.map(l=>`<div class="lav ${l.id===LAV.id?'att':''}"><div><b>${esc(l.nome)}</b>${l.id===LAV.id?' <small>(aperto)</small>':''}<br><small>${esc(l.cant&&l.cant.indirizzo||'')} ${l.items.length} punti · ${(l.stanze||[]).length} stanze · modificato ${quandoTxt(l.quando)}<br>Copia su file: ${quandoTxt(l.backup)}</small></div><div class="fila"><button data-ap="${l.id}" ${l.id===LAV.id?'disabled':''}>Apri</button><button data-sv="${l.id}">💾 Salva su file</button><button data-el="${l.id}">🗑</button></div></div>`).join(''):'<p class="hint">Nessun lavoro salvato. Apri un DXF per iniziare.</p>'}
  <p class="hint">I lavori stanno solo nella memoria di questa app, su questo dispositivo. «Salva su file» crea una copia completa (disegno, stanze, prospetti, foto) da tenere in File, iCloud o dove vuoi: falla a fine sopralluogo.</p><div class="fila"><button id="lv-x">Chiudi</button></div>`);
  $('lv-x').onclick=()=>chiudiDlg();$('lv-dxf').onclick=()=>$('dxff').click();$('lv-imp').onclick=()=>$('impf').click();$('lv-dati').onclick=datiLavoro;
  b.querySelectorAll('[data-ap]').forEach(x=>x.onclick=async()=>{if(await apriLavoro(x.dataset.ap))chiudiDlg()});
  b.querySelectorAll('[data-sv]').forEach(x=>x.onclick=()=>salvaSuFile(x.dataset.sv));
  b.querySelectorAll('[data-el]').forEach(x=>x.onclick=async()=>{const l=L.find(k=>k.id===x.dataset.el);
    if(await chiedi(`Eliminare «${l.nome}»?`,`Si cancellano disegno, ${l.items.length} punti, ${(l.stanze||[]).length} stanze e foto. Non si può annullare. Ultima copia su file: ${quandoTxt(l.backup)}.`,[['Elimina per sempre',1],['No, tieni',0,'on']])){
      const mio=l.id===LAV.id;if(mio){clearTimeout(_tmr);_sporco=false}
      await dbTx('readwrite',s=>{s.delete('job:'+l.id);s.delete('dxf:'+l.id);s.delete(tra('all:'+l.id+':'))});
      if(mio){const r=(await tuttiLavori()).sort((a,b)=>b.quando-a.quando)[0];LAV=null;if(!(r&&await apriLavoro(r.id)))mostra(nuovoLav('Nuovo lavoro'),null,null)}}
    elencoLavori()})}
function datiLavoro(){const c=LAV.cant,s=LAV.scat||SCAT0,r=(k,l,v)=>`<label class="campo">${l}<input data-c="${k}" value="${esc(v)}"></label>`,m=(k,l)=>`<label>${l} <input data-s="${k}" data-j="0" type="number" step="0.1" value="${s[k][0]}"> × <input data-s="${k}" data-j="1" type="number" step="0.1" value="${s[k][1]}"></label>`;
  const b=dialogo(`<h2>Dati del lavoro</h2>${r('nome','Nome',LAV.nome)}${r('indirizzo','Cantiere / indirizzo',c.indirizzo)}${r('committente','Committente',c.committente)}${r('impresa','Impresa elettrica',c.impresa)}${r('dl','Direttore lavori',c.dl)}${r('data','Data sopralluogo',c.data)}
  <h3>Misure esterne delle scatole (cm)</h3>${r('marca','Marca e modello',s.marca)}<div class="riga">${m('s503','503')}${m('s504','504')}${m('s506','506')}</div><p class="hint">Valori iniziali: BTicino 503E 108×74, 504E 135×74, 506L 183,5×90 mm. Con un'altra marca copiali dalla scheda tecnica.</p>
  <div class="fila"><button id="dt-ok" class="on">✓ Salva</button><button id="dt-no">Annulla</button></div>`);
  $('dt-no').onclick=()=>chiudiDlg();$('dt-ok').onclick=()=>{const v=k=>b.querySelector(`[data-c="${k}"]`).value.trim();LAV.nome=v('nome')||LAV.nome;Object.keys(c).forEach(k=>c[k]=v(k));
    const N={marca:v('marca')};let ok=true;['s503','s504','s506'].forEach(k=>{N[k]=[0,1].map(j=>+b.querySelector(`[data-s="${k}"][data-j="${j}"]`).value);if(!N[k].every(x=>x>=3&&x<=60))ok=false});
    if(!ok){flash('Misure delle scatole non valide');return}
    LAV.scat=N;STANZE.forEach(S=>S.pw.forEach(D=>D.el.forEach(e=>{if(!TIPI[e.t].box)return;const x=e.x+e.w/2,y=e.y+e.h/2;[e.w,e.h]=N[e.t];e.x=x-e.w/2;e.y=y-e.h/2})));hist=[]; // le misure valgono per tutte: gli stati precedenti non sono più coerenti
    chiudiDlg();intestazione();aggiorna()}}

// ----- copia completa su file e ritorno -----
const nomeFile=s=>s.replace(/[^\p{L}\p{N} _-]/gu,'').trim().replace(/\s+/g,'_').slice(0,60)||'lavoro';
// iPad: foglio Condividi (Salva su File, Mail…); computer: scaricamento
async function consegna(blob,nome){const f=new File([blob],nome,{type:blob.type});const touch=navigator.maxTouchPoints>1;
  const scarica=()=>{const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};
  if(!(touch&&navigator.canShare&&navigator.canShare({files:[f]}))){scarica();return true}
  try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}
  // la condivisione deve partire da un tocco: se il file ci ha messo troppo, si chiede un altro tocco
  return new Promise(ok=>{dialogo(`<h2>File pronto</h2><p>${esc(nome)}</p><div class="fila"><button id="cs-s" class="on">📤 Condividi / Salva</button><button id="cs-d">Scarica</button></div>`,ok);
    $('cs-s').onclick=async()=>{try{await navigator.share({files:[f]});chiudiDlg(true)}catch(e){if(e.name!=='AbortError'){scarica();chiudiDlg(true)}}};$('cs-d').onclick=()=>{scarica();chiudiDlg(true)}})}
async function pacchetto(id){const rec=await dbGet('job:'+id),raw=await dbGet('dxf:'+id),alleg={};for(const a of rec.alleg||[])alleg[a.id]=await dbGet(`all:${id}:${a.id}`);
  return JSON.stringify({electricus:1,lavoro:rec,dxf:raw||null,allegati:alleg})}
async function salvaSuFile(id){if(!await salvaOra())return;const rec=await dbGet('job:'+id);if(!rec){flash('Questo lavoro è ancora vuoto');return}
  if(await consegna(new Blob([await pacchetto(id)],{type:'application/json'}),`${nomeFile(rec.nome)}_${new Date().toISOString().slice(0,10)}.electricus.json`)){const t=Date.now();if(id===LAV.id){LAV.backup=t;_sporco=true;await salvaOra()}else{rec.backup=t;await dbSet('job:'+id,rec)}elencoLavori()}}
async function importa(testo){let P;try{P=JSON.parse(testo)}catch(_){throw new Error('non è un file di Electricus')}
  if(!P||P.electricus!==1||!P.lavoro)throw new Error('non è una copia completa di Electricus');
  const dxf=P.dxf?leggiDxf(P.dxf):null;if(!await salvaOra())return;const nomi=(await tuttiLavori()).map(l=>l.nome),L=pulisci(P.lavoro),id=nuovoLav('').id;
  L.alleg=L.alleg.filter(a=>/^data:(image|audio)\/[\w.+-]+(;[\w=.\-]+)*;base64,[A-Za-z0-9+/=]+$/.test((P.allegati||{})[a.id]||''));
  const rec={...L,id,salvato:1,nome:nomi.includes(L.nome)?L.nome+' (copia)':L.nome,dxfNome:P.lavoro.dxfNome==null?null:String(P.lavoro.dxfNome),quando:Date.now(),backup:0};
  await dbTx('readwrite',s=>{if(P.dxf)s.put(P.dxf,'dxf:'+id);L.alleg.forEach(a=>s.put(P.allegati[a.id],`all:${id}:${a.id}`));s.put(rec,'job:'+id)});return apriLavoro(id)}
$('impf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(await importa(await f.text())){chiudiDlg();flash('Aperto «'+LAV.nome+'»: '+items.length+' punti, '+STANZE.length+' stanze')}}catch(x){flash('File non aperto: '+(x&&x.message||x))}};

// ===== Foto e note vocali legate a un punto {p:id} o a una parete {w:id} =====
const stesso=(a,b)=>(a.p!=null&&a.p===b.p)||(a.w!=null&&a.w===b.w);
const htmlAlleg=su=>`<div class="riga alleg"><button data-foto>📷 Foto</button><button data-voce>🎙 Nota vocale</button>${LAV.alleg.filter(a=>stesso(a.su,su)).map(a=>`<button class="mini" data-ved="${a.id}">${a.tipo==='foto'?`<img src="${a.mini}" alt="foto">`:'▶ '+quandoTxt(a.quando)}</button>`).join('')}</div>`;
function legaAlleg(el,su,dopoAll){el.querySelector('[data-foto]').onclick=()=>{const i=$('fotof');i.onchange=async()=>{const f=i.files[0];i.value='';if(!f)return;try{await aggiungiFoto(f,su);dopoAll()}catch(e){flash('Foto non salvata: '+(e&&e.message||e))}};i.click()};
  el.querySelector('[data-voce]').onclick=()=>registra(su,dopoAll);el.querySelectorAll('[data-ved]').forEach(b=>b.onclick=()=>vediAlleg(+b.dataset.ved,dopoAll))}
function doveSu(su){if(su.p!=null){const i=items.find(x=>x.id===su.p);return i?T[i.t].n+' · '+nomeStanza(i):''}for(const S of STANZE){const i=S.pw.findIndex(D=>D.id===su.w);if(i>=0)return S.nome+' · parete '+(i+1)}return''}
async function aggiungiAlleg(tipo,su,dati,mini=''){const a={id:uid(),tipo,su,quando:Date.now(),mini,dove:doveSu(su)},id=LAV.id;await dbSet(`all:${id}:${a.id}`,dati);if(LAV.id===id){LAV.alleg.push(a);_sporco=true;await salvaOra()}return a}
async function aggiungiFoto(f,su){const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const rid=(m,q)=>{const k=Math.min(1,m/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)};
  return await aggiungiAlleg('foto',su,rid(1600,.8),rid(90,.6))}finally{URL.revokeObjectURL(u)}}
async function registra(su,dopoAll){if(!navigator.mediaDevices||!window.MediaRecorder){flash('Registrazione non disponibile su questo dispositivo');return}
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(_){flash('Microfono non autorizzato: abilitalo nelle impostazioni di Safari');return}
  const r=new MediaRecorder(st),pz=[];let tieni=false;r.ondataavailable=e=>e.data.size&&pz.push(e.data);
  const t0=Date.now(),fine=()=>{clearInterval(tk);if(r.state!=='inactive')r.stop()};
  r.onstop=async()=>{st.getTracks().forEach(t=>t.stop());if(!tieni||!pz.length)return;const url=await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(new Blob(pz,{type:r.mimeType||'audio/mp4'}))});try{await aggiungiAlleg('audio',su,url.replace(/;\s+/g,';'));dopoAll()}catch(e){flash('Nota non salvata: '+(e&&e.message||e))}};
  dialogo(`<div data-fermo></div><h2>🎙 Registrazione… <span id="rg-t">0:00</span></h2><div class="fila"><button id="rg-ok" class="on">⏹ Ferma e salva</button><button id="rg-no">Annulla</button></div>`,fine);
  const tk=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);if($('rg-t'))$('rg-t').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(s>=180){tieni=true;chiudiDlg()}},500);
  $('rg-ok').onclick=()=>{tieni=true;chiudiDlg()};$('rg-no').onclick=()=>chiudiDlg();r.start()}
async function vediAlleg(id,dopoAll){const a=LAV.alleg.find(x=>x.id===id),d=a&&await dbGet(`all:${LAV.id}:${id}`);if(!d){flash('Allegato non trovato');return}
  dialogo(`<h2>${esc(a.dove||'Allegato')}</h2><p class="hint">${quandoTxt(a.quando)}</p>${a.tipo==='foto'?`<img src="${esc(d)}" style="max-width:100%;max-height:60vh">`:`<audio controls src="${esc(d)}" style="width:100%"></audio>`}<div class="fila"><button id="al-x" class="on">Chiudi</button><button id="al-d">🗑 Elimina</button></div>`);
  $('al-x').onclick=()=>chiudiDlg();$('al-d').onclick=async()=>{if(!await chiedi('Eliminare questo allegato?','Non si può annullare.',[['Elimina',1],['No',0,'on']]))return;LAV.alleg=LAV.alleg.filter(x=>x!==a);await dbDel(`all:${LAV.id}:${id}`);_sporco=true;await salvaOra();dopoAll()}}

// ===== Avvio =====
async function avvia(){try{
    // lavoro salvato dalle versioni fino alla 9: diventa il primo dell'elenco (l'originale non si tocca)
    if(!await dbGet('migrato')){const L=await dbGet('corrente');if(L&&(L.dxf||(L.items||[]).length)){const id=nuovoLav('').id,rec={...pulisci(L),id,salvato:1,nome:(L.nome||'Lavoro').replace(/\.dxf$/i,''),cant:vuotoCant(),dxfNome:L.nome||null,quando:L.quando||Date.now()};
      await dbTx('readwrite',s=>{if(L.dxf)s.put(L.dxf,'dxf:'+id);s.put(rec,'job:'+id);s.put(id,'attivo');s.put(1,'migrato')})}else await dbSet('migrato',1)}
    const id=await dbGet('attivo');if(id&&await dbGet('job:'+id)&&await apriLavoro(id))return}catch(e){flash('Archivio non leggibile: '+(e&&e.message||e))}
  mostra(nuovoLav('Nuovo lavoro'),null,null);flash('Piantina di esempio: apri un DXF da 📁 Lavori')}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(_){}
document.addEventListener('gesturestart',e=>e.preventDefault()); // niente zoom di Safari su tutta la pagina
if('serviceWorker' in navigator&&location.protocol==='https:'){const c=navigator.serviceWorker,prima=!!c.controller;
  c.register('sw.js',{updateViaCache:'none'}).then(r=>{const g=()=>r.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden)g()})}).catch(()=>{});
  c.addEventListener('controllerchange',()=>{if(!prima)return;const b=$('agg');b.style.display='';b.onclick=async()=>{if(await salvaOra())location.reload()}})}
else if('serviceWorker' in navigator)navigator.serviceWorker.getRegistrations().then(r=>r.forEach(x=>x.unregister())); // in prova sul PC: sempre i file veri, mai la copia
avvia();
