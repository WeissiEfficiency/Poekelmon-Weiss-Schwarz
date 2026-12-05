// Easter Eggs und Deko: Shinys, Wanderer, Töne, Meilensteine, Jahreszeiten, Geister, Kerzen, Konami-Code.
import {caps,IDX,NP,S,TEST} from "./state.js?v=202612052033";
import {$,el,reducedMotion,toast} from "./util.js?v=202612052033";
import {badgeCount,bioName,candles,cellOf,loaded,nickOf,pname,renderAll,renderStats,routesLoaded,runState,setBiome,sorted,status,teamIds,totalOf,tt} from "./app.js?v=202612052033";
import {dexOf,isShiny,shinyKey,setAllShiny,spriteUrl,walkUrl} from "./search.js?v=202612052033";
/* ---------- Easter Eggs: Hinweis, Shiny, Wanderer, Konami-Code ----------
   Alles nur Anzeige auf diesem Gerät: nichts davon wird in die Datenbank geschrieben, läuft also im Firebase-,
   Artifact- und Lokal-Modus gleich. Zähler und Schalter liegen in localStorage. */
export var SHINY_KEY=TEST?"soullink-test-shinies":"soullink-shinies", WALK_KEY=TEST?"soullink-test-walk":"soullink-walk";
export function shinyLabel(key){var k=key.split("|"),r=S.routes.get(k[0])||{},i=+k[1],sp=cellOf(r,i).sp||POKE[+k[2]-1]||"Pokémon";
  return sp+" von "+pname(i)+(r.name?" ("+r.name+")":"")}
export function shinySeen(key){
  var n=0;try{n=(parseInt(localStorage.getItem(SHINY_KEY),10)||0)+1;localStorage.setItem(SHINY_KEY,String(n))}catch(e){}
  toast("✦ Shiny gesichtet! "+shinyLabel(key)+(n>1?" · Shiny Nr. "+n+" auf diesem Gerät":""));beep(SND.shiny)}

/* Wanderer: Pokémon aus dem Team (ohne Team: aus komplett lebenden Links) laufen ab und zu am unteren Rand durchs
   Bild, höchstens zwei gleichzeitig. Klick hält eines kurz an und zeigt Spitzname, Pokémon, Spieler und Route.
   Aus bei „Bewegung reduzieren“, in einem Tab im Hintergrund, beim Verschieben von Bereichen und per Knopf #walkBtn. */
export var walkBox=el("div",{id:"walkers","aria-hidden":"true"}), walkTimer=null;
document.body.appendChild(walkBox);
export function walkOn(){try{return localStorage.getItem(WALK_KEY)!=="off"}catch(e){return true}}
export function walkPool(){
  var ids=teamIds();
  if(!ids.length)ids=sorted().filter(function(e){return status(e[1])==="alive"}).map(function(e){return e[0]});
  var out=[];
  ids.forEach(function(id){var r=S.routes.get(id);IDX.forEach(function(i){var dx=dexOf(cellOf(r,i).sp);if(dx)out.push({id:id,i:i,dx:dx})})});
  return out}
