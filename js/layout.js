// Bereiche ein- und ausklappen, verschieben, breites Layout mit Seitenleiste.
import {TEST} from "./state.js?v=202612052033";
import {$,el,vt} from "./util.js?v=202612052033";
import {closePk} from "./search.js?v=202612052033";
/* ---------- Bereiche ein- und ausklappen ----------
   Klick auf eine Überschrift (Run, Level-Caps, …) klappt den Bereich zu. Die Wahl liegt pro Gerät in localStorage,
   nicht in der Datenbank, jeder klappt also für sich. Zugeklappt bleibt nur die Kopfzeile mit ihrem Hinweis sichtbar. */
export var FOLD_KEY=TEST?"soullink-test-folded":"soullink-folded";
export function foldedIds(){try{var a=JSON.parse(localStorage.getItem(FOLD_KEY)||"[]");return Array.isArray(a)?a:[]}catch(e){return []}}
/* Bereiche, die beim Verschieben und Klappen sichtbar gleiten (weiche Übergänge). Sehr hohe Bereiche wie die Routenliste
   blenden nur über: ein Schnappschuss über mehrere Bildschirmhöhen wäre teuer. */
export function movable(first){var all=Array.prototype.slice.call(document.querySelectorAll("main > section"));
  return all.filter(function(s){return !s.hidden&&(s===first||s.offsetHeight<innerHeight*2.5)})}
export function setFolded(sec,h,on,save){
  sec.classList.toggle("folded",on);h.querySelector(".fold").setAttribute("aria-expanded",String(!on));
  if(!save)return;
  var a=foldedIds().filter(function(x){return x!==h.id});if(on)a.push(h.id);
  try{localStorage.setItem(FOLD_KEY,JSON.stringify(a))}catch(e){}
}
(function(){
  var folded=foldedIds();
  document.querySelectorAll("main > section > .sec-h > h2[id]").forEach(function(h){
    var sec=h.parentNode.parentNode,b=document.createElement("button");
    b.type="button";b.className="fold";b.title="Ein- oder ausklappen";
    while(h.firstChild)b.appendChild(h.firstChild);
    h.appendChild(b);
    /* Klick auf die ganze Überschrift, also auch auf das Zeichen davor; der Knopf darin ist für die Tastatur. */
    h.addEventListener("click",function(){vt(function(){setFolded(sec,h,!sec.classList.contains("folded"),true)},movable(sec))});
    setFolded(sec,h,folded.indexOf(h.id)>=0,false);
  });
})();

/* ---------- Bereiche verschieben ----------
   Griff ⠿ rechts in der Kopfzeile ziehen (Maus oder Finger) oder anklicken und Pfeil hoch/runter drücken.
   Reihenfolge pro Gerät in localStorage (Liste der Überschrift-IDs), wie das Einklappen. */
export var ORDER_KEY=TEST?"soullink-test-order":"soullink-order";
export var SORT=Array.prototype.slice.call(document.querySelectorAll("main > section > .sec-h > h2[id]")).map(function(h){return h.parentNode.parentNode});
export var SORT_DEF=SORT.map(function(s){return s.querySelector(".sec-h > h2").id});
export var sortAnchor=SORT[SORT.length-1].nextElementSibling;   // alles bleibt als Block vor „Schreibrechte“
export function secId(s){return s.querySelector(".sec-h > h2").id}
/* Breiter Bildschirm (ab 1500 px): zweispaltig. Bereiche aus SIDE (Standard: Level-Caps, Überblick, Spieler, Team) stehen in
   einer mitlaufenden Seitenleiste rechts, der Rest links. Wer einen Bereich in die andere Spalte zieht, ändert das pro Gerät.
   Die Reihenfolge (ordNow) gilt für beide Spalten gemeinsam; schmal stehen wieder alle untereinander. */
