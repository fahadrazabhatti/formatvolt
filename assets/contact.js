/* Contact form: opens the visitor's email app, or posts to a form endpoint if one is configured */
(()=>{const f=document.getElementById('cf');if(!f)return;const m=document.getElementById('cmsg');
f.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));
 if(d.website){return}                                   // honeypot: bots fill this in
 const name=(d.name||'').trim(),email=(d.email||'').trim(),msg=(d.message||'').trim();
 if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||msg.length<10){m.textContent='Please enter your name, a valid email and a message (at least 10 characters).';return}
 const subject='[FormatVolt] '+d.topic+' - '+name;
 const ep=f.dataset.endpoint;
 if(ep){try{const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({name,email,subject,message:msg,topic:d.topic})});
   if(!r.ok)throw 0;f.reset();m.textContent='Thank you. Your message was sent and we will reply within 2–3 business days.';return}
  catch(_){m.textContent='Sorry, the message could not be sent. Please email '+f.dataset.to+' directly.';return}}
 const body='Name: '+name+'\nEmail: '+email+'\nTopic: '+d.topic+'\n\n'+msg;
 location.href='mailto:'+f.dataset.to+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
 m.textContent='Your email app should open with the message ready. If nothing happens, email '+f.dataset.to+' directly.'});
})();
