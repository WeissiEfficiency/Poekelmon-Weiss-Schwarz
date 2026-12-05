// Animationen: Fang (Pokéball) und Feuerwerk beim Sieg.
import {IDX,NP,S,TEST} from "./state.js?v=202612052014";
import {el,reducedMotion} from "./util.js?v=202612052014";
import {cellOf,routesLoaded,sorted,status,tt} from "./app.js?v=202612052014";
import {dexOf,isShiny,shinyKey,spriteUrl} from "./search.js?v=202612052014";
import {beep,deathFx,SND} from "./eggs.js?v=202612052014";
/* ---------- Fang-Animation ----------
   Wird ein Link komplett lebendig (alle haben ihr Pokémon eingetragen, egal auf welchem Gerät), taucht über der Route
   ein Pokéball auf, wackelt dreimal und rastet mit Sternen ein. Danach kommen die eingetragenen Pokémon heraus und
   fliegen in ihre Bilder in den Zellen (bis dahin sind die Bilder versteckt). Nur beim Wechsel von offen/teilweise zu
   lebendig, also nicht beim ersten Laden und nicht beim Wiederbeleben eines toten Links. Nur Anzeige, nichts wird
   gespeichert. Ball-Zeiten in css/style.css (.cfx), Flug per Web Animations ab CATCH_FLY ms.
   Lebendig wird ein Link schon beim ersten Buchstaben des letzten Namens. Deshalb wartet der Fang, bis an den Namen
   CATCH_WAIT ms nichts mehr geändert wurde (auf allen Geräten gleich); so lange sind die Bilder schon versteckt.
   Geprüft wird in updateRow(), das auch beim Tippen direkt läuft, damit kein Bild vor dem Ball aufblitzt. */
export var lastSt=new Map(), catchWait=new Map(), CATCH_FLY=2150, CATCH_WAIT=TEST?300:1000;
export function catchCheck(id,st,row,r){
  var prev=lastSt.get(id),w=catchWait.get(id);lastSt.set(id,st);
  if(st==="dead"&&routesLoaded&&prev&&prev!=="dead"&&prev!=="miss")deathFx(row);
  if(st!=="alive"){if(w){clearTimeout(w.t);catchWait.delete(id);row.classList.remove("catching")}return}
  var sig=IDX.map(function(i){return cellOf(r,i).sp}).join("|");
  if(w){if(w.sig!==sig){clearTimeout(w.t);w.sig=sig;w.t=setTimeout(fire,CATCH_WAIT)}return}   // es wird noch getippt
  if(!(routesLoaded&&(prev==="open"||prev==="part"))||reducedMotion())return;
  row.classList.add("catching");
  catchWait.set(id,{sig:sig,t:setTimeout(fire,CATCH_WAIT)});
  function fire(){catchWait.delete(id);if(row.hidden||!row.isConnected||lastSt.get(id)!=="alive"){row.classList.remove("catching");return}catchFx(row)}
}
export function catchFx(row){
  if(reducedMotion()){row.classList.remove("catching");return}
  var id=row.getAttribute("data-id"),r=S.routes.get(id);if(!r)return;
  row.querySelectorAll(".cfx,.cfxp").forEach(function(x){x.remove()});
  var rr=row.getBoundingClientRect(),cr=row.querySelector(".cells").getBoundingClientRect();
  var cx=Math.round(cr.left-rr.left+cr.width/2),cy=Math.round(cr.top-rr.top+cr.height/2);
  var mons=[];IDX.forEach(function(i){var dx=dexOf(cellOf(r,i).sp);if(dx)mons.push({i:i,dx:dx,sh:isShiny(shinyKey(id,i,dx))})});
  var n=mons.length;
  var stars=[0,60,120,180,240,300].map(function(a){var s=el("span",{class:"cst",text:"✦"});s.style.setProperty("--a",a+"deg");return s});
  var fx=el("div",{class:"cfx","aria-hidden":"true"},[el("div",{class:"cthr"},[el("div",{class:"cball"})]),el("b",{class:"ctxt",text:tt("caught")})].concat(stars));
  var lay=el("div",{class:"cfxp","aria-hidden":"true"});
  [fx,lay].forEach(function(x){x.style.left=cx+"px";x.style.top=cy+"px";row.appendChild(x)});
  beep(SND.catchSeq);
  if(n)row.classList.add("catching");   // echte Bilder verstecken, bis die Pokémon reingeflogen sind
  mons.forEach(function(m,k){
    var spi=row.querySelector('.cell[data-p="'+m.i+'"] .spi'),sr=spi.getBoundingClientRect();
    var tx=Math.round(sr.left-rr.left+sr.width/2-cx),ty=Math.round(sr.top-rr.top+sr.height/2-cy);
    var f=el("img",{alt:"",class:"cfly"+(m.sh?" shiny":""),src:spriteUrl(m.dx,m.sh)});lay.appendChild(f);
    f.animate([{transform:"translate(0,0) scale(.1)",opacity:0},{transform:"translate(0,0) scale(.3)",opacity:1,offset:.1},
      {transform:"translate("+Math.round(tx/2)+"px,"+Math.round(Math.min(ty,0)/2-50)+"px) scale(.8)",offset:.55},
      {transform:"translate("+tx+"px,"+ty+"px) scale(1)",opacity:1}],{duration:650,delay:CATCH_FLY+k*140,easing:"ease-in-out",fill:"both"});
  });
  setTimeout(function(){row.classList.remove("catching");lay.remove()},n?CATCH_FLY+(n-1)*140+700:0);
  setTimeout(function(){fx.remove()},2900);
}

