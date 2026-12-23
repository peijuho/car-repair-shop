"""資料庫版測試。參數：啟動指令  強制結束指令  資料夾"""
import sys,subprocess,time,urllib.request,urllib.error,glob,os,tempfile,json
from playwright.sync_api import sync_playwright
START,KILL,DATA=sys.argv[1:4];U='http://127.0.0.1:18765/'
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def up():
    subprocess.Popen(START,shell=True)
    for _ in range(120):
        try: op.open(U+'api/ping',timeout=1);return
        except Exception: time.sleep(.5)
    raise SystemExit('沒有啟動')
def code(p,**h):
    try: return op.open(urllib.request.Request(U+p,headers=h)).status
    except urllib.error.HTTPError as e: return e.code
def ok(n,c): print('OK ' if c else 'FAIL',n); assert c,n
up()
ok('沒有標頭不可讀取',code('api/all')==403);ok('外站不可讀取',code('api/all',**{'X-Car':'1','Origin':'http://evil.test'})==403);ok('偽造主機名被擋',code('',Host='evil.test')==403)
with sync_playwright() as p:
    b=p.chromium.launch()
    def page():
        c=b.new_context(timezone_id='Asia/Taipei',viewport={'width':1366,'height':768});g=c.new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(str(e)));g.on('dialog',lambda d:d.accept());g.goto(U);g.wait_for_timeout(700);return g
    top=lambda g:g.evaluate('layers.at(-1).el.innerText')
    g=page();K=g.keyboard;w=g.wait_for_timeout
    K.press('Enter');w(600);g.fill('[data-k=shop]','測試廠');K.press('F2');w(400);ok('狀態列',"car.db" in g.inner_text('#st2'))
    K.press('1');w(200);K.type('NEW-1234');K.press('Enter');K.type('王測試');g.fill('[data-i="0"][data-c=code]','OIL-01');K.press('Enter');g.fill('[data-i="0"][data-c=qty]','3');K.press('F2');w(400)
    ok('開單存檔','已存檔' in g.inner_text('.hint'))
    snap=g.evaluate("JSON.stringify([all('repair'),all('cust'),all('pay')])")
    subprocess.run(KILL,shell=True);time.sleep(1.5)
    g.fill('[data-k=note]','斷線測試');K.press('F2');w(600);ok('斷線有警告','沒有回應' in top(g));K.press('Enter');w(100)
    g2=None;up();ok('強制結束後重開資料都在',True)
    K.press('F2');w(500);ok('重開後原畫面可續存','已存檔' in g.inner_text('.hint'))
    g2=page();ok('換瀏覽器／清除紀錄後資料仍在',g2.evaluate("all('repair').some(d=>d.note=='斷線測試')&&all('repair').length")==json.loads(snap)[0].__len__())
    g2.evaluate("commit([['put','model',{code:'99',name:'測'}]])");w(300)
    K.press('F2');w(400);ok('兩視窗衝突不會覆蓋','另一個視窗' in top(g));K.press('Enter');w(900);ok('重新載入',g.evaluate("D.model.has('99')"))
    ext=tempfile.mkdtemp();e2=('Z:'+ext.replace('/','\\')) if 'wine' in open(START.split()[-1]).read() else ext
    ok('第二備份',g.evaluate("p=>api('ext',p).then(()=>api('info'))",e2)['extErr']=='' and len(glob.glob(ext+'/car_*.db'))==1)
    i=g.evaluate("api('info')");print(i);n=i['list'][0];full=g.evaluate("JSON.stringify(all('repair'))")
    g.evaluate("commit([['clear','repair'],['clear','cust']])");w(300);g.evaluate("n=>api('restore',n).then(loadAll)",n);w(300)
    ok('自動備份還原',g.evaluate("JSON.stringify(all('repair'))")==full);ok('還原前另存',any('還原前' in x for x in g.evaluate("api('info')")['list']))
    ok('擋掉路徑穿越','不正確' in g.evaluate("api('restore','../car.db').catch(e=>e.message)"))
    # 舊版 HTML 備份檔轉入
    h=b.new_context().new_page();h.goto('file://'+os.path.realpath(os.path.dirname(os.path.abspath(__file__))+'/../server/web/index.html'));h.wait_for_timeout(500);h.keyboard.press('Enter');h.wait_for_timeout(600)
    with h.expect_download() as d: h.evaluate('backup()')
    f=tempfile.mkdtemp()+'/b.json';d.value.save_as(f);old=h.evaluate("JSON.stringify(all('repair'))")
    g.click('[data-m="2"]');K.press('2');w(500);g.screenshot(path=tempfile.gettempdir()+'/srv_backup.png')
    with g.expect_file_chooser() as fc: g.click('text=匯入備份檔')
    fc.value.set_files(f);w(400);K.press('y');w(700);ok('舊版資料轉入',g.evaluate("JSON.stringify(all('repair'))")==old);K.press('Enter');w(200)
    g.click('[data-m="7"]');K.press('4');w(300);K.press('y');w(1500);ok('結束系統',True)
    try: op.open(U+'api/ping',timeout=2);ok('已停止',False)
    except urllib.error.URLError: ok('已停止',True)
    print('頁面錯誤',g.errs,g2.errs)
subprocess.run(KILL,shell=True)
