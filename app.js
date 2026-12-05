'use strict';
/* دفتر المحل — v2. البيانات تُحفظ في الجهاز (localStorage) بالمفتاح dm، وبنفس صيغة النسخة الأولى {p,d,s} مع حقول إضافية. */
const $=id=>document.getElementById(id);
const DEF={shop:'',phone:'',addr:'',foot:'شكراً لزيارتكم',paper:'80',theme:'light',lb:0,al:'0',tva:'0',tvaInc:'1',nif:'',rc:'',nis:'',ai:'',shiftReq:'1'};
const VIEWS=['home','sell','prod','inv','debt','sup','exp','rep','set'];

/* ---------- الحالة ---------- */
function norm(o){
  o=o&&typeof o==='object'?o:{};
  o.p=Array.isArray(o.p)?o.p:[];o.d=Array.isArray(o.d)?o.d:[];o.s=Array.isArray(o.s)?o.s:[];
  o.sp=Array.isArray(o.sp)?o.sp:[];o.cx=Array.isArray(o.cx)&&o.cx.length?o.cx:[{id:'c1',name:'الصندوق 1'}];o.lg=Array.isArray(o.lg)?o.lg:[];o.ex=Array.isArray(o.ex)?o.ex:[];o.rf=Array.isArray(o.rf)?o.rf:[];o.pu=Array.isArray(o.pu)?o.pu:[];o.sh=Array.isArray(o.sh)?o.sh:[];o.cu=Array.isArray(o.cu)?o.cu:[];o.wa=Array.isArray(o.wa)?o.wa:[];o.st=Array.isArray(o.st)?o.st:[];o.hd=Array.isArray(o.hd)?o.hd:[];o.us=Array.isArray(o.us)?o.us:[];o.us.forEach(u=>{if(u.role!=='owner'){u.role='staff';if(!Array.isArray(u.perms))u.perms=['sell','inv','debt','shift'];if(!u._v3){u._v3=1;if(u.perms.includes('sell')&&!u.perms.includes('shift'))u.perms.push('shift')}}});o.i=Array.isArray(o.i)?o.i:[];o.pl=Array.isArray(o.pl)?o.pl:[];
  o.n=o.n||(o.i.length?Math.max(...o.i.map(x=>x.no||0))+1:1);
  o.cfg=Object.assign({},DEF,o.cfg);
  return o;
}
let S;try{S=rdKey('dm')}catch(e){}
S=norm(S);
const AK='dm_accts',SK='dm_ok',LK='dm_last';
let ACC=[],AUTH=null,DK='dm',CU=null;
const PERMS=[
 ['sell','إتمام عمليات البيع'],['discount','منح تخفيض على الفاتورة'],['inv','عرض الفواتير'],['cancel','إلغاء الفواتير'],['debt','الديون وتسديدها'],
 ['prodView','عرض المنتجات والمخزون'],['prodPrice','تعديل أسعار البيع والشراء'],['prodStock','تعديل الكمية في المخزون'],
 ['prodManage','إضافة المنتجات وحذفها وتعديل أسمائها وباركودها'],['sup','الموردون (عرض وتسجيل المشتريات والدفعات)'],['stockIn','استلام البضاعة وقائمة الطلب'],['returns','المرتجعات'],['shift','فتح وإغلاق الدوام وحركات النقد'],['expenses','المصاريف'],['audit','سجل العمليات'],['rep','التقارير والأرباح'],['set','الإعدادات والنسخ الاحتياطي'],['users','إدارة المستخدمين والصلاحيات']];
const PRESETS=[
 {id:'cashier',n:'بائع',d:'بيع وفواتير وديون وفتح الدوام',p:['sell','inv','debt','shift']},
 {id:'stock',n:'بائع + مخزون',d:'بيع، وتعديل الأسعار والكمية',p:['sell','discount','inv','debt','shift','prodView','prodPrice','prodStock','stockIn']}];
/* المستخدم «كامل الصلاحيات» (role=owner) يملك كل صلاحية تُضاف مستقبلاً تلقائياً */
const isFull=u=>!!u&&u.role==='owner';
const can=k=>!CU||isFull(CU)||(CU.perms||[]).includes(k);
const userCx=u=>{if(!u||isFull(u))return null;const ids=u.cxs||[];if(!ids.length)return null;const n=S.cx.filter(c=>ids.includes(c.id)).map(c=>c.name);return n.length?n:null};
const userLabel=u=>{if(isFull(u))return 'كامل الصلاحيات';const s=(u.perms||[]).slice().sort().join();const m=PRESETS.find(x=>x.p.slice().sort().join()===s);const cx=userCx(u);return (m?m.n:'صلاحيات مخصّصة')+(cx?' · '+cx.join('، '):'')};
const VIEWPERM={prod:'prodView',inv:'inv',debt:'debt',sup:'sup',exp:'expenses',rep:'rep',set:'set'};
const CARTS={};let CX=null;
const cxName=id=>(S.cx.find(x=>x.id===id)||{}).name||'';
const cxAllowed=()=>{const ids=userCx(CU)?(CU.cxs||[]):null;return ids?S.cx.filter(c=>ids.includes(c.id)):S.cx};
function stashCart(){if(!CX)return;CARTS[CX]={items:Object.assign({},cart),px:Object.assign({},cartPx),disc:$('disc').value,who:$('who').value,debt:payDebt,tier:TIER,pm:PM,paid:PAID}}
function setCx(id){stashCart();CX=id;try{sessionStorage.setItem('dm_cx',id)}catch(e){}const s=CARTS[id]||{items:{},disc:'',who:'',debt:false,tier:'r',pm:'cash',paid:''};Object.keys(cart).forEach(k=>delete cart[k]);Object.assign(cart,s.items);clrPx();Object.assign(cartPx,s.px||{});SEL=0;$('disc').value=s.disc;$('who').value=s.who;payDebt=s.debt;TIER=s.tier||'r';PM=s.pm||'cash';PAID=s.paid||'';setPay()}
try{ACC=JSON.parse(localStorage.getItem(AK))||[]}catch(e){}
if(!ACC.length){try{const o=JSON.parse(localStorage.getItem('dm_auth'));if(o&&o.id){ACC=[Object.assign({},o,{k:'dm'})];localStorage.setItem(AK,JSON.stringify(ACC))}}catch(e){}}
const saveAcc=()=>localStorage.setItem(AK,JSON.stringify(ACC));
const cart={},cartPx={};let SEL=0;const lp=p=>cartPx[p.id]!=null?cartPx[p.id]:pp(p),clrPx=()=>Object.keys(cartPx).forEach(k=>delete cartPx[k]);
let TIER='r',PM='cash',PAID='';
const UNITS=['قطعة','كغ','غ','لتر','متر','علبة','كيس','صندوق','طبق','حزمة'],DECU=['كغ','غ','لتر','متر'];
const rq=n=>Math.round(n*1000)/1000,rq2=n=>Math.round(n*100)/100;
const isDec=p=>DECU.includes(p.u);
const qf=(p,n)=>rq(n)+(p.u&&p.u!=='قطعة'?' '+p.u:'');
const promoOn=p=>p.po>0&&(!p.pe||dayKey(Date.now())<=p.pe);
const pp=p=>promoOn(p)?p.po:(TIER==='w'&&p.pw>0?p.pw:p.price);
const exSt=p=>{if(!p.ex||!(p.qty>0))return '';const d=Math.floor((new Date(p.ex+'T23:59:59')-Date.now())/864e5);return d<0?'exp':d<=30?'soon':''};
let sf='all',view='home',payDebt=false,pf='all',cartOpen=false,range='7',repTable=false,invLimit=60,lastInv=null;

let saveFail=false;
function save(){
  S._t=Date.now();const js=JSON.stringify(S);let ok=false;
  try{localStorage.setItem(DK,js);ok=true}catch(e){}
  const ok2=idbPut(DK,js);
  if(ok||ok2){saveFail=false;snapMaybe(js)}
  else{if(!saveFail)note('تعذّر حفظ البيانات: مساحة المتصفح ممتلئة. احفظ نسخة احتياطية الآن.');saveFail=true}
}

/* ---------- أدوات ---------- */
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(Math.round(Number(n||0)*100)/100).toLocaleString('en-US')+' دج';
const find=id=>S.p.find(p=>p.id===id);
const ic=(n,c)=>`<svg class="ic ${c||''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const pad=n=>String(n).padStart(2,'0');
const ICMAP=[['زيتون','🫒'],['بيض','🥚'],['خبز','🍞'],['كسرة','🫓'],['مطلوع','🫓'],['حليب','🥛'],['جبن','🧀'],['زبدة','🧈'],['عسل','🍯'],['مربى','🍓'],['ماء','💧'],['عصير','🧃'],['قهوة','☕'],['شاي','🍵'],['سكر','🍬'],['ملح','🧂'],['زيت','🫗'],['دقيق','🌾'],['سميد','🌾'],['أرز','🍚'],['رز','🍚'],['معكرونة','🍝'],['مكرونة','🍝'],['طماطم','🍅'],['بطاطا','🥔'],['بصل','🧅'],['ثوم','🧄'],['جزر','🥕'],['ليمون','🍋'],['موز','🍌'],['تفاح','🍎'],['برتقال','🍊'],['عنب','🍇'],['فراولة','🍓'],['بطيخ','🍉'],['دلاع','🍉'],['تمر','🌴'],['فلفل','🌶️'],['خس','🥬'],['سلاطة','🥬'],['خيار','🥒'],['دجاج','🍗'],['لحم','🥩'],['سمك','🐟'],['سردين','🐟'],['بسكويت','🍪'],['شوكولا','🍫'],['حلوى','🍬'],['صابون','🧼'],['معجون','🪥'],['مسحوق','🧺'],['منظف','🧴'],['جافيل','🧴'],['شامبو','🧴'],['ورق','🧻'],['مشروب','🥤'],['صودا','🥤'],['غاز','🔥'],['بطارية','🔋'],['مصباح','💡'],['قلم','✏️'],['دفتر','📓'],['حفاض','👶'],['رضاعة','🍼'],['مصبرات','🥫'],['طماطم معلبة','🥫'],['فول','🥫'],['فول سوداني','🥜'],['كاوكاو','🥜'],['فشار','🍿']];
const sugIc=n=>{n=String(n||'');for(const [k,e] of ICMAP)if(n.includes(k))return e;return ''};
const icOf=p=>p.ic||sugIc(p.name);
const ICONS='🥚 🍞 🥖 🫓 🥐 🥛 🧀 🧈 🍯 🍳 🥓 🍗 🥩 🐟 🍚 🍝 🌾 🥔 🍅 🧅 🧄 🥕 🥬 🥒 🌶️ 🍋 🍌 🍎 🍊 🍇 🍉 🍓 🍐 🥭 🍍 🫒 🥜 🌴 🍬 🍫 🍪 🍩 🧂 🫗 🥫 🧃 🥤 ☕ 🍵 💧 🧼 🧴 🧺 🧻 🪥 🧽 🔋 💡 ✏️ 📓 🔥 👶 🍼 🛒 📦 🏷️ 🧊 🍿'.split(' ');
const PRESET=[['🥚','بيض'],['🍞','خبز'],['🫓','كسرة'],['🥖','باقيت'],['🥔','بطاطا'],['🍅','طماطم'],['🧅','بصل'],['🥕','جزر'],['🍋','ليمون'],['🍌','موز'],['🍎','تفاح'],['🍊','برتقال'],['🥬','سلاطة'],['🌶️','فلفل'],['🍗','دجاج'],['🥩','لحم'],['🐟','سمك'],['🧈','زبدة'],['🥛','حليب كيس']];
const hue=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
const avp=p=>{const e=icOf(p);return e?`<span class="av em" aria-hidden="true">${e}</span>`:av(p.name)};
const av=n=>{n=String(n||'').trim();if(n.length>3&&n.startsWith('ال'))n=n.slice(2);return `<span class="av" style="--h:${hue(n)}" aria-hidden="true">${esc([...n][0]||'؟')}</span>`};
const dayKey=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const saleTs=s=>s.ts||Date.parse(s.t)||0;
const dt=ts=>new Date(ts).toLocaleString('ar-DZ',{dateStyle:'short',timeStyle:'short'});
const shopName=()=>S.cfg.shop||'دفتر المحل';
function note(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(note.t);note.t=setTimeout(()=>e.classList.remove('on'),2800)}
function copy(t,msg){
  const fb=()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();note(ok?(msg||'تم النسخ'):'تعذّر النسخ')};
  try{navigator.clipboard.writeText(t).then(()=>note(msg||'تم النسخ'),fb)}catch(e){fb()}
}
function dlg(html){const d=$('dlg');d.innerHTML=html;if(!d.open)d.showModal()}
function closeDlg(){const d=$('dlg');if(d.open)d.close()}
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg'))closeDlg()});
const dhead=t=>`<div class="dh"><h2>${t}</h2><button class="iconbtn" data-act="closedlg" aria-label="إغلاق">${ic('x')}</button></div>`;

/* ---------- باركود Code 128 (النوع B) ---------- */
const C128=('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
/* Code 128 مضغوط: الأرقام فقط تُرمَّز بالنوع C (رقمان في كل رمز) فيقصر الباركود وتعرض خطوطه */
function code128(text){
  text=String(text||'');
  if(!text||/[^\x20-\x7e]/.test(text))return '';
  const vals=[];
  if(/^\d{4,}$/.test(text)){
    let i=0;
    if(text.length%2){vals.push(104,text.charCodeAt(0)-32,99);i=1}else vals.push(105);
    for(;i<text.length;i+=2)vals.push(+text.slice(i,i+2));
  }else{vals.push(104);[...text].forEach(ch=>vals.push(ch.charCodeAt(0)-32))}
  let sum=vals[0];for(let i=1;i<vals.length;i++)sum+=vals[i]*i;
  vals.push(sum%103,106);
  let x=10,bars='';
  vals.forEach(v=>{const p=C128[v];for(let k=0;k<p.length;k++){const w=+p[k];if(k%2===0)bars+=`<rect x="${x}" y="0" width="${w}" height="60"/>`;x+=w}});
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x+10} 60" preserveAspectRatio="none" shape-rendering="crispEdges" fill="#000" role="img" aria-label="باركود ${esc(text)}">${bars}</svg>`;
}
/* EAN-13 / EAN-8: أقصر وأسهل قراءة بالكاميرا (113 وحدة بدل 198) */
const EAN_L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const EAN_R=EAN_L.map(c=>[...c].map(b=>b==='1'?'0':'1').join(''));
const EAN_G=EAN_R.map(c=>[...c].reverse().join(''));
const EAN_P=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const eanOK=c=>{
  c=String(c||'');
  if(/^\d{13}$/.test(c)){let s=0;for(let i=0;i<12;i++)s+=(+c[i])*(i%2?3:1);return(10-s%10)%10===+c[12]}
  if(/^\d{8}$/.test(c)){let s=0;for(let i=0;i<7;i++)s+=(+c[i])*(i%2?1:3);return(10-s%10)%10===+c[7]}
  return false;
};
function eanSVG(c){
  let bits;
  if(c.length===13){
    const par=EAN_P[+c[0]];bits='101';
    for(let i=0;i<6;i++)bits+=(par[i]==='L'?EAN_L:EAN_G)[+c[i+1]];
    bits+='01010';for(let i=7;i<13;i++)bits+=EAN_R[+c[i]];bits+='101';
  }else{
    bits='101';for(let i=0;i<4;i++)bits+=EAN_L[+c[i]];bits+='01010';for(let i=4;i<8;i++)bits+=EAN_R[+c[i]];bits+='101';
  }
  const q=10;let r='',i=0;
  while(i<bits.length){if(bits[i]==='1'){let j=i;while(bits[j]==='1')j++;r+=`<rect x="${q+i}" y="0" width="${j-i}" height="60"/>`;i=j}else i++}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${bits.length+2*q} 60" preserveAspectRatio="none" shape-rendering="crispEdges" fill="#000" role="img" aria-label="باركود ${esc(c)}">${r}</svg>`;
}
const barSVG=t=>eanOK(t)?eanSVG(String(t)):code128(t);
function genCode(){
  let c;
  do{
    let d='20';for(let i=0;i<10;i++)d+=Math.floor(Math.random()*10);
    let s=0;for(let i=0;i<12;i++)s+=(+d[i])*(i%2?3:1);
    c=d+((10-s%10)%10);
  }while(S.p.some(p=>p.bc===c));
  return c;
}

