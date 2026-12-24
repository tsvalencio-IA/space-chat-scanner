import sys,json,pathlib
from playwright.sync_api import sync_playwright
path=pathlib.Path(sys.argv[1]).resolve()
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=["--no-sandbox"])
 out=[]
 for w,h in [(320,640),(360,720),(390,844),(430,932),(768,1024),(1280,800)]:
  page=b.new_page(viewport={"width":w,"height":h},is_mobile=w<=430,has_touch=w<=430,device_scale_factor=1,service_workers="block")
  page.route("**/*",lambda r:r.continue_() if r.request.url.startswith("file:") else r.abort())
  page.goto(path.as_uri(),wait_until="domcontentloaded")
  page.evaluate("""()=>{for(const id of ['room','composer','tabbar','navBtns'])document.getElementById(id)?.classList.remove('hidden');document.getElementById('meName').textContent='Thiago (teste local)';document.getElementById('msgs').innerHTML=Array.from({length:22},(_,i)=>'<div class="msg"><b>Teste '+i+'</b><p>Mensagem sintética para testar a responsividade, não enviada a ninguém.</p></div>').join('');}""")
  for tab in ['inicio','projetos','chat']:
   page.locator(f'#tabbar [data-tab="tab-{tab}"]').click()
   page.wait_for_timeout(160)
   data=page.evaluate("""()=>{const C=document.querySelector('#composer'),N=document.querySelector('#tabbar'),cs=C.getBoundingClientRect(),ns=N.getBoundingClientRect();const vis=e=>e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0;return {overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,composerVisible:vis(C),composerBottom:Math.round(cs.bottom),navTop:Math.round(ns.top),overlap:vis(C)&&vis(N)?Math.max(0,Math.round(cs.bottom-ns.top)):0,navHeight:Math.round(ns.height),composerHeight:Math.round(cs.height),bodyClasses:document.body.className,viewport:innerWidth}}""")
   out.append({"w":w,"h":h,"tab":tab,**data})
  if w<=430:
   page.set_viewport_size({"width":w,"height":max(320,h-270)})
   page.wait_for_timeout(160)
   data=page.evaluate("""()=>{let c=document.getElementById('composer').getBoundingClientRect(),n=document.getElementById('tabbar').getBoundingClientRect();return {overlap:Math.max(0,Math.round(c.bottom-n.top)),composerTop:Math.round(c.top),composerBottom:Math.round(c.bottom),navBottom:Math.round(n.bottom),viewport:innerHeight,overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth}}""")
   out.append({"w":w,"h":h-270,"tab":"chat/viewport reduzido",**data})
  page.close()
 b.close()
 print(json.dumps(out,ensure_ascii=False,indent=2))
 errors=[]
 for row in out:
  tag=f"{row['w']}x{row['h']} {row['tab']}"
  if row['overflow']>1: errors.append(f"{tag}: overflow horizontal {row['overflow']}px")
  if row['overlap']>2: errors.append(f"{tag}: sobreposição composer/navegação {row['overlap']}px")
  if row['tab'] in ['inicio','projetos'] and row['composerVisible']: errors.append(f"{tag}: compositor visível fora do Chat")
  if row['tab']=='chat' and not row['composerVisible']: errors.append(f"{tag}: compositor oculto")
  if row.get('navHeight',44)<44: errors.append(f"{tag}: barra de navegação pequena")
 if errors:
  print("FALHAS:",*errors,sep="\n",file=sys.stderr);sys.exit(1)
 print("PASS: 22 combinações de tela/aba em fixture local; teclado real, login e áudio não testados.")
