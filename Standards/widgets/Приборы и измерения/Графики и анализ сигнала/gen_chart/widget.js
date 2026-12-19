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
function buildChart(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var c=document.createElement("div");c.className="chart";var bars=[];w.bars.forEach(function(){var b=document.createElement("span");b.className="cb";c.appendChild(b);bars.push(b);});e.appendChild(c);e._tick=function(){if(Math.random()<0.5){w.bars.shift();w.bars.push(rand(80)+10);}bars.forEach(function(b,i){b.style.height=w.bars[i]+"%";});};e._tick();return e;}
var w={type:"chart",title:"Нагрузка",bars:[30,55,40,70,60,45,80,50,35,65,55,75]};var el=buildChart(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);