export function walkSchedule(ms){clearTimeout(walkTimer);walkTimer=setTimeout(function(){walkSpawn(false)},ms)}
export function walkSpawn(now){
  if(!now)walkSchedule(TEST?1500:18000+Math.random()*27000);
  if(!walkOn()||reducedMotion()||document.hidden||document.body.classList.contains("sorting")||walkBox.children.length>=(now?3:2))return;
  var pool=walkPool();if(!pool.length)return;
  var p=pool[Math.floor(Math.random()*pool.length)],r=S.routes.get(p.id),sh=isShiny(shinyKey(p.id,p.i,p.dx));
  var other=walkBox.querySelector(".walker");   // zweiter läuft dem ersten entgegen, sonst kleben sie aneinander
  var right=other?!other.classList.contains("r"):Math.random()<0.5,W0=innerWidth,img=el("img",{crossorigin:"anonymous",alt:"",class:sh?"shiny":"",src:walkUrl(p.dx,sh)});
  img.onerror=function(){img.onerror=null;img.src=spriteUrl(p.dx,sh)};   // kein animiertes Sprite: Standbild
  var nick=nickOf(r),bub=el("span",{class:"wb",hidden:""});
  bub.textContent=(nick?nick+" – ":"")+(cellOf(r,p.i).sp||"Pokémon")+" von "+pname(p.i)+(r.name?", "+r.name:"");
  var w=el("div",{class:"walker"+(right?" r":"")+(SEASON==="halloween"?" ghostly":""),"data-p":String(p.i)},[bub,el("span",{class:"bod"},[img])]);
  walkBox.appendChild(w);
  if(SEASON==="dec")addHat(img,w,right);
  var x0=right?-120:W0+20,x1=right?W0+20:-120;
  var anim=w.animate([{transform:"translateX("+x0+"px)"},{transform:"translateX("+x1+"px)"}],{duration:Math.max(8000,(W0+140)/80*1000),easing:"linear"});
  anim.onfinish=function(){w.remove()};
  var t=null;
  w.addEventListener("click",function(){bub.hidden=false;w.classList.add("stop");anim.pause();clearTimeout(t);
    t=setTimeout(function(){bub.hidden=true;w.classList.remove("stop");if(w.isConnected)anim.play()},3000)});
}
export function walkBtn(){var on=walkOn(),b=$("walkBtn");b.textContent=on?"Deko aus":"Deko an";b.setAttribute("aria-pressed",String(!on));b.hidden=reducedMotion()}
$("walkBtn").addEventListener("click",function(){
  var on=!walkOn();try{if(on)localStorage.removeItem(WALK_KEY);else localStorage.setItem(WALK_KEY,"off")}catch(e){}
  if(!on){walkBox.textContent="";ghostBox.textContent=""}else walkSpawn(true);
  seasonDeco();walkBtn();setBiome(bioName)});
walkBtn();
walkSchedule(TEST?800:6000);

/* Töne: eigene, im Browser erzeugte Klänge (keine Originalsounds) für Fang, Entwicklung, Orden, Tod, Shiny und
   Meilensteine. Standardmäßig aus, Knopf #soundBtn, gilt pro Gerät. Ein Ton = [Frequenz, Start s, Dauer s, Wellenform]. */
export var SOUND_KEY=TEST?"soullink-test-sound":"soullink-sound", actx=null;
export var SND={
  catchSeq:[[220,.36,.05],[220,.87,.05],[220,1.37,.05],[1200,1.7,.05],[1600,1.76,.08],[523,1.9,.1],[659,2,.1],[784,2.1,.22]],
  evolve:[[392,0,.08],[523,.09,.08],[659,.18,.08],[784,.27,.08],[1047,.36,.25]],
  badge:[[659,0,.1],[784,.1,.1],[988,.2,.1],[1319,.3,.3]],
  death:[[392,0,.2,"triangle"],[330,.2,.2,"triangle"],[262,.4,.45,"triangle"]],
  shiny:[[1568,0,.06],[2093,.07,.14]],
  candle:[[880,0,.05,"sine"],[1320,.06,.2,"sine"]],
  milestone:[[523,0,.1],[659,.1,.1],[784,.2,.1],[1047,.3,.4]]};
export function soundOn(){try{return localStorage.getItem(SOUND_KEY)==="on"}catch(e){return false}}
export function beep(notes){
  if(!soundOn()||!notes)return;
  try{
    actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")actx.resume();
    var t=actx.currentTime+0.02;
    notes.forEach(function(n){var o=actx.createOscillator(),g=actx.createGain(),a=t+n[1];
      o.type=n[3]||"square";o.frequency.value=n[0];
      g.gain.setValueAtTime(0.0001,a);g.gain.exponentialRampToValueAtTime(0.05,a+0.01);g.gain.exponentialRampToValueAtTime(0.0001,a+n[2]);
      o.connect(g);g.connect(actx.destination);o.start(a);o.stop(a+n[2]+0.03)});
  }catch(e){}
}
export function soundBtn(){var on=soundOn(),b=$("soundBtn");b.textContent=on?"Töne aus":"Töne an";b.setAttribute("aria-pressed",String(on))}
$("soundBtn").addEventListener("click",function(){var on=!soundOn();try{localStorage.setItem(SOUND_KEY,on?"on":"off")}catch(e){}soundBtn();if(on)beep(SND.badge)});
document.addEventListener("pointerdown",function(){if(actx&&actx.state==="suspended")actx.resume()},{passive:true});   // Browser erlauben Ton erst nach einer Geste
soundBtn();

