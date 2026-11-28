/* Member sign-up for the LabX Co games (29 Nov 2026).
   MemberSignup.open({game, result, reward, tierCode}) shows the form over the game, posts to the
   Apps Script set in leads-config.js (same service as the voucher demo), and shows the voucher. */
(function(){
  "use strict";
  var css = ""
  + ".ms-scrim{position:fixed;inset:0;z-index:2147483000;background:rgba(11,11,11,.78);display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(16px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px));font-family:'Archivo',system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}"
  + ".ms-scrim[hidden]{display:none}"
  + ".ms-scrim{color-scheme:light}.ms-scrim button{text-transform:none;letter-spacing:normal;border-radius:0;box-shadow:none}.ms-scrim .ms-ghost{text-transform:uppercase;letter-spacing:.06em}"
  + ".ms-card{width:min(100%,380px);max-height:100%;overflow:auto;background:#F3F1EC;color:#0B0B0B;border:2px solid #0B0B0B;box-shadow:8px 8px 0 #FF4D00}"
  + ".ms-top{background:#0B0B0B;color:#F3F1EC;padding:12px 16px;font:500 11px/1.4 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;display:flex;justify-content:space-between;gap:10px}"
  + ".ms-top b{color:#FF4D00;font-weight:500}"
  + ".ms-body{padding:18px 18px 16px}"
  + ".ms-body h2{margin:0;font-size:26px;line-height:1.05;font-weight:900;letter-spacing:-.02em}"
  + ".ms-prize{margin:12px 0 14px;border-top:2px solid #0B0B0B;border-bottom:2px solid #0B0B0B;padding:10px 0;font-weight:700;font-size:17px;line-height:1.3}"
  + ".ms-prize small{display:block;font:500 11px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#5A5A5E;margin-bottom:4px}"
  + ".ms-body label.f{display:block;font:500 11px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#5A5A5E;margin:10px 0 4px}"
  + ".ms-body input[type=text],.ms-body input[type=email]{width:100%;box-sizing:border-box;border:2px solid #0B0B0B;background:#fff;font:500 16px 'Archivo',system-ui,sans-serif;padding:11px 12px;color:#0B0B0B;border-radius:0}"
  + ".ms-consent{display:flex;gap:10px;align-items:flex-start;margin:14px 0 4px;font-size:13.5px;line-height:1.4;color:#2c2c2e}"
  + ".ms-consent input{width:18px;height:18px;margin:1px 0 0;flex:none;accent-color:#FF4D00}"
  + ".ms-btn{display:block;width:100%;margin-top:14px;border:2px solid #0B0B0B;background:#FF4D00;color:#fff;font:800 16px 'Archivo',system-ui,sans-serif;padding:13px;cursor:pointer;border-radius:0}"
  + ".ms-btn:disabled{opacity:.6;cursor:wait}"
  + ".ms-ghost{display:block;width:100%;margin-top:8px;border:0;background:none;color:#5A5A5E;font:500 12px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;padding:10px;cursor:pointer}"
  + ".ms-msg{min-height:18px;margin:10px 0 0;font:500 12px/1.45 'IBM Plex Mono',ui-monospace,monospace;color:#A24A00}"
  + ".ms-code{display:inline-block;margin:12px 0 4px;background:#0B0B0B;color:#FF4D00;font:600 26px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.08em;padding:8px 14px}"
  + ".ms-note{margin:10px 0 0;font-size:14px;line-height:1.45;color:#2c2c2e}"
  + ".ms-scrim :focus-visible{outline:3px solid #FF4D00;outline-offset:2px}";
  var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
  var root=document.createElement("div");root.className="ms-scrim";root.hidden=true;root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");root.setAttribute("aria-label","Join as a member and claim your voucher");
  function stop(e){e.stopPropagation();}
  ["pointerdown","pointermove","pointerup","touchstart","keydown"].forEach(function(t){root.addEventListener(t,stop);});
  function mount(){if(!root.parentNode)document.body.appendChild(root);}
  var cur=null;
  function lx(c){return String(c||"").replace(/^[A-Z]{1,4}-/,"LX-");}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function biz(){return (window.LEAD_DEMO&&window.LEAD_DEMO.CLIENT_NAME)||"us";}
  function close(){root.hidden=true;var c=cur;cur=null;if(c&&c.onClose)try{c.onClose();}catch(e){}}
  function formView(o){
    root.innerHTML='<div class="ms-card"><div class="ms-top"><span>'+esc(o.game)+'</span><b>Member sign-up</b></div><div class="ms-body">'
     +'<h2>You won a voucher.</h2>'
     +'<div class="ms-prize"><small>'+esc(o.result||"Your result")+'</small>'+esc(o.reward)+'</div>'
     +'<form novalidate><label class="f" for="msName">Name</label><input type="text" id="msName" autocomplete="name" required>'
     +'<label class="f" for="msEmail">Email</label><input type="email" id="msEmail" autocomplete="email" inputmode="email" required>'
     +'<label class="ms-consent"><input type="checkbox" id="msOk"><span>Make me a member. I agree to receive offers and updates from '+esc(biz())+' by email.</span></label>'
     +'<button class="ms-btn" type="submit">Join and send my voucher</button><p class="ms-msg" aria-live="polite"></p></form>'
     +'<button class="ms-ghost" type="button">Not now</button></div></div>';
    var f=root.querySelector("form"),msg=root.querySelector(".ms-msg"),btn=root.querySelector(".ms-btn");
    root.querySelector(".ms-ghost").onclick=close;
    f.addEventListener("submit",function(e){e.preventDefault();
      var name=root.querySelector("#msName").value.trim(),email=root.querySelector("#msEmail").value.trim();
      if(!name){msg.textContent="Please enter your name.";return;}
      if(!/^\S+@\S+\.\S+$/.test(email)){msg.textContent="Please enter a valid email address.";return;}
      if(!root.querySelector("#msOk").checked){msg.textContent="Tick the box to join as a member.";return;}
      btn.disabled=true;msg.textContent="Sending your voucher…";
      send({action:"issue",game:o.game,name:name,email:email,result:o.result,reward:o.reward,tierCode:o.tierCode}).then(function(r){
        btn.disabled=false;
        if(r.ok)done("Welcome aboard!",lx(r.code),r.emailSent?"We've emailed it to "+r.maskedEmail+". Show the email at the counter"+(r.expires?". Valid until "+r.expires:"")+".":"Saved, but the email couldn't be sent. Show this screen at the counter.");
        else if(r.reason==="duplicate")done("You're already a member.",lx(r.code),(r.resent?"We've sent your voucher again to ":"Your voucher was sent to ")+r.maskedEmail+". One voucher per member.");
        else if(r.reason==="invalid")msg.textContent="Please check your name and email.";
        else if(r.reason==="cap_reached")msg.textContent="Sorry, every voucher for this campaign has been claimed.";
        else if(r.reason==="no_endpoint")msg.textContent="The voucher service isn't connected on this page yet.";
        else msg.textContent="Couldn't reach the voucher service. Check your connection and try again.";
      });
    });
    setTimeout(function(){var n=root.querySelector("#msName");if(n)n.focus({preventScroll:true});},60);
  }
  function done(title,code,note){
    root.innerHTML='<div class="ms-card"><div class="ms-top"><span>Voucher issued</span><b>Member</b></div><div class="ms-body"><h2>'+esc(title)+'</h2>'
     +'<div class="ms-code">'+esc(code||"")+'</div><p class="ms-note">'+esc(note)+'</p><button class="ms-btn" type="button">Done</button></div></div>';
    var b=root.querySelector(".ms-btn");b.onclick=close;setTimeout(function(){b.focus({preventScroll:true});},60);
  }
  function send(lead){
    lead.timestamp=new Date().toISOString();lead.device=navigator.userAgent;lead.page=location.href;
    var url=(window.LEAD_DEMO&&window.LEAD_DEMO.SHEET_ENDPOINT)||"";
    if(!url)return Promise.resolve({ok:false,reason:"no_endpoint"});
    return fetch(url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(lead),redirect:"follow"})
      .then(function(r){return r.json();}).then(function(j){return j&&typeof j==="object"?j:{ok:false,reason:"bad_reply"};})
      .catch(function(){return{ok:false,reason:"network"};});
  }
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!root.hidden)close();});
  window.MemberSignup={open:function(o){mount();cur=o||{};formView(cur);root.hidden=false;},isOpen:function(){return !root.hidden;}};
})();
