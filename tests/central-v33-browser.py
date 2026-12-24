import pathlib,json
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
ROOT=pathlib.Path('.').resolve()
pathlib.Path('screenshots').mkdir(exist_ok=True)
APP='https://central.test/'
auth='''export const getAuth=()=>({currentUser:{uid:"owner",getIdToken:async()=> "fake-token"}});export const onAuthStateChanged=(auth,cb)=>{queueMicrotask(()=>cb(auth.currentUser));return ()=>{}};export const signInWithEmailAndPassword=()=>{};export const createUserWithEmailAndPassword=()=>{};export const signOut=()=>{};'''
db='''const members={owner:{name:"Thiago",role:"gestor",active:true},g:{name:"thIAguinho",role:"assistente",active:true},m:{name:"Muzi",role:"assistente",active:true}};
const listeners={};const now=Date.now();const initial={old:{uid:"g",name:"thIAguinho",ts:now-1000,text:"Histórico não deve falar"},file:{uid:"m",name:"Muzi",ts:now-900,text:"[ARQUIVO:teste.txt] data:text/plain;base64,VEVTVEU="},bad:{uid:"m",name:"Muzi",ts:now-800,text:"<img src=x onerror=alert(1)>"},missing:{uid:"g",name:"thIAguinho",ts:now-700,text:"↪ Resposta a [gone]\\nCitação antiga"}};
const messages=JSON.parse(sessionStorage.getItem("fixture")||JSON.stringify(initial));
window.fixtureWrites=[];let serial=Object.keys(messages).filter(k=>k.startsWith("sent")).length;
function snap(data){return {val:()=>data,forEach:f=>Object.entries(data||{}).forEach(([key,v])=>f({key,val:()=>v}))}}
export const getDatabase=()=>({});export const ref=(d,path)=>path;export const query=(p)=>p;export const orderByChild=()=>0;export const limitToLast=()=>0;
export function onValue(path,cb){listeners[path]=cb;queueMicrotask(()=>cb(snap(path.endsWith("/members/owner")?members.owner:path.endsWith("/members")?members:path.endsWith("/messages")?messages:{})));return ()=>{}}
export const push=path=>({key:"sent"+(++serial),path});export function set(ref,m){if(ref.path!=="rooms/scanner/messages")return Promise.reject(Error("fixture only"));if(window.failWrite)return Promise.reject(Error("PERMISSION_DENIED"));if(Object.keys(m).sort().join(",")!=="mention,name,text,ts,uid"||typeof m.text!=="string"||m.text.length<1||m.text.length>900000)return Promise.reject(Error("strict schema"));messages[ref.key]=m;window.fixtureWrites.push(m);sessionStorage.setItem("fixture",JSON.stringify(messages));listeners[ref.path](snap(messages));return Promise.resolve()};export const serverTimestamp=()=> Date.now();
window.fakeMessage=(id,uid)=>{messages[id]={uid,name:members[uid].name,ts:now+Number(id),text:"Mensagem de teste "+id};listeners["rooms/scanner/messages"](snap(messages));};

'''
fixtures={'firebase-app.js':'export const initializeApp=()=>({});','firebase-auth.js':auth,'firebase-database.js':db}
script='''window.fakeTTS={history:[],cancels:0};window.fakeRelay=[];window.fetch=async (url,options)=>{fakeRelay.push(JSON.parse(options.body));return {ok:true}};Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>[{name:"Local A",voiceURI:"a",localService:true,lang:"pt-BR"},{name:"Local B",voiceURI:"b",localService:true,lang:"pt-BR"}],speak:u=>fakeTTS.history.push(u),cancel:()=>fakeTTS.cancels++,addEventListener(){}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
window.SpeechRecognition=class{start(){window.activeRec=this;this.onstart?.()} stop(){this.onend?.()} abort(){this.onend?.()}};'''
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for w,h in [(320,640),(360,800),(390,844),(430,932),(768,1024),(1280,800)]:
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=w<=430,has_touch=w<=430,service_workers='block')
  def route(r):
   u=urlparse(r.request.url);n=u.path.split('/')[-1]
   if u.hostname=='www.gstatic.com' and n in fixtures: return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},content_type='application/javascript',body=fixtures[n])
   if u.hostname!='central.test':return r.abort()
   if n=='config.js':return r.fulfill(status=200,content_type='application/javascript',body='window.FIREBASE_CONFIG={};')
   file=ROOT/(u.path.lstrip('/') or 'index.html')
   if file.is_file():return r.fulfill(status=200,content_type='application/javascript' if file.suffix=='.mjs' else 'text/html' if file.suffix=='.html' else 'application/octet-stream',body=file.read_bytes())
   r.abort()
  page.route('**/*',route);page.add_init_script(script)
  page.set_default_timeout(9000)
  errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto(APP,wait_until='domcontentloaded');page.locator('#tabbar').wait_for(state='visible')
  for dest in ['tab-inicio','tab-projetos','tab-tools','tab-chat']:
   tab=page.locator('[data-tab="'+dest+'"]');tab.click()
   assert tab.get_attribute('aria-current')=='page'
   assert page.locator('#tabbar button[aria-current="page"]').count()==1
   assert page.evaluate('Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth')<=1
   if dest=='tab-tools':
    assert page.locator('#console').is_visible()
    assert page.locator('#tools .tool-link').count()==4
    assert not page.locator('#composer').is_visible()
   elif dest=='tab-projetos':
    assert page.locator('#central').is_visible()
   elif dest=='tab-inicio':
    assert page.locator('.hero').is_visible()
  page.locator('#btnMore').click();page.locator('.central-local-voice summary').click()
  assert page.locator('select[aria-label="Voz de thIAguinho"]').count()==1
  assert page.locator('select[aria-label="Voz de Muzi"]').count()==1
  page.locator('select[aria-label="Voz de thIAguinho"]').select_option('a')
  page.locator('button[aria-label="Testar voz de thIAguinho"]').click()
  assert page.evaluate('fakeTTS.history.at(-1).voice.voiceURI')=='a'
  page.evaluate('fakeTTS.history.at(-1).onend()')
  page.get_by_text('Ligar voz',exact=False).click()
  assert page.evaluate('fakeTTS.history.length')==1
  page.locator('#btnMore').click()
  page.locator('#btnMic').click();assert page.locator('#btnMic').get_attribute('aria-label')=='Finalizar fala'
  page.evaluate('fakeMessage("2","g");fakeMessage("3","m");fakeMessage("3","m")')
  assert page.evaluate('fakeTTS.history.length')==1
  page.locator('#btnMicCancel').click();assert page.locator('#btnMic').get_attribute('aria-label')=='Ditar mensagem'
  assert page.evaluate('fakeTTS.history.length')==2
  page.evaluate('fakeTTS.history.at(-1).onend()')
  assert page.evaluate('fakeTTS.history.at(-1).voice.voiceURI')=='b'
  page.evaluate('fakeTTS.history.at(-1).onend()')
  assert page.evaluate('fakeTTS.history.length')==3
  def check(label):
   data=page.evaluate('''()=>{let c=document.getElementById('composer').getBoundingClientRect(),n=document.getElementById('tabbar').getBoundingClientRect(),m=document.getElementById('btnMic').getBoundingClientRect(),s=document.getElementById('btnSend').getBoundingClientRect();return {overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,overlap:Math.max(0,c.bottom-n.top),micHeight:m.height,sendHeight:s.height,composerHeight:c.height,navBottom:n.bottom,viewport:innerHeight};}''')
   print(w,h,label,json.dumps(data))
   assert data['overflow']<=1 and data['overlap']<=2 and data['micHeight']>=44 and data['sendHeight']>=44
  check('normal')
  assert not errors, errors
  for btn in page.locator('#tabbar button').all():
   bounds=btn.bounding_box();assert bounds['height']>=44
  page.screenshot(path='screenshots/central-v33-'+str(w)+'-chat.png')
  page.locator('#btnMore').click();assert page.locator('#morePanel').is_visible()
  page.locator('#btnMore').click();assert not page.locator('#morePanel').is_visible()
  page.locator('#btnMore').click()
  page.locator('#btnMinComposer').click();assert not page.locator('#text').is_visible()
  page.locator('#btnRestoreComposer').click();assert page.locator('#text').is_visible()
  assert page.locator('#btnSend').is_enabled()
  if w<=430: assert not page.locator('#agentOrbit').is_visible()
  def reply(mid):
   node=page.locator('[data-msg-id="'+mid+'"]')
   node.locator('summary[aria-label="Ações da mensagem"]').click()
   node.locator('[data-reply-message]').click()
   assert page.locator('#replyPreview').is_visible()
  # Old messages retain text; unavailable target is a safe fallback.
  assert page.locator('[data-msg-id="missing"] .reply-quote').inner_text().startswith("Mensagem não disponível")
  assert page.locator('[data-msg-id="bad"] .body img').count()==0
  reply('old');assert "Histórico" in page.locator('#replyPreviewText').inner_text();page.locator('#btnCancelReply').click();assert not page.locator('#replyPreview').is_visible()
  reply('file');assert "teste.txt" in page.locator('#replyPreviewText').inner_text();assert "base64" not in page.locator('#replyPreviewText').inner_text()
  page.locator('#text').fill("Resposta @thIAguinho");page.evaluate('window.failWrite=true');page.locator('#btnSend').click()
  page.wait_for_function("document.querySelector('#sendErr').textContent.includes('PERMISSION_DENIED')")
  assert page.locator('#replyPreview').is_visible();assert page.locator('#text').input_value()=="Resposta @thIAguinho"
  assert page.evaluate("fixtureWrites.length")==0
  page.evaluate('window.failWrite=false');page.locator('#btnSend').click()
  page.wait_for_function("fixtureWrites.length===1 && fakeRelay.length===1")
  assert page.evaluate("fixtureWrites[0].replyTo===undefined");assert page.evaluate("fixtureWrites[0].text")=="↪ Resposta a [file]\nResposta @thIAguinho"
  assert not page.locator('#replyPreview').is_visible()
  assert page.locator(".reply-quote").filter(has_text="teste.txt").count()==1
  # Reply to hostile-looking message preview as text, not markup; file-only send.
  reply('bad');assert page.locator('#replyPreview img').count()==0
  page.locator('#fileInput').set_input_files({"name":"anexo.txt","mimeType":"text/plain","buffer":b"fixture"})
  page.locator('#btnSend').click()
  assert page.locator('#sendErr').inner_text().startswith("Para responder com um anexo")
  assert page.evaluate("fixtureWrites.length")==1
  assert page.locator('#replyPreview').is_visible()
  page.locator('#text').fill("Comentário do anexo")
  page.locator('#btnSend').click()
  page.wait_for_function("fixtureWrites.length===3")
  assert page.evaluate("fixtureWrites[1].text")=="↪ Resposta a [bad]\nComentário do anexo"
  assert page.evaluate("fixtureWrites[2].text.startsWith('[ARQUIVO:anexo.txt] data:')")
  assert page.evaluate("fixtureWrites.every(m=>Object.keys(m).sort().join(',')==='mention,name,text,ts,uid')")
  assert page.evaluate("fakeRelay.length")==1
  assert not page.locator('#replyPreview').is_visible()
  page.reload(wait_until='domcontentloaded');page.locator('#tabbar').wait_for(state='visible');page.locator('[data-tab="tab-chat"]').click()
  assert page.locator('.reply-quote').count()>=3
  assert page.locator('.reply-quote img').count()==0
  assert page.locator('[data-msg-id="old"] .reply-quote').count()==0
  # Selection remains reachable from the one secondary menu.
  page.locator('#btnMore').click();page.locator('#btnSelectMessages').click();assert page.locator('#btnCancelSelection').is_visible();page.locator('[data-msg-id="old"] [data-select-message]').click();assert "(1)" in page.locator('#btnCopySelected').inner_text();page.locator('#btnCancelSelection').click()
  check('reply/reload')
  assert not errors, errors
  if w<=430:
   page.set_viewport_size({'width':w,'height':max(320,h-270)});page.locator('#text').focus();page.wait_for_timeout(200);check('viewport reduzido')
   page.set_viewport_size({'width':w,'height':h})
   # Simula o inset do teclado mantendo layout viewport, como no Android.
   page.evaluate('''()=>{const vv=window.visualViewport;Object.defineProperty(vv,'height',{configurable:true,get:()=>innerHeight-270});vv.dispatchEvent(new Event('resize'));}''')
   page.wait_for_timeout(250)
   assert page.locator('body').evaluate("e=>e.classList.contains('central-keyboard')")
   assert not page.locator('#tabbar').is_visible()
   d=page.evaluate('''()=>{const c=document.querySelector('#composer').getBoundingClientRect(),m=document.querySelector('#btnMic').getBoundingClientRect(),s=document.querySelector('#btnSend').getBoundingClientRect();return {overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,composerBottom:c.bottom,visualHeight:visualViewport.height,micHeight:m.height,sendHeight:s.height}}''')
   print(w,h,'inset teclado simulado',json.dumps(d))
   assert d['overflow']<=1 and abs(d['composerBottom']-d['visualHeight'])<=3 and d['micHeight']>=44 and d['sendHeight']>=44
   page.screenshot(path='screenshots/central-v33-'+str(w)+'-keyboard.png')
  page.close()
 b.close()
print('PASS: app real com Firebase/SR/TTS simulados; seis larguras, teclado, menus, citação, anexo, reload, falha preservada, relay único, voz/dedup. Nenhum acesso à produção.')
