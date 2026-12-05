// Speicher-Adapter: Artifact, Firebase (Firestore) und Lokal (localStorage). Gleiche Schnittstelle für alle.
import {DEMO,TEST} from "./state.js?v=202612052014";
import {demoData} from "./demo.js?v=202612052014";
import {clone,dm} from "./util.js?v=202612052014";
export function makeArtifactStore(db){return {
  watchDoc:function(path,cb,err){return db.doc(path).onSnapshot(function(s){cb(s.exists?s.data():null,!!(s.metadata&&s.metadata.fromCache))},err)},
  watchCol:function(path,cb,err){return db.collection(path).onSnapshot(function(q){cb(q.docs.map(function(d){return {id:d.id,data:d.data()}}),!!(q.metadata&&q.metadata.fromCache))},err)},
  merge:async function(path,part){var s=await db.doc(path).get();await db.doc(path).set(dm(s.exists?clone(s.data()):{},clone(part)))},   // update() würde verschachtelte Felder (cells) ganz ersetzen
  set:function(path,data){return db.doc(path).set(data)},
  del:function(path){return db.doc(path).delete()}}}
/* Firebase: modulares SDK (ES-Module direkt von gstatic, ohne Build). F = firebase-firestore, db = Firestore-Instanz. */
export var FIREBASE_SDK="https://www.gstatic.com/firebasejs/13.4.0/";
export function makeFirebaseStore(F,db){function ref(p){return F.doc(db,p)}return {
  watchDoc:function(path,cb,err){return F.onSnapshot(ref(path),function(s){cb(s.exists()?s.data():null,s.metadata.fromCache)},err)},
  watchCol:function(path,cb,err){return F.onSnapshot(F.collection(db,path),function(q){cb(q.docs.map(function(d){return {id:d.id,data:d.data()}}),q.metadata.fromCache)},err)},
  merge:function(path,part){return F.setDoc(ref(path),part,{merge:true})},
  set:function(path,data){return F.setDoc(ref(path),data)},
  del:function(path){return F.deleteDoc(ref(path))}}}
/* Lädt Firebase (App, Firestore, Auth) und liefert Speicher, Anmeldung und das Freigabe-Dokument access/main.
   Popup blockiert oder nicht möglich: Anmeldung per Weiterleitung, getRedirectResult() schließt sie nach dem Zurückkommen ab. */
export async function loadFirebase(cfg){
  var m=await Promise.all(["app","firestore","auth"].map(function(n){return import(FIREBASE_SDK+"firebase-"+n+".js")}));
  var A=m[0],F=m[1],U=m[2],app=A.initializeApp(cfg),db=F.getFirestore(app),au=U.getAuth(app);
  U.getRedirectResult(au).catch(function(){});
  var acc=F.doc(db,"access/main");
  return {
    store:makeFirebaseStore(F,db),
    onAuth:function(cb){return U.onAuthStateChanged(au,cb)},
    signIn:function(){var p=new U.GoogleAuthProvider();p.setCustomParameters({prompt:"select_account"});
      return U.signInWithPopup(au,p).catch(function(e){var c=e&&e.code||"";
        if(c==="auth/popup-blocked"||c==="auth/operation-not-supported-in-this-environment")return U.signInWithRedirect(au,p);throw e})},
    signOut:function(){return U.signOut(au)},
    access:{   // eigenes Dokument, nicht Teil von meta/routes; lesbar nur für Admin und Freigeschaltete
      check:function(){return F.getDoc(acc)},
      watch:function(cb,err){return F.onSnapshot(acc,function(s){cb(s.exists()?s.data():null)},err)},
      save:function(data){return F.setDoc(acc,data)}}};
}
/* Wie Firestore set(…,{merge:true}): tief mischen, aber ein leeres Objekt ersetzt das Feld ganz. */
export function fsMerge(t,s){for(var k in s){var v=s[k];if(v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length){t[k]=fsMerge(t[k]&&typeof t[k]==="object"&&!Array.isArray(t[k])?t[k]:{},v)}else t[k]=v}return t}
export function makeLocalStore(){
  var KEY=DEMO?"":TEST?"soullink-test-data":"soullink-bw-data",data={},subs=[];
  if(DEMO)data=demoData();   // bei jedem Laden frisch; Änderungen bleiben bis zum Neuladen
  else try{data=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){data={}}
  function save(){if(!DEMO)try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}subs.forEach(function(f){f()})}
  function col(path){return Object.keys(data).filter(function(k){var a=k.split("/");return a.length===2&&a[0]===path})}
  return {
    watchDoc:function(path,cb){var f=function(){cb(data[path]?clone(data[path]):null,false)};subs.push(f);setTimeout(f,0)},
    watchCol:function(path,cb){var f=function(){cb(col(path).map(function(k){return {id:k.split("/")[1],data:clone(data[k])}}),false)};subs.push(f);setTimeout(f,0)},
    merge:function(path,part){data[path]=fsMerge(data[path]||{},clone(part));save();return Promise.resolve()},   // wie Firestore, damit der Klicktest dessen Verhalten sieht
    set:function(path,d){data[path]=clone(d);save();return Promise.resolve()},
    del:function(path){delete data[path];save();return Promise.resolve()}}}
