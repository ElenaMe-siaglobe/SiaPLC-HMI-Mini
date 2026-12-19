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
function buildStepper(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var box=document.createElement("div");box.className="step";box.innerHTML='<button type="button" class="sdec">−</button><span class="sv"></span><button type="button" class="sinc">+</button>';e.appendChild(box);var v=box.querySelector(".sv");function upd(){v.textContent=w.val+(w.unit?" "+w.unit:"");}box.querySelector(".sdec").addEventListener("click",function(){w.val=Math.max(w.min,w.val-w.step);upd();});box.querySelector(".sinc").addEventListener("click",function(){w.val=Math.min(w.max,w.val+w.step);upd();});upd();e._tick=function(){if(Math.random()<0.06){w.val=Math.min(w.max,w.val+w.step);upd();}};return e;}
var w={type:"stepper",title:"Уставка",val:3,min:0,max:10,step:1,unit:"мин"};var el=buildStepper(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);