// Schwächen-Karte: Typentabelle je Generation, Gegner wählen, passende Team-Pokémon.
import {GAME,IDX,MARK,NP} from "./state.js?v=202612052014";
import {$,el} from "./util.js?v=202612052014";
import {cellOf,isLost,nickOf,pname,sorted,status} from "./app.js?v=202612052014";
import {closePk,inGame,norm,NORM,pkFor,pkKeys,pokeHits,showPk} from "./search.js?v=202612052014";
/* ---------- Schwächen-Karte ----------
   Gegner wählen (Pokémon samt Regionalformen oder ein bis zwei Typen). Gezeigt wird, welche Angriffstypen wie stark wirken,
   wogegen die Typen des Gegners stark sind und wie die lebenden Pokémon des Runs dagegen stehen. Die Typentabelle richtet sich
   nach der Generation des gewählten Spiels (Gen 1 ohne Unlicht, Stahl, Fee und mit den alten Ausnahmen, Gen 2 bis 5 ohne Fee).
   Reiner Anzeige-Zustand, nichts davon wird gespeichert. Typen der Pokémon stehen in js/types.js. */
export var TYPES=["Normal","Feuer","Wasser","Pflanze","Elektro","Eis","Kampf","Gift","Boden","Flug","Psycho","Käfer","Gestein","Geist","Drache","Unlicht","Stahl","Fee"];
export var TY_AB=["Nor","Feu","Was","Pfl","Ele","Eis","Kam","Gif","Bod","Flu","Psy","Käf","Ges","Gei","Dra","Unl","Sta","Fee"];
export var TY_LT=[0,3,4,5,8,9,11,12,16,17];   // helle Typfarben bekommen dunkle Schrift
/* Je Angriffstyp: [sehr effektiv, nicht sehr effektiv, wirkungslos] gegen diese Typen, Stand ab Gen 6 */
export var EFF=[[[],[12,16],[13]],[[3,5,11,16],[1,2,12,14]],[[1,8,12],[2,3,14]],[[2,8,12],[1,3,7,9,11,14,16]],[[2,9],[3,4,14],[8]],[[3,8,9,14],[1,2,5,16]],
  [[0,5,12,15,16],[7,9,10,11,17],[13]],[[3,17],[7,8,12,13],[16]],[[1,4,7,12,16],[3,11],[9]],[[3,6,11],[4,12,16]],[[6,7],[10,16],[15]],
  [[3,10,15],[1,6,7,9,13,16,17]],[[1,5,9,11],[6,8,16]],[[10,13],[15],[0]],[[14],[16],[17]],[[10,13],[6,15,17]],[[5,12,17],[1,2,4,16]],[[6,14,15],[1,7,16]]];
export var chartCache={};
export function tyGen(){return GAME().gen||5}
export function tyEra(g){return g<=1?1:g<=5?2:6}
export function tyCount(g){return [0,15,17,0,0,0,18][tyEra(g)]}
export function chart(g){var e=tyEra(g);if(chartCache[e])return chartCache[e];
  var m=TYPES.map(function(_,a){var row=TYPES.map(function(){return 1});
    EFF[a][0].forEach(function(d){row[d]=2});EFF[a][1].forEach(function(d){row[d]=0.5});(EFF[a][2]||[]).forEach(function(d){row[d]=0});return row});
  if(e<6){m[13][16]=0.5;m[15][16]=0.5}                                   // bis Gen 5: Stahl widersteht Geist und Unlicht
  if(e===1){m[13][10]=0;m[11][7]=2;m[7][11]=2;m[5][1]=1}                 // Gen 1: Geist trifft Psycho nicht, Käfer/Gift gegenseitig stark, Eis neutral gegen Feuer
  return chartCache[e]=m}
