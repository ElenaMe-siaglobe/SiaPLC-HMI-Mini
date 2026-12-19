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
function buildLedRow(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var row=document.createElement("div");row.className="leds";var dots=[];for(var i=0;i<w.count;i++){var d=document.createElement("span");d.className="led";row.appendChild(d);dots.push(d);}e.appendChild(row);e._tick=function(){if(Math.random()<0.3)w.idx=(w.idx+1)%w.count;dots.forEach(function(d,i){d.classList.toggle("on",i===w.idx);});};e._tick();return e;}
var w={type:"leds",title:"Индикация",count:6,idx:0};var el=buildLedRow(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);