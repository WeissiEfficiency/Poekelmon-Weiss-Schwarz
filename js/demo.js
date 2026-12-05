// Beispieldaten für den Testmodus (index.html?test=1&demo=1): ein laufender Run mitten im Spiel und drei frühere Runs,
// damit Team, Friedhof, Level-Caps und Auswertung etwas zeigen. Wird bei jedem Laden frisch angelegt, nie gespeichert
// außerhalb des Browsers. Erfundene Spielernamen; die Pokémon sind beliebig gemischt wie in einem Randomizer.
import {GAME,IDX,NO_DEATHS,P,defMeta,perPlayer} from "./state.js?v=202612051738";

var NAMES=["Alex","Bea","Chris","Dana","Eli","Fynn"];
/* je Route: Spitzname, Pokémon je Spieler (bis 6), Zustand, Level im Team; Tod: wer getötet hat, bei wem, Ursache */
var LINKS=[
  {nick:"Pocki",mons:["Serpifeu","Floink","Ottaro","Glumanda","Schiggy","Bisasam"],st:"alive",team:true,lv:[25,24,26,23,25,24]},
  {nick:"Yeet",mons:["Nagelotz","Yorkleff","Felilou","Rattfratz","Taubsi","Hornliu"],st:"alive",team:true,lv:[22,21,23,22,21,20]},
  {nick:"Bröckchen",mons:["Kiesling","Rotomurf","Praktibalk","Kleinstein","Onix","Larvitar"],st:"dead",killer:1,deaths:[1],cause:"Kritischer Treffer von Arenaleiter Turner"},
  {nick:"Flausch",mons:["Waumboll","Lilminip","Sesokitz","Evoli","Fiffyen","Wuffels"],st:"alive",team:true,lv:[24,25,23,24,22,23]},
  {nick:"Zappel",mons:["Emolga","Elezeba","Wattzapf","Pikachu","Voltilamm","Plinfa"],st:"miss",missBy:0},
  {nick:"Schlummi",mons:["Somniam","Flegmon","Relaxo","Traumato","Pummeluff","Mampfaxo"],st:"alive",team:true,lv:[23,24,25,22,24,21]},
  {nick:"Gift",mons:["Toxiped","Unratütox","Rettan","Zubat","Smogon","Venuflibis"],st:"dead",killer:2,deaths:[0,2],cause:"Selbstzerstörung"},
  {nick:"Brutzel",mons:["Grillmak","Vulpix","Fukano","Feurigel","Ponita","Magmar"],st:"alive",team:true,lv:[26,25,24,26,23,25]},
  {nick:"Blubb",mons:["Sodamak","Karpador","Krabby","Goldini","Quapsel","Seemops"],st:"alive",team:true,lv:[24,26,25,23,24,22]},
  {nick:"Kiesel",mons:["Lithomith","Kapuno","Zorua","Knogga","Sandan","Tragosso"],st:"alive"},
  {nick:"Schatten",mons:["Makabaja","Nebulak","Traunfugil","Zwirrlicht","Lichtel","Kramurx"],st:"dead",killer:0,deaths:[0],cause:"Überlevelt, Doppelkampf"},
  {nick:"Puschel",mons:["Picochilla","Mollimorba","Monozyto","Sniebel","Mauzi","Hoothoot"],st:"alive"},
  {nick:"",mons:["Navitaub","","","","",""],st:"part"}];
