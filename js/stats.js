// Auswertung über alle gespeicherten Runs.
import {GAME,gameId,GAMES,IDX,P,S} from "./state.js?v=202612052038";
import {$,el} from "./util.js?v=202612052038";
import {live,missLive,pname,TK,totalOf,ui} from "./app.js?v=202612052038";
/* ---------- Auswertung ---------- */
export function barRow(label,p,val,max,extra){var w=max>0?Math.round(val/max*100):0;
  return el("div",{class:"bar","data-p":p},[el("span",{class:"nmb",text:label}),el("div",{class:"tr"},[el("div",{class:"fl",style:"width:"+w+"%"})]),el("span",{class:"vl"},[document.createTextNode(String(val))].concat(extra?[el("small",{text:extra})]:[]))])}
export function topList(map,n){return Object.keys(map).map(function(k){return [k,map[k]]}).sort(function(a,b){return b[1].n-a[1].n}).slice(0,n)}
export function hGame(h){return h.game||GAMES.def}
/* Verpasst pro Spieler in einem gespeicherten Run. Ältere Runs ohne perPlayer.miss: nur der erste, der nicht gefangen hat (killer). */
export function missOfHist(h,i){var p=(h.perPlayer||{})[P[i]]||{};if(typeof p.miss==="number")return p.miss;
  return (h.deadLinks||[]).filter(function(d){return d.cause==="nicht gefangen"&&d.killer===i}).length}
export function anaGames(){var s={};S.history.forEach(function(h){s[hGame(h.data)]=1});s[gameId()]=1;
  return GAMES.list.filter(function(g){return s[g.id]}).map(function(g){return g.id})}
export function bars(box,vals){var sum=vals.reduce(function(a,b){return a+b},0),max=Math.max.apply(null,vals);
  vals.forEach(function(v,i){box.appendChild(barRow(pname(i),i,v,max,sum?Math.round(v/sum*100)+" %":""))});return sum}
