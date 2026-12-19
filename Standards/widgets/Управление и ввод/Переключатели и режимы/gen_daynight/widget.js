/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function pad(n){return String(n).padStart(2,"0");}
function rand(n){return Math.floor(Math.random()*n);}
function capEl(w){var c=document.createElement("div");c.className="cap";c.textContent=w.title||"";return c;}
function wide(e,w){e.className="w"+(w.span===2?" wide":"");return e;}
function buildSegments(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var seg=document.createElement("div");seg.className="segs";var btns=[];w.items.forEach(function(txt,i){var b=document.createElement("button");b.type="button";b.className="seg";b.textContent=txt;b.addEventListener("click",function(){w.active=i;upd();});seg.appendChild(b);btns.push(b);});function upd(){btns.forEach(function(b,i){b.classList.toggle("on",i===w.active);});}upd();e.appendChild(seg);e._tick=function(){};return e;}
var w={type:"segments",title:"Температура",items:["ДЕНЬ","НОЧЬ"],active:0};var el=buildSegments(w);document.getElementById("wb").appendChild(el);