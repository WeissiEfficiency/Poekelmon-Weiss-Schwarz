// Soul-Link-Dashboard: Kern (Daten, Routen, Team, Run, Eingaben, Anmeldung, Start). Einstieg für index.html.
import {caps,CFG0,DEF,defMeta,EMPTY_CELLS,GAME,gameId,GAMES,IDX,MARK,NO_DEATHS,NP,NUMC,NUMW,P,S,TEST} from "./state.js?v=202612052038";
import {$,clone,dm,el,prune,reducedMotion,sleep,toast,vt} from "./util.js?v=202612052038";
import {closePk,dexOf,evolvedFrom,famOf,isShiny,joinNames,nextEvos,pkFor,pkKeys,shinyKey,showPk,spriteUrl} from "./search.js?v=202612052038";
import {loadFirebase,makeArtifactStore,makeLocalStore} from "./store.js?v=202612052038";
import {CATCH_FLY,CATCH_WAIT,catchCheck,fireworks,lastSt} from "./fx.js?v=202612052038";
import {renderWk,tyList,typesOfName,wk} from "./weak.js?v=202612052038";
import {renderAna} from "./stats.js?v=202612052038";
import {badgeFx,checkMilestones,evolveFx,walkOn} from "./eggs.js?v=202612052038";
import "./layout.js?v=202612052038";
import "./palette.js?v=202612052038";
export var store=null, mode="local", canWrite=true, loaded=false, routesLoaded=false;
export var auth=null, authUser=null, isAdmin=false, authKnown=false;   // nur im Firebase-Modus
export var pend=new Map(), busy=new Set(), inflight=new Map(), metaPend=null, metaBusy=false, metaInflight=null, timers=new Map(), metaTimer=null;
export var ui={filter:"all",q:"",view:"edit",showAll:false,anaGame:"all",open:new Set()};   // open: gespielte Routen, die trotz „Kompakt“ aufgeklappt sind
export function pname(i){var n=(S.meta.players[P[i]]||{}).name;return n&&n.trim()?n.trim():DEF[i]}
export function cellOf(r,i){var c=(r.cells||{})[P[i]]||{};return {sp:c.sp||"",nick:c.nick||"",st:c.st||"",lv:+c.lv||0}}
export function status(r){var s=P.map(function(_,i){return cellOf(r,i).st});
  if(s.indexOf("miss")>-1)return"miss";if(s.indexOf("dead")>-1)return"dead";
  if(s.every(function(x){return x==="alive"}))return"alive";if(s.indexOf("alive")>-1)return"part";return"open"}
export var STL={alive:"Lebendig ♡",dead:"Tot (×_×)",miss:"Verpasst",part:"Teilweise",open:"Offen"};

/* ---------- Themes ----------
   Pokédex ist das Design für alle. Nur der Admin (bzw. lokal/Artifact) sieht den Umschalter und kann
   Pastell oder Lovecraft wählen; die Wahl liegt pro Gerät in localStorage, nicht in der Datenbank.
   Farben und Formen stehen in css/style.css unter :root[data-theme=…]; hier nur die Sprüche. */
export var THEMES=["pokedex","nacht","pastell","lovecraft","gameboy","center"], DEFAULT_THEME="pokedex";   // "nacht" = Pokédex dunkel (data-dark)
export var THEME_TXT={
  pokedex:{grH:"Friedhof",tag:"{R} · Soul Link · "+NP+" Trainer",run:"Run läuft. Viel Erfolg, Trainer!",won:"Glückwunsch! Ihr habt die Liga bezwungen!",lost:"… alle Pokémon kampfunfähig.",grave:"Noch kein Link gestorben.",caught:"Gefangen!",msDeath:"{N}. Tod. Jeder einzelne war ein Held.",msRun:"Run {N}! Ihr gebt einfach nicht auf.",msClean:"Erster Sieg ohne einen einzigen Tod!"},
  pastell:{grH:"Friedhof",tag:"{R}-Run zu "+NUMW+" (◕‿◕)♡",run:"Run läuft (๑•̀ㅂ•́)و✧",won:"Run gewonnen ✧*。٩(ˊᗜˋ*)و✧*。",lost:"(×_×)",grave:"Noch kein Link gestorben. (◕‿◕)",caught:"Gefangen! ♡",msDeath:"{N} Tode (｡•́︿•̀｡) wir vermissen jeden",msRun:"Run {N}! ٩(◕‿◕)۶ weiter so",msClean:"Sieg ohne Tod ✧*。٩(ˊᗜˋ*)و✧*。"},
  lovecraft:{grH:"Friedhof",tag:NUMC+" Seelen, ein Bund – und etwas, das unter {R} schläft",run:"Der Run währt fort. Etwas beobachtet euch aus der Tiefe.",won:"Bezwungen … vorerst. Die Sterne stehen noch nicht richtig.",lost:"– verschlungen von namenlosem Grauen.",grave:"Noch ruht kein Link in der Tiefe.",caught:"Gebunden …",msDeath:"{N} Seelen ruhen nun in der Tiefe.",msRun:"Run {N}. Der Kreislauf beginnt von Neuem.",msClean:"Kein Opfer. Die Alten sind … beunruhigt."},
  gameboy:{grH:"Friedhof",tag:"{R} · Soul Link · "+NP+" Spieler",run:"▶ Run läuft. Speichern nicht vergessen!",won:"Ab in die Ruhmeshalle!",lost:"… und alles wird schwarz.",grave:"Noch kein Link gestorben.",caught:"Gefangen!",msDeath:"{N}. Tod. Game Over ist nur eine Pause.",msRun:"Run {N}. Neues Spiel …",msClean:"Sieg ohne einen Tod! Perfektes Spiel!"},
  center:{grH:"Behandlung fehlgeschlagen",tag:"Pokémon-Center {R} · "+NP+" Trainer",run:"Eure Pokémon sind in guten Händen.",won:"Alle wieder topfit! Wir hoffen, euch bald wiederzusehen.",lost:"… es tut uns leid, wir konnten nichts mehr tun.",grave:"Noch kein Link verloren. Alle wohlauf!",caught:"Aufgenommen!",msDeath:"{N}. Behandlung ohne Erfolg.",msRun:"Run {N}. Willkommen zurück im Pokémon-Center!",msClean:"Sieg ohne einen einzigen Notfall!"}};
export function themeName(){var t=document.documentElement.getAttribute("data-theme");return THEMES.indexOf(t)>-1&&t!=="nacht"?t:DEFAULT_THEME}
export function tt(k){return THEME_TXT[themeName()][k].replace("{R}",GAME().region)}
export var STC={alive:"Lebendig",dead:"Tot",miss:"Verpasst",part:"Teilweise",open:"Offen"};
export function sorted(){return Array.from(S.routes.entries()).sort(function(a,b){return (a[1].order||0)-(b[1].order||0)})}
export function killerName(r){return typeof r.killer==="number"&&r.killer>-1?pname(r.killer):""}
export function missNames(r){return IDX.filter(function(i){return cellOf(r,i).st==="miss"}).map(pname).join(", ")}
export function isLost(st){return st==="dead"||st==="miss"}
export function lossBy(r,st){return st==="miss"?missNames(r):(killerName(r)||"offen")}
export function lossCause(r,st){return r.cause||(st==="miss"?"nicht gefangen":"")}
export function deathNames(r){return IDX.filter(function(i){return (r.deaths||{})[P[i]]}).map(pname).join(", ")}
export function nickOf(r){if(typeof r.nick==="string")return r.nick;for(var i=0;i<NP;i++){var n=((r.cells||{})[P[i]]||{}).nick;if(n)return n}return ""}
export function spText(d){return d.st==="miss"?"nicht gefangen":(d.sp||(d.st?"gefangen":""))}

/* Spielerabhängiges Markup: Tabellenköpfe (Platzhalter #allHead, #graveHead), Run-Ender-Knöpfe, Spaltenzahl */
export function buildPlayerUI(){
  document.documentElement.style.setProperty("--np-cols",String(NP<=4?NP:3));
  [["allHead","ah",true],["graveHead","gh",false]].forEach(function(x){var mk=$(x[0]);if(!mk)return;
    IDX.forEach(function(i){var th=el("th",{id:x[1]+i});if(x[2])th.className="pk"+i;mk.parentNode.insertBefore(th,mk)});mk.remove()});
  var en=$("enders");IDX.forEach(function(i){en.appendChild(el("button",{type:"button",class:"chipb","data-p":String(i),"aria-pressed":"false"},[el("span",{text:MARK[i]}),document.createTextNode(" "),el("span",{class:"en"})]))});
}
buildPlayerUI();

/* ---------- Speicher ---------- */
export function setSync(s,t){$("sync").setAttribute("data-s",s);$("syncT").textContent=t}
export function patchRoute(id,part,delay){
  part=prune(part);   // nie ein leeres Teilobjekt schreiben (siehe prune)
  var r=S.routes.get(id);if(!r||!canWrite||!Object.keys(part).length)return;dm(r,clone(part));
  pend.set(id,dm(pend.get(id)||{},clone(part)));
  clearTimeout(timers.get(id));timers.set(id,setTimeout(function(){flush(id)},delay||450));
}
export async function flush(id){
  if(!store||busy.has(id)||!pend.has(id))return;
  var p=pend.get(id);pend.delete(id);busy.add(id);inflight.set(id,p);
  try{await store.merge("routes/"+id,p);saveOk()}catch(e){saveFailed(e)}
  busy.delete(id);inflight.delete(id);if(pend.has(id))flush(id);
}
/* Speicherfehler: Status oben und ein Hinweis, damit eine verschwundene Eingabe auffällt. Klappt das nächste Speichern,
   springt der Status zurück. permission-denied heißt fast immer: Feld fehlt in den veröffentlichten Firestore-Regeln. */
export var saveFail=false;
export function saveFailed(e,what){
  what=what||"Speichern fehlgeschlagen";saveFail=true;setSync("warn",what);
  toast(e&&e.code==="permission-denied"?"⚠ Firestore hat das Speichern abgelehnt. Sind die Firestore-Regeln aktuell? (firestore.rules in der Firebase-Konsole neu veröffentlichen)":"⚠ "+what+". Die letzte Änderung ist vielleicht nicht angekommen, bitte prüfen.")}
export function saveOk(){if(saveFail&&loaded){saveFail=false;setSync(mode==="local"?"warn":"live",canWrite?LIVE_LABEL:"Nur Lesen")}}
export function patchMeta(part){
  if(!canWrite)return;dm(S.meta,clone(part));metaPend=dm(metaPend||{},clone(part));
  clearTimeout(metaTimer);metaTimer=setTimeout(flushMeta,450);
}
export async function flushMeta(){
  if(!store||metaBusy||!metaPend)return;var p=metaPend;metaPend=null;metaBusy=true;metaInflight=p;
  try{await store.merge("meta/main",p);saveOk()}catch(e){saveFailed(e)}
  metaBusy=false;metaInflight=null;if(metaPend)flushMeta();
}

