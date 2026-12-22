"""舊版資料（2.1）開啟後要自動搬到新欄位，稅內含單據改為稅金 0、總計不變"""
import pathlib,sys
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parent.parent/'server/web/index.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page();g.goto(U);g.wait_for_timeout(600);g.keyboard.press('Enter');g.wait_for_timeout(800);g.keyboard.press('F2');g.wait_for_timeout(300)
    g.evaluate("""commit([['put','cust',{plate:'OLD-1',name:'舊',mob:'0911',feat:'紅色',vin:'VIN9',year:'2015-06',next:'2027-01-01',cycle:90,insp:'2027-02-01'}],
      ['put','repair',{no:'150101-001',date:'2026-01-01',plate:'OLD-1',taxType:1,rate:5,lines:[{code:'',name:'檢查',qty:1,price:0,disc:100,labor:1050}],sum:1000,tax:50,grand:1050}],
      ['del','cfg','schema']])""")
    g.reload();g.wait_for_timeout(1000);c=g.evaluate("D.cust.get('OLD-1')");r=g.evaluate("D.repair.get('150101-001')")
    ok=c['ctel']=='0911' and c['color']=='紅色' and 'VIN9' in c['note'] and c['year']=='2015' and 'next' not in c and 'mob' not in c and c['insp']=='2027-02-01' and r['tax']==0 and r['sum']==1050 and r['grand']==1050 and g.evaluate("D.cfg.get('schema').v")==2
    print('OK  舊資料升級' if ok else f'FAIL 舊資料升級 {c} {r}');sys.exit(not ok)
