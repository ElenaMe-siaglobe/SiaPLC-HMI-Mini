/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
var NS="http://www.w3.org/2000/svg";
function svg(t,a){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);return e;}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function rand(n){return Math.floor(Math.random()*n);}function makeDial(cfg){
  var wrap=document.createElement("div");wrap.className="dialw";
  var cx=100,cy=100,R=84;
  function pol(r,a){var t=a*Math.PI/180;return[cx+r*Math.sin(t),cy-r*Math.cos(t)];}
  function arc(r,a0,a1){var p0=pol(r,a0),p1=pol(r,a1),lg=(a1-a0)>180?1:0;return "M"+p0[0].toFixed(1)+" "+p0[1].toFixed(1)+" A"+r+" "+r+" 0 "+lg+" 1 "+p1[0].toFixed(1)+" "+p1[1].toFixed(1);}
  var s=svg("svg",{viewBox:"0 0 200 200","class":"dial"});
  s.appendChild(svg("path",{"class":"dtrack",d:arc(R,-135,135)}));
  var L=2*Math.PI*R*270/360;
  var val=svg("path",{"class":"dval",d:arc(R,-135,135)});val.style.strokeDasharray=L;val.style.strokeDashoffset=L;s.appendChild(val);
  if(cfg.redFrom!=null)s.appendChild(svg("path",{"class":"dred",d:arc(R-7,-135+(cfg.redFrom/cfg.max)*270,135)}));
  var N=cfg.major||10;
  for(var i=0;i<=N;i++){var a=-135+(i/N)*270,o=pol(R,a),o2=pol(R-12,a);s.appendChild(svg("line",{x1:o[0],y1:o[1],x2:o2[0],y2:o2[1],"class":"dtick"}));if(cfg.numbers){var tp=pol(R-26,a);var tx=svg("text",{x:tp[0],y:tp[1],"class":"dnum","text-anchor":"middle","dominant-baseline":"middle"});tx.textContent=Math.round(i/N*cfg.max);s.appendChild(tx);}}
  var g=svg("g",{"class":"dneedle"});g.appendChild(svg("polygon",{points:"100,26 96,104 104,104"}));s.appendChild(g);
  s.appendChild(svg("circle",{cx:100,cy:100,r:8,"class":"dcap"}));
  wrap.appendChild(s);
  var num=document.createElement("div");num.className="dnum2";num.innerHTML='<span class="dv">0</span><span class="du">'+(cfg.unit||"")+'</span>';wrap.appendChild(num);
  var lab=document.createElement("div");lab.className="dlab";lab.textContent=cfg.label||"";wrap.appendChild(lab);
  var v=num.querySelector(".dv");
  function set(frac,value){frac=Math.max(0,Math.min(1,frac));g.setAttribute("transform","rotate("+(-135+frac*270)+" 100 100)");val.style.strokeDashoffset=String(L*(1-frac));v.textContent=Math.round(value);}
  return {el:wrap,set:set};
}(function(){var d=makeDial({max:220,label:"СПИДОМЕТР · км/ч",numbers:true,major:11});document.getElementById("wb").appendChild(d.el);var s=0,t=60;setInterval(function(){if(Math.random()<0.2)t=[0,20,40,60,90,110,130,150][rand(8)];s+=(t-s)*0.12+(Math.random()-0.5)*2.5;s=Math.max(0,Math.min(220,s));d.set(s/220,s);},800);})();