/* FormatVolt calculators - runs fully in the browser, nothing is sent anywhere */
(()=>{
const $=id=>document.getElementById(id);
const num=id=>{const e=$(id);if(!e)return NaN;const v=e.value.trim();return v===''?NaN:Number(v)};
const nf=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const f=x=>Number.isFinite(x)?nf.format(x):'–';
const fx=x=>Number.isFinite(x)?x.toLocaleString('en-US',{maximumFractionDigits:4}):'–';
const pc=x=>Number.isFinite(x)?x.toLocaleString('en-US',{maximumFractionDigits:2})+'%':'–';
const set=(id,t)=>{const e=$(id);if(e)e.textContent=t};
const clear=ids=>ids.forEach(i=>set(i,'–'));
const nums=(ids,neg)=>{const a=ids.map(num);return a.some(x=>!Number.isFinite(x)||(!neg&&x<0))?null:a};
const msg=t=>set('cmsg',t||'');
const BAD='Please enter valid, non-negative numbers.';

const C={
percent(){
  let a=nums(['a1','a2'],1);set('ar',a?fx(a[0]*a[1]/100):'–');
  a=nums(['b1','b2'],1);set('br',a&&a[1]!==0?pc(a[0]/a[1]*100):'–');
  a=nums(['c1','c2'],1);
  if(a&&a[0]!==0){const d=(a[1]-a[0])/Math.abs(a[0])*100;set('cr',(d>0?'+':'')+fx(d)+'% '+(d>0?'(increase)':d<0?'(decrease)':'(no change)'))}
  else set('cr','–');
},
loan(){
  const out=['emi','tint','ttot'];const tb=$('tb');tb.innerHTML='';
  const a=nums(['la','lr','lt']);if(!a||a[0]<=0||a[2]<=0||a[1]>100){clear(out);msg(a?'Check the amount, rate (0-100%) and term.':BAD);return}
  const n=Math.round($('lu').value==='y'?a[2]*12:a[2]);if(n<1||n>1200){clear(out);msg('Term must be between 1 month and 100 years.');return}
  msg('');const P=a[0],r=a[1]/1200;
  const emi=r?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n;
  set('emi',f(emi));set('tint',f(emi*n-P));set('ttot',f(emi*n));
  let bal=P,yp=0,yi=0,html='';
  for(let m=1;m<=n;m++){const i=bal*r,p=emi-i;bal=Math.max(0,bal-p);yp+=p;yi+=i;
    if(m%12===0||m===n){html+='<tr><td>'+Math.ceil(m/12)+'</td><td>'+f(yp)+'</td><td>'+f(yi)+'</td><td>'+f(m===n?0:bal)+'</td></tr>';yp=0;yi=0}}
  tb.innerHTML=html;
},
simple(){
  const out=['sint','stot'];const a=nums(['sp','sr','st']);
  if(!a){clear(out);msg(BAD);return}msg('');
  const t=$('su').value==='m'?a[2]/12:a[2];const I=a[0]*a[1]*t/100;
  set('sint',f(I));set('stot',f(a[0]+I));
},
compound(){
  const out=['cint','ctot','cdep'];const tb=$('tb');tb.innerHTML='';
  const a=nums(['kp','kr','kt','km']);if(!a||a[1]>100||a[2]>100){clear(out);msg(a?'Rate and years must be 100 or less.':BAD);return}
  msg('');const P=a[0],r=a[1]/100,t=a[2],m=a[3],fq=Number($('kf').value);
  const i=Math.pow(1+r/fq,fq/12)-1;
  const bal=N=>P*Math.pow(1+i,N)+(i?m*(Math.pow(1+i,N)-1)/i:m*N);
  const N=Math.round(t*12),A=bal(N),dep=P+m*N;
  set('ctot',f(A));set('cdep',f(dep));set('cint',f(A-dep));
  let html='';const yrs=Math.ceil(N/12);
  for(let k=1;k<=yrs;k++){const n=Math.min(12*k,N),b=bal(n),d=P+m*n;html+='<tr><td>'+k+'</td><td>'+f(d)+'</td><td>'+f(b-d)+'</td><td>'+f(b)+'</td></tr>'}
  tb.innerHTML=html;
},
discount(){
  const out=['dsv','dnet','dtax','dfin'];const a=nums(['dp','dd']);
  const tx=$('dt').value.trim()===''?0:num('dt');
  if(!a||!(tx>=0)||a[1]>100){clear(out);msg(a&&a[1]>100?'Discount cannot be more than 100%.':BAD);return}msg('');
  const net=a[0]*(1-a[1]/100),tax=net*tx/100;
  set('dsv',f(a[0]-net));set('dnet',f(net));set('dtax',f(tax));set('dfin',f(net+tax));
},
tax(){
  const out=['xnet','xtax','xtot'];const a=nums(['xa','xr']);
  if(!a){clear(out);msg(BAD);return}msg('');
  if($('xm').value==='add'){const t=a[0]*a[1]/100;set('xnet',f(a[0]));set('xtax',f(t));set('xtot',f(a[0]+t))}
  else{const net=a[0]/(1+a[1]/100);set('xnet',f(net));set('xtax',f(a[0]-net));set('xtot',f(a[0]))}
},
margin(){
  let a=nums(['mc','mr']);
  if(a&&a[1]>0&&a[0]>=0){const pr=a[1]-a[0];set('mp',f(pr));set('mm',pc(pr/a[1]*100));set('mk',a[0]>0?pc(pr/a[0]*100):'–')}
  else clear(['mp','mm','mk']);
  a=nums(['pc','pm']);
  if(a&&a[1]<100){const price=a[0]/(1-a[1]/100);set('pprice',f(price));set('pprofit',f(price-a[0]));set('pmk',a[0]>0?pc((price-a[0])/a[0]*100):'–')}
  else clear(['pprice','pprofit','pmk']);
},
age(){
  const out=['ay','am','aw','ad','abd','anb'];
  const P=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?{y:+m[1],m:+m[2],d:+m[3]}:null};
  const U=o=>Date.UTC(o.y,o.m-1,o.d);
  const dim=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
  const W=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const fd=t=>{const d=new Date(t);return W[d.getUTCDay()]+', '+d.getUTCDate()+' '+MN[d.getUTCMonth()]+' '+d.getUTCFullYear()};
  const b=P($('dob').value),t=P($('ato').value);
  if(!b||!t){clear(out);msg(!b?'Enter a date of birth to see the age.':'Enter the "Age at" date.');return}
  if(U(b)>U(t)){clear(out);msg('The date of birth must be on or before the "Age at" date.');return}
  msg('');
  let y=t.y-b.y,m=t.m-b.m,d=t.d-b.d;
  if(d<0){m--;d+=dim(t.m===1?t.y-1:t.y,t.m===1?12:t.m-1)}
  if(m<0){y--;m+=12}
  const pl=(n,w)=>n+' '+w+(n===1?'':'s');
  const days=Math.round((U(t)-U(b))/864e5);
  set('ay',pl(y,'year')+', '+pl(m,'month')+', '+pl(d,'day'));
  set('am',(y*12+m).toLocaleString('en-US')+' months');
  set('aw',Math.floor(days/7).toLocaleString('en-US')+' weeks, '+pl(days%7,'day'));
  set('ad',days.toLocaleString('en-US')+' days');
  set('abd',fd(U(b)));
  const nb=yr=>{let mm=b.m,dd=b.d;if(mm===2&&dd===29&&dim(yr,2)===28){mm=3;dd=1}return Date.UTC(yr,mm-1,dd)};
  let n=nb(t.y);if(n<U(t))n=nb(t.y+1);
  const left=Math.round((n-U(t))/864e5);
  set('anb',left===0?'Today – happy birthday!':pl(left,'day')+' – '+fd(n));
},
bmi(){
  const out=['bmi','bcat','brng'];const u=$('bu').value,imp=u==='i',uk=u==='s';
  $('bm').hidden=u!=='m';$('bi').hidden=!imp;$('bs').hidden=!uk;
  let kg,m,lb;
  if(imp||uk){let ft,inch;
    if(imp){lb=num('bwl');ft=num('bft');inch=num('bin')}
    else{const st=num('bst'),pl=num('bsl');lb=st*14+(Number.isFinite(pl)?pl:0);ft=num('sft');inch=num('sin')}
    if(!Number.isFinite(lb)||!Number.isFinite(ft)||!Number.isFinite(inch)||lb<=0||ft<0||inch<0){clear(out);msg(uk?'Enter your weight in stones and pounds and your height in feet and inches.':'Enter your weight in pounds and your height in feet and inches.');return}
    kg=lb*0.45359237;m=(ft*12+inch)*0.0254}
  else{const w=num('bw'),h=num('bh');
    if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0){clear(out);msg('Enter your weight in kilograms and your height in centimeters.');return}
    kg=w;m=h/100}
  if(m<0.5||m>2.5||kg<2||kg>700){clear(out);msg('These values are outside the range this calculator supports (height 50–250 cm, weight 2–700 kg).');return}
  msg('');
  const v=kg/(m*m),r=Math.round(v*10)/10;
  const cat=r<18.5?'Underweight':r<25?'Normal weight':r<30?'Overweight':r<35?'Obesity (class I)':r<40?'Obesity (class II)':'Obesity (class III)';
  set('bmi',r.toFixed(1));set('bcat',cat);
  const lo=18.5*m*m,hi=24.9*m*m,L=x=>x/0.45359237,S=x=>{const t=Math.round(L(x));return Math.floor(t/14)+' st '+(t%14)+' lb'};
  set('brng',uk?S(lo)+' – '+S(hi):imp?L(lo).toFixed(1)+' – '+L(hi).toFixed(1)+' lb':lo.toFixed(1)+' – '+hi.toFixed(1)+' kg');
}
};

const root=document.querySelector('[data-calc]');
if(!root)return;
const run=()=>C[root.dataset.calc]();
root.addEventListener('input',run);root.addEventListener('change',run);
root.addEventListener('submit',e=>e.preventDefault());
if(root.dataset.calc==='age'&&!$('ato').value){const n=new Date(),p=x=>String(x).padStart(2,'0');$('ato').value=n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate())}
run();
})();