export function mult(m,a,defs){return defs.reduce(function(x,d){return x*m[a][d]},1)}
export function decTypes(s){var o=[s.charCodeAt(0)-97];if(s.charAt(1)!=="-")o.push(s.charCodeAt(1)-97);return o}
export function monTypes(dex,g){var best=null;
  POKE_TYPES_PAST.forEach(function(p){if(p[0]===dex&&g<=p[1]&&(!best||p[1]<best[1]))best=p});
  return decTypes(best?best[2]:POKE_TYPES.substr((dex-1)*2,2))}
export var FORMS=POKE_FORMS.map(function(f){var b=POKE[f[0]-1];return {t:f[1]+"-"+b+(f[3]?" ("+f[3]+")":""),s:"#"+String(f[0]).padStart(3,"0"),dex:f[0],gen:f[2],ty:decTypes(f[4]),n1:norm(f[1]+b+f[3]),n2:norm(b+f[1]+f[3])}});
export function formsOn(){var g=tyGen();return FORMS.filter(function(f){return g>=f.gen&&inGame(f.dex-1)})}
export function typesOfName(name){var n=norm(name||"");if(!n)return null;
  var f=formsOn().filter(function(x){return x.n1===n||x.n2===n})[0];if(f)return f.ty;
  var i=NORM.indexOf(n);return i>-1&&inGame(i)?monTypes(i+1,tyGen()):null}
export function wkSearch(q){var n=norm(q);if(!n)return [];var on=formsOn(),out=[],seen={};
  function add(h){if(!seen[h.t]){seen[h.t]=1;out.push(h)}}
  on.forEach(function(f){if(f.n1.indexOf(n)===0)add(f)});                 // „Alola…“ zuerst die Formen
  pokeHits(q).forEach(function(h){add(h);on.forEach(function(f){if(f.dex===h.dex)add(f)})});
  return out.slice(0,10)}
export var wk={label:"",dex:0,form:false,types:[]};
export function fmtX(x){return x===0?"0×":x===0.25?"¼×":x===0.5?"½×":x+"×"}
export function tyBadge(t,sm){return el("span",{class:"ty"+(TY_LT.indexOf(t)>-1?" lt":"")+(sm?" sm":""),style:"--tyc:var(--ty"+t+")",text:TYPES[t]})}
export function tyList(ts,sm){return el("div",{class:"tys"},ts.map(function(t){return tyBadge(t,sm)}))}
export function wkScore(m,own){
  return {atk:Math.max.apply(null,own.map(function(a){return mult(m,a,wk.types)})),   // beste eigene Typ-Attacke gegen den Gegner
          def:Math.max.apply(null,wk.types.map(function(t){return mult(m,t,own)}))}}  // härtester Treffer vom Typ des Gegners
