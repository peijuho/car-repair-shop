"""2.2 新畫面：客戶廠商、客戶車輛、維修單格式與公司帳款。參數：網址（省略則測畫面檔）"""
import pathlib,sys
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parent.parent/'server/web/index.html').as_uri()
res=[]
def ok(n,c,x=''):
    res.append(bool(c));print('OK  ' if c else 'FAIL',n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1366,'height':768});err=[];g.on('pageerror',lambda e:err.append(str(e)));g.on('dialog',lambda d:d.accept())
    g.goto(U);w=g.wait_for_timeout;K=g.keyboard;ev=g.evaluate;w(700)
    g.click('.btns button:has-text("載入示範資料")');w(900);K.press('F2');w(400)
    top=lambda:ev('layers.at(-1).el.innerText');hint=lambda:g.locator('.layer').last.locator('.hint').inner_text()
    k=lambda x:f'.layer:last-child [data-k="{x}"]'
    def F(**a):
        for x,v in a.items(): g.locator(k(x)).fill(str(v));K.press('Enter');w(60)
    def menu(a,c): g.click(f'[data-m="{a}"]');K.press(c);w(250)
    def home():
        for _ in range(8):
            if ev("document.querySelector('#print').classList.contains('on')"):K.press('Escape');continue
            if ev('layers.length')==1:return
            K.press('Escape');w(80)
            if '要放棄' in top():K.press('y');w(80)
    # 客戶廠商
    menu(1,'2');t=top()
    ok('客戶廠商：標題與 20 個欄位',all(x in t for x in ['客 戶 廠 商 基 本 資 料 維 護','客戶代號','名　　稱','電　話　1','電　話　2','FAX 號碼','聯 絡 人','負 責 人','區域號碼','統一編號','供價等級','發票地址','客戶簡稱','最低額度','最高額度','路線代號','維修員No','結 帳 日','備　　註','其他備註']))
    ok('客戶廠商：按鍵與提示',all(x in t for x in ['[F1]查詢','[F2]存檔','[F5]刪除','[End]新增','[F7]列印','[F10]重點輸入','[Esc]退出']) and '輸入客戶(廠商)代號' in hint())
    vals=dict(code='C01',name='示範物流公司',addr='臺北市示範路9號',tel='02-1111-0001',tel2='02-1111-0002',fax='02-1111-0003',man='示範聯絡人',boss='示範負責人',area='A',taxid='12345678',grade='2',inv='臺北市示範路9號',short='示範物流',min='0',max='50000',route='R1',tech='01',payDay='25',note='月結',note2='每月對帳')
    F(**vals);K.press('F2');w(300);r=ev("D.vendor.get('C01')")
    ok('客戶廠商：全部欄位存檔',r and all(str(r[x])==v for x,v in vals.items()),r)
    ok('客戶廠商：維修員帶出姓名',g.locator('.layer:last-child [data-nm="tech"]').inner_text()=='示範師傅甲')
    K.press('F10');w(150);ok('F10 重點輸入顯示尚未設定','尚未設定' in hint())
    K.press('End');w(150);F(code='C01');w(200);ok('輸入已存在代號自動帶出',g.input_value(k('name'))=='示範物流公司')
    K.press('F7');w(200);ok('客戶廠商一覽表列印',ev("document.querySelector('#print .paper').innerText").count('示範物流')>=1);home()
    # 客戶車輛
    menu(1,'1');t=top()
    ok('客戶車輛：標題與欄位',all(x in t for x in ['客 戶 車 輛 基 本 資 料 維 護','牌照號碼','車種類別','車主名稱','車主電話','領照日期','統一編號','出廠年份','汽缸容量','顏　　色','引擎號碼','車種代號','車種名稱','駕駛姓名','聯絡電話','郵遞區號','身份證號','生　　日','客戶代號','保險公司','保險到期','保險種類','保卡號碼','上次進廠','里　　程','車主地址','發票地址','通訊地址']))
    ok('客戶車輛：拿掉的欄位不顯示',not any(x in t for x in ['行動電話','車身號碼','下次保養','保養週期','檢驗到期']))
    F(plate='DEM-0001');w(250);ok('上次進廠自動顯示',g.locator('.layer:last-child [data-o="last"]').inner_text()==ev("rd(lastVisit().get('DEM-0001').date)"))
    F(mcode='02');w(150);ok('車種代號帶出車種名稱',g.input_value(k('model'))=='休旅車B款')
    F(cust='C01',lic='1070301',cc='1798',driver='示範駕駛',ctel='0900-111-222',zip='104',insKind='甲式',insCard='CARD-1',kind='自用小客車');K.press('F2');w(300);c=ev("D.cust.get('DEM-0001')")
    ok('客戶車輛：新欄位存檔',c['cust']=='C01' and c['lic']=='2018-03-01' and c['cc']==1798 and c['model']=='休旅車B款' and c['ctel']=='0900-111-222' and c['insKind']=='甲式' and c['insp'],c)
    ok('客戶車輛：客戶代號帶出公司名稱',g.locator('.layer:last-child [data-nm="cust"]').inner_text()=='示範物流公司');home()
    # 維修單（公司行號：車牌帶出客戶代號）
    menu(0,'2');t=top()
    ok('維修單：稅別只列 1、2','(1.稅內含2.稅外加)' in t and '免稅' not in t and '下次保養' not in t)
    vis=ev("[...document.querySelectorAll('.layer:last-child .keys:not([hidden]) button')].map(b=>b.innerText)")
    ok('維修單：按鍵列照原樣',vis==['[F1]查詢','[F2]存檔','[F5]刪出貨單','[F7]列印','[Esc]退出','[End]新增','[F10]現金結帳','[F6]新增客戶車輛資料','[Ctrl]+[Page-Up]車牌號碼固定,找上一張維修單'],vis)
    F(plate='DEM-0001');w(250);ok('車牌帶出客戶代號作為公司代號',g.input_value(k('ins'))=='C01' and g.locator('.layer:last-child [data-nm="ins"]').inner_text()=='示範物流公司')
    F(tech='01');g.locator('[data-i="0"][data-c="code"]').fill('FLT-01');K.press('Enter');w(150);g.locator('[data-i="0"][data-c="qty"]').fill('2');K.press('Enter');w(100)
    g.locator('[data-i="1"][data-c="name"]').fill('檢查');K.press('Enter');w(80)
    cells=ev("[...document.querySelectorAll('.lines tbody tr')].slice(0,2).map(r=>[r.cells[0].innerText,...[...r.querySelectorAll('input')].map(i=>i.value),r.querySelector('.sub').innerText])")
    ok('明細格式：序號 01、一位小數、工資 0 留空白',cells[0][0]=='01' and cells[0][3]=='2.0' and cells[0][4]=='180.0' and cells[0][7]=='460.0' and cells[1][0]=='02' and cells[1][6]=='',cells)
    K.press('F2');w(300);d=ev("all('repair').at(-1)")
    ok('稅內含：稅金 0、合計等於總計',d['taxType']==1 and d['tax']==0 and d['sum']==d['grand']==460 and g.inner_text('.layer:last-child [data-o="tax"]')=='0.00',d)
    ok('帳款算在公司',ev("arKey(all('repair').at(-1))")=='V:C01')
    K.press('F7');w(200);pt=ev("document.querySelector('#print .paper').innerText");ok('維修單列印顯示公司','示範物流公司' in pt and '460' in pt and '下次保養' not in pt);K.press('Escape');w(100)
    K.press('F8');w(50);g.click('.layer:last-child [data-key="Ctrl+PageUp"]');w(200);ok('[Ctrl]+[Page-Up] 找同車牌上一張',g.input_value(k('plate'))=='DEM-0001' and g.input_value(k('no'))!=d['no'])
    home()
    # 公司帳款
    menu(3,'1');F(party='C01');w(200);ok('月結收款可用公司代號',g.inner_text('.layer:last-child [data-o="due"]')=='460' and '客戶廠商' in top())
    F(cash='460');K.press('F2');w(200);K.press('y');w(300);K.press('n');w(200);ok('公司月結收款後付清',ev(f"paidOf('AR','{d['no']}')")==460);home()
    menu(3,'6');K.press('F2');w(250);ok('公司列在保險公司維修金額統計',g.locator('.res tr:has-text("C01"):has-text("示範物流公司")').count()==1);home()
    menu(3,'8');F(id='C01');K.press('F2');w(250);pt=ev("document.querySelector('#print .paper')?.innerText||''");ok('公司請款單（明細）',('示範物流公司' in pt and '濾芯' in pt) or ('示範物流公司' in pt and '機油芯' in pt),pt[:200]);home()
    menu(1,'2');F(code='C01');K.press('F5');w(200);ok('有單據的公司不可刪除','不可刪除' in top());home()
    # 報表
    menu(6,'5');K.press('F2');w(250);ok('檢驗到期報表仍可用',g.locator('.res tr:has-text("DEM-0001")').count()==1);home()
    menu(6,'1');K.press('F2');w(250);ok('預測應保養報表可用（上次進廠＋週期）','預計保養日' in top());home()
    ok('沒有程式錯誤',not err,err)
print(f'\n通過 {sum(res)} / {len(res)}');sys.exit(not all(res))
