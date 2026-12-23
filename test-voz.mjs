import assert from 'node:assert/strict';
import {createLocalVoiceMode,voiceProfileFor} from './centro-live-voz.mjs';
class E{
 constructor(){this.children=[];this.attrs={};this.dataset={};this.disabled=false;this.textContent='';this.listeners={}}
 append(...nodes){this.children.push(...nodes)}
 setAttribute(k,v){this.attrs[k]=v}
 querySelector(sel){if(sel==='[data-voice-listen]')return this.children.find(c=>'data-voice-listen' in c.attrs)||null;return null}
 querySelectorAll(){return this.rows||[]}
 addEventListener(k,cb){this.listeners[k]=cb}
 removeEventListener(k){delete this.listeners[k]}
 remove(){this.removed=true}
 click(){this.onclick()}
}
const controls=new E,messagesRoot=new E,doc=new E;doc.createElement=()=>new E;
const calls=[],local={name:'Voz local',localService:true,lang:'pt-BR'},remote={name:'Remota',localService:false,lang:'pt-BR'};
let voices=[remote,local],cancelled=0;
const synth={getVoices:()=>voices,speak:u=>calls.push(u),cancel:()=>cancelled++,addEventListener(){},removeEventListener(){}};
class U {constructor(text){this.text=text}}
let uid='gestor';
const assistants=new Set(['muzi-auth','th-auth']);
const api=createLocalVoiceMode({controls,messagesRoot,getUid:()=>uid,isAssistantVoice:m=>assistants.has(m.uid),synth,Utterance:U,rootDocument:doc});
const [toggle,stop,status]=controls.children[0].children;
const m=(id,uid,ts,text)=>({id,uid,ts,text,name:uid==='muzi-auth'?'Muzi':(uid==='th-auth'?'thIAguinho':'Assistente')});
const a=m('a','muzi-auth',100,'Histórico'),b=m('b','th-auth',101,'Resposta nova'),own=m('c','gestor',102,'minha própria mensagem'),fake=m('fake','desconhecido',103,'falso'),auth=m('d','th-auth',104,'[AUTORIZAR] ação'),file=m('e','muzi-auth',105,'[ARQUIVO:foto.jpg] data:image/jpeg;base64,AAAA'),auth2=m('f','muzi-auth',106,'[AUTORIZADO:x] ação');
const nodeA=new E;nodeA.dataset.msgId='a';messagesRoot.rows=[nodeA];
toggle.click();api.update([a]);assert.equal(calls.length,0,'primeiro snapshot não fala');
api.update([a,b,own,fake,auth,file,auth2]);assert.equal(calls.length,1);assert.equal(calls[0].text,'thIAguinho diz: '+b.text);assert.equal(calls[0].voice,local);assert.equal(calls[0].pitch,voiceProfileFor('thIAguinho').pitch);assert.notEqual(voiceProfileFor('Muzi').pitch,voiceProfileFor('thIAguinho').pitch,'vozes distintas');
api.update([a,b,own,fake,auth,file,auth2]);assert.equal(calls.length,1,'snapshot repetido não fala duas vezes');
calls[0].onend();
nodeA.children[0].click();assert.equal(calls[1].text,'Muzi diz: '+a.text,'ouvir histórico só clicando');assert.equal(calls[1].pitch,voiceProfileFor('Muzi').pitch);
stop.click();assert.ok(cancelled>0);assert.equal(toggle.attrs['aria-pressed'],'false');
api.update([a,b,own,fake,auth,file,auth2,m('g','th-auth',107,'Não deve falar')]);assert.equal(calls.length,2);
voices=[remote];toggle.click();assert.equal(toggle.attrs['aria-pressed'],'false');assert.match(status.textContent,/sem voz pt-BR local/i);assert.equal(calls.length,2);
voices=[local];toggle.click();let x=m('h','muzi-auth',108,'Nova após ligar');api.update([x]);assert.equal(calls.length,3);doc.hidden=true;doc.listeners.visibilitychange();assert.equal(toggle.attrs['aria-pressed'],'true','v18: tela oculta não desliga a voz');const antes=cancelled;api.interruptForUser();assert.ok(cancelled>antes,'Thiago falando para a leitura');assert.equal(toggle.attrs['aria-pressed'],'true','interromper não desliga o modo voz');
api.reset();uid='outra-conta';api.update([x]);assert.equal(calls.length,3);
console.log("PASS v18: vozes distintas Muzi/thIAguinho, fila, interrupção ao falar, segundo plano sem desligar; + opt-in explícito, histórico ignorado, UID/papel, filtros anexo/autorização, sem replay, voz local apenas, ouvir manual, cancelar, ocultar tela e troca de conta.");
