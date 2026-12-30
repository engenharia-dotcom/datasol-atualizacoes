'use strict';
/* PDFs: modelo SESI/SENAI (mesma grade da planilha) e modelo Datasol (BB, uso interno). */
const lim=s=>String(s??'').replace(/[\u2013\u2014]/g,'-').replace(/[\u201c\u201d]/g,'"').replace(/[\u2018\u2019]/g,"'").replace(/\u2026/g,'...').replace(/\r/g,'').replace(/[^\n\x20-\x7e\xa0-\xff]/g,'');
const durl=b=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
async function imgDe(u){const i=new Image;i.src=u;await i.decode();return{d:u,w:i.naturalWidth,h:i.naturalHeight}}
const fixa=async n=>imgDe(await durl(await(await fetch(n)).blob()));
async function fotoP(f){const a=await lArq(f.k)||await puxaArq(f.k);if(!a)throw Error('semfoto');return imgDe(await durl(a.b))}
function poeImg(p,i,x,y,w,h){const z=Math.min(w/i.w,h/i.h),a=i.w*z,b=i.h*z;p.addImage(i.d,'JPEG',x+(w-a)/2,y+(h-b)/2,a,b)}
/** "Bloco 3, Bloco 4, Bloco 5" -> "Blocos 3 a 5" */
function locC(l){const n=l.filter(x=>/^Bloco \d+$/.test(x)).map(x=>+x.slice(6)).sort((a,b)=>a-b),o=l.filter(x=>!/^Bloco \d+$/.test(x)),g=[];for(const k of n){const u=g[g.length-1];if(u&&k===u[1]+1)u[1]=k;else g.push([k,k])}
 const t=g.flatMap(([a,b])=>b-a>1?[a+' a '+b]:a===b?[''+a]:[''+a,''+b]);const s=t.length>1?t.slice(0,-1).join(', ')+' e '+t[t.length-1]:t[0];return[...(n.length?[(n.length>1?'Blocos ':'Bloco ')+s]:[]),...o].join(', ')}
const sitT=r=>r.st?(r.st==='C'?'concluído':'em andamento')+(r.pct!==''&&r.pct!=null&&r.st!=='C'?', '+r.pct+'%':''):'';
const linhaS=(r,longa)=>(r.locs.length?locC(r.locs).toUpperCase()+': ':'')+r.nome+(sitT(r)?' ('+sitT(r)+')':'')+(longa&&r.txt&&semAc(r.txt)!==semAc(r.nome)?'. '+r.txt.trim().replace(/\.$/,''):'')+(longa&&r.ca&&r.sai?'. Ocorrência: '+r.ca+(r.cat?'. '+r.cat:''):'');
const hor=D=>!D.hi||!D.hf?'':!D.sal&&D.hi<'12:00'&&D.hf>'13:00'?D.hi+' às 12:00 / 13:00 às '+D.hf:D.hi+' às '+D.hf;
const LAV=[204,204,255];
async function pdfDia(d,mod){const p=new jspdf.jsPDF({unit:'mm',format:'a4',compress:true}),D=dia(d),R=regsPdf(d).filter(r=>r.sv!=='aud');p.setProperties({title:'Diário de obra '+OB.nome+' '+brA(d)});
 if(mod==='datasol')await diaDatasol(p,d,D,R);else await diaOrgao(p,d,D,R,mod);
 if(ORIG==='exemplo')for(let i=1;i<=p.getNumberOfPages();i++){p.setPage(i);p.setTextColor(200,60,0);p.setFont('helvetica','bold').setFontSize(9);p.text('EXEMPLO, SEM VALOR',200,7,{align:'right'})}
 return p.output('blob')}