/* ---------- Routen-Zeilen ---------- */
export var listEl=$("list"), rowEls=new Map();
export function buildRow(id){
  var row=el("article",{class:"row","data-id":id});
  var info=el("div",{class:"rinfo"});
  info.appendChild(el("div",{class:"rtop"},[el("span",{class:"no"}),el("span",{class:"rnm"}),el("span",{class:"pill"}),el("span",{class:"tag",text:"Extra"}),
    el("button",{type:"button",class:"teamb","data-act":"team","aria-pressed":"false"}),
    el("button",{type:"button",class:"xp","data-act":"xp","aria-expanded":"true",title:"Route wieder schmal machen",hidden:"",text:"▴ Zuklappen"})]));
  info.appendChild(el("input",{type:"text",class:"rn","aria-label":"Routenname","data-f":"name"}));
  info.appendChild(el("input",{type:"text",class:"rnk",placeholder:"Spitzname","aria-label":"Spitzname (gilt für alle)","data-f":"rnick"}));
  info.appendChild(el("p",{class:"hint"}));
  info.appendChild(el("p",{class:"wait",hidden:""}));
  info.appendChild(el("button",{type:"button",class:"rm","data-act":"rm",text:"Route entfernen"}));
  var cells=el("div",{class:"cells"});
  for(var i=0;i<NP;i++){
    var c=el("div",{class:"cell","data-p":i});
    c.appendChild(el("div",{class:"who"},[el("span",{text:MARK[i]}),el("span",{class:"wn"})]));
    c.appendChild(el("div",{class:"spw"},[el("img",{class:"spi",alt:"",loading:"lazy",hidden:""}),
      el("input",{type:"text",class:"sp",placeholder:"Pokémon (optional)","aria-label":"Pokémon, optional","data-f":"sp",role:"combobox","aria-autocomplete":"list","aria-controls":"pk","aria-expanded":"false",autocomplete:"off"}),
      el("button",{type:"button",class:"evo","data-act":"evo",title:"Entwickeln","aria-label":"Entwickeln",text:"⇧",hidden:""})]));
    c.appendChild(el("div",{class:"tyl"}));
    var seg=el("div",{class:"seg",role:"group","aria-label":"Zustand"});
    [["alive","✓","Lebt"],["dead","✕","Tot"],["miss","∅","Nicht gefangen"]].forEach(function(b){
      seg.appendChild(el("button",{type:"button","data-act":"st","data-v":b[0],title:b[2],"aria-label":b[2],"aria-pressed":"false",text:b[1]}))});
    c.appendChild(seg);cells.appendChild(c);
  }
  var foot=el("div",{class:"foot",hidden:""});
  foot.appendChild(el("div",{class:"field"},[el("label",{text:"Encounter getötet von"}),el("select",{"data-f":"killer","aria-label":"Encounter getötet von"})]));
  var dch=el("div",{class:"chips",role:"group","aria-label":"Tod bei"});
  for(var q=0;q<NP;q++)dch.appendChild(el("button",{type:"button",class:"chipb","data-act":"death","data-p":q,"aria-pressed":"false"},[el("span",{text:MARK[q]+" "}),el("span",{class:"dn"})]));
  foot.appendChild(el("div",{class:"field"},[el("span",{class:"lbl",text:"Tod bei (im Kampf gefallen)"}),dch]));
  foot.appendChild(el("div",{class:"field"},[el("label",{text:"Ursache"}),el("input",{type:"text","data-f":"cause",placeholder:"z. B. Trainer, Crit, Fehlklick","aria-label":"Ursache"})]));
  foot.appendChild(el("button",{type:"button",class:"btn","data-act":"revive",text:"Link wiederbeleben"}));
  row.appendChild(info);row.appendChild(cells);row.appendChild(foot);
  return row;
}
/* Kompakt (Knopf „Kompakt“, pro Gerät): gespielte Routen (lebt, tot, verpasst) nur als schmale Zeile, ▾ klappt sie auf.
   Wird eine Route hier gerade gefangen, bleibt sie kurz offen (Fang-Animation, Spitzname); wird sie tot oder verpasst,
   bleibt sie offen, bis man sie zuklappt (Encounter, Ursache). Mit dem Fokus in der Zeile ändert sich nichts. */
export var COMPACT_KEY=TEST?"soullink-test-compact":"soullink-compact", openT=new Map(), xpForce=false;
export function compactOn(){try{return localStorage.getItem(COMPACT_KEY)!=="off"}catch(e){return true}}
export function compactRow(row,id,st){
  var played=st==="alive"||st==="dead"||st==="miss",prev=lastSt.get(id);
  if(routesLoaded&&prev&&prev!==st&&played){ui.open.add(id);clearTimeout(openT.get(id));
    if(st==="alive")openT.set(id,setTimeout(function(){ui.open.delete(id);var rr=rowEls.get(id);if(rr)updateRow(rr,id,Array.from(listEl.children).indexOf(rr))},CATCH_WAIT+CATCH_FLY+1800))}
  var on=compactOn()&&played,c=on&&!ui.open.has(id);
  if(!xpForce&&row.contains(document.activeElement)&&c!==row.classList.contains("compact"))c=row.classList.contains("compact");
  row.classList.toggle("compact",c);
  var xb=row.querySelector(".xp");xb.hidden=!on||c;xb.setAttribute("aria-expanded",String(!c));
  row.title=c?"Klicken zum Aufklappen":on?"Klick auf eine freie Stelle macht die Route wieder schmal":"";
}
/* Schmale Zeile öffnen: Klick irgendwo auf die Zeile (Knöpfe wie Team-Stern und Entwickeln wirken direkt) oder Tab in ein Feld; fokussiert das Feld des angeklickten Spielers */
/* Zeilen im sichtbaren Bereich gleiten beim Auf- und Zuklappen an ihren neuen Platz (vt in util.js) */
export function rowsInView(rw){var out=[rw],h=innerHeight;
  listEl.querySelectorAll("article.row").forEach(function(r){if(r===rw||r.hidden||out.length>=40)return;var b=r.getBoundingClientRect();if(b.bottom>-60&&b.top<h+60)out.push(r)});return out}
export function openRow(rw,cellEl){var id=rw.getAttribute("data-id");clearTimeout(openT.get(id));ui.open.add(id);
  vt(function(){xpForce=true;updateRow(rw,id,Array.from(listEl.children).indexOf(rw));xpForce=false;
    var f=(cellEl&&cellEl.querySelector(".sp"))||rw.querySelector(".cell .sp");if(f&&document.activeElement!==f)f.focus({preventScroll:true})},rowsInView(rw))}
export function closeRow(rw){var id=rw.getAttribute("data-id");clearTimeout(openT.get(id));ui.open.delete(id);
  if(rw.contains(document.activeElement))document.activeElement.blur();
  vt(function(){xpForce=true;updateRow(rw,id,Array.from(listEl.children).indexOf(rw));xpForce=false},rowsInView(rw))}
