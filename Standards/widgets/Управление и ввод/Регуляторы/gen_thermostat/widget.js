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
function buildThermostat(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var th=document.createElement("div");th.className="thermo";th.innerHTML='<svg viewBox="0 0 120 120"><circle class="kr" cx="60" cy="60" r="48"/><circle class="kf" cx="60" cy="60" r="48" transform="rotate(-90 60 60)"/></svg><div class="tset"></div><div class="tcur"></div>';e.appendChild(th);var kf=th.querySelector(".kf"),set=th.querySelector(".tset"),cur=th.querySelector(".tcur");var LEN=2*Math.PI*48;kf.style.strokeDasharray=LEN;e._tick=function(){w.cur+=(w.set-w.cur)*0.15+(Math.random()-0.5);var f=Math.max(0,Math.min(1,w.cur/120));kf.style.strokeDashoffset=String(LEN*(1-f*0.75));set.textContent="ЗАДАНО "+w.set+"°";cur.textContent=w.cur.toFixed(1)+"°";};e._tick();return e;}
var w={type:"thermostat",title:"Термостат",set:85,cur:80};var el=buildThermostat(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);