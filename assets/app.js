
const $=s=>document.querySelector(s);
const kb=n=>n>1048576?(n/1048576).toFixed(2)+' MB':Math.ceil(n/1024)+' KB';
const base=n=>n.replace(/\.[^.]+$/,'');
const EXT={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
async function cv(f,type,q,w){
  const b=await createImageBitmap(f);const sc=w?w/b.width:1;
  const c=document.createElement('canvas');c.width=Math.round(b.width*sc);c.height=Math.round(b.height*sc);
  const x=c.getContext('2d');if(type==='image/jpeg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}
  x.drawImage(b,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,type,q));
  if(!blob)throw Error('This image is too large for your browser. Try a smaller image.');
  if(blob.type!==type)throw Error('Your browser cannot create '+EXT[type].toUpperCase()+' files. Please choose PNG or JPG.');
  return {name:base(f.name)+'.'+EXT[type],blob};
}
/* Audio tools: FFmpeg compiled to WebAssembly, self-hosted, runs in the browser (loaded only when needed) */
let FF,FFP;
async function ffm(){
  if(FF)return FF;
  const V='/assets/vendor/ffmpeg/';
  $('#msg').textContent='Loading the converter (one-time download of about 30 MB, then cached)…';
  try{
    const {FFmpeg}=await import(V+'index.js');
    const parts=await Promise.all([1,2].map(async i=>{const r=await fetch(V+'ffmpeg-core.part'+i+'.bin');if(!r.ok)throw Error('download failed');return r.blob()}));
    const f=new FFmpeg();f.on('progress',e=>{if(FFP)FFP(e.progress)});
    await f.load({coreURL:V+'ffmpeg-core.js',wasmURL:URL.createObjectURL(new Blob(parts,{type:'application/wasm'}))});
    return FF=f;
  }catch(e){throw Error('The converter could not be loaded. Check your connection and try again.')}
}
const tf=s=>{const t=Math.round(Math.max(0,s)*10)/10,h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=+(t-h*3600-m*60).toFixed(1),xs=(x<10?'0':'')+x;return h?h+':'+String(m).padStart(2,'0')+':'+xs:m+':'+xs};
const pt=s=>{s=(s||'').trim().replace(',','.');if(!s)return null;if(/^\d+(\.\d+)?$/.test(s))return +s;const p=s.split(':');if(p.length>3||p.some(x=>!/^\d+(\.\d+)?$/.test(x)))return NaN;return p.reduce((a,x)=>a*60+ +x,0)};
async function aconv(fs,ext,mime,args,nm){const f=await ffm(),out=[],bad=[];
 for(let i=0;i<fs.length;i++){const file=fs[i],inn='in'+i,o='out'+i+'.'+ext,tag=fs.length>1?' ('+(i+1)+'/'+fs.length+')':'';
  FFP=p=>{$('#msg').textContent='Converting '+file.name+tag+'… '+Math.min(99,Math.max(0,Math.round(p*100)))+'%'};
  $('#msg').textContent='Converting '+file.name+tag+'…';
  try{await f.writeFile(inn,new Uint8Array(await file.arrayBuffer()));
   const code=await f.exec(args(inn,o));
   if(code!==0)throw Error('No audio track found in '+file.name+', or the file could not be read.');
   const d=await f.readFile(o);if(!d.length)throw Error('No audio could be extracted from '+file.name+'.');
   out.push({name:nm?nm(file):base(file.name)+'.'+ext,blob:new Blob([d.slice().buffer],{type:mime})})}
  catch(e){bad.push(e&&e.message?e:Error('Your browser ran out of memory or could not convert '+file.name+'. Try a shorter file.'))}
  finally{FFP=null;for(const n of [inn,o])try{await f.deleteFile(n)}catch(_){}}}
 if(!out.length)throw bad[0];
 if(bad.length)out.note='Skipped '+bad.length+' file(s) with no audio or an unreadable format.';
 return out}
const FMT='<option value="image/png">PNG<option value="image/jpeg">JPG<option value="image/webp">WEBP';
const QL='<label>Quality<input type="number" id="q" min="10" max="100" value="85"></label>';
const Q=()=>($('#q').value||85)/100;
const T={
 imgconv:{n:'Image Converter',d:'Convert between PNG, JPG and WEBP.',a:'image/*',m:1,o:'<label>Convert to<select id="t">'+FMT+'</select></label>'+QL,
  run:fs=>Promise.all(fs.map(f=>cv(f,$('#t').value,Q())))},
 imgcomp:{n:'Image Compressor',d:'Shrink image size with minimal quality loss.',a:'image/*',m:1,o:'<label>Output<select id="t"><option value="image/jpeg">JPG<option value="image/webp">WEBP</select></label><label>Quality<input type="number" id="q" min="10" max="100" value="60"></label>',
  run:fs=>Promise.all(fs.map(f=>cv(f,$('#t').value,Q())))},
 imgres:{n:'Resize Image',d:'Change image width, keeping the ratio.',a:'image/*',m:1,o:'<label>Width (px)<input type="number" id="w" value="800" min="16"></label><label>Format<select id="t">'+FMT+'</select></label>',
  run:fs=>Promise.all(fs.map(f=>cv(f,$('#t').value,.92,+$('#w').value)))},
 img2pdf:{n:'Image to PDF',d:'Combine JPG/PNG images into one PDF.',a:'image/*',m:1,o:'',
  run:async fs=>{const d=await PDFLib.PDFDocument.create();
   for(const f of fs){let img;if(f.type==='image/jpeg')img=await d.embedJpg(await f.arrayBuffer());
    else{const p=f.type==='image/png'?f:(await cv(f,'image/png',1)).blob;img=await d.embedPng(await p.arrayBuffer())}
    d.addPage([img.width,img.height]).drawImage(img,{x:0,y:0,width:img.width,height:img.height})}
   return [{name:'images.pdf',blob:new Blob([await d.save()],{type:'application/pdf'})}]}},
 mergepdf:{n:'Merge PDF',d:'Join multiple PDFs into a single file.',a:'application/pdf',m:1,o:'',
  run:async fs=>{const d=await PDFLib.PDFDocument.create();
   for(const f of fs){const s=await PDFLib.PDFDocument.load(await f.arrayBuffer());(await d.copyPages(s,s.getPageIndices())).forEach(p=>d.addPage(p))}
   return [{name:'merged.pdf',blob:new Blob([await d.save()],{type:'application/pdf'})}]}},
 splitpdf:{n:'Split PDF',d:'Extract a page range from a PDF.',a:'application/pdf',m:0,o:'<label>From page<input type="number" id="p1" value="1" min="1"></label><label>To page<input type="number" id="p2" value="1" min="1"></label>',
  run:async fs=>{const s=await PDFLib.PDFDocument.load(await fs[0].arrayBuffer());const n=s.getPageCount();
   const a=Math.max(1,+$('#p1').value),b=Math.min(n,+$('#p2').value);if(a>b)throw Error('Invalid page range (PDF has '+n+' pages)');
   const d=await PDFLib.PDFDocument.create();(await d.copyPages(s,Array.from({length:b-a+1},(_,i)=>a-1+i))).forEach(p=>d.addPage(p));
   return [{name:base(fs[0].name)+'-p'+a+'-'+b+'.pdf',blob:new Blob([await d.save()],{type:'application/pdf'})}]}},
 compresspdf:{n:'Compress PDF',d:'Shrink PDF file size in your browser.',a:'application/pdf',m:1,
  o:'<label>Compression<select id="cl"><option value="0.72|1600" selected>Recommended – good quality, much smaller<option value="0.5|1200">Strong – smallest file<option value="0.85|2200">Light – best quality</select></label>',
  run:async fs=>{const [q,maxDim]=$('#cl').value.split('|').map(Number);const out=[];let kept=0;
   for(const f of fs){const buf=await f.arrayBuffer();const d=await PDFLib.PDFDocument.load(buf);
    for(const [,obj] of d.context.enumerateIndirectObjects()){
     if(!obj||!obj.dict||!obj.getContents)continue;
     const sub=obj.dict.get(PDFLib.PDFName.of('Subtype'));
     if(!sub||sub.toString()!=='/Image')continue;
     const filter=obj.dict.get(PDFLib.PDFName.of('Filter'));
     if(!filter||filter.toString()!=='/DCTDecode')continue;
     if(obj.dict.get(PDFLib.PDFName.of('SMask')))continue;
     const cs=obj.dict.get(PDFLib.PDFName.of('ColorSpace'));
     if(cs&&!/DeviceRGB|DeviceGray/.test(cs.toString()))continue;
     try{const bmp=await createImageBitmap(new Blob([obj.getContents()],{type:'image/jpeg'}));
      const sc=Math.min(1,maxDim/Math.max(bmp.width,bmp.height));
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bmp.width*sc));c.height=Math.max(1,Math.round(bmp.height*sc));
      const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
      const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));
      if(blob&&blob.size<obj.getContents().length){
       obj.contents=new Uint8Array(await blob.arrayBuffer());
       obj.dict.set(PDFLib.PDFName.of('Width'),PDFLib.PDFNumber.of(c.width));
       obj.dict.set(PDFLib.PDFName.of('Height'),PDFLib.PDFNumber.of(c.height));
       obj.dict.set(PDFLib.PDFName.of('Length'),PDFLib.PDFNumber.of(blob.size));
       obj.dict.set(PDFLib.PDFName.of('ColorSpace'),PDFLib.PDFName.of('DeviceRGB'));
       obj.dict.set(PDFLib.PDFName.of('BitsPerComponent'),PDFLib.PDFNumber.of(8));
       obj.dict.delete(PDFLib.PDFName.of('DecodeParms'));obj.dict.delete(PDFLib.PDFName.of('Decode'));
      }}catch(_){}}
    const bytes=await d.save({useObjectStreams:true});
    if(bytes.length<f.size)out.push({name:base(f.name)+'-compressed.pdf',blob:new Blob([bytes],{type:'application/pdf'})});
    else{kept++;out.push({name:f.name,blob:f})}}
   if(kept)out.note=kept+' file(s) were already as small as this tool can make them, so the original was kept.';
   return out}},
 mp3:{n:'Video to MP3',d:'Extract MP3 audio from video files.',a:'video/*,audio/*,.mp4,.m4v,.mov,.mkv,.avi,.webm,.flv,.wmv,.3gp,.mpg,.mpeg,.m4a,.aac,.wav,.ogg,.opus,.flac',m:1,
  o:'<label>Bitrate (quality)<select id="br"><option value="64">64 kbps – small file<option value="128">128 kbps – standard<option value="192" selected>192 kbps – high<option value="320">320 kbps – best</select></label>',
  run:fs=>aconv(fs,'mp3','audio/mpeg',(inn,o)=>['-i',inn,'-vn','-map','a:0?','-map_metadata','-1','-c:a','libmp3lame','-b:a',$('#br').value+'k','-ar','44100',o])},
 towav:{n:'MP3 to WAV',d:'Convert MP3 to uncompressed WAV.',a:'audio/*,.mp3,.m4a,.aac,.ogg,.opus,.flac,.wma',m:1,max:30*1048576,
  o:'<label>Sample rate<select id="sr"><option value="44100" selected>44.1 kHz – CD quality<option value="48000">48 kHz – video<option value="22050">22.05 kHz – smaller<option value="16000">16 kHz – voice</select></label><label>Channels<select id="ch"><option value="2" selected>Stereo<option value="1">Mono – half the size</select></label>',
  run:fs=>aconv(fs,'wav','audio/wav',(inn,o)=>['-i',inn,'-vn','-map','a:0?','-map_metadata','-1','-c:a','pcm_s16le','-ar',$('#sr').value,'-ac',$('#ch').value,o])},
 cut:{n:'MP3 Cutter',d:'Trim audio by start and end time.',a:'audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac',m:0,
  o:'<label>Start (mm:ss)<input type="text" id="cs" value="0:00" inputmode="decimal" autocomplete="off"></label><label>End (mm:ss)<input type="text" id="ce" placeholder="end of file" inputmode="decimal" autocomplete="off"></label><label>Output<select id="cm"><option value="copy" selected>Original quality (no re-encoding)<option value="320">Re-encode at 320 kbps<option value="192">Re-encode at 192 kbps<option value="128">Re-encode at 128 kbps</select></label><audio id="pv" controls hidden style="width:100%;flex:1 1 100%"></audio>',
  onadd:f=>{const pv=$('#pv');if(pv.dataset.u)URL.revokeObjectURL(pv.dataset.u);
   if(!f){pv.hidden=true;return}
   const u=URL.createObjectURL(f);pv.dataset.u=u;pv.src=u;pv.hidden=false;
   pv.onloadedmetadata=()=>{if(isFinite(pv.duration))$('#ce').value=tf(pv.duration)}},
  run:async fs=>{const file=fs[0];let a=pt($('#cs').value);if(a===null)a=0;let b=pt($('#ce').value);
   if(isNaN(a)||a<0||(b!==null&&isNaN(b)))throw Error('Enter times like 1:25 or 85.5 (minutes:seconds, or seconds).');
   const pv=$('#pv'),dur=isFinite(pv.duration)?pv.duration:null;
   if(dur!==null){if(a>=dur)throw Error('The start time is after the end of the audio ('+tf(dur)+').');if(b===null||b>dur)b=dur}
   if(b!==null&&b<=a)throw Error('The end time must be later than the start time.');
   const m=$('#cm').value,mp3=/\.mp3$/i.test(file.name)||file.type==='audio/mpeg',copy=m==='copy'&&mp3,br=m==='copy'?'192':m;
   const args=['-ss',String(a)];if(b!==null)args.push('-t',String(+(b-a).toFixed(3)));
   const out=await aconv(fs,'mp3','audio/mpeg',(inn,o)=>args.concat(['-i',inn,'-vn','-map','a:0?','-map_metadata','-1'],copy?['-c:a','copy']:['-c:a','libmp3lame','-b:a',br+'k'],[o]),f=>base(f.name)+'-cut.mp3');
   if(m==='copy'&&!mp3)out.note='This file is not an MP3, so it was re-encoded at 192 kbps.';
   return out}},
 unit:{n:'Unit Converter',d:'Length, weight, temperature, data and more.',unit:1}
};
const U={Length:{m:1,km:1e3,cm:.01,mm:.001,mi:1609.344,ft:.3048,in:.0254,yd:.9144},Weight:{kg:1,g:.001,mg:1e-6,lb:.45359237,oz:.028349523125,st:6.35029318,t:1000,'US ton':907.18474},Volume:{L:1,mL:.001,'m³':1000,'gal (US)':3.785411784,'gal (UK)':4.54609,'qt (US)':.946352946,'pt (US)':.473176473,'cup (US)':.2365882365,'fl oz (US)':.0295735295625,'tbsp (US)':.01478676478125,'tsp (US)':.00492892159375},Area:{'m²':1,'km²':1e6,'cm²':1e-4,ha:1e4,acre:4046.8564224,'ft²':.09290304,'in²':.00064516,'yd²':.83612736,'mi²':2589988.110336},Speed:{'m/s':1,'km/h':1/3.6,mph:.44704,knot:1852/3600,'ft/s':.3048},Data:{B:1,KB:1024,MB:1048576,GB:1073741824,TB:1099511627776},Time:{s:1,min:60,h:3600,day:86400,week:604800},Temperature:{'°C':0,'°F':0,K:0}};
let cur,files=[],fin=0;function render(){$('#files').innerHTML=files.map(f=>'<div class="row"><span>'+f.name.replace(/</g,'&lt;')+'</span><small>'+kb(f.size)+'</small></div>').join('');$('#go').disabled=!files.length}
const lim=()=>T[cur].max||50*1024*1024;
function add(l){if(fin){files=[];fin=0}const a=[...l],ok=a.filter(f=>f.size<=lim()),big=a.filter(f=>f.size>lim());
  if(T[cur].m)files=files.concat(ok);else if(ok.length)files=ok.slice(0,1);
  $('#out').innerHTML='';
  $('#msg').textContent=big.length?'Error: '+big.map(f=>f.name+' ('+kb(f.size)+')').join(', ')+(big.length>1?' are':' is')+' larger than the '+Math.round(lim()/1048576)+' MB limit. Please choose a smaller file.':'';
  render();if(T[cur].onadd)T[cur].onadd(files[0])}