/* ---------- Feuerwerk beim Sieg (Farben aus dem aktiven Theme) ----------
   Raketen mit Funkenregen, dazu Explosionen als Pixelbild: Pokéball, dann die überlebenden Pokémon (Pikachu als Ersatz). */
export var FW_SHAPES={
  ball:["....KKKKK....","..KKRRRRRKK..",".KRRRRRRRRRK.",".KRRRRRRRRRK.","KRRRRRRRRRRRK","KRRRRKKKRRRRK","KKKKKKWKKKKKK","KWWWWKKKWWWWK","KWWWWWWWWWWWK",".KWWWWWWWWWK.",".KWWWWWWWWWK.","..KKWWWWWKK..","....KKKKK...."],
  pika:["K.............K","KK...........KK",".KY.........YK.",".YY.........YY.","..YY.......YY..","..YYYYYYYYYYY..",".YYYYYYYYYYYYY.",".YYKKYYYYYKKYY.",".YYKKYYYYYKKYY.","YYYYYYYKYYYYYYY","YRRYYYYYYYYYRRY","YRRYYKYYYKYYRRY",".YYYYYKKKYYYYY.","..YYYYYYYYYYY..","....YYYYYYY...."]
};
/* Figuren der überlebenden Pokémon (spriteUrl), je Spieler bis zu zwei zufällige Pokémon aus komplett
   lebenden Links, höchstens sechs. Fehlt ein Sprite, springt Pikachu ein. */
export function winDex(){
  var per=IDX.map(function(){return []});
  sorted().forEach(function(e){if(status(e[1])!=="alive")return;for(var i=0;i<NP;i++){var d=dexOf(cellOf(e[1],i).sp);if(d)per[i].push(d)}});
  var out=[];
  for(var round=0;round<2;round++)for(var i=0;i<NP;i++){var pool=per[i].filter(function(d){return out.indexOf(d)<0});if(pool.length&&out.length<6)out.push(pool[Math.floor(Math.random()*pool.length)])}
  return out;
}
export function bitmapShape(name,pal){var m=FW_SHAPES[name],cells=[];
  for(var r=0;r<m.length;r++)for(var c=0;c<m[r].length;c++)if(m[r][c]!==".")cells.push([c,r,pal[m[r][c]]]);
  return {cols:m[0].length,rows:m.length,cells:cells}}
