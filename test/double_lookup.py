"""零件代號欄先打字再按鍵或點按鈕，查詢視窗只能出現一個"""
import pathlib,sys
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else (pathlib.Path(__file__).resolve().parent.parent/'server/web/index.html').as_uri()
fail=0
def ok(n,c,x=''):
    global fail;fail+=not c;print('OK  ' if c else 'FAIL',n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1366,'height':768});g.goto(U);w=g.wait_for_timeout;K=g.keyboard;ev=g.evaluate;w(500)
    K.press('Enter');w(700);K.press('Escape');w(200)
    n=lambda:g.locator('.pick').count();cell=lambda c:g.locator(f'[data-i="0"][data-c="{c}"]')
    def back():
        for _ in range(8):
            if ev('layers.length')==1:
                ev("Promise.all([...D.draft.keys()].map(k=>commit([['del','draft',k]])))");return
            K.press('Escape');w(80)
            if '要放棄' in ev('layers.at(-1).el.innerText'):K.press('y');w(80)
    for k,nm in (('1','個人維修單'),('2','公司行號維修單'),('3','保險公司維修單'),('4','估價單'),('5','採購訂單'),('6','進貨單'),('7','退出單'),('8','報價單'),('9','調整單')):
        for how in ('F1','點 [F1]','Enter','F2','點 [F2]'):
            g.click('[data-m="0"]');K.press(k);w(150);cell('code').click();K.type('機油')
            g.click(f'.keys [data-key={how[3:5]}]') if how[0]=='點' else K.press(how)
            w(250);c=n();both='F1' not in how or '四輪定位' not in g.locator('.pick').first.inner_text() and '機油芯' in g.locator('.pick').first.inner_text()
            ok(f'{nm} 打字後{how}：一個視窗且已篩選',c==1 and both,f'{c} 個')
            if c==1:
                g.click('.pick td:text-is("OIL-01")');w(150);ok(f'{nm} {how}：選一次就帶入',n()==0 and cell('code').input_value()=='OIL-01' and cell('name').input_value()=='全合成機油' and ev("document.activeElement.dataset.c")=='qty')
            back()
    g.click('[data-m="0"]');K.press('1');w(150);cell('code').click();K.type('四輪');K.press('F1');w(200);ok('打品名關鍵字按 F1 可找到品名',n()==1 and '四輪定位' in g.locator('.pick').inner_text());K.press('Escape');w(120);ok('取消後游標回原欄',ev("document.activeElement.dataset.c")=='code' and n()==0);back()
    g.click('[data-m="0"]');K.press('1');w(150);cell('code').click();K.press('F1');w(200);ok('空白按 F1 列出全部',n()==1 and '四輪定位' in g.locator('.pick').inner_text());back()
    g.click('[data-m="0"]');K.press('1');w(150);cell('code').click();K.type('OIL-01');K.press('F1');w(200);ok('完整代號按 F1：一個視窗',n()==1);K.press('Escape');w(100);cell('qty').click();K.press('Control+a');K.type('7');K.press('F8');w(100);back()
    g.click('[data-m="0"]');K.press('1');w(150);g.locator('[data-k=plate]').fill('DEM-0001');K.press('Enter');cell('code').click();K.type('OIL-01');K.press('Enter');cell('qty').click();K.press('Control+a');K.type('5');K.press('F2');w(300);ok('數量打完直接按 F2 會存到新數量',ev("all('repair').at(-1).lines[0].qty")==5);back()
print('失敗',fail);sys.exit(fail>0)
