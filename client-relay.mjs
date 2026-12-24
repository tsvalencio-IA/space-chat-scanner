// Integração em teste controlado, sem envio de texto da sala.
export const WAKE_RELAY_URL = 'https://script.google.com/macros/s/AKfycbxlstQbhvm6FzTWEldZ6EnSAZWEdU0bakrzL4Swvwmlk1ATR9lwkwZv-B4JiiXvZh_eVQ/exec';
export async function requestWakeSignal({url=WAKE_RELAY_URL, auth, uid, messageId, text, stillAllowed=()=>true, fetcher=fetch, timeoutMs=25000}){
  if(!/(^|[^A-Za-z0-9_])@thIAguinho(?![A-Za-z0-9_])/i.test(text)||/^\s*\[(?:AUTORIZAR|AUTORIZADO:|RECUSADO:|ARQUIVO|IMAGEM)/i.test(text))return 'not_requested';
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url))return 'disabled';
  const controller=new AbortController();
  let timedOut=false, timer;
  const deadline=new Promise(resolve=>{
    timer=setTimeout(()=>{timedOut=true;controller.abort();resolve('request_unknown');},timeoutMs);
  });
  const work=(async()=>{
    try{
      const user=auth.currentUser;
      if(!user||user.uid!==uid||!stillAllowed())return 'not_requested';
      const idToken=await user.getIdToken(true);
      if(timedOut)return 'request_unknown';
      if(!stillAllowed()||auth.currentUser!==user)return 'not_requested';
      await fetcher(url,{method:'POST',mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',
        signal:controller.signal,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({messageId,idToken})});
      return 'request_opaque'; // Não prova que GitHub aceitou ou Dot despertou.
    }catch(_){return 'request_unknown';}
  })();
  try{return await Promise.race([work,deadline]);}
  finally {clearTimeout(timer);}

}
export const wakeLabel = status=>({
  disabled:'Menção salva; relay não ativado.',
  not_requested:'',
  request_opaque:'Sinal solicitado; entrega ainda não confirmada.',
  request_unknown:'Sinal não confirmado; mensagem já está na sala.'
}[status]||'');
