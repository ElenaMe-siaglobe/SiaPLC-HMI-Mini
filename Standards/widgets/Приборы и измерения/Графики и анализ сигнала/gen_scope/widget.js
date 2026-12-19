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
function buildScope(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var s=document.createElement("div");s.className="scope";var NS="http://www.w3.org/2000/svg";var svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 240 92");svg.setAttribute("class","scv");var path=document.createElementNS(NS,"path");path.setAttribute("class","wave");svg.appendChild(path);s.appendChild(svg);e.appendChild(s);var phase=Math.random()*6;e._tick=function(){phase+=0.5;var d="M0 46";for(var x=0;x<=240;x+=8){var y=46+Math.sin(x/22+phase)*22+Math.sin(x/7+phase*2)*6+(Math.random()-0.5)*4;d+=" L"+x+" "+y.toFixed(1);}path.setAttribute("d",d);};e._tick();return e;}
var w={type:"scope",title:"Сигнал"};var el=buildScope(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);