export function fill(inp,val){if(document.activeElement!==inp&&inp.value!==val)inp.value=val}
export function fillSelect(sel){
  if(sel.options.length!==NP+1){sel.textContent="";[["-1","Nicht festgelegt"]].concat(IDX.map(function(i){return[String(i),pname(i)]})).forEach(function(o){sel.appendChild(el("option",{value:o[0],text:o[1]}))})}
  else{for(var j=0;j<NP;j++)sel.options[j+1].textContent=pname(j)}
}
export function updateRow(row,id,idx){
  var r=S.routes.get(id);if(!r)return;var st=status(r);
  row.setAttribute("data-st",st);row.setAttribute("data-extra",r.extra?"1":"0");
  compactRow(row,id,st);
  row.querySelector(".rnm").textContent=r.name||"";
  row.querySelector(".no").textContent=String(idx+1).padStart(2,"0");
  row.querySelector(".pill").textContent=STL[st];
  row.querySelector(".tag").hidden=!r.extra;
  var h=row.querySelector(".hint");h.textContent=r.hint||"";h.hidden=!r.hint;
  /* „Wartet auf …“: bei teilweise eingetragenen Routen, wer noch nichts eingetragen hat */
  var wt=row.querySelector(".wait"),wn=st==="part"?IDX.filter(function(i){return !cellOf(r,i).st}).map(pname):[];
  wt.textContent=wn.length?"Wartet auf "+joinNames(wn):"";wt.hidden=!wn.length;
  fill(row.querySelector('[data-f="name"]'),r.name||"");
  fill(row.querySelector('[data-f="rnick"]'),nickOf(r));
  row.querySelector(".rm").hidden=!r.custom;
  var tb=row.querySelector(".teamb"),inT=onTeam(r),full=!inT&&teamIds().length>=6;
  tb.hidden=!(inT||st==="alive");tb.setAttribute("aria-pressed",String(inT));tb.textContent="";tb.appendChild(el("span",{text:inT?"★":"☆"}));tb.appendChild(el("span",{class:"tbl",text:inT?" Im Team":" Ins Team"}));tb.setAttribute("aria-label",inT?"Im Team":"Ins Team");
  tb.disabled=!canWrite||full;tb.title=full?"Das Team ist voll (6 Links)":"";
  for(var i=0;i<NP;i++){
    var c=row.querySelector('.cell[data-p="'+i+'"]'),d=cellOf(r,i);
    c.setAttribute("data-v",d.st);
    c.querySelector(".wn").textContent=pname(i);
    fill(c.querySelector('[data-f="sp"]'),d.sp);cellExtras(c,r,id,i,d);
    c.querySelectorAll(".seg button").forEach(function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-v")===d.st))});
  }
  row.querySelector(".foot").hidden=st!=="dead";
  var sel=row.querySelector("select");fillSelect(sel);sel.value=String(typeof r.killer==="number"?r.killer:-1);
  fill(row.querySelector('[data-f="cause"]'),r.cause||"");
  row.querySelectorAll(".chipb").forEach(function(cb){var qi=+cb.getAttribute("data-p");cb.querySelector(".dn").textContent=pname(qi);cb.setAttribute("aria-pressed",String(!!(r.deaths||{})[P[qi]]))});
  catchCheck(id,st,row,r);
}
/* ---------- Team, Typen, Dupes ----------
   Team: Haken pro Route (routes/<id>.team), zählt nur bei komplett lebenden Links, höchstens sechs.
   Dupe-Hinweis: Familie (Entwicklungsreihe) hat dieser Spieler in einer früheren Route schon gefangen. Nur ein Hinweis,
   nichts wird gesperrt. Typ-Überschneidungen im Team sind laut Hausregeln egal, dafür gibt es keinen Hinweis. */
export function onTeam(r){return !!r.team&&status(r)==="alive"}
export function teamIds(){return sorted().filter(function(e){return onTeam(e[1])}).map(function(e){return e[0]})}
export function earlierCatch(i,fam,id){var r0=S.routes.get(id),o0=r0?r0.order||0:0,hit=null;
  if(!fam)return null;
  sorted().forEach(function(e){if(hit||e[0]===id||(e[1].order||0)>=o0)return;var d=cellOf(e[1],i);
    if((d.st==="alive"||d.st==="dead")&&famOf(dexOf(d.sp))===fam)hit=e[1]});
  return hit}
export function cellExtras(c,r,id,i,d){
  var dx=dexOf(d.sp),img=c.querySelector(".spi"),ty=c.querySelector(".tyl");
  var sh=!!dx&&d.st!=="dead"&&d.st!=="miss"&&isShiny(shinyKey(id,i,dx));img.classList.toggle("shiny",sh);
  /* Bild erst, wenn der Link gefangen ist (alle haben eingetragen); dann fliegt es per Fang-Animation aus dem Ball rein. */
  var rs=status(r),pic=rs==="open"||rs==="part"?0:dx;
  if(pic){var u=spriteUrl(pic,sh);if(img.getAttribute("src")!==u)img.src=u;img.hidden=false}else{img.hidden=true;img.removeAttribute("src")}
  ty.textContent="";
  var tys=dx?typesOfName(d.sp)||[]:[];if(tys.length)ty.appendChild(tyList(tys,true));
  var hit=dx&&d.st!=="miss"?earlierCatch(i,famOf(dx),id):null;
  if(hit)ty.appendChild(el("b",{class:"dupe",text:"⚠ Dupe: Familie schon gefangen ("+(hit.name||"Route")+")"}));
  ty.hidden=!ty.children.length;
  var eb=c.querySelector(".evo"),nx=d.st==="alive"&&canWrite?nextEvos(dx):[];
  eb.hidden=!nx.length;if(nx.length){eb.title="Entwickeln zu "+nx.map(function(x){return POKE[x-1]}).join(" / ");eb.setAttribute("aria-label",eb.title)}
  /* Entwicklung (hier oder auf einem anderen Gerät): kurz aufleuchten lassen */
  var key=id+"|"+i,old=lastDex.get(key);lastDex.set(key,dx);
  if(routesLoaded&&pic&&old&&old!==dx&&evolvedFrom(old,dx))evolveFx(c,POKE[old-1],d.sp);
}
export var lastDex=new Map();
export function renderTeam(){
  /* Während jemand ein Level tippt, nicht neu zeichnen (sonst springt der Cursor raus); gespeichert wird bei „change“. */
  var ae=document.activeElement;if(ae&&ae.tagName==="INPUT"&&$("team").contains(ae))return;
  var ids=teamIds(),box=$("team");box.textContent="";
  var nc=nextCap(),cap=nc?capLv(nc):0,over=[];
  $("teamNote").textContent=ids.length+" von 6 Links";
  if(!ids.length)box.appendChild(el("p",{class:"empty2",text:"Noch kein Link im Team. Bei einer lebenden Route „☆ Ins Team“ anklicken."}));
  ids.forEach(function(id){var r=S.routes.get(id),nm=nickOf(r)||r.name||"";
    var card=el("div",{class:"card tm"},[el("div",{class:"tmh"},[el("b",{text:nm}),el("small",{text:nickOf(r)?r.name||"":""})])]);
    IDX.forEach(function(i){var d=cellOf(r,i),dx=dexOf(d.sp),line=el("div",{class:"tmp","data-p":String(i)});
      var sh=!!dx&&isShiny(shinyKey(id,i,dx));
      line.appendChild(dx?el("img",{class:"spi"+(sh?" shiny":""),alt:"",src:spriteUrl(dx,sh),loading:"lazy"}):el("span",{class:"spi spx",text:MARK[i]}));
      var tx=typesOfName(d.sp)||[];
      line.appendChild(el("div",null,[el("span",{class:"tmn",text:d.sp||pname(i)}),tx.length?tyList(tx,true):el("small",{text:d.sp?"":"Pokémon nicht eingetragen"})]));
      /* Level je Pokémon; über dem nächsten Level-Cap gibt es eine Warnung */
      var li=el("input",{type:"text",inputmode:"numeric",class:"tlvi","data-id":id,"data-p":String(i),"aria-label":"Level "+(d.sp||pname(i))});li.value=d.lv?String(d.lv):"";if(!canWrite)li.disabled=true;
      var stp=function(dd,lb){var x=el("button",{type:"button",class:"tlvs","data-d":String(dd),"data-id":id,"data-p":String(i),"aria-label":"Level "+lb,text:dd>0?"+":"−"});x.disabled=!canWrite;return x};
      /* Abstand zum nächsten Level-Cap: „+3“ = drüber, „−4“ = noch vier bis zum Cap */
      var df=cap&&d.lv?d.lv-cap:null;
      line.appendChild(el("div",{class:"tlv"},[el("span",{text:"Lv"}),el("span",{class:"tlvr"},[stp(-1,"senken"),li,stp(1,"erhöhen")]),
        el("small",{class:"tcap",text:df===null?"":df>0?"+"+df+" über Cap":df===0?"= Cap":(-df)+" bis Cap"})]));
      if(cap&&d.lv>cap){line.setAttribute("data-over","1");over.push((d.sp||pname(i))+" von "+pname(i)+" ist Level "+d.lv)}
      card.appendChild(line)});
    box.appendChild(card)});
  var w=$("teamWarn");w.textContent="";
  over.forEach(function(t){w.appendChild(el("div",{text:"⚠ "+t+", über dem Level-Cap "+cap+" ("+nc.name+")."}))});
  w.hidden=!over.length;
}
export function matches(r,st){
  if(ui.filter!=="all"&&st!==ui.filter)return false;
  var q=ui.q.trim().toLowerCase();if(!q)return true;
  var hay=[r.name||"",nickOf(r)];for(var i=0;i<NP;i++){hay.push(cellOf(r,i).sp)}
  return hay.join(" ").toLowerCase().indexOf(q)>-1;
}
/* Routen erscheinen nacheinander: alles bis zur ersten noch offenen Standard-Route nach der letzten
   bearbeiteten. Eigene Routen immer, das Fossil (extra) blockiert nicht. Filter, Suche oder "Alle zeigen" zeigen alles. */
export function revealLimit(arr){
  var last=-1;arr.forEach(function(e,i){if(!e[1].custom&&status(e[1])!=="open")last=i});
  for(var i=last+1;i<arr.length;i++){var r=arr[i][1];if(!r.custom&&!r.extra)return r.order||0}
  return Infinity;
}
export function revealOn(){return ui.filter==="all"&&!ui.q.trim()&&!ui.showAll}
export function renderList(){
  var arr=sorted(),seen={},shown=0,pos=0,lim=revealLimit(arr),rev=revealOn(),later=0,cur=curRoute(arr);
  arr.forEach(function(e,idx){
    var id=e[0],row=rowEls.get(id);
    if(!row){row=buildRow(id);rowEls.set(id,row);if(!canWrite)row.querySelectorAll("input,select,button:not(.xp)").forEach(function(x){x.disabled=true})}
    seen[id]=1;updateRow(row,id,idx);
    var vis=matches(e[1],status(e[1]));
    if(vis&&!e[1].custom&&(e[1].order||0)>lim){later++;if(rev)vis=false}
    row.hidden=!vis;if(vis)shown++;row.classList.toggle("cur",id===cur);
    if(listEl.children[pos]!==row)listEl.insertBefore(row,listEl.children[pos]||null);
    pos++;
  });
  rowEls.forEach(function(row,id){if(!seen[id]){row.remove();rowEls.delete(id)}});
  var em=$("empty"),seed=$("seedBtn");
  if(arr.length===0){em.hidden=!routesLoaded;$("emptyT").textContent="Noch keine Routen. Lege die Standard-Routen an oder spiel unten ein Backup ein. (・・;)";seed.hidden=!canWrite}
  else{$("emptyT").textContent="Keine Route passt zum Filter. (・・;)";seed.hidden=true;em.hidden=shown>0||ui.view!=="edit"}
  $("rtCount").textContent=shown+" von "+arr.length+" Routen";
  var mb=$("moreBtn"),useful=later>0&&ui.filter==="all"&&!ui.q.trim();mb.hidden=!useful;
  if(useful)mb.textContent=ui.showAll?"Nur bisherige Routen zeigen":"Alle Routen zeigen ("+later+" weitere)";
  mb.setAttribute("aria-expanded",String(ui.showAll));
  $("curBtn").hidden=!cur||ui.view!=="edit";
  var cb=$("compBtn");cb.setAttribute("aria-pressed",String(compactOn()));
  if(cur&&!jumped&&loaded&&routesLoaded){jumped=true;jumpCur(false)}
  setBiome(cur&&routesLoaded?S.routes.get(cur).name:null);
}
/* Gebiets-Hintergrund: Die Landschaft hinter der Seite passt zur aktuellen Route (der nächsten, auf der gefangen wird).
   biomeOf() rät das Gebiet aus dem Routennamen (Stichwörter), BIOME_FIX korrigiert bekannte Routen je Region.
   Kein Gebiet ohne aktuelle Route (z. B. alles gespielt) und bei „Deko aus“. */
export var BIOME_FIX={
  Kanto:{"Route 19":"wasser","Route 20":"wasser","Route 21":"wasser","Seeschauminseln":"schnee","Schatzgestade":"wasser"},
  Johto:{"Route 40":"wasser","Route 41":"wasser"},
  Hoenn:{"Route 105":"wasser","Route 106":"wasser","Route 107":"wasser","Route 108":"wasser","Route 109":"wasser","Route 111":"wueste","Route 113":"vulkan",
    "Route 114":"berg","Route 119":"wald","Route 120":"wald","Route 122":"wasser","Route 124":"wasser","Route 125":"wasser","Route 126":"wasser","Route 127":"wasser",
    "Route 128":"wasser","Route 129":"wasser","Route 130":"wasser","Route 131":"wasser","Route 132":"wasser","Route 133":"wasser","Route 134":"wasser",
    "Meteorfälle":"hoehle","Pyroberg":"ruine"},
  Sinnoh:{"Route 213":"wasser","Route 216":"schnee","Route 217":"schnee","Route 218":"wasser","Route 219":"wasser","Route 220":"wasser","Route 223":"wasser",
    "Route 226":"wasser","Route 228":"wueste","Route 230":"wasser"},
  Einall:{"Route 4":"wueste","Route 6":"wald","Route 8":"sumpf","Route 13":"wasser","Route 14":"wasser","Route 15":"berg","Route 17":"wasser","Route 18":"wasser",
    "Route 22":"berg","Route 23":"berg","Alter Palast":"wueste","Traumbrache":"ruine","Drachenstiege":"ruine","Schrein der Ernte":"gras","Ondula":"wasser","Dausing-Hof":"gras"},
  Alola:{"Mount Lanakila":"schnee"}};
export var BIOME_RX=[["vulkan",/vulkan|glutberg|lava|schlot|feurig/],["schnee",/schnee|\beis|frost|polar|gletscher|blizz/],
  ["ruine",/turm|ruine|palast|tempel|schrein|friedhof|gruft|schloss|säule|villa|gedenk|zone null/],
  ["hoehle",/höhle|grotte|tunnel|mine\b|stollen|senke|schacht|siegesstraße|brunnen|berg\b/],["sumpf",/sumpf|moor|marsch|morast/],
  ["wueste",/wüste|düne|resort|canyon|ödland/],["gras",/blumen|wiese|farm|landgut|ranch|safari|park|garten/],["wald",/wald|forst|hain|dschungel/],
  ["wasser",/see\b|meer|bucht|strand|küste|insel|ozean|fluss|ufer|hafen|brücke|lagune|riff|fälle|quelle|gestade|kap\b/],
  ["stadt",/city|stadt|dorf|werke|kraftwerk|silph|institut|starter/],["berg",/pass\b|passage|klippe|plateau|steil|hügel|stiege/]];
export function biomeOf(name){
  var fix=BIOME_FIX[GAME().region]||{},n=String(name||"").replace(/^\+/,"").split("|")[0].trim();
  if(fix[n])return fix[n];var l=n.toLowerCase();
  for(var i=0;i<BIOME_RX.length;i++)if(BIOME_RX[i][1].test(l))return BIOME_RX[i][0];
  return "gras"}
export var biomeEl=$("biome"),bioName=null;
export function setBiome(name){bioName=name;var b=name&&walkOn()?biomeOf(name):"";
  if((biomeEl.getAttribute("data-b")||"")!==b){
    if(b)biomeEl.setAttribute("data-b",b);else biomeEl.removeAttribute("data-b");
    biomeEl.classList.remove("in");if(b){void biomeEl.offsetWidth;biomeEl.classList.add("in")}}
  biomeEl.hidden=!b}
/* Aktuelle Route: die erste noch nicht gespielte (offen oder teilweise), ohne das Fossil. Beim ersten Laden springt die Seite
   einmal dorthin, wenn schon etwas gespielt ist und man noch nicht selbst gescrollt hat. */
export var jumped=false;
export function curRoute(arr){for(var i=0;i<arr.length;i++){var st=status(arr[i][1]);if(!arr[i][1].extra&&(st==="open"||st==="part"))return arr[i][0]}return null}
export function jumpCur(focus){
  var row=listEl.querySelector(".row.cur");if(!row||row.hidden)return;
  if(!focus){var any=false;S.routes.forEach(function(r){if(status(r)!=="open")any=true});if(!any||scrollY>40)return}
  row.scrollIntoView({block:"center",behavior:focus&&!reducedMotion()?"smooth":"auto"});
  if(focus){var e=Array.prototype.slice.call(row.querySelectorAll(".cell .sp")).filter(function(x){return !x.value})[0]||row.querySelector(".cell .sp");if(e)e.focus({preventScroll:true})}
}

/* ---------- Gesamtliste ---------- */
export function renderAllView(){
  for(var g=0;g<NP;g++)$("ah"+g).textContent=MARK[g]+" "+pname(g);
  var body=$("allBody");body.textContent="";
  sorted().forEach(function(e,idx){var r=e[1],st=status(r);if(!matches(r,st))return;
    var tr=el("tr",{"data-st":st},[el("td",{class:"n",text:String(idx+1).padStart(2,"0")}),el("td",{class:"k",text:(r.name||"")+(r.extra?" ✦":"")}),el("td",null,[el("span",{class:"mon"+(isLost(st)?" d":""),text:nickOf(r)})])]);
    for(var i=0;i<NP;i++){var d=cellOf(r,i),td=el("td");
      if(d.st==="miss")td.appendChild(el("span",{class:"sm2",text:"∅ nicht gefangen"}));
      else if(d.st||d.sp)td.appendChild(el("span",{class:d.sp?"":"sm2",text:(d.st==="dead"?"✕ ":"")+(d.sp||"gefangen")}));
      tr.appendChild(td)}
    tr.appendChild(el("td",null,[el("span",{class:"chip "+st,text:STC[st]})]));
    tr.appendChild(el("td",{text:isLost(st)?lossBy(r,st):""}));
    tr.appendChild(el("td",{text:st==="dead"?deathNames(r):""}));
    tr.appendChild(el("td",{text:isLost(st)?lossCause(r,st):""}));
    body.appendChild(tr)});
  if(!body.children.length)body.appendChild(el("tr",null,[el("td",{colspan:String(7+NP),text:"Keine Route passt zum Filter.",class:"sm2"})]));
}
export function allText(){
  var lines=["Soul Link Run "+S.meta.run.no];sorted().forEach(function(e,idx){var r=e[1],st=status(r);if(!matches(r,st))return;
    var parts=IDX.map(function(i){var d=cellOf(r,i);return pname(i)+": "+(spText(d)||"-")});
    lines.push(String(idx+1).padStart(2,"0")+" "+(r.name||"")+(nickOf(r)?" – "+nickOf(r):"")+" | "+parts.join(" | ")+" | "+STC[st]+(isLost(st)?" (Encounter: "+lossBy(r,st)+(deathNames(r)?"; Tod bei "+deathNames(r):"")+(lossCause(r,st)?"; "+lossCause(r,st):"")+")":""))});
  return lines.join("\n");
}

/* ---------- Überblick, Spieler, Friedhof ---------- */
/* Friedhof: neue Gräber (seit dem Laden) leuchten kurz auf; Kerzen (F oder Doppelklick auf ein Grab) nur in diesem Aufruf */
export var graveSeen=new Set(), graveFresh=new Map(), graveInit=false, candles=new Map();
export function renderStats(){
  var arr=sorted().map(function(e){return e[1]}),c={alive:0,dead:0,miss:0,part:0,open:0};
  arr.forEach(function(r){c[status(r)]++});
  var items=[["Routen",arr.length],["Aktive Links",c.alive+c.part],["Tote Links",c.dead],["Verpasst",c.miss],["Offen",c.open]];
  var k=$("kpis");k.textContent="";
  items.forEach(function(it){k.appendChild(el("div",{class:"card kpi"},[el("b",{text:String(it[1])}),el("span",{text:it[0]})]))});
  $("kpiNote").textContent=(c.alive+c.dead)+" komplette Links gefangen";
  var pl=$("players");
  if(!pl.children.length){for(var i=0;i<NP;i++){
    pl.appendChild(el("div",{class:"card pc","data-i":i},[
      el("div",{class:"nm"},[el("span",{class:"mk",text:MARK[i],"aria-hidden":"true"}),el("input",{type:"text","aria-label":"Name Spieler "+(i+1),"data-i":i})]),
      el("div",{class:"badgeline"}),el("div",{class:"pstats"})]))}}
  for(var i2=0;i2<NP;i2++){
    var card2=pl.children[i2],inp2=card2.querySelector("input");
    fill(inp2,(S.meta.players[P[i2]]||{}).name||"");inp2.placeholder=DEF[i2];
    var alive=0,dead=0,got=0;
    arr.forEach(function(r){var d=cellOf(r,i2);if(d.st==="alive"||d.st==="dead")got++;if(d.st==="alive")alive++;if(d.st==="dead")dead++});
    var bl=card2.querySelector(".badgeline");bl.textContent="";
    if(S.meta.run.status==="lost"&&(S.meta.run.enders||{})[P[i2]])bl.appendChild(el("span",{class:"badge",text:"Run-Ender (×_×)"}));
    var ps=card2.querySelector(".pstats");ps.textContent="";
    [["Gefangen",got],["Leben",alive],["Tot",dead]].forEach(function(s){ps.appendChild(el("div",null,[el("b",{text:String(s[1])}),el("span",{text:s[0]})]))});
  }
  for(var g=0;g<NP;g++)$("gh"+g).textContent=pname(g);
  var gb=$("grave");gb.textContent="";var deadRows=sorted().filter(function(e){return isLost(status(e[1]))});
  if(!deadRows.length)gb.appendChild(el("tr",null,[el("td",{colspan:String(5+NP),class:"sm2",text:tt("grave")})]));
  var now=Date.now();
  if(routesLoaded&&!graveInit){graveInit=true;deadRows.forEach(function(e){graveSeen.add(e[0])})}
  deadRows.forEach(function(e){var r=e[1],st=status(r);
    if(graveInit&&!graveSeen.has(e[0])){graveSeen.add(e[0]);graveFresh.set(e[0],now)}
    var tr=el("tr",{"data-id":e[0]},[el("td",{class:"k",text:r.name||""}),el("td",{class:"k",text:nickOf(r)}),el("td",{text:lossBy(r,st)})]);
    var fr=graveFresh.get(e[0]);if(fr&&now-fr<2400){tr.className="fresh";tr.style.animationDelay=-(now-fr)+"ms"}   // läuft bei jedem Neuzeichnen weiter
    var kz=candles.get(e[0])||0;for(var q=0;q<Math.min(kz,5);q++)tr.firstChild.appendChild(el("span",{class:"candle","aria-hidden":"true"}));
    if(kz)tr.firstChild.setAttribute("title",kz+" Kerze"+(kz>1?"n":"")+" angezündet");
    for(var i=0;i<NP;i++){var d=cellOf(r,i);tr.appendChild(el("td",{text:d.st==="miss"?"∅":(d.sp||"–")}))}
    tr.appendChild(el("td",{text:deathNames(r)}));tr.appendChild(el("td",{text:lossCause(r,st)}));gb.appendChild(tr)});
}

/* ---------- Run, Zähler, Level-Caps ---------- */
export var TK=[["run","Run"],["death","Death"],["enc","Encounter"]];
export function live(i){var o={run:0,death:0,enc:0},rn=S.meta.run;
  if(rn.status==="lost"&&(rn.enders||{})[P[i]])o.run=1;
  S.routes.forEach(function(r){var st=status(r);
    if(st==="dead"){if((r.deaths||{})[P[i]])o.death++;if(r.killer===i)o.enc++}
    else if(st==="miss"&&cellOf(r,i).st==="miss")o.enc++});
  return o}
export function missLive(i){var n=0;S.routes.forEach(function(r){if(status(r)==="miss"&&cellOf(r,i).st==="miss")n++});return n}
export function baseOf(i,k){var t=(S.meta.tally||{})[P[i]]||{};return +t[k]||0}
export function totalOf(i,k){return baseOf(i,k)+live(i)[k]}
export function renderTally(){
  var tb=$("tally");
  if(!tb.children.length){for(var i=0;i<NP;i++){var tr=el("tr");
    tr.appendChild(el("td",{class:"k"},[el("span",{class:"mk sm",text:MARK[i],"aria-hidden":"true"}),el("span",{class:"tn"})]));
    TK.forEach(function(k){var td=el("td");td.appendChild(el("div",{class:"stepper"},[
      el("button",{type:"button",class:"stp","data-t":k[0],"data-p":i,"data-d":"-1","aria-label":k[1]+" verringern",text:"−"}),
      el("input",{type:"text",inputmode:"numeric","data-t":k[0],"data-p":i,"aria-label":k[1]}),
      el("button",{type:"button",class:"stp","data-t":k[0],"data-p":i,"data-d":"1","aria-label":k[1]+" erhöhen",text:"+"})]));
      td.appendChild(el("small",{class:"lv"}));tr.appendChild(td)});
    tb.appendChild(tr)}}
  for(var j=0;j<NP;j++){var row=tb.children[j],lv=live(j);
    row.querySelector(".tn").textContent=pname(j);
    TK.forEach(function(k,ki){var td=row.children[ki+1],inp=td.querySelector("input");
      inp.setAttribute("aria-label",k[1]+" "+pname(j));fill(inp,String(baseOf(j,k[0])+lv[k[0]]));
      td.querySelector(".lv").textContent=lv[k[0]]?"+"+lv[k[0]]+" dieser Run":""})}
}
export function setTotal(i,key,v){if(!(v>=0))return;var part={tally:{}};part.tally[P[i]]={};part.tally[P[i]][key]=v-live(i)[key];patchMeta(part);renderTally();renderAna()}
export function setRunNo(n){if(!(n>=1))return;patchMeta({run:{no:n}});renderRun()}
export function capLv(c){var o=((S.meta.caps||{}).lv||{})[c.id];return typeof o==="number"&&o>0?o:c.lv}
export function beaten(c){return !!(((S.meta.caps||{}).beaten||{})[c.id])}
export function nextCap(){var C=caps();for(var i=0;i<C.length;i++)if(!beaten(C[i]))return C[i];return null}
export function badgeCount(){return caps().filter(function(c){return c.gym&&beaten(c)}).length}
export var capSeen=new Map(), capInit="";   // Orden-Animation nur beim Wechsel auf „besiegt“, nicht beim Laden
export function renderCaps(){
  var box=$("caps"),nx=nextCap(),CAPS=caps();
  if(box.getAttribute("data-g")!==gameId()){box.textContent="";box.setAttribute("data-g",gameId())}
  if(!box.children.length){CAPS.forEach(function(c){
    box.appendChild(el("div",{class:"card cap","data-id":c.id},[
      el("button",{type:"button",class:"tick","data-id":c.id,"aria-pressed":"false","aria-label":c.name+" besiegt"}),
      el("div",null,[el("span",{class:"cn",text:c.name}),el("span",{class:"cp",text:c.place})]),
      el("label",{class:"lvw"},[el("span",{text:"Lv"}),el("input",{type:"text",inputmode:"numeric","data-id":c.id,"aria-label":"Level-Cap "+c.name})])]))})}
  var fresh=loaded&&capInit===gameId();
  CAPS.forEach(function(c,i){var card=box.children[i],on=beaten(c);
    var was=capSeen.get(c.id);capSeen.set(c.id,on);if(fresh&&on&&was===false)badgeFx(card,c);
    card.setAttribute("data-on",on?"1":"0");card.setAttribute("data-next",nx&&nx.id===c.id?"1":"0");
    var t=card.querySelector(".tick");t.setAttribute("aria-pressed",String(on));t.textContent=on?"✓":"";
    fill(card.querySelector("input"),String(capLv(c)))});
  $("capLv").textContent=nx?String(capLv(nx)):"✓";
  $("capWho").textContent=nx?"bis "+nx.name:"alle geschafft";
  if(loaded)capInit=gameId();
}
/* Run-Status: "Verloren" setzt man per Knopf, "Gewonnen" ergibt sich, sobald jede Route gespielt ist
   (jeder hat gefangen oder verpasst, oder der Link ist tot). Das Fossil (extra) zählt nicht mit. */
export function played(r){var st=status(r);return st!=="open"&&st!=="part"}
export function routesLeft(){var n=0,any=false;S.routes.forEach(function(r){if(r.extra)return;any=true;if(!played(r))n++});return any?n:-1}
export function runState(){var s=S.meta.run.status;if(s==="lost"||s==="won")return s;return routesLoaded&&routesLeft()===0?"won":"run"}
export var lastRunState=null;
export function renderRun(){
  var r=S.meta.run,state=runState();
  fill($("runNo"),String(r.no));
  /* Status-Schalter: Läuft | Verloren | Gewonnen. Gewonnen von Hand nur für den Admin (sonst automatisch, sobald jede Route
     gespielt ist); dann lässt sich auch nicht auf „Läuft“ zurückschalten. */
  var auto=state==="won"&&r.status!=="won",adm=backupAllowed();
  $("runSeg").setAttribute("data-st",state);
  $("runSeg").querySelectorAll("button").forEach(function(b){var v=b.getAttribute("data-v");b.setAttribute("aria-pressed",String(v===state));
    if(v==="won")b.hidden=!adm&&state!=="won";
    b.disabled=!canWrite||(v==="won"&&!adm)||(v==="run"&&(auto||(r.status==="won"&&!adm)));
    b.title=v==="run"&&auto?"Alle Routen sind gespielt, der Run ist automatisch gewonnen.":""});
  var nb=$("newRun");nb.hidden=state==="run";nb.disabled=!canWrite||newRunBusy;
  if(newRunBusy)nb.textContent="Speichert den Run …";else if(nb.getAttribute("data-sure")!=="1")nb.textContent=newRunLabel(false);
  var left=routesLeft();$("runHint").textContent=state==="run"&&left>0?"Gewonnen ist der Run automatisch, sobald jede Route gespielt ist (noch "+left+(left===1?" Route":" Routen")+").":"";
  if(loaded&&routesLoaded){if(state==="won"&&lastRunState&&lastRunState!=="won")fireworks();lastRunState=state}
  var lost=state==="lost";$("runEnd").hidden=!lost;
  $("enders").querySelectorAll("button").forEach(function(b){var i=+b.getAttribute("data-p");b.querySelector(".en").textContent=pname(i);b.setAttribute("aria-pressed",String(!!(r.enders||{})[P[i]]))});
  fill($("runWhere"),r.where||"");fill($("runCause"),r.cause||"");
  var names=IDX.filter(function(i){return (r.enders||{})[P[i]]}).map(pname).join(" und "),line=$("runLine");
  if(lost)line.textContent=(names?"Run beendet von "+names:"Run verloren")+" "+tt("lost");
  else if(state==="won")line.textContent=tt("won");
  else line.textContent=tt("run");
}

export function renderAll(){renderGame();renderRun();renderTeam();renderCaps();renderWk();renderTally();renderStats();renderList();if(ui.view==="all")renderAllView();renderAna();renderBk();checkMilestones()}

/* ---------- Backup-Erinnerung ---------- */
export var BK_DAYS=7, autoBk=null;   // autoBk: letztes automatisches Backup (GitHub Action, config.js autoBackupUrl)
export function ageOf(iso){var t=Date.parse(iso||"");return isNaN(t)?null:Math.floor((Date.now()-t)/864e5)}
export function ageText(iso){var a=ageOf(iso);return new Date(iso).toLocaleDateString("de-DE",{day:"numeric",month:"long",year:"numeric"})+(a===0?" (heute)":a===1?" (gestern)":" (vor "+a+" Tagen)")}
export function canon(x){if(Array.isArray(x))return "["+x.map(canon).join(",")+"]";
  if(x&&typeof x==="object")return "{"+Object.keys(x).sort().map(function(k){return JSON.stringify(k)+":"+canon(x[k])}).join(",")+"}";
  return JSON.stringify(x)}
export function dataKey(meta,routes,history){var m=clone(meta);delete m.backupAt;delete m.autoBackupAt;return canon({meta:m,routes:routes,history:history})}
export function autoBkCurrent(){   // entspricht das automatische Backup genau den aktuellen Daten?
  if(!autoBk)return false;var r={},h={};S.routes.forEach(function(v,id){r[id]=v});S.history.forEach(function(x){h[x.id]=x.data});
  return dataKey(dm(defMeta(),clone(autoBk.meta||{})),autoBk.routes||{},autoBk.history||{})===dataKey(S.meta,r,h);
}
export function loadAutoBackup(){
  var url=(window.SOULLINK_CONFIG||{}).autoBackupUrl;if(!url||mode!=="firebase")return;
  fetch(url,{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(o){if(o&&o.app==="soullink-bw"){autoBk=o;renderBk()}}).catch(function(){});
}
export function renderBk(){
  /* auto: letzte Prüfung des Auto-Backups (meta.autoBackupAt, schreibt tools/backup.py mit Dienstkonto) oder Stand von autoBackupUrl */
  var man=S.meta.backupAt||"",auto=S.meta.autoBackupAt||(autoBk?autoBk.exportedAt:""),last=$("bkLast"),warn=$("bkWarn");
  var parts=[];if(auto)parts.push("Automatisch: "+ageText(auto));if(man)parts.push("Von Hand: "+ageText(man));
  last.textContent=parts.length?"Letzte Sicherung. "+parts.join(" · "):"Noch keine Sicherung gemacht.";
  var ages=[ageOf(man),ageOf(auto)].filter(function(a){return a!==null}),age=ages.length?Math.min.apply(null,ages):null;
  var show=loaded&&routesLoaded&&canWrite&&backupAllowed()&&S.routes.size>0&&(age===null||age>=BK_DAYS)&&!autoBkCurrent();
  warn.hidden=!show;
  if(show)$("bkWarnT").textContent=age===null?"Es gibt noch keine Sicherung der Daten.":"Die letzte Sicherung ist "+age+" Tage alt.";
}
export function markBackup(){patchMeta({backupAt:new Date().toISOString()});renderBk()}

/* ---------- Neuer Run ---------- */
/* Erst wenn der alte Run in der Auswertung gespeichert ist, werden Routen und Zähler zurückgesetzt. Schlägt das Speichern
   fehl, bleibt alles stehen (sonst wäre der Run für immer aus der Auswertung verschwunden). */
export var newRunBusy=false;
export async function startNewRun(){
  if(!canWrite||!store||newRunBusy)return;
  var r=S.meta.run,c={alive:0,dead:0};S.routes.forEach(function(x){var s=status(x);if(s in c)c[s]++});
  var dead=sorted().filter(function(e){return isLost(status(e[1]))}).map(function(e){var x=e[1],st=status(x),mi=IDX.filter(function(i){return cellOf(x,i).st==="miss"});
    return {route:x.name||"",nick:nickOf(x),mons:IDX.map(function(i){return cellOf(x,i).sp}),killer:st==="miss"?(mi.length?mi[0]:-1):(typeof x.killer==="number"?x.killer:-1),deaths:clone(x.deaths||{}),cause:lossCause(x,st)}});
  var per={},tally={};for(var i=0;i<NP;i++){var lv=live(i);per[P[i]]={run:lv.run,death:lv.death,enc:lv.enc,miss:missLive(i)};tally[P[i]]={run:baseOf(i,"run")+lv.run,death:baseOf(i,"death")+lv.death,enc:baseOf(i,"enc")+lv.enc}}
  var nc=nextCap();
  var hist={no:+r.no||0,status:runState(),enders:clone(r.enders||{}),where:r.where||"",cause:r.cause||"",endedAt:new Date().toISOString(),badges:badgeCount(),lastCap:nc?nc.name:"alle",links:c.alive+c.dead,deadLinks:dead,perPlayer:per};
  if(S.meta.game)hist.game=S.meta.game;   // ohne gesetztes Spiel: Schwarz/Weiß (und alte Firestore-Regeln bleiben gültig)
  var hid="run"+hist.no+"-"+Date.now().toString(36);
  newRunBusy=true;renderRun();
  try{await store.set("history/"+hid,hist)}
  catch(e){newRunBusy=false;renderRun();saveFailed(e,"Run-Verlauf nicht gespeichert, nichts zurückgesetzt");return}
  newRunBusy=false;
  if(!S.history.some(function(h){return h.id===hid}))S.history.push({id:hid,data:hist});
  var next={tally:tally,run:{no:(+r.no||0)+1,status:"run",enders:NO_DEATHS(),where:"",cause:""}};
  var ng=S.meta.nextGame;
  if(ng&&GAMES.byId[ng]&&ng!==gameId()){patchMeta(next);switchGame(ng);return}
  var n=0;S.routes.forEach(function(x,id){var ec=EMPTY_CELLS();IDX.forEach(function(i){if(cellOf(x,i).lv)ec[P[i]].lv=0});
    patchRoute(id,{nick:"",team:false,cells:ec,killer:-1,cause:"",deaths:NO_DEATHS()},450+n*90);n++});
  var beat={};caps().forEach(function(cp){beat[cp.id]=false});next.caps={beaten:beat};
  patchMeta(next);
  ui.showAll=false;renderAll();
}

/* ---------- Eingaben ---------- */
export function rowsOf(t){var row=t.closest(".row");return row?row.getAttribute("data-id"):null}
export function onCellInput(t){
  var id=rowsOf(t);if(!id)return;var f=t.getAttribute("data-f"),r=S.routes.get(id),cell=t.closest(".cell");
  if(f==="name")patchRoute(id,{name:t.value});
  else if(f==="cause")patchRoute(id,{cause:t.value});
  else if(f==="rnick"){var nk=t.value.trim(),cs={};
    for(var k=0;k<NP;k++){var cc=cellOf(r,k);if(nk&&!cc.st&&status(r)!=="miss")cs[P[k]]={st:"alive"};else if(!nk&&cc.st==="alive"&&!cc.sp)cs[P[k]]={st:""}}
    patchRoute(id,{nick:t.value,cells:cs})}
  else if(cell){var pi=+cell.getAttribute("data-p"),p=P[pi],part={};part[p]={};part[p][f]=t.value;
    var cur=cellOf(r,pi),has=!!(t.value.trim()||nickOf(r).trim());
    if(!cur.st&&has)part[p].st=status(r)==="miss"?"dead":"alive";else if(cur.st==="alive"&&!has)part[p].st="";
    patchRoute(id,{cells:part})}
  var row=t.closest(".row");updateRow(row,id,Array.from(listEl.children).indexOf(row));renderStats();renderRun();renderTeam();if(wk.types.length)renderWk();
}
listEl.addEventListener("input",function(e){var t=e.target;onCellInput(t);if(t.getAttribute("data-f")==="sp")showPk(t)});
listEl.addEventListener("keydown",function(e){var t=e.target,f=t.getAttribute("data-f");
  if(f==="sp"){pkKeys(e,t);if(e.key==="Enter"){e.preventDefault();focusNext(t)}}
  else if(f==="rnick"&&e.key==="Enter"){e.preventDefault();var c0=t.closest(".row").querySelector(".cell .sp");if(c0)c0.focus()}});
/* Enter im Pokémon-Feld: Vorschlag übernehmen (pkKeys) und zum nächsten Spieler, nach dem letzten in die nächste sichtbare Route */
export function focusNext(t){
  var row=t.closest(".row"),sps=Array.prototype.slice.call(row.querySelectorAll(".cell .sp")),k=sps.indexOf(t);
  if(k>-1&&k<sps.length-1){sps[k+1].focus();return}
  for(var n=row.nextElementSibling;n;n=n.nextElementSibling){if(n.hidden)continue;var nx=n.querySelector(".cell .sp");if(nx){nx.focus();n.scrollIntoView({block:"nearest"});return}}
  t.blur()}
listEl.addEventListener("focusin",function(e){var cr=e.target.closest(".row.compact");if(cr&&!e.target.closest("button"))openRow(cr,e.target.closest(".cell"))});
listEl.addEventListener("focusout",function(e){var row=e.target.closest(".row");if(!row)return;
  setTimeout(function(){if(row.isConnected&&!row.contains(document.activeElement)){var id=row.getAttribute("data-id");updateRow(row,id,Array.from(listEl.children).indexOf(row))}},150)});
listEl.addEventListener("focusout",function(e){if(e.target===pkFor)setTimeout(function(){if(document.activeElement!==pkFor)closePk()},120)});
listEl.addEventListener("change",function(e){
  var t=e.target;if(t.getAttribute("data-f")!=="killer")return;patchRoute(rowsOf(t),{killer:+t.value});renderAll();
});
listEl.addEventListener("click",function(e){
  var cr=e.target.closest(".row.compact");if(cr&&!e.target.closest("button")){openRow(cr,e.target.closest(".cell"));return}
  /* aufgeklappte gespielte Route: Klick auf eine freie Stelle (kein Feld, kein Knopf, kein markierter Text) macht sie wieder schmal */
  var orw=e.target.closest(".row");
  if(orw&&!orw.querySelector(".xp").hidden&&!e.target.closest("input,select,textarea,button,label,a")&&!String(window.getSelection&&getSelection()||"")){closeRow(orw);return}
  var b=e.target.closest("button[data-act]");if(!b||b.disabled)return;var id=rowsOf(b),r=S.routes.get(id),act=b.getAttribute("data-act");
  if(act==="xp"){closeRow(b.closest(".row"));return}
  var st0=status(r),snap=act==="st"||act==="revive"?undoSnap(r):null;
  if(act==="evo"){
    var ec=b.closest(".cell"),ei=+ec.getAttribute("data-p"),inp=ec.querySelector(".sp"),opts=nextEvos(dexOf(cellOf(r,ei).sp));
    if(opts.length===1){inp.value=POKE[opts[0]-1];onCellInput(inp)}
    else if(opts.length){inp.focus();showPk(inp,opts.map(function(x){return {t:POKE[x-1],s:"#"+x+" · Entwicklung"}}))}
    return;
  }
  if(act==="st"){
    var ci=+b.closest(".cell").getAttribute("data-p"),v=b.getAttribute("data-v"),cur=cellOf(r,ci).st,cells={},extra={};
    var next=cur===v?"":v;cells[P[ci]]={st:next};
    if(next==="dead"){
      for(var i=0;i<NP;i++)if(i!==ci&&cellOf(r,i).st==="alive"){cells[P[i]]={st:"dead"}}
      extra.deaths={};extra.deaths[P[ci]]=true;
    }else if(next==="miss"){
      for(var m=0;m<NP;m++)if(m!==ci&&cellOf(r,m).st==="alive")cells[P[m]]={st:"dead"};
    }else{extra.deaths={};extra.deaths[P[ci]]=false;
      if(cur==="miss"&&!IDX.some(function(j){return j!==ci&&cellOf(r,j).st==="miss"}))
        for(var a=0;a<NP;a++)if(a!==ci&&cellOf(r,a).st==="dead"&&!(r.deaths||{})[P[a]])cells[P[a]]={st:"alive"};
    }
    patchRoute(id,dm({cells:cells},extra));
    if(status(r)!=="dead"&&(r.killer>-1||r.cause||deathNames(r)))patchRoute(id,{killer:-1,cause:"",deaths:NO_DEATHS()});
  }else if(act==="death"){
    var di=+b.getAttribute("data-p"),dd={};dd[P[di]]=!((r.deaths||{})[P[di]]);
    patchRoute(id,{deaths:dd});
  }else if(act==="revive"){
    var c2={};for(var k=0;k<NP;k++)if(cellOf(r,k).st==="dead")c2[P[k]]={st:"alive"};
    patchRoute(id,{cells:c2,killer:-1,cause:"",deaths:NO_DEATHS()});
  }else if(act==="team"){
    if(!r.team&&teamIds().length>=6)return;
    patchRoute(id,{team:!onTeam(r)});
  }else if(act==="rm"){
    if(b.getAttribute("data-sure")!=="1"){b.setAttribute("data-sure","1");b.textContent="Wirklich entfernen?";
      setTimeout(function(){b.removeAttribute("data-sure");b.textContent="Route entfernen"},6000);return}
    S.routes.delete(id);pend.delete(id);if(store)store.del("routes/"+id).catch(function(e){saveFailed(e,"Löschen fehlgeschlagen")});
  }
  renderAll();
  if(snap&&S.routes.has(id)&&status(r)!==st0&&(isLost(status(r))||isLost(st0)))offerUndo(id,r,snap,st0);
});
/* Rückgängig: Ein Fehltipp auf ✕ tötet sofort den ganzen Link. Nach jedem Statuswechsel einer Route bietet der Hinweis unten
   ein paar Sekunden lang „Rückgängig“ an; zurückgeschrieben werden Zustände, „Tod bei“, Encounter und Ursache. */
export function undoSnap(r){var c={};IDX.forEach(function(i){c[P[i]]={st:cellOf(r,i).st}});
  return {cells:c,deaths:dm(NO_DEATHS(),clone(r.deaths||{})),killer:typeof r.killer==="number"?r.killer:-1,cause:r.cause||""}}
export function offerUndo(id,r,snap,st0){
  toast((nickOf(r)||r.name||"Route")+": "+STC[status(r)],{label:"Rückgängig",fn:function(){
    if(!S.routes.has(id))return;patchRoute(id,snap);ui.open.add(id);renderAll();toast((nickOf(r)||r.name||"Route")+": wieder "+STC[st0])}})}
$("compBtn").addEventListener("click",function(){try{localStorage.setItem(COMPACT_KEY,compactOn()?"off":"on")}catch(e){}ui.open.clear();renderList()});
$("curBtn").addEventListener("click",function(){jumpCur(true)});
/* Taste / springt in die Routensuche (nicht in Eingabefeldern) */
document.addEventListener("keydown",function(e){if(e.key!=="/"||e.ctrlKey||e.metaKey||e.altKey)return;var t=e.target;
  if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;e.preventDefault();var q=$("q");q.focus();q.select()});
$("addBtn").addEventListener("click",function(){
  if(!canWrite||!store)return;
  var max=0;S.routes.forEach(function(r){if((r.order||0)>max)max=r.order||0});
  var id="c"+Date.now().toString(36),r={order:Math.floor(max)+1,name:"Neue Route",nick:"",custom:true,team:false,killer:-1,cause:"",deaths:NO_DEATHS(),cells:EMPTY_CELLS()};
  S.routes.set(id,r);setView("edit");renderAll();
  store.set("routes/"+id,r).catch(function(e){saveFailed(e,"Speichern fehlgeschlagen")});
  var row=rowEls.get(id);if(row){var inp=row.querySelector('[data-f="name"]');row.scrollIntoView({block:"center"});inp.focus();inp.select()}
});
export async function seedRoutes(){
  if(!canWrite||!store)return;$("seedBtn").disabled=true;
  var R=GAME().routes;
  for(var i=0;i<R.length;i++){var d=R[i],r=newRoute(d);
    S.routes.set(d.id,r);try{await store.set("routes/"+d.id,r)}catch(e){saveFailed(e,"Speichern fehlgeschlagen")}await sleep(40)}
  $("seedBtn").disabled=false;renderAll();
}
export function newRoute(d){var r={order:d.order,name:d.name,nick:"",custom:false,team:false,killer:-1,cause:"",deaths:NO_DEATHS(),cells:EMPTY_CELLS()};
  if(d.extra){r.extra=true;r.hint=d.hint||""}return r}
/* Spiel wechseln: Routen des neuen Spiels anlegen (gleiche IDs werden überschrieben), übrige Routen löschen,
   Level-Caps zurücksetzen (auch eigene Level, die IDs g1 … g8 usw. gelten in jedem Spiel). */
export function runEmpty(){var any=false;S.routes.forEach(function(r){if(nickOf(r))any=true;for(var i=0;i<NP;i++){var c=cellOf(r,i);if(c.st||c.sp)any=true}});return !any&&S.meta.run.status!=="lost"}
export async function switchGame(g){
  if(!canWrite||!store||!GAMES.byId[g])return;
  var c=S.meta.caps||{},beat={},lv={};
  Object.keys(c.beaten||{}).concat(GAME(g).caps.map(function(x){return x.id})).forEach(function(k){beat[k]=false});
  Object.keys(c.lv||{}).forEach(function(k){lv[k]=0});
  patchMeta({game:g,nextGame:"",caps:{beaten:beat,lv:lv}});
  var R=GAME(g).routes,keep={},old=Array.from(S.routes.keys());R.forEach(function(d){keep[d.id]=1});
  old.forEach(function(id){clearTimeout(timers.get(id));pend.delete(id);S.routes.delete(id)});
  var objs=R.map(function(d){var r=newRoute(d);S.routes.set(d.id,r);return r});   // eigene Kopie: ein Snapshot zwischendurch kann S.routes kurz ändern
  ui.showAll=false;renderAll();
  for(var i=0;i<R.length;i++){try{await store.set("routes/"+R[i].id,objs[i])}catch(e){saveFailed(e,"Speichern fehlgeschlagen")}await sleep(40)}
  for(var j=0;j<old.length;j++)if(!keep[old[j]]){try{await store.del("routes/"+old[j])}catch(e){saveFailed(e,"Löschen fehlgeschlagen")}await sleep(40)}
}
export function pickGame(g){
  if(!canWrite||!backupAllowed()||!GAMES.byId[g])return;
  if(g===gameId()){patchMeta({nextGame:""});renderGame();return}
  if(runEmpty()){switchGame(g);return}
  patchMeta({nextGame:g});renderGame();
}
export var gameSel=$("gameSel");
GAMES.list.forEach(function(g){gameSel.appendChild(el("option",{value:g.id,text:g.name+" ("+g.region+", Gen "+g.gen+")"}))});
gameSel.addEventListener("change",function(){pickGame(gameSel.value)});
$("anaGame").addEventListener("change",function(){ui.anaGame=this.value;renderAna()});
export function renderGame(){
  var g=GAME(),ng=S.meta.nextGame&&GAMES.byId[S.meta.nextGame]&&S.meta.nextGame!==gameId()?GAMES.byId[S.meta.nextGame]:null;
  document.title="Soul Link "+g.title;$("gameH").textContent=g.title;$("tagline").textContent=tt("tag");
  $("h-gr").textContent=tt("grH");   // Center: „Behandlung fehlgeschlagen“
  if(document.documentElement.getAttribute("data-game")!==g.id){document.documentElement.setAttribute("data-game",g.id);   // Spielfarben in css/style.css
    if(!TEST)try{localStorage.setItem("soullink-game",g.id)}catch(e){}}
  $("gameBox").hidden=!(canWrite&&backupAllowed());
  fill(gameSel,ng?ng.id:g.id);
  $("gameNote").textContent=ng?"Gilt ab dem nächsten Run („▶ Run … starten“). Bis dahin läuft "+g.name+".":"Wechsel gilt sofort, solange im Run nichts eingetragen ist, sonst ab dem nächsten Run. Routen und Level-Caps sind ein Vorschlag und lassen sich ändern.";
}
$("seedBtn").addEventListener("click",seedRoutes);
$("moreBtn").addEventListener("click",function(){ui.showAll=!ui.showAll;renderList()});
export function setView(v){ui.view=v;
  $("viewSeg").querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",String(x.getAttribute("data-v")===v))});
  listEl.hidden=v!=="edit";$("viewAll").hidden=v!=="all";$("listFoot").hidden=v!=="edit";
  renderList();if(v==="all")renderAllView();
}
$("viewSeg").addEventListener("click",function(e){var b=e.target.closest("button");if(b)setView(b.getAttribute("data-v"))});
$("filter").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;ui.filter=b.getAttribute("data-v");
  this.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});renderList();if(ui.view==="all")renderAllView()});
