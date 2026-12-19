/* FormatVolt calculators (tip, date, mortgage) - runs fully in the browser, nothing is sent anywhere */
(()=>{
const $=id=>document.getElementById(id);
const num=id=>{const e=$(id);if(!e)return NaN;const v=e.value.trim();return v===''?NaN:Number(v)};
const nf=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const f=x=>Number.isFinite(x)?nf.format(x):'–';
const ni=x=>Number.isFinite(x)?x.toLocaleString('en-US'):'–';
const set=(id,t)=>{const e=$(id);if(e)e.textContent=t};
const clear=ids=>ids.forEach(i=>set(i,'–'));
const msg=t=>set('cmsg',t||'');
const BAD='Please enter valid, non-negative numbers.';
const DAY=864e5;

/* ---------- date helpers (UTC, so daylight saving never shifts a result) ---------- */
const parse=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');if(!m)return null;const t=Date.UTC(+m[1],+m[2]-1,+m[3]);return Number.isFinite(t)?t:null};
const dim=(y,m)=>new Date(Date.UTC(y,m+1,0)).getUTCDate();
const addMonths=(t,n)=>{const d=new Date(t),T=d.getUTCFullYear()*12+d.getUTCMonth()+n,y=Math.floor(T/12),m=T-y*12;
  return Date.UTC(y,m,Math.min(d.getUTCDate(),dim(y,m)))};
const fmtDate=t=>new Date(t).toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
const pl=(n,w)=>n+' '+w+(n===1?'':'s');
function bizDays(a,b){ /* weekdays from a up to, not including, b */
  const days=Math.round((b-a)/DAY);let n=Math.floor(days/7)*5;const s=new Date(a).getUTCDay();
  for(let i=0;i<days%7;i++){const w=(s+i)%7;if(w!==0&&w!==6)n++}return n}
function ymd(a,b){let tm=(new Date(b).getUTCFullYear()-new Date(a).getUTCFullYear())*12+new Date(b).getUTCMonth()-new Date(a).getUTCMonth();
  if(addMonths(a,tm)>b)tm--;const rest=Math.round((b-addMonths(a,tm))/DAY);return{y:Math.floor(tm/12),m:tm%12,d:rest}}

const C={
tip(){
  const out=['tipa','tott','pert','perti','tefp'];
  const a=['tb','tt','tp'].map(num);
  if(a.some(x=>!Number.isFinite(x)||x<0)){clear(out);msg(BAD);return}
  const[bill,pct,ppl]=a;
  if(ppl<1||!Number.isInteger(ppl)||ppl>1000){clear(out);msg('Number of people must be a whole number from 1 to 1000.');return}
  if(pct>1000){clear(out);msg('Tip percentage looks too high. Please check it.');return}
  msg('');
  let tip=bill*pct/100,total=bill+tip;
  if($('tr').value==='up'&&total>0){total=Math.ceil(total-1e-9);tip=total-bill}
  set('tipa',f(tip));set('tott',f(total));set('pert',f(total/ppl));set('perti',f(tip/ppl));
  set('tefp',bill>0?(tip/bill*100).toLocaleString('en-US',{maximumFractionDigits:2})+'%':'–');
},
date(){
  /* part 1: difference between two dates */
  const o1=['dd1','dd2','dd3','dd4'];
  const a=parse($('da').value),b=parse($('db').value);
  if(a===null||b===null){clear(o1);set('dnote','')}
  else{
    let s=a,e=b,note='';if(e<s){[s,e]=[e,s];note='The earlier date was used as the start.'}
    const days=Math.round((e-s)/DAY),w=Math.floor(days/7),r=days%7,p=ymd(s,e);
    set('dd1',ni(days)+(days===1?' day':' days'));
    set('dd2',pl(w,'week')+(r?' and '+pl(r,'day'):''));
    set('dd3',pl(p.y,'year')+', '+pl(p.m,'month')+', '+pl(p.d,'day'));
    set('dd4',ni(bizDays(s,e)));set('dnote',note);
  }
  /* part 2: add or subtract */
  const t=parse($('dc').value),sign=$('dop').value==='sub'?-1:1;
  const v=['dy','dm','dw','dn'].map(id=>{const x=num(id);return $(id).value.trim()===''?0:x});
  if(t===null||v.some(x=>!Number.isFinite(x)||x<0||!Number.isInteger(x)||x>100000)){set('dres','–');set('dmsg2',t===null?'':'Use whole, non-negative numbers (up to 100,000).');return}
  set('dmsg2','');
  let r=addMonths(t,sign*(v[0]*12+v[1]));r+=sign*(v[2]*7+v[3])*DAY;
  const yr=new Date(r).getUTCFullYear();
  set('dres',yr<1||yr>9999?'–':fmtDate(r));if(yr<1||yr>9999)set('dmsg2','That result is outside the supported date range.');
},
mortgage(){
  const out=['mloan','mpi','mtax','mins','mhoa','mpmi','mtot','mint','mtp'];const tb=$('tb');tb.innerHTML='';
  const raw=['mp','md','mr','mt','mx','mi','mh','mpm'].map(id=>{const e=$(id);return e&&e.value.trim()===''&&['mx','mi','mh','mpm'].includes(id)?0:num(id)});
  if(raw.some(x=>!Number.isFinite(x)||x<0)){clear(out);msg(BAD);return}
  const[price,dn,rate,yrs,txp,insy,hoa,pmi]=raw,pct=$('mdu').value==='p';
  const down=pct?price*dn/100:dn;
  if(price<=0){clear(out);msg('Enter a home price above zero.');return}
  if(down>=price){clear(out);msg('The down payment must be less than the home price.');return}
  if(rate>100||txp>100||pmi>100){clear(out);msg('Rates must be 100% or less.');return}
  const n=Math.round(yrs*12);if(n<1||n>720){clear(out);msg('Term must be between 1 and 60 years.');return}
  msg('');
  const P=price-down,r=rate/1200;
  const pi=r?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n;
  const tax=price*txp/100/12,ins=insy/12,pm=P*pmi/100/12;
  set('mloan',f(P));set('mpi',f(pi));set('mtax',f(tax));set('mins',f(ins));set('mhoa',f(hoa));set('mpmi',f(pm));
  set('mtot',f(pi+tax+ins+hoa+pm));set('mint',f(pi*n-P));set('mtp',f(pi*n));
  let bal=P,yp=0,yi=0,html='';
  for(let m=1;m<=n;m++){const i=bal*r,p=pi-i;bal=Math.max(0,bal-p);yp+=p;yi+=i;
    if(m%12===0||m===n){html+='<tr><td>'+Math.ceil(m/12)+'</td><td>'+f(yp)+'</td><td>'+f(yi)+'</td><td>'+f(m===n?0:bal)+'</td></tr>';yp=0;yi=0}}
  tb.innerHTML=html;
}};

const root=document.querySelector('[data-calc2]');
if(!root)return;
if(root.dataset.calc2==='date'){const d=new Date(),iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  ['da','dc'].forEach(id=>{if($(id)&&!$(id).value)$(id).value=iso})}
const run=()=>C[root.dataset.calc2]();
root.addEventListener('input',run);root.addEventListener('change',run);
root.addEventListener('submit',e=>e.preventDefault());
run();
})();
