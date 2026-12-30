'use strict';
/* ---------- 工具 ---------- */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const half=s=>String(s??'').replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/　/g,' ');
const code=s=>half(s).trim().toUpperCase();
const N=v=>Number(v)||0, R=v=>Math.sign(v)*Math.round(Math.abs(v)+1e-9);
const f1=v=>v===''||v==null?'':N(v).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:3});
const nf=v=>N(v).toLocaleString('en-US',{maximumFractionDigits:2});
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>iso(new Date());
const addDays=(s,n)=>{const[a,b,c]=s.split('-').map(Number);return iso(new Date(a,b-1,c+n))};
const dayDiff=(a,b)=>Math.round((Date.UTC(...ymd(b))-Date.UTC(...ymd(a)))/864e5);
const ymd=s=>{const[a,b,c]=s.split('-').map(Number);return[a,b-1,c]};
const rd=s=>s?`${+s.slice(0,4)-1911}/${s.slice(5,7)}/${s.slice(8,10)}`:'';
const rm=s=>s?`${+s.slice(0,4)-1911}/${s.slice(5,7)}`:'';
const ry=y=>y<30?y+100:y;
function pDate(t){t=half(t).trim();if(!t)return'';
 const m=t.match(/^(\d{2,4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})$/)||t.match(/^(\d{2,4})(\d{2})(\d{2})$/);if(!m)return null;
 let y=+m[1];if(m[1].length==2)y=ry(y);if(y<1000)y+=1911;
 const d=new Date(y,m[2]-1,+m[3]);return d.getMonth()==m[2]-1&&d.getDate()==+m[3]?iso(d):null}
function pMonth(t){t=half(t).trim();if(!t)return'';const m=t.match(/^(\d{2,4})[\/.\-](\d{1,2})$/)||t.match(/^(\d{2,4})(\d{2})$/);if(!m||+m[2]<1||+m[2]>12)return null;
 let y=+m[1];if(m[1].length==2)y=ry(y);if(y<1000)y+=1911;return`${y}-${String(m[2]).padStart(2,'0')}`}
const monEnd=m=>{const[y,k]=m.split('-').map(Number);return iso(new Date(y,k,0))};
const by=f=>(a,b)=>{const x=f(a),y=f(b);return x<y?-1:x>y?1:0};
const sum=(a,f)=>a.reduce((s,x)=>s+N(f(x)),0);
function cn(n){n=R(n);if(!n)return'零元整';const d='零壹貳參肆伍陸柒捌玖',u=['','拾','佰','仟'],g=['','萬','億'];let s='',neg=n<0;n=Math.abs(n);const p=[];while(n){p.push(n%1e4);n=Math.floor(n/1e4)}
 let z=false;for(let i=p.length-1;i>=0;i--){let q=p[i],t='';if(!q){z=true;continue}for(let k=3;k>=0;k--){const c=Math.floor(q/10**k)%10;if(c){if(z&&(s||t))t+='零';z=false;t+=d[c]+u[k]}else if(s||t)z=true}s+=t+g[i];z=q%10==0}
 return(neg?'負':'')+s+'元整'}
/* ---------- 資料庫 ---------- */
const TB={cust:'plate',vendor:'code',item:'code',insurer:'code',emp:'code',bad:'no',cat:'code',pname:'code',model:'code',feature:'code',addr:'code',repair:'no',est:'no',purch:'no',ret:'no',order:'no',quote:'no',adj:'no',draft:'k',pay:'no',cfg:'k'};
const D={};for(const t in TB)D[t]=new Map();
let idb=null,V=0,_c={};
/* 資料庫版：由本機程式（server/）提供，資料存成獨立的 car.db */
const SRV=location.protocol=='http:'&&location.port=='18765';let rev=0;
async function api(p,body){let r;try{r=await fetch('/api/'+p,{method:body===undefined?'GET':'POST',headers:{'X-Car':'1'},body:body===undefined?undefined:JSON.stringify(body)})}catch{throw Error('資料庫程式沒有回應，這次沒有存檔。\n\n請不要關閉這個畫面：先點桌面的「汽車修護廠管理系統」圖示重新啟動，再回來這裡存檔一次。')}
 const j=await r.json().catch(()=>({error:'資料庫程式回應不正確'}));if(r.status==409)throw Object.assign(Error('資料已在另一個視窗更改過，這次沒有存檔。\n按確定後會重新載入最新資料，請再輸入一次。'),{reload:1});if(!r.ok)throw Error('存取失敗，資料沒有寫入：'+j.error);return j}