$("q").addEventListener("input",function(){ui.q=this.value;renderList();if(ui.view==="all")renderAllView()});
export function copyText(txt,note,onOk){
  function fail(){note.textContent="Kopieren blockiert, bitte Text manuell markieren";note.classList.add("err")}
  try{navigator.clipboard.writeText(txt).then(function(){note.classList.remove("err");note.textContent="Kopiert ✧";if(onOk)onOk()},fail)}catch(e){fail()}
  setTimeout(function(){note.textContent=""},3500);
}
$("copyBtn").addEventListener("click",function(){copyText(allText(),$("copyNote"))});
$("players").addEventListener("input",function(e){var t=e.target,i=t.getAttribute("data-i");if(i===null)return;
  var part={players:{}};part.players[P[+i]]={name:t.value};patchMeta(part);
  renderRun();renderTally();renderAna();for(var g=0;g<NP;g++)$("gh"+g).textContent=pname(g);
  rowEls.forEach(function(row,id){updateRow(row,id,Array.from(listEl.children).indexOf(row))});
  if(ui.view==="all")renderAllView()});
$("runWhere").addEventListener("input",function(){patchMeta({run:{where:this.value}})});
$("runCause").addEventListener("input",function(){patchMeta({run:{cause:this.value}})});
$("runSeg").addEventListener("click",function(e){var b=e.target.closest("button");if(!b||b.disabled||!canWrite)return;
  var v=b.getAttribute("data-v");if(v==="won"&&!backupAllowed())return;
  if(S.meta.run.status===v||(v==="run"&&runState()==="run"))return;
  patchMeta({run:{status:v}});renderAll();
  if(v==="lost"){var w=$("enders").querySelector("button");if(w)w.focus()}});

