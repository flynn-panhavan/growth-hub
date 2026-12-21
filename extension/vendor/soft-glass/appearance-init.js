/* Applies the saved Soft Glass appearance before the page paints. Same code as the inline script in starter.html, moved to a file because extension pages block inline scripts. */
try{var p=JSON.parse(localStorage.getItem("soft-glass.appearance"))||{},d=document.documentElement;if(p.theme==="light"||p.theme==="dark")d.dataset.theme=p.theme;if(p.accent)d.dataset.accent=p.accent;if(p.motion)d.dataset.motion=p.motion;if(p.kh===false)d.classList.add("hide-kh")}catch(e){}

/* loading screen: show once per session */
(function(d){try{if(sessionStorage.getItem("sg-booted"))d.classList.add("sg-booted")}catch(e){}setTimeout(function(){if(!window.sgLoader)d.classList.add("sg-nojs")},8000)})(document.documentElement);
