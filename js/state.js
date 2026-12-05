// Zustand und Grundwerte, die alle Module brauchen (ohne Abhängigkeiten, wird zuerst ausgewertet).
/* Versionsschutz: passt index.html nicht zu dieser Datei (Browser-Cache nach einem Deploy), einmal neu laden.
   APP_V setzt tools/bump.py zusammen mit data-v und ?v= in index.html und in den import-Zeilen der Module. */
export var APP_V="202612052033";
export var HTML_V=document.documentElement.getAttribute("data-v");
if(HTML_V&&HTML_V!==APP_V){var rk="soullink-reload-"+HTML_V+"-"+APP_V,again=false;try{again=!sessionStorage.getItem(rk);if(again)sessionStorage.setItem(rk,"1")}catch(e){}
  if(again){location.reload();throw new Error("Neue Version, Seite lädt neu")}}   // Abbruch: kein weiteres Modul läuft mit gemischten Dateien
/* Spieler: Anzahl aus config.js (playerCount, 2 bis 6, Standard 3). Schlüssel p0 … p5, Namen stehen in meta.players. */
export var CFG0=window.SOULLINK_CONFIG||{};
export var NP=Math.max(2,Math.min(6,parseInt(CFG0.playerCount,10)||3));
export var P=[],IDX=[],DEF=[],MARK=["●","■","▲","◆","★","✚"].slice(0,NP);
for(var pi=0;pi<NP;pi++){P.push("p"+pi);IDX.push(pi);DEF.push("Spieler "+(pi+1))}
export var NUMW=["","","zweit","dritt","viert","fünft","sechst"][NP], NUMC=["","","Zwei","Drei","Vier","Fünf","Sechs"][NP];
/* Spiele: Daten in js/games.js (Routen, Level-Caps, Region, Dex-Bereich). Das aktuelle Spiel steht in meta.game
   (fehlt = Schwarz/Weiß). Der Admin wählt; gilt sofort, solange nichts eingetragen ist, sonst ab dem nächsten Run (meta.nextGame). */
export var GAMES=window.SOULLINK_GAMES;
export function gameId(g){g=g===undefined?S.meta.game:g;return g&&GAMES.byId[g]?g:GAMES.def}
export function GAME(g){return GAMES.byId[gameId(g)]}
export function caps(){return GAME().caps}
export function perPlayer(f){var o={};P.forEach(function(p,i){o[p]=f(i)});return o}
export var EMPTY_CELLS=function(){return perPlayer(function(){return {sp:"",nick:"",st:""}})};
export var NO_DEATHS=function(){return perPlayer(function(){return false})};

export function defMeta(){return {players:perPlayer(function(){return {name:""}}),
  run:{no:1,status:"run",enders:NO_DEATHS(),where:"",cause:""},
  tally:perPlayer(function(){return {run:0,death:0,enc:0}}),
  caps:{beaten:{},lv:{}},backupAt:"",autoBackupAt:""}}
export var S={meta:defMeta(),routes:new Map(),history:[]};
/* Testmodus (index.html?test=1, genutzt von tests/smoke.html): immer lokal mit eigenem Speicher, nie Firebase oder Artifact. */
export var TEST=/[?&]test=1(&|$)/.test(location.search);
/* Mit &demo=1 startet der Testmodus bei jedem Laden mit Beispieldaten (js/demo.js) statt leer. */
export var DEMO=TEST&&/[?&]demo=1(&|$)/.test(location.search);