$('#pick').onclick=()=>$('#fi').click();$('#fi').onchange=e=>{add(e.target.files);e.target.value=''};
const dr=$('#drop');['dragover','dragenter'].forEach(v=>dr.addEventListener(v,e=>{e.preventDefault();dr.classList.add('on')}));
['dragleave','drop'].forEach(v=>dr.addEventListener(v,e=>{e.preventDefault();dr.classList.remove('on')}));
dr.addEventListener('drop',e=>add(e.dataTransfer.files));
$('#go').onclick=async()=>{const b=$('#go');b.disabled=true;$('#msg').textContent='Working…';$('#out').innerHTML='';
  try{const r=await T[cur].run(files);
   $('#out').innerHTML='';r.forEach(o=>{const u=URL.createObjectURL(o.blob),d=document.createElement('div');d.className='row';
    d.innerHTML='<span></span><small>'+kb(o.blob.size)+'</small><a download href="'+u+'">Download</a>';d.firstChild.textContent=o.name;$('#out').appendChild(d)});
   fin=1;$('#msg').textContent='Done ✔ – '+r.length+' file(s) ready.'+(r.note?' '+r.note:'')}
  catch(e){fin=1;$('#msg').textContent='Error: '+(e.message||'could not process this file.')}
  b.disabled=!files.length};
