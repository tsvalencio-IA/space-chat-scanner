import pathlib,json
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
ROOT=pathlib.Path('.').resolve()
APP='https://central.test/'
auth='''export const getAuth=()=>({currentUser:{uid:"owner"}});export const onAuthStateChanged=(auth,cb)=>{queueMicrotask(()=>cb(auth.currentUser));return ()=>{}};export const signInWithEmailAndPassword=()=>{};export const createUserWithEmailAndPassword=()=>{};export const signOut=()=>{};'''
db='''const members={owner:{name:"Thiago",role:"gestor",active:true},g:{name:"thIAguinho",role:"assistente",active:true},m:{name:"Muzi",role:"assistente",active:true}};
const listeners={};const now=Date.now();const messages={old:{uid:"g",name:"thIAguinho",ts:now-1000,text:"Histórico não deve falar"}};
function snap(data){return {val:()=>data,forEach:f=>Object.entries(data||{}).forEach(([key,v])=>f({key,val:()=>v}))}}
export const getDatabase=()=>({});export const ref=(d,path)=>path;export const query=(p)=>p;export const orderByChild=()=>0;export const limitToLast=()=>0;
export function onValue(path,cb){listeners[path]=cb;queueMicrotask(()=>cb(snap(path.endsWith("/members/owner")?members.owner:path.endsWith("/members")?members:path.endsWith("/messages")?messages:{})));return ()=>{}}
export const push=()=>({key:"fake"});export const set=()=>Promise.reject(Error("writes disabled"));export const serverTimestamp=()=> now;
window.fakeMessage=(id,uid)=>{messages[id]={uid,name:members[uid].name,ts:now+Number(id),text:"Mensagem de teste "+id};listeners["rooms/scanner/messages"](snap(messages));};
'''
fixtures={'firebase-app.js':'export const initializeApp=()=>({});','firebase-auth.js':auth,'firebase-database.js':db}
script='''window.fakeTTS={history:[],cancels:0};Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>[{name:"Local A",voiceURI:"a",localService:true,lang:"pt-BR"},{name:"Local B",voiceURI:"b",localService:true,lang:"pt-BR"}],speak:u=>fakeTTS.history.push(u),cancel:()=>fakeTTS.cancels++,addEventListener(){}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
window.SpeechRecognition=class{start(){window.activeRec=this;this.onstart?.()} stop(){this.onend?.()} abort(){this.onend?.()}};'''
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for w,h in [(320,640),(390,844),(430,932),(1280,800)]:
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
  page.goto(APP,wait_until='domcontentloaded');page.locator('#tabbar').wait_for(state='visible')
  page.locator('[data-tab="tab-chat"]').click()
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
  page.locator('#btnMic').click()
  page.evaluate('fakeMessage("2","g");fakeMessage("3","m");fakeMessage("3","m")')
  assert page.evaluate('fakeTTS.history.length')==1
  page.locator('#btnMicCancel').click()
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
  if w<=430:
   page.set_viewport_size({'width':w,'height':max(320,h-270)});page.locator('#text').focus();page.wait_for_timeout(200);check('viewport reduzido (teclado simulado)')
  page.close()
 b.close()
print('PASS: app real com Firebase/SR/TTS simulados; quatro larguras, viewport reduzido, escolha, dedup, bloqueio durante microfone. Nenhum acesso à produção.')
