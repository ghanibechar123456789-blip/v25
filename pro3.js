'use strict';
/* دفتر المحل — دوامات، مصاريف، مرتجعات، استلام بضاعة، زبائن، تعليق الفواتير، البيع */

const PAYM={cash:'نقداً',card:'بطاقة بنكية',bar:'بريدي موب / تحويل',chq:'شيك'};
const pmOpts=s=>Object.keys(PAYM).map(k=>`<option value="${k}" ${k===s?'selected':''}>${PAYM[k]}</option>`).join('');
const EXCATS=['كراء','كهرباء / ماء / غاز','أجور','نقل','صيانة','ضرائب ورسوم','مشتريات متفرقة','أخرى'];
const curSh=()=>S.sh.find(s=>s.cx===CX&&!s.cl)||null;
const shId=()=>{const s=curSh();return s?s.id:0};
const shiftNeeded=()=>S.cfg.shiftReq==='1'&&!!CX&&!curSh();
const who=()=>CU?CU.name:'';
const paidOf=v=>v.paid==null?(v.debt?0:v.total):v.paid;
const dueOf=v=>v.due!=null?v.due:(v.debt?v.total:0);
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};

/* ================= الدوامات ================= */
function shCalc(s){
  const inv=S.i.filter(v=>v.sh===s.id),byPm={};
  inv.forEach(v=>{const p=paidOf(v);if(p>0){const m=v.pm||'cash';byPm[m]=money((byPm[m]||0)+p)}});
  const cashSales=byPm.cash||0;
  const debtIn=money(S.pl.filter(p=>p.sh===s.id&&(p.pm||'cash')==='cash').reduce((a,p)=>a+p.v,0));
  const rfs=S.rf.filter(r=>r.sh===s.id),rfCash=money(rfs.reduce((a,r)=>a+(r.cash||0),0));
  const exp=money(S.ex.filter(e=>e.sh===s.id&&e.src==='drawer').reduce((a,e)=>a+e.v,0));
  const mvIn=money(s.mv.filter(m=>m.t==='in').reduce((a,m)=>a+m.v,0)),mvOut=money(s.mv.filter(m=>m.t==='out').reduce((a,m)=>a+m.v,0));
  const expected=money(s.oc+cashSales+debtIn+mvIn-mvOut-rfCash-exp);
  return {n:inv.length,total:money(inv.reduce((a,v)=>a+v.total,0)),disc:money(inv.reduce((a,v)=>a+(v.disc||0),0)),debt:money(inv.reduce((a,v)=>a+dueOf(v),0)),
    byPm,cashSales,debtIn,rfCash,ret:money(rfs.reduce((a,r)=>a+r.total,0)),exp,mvIn,mvOut,expected};
}
let shAfter=null;
function shiftOpenDlg(cx,after){
  shAfter=after||null;
  dlg(dhead('فتح دوام — '+esc(cxName(cx)))+`<div class="db"><p class="muted sm" style="margin:0 0 8px">أدخل المبلغ النقدي الموجود في الصندوق الآن (الفكّة).</p>
    ${fld('sh-oc','المبلغ في الصندوق (دج)','0','type="number" inputmode="decimal" min="0" step="any"')}
    <div class="df"><button class="btn gold" data-act="shopen" data-a="${cx}">فتح الدوام</button><button class="btn out" data-act="closedlg">إلغاء</button></div></div>`);
  setTimeout(()=>{const f=$('sh-oc');if(f){f.focus();f.select()}},60);
}
PRO_A.shopen=cx=>{
  if(!can('shift'))return note('ليست لديك صلاحية فتح الدوام');
  if(S.sh.some(s=>s.cx===cx&&!s.cl))return note('الدوام مفتوح بالفعل');
  const oc=money(parseFloat($('sh-oc').value)||0);
  S.sh.push({id:rnd(),cx,cxn:cxName(cx),by:who(),ts:Date.now(),oc,cl:0,cc:0,ex:0,df:0,nt:'',mv:[]});
  audit('فتح دوام',cxName(cx)+' · '+fmt(oc));save();closeDlg();renderAll();
  const f=shAfter;shAfter=null;if(f)f();
};
const pmRows=c=>Object.keys(c.byPm).map(k=>`<div class="ln"><span>${PAYM[k]||k}</span><span>${fmt(c.byPm[k])}</span></div>`).join('');
function shBody(s,c){
  return `<div class="sums" style="margin:0">
    <div class="ln"><span>الرصيد الافتتاحي</span><span>${fmt(s.oc)}</span></div>
    <div class="ln"><span>عدد الفواتير</span><span>${c.n}</span></div>
    <div class="ln"><span>إجمالي المبيعات</span><span>${fmt(c.total)}</span></div>
    ${c.disc?`<div class="ln"><span>التخفيضات</span><span>${fmt(c.disc)}</span></div>`:''}
    ${pmRows(c)}
    ${c.debt?`<div class="ln"><span>بيع بالدين</span><span>${fmt(c.debt)}</span></div>`:''}
    ${c.debtIn?`<div class="ln"><span>تسديد ديون نقداً</span><span>+ ${fmt(c.debtIn)}</span></div>`:''}
    ${c.mvIn?`<div class="ln"><span>نقد مُدخل</span><span>+ ${fmt(c.mvIn)}</span></div>`:''}
    ${c.mvOut?`<div class="ln"><span>نقد مسحوب</span><span>− ${fmt(c.mvOut)}</span></div>`:''}
    ${c.exp?`<div class="ln"><span>مصاريف من الصندوق</span><span>− ${fmt(c.exp)}</span></div>`:''}
    ${c.rfCash?`<div class="ln"><span>مرتجعات نقدية</span><span>− ${fmt(c.rfCash)}</span></div>`:''}
    <div class="ln t"><span>النقد المتوقع</span><span>${fmt(c.expected)}</span></div>
    ${s.cl?`<div class="ln"><span>النقد المعدود</span><span>${fmt(s.cc)}</span></div><div class="ln" style="color:${s.df<0?'var(--brick)':'var(--em)'};font-weight:800"><span>الفرق</span><span>${s.df>0?'+':''}${fmt(s.df)}</span></div>`:''}
  </div>`;
}
PRO_A.shpanel=()=>{
  if(!CX)return;
  const s=curSh();if(!s)return can('shift')?shiftOpenDlg(CX,()=>{}):note('لا يوجد دوام مفتوح');
  const c=shCalc(s);
  dlg(dhead('الدوام — '+esc(s.cxn))+`<div class="db"><p class="muted sm" style="margin:0 0 10px">فُتح ${dt(s.ts)}${s.by?' · '+esc(s.by):''}</p>${shBody(s,c)}
    ${can('shift')?`<div class="df"><button class="btn out" data-act="shmv" data-a="in">+ إدخال نقد</button><button class="btn out" data-act="shmv" data-a="out">− سحب نقد</button></div>
    <div class="df"><button class="btn red" data-act="shclosedlg">إغلاق الدوام</button></div>`:''}</div>`);
};
PRO_A.shmv=t=>{
  dlg(dhead(t==='in'?'إدخال نقد إلى الصندوق':'سحب نقد من الصندوق')+`<div class="db">${fld('mv-v','المبلغ (دج)','','type="number" inputmode="decimal" min="0" step="any"')}${fld('mv-n','السبب','','autocomplete="off" placeholder="مثال: دفع لمورد / إيداع بنكي"')}
    <div class="df"><button class="btn" data-act="shmvsave" data-a="${t}">حفظ</button><button class="btn out" data-act="shpanel">رجوع</button></div></div>`);
  setTimeout(()=>{const f=$('mv-v');if(f)f.focus()},60);
};
PRO_A.shmvsave=t=>{
  const s=curSh(),v=money(parseFloat($('mv-v').value)||0);if(!s||!(v>0))return note('اكتب مبلغاً صحيحاً');
  s.mv.push({ts:Date.now(),t,v,n:$('mv-n').value.trim(),by:who()});audit(t==='in'?'إدخال نقد':'سحب نقد',fmt(v)+' · '+$('mv-n').value.trim());
  save();note('تم التسجيل');PRO_A.shpanel();
};
PRO_A.shclosedlg=()=>{
  const s=curSh();if(!s||!can('shift'))return;const c=shCalc(s);
  dlg(dhead('إغلاق الدوام')+`<div class="db"><div class="tile" style="margin-bottom:10px"><small>النقد المتوقع في الصندوق</small><b>${fmt(c.expected)}</b></div>
    ${fld('cl-v','النقد المعدود فعلياً (دج)','','type="number" inputmode="decimal" min="0" step="any" data-in="clv"')}
    <div id="cl-d" class="muted sm" style="min-height:24px;margin:-4px 0 8px"></div>${fld('cl-n','ملاحظة (اختياري)','','autocomplete="off"')}
    <div class="df"><button class="btn red" data-act="shclose">إغلاق الدوام</button><button class="btn out" data-act="shpanel">رجوع</button></div></div>`);
  setTimeout(()=>{const f=$('cl-v');if(f)f.focus()},60);
};
PRO_IN.clv=t=>{const s=curSh();if(!s)return;const d=money((parseFloat(t.value)||0)-shCalc(s).expected);
  $('cl-d').innerHTML=t.value===''?'':`<b style="color:${d<0?'var(--brick)':'var(--em)'}">الفرق: ${d>0?'+':''}${fmt(d)}</b>`};
