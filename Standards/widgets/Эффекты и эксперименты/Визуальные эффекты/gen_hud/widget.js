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
function buildHud(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var h=document.createElement("div");h.className="hud";h.innerHTML='<div class="hcross"></div><div class="hdot"></div><div class="hlbl">'+esc(w.unit||"G")+'</div>';e.appendChild(h);var dot=h.querySelector(".hdot"),a=Math.random()*6;e._tick=function(){a+=0.15;var r=18+Math.sin(a)*10;dot.style.left=(50+Math.cos(a*1.3)*r)+"%";dot.style.top=(50+Math.sin(a)*r)+"%";};e._tick();return e;}
var w={type:"hud",title:"Перегрузка",unit:"G"};var el=buildHud(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);