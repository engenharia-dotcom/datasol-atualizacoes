'use strict';
const $=s=>document.querySelector(s),NAT=typeof N!=='undefined'?N:null;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const dois=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+dois(d.getMonth()+1)+'-'+dois(d.getDate());
const hojeReal=()=>iso(new Date()),hora=()=>{const d=new Date;return dois(d.getHours())+':'+dois(d.getMinutes())};
const dt=s=>new Date(s+'T12:00:00'),br=s=>s.slice(8)+'/'+s.slice(5,7),brA=s=>br(s)+'/'+s.slice(0,4),sem=s=>dt(s).toLocaleDateString('pt-BR',{weekday:'long'});
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],nMes=m=>MES[+m.slice(5)-1]+' de '+m.slice(0,4);
const maisMes=(m,n)=>{const d=new Date(+m.slice(0,4),+m.slice(5)-1+n,1);return d.getFullYear()+'-'+dois(d.getMonth()+1)},ult=m=>iso(new Date(+m.slice(0,4),+m.slice(5),0));
const difD=(a,b)=>Math.round((dt(b)-dt(a))/864e5),id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8),pl=(n,a,b)=>n+' '+(n===1?a:b);
const cop=x=>JSON.parse(JSON.stringify(x)),igual=x=>Array.isArray(x)?'['+x.map(igual)+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>k+':'+igual(x[k]))+'}':JSON.stringify(x)??'',semAc=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

/* ---------- guarda no celular: um banco para cada obra ---------- */
let OB=null,ORIG='real';          // obra aberta; ORIG: real | exemplo
const IT=new Map();               // id -> {id,tipo,dia,c,apagado,sujo}
const hoje=()=>ORIG==='exemplo'?OB.hoje:hojeReal();
let _db=null;
const pedido=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function abreBanco(o,orig){if(_db)_db.close();const r=indexedDB.open('datasol-'+orig+'-'+o,1);r.onupgradeneeded=()=>{for(const s of['itens','arq','meta'])r.result.createObjectStore(s)};_db=await pedido(r)}
const tx=(loja,modo,f)=>new Promise((ok,no)=>{const t=_db.transaction(loja,modo),r=f(t.objectStore(loja));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)});
const lMeta=k=>tx('meta','readonly',s=>s.get(k)),gMeta=(k,v)=>tx('meta','readwrite',s=>s.put(v,k));
const lArq=k=>tx('arq','readonly',s=>s.get(k)),gArq=(k,b,ok)=>tx('arq','readwrite',s=>s.put({b,ok:ok?1:0},k));
async function carrega(){IT.clear();for(const x of await tx('itens','readonly',s=>s.getAll()))IT.set(x.id,x)}
/** Guarda no celular e marca para enviar. */
function poe(tipo,i,dia,c,apagado){const x={id:i,tipo,dia:dia||null,c:cop(c),apagado:!!apagado,sujo:Date.now()+Math.random()};IT.set(i,x);
 return tx('itens','readwrite',s=>s.put(x,i)).then(()=>{sinc();return true}).catch(()=>{aviso('Não consegui salvar. Verifique o espaço livre do celular.');return false})}
const apaga=i=>{const x=IT.get(i);return poe(x.tipo,i,x.dia,x.c,true)};
const lista=t=>[...IT.values()].filter(x=>x.tipo===t&&!x.apagado);
const urls={};
async function url(k){if(urls[k])return urls[k];let a=await lArq(k);if(!a)a=await puxaArq(k);return a?urls[k]=URL.createObjectURL(a.b):''}

