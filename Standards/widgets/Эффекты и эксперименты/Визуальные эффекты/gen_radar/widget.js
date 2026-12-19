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
function buildRadar(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var r=document.createElement("div");r.className="radar";r.innerHTML='<svg viewBox="0 0 120 120"><circle class="rr" cx="60" cy="60" r="54"/><circle class="rr" cx="60" cy="60" r="36"/><circle class="rr" cx="60" cy="60" r="18"/><line class="rx" x1="6" y1="60" x2="114" y2="60"/><line class="rx" x1="60" y1="6" x2="60" y2="114"/><circle class="blip" cx="82" cy="40" r="3.2"/><circle class="blip" cx="42" cy="78" r="3.2"/></svg><div class="sweep"></div>';e.appendChild(r);e._tick=function(){r.querySelectorAll(".blip").forEach(function(x){x.style.opacity=Math.random()<0.5?"0.35":"1";});};return e;}
var w={type:"radar",title:"Радар"};var el=buildRadar(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);