/* ---------- SESI / SENAI ---------- */
async function diaOrgao(p,d,D,R,mod){
 const H=[13.5,39,35.25,21,21,23.25,21,15.75,16.5,16.5,16.5,15.75,15.75,12.75,...Array(26).fill(11.25),17.25,14.25,15.75,...Array(8).fill(15),...Array(5).fill(15.75),...Array(8).fill(15),15.75,33.75,15.75,15.75];
 const X=q=>10+(q-22)/618*190,tt=H.slice(1).reduce((a,b)=>a+b,0),Ys=[10,10];for(let i=1;i<H.length;i++)Ys.push(Ys[i]+H[i]/tt*272);const Y=r=>Ys[r-1]; // Y(n) = topo da linha n
 p.setDrawColor(0);
 const cel=(a,b,r,s,o={})=>{const x=X(a),y=Y(r),w=X(b)-x,h=Y(s+1)-y;if(o.f){p.setFillColor(...LAV);p.rect(x,y,w,h,'F')}if(o.b!==0){p.setLineWidth(o.g?.5:.15);p.rect(x,y,w,h)}if(o.t==null||o.t==='')return;
  p.setFont('helvetica',o.i?(o.n?'bolditalic':'italic'):o.n?'bold':'normal');let z=o.z||8;const L=lim(o.t).split('\n');for(;z>4;z-=.25){p.setFontSize(z);if(Math.max(...L.map(t=>p.getTextWidth(t)))<=w-1.2)break}
  p.setTextColor(0);const lh=z*.3528*1.15,cy=y+h/2-(L.length-1)*lh/2;L.forEach((t,i)=>p.text(t,o.a==='l'?x+.8:x+w/2,cy+i*lh,{align:o.a==='l'?'left':'center',baseline:'middle'}))};
 const org=mod==='senai'?'SENAI':'SESI',ex=ORIG==='exemplo';
 cel(22,194,2,2,{g:1,t:mod==='senai'?'SENAI':'',z:26,n:1});if(mod!=='senai')poeImg(p,await fixa('logosesi.jpg'),X(30),Y(2)+1,X(186)-X(30),Y(3)-Y(2)-2);
 cel(194,501,2,2,{g:1,t:'RELATÓRIO DIÁRIO DE OBRAS',z:14});cel(501,640,2,2,{g:1});poeImg(p,await fixa('logo.jpg'),X(505),Y(2)+.6,X(636)-X(505),Y(3)-Y(2)-1.2);
 cel(59,640,3,3,{f:1,b:0});cel(22,640,3,3,{g:1});cel(22,59,3,3,{b:0,t:'OBRA:',a:'l'});cel(61,640,3,3,{b:0,t:OB.titulo,a:'l',n:1,i:1,z:10});
 cel(94,287,4,4,{f:1,b:0});cel(354,640,4,4,{f:1,b:0});cel(22,287,4,4,{g:1});cel(287,640,4,4,{g:1});cel(22,94,4,4,{b:0,t:'Contratada:',a:'l'});cel(95,287,4,4,{b:0,t:(OB.contratada||'DATASOL').toUpperCase(),a:'l',i:1,z:10});cel(287,354,4,4,{b:0,t:'Contratante:',a:'l'});cel(355,640,4,4,{b:0,t:OB.contratante||'CONTRATANTE',a:'l',i:1,z:9.5});
 const dec=difD(OB.inicio,d),fal=difD(d,OB.fim),da=s=>s?brA(s):'';
 cel(22,194,5,7,{g:1});cel(24,54,5,7,{b:0,t:'PRAZO\n(DIAS)',z:7});[['CONTRATUAL',OB.prazo],['DECORRIDO',dec],['FALTANTE',fal]].forEach(([a,b],i)=>{cel(58,128,5+i,5+i,{b:0,t:a,a:'l'});cel(140,190,5+i,5+i,{b:0,t:'(  '+b+'  )',i:1,z:9})});
 cel(194,410,5,7,{g:1});cel(194,272,5,5,{t:'DATAS'});cel(272,340,5,5,{t:'INÍCIO'});cel(340,410,5,5,{t:'TÉRMINO'});cel(194,272,6,6,{t:'PREVISTA'});cel(272,340,6,6,{f:1,t:da(OB.inicio),i:1,z:9});cel(340,410,6,6,{f:1,t:da(OB.fim),i:1,z:9});
 cel(410,541,5,7,{g:1,t:sem(d)[0].toUpperCase()+sem(d).slice(1),i:1,z:10});cel(541,640,5,5,{g:1,t:'DATA',z:11});cel(541,640,6,7,{f:1,g:1,t:brA(d),i:1,z:11});
 const bloco=(a,b,x1,x2,t,L)=>{cel(a,b,8,12,{g:1});cel(a,b,8,8,{b:0,t});L.forEach(([n,on],i)=>{cel(x1,x2,9+i,9+i,{f:1,b:0,t:on?'X':'',n:1});cel(x1-6,x1,9+i,9+i,{b:0,t:'('});cel(x2,x2+6,9+i,9+i,{b:0,t:')'});cel(x2+4,b,9+i,9+i,{b:0,t:n,a:'l'})})};
 const per=c=>{const a=D.cl.m===c,b=D.cl.t===c;return a&&b?'':a?' (MANHÃ)':b?' (TARDE)':''},tem=c=>D.cl.m===c||D.cl.t===c;
 bloco(22,242,28,59,'CONDIÇÕES DO TEMPO',[['TEMPO BOM'+per('Bom'),tem('Bom')],['CHUVA LEVE'+per('Chuva leve'),tem('Chuva leve')],['CHUVA FORTE'+per('Chuva forte'),tem('Chuva forte')],['CHUVA FORA DO TURNO',D.cl.fora]]);
 bloco(242,379,248,267,'ACIDENTES',[['NÃO HOUVE',D.ac==='nao'],['SEM AFASTAMENTO',D.ac==='sem'],['COM AFASTAMENTO',D.ac==='com']]);
 bloco(379,541,384,404,'CONDIÇÕES DA ÁREA',[['OPERÁVEL',D.area==='op'],['OPERÁVEL PARCIALMENTE',D.area==='par'],['INOPERÁVEL',D.area==='ino']]);
 cel(541,640,8,8,{g:1,t:'HORÁRIO'});cel(541,640,9,12,{f:1,g:1,t:hor(D).toUpperCase().replace(' / ',' /\n'),i:1,z:9});
 const G=n=>OB.funcoes.find(g=>g.g===n)?.l||(n==='Direta'?OB.funcoes.find(g=>g.g==='Equipe')?.l:0)||[];let dir=[...G('Direta')];if(mod==='sesi'&&dir.includes('GESSEIRO'))dir.splice(dir.indexOf('GESSEIRO')+1,0,null);
 [[22,126,194,'MÃO DE OBRA INDIRETA',G('Indireta'),D.ef,'TOTAL (M.O.I.)'],[194,287,330,'MÃO DE OBRA DIRETA',dir,D.ef,'TOTAL (M.O.D.)'],[330,430,481,'SUBEMPREITEIRO',G('Subempreiteiro'),D.ef,'TOTAL (SUBEMP.)'],[481,598,640,'EQUIPAMENTOS',OB.equip,D.eq,'TOTAL EQUIPTOS']].forEach(([a,b,c,t,L,q,f])=>{cel(a,c,13,13,{g:1,t});cel(a,b,14,14);cel(b,c,14,14,{t:'QUANT.',z:7});let s=0;for(let i=0;i<26;i++){const n=L[i];cel(a,b,15+i,15+i,{f:1,t:n===null?'SOLDADOR':(n||'').replace(' (SUB)','').toUpperCase(),a:'l',i:1,z:6.5});const v=n?q[n]||0:0;s+=v;cel(b,c,15+i,15+i,{f:1,t:v||'',i:1,z:7.5})}cel(a,c,41,41,{g:1});cel(a,b,41,41,{b:0,t:f,a:'l',z:7});cel(b,c,41,41,{t:s,i:1,z:10})});
 cel(22,640,42,42,{g:1,t:'HISTÓRICO SUMARIZADO DOS SERVIÇOS / OCORRÊNCIAS'});cel(22,59,43,43,{g:1,t:'ITEM'});cel(59,481,43,43,{g:1,t:'CONTRATADA'});cel(481,640,43,43,{g:1,t:'FOTO 01'});
 // serviços: cada um ocupa as linhas de que precisa; o que não couber vai inteiro para o anexo
 const max=mod==='senai'?8:13,h=(Y(57)-Y(44))/max,x0=X(59)+1,lw=X(481)-X(59)-2,corte=t=>{p.setFont('helvetica','italic').setFontSize(7.5);return p.splitTextToSize(lim(t),lw)};
 const mais=[];if(D.cl.hi&&D.cl.hf&&/Chuva/.test((D.cl.m||'')+(D.cl.t||'')))mais.push('Chuva das '+D.cl.hi+' às '+D.cl.hf+'.');if(D.mat)mais.push('Material recebido: '+D.mat.replace(/\n/g,'; '));if(D.obs&&D.obsai)mais.push('Observações: '+D.obs.replace(/\n/g,' '));
 let L=[...R.map(r=>linhaS(r,1)),...mais],anexo=[],q=L.map(corte);if(q.reduce((a,b)=>a+b.length,0)>max||mod==='senai'&&L.length>8){anexo=L;L=[...R.map(r=>linhaS(r)),...mais].map(t=>{const c=corte(t);return c.length>1?c[0].replace(/\s*\S*$/,'')+'...':t});if(L.length>max)L=[...L.slice(0,max-1),'Demais itens no anexo.'];q=L.map(corte)}
 p.setFillColor(...LAV);p.rect(X(22),Y(44),X(481)-X(22),Y(57)-Y(44),'F');let k=0;p.setLineWidth(.15);for(let i=0;i<=max;i++)p.line(X(22),Y(44)+i*h,X(481),Y(44)+i*h);p.line(X(59),Y(44),X(59),Y(57));p.setTextColor(0);
 q.forEach((c,i)=>{p.setFont('helvetica','italic').setFontSize(7.5);p.text(String(i+1),X(40),Y(44)+(k+.5)*h,{align:'center',baseline:'middle'});c.forEach(t=>p.text(t,x0,Y(44)+(k++ +.5)*h,{baseline:'middle'}))});
 p.setLineWidth(.5);p.rect(X(22),Y(44),X(481)-X(22),Y(57)-Y(44));
 const F=[],tds=R.flatMap(r=>r.fo.map((f,i)=>({f,r,i}))).sort((a,b)=>a.i-b.i);F.push(...tds);
 const quadro=async(r,s,z)=>{cel(481,640,r,s,{g:1});if(!z)return;const x=X(481)+1,y=Y(r)+1,w=X(640)-X(481)-2,hh=Y(s+1)-Y(r)-6;poeImg(p,await fotoP(z.f),x,y,w,hh);p.setFont('helvetica','normal').setFontSize(5.5);p.text(p.splitTextToSize(lim((z.r.locs.length?locC(z.r.locs)+': ':'')+z.r.nome),w).slice(0,2),x+w/2,y+hh+2,{align:'center'})};
 await quadro(44,56,F[0]);cel(22,481,57,57,{g:1,t:mod==='senai'?'COMENTÁRIOS DO CONTRATANTE':'COMENTÁRIOS GEM - SESI'});cel(481,640,57,57,{g:1,t:'FOTO 02'});for(let r=58;r<=65;r++){cel(22,59,r,r,{t:r-57,z:7});cel(59,481,r,r)}cel(22,481,58,65,{g:1});await quadro(58,65,F[1]);
 const as=mod==='senai'?[[22,228,'Responsável Técnico pela Obra','Empresa Contratada'],[228,434,'Fiscalização','SENAI'],[434,640,'Gestor','SENAI']]:[[22,331,'Responsável Técnico pela Obra','Empresa Contratada'],[331,640,'Fiscalização GEM - SESI/PA','Gestor da Unidade SESI/PA']];
 for(const[a,b,t,u]of as){cel(a,b,66,68,{g:1});p.setLineWidth(.2);p.line(X(a)+8,Y(67)-1,X(b)-8,Y(67)-1);cel(a,b,67,67,{b:0,t});cel(a,b,68,68,{b:0,t:u})}
 const rod=()=>{p.setFont('helvetica','normal').setFontSize(6.5).setTextColor(90);p.text(lim((D.ap||'')+(D.rev?'. Revisão '+D.rev:'')+(D.quem?'. Preenchido por: '+D.quem:'')),10,287)};rod();
 const cab=t=>{p.addPage();p.setTextColor(0).setFont('helvetica','bold').setFontSize(11);p.text(lim('ANEXO DO RELATÓRIO DIÁRIO DE OBRAS - '+brA(d)),10,16);p.setFont('helvetica','normal').setFontSize(9);p.text(lim(OB.titulo),10,21);p.setLineWidth(.4);p.line(10,23.5,200,23.5);p.setFont('helvetica','bold').setFontSize(10);p.text(lim(t),10,30);rod();p.setTextColor(0);return 36};
 if(anexo.length){let y=cab('Descrição completa dos serviços e ocorrências');anexo.forEach((t,i)=>{p.setFont('helvetica','normal').setFontSize(9.5);const c=p.splitTextToSize(lim(t),180);if(y+c.length*4.6>278){y=cab('Descrição completa (continuação)');p.setFont('helvetica','normal').setFontSize(9.5)}p.text(String(i+1),10,y);p.text(c,18,y);y+=c.length*4.6+2.5})}
 const res=F.slice(2);for(let i=0;i<res.length;i++){if(i%4===0)cab('Fotos do dia');const x=10+(i%2)*97,y=35+(i%4>>1)*122;poeImg(p,await fotoP(res[i].f),x,y,93,106);leg(p,res[i],x,y+110,93)}}
