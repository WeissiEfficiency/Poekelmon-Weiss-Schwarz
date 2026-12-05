// Befehlsleiste (Strg+K oder Knopf „Befehle“): zu einer Route oder einem Bereich springen, einen Tod eintragen,
// Ansicht und Deko umschalten. Ein <dialog> mit showModal(): liegt über allem, Esc schließt, der Fokus bleibt darin.
import {IDX} from "./state.js?v=202612052038";
import {$,el} from "./util.js?v=202612052038";
import {canWrite,cellOf,jumpCur,nickOf,openRow,pname,renderList,setView,sorted,status,ui} from "./app.js?v=202612052038";
import {norm} from "./search.js?v=202612052038";

var dlg=el("dialog",{class:"cmdk","aria-label":"Befehlsleiste"});
var inp=el("input",{type:"text",class:"cmdq",placeholder:"Route, Bereich oder Befehl … (z. B. „tod route 6“)","aria-label":"Befehl suchen",
  role:"combobox","aria-expanded":"true","aria-controls":"cmdList",autocomplete:"off"});
var list=el("ul",{id:"cmdList",class:"cmdl",role:"listbox"});
dlg.appendChild(inp);dlg.appendChild(list);
dlg.appendChild(el("p",{class:"cmdh",text:"↑ ↓ wählen · Enter ausführen · Esc schließen"}));
document.body.appendChild(dlg);
var items=[],shown=[],act=0;

function unfold(sec){if(sec&&sec.classList.contains("folded")){var h=sec.querySelector(".sec-h > h2");if(h)h.click()}}
/* Route sichtbar machen: Bearbeiten-Ansicht, Filter und Suche zurücksetzen, falls die Zeile sonst ausgeblendet wäre */
function rowFor(id){
  if(ui.view!=="edit")setView("edit");
  unfold($("h-rt").closest("section"));
  var row=document.querySelector('article.row[data-id="'+id+'"]');
  if(!row||row.hidden){var all=$("filter").querySelector('[data-v="all"]');if(all&&ui.filter!=="all")all.click();
    var q=$("q");if(q.value){q.value="";ui.q=""}ui.showAll=true;renderList();row=document.querySelector('article.row[data-id="'+id+'"]')}
  return row}
function goRoute(id){var row=rowFor(id);if(!row)return;row.scrollIntoView({block:"center"});
  if(row.classList.contains("compact"))openRow(row);
  else{var f=Array.prototype.slice.call(row.querySelectorAll(".cell .sp")).filter(function(x){return !x.value})[0]||row.querySelector(".cell .sp");if(f)f.focus({preventScroll:true})}}
function killCell(id,i){var row=rowFor(id);if(!row)return;
  var b=row.querySelector('.cell[data-p="'+i+'"] button[data-act="st"][data-v="dead"]');if(b)b.click();
  row=document.querySelector('article.row[data-id="'+id+'"]');if(row)row.scrollIntoView({block:"center"})}
function btn(id){var b=$(id);return b&&!b.hidden?b:null}

function build(){
  var out=[];
  var cb=btn("curBtn");if(cb)out.push({t:"⤵ Aktuelle Route",k:"weiter naechste",fn:function(){jumpCur(true)}});
  sorted().forEach(function(e,k){var id=e[0],r=e[1],st=status(r);
    out.push({t:"Route: "+(r.name||"Route "+(k+1)),s:{open:"offen",part:"teilweise",alive:"lebt",dead:"tot",miss:"verpasst"}[st]||"",k:"route gehe",fn:function(){goRoute(id)}})});
  if(canWrite)sorted().forEach(function(e){var id=e[0],r=e[1];
    IDX.forEach(function(i){var c=cellOf(r,i);if(c.st!=="alive")return;
      out.push({t:"✕ Tod: "+(r.name||"Route")+" · "+pname(i),s:c.sp||"",k:"tod gestorben "+nickOf(r),fn:function(){killCell(id,i)}})})});
  document.querySelectorAll("main > section > .sec-h > h2[id]").forEach(function(h){var sec=h.closest("section");if(sec.hidden)return;
    out.push({t:"Bereich: "+h.textContent.replace(/[⠿▾▸]/g,"").trim(),k:"bereich abschnitt",fn:function(){unfold(sec);sec.scrollIntoView({block:"start"})}})});
  out.push({t:"🔍 Pokémon, Route oder Spitzname suchen",k:"suche filter",fn:function(){setView("edit");var q=$("q");q.focus();q.select()}});
  out.push({t:"Schwächen-Karte: Gegner wählen",k:"typ schwaeche gegner",fn:function(){var w=$("wkQ");if(!w)return;unfold(w.closest("section"));w.scrollIntoView({block:"center"});w.focus()}});
  out.push({t:ui.view==="all"?"Ansicht: Bearbeiten":"Ansicht: Gesamtliste",k:"ansicht liste tabelle",fn:function(){setView(ui.view==="all"?"edit":"all")}});
  [["compBtn","Kompakte Routen an/aus","kompakt schmal"],["walkBtn","Deko an/aus","wanderer deko schnee hintergrund"],["soundBtn","Töne an/aus","ton sound"]].forEach(function(x){
    var b=btn(x[0]);if(b)out.push({t:x[1],k:x[2],fn:function(){b.click()}})});
  return out.map(function(it){it.n=norm(it.t+" "+(it.s||"")+" "+it.k);return it})}

function draw(){
  var words=inp.value.split(/\s+/).map(norm).filter(Boolean);
  shown=items.filter(function(it){return words.every(function(w){return it.n.indexOf(w)>-1})}).slice(0,60);
  if(act>=shown.length)act=Math.max(0,shown.length-1);
  list.textContent="";
  if(!shown.length){list.appendChild(el("li",{class:"cmde",text:"Nichts gefunden."}));inp.removeAttribute("aria-activedescendant");return}
  shown.forEach(function(it,k){list.appendChild(el("li",{id:"cmd"+k,role:"option","aria-selected":String(k===act),"data-k":String(k)},
    [el("span",{text:it.t})].concat(it.s?[el("small",{text:it.s})]:[])))});
  inp.setAttribute("aria-activedescendant","cmd"+act);
  var a=list.children[act];if(a&&a.scrollIntoView)a.scrollIntoView({block:"nearest"});
}
function run(k){var it=shown[k];if(!it)return;dlg.close();it.fn()}
export function openPalette(){if(dlg.open)return;items=build();act=0;inp.value="";draw();dlg.showModal();inp.focus()}

inp.addEventListener("input",function(){act=0;draw()});
inp.addEventListener("keydown",function(e){
  if(e.key==="ArrowDown"){act=Math.min(shown.length-1,act+1);draw();e.preventDefault()}
  else if(e.key==="ArrowUp"){act=Math.max(0,act-1);draw();e.preventDefault()}
  else if(e.key==="Enter"){e.preventDefault();run(act)}});
list.addEventListener("click",function(e){var li=e.target.closest("li[data-k]");if(li)run(+li.getAttribute("data-k"))});
dlg.addEventListener("click",function(e){if(e.target===dlg)dlg.close()});   // Klick neben die Leiste schließt
document.addEventListener("keydown",function(e){
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.key==="k"||e.key==="K")){e.preventDefault();if(dlg.open)dlg.close();else openPalette()}});
var cmdBtn=$("cmdBtn");if(cmdBtn)cmdBtn.addEventListener("click",openPalette);