export function spriteShape(dex){return new Promise(function(res){
  var im=new Image();im.crossOrigin="anonymous";
  im.onload=function(){try{
    var w=im.width,h=im.height,c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d");x.drawImage(im,0,0);
    var d=x.getImageData(0,0,w,h).data,x0=w,y0=h,x1=-1,y1=-1,X,Y;
    for(Y=0;Y<h;Y++)for(X=0;X<w;X++)if(d[(Y*w+X)*4+3]>127){if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}
    if(x1<0){res(null);return}
    var st=Math.max(1,Math.ceil(Math.max(x1-x0+1,y1-y0+1)/44)),cols=Math.ceil((x1-x0+1)/st),rows=Math.ceil((y1-y0+1)/st),cells=[];
    for(var r=0;r<rows;r++)for(var cc=0;cc<cols;cc++){var px=Math.min(x1,x0+cc*st+(st>>1)),py=Math.min(y1,y0+r*st+(st>>1)),i=(py*w+px)*4;
      if(d[i+3]>=128)cells.push([cc,r,"rgb("+d[i]+","+d[i+1]+","+d[i+2]+")"])}
    res({cols:cols,rows:rows,cells:cells});
  }catch(e){res(null)}};
  im.onerror=function(){res(null)};
  im.src=spriteUrl(dex);
})}
export function fireworks(){
  try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return}catch(e){}
  var cs=getComputedStyle(document.documentElement),cv0=function(v,d){return cs.getPropertyValue(v).trim()||d};
  var cols=["--pink","--sky","--mint","--lemon","--lilac","--p0","--p1","--p2"].map(function(v){return cs.getPropertyValue(v).trim()}).filter(Boolean);
  if(!cols.length)return;
  var PAL={K:cv0("--ink","#1d1d2b"),R:cv0("--pink","#e3262a"),W:cv0("--surface","#fff"),Y:cv0("--lemon","#f8d030")};
  // Figuren: erst der Pokéball, dann die Pokémon (Sprites laden schon, während die Raketen steigen)
  var figs=[{shape:bitmapShape("ball",PAL)}],dexes=winDex();
  if(!dexes.length)figs.push({shape:bitmapShape("pika",PAL)});
  dexes.forEach(function(dx){var f={shape:undefined};figs.push(f);spriteShape(dx).then(function(sh){f.shape=sh})});
  var cv=document.createElement("canvas");cv.className="fw";cv.setAttribute("aria-hidden","true");document.body.appendChild(cv);
  var ctx=cv.getContext("2d"),W=innerWidth,H=innerHeight,dpr=window.devicePixelRatio||1;
  cv.width=W*dpr;cv.height=H*dpr;ctx.scale(dpr,dpr);
  var G=0.12,rockets=[],sparks=[],pix=[],t0=performance.now(),last=t0,plan=[],XS=[0.5,0.27,0.73,0.38,0.62,0.3,0.7];
  var span=1800+figs.length*1600;
  for(var t=0;t<span;t+=420+Math.random()*200)plan.push({t:t,k:"r"});
  figs.forEach(function(f,i){plan.push({t:1800+i*1600,k:"s",f:f,x:XS[i%XS.length]})});
  plan.sort(function(a,b){return a.t-b.t});
  function pick(){return cols[Math.floor(Math.random()*cols.length)]}
  function rocket(x,h,c,fig){rockets.push({x:x,y:H,vx:fig?0:(Math.random()-0.5)*1.6,vy:-Math.sqrt(2*G*h),c:c,fig:fig})}
  function burst(x,y,c){var n=100+Math.floor(Math.random()*50),c2=pick();
    for(var k=0;k<n;k++){var a=Math.random()*Math.PI*2,sp=2+Math.random()*5;sparks.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,dec:0.008+Math.random()*0.008,c:k%3?c:c2})}}
  function shapeBurst(x,y,sh,now){
    var cell=Math.max(4,Math.min(24,Math.min(W,H)*0.4/Math.max(sh.cols,sh.rows)));
    sh.cells.forEach(function(q){pix.push({x0:x,y0:y,tx:x+(q[0]-sh.cols/2+0.5)*cell,ty:y+(q[1]-sh.rows/2+0.5)*cell,sz:cell*0.9,c:q[2],born:now,vy:0,dy:0,ph:Math.random()*6})});
    burst(x,y,PAL.Y);}
  function frame(now){
    var f=Math.min(3,Math.max(0,(now-last)/16.7));last=now;
    while(plan.length&&now-t0>=plan[0].t){var p=plan.shift();
      if(p.k==="r")rocket(W*(0.12+Math.random()*0.76),H*(0.45+Math.random()*0.3),pick(),null);
      else rocket(W*p.x,H*0.6,PAL.Y,p.f)}
    ctx.globalCompositeOperation="destination-out";ctx.fillStyle="rgba(0,0,0,"+Math.min(1,0.2*f)+")";ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation="source-over";
    rockets=rockets.filter(function(r){r.x+=r.vx*f;r.y+=r.vy*f;r.vy+=G*f;ctx.globalAlpha=1;ctx.fillStyle=r.c;ctx.beginPath();ctx.arc(r.x,r.y,r.fig?4:3,0,7);ctx.fill();
      if(r.vy>=-0.6){if(r.fig)shapeBurst(r.x,r.y,r.fig.shape||bitmapShape("pika",PAL),now);else burst(r.x,r.y,r.c);return false}return true});
    sparks=sparks.filter(function(s){s.vx*=Math.pow(0.985,f);s.vy=s.vy*Math.pow(0.985,f)+0.05*f;s.x+=s.vx*f;s.y+=s.vy*f;s.life-=s.dec*f;
      if(s.life<=0)return false;ctx.globalAlpha=s.life;ctx.fillStyle=s.c;ctx.beginPath();ctx.arc(s.x,s.y,3,0,7);ctx.fill();return true});
    pix=pix.filter(function(q){var age=(now-q.born)/1000,x,y,al=1;
      if(age<0.55){var e=1-Math.pow(1-age/0.55,3);x=q.x0+(q.tx-q.x0)*e;y=q.y0+(q.ty-q.y0)*e}
      else if(age<2.3){x=q.tx;y=q.ty;al=0.82+0.18*Math.sin(now/90+q.ph)}
      else{q.vy+=0.06*f;q.dy+=q.vy*f;x=q.tx;y=q.ty+q.dy;al=1-(age-2.3)/1.3;if(al<=0)return false}
      ctx.globalAlpha=al;ctx.fillStyle=q.c;ctx.fillRect(x-q.sz/2,y-q.sz/2,q.sz,q.sz);return true});
    ctx.globalAlpha=1;
    if(plan.length||rockets.length||sparks.length||pix.length)requestAnimationFrame(frame);else cv.remove();
  }
  requestAnimationFrame(frame);
  setTimeout(function(){cv.remove()},40000);
}