const memo=(k,f)=>{if(_c.v!==V)_c={v:V};return _c[k]??=f()};
function openDB(){if(SRV)return Promise.resolve({srv:1});return new Promise(ok=>{let done=r=>{done=()=>{};ok(r)};try{const q=indexedDB.open('car_repair_shop',2);
 q.onupgradeneeded=()=>{for(const t in TB)if(!q.result.objectStoreNames.contains(t))q.result.createObjectStore(t,{keyPath:TB[t]})};
 q.onsuccess=()=>done(q.result);q.onerror=()=>done(null);setTimeout(()=>done(null),6000)}catch{done(null)}})}
async function loadAll(){if(!idb)return;if(SRV){const j=await api('all');for(const t in TB)D[t]=new Map((j.data[t]||[]).map(r=>[r[TB[t]],r]));rev=j.rev;V++;return}const tx=idb.transaction(Object.keys(TB));
 await Promise.all(Object.keys(TB).map(t=>new Promise((ok,no)=>{const q=tx.objectStore(t).getAll();q.onsuccess=()=>{D[t]=new Map(q.result.map(r=>[r[TB[t]],r]));ok()};q.onerror=()=>no(q.error)})));V++}
/* ops: ['put',表,資料] ['del',表,鍵] ['clear',表]；同一交易，全部成功或全部不存 */
async function commit(ops){if(SRV)rev=(await api('commit',{rev,ops:ops.map(([op,t,r])=>op=='put'?{op,t,k:r[TB[t]],v:r}:{op,t,k:r})})).rev;else if(idb)await new Promise((ok,no)=>{const tx=idb.transaction([...new Set(ops.map(o=>o[1]))],'readwrite',{durability:'strict'});
  for(const[a,t,r]of ops){const s=tx.objectStore(t);a=='put'?s.put(r):a=='del'?s.delete(r):s.clear()}
  tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(new Error('存檔失敗，資料沒有寫入：'+(tx.error?.message||'')))});
 for(const[a,t,r]of ops)a=='put'?D[t].set(r[TB[t]],structuredClone(r)):a=='del'?D[t].delete(r):D[t].clear();V++}
