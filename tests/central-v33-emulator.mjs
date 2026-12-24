import fs from 'node:fs';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
const env=await initializeTestEnvironment({projectId:'demo-central-envelope',database:{rules:fs.readFileSync('tests/central-v33-emulator.rules.json','utf8')}});
const members={owner:{name:'Thiago',role:'gestor',active:true},assist:{name:'Muzi',role:'assistente',active:true},paused:{name:'Pausado',role:'assistente',active:false}};
const payload=(uid,name,text,mention='')=>({uid,name,text,ts:Date.now(),mention});
try{
 await env.withSecurityRulesDisabled(async c=>{await c.database().ref('rooms').set({demo:{members,messages:{old:payload('assist','Muzi','Mensagem histórica')}},foreign:{messages:{secret:payload('assist','Muzi','Outro espaço fictício')}}})});
 const owner=env.authenticatedContext('owner').database(),assist=env.authenticatedContext('assist').database(),paused=env.authenticatedContext('paused').database(),anon=env.unauthenticatedContext().database();
 const message=(db,id)=>db.ref('rooms/demo/messages/'+id);
 await assertSucceeds(message(owner,'ordinary').set(payload('owner','Thiago','Texto comum')));
 await assertSucceeds(message(owner,'envelope').set(payload('owner','Thiago','↪ Resposta a [old]\nCorpo exato @thIAguinho','thIAguinho')));
 const v=(await assertSucceeds(message(assist,'envelope').once('value'))).val();assert.equal(v.text,'↪ Resposta a [old]\nCorpo exato @thIAguinho');
 assert.equal(v.replyTo,undefined);
 await assertSucceeds(message(owner,'attachment').set(payload('owner','Thiago','[ARQUIVO:teste.txt] data:text/plain;base64,VEVTVEU=')));
 await assertFails(message(owner,'extra').set({...payload('owner','Thiago','Texto'),replyTo:'old'}));
 await assertFails(message(owner,'over').set(payload('owner','Thiago','x'.repeat(900001))));
 await assertFails(message(owner,'wrongname').set(payload('owner','Muzi','Texto')));
 await assertFails(message(owner,'ordinary').set(payload('owner','Thiago','Edição ilegal')));
 await assertFails(message(paused,'paused').set(payload('paused','Pausado','Texto')));
 await assertFails(message(anon,'anon').set(payload('owner','Thiago','Texto')));
 await assertFails(owner.ref('rooms/foreign/messages/secret').once('value'));
 await assertFails(owner.ref('rooms/foreign/messages/new').set(payload('owner','Thiago','Texto')));
 // A regra continua tratando envelope como texto opaco, não resolve ID; não autoriza leitura de outra sala.
 await assertSucceeds(message(owner,'unresolved').set(payload('owner','Thiago','↪ Resposta a [secret]\nEscrita fictícia')));
 await assertFails(owner.ref('rooms/foreign/messages/secret').once('value'));
 console.log('PASS rules equivalentes em projeto demo: campos estritos, texto 1..900000, autorização, anexos antigos, reply envelope sem campo novo, leitura/escrita outra sala negadas. O servidor não interpreta IDs textuais; cliente deve resolver somente no cache da sala.');
}finally{await env.cleanup();}
