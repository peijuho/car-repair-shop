"""F1 查詢品名：鍵盤與滑鼠、維修單與進貨單"""
import pathlib
from playwright.sync_api import sync_playwright
U=next((pathlib.Path(__file__).resolve().parent.parent/'dist').glob('*.html')).as_uri()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1366,'height':768});g.goto(U);w=g.wait_for_timeout;K=g.keyboard;w(500)
    g.click('.btns button:has-text("直接開始使用")');w(300);K.press('Escape');w(200)
    g.evaluate("commit([['put','pname',{code:'1',name:'四輪定位'}],['put','item',{code:'A1',name:'機油',price:300,cost:100}],['put','vendor',{code:'V1',name:'廠'}]])")
    bad=0
    for scr,nm in (('1','維修單'),('2','估價單'),('3','進貨單')):
        g.click('[data-m="0"]');K.press(scr);w(200)
        for col in ('code','name'):
            for how in ('鍵盤','滑鼠'):
                g.click(f'[data-i="0"][data-c="{col}"]')
                K.press('F1') if how=='鍵盤' else g.click('.keys [data-key=F1]')
                w(150);t=g.evaluate('layers.at(-1).el.innerText');ok='四輪定位' in t and '機油' in t
                if ok:
                    g.click('.pick td:has-text("四輪定位")');w(150);ok=g.input_value('[data-i="0"][data-c="name"]')=='四輪定位'
                    g.click('[data-del="0"]')
                else: K.press('Escape');w(80)
                bad+=not ok;print('OK ' if ok else 'FAIL',nm,col,how)
        K.press('Escape');w(150);K.press('y') if g.evaluate('layers.length')>2 else None;w(150)
        assert g.evaluate('layers.length')==1
    print('失敗',bad)