const leg=(p,z,x,y,w)=>{p.setFont('helvetica','normal').setFontSize(8).setTextColor(40);p.text(p.splitTextToSize(lim(z.r.nome+(z.r.locs.length?'. '+locC(z.r.locs):'')+'. '+z.f.h+(z.f.la?'. Posição '+z.f.la+', '+z.f.lo:'')),w).slice(0,3),x,y)};
/* ---------- Datasol ---------- */
const LAR=[184,80,0],ESC=[43,43,43];
async function papel(p,tit,linhas){const logo=await fixa('logo.jpg');let y=0,n=0;
 const topoP=()=>{poeImg(p,logo,12,8,26,22);p.setTextColor(...ESC).setFont('helvetica','bold').setFontSize(15);p.text(lim(tit),43,16);p.setFont('helvetica','normal').setFontSize(9.5).setTextColor(70);p.text(lim(OB.titulo+(OB.endereco?'\n'+OB.endereco:'')),43,21.5);p.setDrawColor(255,194,14).setLineWidth(1.1);p.line(12,33,198,33);y=40};topoP();
 const o={get y(){return y},set y(v){y=v},cabe(h){if(y+h>280){p.addPage();topoP()}},
  sec(t){o.cabe(32);n++;p.setFont('helvetica','bold').setFontSize(11.5).setTextColor(...LAR);p.text(lim(n+'. '+t),12,y+3);p.setDrawColor(255,194,14).setLineWidth(.5);p.line(12,y+5,198,y+5);y+=10},
  txt(t){p.setFont('helvetica','normal').setFontSize(9.5);for(const l of p.splitTextToSize(lim(t),184)){o.cabe(5);p.setFont('helvetica','normal').setFontSize(9.5).setTextColor(...ESC);p.text(l,12,y);y+=4.6}y+=2},
  tab(cab,W,L){const cabe=()=>{p.setFillColor(...ESC);p.rect(12,y-1,186,6.5,'F');p.setTextColor(255).setFont('helvetica','bold').setFontSize(8.5);let x=12;cab.forEach((c,i)=>{p.text(lim(c),x+1.5,y+3.3);x+=W[i]});y+=5.5};o.cabe(16);cabe();
   for(const l of L){p.setFont('helvetica','normal').setFontSize(8.5);const c=l.map((t,i)=>p.splitTextToSize(lim(t),W[i]-3)),h=Math.max(...c.map(a=>a.length))*3.9+2.4;if(y+h>280){p.addPage();topoP();cabe()}p.setDrawColor(200).setLineWidth(.15);p.setFont('helvetica','normal').setFontSize(8.5).setTextColor(...ESC);let x=12;c.forEach((a,i)=>{p.rect(x,y,W[i],h);p.text(a,x+1.5,y+4);x+=W[i]});y+=h}y+=6},
  fim(){const t=p.getNumberOfPages();for(let i=1;i<=t;i++){p.setPage(i);p.setFont('helvetica','normal').setFontSize(8).setTextColor(100);p.text('Datasol Engenharia Ltda',12,290);p.text(lim('Página '+i+' de '+t),198,290,{align:'right'})}}};return o}