/* ---------- acesso: senha da obra ou senha geral ---------- */
const SES=()=>{try{return JSON.parse(localStorage.dsessao||'null')}catch(_){return null}};let TK=null; // {t,ate}
const hex=b=>[...new Uint8Array(b)].map(x=>dois(x.toString(16))).join('');
async function marca(s,sal){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(s),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(sal),iterations:150000},k,256))}
const cofre=()=>{try{return JSON.parse(localStorage.dcofre||'{}')}catch(_){return{}}};
class SemRede extends Error{}
async function http(cam,o={}){const c=new AbortController,t=setTimeout(()=>c.abort(),o.longo?120000:20000);try{return await fetch(SERVIDOR.url+cam,{...o,signal:c.signal,headers:{apikey:SERVIDOR.chave,...(o.headers||{})}})}catch(_){throw new SemRede('sem rede')}finally{clearTimeout(t)}}
async function pedeToken(tipo,corpo){const r=await http('/auth/v1/token?grant_type='+tipo,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(corpo)});if(r.ok)return r.json();if(r.status===400||r.status===401||r.status===403)return null;throw new SemRede('servidor '+r.status)}
function guardaToken(j,quem,obra){TK={t:j.access_token,ate:Date.now()+(j.expires_in-60)*1000};const c=cofre();c[quem]={...c[quem],r:j.refresh_token};localStorage.dcofre=JSON.stringify(c)}
/** Entra na obra. Devolve '' se deu certo ou a mensagem de erro. */
async function entra(obra,senha,lembra){
 if(!COM_SENHA){localStorage.dsessao=JSON.stringify({obra,orig:'real'});return''}
 if(!SERVIDOR.url)return'O servidor ainda não foi ligado.';
 const ger=obra==='geral',abre=quem=>localStorage.dsessao=JSON.stringify({obra:ger?null:obra,quem,orig:'real'});let semRede=false;
 for(const quem of ger?['geral']:[obra,'geral'])try{const j=await pedeToken('password',{email:quem+'@'+DOMINIO,password:senha});if(j){guardaToken(j,quem);const sal=id()+id(),c=cofre();c[quem]={...c[quem],sal,h:await marca(senha,sal),lembra:lembra?1:0};localStorage.dcofre=JSON.stringify(c);abre(quem);return''}}catch(x){if(!(x instanceof SemRede))throw x;semRede=true;break}
 if(!semRede)return ger?'Senha geral errada.':'Senha errada para esta obra.';
 for(const quem of ger?['geral']:[obra,'geral']){const c=cofre()[quem];if(c?.h&&await marca(senha,c.sal)===c.h){const t=cofre();t[quem].lembra=lembra?1:0;localStorage.dcofre=JSON.stringify(t);if(!ger&&!(localStorage.dobras||'').split(',').includes(obra))return'A primeira entrada nesta obra precisa de internet.';abre(quem);return''}}
 return'Sem internet. A primeira entrada precisa de internet; depois funciona sem.'}
/** Acesso lembrado neste celular que serve para a escolha (obra ou geral), ou ''. */
const lembrado=o=>{const c=cofre();return[o,'geral'].find(q=>q&&c[q]?.lembra&&c[q].r)||''};
const esquece=q=>{const c=cofre();if(c[q]){c[q].lembra=0;localStorage.dcofre=JSON.stringify(c)}};
let expirou=false;
async function token(){if(TK&&TK.ate>Date.now())return TK.t;const s=SES(),c=cofre()[s.quem];if(!c?.r){expirou=true;throw Error('entrar')}const j=await pedeToken('refresh_token',{refresh_token:c.r});if(!j){const t=cofre();if(t[s.quem]?.r===c.r){delete t[s.quem].r;localStorage.dcofre=JSON.stringify(t)}expirou=true;throw Error('entrar')}guardaToken(j,s.quem);return TK.t}
async function api(cam,o={}){for(let v=0;;v++){const r=await http(cam,{...o,headers:{authorization:'Bearer '+await token(),...(o.headers||{})}});if(r.status===401&&!v){TK=null;continue}return r}}