PRO_A.shclose=()=>{
  const s=curSh();if(!s||!can('shift'))return;const v=$('cl-v').value;if(v==='')return note('اكتب النقد المعدود');
  const c=shCalc(s),cc=money(parseFloat(v)||0);
  s.cl=Date.now();s.cc=cc;s.ex=c.expected;s.df=money(cc-c.expected);s.nt=$('cl-n').value.trim();s.cb=who();
  audit('إغلاق دوام',s.cxn+' · فرق '+fmt(s.df));save();snapNow();
  if(typeof svAuto==='function')svAuto(true);
  renderAll();shiftReport(s.id,true);
  if(view==='sell')go('home');
};
function shRepHTML(s){
  const c=shCalc(s);
  return `<div class="inv screen"><div class="ih"><b>${esc(shopName())}</b><div>تقرير إغلاق الدوام (Z)</div></div>
    <div class="im"><span>الصندوق: ${esc(s.cxn)}</span><span>${s.by?'فتحه: '+esc(s.by):''}</span></div>
    <div class="im"><span>من ${dt(s.ts)}</span><span>${s.cl?'إلى '+dt(s.cl):'مفتوحة'}</span></div>${shBody(s,c).replace('class="sums"','class="sums" style="margin:0"')}
    ${s.nt?`<div class="ft">${esc(s.nt)}</div>`:''}${s.cb?`<div class="ft">أغلقه: ${esc(s.cb)}</div>`:''}</div>`;
}
function shiftReport(id,fresh){
  const s=S.sh.find(x=>x.id===id);if(!s)return;
  dlg(dhead(fresh?'تم إغلاق الدوام ✓':'تقرير الدوام')+`<div class="db"><div class="paper">${shRepHTML(s)}</div>
    <div class="df"><button class="btn" data-act="shprint" data-a="${s.id}">${ic('print')}طباعة</button>${fresh?`<button class="btn out" data-act="dlbk">${ic('down')}حفظ نسخة احتياطية</button>`:`<button class="btn out" data-act="shlist">رجوع</button>`}</div></div>`);
}
PRO_A.shprint=id=>{const s=S.sh.find(x=>x.id===id);if(s)printHTML(shRepHTML(s).replace('inv screen','inv t80'),'auto','3mm')};
PRO_A.shrep=id=>shiftReport(id,false);
PRO_A.shlist=()=>{
  const L=S.sh.slice().reverse().slice(0,80);
  dlg(dhead('الدوامات')+`<div class="db">${L.length?`<div class="list">${L.map(s=>{const c=shCalc(s);return `<button class="row click" data-act="shrep" data-a="${s.id}"><div class="n"><b>${esc(s.cxn)} ${s.cl?'':'<span class="tag debt">مفتوح</span>'}</b><small>${dt(s.ts)}${s.by?' · '+esc(s.by):''} · ${c.n} فاتورة</small></div><span class="${s.cl&&s.df<0?'tag low':'tag'}">${s.cl?(s.df===0?'مطابق':(s.df>0?'+':'')+fmt(s.df)):fmt(c.total)}</span></button>`}).join('')}</div>`:'<div class="empty"><b>لا توجد دوامات بعد</b>تُسجَّل عند فتح الصندوق للبيع.</div>'}</div>`);
};

