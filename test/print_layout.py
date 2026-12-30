"""列印：維修單、估價單照原系統單據格式（橫式中二刀 24×14 公分、中三刀 24×9.3 公分），明細多時自動換頁並重複表頭。
用法：print_layout.py [網址]；另存範例 PDF 到 $SAMPLES（有設定時）"""
import pathlib,sys,subprocess,tempfile,os,re
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parent.parent/'server/web/index.html').as_uri()
d=tempfile.mkdtemp();bad=0;SM=os.environ.get('SAMPLES')
Z=lambda x:re.sub(r'[\s　]','',x)
def size(info):
    m=re.search(r'Page size:\s+([\d.]+) x ([\d.]+)',info);return round(float(m[1])/72*25.4),round(float(m[2])/72*25.4)
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK  ' if c else 'FAIL',n,'' if c else x)
def pdf(g,name):
    f=d+'/'+name+'.pdf';g.pdf(path=f,prefer_css_page_size=True)
    if SM:subprocess.run(['cp',f,SM])
    info=subprocess.run(['pdfinfo',f],capture_output=True,text=True).stdout
    return info,subprocess.run(['pdftotext','-layout',f,'-'],capture_output=True,text=True).stdout.split('\f')
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page();g.goto(U);g.wait_for_timeout(600);g.evaluate("window.print=()=>{}")
    g.click('.btns button:has-text("載入示範資料")');g.wait_for_timeout(900);g.fill('[data-k=shop]','示範汽車修配廠');g.fill('[data-k=tel]','02-0000-0000');g.keyboard.press('F2');g.wait_for_timeout(300)
    ok('新安裝預設中三刀（3）',g.evaluate("cfg('paper')")==3)
    ok('單號為民國年 3 碼＋月日（7 碼）＋流水號',re.fullmatch(r'1\d{6}-\d{3}',g.evaluate("nextNo('repair','','2026-12-25')")) and g.evaluate("nextNo('est','E','2026-12-25')").startswith('E1151225-'))
    # 一般維修單：示範資料最後一張
    g.evaluate("docPrint('repair',all('repair').at(-1))");g.wait_for_timeout(300)
    info,txt=pdf(g,'維修單');t=''.join(txt);r=g.evaluate("all('repair').at(-1)")
    ok('紙張中三刀 24.1×9.3 公分（9½×11 吋分 3 張）',size(info)==(241,93),size(info))
    ok('一張印完（兩列明細）',len([x for x in txt if x.strip()])==1,len(txt))
    for k in ['示 範 汽 車 修 配 廠','車 輛 維 修 單','車牌號碼：'+r['plate'],'車主名稱：','公司名稱：','TEL：02-0000-0000','里程數：','單　　號：'+r['no'],'印表日期：','零 件 代 號','適 用 車 種','規　　格','備　　註','本廠更換之零件','祝行車平安','本估價單不含5%加值稅','修護人：','客戶簽收：','合計：']:
        ok('有「'+k+'」',Z(k) in Z(t),t[:400])
    ok('沒有頁碼',('第 1 頁' not in t),t[-200:])
    ok('沒有按鍵說明',not re.search(r'\[F\d+\]',t))
    # 估價單
    g.keyboard.press('Escape');g.wait_for_timeout(200)
    g.evaluate("docPrint('est',all('est').at(-1))");g.wait_for_timeout(300);info,txt=pdf(g,'估價單');t=''.join(txt)
    ok('估價單：標題與備註','車輛估價單' in Z(t) and '有效期限' in Z(t),t)
    g.keyboard.press('Escape');g.wait_for_timeout(200)
    # 90 列明細
    g.evaluate("const d=all('repair').at(-1);const ls=[];for(let i=0;i<90;i++)ls.push({code:'P-'+i,name:'零件'+i,qty:1,price:100,disc:100,labor:0});const x={...d,no:'1151223-099',lines:ls,...totals('repair',ls,1,5)};commit([['put','repair',x]]).then(()=>docPrint('repair',x))")
    g.wait_for_timeout(500);info,txt=pdf(g,'長單');pages=int([l for l in info.splitlines() if l.startswith('Pages')][0].split()[-1]);txt=[x for x in txt if x.strip()]
    ok('90 列明細自動換頁',pages>=3,pages)
    ok('有明細的每頁都有表頭',all('零件代號' in Z(x) for x in txt if re.search(r'P-\d',x)),[x[:80] for x in txt])
    ok('最後一頁有合計與客戶簽收','合計：9000' in Z(txt[-1]) and '客戶簽收' in Z(txt[-1]),txt[-1][-300:])
    g.keyboard.press('Escape');g.wait_for_timeout(200)
    # 中二刀
    g.evaluate("saveCfg({paper:2})");g.wait_for_timeout(200);g.evaluate("docPrint('repair',all('repair')[0])");g.wait_for_timeout(300);info,txt=pdf(g,'中二刀')
    ok('中二刀 24×14 公分',size(info)==(241,140),size(info))
    g.keyboard.press('Escape');g.wait_for_timeout(200)
    # 升級：舊設定（紙張 3＝舊的 14×28、備註空白）→ 紙張 2、備註補上
    g.evaluate("commit([['put','cfg',{...D.cfg.get('main'),paper:3,note:''}],['put','cfg',{k:'schema',v:3}]])");g.reload();g.wait_for_timeout(900)
    ok('升級：紙張設定不動、補上備註',g.evaluate("[cfg('paper'),cfg('note').startsWith('本廠更換之零件'),D.cfg.get('schema').v]")==[3,True,4],g.evaluate("[cfg('paper'),cfg('note'),D.cfg.get('schema').v]"))
    g.evaluate("commit([['put','cfg',{...D.cfg.get('main'),paper:1,note:'自訂備註'}],['put','cfg',{k:'schema',v:3}]])");g.reload();g.wait_for_timeout(900)
    ok('升級：自己選的 A4 和自訂備註保留',g.evaluate("[cfg('paper'),cfg('note')]")==[1,'自訂備註'])
print('失敗',bad);sys.exit(bad>0)
