"""每日進出 9 個選項：個人／公司行號／保險公司車輛維修分開、車輛估價紀錄、採購訂單、進貨、退出、廠商報價、調整庫存"""
import pathlib,sys
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parent.parent/'server/web/index.html').as_uri()
bad=0
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK  ' if c else 'FAIL',n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1366,'height':768});errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.on('dialog',lambda d:d.accept())
    g.goto(U);w=g.wait_for_timeout;K=g.keyboard;ev=g.evaluate;w(700);ev("window.print=()=>{}")
    g.click('.btns button:has-text("載入示範資料")');w(900);K.press('F2');w(300)
    top=lambda:ev('layers.at(-1).el.innerText')
    def F(**k):
        for a,v in k.items(): g.locator(f'.layer >> nth=-1 >> [data-k="{a}"]').fill(str(v))
        K.press('Tab')
    def L(i,**k):
        for a,v in k.items(): g.locator(f'[data-i="{i}"][data-c="{a}"]').fill(str(v));K.press('Enter');w(40)
    def menu(k): g.click('[data-m="0"]');K.press(k);w(200)
    def home():
        for _ in range(8):
            if ev('layers.length')==1: return
            K.press('Escape');w(80)
            if '要放棄' in top(): K.press('y');w(80)
    items=ev("[...document.querySelectorAll('#drop button')].map(b=>b.innerText)") if False else None
    g.click('[data-m="0"]');w(150);items=ev("[...document.querySelectorAll('#drop button')].map(b=>b.innerText.trim())")
    ok('選單 9 項與原系統相同',items==['1>個人車輛維修','2>公司行號車輛維修','3>保險公司車輛維修','4>車輛估價紀錄','5>採購訂單','6>進貨資料','7>進貨退出','8>廠商報價','9>調整庫存'],items);K.press('Escape');w(100)
    for k,t in (('1','個人車輛維修'),('2','公司行號車輛維修'),('3','保險公司車輛維修'),('4','車輛估價'),('5','採購訂單'),('6','進貨資料'),('7','進貨退出'),('8','廠商報價'),('9','調整庫存')):
        menu(k);h=g.locator('.layer').last.locator('.h').inner_text();ok(f'{k} 開啟「{t}」',t.replace('','') in h.replace(' ',''),h);home()
    # 個人：沒有公司代號；PageUp 只翻個人的單
    print('--個人',flush=True);menu('1');ok('三個入口畫面相同：有公司代號、賠案號碼',g.locator('.layer >> nth=-1 >> [data-k="ins"]').count()==1 and g.locator('.layer >> nth=-1 >> [data-k="claim"]').count()==1)
    n0=ev("all('repair').length");F(plate='DEM-0001');L(0,code='OIL-01',qty=1);K.press('F2');w(300);P1=ev("all('repair').sort((a,b)=>a.no<b.no?-1:1).at(-1)")
    ok('個人：存檔沒有公司',ev("all('repair').length")==n0+1 and not P1.get('ins'),P1)
    nos=set()
    for _ in range(12):
        K.press('PageUp');w(80);v=g.locator('.layer >> nth=-1 >> [data-k="no"]').input_value();nos.add(v)
    ok('個人：PageUp 只翻到個人的單',all(not ev(f"D.repair.get('{n}')?.ins") for n in nos),nos);home()
    # 公司行號：只能選客戶廠商
    print('--公司',flush=True);menu('2');ok('公司行號：公司代號查客戶廠商',g.locator('.layer >> nth=-1 >> [data-k="ins"]').count()==1)
    F(plate='DEM-0002',ins='I01');L(0,code='OIL-01',qty=1);K.press('F2');w(300);msg=top();ok('公司行號：選保險公司會擋下',ev("all('repair').length")==n0+1 and '要是客戶廠商' in msg,msg[-200:]);K.press('Enter');w(150)
    F(ins='V01');K.press('F2');w(300);V1=ev("all('repair').find(d=>d.ins=='V01')");ok('公司行號：存檔，帳款歸到公司',V1 and ev(f"arKey(D.repair.get('{V1['no']}'))")=='V:V01',V1)
    K.press('F7');w(200);t=ev("document.querySelector('#print .paper')?.innerText||''");ok('公司行號：列印有公司名稱','公司名稱：示範物流公司' in t.replace(' ','') or ('公司名稱' in t and ev("D.vendor.get('V01').name") in t),t[:300]);K.press('Escape');w(100)
    for _ in range(6): K.press('PageUp');w(80)
    v=g.locator('.layer >> nth=-1 >> [data-k="no"]').input_value();ok('公司行號：PageUp 只翻公司行號的單',ev(f"kindOf(D.repair.get('{v}'))")=='V',v);home()
    # 保險公司
    print('--保險',flush=True);menu('3');ok('保險公司：有保險公司和賠案號碼',g.locator('.layer >> nth=-1 >> [data-k="ins"]').count()==1 and g.locator('.layer >> nth=-1 >> [data-k="claim"]').count()==1)
    F(plate='DEM-0003',ins='V01');L(0,name='鈑金工資',qty=1,price=1000);K.press('F2');w(300);c=ev("all('repair').length");msg=top();K.press('Enter');w(150)
    F(ins='I01',claim='CLM-9');K.press('F2');w(300);I1=ev("all('repair').find(d=>d.claim=='CLM-9')");ok('保險公司：客戶廠商擋下、保險公司可存',c==n0+2 and '要是保險公司資料' in msg and I1 and I1['ins']=='I01',[c,I1])
    # 輸入其他類的單號：不載入
    pno=P1['no'];g.locator('.layer >> nth=-1 >> [data-k="no"]').fill(pno);K.press('Enter');w(200);ok('輸入其他類的單號也能叫出來',g.locator('.layer >> nth=-1 >> [data-k="no"]').input_value()==pno,top()[-200:]);home()
    # 調整庫存
    print('--調整',flush=True);s0=ev("stock().get('OIL-01')");menu('9');F(note='盤點短少');L(0,code='OIL-01',qty=-3);L(1,code='FLT-01',qty=2);K.press('F2');w(300)
    A=ev("all('adj')[0]");ok('調整庫存：存檔',A and A['note']=='盤點短少' and len(A['lines'])==2,A)
    ok('調整庫存：庫存跟著改',ev("stock().get('OIL-01')")==s0-3,[s0,ev("stock().get('OIL-01')")])
    K.press('F7');w(200);t=ev("document.querySelector('#print .paper')?.innerText||''");ok('調整庫存：列印','庫存調整單' in t and '盤點短少' in t,t[:200]);K.press('Escape');w(100);home()
    ev("void runReport(RP.move)");w(300);K.press('F2');w(400);t=top();ok('商品進出貨明細表有調整紀錄','調整' in t and '盤點短少' in t,t[-400:]);home()
    # 廠商報價
    print('--報價',flush=True);menu('8');F(vendor='V02');L(0,code='OIL-01',qty=1,price=123);K.press('F2');w(300);Q=ev("all('quote')[0]");ok('廠商報價：存檔',Q and Q['vendor']=='V02' and Q['lines'][0]['price']==123,Q)
    ok('廠商報價：不影響庫存',ev("stock().get('OIL-01')")==s0-3);home()
    ev("void runReport(RP.qItem)");w(300);K.press('F2');w(400);t=top();ok('零件別廠商報價有報價單的價格','123' in t,t[-400:]);home()
    print('--暫存',flush=True)
    # 改了不存檔，直接翻頁：不問、不會不見
    menu('1');K.press('PageUp');w(150);no1=g.locator('.layer >> nth=-1 >> [data-k="no"]').input_value();km0=g.locator('.layer >> nth=-1 >> [data-k="km"]').input_value()
    F(km='99999');K.press('PageUp');w(200);ok('修改後按上一頁：不用先存檔',ev('layers.length')==2 and '放棄' not in top() and g.locator('.layer >> nth=-1 >> [data-k="no"]').input_value()!=no1,top()[-150:])
    K.press('PageDown');w(200);ok('翻回來：修改自動帶回',g.locator('.layer >> nth=-1 >> [data-k="no"]').input_value()==no1 and g.locator('.layer >> nth=-1 >> [data-k="km"]').input_value()=='99999' and '自動帶回' in top(),top()[-150:])
    ok('沒存檔前資料庫不變',str(ev(f"D.repair.get('{no1}').km??''"))==km0.replace(',',''),ev(f"D.repair.get('{no1}').km"))
    K.press('Escape');w(200);ok('離開畫面不用先存檔',ev('layers.length')==1)
    menu('1');K.press('PageUp');w(150)
    for _ in range(10):
        if g.locator('.layer >> nth=-1 >> [data-k="no"]').input_value()==no1: break
        K.press('PageUp');w(120)
    ok('再開畫面翻到那張：修改還在',g.locator('.layer >> nth=-1 >> [data-k="km"]').input_value()=='99999')
    K.press('F4');w(150);K.press('y');w(250);ok('F4 放棄修改：回到原本內容',g.locator('.layer >> nth=-1 >> [data-k="km"]').input_value()==km0 and not ev("D.draft.size"),[g.locator('.layer >> nth=-1 >> [data-k="km"]').input_value(),km0,ev("[...D.draft.keys()]")])
    # 新單打到一半離開
    K.press('End');w(200);F(plate='NEW-0001',name='暫存車主');L(0,name='暫存項目',qty=1,price=50);K.press('Escape');w(200);menu('1')
    ok('新單打到一半離開，再開會帶回',g.locator('.layer >> nth=-1 >> [data-k="plate"]').input_value()=='NEW-0001' and g.locator('[data-i="0"][data-c="name"]').input_value()=='暫存項目',top()[-150:])
    K.press('F2');w(300);ok('存檔後暫存清掉',ev("all('repair').some(d=>d.plate=='NEW-0001')") and not ev("D.draft.size"),ev("[...D.draft.keys()]"));home()
    # 補登舊單：日期打過去的日期，單號照那天編；下一張沿用同一天
    menu('1');F(date='1151105',plate='DEM-0002');L(0,name='補登項目',qty=1,price=100);K.press('F2');w(300)
    ok('補登：單號照當天編',ev("all('repair').some(d=>d.no=='1151105-001'&&d.date=='2026-11-05')"),ev("all('repair').map(d=>d.no)"))
    K.press('End');w(200);ok('補登：下一張日期沿用 11/05',g.locator('.layer >> nth=-1 >> [data-k="no"]').input_value()=='1151105-002' and '115/11/05' in g.locator('.layer >> nth=-1 >> [data-k="date"]').input_value(),[g.locator('.layer >> nth=-1 >> [data-k="no"]').input_value(),g.locator('.layer >> nth=-1 >> [data-k="date"]').input_value()])
    K.press('PageUp');w(200);F(km='12345');K.press('F2');w(300);ok('舊單可以直接修改存檔',ev("D.repair.get('1151105-001').km")==12345,ev("D.repair.get('1151105-001')"));home()
    # 基本資料一樣可以翻頁不存檔
    g.click('[data-m="1"]');K.press('1');w(200);K.press('PageDown');w(150);p1=g.locator('.layer >> nth=-1 >> [data-k="plate"]').input_value();F(note='暫存備註');K.press('PageDown');w(150)
    ok('客戶車輛：修改後翻頁不用存檔','要放棄' not in top() and g.locator('.layer >> nth=-1 >> [data-k="plate"]').input_value()!=p1,[p1,g.locator('.layer >> nth=-1 >> [data-k="plate"]').input_value(),top()[-200:]])
    K.press('PageUp');w(150);ok('客戶車輛：翻回來修改還在',g.locator('.layer >> nth=-1 >> [data-k="note"]').input_value()=='暫存備註');home()
    ok('沒有程式錯誤',not errs,errs)
print('失敗',bad);sys.exit(bad>0)