$("enders").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var i=+b.getAttribute("data-p"),part={run:{enders:{}}};part.run.enders[P[i]]=!(S.meta.run.enders||{})[P[i]];patchMeta(part);renderAll()});
$("runNoM").addEventListener("click",function(){setRunNo((+S.meta.run.no||1)-1)});
$("runNoP").addEventListener("click",function(){setRunNo((+S.meta.run.no||0)+1)});
$("runNo").addEventListener("change",function(){var v=parseInt(this.value,10);if(isNaN(v)||v<1){renderRun();return}setRunNo(v)});
$("tally").addEventListener("click",function(e){var b=e.target.closest("button.stp");if(!b)return;var i=+b.getAttribute("data-p"),k=b.getAttribute("data-t");setTotal(i,k,totalOf(i,k)+(+b.getAttribute("data-d")))});
$("tally").addEventListener("change",function(e){var t=e.target;if(t.tagName!=="INPUT")return;var v=parseInt(t.value,10),i=+t.getAttribute("data-p"),k=t.getAttribute("data-t");if(isNaN(v)||v<0){renderTally();return}setTotal(i,k,v)});
$("caps").addEventListener("click",function(e){var b=e.target.closest(".tick");if(!b)return;var id=b.getAttribute("data-id"),part={caps:{beaten:{}}};
  part.caps.beaten[id]=!((S.meta.caps||{}).beaten||{})[id];patchMeta(part);renderCaps()});
