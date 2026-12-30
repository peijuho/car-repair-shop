/* ---------- 列印 ---------- */
function preview(html,size='A4'){const p=$('#print'),c={A4:'',land:'land',slip:'slip',zh3:'slip zh3'}[size],og=/class="og"/.test(html);
 const pg={A4:'size:A4 portrait;margin:12mm 10mm 14mm',land:'size:A4 landscape;margin:10mm 10mm 14mm',slip:'size:241mm 140mm;margin:6mm 12mm 8mm',zh3:'size:241.3mm 93.13mm;margin:5mm 12mm 5mm'}[size];
 p.innerHTML=`<style>@page{${pg};${og?'':'@bottom-center{content:"第 " counter(page) " 頁，共 " counter(pages) " 頁";font-size:9pt}'}}</style><div class="tool"><button type="button" id="pgo">[F7] 列印</button><button type="button" id="pno">[Esc] 關閉</button><span>列印預覽</span></div><div class="paper ${c}">${html}</div>`;
 $('#pgo').onclick=doPrint;$('#pno').onclick=closePrint;p.classList.add('on');p.scrollTop=0;document.activeElement?.blur()}
function closePrint(){$('#print').classList.remove('on');$('#print').innerHTML='';const L=layers.at(-1);L?.focus?.()}
const doPrint=()=>window.print();
const shopHead=t=>`<h1>${h(cfg('shop'))}</h1><div class="c">${[cfg('addr'),cfg('tel')&&'電話：'+cfg('tel'),cfg('taxid')&&'統編：'+cfg('taxid')].filter(Boolean).map(h).join('　')}</div><h2>${h(t)}</h2>`;
const cell=(c,v)=>c.num?(v===''||v==null?'':nf(v)):h(v);
const tblHTML=(R)=>`<table><thead><tr>${R.cols.map(c=>`<th class="${c.num?'r':''}">${h(c.t)}</th>`).join('')}</tr></thead><tbody>${R.rows.map(r=>r.g!=null?`<tr class="g"><td colspan="${R.cols.length}">${h(r.g)}</td></tr>`:`<tr>${R.cols.map((c,i)=>`<td class="${c.num?'r':''}">${cell(c,r[i])}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${R.cols.length}">沒有符合的資料</td></tr>`}</tbody>${R.cols.some(c=>c.sum)?`<tfoot style="display:table-row-group"><tr>${R.cols.map((c,i)=>`<td class="${c.num?'r':''}">${c.sum?nf(sum(R.rows.filter(r=>!r.g),r=>r[i])):i?'':'合計'}</td>`).join('')}</tr></tfoot>`:''}</table>`;
const C=(t,o='')=>({t,num:/[ns]/.test(o),sum:/s/.test(o)});
/* 單據紙張：1.A4 2.中二刀(24×14cm，5.5 吋) 3.中三刀(9½×11 吋分 3 張＝24.1×9.3cm，甲方用的)，都是橫式連續報表紙 */
const ps=()=>({1:'A4',2:'slip',3:'zh3'})[cfg('paper')]||'A4';
const money=v=>N(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
/* 照輸入畫面的版面列印：外框、標題、欄位位置與畫面相同 */
function cardHTML(title,fs,val,cols=3){return`<div class="scr"><div class="st">【 ${[...title].join(' ')} 】</div><div class="sg${cols==3?'':' two'}">${fs.map(f=>!f?'<div></div>':f.sep?'<hr>':`<div class="${f.s3?'w3':f.s2?'w2':''}"><span>${f.l}:</span><b>${h(val(f))}</b></div>`).join('')}</div></div>`}
function fieldText(f,r){let v=show(f,r[f.k]);if(v===''||v==null)return'';v=String(v);
 if(f.pair&&r[f.pair])v+=' '+r[f.pair];
 if(f.nm){const x=f.look=='comp'?comp(r[f.k]):D[f.look]?.get(r[f.k]);if(x)v+=' '+x.name}
 return f.n?v+' '+f.n:v}
const shopLine=()=>`<div class="shop">${h(cfg('shop'))}　${h([cfg('tel')&&'電話 '+cfg('tel'),cfg('addr')].filter(Boolean).join('　'))}</div>`;
/* 維修單、估價單：照原系統印出來的單據格式（橫式連續報表紙）
   上方：店名、單據名稱置中；左邊車牌、車主、公司；右邊單號、印表日期。下方：備註、修護人、客戶簽收、合計 */
const qn=v=>{v=N(v);return Number.isInteger(v)?String(v):f1(v)};
const twd=x=>{const[y,m,dd]=rd(x).split('/');return`${y}年 ${m} 月 ${dd} 日`};
function carPrint(t,d){const sp=x=>[...String(x||'')].join(' '),it=c=>D.item.get(c)||{},note=cfg(t=='est'?'estNote':'note'),foot=cfg(t=='est'?'estFoot':'foot');
 const co=d.ins?(comp(d.ins)?.name||d.ins):'',tech=d.tech?`${d.tech}　${D.emp.get(d.tech)?.name||''}`:'';
 const rows=d.lines.map((l,i)=>{const x=it(l.code),rm=[N(l.labor)?'工資 '+qn(l.labor):'',l.disc!=null&&l.disc!==''&&N(l.disc)!=100?l.disc+' 折':''].filter(Boolean).join('　');
  return`<tr><td>${String(i+1).padStart(2,'0')}</td><td>${h(l.code)}</td><td>${h(x.model||'')}</td><td>${h(l.name)}</td><td>${h(x.spec||'')}</td><td class="r">${qn(l.qty)}${h(x.unit||'')}</td><td class="r">${qn(l.price)}</td><td class="r">${qn(lineSub(t,l))}</td><td>${h(rm)}</td></tr>`}).join('');
 const tot=(N(d.tax)?`稅金：${qn(d.tax)}　`:'')+`合計：${qn(d.grand)}`;
 preview(`<div class="og"><div class="oh"><div></div><div class="oc">${h(sp(cfg('shop')))}</div><div></div>
<div>車牌號碼：${h(d.plate)}　　車主名稱：${h(d.name)}</div><div class="oc">${sp(t=='est'?'車輛估價單':'車輛維修單')}</div><div></div>
<div>公司名稱：${h(co)}</div><div class="oc">＊＊＊＊＊＊＊＊＊＊＊＊</div><div></div>
<div></div><div class="ol">TEL：${h(cfg('tel'))}</div><div>單　　號：${h(d.no)}</div>
<div></div><div class="ol">里程數：${d.km?nf(d.km):''}</div><div>印表日期：${twd(today())}</div></div>
<table class="ot"><colgroup>${[5,13,14,20,11,7,8,9,13].map(w=>`<col style="width:${w}%">`).join('')}</colgroup><thead><tr><th>NO</th><th>零 件 代 號</th><th>適 用 車 種</th><th>名　　　稱</th><th>規　　格</th><th class="r">數量</th><th class="r">單價</th><th class="r">合計</th><th>備　　註</th></tr></thead><tbody>${rows}</tbody></table>
${note?`<div class="on">=========　${h(note)}　=========</div>`:''}
<div class="of"><span>${h(foot)}</span><span>修護人：${h(tech)}</span><span>客戶簽收：<i></i></span><span>${tot}</span></div></div>`,ps())}
function docPrint(t,d){if(hasLabor(t))return carPrint(t,d);const lab=hasLabor(t),slip=ps(),T={repair:'車輛維修單',est:'估價單',purch:'進貨單',ret:'進貨退出單',order:'採購訂單',quote:'廠商報價單',adj:'庫存調整單'}[t];const kv=(a,b,w)=>`<div class="${w?'w':''}">${a}：${h(b)}</div>`;
 const x=D.cust.get(d.plate)||{},v=D.vendor.get(d.vendor)||{};
 const head=lab?kv('單號',d.no)+kv('日期',rd(d.date))+kv('維修人',D.emp.get(d.tech)?.name||d.tech)+kv('車牌號碼',d.plate)+kv('車主',d.name)+kv('電話',d.tel)+kv('車種',d.model)+kv('公里數',d.km?nf(d.km):'')+kv('地址',d.addr,1)+kv('檢驗日',rd(d.insp))+(d.ins?kv('公司',comp(d.ins)?.name||d.ins)+kv('賠案號碼',d.claim):'')+(d.note?kv('備註',d.note,1):'')
  :t=='adj'?kv('單號',d.no)+kv('日期',rd(d.date))+kv('調整原因',d.note||'',1):kv('單號',d.no)+kv('日期',rd(d.date))+(t=='quote'?kv('報價有效至',rd(d.until)):kv(t=='order'?'預進日期':'訂單單號',t=='order'?rd(d.due):d.orderNo||''))+kv('廠商',`${d.vendor} ${v.name||''}`)+kv('電話',v.tel)+kv('廠商單號',d.ref||'')+(d.note?kv('備註',d.note,1):'');
 const tb=tblHTML({cols:lab?[C('NO'),C('零件代號'),C('品名'),C('數量','n'),C('單價','n'),C('折數','n'),C('工資','n'),C('小計','n')]:[C('NO'),C('零件代號'),C('品名'),C('數量','n'),C('單價','n'),C('小計','n')],rows:d.lines.map((l,i)=>lab?[i+1,l.code,l.name,l.qty,l.price,l.disc===100?'':l.disc,l.labor,lineSub(t,l)]:[i+1,l.code,l.name,l.qty,l.price,lineSub(t,l)])});
 const paid=t=='repair'?paidOf('AR',d.no):0;
 preview(shopHead(T)+`<div class="kv">${head}</div>${tb}<div class="tot">${cfg('showTax')==1&&d.taxType!=3?`<span>合計 ${nf(d.sum)}</span><span>稅金 ${nf(d.tax)}</span>`:''}<span>總計 ${nf(d.grand)}</span>${t=='repair'?`<span>已付 ${nf(paid)}</span><span>未付 ${nf(d.grand-paid)}</span>`:''}</div>${lab?`<div>新臺幣 ${cn(d.grand)}</div><div class="note">${h(cfg(t=='est'?'estNote':'note'))}</div>`:''}<div class="sign"><div>${lab?'客戶簽名':'廠商簽名'} <span></span></div><div>經手人 <span></span></div></div>`,slip)}
/* ---------- 基本建檔（共用畫面） ---------- */
const cd=(l='代號')=>({k:'code',l,t:'code',key:1,req:1});
const simple=n=>[cd(),{k:'name',l:n,req:1}];
const MS={
 cust:{t:'客戶車輛基本資料維護',cols:3,f:[{k:'plate',l:'牌照號碼',t:'code',key:1,req:1,h:'輸入車牌號碼，按下[Enter]游標會跳到下一個位置。'},null,null,
  {k:'kind',l:'車種類別'},{k:'name',l:'車主名稱'},null,{k:'tel',l:'車主電話'},{k:'lic',l:'領照日期',t:'date'},{k:'taxid',l:'統一編號'},
  {k:'year',l:'出廠年份'},{k:'cc',l:'汽缸容量',t:'num',min:0,n:'C.C'},{k:'color',l:'顏　　色',look:'feature',by:'name'},{k:'engine',l:'引擎號碼',t:'code'},{k:'mcode',l:'車種代號',t:'code',look:'model',h:'輸入車種代號，會自動帶出車種名稱。'},{k:'model',l:'車種名稱',look:'model',by:'name'},{sep:1},
  {k:'driver',l:'駕駛姓名'},{k:'ctel',l:'聯絡電話'},{k:'zip',l:'郵遞區號'},{k:'idno',l:'身份證號',t:'code',h:'身份證號屬於個人資料，沒有需要可以不填。'},{k:'birth',l:'生　　日',t:'date'},null,
  {k:'cust',l:'客戶代號',t:'code',look:'vendor',nm:1,h:'輸入此車輛的公司代號（客戶廠商資料）。'},{k:'ins',l:'保險公司',t:'code',look:'insurer',nm:1},{k:'insDue',l:'保險到期',t:'date'},
  {k:'insKind',l:'保險種類'},{k:'insCard',l:'保卡號碼',t:'code'},null,{k:'last',l:'上次進廠',out:1},{k:'km',l:'里　　程',t:'num',min:0},null,
  {k:'addr',l:'車主地址',look:'addr',by:'name',add:1,s3:1},{k:'inv',l:'發票地址',look:'addr',by:'name',add:1,s3:1},{k:'mail',l:'通訊地址',look:'addr',by:'name',add:1,s3:1},{k:'note',l:'備　　註',s3:1}],
  c:['plate','name','tel','model','cust','insDue','km'],out:r=>({last:rd(lastVisit().get(r.plate)?.date)})},
 vendor:{t:'客戶廠商基本資料維護',cols:3,f:[{...cd('客戶代號'),h:'輸入客戶(廠商)代號，按下[Enter]游標會跳到下一個位置。'},{k:'name',l:'名　　稱',req:1,s2:1},{k:'addr',l:'地　　址',look:'addr',by:'name',add:1,s3:1},
  {k:'tel',l:'電　話　1'},{k:'tel2',l:'電　話　2'},{k:'fax',l:'FAX 號碼'},{k:'man',l:'聯 絡 人'},{k:'boss',l:'負 責 人'},null,
  {k:'area',l:'區域號碼'},{k:'taxid',l:'統一編號'},{k:'grade',l:'供價等級'},{k:'inv',l:'發票地址',look:'addr',by:'name',add:1,s3:1},
  {k:'short',l:'客戶簡稱'},{k:'min',l:'最低額度',t:'num'},{k:'max',l:'最高額度',t:'num'},{k:'route',l:'路線代號'},{k:'tech',l:'維修員No',t:'code',look:'emp',nm:1},{k:'payDay',l:'結 帳 日',t:'num',min:0,max:31},
  {k:'note',l:'備　　註',s3:1},{k:'note2',l:'其他備註',s3:1}],c:['code','name','short','tel','man','taxid']},
 item:{t:'庫存商品建檔',f:[cd('零件代號'),{k:'name',l:'品名',req:1,look:'pname',by:'name'},{k:'model',l:'適用車種',look:'model',by:'name'},{k:'unit',l:'單位'},{k:'cost',l:'進價',t:'num',min:0},{k:'price',l:'售價',t:'num',min:0},{k:'labor',l:'標準工資',t:'num',min:0},{k:'cat',l:'保養類別',t:'code',look:'cat',nm:1},{k:'safe',l:'安全庫存',t:'num',min:0},{k:'open',l:'期初庫存',t:'num'},{k:'vendor',l:'主要廠商',t:'code',look:'vendor',nm:1},{k:'loc',l:'存放位置'},{k:'stk',l:'目前庫存',out:1},{k:'note',l:'備註'}],c:['code','name','model','unit','cost','price','safe','loc'],out:r=>({stk:nf(stock().get(r.code))})},
 insurer:{t:'保險公司資料建檔',f:[cd('公司代號'),{k:'name',l:'公司名稱',req:1},{k:'man',l:'聯絡人'},{k:'tel',l:'電話'},{k:'fax',l:'傳真'},{k:'taxid',l:'統一編號'},{k:'addr',l:'地址',look:'addr',by:'name',add:1,s2:1},{k:'note',l:'備註',s2:1}],c:['code','name','man','tel','fax','taxid']},
 emp:{t:'員工資料建檔',f:[cd('員工代號'),{k:'name',l:'姓名',req:1},{k:'job',l:'職稱'},{k:'tel',l:'電話'},{k:'birth',l:'生日',t:'date'},{k:'hire',l:'到職日',t:'date'},{k:'quit',l:'離職日',t:'date'},{k:'note',l:'備註'}],c:['code','name','job','tel','hire','quit']},
 bad:{t:'不良品庫存建檔',auto:'B',f:[{k:'no',l:'單號',t:'code',key:1,req:1},{k:'date',l:'日期',t:'date',req:1},{k:'item',l:'零件代號',t:'code',look:'item',nm:1,req:1,must:1},{k:'qty',l:'數量',t:'num',min:0,req:1},{k:'vendor',l:'廠商代號',t:'code',look:'vendor',nm:1},{k:'why',l:'不良原因'},{k:'note',l:'處理情形',s2:1}],c:['no','date','item','qty','vendor','why','note'],tip:'存檔後會從庫存扣除數量'},
 cat:{t:'保養類別分析',f:simple('類別名稱'),c:['code','name'],ana:1,tip:'按 [F7] 可列印各類別的維修次數與金額分析'},
 pname:{t:'品名建檔',f:simple('品名'),c:['code','name'],tip:'常用品名或工作項目；在維修單的零件代號或品名欄按 [F1] 可查詢帶入'},
 model:{t:'車種建檔',f:[...simple('車種名稱'),{k:'maker',l:'廠牌'}],c:['code','name','maker']},
 feature:{t:'特徵建檔',f:simple('特徵'),c:['code','name'],tip:'例如車色、改裝、外觀特徵'},
 addr:{t:'地址片語建檔',f:simple('地址片語'),c:['code','name'],tip:'例如「臺北市中山區」，地址欄按 [F1] 可直接帶入'}};
const USED={cust:[['repair','plate'],['est','plate']],vendor:[['purch','vendor'],['ret','vendor'],['order','vendor'],['quote','vendor'],['repair','ins'],['est','ins'],['cust','cust']],insurer:[['repair','ins'],['est','ins']],emp:[['repair','tech'],['est','tech']]};
function used(t,k){if(t=='item')return['repair','est','purch','ret','order','quote','adj'].some(x=>all(x).some(d=>d.lines.some(l=>l.code==k)))||all('bad').some(b=>b.item==k);
 const pre={cust:'P:',insurer:'I:',vendor:'V:'}[t];return(USED[t]||[]).some(([x,f])=>all(x).some(d=>d[f]==k))||!!pre&&all('pay').some(p=>p.party==pre+k)}
/* 暫存未存檔的修改：翻上下頁、查詢、離開都不用先存檔；回到同一筆（或再開這個畫面）會自動帶回。
   存在資料庫的 draft 表，關掉程式也不會不見。[F2] 存檔或 [F4] 放棄修改後才清掉。 */
const dKey=(scr,k)=>scr+'|'+(k??'*新增*');
const grab=g=>Object.fromEntries([...g.querySelectorAll('.grid [data-k]')].map(e=>[e.dataset.k,e.value]));
const putBack=(g,f)=>{for(const[k,v]of Object.entries(f)){const e=g.querySelector(`.grid [data-k="${k}"]`);if(e)e.value=v}};
const DRAFT_TIP='這筆有上次尚未存檔的修改，已自動帶回。[F2] 存檔，[F4] 放棄修改';
function master(t,init){return new Promise(ok=>{const M=MS[t],key=TB[t];let cur=null,saved=null;
 const L=open(`<div class="frm"><div class="ftitle">【 ${[...M.t].join(' ')} 】</div><div class="grid ${M.cols==3?'':'two'}">${M.f.map(fHTML).join('')}</div><div class="fkeys">${[['F1','查詢'],['F2','存檔'],['F5','刪除'],['End','新增'],['F7','列印'],['F10','重點輸入'],['F4','放棄修改'],['Escape','退出']].map(([k,t])=>k?`<button type="button" tabindex="-1" data-key="${k}">[${k.replace('Escape','Esc')}]<b>${t}</b></button>`:'<span></span>').join('')}</div></div><div style="flex:1"></div><div class="hint"></div>`);
 const g=L.el,tip=()=>{const f=M.f.find(x=>x?.k&&x.k==focusK());hint(L,f?.h||M.tip||'按 [Enter] 可至下一欄；▼ 或 [F1] 查詢；日期輸入如 1151216')};let dirty=false;g.addEventListener('focusin',()=>tip());
 const scr='m:'+t,dk=()=>dKey(scr,cur?.[key]),snapOf=()=>JSON.stringify(grab(g));let snap='';
 const load=(r,isNew,noDraft)=>{cur=isNew?null:r;setF(g,M.f,r);if(M.out)for(const[k,v]of Object.entries(cur?M.out(r):Object.fromEntries(M.f.filter(x=>x?.out).map(x=>[x.k,'']))))$(`[data-o="${k}"]`,g).textContent=v;dirty=false;tip();snap=snapOf();
  const dr=!noDraft&&D.draft.get(dk());if(dr){putBack(g,dr.f);names(g,M.f);dirty=true;hint(L,DRAFT_TIP,1)}};
 const fresh=(p={})=>{load({...(M.auto?{no:nextNo(t,M.auto,today()),date:today()}:{}),...p},true,Object.keys(p).length>0);const e=$(`[data-k="${M.auto?'date':key}"]`,g);e.focus();e.select()};
 const keep=async()=>{if(dirty){if(snapOf()==snap){if(D.draft.has(dk()))await commit([['del','draft',dk()]])}else{await commit([['put','draft',{k:dk(),f:grab(g),at:Date.now()}]]);hint(L,'剛才的修改尚未存檔，已暫存；回到那一筆會自動帶回')}dirty=false}return true};
 g.addEventListener('input',()=>dirty=true);
 g.addEventListener('change',async e=>{const k=e.target.dataset.k;dirty=true;if(k==key){const v=code(e.target.value),r=t=='cust'?findPlate(v):D[t].get(v);if(r&&r!==cur){load(r)}else if(!r&&cur){cur=null;hint(L,`新代號 ${v}：按 [F2] 會另存成一筆新資料`)}}if(k=='mcode'){const m=D.model.get(code(e.target.value));if(m)$('[data-k="model"]',g).value=m.name}names(g,M.f)});
 g.addEventListener('click',e=>{const b=e.target.closest('[data-look]');if(b)look(g,M.f,b.dataset.look)});
 const mv=async n=>{if(!await keep())return;const a=all(t);if(!a.length)return hint(L,'目前沒有資料',1);const k=cur?cur[key]:null;let i=k?a.findIndex(r=>r[key]==k)+n:n>0?0:a.length-1;if(i<0||i>=a.length)return hint(L,n<0?'已是第一筆':'已是最後一筆',1);load(a[i])};
 L.keys={F1:async()=>{if(focusK()!=key&&await look(g,M.f,focusK()))return;if(!await keep())return;const r=await pick(`查詢：${M.t}`,M.c.map(k=>{const f=M.f.find(x=>x?.k==k);return[f.l,r=>show(f,r[k]),f.t=='num']}),all(t));if(r)load(r)},
  F2:async()=>{const r={...cur,...getF(g,M.f)};for(const f of M.f)if(f?.must&&!D[f.look].has(r[f.k])){bad($(`[data-k="${f.k}"]`,g));throw Error(`${f.l}「${r[f.k]}」尚未建檔`)}
   const old=dk();await commit([['put',t,r],...[old,dKey(scr,r[key])].filter((x,i,a)=>D.draft.has(x)&&a.indexOf(x)==i).map(x=>['del','draft',x])]);saved=r;load(D[t].get(r[key]),false,1);hint(L,`已存檔：${r[key]} ${r.name||''}`)},
  F4:async()=>{if(!dirty&&!D.draft.has(dk()))return hint(L,'沒有尚未存檔的修改');if(!await ask('要放棄尚未存檔的修改嗎？'))return;if(D.draft.has(dk()))await commit([['del','draft',dk()]]);cur?load(cur,false,1):fresh();hint(L,'已放棄修改')},
  F5:async()=>{if(!cur)return hint(L,'請先查詢要刪除的資料',1);if(used(t,cur[key]))throw Error(`「${cur[key]}」已有單據或帳款使用，不可刪除`);if(await ask(`確定刪除「${cur[key]} ${cur.name||''}」？刪除後無法復原。`)){await commit([['del',t,cur[key]],...(D.draft.has(dk())?[['del','draft',dk()]]:[])]);fresh();hint(L,'已刪除')}},
  F7:()=>M.ana?runReport(CATREP):M.cols==3&&cur?preview(shopLine()+cardHTML(M.t,M.f,f=>f.out?M.out(cur)[f.k]??'':fieldText(f,cur)),ps()):preview(shopHead(M.t.replace('建檔','')+'一覽表')+tblHTML({cols:M.c.map(k=>{const f=M.f.find(x=>x?.k==k);return C(f.l,f.t=='num'?'n':'')}),rows:all(t).map(r=>M.c.map(k=>show(M.f.find(x=>x?.k==k),r[k])))}),'land'),
  F10:()=>hint(L,'重點輸入功能尚未設定'),End:async()=>{if(await keep())fresh()},PageUp:()=>mv(-1),PageDown:()=>mv(1),Escape:async()=>{await keep();L.close();ok(saved)}};
 init?.[key]&&D[t].has(init[key])?load(D[t].get(init[key])):fresh(init)})}
/* ---------- 單據（維修、估價、進貨、退出、訂貨） ---------- */
const taxF={k:'taxType',l:'稅　　別',t:'num',w:2,n:'(1.稅內含2.稅外加)'};
const carF=t=>[{k:'no',l:'單　　號',t:'code',key:1},{k:'tech',l:'維 修 人',t:'code',look:'emp',nm:1,w:6},t=='repair'?{k:'estNo',l:'估價單號',t:'code',look:'est'}:{k:'days',l:'預計工期',t:'num',n:'天',w:4},
 {k:'plate',l:'車牌號碼',t:'code',look:'cust',pair:'name',pl:'車主姓名',req:1},{k:'insp',l:'檢 驗 日',t:'date'},taxF,{k:'model',l:'車種名稱',look:'model',by:'name'},{k:'date',l:'日　　期',t:'date',req:1},{k:'km',l:'公 里 數',t:'num',min:0},
 {k:'tel',l:'電話號碼'},{k:'addr',l:'地　　址',s2:1},{k:'ins',l:'公司代號',t:'code',look:'comp',nm:1,w:6},{k:'note',l:'備　　註'},{k:'claim',l:'賠案號碼',t:'code'},{k:'sum',l:'合　　計',out:1},{k:'tax',l:'稅　　金',out:1},{k:'grand',l:'總　　計',out:1},
 null,...(t=='repair'?[{k:'paid',l:'已 付 款',out:1},{k:'unpaid',l:'未 付 款',out:1}]:[])];
const venF=t=>[{k:'no',l:'單　　號',t:'code',key:1},{k:'date',l:'日　　期',t:'date',req:1},taxF,{k:'vendor',l:'廠商代號',t:'code',look:'vendor',nm:1,req:1,must:1,w:7},t=='order'?{k:'due',l:'預進日期',t:'date'}:t=='quote'?{k:'until',l:'報價有效至',t:'date'}:{k:'ref',l:'廠商單號'},t=='purch'?{k:'orderNo',l:'訂單單號',t:'code',look:'order'}:t=='order'?{k:'closed',l:'結　　案',t:'code',w:2,n:'Y＝不再等候進貨'}:null,{k:'note',l:'備　　註',s2:1},null,{k:'sum',l:'合　　計',out:1},{k:'tax',l:'稅　　金',out:1},{k:'grand',l:'總　　計',out:1},...(t=='purch'?[null,{k:'paid',l:'已 付 款',out:1},{k:'unpaid',l:'未 付 款',out:1}]:[])];
const DC={repair:{t:'車輛維修資料建檔',p:'',d:'維修單'},est:{t:'車輛估價資料建檔',p:'E',d:'估價單'},purch:{t:'進貨資料建檔',p:'P',d:'進貨單'},ret:{t:'進貨退出資料建檔',p:'T',d:'退出單'},order:{t:'採購訂單資料建檔',p:'O',d:'採購訂單'},quote:{t:'廠商報價資料建檔',p:'Q',d:'報價單'},adj:{t:'調整庫存資料建檔',p:'A',d:'調整單'}};
/* 調整庫存：調整量正數＝增加、負數＝減少 */
const adjF=()=>[{k:'no',l:'單　　號',t:'code',key:1},{k:'date',l:'日　　期',t:'date',req:1},{k:'note',l:'調整原因',s2:1},null,{k:'sum',l:'調整金額',out:1}];
for(const t of ['est','repair'])LC[t]=[['單號',r=>r.no],['日期',r=>rd(r.date)],['車牌',r=>r.plate],['車主',r=>r.name],['車種',r=>r.model],['總計',r=>r.grand,1],['項目',r=>r.lines.map(l=>l.name).join('、').slice(0,40)]];
for(const t of ['purch','ret','order','quote'])LC[t]=[['單號',r=>r.no],['日期',r=>rd(r.date)],['廠商',r=>D.vendor.get(r.vendor)?.name||r.vendor],['總計',r=>r.grand,1],['項目',r=>r.lines.map(l=>l.name).join('、').slice(0,40)]];
LC.adj=[['單號',r=>r.no],['日期',r=>rd(r.date)],['原因',r=>r.note||''],['項目',r=>r.lines.map(l=>`${l.name} ${N(l.qty)>0?'+':''}${l.qty}`).join('、').slice(0,40)]];
Object.assign(LT,{repair:'維修單',est:'估價單',purch:'進貨單',ret:'退出單',order:'採購訂單',quote:'報價單',adj:'調整單'});
const recv=()=>memo('recv',()=>{const m=new Map();for(const p of D.purch.values())if(p.orderNo)for(const l of p.lines){const k=p.orderNo+'|'+(l.code||l.name);m.set(k,(m.get(k)||0)+N(l.qty))}return m});
function remain(o){const g=new Map();for(const l of o.lines){const k=l.code||l.name;g.has(k)?g.get(k).qty+=N(l.qty):g.set(k,{...l,qty:N(l.qty)})}return[...g].map(([k,l])=>({...l,ord:l.qty,got:recv().get(o.no+'|'+k)||0})).map(l=>({...l,qty:l.ord-l.got})).filter(l=>l.qty>0)}
function docScreen(t,init,kind){return new Promise(ok=>{const K=DC[t],lab=hasLabor(t),aj=t=='adj';let cur=null,lines=[],dirty=false;
 if(t=='repair'&&!kind){const r=typeof init=='string'?D.repair.get(init):init;kind=r?kindOf(r):'P'}
 const kf=d=>t!='repair'||kindOf(d)==kind;
 /* 三個入口畫面相同（照原系統）。公司行號：公司代號查客戶廠商、新單必填；保險公司：查保險公司、新單必填。上下頁只翻同一類的單 */
 const F=aj?adjF():lab?carF(t).map(f=>t=='repair'&&f?.k=='ins'&&kind!='P'?{...f,look:kind=='I'?'insurer':'vendor'}:f):venF(t);
 const cols=lab?[['code','零件代號',9],['name','品　　名',18],['qty','數量',4],['price','單價',6],['disc','折數',4],['labor','工資',6]]:[['code','零件代號',10],['name','品　　名',24],['qty',aj?'調整量(+/-)':'數量',5],['price',aj?'單位成本':t=='quote'?'報價':'單價',7]];
 const L=open(`<div class="h">【 ${t=='repair'?KIND[kind].t:K.t} 】</div><div class="grid">${F.map(fHTML).join('')}</div><div class="lines"><table><thead><tr><th>NO</th>${cols.map(c=>`<th style="width:${c[2]}em;min-width:${Math.min(c[2],12)}em">${c[1]}</th>`).join('')}<th>小　計</th><th></th></tr></thead><tbody></tbody></table></div><div class="info">${lab?'<span>前購日: <b data-i1></b></span><span>價: <b data-i2></b></span><span>量: <b data-i3></b></span>':'<span>上次進價: <b data-i2></b></span>'}<span>車種: <b data-i4></b></span><span>庫存量: <b data-i5></b></span></div>
 <div class="keys">${t=='repair'?`${btn('F1','查詢')}${btn('F2','存檔')}${btn('F5','刪出貨單')}${btn('F7','列印')}${btn('Escape','退出')}${btn('End','新增')}${btn('F10','現金結帳')}<i class="br"></i>${btn('F6','新增客戶車輛資料')}<button type="button" tabindex="-1" data-key="Ctrl+PageUp">[Ctrl]+[Page-Up]車牌號碼固定,找上一張維修單</button></div><div class="keys" hidden>`:''}${btn('F1','查詢')}${btn('F2','存檔')}${btn('F4','放棄修改')}${btn('F5','刪除單據')}${lab?btn('F6','客戶車輛資料'):btn('F6','新增商品')}${btn('F7','列印')}${btn('F8','刪除此列')}${t=='est'?btn('F9','轉維修單'):''}${t=='repair'?btn('F10','現金結帳'):t=='purch'?btn('F10','現金付款'):''}${btn('End','新增')}${btn('PageUp','上一單')}${btn('PageDown','下一單')}${t=='repair'?`<button type="button" tabindex="-1" data-key="Ctrl+PageUp">[Alt+PgUp]同車牌上一張</button>`:''}${btn('Escape','退出')}</div><div class="hint"></div>`);
 const g=L.el,tb=$('tbody',g),q=k=>$(`[data-k="${k}"]`,g),out=(k,v)=>{const e=$(`[data-o="${k}"]`,g);if(e)e.textContent=N(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})};
 const tip=()=>hint(L,'電腦自動編號日期+流水號，按[Enter]可至下一位置；按PgUp或PgDn查上或下一單號');
 const blank=()=>({code:'',name:'',qty:'',price:'',disc:'',labor:''}),empty=l=>!l.code&&!l.name;
 const fv=(c,v)=>c=='qty'||c=='price'?f1(v):c=='labor'&&!N(v)?'':v??'';
 const rowH=(l,i)=>`<tr><td>${String(i+1).padStart(2,'0')}</td>${cols.map(c=>`<td><input data-i="${i}" data-c="${c[0]}" aria-label="第${i+1}列${c[1]}" class="${['code','name'].includes(c[0])?(c[0]=='code'?'up':''):'num'}" autocomplete="off" value="${h(fv(c[0],l[c[0]]))}"></td>`).join('')}<td class="sub">${empty(l)?'':f1(lineSub(t,l))}</td><td><button type="button" tabindex="-1" data-del="${i}" aria-label="刪除第${i+1}列">✕</button></td></tr>`;
 const draw=()=>{while(lines.length<8||!empty(lines.at(-1)))lines.push(blank());tb.innerHTML=lines.map(rowH).join('');calc()};
 const calc=()=>{const x=totals(t,lines.filter(l=>!empty(l)),N(q('taxType')?.value)||1,cur?.rate),pd=cur?paidOf(t=='repair'?'AR':'AP',cur.no):0;out('sum',x.sum);out('tax',x.tax);out('grand',x.grand);out('paid',pd);out('unpaid',x.grand-pd)};
 const rowUp=i=>{const r=tb.rows[i],l=lines[i];for(const c of cols){const e=$(`[data-c="${c[0]}"]`,r);const v=String(fv(c[0],l[c[0]]));if(e.value!=v){e.value=v;e._dirty=false}}$('.sub',r).textContent=empty(l)?'':f1(lineSub(t,l));if(i==lines.length-1&&!empty(l)){lines.push(blank());tb.insertAdjacentHTML('beforeend',rowH(lines.at(-1),i+1))}calc();dirty=true};
 const info=i=>{const l=lines[i]||{},it=D.item.get(l.code),S=(k,v)=>{const e=$(`[data-${k}]`,g);if(e)e.textContent=v??''};S('i4',it?.model);S('i5',it?nf(stock().get(l.code)):'');
  if(lab){const pl=findPlate(q('plate').value)?.plate;let m=null;if(pl&&(l.code||l.name))for(const d of D.repair.values())if(d.plate==pl&&d.no!=cur?.no){const x=d.lines.find(z=>l.code?z.code==l.code:z.name==l.name);if(x&&(!m||d.date>m.d))m={d:d.date,x}}S('i1',rd(m?.d));S('i2',m?nf(m.x.price):'');S('i3',m?nf(m.x.qty):'')}else S('i2',it?nf(it.cost):'')};
 const useItem=(i,it)=>{lines[i]={...lines[i],code:it.code,name:it.name,qty:lines[i].qty||1,price:(lab?it.price:it.cost)??'',...(lab?{disc:100,labor:it.labor||''}:{}),cost:undefined};rowUp(i);info(i)};
 let lastD=null;/* 補登舊單：新增時沿用上一張的日期 */
 const scr=t+(kind?':'+kind:''),dk=()=>dKey(scr,cur?.no),snapOf=()=>JSON.stringify([grab(g),lines.filter(l=>!empty(l))]);let snap='';
 const load=(r,isNew,noDraft)=>{cur=isNew?null:r;lines=structuredClone(r.lines||[]);setF(g,F,r);draw();dirty=false;info(-1);tip();snap=snapOf();
  const dr=!noDraft&&D.draft.get(dk());if(dr){const no=q('no').value;putBack(g,dr.f);if(isNew)q('no').value=no;lines=structuredClone(dr.lines);draw();names(g,F);dirty=true;hint(L,DRAFT_TIP,1)}};
 const fresh=(p={})=>{const d=lastD||today();load({no:nextNo(t,K.p,d),date:d,taxType:cfg(lab?'tax':'ptax'),...p},true,Object.keys(p).length>0);dirty=!!p.lines;const e=aj?$('[data-i="0"][data-c="code"]',g):q(lab?'plate':'vendor');e.focus();e.select()};
 const keep=async()=>{if(dirty){if(snapOf()==snap){if(D.draft.has(dk()))await commit([['del','draft',dk()]])}else{await commit([['put','draft',{k:dk(),f:grab(g),lines:lines.filter(l=>!empty(l)),at:Date.now()}]]);hint(L,'剛才那張的修改尚未存檔，已暫存；回到那一張會自動帶回')}dirty=false}return true};
 const useCar=c=>{for(const k of ['plate','name','model','addr'])q(k).value=c[k]??'';q('tel').value=c.tel||c.ctel||'';q('insp').value=rd(c.insp);const ie=q('ins'),iv=kind=='I'?c.ins:c.cust;if(ie&&iv&&!ie.value&&(kind=='I'?D.insurer.has(iv):kind=='V'?D.vendor.has(iv):1))ie.value=iv;names(g,F);dirty=true;hint(L,`${c.plate} ${c.name||''}　上次公里數 ${c.km?nf(c.km):'無'}${c.note?'　備註：'+c.note:''}`)};
 async function save(){const r={...getF(g,F)};if(aj)r.taxType=1;else if(![1,2,3].includes(r.taxType)){bad(q('taxType'));throw Error('稅別請輸入 1、2 或 3')}
  if(t=='repair'&&!cur){if(kind=='V'&&!D.vendor.has(r.ins)){bad(q('ins'));throw Error(`公司行號車輛維修：公司代號「${r.ins||''}」要是客戶廠商資料裡的公司，請按 [F1] 查詢`)}if(kind=='I'&&!D.insurer.has(r.ins)){bad(q('ins'));throw Error(`保險公司車輛維修：公司代號「${r.ins||''}」要是保險公司資料裡的公司，請按 [F1] 查詢`)}}
  const ls=lines.filter(l=>!empty(l)).map(l=>{const x={...l,qty:N(l.qty),price:N(l.price)};if(lab){x.disc=l.disc===''||l.disc==null?100:N(l.disc);x.labor=N(l.labor)}else{delete x.disc;delete x.labor}return x});if(!ls.length)throw Error('請至少輸入一列品名');
  const i0=lines.findIndex(l=>!empty(l)&&!l.name);if(i0>=0)throw Error(`第 ${i0+1} 列沒有品名`);
  const ops=[],nw=[...new Set(ls.filter(l=>l.code&&!D.item.has(l.code)).map(l=>l.code))];
  if(nw.length){if(!await ask(`零件代號 ${nw.join('、')} 尚未建檔，要自動建立商品資料嗎？`))throw Error('尚未存檔。請改選已建檔的零件，或清空代號只留品名。');for(const c of nw){const l=ls.find(x=>x.code==c);ops.push(['put','item',{code:c,name:l.name,cost:lab?0:l.price,price:lab?l.price:0,safe:0,open:0}])}}
  if(r.ins&&!comp(r.ins)){bad(q('ins'));throw Error(`公司代號「${r.ins}」尚未在客戶廠商或保險公司資料建檔`)}if(r.tech&&!D.emp.has(r.tech)){bad(q('tech'));throw Error(`維修人「${r.tech}」尚未在員工資料建檔`)}if(!lab&&!aj&&!D.vendor.has(r.vendor)){bad(q('vendor'));throw Error(`廠商「${r.vendor}」尚未建檔`)}
  const no=cur?cur.no:(!r.no||D[t].has(r.no)||r.no==nextNo(t,K.p,today())||!/^[A-Z]?\d{6,7}-\d+$/.test(r.no))?nextNo(t,K.p,r.date):r.no;
  if(lab){for(const l of ls)l.cost=l.cost??N(D.item.get(l.code)?.cost);const c=findPlate(r.plate);if(c)r.plate=c.plate;
   const b=c?{...c}:{plate:r.plate,name:r.name,tel:r.tel,addr:r.addr,model:r.model};if(t=='repair'&&(!c||![...D.repair.values()].some(d=>d.plate==r.plate&&d.no!=no&&d.date>r.date))){if(r.km)b.km=r.km;if(r.insp)b.insp=r.insp}ops.push(['put','cust',b])}
  if(t=='purch')for(const l of ls){const it=D.item.get(l.code);if(it&&l.price>0&&![...D.purch.values()].some(d=>d.no!=no&&d.date>r.date&&d.lines.some(x=>x.code==l.code)))ops.push(['put','item',{...it,cost:l.price}])}
  const rate=cur?.rate??cfg('rate'),d={...cur,...r,no,rate,lines:ls,...totals(t,ls,r.taxType,rate)};ops.push(['put',t,d]);for(const x of new Set([dk(),dKey(scr,no)]))if(D.draft.has(x))ops.push(['del','draft',x]);await commit(ops);if(!cur)lastD=r.date;load(D[t].get(no),false,1);hint(L,`${K.d} ${no} 已存檔，總計 ${nf(d.grand)} 元`);return D[t].get(no)}
 const ensure=async()=>cur&&!dirty?cur:save();
 const go=async f=>{if(!await keep())return;const a=all(t).slice().sort(by(d=>d.date+d.no)).filter(f.all?()=>true:kf).filter(f.filter||(()=>true));const i=cur?a.findIndex(d=>d.no==cur.no):-1,nk=(pDate(q('date')?.value)||today())+q('no').value;/* 新單：照它的日期與單號找前後一張 */
  const r=cur?a[i+f.n]:f.n<0?a.filter(d=>d.date+d.no<nk).at(-1):a.find(d=>d.date+d.no>nk);r?load(r):hint(L,f.n<0?'前面沒有單據了':'已是最後一張',1)};
 g.addEventListener('input',e=>{dirty=true});g.addEventListener('focusin',e=>{if(e.target.dataset.i)info(+e.target.dataset.i)});
 g.addEventListener('change',e=>{const el=e.target,k=el.dataset.k,c=el.dataset.c;dirty=true;
  if(c){const i=+el.dataset.i,l=lines[i];if(c=='code'){const v=code(el.value);l.code=v;const it=D.item.get(v);if(it)useItem(i,it);else{rowUp(i);if(pressing!='F1'&&v&&all('item').some(x=>(x.code+x.name.toUpperCase()).includes(v)))pick('查詢：庫存商品',lookCols('item'),all('item'),v).then(r=>{if(r){useItem(i,r);const z=$(`[data-i="${i}"][data-c="qty"]`,g);z.focus();z.select()}});else if(v)hint(L,`代號 ${v} 尚未建檔，存檔時可自動建立`)}}
   else if(c=='name'){l.name=el.value.trim();if(l.name&&l.qty==='')l.qty=1;if(lab&&l.name&&l.disc==='')l.disc=100;rowUp(i)}
   else{const v=half(el.value).replace(/,/g,'').trim();if(v!==''&&!isFinite(v)){bad(el);return hint(L,'請輸入數字',1)}el.classList.remove('bad');l[c]=v===''?'':+v;rowUp(i)}return}
  names(g,F);if(k=='no'){const r=D[t].get(code(el.value));if(r){if(r!==cur)load(r)}else{el.value=cur?cur.no:nextNo(t,K.p,today());hint(L,'查無此單號',1)}}
  else if(k=='plate'){const r=findPlate(el.value);r?useCar(r):el.value&&hint(L,'新車牌：請直接輸入車主資料，存檔時自動建檔；或按 [F6] 輸入完整資料')}
  else if(k=='vendor'&&el.value&&!D.vendor.has(code(el.value)))hint(L,'查無此廠商，請按 [F1] 查詢',1);
  else if(k=='taxType')calc();
  else if(k=='date'&&!cur){const d=pDate(el.value);if(d)q('no').value=nextNo(t,K.p,d)}
  else if(k=='estNo'&&el.value){const r=D.est.get(code(el.value));if(r){const no=q('no').value,dt=q('date').value;setF(g,F,{...r,estNo:r.no});q('no').value=no;q('date').value=dt;lines=structuredClone(r.lines);draw();dirty=true;hint(L,`已帶入估價單 ${r.no}`)}else hint(L,'查無此估價單',1)}
  else if(k=='orderNo'&&el.value){const r=D.order.get(code(el.value));if(r){q('vendor').value=r.vendor;q('taxType').value=r.taxType;names(g,F);lines=remain(r).map(l=>({code:l.code,name:l.name,qty:l.qty,price:l.price}));draw();dirty=true;hint(L,`已帶入訂單 ${r.no} 尚未進貨的項目`)}else hint(L,'查無此訂單',1)}});
 g.addEventListener('click',e=>{const b=e.target.closest('[data-look]'),x=e.target.closest('[data-del]');if(b)look(g,F,b.dataset.look);if(x)del(+x.dataset.del)});
 const del=i=>{if(i<0||!lines[i])return;lines.splice(i,1);draw();dirty=true;const z=$(`[data-i="${Math.min(i,lines.length-1)}"][data-c="code"]`,g);z.focus()};
 /* 零件代號與品名欄共用：庫存商品和「品名建檔」的品名一起查 */
 const pickLine=async i=>{const rows=[...all('item').map(r=>({k:'庫存商品',r})),...all('pname').map(r=>({k:'品名',r}))],l=lines[i],w=l.code&&D.item.has(l.code)?'':code(l.code||l.name),has=w&&rows.some(x=>(x.r.code+' '+x.r.name).toUpperCase().includes(w));
  const x=await pick('查詢：庫存商品與品名',[['類別',x=>x.k],['代號',x=>x.r.code],['品名',x=>x.r.name],['適用車種',x=>x.r.model||''],['售價',x=>x.k=='品名'?'':x.r.price,1],['庫存',x=>x.k=='品名'?'':stock().get(x.r.code),1]],rows,has?w:'');if(!x)return;
  if(x.k=='品名'){Object.assign(l,{code:'',name:x.r.name,qty:l.qty||1});delete l.cost;if(lab&&l.disc==='')l.disc=100;rowUp(i)}else useItem(i,x.r);
  const z=$(`[data-i="${i}"][data-c="${x.k=='品名'&&lab?'labor':'qty'}"]`,g);z.focus();z.select()};
 L.keys={F1:async()=>{const a=document.activeElement,c=a?.dataset?.c;if(c){const i=+a.dataset.i;await pickLine(i);return}
   if(focusK()!='no'&&await look(g,F,focusK()))return;if(!await keep())return;const r=await pick(`查詢：${t=='repair'?KIND[kind].n+'車輛':''}${K.d}`,LC[t],all(t).filter(kf).sort(by(d=>d.date+d.no)).reverse());if(r)load(r)},
  F2:save,F5:async()=>{if(!cur)return hint(L,'這張單據尚未存檔',1);if(all('pay').some(p=>p.ref==cur.no))throw Error('這張單據已有收付款紀錄。請先到「帳款處理」的現金收付款刪除該筆紀錄。');if(t=='order'&&all('purch').some(p=>p.orderNo==cur.no))throw Error('這張訂單已有進貨，不可刪除。若不再進貨，請在「結案」輸入 Y。');if(await ask(`確定刪除${K.d} ${cur.no}？刪除後無法復原。`)){await commit([['del',t,cur.no],...(D.draft.has(dk())?[['del','draft',dk()]]:[])]);fresh();hint(L,'單據已刪除')}},
  F4:async()=>{if(!dirty&&!D.draft.has(dk()))return hint(L,'沒有尚未存檔的修改');if(!await ask('要放棄這張尚未存檔的修改嗎？'))return;if(D.draft.has(dk()))await commit([['del','draft',dk()]]);cur?load(cur,false,1):fresh();hint(L,'已放棄修改')},
  F6:async()=>{if(lab){const p=code(q('plate').value),r=await master('cust',findPlate(p)||{plate:p,name:q('name').value,tel:q('tel').value});if(r)useCar(r)}else await master('item')},
  F7:async()=>docPrint(t,await ensure()),F8:()=>del(+(document.activeElement?.dataset?.i??-1)),
  End:async()=>{if(await keep())fresh()},PageUp:()=>go({n:-1}),PageDown:()=>go({n:1}),Escape:async()=>{await keep();L.close();ok()}};
 if(t=='repair'||t=='purch')L.keys.F10=async()=>{const d=await ensure();await payDoc(t=='repair'?'AR':'AP',d.no);load(D[t].get(d.no))};
 if(t=='repair')L.keys['Ctrl+PageUp']=()=>{const p=findPlate(q('plate').value)?.plate;return p?go({n:-1,all:1,filter:d=>d.plate==p}):hint(L,'請先輸入車牌號碼',1)};
 if(t=='est')L.keys.F9=async()=>{const d=await ensure();L.close();ok();const x=structuredClone(d);for(const k of ['no','date','days','sum','tax','grand','rate'])delete x[k];await docScreen('repair',{...x,estNo:d.no},kindOf(x))};
 L.focus=()=>(aj?$('[data-i="0"][data-c="code"]',g):q(lab?'plate':'vendor')).focus();
 typeof init=='string'?load(D[t].get(init)):fresh(init)})}
/* ---------- 收付款 ---------- */
const PF=[{k:'disc',l:'－折讓金額',t:'num',min:0},{k:'deduct',l:'－扣分金額',t:'num',min:0},{k:'chq',l:'－實X支票',t:'num',min:0},{k:'chqNo',l:'　支票號碼',t:'code'},{k:'chqDue',l:'　到期日',t:'date'},{k:'cash',l:'－實X現金',t:'num',min:0}];
const pf=dir=>PF.map(f=>({...f,l:f.l.replace('X',dir=='AR'?'收':'付')}));
const payNo=(dir,d)=>nextNo('pay',dir=='AR'?'R':'Y',d);
function payPrint(p){const ar=p.dir=='AR';preview(shopHead(ar?'收款單':'付款單')+`<div class="kv"><div>單號：${h(p.no)}</div><div>日期：${rd(p.date)}</div><div>${p.ref?'單據：'+h(p.ref):'入帳月份：'+rm(p.month)}</div><div class="w">對象：${h(p.party.slice(2)+' '+partyName(p.party))}</div></div>`+tblHTML({cols:[C('項目'),C('金額','n'),C('說明')],rows:[['折讓金額',p.disc,''],['扣分金額',p.deduct,''],[ar?'實收支票':'實付支票',p.chq,[p.chqNo,p.chqDue&&'到期 '+rd(p.chqDue)].filter(Boolean).join('　')],[ar?'實收現金':'實付現金',p.cash,'']]})+`<div class="tot"><span>沖帳合計 ${nf(payAmt(p))}</span><span>結餘 ${nf(p.bal)}</span></div><div class="sign"><div>${ar?'付款人':'收款人'} <span></span></div><div>經手人 <span></span></div></div>`,ps())}
async function payList(dir,way,f=()=>true){const r=await pick(`${dir=='AR'?'收款':'付款'}紀錄（選取後可列印或刪除）`,[['單號',p=>p.no],['日期',p=>rd(p.date)],['對象',p=>p.party.slice(2)+' '+partyName(p.party)],['單據/月份',p=>p.ref||rm(p.month)],['折讓扣分',p=>N(p.disc)+N(p.deduct),1],['支票',p=>p.chq,1],['現金',p=>p.cash,1]],all('pay').filter(p=>p.dir==dir&&(way=='doc')==!!p.ref&&f(p)).reverse());
 if(!r)return;const a=await dlg(`${r.no}　${partyName(r.party)}　沖帳 ${nf(payAmt(r))} 元`,[['列印','p'],['刪除','d'],['取消',0]],0);if(a=='p')payPrint(r);if(a=='d'&&await ask(`確定刪除 ${r.no}？刪除後這筆款項會變回未付。`))await commit([['del','pay',r.no]])}
function payDoc(dir,no){return new Promise(ok=>{const ar=dir=='AR',tb=ar?'repair':'purch',F=[{k:'ref',l:ar?'維修單號':'進貨單號',t:'code',key:1,look:tb},{k:'date',l:ar?'收款日期':'付款日期',t:'date',req:1},...pf(dir)];
 const L=open(`<div class="h">【 現金${ar?'收':'付'}款處理 】</div><div class="pan"><div><h3>====單　據====</h3>${F.slice(0,2).map(fHTML).join('')}<div class="f"><span>對　象:</span><em data-x="p" style="max-width:none"></em></div></div><div><h3>====金　額====</h3>${['總計','已付','未付'].map((x,i)=>`<div class="f"><span>${x}金額:</span><output data-o="o${i}"></output></div>`).join('')}</div><div><h3>====結　帳====</h3>${F.slice(2).map(fHTML).join('')}<div class="f"><span>結　　餘:</span><output data-o="bal"></output></div></div></div><div style="flex:1"></div><div class="keys">${btn('F1','查未付單據')}${btn('F2','存檔')}${btn('F3',ar?'收款紀錄':'付款紀錄')}${btn('Escape','退出')}</div><div class="hint"></div>`);
 const g=L.el;let d=null;const o=(k,v)=>$(`[data-o="${k}"]`,g).textContent=v===''?'':nf(v);
 const unp=()=>d?d.grand-paidOf(dir,d.no):0;
 const bal=()=>{let s=0;for(const k of ['disc','deduct','chq','cash'])s+=N(half($(`[data-k="${k}"]`,g).value).replace(/,/g,''));o('bal',unp()-s)};
 const load=r=>{d=r||null;setF(g,F,{ref:d?.no||'',date:today(),cash:d&&unp()>0?unp():''});$('[data-x=p]',g).textContent=d?(ar?`${d.plate} ${d.name||''}${d.ins?'（'+partyName(arKey(d))+'）':''}`:`${d.vendor} ${partyName('V:'+d.vendor)}`):'';o('o0',d?d.grand:'');o('o1',d?d.grand-unp():'');o('o2',d?unp():'');bal();hint(L,d?'確認金額後按 [F2] 存檔':'輸入單號，或按 [F1] 選取未付款的單據');const e=$(`[data-k="${d?'cash':'ref'}"]`,g);e.focus();e.select()};
 const find=async()=>{const r=await pick('未付款單據',[...LC[tb].slice(0,-1),['未付',r=>r.grand-paidOf(dir,r.no),1]],all(tb).filter(r=>r.grand>paidOf(dir,r.no)).sort(by(r=>r.date+r.no)));if(r)load(r)};
 g.addEventListener('input',bal);g.addEventListener('click',e=>{if(e.target.closest('[data-look]'))find()});g.addEventListener('change',e=>{if(e.target.dataset.k=='ref'){const r=D[tb].get(code(e.target.value));load(r);if(!r)hint(L,'查無此單號',1)}});
 L.keys={F1:find,F2:async()=>{if(!d)throw Error('請先選取單據');const r=getF(g,F),a=payAmt(r);if(a<=0)throw Error('請輸入金額');if(a>unp())throw Error(`沖帳金額 ${nf(a)} 超過未付金額 ${nf(unp())}`);const p={...r,no:payNo(dir,r.date),dir,ref:d.no,party:ar?arKey(d):'V:'+d.vendor,bal:unp()-a};await commit([['put','pay',p]]);const pr=await ask(`已存檔 ${p.no}，結餘 ${nf(p.bal)} 元。\n要列印${ar?'收':'付'}款單嗎？`);if(no){L.close();ok()}else load(null);if(pr)payPrint(p)},F3:async()=>{await payList(dir,'doc');load(d&&D[tb].get(d.no))},Escape:()=>{L.close();ok()}};
 load(no&&D[tb].get(no))})}
function payMonth(mode){const F=[{k:'mode',l:'輸入方式',t:'num',w:2,n:'( 1.收 款 2.付 款 )'},{k:'date',l:'日　　期',t:'date',req:1},{k:'party',l:'代　　號',t:'code',key:1,look:'x',n:''},{k:'month',l:'入帳月份',t:'month',req:1},{k:'from',l:'日 期 起',t:'date',req:1},{k:'to',l:'日 期 迄',t:'date',req:1}];let dir=mode==1?'AR':'AP',key='',P=null;
 const pl=()=>pf(dir);const L=open(`<div class="h" data-x="h"></div><div class="grid">${F.map(fHTML).join('')}<div class="f s2"><span>名　　稱:</span><em data-x="nm" style="max-width:none"></em></div></div>
 <div class="pan"><div><h3>====前　　期====</h3>${[['owe','尚欠金額'],['over','溢付金額']].map(x=>`<div class="f"><span>${x[1]}:</span><output data-o="${x[0]}"></output></div>`).join('')}</div><div><h3>====本　　期====</h3>${[['inn','a'],['out','b'],['done','本期已付'],['cur','本期合計']].map(x=>`<div class="f"><span data-x="l${x[0]}">${x[1]}:</span><output data-o="${x[0]}"></output></div>`).join('')}</div><div><h3>====結　　帳====</h3><div class="f"><span data-x="ld"></span><output data-o="due"></output></div>${pl().map(fHTML).join('')}<div class="f"><span>結　　餘:</span><output data-o="bal"></output></div></div></div><div style="flex:1"></div><div class="keys">${btn('F1','查詢對象')}${btn('F2','存檔')}${btn('F3','歷次紀錄')}${btn('F7','列印本期明細')}${btn('Escape','退出')}</div><div class="hint"></div>`);
 const g=L.el,q=k=>$(`[data-k="${k}"]`,g),x=(k,v)=>$(`[data-x="${k}"]`,g).textContent=v,o=(k,v)=>$(`[data-o="${k}"]`,g).textContent=nf(v);
 const bal=()=>{let s=0;for(const k of ['disc','deduct','chq','cash'])s+=N(half(q(k).value).replace(/,/g,''));o('bal',(P?.due||0)-s)};
 const lab=()=>{const ar=dir=='AR';x('h',`【 月 結 ${ar?'收':'付'} 款 輸 入 】`);x('linn',ar?'維修金額:':'進貨金額:');x('lout',ar?'退回金額:':'退出金額:');x('ld',ar?'合計應收:':'合計應付:');x('ldone',ar?'本期已收:':'本期已付:')};
 const calc=()=>{const m=pMonth(q('month').value),a=pDate(q('from').value),b=pDate(q('to').value);P=key&&m&&a&&b?period(dir,key,m,a,b):null;for(const k of ['owe','over','inn','out','done','cur','due'])o(k,P?P[k]:0);x('nm',key?partyName(key)+(key[0]=='I'?'（保險公司）':key[0]=='V'?'（客戶廠商）':''):'');bal()};
 const setM=m=>{q('month').value=rm(m);q('from').value=rd(m+'-01');q('to').value=rd(monEnd(m))};
 const setP=v=>{const c=dir=='AR'&&findPlate(v);key=dir=='AP'?(D.vendor.has(v)?'V:'+v:''):c?'P:'+c.plate:D.insurer.has(v)?'I:'+v:D.vendor.has(v)&&ledger('AR').L.has('V:'+v)?'V:'+v:'';if(key)q('party').value=key.slice(2);calc();hint(L,key||!v?'結帳金額輸入後按 [F2] 存檔；超過應付的部分自動轉為下期溢付':'查無此代號，請按 [F1] 查詢',!key&&v)};
 const find=async()=>{const l=ledger(dir).L,rows=(dir=='AP'?all('vendor').map(v=>'V:'+v.code):[...all('insurer').map(v=>'I:'+v.code),...[...ledger('AR').L.keys()].filter(k=>k[0]=='V'),...all('cust').map(v=>'P:'+v.plate)]).map(k=>({k,u:sum(l.get(k)?.docs||[],d=>d.amt-d.paid)-(l.get(k)?.pool||0)})).sort((a,b)=>b.u-a.u);const r=await pick(dir=='AR'?'查詢：客戶／保險公司':'查詢：廠商',[['代號',r=>r.k.slice(2)],['名稱',r=>partyName(r.k)],['目前未付',r=>r.u,1]],rows);if(r){setP(r.k.slice(2));q('disc').focus()}};
 g.addEventListener('input',e=>{if(pl().some(f=>f.k==e.target.dataset.k))bal()});g.addEventListener('click',e=>{if(e.target.closest('[data-look]'))find()});
 g.addEventListener('change',e=>{const k=e.target.dataset.k;if(k=='mode'){dir=q('mode').value==1?'AR':'AP';q('mode').value=dir=='AR'?1:2;key='';q('party').value='';lab();calc()}else if(k=='party')setP(code(e.target.value));else if(k=='month'){const m=pMonth(e.target.value);if(m)setM(m);calc()}else if(k=='from'||k=='to')calc()});
 L.keys={F1:find,F2:async()=>{const r=getF(g,[...F,...pl()]);if(!key)throw Error('請先輸入代號');calc();const a=payAmt(r);if(a<=0)throw Error('請輸入折讓、扣分、支票或現金金額');if(!await ask(`${partyName(key)}　${rm(r.month)} 月\n沖帳 ${nf(a)} 元，結餘 ${nf(P.due-a)} 元\n是否正確(Y/N)？`))return;
   const{mode:_,party:__,...z}=r,p={...z,no:payNo(dir,r.date),dir,party:key,bal:P.due-a};await commit([['put','pay',p]]);for(const f of pl())q(f.k).value='';calc();hint(L,`已存檔 ${p.no}`);if(await ask('已存檔，要列印收付款單嗎？'))payPrint(p)},
  F3:async()=>{await payList(dir,'month',p=>!key||p.party==key);calc()},F7:()=>{if(!key)throw Error('請先輸入代號');const a=pDate(q('from').value),b=pDate(q('to').value);if(!a||!b)throw Error('日期不正確');dir=='AP'?billV(key.slice(2),a,b):bill(key[0],key.slice(2),a,b,1)},Escape:()=>L.close()};
 q('mode').value=mode;q('date').value=rd(today());lab();setM(today().slice(0,7));calc();hint(L,'請輸入代號，或按 [F1] 查詢');q('party').focus()}