/* Entwicklung: Bild blitzt kurz weiß, Hinweis und Ton. Kommt aus cellExtras(), auch wenn ein anderes Gerät entwickelt. */
export function evolveFx(c,from,to){
  toast("✦ "+from+" hat sich zu "+to+" entwickelt!");beep(SND.evolve);
  if(reducedMotion())return;var im=c.querySelector(".spi");im.classList.remove("evolving");void im.offsetWidth;im.classList.add("evolving");
  setTimeout(function(){im.classList.remove("evolving")},1300);
}
/* Tod: Bilder kippen um, ein Grabstein fällt auf die Route, im Friedhof leuchtet die neue Zeile (renderStats). */
export function deathFx(row){
  beep(SND.death);if(reducedMotion())return;
  row.querySelectorAll(".tomb").forEach(function(x){x.remove()});
  row.classList.remove("dying");void row.offsetWidth;row.classList.add("dying");
  var rr=row.getBoundingClientRect(),cr=row.querySelector(".cells").getBoundingClientRect();
  var t=el("div",{class:"tomb","aria-hidden":"true"},[el("span",{text:"R.I.P."})]);
  t.style.left=Math.round(cr.left-rr.left+cr.width/2)+"px";t.style.top=Math.round(cr.top-rr.top+cr.height/2)+"px";
  row.appendChild(t);
  setTimeout(function(){row.classList.remove("dying");t.remove()},2600);
}
/* Orden: beim Abhaken eines Level-Caps dreht sich ein Orden auf den Haken. */
export function badgeFx(card,c){
  var gyms=caps().filter(function(x){return x.gym}).length;
  toast(c.gym?"Orden erhalten: "+c.name+" ("+badgeCount()+"/"+gyms+")":c.name+" besiegt!");beep(SND.badge);
  if(reducedMotion())return;
  card.querySelectorAll(".bfx").forEach(function(x){x.remove()});
  var b=el("span",{class:"bfx","aria-hidden":"true",text:"★"});card.appendChild(b);
  setTimeout(function(){b.remove()},1900);
}
/* Meilensteine: jeder 100. Tod (Summe aller Spieler), Run 50, 100, …, erster gewonnener Run ganz ohne Tod.
   Nur beim Wechsel nach dem Laden, also für alle Geräte, die gerade offen sind. */
export var msSt=null;
export function checkMilestones(){
  if(!loaded||!routesLoaded)return;
  var sum=0;for(var i=0;i<NP;i++)sum+=totalOf(i,"death");
  var h=Math.floor(sum/100),no=+S.meta.run.no||0,st=runState();
  if(!msSt){msSt={h:h,no:no,st:st};return}
  if(h>msSt.h&&h>0)milestone(tt("msDeath").replace("{N}",String(h*100)));
  if(no>msSt.no&&no%50===0)milestone(tt("msRun").replace("{N}",String(no)));
  if(st==="won"&&msSt.st!=="won"&&cleanWin())milestone(tt("msClean"));
  msSt.h=Math.max(msSt.h,h);msSt.no=no;msSt.st=st;
}
export function cleanWin(){
  var dead=false;S.routes.forEach(function(r){if(status(r)==="dead")dead=true});
  return !dead&&!S.history.some(function(x){return x.data.status==="won"&&!(x.data.deadLinks||[]).length})}
