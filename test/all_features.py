"""逐項測試全部功能並核對數字。參數：網址（資料庫版須已啟動且為空白資料庫；省略則只測畫面，不經過資料庫程式）"""
import sys,pathlib,tempfile,json,datetime as dt
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
U=sys.argv[1] if len(sys.argv)>1 else (ROOT/'server/web/index.html').as_uri()
SRV=U.startswith('http');T=dt.date.today();roc=lambda d:f'{d.year-1911}{d:%m%d}';day=lambda n:T+dt.timedelta(n)
res=[]
def ok(n,c,x=''):
    res.append(bool(c));print('OK  ' if c else 'FAIL',n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_context(viewport={'width':1366,'height':768},timezone_id='Asia/Taipei').new_page();errs=[]
    g.on('pageerror',lambda e:errs.append(str(e)));g.on('dialog',lambda d:d.accept());g.goto(U);w=g.wait_for_timeout;K=g.keyboard;w(700);ev=g.evaluate
    ev("window.print=()=>{window._p=(window._p||0)+1}")
    top=lambda:ev('layers.at(-1).el.innerText');hint=lambda:g.locator('.layer').last.locator('.hint').inner_text()
    def F(**k):
        for a,v in k.items(): g.locator(f'.layer >> nth=-1 >> [data-k="{a}"]').fill(str(v))
        K.press('Tab')
    def L(i,**k):
        for a,v in k.items(): g.locator(f'[data-i="{i}"][data-c="{a}"]').fill(str(v));K.press('Enter');w(30)
    def menu(m,k): g.click(f'[data-m="{m}"]');K.press(k);w(180)
    def home():
        for _ in range(8):
            if ev("document.querySelector('#print').classList.contains('on')"): K.press('Escape');continue
            if ev('layers.length')==1: return
            K.press('Escape');w(60)
            if '要放棄' in top(): K.press('y');w(60)
        raise SystemExit('無法回主選單 '+top())
    def printed(n,*need):
        on=ev("document.querySelector('#print').classList.contains('on')");t=ev("document.querySelector('#print .paper')?.innerText||''");a=ev('window._p||0');K.press('F7');w(50)
        ok('列印 '+n,on and ev('window._p||0')==a+1 and all(x in t for x in need),t[:300] or top()[:100]);K.press('Escape');w(50);return t
    def rep(m,k,name,want,foot=None,/,**f):
        menu(m,k)
        if g.locator('.box [data-key=F2]').count():
            if f: F(**f)
            K.press('F2');w(200)
        rows=ev("[...document.querySelectorAll('.res tbody tr')].map(r=>[...r.cells].map(c=>c.innerText.trim()))");ft=ev("[...document.querySelectorAll('.res tfoot td')].map(c=>c.innerText.trim())")
        flat=[' '.join(r) for r in rows];good=all(any(all(x in r for x in q) for r in rows) for q in want) and (foot is None or all(x in ft for x in foot))
        ok(name,good,(rows,ft,top()[:80]))
        if g.locator('.res').count(): K.press('F7');w(60);printed(name)
        home()
    # 起始設定
    g.click('.btns button:has-text("直接開始使用")');w(300);F(shop='測試廠',tel='02-1');K.press('F2');w(300);ok('編輯1 店家抬頭與備註','測試廠' in g.inner_text('#st1'))
    # 基本建檔
    MD=[('5','emp',dict(code='E1',name='師傅')),('4','insurer',dict(code='I1',name='保險')),('2','vendor',dict(code='V1',name='汽材行')),('7','cat',dict(code='C1',name='保養')),('8','pname',dict(code='P1',name='四輪定位')),('9','model',dict(code='M1',name='轎車')),('a','feature',dict(code='F1',name='白色')),('b','addr',dict(code='A1',name='臺北市')),
        ('1','cust',dict(plate='AAA-1111',name='王',tel='0900',birth='064'+f'{T:%m}15',insDue=roc(day(5)))),('3','item',dict(code='OIL',name='機油',cost=100,price=200,labor=50,cat='C1',safe=20,open=5,vendor='V1'))]
    names=dict(emp='員工資料',insurer='保險公司資料',vendor='廠商資料',cat='保養類別',pname='品名建檔',model='車種建檔',feature='特徵建檔',addr='地址片語',cust='客戶車輛資料',item='庫存商品')
    for k,t,f in MD:
        key='plate' if t=='cust' else 'code';menu(1,k);F(**f);K.press('F2');w(200);a=ev(f"D.{t}.has('{f[key]}')")
        F(name=f['name']+'改');K.press('F2');w(150);c=ev(f"D.{t}.get('{f[key]}').name")==f['name']+'改';F(name=f['name']);K.press('F2');w(150)
        K.press('End');w(80);F(**{key:'ZZZ',**({'name':'刪除用'})});K.press('F2');w(150);d0=ev(f"D.{t}.has('ZZZ')");K.press('F5');w(150);K.press('y');w(200);d=d0 and not ev(f"D.{t}.has('ZZZ')")
        K.press('PageUp');w(100);q=g.locator(f'.layer >> nth=-1 >> [data-k="{key}"]').input_value()==f[key]
        g.locator(f'.layer >> nth=-1 >> [data-k="{key}"]').click();K.press('F1');w(120);s=g.locator('.pick tbody tr').count()==1;K.press('Enter');w(100)
        ok(f'基本建檔 {names[t]}（新增 修改 刪除 翻頁 查詢）',a and c and d and q and s,(a,c,d,q,s))
        if t!='cat': K.press('F7');w(80);printed(names[t]+'一覽表',f['name'])
        home()
    # 每日進出
    menu(0,'5');F(vendor='V1',due=roc(day(-1)));L(0,code='OIL',qty=15,price=100);K.press('F2');w(300);O=ev("all('order')[0].no");K.press('F7');w(100);printed('訂貨單','1,500');home();ok('每日進出 訂貨',ev("all('order')[0].grand")==1500)
    menu(0,'6');F(orderNo=O);w(150);L(0,qty=10);K.press('F2');w(300);PU=ev("all('purch')[0].no");ok('每日進出 進貨（由訂單帶入）',ev("all('purch')[0].grand")==1000,hint());K.press('F7');w(100);printed('進貨單','1,000');home()
    menu(0,'7');F(vendor='V1');L(0,code='OIL',qty=2,price=100);K.press('F2');w(300);K.press('F7');w(100);printed('退出單','200');home();ok('每日進出 退出',ev("all('ret')[0].grand")==200)
    menu(0,'4');F(plate='aaa1111',tech='E1');w(80);L(0,code='OIL',qty=3);K.press('F2');w(300);K.press('F7');w(100);printed('估價單','650','車 輛 估 價 單');ok('每日進出 估價單',ev("all('est')[0].grand")==650,ev("JSON.stringify(all('est'))"));K.press('F9');w(300);F(km=10000,insp=roc(day(6)));K.press('F2');w(300);ok('估價單轉維修單',ev("all('repair')[0]?.grand")==650);K.press('F7');w(100);printed('維修單','650','AAA-1111');home()
    R1=ev("all('repair')[0].no")
    menu(0,'3');F(plate='BBB-2222',name='李',tech='E1',ins='I1',claim='K9');g.locator('[data-i="0"][data-c="name"]').click();K.press('F1');w(150);g.click('.pick td:has-text("四輪定位")');w(100);L(0,labor=1000);F(taxType=2);K.press('F2');w(300);ok('每日進出 維修單（保險、稅外加、新車自動建檔）',ev("all('repair')[1]?.grand")==1050 and ev("D.cust.has('BBB-2222')"),hint());R2=ev("all('repair')[1].no");K.press('PageUp');w(150);ok('保險公司維修單翻頁：只翻保險公司的單',g.input_value('[data-k=no]')==R2 and '前面沒有' in hint(),hint());home();menu(0,'1');K.press('PageUp');w(150);ok('個人維修單翻頁',ev("kindOf(D.repair.get(document.querySelector('.layer:last-child [data-k=no]').value))")=='P');home()
    menu(0,'1');F(plate='CCC-3333',name='暫');g.locator('[data-i="0"][data-c="name"]').fill('檢查');K.press('Enter');K.press('F2');w(250);n=ev("all('repair').length");K.press('F5');w(120);K.press('y');w(250);ok('刪除維修單',n==3 and ev("all('repair').length")==2);home()
    menu(1,'6');F(item='OIL',qty=1,why='破損');K.press('F2');w(250);ok('基本建檔 不良品（扣庫存）',ev("stock().get('OIL')")==9,ev("stock().get('OIL')"));K.press('F7');w(80);printed('不良品一覽表','破損');home()
    rep(1,'7','x',[]) if 0 else None
    menu(1,'7');K.press('F7');w(120);K.press('F2');w(200);ok('保養類別分析報表',g.locator('.res tr:has-text("保養"):has-text("650")').count()==1,top());home()
    # 收付款
    menu(3,'2');F(ref=R1);w(120);F(cash=150,disc=50);K.press('F2');w(250);K.press('y');w(150);printed('收款單','結餘 450');home();ok('帳款2 現金收款（含折讓）',ev(f"paidOf('AR','{R1}')")==200)
    menu(3,'1');F(party='AAA-1111');w(120);due=g.inner_text('[data-o=due]');F(chq=400,chqNo='Q1',chqDue=roc(day(30)));K.press('F2');w(150);K.press('y');w(250);K.press('y');w(150);printed('月結收款單','Q1','結餘 50');home();ok('帳款1 月結收款（支票）',due=='450' and ev(f"paidOf('AR','{R1}')")==600,due)
    menu(3,'9');F(ref=PU);w(120);F(cash=300);K.press('F2');w(250);K.press('n');w(150);home();menu(3,'a');F(party='V1');w(120);due=g.inner_text('[data-o=due]');F(cash=100);K.press('F2');w(150);K.press('y');w(250);K.press('n');w(150);d2=g.inner_text('[data-o=due]');home();ok('帳款9、A 現金付款／月結付款',due=='500' and d2=='400',(due,d2))
    menu(3,'1');K.press('F1');w(150);ok('月結對象查詢',g.locator('.pick tr:has-text("保險"):has-text("1,050")').count()==1);home()
    rep(3,'3','帳款3 個人車輛維修金額統計',[['AAA-1111','1','650','600','50']])
    menu(3,'4');K.press('F2');w(200);printed('帳款4 個人請款單封面','請款金額 50','伍拾元整');home()
    menu(3,'5');F(id='AAA-1111');K.press('F2');w(200);printed('帳款5 個人請款單明細','機油','請款金額 50');home()
    rep(3,'6','帳款6 保險公司維修金額統計',[['I1','保險','1','1,050','0']])
    menu(3,'7');K.press('F2');w(200);printed('帳款7 保險請款單封面','K9','請款金額 1,050');home()
    menu(3,'8');K.press('F2');w(200);printed('帳款8 保險請款單明細','四輪定位','1,050');home()
    rep(3,'b','帳款B 進貨金額統計',[['V1','1,000','200','800','400']])
    menu(3,'c');K.press('F2');w(200);printed('帳款C 對帳單','本期淨額 800','進貨單未付 400');home()
    rep(3,'d','帳款D 未付款明細（客戶）',[[R1,'650','600','50'],[R2,'1,050']],['1,100']);rep(3,'d','帳款D 未付款明細（廠商）',[[PU,'1,000','600','400']],m=2)
    # 日別報表
    rep(4,'1','日別1 財務日報表',[['150','50'],['400'],['300'],['100']],['150','400','50']);rep(4,'2','日別2 營業日報表',[[R1,'600','50','650'],[R2,'1,000','1,050']],['1,700'])
    rep(4,'3','日別3 建議訂購(依日期)',[]);rep(4,'4','日別4 建議訂購(依商品)',[['OIL','20','9','5','6','600']]);rep(4,'5','日別5 商品月別出貨表',[['OIL','3']]);rep(4,'6','日別6 商品進出貨明細表',[['進貨','10'],['退出','2'],['維修','3'],['不良品','1']],['10','6'])
    rep(4,'7','日別7 零件別廠商報價',[['OIL','汽材行','100','10']]);rep(4,'8','日別8 廠商別零件報價',[['V1','OIL','100']])
    # 統計報表
    rep(5,'1','統計1 零件維修排行榜',[['1','OIL','3','650'],['四輪定位','1,000']]);rep(5,'2','統計2 零件維修年度分析',[['OIL','650']],['1,650']);rep(5,'3','統計3 維修員業績日報表',[['師傅','2','600','1,050','1,650']]);rep(5,'4','統計4 維修業績年度分析',[['E1','1,700']]);rep(5,'5','統計5 維修業績毛利分析',[[R1,'650','300','350'],[R2,'1,000','0','100']]);rep(5,'6','統計6 維修員業績明細',[['師傅','機油','650']])
    # 基本報表
    ev(f"commit([['put','repair',{{...all('repair')[0],no:'old-1',plate:'OLD-1',date:'{day(-400)}',ins:''}}],['put','cust',{{plate:'OLD-1',name:'久未到',addr:'某路'}}],['put','repair',{{...all('repair')[0],no:'old-2',plate:'OLD-2',date:'{day(-177)}',ins:''}}],['put','cust',{{plate:'OLD-2',name:'該保養'}}]])");w(200)
    rep(6,'1','基本1 預測應保養客戶',[['OLD-2','該保養']]);rep(6,'2','基本2 失蹤客戶',[['400','OLD-1']]);rep(6,'3','基本3 生日名條',[['AAA-1111']]);rep(6,'4','基本4 保險到期',[['AAA-1111']]);rep(6,'5','基本5 檢驗到期',[['AAA-1111']]);rep(6,'6','基本6 已訂未進',[[O,'15','10','5']]);rep(6,'7','基本7 預進未進',[[O,'5']])
    menu(6,'3');K.press('F2');w(150);K.press('F9');w(100);printed('生日郵寄名條','王','AAA-1111');home()
    ev("commit([['del','repair','old-1'],['del','cust','OLD-1'],['del','repair','old-2'],['del','cust','OLD-2']])");w(150);rep(6,'8','基本8 商品盤點表',[['OIL','9']]);rep(6,'9','基本9 庫存資產表',[['OIL','9','100','900','1,800']])
    # 資料處理
    rep(2,'6','資料6 客戶購買價',[['OIL','3','200','650']],id='AAA-1111')
    menu(2,'5');F(a='AAA-1111',b='NEW-9');K.press('F2');w(150);K.press('y');w(250);K.press('Enter');w(100);ok('資料5 更新牌照號碼（帳款跟著走）',ev(f"D.repair.get('{R1}').plate")=='NEW-9' and ev(f"paidOf('AR','{R1}')")==600);home()
    menu(2,'4');F(paper=2,rate=5);K.press('F2');w(200);ok('資料4 系統參數設定',ev("cfg('paper')")==2);home();menu(0,'1');K.press('PageUp');w(100);K.press('F7');w(100);ok('中二刀紙張（原單據格式）',g.locator('.paper.slip .og').count()==1 and '車 輛 維 修 單' in g.inner_text('.paper.slip'));home()
    menu(2,'4');F(paper=3);K.press('F2');w(200);menu(0,'1');K.press('PageUp');w(100);K.press('F7');w(100);ok('中三刀紙張',g.locator('.paper.zh3 .og').count()==1);home()
    menu(2,'1');K.press('Enter');w(300);ok('資料1 資料修護','所有資料正常' in top(),top());home()
    menu(2,'2')
    if SRV: K.press('Enter');w(600);ok('資料2 資料備份','備份完成' in top(),top())
    else:
        with g.expect_download() as d: K.press('Enter')
        ok('資料2 資料備份',d.value.suggested_filename.endswith('.json'))
    w(200);home()
    menu(4,'2');K.press('F2');w(200)
    with g.expect_download() as d: K.press('F8')
    f=tempfile.mktemp();d.value.save_as(f);ok('報表匯出 CSV',R1 in open(f,encoding='utf-8-sig').read());home()
    menu(7,'2');g.fill('textarea','記得叫料');K.press('F2');w(200);ok('編輯2 記事本',ev("D.cfg.get('memo').v")=='記得叫料');K.press('F7');w(80);printed('記事本','記得叫料');home();menu(7,'3');ok('編輯3 操作說明','F1 查詢' in top());home()
    menu(2,'3');F(a='1234',b='1234');K.press('F2');w(250);K.press('Enter');home();g.reload();w(900);lock='請輸入系統密碼' in top();F(p='0000');K.press('F2');w(200);no='不正確' in top();K.press('Enter');w(200);F(p='1234');K.press('F2');w(300);ok('資料3 系統密碼（錯誤擋下、正確進入）',lock and no and g.locator('#bar').count()==1)
    ok('重新開啟後資料仍在',ev("all('repair').length")==2 and ev("stock().get('OIL')")==9)
    ok('沒有程式錯誤',not errs,errs)
print(f'\n通過 {sum(res)} / {len(res)}');sys.exit(not all(res))