/* ---------- التنقل ---------- */
function go(v){
  if(!VIEWS.includes(v))v='home';
  if(VIEWPERM[v]&&!can(VIEWPERM[v]))v='home';
  if(v==='sell'&&!can('sell'))v='home';
  let pick=false,needOpen=false;
  if(v==='sell'&&CX&&!cxAllowed().some(x=>x.id===CX)){stashCart();Object.keys(cart).forEach(k=>delete cart[k]);clrPx();CX=null}
  if(v==='sell'&&!CX){const al=cxAllowed(),sc=sessionStorage.getItem('dm_cx');if(!al.length){v='home';setTimeout(()=>note('لا يوجد صندوق مسموح لك. اطلب من المسؤول تحديده'),50)}else if(al.some(x=>x.id===sc))setCx(sc);else if(al.length===1)setCx(al[0].id);else{v='home';pick=true}}
  if(v==='sell'&&shiftNeeded()){if(can('shift')){v='home';needOpen=true}else{v='home';setTimeout(()=>note('الدوام مغلق: اطلب من المسؤول فتحه'),50)}}
  view=v;cartOpen=false;document.body.dataset.view=v;
  document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('.nav .nb').forEach(b=>{if(b.dataset.a===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  try{history.replaceState(null,'','#'+v)}catch(e){}
  renderAll();window.scrollTo(0,0);
  if(v==='sell'&&matchMedia('(min-width:900px)').matches)$('q').focus();
  if(pick)openCxPick();
  if(needOpen)shiftOpenDlg(CX,()=>go('sell'));
}

/* ---------- البيع ---------- */
function cats(){return [...new Set(S.p.map(p=>p.cat).filter(Boolean))].sort()}
function topIds(){const from=Date.now()-30*864e5,m={};S.i.forEach(v=>{if(v.ts>=from)v.lines.forEach(l=>{m[l.id]=(m[l.id]||0)+l.pr*l.q})});return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>+x[0])}
function rList(){
  const qv=$('q').value.trim().toLowerCase();
  const chips=[['all','الكل'],['top','⭐ الأكثر بيعاً'],['nobc','🥚 بدون باركود']].concat(cats().map(c=>['cat:'+c,c]));
  if(!chips.some(x=>x[0]===sf))sf='all';
  $('sf-chips').innerHTML=chips.map(x=>`<button class="chip" data-act="sf" data-a="${esc(x[0])}" aria-pressed="${x[0]===sf}">${esc(x[1])}</button>`).join('');
  const top=sf==='top'?topIds():null;
  const list=S.p.filter(p=>(!qv||p.name.toLowerCase().includes(qv)||(p.bc&&String(p.bc).includes(qv))||(p.cat&&p.cat.toLowerCase().includes(qv)))&&(sf==='all'||(top&&top.includes(p.id))||(sf==='nobc'&&!p.bc)||sf==='cat:'+p.cat));
  if(top)list.sort((a,b)=>top.indexOf(a.id)-top.indexOf(b.id));else list.sort((a,b)=>(b.qty>0)-(a.qty>0));
  $('plist').innerHTML=list.length?list.map(p=>{
    const out=p.qty<=0,low=!out&&p.qty<=p.min,n=cart[p.id],es=exSt(p);
    return `<button class="pt ${out?'out':''}" data-act="add" data-a="${p.id}" ${out?'disabled':''}>
      ${avp(p)}<span class="nm">${esc(p.name)}</span><span class="pr">${fmt(pp(p))}${promoOn(p)?` <s>${fmt(p.price)}</s>`:''}${p.u&&p.u!=='قطعة'?`<small>/${esc(p.u)}</small>`:''}</span>
      <span class="st ${low||es==='exp'?'low':''}">${out?'نفد من المخزون':(es==='exp'?'منتهي الصلاحية · ':es==='soon'?'⏳ ':low?'قليل · ':'')+'المتبقي '+qf(p,p.qty)}</span>${n?`<span class="bd">${n}</span>`:''}</button>`}).join('')
    :`<div class="empty"><b>${S.p.length?'لا توجد نتيجة':'لا توجد منتجات بعد'}</b>${S.p.length?'جرّب اسماً آخر أو امسح الباركود.':'أضف أول منتج من تبويب «السلع» ثم ارجع هنا لتبيع.'}</div>`;
}
function cartCalc(){
  const ids=Object.keys(cart).map(Number).filter(id=>find(id));
  Object.keys(cartPx).forEach(k=>{if(!(k in cart))delete cartPx[k]});
  const sub=rq2(ids.reduce((s,id)=>s+lp(find(id))*cart[id],0));
  const disc=can('discount')?Math.min(Math.max(parseFloat($('disc').value)||0,0),sub):0;
  const net=rq2(sub-disc),r=parseFloat(S.cfg.tva)||0,inc=S.cfg.tvaInc==='1';
  let tva=0,total=net;
  if(r>0){if(inc)tva=rq2(net-net/(1+r/100));else{tva=rq2(net*r/100);total=rq2(net+tva)}}
  return {ids,sub,disc,net,tva,r,total,count:rq(ids.reduce((s,id)=>s+cart[id],0))};
}
function rCart(){
  const c=cartCalc();
  $('r-no').textContent='#'+S.n;
  $('cart').innerHTML=c.ids.length?c.ids.map(id=>{const p=find(id);return `<div class="cl ${SEL===id?'sel':''}"><span class="nm" data-act="selc" data-a="${id}">${icOf(p)?icOf(p)+' ':''}${esc(p.name)}</span><span class="tt">${fmt(rq2(lp(p)*cart[id]))}</span>
    <span class="sub">${fmt(lp(p))} ${p.u&&p.u!=='قطعة'?'لكل '+p.u:'للقطعة'}${cartPx[id]!=null?' · سعر معدّل':promoOn(p)?' · عرض':(TIER==='w'&&p.pw>0?' · جملة':'')}</span>
    <span class="qty"><button data-act="dec" data-a="${id}" aria-label="إنقاص">−</button><input type="number" inputmode="decimal" step="${isDec(p)?'any':'1'}" min="0" value="${cart[id]}" data-chg="setc" data-a="${id}" aria-label="الكمية"><button data-act="inc" data-a="${id}" aria-label="زيادة">+</button></span></div>`}).join('')
    :'<div class="cart-empty">اضغط على منتج لإضافته إلى الفاتورة.</div>';
  $('r-sub').textContent=fmt(c.sub);$('r-tot').textContent=fmt(c.total);
  $('r-tvaw').hidden=!c.r;$('r-tva').textContent=(S.cfg.tvaInc==='1'?'(مشمولة) ':'+ ')+fmt(c.tva);$('r-tvat').textContent='ضريبة TVA '+c.r+'%';
  document.querySelectorAll('[data-act=tier]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.a===TIER)));
  $('tierw').hidden=!S.p.some(p=>p.pw>0);
  $('pm').value=PM;if(document.activeElement!==$('paid'))$('paid').value=PAID;$('paidw').hidden=!payDebt;
  $('hold-n').textContent=heldHere().length||'';$('held-b').hidden=!heldHere().length;
  $('cb-n').textContent='عرض الفاتورة · '+c.count+' قطعة';$('cb-t').textContent=fmt(c.total);
  $('cartbar').hidden=!c.ids.length||cartOpen||view!=='sell';
  $('bdrop').hidden=!cartOpen;
  $('receipt').classList.toggle('open',cartOpen);
  if(typeof qkRender==='function')qkRender();
  if(typeof auraSet==='function')auraSet();
  $('custs').innerHTML=custNames().map(n=>`<option value="${esc(n)}">`).join('');
}
function addCart(id){
  const p=find(id);if(!p)return;
  const n=Math.min(rq((cart[id]||0)+1),p.qty);
  if(n<=(cart[id]||0))return note('لا توجد كمية أكثر في المخزون');
  cart[id]=n;SEL=id;rList();rCart();
}
function chg(id,d){
  const p=find(id);if(!p)return;if(isDec(p))d*=0.5;const n=rq((cart[id]||0)+d);SEL=id;
  if(n<=0)delete cart[id];else if(n<=p.qty)cart[id]=n;else note('لا توجد كمية أكثر في المخزون');
  rList();rCart();
}
function byCode(c){
  c=String(c).trim();if(!c)return false;
  const p=findBc(c);
  if(p){addCart(p.id);$('q').value='';rList();return true}
  note('لا يوجد منتج بهذا الباركود');return false;
}
function checkout(){return checkout2()}
function setPay(){
  document.querySelectorAll('[data-act=pay]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.a==='debt')===payDebt)));
  $('whow').hidden=!payDebt;if($('paidw'))$('paidw').hidden=!payDebt;
}

/* ---------- المنتجات ---------- */
function rProd(){
  const qv=$('pq').value.trim().toLowerCase();
  const low=S.p.filter(p=>p.qty>0&&p.qty<=p.min),out=S.p.filter(p=>p.qty<=0);
  const val=S.p.reduce((a,p)=>a+p.qty*(p.c||0),0),seeCost=can('prodPrice')||can('rep');
  $('p-tiles').innerHTML=`<div class="tile"><small>عدد المنتجات</small><b>${S.p.length}</b></div>
    ${seeCost?`<div class="tile"><small>قيمة المخزون (بسعر الشراء)</small><b>${fmt(val)}</b></div>`:''}
    <div class="tile ${low.length?'warn':''}"><small>قاربت على النفاد</small><b>${low.length}</b></div>
    <div class="tile ${out.length?'warn':''}"><small>نفدت</small><b>${out.length}</b></div>`;
  document.querySelectorAll('[data-act=pf]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.a===pf)));
  const list=S.p.filter(p=>(!qv||p.name.toLowerCase().includes(qv)||(p.bc&&String(p.bc).includes(qv))||(p.cat&&p.cat.toLowerCase().includes(qv)))&&(pf==='all'||(pf==='low'&&p.qty>0&&p.qty<=p.min)||(pf==='out'&&p.qty<=0)||(pf==='exp'&&exSt(p))));
  $('stock').innerHTML=list.length?list.map(p=>`<div class="row prow">${avp(p)}<div class="n"><b>${esc(p.name)}</b>
    <small>${fmt(p.price)}${p.c&&seeCost?' · الشراء '+fmt(p.c):''}${p.cat?' · '+esc(p.cat):''}${p.bc?' · '+esc(p.bc):' · بدون باركود'}${p.pw?' · جملة '+fmt(p.pw):''}${promoOn(p)?' · عرض '+fmt(p.po):''}</small></div>
    ${exSt(p)?`<span class="tag low">${exSt(p)==='exp'?'منتهي الصلاحية':'ينتهي '+p.ex}</span>`:''}<span class="tag ${p.qty<=p.min?'low':''}">${p.qty<=0?'نفد':qf(p,p.qty)+' في المخزون'}</span>
    <div class="acts">${can('prodPrice')||can('prodStock')||can('prodManage')?`<button class="iconbtn" data-act="editp" data-a="${p.id}" aria-label="تعديل">${ic('edit')}</button>`:''}
    ${can('prodStock')?`<button class="iconbtn" data-act="waste" data-a="${p.id}" aria-label="تسجيل تالف">${ic('down')}</button>`:''}
    ${can('prodManage')?`<button class="iconbtn" data-act="lbl" data-a="${p.id}" aria-label="طباعة ملصقات الباركود">${ic('bars')}</button>
    <button class="iconbtn d" data-act="delp" data-a="${p.id}" aria-label="حذف">${ic('trash')}</button>`:''}</div></div>`).join('')
    :`<div class="empty"><b>${S.p.length?'لا توجد نتيجة':'لا توجد منتجات بعد'}</b>${S.p.length?'غيّر البحث أو التصفية.':'اضغط «منتج جديد» لتضيف أول منتج.'}</div>`;
}
function fld(id,label,val,attrs){return `<label class="field"><span>${label}</span><input id="${id}" value="${esc(val)}" ${attrs||''}></label>`}
function openProd(id){
  if(!id&&!can('prodManage'))return note('ليست لديك صلاحية إضافة منتجات');
  const p=id?find(id):{name:'',price:'',c:'',qty:'',min:'',bc:''};
  const dM=can('prodManage')?'':' disabled',dP=can('prodPrice')?'':' disabled',dS=can('prodStock')?'':' disabled';
  dlg(dhead(id?'تعديل المنتج':'منتج جديد')+`<div class="db">
    ${id?'':`<div class="presets" aria-label="منتجات شائعة بدون باركود">${PRESET.map((x,i)=>`<button type="button" class="chip" data-act="preset" data-a="${i}">${x[0]} ${x[1]}</button>`).join('')}</div>`}
    ${fld('f-name','اسم المنتج',p.name,'autocomplete="off" data-in="icn"'+dM)}
    <div class="field"><span>الشكل (يظهر على بطاقة المنتج)</span><div class="icopick"><button type="button" class="icoprev" id="ico-prev" data-act="icotog" aria-label="اختيار شكل">${icOf(p)||'＋'}</button><input type="hidden" id="f-ic" value="${esc(p.ic||'')}"><span class="muted sm">يُقترح تلقائياً من الاسم، أو اضغط لاختيار شكل آخر.</span></div>
      <div class="icogrid" id="ico-grid" hidden>${ICONS.map(e=>`<button type="button" data-act="ico" data-a="${e}">${e}</button>`).join('')}</div></div>
    <div class="two">${fld('f-price','سعر البيع (دج)',p.price,'type="number" inputmode="decimal" min="0"'+dP)}${fld('f-cost','سعر الشراء (لحساب الربح)',p.c||'','type="number" inputmode="decimal" min="0"'+dP)}</div>
    <div class="two">${fld('f-pw','سعر الجملة (اختياري)',p.pw||'','type="number" inputmode="decimal" min="0"'+dP)}${fld('f-po','سعر العرض (اختياري)',p.po||'','type="number" inputmode="decimal" min="0"'+dP)}</div>
    <div class="two">${fld('f-pe','نهاية العرض',p.pe||'','type="date"'+dP)}${fld('f-ex','تاريخ انتهاء الصلاحية',p.ex||'','type="date"'+dS)}</div>
    <div class="two"><label class="field"><span>الوحدة</span><select id="f-u"${dM}>${UNITS.map(u=>`<option ${((p.u||'قطعة')===u)?'selected':''}>${u}</option>`).join('')}</select></label>${fld('f-cat','التصنيف',p.cat||'','list="cats-dl" autocomplete="off"'+dM)}<datalist id="cats-dl">${cats().map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div>
    <label class="field"><span>المورد المعتاد (لقائمة الطلب)</span><select id="f-sid"${dM}><option value="">—</option>${S.sp.map(s=>`<option value="${s.id}" ${p.sid===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
    <div class="two">${fld('f-qty','الكمية في المخزون',p.qty,'type="number" inputmode="decimal" step="any" min="0"'+dS)}${fld('f-min','نبّهني عند',p.min||'','type="number" inputmode="numeric" min="0" placeholder="مثال: 5"'+dS)}</div>
    <label class="field"><span>الباركود <small class="muted">(اتركه فارغاً للمنتجات بدون باركود مثل البيض والخبز)</small></span><div class="inrow"><input id="f-bc" value="${esc(p.bc||'')}" inputmode="numeric" autocomplete="off"${dM}>
      <button class="btn out" data-act="scan" data-a="f-bc" aria-label="مسح">${ic('scan')}</button><button class="btn out" data-act="gen">توليد</button></div></label>
    <div class="df"><button class="btn" data-act="savep" data-a="${id||''}">حفظ</button><button class="btn out" data-act="closedlg">إلغاء</button></div></div>`);
  if(!id)setTimeout(()=>$('f-name').focus(),50);
}
function saveProd(id){
  const name=$('f-name').value.trim(),price=parseFloat($('f-price').value);
  if(!name||!(price>=0))return note('اكتب اسم المنتج وسعر البيع');
  const bc=$('f-bc').value.trim();
  if(bc&&S.p.some(p=>p.bc===bc&&p.id!==+id))return note('هذا الباركود مستعمل لمنتج آخر');
  const u=$('f-u').value,dec=DECU.includes(u);
  const o={ic:$('f-ic').value||sugIc(name),name,price,c:parseFloat($('f-cost').value)||0,qty:rq(Math.max(0,dec?(parseFloat($('f-qty').value)||0):(parseInt($('f-qty').value)||0))),min:parseFloat($('f-min').value)||0,bc,u,cat:$('f-cat').value.trim(),pw:parseFloat($('f-pw').value)||0,po:parseFloat($('f-po').value)||0,pe:$('f-pe').value||'',ex:$('f-ex').value||'',sid:$('f-sid').value||''};
  if(id){const P=find(+id);
    if(!can('prodManage')){o.name=P.name;o.bc=P.bc;o.ic=P.ic;o.u=P.u;o.cat=P.cat;o.sid=P.sid}
    if(!can('prodPrice')){o.price=P.price;o.c=P.c;o.pw=P.pw;o.po=P.po;o.pe=P.pe}
    if(!can('prodStock')){o.qty=P.qty;o.min=P.min;o.ex=P.ex}
    {const ch=[];if(P.price!==o.price)ch.push('سعر البيع '+P.price+'→'+o.price);if((P.c||0)!==(o.c||0))ch.push('سعر الشراء '+(P.c||0)+'→'+(o.c||0));if(P.qty!==o.qty)ch.push('الكمية '+P.qty+'→'+o.qty);if(P.name!==o.name)ch.push('الاسم '+P.name+'→'+o.name);if(ch.length)audit('تعديل منتج «'+P.name+'»',ch.join('، '),P.id)}
    Object.assign(P,o)}else if(!can('prodManage'))return note('ليست لديك صلاحية إضافة منتجات');else{const np=Object.assign({id:Date.now()},o);S.p.push(np);audit('إضافة منتج «'+o.name+'»','سعر '+o.price+' · كمية '+o.qty,np.id)}
  save();closeDlg();renderAll();note('تم حفظ المنتج');
}
function delProd(id){
  if(!can('prodManage'))return note('ليست لديك صلاحية حذف المنتجات');
  const p=find(id);if(!p||!confirm('حذف «'+p.name+'» من المنتجات؟ الفواتير القديمة تبقى كما هي.'))return;
  audit('حذف منتج «'+p.name+'»','',id);S.p=S.p.filter(x=>x.id!==id);delete cart[id];save();renderAll();
}
function openLabels(id){
  if(!can('prodManage'))return note('ليست لديك صلاحية');
  const p=find(id);if(!p)return;
  if(!p.bc){p.bc=genCode();save();rProd();note('تم توليد باركود للمنتج')}
  dlg(dhead('ملصقات الباركود')+`<div class="db"><b>${esc(p.name)}</b>
    <div class="paper" style="text-align:center"><div style="height:60px;direction:ltr">${barSVG(p.bc)}</div><div dir="ltr" style="font-size:13px;letter-spacing:2px">${esc(p.bc)}</div></div>
    <label class="field"><span>عدد الملصقات</span><input id="l-n" type="number" inputmode="numeric" min="1" max="120" value="12"></label>
    <label class="field" style="display:flex;gap:8px;align-items:center"><input id="l-p" type="checkbox" checked style="width:20px;min-height:20px"><span style="margin:0">اطبع السعر على الملصق</span></label>
    <div class="df"><button class="btn" data-act="printlbl" data-a="${p.id}">${ic('print')}طباعة</button><button class="btn out" data-act="closedlg">إغلاق</button></div>
    <p class="muted sm">تُطبع على ورقة A4، 3 ملصقات في كل صف. يمكنك لصقها على المنتجات ثم مسحها عند البيع.</p></div>`);
}
function printLabels(id){
  const p=find(id),n=Math.min(120,Math.max(1,parseInt($('l-n').value)||1)),pr=$('l-p').checked;
  if(!p||!p.bc)return;
  const one=`<div class="lbl"><div class="ln1">${esc(p.name)}</div>${barSVG(p.bc)}<div class="cd">${esc(p.bc)}</div>${pr?`<div class="pp">${fmt(p.price)}</div>`:''}</div>`;
  printHTML(`<div class="lbls">${one.repeat(n)}</div>`,'A4','8mm');
}

/* ---------- الفواتير ---------- */
function invHTML(v,layout){
  const c=S.cfg,a4=layout==='a4';
  const head=`<div class="ih"><b>${esc(shopName())}</b>${c.addr?`<div>${esc(c.addr)}</div>`:''}${c.phone?`<div dir="ltr">${esc(c.phone)}</div>`:''}</div>
   <div class="im"><span>فاتورة رقم ${fno(v)}</span><span>${dt(v.ts)}</span></div>${(v.by||v.cxn)?`<div class="im"><span>${v.cxn?'الصندوق: '+esc(v.cxn):''}</span><span>${v.by?'البائع: '+esc(v.by):''}</span></div>`:''}${v.cust?`<div class="im"><span>الزبون: ${esc(v.cust)}</span>${dueOf(v)>0?'<b>بالدين</b>':''}</div>`:(dueOf(v)>0?'<div class="im"><b>بالدين</b></div>':'')}`;
  const legal=(c.nif||c.rc||c.nis||c.ai)?`<div class="im" style="flex-wrap:wrap;gap:2px 12px;font-size:.85em">${c.rc?`<span>RC: ${esc(c.rc)}</span>`:''}${c.nif?`<span>NIF: ${esc(c.nif)}</span>`:''}${c.nis?`<span>NIS: ${esc(c.nis)}</span>`:''}${c.ai?`<span>AI: ${esc(c.ai)}</span>`:''}</div>`:'';
  const rows=a4
    ?`<table><thead><tr><th>#</th><th>المنتج</th><th class="e">الكمية</th><th class="e">السعر</th><th class="e">المبلغ</th></tr></thead><tbody>${v.lines.map((l,i)=>`<tr><td>${i+1}</td><td>${esc(l.name)}</td><td class="e">${l.q}${l.u?' '+l.u:''}</td><td class="e">${fmt(l.pr)}</td><td class="e">${fmt(rq2(l.pr*l.q))}</td></tr>`).join('')}</tbody></table>`
    :`<table><thead><tr><th>المنتج</th><th class="e">المبلغ</th></tr></thead><tbody>${v.lines.map(l=>`<tr><td>${esc(l.name)}<div class="sub">${l.q}${l.u?' '+l.u:''} × ${fmt(l.pr)}</div></td><td class="e">${fmt(rq2(l.pr*l.q))}</td></tr>`).join('')}</tbody></table>`;
  const tv=v.tva?(v.tva.inc?{ht:rq2(v.total-v.tva.v),tv:v.tva.v}:{ht:rq2(v.total-v.tva.v),tv:v.tva.v}):null;
  const tot=`<div class="${a4?'box':''}">${v.disc?`<div class="tt"><span>المجموع</span><span>${fmt(v.sub)}</span></div><div class="tt"><span>التخفيض</span><span>− ${fmt(v.disc)}</span></div>`:''}${tv?`<div class="tt"><span>المبلغ HT</span><span>${fmt(tv.ht)}</span></div><div class="tt"><span>TVA ${v.tva.r}%</span><span>${fmt(tv.tv)}</span></div>`:''}<div class="tt g"><span>${tv?'الإجمالي TTC':'الصافي'}</span><span>${fmt(v.total)}</span></div>${v.paid!=null&&dueOf(v)>0?`<div class="tt"><span>المدفوع (${PAYM[v.pm||'cash']})</span><span>${fmt(v.paid)}</span></div><div class="tt"><span>المتبقي بالدين</span><span>${fmt(dueOf(v))}</span></div>`:(v.pm&&v.pm!=='cash'?`<div class="tt"><span>الدفع</span><span>${PAYM[v.pm]}</span></div>`:'')}${v.rt?`<div class="tt"><span>مرتجع</span><span>− ${fmt(v.rt)}</span></div>`:''}</div>`;
  const foot=c.foot?`<div class="ft">${esc(c.foot)}</div>`:'';
  return `<div class="inv ${layout==='screen'?'screen':(a4?'a4':'t'+(layout==='58'?'58':'80'))}">${head}${legal}${rows}${tot}${foot}</div>`;
}
function fno(v){return S.cfg.pre?S.cfg.pre+'-'+String(v.no).padStart(5,'0'):v.no}
function invText(v){
  return [shopName(),'فاتورة رقم '+fno(v),dt(v.ts),'----------'].concat(
    v.lines.map(l=>l.name+' × '+l.q+' = '+fmt(l.pr*l.q)),
    v.disc?['التخفيض: '+fmt(v.disc)]:[],['المجموع: '+fmt(v.total)],
    dueOf(v)>0?['بالدين على: '+v.cust+' ('+fmt(dueOf(v))+')']:[],S.cfg.foot?['----------',S.cfg.foot]:[]).join('\n');
}
function showInv(no,fresh){
  const v=S.i.find(x=>x.no===no);if(!v)return;lastInv=v;
  dlg(dhead(fresh?'تم البيع ✓':'فاتورة رقم '+v.no)+`<div class="db"><div class="paper">${invHTML(v,'screen')}</div>
    <div class="df"><button class="btn" data-act="printinv" data-a="${v.no}">${ic('print')}طباعة</button><button class="btn out" data-act="shareinv" data-a="${v.no}">${ic('share')}مشاركة</button></div>
    ${!fresh&&can('returns')?`<div class="df"><button class="btn out" data-act="retopen" data-a="${v.no}">↩ إرجاع بضاعة</button></div>`:''}
    <div class="df">${fresh?`<button class="btn gold" data-act="closedlg">فاتورة جديدة</button>`:`${can('cancel')?`<button class="btn red" data-act="cancelinv" data-a="${v.no}">إلغاء الفاتورة</button>`:''}<button class="btn out" data-act="closedlg">إغلاق</button>`}</div></div>`);
}
function printInv(no){
  const v=S.i.find(x=>x.no===no);if(!v)return;
  const p=S.cfg.paper;
  printHTML(invHTML(v,p==='A4'?'a4':p),p==='A4'?'A4':'auto',p==='A4'?'14mm':'3mm');
}
async function shareInv(no){
  const v=S.i.find(x=>x.no===no);if(!v)return;
  try{if(navigator.share){await navigator.share({text:invText(v)});return}}catch(e){if(e.name==='AbortError')return}
  copy(invText(v),'تم نسخ نص الفاتورة');
}
function cancelInv(no){
  if(!can('cancel'))return note('ليست لديك صلاحية إلغاء الفواتير');
  const v=S.i.find(x=>x.no===no);
  if(v&&v.rt)return note('أُرجعت بعض بنود هذه الفاتورة، لا يمكن إلغاؤها');
  if(v&&v.sh){const s=S.sh.find(x=>x.id===v.sh);if(s&&s.cl)return note('دوام هذه الفاتورة مغلق. استعمل «إرجاع» بدل الإلغاء')}
  if(!v||!confirm('إلغاء الفاتورة رقم '+no+'؟ ستعود الكميات إلى المخزون'+(v.debt?' ويُخصم المبلغ من دين الزبون':'')+'.'))return;
  audit('إلغاء فاتورة #'+no,'المبلغ '+v.total);v.lines.forEach(l=>{const p=find(l.id);if(p)p.qty=rq(p.qty+l.q)});
  if(dueOf(v)>0){const d=S.d.find(x=>x.n===v.cust);if(d){d.v=Math.max(0,money(d.v-dueOf(v)));if(!d.v)S.d=S.d.filter(x=>x!==d)}}
  S.i=S.i.filter(x=>x!==v);S.s=S.s.filter(x=>x.no!==no);
  save();closeDlg();renderAll();note('تم إلغاء الفاتورة وإرجاع الكميات');
}
function rInv(){
  const qv=$('iq').value.trim().toLowerCase();
  const all=S.i.slice().reverse().filter(v=>!qv||String(v.no)===qv||('#'+v.no)===qv||(v.cust&&v.cust.toLowerCase().includes(qv)));
  if(!all.length){$('invs').innerHTML=`<div class="empty"><b>${S.i.length?'لا توجد نتيجة':'لا توجد فواتير بعد'}</b>${S.i.length?'جرّب رقماً أو اسم زبون آخر.':'تظهر هنا كل فاتورة بعد تأكيد البيع، ويمكنك إعادة طباعتها.'}</div>`;return}
  const list=all.slice(0,invLimit);let html='',cur='',today=dayKey(Date.now()),yest=dayKey(Date.now()-864e5);
  const tot={};all.forEach(v=>{const k=dayKey(v.ts);tot[k]=(tot[k]||0)+v.total});
  list.forEach(v=>{
    const k=dayKey(v.ts);
    if(k!==cur){cur=k;html+=`<div class="dayh"><span>${k===today?'اليوم':k===yest?'أمس':new Date(v.ts).toLocaleDateString('ar-DZ',{weekday:'long',day:'numeric',month:'long'})}</span><span>${fmt(tot[k])}</span></div>`}
    html+=`<button class="row click" data-act="showinv" data-a="${v.no}"><div class="n"><b>فاتورة #${v.no} ${dueOf(v)>0?'<span class="tag debt">دين</span>':''}${v.rt?'<span class="tag low">مرتجع</span>':''}</b><small>${new Date(v.ts).toLocaleTimeString('ar-DZ',{timeStyle:'short'})} · ${v.lines.length} منتج${v.cust?' · '+esc(v.cust):''}</small></div><b>${fmt(v.total)}</b></button>`;
  });
  if(all.length>invLimit)html+=`<button class="btn out block" style="margin-top:10px" data-act="more">عرض المزيد</button>`;
  $('invs').innerHTML='<div class="list">'+html+'</div>';
}

/* ---------- الديون ---------- */
function rDebt(){return rDebt2()}
function payDebtAt(i,all){
  if(!can('debt'))return note('ليست لديك صلاحية الديون');
  const d=S.d[i];if(!d)return;
  const v=all?d.v:Math.min(parseFloat($('pay'+i).value)||0,d.v);
  if(!(v>0))return note('اكتب مبلغ التسديد');
  d.v=money(d.v-v);S.pl.push({ts:Date.now(),n:d.n,v,pm:'cash',sh:shId(),by:who()});audit('تسديد دين',d.n+' · '+fmt(v));
  if(d.v<=0)S.d.splice(i,1);
  save();renderAll();note('تم تسجيل التسديد');
}

/* ---------- التقارير ---------- */
function series(r){
  const now=new Date(),out=[];
  if(r==='6m'){for(let k=5;k>=0;k--){const d=new Date(now.getFullYear(),now.getMonth()-k,1);out.push({from:+d,to:+new Date(d.getFullYear(),d.getMonth()+1,1),label:d.toLocaleDateString('ar-DZ',{month:'short'}),full:d.toLocaleDateString('ar-DZ',{month:'long',year:'numeric'}),v:0,g:0,n:0})}}
  else{const n=r==='30'?30:7;for(let k=n-1;k>=0;k--){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-k);out.push({from:+d,to:+new Date(d.getFullYear(),d.getMonth(),d.getDate()+1),label:n===7?d.toLocaleDateString('ar-DZ',{weekday:'short'}):String(d.getDate()),full:d.toLocaleDateString('ar-DZ',{weekday:'long',day:'numeric',month:'long'}),v:0,g:0,n:0})}}
  S.s.forEach(s=>{const t=saleTs(s),b=out.find(x=>t>=x.from&&t<x.to);if(b){b.v+=s.v;b.g+=s.g||0;if(!s.ret)b.n++}});
  return out;
}
const compact=n=>n>=1e6?+(n/1e6).toFixed(1)+' م':n>=1e3?+(n/1e3).toFixed(1)+' ألف':String(Math.round(n));
function niceMax(m){const p=Math.pow(10,Math.floor(Math.log10(m))),f=m/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p}
function chartSVG(data){
  const W=Math.max(300,Math.min(760,($('reps').clientWidth||360)-30)),H=232,pT=12,pB=28,pR=50,pL=6,pw=W-pL-pR,ph=H-pT-pB,n=data.length,step=pw/n,bw=Math.min(step*.62,46),max=niceMax(Math.max(...data.map(d=>d.v),1));
  let g='';
  [0,.5,1].forEach(f=>{const y=pT+ph*(1-f);g+=`<line class="gl" x1="${pL}" x2="${W-pR}" y1="${y}" y2="${y}"/><text class="ax" x="${W-pR+8}" y="${y+4}" text-anchor="start">${compact(max*f)}</text>`});
  data.forEach((d,i)=>{
    const cx=pL+pw-(i+.5)*step,x=cx-bw/2,h=d.v/max*ph,y=pT+ph-h,r=Math.min(4,h/2);
    g+=`<g data-i="${i}"><rect class="hit" x="${cx-step/2}" y="${pT}" width="${step}" height="${ph+pB}"/>`;
    if(d.v>0)g+=`<path class="bar" d="M${x},${pT+ph}V${y+r}a${r},${r} 0 0 1 ${r},-${r}H${x+bw-r}a${r},${r} 0 0 1 ${r},${r}V${pT+ph}Z"/>`;
    if(n<=7||(n-1-i)%5===0||n===6)g+=`<text class="ax" x="${cx}" y="${H-8}" text-anchor="middle">${esc(d.label)}</text>`;
    g+='</g>';
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="رسم بياني للمبيعات" style="direction:ltr">${g}</svg><div class="tip" hidden></div>`;
}
function rRep(){
  const data=series(range),from=data[0].from;
  const tv=data.reduce((a,d)=>a+d.v,0),tg=data.reduce((a,d)=>a+d.g,0),tn=data.reduce((a,d)=>a+d.n,0);
  const agg={};S.i.forEach(v=>{if(v.ts>=from)v.lines.forEach(l=>{const a=agg[l.name]||(agg[l.name]={name:l.name,q:0,v:0});a.q+=l.q;a.v+=l.pr*l.q})});
  const top=Object.values(agg).sort((a,b)=>b.v-a.v).slice(0,5),tmax=top.length?top[0].v:1;
  const val=S.p.reduce((a,p)=>a+p.qty*(p.c||0),0),retail=S.p.reduce((a,p)=>a+p.qty*p.price,0),low=S.p.filter(p=>p.qty<=p.min);
  const debt=S.d.reduce((s,d)=>s+d.v,0);
  const tbl=`<table class="tbl"><thead><tr><th>${range==='6m'?'الشهر':'اليوم'}</th><th>المبيعات</th><th>الربح</th><th>فواتير</th></tr></thead><tbody>${data.slice().reverse().map(d=>`<tr><td>${esc(d.full)}</td><td>${fmt(d.v)}</td><td>${fmt(d.g)}</td><td>${d.n}</td></tr>`).join('')}</tbody></table>`;
  $('reps').innerHTML=`<div class="inrow" style="justify-content:space-between;align-items:center;flex-wrap:wrap;margin-bottom:12px">
    <div class="seg" role="group" aria-label="الفترة"><button data-act="range" data-a="7" aria-pressed="${range==='7'}">7 أيام</button><button data-act="range" data-a="30" aria-pressed="${range==='30'}">30 يوماً</button><button data-act="range" data-a="6m" aria-pressed="${range==='6m'}">6 أشهر</button></div></div>
  <div class="tiles"><div class="tile"><small>المبيعات</small><b>${fmt(tv)}</b></div><div class="tile"><small>الربح</small><b>${fmt(tg)}</b></div><div class="tile"><small>عدد الفواتير</small><b>${tn}</b></div><div class="tile"><small>متوسط الفاتورة</small><b>${fmt(tn?Math.round(tv/tn):0)}</b></div></div>
  <div class="card"><div class="hd"><h3>المبيعات حسب ${range==='6m'?'الشهر':'اليوم'}</h3><button class="btn out sm" data-act="rtable">${repTable?'عرض الرسم':'عرض كجدول'}</button></div>
    ${repTable?tbl:`<div class="chart" id="chart">${chartSVG(data)}</div>`}</div>
  <div class="card"><div class="hd"><h3>الأكثر مبيعاً في هذه الفترة</h3></div>${top.length?top.map(t=>`<div class="tp"><span class="nm">${esc(t.name)}</span><span class="tr"><i style="width:${Math.max(3,t.v/tmax*100)}%"></i></span><b>${fmt(t.v)}</b></div>`).join(''):'<div class="cart-empty">تظهر هنا المنتجات الأكثر مبيعاً بعد أول فاتورة.</div>'}</div>
  <div class="tiles"><div class="tile"><small>قيمة المخزون بسعر الشراء</small><b>${fmt(val)}</b></div><div class="tile"><small>قيمته بسعر البيع</small><b>${fmt(retail)}</b></div><div class="tile ${debt?'warn':''}"><small>الديون عند الزبائن</small><b>${fmt(debt)}</b></div><div class="tile ${low.length?'warn':''}"><small>منتجات ناقصة</small><b>${low.length}</b></div></div>
  ${low.length?`<div class="card"><div class="hd"><h3>ينقص في المخزون</h3></div><div>${low.map(p=>`<span class="tag low" style="margin:2px">${esc(p.name)} · ${p.qty}</span>`).join(' ')}</div></div>`:''}
  ${repExtra(from,tv,tg)}
  <p class="muted sm">الربح يُحسب للمنتجات التي أدخلت لها سعر الشراء.</p>`;
  const ch=$('chart');
  if(ch){
    const tip=ch.querySelector('.tip');
    const show=e=>{const g=e.target.closest('[data-i]');if(!g){tip.hidden=true;return}
      const d=data[+g.dataset.i],gr=g.getBoundingClientRect(),cr=ch.getBoundingClientRect(),bar=g.querySelector('.bar'),br=(bar||g.querySelector('.hit')).getBoundingClientRect();
      tip.innerHTML=`<b>${esc(d.full)}</b><br>المبيعات: ${fmt(d.v)}<br>الربح: ${fmt(d.g)}<br>${d.n} فاتورة`;tip.hidden=false;
      let x=gr.left+gr.width/2-cr.left;x=Math.max(70,Math.min(cr.width-70,x));
      tip.style.left=x+'px';tip.style.top=Math.max(tip.offsetHeight+4,br.top-cr.top-6)+'px'};
    ch.onpointermove=show;ch.onpointerdown=show;ch.onpointerleave=()=>{tip.hidden=true};
  }
}

/* ---------- النسخ الاحتياطي ---------- */
function bkBanner(){
  const need=(S.s.length||S.p.length)&&Date.now()-(S.cfg.lb||0)>7*864e5;
  const h=need?`<div class="banner">${ic('down')}<span>${S.cfg.lb?'مرّ أكثر من أسبوع على آخر نسخة احتياطية.':'لم تحفظ نسخة احتياطية بعد.'} إن ضاع الهاتف أو مُسحت بيانات المتصفح تضيع بياناتك.</span><button class="btn sm" data-act="dlbk">احفظ نسخة</button></div>`:'';
  $('bk-sell').innerHTML=h;$('bk-rep').innerHTML=h;$('bk-home').innerHTML=h;
}
function backupJSON(){return JSON.stringify(S)}
function bkName(){return 'daftar-mahal-'+dayKey(Date.now())+'.json'}
function downloadBackup(){
  const blob=new Blob([backupJSON()],{type:'application/json'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=bkName();document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  S.cfg.lb=Date.now();save();renderAll();note('تم حفظ النسخة الاحتياطية في الجهاز');
}
async function shareBackup(){
  try{
    const f=new File([backupJSON()],bkName(),{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'نسخة دفتر المحل'});S.cfg.lb=Date.now();save();renderAll();return}
  }catch(e){if(e.name==='AbortError')return}
  downloadBackup();
}
function applyImport(text){
  let d;try{d=JSON.parse(text)}catch(e){}
  if(!d||!Array.isArray(d.p)||!Array.isArray(d.d)||!Array.isArray(d.s)){note('الملف غير صالح. اختر نسخة احتياطية من دفتر المحل.');return}
  if(!confirm('سيتم استبدال بيانات هذا الجهاز ببيانات النسخة ('+d.p.length+' منتج، '+(d.i?d.i.length:d.s.length)+' عملية بيع). هل تريد المتابعة؟'))return;
  try{localStorage.setItem('dm_prev',JSON.stringify(S))}catch(e){}
  S=norm(d);audit('استيراد نسخة احتياطية','');save();Object.keys(cart).forEach(k=>delete cart[k]);renderAll();note('تم استيراد البيانات');
}
function importFile(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>applyImport(String(r.result));r.readAsText(f);inp.value='';
}

/* ---------- الإعدادات ---------- */
let ip=null;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
function rSet(){
  const c=S.cfg;
  const el=document.activeElement;if(el&&$('sets').contains(el)&&el.matches('input,select'))return;
  $('sets').innerHTML=`
  <div class="card"><div class="hd"><h3>بيانات المحل (تظهر على الفاتورة)</h3></div>
    <label class="field"><span>اسم المحل</span><input data-in="cfg" data-a="shop" value="${esc(c.shop)}" autocomplete="off"></label>
    <div class="two"><label class="field"><span>الهاتف</span><input data-in="cfg" data-a="phone" value="${esc(c.phone)}" inputmode="tel" dir="ltr" style="text-align:end"></label>
    <label class="field"><span>العنوان</span><input data-in="cfg" data-a="addr" value="${esc(c.addr)}"></label></div>
    <label class="field"><span>عبارة أسفل الفاتورة</span><input data-in="cfg" data-a="foot" value="${esc(c.foot)}"></label>
    <div class="two"><label class="field"><span>ورق الطباعة</span><select data-chg="cfgsel" data-a="paper"><option value="80" ${c.paper==='80'?'selected':''}>طابعة وصلات 80 مم</option><option value="58" ${c.paper==='58'?'selected':''}>طابعة وصلات 58 مم</option><option value="A4" ${c.paper==='A4'?'selected':''}>ورقة A4</option></select></label>
    <label class="field"><span>المظهر</span><select data-chg="cfgsel" data-a="theme"><option value="light" ${c.theme!=='dark'?'selected':''}>فاتح (أبيض وأزرق سماوي)</option><option value="dark" ${c.theme==='dark'?'selected':''}>داكن</option></select></label></div></div>

  <div class="card"><div class="hd"><h3>النسخ الاحتياطي</h3><span class="muted sm">${c.lb?'آخر نسخة: '+dt(c.lb):'لم تُحفظ نسخة بعد'}</span></div>
    <p class="muted sm" style="margin-top:0">بياناتك محفوظة في هذا الجهاز فقط. احفظ نسخة كل أسبوع وأرسلها إلى واتساب أو بريدك أو Google Drive. لنقل البيانات إلى جهاز آخر (هاتف ← حاسوب) احفظ نسخة هنا ثم استوردها هناك.</p>
    <div class="df"><button class="btn" data-act="dlbk">${ic('down')}حفظ نسخة في الجهاز</button><button class="btn out" data-act="shbk">${ic('share')}إرسال نسخة</button></div>
    <div class="df"><label class="btn out" style="cursor:pointer">${ic('up')}استيراد من ملف<input type="file" accept=".json,application/json" data-chg="impfile" hidden></label><button class="btn out" data-act="bktxt">نسخ/لصق كنص</button></div></div>

  <div class="card" id="inst-card" ${standalone?'hidden':''}><div class="hd"><h3>تثبيت التطبيق</h3></div>
    <p class="muted sm" style="margin-top:0">${isIOS?'في آيفون: افتح الصفحة في Safari، اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».':'ثبّت التطبيق ليظهر كأيقونة على سطح المكتب أو الشاشة الرئيسية ويعمل بدون إنترنت.'}</p>
    <button class="btn" id="inst" data-act="install" ${ip?'':'hidden'}>${ic('down')}تثبيت التطبيق</button></div>

  <div class="card"><div class="hd"><h3>الصناديق (caisses)</h3><span class="muted sm">${S.cx.length}</span></div>
    <div class="list">${S.cx.map(c=>`<div class="row"><span class="av em" aria-hidden="true">🧾</span><div class="n"><b>${esc(c.name)}</b></div><button class="iconbtn" data-act="cxren" data-a="${c.id}" aria-label="تعديل الاسم">${ic('edit')}</button>${S.cx.length>1?`<button class="iconbtn d" data-act="cxdel" data-a="${c.id}" aria-label="حذف">${ic('trash')}</button>`:''}</div>`).join('')}</div>
    <div class="df"><button class="btn out" data-act="cxadd">${ic('plus')}إضافة صندوق</button></div></div>

  ${can('users')?`<div class="card"><div class="hd"><h3>مستخدمو المتجر</h3><span class="muted sm">${S.us.length} مستخدم</span></div>
    <p class="muted sm" style="margin:0 0 10px">اسم مستخدم المتجر <b>«${AUTH?esc(AUTH.u):''}»</b> واحد فقط، ويستعمله كل العاملين. لكل عامل ملف برمزه (PIN) وصلاحيات تختلف عن غيره: بيع فقط، أو بيع مع تعديل الأسعار والمخزون، أو كامل الصلاحيات (تشمل أي صلاحية تُضاف لاحقاً).</p>
    <div class="list">${S.us.map(u=>`<div class="row">${av(u.name)}<div class="n"><b>${esc(u.name)}</b><small>${userLabel(u)}${CU&&CU.id===u.id?' · أنت':''}</small></div><button class="iconbtn" data-act="edituser" data-a="${u.id}" aria-label="تعديل الصلاحيات">${ic('edit')}</button>${CU&&CU.id===u.id?'':`<button class="iconbtn d" data-act="deluser" data-a="${u.id}" aria-label="حذف">${ic('trash')}</button>`}</div>`).join('')}</div>
    <div class="df"><button class="btn out" data-act="adduser">${ic('plus')}إضافة مستخدم</button></div></div>`:''}

  ${proSetCards()}

  <div class="card"><div class="hd"><h3>الحساب</h3><span class="muted sm">${AUTH?esc(AUTH.u):''}</span></div>
    <div class="df"><button class="btn out" data-act="chpw">${ic('lock')}تغيير كلمة المرور</button><button class="btn red" data-act="logout">${ic('logout')}خروج من المتجر</button></div></div>

  <div class="card"><div class="hd"><h3>البيانات</h3></div>
    <button class="btn red" data-act="wipe">${ic('trash')}مسح كل البيانات</button>
    <p class="muted sm">دفتر المحل · الإصدار 2.0 · ${S.p.length} منتج · ${S.i.length} فاتورة</p></div>`;
  proPostSet();
}
function bkText(){
  dlg(dhead('نسخ احتياطي كنص')+`<div class="db"><p class="muted sm" style="margin-top:0">انسخ النص ثم الصقه في رسالة لنفسك. للاستعادة الصق النص هنا واضغط «استيراد».</p>
    <textarea id="bkt" rows="6" style="font:12px monospace;direction:ltr"></textarea>
    <div class="df"><button class="btn" data-act="cpbk">نسخ البيانات</button><button class="btn out" data-act="imptxt">استيراد</button></div></div>`);
}
function applyTheme(){
  const t=S.cfg.theme==='dark'?'dark':'light',r=document.documentElement;
  r.setAttribute('data-theme',t);
  const dark=t==='dark';
  $('tc').content=dark?'#070B12':'#EEF6FF';
}

/* ---------- طباعة ---------- */
function printHTML(html,size,margin){
  $('printarea').innerHTML=html;
  let st=$('pgst');if(!st){st=document.createElement('style');st.id='pgst';document.head.appendChild(st)}
  st.textContent='@page{'+(size==='auto'?'':'size:'+size+';')+'margin:'+margin+'}';
  closeDlg();document.body.classList.add('printing');
  setTimeout(()=>window.print(),80);
}
addEventListener('afterprint',()=>{document.body.classList.remove('printing');$('printarea').innerHTML=''});

/* ---------- الكاميرا والباركود ---------- */
const APP_VER='v25';let scanStat={c:0,e:0},wkWasm=null,stillBusy=false,stream=null,scanTarget='sell',scanRun=0,scanTorch=false,scanLast='',scanLastT=0,zxLoading=null;
const BC_FMT=['ean_13','ean_8','upc_a','upc_e','code_128','code_39','code_93','itf','codabar','qr_code','data_matrix'];
/* مقارنة الباركود: تتجاهل الأصفار في البداية (UPC-A 12 رقم = EAN-13 بصفر في أوله) */
const sameBc=(a,b)=>{a=String(a==null?'':a).trim();b=String(b==null?'':b).trim();if(!a||!b)return false;if(a===b)return true;
  return /^\d+$/.test(a)&&/^\d+$/.test(b)&&a.replace(/^0+/,'')===b.replace(/^0+/,'')};
const findBc=c=>S.p.find(x=>x.bc&&sameBc(x.bc,c));
function loadZX(){
  if(window.ZXing)return Promise.resolve();
  if(zxLoading)return zxLoading;
  zxLoading=new Promise((ok,no)=>{const e=document.createElement('script');e.src='zxing.min.js';e.onload=()=>window.ZXing?ok():(zxLoading=null,no(new Error('zx')));e.onerror=()=>{zxLoading=null;no(new Error('zx'))};document.head.appendChild(e)});
  return zxLoading;
}
function beep(){
  try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const a=beep.a||(beep.a=new C());if(a.state==='suspended')a.resume();const o=a.createOscillator(),g=a.createGain();
    o.type='sine';o.frequency.value=1100;g.gain.value=.15;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.12)}catch(e){}
  try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}
}
function camMsg(t){const e=$('cam-msg');if(e)e.textContent=t||''}
/* قارئ المتصفح الأصلي (أندرويد/ماك)؛ يرجع null إن لم يكن يعمل فعلاً */
async function makeNative(){
  if(!('BarcodeDetector' in window))return null;
  try{
    let f=BC_FMT;
    if(BarcodeDetector.getSupportedFormats){const s=await BarcodeDetector.getSupportedFormats();f=BC_FMT.filter(x=>s.includes(x));if(!f.length)return null}
    return new BarcodeDetector({formats:f});
  }catch(e){return null}
}
/* ---- محرك القراءة: zxing-wasm (الأقوى) + ZXing JS (احتياط)، مع تحسين التباين وتكبير المنطقة الوسطى ---- */
let wasmP=null,wasmOK=false;
function loadWasm(){
  if(wasmP)return wasmP;
  wasmP=new Promise((ok,no)=>{
    const e=document.createElement('script');e.src='zxing-wasm.js';
    e.onerror=()=>no(new Error('wasm'));
    e.onload=async()=>{try{
      await window.ZXingWASM.prepareZXingModule({overrides:{locateFile:(p,pre)=>/\.wasm$/.test(p)?'zxing_reader.wasm':pre+p},fireImmediately:true});
      wasmOK=true;ok()}catch(x){no(x)}};
    document.head.appendChild(e);
  });
  wasmP.catch(()=>{wasmP=null});
  return wasmP;
}
const WASM_FMT=['EAN-13','EAN-8','UPC-A','UPC-E','Code128','Code39','Code93','ITF','Codabar','QRCode','DataMatrix'];
/* مناطق القراءة: [عرض، ارتفاع، تكبير] — تدور بين المرور الواحد والآخر */
/* [عرض، ارتفاع، تكبير، (غير مستعمل)، دوران/عكس ألوان، نوع خاص]. النوع 'dc': إزالة الضبابية في العامل الخلفي (للكاميرات الضعيفة) */
const SCAN_PASSES=[[.8,.5,0,0,0],[.9,.6,0,0,0,'dc'],[.5,.4,2.5,0,0],[.9,.6,0,0,0,'dc'],[1,1,0,0,1],[.9,.6,0,0,0,'dc'],[.65,.3,2,0,1]];
/* عامل خلفي (Web Worker) لفك الترميز بعيداً عن الواجهة؛ إن لم يتوفر نقرأ داخل الصفحة */
let scanWk=null,wkSeq=0;const wkWait=new Map();
function getWorker(){
  if(scanWk!==null)return scanWk||null;
  try{
    const w=new Worker('scan-worker.js');
    w.onmessage=e=>{if(e.data&&'wasm' in e.data)wkWasm=e.data.wasm;const f=wkWait.get(e.data.id);if(f){wkWait.delete(e.data.id);f(e.data)}};
    w.onerror=()=>{scanWk=false;try{w.terminate()}catch(_){}wkWait.forEach(f=>f({fail:1}));wkWait.clear()};
    scanWk=w;
  }catch(e){scanWk=false}
  return scanWk||null;
}
/* يرجع {text,via} أو null، أو undefined إن لم يتوفر العامل */
function wkRead(id,o){
  return new Promise(res=>{
    const w=getWorker();if(!w)return res(undefined);
    const k=++wkSeq,to=setTimeout(()=>{wkWait.delete(k);res(null)},10000);
    wkWait.set(k,m=>{clearTimeout(to);res(m.fail?undefined:(m.res||null))});
    try{w.postMessage({id:k,w:id.width,h:id.height,buf:id.data.buffer,...o},[id.data.buffer])}catch(e){clearTimeout(to);wkWait.delete(k);res(undefined)}
  });
}
function makeDec(still){
  const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
  let zr=null;
  const jsRead=(l,w,hh)=>{
    if(!window.ZXing)return '';
    const Z=window.ZXing;
    if(!zr){const F=Z.BarcodeFormat,h=new Map();
      h.set(Z.DecodeHintType.POSSIBLE_FORMATS,[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E,F.CODE_128,F.CODE_39,F.CODE_93,F.ITF,F.CODABAR,F.QR_CODE,F.DATA_MATRIX]);
      h.set(Z.DecodeHintType.TRY_HARDER,true);zr=new Z.MultiFormatReader();zr.setHints(h)}
    const src=new Z.RGBLuminanceSource(l,w,hh);
    const run=x=>zr.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(x))).getText();
    try{return run(src)}catch(e){}try{return run(src.invert())}catch(e){}return '';
  };
  /* src: عنصر video أو صورة؛ pass: رقم المرور. يرجع {text,via} أو null */
  return async(src,pass)=>{
    const W=src.videoWidth||src.naturalWidth||src.width,H=src.videoHeight||src.naturalHeight||src.height;if(!W||!H)return null;
    const r=SCAN_PASSES[pass%SCAN_PASSES.length],sw=Math.round(W*r[0]),sh=Math.round(H*r[1]),sx=(W-sw)>>1,sy=(H-sh)>>1;
    const k=r[2]?Math.max(.25,Math.min(r[2],1100/sw)):Math.min(1,1280/sw);
    const w=Math.max(8,Math.round(sw*k)),h=Math.max(8,Math.round(sh*k));cv.width=w;cv.height=h;
    cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.drawImage(src,sx,sy,sw,sh,0,0,w,h);
    const id=cx.getImageData(0,0,w,h),d=id.data,n=w*h,l=new Uint8ClampedArray(n),hist=new Uint32Array(256);
    if(r[5]==='dc'){const wr=await wkRead(id,{dc:1});return wr===undefined?null:wr}
    for(let i=0;i<n;i++)l[i]=(d[i*4]*306+d[i*4+1]*601+d[i*4+2]*117)>>10;
    for(let i=0;i<n;i++)hist[l[i]]++;
    /* تمديد التباين (يتجاهل 2% من الأطراف) ليتضح الباركود الباهت */
    let lo=0,hi=255,c=0;for(let i=0;i<256;i++){c+=hist[i];if(c>n*.02){lo=i;break}}c=0;for(let i=255;i>=0;i--){c+=hist[i];if(c>n*.02){hi=i;break}}
    {/* مقاييس للتشخيص: التباين وحدّة الحواف (الصورة الضبابية = حواف ضعيفة) */
      const gh=new Uint32Array(256);for(let y=0;y<h;y+=2){const o=y*w;for(let x=0;x<w-1;x++){const g=l[o+x+1]-l[o+x];gh[g<0?-g:g]++}}
      let tot=(h>>1)*(w-1),acc=0,p=255;for(let i=255;i>=0;i--){acc+=gh[i];if(acc>tot*.02){p=i;break}}
      scanStat={c:hi-lo,e:Math.round(p/Math.max(1,hi-lo)*100)};
    }
    if(hi-lo>=20){const m=255/(hi-lo);for(let i=0;i<n;i++)l[i]=(l[i]-lo)*m}
    for(let i=0;i<n;i++){const v=l[i];d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}
    /* 1) العامل الخلفي (الأفضل): الدوران وعكس الألوان في مرور واحد من أربعة، وكلها في الصور الثابتة */
    const full=still||!!r[4];
    const wr=await wkRead(id,{rot:full,inv:full,js:still||pass%2===1});
    if(wr!==undefined)return wr;
    /* 2) احتياط: القراءة داخل الصفحة */
    if(window.ZXingWASM&&wasmOK){
      try{const o=await window.ZXingWASM.readBarcodes(id,{formats:WASM_FMT,tryHarder:true,tryRotate:full,tryInvert:full,tryDownscale:true,maxNumberOfSymbols:1});
        if(o&&o.length&&o[0].text)return{text:o[0].text,via:'wasm'}}catch(e){}
    }
    const t=jsRead(l,w,h);return t?{text:t,via:'js'}:null;
  };
}
let scanDev='';try{scanDev=localStorage.getItem('dm-cam')||''}catch(e){}
async function openStream(){
  const hd={width:{ideal:1920},height:{ideal:1080}},tries=[];
  if(scanDev)tries.push({audio:false,video:{deviceId:{exact:scanDev},...hd}});
  tries.push({audio:false,video:{facingMode:{ideal:'environment'},...hd}},{audio:false,video:{facingMode:{ideal:'environment'}}},{audio:false,video:true});
  let err;
  for(const c of tries){
    try{return await navigator.mediaDevices.getUserMedia(c)}catch(e){err=e;const n=e&&e.name;if(n==='NotAllowedError'||n==='SecurityError'||n==='NotReadableError')break}
  }
  throw err;
}
/* تبديل الكاميرا (مهم على الحاسوب إذا وُجدت أكثر من كاميرا) */
async function camSwitch(){
  try{
    const ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');if(ds.length<2)return;
    const cur=stream&&stream.getVideoTracks()[0]&&stream.getVideoTracks()[0].getSettings().deviceId;
    let i=ds.findIndex(d=>d.deviceId===cur);scanDev=ds[(i+1)%ds.length].deviceId;
    try{localStorage.setItem('dm-cam',scanDev)}catch(e){}
    scan(scanTarget);
  }catch(e){}
}
function camShow(){const d=$('cam');if(d.open)return;try{d.showModal()}catch(e){d.setAttribute('open','')}}
async function scan(t){
  scanTarget=t||'sell';
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
    note(window.isSecureContext===false?'الكاميرا تحتاج اتصالاً آمناً (https). افتح التطبيق من الرابط الآمن.':'الكاميرا غير مدعومة في هذا المتصفح. اكتب الباركود أو استعمل قارئ USB.');return}
  stopCam();
  const my=++scanRun;
  /* الكاميرا نافذة علوية (top layer) لتظهر فوق نافذة المنتج المفتوحة أيضاً */
  camShow();camMsg('جارٍ فتح الكاميرا…');camInfo('');
  $('cam-ttl').textContent=scanTarget==='sell'?'امسح باركود المنتج':'امسح الباركود';
  $('cam-man').hidden=scanTarget!=='sell';
  try{
    let det=await makeNative(),dec=null;
    if(my!==scanRun)return;
    if(getWorker()){loadZX().catch(()=>{})}                  /* العامل الخلفي يحمّل المكتبات بنفسه؛ هذه نسخة احتياط */
    else{loadWasm().catch(()=>{});if(!det)await loadZX().catch(e=>{throw e})}
    if(my!==scanRun)return;
    dec=makeDec(false);
    const st=await openStream();
    if(my!==scanRun){st.getTracks().forEach(x=>x.stop());return}
    stream=st;
    const v=$('camv');v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.muted=true;v.srcObject=stream;
    try{await v.play()}catch(e){if(my!==scanRun)return;throw e}
    scanTorch=false;
    const tr=stream.getVideoTracks()[0],cap=tr&&tr.getCapabilities?tr.getCapabilities():{};
    $('cam-torch').hidden=!cap.torch;$('cam-torch').setAttribute('aria-pressed','false');
    /* تركيز تلقائي مستمر لقراءة الباركود الصغير */
    try{if(cap.focusMode&&cap.focusMode.includes('continuous'))await tr.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch(e){}
    camMsg('ضع الباركود داخل الإطار على بعد 20–40 سم، بإضاءة جيدة، وثبّته ثانية');
    try{const ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');$('cam-sw').hidden=ds.length<2}catch(e){}
    let n=0,bad=0,prev={c:'',t:0};
    const loop=async()=>{
      if(my!==scanRun||!stream)return;
      if(stillBusy){setTimeout(loop,150);return}   /* تحليل صورة جارٍ: أوقف المسح المباشر مؤقتاً */
      let code='',via='';const t0=Date.now();
      try{
        if(v.readyState>=2&&v.videoWidth){
          if(det){
            try{const r=await det.detect(v);bad=0;if(r&&r.length){code=String(r[0].rawValue||'');via='native'}}
            catch(e){if(++bad>=3)det=null}
          }
          if(!code&&dec&&(!det||n%3===0)){const r=await dec(v,n);if(r){code=r.text;via=r.via}}
          n++;
          if(n%3===0){
            const eng=det?'native':getWorker()?('worker'+(wkWasm===null?'':wkWasm?'+wasm':'(بدون wasm!)')):wasmOK?'wasm':'js';
            camInfo(APP_VER+' · '+v.videoWidth+'×'+v.videoHeight+' · '+eng+' · #'+n+' · '+(Date.now()-t0)+'ms · تباين '+scanStat.c+' · حدّة '+scanStat.e+'%');
          }
          if(n%10===0&&!code){
            if(n>=20)camMsg('لم يُقرأ بعد: غيّر المسافة قليلاً (25–40 سم) أو جرّب زر «من صورة»');
          }
        }
      }catch(e){
        if(!dec&&!det){if(my===scanRun){stopCam();note('تعذّر تحميل قارئ الباركود. افتح التطبيق مرة مع الإنترنت ثم أعد المحاولة.')}return}
      }
      if(my!==scanRun||!stream)return;
      code=code.trim();
      if(code){
        const now=Date.now();
        /* قراءة ZXing JS قد تخطئ أحياناً: نطلب قراءتين متطابقتين ما لم يكن الباركود لمنتج مسجّل */
        let ok=(via!=='js'&&via!=='dcjs')||!!findBc(code)||(prev.c===code&&now-prev.t<2500);
        if(!ok)prev={c:code,t:now};
        if(ok){
          if(code===scanLast&&now-scanLastT<2500){/* نفس الباركود قبل لحظة: تجاهل */}
          else{scanLast=code;scanLastT=now;prev={c:'',t:0};onScanned(code);if(my!==scanRun||!stream)return}
        }
      }
      setTimeout(loop,det?120:60);
    };
    loop();
  }catch(e){
    if(my!==scanRun)return;
    stopCam();
    const nm=e&&e.name;
    if(nm==='NotAllowedError'||nm==='SecurityError')note('تم رفض إذن الكاميرا. اسمح بها من إعدادات المتصفح ثم أعد المحاولة.');
    else if(nm==='NotFoundError'||nm==='OverconstrainedError')note('لم يتم العثور على كاميرا في هذا الجهاز.');
    else if(nm==='NotReadableError')note('الكاميرا مستعملة من تطبيق آخر.');
    else if(e&&e.message==='zx')note('تعذّر تحميل قارئ الباركود. افتح التطبيق مرة مع الإنترنت ثم أعد المحاولة.');
    else note('تعذّر فتح الكاميرا. تأكد من السماح بها.');
  }
}
function camInfo(t){const e=$('cam-info');if(e)e.textContent=t||''}
/* قراءة الباركود من صورة (ملف من الحاسوب أو التقاط بكاميرا الهاتف الأصلية: دقة أعلى وتركيز أفضل) */
async function camImage(file){
  if(!file)return;
  camMsg('جارٍ تحليل الصورة…');stillBusy=true;
  try{
    let im;
    if(window.createImageBitmap){try{im=await createImageBitmap(file)}catch(e){}}
    if(!im){im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(file)})}
    if(!getWorker())await Promise.all([loadWasm().catch(()=>{}),loadZX().catch(()=>{})]);
    const dec=makeDec(true);let r=null;
    for(let i=0;i<SCAN_PASSES.length&&!r;i++)r=await dec(im,i);
    if(im.close)im.close();
    if(r&&r.text){
      const c=r.text.trim();scanLast=c;scanLastT=Date.now();onScanned(c);
    }else{camMsg('لم يُقرأ الباركود في الصورة. قرّبه وأضئه وتأكد أنه واضح وغير مائل.');note('لم يُقرأ الباركود')}
  }catch(e){camMsg('تعذّر فتح الصورة')}
  stillBusy=false;
}
function onScanned(c){
  beep();
  if(scanTarget==='sell'){
    /* في شاشة البيع: تبقى الكاميرا مفتوحة لمسح عدة منتجات متتالية */
    const p=findBc(c),ok=p?byCode(c):false;
    camMsg(ok?'✓ أُضيف: '+p.name:'✗ لا يوجد منتج بالباركود '+c);
    const l=$('cam-last');if(l){l.textContent=ok?'✓ '+p.name:'✗ '+c;l.dataset.ok=ok?'1':'0'}
  }else{
    stopCam();
    const f=$(scanTarget);if(f){f.value=c;f.dispatchEvent(new Event('change',{bubbles:true}));f.dispatchEvent(new Event('input',{bubbles:true}))}
  }
}
async function camTorch(){
  try{const tr=stream&&stream.getVideoTracks()[0];if(!tr)return;scanTorch=!scanTorch;await tr.applyConstraints({advanced:[{torch:scanTorch}]});$('cam-torch').setAttribute('aria-pressed',String(scanTorch))}catch(e){scanTorch=false;note('الفلاش غير متاح')}
}
function camManual(){
  const c=prompt('اكتب الباركود')||'';if(c.trim())byCode(c.trim());
}
function stopCam(){
  scanRun++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;
  const v=$('camv');if(v)v.srcObject=null;
  const d=$('cam');if(d&&d.open){try{d.close()}catch(e){d.removeAttribute('open')}}
  const l=$('cam-last');if(l)l.textContent=''
}
$('cam').addEventListener('cancel',e=>{e.preventDefault();stopCam()});
{const f=$('cam-file');if(f)f.addEventListener('change',()=>camImage(f.files&&f.files[0]))}
/* قارئ باركود USB يكتب الأرقام بسرعة ثم Enter */
let buf='',bt=0;
addEventListener('keydown',e=>{
  if(view!=='sell'||$('dlg').open||document.body.classList.contains('locked'))return;
  const tg=e.target;if(tg&&tg.matches&&tg.matches('input,textarea,select')&&tg.id!=='q')return;
  if(tg&&tg.id==='q'&&e.key==='Enter'){e.preventDefault();const v=$('q').value.trim();if(v){if(findBc(v))byCode(v);else{const l=S.p.filter(p=>p.qty>0&&p.name.toLowerCase().includes(v.toLowerCase()));if(l.length===1){addCart(l[0].id);$('q').value='';rList()}else note(l.length?'اختر المنتج من القائمة':'لا يوجد منتج بهذا الاسم أو الباركود')}}return}
  const now=Date.now();if(now-bt>80)buf='';bt=now;
  if(e.key==='Enter'){if(buf.length>=4){byCode(buf);e.preventDefault()}buf=''}else if(e.key.length===1)buf+=e.key;
});

/* ---------- أحداث ---------- */
const A={
  go:v=>go(v),
  add:id=>addCart(+id),inc:id=>chg(+id,1),dec:id=>chg(+id,-1),
  setc:(id,el)=>{const p=find(+id),n=isDec(p)?(parseFloat(el.value)||0):(parseInt(el.value)||0);if(n<=0)delete cart[id];else cart[id]=Math.min(rq(n),p.qty);rList();rCart()},
  clear:()=>{Object.keys(cart).forEach(k=>delete cart[k]);clrPx();SEL=0;rList();rCart()},selc:id=>{SEL=+id;rCart();if(typeof npSync==='function')npSync()},
  cart:()=>{cartOpen=!cartOpen;rCart()},
  pay:v=>{payDebt=v==='debt';setPay();if(payDebt)$('who').focus()},
  checkout,scan:t=>scan(t),stopcam:stopCam,camtorch:camTorch,camsw:camSwitch,camman:camManual,camimg:()=>{const f=$('cam-file');if(f){f.value='';f.click()}},
  newp:()=>openProd(),editp:id=>openProd(+id),savep:id=>saveProd(id),delp:id=>delProd(+id),gen:()=>{$('f-bc').value=genCode()},
  pf:v=>{pf=v;rProd()},lbl:id=>openLabels(+id),printlbl:id=>printLabels(+id),
  showinv:no=>showInv(+no),printinv:no=>printInv(+no),shareinv:no=>shareInv(+no),cancelinv:no=>cancelInv(+no),more:()=>{invLimit+=60;rInv()},
  paydebt:i=>payDebtAt(+i,false),payall:i=>payDebtAt(+i,true),
  range:r=>{range=r;rRep()},rtable:()=>{repTable=!repTable;rRep()},
  dlbk:downloadBackup,shbk:shareBackup,bktxt:bkText,cpbk:()=>{$('bkt').value=backupJSON();copy(backupJSON(),'تم نسخ البيانات')},imptxt:()=>{const t=$('bkt').value.trim();if(t){closeDlg();applyImport(t)}else note('الصق النص أولاً')},
  impfile:(a,el)=>importFile(el),
  cfgsel:(k,el)=>{S.cfg[k]=el.value;audit('تغيير إعداد',k+' = '+el.value);save();applyTheme();armLock()},
  install:async()=>{if(!ip)return;ip.prompt();await ip.userChoice;ip=null;rSet()},
  wipe:()=>{if(confirm('سيتم مسح كل المنتجات والفواتير والديون من هذا الجهاز. هل أنت متأكد؟')&&confirm('تأكيد أخير: لا يمكن التراجع إلا بنسخة احتياطية.')){try{localStorage.setItem('dm_prev',JSON.stringify(S))}catch(e){}S=norm({});save();renderAll();note('تم مسح البيانات')}},
  logout:()=>logout(),chpw:()=>openChpw(),savepw:()=>savePw(),
  sf:v=>{sf=v;rList()},
  sellstart:()=>startSell(),sellnav:()=>CX?go('sell'):startSell(),cxpick:()=>openCxPick(),cxgo:id=>{setCx(id);closeDlg();go('sell')},recv:()=>PRO_A.receive(),cxadd:()=>cxAdd(),cxren:id=>cxRen(id),cxdel:id=>cxDel(id),
  newsup:()=>openSup(),editsup:id=>openSup(id),supopen:id=>supDetail(id),supbuy:id=>openSupTx(id,'buy'),suppay:id=>openSupTx(id,'pay'),savesup:id=>saveSup(id),savesuptx:id=>saveSupTx(id),delsup:id=>delSup(id),
  adduser:()=>openUser(),edituser:id=>openUser(id),upreset:v=>setPreset(v),saveuser:id=>saveUser(id),deluser:id=>delUser(id),switchu:()=>switchUser(),
  icotog:()=>{const g=$('ico-grid');g.hidden=!g.hidden},
  ico:e=>{const f=$('f-ic');f.value=e;f.dataset.m='1';$('ico-prev').textContent=e;$('ico-grid').hidden=true},
  preset:i=>{const x=PRESET[+i],f=$('f-ic');$('f-name').value=x[1];f.value=x[0];f.dataset.m='1';$('ico-prev').textContent=x[0];$('f-price').focus()},
  closedlg:closeDlg
};
Object.assign(A,PRO_A);
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(t&&A[t.dataset.act]){if(t.tagName==='LABEL')return;A[t.dataset.act](t.dataset.a,t,e)}});
document.addEventListener('change',e=>{const t=e.target.closest('[data-chg]');if(t&&A[t.dataset.chg])A[t.dataset.chg](t.dataset.a,t,e)});
document.addEventListener('input',e=>{
  const t=e.target.closest('[data-in]');if(!t)return;
  const k=t.dataset.in;
  if(k==='rl')rList();else if(k==='rp')rProd();else if(k==='ri'){invLimit=60;rInv()}else if(k==='rc')rCart();
  else if(k==='icn'){const f=$('f-ic');if(f&&!f.dataset.m){const s=sugIc($('f-name').value);f.value=s;$('ico-prev').textContent=s||'＋'}}
  else if(k==='cfg'){S.cfg[t.dataset.a]=t.value;save();headerUpdate()}
  else if(PRO_IN[k])PRO_IN[k](t)
});

/* ---------- عرض ---------- */
function headerUpdate(){
  const td=dayKey(Date.now()),sum=S.s.filter(s=>dayKey(saleTs(s))===td).reduce((a,s)=>a+s.v,0);
  $('today').textContent=fmt(sum);$('today2').textContent=fmt(sum);
  const tds=S.s.filter(s=>dayKey(saleTs(s))===td),hr=new Date().getHours();
  $('h-today').textContent=fmt(sum);$('h-n').textContent=tds.length;$('h-g').textContent=fmt(tds.reduce((a,s)=>a+(s.g||0),0));
  $('h-hello').textContent=(hr<12?'صباح الخير':hr<18?'نهارك سعيد':'مساء الخير')+'، أهلاً بك';
  $('h-cx').innerHTML=CX?ic('cash')+esc(cxName(CX))+' ⇄':'';$('h-cx').hidden=!CX;
  {const s=curSh();$('h-sh').hidden=!CX||S.cfg.shiftReq!=='1';$('h-sh').innerHTML=s?'🟢 الدوام مفتوح':'⚪ فتح دوام'}
  $('h-date').textContent=new Date().toLocaleDateString('ar-DZ',{weekday:'long',day:'numeric',month:'long'});
  $('shopn').textContent=shopName();$('shopn2').textContent=shopName();
  document.title=shopName();
}
function renderAll(){
  headerUpdate();bkBanner();
  if(view==='home')rHome();else if(view==='sup')rSup();
  if(view==='sell'){rList();rCart()}
  else if(view==='prod')rProd();
  else if(view==='inv')rInv();
  else if(view==='debt')rDebt();
  else if(view==='exp')rExp();
  else if(view==='rep')rRep();
  else if(view==='set')rSet();
  if(view!=='sell')$('cartbar').hidden=true;
}

addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;if(view==='set')rSet()});
addEventListener('appinstalled',()=>{ip=null;if(view==='set')rSet()});
addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(VIEWS.includes(v)&&v!==view)go(v)});
addEventListener('resize',()=>{if(view==='rep')rRep()});
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
applyTheme();save();
go(VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'home');

/* ---------- الحسابات والدخول (قفل محلي؛ لكل حساب بياناته المستقلة) ---------- */
const rnd=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
function loadAcct(a){
  AUTH=a;DK=a.k||'dm';let o=null;try{o=rdKey(DK)}catch(e){}
  S=norm(o);if(a.shop&&!S.cfg.shop)S.cfg.shop=a.shop;
  Object.keys(cart).forEach(k=>delete cart[k]);Object.keys(CARTS).forEach(k=>delete CARTS[k]);CX=null;payDebt=false;
}
function isIn(){const a=ACC.find(x=>x.id===(sessionStorage.getItem(SK)||localStorage.getItem(SK)));if(a){loadAcct(a);return true}return false}
function pwField(id,label,ph,ac){return `<label class="field"><span>${label}</span><div class="pw">${ic('lock')}<input id="${id}" type="password" placeholder="${ph||''}" autocomplete="${ac||'new-password'}"><button type="button" class="eye" data-act="eye" data-a="${id}" aria-label="إظهار أو إخفاء كلمة المرور">${ic('eye')}</button></div></label>`}
let lgMode='login',lgSel=null;
function showLogin(mode){
  document.body.classList.add('locked');if(mode!=='user')AUTH=null;
  lgMode=mode||(ACC.length?'login':'setup');
  if(lgMode==='user'){showUserPick();return}
  if(lgMode!=='setup'){const id=lgSel||localStorage.getItem(LK);lgSel=(ACC.find(x=>x.id===id)||ACC[0]).id}
  const sel=ACC.find(x=>x.id===lgSel),L=$('login');L.hidden=false;
  const art=`<div class="lg-art"><div class="lg-logo"><img src="icon-192.png" alt=""></div>
    <h1>دفتر المحل</h1><p>مبيعاتك ومخزونك وديونك في مكان واحد، حتى بدون إنترنت.</p>
    <ul class="lg-feat"><li>${ic('cart')}بيع سريع بالباركود</li><li>${ic('doc')}فواتير جاهزة للطباعة</li><li>${ic('chart')}تقارير الربح</li></ul></div>`;
  let body;
  if(lgMode==='login'){
    body=`<h2>${ACC.length>1?'اختر حسابك':'مرحباً بعودتك'}</h2><p class="muted">${ACC.length>1?'اضغط على حسابك ثم اكتب كلمة المرور.':'سجّل دخولك لفتح دفتر محلك.'}</p>
    <div class="acc-list" role="group" aria-label="الحسابات المسجّلة على هذا الجهاز">${ACC.map(a=>`<button type="button" class="acc ${a.id===lgSel?'on':''}" data-act="pick" data-a="${a.id}" aria-pressed="${a.id===lgSel}">${av(a.u)}<span><b>${esc(a.u)}</b><small>${esc(a.shop||'بدون اسم محل')}</small></span></button>`).join('')}</div>
    <form id="lf" novalidate>${pwField('lg-p','كلمة مرور «'+esc(sel.u)+'»','','current-password')}
      <label class="chk"><input type="checkbox" id="lg-r" checked><span>أبقِني مسجّلاً على هذا الجهاز</span></label>
      <div class="lg-err" id="lg-e" role="alert"></div>
      <button class="btn gold block lg-go" type="submit">فتح الحساب</button></form>
    <div class="lg-alt"><button class="btn out block" type="button" data-act="newacc">${ic('plus')}إنشاء حساب جديد</button>
      <button class="lg-link" type="button" data-act="forgot">نسيت كلمة المرور؟</button></div>`;
  }else if(lgMode==='reset'){
    body=`<h2>كلمة مرور جديدة</h2><p class="muted">للحساب «${esc(sel.u)}». تبقى بياناته كما هي.</p>
    <form id="lf" novalidate>${pwField('lg-p','كلمة المرور الجديدة','4 أحرف أو أرقام على الأقل')}${pwField('lg-p2','تأكيد كلمة المرور')}
      <div class="lg-err" id="lg-e" role="alert"></div><button class="btn gold block lg-go" type="submit">حفظ وفتح الحساب</button></form>
    <div class="lg-alt"><button class="lg-link" type="button" data-act="back">رجوع</button></div>`;
  }else{
    body=`<h2>${ACC.length?'حساب جديد':'أنشئ حسابك'}</h2><p class="muted">${ACC.length?'حساب مستقل بمنتجاته وفواتيره وديونه، لا يختلط ببيانات الحسابات الأخرى.':'خطوة واحدة فقط: اختر اسماً وكلمة مرور تحمي بيانات محلك على هذا الجهاز.'}</p>
    <form id="lf" novalidate>
      <label class="field"><span>اسم المحل</span><div class="pw">${ic('store')}<input id="lg-s" autocomplete="organization" placeholder="مثال: سوبيريت الأمل"></div></label>
      <label class="field"><span>اسم مستخدم المتجر <small class="muted">(واحد لكل المتجر مهما بلغ عدد عمّاله)</small></span><div class="pw">${ic('user')}<input id="lg-u" autocomplete="username" placeholder="مثال: amal-market"></div></label>
      ${pwField('lg-p','كلمة المرور','4 أحرف أو أرقام على الأقل')}${pwField('lg-p2','تأكيد كلمة المرور')}
      <label class="chk"><input type="checkbox" id="lg-r" checked><span>أبقِني مسجّلاً على هذا الجهاز</span></label>
      <div class="lg-err" id="lg-e" role="alert"></div>
      <button class="btn gold block lg-go" type="submit">${ACC.length?'إنشاء الحساب':'إنشاء الحساب والدخول'}</button></form>
    ${ACC.length?`<div class="lg-alt"><button class="lg-link" type="button" data-act="back">لدي حساب مسجّل، رجوع</button></div>`:''}`;
  }
  L.innerHTML=art+`<div class="lg-card">${body}</div>`;
  $('lf').addEventListener('submit',submitLogin);
  setTimeout(()=>{const f=$(lgMode==='setup'?'lg-s':'lg-p');if(f)f.focus()},60);
}
function lgErr(m){const e=$('lg-e');e.textContent=m;const c=document.querySelector('.lg-card');c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake')}
async function submitLogin(ev){
  ev.preventDefault();
  if(lgMode==='user')return submitUser();
  const p=$('lg-p').value;let a;
  if(lgMode==='login'){
    a=ACC.find(x=>x.id===lgSel);
    const lk='a:'+a.id,w=lockLeft(lk);if(w)return lgErr(lockMsg(w));
    if(!await chkHash(p,a.salt,a.h)){lockBad(lk);audit('محاولة دخول فاشلة','المتجر '+a.u);return lgErr(lockLeft(lk)?lockMsg(lockLeft(lk)):'كلمة المرور غير صحيحة')}
    lockGood(lk);if(await upgHash(a,p))saveAcc();
  }else{
    if(p.length<4)return lgErr('كلمة المرور قصيرة: 4 أحرف أو أرقام على الأقل');
    if(p!==$('lg-p2').value)return lgErr('كلمتا المرور غير متطابقتين');
    if(lgMode==='reset'){a=ACC.find(x=>x.id===lgSel);a.salt=rnd();a.h=await mkHash(p,a.salt)}
    else{
      const u=$('lg-u').value.trim().replace(/\s+/g,' '),s=$('lg-s').value.trim();
      if(!u)return lgErr('اكتب اسم المستخدم');
      if(ACC.some(x=>x.u.toLowerCase()===u.toLowerCase()))return lgErr('اسم المستخدم هذا مسجّل لمتجر آخر. لكل متجر اسم مستخدم واحد لا يتكرر.');
      const id=rnd(),salt=rnd();
      a={id,u,salt,h:await mkHash(p,salt),shop:s,k:ACC.length?'dm_'+id:'dm'};ACC.push(a);
    }
    saveAcc();
  }
  if(lgMode==='setup'){loadAcct(a);if(a.shop)S.cfg.shop=a.shop;save()}
  if($('lg-r')&&$('lg-r').checked){localStorage.setItem(SK,a.id);sessionStorage.removeItem(SK)}else{sessionStorage.setItem(SK,a.id);localStorage.removeItem(SK)}
  localStorage.setItem(LK,a.id);loadAcct(a);unlock();
}
function unlock(){
  if(S.us.length&&!resumeUser()){showLogin('user');return}
  finish();
}
function finish(){
  document.body.classList.remove('locked');$('login').hidden=true;$('login').innerHTML='';
  applyTheme();applyRole();armLock();audit('دخول','');save();go('home');note('أهلاً بك '+(CU?CU.name:AUTH.u));
}
function resumeUser(){const u=S.us.find(x=>x.id===sessionStorage.getItem('dm_u'));CU=u||null;return !!u}
function applyRole(){
  PERMS.forEach(p=>document.body.classList.toggle('no-'+p[0],!can(p[0])));
  ['who-m','who-d'].forEach(id=>{const b=$(id);b.hidden=!CU;if(CU)b.innerHTML=av(CU.name)+`<span>${esc(CU.name)}</span>`});
}
let lgUser=null;
function showUserPick(){
  const L=$('login');L.hidden=false;lgUser=(S.us.find(x=>x.id===lgUser)||S.us[0]).id;
  L.innerHTML=`<div class="lg-art"><div class="lg-logo"><img src="icon-192.png" alt=""></div><h1>${esc(S.cfg.shop||AUTH.shop||'دفتر المحل')}</h1><p>من يعمل الآن؟ اختر ملفّك وأدخل رمزك.</p></div>
  <div class="lg-card"><h2>تسجيل الدخول</h2>
    <label class="field"><span>اسم مستخدم المتجر</span><div class="pw">${ic('store')}<input value="${esc(AUTH.u)}" readonly tabindex="-1" aria-readonly="true"></div></label>
    <div class="field" style="margin-bottom:6px"><span>من أنت؟ اختر ملفّك ثم أدخل رمزك</span></div>
    <div class="acc-list">${S.us.map(u=>`<button type="button" class="acc ${u.id===lgUser?'on':''}" data-act="pickuser" data-a="${u.id}">${av(u.name)}<span><b>${esc(u.name)}</b><small>${userLabel(u)}</small></span></button>`).join('')}</div>
    <form id="lf" novalidate>${pwField('lg-p','الرمز (PIN)','','off').replace('type="password"','type="password" inputmode="numeric"')}
      <div class="lg-err" id="lg-e" role="alert"></div><button class="btn gold block lg-go" type="submit">دخول</button></form>
    <div class="lg-alt"><button class="lg-link" type="button" data-act="forgotpin">نسيت الرمز؟ (بكلمة مرور المتجر)</button><button class="lg-link" type="button" data-act="logout">خروج من المتجر</button></div></div>`;
  $('lf').addEventListener('submit',submitLogin);setTimeout(()=>{const f=$('lg-p');if(f)f.focus()},60);
}
async function submitUser(){
  const u=S.us.find(x=>x.id===lgUser);
  const lk='u:'+AUTH.id+':'+u.id,w=lockLeft(lk);if(w)return lgErr(lockMsg(w));
  if(!await chkHash($('lg-p').value,u.salt,u.h)){lockBad(lk);audit('رمز خاطئ','المستخدم '+u.name);return lgErr(lockLeft(lk)?lockMsg(lockLeft(lk)):'الرمز غير صحيح')}
  lockGood(lk);if(await upgHash(u,$('lg-p').value))save();
  CU=u;sessionStorage.setItem('dm_u',u.id);finish();audit('دخول مستخدم',u.name);save();
}
function switchUser(){audit('تبديل المستخدم','');stashCart();Object.keys(cart).forEach(k=>delete cart[k]);clrPx();CX=null;try{sessionStorage.removeItem('dm_cx')}catch(e){}CU=null;sessionStorage.removeItem('dm_u');if(S.us.length)showLogin('user')}
function permBoxes(sel,full){return PERMS.map(p=>`<label class="chk pm"><input type="checkbox" class="pmc" value="${p[0]}" ${full||sel.includes(p[0])?'checked':''} ${full?'disabled':''}><span>${p[1]}</span></label>`).join('')}
function openUser(id){
  if(!can('users'))return note('ليست لديك صلاحية إدارة المستخدمين');
  const u=id?S.us.find(x=>x.id===id):null,first=!S.us.length&&!u;
  const full=u?isFull(u):false,perms=u?(u.perms||[]):PRESETS[0].p;
  dlg(dhead(u?'تعديل المستخدم':'إضافة مستخدم')+`<div class="db">${first?`<p class="muted sm">أول مرة: أنشئ ملفّك كمالك (كامل الصلاحيات) أولاً حتى لا تفقد التحكم.</p>${fld('u-on','اسمك (المالك)','المالك','autocomplete="off"')}${fld('u-op','رمزك (4 أرقام أو أكثر)','','type="password" inputmode="numeric" autocomplete="off"')}<hr style="border:0;border-top:1px dashed var(--line);margin:14px 0">`:''}
    ${fld('u-n',first?'اسم المستخدم الجديد':'الاسم',u?u.name:'','autocomplete="off"')}
    <div class="field"><span>نوع الصلاحيات</span><div class="presets">${PRESETS.map(x=>`<button type="button" class="chip" data-act="upreset" data-a="${x.id}" title="${x.d}">${x.n}</button>`).join('')}<button type="button" class="chip" data-act="upreset" data-a="full">⭐ كامل الصلاحيات</button></div>
      <input type="hidden" id="u-full" value="${full?'1':''}">
      <div class="perm-note" id="u-note">${full?'كامل الصلاحيات: يشمل أي صلاحية جديدة تُضاف مستقبلاً تلقائياً.':'اختر نوعاً جاهزاً أو حدّد الصلاحيات بنفسك:'}</div>
      <div class="perm-list" id="u-perms">${permBoxes(perms,full)}</div></div>
    ${S.cx.length>1?`<div class="field"><span>الصناديق المسموح بها</span><div class="perm-list" id="u-cxs">${S.cx.map(c=>`<label class="chk pm"><input type="checkbox" class="cxc" value="${c.id}" ${u&&(u.cxs||[]).includes(c.id)?'checked':''}><span>${esc(c.name)}</span></label>`).join('')}</div><div class="perm-note">حدّد صندوقاً أو أكثر ليبيع منها فقط. بدون تحديد = كل الصناديق. (المالك يرى الكل دائماً)</div></div>`:''}
    ${fld('u-p',u?'رمز جديد (اتركه فارغاً ليبقى كما هو)':'رمزه (4 أرقام أو أكثر)','','type="password" inputmode="numeric" autocomplete="off"')}
    <div class="df"><button class="btn" data-act="saveuser" data-a="${id||''}">حفظ</button><button class="btn out" data-act="closedlg">إلغاء</button></div></div>`);
}
function setPreset(v){
  const full=v==='full',pr=PRESETS.find(x=>x.id===v);
  $('u-full').value=full?'1':'';
  document.querySelectorAll('[data-act=upreset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.a===v)));
  document.querySelectorAll('#u-perms .pmc').forEach(c=>{c.disabled=full;c.checked=full||(pr?pr.p.includes(c.value):c.checked)});
  $('u-note').textContent=full?'كامل الصلاحيات: يشمل أي صلاحية جديدة تُضاف مستقبلاً تلقائياً.':(pr?pr.d+' — يمكنك تعديل الخانات:':'حدّد الصلاحيات:');
}
async function mkUser(name,full,perms,pin){const salt=rnd();return{id:rnd(),name,role:full?'owner':'staff',perms:full?[]:perms,salt,h:await mkHash(pin,salt)}}
async function saveUser(id){
  if(!can('users'))return;
  const first=!S.us.length&&!id,n=$('u-n').value.trim(),p=$('u-p').value;
  const full=!!$('u-full').value,perms=[...document.querySelectorAll('#u-perms .pmc')].filter(c=>c.checked).map(c=>c.value);
  let cxs=[...document.querySelectorAll('#u-cxs .cxc')].filter(c=>c.checked).map(c=>c.value);if(cxs.length===S.cx.length)cxs=[];
  if(!n)return note('اكتب اسم المستخدم');
  if(S.us.some(x=>x.id!==id&&x.name.toLowerCase()===n.toLowerCase()))return note('هذا الاسم موجود');
  if(!full&&!perms.length)return note('حدّد صلاحية واحدة على الأقل');
  if(id){
    const u=S.us.find(x=>x.id===id);if(p&&p.length<4)return note('الرمز قصير: 4 خانات على الأقل');
    const was=isFull(u);u.name=n;u.role=full?'owner':'staff';u.perms=full?[]:perms;u.cxs=full?[]:cxs;
    if(!S.us.some(isFull)){u.role='owner';return note('يجب أن يبقى مستخدم واحد على الأقل بكامل الصلاحيات')}
    if(p){u.salt=rnd();u.h=await mkHash(p,u.salt)}
    audit('تعديل مستخدم',n+' · '+(full?'كامل الصلاحيات':perms.length+' صلاحية'));save();closeDlg();applyRole();renderAll();note('تم حفظ '+n);return;
  }
  if(p.length<4)return note('الرمز قصير: 4 خانات على الأقل');
  let ow=null;
  if(first){const on=$('u-on').value.trim(),op=$('u-op').value;if(!on)return note('اكتب اسمك');if(op.length<4)return note('رمزك قصير: 4 خانات على الأقل');if(on.toLowerCase()===n.toLowerCase())return note('اختر اسماً مختلفاً للمستخدم الجديد');ow=await mkUser(on,true,[],op)}
  const nu=await mkUser(n,full,perms,p);nu.cxs=full?[]:cxs;
  if(ow){S.us.push(ow);CU=ow;sessionStorage.setItem('dm_u',ow.id)}
  audit('إضافة مستخدم',n+' · '+(full?'كامل الصلاحيات':perms.length+' صلاحية'));S.us.push(nu);save();closeDlg();applyRole();renderAll();note('تمت إضافة '+n);
}
function delUser(id){
  if(!can('users'))return;
  const u=S.us.find(x=>x.id===id);if(!u||(CU&&CU.id===id))return;
  if(isFull(u)&&S.us.filter(isFull).length<2)return note('لا يمكن حذف المستخدم الوحيد بكامل الصلاحيات');
  if(!confirm('حذف المستخدم «'+u.name+'»؟ تبقى فواتيره محفوظة.'))return;
  audit('حذف مستخدم',u.name);S.us=S.us.filter(x=>x.id!==id);save();renderAll();
}

/* ---------- الرئيسية ---------- */
function greet(){const h=new Date().getHours();return h<12?'صباح الخير':h<18?'نهارك سعيد':'مساء الخير'}
function rHome(){
  const td=dayKey(Date.now()),tds=S.s.filter(s=>dayKey(saleTs(s))===td),sum=tds.reduce((a,s)=>a+s.v,0),prof=tds.reduce((a,s)=>a+(s.g||0),0);
  const bad=S.p.filter(p=>p.qty<=p.min).length,debts=S.d.reduce((a,d)=>a+d.v,0),owed=S.sp.reduce((a,s)=>a+s.bal,0);
  const nm=CU?CU.name:(AUTH?AUTH.u:'');
  const card=(perm,act,a,cls,icn,title,sub,badge)=>can(perm)?`<button class="hc ${cls}" data-act="${act}"${a?` data-a="${a}"`:''}><span class="hi">${ic(icn)}</span><span class="ht"><b>${title}</b><small>${sub}</small></span>${badge?`<span class="hb">${badge}</span>`:''}</button>`:'';
  $('home').innerHTML=`<div class="hero home-hero"><div class="hero-t"><span>${greet()}، ${esc(nm)}</span><span>${new Date().toLocaleDateString('ar-DZ',{weekday:'long',day:'numeric',month:'long'})}</span></div>
    <div class="hero-n"><span>مبيعات اليوم</span><b>${fmt(sum)}</b></div>
    <div class="hero-s"><span><b>${tds.length}</b>فاتورة</span>${can('rep')?`<span><b>${fmt(prof)}</b>ربح</span>`:''}<span><b>${cxAllowed().length}</b>${cxAllowed().length>1?'صناديق':'صندوق'}</span></div>${typeof sparkSvg==='function'?sparkSvg():''}</div>
  <div class="home-grid">
    ${card('sell','sellstart','','go','cash','بدء البيع',cxAllowed().length>1?'اختر الصندوق ثم ابدأ':'ابدأ البيع الآن','')}
    ${card('prodView','go','prod','c-prod','box','السلع',S.p.length+' سلعة',bad?bad+' ناقصة':(S.p.some(p=>exSt(p))?'صلاحية':''))}
    ${card('inv','go','inv','c-inv','doc','الفواتير',S.i.filter(v=>dayKey(v.ts)===td).length+' اليوم','')}
    ${card('debt','go','debt','c-debt','wallet','الديون',debts?'عند الزبائن '+fmt(debts):'لا توجد ديون','')}
    ${card('sup','go','sup','c-sup','truck','الموردون',owed?'علينا '+fmt(owed):S.sp.length+' مورد','')}
    ${card('expenses','go','exp','c-exp','wallet','المصاريف','الكراء والأجور والفواتير','')}
    ${card('rep','go','rep','c-rep','chart','التقارير','المبيعات والأرباح','')}
    ${card('set','go','set','c-set','gear','الإعدادات','المحل والصناديق والمستخدمون','')}
  </div>`;
}
function startSell(){
  if(!can('sell'))return note('ليست لديك صلاحية البيع');
  const al=cxAllowed();if(!al.length)return note('لا يوجد صندوق مسموح لك. اطلب من المسؤول تحديده');
  if(al.length>1)openCxPick();else{setCx(al[0].id);go('sell')}
}

/* ---------- الصناديق (caisses) ---------- */
function openCxPick(){
  const td=dayKey(Date.now());
  dlg(dhead('اختر الصندوق')+`<div class="db"><p class="muted sm" style="margin:0 0 10px">اختر الصندوق (caisse) الذي ستبيع منه. لكل صندوق فاتورته المفتوحة الخاصة.</p>
    <div class="cx-list">${cxAllowed().map(c=>{const iv=S.i.filter(v=>v.cx===c.id&&dayKey(v.ts)===td),sum=iv.reduce((a,v)=>a+v.total,0);
      const it=c.id===CX?cart:((CARTS[c.id]||{}).items||{}),open=Object.values(it).reduce((a,b)=>a+b,0);
      return `<button class="cx-card ${c.id===CX?'on':''}" data-act="cxgo" data-a="${c.id}"><span class="hi">${ic('cash')}</span><span class="n"><b>${esc(c.name)}</b><small>اليوم: ${fmt(sum)} · ${iv.length} فاتورة</small></span>${open?`<span class="hb">${open} قطعة مفتوحة</span>`:''}</button>`}).join('')}</div>
    ${can('set')?`<div class="df"><button class="btn out" data-act="cxadd">${ic('plus')}إضافة صندوق</button></div>`:''}</div>`);
}
function cxAdd(){
  if(!can('set'))return;
  const n=(prompt('اسم الصندوق الجديد (مثال: الصندوق 2)',`الصندوق ${S.cx.length+1}`)||'').trim();if(!n)return;
  if(S.cx.some(x=>x.name===n))return note('هذا الاسم موجود');
  S.cx.push({id:rnd(),name:n});save();renderAll();if($('dlg').open)openCxPick();note('تمت إضافة '+n)
}
function cxRen(id){
  const c=S.cx.find(x=>x.id===id);if(!c||!can('set'))return;
  const n=(prompt('اسم الصندوق',c.name)||'').trim();if(!n||n===c.name)return;
  if(S.cx.some(x=>x.name===n))return note('هذا الاسم موجود');
  c.name=n;save();renderAll()
}
function cxDel(id){
  if(!can('set'))return;if(S.cx.length<2)return note('يجب أن يبقى صندوق واحد على الأقل');
  const c=S.cx.find(x=>x.id===id);if(!c||!confirm('حذف «'+c.name+'»؟ تبقى فواتيره القديمة محفوظة.'))return;
  if(CX===id){CX=null;Object.keys(cart).forEach(k=>delete cart[k])}
  delete CARTS[id];S.cx=S.cx.filter(x=>x.id!==id);save();if(view==='sell')go('home');else renderAll()
}

/* ---------- الموردون ---------- */
function rSup(){
  const owed=S.sp.reduce((a,s)=>a+s.bal,0);
  $('sups').innerHTML=`<div class="tiles"><div class="tile"><small>عدد الموردين</small><b>${S.sp.length}</b></div><div class="tile ${owed?'warn':''}"><small>المستحق علينا لهم</small><b>${fmt(owed)}</b></div></div>
  <div class="inrow" style="margin-bottom:12px"><button class="btn" data-act="newsup">${ic('plus')}مورد جديد</button></div>
  ${S.sp.length?`<div class="list">${S.sp.slice().sort((a,b)=>b.bal-a.bal).map(s=>`<button class="row click" data-act="supopen" data-a="${s.id}">${av(s.name)}<div class="n"><b>${esc(s.name)}</b><small>${s.phone?esc(s.phone):'بدون هاتف'}</small></div><span class="tag ${s.bal?'debt':''}">${s.bal?'علينا '+fmt(s.bal):'لا دين'}</span></button>`).join('')}</div>`
  :`<div class="empty"><b>لا يوجد موردون بعد</b>أضف مورداً لتسجّل مشترياتك بالدين ودفعاتك له وتعرف كم عليك له.</div>`}`;
}
function openSup(id){
  const s=id?S.sp.find(x=>x.id===id):{name:'',phone:'',note:''};
  dlg(dhead(id?'تعديل المورد':'مورد جديد')+`<div class="db">${fld('sp-n','اسم المورد / الشركة',s.name,'autocomplete="off"')}${fld('sp-p','الهاتف',s.phone||'','type="tel" inputmode="tel" autocomplete="off"')}${fld('sp-o','ملاحظة (اختياري)',s.note||'','autocomplete="off"')}
    <div class="df"><button class="btn" data-act="savesup" data-a="${id||''}">حفظ</button><button class="btn out" data-act="closedlg">إلغاء</button></div></div>`);
  if(!id)setTimeout(()=>{const f=$('sp-n');if(f)f.focus()},50);
}
function saveSup(id){
  const n=$('sp-n').value.trim();if(!n)return note('اكتب اسم المورد');
  if(S.sp.some(x=>x.id!==id&&x.name.toLowerCase()===n.toLowerCase()))return note('هذا المورد موجود');
  const o={name:n,phone:$('sp-p').value.trim(),note:$('sp-o').value.trim()};
  if(id)Object.assign(S.sp.find(x=>x.id===id),o);else S.sp.push(Object.assign({id:rnd(),bal:0,log:[]},o));
  save();closeDlg();renderAll();note('تم حفظ المورد');
}
function supDetail(id){
  const s=S.sp.find(x=>x.id===id);if(!s)return;
  dlg(dhead(esc(s.name))+`<div class="db"><div class="tiles" style="grid-template-columns:1fr"><div class="tile ${s.bal?'warn':''}"><small>المستحق علينا لهذا المورد</small><b>${fmt(s.bal)}</b></div></div>
    <div class="df"><button class="btn" data-act="supbuy" data-a="${s.id}">شراء بالدين</button><button class="btn gold" data-act="suppay" data-a="${s.id}">تسجيل دفعة</button></div>
    <div class="df">${s.phone?`<a class="btn out" href="tel:${esc(s.phone)}">اتصال</a>`:''}<button class="btn out" data-act="editsup" data-a="${s.id}">${ic('edit')}تعديل</button><button class="btn red" data-act="delsup" data-a="${s.id}">${ic('trash')}حذف</button></div>
    <h3 style="margin-top:18px">السجل</h3>${s.log.length?`<div class="list">${s.log.slice(-30).reverse().map(l=>`<div class="row"><div class="n"><b>${l.t==='buy'?'شراء بالدين':'دفعة'}</b><small>${dt(l.ts)}${l.n?' · '+esc(l.n):''}</small></div><b>${l.t==='buy'?'+':'−'} ${fmt(l.v)}</b></div>`).join('')}</div>`:`<div class="empty" style="padding:16px">لا توجد عمليات بعد.</div>`}</div>`);
}
function openSupTx(id,t){
  const s=S.sp.find(x=>x.id===id);if(!s)return;
  dlg(dhead((t==='buy'?'شراء بالدين من ':'دفعة إلى ')+esc(s.name))+`<div class="db">${t==='pay'?`<p class="muted sm" style="margin:0 0 8px">المستحق الآن: ${fmt(s.bal)}</p>`:''}${fld('tx-v','المبلغ (دج)','','type="number" inputmode="decimal" min="0"')}${fld('tx-n','ملاحظة (مثال: رقم الفاتورة)','','autocomplete="off"')}
    <div class="df"><button class="btn" data-act="savesuptx" data-a="${id}|${t}">حفظ</button><button class="btn out" data-act="supopen" data-a="${id}">رجوع</button></div></div>`);
  setTimeout(()=>{const f=$('tx-v');if(f)f.focus()},50);
}
function saveSupTx(k){
  const [id,t]=k.split('|'),s=S.sp.find(x=>x.id===id),v=parseFloat($('tx-v').value);
  if(!s||!(v>0))return note('اكتب مبلغاً صحيحاً');
  if(t==='pay'&&v>s.bal)return note('المبلغ أكبر من المستحق ('+fmt(s.bal)+')');
  s.bal+=t==='buy'?v:-v;s.log.push({ts:Date.now(),t,v,n:$('tx-n').value.trim()});
  save();renderAll();supDetail(id);note('تم التسجيل');
}
function delSup(id){
  const s=S.sp.find(x=>x.id===id);if(!s)return;
  if(!confirm('حذف المورد «'+s.name+'» وسجلّه؟'+(s.bal?' عليه مستحق '+fmt(s.bal)+'.':'')))return;
  S.sp=S.sp.filter(x=>x.id!==id);save();closeDlg();renderAll();
}
A.pickuser=id=>{lgUser=id;showUserPick()};
A.forgotpin=async()=>{const p=prompt('اكتب كلمة مرور المتجر لإعادة ضبط المستخدمين');if(p===null)return;
  if(!await chkHash(p,AUTH.salt,AUTH.h))return lgErr('كلمة مرور المتجر غير صحيحة');
  if(!confirm('سيتم حذف ملفات المستخدمين وتبقى كل البيانات. تنشئها من جديد من الإعدادات. متابعة؟'))return;
  S.us=[];CU=null;sessionStorage.removeItem('dm_u');save();finish()};
function logout(){audit('خروج من المتجر','');save();snapNow();CU=null;sessionStorage.removeItem('dm_u');if(AUTH)localStorage.setItem(LK,AUTH.id);localStorage.removeItem(SK);sessionStorage.removeItem(SK);closeDlg();lgSel=null;showLogin('login')}
function openChpw(){
  dlg(dhead('تغيير كلمة المرور')+`<div class="db">${fld('cp-o','كلمة المرور الحالية','','type="password" autocomplete="current-password"')}
    ${fld('cp-n','كلمة المرور الجديدة','','type="password" autocomplete="new-password"')}${fld('cp-n2','تأكيد الجديدة','','type="password" autocomplete="new-password"')}
    <div class="df"><button class="btn" data-act="savepw">حفظ</button><button class="btn out" data-act="closedlg">إلغاء</button></div></div>`);
}
async function savePw(){
  const o=$('cp-o').value,n=$('cp-n').value;
  if(!await chkHash(o,AUTH.salt,AUTH.h))return note('كلمة المرور الحالية غير صحيحة');
  if(n.length<4)return note('الجديدة قصيرة: 4 أحرف على الأقل');
  if(n!==$('cp-n2').value)return note('كلمتا المرور غير متطابقتين');
  AUTH.salt=rnd();AUTH.h=await mkHash(n,AUTH.salt);saveAcc();audit('تغيير كلمة مرور المتجر','');save();
  closeDlg();note('تم تغيير كلمة المرور');
}
A.eye=id=>{const i=$(id);i.type=i.type==='password'?'text':'password'};
A.pick=id=>{lgSel=id;showLogin('login')};
A.newacc=()=>showLogin('setup');
A.back=()=>showLogin('login');
A.forgot=()=>{if(confirm('سيُطلب منك اختيار كلمة مرور جديدة لهذا الحساب، وتبقى بياناته كما هي. هل تريد المتابعة؟'))showLogin('reset')};
if(isIn()){if(S.us.length&&!resumeUser())showLogin('user');else{document.body.classList.remove('locked');$('login').hidden=true;applyTheme();applyRole();{const sc=sessionStorage.getItem('dm_cx');if(S.cx.some(x=>x.id===sc))setCx(sc)}if(view==='sell'&&!CX)go('home');else renderAll()}}else showLogin();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