export function milestone(text){
  toast("★ "+text);beep(SND.milestone);if(reducedMotion())return;
  var b=el("div",{class:"msb","aria-hidden":"true"},[el("b",{text:text})]);document.body.appendChild(b);
  setTimeout(function(){b.remove()},4200);
}

/* Jahreszeiten (Datum, zum Testen auch ?season=dec|halloween|pokeday): Dezember Schnee und Mützen auf den Wanderern,
   ab 24. Oktober Geister-Wanderer und mehr Geister im Friedhof, 27. Februar (Pokémon Day) Konfetti. Aus mit „Deko aus“. */
export var SEASON=(function(){var q=(location.search.match(/[?&]season=(\w+)/)||[])[1];if(q)return q;
  var d=new Date(),m=d.getMonth()+1,day=d.getDate();return m===12?"dec":m===10&&day>=24?"halloween":m===2&&day===27?"pokeday":""})();
export function seasonDeco(){
  var on=walkOn()&&!reducedMotion(),sn=$("snow");
  if(SEASON==="dec"&&on&&!sn){sn=el("div",{id:"snow","aria-hidden":"true"});
    for(var k=0;k<36;k++){var f=el("span",{class:"flake",text:k%3?"•":"❄"});
      f.style.left=(Math.random()*100).toFixed(1)+"%";f.style.fontSize=(8+Math.random()*10).toFixed(0)+"px";
      f.style.setProperty("--dur",(9+Math.random()*9).toFixed(1)+"s");f.style.setProperty("--delay",(-Math.random()*18).toFixed(1)+"s");
      f.style.setProperty("--drift",(Math.random()*80-40).toFixed(0)+"px");sn.appendChild(f)}
    document.body.appendChild(sn)}
  else if(sn&&!on)sn.remove();
}
seasonDeco();
if(SEASON==="pokeday"&&!reducedMotion()){
  setTimeout(function(){toast("Happy Pokémon Day! ✦");var cf=el("div",{id:"confetti","aria-hidden":"true"});
    for(var k=0;k<70;k++){var c=el("i");c.style.left=(Math.random()*100).toFixed(1)+"%";c.style.background="var(--p"+(k%6)+")";
      c.style.animationDelay=(Math.random()*1.2).toFixed(2)+"s";c.style.setProperty("--drift",(Math.random()*120-60).toFixed(0)+"px");cf.appendChild(c)}
    document.body.appendChild(cf);setTimeout(function(){cf.remove()},5200)},1200)}
/* Mütze: oberste Pixelreihe des Sprites suchen (Canvas, Sprites kommen mit CORS) und die Mütze dort aufsetzen. */
export function addHat(img,w,flip){
  var hat=el("span",{class:"hat","aria-hidden":"true"});hat.hidden=true;w.querySelector(".bod").appendChild(hat);
  img.addEventListener("load",function(){try{
    var nw=img.naturalWidth,nh=img.naturalHeight,cv=document.createElement("canvas");cv.width=nw;cv.height=nh;
    var x=cv.getContext("2d");x.drawImage(img,0,0);var d=x.getImageData(0,0,nw,nh).data,top=-1,sx=0,n=0;
    for(var y=0;y<nh&&top<0;y++)for(var xx=0;xx<nw;xx++)if(d[(y*nw+xx)*4+3]>127){top=y;break}
    if(top<0)return;
    for(y=top;y<Math.min(nh,top+4);y++)for(xx=0;xx<nw;xx++)if(d[(y*nw+xx)*4+3]>127){sx+=xx;n++}
    var sc=img.getBoundingClientRect().height/nh,cx=sx/n;if(flip)cx=nw-cx;
    hat.style.left=Math.round(cx*sc-9)+"px";hat.style.top=Math.round(top*sc-13)+"px";hat.hidden=false;
  }catch(e){}},{once:true});
}

