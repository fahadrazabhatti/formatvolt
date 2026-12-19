/* FormatVolt currency converter.
   Daily rates are downloaded from public rate tables; your amounts never leave the browser. */
(()=>{
const $=id=>document.getElementById(id);
const SRC=[
 {id:'jsdelivr',base:'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/'},
 {id:'pages',base:'https://latest.currency-api.pages.dev/v1/'}];
const BACKUP='https://open.er-api.com/v6/latest/USD';
const LABEL={jsdelivr:'fawazahmed0 currency-api',pages:'fawazahmed0 currency-api',er:'Exchange Rate API'};
const POP=['USD','EUR','GBP','PKR','INR','AED','SAR','CAD','AUD','JPY','CNY','TRY','USDT','BTC','ETH'];
const KEY='fv_rates_v1',PREF='fv_cur_pref',TTL=6*3600*1000;
let D=null;

const ls={get(k){try{return localStorage.getItem(k)}catch(_){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(_){}}};
async function getJSON(u){const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);
  try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}}

async function fresh(){
  for(const s of SRC){
    try{
      const [r,n]=await Promise.all([getJSON(s.base+'currencies/usd.min.json'),getJSON(s.base+'currencies.min.json').catch(()=>({}))]);
      const rates={};for(const[k,v]of Object.entries(r.usd||{}))if(typeof v==='number'&&v>0)rates[k.toUpperCase()]=v;
      if(Object.keys(rates).length<20)throw Error('bad data');
      rates.USD=1;const names={};for(const[k,v]of Object.entries(n))if(v)names[k.toUpperCase()]=v;
      return{rates,names,date:r.date,src:s.id,t:Date.now()};
    }catch(_){}
  }
  const r=await getJSON(BACKUP);
  if(r.result!=='success'||!r.rates||Object.keys(r.rates).length<20)throw Error('bad data');
  return{rates:r.rates,names:{},date:new Date((r.time_last_update_unix||Date.now()/1000)*1000).toISOString().slice(0,10),src:'er',t:Date.now()};
}

let dn=null;try{dn=new Intl.DisplayNames(['en'],{type:'currency',fallback:'none'})}catch(_){}
const nameOf=c=>D.names[c]||(dn&&(()=>{try{return dn.of(c)}catch(_){}})())||c;
const isFiat=c=>{try{return !!(dn&&dn.of(c))}catch(_){return false}};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const fmt=x=>{if(!isFinite(x))return '–';const a=Math.abs(x);if(a===0)return '0';
  if(a>=1)return x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:a>=1000?2:4});
  return x.toLocaleString('en-US',{maximumSignificantDigits:6})};
const conv=(v,f,t)=>v*D.rates[t]/D.rates[f];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m&&MON[+m[2]-1]?m[3]+'-'+MON[+m[2]-1]+'-'+m[1]:String(s||'')};

function fillSelects(){
  const all=Object.keys(D.rates).sort(),pop=POP.filter(c=>D.rates[c]);
  const rest=all.filter(c=>!pop.includes(c)),fiat=rest.filter(isFiat),other=rest.filter(c=>!isFiat(c));
  const opt=c=>'<option value="'+c+'">'+c+' – '+esc(nameOf(c))+'</option>';
  const html='<optgroup label="Popular">'+pop.map(opt).join('')+'</optgroup><optgroup label="Other currencies">'+fiat.map(opt).join('')+'</optgroup><optgroup label="Crypto, metals and other">'+other.map(opt).join('')+'</optgroup>';
  $('cf').innerHTML=html;$('ct').innerHTML=html;
  let p={};try{p=JSON.parse(ls.get(PREF)||'{}')}catch(_){}
  const q=new URLSearchParams(location.search);
  const pick=(v,d)=>{v=(v||'').toUpperCase();return D.rates[v]?v:d};
  $('cf').value=pick(q.get('from')||p.f,'USD');$('ct').value=pick(q.get('to')||p.t,'PKR');
  if(q.get('amount')&&+q.get('amount')>0)$('ca').value=q.get('amount');
}

function render(){
  if(!D)return;
  const v=parseFloat($('ca').value),f=$('cf').value,t=$('ct').value;
  ls.set(PREF,JSON.stringify({f,t}));
  if(!(v>=0)||!isFinite(v)){$('cr').textContent='–';$('cl').textContent='Please enter a valid amount.';return}
  $('cl').textContent='';
  $('cr').textContent=fmt(conv(v,f,t))+' '+t;
  $('cs').textContent=fmt(v)+' '+f+' =';
  $('c1').textContent='1 '+f+' = '+fmt(conv(1,f,t))+' '+t;
  $('c2').textContent='1 '+t+' = '+fmt(conv(1,t,f))+' '+f;
  $('cd').textContent=fd(D.date)+(D.stale?' · saved copy (could not refresh)':'');
  const rows=POP.filter(c=>D.rates[c]&&c!==f).map(c=>'<tr data-to="'+c+'"><td>'+c+' <small>'+esc(nameOf(c))+'</small></td><td>'+fmt(conv(1,f,c))+'</td><td>'+fmt(conv(100,f,c))+'</td></tr>').join('');
  $('ch1').textContent='1 '+f;$('ch2').textContent='100 '+f;$('ctb').innerHTML=rows;
}

async function init(){
  let c=null;try{c=JSON.parse(ls.get(KEY)||'null')}catch(_){}
  if(c&&c.rates&&Date.now()-c.t<TTL){D=c}
  else{
    $('cl').textContent="Loading today's rates…";
    try{D=await fresh();ls.set(KEY,JSON.stringify(D))}
    catch(_){
      if(c&&c.rates){D=c;D.stale=true}
      else{$('cl').textContent='Sorry, the exchange rates could not be loaded. Please check your connection and reload the page.';return}
    }
  }
  fillSelects();['ca','cf','ct'].forEach(i=>{$(i).addEventListener('input',render);$(i).addEventListener('change',render)});
  $('csw').onclick=()=>{const a=$('cf').value;$('cf').value=$('ct').value;$('ct').value=a;render()};
  $('ctb').addEventListener('click',e=>{const r=e.target.closest('tr');if(r){$('ct').value=r.dataset.to;render()}});
  $('cbox').classList.add('ready');render();
}
init();
})();
