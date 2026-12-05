'use strict';
/* دفتر المحل — تقارير متقدمة، تصدير، سجل العمليات، نسخ احتياطية، خادم اختياري، اختصارات */

/* ================= تصدير CSV ================= */
function csvText(rows){
  const q=v=>{v=v==null?'':String(v);return /[";\n\r,]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  return '\ufeffsep=;\r\n'+rows.map(r=>r.map(q).join(';')).join('\r\n');
}
function saveFile(name,text,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/csv;charset=utf-8'}));a.download=name;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}
const dstr=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const EXPORTS={
  inv:['الفواتير',()=>[['رقم','التاريخ','الصندوق','البائع','الزبون','المجموع','التخفيض','TVA','الإجمالي','المدفوع','الدين','طريقة الدفع','الربح','مرتجع']].concat(S.i.map(v=>[fno(v),dstr(v.ts),v.cxn||'',v.by||'',v.cust||'',v.sub,v.disc||0,v.tva?v.tva.v:0,v.total,paidOf(v),dueOf(v),PAYM[v.pm||'cash']||'',v.profit,v.rt||0]))],
  lines:['بنود الفواتير',()=>{const r=[['فاتورة','التاريخ','المنتج','الكمية','الوحدة','سعر البيع','سعر الشراء','المبلغ']];S.i.forEach(v=>v.lines.forEach(l=>r.push([fno(v),dstr(v.ts),l.name,l.q,l.u||'',l.pr,l.c||0,money(l.pr*l.q)])));return r}],
  prod:['المنتجات',()=>[['الاسم','التصنيف','الوحدة','سعر البيع','سعر الجملة','سعر الشراء','الكمية','حدّ التنبيه','الباركود','انتهاء الصلاحية','المورد']].concat(S.p.map(p=>[p.name,p.cat||'',p.u||'قطعة',p.price,p.pw||'',p.c||0,p.qty,p.min||0,p.bc||'',p.ex||'',(S.sp.find(s=>s.id===p.sid)||{}).name||'']))],
  cust:['الزبائن والديون',()=>[['الزبون','الهاتف','حدّ الدين','المستحق']].concat(custNames().map(n=>[n,(custOf(n)||{}).ph||'',(custOf(n)||{}).lim||0,(S.d.find(x=>x.n===n)||{v:0}).v]))],
  exp:['المصاريف',()=>[['التاريخ','الفئة','المبلغ','ملاحظة','المصدر','المستخدم']].concat(S.ex.map(e=>[dstr(e.ts),e.cat,e.v,e.n||'',e.src==='drawer'?'الصندوق':'خارج الصندوق',e.by||'']))],
  sup:['الموردون',()=>[['المورد','الهاتف','المستحق عليه']].concat(S.sp.map(s=>[s.name,s.phone||'',s.bal]))],
  pu:['المشتريات',()=>{const r=[['التاريخ','المورد','السلعة','الكمية','سعر الشراء','المدفوع من الإجمالي']];S.pu.forEach(p=>p.lines.forEach(l=>r.push([dstr(p.ts),p.spn||'',l.name,l.q,l.c,p.paid+' / '+p.total])));return r}],
  sh:['الدوامات',()=>[['الصندوق','الفتح','الإغلاق','الافتتاحي','المتوقع','المعدود','الفرق','فتحه','أغلقه']].concat(S.sh.map(s=>[s.cxn,dstr(s.ts),s.cl?dstr(s.cl):'',s.oc,s.ex,s.cc,s.df,s.by||'',s.cb||'']))],
  log:['سجل العمليات',()=>[['التاريخ','المستخدم','الصندوق','العملية','التفاصيل']].concat(S.lg.map(l=>[dstr(l.ts),l.u,l.cx||'',l.a,l.d||'']))]
};
PRO_A.export=k=>{
  if(!can('rep')&&!can('set'))return note('ليست لديك صلاحية التصدير');
  const e=EXPORTS[k];if(!e)return;saveFile('daftar-'+k+'-'+dayKey(Date.now())+'.csv',csvText(e[1]()));audit('تصدير',e[0]);note('تم تصدير «'+e[0]+'» (يُفتح في Excel)');
};
PRO_A.exportmenu=()=>{
  dlg(dhead('تصدير إلى Excel')+`<div class="db"><p class="muted sm" style="margin:0 0 8px">ملفات CSV تُفتح مباشرة في Excel أو Google Sheets.</p><div class="list">${Object.keys(EXPORTS).filter(k=>k!=='log'||can('audit')).map(k=>`<button class="row click" data-act="export" data-a="${k}"><div class="n"><b>${EXPORTS[k][0]}</b></div>${ic('down')}</button>`).join('')}</div></div>`);
};

/* ================= تقارير متقدمة ================= */
const sumBy=(arr,kf,vf)=>{const m={};arr.forEach(x=>{const k=kf(x);m[k]=money((m[k]||0)+vf(x))});return Object.entries(m).sort((a,b)=>b[1]-a[1])};
function bars(rows,fmtv){
  if(!rows.length)return '<div class="cart-empty">لا توجد بيانات.</div>';
  const mx=rows[0][1]||1;
  return rows.map(([k,v])=>`<div class="tp"><span class="nm">${esc(k)}</span><span class="tr"><i style="width:${Math.max(3,Math.abs(v)/mx*100)}%"></i></span><b>${(fmtv||fmt)(v)}</b></div>`).join('');
}
function repData(from,tg){
  const inv=S.i.filter(v=>v.ts>=from),rf=S.rf.filter(r=>r.ts>=from);
  const exp=money(S.ex.filter(e=>e.ts>=from).reduce((a,e)=>a+e.v,0));
  const waste=money(S.wa.filter(w=>w.ts>=from).reduce((a,w)=>a+w.q*w.c,0));
  const rfTot=money(rf.reduce((a,r)=>a+r.total,0));
  const byCx=sumBy(inv,v=>v.cxn||'غير محدد',v=>v.total);rf.forEach(r=>{const e=byCx.find(x=>x[0]===(r.cxn||'غير محدد'));if(e)e[1]=money(e[1]-r.total)});
  const byBy=sumBy(inv,v=>v.by||'—',v=>v.total);
  const lines=[];inv.forEach(v=>v.lines.forEach(l=>lines.push(l)));
  const byCat=sumBy(lines,l=>(find(l.id)||{}).cat||'بدون تصنيف',l=>l.pr*l.q);
  const byProfit=sumBy(lines,l=>l.name,l=>(l.pr-(l.c||0))*l.q).slice(0,6);
  const pm={};inv.forEach(v=>{const p=paidOf(v);if(p>0){const k=PAYM[v.pm||'cash']||'نقداً';pm[k]=money((pm[k]||0)+p)}});const due=money(inv.reduce((a,v)=>a+dueOf(v),0));if(due>0)pm['بالدين']=due;
  const byPm=Object.entries(pm).sort((a,b)=>b[1]-a[1]);
  const hrs=new Array(24).fill(0);inv.forEach(v=>hrs[new Date(v.ts).getHours()]++);
  return {inv,exp,waste,rfTot,net:money(tg-exp-waste),byCx,byBy,byCat,byProfit,byPm,hrs};
}
function hoursChart(hrs){
  const mx=Math.max(1,...hrs);
  return `<div style="display:flex;align-items:flex-end;gap:2px;height:110px;direction:ltr" role="img" aria-label="الفواتير حسب ساعات اليوم">${hrs.map((n,h)=>`<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%" title="${h}:00 — ${n} فاتورة"><div style="width:100%;height:${n?Math.max(4,n/mx*100):1}%;background:${n===mx&&n>0?'linear-gradient(var(--gold),var(--gold2))':'linear-gradient(var(--em2),var(--em))'};border-radius:4px 4px 0 0;opacity:${n?1:.25}"></div></div>`).join('')}</div>
   <div style="display:flex;justify-content:space-between;direction:ltr;font-size:11px;color:var(--mut)"><span>0</span><span>6</span><span>12</span><span>18</span><span>23</span></div>`;
}
function repExtra(from,tv,tg){
  const d=repData(from,tg);
  return `<div class="tiles"><div class="tile ${d.exp?'warn':''}"><small>المصاريف</small><b>${fmt(d.exp)}</b></div><div class="tile ${d.waste?'warn':''}"><small>التالف (بسعر الشراء)</small><b>${fmt(d.waste)}</b></div><div class="tile"><small>المرتجعات</small><b>${fmt(d.rfTot)}</b></div><div class="tile"><small>الربح الصافي</small><b style="color:${d.net<0?'var(--brick)':'var(--em)'}">${fmt(d.net)}</b></div></div>
  <div class="card"><div class="hd"><h3>حسب الصندوق</h3></div>${bars(d.byCx)}</div>
  <div class="card"><div class="hd"><h3>حسب البائع</h3></div>${bars(d.byBy)}</div>
  <div class="card"><div class="hd"><h3>حسب التصنيف</h3></div>${bars(d.byCat)}</div>
  <div class="card"><div class="hd"><h3>طرق الدفع</h3></div>${bars(d.byPm)}</div>
  <div class="card"><div class="hd"><h3>الأكثر ربحاً</h3></div>${bars(d.byProfit)}</div>
  <div class="card"><div class="hd"><h3>ساعات الذروة</h3></div>${hoursChart(d.hrs)}</div>
  <div class="card"><div class="hd"><h3>أدوات</h3></div><div class="df" style="margin-top:0"><button class="btn out sm" data-act="exportmenu">${ic('down')}تصدير Excel</button><button class="btn out sm" data-act="repprint">${ic('print')}طباعة / PDF</button><button class="btn out sm" data-act="shlist">الدوامات</button></div></div>`;
}
PRO_A.repprint=()=>{
  const data=series(range),from=data[0].from,tv=data.reduce((a,x)=>a+x.v,0),tg=data.reduce((a,x)=>a+x.g,0),d=repData(from,tg);
  const tbl=(t,rows)=>`<h3 style="margin:14px 0 4px">${t}</h3><table><tbody>${rows.map(([k,v])=>`<tr><td>${esc(k)}</td><td class="e">${fmt(v)}</td></tr>`).join('')||'<tr><td>—</td></tr>'}</tbody></table>`;
  const lab=range==='6m'?'آخر 6 أشهر':range==='30'?'آخر 30 يوماً':'آخر 7 أيام';
  printHTML(`<div class="inv a4"><div class="ih"><b>${esc(shopName())}</b><div>تقرير المبيعات — ${lab} (من ${dstr(from).slice(0,10)})</div></div>
    <table><tbody><tr><td>المبيعات</td><td class="e">${fmt(tv)}</td></tr><tr><td>الربح الإجمالي</td><td class="e">${fmt(tg)}</td></tr><tr><td>المصاريف</td><td class="e">${fmt(d.exp)}</td></tr><tr><td>التالف</td><td class="e">${fmt(d.waste)}</td></tr><tr><td>المرتجعات</td><td class="e">${fmt(d.rfTot)}</td></tr><tr><td><b>الربح الصافي</b></td><td class="e"><b>${fmt(d.net)}</b></td></tr></tbody></table>
    ${tbl('حسب الصندوق',d.byCx)}${tbl('حسب البائع',d.byBy)}${tbl('حسب التصنيف',d.byCat)}${tbl('طرق الدفع',d.byPm)}${tbl('الأكثر ربحاً',d.byProfit)}
    <div class="ft">${dt(Date.now())}</div></div>`,'A4','14mm');
};

/* ================= سجل العمليات ================= */
let AQ='';
PRO_A.auditlog=()=>{
  if(!can('audit'))return note('ليست لديك صلاحية سجل العمليات');
  dlg(dhead('سجل العمليات')+`<div class="db"><input id="aq" type="search" placeholder="ابحث: مستخدم، عملية، منتج…" data-in="aq" autocomplete="off" value="${esc(AQ)}"><div id="alist" class="list" style="margin-top:10px;max-height:58dvh;overflow:auto"></div>
    <div class="df"><button class="btn out sm" data-act="export" data-a="log">${ic('down')}تصدير</button></div></div>`);
  aRows();
};
function aRows(){
  const q=AQ.trim().toLowerCase(),L=S.lg.slice().reverse().filter(l=>!q||(l.u+' '+l.a+' '+l.d+' '+(l.cx||'')).toLowerCase().includes(q)).slice(0,250);
  $('alist').innerHTML=L.length?L.map(l=>`<div class="row" style="padding:8px 12px"><div class="n"><b>${esc(l.a)}</b><small>${esc(l.d||'')}</small><small>${dt(l.ts)} · ${esc(l.u||'—')}${l.cx?' · '+esc(l.cx):''}</small></div></div>`).join(''):'<div class="empty">لا توجد عمليات.</div>';
}
PRO_IN.aq=t=>{AQ=t.value;aRows()};

/* ================= النسخ الاحتياطية ================= */
const sqs=n=>n>=1048576?(n/1048576).toFixed(1)+' م.ب':Math.round(n/1024)+' ك.ب';
function proPostSet(){
  const el=$('stor');if(!el)return;
  try{navigator.storage.estimate().then(e=>{const el2=$('stor');if(el2&&e&&e.quota)el2.textContent='المساحة المستعملة: '+sqs(e.usage)+' من '+sqs(e.quota)+' ('+Math.max(0.1,(e.usage/e.quota*100)).toFixed(1)+'%)'})}catch(x){}
}
PRO_A.snaps=()=>{};
function snapCard(){
  const L=snapList();
  return `<div class="card"><div class="hd"><h3>النسخ التلقائية اليومية</h3><span class="muted sm">آخر 14 يوماً</span></div>
    <p class="muted sm" style="margin-top:0">يحفظ التطبيق نسخة كل يوم داخل الجهاز تلقائياً. تفيدك عند خطأ في البيانات، لكنها لا تغني عن نسخة خارج الجهاز.</p>
    <div id="stor" class="muted sm" style="margin-bottom:8px"></div>
    ${L.length?`<div class="list">${L.slice(0,7).map(d=>`<div class="row"><div class="n"><b>${d}</b></div>${can('set')?`<button class="btn out sm" data-act="snaprest" data-a="${d}">استرجاع</button>`:''}</div>`).join('')}</div>`:'<div class="muted sm">لا توجد نسخ بعد؛ تُنشأ عند أول حفظ كل يوم.</div>'}</div>`;
}
PRO_A.snaprest=d=>{if(can('set'))snapRestore(d)};

/* ================= الخادم الاختياري (نسخ احتياطي خارج الجهاز) ================= */
const svCfg=()=>({u:String(S.cfg.sv||'').trim().replace(/\/+$/,''),t:String(S.cfg.st||'').trim()});
const svOn=()=>{const c=svCfg();return !!(c.u&&c.t)};
async function svFetch(path,opt){
  const c=svCfg();if(!c.u||!c.t)throw new Error('الخادم غير مُعدّ');
  const r=await fetch(c.u+path,Object.assign({headers:{'Authorization':'Bearer '+c.t,'Content-Type':'application/json'}},opt));
  if(!r.ok)throw new Error('خطأ '+r.status);return r;
}
async function svBackup(manual){
  if(!svOn())return manual&&note('أدخل رابط الخادم والمفتاح أولاً');
  try{
    S.cfg.svlast=Date.now();const body=JSON.stringify({store:AUTH?AUTH.u:'',ts:Date.now(),data:S});
    await svFetch('/api/backup',{method:'PUT',body});save();
    if(manual)note('تم رفع نسخة إلى الخادم ✓');if(view==='set')rSet();
  }catch(e){if(manual)note('تعذّر الرفع: '+e.message)}
}
function svAuto(force){
  if(!svOn())return;const k='dm_svt:'+DK;
  if(!force&&Date.now()-(+localStorage.getItem(k)||0)<6*3600e3)return;
  try{localStorage.setItem(k,String(Date.now()))}catch(e){}svBackup(false);
}
PRO_A.svnow=()=>svBackup(true);
PRO_A.svgen=()=>{const a=new Uint8Array(24);crypto.getRandomValues(a);S.cfg.st=hexOf(a);save();rSet();note('تم توليد مفتاح جديد. انسخه واحتفظ به')};
PRO_A.svlist=async()=>{
  if(!can('set'))return;
  try{
    const L=await(await svFetch('/api/backups')).json();
    dlg(dhead('النسخ على الخادم')+`<div class="db">${L.length?`<div class="list">${L.slice(0,30).map(x=>`<div class="row"><div class="n"><b>${esc(x.name)}</b><small>${sqs(x.size)}</small></div><button class="btn out sm" data-act="svrest" data-a="${esc(x.name)}">استرجاع</button></div>`).join('')}</div>`:'<div class="empty">لا توجد نسخ على الخادم.</div>'}</div>`);
  }catch(e){note('تعذّر الاتصال: '+e.message)}
};
PRO_A.svrest=async name=>{
  if(!can('set'))return;
  try{
    const o=await(await svFetch('/api/backup/'+encodeURIComponent(name))).json(),d=o&&o.data?o.data:o;
    if(!confirm('استرجاع هذه النسخة؟ ستُستبدل بيانات الحساب الحالية (تُحفظ نسخة منها قبل ذلك).'))return;
    try{localStorage.setItem('dm_prev',JSON.stringify(S))}catch(e){}
    const keep={sv:S.cfg.sv,st:S.cfg.st};S=norm(d);Object.assign(S.cfg,keep);audit('استرجاع من الخادم',name);save();closeDlg();renderAll();note('تم الاسترجاع');
  }catch(e){note('تعذّر الاسترجاع: '+e.message)}
};

/* ================= بطاقات الإعدادات الاحترافية ================= */
function proSetCards(){
  const c=S.cfg;
  const sel=(k,opts)=>`<select data-chg="cfgsel" data-a="${k}">${opts.map(o=>`<option value="${o[0]}" ${String(c[k])===String(o[0])?'selected':''}>${o[1]}</option>`).join('')}</select>`;
  return `
  <div class="card"><div class="hd"><h3>الصندوق والدوامات</h3></div>
    <label class="field"><span>فتح الدوام قبل البيع</span>${sel('shiftReq',[['1','مطلوب (موصى به: يضبط النقد في الصندوق)'],['0','غير مطلوب']])}</label>
    <div class="df" style="margin-top:0"><button class="btn out sm" data-act="shlist">سجل الدوامات</button></div></div>

  <div class="card"><div class="hd"><h3>الفاتورة والضريبة</h3></div>
    <div class="two"><label class="field"><span>نسبة TVA</span>${sel('tva',[['0','بدون'],['9','9%'],['19','19%']])}</label>
    <label class="field"><span>الأسعار</span>${sel('tvaInc',[['1','شاملة للضريبة (TTC)'],['0','قبل الضريبة (HT) وتُضاف']])}</label></div>
    <div class="two"><label class="field"><span>RC (السجل التجاري)</span><input data-in="cfg" data-a="rc" value="${esc(c.rc)}" dir="ltr"></label><label class="field"><span>NIF</span><input data-in="cfg" data-a="nif" value="${esc(c.nif)}" dir="ltr"></label></div>
    <div class="two"><label class="field"><span>NIS</span><input data-in="cfg" data-a="nis" value="${esc(c.nis)}" dir="ltr"></label><label class="field"><span>AI (رقم المادة)</span><input data-in="cfg" data-a="ai" value="${esc(c.ai)}" dir="ltr"></label></div>
    <label class="field"><span>بادئة ترقيم الفواتير (اختياري، مثل 2026)</span><input data-in="cfg" data-a="pre" value="${esc(c.pre||'')}" dir="ltr" placeholder="يصبح الرقم: 2026-00045"></label>
    <p class="muted sm" style="margin:0">عند تفعيل TVA أدخل أسعار الشراء بدون ضريبة (HT) ليظهر الربح صحيحاً. تحقّق من متطلبات الفوترة والضرائب في نشاطك مع محاسبك.</p></div>

  <div class="card"><div class="hd"><h3>الأمان</h3></div>
    <label class="field"><span>القفل التلقائي عند الخمول</span>${sel('al',[['0','معطّل'],['2','بعد دقيقتين'],['5','بعد 5 دقائق'],['10','بعد 10 دقائق'],['30','بعد 30 دقيقة']])}</label>
    <p class="muted sm" style="margin:0 0 8px">بعد 5 محاولات خاطئة لكلمة المرور أو الرمز يُقفل الدخول مؤقتاً.</p>
    ${can('audit')?`<button class="btn out" data-act="auditlog">${ic('doc')}سجل العمليات (${S.lg.length})</button>`:''}</div>

  ${snapCard()}

  <div class="card"><div class="hd"><h3>نسخة احتياطية على خادم (اختياري)</h3><span class="muted sm">${c.svlast?'آخر رفع: '+dt(c.svlast):''}</span></div>
    <p class="muted sm" style="margin-top:0">لتأمين بياناتك خارج الجهاز، شغّل خادم النسخ المرفق في مجلد <b dir="ltr">server</b> على استضافة أو حاسوب في المحل، ثم أدخل رابطه والمفتاح. تُرفع نسخة تلقائياً يومياً وعند إغلاق كل دوام.</p>
    <label class="field"><span>رابط الخادم</span><input data-in="cfg" data-a="sv" value="${esc(c.sv||'')}" dir="ltr" placeholder="https://backup.example.com"></label>
    <label class="field"><span>المفتاح السري</span><input data-in="cfg" data-a="st" value="${esc(c.st||'')}" dir="ltr" autocomplete="off"></label>
    <div class="df" style="margin-top:0"><button class="btn out sm" data-act="svgen">توليد مفتاح</button><button class="btn sm" data-act="svnow">رفع الآن</button><button class="btn out sm" data-act="svlist">النسخ على الخادم</button></div></div>

  <div class="card"><div class="hd"><h3>التصدير والتقارير</h3></div>
    <div class="df" style="margin-top:0"><button class="btn out" data-act="exportmenu">${ic('down')}تصدير إلى Excel</button></div></div>

  <div class="card"><div class="hd"><h3>اختصارات لوحة المفاتيح</h3></div>
    <div class="muted sm" style="line-height:2">F2 البحث · F4 تأكيد البيع · F6 تعليق الفاتورة · F7 المعلّقة · F9 الدوام · Esc إغلاق</div></div>`;
}

/* ================= اختصارات لوحة المفاتيح ================= */
addEventListener('keydown',e=>{
  if(document.body.classList.contains('locked'))return;
  const k=e.key,dlgOpen=$('dlg')&&$('dlg').open;
  if(k==='Escape'&&cartOpen&&!dlgOpen){cartOpen=false;rCart();return}
  if(view!=='sell'||dlgOpen)return;
  if(k==='F2'){e.preventDefault();$('q').focus()}
  else if(k==='F4'){e.preventDefault();checkout()}
  else if(k==='F6'){e.preventDefault();holdCart()}
  else if(k==='F7'){e.preventDefault();PRO_A.held()}
  else if(k==='F9'){e.preventDefault();PRO_A.shpanel()}
});