/* Geister im Friedhof: tote Pokémon schweben ab und zu halb durchsichtig nach oben, nur wenn der Bereich zu sehen ist. */
export var ghostSec=$("grave").closest("section"), ghostBox=el("div",{class:"ghosts","aria-hidden":"true"});
ghostSec.appendChild(ghostBox);
(function ghostTick(){
  setTimeout(ghostTick,TEST?1500:SEASON==="halloween"?3500:8000);
  if(!walkOn()||reducedMotion()||document.hidden||ghostSec.classList.contains("folded")||ghostBox.children.length>=2)return;
  var rc=ghostSec.getBoundingClientRect();if(rc.bottom<0||rc.top>innerHeight)return;
  var pool=[];S.routes.forEach(function(r){if(status(r)!=="dead")return;IDX.forEach(function(i){var dx=dexOf(cellOf(r,i).sp);if(dx)pool.push(dx)})});
  if(!pool.length)return;
  var g=el("img",{class:"ghost",alt:"",src:spriteUrl(pool[Math.floor(Math.random()*pool.length)])});
  g.style.left=(8+Math.random()*80).toFixed(1)+"%";ghostBox.appendChild(g);
  g.animate([{transform:"translate(0,0)",opacity:0},{transform:"translate(-12px,-50px)",opacity:.45,offset:.3},{transform:"translate(12px,-110px)",opacity:.35,offset:.7},{transform:"translate(0,-160px)",opacity:0}],{duration:6500,easing:"ease-in-out"}).onfinish=function(){g.remove()};
})();

/* Kerzen: F (außerhalb von Eingabefeldern) zündet eine Kerze am letzten Grab an, Doppelklick an einem bestimmten. */
export function lightCandle(id){
  var r=id&&S.routes.get(id);if(!r){toast("Noch ist niemand gestorben. Zum Glück.");return}
  candles.set(id,(candles.get(id)||0)+1);renderStats();beep(SND.candle);
  toast("🕯 Kerze angezündet für "+(nickOf(r)||r.name||"den Link"));
}
document.addEventListener("keydown",function(e){
  var t=e.target;if(e.ctrlKey||e.metaKey||e.altKey||(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||""))))return;
  if((e.key||"").toLowerCase()!=="f")return;
  var rows=$("grave").querySelectorAll("tr[data-id]");lightCandle(rows.length?rows[rows.length-1].getAttribute("data-id"):null);
});
$("grave").addEventListener("dblclick",function(e){var tr=e.target.closest("tr[data-id]");if(tr)lightCandle(tr.getAttribute("data-id"))});

/* Pokéball im Kopf zehnmal schnell antippen: wie der Konami-Code (für Handys ohne Tastatur). */
(function(){var ball=document.querySelector(".brand .ball"),n=0,tt0=0;if(!ball)return;
  ball.addEventListener("click",function(){var now=Date.now();n=now-tt0<1500?n+1:1;tt0=now;
    ball.classList.remove("tap");void ball.offsetWidth;ball.classList.add("tap");
    if(n>=10){n=0;konami()}})})();

/* Konami-Code (↑↑↓↓←→←→BA): eine Minute lang ist jedes Pokémon shiny, dazu läuft sofort eines los. Nicht in Eingabefeldern. */
export var KONAMI=["arrowup","arrowup","arrowdown","arrowdown","arrowleft","arrowright","arrowleft","arrowright","b","a"], kPos=0, konamiT=null;
document.addEventListener("keydown",function(e){
  var t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||"")))return;
  var k=(e.key||"").toLowerCase();
  if(k===KONAMI[kPos])kPos++;else kPos=k==="arrowup"?(kPos===2?2:1):0;   // ↑↑↑ zählt wie ↑↑
  if(kPos===KONAMI.length){kPos=0;konami()}
});
export function konami(){
  setAllShiny(true);document.documentElement.classList.add("konami");renderAll();
  toast("↑↑↓↓←→←→BA ✦ Eine Minute lang schillert alles!");walkSpawn(true);
  clearTimeout(konamiT);konamiT=setTimeout(function(){setAllShiny(false);document.documentElement.classList.remove("konami");renderAll()},60000);
}