/* Diagramme (nur HTML und CSS, Farben aus dem Theme): Werte gehen als CSS-Variablen über style.setProperty an die Bausteine. */
var RES={won:["Gewonnen","won"],lost:["Verloren","lost"],run:["Abgebrochen","run"]};
function resOf(h){return RES[h.status]?h.status:"run"}
/* Verlauf: je Run eine Säule (Höhe = Orden, Farbe = Ergebnis) und ein Punkt für die toten Links. */
export function renderTrend(H){
  var box=$("anaTrend");box.textContent="";$("anaTrendL").hidden=!H.length;
  if(!H.length){box.appendChild(el("p",{class:"empty2",text:"Noch kein Run gespeichert."}));return}
  var maxB=Math.max(8,Math.max.apply(null,H.map(function(h){return h.badges||0}))),dl=function(h){return (h.deadLinks||[]).length};
  var maxD=Math.max(1,Math.max.apply(null,H.map(dl))),step=Math.ceil(H.length/24);
  H.forEach(function(h,k){var d=dl(h),c=el("div",{class:"tc","data-r":resOf(h),title:"Run "+h.no+": "+RES[resOf(h)][0]+", "+(h.badges||0)+" Orden, "+d+" tote Links"+(h.where?" · "+h.where:"")},
      [el("div",{class:"tb"}),el("i",{class:"td"}),el("small",{class:"tl",text:k%step===0||k===H.length-1?String(h.no):""})]);
    c.style.setProperty("--h",((h.badges||0)/maxB*100).toFixed(1)+"%");c.style.setProperty("--d",(d/maxD*100).toFixed(1)+"%");box.appendChild(c)});
}
/* Wer hat den Run gegen die Wand gefahren: Zahl der Runs je Spieler (mehrere pro Run möglich). */
export function renderEnders(H){
  var box=$("anaEnders");box.textContent="";
  var v=IDX.map(function(i){return H.filter(function(h){return (h.enders||{})[P[i]]}).length});
  if(!v.some(Boolean)){box.appendChild(el("p",{class:"empty2",text:"Noch niemand eingetragen."}));return}
  bars(box,v);
}
/* Todesursachen der toten Links (Feld „Ursache“), gleiche Schreibweisen zusammengefasst; „nicht gefangen“ steht unter Verpasst. */
export function renderCauses(H){
  var box=$("anaCause");box.textContent="";var m={};
  H.forEach(function(h){(h.deadLinks||[]).forEach(function(d){var c=(d.cause||"").trim();if(!c||c==="nicht gefangen")return;
    var key=c.toLowerCase();m[key]=m[key]||{n:0,label:c};m[key].n++})});
  var top=topList(m,6);if(!top.length){box.appendChild(el("p",{class:"empty2",text:"Noch keine Ursachen eingetragen."}));return}
  var max=top[0][1].n;top.forEach(function(t){box.appendChild(barRow(t[1].label,"x",t[1].n,max))});
}
/* Ergebnisse als Ring (conic-gradient): Anteil gewonnen, verloren, abgebrochen. */
export function renderResults(H){
  var box=$("anaRes");box.textContent="";
  if(!H.length){box.appendChild(el("p",{class:"empty2",text:"Noch kein Run gespeichert."}));return}
  var n={won:0,lost:0,run:0};H.forEach(function(h){n[resOf(h)]++});
  var a=n.won/H.length*100,b=a+n.lost/H.length*100;
  var ring=el("div",{class:"ring",role:"img","aria-label":n.won+" gewonnen, "+n.lost+" verloren, "+n.run+" abgebrochen"},[el("b",{text:Math.round(a)+" %"}),el("small",{text:"gewonnen"})]);
  ring.style.setProperty("--a",a.toFixed(1)+"%");ring.style.setProperty("--b",b.toFixed(1)+"%");
  var leg=el("ul",{class:"rleg"});["won","lost","run"].forEach(function(k){leg.appendChild(el("li",{"data-r":k},[el("i"),document.createTextNode(RES[k][0]+": "+n[k])]))});
  box.appendChild(el("div",{class:"rbox"},[ring,leg]));
}
export function renderAna(){
  var gs=anaGames(),gsel=$("anaGame");
  if(ui.anaGame!=="all"&&gs.indexOf(ui.anaGame)<0)ui.anaGame="all";
  gsel.textContent="";gsel.appendChild(el("option",{value:"all",text:"Alle Spiele"}));
  gs.forEach(function(id){gsel.appendChild(el("option",{value:id,text:GAME(id).name}))});
  gsel.value=ui.anaGame;gsel.hidden=gs.length<2;
  var fg=ui.anaGame,curIn=fg==="all"||gameId()===fg;
  var H=S.history.map(function(h){return h.data}).filter(function(h){return fg==="all"||hGame(h)===fg}).sort(function(a,b){return (a.no||0)-(b.no||0)});
  /* Alle Spiele: Zähler aus dem Run-Kasten (inkl. Startwerten). Ein Spiel: Summe der gespeicherten Runs plus laufender Run, falls er dieses Spiel ist. */
  var tv=function(i,k){if(fg==="all")return totalOf(i,k);
    return H.reduce(function(a,h){return a+(+(((h.perPlayer||{})[P[i]]||{})[k])||0)},0)+(curIn?live(i)[k]:0)};
  var tot=$("anaTotals");tot.textContent="";
  TK.forEach(function(k){var box=el("div",{class:"card box"},[el("h3")]),sum=bars(box,IDX.map(function(i){return tv(i,k[0])}));
    box.firstChild.textContent=k[1]+" gesamt: "+sum;tot.appendChild(box)});
  var mb=el("div",{class:"card box"},[el("h3")]),ms=bars(mb,IDX.map(function(i){return H.reduce(function(a,h){return a+missOfHist(h,i)},0)+(curIn?missLive(i):0)}));
  mb.firstChild.textContent="Verpasst gesamt: "+ms;
  mb.appendChild(el("p",{class:"note",text:"Wie oft jemand auf einer Route nicht gefangen hat (gespeicherte Runs und laufender Run). Steckt auch in den Encountern."}));
  tot.appendChild(mb);
  $("anaNote").textContent=(H.length?H.length+(H.length===1?" Run gespeichert":" Runs gespeichert"):(fg==="all"?"Runs werden gespeichert, sobald ihr den nächsten Run startet":"Noch kein Run gespeichert"))+(fg!=="all"?" · "+GAME(fg).name:"");
  var k=$("anaKpis");k.textContent="";
  var avg=function(f){return H.length?(H.reduce(function(a,h){return a+f(h)},0)/H.length):0};
  var best=H.slice().sort(function(a,b){return (b.badges||0)-(a.badges||0)||(b.links||0)-(a.links||0)})[0];
  [["Gespeicherte Runs",String(H.length)],["Ø Links pro Run",H.length?avg(function(h){return h.links||0}).toFixed(1).replace(".",","):"–"],["Ø Orden pro Run",H.length?avg(function(h){return h.badges||0}).toFixed(1).replace(".",","):"–"],["Bester Run",best?"Run "+best.no+" · "+(best.badges||0)+" Orden":"–"]]
    .forEach(function(it){k.appendChild(el("div",{class:"card kpi"},[el("b",{text:it[1],style:"font-size:28px"}),el("span",{text:it[0]})]))});
  var where={},routes={},stop={};
  H.forEach(function(h){var c=h.lastCap;if(h.status==="lost"&&c&&c!=="alle"){stop[c]=stop[c]||{n:0,label:c};stop[c].n++}});
  H.forEach(function(h){var w=(h.where||"").trim();if(h.status==="lost"&&w){var key=w.toLowerCase();where[key]=where[key]||{n:0,label:w};where[key].n++}
    (h.deadLinks||[]).forEach(function(d){var key=(d.route||"?");routes[key]=routes[key]||{n:0,label:key};routes[key].n++})});
  [["anaWhere",where,"Noch keine verlorenen Runs mit „Wo / gegen wen“ gespeichert."],["anaStop",stop,"Noch keine verlorenen Runs gespeichert."],["anaRoutes",routes,"Noch keine toten Links in gespeicherten Runs."]].forEach(function(x){
    var box=$(x[0]);box.textContent="";var top=topList(x[1],6);
    if(!top.length){box.appendChild(el("p",{class:"empty2",text:x[2]}));return}
    var max=top[0][1].n;top.forEach(function(t){box.appendChild(barRow(t[1].label,"x",t[1].n,max))})});
  renderTrend(H);renderEnders(H);renderCauses(H);renderResults(H);
  var hb=$("histBody");hb.textContent="";
  if(!H.length)hb.appendChild(el("tr",null,[el("td",{colspan:"8",class:"sm2",text:"Noch kein Run gespeichert. Ältere Runs stecken nur in den Gesamtzahlen oben."})]));
  H.slice().reverse().forEach(function(h){var res={lost:"Verloren",won:"Gewonnen",run:"Abgebrochen"}[h.status]||"–";
    var en=IDX.filter(function(i){return (h.enders||{})[P[i]]}).map(pname).join(", ");
    var dt=h.endedAt?new Date(h.endedAt).toLocaleDateString("de-DE"):"";
    hb.appendChild(el("tr",null,[el("td",{class:"k"},[document.createTextNode("Run "+h.no),el("small",{class:"hg",text:GAME(h.game||GAMES.def).title})]),el("td",null,[el("span",{class:"chip "+(h.status||"run"),text:res})]),el("td",{text:en}),el("td",{text:h.where||""}),el("td",{text:String(h.badges||0)}),el("td",{text:String(h.links||0)}),el("td",{text:String((h.deadLinks||[]).length)}),el("td",{text:dt})]))});
}