$("caps").addEventListener("change",function(e){var t=e.target;if(t.tagName!=="INPUT")return;var v=parseInt(t.value,10),id=t.getAttribute("data-id");
  if(isNaN(v)||v<1){renderCaps();return}var part={caps:{lv:{}}};part.caps.lv[id]=v;patchMeta(part);renderCaps()});
export var nrTimer;
export function newRunLabel(sure){var ng=S.meta.nextGame&&GAMES.byId[S.meta.nextGame]&&S.meta.nextGame!==gameId()?GAMES.byId[S.meta.nextGame]:null;
  return (sure?"Wirklich? ":"▶ ")+"Run "+((+S.meta.run.no||0)+1)+(ng?" in "+ng.title:"")+" starten"}
$("newRun").addEventListener("click",function(){
  var b=this;if(b.disabled)return;
  if(b.getAttribute("data-sure")!=="1"){b.setAttribute("data-sure","1");b.textContent=newRunLabel(true);clearTimeout(nrTimer);nrTimer=setTimeout(function(){b.removeAttribute("data-sure");b.textContent=newRunLabel(false)},6000);return}
  clearTimeout(nrTimer);b.removeAttribute("data-sure");startNewRun();
});

/* ---------- Backup ---------- */
export function exportData(){var o={app:"soullink-bw",version:2,exportedAt:new Date().toISOString(),meta:clone(S.meta),routes:{},history:{}};
  S.routes.forEach(function(r,id){o.routes[id]=clone(r)});S.history.forEach(function(h){o.history[h.id]=clone(h.data)});return JSON.stringify(o)}