function initUnit(){const c=$('#uc'),w=$('#ws').dataset;if(!c.options.length)Object.keys(U).forEach(k=>c.add(new Option(k)));
  const fill=(f,t)=>{const ks=Object.keys(U[c.value]);[$('#uf'),$('#ut')].forEach((s,i)=>{s.innerHTML='';ks.forEach(k=>s.add(new Option(k)));s.selectedIndex=Math.min(i,ks.length-1)});
   if(f&&ks.includes(f))$('#uf').value=f;if(t&&ks.includes(t))$('#ut').value=t;calc()};
  c.onchange=()=>fill();['#uv','#uf','#ut'].forEach(s=>$(s).oninput=calc);
  const sw=$('#usw');if(sw)sw.onclick=()=>{const a=$('#uf').value;$('#uf').value=$('#ut').value;$('#ut').value=a;calc()};
  if(w.uc&&U[w.uc])c.value=w.uc;fill(w.uf,w.ut)}
function calc(){const v=+$('#uv').value,f=$('#uf').value,t=$('#ut').value,c=$('#uc').value;let r;
  if(c==='Temperature'){const k=f==='°C'?v+273.15:f==='°F'?(v-32)*5/9+273.15:v;r=t==='°C'?k-273.15:t==='°F'?(k-273.15)*9/5+32:k}
  else r=v*U[c][f]/U[c][t];
  $('#ur').textContent=v+' '+f+' = '+(+r.toPrecision(8))+' '+t}

const ws=$('#ws');cur=ws.dataset.tool;const t0=T[cur];
if(t0.unit){$('#unit').hidden=false;$('#std').hidden=true;initUnit()}
else{$('#opts').innerHTML=t0.o;$('#fi').accept=ws.dataset.acc||t0.a;$('#fi').multiple=!!t0.m;if(ws.dataset.to)$('#t').value=ws.dataset.to;render()}
