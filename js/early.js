// Läuft im <head> vor dem ersten Zeichnen (klassisches Skript, kein Modul), direkt nach config.js.
// 1. Theme setzen (Standard Pokédex, im Dunkelmodus des Geräts als Nacht; andere Wahl nur für den Admin, prüft js/app.js
//    nach der Anmeldung) und die Spielfarbe des letzten Besuchs, damit der Kopf nicht erst rot und dann umgefärbt erscheint.
try{(function(r){var t=localStorage.getItem("soullink-theme"),g=localStorage.getItem("soullink-game");
  if(t==="pastell"||t==="lovecraft")r.setAttribute("data-theme",t);
  else if(t==="nacht"||(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches))r.setAttribute("data-dark","");
  if(g&&/^[a-z0-9]+$/.test(g))r.setAttribute("data-game",g)})(document.documentElement)}catch(e){}
// 2. Content-Security-Policy: Die Seite darf Skripte nur von sich selbst und von Firebase/Google laden und nur mit
//    Firebase, GitHub (Sprites, Auto-Backup) und Google-Schriften reden. Eingeschleuster fremder Code läuft damit nicht.
//    Nicht als claude.ai-Artifact (dort gelten die Regeln von claude.ai) und nicht bei file://.
(function(){
  var h=location.hostname||"";if(location.protocol==="file:"||/claude/.test(h))return;
  var C=window.SOULLINK_CONFIG||{},fb=C.firebase||{},extra=[],frames=[];
  try{if(C.autoBackupUrl)extra.push(new URL(C.autoBackupUrl).origin)}catch(e){}
  if(fb.authDomain&&/^[\w.-]+$/.test(fb.authDomain))frames.push("https://"+fb.authDomain);
  var csp=[
    "default-src 'self'",
    "script-src 'self' https://www.gstatic.com https://apis.google.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",   // Balkenbreiten und Kleinigkeiten als style-Attribut
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://raw.githubusercontent.com https://*.googleusercontent.com",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://raw.githubusercontent.com https://www.gstatic.com "+extra.join(" "),
    "frame-src https://*.firebaseapp.com https://*.web.app https://accounts.google.com https://apis.google.com "+frames.join(" "),
    "object-src 'none'","base-uri 'self'","form-action 'self'"].join("; ");
  var m=document.createElement("meta");m.httpEquiv="Content-Security-Policy";m.content=csp;document.head.appendChild(m);
})();