const CFG0={shop:'（請設定店名）',tel:'',addr:'',taxid:'',rate:5,tax:1,ptax:1,cycle:180,paper:3,showTax:1,bkDays:1,note:'本廠更換之零件,如自行拆裝,恕不賠償;謝謝光臨,祝行車平安',foot:'本估價單不含5%加值稅,維修後逾七日,恕不保證,祈諒,謝謝!!',estFoot:'本估價單不含5%加值稅,維修後逾七日,恕不保證,祈諒,謝謝!!',estNote:'※ 本估價單有效期限 15 天，拆檢後如有增加項目將另行通知。'};
const cfg=k=>D.cfg.get('main')?.[k]??CFG0[k];
const all=t=>memo('all'+t,()=>[...D[t].values()].sort(by(r=>r[TB[t]])));
const noDay=d=>rd(d).replace(/\//g,'').padStart(7,'0');
function nextNo(t,pre,date){const p=pre+noDay(date)+'-';let m=0;for(const k of D[t].keys())if(k.startsWith(p))m=Math.max(m,+k.slice(p.length)||0);return p+String(m+1).padStart(3,'0')}
const strip=s=>code(s).replace(/[-\s]/g,'');
const findPlate=s=>{const k=code(s);return D.cust.get(k)||memo('pl',()=>new Map(all('cust').map(c=>[strip(c.plate),c]))).get(strip(s))};
/* ---------- 計算 ---------- */
const hasLabor=t=>t=='repair'||t=='est';
const lineSub=(t,l)=>hasLabor(t)?R(N(l.qty)*N(l.price)*(l.disc===''||l.disc==null?100:N(l.disc))/100+N(l.labor)):R(N(l.qty)*N(l.price));
function totals(t,lines,tax,rate=cfg('rate')){const s=sum(lines,l=>lineSub(t,l)),r=N(rate)/100;
 if(tax==1)return{sum:s,tax:0,grand:s};if(tax==2){const x=R(s*r);return{sum:s,tax:x,grand:s+x}}return{sum:s,tax:0,grand:s}}
const stock=()=>memo('stock',()=>{const m=new Map();for(const i of D.item.values())m.set(i.code,N(i.open));const a=(c,q)=>{if(c&&m.has(c))m.set(c,Math.round((m.get(c)+q)*1000)/1000)};
 for(const[t,s]of[['purch',1],['ret',-1],['repair',-1],['adj',1]])for(const d of D[t].values())for(const l of d.lines)a(l.code,s*N(l.qty));for(const b of D.bad.values())a(b.item,-N(b.qty));return m});
const payAmt=p=>N(p.disc)+N(p.deduct)+N(p.chq)+N(p.cash);
const arKey=d=>d.ins?(D.insurer.has(d.ins)||!D.vendor.has(d.ins)?'I:':'V:')+d.ins:'P:'+d.plate;
const comp=c=>D.insurer.get(c)||D.vendor.get(c);
/* 維修單分三類：P 個人、V 公司行號（客戶廠商）、I 保險公司 */
const kindOf=d=>!d.ins?'P':D.insurer.has(d.ins)||!D.vendor.has(d.ins)?'I':'V';
const KIND={P:{t:'個人車輛維修資料建檔',n:'個人'},V:{t:'公司行號車輛維修資料建檔',n:'公司行號'},I:{t:'保險公司車輛維修資料建檔',n:'保險公司'}};
/* 往來帳：指定單據的收付款先沖該單，月結款再由舊到新沖帳 */
const ledger=dir=>memo('led'+dir,()=>{const L=new Map(),doc=new Map(),g=k=>{if(!L.has(k))L.set(k,{docs:[],pays:[],pool:0});return L.get(k)};
 const add=(k,no,date,amt,d,t)=>{const x={no,date,amt,direct:0,paid:0,d,t};g(k).docs.push(x);doc.set(no,x)};
 if(dir=='AR')for(const d of D.repair.values())add(arKey(d),d.no,d.date,d.grand,d,'repair');
 else{for(const d of D.purch.values())add('V:'+d.vendor,d.no,d.date,d.grand,d,'purch');for(const d of D.ret.values())add('V:'+d.vendor,d.no,d.date,-d.grand,d,'ret')}
 for(const p of D.pay.values())if(p.dir==dir){if(p.ref){const x=doc.get(p.ref);if(x)x.direct+=payAmt(p)}else{const q=g(p.party);q.pays.push(p);q.pool+=payAmt(p)}}
 for(const q of L.values()){q.docs.sort(by(x=>x.date+x.no));for(const x of q.docs){if(x.amt<0){q.pool-=x.amt;x.paid=x.amt}else{x.paid=Math.min(x.direct,x.amt);q.pool+=x.direct-x.paid}}
  for(const x of q.docs)if(x.paid<x.amt&&q.pool>0){const a=Math.min(q.pool,x.amt-x.paid);x.paid+=a;q.pool-=a}}
 return{L,doc}});
const paidOf=(dir,no)=>ledger(dir).doc.get(no)?.paid||0;
function period(dir,key,month,from,to){const q=ledger(dir).L.get(key)||{docs:[],pays:[]},b=q.docs.filter(x=>x.date<from),c=q.docs.filter(x=>x.date>=from&&x.date<=to);
 const same=q.pays.filter(p=>p.month==month),oth=q.pays.filter(p=>p.month!=month);
 const prior=sum(b,x=>x.amt-x.direct)-sum(oth,payAmt),inn=sum(c.filter(x=>x.amt>0),x=>x.amt),out=-sum(c.filter(x=>x.amt<0),x=>x.amt),done=sum(c,x=>x.direct)+sum(same,payAmt);
 return{owe:Math.max(0,prior),over:Math.max(0,-prior),inn,out,done,cur:inn-out-done,due:prior+inn-out-done}}
const partyName=k=>{const c=k.slice(2);return k[0]=='P'?D.cust.get(c)?.name||'':k[0]=='I'?D.insurer.get(c)?.name||'':D.vendor.get(c)?.name||''};
/* 2.2 版：客戶車輛欄位改名，稅內含改為稅金 0。只執行一次 */
async function upgrade(){const sv=D.cfg.get('schema')?.v||0,m=D.cfg.get('main');if(sv==3){const o=[['put','cfg',{k:'schema',v:4}]],x={...m};if(m&&!m.note)x.note=CFG0.note;if(m)o.push(['put','cfg',x]);await commit(o);return}if(sv>=2&&sv<3){const o=[['put','cfg',{k:'schema',v:4}]],x={...m};if(m?.note=='※ 更換之舊零件請當場點收，逾期恕不保管。'||m&&!m.note)x.note=CFG0.note;if(m)o.push(['put','cfg',x]);await commit(o)}if(sv>=2)return;const ops=[];
 for(const c of D.cust.values()){const x={...c};let ch=false;const mv=(a,b)=>{if(x[a]&&!x[b]){x[b]=x[a];ch=true}if(a in x){delete x[a];ch=true}};
  mv('mob','ctel');mv('feat','color');if(x.vin){x.note=[x.note,'車身號碼 '+x.vin].filter(Boolean).join('；');delete x.vin;ch=true}
  if(/^\d{4}-\d\d$/.test(x.year||'')){x.year=x.year.slice(0,4);ch=true}for(const k of ['next','cycle'])if(k in x){delete x[k];ch=true}if(ch)ops.push(['put','cust',x])}
 for(const t of ['repair','est','purch','ret','order'])for(const d of D[t].values())if(d.taxType==1&&d.tax){ops.push(['put',t,{...d,...totals(t,d.lines,1,d.rate)}])}
 ops.push(['put','cfg',{k:'schema',v:4}]);if(m?.note=='※ 更換之舊零件請當場點收，逾期恕不保管。'||m&&!m.note)ops.push(['put','cfg',{...m,note:CFG0.note}]);await commit(ops)}
/* ---------- 視窗與鍵盤 ---------- */
const layers=[];
function open(html,keys={},cls=''){const el=document.createElement('div');el.className='layer '+cls;el.innerHTML=html;document.body.append(el);
 const L={el,keys,back:document.activeElement};layers.push(L);L.close=()=>{const i=layers.indexOf(L);if(i<0)return;layers.splice(i,1);el.remove();if(L.back?.isConnected)L.back.focus({preventScroll:true})};
 /* 滑鼠點功能鍵時不搶走游標，才知道要查哪一欄；未確認的輸入先寫入 */
 el.addEventListener('mousedown',e=>{if(e.target.closest('.keys [data-key]'))e.preventDefault()});
 el.addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(!b)return;const a=document.activeElement;if(b.closest('.keys'))settle(L,a,b.dataset.key);if(layers.at(-1)===L)fire(L,b.dataset.key)});return L}
