/* MIT License · Copyright (c) 2026 Elena Me, SiaGlobe, SiaPLC. Source: http://siaplc.ru · Part of SIA GLOBE Ecosystem. · MANIFEST-CODE-MIT */
// Манометр (вакуум двойная шкала) — прибор −1…9 бар: внешняя шкала бар, внутренняя МПа,
// синяя зона вакуума, красная зона аварии, винты безеля, тёмный циферблат.
var NS="http://www.w3.org/2000/svg";
function svg(t,a){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);return e;}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function makeVac(cfg){
  cfg=cfg||{};
  var vmin=(cfg.min!=null?cfg.min:-1),vmax=(cfg.max!=null?cfg.max:9);
  var unit=cfg.unit||"бар",unit2=cfg.unit2||"МПа";
  var cx=100,cy=100;
  function pol(r,a){var t=a*Math.PI/180;return[cx+r*Math.sin(t),cy-r*Math.cos(t)];}
  function arc(r,a0,a1){var p0=pol(r,a0),p1=pol(r,a1),lg=(a1-a0)>180?1:0;return "M"+p0[0].toFixed(2)+" "+p0[1].toFixed(2)+" A"+r+" "+r+" 0 "+lg+" 1 "+p1[0].toFixed(2)+" "+p1[1].toFixed(2);}
  function ang(v){return -125+((v-vmin)/((vmax-vmin)||1))*250;}
  var wrap=document.createElement("div");wrap.className="pgw";
  var head=document.createElement("div");head.className="mhead";
  head.innerHTML='<span>'+esc(cfg.title||"ВАКУУМ / ДАВЛЕНИЕ")+'</span><span class="mmod">'+esc(cfg.model||"VG-250")+'</span>';
  wrap.appendChild(head);
  var s=svg("svg",{viewBox:"0 0 200 200","class":"vdial"});
  var defs=svg("defs",{});
  function lg(id,stops,x1,y1,x2,y2){var g=svg("linearGradient",{id:id,x1:x1,y1:y1,x2:x2,y2:y2});stops.forEach(function(st){g.appendChild(svg("stop",{offset:st[0],"stop-color":st[1]}));});defs.appendChild(g);}
  function rg(id,stops,ccx,ccy,rr){var g=svg("radialGradient",{id:id,cx:ccx,cy:ccy,r:rr});stops.forEach(function(st){g.appendChild(svg("stop",{offset:st[0],"stop-color":st[1]}));});defs.appendChild(g);}
  lg("vgBez",[["0%","#4a5568"],["30%","#2b3547"],["55%","#10161f"],["82%","#38445a"],["100%","#161d2a"]],"0%","0%","100%","100%");
  rg("vgFace",[["0%","#18243f"],["70%","#101a30"],["100%","#0a1224"]],"50%","36%","78%");
  rg("vgHub",[["0%","#f8fafc"],["55%","#cdd6e2"],["100%","#475569"]],"35%","32%","75%");
  lg("vgGlare",[["0%","rgba(255,255,255,.45)"],["60%","rgba(255,255,255,.1)"],["100%","rgba(255,255,255,0)"]],"0%","0%","0%","100%");
  s.appendChild(defs);
  s.appendChild(svg("circle",{cx:cx,cy:cy,r:96,"class":"vbezel"}));
  s.appendChild(svg("circle",{cx:cx,cy:cy,r:85,"class":"vface"}));
  var zones=cfg.zones||[{from:vmin,to:0,cls:"vz-b"},{from:7.5,to:vmax,cls:"vz-r"}];
  zones.forEach(function(z){var a0=ang(Math.max(z.from,vmin)),a1=ang(Math.min(z.to,vmax));if(a1>a0)s.appendChild(svg("path",{d:arc(82,a0,a1),"class":"vzone "+z.cls}));});
  var N=10;
  for(var i=0;i<=N;i++){
    var vv=vmin+(vmax-vmin)*i/N,a=ang(vv);
    var o1=pol(78,a),o2=pol(66,a);
    s.appendChild(svg("line",{x1:o1[0].toFixed(2),y1:o1[1].toFixed(2),x2:o2[0].toFixed(2),y2:o2[1].toFixed(2),"class":"vtickM"}));
    if(i<N){var a2=ang(vv+(vmax-vmin)/(2*N));var m1=pol(78,a2),m2=pol(73,a2);s.appendChild(svg("line",{x1:m1[0].toFixed(2),y1:m1[1].toFixed(2),x2:m2[0].toFixed(2),y2:m2[1].toFixed(2),"class":"vtickm"}));}
    var tp=pol(55,a);var tx=svg("text",{x:tp[0].toFixed(2),y:tp[1].toFixed(2),"class":"vnum","text-anchor":"middle","dominant-baseline":"middle"});tx.textContent=String(Math.round(vv));s.appendChild(tx);
  }
  for(var b=vmin;b<=vmax;b+=2){
    var ab=ang(b);
    var i1=pol(44,ab),i2=pol(50,ab);
    s.appendChild(svg("line",{x1:i1[0].toFixed(2),y1:i1[1].toFixed(2),x2:i2[0].toFixed(2),y2:i2[1].toFixed(2),"class":"vticki"}));
    var tp2=pol(36,ab);var tx2=svg("text",{x:tp2[0].toFixed(2),y:tp2[1].toFixed(2),"class":"vnum2","text-anchor":"middle","dominant-baseline":"middle"});tx2.textContent=(b/10).toFixed(1);s.appendChild(tx2);
  }
  function zlab(txt,a,cls){var p=pol(60,a);var rot=(a<0)?(a+90):(a-90);var t=svg("text",{x:p[0].toFixed(2),y:p[1].toFixed(2),"class":"vzonetxt "+cls,"text-anchor":"middle","dominant-baseline":"middle",transform:"rotate("+rot.toFixed(1)+" "+p[0].toFixed(2)+" "+p[1].toFixed(2)+")"});t.textContent=txt;s.appendChild(t);}
  zlab("ВАКУУМ",ang(-0.5),"b");
  zlab("АВАРИЯ",ang(8.25),"r");
  var tu=svg("text",{x:cx,y:124,"class":"vlab","text-anchor":"middle"});tu.textContent=unit.toUpperCase();s.appendChild(tu);
  var tu2=svg("text",{x:cx,y:138,"class":"vlab2","text-anchor":"middle"});tu2.textContent=unit2.toUpperCase();s.appendChild(tu2);
  var tb=svg("text",{x:cx,y:152,"class":"vbrand2","text-anchor":"middle"});tb.textContent=cfg.face||"SIA · VG-250";s.appendChild(tb);
  var g=svg("g",{"class":"vneedle"});
  g.appendChild(svg("polygon",{points:"100,36 97.8,104 102.2,104"}));
  g.appendChild(svg("polygon",{points:"98,102 102,102 100,118"}));
  s.appendChild(g);
  s.appendChild(svg("circle",{cx:cx,cy:cy,r:7,"class":"vhub"}));
  function screw(k){var a=(45+90*k)*Math.PI/180;var px=cx+90*Math.sin(a),py=cy-90*Math.cos(a);s.appendChild(svg("circle",{cx:px.toFixed(2),cy:py.toFixed(2),r:3.2,"class":"vscrew"}));var sa=a+0.65;var dx=1.9*Math.sin(sa),dy=-1.9*Math.cos(sa);s.appendChild(svg("line",{x1:(px-dx).toFixed(2),y1:(py-dy).toFixed(2),x2:(px+dx).toFixed(2),y2:(py+dy).toFixed(2),"class":"vslot"}));}
  [0,1,2,3].forEach(screw);
  s.appendChild(svg("ellipse",{cx:74,cy:70,rx:52,ry:27,"class":"vglare",transform:"rotate(-24 74 70)"}));
  wrap.appendChild(s);
  var val=document.createElement("div");val.className="vval";
  val.innerHTML='<span class="dv">0.0</span><span class="u">'+esc(unit)+'</span>';
  wrap.appendChild(val);
  var sub=document.createElement("div");sub.className="vsub";sub.textContent="0.00 "+unit2;
  wrap.appendChild(sub);
  var chips=document.createElement("div");chips.className="vchips";
  chips.innerHTML='<span class="vchip vac">ВАКУУМ −1…0</span><span class="vchip alm">АВАРИЯ &gt;7.5</span>';
  wrap.appendChild(chips);
  var lab=document.createElement("div");lab.className="dlab";
  lab.textContent=cfg.label||(vmin+" … "+vmax+" "+unit+" / "+unit2);
  wrap.appendChild(lab);
  var dv=val.querySelector(".dv");
  function set(v){
    var f=(v-vmin)/((vmax-vmin)||1);f=Math.max(0,Math.min(1,f));
    g.setAttribute("transform","rotate("+(-125+f*250).toFixed(2)+" "+cx+" "+cy+")");
    dv.textContent=((v>=0)?"+":"")+v.toFixed(1);
    dv.style.color=(v<0)?"#7dd3fc":(v>7.5)?"#f87171":"#e2e8f0";
    var m2=v/10;
    sub.textContent=((m2>=0)?"+":"-")+Math.abs(m2).toFixed(2)+" "+unit2;
  }
  return{el:wrap,set:set};
}
(function(){
  var m=makeVac({title:"ВАКУУМ / ДАВЛЕНИЕ",model:"VG-250",min:-1,max:9,unit:"бар",unit2:"МПа",label:"−1 … 9 бар · внутренняя шкала МПа"});
  document.getElementById("wb").appendChild(m.el);
  (function loop(){
    var t=Date.now()/1000;
    var v=3.9+4.8*Math.sin(t*0.5);
    v=Math.max(-0.9,Math.min(8.7,v));
    m.set(v);
    requestAnimationFrame(loop);
  })();
})();