export function wkVal(sc){return sc.atk/Math.max(sc.def,0.125)}
export function renderWk(){
  var g=tyGen(),n=tyCount(g),m=chart(g);
  if(wk.dex&&!wk.form)wk.types=monTypes(wk.dex,g);
  wk.types=wk.types.filter(function(t){return t<n});
  var box=$("wkTypes");
  if(box.children.length!==n){box.textContent="";for(var t=0;t<n;t++)box.appendChild(el("button",{type:"button",class:"ty tyb"+(TY_LT.indexOf(t)>-1?" lt":""),style:"--tyc:var(--ty"+t+")","data-ty":String(t),"aria-pressed":"false",text:TYPES[t]}))}
  Array.prototype.forEach.call(box.children,function(b){b.setAttribute("aria-pressed",String(wk.types.indexOf(+b.getAttribute("data-ty"))>-1))});
  $("wkClear").hidden=!(wk.types.length||$("wkQ").value);
  var e=tyEra(g);
  $("wkGen").textContent="Typentabelle "+(e===1?"Gen 1":e===2?"Gen 2 bis 5":"ab Gen 6")+" für "+GAME().title+(e===1?": ohne Unlicht, Stahl und Fee, Geist wirkt nicht gegen Psycho.":e===2?": noch ohne Fee.":".");
  renderWkChart(m,n);
  var out=$("wkOut");out.textContent="";
  if(!wk.types.length){out.appendChild(el("p",{class:"empty2",text:"Wähle links einen Gegner. Dann siehst du, womit ihr angreifen solltet, was der Gegner hart trifft und welche eurer Pokémon gut dagegen stehen."}));return}
  out.appendChild(el("div",{class:"wk-h"},[el("b",{text:wk.label||"Gegner"}),tyList(wk.types)]));
  var all=[];for(var a=0;a<n;a++)all.push(a);
  // Angreifen mit …
  var b1=el("div",{class:"wk-b"},[el("h3",{text:"Angreifen mit"})]),neu=0;
  [[4,"sehr effektiv"],[2,"effektiv"],[0.5,"schwach"],[0.25,"sehr schwach"],[0,"wirkungslos"]].forEach(function(x){
    var ts=all.filter(function(a){return mult(m,a,wk.types)===x[0]});if(!ts.length)return;
    b1.appendChild(el("div",{class:"wk-r","data-x":String(x[0])},[el("div",{class:"wk-x"},[el("b",{text:fmtX(x[0])}),el("small",{text:x[1]})]),tyList(ts)]))});
  all.forEach(function(a){if(mult(m,a,wk.types)===1)neu++});
  if(neu)b1.appendChild(el("p",{class:"note",text:"Alle anderen "+neu+" Typen treffen normal (1×)."}));
  out.appendChild(b1);
  // Der Gegner trifft hart mit …
  var b2=el("div",{class:"wk-b"},[el("h3",{text:"Der Gegner trifft hart"})]);
  wk.types.forEach(function(t){var ts=all.filter(function(d){return m[t][d]===2});
    b2.appendChild(el("div",{class:"wk-r"},[el("div",{class:"wk-x"},[tyBadge(t),el("small",{text:"stark gegen"})]),ts.length?tyList(ts):el("span",{class:"sm2",text:"keinen Typ"})]))});
  var tough=all.filter(function(d){return wk.types.every(function(t){return m[t][d]<=0.5})});
  if(tough.length)b2.appendChild(el("div",{class:"wk-r","data-x":"tough"},[el("div",{class:"wk-x"},[el("b",{text:"Hält aus"}),el("small",{text:"alle seine Typen"})]),tyList(tough)]));
  out.appendChild(b2);
  renderWkTeam(out,m);
}
export function renderWkTeam(out,m){
  var rows=[];
  sorted().forEach(function(e){var r=e[1];if(isLost(status(r)))return;var mons=[],any=false;
    for(var i=0;i<NP;i++){var c=cellOf(r,i),ty=c.st==="alive"?typesOfName(c.sp):null;
      mons.push(c.st!=="alive"?null:{sp:c.sp,ty:ty,sc:ty?wkScore(m,ty):null});if(ty)any=true}
    if(any)rows.push({r:r,mons:mons})});
  var b=el("div",{class:"wk-b"},[el("h3",{text:"Euer Team"})]);out.appendChild(b);
  if(!rows.length){b.appendChild(el("p",{class:"empty2",text:"Sobald lebende Pokémon in den Routen stehen, siehst du hier, wer gegen diesen Gegner gut steht."}));return}
  var best=IDX.map(function(i){var v=0;rows.forEach(function(x){var q=x.mons[i];if(q&&q.sc)v=Math.max(v,wkVal(q.sc))});return v});
  var hr=el("tr",null,[el("th",{text:"Link"})]);IDX.forEach(function(i){hr.appendChild(el("th",{class:"pk"+i,text:MARK[i]+" "+pname(i)}))});
  var body=el("tbody");
  rows.forEach(function(x){var tr=el("tr",null,[el("td",{class:"k",text:nickOf(x.r)||x.r.name||""})]);
    x.mons.forEach(function(q,i){var td=el("td");tr.appendChild(td);if(!q)return;
      td.appendChild(el("span",{class:"wk-mon",text:q.sp||"gefangen"}));
      if(!q.sc){td.appendChild(el("small",{class:"sm2",text:q.sp?"Typ unbekannt":""}));return}
      td.appendChild(tyList(q.ty,true));
      td.appendChild(el("div",{class:"wk-sc"},[
        el("span",{class:q.sc.atk>=2?"good":q.sc.atk<1?"bad":"",text:"trifft "+fmtX(q.sc.atk)}),
        el("span",{class:q.sc.def<=0.5?"good":q.sc.def>=2?"bad":"",text:"kassiert "+fmtX(q.sc.def)})]));
      if(best[i]>1&&wkVal(q.sc)===best[i]){td.className="best";td.appendChild(el("span",{class:"wk-tip",text:"Tipp"}))}})
    body.appendChild(tr)});
  b.appendChild(el("div",{class:"tw0"},[el("table",{class:"mini wk-tt"},[el("thead",null,[hr]),body])]));
  b.appendChild(el("p",{class:"note",text:"trifft = stärkste Attacke vom eigenen Typ, kassiert = härtester Treffer vom Typ des Gegners. Tipp = bester Konter je Spieler. Fähigkeiten (z. B. Schwebe), Items und Attacken anderer Typen sind nicht eingerechnet."}));
}
export function renderWkChart(m,n){
  var box=$("wkChart");box.textContent="";var on=function(d){return wk.types.indexOf(d)>-1};
  var hr=el("tr",null,[el("th",{class:"c0",text:"Angriff ↓ · Ziel →"})]);
  for(var d=0;d<n;d++)hr.appendChild(el("th",{class:"ty-h"+(TY_LT.indexOf(d)>-1?" lt":"")+(on(d)?" on":""),style:"--tyc:var(--ty"+d+")",title:TYPES[d],text:TY_AB[d]}));
  var body=el("tbody");
  for(var a=0;a<n;a++){var tr=el("tr",null,[el("th",{class:"ty-r"+(TY_LT.indexOf(a)>-1?" lt":""),style:"--tyc:var(--ty"+a+")",text:TYPES[a]})]);
    for(d=0;d<n;d++){var x=m[a][d];tr.appendChild(el("td",{"data-x":String(x),class:on(d)?"on":"",title:TYPES[a]+" gegen "+TYPES[d]+": "+fmtX(x),text:x===1?"":fmtX(x).replace("×","")}))}
    body.appendChild(tr)}
  box.appendChild(el("table",{class:"mini tychart"},[el("thead",null,[hr]),body]));
}
export function wkPick(h){wk={label:h.t,dex:h.dex,form:!!h.ty,types:h.ty?h.ty.slice():monTypes(h.dex,tyGen())};renderWk()}
export function wkReset(){wk={label:"",dex:0,form:false,types:[]};$("wkQ").value="";closePk();renderWk()}
export var wkQ=$("wkQ");
wkQ.addEventListener("input",function(){var v=wkQ.value,res=wkSearch(v),nv=norm(v);showPk(wkQ,res);
  var hit=res.filter(function(h){return norm(h.t)===nv||h.n1===nv||h.n2===nv})[0];
  if(hit)wkPick(hit);else if(!v.trim()&&wk.label){wk={label:"",dex:0,form:false,types:[]};renderWk()}else $("wkClear").hidden=!(wk.types.length||v)});
wkQ.addEventListener("keydown",function(e){pkKeys(e,wkQ,function(){return wkSearch(wkQ.value)})});
wkQ.addEventListener("focusout",function(){setTimeout(function(){if(document.activeElement!==wkQ&&pkFor===wkQ)closePk()},120)});
$("wkClear").addEventListener("click",wkReset);
$("wkTypes").addEventListener("click",function(e){var b=e.target.closest(".tyb");if(!b)return;var t=+b.getAttribute("data-ty");
  if(wk.label){wk={label:"",dex:0,form:false,types:[t]};wkQ.value=""}
  else{var k=wk.types.indexOf(t);if(k>-1)wk.types.splice(k,1);else if(wk.types.length<2)wk.types.push(t);else wk.types[1]=t}
  renderWk()});
