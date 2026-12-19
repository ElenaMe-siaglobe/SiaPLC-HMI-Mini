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
function buildTerminal(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var t=document.createElement("div");t.className="term";e.appendChild(t);var pool=["[OK] опрос датчиков","[OK] клапан открыт","[..] нагрев 40%","[OK] мотор запущен","[!!] превышение порога","[OK] связь стабильна","[..] калибровка","[OK] цикл завершён"];function draw(){t.innerHTML=w.lines.map(function(l){return '<div class="tl">'+esc(l)+'</div>';}).join("");}draw();e._tick=function(){if(Math.random()<0.35){w.lines.push(pick(pool));if(w.lines.length>8)w.lines.shift();draw();}};return e;}
var w={type:"terminal",title:"Журнал",lines:["[OK] запуск системы","[OK] опрос датчиков"]};var el=buildTerminal(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);