'use strict';
/* دفتر المحل — Aura: إضاءة حيّة، مؤشّر تنقّل منزلق، أرقام تعدّ، سلعة تطير للفاتورة، لحظة إتمام البيع */
const RM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
let _payLock=false;

/* --- الإضاءة تتبع حالة البيع --- */
function auraSet(){
  if(_payLock)return;
  document.body.dataset.aura=(typeof cart!=='undefined'&&Object.keys(cart).length)?'cart':'idle';
}

/* --- مؤشّر التنقل المنزلق --- */
function navInd(){
  const nav=document.querySelector('.nav');if(!nav)return;
  let ind=nav.querySelector('.ind');
  if(!ind){ind=document.createElement('span');ind.className='ind';ind.setAttribute('aria-hidden','true');nav.prepend(ind)}
  const b=nav.querySelector('.nb[aria-current=page]');
  if(!b||!b.offsetWidth){nav.classList.remove('has-ind');return}
  ind.style.width=b.offsetWidth+'px';ind.style.height=b.offsetHeight+'px';
  ind.style.transform=`translate(${b.offsetLeft}px,${b.offsetTop}px)`;
  nav.classList.add('has-ind');
}
function navWatch(){
  const nav=document.querySelector('.nav');if(!nav)return;
  new MutationObserver(()=>requestAnimationFrame(navInd)).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']});
  addEventListener('resize',()=>requestAnimationFrame(navInd));
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(navInd);
  setTimeout(navInd,300);navInd();
}

/* --- أرقام تعدّ صعوداً --- */
function tweenWatch(id){
  const el=document.getElementById(id);if(!el)return;
  const num=t=>parseFloat(String(t).replace(/[^\d.\-]/g,''))||0;
  let cur=num(el.textContent),busy=false,raf=0;
  new MutationObserver(()=>{
    if(busy)return;
    const txt=el.textContent,to=num(txt);
    if(RM()||to===cur||!isFinite(to)){cur=to;return}
    const from=cur;cur=to;const t0=performance.now();
    cancelAnimationFrame(raf);
    const step=t=>{
      const k=Math.min(1,(t-t0)/420),e=1-Math.pow(1-k,3);
      busy=true;el.textContent=k<1?fmt(Math.round(from+(to-from)*e)):txt;
      requestAnimationFrame(()=>{busy=false});
      if(k<1)raf=requestAnimationFrame(step)
    };
    raf=requestAnimationFrame(step);
  }).observe(el,{childList:true,characterData:true,subtree:true});
}

/* --- السلعة تطير إلى الفاتورة + اهتزاز خفيف --- */
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-act=add]');
  if(!t){const k=e.target.closest&&e.target.closest('.np button');if(k)buzz(8);return}
  buzz(12);
  if(RM())return;
  const cb=document.getElementById('cartbar'),rc=document.getElementById('cart');
  const tgt=(cb&&cb.offsetParent!==null&&!cb.hidden)?cb:(rc&&rc.offsetParent!==null?rc:null);
  if(!tgt)return;
  const a=t.getBoundingClientRect(),b=tgt.getBoundingClientRect();
  const x0=a.left+a.width/2-10,y0=a.top+a.height/2-10,x1=b.left+b.width/2-10,y1=b.top+Math.min(b.height/2,40)-10;
  const d=document.createElement('div');d.className='fly';document.body.appendChild(d);
  const an=d.animate([{transform:`translate(${x0}px,${y0}px) scale(1)`,opacity:1},
    {transform:`translate(${(x0+x1)/2}px,${Math.min(y0,y1)-70}px) scale(1.2)`,opacity:1,offset:.45},
    {transform:`translate(${x1}px,${y1}px) scale(.3)`,opacity:.2}],{duration:560,easing:'cubic-bezier(.3,.6,.3,1)'});
  an.onfinish=()=>{d.remove();if(cb&&tgt===cb){cb.classList.remove('bump');void cb.offsetWidth;cb.classList.add('bump')}};
},true);

/* --- لحظة إتمام البيع --- */
function sellBurst(total){
  buzz([18,40,18]);
  _payLock=true;document.body.dataset.aura='pay';
  setTimeout(()=>{_payLock=false;auraSet()},1800);
  if(RM())return;
  const p=document.createElement('div');p.className='burst';p.setAttribute('popover','manual');
  p.innerHTML='<i></i><i></i><i></i><div class="ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><div class="amt">'+fmt(total||0)+'</div>';
  document.body.appendChild(p);
  setTimeout(()=>{try{p.showPopover()}catch(e){}},140);
  setTimeout(()=>{try{p.hidePopover()}catch(e){}p.remove()},1800);
}

/* --- خط المبيعات في بطاقة اليوم (آخر 7 أيام) --- */
function sparkSvg(){
  try{
    const days=[];for(let i=6;i>=0;i--)days.push(dayKey(Date.now()-i*864e5));
    const v=days.map(k=>S.s.filter(s=>dayKey(saleTs(s))===k).reduce((a,s)=>a+s.v,0));
    const mx=Math.max(...v,1),W=300,H=64,pad=6;
    const pts=v.map((x,i)=>[i*(W/6),H-pad-(x/mx)*(H-pad*2)]);
    let d='M'+pts[0][0]+','+pts[0][1];
    for(let i=1;i<pts.length;i++){const[x0,y0]=pts[i-1],[x1,y1]=pts[i],cx=(x0+x1)/2;d+=` C${cx},${y0} ${cx},${y1} ${x1},${y1}`}
    const last=pts[pts.length-1];
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="مبيعات آخر 7 أيام">
      <defs><linearGradient id="spl" x1="0" x2="1"><stop offset="0" stop-color="#38BDF8"/><stop offset=".6" stop-color="#2F8CFF"/><stop offset="1" stop-color="#27E0B0"/></linearGradient>
      <linearGradient id="spg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F8CFF" stop-opacity=".28"/><stop offset="1" stop-color="#2F8CFF" stop-opacity="0"/></linearGradient></defs>
      <path class="ar" d="${d} L${W},${H} L0,${H} Z" fill="url(#spg)"/><path class="ln" d="${d}" pathLength="1000"/>
      <circle cx="${last[0]}" cy="${last[1]}" r="5"/></svg><div class="spark-c"><span>قبل 6 أيام</span><span>آخر 7 أيام</span><span>اليوم</span></div>`;
  }catch(e){return ''}
}

addEventListener('DOMContentLoaded',()=>{navWatch();['r-tot','cb-t','today2'].forEach(tweenWatch);auraSet()});
