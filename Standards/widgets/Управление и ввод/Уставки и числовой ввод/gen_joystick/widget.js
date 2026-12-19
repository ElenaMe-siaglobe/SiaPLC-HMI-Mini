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
function buildJoystick(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var j=document.createElement("div");j.className="joy";j.innerHTML='<div class="jpad"><div class="jdot"></div></div>';e.appendChild(j);var dot=j.querySelector(".jdot");e._tick=function(){w.x+=(Math.random()-0.5)*0.3;w.y+=(Math.random()-0.5)*0.3;w.x=Math.max(-1,Math.min(1,w.x));w.y=Math.max(-1,Math.min(1,w.y));dot.style.left=(50+w.x*38)+"%";dot.style.top=(50+w.y*38)+"%";};e._tick();return e;}
var w={type:"joystick",title:"Стик",x:0,y:0};var el=buildJoystick(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);