export async function importData(txt){
  var o=JSON.parse(txt);if(!o||o.app!=="soullink-bw"||!o.meta||!o.routes)throw new Error("Das ist kein Soul-Link-Backup.");
  await store.set("meta/main",dm(defMeta(),o.meta));
  var ids=Object.keys(o.routes);
  for(var i=0;i<ids.length;i++){await store.set("routes/"+ids[i],o.routes[ids[i]]);await sleep(40)}
  var old=Array.from(S.routes.keys());for(var j=0;j<old.length;j++)if(!o.routes[old[j]]){await store.del("routes/"+old[j]);await sleep(40)}
  var hs=Object.keys(o.history||{});for(var h=0;h<hs.length;h++){await store.set("history/"+hs[h],o.history[hs[h]]);await sleep(40)}
  return ids.length;
}
$("bkCopy").addEventListener("click",function(){copyText(exportData(),$("bkS1"),markBackup)});
$("bkDl").addEventListener("click",function(){var a=el("a",{href:URL.createObjectURL(new Blob([exportData()],{type:"application/json"})),download:"soullink-backup-run"+S.meta.run.no+".json"});document.body.appendChild(a);a.click();a.remove();markBackup()});
$("bkWarnGo").addEventListener("click",function(){var box=$("bkBox");box.open=true;box.scrollIntoView({behavior:"smooth",block:"start"});($("bkDl").hidden?$("bkCopy"):$("bkDl")).focus({preventScroll:true})});
$("bkFile").addEventListener("change",function(){var f=this.files&&this.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){$("bkIn").value=String(rd.result||"")};rd.readAsText(f)});
export var bkTimer;
$("bkGo").addEventListener("click",async function(){
  var b=this,s=$("bkS2");s.classList.remove("err");
  if(!canWrite||!store){s.textContent="Speichern ist hier nicht möglich.";s.classList.add("err");return}
  var txt=$("bkIn").value.trim();if(!txt){s.textContent="Bitte zuerst ein Backup einfügen oder eine Datei wählen.";s.classList.add("err");return}
  try{var o=JSON.parse(txt);if(o.app!=="soullink-bw")throw 0}catch(e){s.textContent="Das ist kein gültiges Soul-Link-Backup.";s.classList.add("err");return}
  if(b.getAttribute("data-sure")!=="1"){b.setAttribute("data-sure","1");b.textContent="Wirklich ersetzen?";s.textContent="Backup von Run "+(o.meta&&o.meta.run?o.meta.run.no:"?")+" mit "+Object.keys(o.routes||{}).length+" Routen. Die aktuellen Daten werden ersetzt.";
    clearTimeout(bkTimer);bkTimer=setTimeout(function(){b.removeAttribute("data-sure");b.textContent="Backup einspielen"},8000);return}
  clearTimeout(bkTimer);b.removeAttribute("data-sure");b.textContent="Backup einspielen";b.disabled=true;s.textContent="Spiele ein …";
  try{var n=await importData(txt);s.textContent="Fertig: "+n+" Routen eingespielt ✧";$("bkIn").value=""}catch(e){s.textContent="Fehler: "+(e&&e.message?e.message:"Einspielen fehlgeschlagen");s.classList.add("err")}
  b.disabled=false;
});

/* ---------- Anmeldung und Rechte (nur Firebase-Modus) ----------
   Anzeigen nur nach Freigabe (setGate), lesen könnten die Firestore-Regeln aber noch jeden lassen. Schreiben darf, wer mit Google angemeldet ist und entweder Admin ist
   (config.js adminUid) oder dessen E-Mail in access/main steht. Backup und Freischaltung nur für den Admin.
   Die echte Prüfung machen die Firestore-Regeln; die Seite blendet nur passend ein und aus. */
export function backupAllowed(){return mode!=="firebase"||isAdmin}
/* Zugang: Im Firebase-Modus sehen nur der Admin und die unter „Schreibrechte“ eingetragenen Konten das Dashboard,
   alle anderen die Willkommensseite (#gate). Daten werden erst nach der Freigabe abonniert. */
