/* FormatVolt cookie consent: Google Consent Mode v2 companion. Analytics cookies only after Accept. */
(function(){
var K='fv_consent',d=document;
function get(){try{return localStorage.getItem(K)}catch(e){return null}}
function set(v){try{localStorage.setItem(K,v)}catch(e){}}
function upd(g){if(typeof window.gtag==='function'){window.gtag('consent','update',{analytics_storage:g?'granted':'denied'})}}
function clean(){try{var n=d.cookie.split(';');for(var i=0;i<n.length;i++){var c=n[i].split('=')[0].trim();if(c==='_ga'||c.indexOf('_ga_')===0){var h=location.hostname.split('.');for(var j=0;j<h.length-1;j++){var dm=h.slice(j).join('.');d.cookie=c+'=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=.'+dm}d.cookie=c+'=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/'}}}catch(e){}}
var css='#fvc{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:640px;margin:0 auto;background:var(--card,#fff);color:var(--tx,#111b2e);border:1px solid var(--br,#dfe5f1);border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.22);padding:16px;font:400 14px/1.5 Inter,system-ui,sans-serif}#fvc p{margin:0 0 12px}#fvc a{color:var(--lk,#4f46e5);text-decoration:underline}#fvc .b{display:flex;gap:10px;flex-wrap:wrap}#fvc button{flex:1 1 140px;min-height:44px;border-radius:10px;font:600 14px Inter,system-ui,sans-serif;cursor:pointer;border:2px solid var(--ac,#4f46e5);background:transparent;color:var(--tx,#111b2e)}#fvc button:hover,#fvc button:focus-visible{background:rgba(79,70,229,.12);outline:none}#fvc button:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}';
function show(){
 if(d.getElementById('fvc'))return;
 var s=d.createElement('style');s.textContent=css;d.head.appendChild(s);
 var b=d.createElement('div');b.id='fvc';b.setAttribute('role','dialog');b.setAttribute('aria-label','Cookie settings');
 b.innerHTML='<p>We use Google Analytics cookies to see how the site is used and improve it. They are only set if you accept. Your files are never uploaded. See our <a href="/privacy">Privacy Policy</a>.</p><div class="b"><button type="button" id="fvd">Decline</button><button type="button" id="fva">Accept</button></div>';
 d.body.appendChild(b);
 d.getElementById('fva').onclick=function(){set('granted');upd(true);b.remove()};
 d.getElementById('fvd').onclick=function(){set('denied');upd(false);clean();b.remove()};
}
function footer(){
 var cols=d.querySelectorAll('footer .fg > div');if(!cols.length)return;
 var a=d.createElement('a');a.href='#cookie-settings';a.textContent='Cookie settings';
 a.onclick=function(e){e.preventDefault();show()};
 cols[cols.length-1].appendChild(a);
}
function init(){footer();if(get()===null)show()}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init);else init();
})();
