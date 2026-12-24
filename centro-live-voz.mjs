// Modo voz local para a Central. Não acessa rede/Firebase/IA.
const isText=m=>typeof m?.text==="string" && m.text.trim() && !/^\s*\[(?:ARQUIVO:|AUTORIZAR\]|AUTORIZADO:|RECUSADO:|AUTORIZAÇÃO|AUTORIZACAO)/i.test(m.text);
const timestamp=m=>Number.isFinite(m?.ts)&&m.ts>0?m.ts:0;
// v18: voz distinta por assistente (TTS local, sem API paga). Se o aparelho tiver
// 2+ vozes pt-BR locais, cada um usa uma; senão, pitch/ritmo diferenciam.
export function voiceProfileFor(name){
  if(/muzi/i.test(name||""))return{pitch:1.18,rate:1.03,slot:0,label:"Muzi"};
  if(/thiaguinho/i.test(name||""))return{pitch:0.78,rate:0.94,slot:1,label:"thIAguinho"};
  return{pitch:1,rate:1,slot:0,label:String(name||"assistente")};
}
export function createLocalVoiceMode({controls,messagesRoot,getUid,isAssistantVoice,canUse=()=>true,rootDocument=document,synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance,storage=undefined}){
  if(!controls||!messagesRoot||typeof getUid!=="function"||typeof isAssistantVoice!=="function")throw Error("Configure controles, raiz, UID e papel autenticado");
  let enabled=false,historyLoaded=false,watermark=0,seen=new Set(),cache=new Map(),queue=[],active=null,session=0,mic=false;
  const d=rootDocument,b=(text,click)=>{const x=d.createElement("button");x.type="button";x.className="ghost small";x.textContent=text;x.onclick=click;return x;};
  const wrap=d.createElement("div");wrap.className="central-local-voice";wrap.setAttribute("role","group");wrap.setAttribute("aria-label","Voz local da conversa");
  const status=d.createElement("span");status.className="mut";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  function localVoices(){try{return (synth?.getVoices()||[]).filter(v=>v.localService===true && /^pt[-_]BR$/i.test(v.lang||"")).sort((a,b)=>String(a.name).localeCompare(String(b.name)));}catch{return[]}}
  try{storage??=globalThis.localStorage;}catch{}
  const selectionKey="central.voice.preferences.v1";
  const choice={Muzi:"",thIAguinho:""};
  try{const saved=JSON.parse(storage?.getItem(selectionKey)||"{}");for(const k of Object.keys(choice))if(typeof saved?.[k]==="string")choice[k]=saved[k];}catch{}
  const voiceID=v=>String(v.voiceURI||v.name);
  function localVoice(name){const vs=localVoices();if(!vs.length)return null;const profile=voiceProfileFor(name);const selected=vs.find(v=>voiceID(v)===choice[profile.label]);if(selected)return selected;
    const other=profile.label==="Muzi"?"thIAguinho":"Muzi";
    const avoided=vs.find(v=>voiceID(v)===choice[other]);
    const candidates=avoided&&vs.length>1?vs.filter(v=>v!==avoided):vs;
    return candidates[Math.min(profile.slot,candidates.length-1)];}
  const selectors=new Map();
  function refreshSelectors(){
    const voices=localVoices();for(const [name,select] of selectors){
      select.replaceChildren();const options=[["","Automática (voz do aparelho)"],...voices.map(v=>[voiceID(v),v.name])];
      if(choice[name]&&!voices.some(v=>voiceID(v)===choice[name]))options.push([choice[name],"Voz escolhida indisponível"]);
      for(const [value,label] of options){const option=d.createElement("option");option.value=value;option.textContent=label;select.append(option);}select.value=choice[name];select.disabled=!voices.length;
    }
  }
  function allowed(m){return Boolean(canUse()&&getUid()&&m?.uid&&m.uid!==getUid()&&isAssistantVoice(m)===true&&isText(m)&&timestamp(m)>0);}
  function ui(){
    toggle.textContent=enabled?"🔇 Desligar voz":"🔊 Ligar voz";
    toggle.setAttribute("aria-pressed",String(enabled));stop.disabled=!active&&!queue.length;for(const b of samples)b.disabled=mic||!localVoice();
    toggle.disabled=!synth||!Utterance;
  }
  function setStatus(s){status.textContent=s;}
  function cancelQueue(){session++;queue=[];if(active){active=null;try{synth.cancel()}catch{}}ui()}
  function disable(reason="Voz automática desligada."){enabled=false;cancelQueue();setStatus(reason);ui();}
  function reset(){disable("Voz desligada. Ligue novamente nesta sessão.");mic=false;historyLoaded=false;watermark=0;seen.clear();cache.clear();decorate();}
  function pump(){
    if(mic){ui();return;}
    if(active||!queue.length){ui();return;}
    if(!canUse()){disable();return;}
    const next=queue.shift(),m=next.sample?{name:next.sample,text:"Esta é uma amostra da minha voz."}:cache.get(next.id);
    if(!next.sample&&!allowed(m)){pump();return;}
    const voice=localVoice(m.name);if(!voice){disable("Sem voz local pt-BR disponível. Nenhum texto foi enviado para voz externa.");return;}
    const profile=voiceProfileFor(m.name);
    const generation=session;
    const u=new Utterance(profile.label+" diz: "+m.text.trim());u.voice=voice;u.lang="pt-BR";
    active={u,next};u.pitch=profile.pitch;u.rate=profile.rate;u.volume=1;
    u.onend=()=>{if(generation!==session||active?.u!==u)return;active=null;ui();if(queue.length)pump();else setStatus(enabled?"Ouvindo novas respostas da equipe.":"Leitura concluída.");};
    u.onerror=()=>{if(generation!==session||active?.u!==u)return;active=null;queue=[];enabled=false;setStatus("Não foi possível reproduzir a voz local. Toque para ligar novamente.");ui()};
    try{synth.speak(u);setStatus("Reproduzindo resposta de "+String(m.name||"assistente")+".")}catch{disable("O navegador não permitiu reproduzir a voz local.")}
    ui();
  }
  function manual(id){
    if(!localVoice()){setStatus("Voz pt-BR local indisponível. Nenhum conteúdo foi enviado.");return;}
    const m=cache.get(id);if(!allowed(m))return;
    if(mic){setStatus("Aguarde o término do microfone para ouvir.");return;}
    cancelQueue();queue.push({id});pump(); // comando deliberado; não liga voz automática
  }
  function enable(){
    if(enabled)return true;
    if(!canUse()||!getUid()){setStatus("Entre na sua conta para usar a voz.");return false;}
    if(!localVoice()){setStatus("Aparelho sem voz pt-BR local compatível. Instale uma voz offline nas configurações do sistema.");return false;}
    enabled=true;setStatus("Voz ligada. Somente respostas novas dos assistentes; nada do histórico.");ui();return true;
  }
  const samples=[];const toggle=b("🔊 Ligar voz",()=>{
    if(enabled){disable();return;}
    enable();
  }),stop=b("⏹ Parar",()=>disable("Leitura interrompida; voz automática desligada."));
  wrap.append(toggle,stop,status);
  const detail=d.createElement("details"),summary=d.createElement("summary");summary.textContent="Escolher vozes";detail.append(summary);
  for(const name of ["thIAguinho","Muzi"]){
    const group=d.createElement("div");group.className="voice-choice";
    const label=d.createElement("label");label.textContent=name+" ";
    const select=d.createElement("select");select.setAttribute("aria-label","Voz de "+name);selectors.set(name,select);
    select.onchange=()=>{choice[name]=select.value;try{storage?.setItem(selectionKey,JSON.stringify(choice));}catch{};};
    const sample=b("Testar voz",()=>{if(mic||!canUse()||!getUid())return;cancelQueue();queue.push({sample:name});pump();});samples.push(sample);
    sample.setAttribute("aria-label","Testar voz de "+name);label.append(select);group.append(label,sample);detail.append(group);
  }
  wrap.append(detail);controls.append(wrap);refreshSelectors();ui();
  function decorate(){
    for(const node of messagesRoot.querySelectorAll("[data-msg-id]")){
      let id;try{id=decodeURIComponent(node.dataset.msgId)}catch{continue}
      let btn=node.querySelector("[data-voice-listen]");
      if(!allowed(cache.get(id))){if(btn)btn.remove();continue;}
      if(!btn){btn=b("🔊 Ouvir",()=>manual(id));btn.setAttribute("data-voice-listen","");btn.setAttribute("aria-label","Ouvir esta mensagem");(node.querySelector(".msg-actions")||node).append(btn);}
      btn.disabled=mic||!localVoice();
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
  // v18: NÃO desliga ao esconder/apagar a tela (pedido do Thiago). O navegador
  // ainda pode pausar TTS em segundo plano; isso é limite do aparelho, testável.
  const visibility=()=>{if(enabled)setStatus(d.hidden?"Voz ligada em segundo plano (o navegador pode pausar com a tela apagada).":"Ouvindo novas respostas da equipe.");};
  const voicesChanged=()=>{refreshSelectors();ui();decorate();if(enabled&&!localVoice())disable("Voz local indisponível.");};
  d.addEventListener?.("visibilitychange",visibility);synth?.addEventListener?.("voiceschanged",voicesChanged);
  // Durante o microfone: interrompe imediatamente e retoma após o encerramento, mantendo a fila.
  function interruptForUser(){
    mic=true;
    if(active){const previous=active.next;session++;active=null;
      if(!previous.sample)queue.unshift(previous);
      try{synth.cancel()}catch{}}
    setStatus("Leitura pausada enquanto você fala.");decorate();ui();
  }
  function resumeAfterUser(){mic=false;decorate();ui();pump();}

  return {update,reset,stop:disable,listen:manual,decorate,interruptForUser,resumeAfterUser,enable,isEnabled:()=>enabled,destroy(){reset();d.removeEventListener?.("visibilitychange",visibility);synth?.removeEventListener?.("voiceschanged",voicesChanged);wrap.remove();}};
}