/* 按功能鍵前先確認正在輸入的欄位。用離開欄位觸發瀏覽器自己的 change，只會處理一次 */
let pressing='';
function settle(L,a,k){if(!a?._dirty||!a.matches?.('input')||!L.el.contains(a))return;pressing=k;try{a.blur()}finally{pressing=''}const t=layers.at(-1);if(t===L)a.focus();else t.back=a}
async function fire(L,k){const f=L.keys[k];if(!f||L.busy)return;L.busy=true;try{await f()}catch(e){console.error(e);await msg(e.message);reloadIf(e)}finally{L.busy=false}}
const reloadIf=e=>{if(e.reload){idb=null;location.reload()}};
document.addEventListener('keydown',e=>{if(e.isComposing||e.keyCode==229)return;
 if($('#print').classList.contains('on')){if(e.key=='Escape'){e.preventDefault();closePrint()}else if(e.key=='F7'||e.key=='Enter'){e.preventDefault();doPrint()}return}
 const L=layers.at(-1);if(!L)return;const k=(e.ctrlKey||e.altKey?'Ctrl+':'')+e.key,a=document.activeElement;
 if(/^F([1-9]|10)$/.test(e.key))e.preventDefault();
 if(L.keys[k]){e.preventDefault();if(/^(F\d+|Page|Ctrl\+Page|End)/.test(k))settle(L,a,k);if(layers.at(-1)===L)fire(L,k);return}
 if(L.raw?.(e))return;
 if(e.key=='Enter'&&a?.matches('input')&&L.el.contains(a)){e.preventDefault();step(L,a,e.shiftKey?-1:1)}
 else if((e.key=='ArrowDown'||e.key=='ArrowUp')&&a?.matches('input')&&L.el.contains(a)){e.preventDefault();const i=a.dataset.i;const t=i!=null&&$(`input[data-i="${+i+(e.key=='ArrowDown'?1:-1)}"][data-c="${a.dataset.c}"]`,L.el);if(t){t.focus();t.select()}else if(i==null||e.key=='ArrowUp')step(L,a,e.key=='ArrowDown'?1:-1)}});
