/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function pad(n){return String(n).padStart(2,"0");}
function pad4(n){return String(Math.abs(n|0)%10000).padStart(4,"0");}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function rand(n){return Math.floor(Math.random()*n);}
function rint(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function capEl(w){var c=document.createElement("div");c.className="cap";c.textContent=w.title||"";return c;}
function numEl(){var d=document.createElement("div");d.className="num";d.innerHTML='<span class="v"></span><span class="u"></span>';return d;}
function wide(e,w){e.className="w"+(w.span===2?" wide":"");return e;}
function buildKnob(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var k=document.createElement("div");k.className="knob";k.innerHTML='<svg viewBox="0 0 120 120"><circle class="kr" cx="60" cy="60" r="46"/><circle class="kf" cx="60" cy="60" r="46" transform="rotate(-90 60 60)"/></svg><div class="ptr"></div>';e.appendChild(k);var num=numEl();e.appendChild(num);var kf=k.querySelector(".kf"),ptr=k.querySelector(".ptr"),v=num.querySelector(".v"),u=num.querySelector(".u");var LEN=2*Math.PI*46;kf.style.strokeDasharray=LEN;u.textContent=w.unit||"";e._tick=function(){w.val+=(Math.random()-0.5)*(w.max-w.min)*0.1;if(w.val<w.min)w.val=w.min;if(w.val>w.max)w.val=w.max;var f=(w.val-w.min)/(w.max-w.min);kf.style.strokeDashoffset=String(LEN*(1-f*0.75));ptr.style.transform="translate(-50%,-100%) rotate("+(-135+f*270)+"deg)";v.textContent=w.val.toFixed(0);};e._tick();return e;}
var w={type:"knob",title:"Уставка",min:0,max:100,val:40,unit:"%"};var el=buildKnob(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);