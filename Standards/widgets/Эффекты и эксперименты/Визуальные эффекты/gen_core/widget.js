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
function buildCore(w){var e=wide(document.createElement("div"),w);e.appendChild(capEl(w));var c=document.createElement("div");c.className="core";c.innerHTML='<div class="cring"></div><div class="cball"></div>';e.appendChild(c);var num=numEl();e.appendChild(num);var v=num.querySelector(".v"),u=num.querySelector(".u");u.textContent=w.unit||"";e._tick=function(){w.val+=(Math.random()-0.5)*(w.max-w.min)*0.05;if(w.val<w.min)w.val=w.min;if(w.val>w.max)w.val=w.max;v.textContent=w.val.toFixed(0);};e._tick();return e;}
var w={type:"core",title:"Мощность",min:0,max:100,val:60,unit:"%"};var el=buildCore(w);document.getElementById('wb').appendChild(el);setInterval(function(){if(el._tick)el._tick();},1000);