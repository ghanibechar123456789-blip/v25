'use strict';
/* دفتر المحل — مزايا احترافية: جرد، تالف، استلام بضاعة، مرتجعات، دوامات، مصاريف، تقارير، تصدير */
const PRO_A={},PRO_IN={};
const money=n=>Math.round(Number(n||0)*100)/100;

/* ---------- جرد المخزون ---------- */
let STC={};
function openStocktake(){
  if(!can('prodStock'))return note('ليست لديك صلاحية تعديل المخزون');
  STC={};
  dlg(dhead('جرد المخزون')+`<div class="db"><p class="muted sm" style="margin:0 0 8px">اكتب الكمية الفعلية التي عددتها. اترك الخانة فارغة للمنتج الذي لم تعدّه. تُسجَّل الفروقات.</p>
    <input id="st-q" type="search" placeholder="ابحث عن منتج" data-in="stq" autocomplete="off"><div id="st-rows" class="list" style="margin-top:10px;max-height:46dvh;overflow:auto"></div>
    <div class="df"><button class="btn" data-act="stapply">تطبيق الجرد</button><button class="btn out" data-act="closedlg">إلغاء</button></div></div>`);
  stRows();
}
function stRows(){
  const q=($('st-q')||{value:''}).value.trim().toLowerCase();
  $('st-rows').innerHTML=S.p.filter(p=>!q||p.name.toLowerCase().includes(q)).map(p=>{
    const v=STC[p.id],d=v===undefined||v===''?null:rq(parseFloat(v)-p.qty);
    return `<div class="row prow" style="padding:8px 10px">${avp(p)}<div class="n"><b>${esc(p.name)}</b><small>المسجّل: ${qf(p,p.qty)}${d!==null&&d!==0?` · <span style="color:var(--brick);font-weight:800">${d>0?'+':''}${d}</span>`:''}</small></div><input class="stin" type="number" inputmode="decimal" step="any" min="0" value="${v===undefined?'':v}" data-in="stc" data-a="${p.id}" aria-label="الكمية الفعلية" style="width:92px;min-height:42px"></div>`}).join('')||'<div class="empty">لا توجد منتجات</div>';
}
PRO_IN.stq=()=>{const ae=document.activeElement;stRows();};
PRO_IN.stc=t=>{STC[t.dataset.a]=t.value;};
PRO_A.stocktake=()=>openStocktake();
PRO_A.stapply=()=>{
  if(!can('prodStock'))return;
  const rows=[];
  Object.keys(STC).forEach(id=>{
    const v=STC[id];if(v===''||v===undefined)return;const p=find(+id),n=parseFloat(v);if(!p||!(n>=0))return;
    const d=rq(n-p.qty);if(d!==0)rows.push({id:p.id,name:p.name,exp:p.qty,cnt:rq(n),c:p.c||0});
  });
  const counted=Object.values(STC).filter(v=>v!==''&&v!==undefined).length;
  if(!counted)return note('لم تُدخل أي كمية');
  if(rows.length&&!confirm('سيتم تعديل كمية '+rows.length+' منتج حسب الجرد. متابعة؟'))return;
  const loss=money(rows.reduce((a,r)=>a+(r.cnt<r.exp?(r.exp-r.cnt)*r.c:0),0));
  rows.forEach(r=>{const p=find(r.id);p.qty=r.cnt;audit('جرد «'+r.name+'»',r.exp+' → '+r.cnt,r.id)});
  S.st.push({id:rnd(),ts:Date.now(),by:CU?CU.name:'',n:counted,rows,loss});
  audit('جرد المخزون',counted+' منتج، '+rows.length+' فرق، نقص '+loss);save();closeDlg();renderAll();
  note(rows.length?'تم الجرد: '+rows.length+' فرق · قيمة النقص '+fmt(loss):'تم الجرد: لا توجد فروقات ✓');
};

/* ---------- التالف ---------- */
const WREASONS=['انتهاء الصلاحية','كسر / تلف','سرقة / ضياع','استهلاك شخصي','أخرى'];
PRO_A.waste=id=>{
  if(!can('prodStock'))return;const p=find(+id);if(!p)return;
  dlg(dhead('تسجيل تالف — '+esc(p.name))+`<div class="db"><p class="muted sm" style="margin:0 0 8px">المتوفر: ${qf(p,p.qty)}</p>
    ${fld('w-q','الكمية التالفة','','type="number" inputmode="decimal" step="any" min="0"')}
    <label class="field"><span>السبب</span><select id="w-r">${WREASONS.map(r=>`<option>${r}</option>`).join('')}</select></label>
    <div class="df"><button class="btn" data-act="wsave" data-a="${p.id}">تسجيل</button><button class="btn out" data-act="closedlg">إلغاء</button></div></div>`);
  setTimeout(()=>{const f=$('w-q');if(f)f.focus()},50);
};
PRO_A.wsave=id=>{
  const p=find(+id),q=parseFloat($('w-q').value);
  if(!p||!(q>0))return note('اكتب كمية صحيحة');if(q>p.qty)return note('أكبر من المتوفر ('+qf(p,p.qty)+')');
  p.qty=rq(p.qty-q);const w={id:rnd(),ts:Date.now(),pid:p.id,name:p.name,q,c:p.c||0,r:$('w-r').value,by:CU?CU.name:''};
  S.wa.push(w);audit('تالف «'+p.name+'»',q+' · '+w.r+' · قيمة '+fmt(q*w.c),p.id);save();closeDlg();renderAll();note('تم تسجيل التالف');
};
PRO_A.wastelog=()=>{
  const tot=money(S.wa.reduce((a,w)=>a+w.q*w.c,0));
  dlg(dhead('سجل التالف')+`<div class="db"><div class="tiles" style="grid-template-columns:1fr"><div class="tile warn"><small>قيمة التالف (بسعر الشراء)</small><b>${fmt(tot)}</b></div></div>
    ${S.wa.length?`<div class="list">${S.wa.slice(-60).reverse().map(w=>`<div class="row"><div class="n"><b>${esc(w.name)}</b><small>${dt(w.ts)} · ${esc(w.r)}${w.by?' · '+esc(w.by):''}</small></div><b>${w.q}</b></div>`).join('')}</div>`:'<div class="empty">لا يوجد تالف مسجّل</div>'}</div>`);
};
