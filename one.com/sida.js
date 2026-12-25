/* Rörelse på startsidan: kylskåpet, 3D-modellen, springorna och dörren som stängs. */
(function(){
var d=document,h=d.documentElement,b=d.body,C=window.CONFIG||{};
var still=matchMedia("(prefers-reduced-motion: reduce)").matches;
function q(s){return d.querySelector(s)}function qa(s){return [].slice.call(d.querySelectorAll(s))}
function kl(v){return v<0?0:v>1?1:v}function del(p,a,z){return kl((p-a)/(z-a))}
h.classList.add("js");if(still)h.classList.add("still");

/* bilder öppnas genom springor */
var sp=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;sp.unobserve(e.target);e.target.classList.add("oppen");setTimeout(function(){e.target.classList.add("klar")},1500)})},{threshold:.2});
qa(".spalt").forEach(function(e){sp.observe(e)});

/* handla-knappen göms när en annan köpknapp syns */
var synliga=new Set(),ko=new IntersectionObserver(function(es){es.forEach(function(e){synliga[e.isIntersecting?"add":"delete"](e.target)});kolla()});
qa(".val,.slut .kop").forEach(function(e){ko.observe(e)});
var iToppen=true;function kolla(){b.classList.toggle("kop-syns",iToppen||synliga.size>0||iSlut)}

var scen=q("#scen"),slut=q("#slut"),kyl=q(".scen .kyl"),intro=q(".intro"),jatte=q(".jatte"),j1=q(".j1"),j2=q(".j2"),kap=[q(".k1"),q(".k2"),q(".k3")],et=[q(".e1"),q(".e2")],stang=q(".stang"),morka=qa("[data-mork]"),iSlut=false,m3=null,vantar=false;
var BIT=[[.17,.4],[.45,.73],[.79,1.1]];

function rita(){vantar=false;var H=innerHeight,W=innerWidth,r=scen.getBoundingClientRect(),p=still?0:kl(-r.top/(r.height-H)),mob=W<821;
 iToppen=still?r.top>-H*.6:r.bottom>H*.9;
 if(!still&&r.bottom>-H){
  var u=del(p,.045,.12);intro.style.opacity=1-u;intro.style.transform="translateY("+(-u*70)+"px)";intro.style.visibility=u>=1?"hidden":"";
  kyl.style.opacity=1-del(p,.08,.19);kyl.style.visibility=p>.19?"hidden":"";
  kap.forEach(function(k,i){k.classList.toggle("pa",p>=BIT[i][0]&&p<BIT[i][1])});jatte.classList.toggle("pa",p>=.15&&p<.4);
  et.forEach(function(e){e.classList.toggle("pa",p>=.56&&p<.71)});
  if(!mob){var t=del(p,.12,.42);j1.style.transform="translateX("+(W*.03+(W*.94-j1.offsetWidth)*t)+"px)";j2.style.transform="translateX("+(-W*.03-(W*.94-j2.offsetWidth)*t)+"px)"}else{j1.style.transform=j2.style.transform="translateX("+W*.05+"px)"}
  if(m3)m3.satt(p)}
 var s=slut.getBoundingClientRect();iSlut=s.top<H*.5;
 if(!still&&s.top<H){var z=kl(-s.top/(s.height-H)),v=del(z,.3,.92);v=v*v*(3-2*v);stang.style.transform="rotateY("+(-105*(1-v))+"deg)"}
 /* sidhuvudets färg följer det som ligger under */
 var mork=false;morka.forEach(function(e){var x=e.getBoundingClientRect();if(e.id==="film")x={top:x.top,bottom:q(".spelare").getBoundingClientRect().top};if(x.top<=36&&x.bottom>36){var c=e.dataset.mork;mork=c!=="scen"||p>.13;h.style.setProperty("--hb",c==="scen"?"transparent":c)}});
 b.classList.toggle("mork",mork);b.classList.toggle("i-kyl",!mork&&(r.bottom>36||(s.top<36&&s.bottom>72)));kolla()}
function be(){if(!vantar){vantar=true;requestAnimationFrame(rita)}}
addEventListener("scroll",be,{passive:true});addEventListener("resize",be);rita();if(d.fonts)d.fonts.ready.then(be);

/* 3D-modellen, med foto som reserv */
function utan(){b.classList.add("ingen3d")}
if(still||C.modell3d===false||!window.FreshFixer3D)return utan();
try{m3=FreshFixer3D.starta(q("#modell"),{klar:function(){b.classList.add("modell-pa")},punkter:function(u){et[0].style.transform="translate("+u.zeolit[0]+"px,"+u.zeolit[1]+"px)";et[1].style.transform="translate("+u.kol[0]+"px,"+u.kol[1]+"px)"}});window.ff3d=m3;
 q("#modell").addEventListener("webglcontextlost",function(){b.classList.remove("modell-pa");utan()});be()}
catch(e){m3=null;utan()}
})();
