"""列印：中二刀 14×28 公分、照畫面版面、明細多時自動換頁並重複表頭"""
import pathlib,sys,subprocess,tempfile,os
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parent.parent/'server/web/index.html').as_uri()
d=tempfile.mkdtemp();bad=0
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK  ' if c else 'FAIL',n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page();g.goto(U);g.wait_for_timeout(600);g.evaluate("window.print=()=>{}")
    g.click('.btns button:has-text("載入示範資料")');g.wait_for_timeout(900);g.keyboard.press('F2');g.wait_for_timeout(300)
    ok('新安裝預設中二刀',g.evaluate("cfg('paper')")==3)
    ok('單號為民國年 3 碼＋月日（7 碼）＋流水號',__import__('re').fullmatch(r'1\d{6}-\d{3}',g.evaluate("nextNo('repair','','2026-12-25')")) and g.evaluate("nextNo('repair','','2026-12-25')").startswith('1151225-') and g.evaluate("nextNo('est','E','2026-12-25')").startswith('E1151225-'))
    g.evaluate("const d=all('repair').at(-1);const ls=[];for(let i=0;i<90;i++)ls.push({code:'P-'+i,name:'零件'+i,qty:1,price:100,disc:100,labor:0});const x={...d,no:'151223-099',lines:ls,...totals('repair',ls,1,5)};commit([['put','repair',x]]).then(()=>docPrint('repair',x))")
    g.wait_for_timeout(400);f=d+'/long.pdf';g.pdf(path=f,prefer_css_page_size=True)
info=subprocess.run(['pdfinfo',f],capture_output=True,text=True).stdout;pages=int([l for l in info.splitlines() if l.startswith('Pages')][0].split()[-1])
ok('紙張 14×28 公分','396.96 x 793.92' in info,info)
ok('90 列明細自動換頁',pages>=2,pages)
txt=subprocess.run(['pdftotext','-layout',f,'-'],capture_output=True,text=True).stdout.split('\f')
ok('每頁都有明細表頭',all('零件代號' in t for t in txt if t.strip()),[t[:80] for t in txt])
ok('維修單不印舊零件備註','更換之舊零件' not in ''.join(txt))
ok('最後一頁有總計與簽名','玖仟元整' in txt[pages-1] and '客戶簽名' in txt[pages-1])
print('失敗',bad);sys.exit(bad>0)