/* ================= المصاريف ================= */
let exOff=0;
function rExp(){
  const d=new Date();d.setDate(1);d.setHours(0,0,0,0);d.setMonth(d.getMonth()+exOff);
  const from=+d,to=+new Date(d.getFullYear(),d.getMonth()+1,1);
  const list=S.ex.filter(e=>e.ts>=from&&e.ts<to).sort((a,b)=>b.ts-a.ts),tot=money(list.reduce((a,e)=>a+e.v,0)),by={};
  list.forEach(e=>by[e.cat]=money((by[e.cat]||0)+e.v));
  const ml=d.toLocaleDateString('ar-DZ',{month:'long',year:'numeric'});
  $('exps').innerHTML=`<div class="inrow" style="justify-content:space-between;align-items:center;margin-bottom:12px"><div class="seg"><button data-act="exmon" data-a="-1" aria-label="الشهر السابق">›</button><button disabled style="font-weight:800;color:var(--ink)">${esc(ml)}</button><button data-act="exmon" data-a="1" aria-label="الشهر التالي" ${exOff>=0?'disabled':''}>‹</button></div>
    ${can('expenses')?`<button class="btn" data-act="exadd">${ic('plus')}مصروف جديد</button>`:''}</div>
    <div class="tiles"><div class="tile warn"><small>إجمالي مصاريف الشهر</small><b>${fmt(tot)}</b></div><div class="tile"><small>عدد العمليات</small><b>${list.length}</b></div></div>
    ${Object.keys(by).length?`<div class="card"><div class="hd"><h3>حسب الفئة</h3></div>${Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="tp"><span class="nm">${esc(k)}</span><span class="tr"><i style="width:${Math.max(3,v/tot*100)}%"></i></span><b>${fmt(v)}</b></div>`).join('')}</div>`:''}
    ${list.length?`<div class="list">${list.map(e=>`<div class="row"><div class="n"><b>${esc(e.cat)} · ${fmt(e.v)}</b><small>${dt(e.ts)}${e.n?' · '+esc(e.n):''}${e.src==='drawer'?' · من الصندوق':''}${e.by?' · '+esc(e.by):''}</small></div>${can('expenses')?`<button class="iconbtn d" data-act="exdel" data-a="${e.id}" aria-label="حذف">${ic('trash')}</button>`:''}</div>`).join('')}</div>`
    :`<div class="empty"><b>لا توجد مصاريف في هذا الشهر</b>سجّل الكراء والكهرباء والأجور ليظهر لك الربح الصافي الحقيقي في التقارير.</div>`}`;
}
PRO_A.exmon=d=>{exOff=Math.min(0,exOff+(+d));rExp()};
PRO_A.exadd=()=>{
  if(!can('expenses'))return note('ليست لديك صلاحية المصاريف');
  const sh=curSh();
  dlg(dhead('مصروف جديد')+`<div class="db"><label class="field"><span>الفئة</span><select id="ex-c">${EXCATS.map(c=>`<option>${c}</option>`).join('')}</select></label>
    ${fld('ex-v','المبلغ (دج)','','type="number" inputmode="decimal" min="0" step="any"')}${fld('ex-d','التاريخ',todayStr(),'type="date"')}${fld('ex-n','ملاحظة','','autocomplete="off"')}
    <label class="field"><span>مصدر الدفع</span><select id="ex-s"><option value="other">خارج الصندوق (حساب بنكي / جيبي)</option>${sh?`<option value="drawer">من نقد الصندوق ${esc(sh.cxn)} (يُخصم من دوام الصندوق)</option>`:''}</select></label>
    <div class="df"><button class="btn" data-act="exsave">حفظ</button><button class="btn out" data-act="closedlg">إلغاء</button></div></div>`);
  setTimeout(()=>{const f=$('ex-v');if(f)f.focus()},60);
};
PRO_A.exsave=()=>{
  const v=money(parseFloat($('ex-v').value)||0);if(!(v>0))return note('اكتب المبلغ');
  const ds=$('ex-d').value||todayStr(),ts=ds===todayStr()?Date.now():+new Date(ds+'T12:00:00'),src=$('ex-s').value;
  const e={id:rnd(),ts,cat:$('ex-c').value,v,n:$('ex-n').value.trim(),by:who(),src,sh:src==='drawer'?shId():0,cx:CX||''};
  S.ex.push(e);audit('مصروف «'+e.cat+'»',fmt(v)+(e.n?' · '+e.n:''));save();closeDlg();renderAll();note('تم تسجيل المصروف');
};
PRO_A.exdel=id=>{
  if(!can('expenses'))return;const e=S.ex.find(x=>x.id===id);if(!e)return;
  const s=e.sh&&S.sh.find(x=>x.id===e.sh);if(s&&s.cl)return note('لا يمكن حذف مصروف دوام مغلق');
  if(!confirm('حذف مصروف «'+e.cat+'» بقيمة '+fmt(e.v)+'؟'))return;
  S.ex=S.ex.filter(x=>x!==e);audit('حذف مصروف',e.cat+' '+fmt(e.v));save();renderAll();
};

/* ================= المرتجعات ================= */
let RT=null;
const retLeft=l=>rq(l.q-(l.rq||0));
function retCalc(v){
  const k=v.sub>0?v.total/v.sub:1,r=v.tva?v.tva.r:0;let refund=0,cost=0;
  v.lines.forEach((l,i)=>{const q=RT.q[i]||0;refund+=l.pr*q*k;cost+=(l.c||0)*q});
  refund=money(refund);const ht=money(refund/(1+r/100));
  return {refund,profit:money(RT.re?ht-cost:ht)};
}
function openReturn(no){
  if(!can('returns'))return note('ليست لديك صلاحية المرتجعات');
  const v=S.i.find(x=>x.no===no);if(!v)return;
  const dA=v.cust&&S.d.find(x=>x.n===v.cust);
  RT={no,q:{},re:true};
  dlg(dhead('إرجاع من فاتورة #'+no)+`<div class="db">${v.lines.some(l=>retLeft(l)>0)?`<div class="list">${v.lines.map((l,i)=>retLeft(l)>0?`<div class="row prow" style="padding:8px 10px"><div class="n"><b>${esc(l.name)}</b><small>المتاح للإرجاع: ${retLeft(l)}${l.u?' '+l.u:''} × ${fmt(l.pr)}</small></div><input type="number" inputmode="decimal" step="any" min="0" max="${retLeft(l)}" data-in="rtq" data-a="${i}" placeholder="0" aria-label="كمية الإرجاع" style="width:92px;min-height:42px"></div>`:'').join('')}</div>
    <label class="chk" style="margin-top:10px"><input type="checkbox" id="rt-re" checked data-in="rtre"><span>أعد الكمية إلى المخزون (ألغِ التحديد إن كانت تالفة)</span></label>
    <label class="field"><span>طريقة الاسترداد</span><select id="rt-m"><option value="cash">إرجاع نقدي من الصندوق</option>${dA?'<option value="debt">خصم من دين الزبون «'+esc(v.cust)+'»</option>':''}</select></label>
    ${fld('rt-n','السبب (اختياري)','','autocomplete="off"')}
    <div class="tile" style="margin:6px 0 10px"><small>المبلغ المسترد</small><b id="rt-tot">0 دج</b></div>
    <div class="df"><button class="btn red" data-act="retsave">تأكيد الإرجاع</button><button class="btn out" data-act="closedlg">إلغاء</button></div>`:'<div class="empty"><b>أُرجعت كل بنود هذه الفاتورة</b></div><div class="df"><button class="btn out" data-act="closedlg">إغلاق</button></div>'}</div>`);
}
function retTot(){const v=S.i.find(x=>x.no===RT.no);if(v&&$('rt-tot'))$('rt-tot').textContent=fmt(retCalc(v).refund)}
PRO_IN.rtq=t=>{const v=S.i.find(x=>x.no===RT.no),l=v.lines[+t.dataset.a];let q=rq(parseFloat(t.value)||0);if(q>retLeft(l)){q=retLeft(l);t.value=q}RT.q[t.dataset.a]=q;retTot()};
PRO_IN.rtre=t=>{RT.re=t.checked;retTot()};
PRO_A.retopen=no=>openReturn(+no);
PRO_A.retsave=()=>{
  const v=S.i.find(x=>x.no===RT.no);if(!v||!can('returns'))return;
  if(!Object.values(RT.q).some(q=>q>0))return note('حدّد كمية للإرجاع');
  const c=retCalc(v),method=$('rt-m').value,dA=S.d.find(x=>x.n===v.cust);
  let cash=c.refund,viaDebt=0;
  if(method==='debt'&&dA){viaDebt=money(Math.min(c.refund,dA.v));cash=money(c.refund-viaDebt);dA.v=money(dA.v-viaDebt);if(dA.v<=0)S.d=S.d.filter(x=>x!==dA)}
  const lines=[];
  v.lines.forEach((l,i)=>{const q=RT.q[i]||0;if(q>0){l.rq=rq((l.rq||0)+q);if(RT.re){l.rs=rq((l.rs||0)+q);const p=find(l.id);if(p)p.qty=rq(p.qty+q)}lines.push({id:l.id,name:l.name,q,pr:l.pr,c:l.c||0,u:l.u||''})}});
  const rf={id:rnd(),ts:Date.now(),no:v.no,lines,total:c.refund,cash,viaDebt,method,re:RT.re,by:who(),sh:shId(),cx:CX||v.cx||'',cxn:cxName(CX)||v.cxn||'',n:$('rt-n').value.trim()};
  S.rf.push(rf);v.rt=money((v.rt||0)+c.refund);
  S.s.push({t:new Date().toDateString(),ts:rf.ts,v:-c.refund,g:-c.profit,no:v.no,ret:rf.id});
  if(!RT.re){const p=lines.reduce((a,l)=>a+l.q*l.c,0);S.wa.push({id:rnd(),ts:rf.ts,pid:0,name:'مرتجع تالف (فاتورة #'+v.no+')',q:1,c:money(p),r:'مرتجع تالف',by:who()})}
  audit('مرتجع من فاتورة #'+v.no,fmt(c.refund)+(RT.re?'':' · تالف')+' · '+(method==='debt'?'خصم من الدين':'نقداً'));
  save();closeDlg();renderAll();note('تم الإرجاع: '+fmt(c.refund));
};

/* ================= استلام البضاعة ================= */
let RC=null;
const rcTotal=()=>money(RC.rows.reduce((a,r)=>a+(parseFloat(r.q)||0)*(parseFloat(r.c)||0),0));
function rcRows(){
  $('rc-rows').innerHTML=RC.rows.map((r,i)=>`<div class="row" style="flex-wrap:wrap;gap:6px;padding:8px 10px">
    <select data-in="rcp" data-a="${i}" aria-label="المنتج" style="flex:1 1 100%"><option value="">— اختر السلعة —</option>${S.p.map(p=>`<option value="${p.id}" ${String(p.id)===String(r.id)?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
    <input type="number" inputmode="decimal" step="any" min="0" placeholder="الكمية" value="${esc(r.q)}" data-in="rcq" data-a="${i}" style="flex:1;min-width:80px">
    <input type="number" inputmode="decimal" step="any" min="0" placeholder="سعر الشراء" value="${esc(r.c)}" data-in="rcc" data-a="${i}" style="flex:1;min-width:90px">
    <input type="date" value="${esc(r.ex)}" data-in="rce" data-a="${i}" aria-label="انتهاء الصلاحية" style="flex:1 1 130px">
    ${RC.rows.length>1?`<button type="button" class="iconbtn d" data-act="rcdel" data-a="${i}" aria-label="حذف السطر">${ic('trash')}</button>`:''}</div>`).join('');
  rcSum();
}
function rcSum(){if($('rc-tot'))$('rc-tot').textContent=fmt(rcTotal())}
function openReceive(sid){
  if(!can('stockIn'))return note('ليست لديك صلاحية استلام البضاعة');
  if(!S.p.length)return note('أضف منتجات أولاً');
  RC={sp:sid||'',rows:[{id:'',q:'',c:'',ex:''}],pay:'credit',paid:''};
  dlg(dhead('استلام بضاعة')+`<div class="db"><label class="field"><span>المورد</span><select id="rc-sp" data-in="rcsp"><option value="">بدون مورد (شراء مباشر)</option>${S.sp.map(s=>`<option value="${s.id}" ${s.id===RC.sp?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
    <div id="rc-rows" class="list"></div><button type="button" class="btn out sm" style="margin-top:8px" data-act="rcadd">${ic('plus')}إضافة سلعة</button>
    <div class="tile" style="margin-top:12px"><small>إجمالي المشتريات</small><b id="rc-tot">0 دج</b></div>
    <label class="field" style="margin-top:12px"><span>طريقة الدفع</span><select id="rc-pay" data-in="rcpay"><option value="credit">بالدين (كامل المبلغ على المورد)</option><option value="drawer">مدفوع من نقد الصندوق</option><option value="other">مدفوع من خارج الصندوق</option></select></label>
    <div id="rc-paidw" hidden>${fld('rc-paid','المبلغ المدفوع الآن (اتركه فارغاً = الكل)','','type="number" inputmode="decimal" min="0" step="any" data-in="rcpaid"')}</div>
    <div class="df"><button class="btn" data-act="rcsave">تسجيل الاستلام</button><button class="btn out" data-act="closedlg">إلغاء</button></div></div>`);
  rcRows();
}
PRO_IN.rcsp=t=>{RC.sp=t.value};
PRO_IN.rcpay=t=>{RC.pay=t.value;$('rc-paidw').hidden=RC.pay==='credit'};
PRO_IN.rcpaid=t=>{RC.paid=t.value};
PRO_IN.rcp=t=>{const r=RC.rows[+t.dataset.a],p=find(+t.value);r.id=t.value;if(p&&!r.c)r.c=p.c||'';if(p&&p.sid&&!RC.sp){RC.sp=p.sid;$('rc-sp').value=p.sid}rcRows()};
PRO_IN.rcq=t=>{RC.rows[+t.dataset.a].q=t.value;rcSum()};
PRO_IN.rcc=t=>{RC.rows[+t.dataset.a].c=t.value;rcSum()};
PRO_IN.rce=t=>{RC.rows[+t.dataset.a].ex=t.value};
PRO_A.rcadd=()=>{RC.rows.push({id:'',q:'',c:'',ex:''});rcRows()};
PRO_A.rcdel=i=>{RC.rows.splice(+i,1);rcRows()};
PRO_A.receive=()=>openReceive();
PRO_A.rcsave=()=>{
  if(!can('stockIn'))return;
  const rows=RC.rows.filter(r=>r.id&&(parseFloat(r.q)||0)>0);
  if(!rows.length)return note('اختر سلعة واكتب الكمية');
  const total=rcTotal(),sp=S.sp.find(s=>s.id===RC.sp);
  let paid=RC.pay==='credit'?0:(RC.paid===''?total:Math.min(money(parseFloat(RC.paid)||0),total)),credit=money(total-paid);
  if(credit>0&&!sp)return note('اختر المورد لتسجيل المبلغ المتبقي عليه');
  if(RC.pay==='drawer'&&paid>0&&!curSh())return note('افتح دواماً للدفع من الصندوق');
  const lines=rows.map(r=>{const p=find(+r.id),q=rq(parseFloat(r.q)),c=money(parseFloat(r.c)||0);
    p.qty=rq(p.qty+q);if(c>0&&c!==p.c){audit('تغيّر سعر شراء «'+p.name+'»',(p.c||0)+'→'+c,p.id);p.c=c}if(r.ex)p.ex=r.ex;if(sp)p.sid=sp.id;
    return {id:p.id,name:p.name,q,c}});
  const pu={id:rnd(),ts:Date.now(),sp:sp?sp.id:'',spn:sp?sp.name:'',lines,total,paid,pm:RC.pay,by:who(),sh:RC.pay==='drawer'?shId():0};
  S.pu.push(pu);
  if(sp){sp.bal=money(sp.bal+credit);sp.log.push({ts:pu.ts,t:'buy',v:total,n:'استلام بضاعة'});if(paid>0)sp.log.push({ts:pu.ts,t:'pay',v:paid,n:'دفع عند الاستلام'});if(sp.bal<0)sp.bal=0}
  if(RC.pay==='drawer'&&paid>0){const s=curSh();if(s)s.mv.push({ts:pu.ts,t:'out',v:paid,n:'شراء من '+(pu.spn||'مورد'),by:who()})}
  audit('استلام بضاعة',lines.length+' سلعة · '+fmt(total)+(sp?' · '+sp.name:''));
  save();closeDlg();renderAll();note('تم الاستلام وتحديث المخزون');
};
/* قائمة الطلب للمواد الناقصة */
let ORD={};
function ordItems(){return S.p.filter(p=>p.qty<=p.min&&(p.min>0||p.qty<=0)).map(p=>({p,q:ORD[p.id]!==undefined?ORD[p.id]:Math.max(isDec(p)?1:1,Math.ceil((p.min||1)*2-p.qty))}))}
function ordText(sid){
  const it=ordItems().filter(x=>(x.p.sid||'')===sid&&x.q>0),sp=S.sp.find(s=>s.id===sid);
  return 'طلبية من '+shopName()+(sp?' إلى '+sp.name:'')+'\n'+it.map(x=>'- '+x.p.name+': '+x.q+(x.p.u&&x.p.u!=='قطعة'?' '+x.p.u:'')).join('\n');
}
PRO_A.orderlist=()=>{
  ORD={};const it=ordItems();
  const groups={};it.forEach(x=>{const k=x.p.sid||'';(groups[k]=groups[k]||[]).push(x)});
  dlg(dhead('قائمة الطلب')+`<div class="db">${it.length?Object.keys(groups).map(k=>{const sp=S.sp.find(s=>s.id===k);return `<h3 style="margin:10px 0 6px">${sp?esc(sp.name):'بدون مورد محدد'}</h3><div class="list">${groups[k].map(x=>`<div class="row prow" style="padding:8px 10px">${avp(x.p)}<div class="n"><b>${esc(x.p.name)}</b><small>المتوفر: ${qf(x.p,x.p.qty)} · الحد: ${x.p.min||0}</small></div><input type="number" inputmode="decimal" step="any" min="0" value="${x.q}" data-in="ordq" data-a="${x.p.id}" aria-label="الكمية المطلوبة" style="width:86px;min-height:42px"></div>`).join('')}</div>
      <div class="df"><button class="btn out sm" data-act="ordcopy" data-a="${k}">نسخ</button>${sp&&sp.phone?`<button class="btn sm" data-act="ordwa" data-a="${k}">واتساب</button>`:''}</div>`}).join(''):'<div class="empty"><b>لا توجد مواد ناقصة</b>كل المنتجات فوق حدّ التنبيه.</div>'}</div>`);
};
PRO_IN.ordq=t=>{ORD[t.dataset.a]=parseFloat(t.value)||0};
PRO_A.ordcopy=k=>copy(ordText(k),'تم نسخ الطلبية');
PRO_A.ordwa=k=>{const sp=S.sp.find(s=>s.id===k);if(sp)window.open('https://wa.me/'+waNum(sp.phone)+'?text='+encodeURIComponent(ordText(k)),'_blank')};
function waNum(ph){let d=String(ph||'').replace(/[^\d]/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='213'+d.slice(1);return d}

/* ================= الزبائن والديون ================= */
const custOf=n=>S.cu.find(c=>c.n===n);
const custLimit=n=>(custOf(n)||{}).lim||0;
function ensureCust(n){if(n&&!custOf(n))S.cu.push({id:rnd(),n,ph:'',lim:0,nt:''})}
function custNames(){return [...new Set(S.cu.map(c=>c.n).concat(S.d.map(d=>d.n)))]}
let DQ='';
function rDebt2(){
  const sum=money(S.d.reduce((s,d)=>s+d.v,0)),over=S.d.filter(d=>custLimit(d.n)>0&&d.v>custLimit(d.n)).length;
  if(!$('dq')){
    $('debts').innerHTML=`<div id="dtiles"></div><div class="inrow" style="margin-bottom:12px"><label class="search"><svg class="ic"><use href="#i-search"/></svg><input id="dq" type="search" placeholder="ابحث عن زبون" data-in="dq" autocomplete="off" value="${esc(DQ)}"></label><button class="btn" data-act="custnew">${ic('plus')}زبون</button></div><div id="dlist"></div><div id="dlast"></div>`;
  }
  $('dtiles').innerHTML=`<div class="tiles"><div class="tile"><small>الإجمالي عند الزبائن</small><b>${fmt(sum)}</b></div><div class="tile"><small>عدد الزبائن المدينين</small><b>${S.d.length}</b></div>${over?`<div class="tile warn"><small>تجاوزوا حدّ الدين</small><b>${over}</b></div>`:''}</div>`;
  const q=DQ.trim().toLowerCase();
  const names=custNames().filter(n=>!q||n.toLowerCase().includes(q)||(custOf(n)&&String(custOf(n).ph).includes(q))).sort((a,b)=>((S.d.find(x=>x.n===b)||{v:0}).v)-((S.d.find(x=>x.n===a)||{v:0}).v));
  $('dlist').innerHTML=names.length?`<div class="list">${names.map(n=>{const d=S.d.find(x=>x.n===n),c=custOf(n)||{},lim=c.lim||0;
    return `<button class="row click" data-act="custopen" data-a="${esc(n)}">${av(n)}<div class="n"><b>${esc(n)}</b><small>${c.ph?esc(c.ph):'بدون هاتف'}${lim?' · الحد '+fmt(lim):''}</small></div><span class="tag ${d?(lim&&d.v>lim?'low':'debt'):''}">${d?'عليه '+fmt(d.v):'لا دين'}</span></button>`}).join('')}</div>`
    :`<div class="empty"><b>${custNames().length?'لا توجد نتيجة':'لا يوجد زبائن بعد'}</b>${custNames().length?'':'تُضاف الأسماء هنا عند البيع بالدين، أو اضغط «زبون» لإضافة زبون مباشرة.'}</div>`;
  const last=S.pl.slice(-5).reverse();
  $('dlast').innerHTML=last.length&&!q?`<h3 style="margin-top:20px">آخر التسديدات</h3><div class="list">${last.map(p=>`<div class="row"><div class="n"><b>${esc(p.n)}</b><small>${dt(p.ts)}${p.pm&&p.pm!=='cash'?' · '+(PAYM[p.pm]||''):''}</small></div><b>${fmt(p.v)}</b></div>`).join('')}</div>`:'';
}
PRO_IN.dq=t=>{DQ=t.value;rDebt2()};
PRO_A.custnew=()=>openCustForm('');
PRO_A.custopen=n=>openCust(n);
function stmtRows(n){
  const rows=[];
  S.i.forEach(v=>{if(v.cust===n&&dueOf(v)>0)rows.push({ts:v.ts,t:'فاتورة #'+v.no,d:dueOf(v)})});
  S.pl.forEach(p=>{if(p.n===n)rows.push({ts:p.ts,t:'تسديد'+(p.pm&&p.pm!=='cash'?' ('+(PAYM[p.pm]||'')+')':''),d:-p.v})});
  S.rf.forEach(r=>{const v=S.i.find(x=>x.no===r.no);if(v&&v.cust===n&&r.viaDebt>0)rows.push({ts:r.ts,t:'مرتجع فاتورة #'+r.no,d:-r.viaDebt})});
  rows.sort((a,b)=>a.ts-b.ts);const bal=(S.d.find(x=>x.n===n)||{v:0}).v,sum=money(rows.reduce((a,r)=>a+r.d,0)),open=money(bal-sum);
  let run=open;return {open,rows:rows.map(r=>{run=money(run+r.d);return Object.assign({run},r)}),bal};
}
function stmtText(n){
  const s=stmtRows(n);
  return [shopName()+' — كشف حساب «'+n+'»',dt(Date.now()),'----------'].concat(s.open?['رصيد سابق: '+fmt(s.open)]:[],s.rows.slice(-25).map(r=>dt(r.ts)+' | '+r.t+' | '+(r.d>0?'+':'')+fmt(r.d)+' | '+fmt(r.run)),['----------','الرصيد المستحق: '+fmt(s.bal)]).join('\n');
}
function openCust(n){
  const c=custOf(n)||{},s=stmtRows(n),lim=c.lim||0;
  dlg(dhead(esc(n))+`<div class="db"><div class="tiles"><div class="tile ${s.bal?'warn':''}"><small>المستحق عليه</small><b>${fmt(s.bal)}</b></div><div class="tile"><small>حدّ الدين</small><b>${lim?fmt(lim):'بلا حد'}</b></div></div>
    ${c.ph?`<p class="muted sm" dir="ltr" style="text-align:end;margin:0 0 8px">${esc(c.ph)}</p>`:''}
    ${can('debt')&&s.bal>0?`<div class="payrow" style="margin-bottom:10px"><input id="cp-v" type="number" inputmode="decimal" min="0" step="any" placeholder="مبلغ التسديد" style="flex:1"><select id="cp-m" aria-label="طريقة التسديد" style="max-width:150px">${pmOpts('cash')}</select><button class="btn sm" data-act="custpay" data-a="${esc(n)}">تسديد</button></div>
      <button class="btn out sm" data-act="custall" data-a="${esc(n)}" style="margin-bottom:10px">تسديد الكل (${fmt(s.bal)})</button>`:''}
    <div class="df" style="margin-top:0"><button class="btn out sm" data-act="custshare" data-a="${esc(n)}">${ic('share')}مشاركة الكشف</button>${c.ph&&s.bal>0?`<button class="btn sm" data-act="custrem" data-a="${esc(n)}">تذكير واتساب</button>`:''}
      <button class="btn out sm" data-act="custedit" data-a="${esc(n)}">${ic('edit')}تعديل</button></div>
    <h3 style="margin-top:16px">كشف الحساب</h3>${s.rows.length?`<div class="list">${s.open?`<div class="row"><div class="n"><b>رصيد سابق</b></div><b>${fmt(s.open)}</b></div>`:''}${s.rows.slice(-40).reverse().map(r=>`<div class="row"><div class="n"><b>${esc(r.t)}</b><small>${dt(r.ts)}</small></div><div class="end"><b style="color:${r.d>0?'var(--brick)':'var(--em)'}">${r.d>0?'+':'−'} ${fmt(Math.abs(r.d))}</b><br><small class="muted">الرصيد ${fmt(r.run)}</small></div></div>`).join('')}</div>`:'<div class="empty" style="padding:14px">لا توجد عمليات.</div>'}</div>`);
}
PRO_A.custpay=n=>{
  if(!can('debt'))return;const d=S.d.find(x=>x.n===n);if(!d)return;
  const v=money(Math.min(parseFloat($('cp-v').value)||0,d.v));if(!(v>0))return note('اكتب مبلغ التسديد');
  payCust(d,v,$('cp-m').value);
};
PRO_A.custall=n=>{if(!can('debt'))return;const d=S.d.find(x=>x.n===n);if(d)payCust(d,d.v,($('cp-m')||{value:'cash'}).value)};
function payCust(d,v,pm){
  d.v=money(d.v-v);S.pl.push({ts:Date.now(),n:d.n,v,pm,sh:shId(),by:who()});
  const nm=d.n;if(d.v<=0)S.d=S.d.filter(x=>x!==d);
  audit('تسديد دين',nm+' · '+fmt(v)+' · '+(PAYM[pm]||''));save();renderAll();openCust(nm);note('تم تسجيل التسديد');
}
PRO_A.custshare=async n=>{const t=stmtText(n);try{if(navigator.share){await navigator.share({text:t});return}}catch(e){if(e.name==='AbortError')return}copy(t,'تم نسخ كشف الحساب')};
PRO_A.custrem=n=>{const c=custOf(n),d=S.d.find(x=>x.n===n);if(!c||!c.ph||!d)return;
  const m='السلام عليكم '+n+'، تذكير ودّي من '+shopName()+': المبلغ المستحق عليكم '+fmt(d.v)+'. شكراً لكم.';
  window.open('https://wa.me/'+waNum(c.ph)+'?text='+encodeURIComponent(m),'_blank');audit('تذكير بدين',n)};
PRO_A.custedit=n=>openCustForm(n);
function openCustForm(n){
  const c=n?(custOf(n)||{n,ph:'',lim:0,nt:''}):{n:'',ph:'',lim:0,nt:''};
  dlg(dhead(n?'تعديل الزبون':'زبون جديد')+`<div class="db">${fld('cu-n','الاسم',c.n,'autocomplete="off"')}${fld('cu-p','الهاتف (لواتساب والتذكير)',c.ph||'','type="tel" inputmode="tel" autocomplete="off" dir="ltr"')}${fld('cu-l','حدّ الدين (0 = بلا حد)',c.lim||'','type="number" inputmode="decimal" min="0" step="any"')}${fld('cu-t','ملاحظة',c.nt||'','autocomplete="off"')}
    <div class="df"><button class="btn" data-act="custsave" data-a="${esc(n||'')}">حفظ</button><button class="btn out" data-act="${n?'custopen':'closedlg'}" data-a="${esc(n||'')}">إلغاء</button></div></div>`);
}
PRO_A.custsave=old=>{
  const n=$('cu-n').value.trim();if(!n)return note('اكتب الاسم');
  if(n!==old&&custNames().includes(n))return note('هذا الزبون موجود');
  let c=custOf(old);
  if(!c){c={id:rnd(),n:old||n,ph:'',lim:0,nt:''};S.cu.push(c)}
  if(old&&n!==old){S.i.forEach(v=>{if(v.cust===old)v.cust=n});S.pl.forEach(p=>{if(p.n===old)p.n=n});const d=S.d.find(x=>x.n===old);if(d)d.n=n;c.n=n}
  c.n=n;c.ph=$('cu-p').value.trim();c.lim=money(parseFloat($('cu-l').value)||0);c.nt=$('cu-t').value.trim();
  audit('زبون «'+n+'»','حدّ '+c.lim);save();closeDlg();renderAll();note('تم الحفظ');
};

/* ================= تعليق الفواتير ================= */
const heldHere=()=>S.hd.filter(h=>h.cx===CX);
function holdCart(){
  const ids=Object.keys(cart);if(!ids.length)return note('الفاتورة فارغة');if(!CX)return;
  S.hd.push({id:rnd(),cx:CX,ts:Date.now(),by:who(),label:$('who').value.trim(),items:Object.assign({},cart),px:Object.assign({},cartPx),who:$('who').value,disc:$('disc').value,tier:TIER,pm:PM,paid:PAID,debt:payDebt});
  Object.keys(cart).forEach(k=>delete cart[k]);clrPx();SEL=0;$('disc').value='';$('who').value='';payDebt=false;TIER='r';PM='cash';PAID='';cartOpen=false;setPay();
  save();renderAll();note('عُلّقت الفاتورة. تجدها في «المعلّقة»');
}
function resumeHeld(id){
  const h=S.hd.find(x=>x.id===id);if(!h)return;
  if(Object.keys(cart).length)holdCart();
  S.hd=S.hd.filter(x=>x!==h);
  Object.keys(cart).forEach(k=>delete cart[k]);Object.assign(cart,h.items);clrPx();Object.assign(cartPx,h.px||{});SEL=0;
  $('disc').value=h.disc||'';$('who').value=h.who||'';payDebt=!!h.debt;TIER=h.tier||'r';PM=h.pm||'cash';PAID=h.paid||'';setPay();
  Object.keys(cart).forEach(k=>{if(!find(+k))delete cart[k]});
  save();closeDlg();cartOpen=true;renderAll();
}
PRO_A.hold=()=>holdCart();
PRO_A.held=()=>{
  const L=heldHere();
  dlg(dhead('الفواتير المعلّقة')+`<div class="db">${L.length?`<div class="list">${L.map(h=>{const n=Object.keys(h.items).length,t=money(Object.keys(h.items).reduce((a,k)=>{const p=find(+k);return a+(p?pp(p)*h.items[k]:0)},0));
    return `<div class="row"><div class="n"><b>${h.label?esc(h.label):'فاتورة معلّقة'}</b><small>${dt(h.ts)} · ${n} منتج · ${fmt(t)}</small></div><button class="btn sm" data-act="heldgo" data-a="${h.id}">استئناف</button><button class="iconbtn d" data-act="helddel" data-a="${h.id}" aria-label="حذف">${ic('trash')}</button></div>`}).join('')}</div>`:'<div class="empty"><b>لا توجد فواتير معلّقة</b>اضغط «تعليق» في الفاتورة لإيقافها مؤقتاً وخدمة زبون آخر.</div>'}</div>`);
};
PRO_A.heldgo=id=>resumeHeld(id);
PRO_A.helddel=id=>{if(!confirm('حذف هذه الفاتورة المعلّقة؟'))return;S.hd=S.hd.filter(h=>h.id!==id);save();PRO_A.held();renderAll()};
PRO_A.tier=v=>{TIER=v;rList();rCart()};
PRO_IN.pm=t=>{PM=t.value};
PRO_IN.paid=t=>{PAID=t.value};

/* ================= إتمام البيع ================= */
function checkout2(){
  if(!can('sell'))return note('ليست لديك صلاحية إتمام البيع');
  if(!CX)return note('اختر الصندوق أولاً');
  if(shiftNeeded()){if(can('shift'))return shiftOpenDlg(CX,()=>{});return note('الدوام مغلق: اطلب من المسؤول فتحه')}
  const c=cartCalc();
  if(!c.ids.length)return note('الفاتورة فارغة');
  const cust=$('who').value.trim();
  const paid=payDebt?money(Math.min(Math.max(parseFloat(PAID)||0,0),c.total)):c.total,due=money(c.total-paid);
  if(due>0&&!cust)return note('اكتب اسم الزبون للبيع بالدين');
  if(due>0){
    const lim=custLimit(cust),cur=(S.d.find(x=>x.n===cust)||{v:0}).v;
    if(lim>0&&cur+due>lim){
      if(CU&&!isFull(CU))return note('تجاوز حدّ دين الزبون ('+fmt(lim)+'). تحتاج موافقة المسؤول.');
      if(!confirm('الدين سيتجاوز حدّ الزبون ('+fmt(lim)+'). متابعة؟'))return;
      audit('تجاوز حدّ الدين',cust+' · '+fmt(cur+due));
    }
  }
  const lines=c.ids.map(id=>{const p=find(id);return {id,name:p.name,q:cart[id],pr:lp(p),c:p.c||0,u:p.u&&p.u!=='قطعة'?p.u:''}});
  const gross=rq2(lines.reduce((s,l)=>s+(l.pr-l.c)*l.q,0));
  lines.forEach(l=>{const p=find(l.id);p.qty=rq(p.qty-l.q);if(cartPx[l.id]!=null&&l.pr!==pp(p))audit('بيع بسعر معدّل «'+p.name+'»',pp(p)+'→'+l.pr,p.id)});
  const inc=S.cfg.tvaInc==='1';
  const inv={no:S.n++,cx:CX,cxn:cxName(CX),sh:shId(),by:who(),ts:Date.now(),lines,sub:c.sub,disc:c.disc,total:c.total,profit:rq2(gross-c.disc-(c.r&&inc?c.tva:0)),
    debt:due>0,due,paid,pm:PM,tier:TIER,tva:c.r?{r:c.r,v:c.tva,inc}:null,cust:cust||''};
  S.i.push(inv);
  S.s.push({t:new Date().toDateString(),ts:inv.ts,v:inv.total,g:inv.profit,no:inv.no});
  if(due>0){ensureCust(cust);const d=S.d.find(x=>x.n===cust);if(d)d.v=money(d.v+due);else S.d.push({n:cust,v:due})}
  if(inv.disc)audit('تخفيض على فاتورة #'+inv.no,fmt(inv.disc));
  Object.keys(cart).forEach(k=>delete cart[k]);clrPx();SEL=0;
  $('disc').value='';$('who').value='';payDebt=false;TIER='r';PM='cash';PAID='';cartOpen=false;setPay();
  save();renderAll();showInv(inv.no,true);if(typeof sellBurst==='function')sellBurst(inv.total);
}
