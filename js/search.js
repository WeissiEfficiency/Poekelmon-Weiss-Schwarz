// Pokémon-Suche, Sprites, Shinys, Entwicklungen und die Vorschlagsliste unter den Eingabefeldern.
import {GAME} from "./state.js?v=202612052014";
import {el} from "./util.js?v=202612052014";
import {onCellInput} from "./app.js?v=202612052014";
import {FORMS,wkPick} from "./weak.js?v=202612052014";
import {shinySeen} from "./eggs.js?v=202612052014";
/* ---------- Pokémon-Suche ---------- */
export function norm(s){return String(s).toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/♀/g,"w").replace(/♂/g,"m").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]/g,"")}
export function simp(s){return s.replace(/ph/g,"f").replace(/th/g,"t").replace(/ck/g,"k").replace(/c/g,"k").replace(/qu/g,"kw").replace(/y/g,"i").replace(/v/g,"f").replace(/z/g,"s").replace(/x/g,"ks").replace(/h/g,"").replace(/(.)\1+/g,"$1")}
export var NORM=POKE.map(norm), SIMP=NORM.map(simp);
/* Entwicklungsreihen aus js/evo.js (Dupe-Hinweis); Typen kommen über typesOfName() der Schwächen-Karte (js/types.js). */
export var EVO=typeof POKE_CHAIN!=="undefined"?POKE_CHAIN:null;
export var SPRITE_URL="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/";
export var SPRITE_URL_NEW="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
export function dexOf(name){var n=norm(name||"");if(!n)return 0;var i=NORM.indexOf(n);if(i>-1)return i+1;   // Regionalformen (z. B. Alola-Vulpix) zählen als Grundform
  var f=FORMS.filter(function(x){return x.n1===n||x.n2===n})[0];return f?f.dex:0}
export function spriteUrl(d,shiny){return (d<=649?SPRITE_URL:SPRITE_URL_NEW)+(shiny?"shiny/":"")+d+".png"}   // Schwarz/Weiß bis #649, danach Standard-Sprites
export function walkUrl(d,shiny){return d<=649?SPRITE_URL+"animated/"+(shiny?"shiny/":"")+d+".gif":spriteUrl(d,shiny)}   // animiert gibt es nur bis #649
/* Shiny: Wie in Gen 5 ist jedes angezeigte Pokémon mit 1 zu 8192 schillernd. Gewürfelt wird einmal pro Seitenaufruf
   und Route/Spieler/Pokémon (Schlüssel aus shinyKey), damit nichts flackert und Zelle, Team-Karte und Wanderer gleich
   aussehen. Der Konami-Code (allShiny, siehe Easter Eggs) macht eine Minute lang alles shiny, ohne neu zu würfeln. */
export var SHINY_ODDS=8192, shinyRoll={}, allShiny=false;
export function setAllShiny(v){allShiny=v}   // Konami-Code (eggs.js)
export function shinyKey(id,i,dx){return id+"|"+i+"|"+dx}
export function isShiny(key){
  if(allShiny)return true;
  if(!(key in shinyRoll)){shinyRoll[key]=Math.random()*SHINY_ODDS<1;if(shinyRoll[key])setTimeout(function(){shinySeen(key)},0)}
  return shinyRoll[key]}
