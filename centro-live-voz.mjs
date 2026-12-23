// Modo voz local para a Central. Não acessa rede/Firebase/IA.
const isText=m=>typeof m?.text==="string" && m.text.trim() && !/^\s*\[(?:ARQUIVO:|AUTORIZAR\]|AUTORIZADO:|RECUSADO:|AUTORIZAÇÃO|AUTORIZACAO)/i.test(m.text);
const timestamp=m=>Number.isFinite(m?.ts)&&m.ts>0?m.ts:0;
export function createLocalVoiceMode({controls,messagesRoot,getUid,isAssistantVoice,canUse=()=>true,rootDocument=document,synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance}){
  if(!controls||!messagesRoot||typeof getUid!=="function"||typeof isAssistantVoice!=="function")throw Error("Configure controles, raiz, UID e papel autenticado");
  let enabled=false,historyLoaded=false,watermark=0,seen=new Set(),cache=new Map(),queue=[],active=null,session=0;
  const d=rootDocument,b=(text,click)=>{const x=d.createElement("button");x.type="button";x.className="ghost small";x.textContent=text;x.onclick=click;return x;};
  const wrap=d.createElement("div");wrap.className="central-local-voice";wrap.setAttribute("role","group");wrap.setAttribute("aria-label","Voz local da conversa");
  const status=d.createElement("span");status.className="mut";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  function localVoice(){try{return synth?.getVoices().find(v=>v.localService===true && /^pt[-_]BR$/i.test(v.lang||""))||null;}catch{return null}}
  function allowed(m){return Boolean(canUse()&&getUid()&&m?.uid&&m.uid!==getUid()&&isAssistantVoice(m)===true&&isText(m)&&timestamp(m)>0);}
  function ui(){
    toggle.textContent=enabled?"🔇 Desligar voz":"🔊 Ligar voz";
    toggle.setAttribute("aria-pressed",String(enabled));stop.disabled=!active&&!queue.length;
    toggle.disabled=!synth||!Utterance;
  }
  function setStatus(s){status.textContent=s;}
  function cancelQueue(){session++;queue=[];if(active){active=null;try{synth.cancel()}catch{}}ui()}
  function disable(reason="Voz automática desligada."){enabled=false;cancelQueue();setStatus(reason);ui();}
  function reset(){disable("Voz desligada. Ligue novamente nesta sessão.");historyLoaded=false;watermark=0;seen.clear();cache.clear();decorate();}
  function pump(){
    if(active||!queue.length){ui();return;}
    if(!canUse()){disable();return;}
    const voice=localVoice();if(!voice){disable("Sem voz local pt-BR disponível. Nenhum texto foi enviado para voz externa.");return;}
    const next=queue.shift(),m=cache.get(next.id);
    if(!allowed(m)){pump();return;}
    const generation=session;
    const u=new Utterance(m.text.trim());u.voice=voice;u.lang="pt-BR";
    active=u;u.rate=1;u.volume=1;
    u.onend=()=>{if(generation!==session||active!==u)return;active=null;ui();if(queue.length)pump();else setStatus(enabled?"Ouvindo novas respostas da equipe.":"Leitura concluída.");};
    u.onerror=()=>{if(generation!==session||active!==u)return;active=null;queue=[];enabled=false;setStatus("Não foi possível reproduzir a voz local. Toque para ligar novamente.");ui()};
    try{synth.speak(u);setStatus("Reproduzindo resposta de "+String(m.name||"assistente")+".")}catch{disable("O navegador não permitiu reproduzir a voz local.")}
    ui();
  }
  function manual(id){
    if(!localVoice()){setStatus("Voz pt-BR local indisponível. Nenhum conteúdo foi enviado.");return;}
    const m=cache.get(id);if(!allowed(m))return;
    cancelQueue();queue.push({id});pump(); // comando deliberado; não liga voz automática
  }
  const toggle=b("🔊 Ligar voz",()=>{
    if(enabled){disable();return;}
    if(!canUse()||!getUid()){setStatus("Entre na sua conta para usar a voz.");return;}
    if(!localVoice()){setStatus("Aparelho sem voz pt-BR local compatível. Instale uma voz offline nas configurações do sistema.");return;}
    enabled=true;setStatus("Voz ligada. Somente respostas novas dos assistentes; nada do histórico.");ui();
  }),stop=b("⏹ Parar",()=>disable("Leitura interrompida; voz automática desligada."));
  wrap.append(toggle,stop,status);controls.append(wrap);ui();
  function decorate(){
    for(const node of messagesRoot.querySelectorAll("[data-msg-id]")){
      let id;try{id=decodeURIComponent(node.dataset.msgId)}catch{continue}
      let btn=node.querySelector("[data-voice-listen]");
      if(!allowed(cache.get(id))){if(btn)btn.remove();continue;}
      if(!btn){btn=b("🔊 Ouvir",()=>manual(id));btn.setAttribute("data-voice-listen","");btn.setAttribute("aria-label","Ouvir esta mensagem");(node.querySelector(".msg-actions")||node).append(btn);}
      btn.disabled=!localVoice();
    }
  }
  function update(messages){
    if(!Array.isArray(messages)||!canUse())return;
    const sorted=messages.filter(m=>typeof m?.id==="string"&&timestamp(m)>0).sort((a,b)=>a.ts-b.ts||a.id.localeCompare(b.id));
    cache=new Map(sorted.map(m=>[m.id,m]));const fresh=[];
    for(const m of sorted)if(historyLoaded&&!seen.has(m.id)&&m.ts>=watermark)fresh.push(m);
    for(const m of sorted){seen.add(m.id);watermark=Math.max(watermark,m.ts);}
    historyLoaded=true;
    if(enabled){for(const m of fresh){if(allowed(m)&&!queue.some(x=>x.id===m.id))queue.push({id:m.id});}pump();}
    decorate();ui();
  }
  const visibility=()=>{if(d.hidden && enabled)disable("Voz desligada ao sair da tela. Ligue novamente para continuar.");};
  const voicesChanged=()=>{decorate();if(enabled&&!localVoice())disable("Voz local indisponível.");};
  d.addEventListener?.("visibilitychange",visibility);synth?.addEventListener?.("voiceschanged",voicesChanged);
  return {update,reset,stop:disable,listen:manual,decorate,destroy(){reset();d.removeEventListener?.("visibilitychange",visibility);synth?.removeEventListener?.("voiceschanged",voicesChanged);wrap.remove();}};
}