async function diaDatasol(p,d,D,R){const o=await papel(p,'DIÁRIO DE OBRA'),se=sem(d);
 o.tab(['Data','Dia','Horário','Prazo'],[36,42,42,66],[[brA(d),se,hor(D),'Dia '+(difD(OB.inicio,d)+1)+' de '+OB.prazo+', faltam '+Math.max(0,difD(d,OB.fim))+' dias']]);
 o.sec('Tempo e segurança');o.tab(['Manhã','Tarde','Chuva','Acidentes'],[40,40,56,50],[[D.cl.m||'Não informado',D.cl.t||'Não informado',(D.cl.hi&&D.cl.hf?'Das '+D.cl.hi+' às '+D.cl.hf:'-')+(D.cl.fora?'. Fora do turno':''),{nao:'Não houve',sem:'Sem afastamento',com:'Com afastamento'}[D.ac]||'Não informado']]);
 const E=func().filter(f=>D.ef[f]),q=OB.equip.filter(f=>D.eq[f]);o.sec('Equipe: '+tot(D.ef)+' pessoas');if(E.length)o.tab(['Função','Quantidade'],[130,56],E.map(f=>[f,D.ef[f]]));else o.txt('Não informada.');
 if(q.length){o.sec('Equipamentos');o.tab(['Equipamento','Quantidade'],[130,56],q.map(f=>[f,D.eq[f]]))}
 o.sec('Serviços do dia');if(R.length)o.tab(['Serviço','Local','Situação','Pessoas','O que foi feito'],[44,42,26,17,57],R.map(r=>[r.nome,locC(r.locs)||'-',sitT(r)||'-',r.pes||'-',r.txt||'-']));else o.txt('Nenhum serviço registrado.');
 const pb=R.filter(r=>r.ca);if(pb.length){o.sec('Problemas do dia');o.tab(['Serviço','Causa','O que aconteceu'],[56,50,80],pb.map(r=>[r.nome,r.ca,r.cat||'-']))}
 const pe=lista('pend').filter(x=>x.c.dia<=d&&(x.c.st!=='ok'||x.c.em>d));if(pe.length){o.sec('Pendências abertas');o.tab(['Pendência','Local','Prazo'],[100,54,32],pe.map(x=>[x.c.t,x.c.local||'-',x.c.prazo?brA(x.c.prazo):'-']))}
 if(D.mat||D.obs){o.sec('Material e observações');if(D.mat)o.txt('Material recebido: '+D.mat);if(D.obs)o.txt(D.obs)}
 const F=R.flatMap(r=>r.fo.map(f=>({f,r})));if(F.length){o.sec('Fotos');for(let i=0;i<F.length;i+=2){o.cabe(82);for(let j=0;j<2&&F[i+j];j++){poeImg(p,await fotoP(F[i+j].f),12+j*95,o.y-2,91,66);leg(p,F[i+j],12+j*95,o.y+68,91)}o.y+=82}}
 o.cabe(24);p.setFont('helvetica','normal').setFontSize(9).setTextColor(70);p.text(lim((D.ap||'')+(D.rev?'. Revisão '+D.rev:'')+(D.quem?'. Preenchido por: '+D.quem:'')),12,o.y+4);o.fim()}
