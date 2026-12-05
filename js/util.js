// Kleine Helfer: DOM, Objekte, Hinweis (toast), Bewegung reduzieren, weiche Übergänge.
import {TEST} from "./state.js?v=202612051738";
export var $=function(id){return document.getElementById(id)};

export function el(tag,attrs,kids){var e=document.createElement(tag);if(attrs)for(var k in attrs){if(k==="text")e.textContent=attrs[k];else if(k==="class")e.className=attrs[k];else e.setAttribute(k,attrs[k]);}(kids||[]).forEach(function(c){e.appendChild(c)});return e}
/* Leere Objekte entfernen. Wichtig für Firestore: set(…,{merge:true}) behandelt ein leeres Objekt als Wert und
   ersetzt damit das ganze Feld, z. B. cells:{} löscht alle Pokémon und Haken einer Route. */
export function prune(o){var r={};for(var k in o){var v=o[k];if(v&&typeof v==="object"&&!Array.isArray(v)){v=prune(v);if(!Object.keys(v).length)continue}r[k]=v}return r}
export function dm(t,s){for(var k in s){var v=s[k];if(v&&typeof v==="object"&&!Array.isArray(v)){t[k]=dm(t[k]&&typeof t[k]==="object"&&!Array.isArray(t[k])?t[k]:{},v)}else t[k]=v}return t}
export function clone(o){return JSON.parse(JSON.stringify(o))}
export function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
export var toastEl=null, toastT=null;
/* act = {label, fn}: Knopf im Hinweis (z. B. „Rückgängig“), verschwindet mit dem Hinweis */
export function toast(msg,act){
  if(!toastEl){toastEl=el("div",{class:"toast",role:"status","aria-live":"polite"});document.body.appendChild(toastEl)}
  toastEl.textContent=msg;
  if(act){var tb=el("button",{type:"button",class:"btn tbtn",text:act.label});tb.addEventListener("click",function(){toastEl.hidden=true;act.fn()});toastEl.appendChild(tb)}
  toastEl.hidden=false;toastEl.classList.remove("show");void toastEl.offsetWidth;toastEl.classList.add("show");
  clearTimeout(toastT);toastT=setTimeout(function(){toastEl.hidden=true},act?8000:6000)}
export function reducedMotion(){try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}}
/* Weiche Übergänge (View Transitions API): fn ändert das DOM, der Browser blendet vom alten zum neuen Bild über.
   els bekommen für die Dauer eigene Namen, dann gleiten sie an ihren neuen Platz statt nur überzublenden.
   Sofort ohne Übergang: Browser ohne Unterstützung, „Bewegung reduzieren“, Tab im Hintergrund, Testmodus. */
export function vt(fn,els){
  if((TEST&&!/[?&]vt=1/.test(location.search))||!document.startViewTransition||reducedMotion()||document.visibilityState!=="visible"){fn();return}
  els=(els||[]).filter(Boolean);
  function names(on){els.forEach(function(e,i){e.style.viewTransitionName=on?"vt"+i:""})}
  names(true);
  try{document.startViewTransition(fn).finished.finally(function(){names(false)})}catch(e){names(false);fn()}
}
