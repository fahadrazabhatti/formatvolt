/* FormatVolt text tools (word counter, character counter) - runs fully in the browser, nothing is sent anywhere */
(()=>{
const $=id=>document.getElementById(id);
const root=document.querySelector('[data-text]');if(!root)return;
const mode=root.dataset.text,ta=$('tx');
const seg=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
const clen=s=>{if(!s)return 0;if(seg){let n=0;for(const _ of seg.segment(s))n++;return n}return Array.from(s).length};
const N=n=>n.toLocaleString('en-US');
const dur=min=>{const s=Math.round(min*60);if(s<1)return '0 sec';if(s<60)return s+' sec';const m=Math.floor(s/60),r=s%60;return m+' min'+(r?' '+r+' sec':'')};
const STOP=new Set('a an and are as at be but by for from had has have he her his i if in into is it its me my no not of on or our she so than that the their them then there these they this to was we were what when which who will with you your'.split(' '));
function words(t){return t.match(/\S+/g)||[]}
function stats(t){
  const w=words(t),chars=clen(t),nos=clen(t.replace(/\s/g,''));
  const sent=t.split(/[.!?…]+["')\]]*(?:\s+|$)/).filter(x=>/[\p{L}\p{N}]/u.test(x)).length;
  const para=t.split(/\n\s*\n/).filter(x=>x.trim()).length;
  const lines=t.length?t.split(/\r\n|\r|\n/).length:0;
  return {w,words:w.length,chars,nos,sent,para,lines};
}
function render(){
  const t=ta.value,s=stats(t);
  if(mode==='words'){
    $('s-w').textContent=N(s.words);$('s-c').textContent=N(s.chars);$('s-n').textContent=N(s.nos);
    $('s-s').textContent=N(s.sent);$('s-p').textContent=N(s.para);
    $('s-r').textContent=dur(s.words/238);$('s-k').textContent=dur(s.words/130);
    const f=new Map();
    for(const raw of s.w){const k=raw.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');if(k.length<3||STOP.has(k)||/^\d+$/.test(k))continue;f.set(k,(f.get(k)||0)+1)}
    const top=[...f.entries()].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).slice(0,8);
    const box=$('top');
    box.innerHTML=top.length?top.map(([k,c])=>'<div class="rr"><span></span><b>'+c+'× <small>('+(c/s.words*100).toFixed(1)+'%)</small></b></div>').join(''):'<p class="note2" style="margin:0">Type or paste some text to see the words you use most.</p>';
    [...box.querySelectorAll('.rr span')].forEach((el,i)=>el.textContent=top[i][0]);
  }else{
    $('s-c').textContent=N(s.chars);$('s-n').textContent=N(s.nos);$('s-w').textContent=N(s.words);
    $('s-l').textContent=N(s.lines);$('s-b').textContent=N(new TextEncoder().encode(t).length);
    const sel=$('lim'),cu=$('cl');
    cu.hidden=sel.value!=='custom';
    const lim=sel.value==='custom'?Math.floor(+cu.value):+sel.value;
    const bar=$('bar'),used=s.chars;
    if(lim>0){
      const left=lim-used;
      $('lm').textContent=left>=0?N(left)+' characters left of '+N(lim):N(-left)+' characters over the limit of '+N(lim);
      bar.firstElementChild.style.width=Math.min(100,used/lim*100)+'%';
      bar.classList.toggle('over',left<0);
    }else{$('lm').textContent='Choose a limit or enter your own number.';bar.firstElementChild.style.width='0';bar.classList.remove('over')}
  }
}
ta.addEventListener('input',render);
if(mode==='chars'){$('lim').addEventListener('change',render);$('cl').addEventListener('input',render)}
$('clr').onclick=()=>{ta.value='';render();ta.focus()};
$('cpy').onclick=async()=>{const b=$('cpy'),o=b.textContent;
  try{await navigator.clipboard.writeText(ta.value)}catch(_){ta.select();try{document.execCommand('copy')}catch(__){}}
  b.textContent='Copied ✔';setTimeout(()=>b.textContent=o,1400)};
render();
})();