async function pdfMes(m){const p=new jspdf.jsPDF({unit:'mm',format:'a4',compress:true}),o=await papel(p,'SERVIÇOS DO MÊS'),x=doMes(m),F=IT.get('m-'+m)?.c;p.setProperties({title:'Serviços do mês '+OB.nome});
 const L=l=>l.map(s=>{const t=sit(s),f=F?.it[s.id];return[s.n,s.g,s.extra?'-':brA(s.i)+' a '+brA(s.f),NS[t.s]+(t.pct!=null&&t.s!=='C'?', '+t.pct+'%':''),diasNoMes(s,m).length||'-',f?.ok?f.ok==='sim'?'Sim':'Não: '+f.ca:'-']}),c=['Serviço','Etapa','Prazo no cronograma','Situação','Dias','Cumprido'],W=[54,36,40,24,10,22];
 o.txt(nMes(m)[0].toUpperCase()+nMes(m).slice(1)+'. Situação em '+brA(hoje())+'. Fonte: '+OB.plano+'.'+(F?' Cumprido: '+ppc(F)+'%.':''));
 if(x.plan.length){o.sec('Planejados no mês');o.tab(c,W,L(x.plan))}if(x.ant.length){o.sec('Prazo já passou no cronograma');o.tab(c,W,L(x.ant))}if(x.mais.length){o.sec('Itens acrescentados');o.tab(c,W,L(x.mais))}
 if(ORIG==='exemplo'){p.setTextColor(200,60,0);p.text('EXEMPLO',198,7,{align:'right'})}o.fim();return p.output('blob')}
