/* عامل خلفي لقراءة الباركود: يعمل بعيداً عن واجهة التطبيق فلا تتجمد الكاميرا أثناء التحليل */
var FM=['EAN-13','EAN-8','UPC-A','UPC-E','Code128','Code39','Code93','ITF','Codabar','QRCode','DataMatrix'];
var wasmReady=Promise.resolve(false),zr=null;
try{
  importScripts('zxing-wasm.js');
  wasmReady=ZXingWASM.prepareZXingModule({overrides:{locateFile:function(p,pre){return /\.wasm$/.test(p)?'zxing_reader.wasm':pre+p}},fireImmediately:true}).then(function(){return true},function(){return false});
}catch(e){}
try{
  importScripts('zxing.min.js');
  var Z=self.ZXing,F=Z.BarcodeFormat,h=new Map();
  h.set(Z.DecodeHintType.POSSIBLE_FORMATS,[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E,F.CODE_128,F.CODE_39,F.CODE_93,F.ITF,F.CODABAR,F.QR_CODE,F.DATA_MATRIX]);
  h.set(Z.DecodeHintType.TRY_HARDER,true);zr=new Z.MultiFormatReader();zr.setHints(h);
}catch(e){}
function jsRead(d,w,hh){
  if(!zr)return '';
  var n=w*hh,l=new Uint8ClampedArray(n);for(var i=0;i<n;i++)l[i]=d[i*4];
  var Z=self.ZXing,src=new Z.RGBLuminanceSource(l,w,hh);
  function run(x){return zr.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(x))).getText()}
  try{return run(src)}catch(e){}
  try{return run(src.invert())}catch(e){}
  return '';
}
/* ---- إزالة الضبابية (Wiener) لصور الكاميرات الضعيفة: تحديد موضع الباركود ثم تقوية حدود الخطوط ---- */
function locate(l,w,h){
  var CS=8,cw=Math.floor(w/CS),ch=Math.floor(h/CS);if(cw<4||ch<3)return null;
  var E=new Float32Array(cw*ch),x,y;
  for(y=1;y<h-1;y++)for(x=1;x<w-1;x++){
    var e=Math.abs(l[y*w+x+1]-l[y*w+x-1])-Math.abs(l[(y+1)*w+x]-l[(y-1)*w+x]);
    if(e>0){var cx=(x/CS)|0,cy=(y/CS)|0;if(cx<cw&&cy<ch)E[cy*cw+cx]+=e}
  }
  var S=new Float32Array(cw*ch),i,dx,dy;
  for(y=0;y<ch;y++)for(x=0;x<cw;x++){var a=0;for(dy=-1;dy<=1;dy++)for(dx=-1;dx<=1;dx++){var xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<cw&&yy<ch)a+=E[yy*cw+xx]}S[y*cw+x]=a}
  var mi=0;for(i=0;i<S.length;i++)if(S[i]>S[mi])mi=i;
  var mx=S[mi];if(mx<=0)return null;
  var th=mx*.35,seen=new Uint8Array(S.length),q=[mi],x0=cw,x1=0,y0=ch,y1=0;seen[mi]=1;
  while(q.length){
    var c=q.pop(),px=c%cw,py=(c/cw)|0;
    if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;
    var nb=[[1,0],[-1,0],[0,1],[0,-1]];
    for(var k=0;k<4;k++){var nx=px+nb[k][0],ny=py+nb[k][1];if(nx<0||ny<0||nx>=cw||ny>=ch)continue;var j=ny*cw+nx;if(!seen[j]&&S[j]>=th){seen[j]=1;q.push(j)}}
  }
  var m=12;return[Math.max(0,x0*CS-m),Math.max(0,y0*CS-m),Math.min(w,(x1+1)*CS+m),Math.min(h,(y1+1)*CS+m)];
}
var TWC={};
function twiddle(N){
  if(TWC[N])return TWC[N];
  var c=new Float64Array(N),s=new Float64Array(N);
  for(var i=0;i<N;i++){c[i]=Math.cos(2*Math.PI*i/N);s[i]=Math.sin(2*Math.PI*i/N)}
  return TWC[N]={c:c,s:s};
}
/* [σ الضبابية بالبكسل، ثابت التنظيم K، عتبة أبيض/أسود أو 0 للرمادي] مرتبة من الأرجح للأقل */
var DC_CFG=[[2.4,.02,.58],[2.0,.03,.58],[2.8,.02,.58],[2.4,.02,0],[1.6,.02,.58],[3.2,.02,.58],[2.4,.03,.64],[4,.02,.58],[5,.02,.58]];
async function readStrip(px,w,h,ok){
  var rgba=new Uint8ClampedArray(w*h*4);
  for(var i=0;i<w*h;i++){var v=px[i];rgba[i*4]=rgba[i*4+1]=rgba[i*4+2]=v;rgba[i*4+3]=255}
  if(ok){
    try{var o=await ZXingWASM.readBarcodes(new ImageData(rgba,w,h),{formats:FM,tryHarder:true,tryRotate:false,maxNumberOfSymbols:1});
      if(o&&o.length&&o[0].text)return{text:o[0].text,via:'dc'}}catch(x){}
  }
  var t=jsRead(rgba,w,h);return t?{text:t,via:'dcjs'}:null;
}
async function dcDecode(d,w,h,ok){
  var n=w*h,l=new Uint8ClampedArray(n),i,x,y;
  for(i=0;i<n;i++)l[i]=(d[i*4]*306+d[i*4+1]*601+d[i*4+2]*117)>>10;
  var bb=locate(l,w,h);if(!bb)return null;
  var bh=bb[3]-bb[1];if(bb[2]-bb[0]<80||bh<20)return null;
  /* الجزء العلوي من منطقة الباركود: الخطوط فقط بلا أرقام ولا خطوط حارسة ممتدة */
  var r0=Math.round(bb[1]+bh*.10),r1=Math.max(r0+6,Math.round(bb[1]+bh*.45));
  var x0=Math.max(0,bb[0]-16),x1=Math.min(w,bb[2]+16),np=x1-x0,P=32,N=np+2*P;
  var prof=new Float64Array(np);
  for(x=0;x<np;x++){var s=0;for(y=r0;y<r1;y++)s+=l[y*w+x0+x];prof[x]=s/(r1-r0)}
  var xs=new Float64Array(N);for(i=0;i<N;i++)xs[i]=prof[Math.min(np-1,Math.max(0,i-P))];
  var T=twiddle(N),re=new Float64Array(N),im=new Float64Array(N),k;
  for(k=0;k<N;k++){var a=0,b=0;for(var m=0;m<N;m++){var idx=(k*m)%N;a+=xs[m]*T.c[idx];b-=xs[m]*T.s[idx]}re[k]=a;im[k]=b}
  var cfgs=DC_CFG;
  for(var ci=0;ci<cfgs.length;ci++){
    var sig=cfgs[ci][0],K=cfgs[ci][1],thr=cfgs[ci][2],gr=new Float64Array(N),ii=new Float64Array(N);
    for(k=0;k<N;k++){var f=Math.min(k,N-k)/N,H=Math.exp(-2*Math.PI*Math.PI*sig*sig*f*f),g=H/(H*H+K);gr[k]=re[k]*g;ii[k]=im[k]*g}
    var out=new Float64Array(np);
    for(var q=0;q<np;q++){var nn=q+P,acc=0;for(k=0;k<N;k++){var id2=(k*nn)%N;acc+=gr[k]*T.c[id2]-ii[k]*T.s[id2]}out[q]=acc/N}
    var srt=Array.prototype.slice.call(out).sort(function(p,q2){return p-q2}),lo=srt[Math.floor(np*.02)],hi=srt[Math.min(np-1,Math.floor(np*.98))];
    if(hi-lo<8)continue;
    var mrg=40,sw=np+2*mrg,sh=60,px=new Uint8ClampedArray(sw*sh).fill(255);
    for(y=10;y<sh-10;y++)for(x=0;x<np;x++){
      var v=(out[x]-lo)/(hi-lo)*255;v=v<0?0:v>255?255:v;
      if(thr)v=v<thr*255?0:255;
      px[y*sw+mrg+x]=v;
    }
    var r=await readStrip(px,sw,sh,ok);if(r)return r;
  }
  return null;
}
onmessage=function(e){
  var m=e.data;
  wasmReady.then(async function(ok){
    var res=null,d=new Uint8ClampedArray(m.buf);
    if(m.dc){var rr=null;try{rr=await dcDecode(d,m.w,m.h,ok)}catch(x){}postMessage({id:m.id,res:rr,wasm:ok});return}
    if(ok){
      try{
        var o=await ZXingWASM.readBarcodes(new ImageData(d,m.w,m.h),{formats:FM,tryHarder:true,tryRotate:!!m.rot,tryInvert:!!m.inv,tryDownscale:true,maxNumberOfSymbols:1});
        if(o&&o.length&&o[0].text)res={text:o[0].text,via:'wasm'};
      }catch(x){}
    }
    if(!res&&(m.js||!ok)){var t=jsRead(d,m.w,m.h);if(t)res={text:t,via:'js'}}
    postMessage({id:m.id,res:res,wasm:ok});
  });
};