document.addEventListener('input',e=>{e.target._dirty=true});document.addEventListener('change',e=>{e.target._dirty=false},true);
function step(L,a,n){const q=$$('input:not([readonly]):not([type=file])',L.el),t=q[q.indexOf(a)+n];if(t){t.focus();t.select()}else a.blur()}
const btn=(k,t)=>`<button type="button" tabindex="-1" data-key="${k}">[${k.replace('Escape','Esc').replace('PageUp','PgUp').replace('PageDown','PgDn')}]${t}</button>`;
function dlg(text,btns,esc){return new Promise(ok=>{const keys={};const L=open(`<div class="box" role="dialog" aria-modal="true"><div><p>${h(text)}</p><div class="btns">${btns.map((b,i)=>`<button type="button" data-key="b${i}">${h(b[0])}</button>`).join('')}</div></div></div>`,keys,'shade');
 const end=v=>{L.close();ok(v)};btns.forEach((b,i)=>{keys['b'+i]=()=>end(b[1]);for(const c of b[2]||[])keys[c]=()=>end(b[1])});keys.Escape=()=>end(esc);
 const mv=n=>{const q=$$('.btns button',L.el);q[(q.indexOf(document.activeElement)+n+q.length)%q.length].focus()};keys.ArrowRight=()=>mv(1);keys.ArrowLeft=()=>mv(-1);$('.btns button',L.el).focus()})}
