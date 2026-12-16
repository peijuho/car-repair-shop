import asyncio,glob
from playwright.async_api import async_playwright
import pathlib,tempfile
ROOT=pathlib.Path(__file__).resolve().parent.parent
U=next((ROOT/'dist').glob('*.html')).as_uri()
S=tempfile.mkdtemp()+'/'
import os;os.makedirs(S,exist_ok=True)
async def main():
 async with async_playwright() as p:
  c=await p.chromium.launch_persistent_context(tempfile.mkdtemp(),viewport={'width':1366,'height':768},accept_downloads=True,timezone_id='Asia/Taipei')
  g=await c.new_page();errs=[]
  g.on('pageerror',lambda e:errs.append('PE '+str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
  g.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
  await g.goto(U);K=g.keyboard
  async def w(n=150):await g.wait_for_timeout(n)
  async def top():return await g.evaluate("layers.at(-1).el.innerText.slice(0,300)")
  async def ev(s):return await g.evaluate(s)
  await w(500);await K.press('Enter');await w(400);print('shop form',(await top())[:30])
  await g.fill('[data-k=shop]','測試汽車修護廠');await K.press('F2');await w(300)
  print('idb',await ev('!!idb'),await g.inner_text('#st2'));await g.screenshot(path=S+'menu.png')
  # every menu item opens & closes
  n=await ev('MENU.map(m=>m[1].length)')
  for m in range(8):
   for i in range(n[m]):
    await g.click(f'[data-m="{m}"]');await K.press('123456789ABCD'[i]);await w(90)
    t=await top()
    if await ev("layers.length")>1 and await g.locator('.box [data-key=F2]').count(): 
      for inp in ['id']:
        L=g.locator('.box [data-k=id]')
        if await L.count() and m==2: await L.fill('dem0001')
      if m not in(2,7): await K.press('F2');await w(120)
    t=await top();pr=await ev("document.querySelector('#print').classList.contains('on')")
    rows=await g.locator('.res tbody tr').count()
    print(m,i,'PRINT' if pr else t[:22].replace('\n','|'),rows)
    if pr: await K.press('Escape')
    for _ in range(4):
      if await ev('layers.length')>1: await K.press('Escape');await w(50)
    assert await ev('layers.length')==1,(m,i,await top())
  # new repair ticket by keyboard, new plate
  await g.click('[data-m="0"]');await K.press('1');await w()
  await K.type('abc-9999');await K.press('Enter');await K.type('王測試');await K.press('Enter')
  g0=g.locator
  await g.fill('[data-k=taxType]','2');await g.fill('[data-k=km]','12345')
  await g0('[data-i="0"][data-c=code]').click();await K.type('oil-01');await K.press('Enter');await K.type('');
  await g.fill('[data-i="0"][data-c=qty]','4');await K.press('Enter');await g.fill('[data-i="0"][data-c=disc]','90');await K.press('Enter')
  await g0('[data-i="1"][data-c=name]').click();await K.type('檢查工資');await K.press('Enter');await g.fill('[data-i="1"][data-c=labor]','500')
  s0=await ev("stock().get('OIL-01')")
  await K.press('F2');await w(300);print('HINT',await g.inner_text('.hint'));await g.screenshot(path=S+'repair.png')
  no=await g.input_value('[data-k=no]');print(no,await ev(f"JSON.stringify(D.repair.get('{no}'))"),'stock',s0,await ev("stock().get('OIL-01')"),'cust',await ev("JSON.stringify(D.cust.get('ABC-9999'))"))
  await K.press('F7');await w();await g.screenshot(path=S+'ticket.png');await g.pdf(path=S+'ticket.pdf',prefer_css_page_size=True);await K.press('Escape')
  await K.press('F10');await w();await g.fill('[data-k=cash]','1000');await K.press('F2');await w(200);print((await top())[:60]);await K.press('n');await w(200)
  print('unpaid',await g.inner_text('[data-o=unpaid]'));await K.press('F5');await w(100);print((await top())[:50]);await K.press('Enter');await w()
  await K.press('Escape');await w()
  # monthly receive rest from customer
  await g.click('[data-m="3"]');await K.press('1');await w();await K.type('ABC9999');await K.press('Enter');await w();print('due',await g.inner_text('[data-o=due]'))
  await g.fill('[data-k=cash]','700');await g.screenshot(path=S+'month.png');await K.press('F2');await w();await K.press('y');await w(200);await K.press('n');await w();print('due after',await g.inner_text('[data-o=due]'),await g.inner_text('[data-o=done]'),'paid',await ev(f"paidOf('AR','{no}')"))
  await K.press('Escape');await w()
  # purchase from order
  await g.click('[data-m="0"]');await K.press('3');await w();o=await ev("all('order')[0].no");await g.fill('[data-k=orderNo]',o);await K.press('Enter');await w();await K.press('F2');await w(200);print('purch',await g.inner_text('.hint'),'remain',await ev("remain(all('order')[0]).length"),'bat',await ev("stock().get('BAT-01')"))
  await K.press('Escape');await w()
  # estimate -> repair
  await K.press('2');await w();await K.press('PageUp');await w();await K.press('F9');await w(200);await K.press('F2');await w(200);print('est->rep',await g.inner_text('.hint'));await K.press('Escape');await w()
  # rename plate
  await g.click('[data-m="2"]');await K.press('5');await w();await g.fill('[data-k=a]','ABC-9999');await g.fill('[data-k=b]','XYZ-1111');await K.press('F2');await w();await K.press('y');await w(200);await K.press('Enter');await w()
  print('rename',await ev(f"D.repair.get('{no}').plate+' '+paidOf('AR','{no}')+' '+D.cust.has('ABC-9999')"))
  # integrity
  print('AR identity',await ev("[...ledger('AR').L].every(([k,q])=>Math.abs(period('AR',k,'2026-12','2026-12-01','2099-01-01').due-(sum(q.docs,d=>d.amt-d.paid)-q.pool))<.01)"),await ev("[...ledger('AP').L].every(([k,q])=>Math.abs(period('AP',k,'2026-12','2026-12-01','2099-01-01').due-(sum(q.docs,d=>d.amt-d.paid)-q.pool))<.01)"))
  print('math',await ev("[cn(10500),cn(100005),cn(1234567),cn(20000000),totals('repair',[{qty:1,price:1050}],1,5),totals('repair',[{qty:1,price:1000}],2,5),pDate('1151216'),pDate('450312'),pDate('1150230')]"))
  await K.press('1');await w();await K.press('Enter');await w(200);print('check',await top());await K.press('Enter');await w()
  # bill print
  await ev("bill('P','','2020-01-01','2099-01-01',true)");await g.pdf(path=S+'bill.pdf',prefer_css_page_size=True);await K.press('Escape')
  # backup, reload persist, restore
  await K.press('2');await w()
  async with g.expect_download() as dl: await K.press('Enter')
  d=await dl.value;await d.save_as(S+'b.json');print(d.suggested_filename);await w(200);await K.press('Enter');await w()
  cnt=await ev("all('repair').length+','+all('pay').length");snap=await ev("JSON.stringify(all('repair'))")
  await g.reload();await w(600);print('reload same',snap==await ev("JSON.stringify(all('repair'))"),cnt,await g.inner_text('#st2'))
  await ev("commit([['clear','repair']])")
  await g.click('[data-m="2"]');await K.press('2');await w()
  async with g.expect_file_chooser() as fc: await g.click('text=從備份還原')
  await (await fc.value).set_files(S+'b.json');await w(300);await K.press('y');await w(400);print('restored',snap==await ev("JSON.stringify(all('repair'))"));await K.press('Enter');await w()
  await g.evaluate("commit([['put','cust',{plate:'X<b>1',name:'<img src=x onerror=alert(1)>'}]])")
  await g.click('[data-m="1"]');await K.press('1');await w();await K.press('F1');await w();await g.screenshot(path=S+'pick.png');await K.press('Escape');await K.press('F7');await w();print('xss',await g.locator('#print img').count());await K.press('Escape');await K.press('PageUp');await w();await g.screenshot(path=S+'cust.png');await K.press('Escape');await w()
  await g.click('[data-m="4"]');await K.press('2');await w();await K.press('F2');await w();await g.screenshot(path=S+'rep.png');await K.press('Escape')
  await g.set_viewport_size({'width':390,'height':780});await w();await g.screenshot(path=S+'m1.png');await g.click('[data-m="0"]');await K.press('1');await w();await g.screenshot(path=S+'m2.png')
  g2=await c.new_page();await g2.goto(U);await g2.wait_for_timeout(500);print('2nd tab',(await g2.inner_text('body'))[:40])
  print('ERRS',errs)
asyncio.run(main())
