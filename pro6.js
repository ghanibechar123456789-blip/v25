'use strict';
/* دفتر المحل — شاشة البيع: خانات سريعة للسلع بدون باركود + لوحة أرقام (prix / qte / rms) */
let NP='';
const npOpen=()=>{let v=null;try{v=localStorage.getItem('dm_np')}catch(e){}return v===null?matchMedia('(min-width:900px)').matches:v==='1'};
function qkRender(){
  const box=$('qk');if(!box)return;
  const L=S.p.filter(p=>p.qk);
  $('pos').hidden=!(L.length||can('prodManage'));
  box.innerHTML=L.length?L.map(p=>{const n=cart[p.id],out=p.qty<=0;
    return `<button class="qkt ${out?'out':''} ${SEL===p.id?'sel':''}" data-act="add" data-a="${p.id}" ${out?'disabled':''}>${avp(p)}<span class="nm">${esc(p.name)}</span><span class="pr">${fmt(pp(p))}</span>${n?`<span class="bd">${n}</span>`:''}</button>`}).join('')
    :(can('prodManage')?'<div class="muted sm">لا توجد خانات بعد. اضغط «تعديل الخانات» لاختيار السلع التي تظهر هنا.</div>':'');
  npSync();
}
function npSync(){
  const d=$('np-d');if(!d)return;
  d.textContent=NP||'0';
  const p=SEL&&cart[SEL]?find(SEL):null,l=$('np-sel');
  l.textContent=p?(p.name+' · '+qf(p,cart[SEL])+' × '+fmt(lp(p))):'اختر سلعة من الفاتورة أو الخانات ثم اكتب رقماً';
  $('npw').classList.toggle('shut',!npOpen());
  const t=$('np-tg');if(t)t.setAttribute('aria-pressed',String(npOpen()));
}
function npApply(mode){
  const v=parseFloat(NP);
  if(mode==='rms'){
    if(!can('discount'))return note('ليست لديك صلاحية التخفيض');
    if(!(v>=0))return note('اكتب مبلغ التخفيض');
    $('disc').value=v>0?v:'';
  }else{
    const p=SEL&&cart[SEL]?find(SEL):null;
    if(!p)return note('اختر سلعة من الفاتورة أولاً');
    if(!(v>=0))return note(mode==='qte'?'اكتب الكمية':'اكتب السعر');
    if(mode==='qte'){
      const n=isDec(p)?rq(v):Math.round(v);
      if(n<=0)delete cart[SEL];
      else{if(n>p.qty)note('لا توجد كمية أكثر في المخزون');cart[SEL]=Math.min(n,p.qty)}
    }else{
      if(!can('prodPrice')&&!can('discount'))return note('ليست لديك صلاحية تعديل السعر');
      cartPx[SEL]=v;
    }
  }
  NP='';rList();rCart();
}
Object.assign(PRO_A,{
  np:k=>{
    if(k==='C')NP='';else if(k==='B')NP=NP.slice(0,-1);
    else if(k==='.'){if(!NP.includes('.'))NP=(NP||'0')+'.'}
    else if(NP.length<9)NP=(NP==='0'?'':NP)+k;
    npSync();
  },
  npa:m=>npApply(m),
  nptg:()=>{try{localStorage.setItem('dm_np',npOpen()?'0':'1')}catch(e){}npSync()},
  qkedit:()=>{
    if(!can('prodManage'))return note('ليست لديك صلاحية');
    const L=S.p.slice().sort((a,b)=>(!!a.bc)-(!!b.bc)||a.name.localeCompare(b.name,'ar'));
    dlg(dhead('خانات البيع السريع')+`<div class="db"><p class="muted sm">حدّد السلع التي تظهر كخانات أمام البائع (مناسبة للسلع بدون باركود كالخبز والبيض). الضغط عليها يضيفها للفاتورة.</p>
      ${L.length?L.map(p=>`<label class="chk pm"><input type="checkbox" data-chg="qktog" data-a="${p.id}" ${p.qk?'checked':''}><span>${esc(p.name)}${p.bc?'':' <small class="muted">· بدون باركود</small>'}</span></label>`).join(''):'<div class="empty">أضف سلعاً أولاً من تبويب «السلع».</div>'}
      <div class="df"><button class="btn" data-act="closedlg">تم</button></div></div>`);
  },
  qktog:(id,el)=>{if(!can('prodManage'))return;const p=find(+id);if(!p)return;p.qk=!!el.checked;audit((p.qk?'إضافة':'إزالة')+' خانة بيع سريع «'+p.name+'»','',p.id);save();qkRender()}
});