const msg=t=>dlg(t,[['確定',1]],1);
const ask=t=>dlg(t,[['Y 是',true,['y','Y']],['N 否',false,['n','N']]],false);
function pick(title,cols,rows,q=''){return new Promise(ok=>{let list=[],i=0;const L=open(`<div class="box"><div><p>${h(title)}</p><input aria-label="搜尋" placeholder="輸入任何關鍵字搜尋" value="${h(q)}" style="height:2rem"><div class="sc"><table><thead><tr>${cols.map(c=>`<th class="${c[2]?'r':''}">${h(c[0])}</th>`).join('')}</tr></thead><tbody></tbody></table></div><div class="btns"><button type="button" data-key="Enter">Enter 選取</button><button type="button" data-key="Escape">Esc 取消</button></div></div></div>`,{},'shade pick');
 const inp=$('input',L.el),tb=$('tbody',L.el),end=v=>{L.close();ok(v)};const text=r=>cols.map(c=>c[1](r)).join(' ').toUpperCase();
 const draw=()=>{const w=code(inp.value).split(/\s+/).filter(Boolean);list=rows.filter(r=>{const t=text(r);return w.every(x=>t.includes(x)||t.replace(/-/g,'').includes(x.replace(/-/g,'')))}).slice(0,300);i=0;
  tb.innerHTML=list.map((r,n)=>`<tr data-n="${n}">${cols.map(c=>`<td class="${c[2]?'r':''}">${h(c[2]&&c[1](r)!==''?nf(c[1](r)):c[1](r))}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}">沒有符合的資料</td></tr>`;mark()};
 const mark=()=>{$$('tr',tb).forEach((t,n)=>t.classList.toggle('on',n==i&&list.length>0));$('tr.on',tb)?.scrollIntoView({block:'nearest'})};
 const mv=n=>{i=Math.max(0,Math.min(list.length-1,i+n));mark()};
 Object.assign(L.keys,{Escape:()=>end(null),Enter:()=>{if(list[i])end(list[i])},ArrowDown:()=>mv(1),ArrowUp:()=>mv(-1),PageDown:()=>mv(12),PageUp:()=>mv(-12)});
 inp.addEventListener('input',draw);tb.addEventListener('click',e=>{const t=e.target.closest('[data-n]');if(t)end(list[+t.dataset.n])});draw();inp.focus();inp.select()})}
const hint=(L,t,err)=>{const e=$('.hint',L.el);if(e){e.textContent=t;e.classList.toggle('err',!!err)}};
/* ---------- 欄位 ---------- */
/* 欄位: {k,l標題,t:text|num|date|month|code,look:表,by:取值欄,n後註,ro,pair} */
function fHTML(f){if(!f)return'<div></div>';if(f.sep)return'<hr class="sep">';if(f.out)return`<div class="f"><span>${f.l}:</span><output data-o="${f.k}"></output></div>`;
 return`<div class="f ${f.s2?'s2':''}${f.s3?' s3':''}"><span>${f.l}:</span><input data-k="${f.k}" aria-label="${f.l}" class="${f.key?'key ':''}${f.t=='num'?'num ':''}${f.t=='code'?'up':''}" ${f.t=='num'?'inputmode="decimal"':''} ${f.pw?'type="password"':''} ${f.w?`style="flex:0 1 ${f.w}em"`:''} ${f.ro?'readonly':''} autocomplete="off" spellcheck="false">${f.look?`<button type="button" tabindex="-1" data-look="${f.k}" aria-label="查詢${f.l}">▼</button>`:''}${f.pair?`<input data-k="${f.pair}" aria-label="${f.pl}" placeholder="${f.pl}" autocomplete="off">`:''}${f.nm?`<em data-nm="${f.k}"></em>`:''}${f.n?`<small>${f.n}</small>`:''}</div>`}
const show=(f,v)=>f.t=='date'?rd(v):f.t=='month'?rm(v):v??'';
const flat=fs=>fs.filter(f=>f&&!f.out).flatMap(f=>f.pair?[f,{k:f.pair,l:f.pl}]:[f]);
function setF(root,fs,r){for(const f of flat(fs)){const e=$(`[data-k="${f.k}"]`,root);if(e){e.value=show(f,r[f.k]);e.classList.remove('bad');e._dirty=false}}names(root,fs)}
function names(root,fs){for(const f of fs)if(f?.nm){const e=$(`[data-k="${f.k}"]`,root),r=f.look=='comp'?comp(code(e.value)):D[f.look].get(code(e.value));$(`[data-nm="${f.k}"]`,root).textContent=r?r.name:''}}
function getF(root,fs){const r={};for(const f of flat(fs)){const e=$(`[data-k="${f.k}"]`,root);if(!e)continue;let v=e.value.trim();
  if(f.t=='num'){const x=half(v).replace(/,/g,'');if(x!==''&&!isFinite(x)){bad(e);throw Error(`「${f.l}」請輸入數字`)}v=x===''?'':+x;if(f.min!=null&&v!==''&&v<f.min){bad(e);throw Error(`「${f.l}」不可小於 ${f.min}`)}}
  else if(f.t=='date'){v=pDate(v);if(v===null){bad(e);throw Error(`「${f.l}」日期不正確，請輸入如 1151216 或 115/12/16`)}}
  else if(f.t=='month'){v=pMonth(v);if(v===null){bad(e);throw Error(`「${f.l}」月份不正確，請輸入如 11512 或 115/12`)}}
  else if(f.t=='code')v=code(v);
  if(f.req&&v===''){bad(e);throw Error(`請輸入「${f.l}」`)}e.classList.remove('bad');r[f.k]=v}return r}
const bad=e=>{e.classList.add('bad');e.focus()};
const LC={cust:[['車牌',r=>r.plate],['車主',r=>r.name],['電話',r=>r.tel],['車種',r=>r.model]],vendor:[['代號',r=>r.code],['廠商名稱',r=>r.name],['電話',r=>r.tel]],insurer:[['代號',r=>r.code],['保險公司',r=>r.name],['電話',r=>r.tel]],
 item:[['代號',r=>r.code],['品名',r=>r.name],['適用車種',r=>r.model],['售價',r=>r.price,1],['庫存',r=>stock().get(r.code),1]],emp:[['代號',r=>r.code],['姓名',r=>r.name]]};
const lookCols=t=>LC[t]||[['代號',r=>r.code],['名稱',r=>r.name]];
LC.comp=[['代號',r=>r.code],['名稱',r=>r.name],['類別',r=>r.kind]];
const LT={comp:'公司或保險公司',cust:'客戶車輛',vendor:'客戶廠商',insurer:'保險公司',item:'庫存商品',emp:'員工',model:'車種',feature:'特徵',addr:'地址片語',cat:'保養類別',pname:'品名'};
async function look(root,fs,k){const f=fs.find(x=>x?.k==k);if(!f?.look)return false;const e=$(`[data-k="${k}"]`,root);const r=await pick(`查詢：${LT[f.look]}`,lookCols(f.look),f.look=='comp'?[...all('insurer').map(x=>({...x,kind:'保險公司'})),...all('vendor').map(x=>({...x,kind:'客戶廠商'}))]:all(f.look));
 if(r){const v=r[f.by||TB[f.look]||'code'];e.value=f.add?e.value+v:v;e._dirty=false;e.dispatchEvent(new Event('change',{bubbles:true}));e.focus()}return true}
const focusK=()=>document.activeElement?.dataset?.k;