export function famOf(d){return EVO&&d?EVO[d-1]:0}
/* Entwicklungen aus js/evo.js (POKE_FROM = Vorstufe): nächste Stufen im aktuellen Spiel, und ob a eine Vorstufe von b ist. */
export var EVO_FROM=typeof POKE_FROM!=="undefined"?POKE_FROM:null;
export function nextEvos(d){var o=[];if(!EVO_FROM||!d)return o;for(var i=0;i<EVO_FROM.length;i++)if(EVO_FROM[i]===d&&inGame(i))o.push(i+1);return o}
export function evolvedFrom(a,b){if(!EVO_FROM||!a||!b)return false;for(var k=0,x=b;k<3&&x;k++){x=EVO_FROM[x-1];if(x===a)return true}return false}
export function joinNames(a){return a.length<2?a.join(""):a.slice(0,-1).join(", ")+" und "+a[a.length-1]}
export function osa(a,b){var m=a.length,n=b.length;if(!m)return n;if(!n)return m;var d=[];for(var i=0;i<=m;i++){d[i]=[i]}for(var j=1;j<=n;j++)d[0][j]=j;
  for(i=1;i<=m;i++)for(j=1;j<=n;j++){var c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[m][n]}
export function inGame(i){var g=GAME(),d=i+1;return d<=g.maxDex||(g.extraDex||[]).indexOf(d)>-1}
export function search(q){
  var n=norm(q);if(!n)return [];var out=[],gb=GAME().boost||[0,0];
  if(/^\d+$/.test(n)){var k=String(+n);POKE.forEach(function(_,i){if(!inGame(i))return;var dex=String(i+1);if(dex===k)out.push([i,1000]);else if(dex.indexOf(k)===0)out.push([i,800-dex.length])})}
  else{var sq=simp(n),lim=n.length<=3?0:(n.length<=5?1:(n.length<=8?2:3));
    for(var i=0;i<POKE.length;i++){if(!inGame(i))continue;var t=NORM[i],s=0,at;
      if(t===n)s=1000;
      else if(t.indexOf(n)===0)s=900-(t.length-n.length);
      else if((at=t.indexOf(n))>-1)s=720-at;
      else{var st=SIMP[i];
        if(sq.length>1&&st.indexOf(sq)===0)s=660;
        else if(sq.length>2&&st.indexOf(sq)>-1)s=620;
        else if(lim){var d=Math.min(osa(n,t.slice(0,n.length)),osa(n,t.slice(0,n.length+1)),osa(n,t.slice(0,Math.max(1,n.length-1))),osa(n,t));
          if(d<=lim)s=540-d*70}}
      if(s){if(i+1>=gb[0]&&i+1<=gb[1])s+=25;out.push([i,s])}}}
  out.sort(function(a,b){return b[1]-a[1]||a[0]-b[0]});return out.slice(0,8).map(function(x){return x[0]});
}
export var pk=el("ul",{id:"pk",role:"listbox","aria-label":"Pokémon-Vorschläge",hidden:""});document.body.appendChild(pk);
/* Vorschlagsliste: Einträge {t: Name, s: Dex-Text, ...}. Routenfelder nutzen search(), die Schwächen-Karte wkSearch() (mit Regionalformen). */
export var pkFor=null,pkRes=[],pkAct=-1;
export function pokeHits(q){return search(q).map(function(i){return {t:POKE[i],s:"#"+String(i+1).padStart(3,"0"),dex:i+1}})}
export function showPk(inp,res){
  res=res||pokeHits(inp.value);
  if(pkFor&&pkFor!==inp)closePk();
  if(!res.length){closePk();return}
  pkFor=inp;pkRes=res;pkAct=0;pk.textContent="";
  res.forEach(function(h,k){pk.appendChild(el("li",{id:"pk"+k,role:"option","aria-selected":String(k===0),"data-k":k},[el("span",{text:h.t}),el("small",{text:h.s})]))});
  var r=inp.getBoundingClientRect();pk.style.left=(r.left+window.scrollX)+"px";pk.style.top=(r.bottom+window.scrollY+4)+"px";pk.style.width=Math.max(r.width,230)+"px";pk.hidden=false;
  inp.setAttribute("aria-expanded","true");inp.setAttribute("aria-activedescendant","pk0");
}
export function closePk(){pk.hidden=true;if(pkFor){pkFor.setAttribute("aria-expanded","false");pkFor.removeAttribute("aria-activedescendant")}pkFor=null}
export function movePk(d){if(pk.hidden||!pkRes.length)return;pkAct=(pkAct+d+pkRes.length)%pkRes.length;
  Array.prototype.forEach.call(pk.children,function(li,k){li.setAttribute("aria-selected",String(k===pkAct))});
  pkFor.setAttribute("aria-activedescendant","pk"+pkAct);pk.children[pkAct].scrollIntoView({block:"nearest"})}
export function pickPk(k){var inp=pkFor,h=pkRes[k];if(!inp||!h)return;inp.value=h.t;closePk();if(inp.id==="wkQ")wkPick(h);else onCellInput(inp)}
export function pkKeys(e,t,hits){
  if(e.key==="ArrowDown"){if(pk.hidden)showPk(t,hits&&hits());else movePk(1);e.preventDefault()}
  else if(e.key==="ArrowUp"){movePk(-1);e.preventDefault()}
  else if(e.key==="Enter"&&!pk.hidden&&pkFor===t){pickPk(pkAct);e.preventDefault()}
  else if(e.key==="Escape"){closePk()}}
pk.addEventListener("mousedown",function(e){var li=e.target.closest("li");if(li){e.preventDefault();pickPk(+li.getAttribute("data-k"))}});
window.addEventListener("resize",closePk);
