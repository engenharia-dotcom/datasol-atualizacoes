'use strict';
/* Só na página (Safari do iPhone e navegadores). Faz o que no Android é feito pelo aplicativo nativo: voz, mandar PDF, atualizar e abrir sem internet. */
const WEB=(()=>{let reg=null,rec=null,on=false,nada=0,semVoz=false,vig=0;
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1,naTela=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 const fim=m=>{on=false;clearTimeout(vig);const r=rec;rec=null;if(r){r.onend=r.onerror=r.onresult=r.onstart=null;try{r.abort()}catch(_){}}if(m==='sem')semVoz=true;const q=VOZ?.q;vozParou(m);if(m==='sem'&&q){des(1);$('#vz')?.focus()}};
 const comeca=()=>{const r=rec=new SR;let meio='',teve=false;r.lang='pt-BR';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
  r.onstart=()=>{clearTimeout(vig);vozAbriu()};
  r.onresult=ev=>{let f='',p='';for(let i=ev.resultIndex;i<ev.results.length;i++){const x=ev.results[i];if(x.isFinal)f+=x[0].transcript;else p+=x[0].transcript}if(f.trim()){teve=true;meio='';vozFim(f.trim())}else if(p.trim()){teve=true;meio=p.trim();vozParte(meio)}};
  r.onerror=ev=>{const c=ev.error;if(c==='no-speech'||c==='aborted')return;if(c==='not-allowed')return fim('permissao');if(c==='network')return fim('rede');if(c==='service-not-allowed'||c==='language-not-supported')return fim('sem');fim('erro')};
  r.onend=()=>{if(meio){vozFim(meio);meio=''}if(rec!==r)return;rec=null;if(!on)return fim('');nada=teve?0:nada+1;if(nada>=2)return fim('silencio');setTimeout(()=>{if(on)try{comeca()}catch(_){fim('')}},120)};
  r.start()};
 const lig=r=>{reg=r;const ve=w=>{if(!w)return;const ok=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller){NOVA=1;if(livre())troca()}};w.addEventListener('statechange',ok);ok()};ve(r.waiting);ve(r.installing);r.addEventListener('updatefound',()=>ve(r.installing))};
 if('serviceWorker'in navigator){let tinha=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tinha)location.reload();tinha=true});addEventListener('load',()=>navigator.serviceWorker.register('sw.js').then(lig).catch(()=>{}));const olha=()=>{if(!document.hidden)reg?.update().catch(()=>{})};document.addEventListener('visibilitychange',olha);setInterval(olha,1800000)}
 navigator.storage?.persist?.().catch(()=>{});
 return{temVoz:()=>!!SR&&!semVoz,
  ouve(){on=true;nada=0;vig=setTimeout(()=>{if(on)fim('sem')},15000);try{comeca()}catch(_){fim('sem')}},
  paraOuvir(){if(!on&&!rec)return vozParou('');on=false;clearTimeout(vig);if(!rec)return fim('');try{rec.stop()}catch(_){fim('')}setTimeout(()=>{if(!on&&rec)fim('')},2000)},
  aplica(){if(reg?.waiting)reg.waiting.postMessage('ja');else location.reload()},
  /* O iPhone só deixa mandar logo depois de um toque; por isso o PDF pronto pede mais um. */
  manda(blob,nome){const f=new File([blob],nome,{type:blob.type}),u=URL.createObjectURL(blob),pode=!!navigator.canShare?.({files:[f]});
   A.webManda=async()=>{if(!pode){const a=document.createElement('a');a.href=u;a.download=nome;a.click();fecha();return voltouDoEnvio()}try{await navigator.share({files:[f]});fecha();voltouDoEnvio()}catch(x){if(x.name!=='AbortError')aviso('Não consegui mandar. Tente de novo.')}};
   A.webFica=()=>{ENV=null;fecha()};
   dlg(`<h2 style="margin-top:0">PDF pronto</h2><p class="s">${e(nome)}</p><button class="g r" data-a="webManda">${pode?'Mandar':'Baixar o PDF'}</button><button class="g" data-a="webFica">Voltar</button>`)},
  dica:()=>ios&&!naTela()?'<div class="b av"><b>No iPhone, coloque na tela de início primeiro</b><p>1. Toque em <b>Compartilhar</b> no Safari.</p><p>2. Toque em <b>Adicionar à Tela de Início</b>.</p><p>3. Abra pelo ícone do sol e entre com a senha por lá.</p></div>':''}})();
