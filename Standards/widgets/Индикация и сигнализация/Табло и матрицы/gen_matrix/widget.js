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
function buildMatrix(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var m=document.createElement("div");m.className="matrix";var cells=[];for(var i=0;i<48;i++){var c=document.createElement("span");m.appendChild(c);cells.push(c);}e.appendChild(m);e._tick=function(){cells.forEach(function(c){if(Math.random()<0.22)c.classList.toggle("on");});};e._tick();return e;}
var w={type:"matrix",title:"Матрица"};var el=buildMatrix(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);