/* frühere Runs: Ergebnis, Orden, wer beendet hat, Ort, Ursache, tote Links (Spitzname, Ursache, Tod bei, getötet von) */
var PAST=[
  {status:"lost",badges:1,enders:[0],where:"Arena Septerna",cause:"Gegen Turner gewipet",days:41,
    dead:[["Wusel","Kritischer Treffer",[0],0],["Funke","nicht gefangen",[],1],["Kralle","Überlevelt",[0,2],2]]},
  {status:"lost",badges:4,enders:[1,2],where:"Route 6",cause:"Doppelkampf unterschätzt",days:23,
    dead:[["Mampf","Selbstzerstörung",[1],1],["Knirps","Kritischer Treffer",[2],2],["Zisch","Gift",[1],0],["Hops","nicht gefangen",[],2],["Wolke","Verwirrung",[1,2],1]]},
  {status:"won",badges:8,enders:[],where:"",cause:"",days:6,
    dead:[["Brumm","Kritischer Treffer",[0],0],["Stups","Überlevelt",[2],2]]}];

function cellsFor(L){
  return perPlayer(function(i){var sp=L.mons[i]||"",c={sp:sp,nick:"",st:""};
    if(L.st==="part"){if(sp)c.st="alive";return c}
    if(L.st==="miss"){if(i===L.missBy){c.sp="";c.st="miss"}else c.st="dead";return c}
    c.st=L.st;if(L.team&&L.lv)c.lv=L.lv[i]||0;return c})}
function flags(list){var o=NO_DEATHS();(list||[]).forEach(function(i){if(P[i])o[P[i]]=true});return o}

export function demoData(){
  var G=GAME("bw"),data={},meta=defMeta();
  meta.game="bw";
  meta.players=perPlayer(function(i){return {name:NAMES[i]}});
  meta.run={no:PAST.length+1,status:"run",enders:NO_DEATHS(),where:"",cause:""};
  G.caps.slice(0,3).forEach(function(c){meta.caps.beaten[c.id]=true});
  /* Basiszähler der abgeschlossenen Runs = Summe der perPlayer-Werte aus dem Verlauf */
  var tally=perPlayer(function(){return {run:0,death:0,enc:0}});
  PAST.forEach(function(h,k){
    var per=perPlayer(function(i){return {run:h.enders.indexOf(i)>-1?1:0,death:0,enc:0,miss:0}});
    var deadLinks=h.dead.map(function(d,j){var miss=d[1]==="nicht gefangen";
      d[2].forEach(function(i){if(P[i])per[P[i]].death++});
      if(P[d[3]]){per[P[d[3]]].enc++;if(miss)per[P[d[3]]].miss++}
      return {route:(G.routes[j*2+1]||G.routes[0]).name,nick:d[0],mons:IDX.map(function(i){return LINKS[(j+k)%LINKS.length].mons[i]||""}),killer:P[d[3]]?d[3]:-1,deaths:flags(d[2]),cause:d[1]}});
    IDX.forEach(function(i){var t=tally[P[i]],p=per[P[i]];t.run+=p.run;t.death+=p.death;t.enc+=p.enc});
    var cap=G.caps[Math.min(h.badges,G.caps.length-1)];
    data["history/demo"+(k+1)]={no:k+1,status:h.status,enders:flags(h.enders),where:h.where,cause:h.cause,
      endedAt:new Date(Date.now()-h.days*864e5).toISOString(),badges:h.badges,lastCap:h.status==="won"?"alle":(cap?cap.name:""),
      links:10+h.badges*2,deadLinks:deadLinks,perPlayer:per,game:"bw"}});
  meta.tally=tally;
  data["meta/main"]=meta;
  var n=0;   // Extra-Encounter (Fossil) bleiben leer
  G.routes.forEach(function(d){var L=d.extra?null:LINKS[n++],r={order:d.order,name:d.name,nick:L?L.nick:"",custom:false,team:!!(L&&L.team),
      killer:L&&L.st==="dead"?L.killer:-1,cause:L&&L.st==="dead"?L.cause:"",deaths:L&&L.st==="dead"?flags(L.deaths):NO_DEATHS(),
      cells:L?cellsFor(L):perPlayer(function(){return {sp:"",nick:"",st:""}})};
    if(d.extra){r.extra=true;r.hint=d.hint||""}
    data["routes/"+d.id]=r});
  return data;
}