export var SIDE_KEY=TEST?"soullink-test-side":"soullink-side", SIDE_DEF=["h-cap","h-kpi","h-pl","h-team"], WIDE=matchMedia("(min-width:1500px)");
export var sideEl=el("aside",{class:"side","aria-label":"Seitenleiste",hidden:""});sortAnchor.parentNode.insertBefore(sideEl,SORT[0]);
export var ordNow=SORT_DEF.slice(), sideNow=SIDE_DEF.slice();
try{var sv=JSON.parse(localStorage.getItem(SIDE_KEY)||"null");if(Array.isArray(sv))sideNow=sv.filter(function(id){return SORT_DEF.indexOf(id)>=0})}catch(e){}
export function curOrder(){return ordNow.slice()}
export function onSide(id){return WIDE.matches&&sideNow.indexOf(id)>=0}
export function placeSecs(){var w=WIDE.matches;document.querySelector("main").classList.toggle("cols",w);sideEl.hidden=!w;
  ordNow.forEach(function(id){var sec=$(id).parentNode.parentNode;if(onSide(id))sideEl.appendChild(sec);else sortAnchor.parentNode.insertBefore(sec,sortAnchor)})}
export function layoutDefault(){return ordNow.join()===SORT_DEF.join()&&sideNow.slice().sort().join()===SIDE_DEF.slice().sort().join()}
export function applyOrder(ids){
  var list=ids.filter(function(id){return SORT_DEF.indexOf(id)>=0});
  SORT_DEF.forEach(function(id,i){if(list.indexOf(id)<0)list.splice(Math.min(i,list.length),0,id)});   // neue Bereiche an ihren Standardplatz
  ordNow=list;placeSecs();
  $("orderReset").hidden=layoutDefault();
}
export function saveOrder(){
  $("orderReset").hidden=layoutDefault();
  try{if(ordNow.join()===SORT_DEF.join())localStorage.removeItem(ORDER_KEY);else localStorage.setItem(ORDER_KEY,JSON.stringify(ordNow));
    if(sideNow.slice().sort().join()===SIDE_DEF.slice().sort().join())localStorage.removeItem(SIDE_KEY);else localStorage.setItem(SIDE_KEY,JSON.stringify(sideNow))}catch(e){}
}
WIDE.addEventListener("change",function(){placeSecs();closePk()});
(function(){
  /* Beim Ziehen bleibt alles stehen, eine Linie zeigt nur, wo der Bereich landet. Verschoben wird erst beim Loslassen,
     sonst springt die Seite unter der Maus (vor allem beim Ziehen nach oben). */
  var drag=null;   // {sec, x, y, before, side}
  var line=document.createElement("div");line.className="dropline";line.hidden=true;document.body.appendChild(line);
  /* Spalte unter dem Zeiger (nur zweispaltig): rechts von der Kante der Seitenleiste = Seitenleiste */
  function colRect(sd){var m=document.querySelector("main").getBoundingClientRect();if(!WIDE.matches)return {left:m.left+16,width:m.width-32,top:m.top};
    var a=sideEl.getBoundingClientRect();return sd?{left:a.left,width:a.width,top:a.top}:{left:m.left+16,width:a.left-m.left-40,top:m.top}}
  function target(y){   // erster andere Bereich der Spalte, dessen Mitte unter dem Zeiger liegt (null = ans Ende der Spalte)
    var others=curOrder().filter(function(id){return onSide(id)===drag.side}).map(function(id){return $(id).parentNode.parentNode}).filter(function(s){return s!==drag.sec});   // aktuelle, nicht die Standard-Reihenfolge
    for(var i=0;i<others.length;i++){var r=others[i].getBoundingClientRect();if(y<r.top+r.height/2)return {before:others[i],top:r.top}}
    return {before:null,top:others.length?others[others.length-1].getBoundingClientRect().bottom+26:colRect(drag.side).top+14};
  }
  function show(){
    drag.side=WIDE.matches&&drag.x>=sideEl.getBoundingClientRect().left-12;
    var t=target(drag.y),c=colRect(drag.side);
    drag.before=t.before;
    line.style.top=Math.round(t.top-14)+"px";line.style.left=Math.round(c.left)+"px";line.style.width=Math.round(c.width)+"px";
    line.hidden=false;
  }
  function tick(){   // am Rand mitscrollen, solange gezogen wird
    if(!drag)return;
    var e=60,v=drag.y<e?-12:drag.y>innerHeight-e?12:0;
    if(v){scrollBy(0,v);show()}
    requestAnimationFrame(tick);
  }
  function onMove(e){if(drag){drag.x=e.clientX;drag.y=e.clientY;show()}}
  function end(e){
    if(!drag)return;
    if(e.type==="pointerup"){drag.x=e.clientX;drag.y=e.clientY;show()}   // Stelle beim Loslassen zählt, auch wenn die letzte Bewegung fehlt
    var d=drag;drag=null;line.hidden=true;
    d.sec.classList.remove("dragging");document.body.classList.remove("sorting");
    removeEventListener("pointermove",onMove);removeEventListener("pointerup",end);removeEventListener("pointercancel",end);
    if(e.type!=="pointerup")return;
    /* neue Reihenfolge: vor dem Ziel, sonst hinter den letzten Bereich der Zielspalte; Spalte merken (nur zweispaltig) */
    var id=secId(d.sec),ord=curOrder().filter(function(x){return x!==id}),col=ord.filter(function(x){return onSide(x)===d.side});
    var at=d.before?ord.indexOf(secId(d.before)):col.length?ord.indexOf(col[col.length-1])+1:ord.length;
    ord.splice(at,0,id);
    if(WIDE.matches){sideNow=sideNow.filter(function(x){return x!==id});if(d.side)sideNow.push(id)}
    if(ord.join()!==curOrder().join()||onSide(id)!==d.wasSide){var sc=d.sec;vt(function(){applyOrder(ord);saveOrder();sc.scrollIntoView({block:"nearest"})},movable(sc))}
  }
  SORT.forEach(function(sec){
    var g=document.createElement("button");
    g.type="button";g.className="grip";g.textContent="⠿";
    g.title="Ziehen zum Verschieben (oder anklicken und Pfeil hoch/runter)";
    g.setAttribute("aria-label",sec.querySelector(".sec-h > h2").textContent+" verschieben");
    sec.querySelector(".sec-h").appendChild(g);
    g.addEventListener("pointerdown",function(e){
      if(e.button||drag)return;e.preventDefault();
      drag={sec:sec,x:e.clientX,y:e.clientY,before:null,side:false,wasSide:onSide(secId(sec))};sec.classList.add("dragging");document.body.classList.add("sorting");
      try{g.setPointerCapture(e.pointerId)}catch(x){}   // Bereich bleibt beim Ziehen im DOM, Capture hält also
      addEventListener("pointermove",onMove);addEventListener("pointerup",end);addEventListener("pointercancel",end);
      show();requestAnimationFrame(tick);
    });
    g.addEventListener("keydown",function(e){
      var ord=curOrder(),k=ord.indexOf(secId(sec));
      if(e.key==="ArrowUp"&&k>0){ord.splice(k,1);ord.splice(k-1,0,secId(sec))}
      else if(e.key==="ArrowDown"&&k<ord.length-1){ord.splice(k,1);ord.splice(k+1,0,secId(sec))}
      else return;
      e.preventDefault();vt(function(){applyOrder(ord);saveOrder();g.focus();g.scrollIntoView({block:"nearest"})},movable(sec));
    });
  });
  $("orderReset").addEventListener("click",function(){vt(function(){sideNow=SIDE_DEF.slice();applyOrder(SORT_DEF);saveOrder()},movable())});
  var saved=[];try{saved=JSON.parse(localStorage.getItem(ORDER_KEY)||"[]")}catch(e){}
  applyOrder(Array.isArray(saved)?saved:[]);
})();
