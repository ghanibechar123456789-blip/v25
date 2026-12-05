'use strict';
/* دفتر المحل — إضافة سريعة للمخزون بالباركود: إن وُجدت السلعة تُعدَّل (تُضاف الكمية)، وإلا تُنشأ سلعة جديدة */
let QA={p:null,bc:''};
const qaCan=()=>can('prodManage')||can('prodStock')||can('stockIn');
function qaOpen(){
  if(!qaCan())return note('ليست لديك صلاحية إضافة سلع للمخزون');
  QA={p:null,bc:''};
  dlg(dhead('إضافة سلعة للمخزون')+`<div class="db">
    <label class="field"><span>الباركود <small class="muted">(امسحه بالكاميرا أو بقارئ الباركود، أو اكتبه ثم Enter. اتركه فارغاً لسلعة بدون باركود)</small></span>
      <div class="inrow"><input id="qa-bc" inputmode="numeric" autocomplete="off" data-chg="qalook">
      <button type="button" class="btn out" data-act="scan" data-a="qa-bc" aria-label="مسح">${ic('scan')}</button>
      <button type="button" class="btn" data-act="qago">تحقق</button></div></label>
    <div id="qa-body"></div></div>`);
  qaBody(false);setTimeout(()=>{const f=$('qa-bc');if(f)f.focus()},50);
}
function qaLook(){
  const bc=($('qa-bc').value||'').trim();QA.bc=bc;
  QA.p=bc?(S.p.find(x=>x.bc&&String(x.bc)===bc)||null):null;
  qaBody(true);
}
function qaBody(checked){
  const el=$('qa-body');if(!el)return;
  const p=QA.p,bc=QA.bc,dP=can('prodPrice')?'':' disabled';
  if(!checked){el.innerHTML='<p class="muted sm">امسح باركود السلعة أو اكتبه للتحقق مما إذا كانت موجودة في المخزون.</p>';return}
  const dec=p&&DECU.includes(p.u||'');
  if(p){
    el.innerHTML=`<div class="tile" style="margin:8px 0"><small>✅ سلعة موجودة — ستُضاف الكمية إلى المخزون</small><b>${esc(p.name)}</b>
      <small>المخزون الحالي: ${qf(p,p.qty)}</small></div>
      ${fld('qa-q','الكمية المشتراة (تُضاف إلى المخزون)','', 'type="number" inputmode="decimal" step="'+(dec?'any':'1')+'" min="0" placeholder="مثال: 12"')}
      <div class="two">${fld('qa-c','سعر الشراء (دج)',p.c||'','type="number" inputmode="decimal" min="0" step="any"'+dP)}${fld('qa-p','سعر البيع (دج)',p.price,'type="number" inputmode="decimal" min="0" step="any"'+dP)}</div>
      <div class="df"><button class="btn" data-act="qasave">حفظ وإضافة الكمية</button><button class="btn out" data-act="qanext">سلعة أخرى</button></div>`;
    setTimeout(()=>{const f=$('qa-q');if(f)f.focus()},30);
  }else{
    if(!can('prodManage')){el.innerHTML='<div class="tile warn" style="margin:8px 0"><b>سلعة غير موجودة</b><small>ليست لديك صلاحية إضافة سلع جديدة.</small></div>';return}
    el.innerHTML=`<div class="tile" style="margin:8px 0"><small>🆕 ${bc?'سلعة جديدة بالباركود '+esc(bc):'سلعة جديدة بدون باركود'} — أدخل بياناتها</small></div>
      ${fld('qa-n','اسم السلعة','','autocomplete="off"')}
      <div class="two">${fld('qa-c','سعر الشراء (دج)','','type="number" inputmode="decimal" min="0" step="any"'+dP)}${fld('qa-p','سعر البيع (دج)','','type="number" inputmode="decimal" min="0" step="any"'+dP)}</div>
      ${fld('qa-q','الكمية','','type="number" inputmode="decimal" step="any" min="0" placeholder="مثال: 24"')}
      <div class="df"><button class="btn" data-act="qasave">حفظ السلعة</button><button class="btn out" data-act="qanext">إلغاء</button></div>`;
    setTimeout(()=>{const f=$('qa-n');if(f)f.focus()},30);
  }
}
function qaSave(){
  if(!QA.p&&QA.bc===''&&!$('qa-n'))return note('تحقق من الباركود أولاً');
  const q=parseFloat($('qa-q').value)||0,c=parseFloat($('qa-c').value),pr=parseFloat($('qa-p').value);
  if(QA.p){
    if(!can('prodStock')&&!can('stockIn'))return note('ليست لديك صلاحية تعديل الكمية');
    const p=find(QA.p.id);if(!p)return;
    if(!(q>0))return note('اكتب الكمية المشتراة');
    const add=DECU.includes(p.u||'')?rq(q):Math.round(q),old=p.qty,ch=['الكمية '+old+'→'+rq(old+add)];
    p.qty=rq(old+add);
    if(can('prodPrice')){
      if(c>=0&&c!==(p.c||0)){ch.push('سعر الشراء '+(p.c||0)+'→'+c);p.c=c}
      if(pr>=0&&pr!==p.price){ch.push('سعر البيع '+p.price+'→'+pr);p.price=pr}
    }
    audit('إضافة كمية «'+p.name+'»',ch.join('، '),p.id);
    save();renderAll();note('تمت إضافة '+add+' إلى «'+p.name+'» — المخزون الآن '+p.qty);
  }else{
    if(!can('prodManage'))return note('ليست لديك صلاحية إضافة سلع جديدة');
    const name=($('qa-n').value||'').trim();
    if(!name)return note('اكتب اسم السلعة');
    if(!(pr>=0))return note('اكتب سعر البيع');
    if(QA.bc&&S.p.some(x=>String(x.bc)===QA.bc))return note('هذا الباركود مستعمل لسلعة أخرى');
    if(!QA.bc&&S.p.some(x=>!x.bc&&x.name.trim().toLowerCase()===name.toLowerCase()))return note('توجد سلعة بدون باركود بهذا الاسم. عدّلها من القائمة.');
    const np={id:Date.now(),ic:sugIc(name),name,price:pr,c:can('prodPrice')&&c>0?c:0,qty:Math.round(Math.max(0,q)*1000)/1000,min:0,bc:QA.bc,u:'قطعة',cat:'',pw:0,po:0,pe:'',ex:'',sid:''};
    np.qty=Math.round(np.qty);
    S.p.push(np);audit('إضافة منتج «'+name+'»','سعر '+pr+' · كمية '+np.qty,np.id);
    save();renderAll();note('تمت إضافة «'+name+'» إلى المخزون');
  }
  qaNext();
}
function qaNext(){QA={p:null,bc:''};const f=$('qa-bc');if(f){f.value='';f.focus()}qaBody(false)}
Object.assign(PRO_A,{qaopen:qaOpen,qago:qaLook,qalook:qaLook,qasave:qaSave,qanext:qaNext});
/* قارئ الباركود (لوحة المفاتيح) ينهي بـ Enter */
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target&&e.target.id==='qa-bc'){e.preventDefault();qaLook()}
});
