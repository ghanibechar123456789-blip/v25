'use strict';
/* دفتر المحل — وحدات متقدمة: تخزين IndexedDB ونسخ يومية، أمان، سجل عمليات */

/* ---------- التخزين: localStorage + IndexedDB ---------- */
function rdKey(k){
  let a=null,b=null;
  try{a=JSON.parse(localStorage.getItem(k))}catch(e){}
  try{b=JSON.parse((window.__idb||{})[k])}catch(e){}
  if(a&&b)return (b._t||0)>(a._t||0)?b:a;
  return a||b;
}
function idbPut(k,v){try{if(!window.__db)return false;window.__db.transaction('kv','readwrite').objectStore('kv').put(v,k);window.__idb[k]=v;return true}catch(e){return false}}
function idbDel(k){try{if(window.__db)window.__db.transaction('kv','readwrite').objectStore('kv').delete(k);delete window.__idb[k]}catch(e){}}
function idbGet(k){return new Promise(r=>{try{const q=window.__db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)}catch(e){r(null)}})}
/* نسخة تلقائية يومية داخل الجهاز (آخر 14 يوماً) */
function snapMaybe(js,force){
  try{
    const day=dayKey(Date.now()),mk='dm_snaps',m=JSON.parse(localStorage.getItem(mk)||'{}'),L=m[DK]||[],tk='t:'+DK;
    /* تُحدَّث نسخة اليوم كل 30 دقيقة (وعند إغلاق الدوام والخروج) حتى تحمل عمل اليوم */
    if(!force&&L.includes(day)&&Date.now()-(m[tk]||0)<30*60000)return;
    if(!idbPut('snap:'+DK+':'+day,js))return;
    if(!L.includes(day))L.push(day);
    while(L.length>14)idbDel('snap:'+DK+':'+L.shift());
    m[DK]=L;m[tk]=Date.now();localStorage.setItem(mk,JSON.stringify(m));
    if(typeof svAuto==='function')svAuto(false);
  }catch(e){}
}
function snapNow(){try{snapMaybe(JSON.stringify(S),true)}catch(e){}}
function snapList(){try{return (JSON.parse(localStorage.getItem('dm_snaps')||'{}')[DK]||[]).slice().reverse()}catch(e){return []}}
async function snapRestore(day){
  const js=await idbGet('snap:'+DK+':'+day);if(!js)return note('النسخة غير موجودة');
  let d;try{d=JSON.parse(js)}catch(e){return note('النسخة تالفة')}
  if(!confirm('استرجاع نسخة يوم '+day+'؟ ستُستبدل بيانات الحساب الحالية (تُحفظ نسخة منها قبل ذلك).'))return;
  try{localStorage.setItem('dm_prev',JSON.stringify(S))}catch(e){}
  S=norm(d);audit('استرجاع نسخة','نسخة '+day);save();Object.keys(cart).forEach(k=>delete cart[k]);closeDlg();renderAll();note('تم الاسترجاع');
}

/* ---------- كلمات المرور: PBKDF2 + قفل بعد المحاولات الخاطئة ---------- */
const hexOf=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function pbk(pw,salt){
  try{
    const enc=new TextEncoder(),k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
    return 'p'+hexOf(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:120000,hash:'SHA-256'},k,256));
  }catch(e){return null}
}
async function legacyHash(pw,salt){
  const s=salt+'|'+pw;
  try{return hexOf(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))}
  catch(e){let h=5381;for(const c of s)h=((h<<5)+h+c.charCodeAt(0))|0;return 'f'+(h>>>0).toString(16)}
}
async function mkHash(pw,salt){return (await pbk(pw,salt))||await legacyHash(pw,salt)}
async function chkHash(pw,salt,h){return (h&&h[0]==='p')?(await pbk(pw,salt))===h:(await legacyHash(pw,salt))===h}
async function upgHash(rec,pw){if(rec.h&&rec.h[0]!=='p'){const n=await pbk(pw,rec.salt);if(n){rec.h=n;return true}}return false}
function lkMap(){try{return JSON.parse(localStorage.getItem('dm_lk')||'{}')}catch(e){return {}}}
function lockLeft(key){const m=lkMap()[key];return m&&m.until>Date.now()?Math.ceil((m.until-Date.now())/1000):0}
function lockBad(key){const m=lkMap(),r=m[key]||{n:0,until:0};r.n++;if(r.n>=5){r.until=Date.now()+Math.min(900,30*Math.pow(2,Math.floor((r.n-5)/1)))*1000}m[key]=r;try{localStorage.setItem('dm_lk',JSON.stringify(m))}catch(e){}return r.n}
function lockGood(key){const m=lkMap();delete m[key];try{localStorage.setItem('dm_lk',JSON.stringify(m))}catch(e){}}
const lockMsg=s=>'محاولات خاطئة كثيرة. انتظر '+(s>=60?Math.ceil(s/60)+' دقيقة':s+' ثانية')+' ثم أعد المحاولة.';

/* ---------- القفل التلقائي عند الخمول ---------- */
let alTimer=null;
function armLock(){
  clearTimeout(alTimer);
  const m=parseInt(S.cfg.al)||0;
  if(!m||document.body.classList.contains('locked'))return;
  alTimer=setTimeout(()=>{if(document.body.classList.contains('locked'))return;
    audit('قفل تلقائي','بعد '+m+' دقيقة خمول');
    if(S.us.length)switchUser();else logout()},m*60000);
}
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>{if(typeof S!=='undefined')armLock()},{passive:true}));

/* ---------- سجل العمليات ---------- */
function audit(a,d,pid){
  try{
    S.lg.push({ts:Date.now(),u:CU?CU.name:(AUTH?AUTH.u:''),a,d:d||'',cx:CX?cxName(CX):'',p:pid||0});
    if(S.lg.length>4000)S.lg.splice(0,500);
  }catch(e){}
}
