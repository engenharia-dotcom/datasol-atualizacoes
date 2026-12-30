'use strict';
/* Endereço do servidor e chave pública (feita para ficar no aplicativo; quem protege são as regras do servidor). Vazio = servidor ainda não ligado. */
const SERVIDOR={url:'https://wbuwwrhzjzpmehoxwqed.supabase.co',chave:'sb_publishable_W4jl7VOvj3-8G1ugnLSqYw_qZl9Bqkf'};
const DOMINIO='app.datasol.com.br'; // só completa o nome de acesso; não existe caixa de e-mail
/* Só o nome das obras. O cronograma de cada uma vem do servidor depois da senha. */
const OBRAS=[{id:'sesi',n:'SESI Altamira'},{id:'senai',n:'SENAI HUB Belém'},{id:'bbaltamira',n:'BB Altamira'},{id:'bbrussas',n:'BB Russas'}];
const VERSAO='1.7',NOVIDADE='Agora também abre no iPhone, pelo Safari.';
/* true = pede senha e guarda no servidor. false = tudo só no celular, com os cronogramas de teste/planos.js (usado nos testes). */
const COM_SENHA=true;