export var subscribed=false;
export function setGate(st){   // st: "" = Dashboard zeigen, sonst "load" | "out" | "no"
  document.body.classList.toggle("gated",!!st);var g=$("gate");g.setAttribute("data-s",st||"");if(!st)return;
  var who=authUser?(authUser.email||authUser.displayName||""):"";
  $("gateT").textContent={load:"Einen Moment …",out:"Willkommen, Trainer!",no:"Kein Zugang"}[st];
  $("gateP").textContent={load:"Anmeldung wird geprüft.",out:"Dieses Dashboard ist nur für die Mitspieler dieses Soul Links. Meldet euch mit eurem Google-Konto an, um es zu sehen.",no:who+" ist nicht freigeschaltet. Melde dich mit dem Konto an, das der Admin eingetragen hat."}[st];
  if(st==="no"&&authUser&&!CFG0.adminUid)$("gateP").textContent="Noch kein Admin eingerichtet. Deine Firebase-UID: "+authUser.uid+" – trage sie mit „python tools/setup.py --admin "+authUser.uid+"“ ein und lade die Regeln neu hoch (siehe docs/INSTALLATION.md).";
  var b=$("gateBtn");b.hidden=st==="load";b.textContent=st==="no"?"Abmelden":"Mit Google anmelden";
  if(st!=="load")setSync("warn",st==="out"?"Nicht angemeldet":"Kein Zugang");
}
export function setCanWrite(v){
  if(canWrite===v)return;canWrite=v;document.body.classList.toggle("ro",!v);
  rowEls.forEach(function(row){row.remove()});rowEls.clear();   // Zeilen neu bauen, damit Felder (de)aktiviert werden
  renderAll();if(loaded)setSync("live",v?LIVE_LABEL:"Nur Lesen");
}
export function applyRole(){
  $("bkSec").hidden=!backupAllowed();
  $("accSec").hidden=!(mode==="firebase"&&isAdmin);
  applyThemeRole();
  renderBk();renderRun();renderGame();
}
export function renderAuth(){
  var box=$("auth"),t=$("authT"),b=$("authBtn");box.hidden=mode!=="firebase";if(box.hidden)return;
  if(!authKnown){t.textContent="";b.hidden=true;return}
  b.hidden=false;
  if(!authUser){t.textContent="";b.textContent="Mit Google anmelden";box.removeAttribute("data-s");return}
  var who=authUser.displayName||authUser.email||"Angemeldet";
  b.textContent="Abmelden";
  if(canWrite){t.textContent=who+(isAdmin?" (Admin)":"");box.setAttribute("data-s","ok")}
  else{t.textContent=(authUser.email||who)+" ist nicht freigeschaltet";box.setAttribute("data-s","no")}
}
export var accUnsub=null;
export function watchAccess(){
  if(accUnsub){accUnsub();accUnsub=null}
  if(!isAdmin)return;
  accUnsub=auth.access.watch(function(d){
    var ta=$("accEmails");if(document.activeElement!==ta)ta.value=((d&&d.emails)||[]).join("\n");
  },function(){$("accS").textContent="Freischaltungen konnten nicht geladen werden.";$("accS").classList.add("err")});
}
export async function onAuth(u){
  authUser=u;authKnown=true;var adminUid=(window.SOULLINK_CONFIG||{}).adminUid||"";
  isAdmin=!!(u&&adminUid&&u.uid===adminUid);
  var ok=false;
  if(u&&isAdmin)ok=true;
  else if(u){try{await auth.access.check();ok=true}catch(e){ok=false}}   // lesbar nur für Freigeschaltete
  if(!ok&&subscribed){location.reload();return}   // abgemeldet oder Zugang entzogen: Seite ohne geladene Daten neu aufbauen
  setCanWrite(ok);applyRole();renderAuth();watchAccess();
  setGate(ok?"":(u?"no":"out"));
  if(ok&&!subscribed)subscribe();
}
$("authBtn").addEventListener("click",function(){
  if(!auth)return;
  if(authUser){auth.signOut();return}
  auth.signIn().catch(function(e){var c=e&&e.code||"";
    if(c!=="auth/popup-closed-by-user"&&c!=="auth/cancelled-popup-request")setSync("warn","Anmeldung fehlgeschlagen")});
});
$("gateBtn").addEventListener("click",function(){$("authBtn").click()});
$("accSave").addEventListener("click",function(){
  var s=$("accS");s.classList.remove("err");
  var list=$("accEmails").value.split(/[\s,;]+/).map(function(x){return x.trim().toLowerCase()}).filter(Boolean);
  var bad=list.filter(function(x){return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)});
  if(bad.length){s.textContent="Keine gültige E-Mail: "+bad.join(", ");s.classList.add("err");return}
  list=list.filter(function(x,i){return list.indexOf(x)===i});
  if(list.length>10){s.textContent="Höchstens 10 Adressen.";s.classList.add("err");return}
  auth.access.save({emails:list})
    .then(function(){s.textContent="Gespeichert ✧ ("+list.length+" freigeschaltet)"},function(){s.textContent="Speichern fehlgeschlagen";s.classList.add("err")});
});

/* ---------- Theme-Umschalter (nur Admin) ---------- */
export function themeChoiceAllowed(){return mode==="firebase"?(authKnown&&isAdmin):true}
export function storedTheme(){try{return localStorage.getItem("soullink-theme")}catch(e){return null}}
export function applyThemeRole(){
  var ok=themeChoiceAllowed();$("themeSeg").hidden=!ok;
  if(mode==="firebase"&&!authKnown)return;   // Anmeldung noch offen: nichts umschalten, sonst flackert es beim Admin
  setTheme(ok?(storedTheme()||DEFAULT_THEME):DEFAULT_THEME,false);
}
/* „Nacht“ ist Pokédex dunkel (Pokédex-Regeln plus data-dark). Bewusst unabhängig vom Dunkelmodus des Geräts. */
export function setTheme(t,save){
  if(THEMES.indexOf(t)<0)t=DEFAULT_THEME;
  var root=document.documentElement;
  root.setAttribute("data-theme",t==="nacht"?"pokedex":t);
  root.toggleAttribute("data-dark",t==="nacht");
  if(save){try{localStorage.setItem("soullink-theme",t)}catch(e){}}
  $("themeSeg").querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-t")===t))});
  renderAll();
}
$("themeSeg").addEventListener("click",function(e){var b=e.target.closest("button");if(b&&themeChoiceAllowed())setTheme(b.getAttribute("data-t"),true)});
setTheme(document.documentElement.hasAttribute("data-dark")?"nacht":themeName(),false);

/* Level im Team speichern (bei „change“, also nach dem Tippen); danach Warnungen neu zeichnen, sobald man das Team verlässt. */
export function saveLv(id,pi,v){v=isNaN(v)||v<1?0:Math.min(100,v);var part={};part[P[pi]]={lv:v};patchRoute(id,{cells:part});return v}
$("team").addEventListener("change",function(e){var t=e.target;if(!t.classList.contains("tlvi")||!canWrite)return;
  saveLv(t.getAttribute("data-id"),+t.getAttribute("data-p"),parseInt(t.value,10));setTimeout(renderTeam,0)});
$("team").addEventListener("focusout",function(){setTimeout(renderTeam,0)});
/* Pfeil hoch/runter im Feld oder die Knöpfe −/+: Level um eins ändern und gleich speichern */
$("team").addEventListener("keydown",function(e){var t=e.target;if(!t.classList.contains("tlvi"))return;
  if(e.key==="Enter")t.blur();
  else if((e.key==="ArrowUp"||e.key==="ArrowDown")&&canWrite){e.preventDefault();
    t.value=String(saveLv(t.getAttribute("data-id"),+t.getAttribute("data-p"),(parseInt(t.value,10)||0)+(e.key==="ArrowUp"?1:-1))||"")}});
$("team").addEventListener("click",function(e){var b=e.target.closest(".tlvs");if(!b||b.disabled||!canWrite)return;
  var id=b.getAttribute("data-id"),pi=+b.getAttribute("data-p");saveLv(id,pi,cellOf(S.routes.get(id),pi).lv+(+b.getAttribute("data-d")));renderTeam()});

/* ---------- Start ---------- */
export var LIVE_LABEL="Live synchronisiert";
export function ready(fromCache){if(!fromCache){loaded=true;clearTimeout(tm);setSync(mode==="local"?"warn":"live",canWrite?LIVE_LABEL:"Nur Lesen");renderBk()}}
export function subscribe(){
  subscribed=true;tm=setTimeout(function(){if(!loaded)setSync("warn","Daten noch nicht erreichbar")},10000);
  var err=function(){setSync("warn","Verbindung getrennt")};
  store.watchDoc("meta/main",function(d,fc){
    /* Fremde Änderungen immer übernehmen, eigene noch nicht gespeicherte darüberlegen (statt das Update zu verwerfen). */
    if(d){var m=dm(defMeta(),clone(d));if(metaInflight)dm(m,clone(metaInflight));if(metaPend)dm(m,clone(metaPend));S.meta=m;renderAll()}
    ready(fc)},err);
  store.watchCol("routes",function(docs,fc){
    var ids={};
    /* Wie bei meta: Stand vom Server, darüber die eigenen Änderungen, die gerade gespeichert werden oder noch warten.
       Früher wurde eine Route mit eigener offener Änderung übersprungen, dann fehlten danach die Einträge der anderen. */
    docs.forEach(function(d){ids[d.id]=1;var r=clone(d.data);
      if(inflight.has(d.id))dm(r,clone(inflight.get(d.id)));if(pend.has(d.id))dm(r,clone(pend.get(d.id)));
      S.routes.set(d.id,r)});
    Array.from(S.routes.keys()).forEach(function(id){if(!ids[id]&&!pend.has(id))S.routes.delete(id)});
    if(!fc)routesLoaded=true;renderAll();ready(fc)},err);
  store.watchCol("history",function(docs){S.history=docs.map(function(d){return {id:d.id,data:clone(d.data)}});renderAna()},err);
}
renderAll();
export var tm=null;
(async function(){
  var CFG=window.SOULLINK_CONFIG||null;
  try{
    if(!TEST&&CFG&&CFG.firebase&&CFG.firebase.projectId&&CFG.firebase.projectId.indexOf("DEIN")!==0){
      mode="firebase";LIVE_LABEL="Live synchronisiert";
      var fb=await loadFirebase(CFG.firebase);store=fb.store;
      $("bkDl").hidden=false;
      setCanWrite(false);applyRole();renderAuth();setGate("load");   // bis die Anmeldung geklärt ist: Willkommensseite
      auth=fb;auth.onAuth(onAuth);
      loadAutoBackup();
    }else if(!TEST&&window.claude&&window.claude.use){
      mode="artifact";
      var user=await claude.use("user");
      if(user&&user.can){try{var w=await user.can("data.write");if(w===false)canWrite=false}catch(e){}}
      var db=await claude.use("db");
      if(!db){setSync("warn","Zum Speichern bitte in claude.ai anmelden");return}
      if(!canWrite)document.body.classList.add("ro");
      store=makeArtifactStore(db);
    }else{
      mode="local";LIVE_LABEL=TEST?"Testmodus":"Nur auf diesem Gerät gespeichert";store=makeLocalStore();$("bkDl").hidden=false;
    }
  }catch(e){mode="local";LIVE_LABEL="Online-Speicher nicht erreichbar, nur lokal";store=makeLocalStore();$("bkDl").hidden=false;setCanWrite(true);applyRole();renderAuth()}
  if(mode!=="firebase"){applyThemeRole();setGate("");subscribe()}   // lokal/Artifact: keine Anmeldung; Firebase abonniert erst in onAuth()
})();
