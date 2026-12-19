/* FormatVolt QR code generator - runs fully in the browser, nothing is sent anywhere.
   Uses qrcode-generator (MIT) from /assets/vendor/qrcode.js */
(()=>{
const $=id=>document.getElementById(id);
const root=document.querySelector('[data-qr]');if(!root||typeof qrcode==='undefined')return;
try{qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8']}catch(_){}
const val=id=>($(id)?$(id).value:'');
const wesc=s=>s.replace(/([\;,:"])/g,'\\$1');
function payload(){
  const t=val('qt');
  if(t==='text')return val('q-text').trim();
  if(t==='wifi'){const ssid=val('q-ssid');if(!ssid)return '';const sec=val('q-sec');
    return 'WIFI:T:'+(sec==='nopass'?'nopass':sec)+';S:'+wesc(ssid)+';'+(sec==='nopass'?'':'P:'+wesc(val('q-pass'))+';')+($('q-hid').checked?'H:true;':'')+';'}
  if(t==='email'){const to=val('q-to').trim();if(!to)return '';const q=[];
    if(val('q-sub'))q.push('subject='+encodeURIComponent(val('q-sub')));
    if(val('q-body'))q.push('body='+encodeURIComponent(val('q-body')));
    return 'mailto:'+to+(q.length?'?'+q.join('&'):'')}
  if(t==='phone'){const p=val('q-tel').replace(/[^\d+]/g,'');return p?'tel:'+p:''}
  return '';
}
function lum(h){const c=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]}
let cur=null;
function build(){
  const data=payload(),msg=$('qmsg'),cv=$('qc');
  document.querySelectorAll('[data-for]').forEach(e=>e.hidden=e.dataset.for.split(' ').indexOf(val('qt'))<0);
  $('dl-png').disabled=$('dl-svg').disabled=true;cur=null;
  if(!data){cv.hidden=true;msg.textContent='Enter the details to create your QR code.';return}
  let q;
  try{q=qrcode(0,val('qe'));q.addData(data);q.make()}
  catch(e){cv.hidden=true;msg.textContent='This is too much data for a QR code at this error-correction level. Shorten the text or choose a lower level (L or M).';return}
  const n=q.getModuleCount(),mg=Math.max(0,Math.min(10,Math.floor(+val('qm')||0))),tot=n+2*mg;
  const size=+val('qs'),cell=Math.max(1,Math.floor(size/tot)),px=cell*tot,fg=val('qf'),bg=val('qb');
  cv.hidden=false;cv.width=cv.height=px;
  const x=cv.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,px,px);x.fillStyle=fg;
  let path='';
  for(let r=0;r<n;r++){let c=0;while(c<n){if(q.isDark(r,c)){let e=c;while(e<n&&q.isDark(r,e))e++;
      x.fillRect((c+mg)*cell,(r+mg)*cell,(e-c)*cell,cell);path+='M'+(c+mg)+' '+(r+mg)+'h'+(e-c)+'v1h-'+(e-c)+'z';c=e}else c++}}
  cur={px,tot,path,fg,bg};
  $('dl-png').disabled=$('dl-svg').disabled=false;
  const ratio=(Math.max(lum(fg),lum(bg))+.05)/(Math.min(lum(fg),lum(bg))+.05);
  msg.textContent=lum(fg)>lum(bg)?'Tip: scanners read dark codes on a light background most reliably. Your colors are inverted, so test the code before you print it.':
    ratio<3?'Warning: low contrast between the two colors. Test the code with a phone before you use it.':
    'Ready. '+n+' × '+n+' modules, '+px+' × '+px+' px. Scan it with your phone to test before you print or publish.';
}
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
$('dl-png').onclick=()=>{if(cur)$('qc').toBlob(b=>b&&save(b,'qr-code.png'),'image/png')};
$('dl-svg').onclick=()=>{if(!cur)return;
  const s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+cur.tot+' '+cur.tot+'" width="'+cur.px+'" height="'+cur.px+'" shape-rendering="crispEdges"><rect width="'+cur.tot+'" height="'+cur.tot+'" fill="'+cur.bg+'"/><path d="'+cur.path+'" fill="'+cur.fg+'"/></svg>';
  save(new Blob([s],{type:'image/svg+xml'}),'qr-code.svg')};
root.addEventListener('input',build);root.addEventListener('change',build);root.addEventListener('submit',e=>e.preventDefault());
build();
})();
