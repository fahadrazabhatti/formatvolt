
import { pipeline } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.0';
const drop=document.getElementById('drop'),fi=document.getElementById('fi'),pick=document.getElementById('pick'),go=document.getElementById('go'),msg=document.getElementById('msg'),rowInfo=document.getElementById('rowInfo'),fileRow=document.getElementById('fileRow'),resultBox=document.getElementById('resultBox'),resultText=document.getElementById('resultText'),langSel=document.getElementById('lang'),modelSel=document.getElementById('model');
let currentFile=null,transcriber=null,loadedModel=null,lastChunks=null,plainText='';
function setFile(f){currentFile=f;fileRow.textContent=f.name+' ('+(f.size/1024/1024).toFixed(1)+' MB)';rowInfo.hidden=false;go.disabled=false;go.textContent='Transcribe';resultBox.hidden=true;}
pick.addEventListener('click',()=>fi.click());
fi.addEventListener('change',e=>{if(e.target.files[0])setFile(e.target.files[0]);});
['dragover','dragenter'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('on');}));
['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('on');}));
drop.addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(f)setFile(f);});
async function decodeToMono16k(file){
  const buf=await file.arrayBuffer();
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  const dec=await ctx.decodeAudioData(buf);
  const len=dec.length;
  const mono=new Float32Array(len);
  for(let ch=0;ch<dec.numberOfChannels;ch++){const d=dec.getChannelData(ch);for(let i=0;i<len;i++)mono[i]+=d[i]/dec.numberOfChannels;}
  const target=16000;
  if(dec.sampleRate===target)return mono;
  const ratio=dec.sampleRate/target;
  const newLen=Math.round(len/ratio);
  const out=new Float32Array(newLen);
  for(let i=0;i<newLen;i++){const s=i*ratio;const i0=Math.floor(s),i1=Math.min(i0+1,len-1),fr=s-i0;out[i]=mono[i0]*(1-fr)+mono[i1]*fr;}
  return out;
}
function fmtTs(sec){const h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),s=Math.floor(sec%60),ms=Math.floor((sec-Math.floor(sec))*1000);const p=(n,l=2)=>String(n).padStart(l,'0');return p(h)+':'+p(m)+':'+p(s)+','+p(ms,3);}
function fmtShort(sec){const h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),s=Math.floor(sec%60);const p=(n)=>String(n).padStart(2,'0');return h>0?(p(h)+':'+p(m)+':'+p(s)):(p(m)+':'+p(s));}
function buildSrt(chunks){if(!chunks)return'';return chunks.map((c,i)=>{const[st,en]=c.timestamp;return(i+1)+'\n'+fmtTs(st)+' --> '+fmtTs(en??st+2)+'\n'+c.text.trim()+'\n';}).join('\n');}
function buildTimestamped(chunks,fallbackText){
  if(!chunks||!chunks.length)return fallbackText;
  return chunks.map(c=>{const st=c.timestamp&&c.timestamp[0]!=null?c.timestamp[0]:0;const t=(c.text||'').trim();return t?('['+fmtShort(st)+'] '+t):null;}).filter(Boolean).join('\n');
}
function dedupeRepeats(text){
  // Collapse runaway repetition loops a small/fast model can produce on silence or noisy
  // audio (the same short phrase repeated back-to-back many times).
  const parts=text.split(/(?<=[.!?,])\s+/);
  const collapsed=[];
  for(const p of parts){
    const last=collapsed[collapsed.length-1];
    if(last&&last.trim().toLowerCase()===p.trim().toLowerCase())continue;
    collapsed.push(p);
  }
  return collapsed.join(' ');
}
go.addEventListener('click',async()=>{
  if(!currentFile)return;
  go.disabled=true;msg.textContent='Loading…';resultBox.hidden=true;
  try{
    const modelId=modelSel.value;
    if(!transcriber||loadedModel!==modelId){
      msg.textContent='Downloading speech model (first time only, cached after)…';
      transcriber=await pipeline('automatic-speech-recognition',modelId,{progress_callback:p=>{if(p.status==='progress'&&p.progress)msg.textContent='Downloading model… '+Math.round(p.progress)+'%';}});
      loadedModel=modelId;
    }
    msg.textContent='Reading audio…';
    const audio=await decodeToMono16k(currentFile);
    msg.textContent='Transcribing… keep this tab open';
    const lang=langSel.value;
    const opts={
      chunk_length_s:30,stride_length_s:5,return_timestamps:true,
      no_repeat_ngram_size:3,repetition_penalty:1.3,condition_on_previous_text:false
    };
    if(lang!=='auto')opts.language=lang;
    const out=await transcriber(audio,opts);
    let text=Array.isArray(out)?out.map(o=>o.text).join(' '):out.text;
    text=dedupeRepeats(text.trim());
    lastChunks=out.chunks||null;
    plainText=text;
    resultText.value=buildTimestamped(lastChunks,text);
    resultBox.hidden=false;
    msg.textContent='Done. Each line shows a timestamp — download .srt instead for standard subtitle format.';
  }catch(err){
    console.error(err);
    msg.textContent='Something went wrong: '+err.message+'. Try a shorter clip or a different browser (Chrome/Edge recommended).';
  }finally{go.disabled=false;go.textContent='Transcribe Again';}
});
document.getElementById('copyBtn').addEventListener('click',()=>{navigator.clipboard.writeText(resultText.value);const b=document.getElementById('copyBtn');const o=b.textContent;b.textContent='Copied!';setTimeout(()=>b.textContent=o,1500);});
function dlBlob(content,filename,type){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);}
document.getElementById('dlTxt').addEventListener('click',()=>dlBlob(resultText.value,'transcript.txt','text/plain'));
document.getElementById('dlSrt').addEventListener('click',()=>{if(!lastChunks){alert('Timestamps are not available for this transcript. Try again.');return;}dlBlob(buildSrt(lastChunks),'transcript.srt','text/plain');});