/* ---------- sincronização ---------- */
let _sin=false,_dnv=false,ESTADO={env:0,erro:'',em:''};
const conta=()=>[...IT.values()].filter(x=>x.sujo).length;
const temServ=()=>COM_SENHA&&ORIG==='real'&&!!SERVIDOR.url;
async function puxaArq(k){if(!temServ())return null;try{const r=await api('/storage/v1/object/authenticated/obras/'+OB.id+'/'+k,{longo:1});if(!r.ok)return null;const b=await r.blob();await gArq(k,b,1);return{b}}catch(_){return null}}
async function sinc(){if(!temServ()||!OB)return;if(_sin){_dnv=true;return}_sin=true;const obra=OB.id;let mudou=false;const mesma=()=>OB&&OB.id===obra&&ORIG==='real';
 try{do{_dnv=false;
  // 1. cronograma da obra
  let r=await api('/rest/v1/obras?select=dados,alterado&id=eq.'+obra);if(!r.ok)throw Error('obra '+r.status);const o=(await r.json())[0];if(!o)throw Error('acesso');if(!mesma())return;
  if(o.alterado!==await lMeta('alterado')){await gMeta('dados',o.dados);await gMeta('alterado',o.alterado);OB=o.dados;mudou=true}
  // 2. o que os outros celulares mandaram
  const desde=await lMeta('cursor');let ate=desde||'',pag=0;const f=desde?'&alterado=gt.'+encodeURIComponent(new Date(Date.parse(desde)-120000).toISOString()):'';
  for(;;){r=await api('/rest/v1/itens?select=id,tipo,dia,conteudo,apagado,alterado&obra=eq.'+obra+f+'&order=alterado.asc,id.asc&limit=500&offset='+pag);if(!r.ok)throw Error('itens '+r.status);const l=await r.json();if(!mesma())return;for(const s of l){if(await recebeItem(s))mudou=true;if(s.alterado>ate)ate=s.alterado}if(l.length<500)break;pag+=500}
  if(ate&&ate!==desde)await gMeta('cursor',ate);
  // 3. fotos e áudios, depois os registros
  for(const k of await tx('arq','readonly',s=>s.getAllKeys())){const a=await lArq(k);if(!mesma())return;if(!a||a.ok)continue;r=await api('/storage/v1/object/obras/'+obra+'/'+k,{method:'POST',headers:{'content-type':a.b.type||'application/octet-stream'},body:a.b,longo:1});if(!r.ok){const t=await r.text();if(!/Duplicate|already exists/i.test(t))throw Error('arquivo '+r.status)}await gArq(k,a.b,1)}
  const su=[...IT.values()].filter(x=>x.sujo);for(let i=0;i<su.length;i+=50){const lo=su.slice(i,i+50).map(x=>({...x}));
   r=await api('/rest/v1/itens?on_conflict=obra,id&select=id',{method:'POST',headers:{'content-type':'application/json',prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(lo.map(x=>({obra,id:x.id,tipo:x.tipo,dia:x.dia,conteudo:x.c,apagado:x.apagado})))});if(!r.ok)throw Error('envio '+r.status);const foi=new Set((await r.json()).map(x=>x.id));if(!mesma())return;
   for(const x of lo){const v=IT.get(x.id);if(!v||v.sujo!==x.sujo)continue;if(foi.has(x.id)){v.sujo=0;await tx('itens','readwrite',s=>s.put(v,v.id))}else{ // o servidor recusou: lá já existe um diário aprovado mais novo
     r=await api('/rest/v1/itens?select=id,tipo,dia,conteudo,apagado,alterado&obra=eq.'+obra+'&id=eq.'+encodeURIComponent(x.id));const s=(await r.json())[0];if(s){v.sujo=0;await recebeItem(s);mudou=true;aviso('O diário de '+(s.dia?br(s.dia):'hoje')+' já foi aprovado em outro celular. Fiquei com o aprovado.')}}}}
  ESTADO.erro='';ESTADO.em=hora()}while(_dnv&&mesma())}
 catch(x){ESTADO.erro=x instanceof SemRede?'rede':x.message;if(!(x instanceof SemRede))console.warn(x)}
 finally{_sin=false;if(mudou)refaz();else pintaEstado();if(_dnv){_dnv=false;setTimeout(sinc,200)}}}
async function recebeItem(s){const v=IT.get(s.id);if(v&&v.sujo){const a=s.tipo==='dia'&&s.conteudo.st==='aprovado'&&(s.conteudo.rev||0)>=(v.c.rev||0)&&!(v.c.st==='aprovado'&&(v.c.rev||0)===(s.conteudo.rev||0));if(!a)return false}
 const n={id:s.id,tipo:s.tipo,dia:s.dia,c:s.conteudo,apagado:s.apagado,sujo:0};if(v&&!v.sujo&&v.apagado===n.apagado&&igual(v.c)===igual(n.c))return false;IT.set(s.id,n);await tx('itens','readwrite',t=>t.put(n,n.id));return true}

/* ---------- regras do mês (Last Planner mensal) ---------- */
const NS={A:'Sem registro',P:'Em andamento',C:'Concluído'};
const CAUSAS=['Falta de material','Falta de efetivo','Falta de equipamento ou ferramenta','Tempo (chuva)','Serviço anterior não terminou','Falta de projeto ou definição','Mudança de projeto','Aguardando fiscalização ou cliente','Retrabalho ou erro de execução','Empreiteiro não compareceu','Baixa produtividade','Falta de frente liberada','Interrupção por segurança','Falta de energia ou água','Atraso na entrega do fornecedor','Mudança de prioridade','Planejamento otimista','Outro'];
const extras=()=>lista('extra').map(x=>({id:x.id,extra:1,...x.c}));
const servs=()=>[...OB.servicos,...extras()],sv=i=>servs().find(s=>s.id===i);
const nomeL=l=>l.g?l.g+': '+l.n:l.n,locais=()=>OB.locais.map(nomeL);
const regs=()=>lista('reg').map(x=>({id:x.id,...x.c})).sort((a,b)=>(a.dia+a.h).localeCompare(b.dia+b.h)||a.t-b.t),regsDe=d=>regs().filter(r=>r.dia===d);
const nomeSv=r=>{const s=sv(r.sv);return s?s.n:r.sv==='aud'?'Áudio a organizar':r.nome||'Serviço'};
const grSv=r=>sv(r.sv)?.g||'';
/** Situação de um serviço somando os registros até o dia pedido. */
function sit(s,ate,fora){const o={},R=regs().filter(r=>r.sv===s.id&&r.st&&r.id!==fora&&(!ate||r.dia<=ate));let todo=false,em='';for(const r of R){for(const l of r.locs||[])o[l]=r.st;if(r.st==='C'){if(r.todo)todo=true}else todo=false;em=r.dia}
 const L=s.loc||[];if(L.length&&L.every(l=>o[l]==='C'))todo=true;const p=R.filter(r=>r.pct!==''&&r.pct!=null).pop();return{s:todo?'C':R.length?'P':'A',o,pct:todo?100:p?+p.pct:null,ult:em}}
const noMes=(s,m)=>s.extra?s.mes===m:s.meses?s.meses.includes(m):s.i<=ult(m)&&s.f>=m+'-01';
/** Lista do mês: planejados pelo cronograma, os que ficaram de mês anterior e os itens a mais. */
function doMes(m){const vesp=iso(new Date(+m.slice(0,4),+m.slice(5)-1,0)),ab=s=>sit(s,vesp).s!=='C',S=servs();
 return{plan:S.filter(s=>!s.extra&&noMes(s,m)&&ab(s)),ant:S.filter(s=>!s.extra&&!noMes(s,m)&&s.f<m+'-01'&&ab(s)),mais:S.filter(s=>s.extra&&(s.mes===m||s.mes<m&&ab(s)))}}
const todosMes=m=>{const x=doMes(m);return[...x.plan,...x.ant,...x.mais]};
const diasNoMes=(s,m)=>[...new Set(regs().filter(r=>r.sv===s.id&&r.dia.startsWith(m)).map(r=>r.dia))];
/* ---------- diário ---------- */
const idDia=d=>'d-'+d,temDia=d=>{const x=IT.get(idDia(d));return x&&!x.apagado?x.c:null};
/** Último dia conferido antes de d que tem efetivo (ou equipamentos). */
const anterior=(d,k)=>lista('dia').filter(x=>x.dia<d&&tot(x.c[k])&&(x.c.efok||x.c.st==='aprovado')).sort((a,b)=>a.dia.localeCompare(b.dia)).pop();
/** Diário do dia. Aberto e ainda sem números, já vem com o efetivo, os equipamentos e o horário do último dia conferido (hef/heq guardam de onde veio). */
function dia(d){const t=temDia(d);if(t&&t.st==='aprovado')return t;const D=t?{...t}:{cl:{},ac:'',area:'',hi:'08:00',hf:'17:00',ef:{},efok:0,eq:{},mat:'',obs:'',au:[],st:'aberto',rev:0};
 for(const[k,h]of[['ef','hef'],['eq','heq']])if(!D[h]&&!tot(D[k])&&!D.efok){const a=anterior(d,k);if(a){D[k]={...a.c[k]};D[h]=a.dia;if(!t&&k==='ef'){D.hi=a.c.hi;D.hf=a.c.hf;D.sal=a.c.sal}}}return D}
const gDia=(d,c)=>poe('dia',idDia(d),d,c),trav=d=>temDia(d)?.st==='aprovado';
const func=()=>OB.funcoes.flatMap(g=>g.l),tot=o=>Object.values(o||{}).reduce((a,b)=>a+(+b||0),0);
const oficial=()=>OB.modelo!=='datasol';
const distr=d=>regsDe(d).reduce((a,r)=>a+(+r.pes||0),0);
function faltas(d){const D=dia(d),f=[],R=regsDe(d);if(!D.cl.m||!D.cl.t)f.push('Tempo da manhã e da tarde');if(!D.ac)f.push('Acidentes');if(oficial()&&!D.area)f.push('Condição da área');if(!tot(D.ef))f.push('Efetivo');else if(!D.efok)f.push('Conferir o efetivo e os equipamentos');
 if(!R.length)f.push('Nenhum serviço registrado');const a=R.filter(r=>r.sv==='aud').length,s=R.filter(r=>!r.fo.length&&r.sv!=='aud').length;if(a)f.push(pl(a,'áudio a organizar','áudios a organizar'));if(s)f.push(pl(s,'registro sem foto','registros sem foto'));if(R.length&&!R.some(r=>r.fo.length)&&oficial())f.push('O modelo pede duas fotos');return f}
/** Diário aprovado mostra a cópia feita na aprovação, para o PDF não mudar depois. */
const regsPdf=d=>{const D=dia(d);return D.st==='aprovado'&&D.copia?D.copia:regsDe(d).map(r=>({...r,nome:nomeSv(r),gr:grSv(r)}))};
const tardios=d=>{const D=temDia(d);if(D?.st!=='aprovado'||!D.copia)return[];const c=new Set(D.copia.map(r=>r.id));return regsDe(d).filter(r=>!c.has(r.id))};
