// Cuaderno CECA Matos. Sólo atiende las entradas del cuaderno, no otros proyectos.
"use strict";
const BUILD="4.6";
const BASE=new URL("./",self.location.href);
const DOC=new URL("cuaderno.html",BASE).href;
const STARTS=new Set([BASE.href,new URL("index.html",BASE).href,DOC]);
const CORE="ceca-monarca-pages-beta-"+BUILD+"-local:"+BASE.pathname;
const BACKUP="CECA_AppShell:"+BASE.pathname;
const EXTRAS=new Set(["manifest.webmanifest","monarca-180-bosque.png","monarca-192-bosque.png",
  "monarca-512-bosque.png","instituciones.png"].map(name=>new URL(name,BASE).href));
const release=DOC+"?v="+BUILD.replace(".","");
function valid(text) {
  return typeof text==="string" && text.startsWith("<!doctype html>") &&
    text.slice(0,900).includes('<meta name="ceca-cuaderno" content="'+BUILD+'">') &&
    text.includes('const APP_VERSION = "'+BUILD+'"') && text.trimEnd().endsWith("</script>\n</body>\n</html>");
}
const documentResponse = text => new Response(text,{headers:{
  "Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-CECA-Cuaderno":BUILD
}});
async function timedFetch(url,mode,ms){
  const ac=new AbortController();
  const timer=setTimeout(()=>ac.abort(),ms);
  try{
    const response=await fetch(url,{cache:mode,mode:"same-origin",redirect:"error",signal:ac.signal});
    if(response.status!==200 || response.redirected)throw Error("Recurso no disponible");
    if(EXTRAS.has(url)){
      const type=response.headers.get("content-type")||"";
      if(url.endsWith(".png")?!/^image\/png/i.test(type):!/json/i.test(type))throw Error("Tipo inesperado");
      const bytes=await response.arrayBuffer();
      if(!bytes.byteLength)throw Error("Archivo vacío");
      return new Response(bytes,{headers:{"Content-Type":type}});
    }
    const html=await response.text();
    if(!valid(html))throw Error("Versión incompleta o distinta");
    return html;
  }finally{clearTimeout(timer);}
}
// La reserva contiene exclusivamente el HTML público descargado. No comparte la
// base, la versión ni las transacciones de los registros de campo.
function reserve(text){
  return new Promise((resolve,reject)=>{
    let db,done=false;
    const finish=(value,error)=>{
      if(done)return;
      done=true;clearTimeout(timer);db?.close();error?reject(error):resolve(value);
    };
    const timer=setTimeout(()=>finish(null,Error("Tiempo de lectura local agotado")),3500);
    const open=indexedDB.open(BACKUP,1);
    open.onupgradeneeded=()=>open.result.createObjectStore("app");
    open.onerror=open.onblocked=()=>finish(null,Error("Reserva no disponible"));
    open.onsuccess=()=>{
      db=open.result;
      if(done){db.close();return;}
      try{
        const tx=db.transaction("app",text?"readwrite":"readonly");
        const store=tx.objectStore("app");
        const op=text?store.put(text,BUILD):store.get(BUILD);
        tx.oncomplete=()=>finish(op.result);
        tx.onabort=()=>finish(null,tx.error||Error("Reserva interrumpida"));
      }catch(e){finish(null,e);}
    };
  });
}
async function cached(){
  try{
    const response=await (await caches.open(CORE)).match(DOC);
    if(response?.status===200){
      const html=await response.text();
      if(valid(html))return html;
    }
  }catch{}
  return null;
}
async function putCache(html){
  return (await caches.open(CORE)).put(DOC,documentResponse(html));
}
async function localCopy(){
  const main=await cached();
  if(main)return main;
  const copy=await reserve().catch(()=>null);
  if(!valid(copy))return null;
  await putCache(copy).catch(()=>{});
  return copy;
}
let preparing=null;
function prepare(){
  if(!preparing)preparing=(async()=>{
    let html=await localCopy();
    if(!html){
      try{html=await timedFetch(release,"reload",26000);}
      catch{html=await timedFetch(DOC,"force-cache",16000);}
    }
    await Promise.allSettled([putCache(html),reserve(html)]);
    const verified=await localCopy();
    if(!verified)throw Error("No se pudo verificar el cuaderno");
    return verified;
  })().finally(()=>{preparing=null;});
  return preparing;
}
self.addEventListener("install",event=>event.waitUntil((async()=>{
  await prepare();
  await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  await self.clients.claim();
  // Nunca eliminar una versión anterior si no hay un arranque local válido.
  if(!(await localCopy()))return;
  try{
    const keys=await caches.keys();
    await Promise.allSettled(keys.filter(key=>key!==CORE &&
      key.startsWith("ceca-monarca-pages-") && key.endsWith(":"+BASE.pathname))
      .map(key=>caches.delete(key)));
  }catch{}
})()));
async function asset(url){
  const cache=await caches.open(CORE).catch(()=>null);
  const saved=cache?await cache.match(url).catch(()=>null):null;
  if(saved)return saved;
  const fresh=await timedFetch(url,"default",5500);
  if(cache)await cache.put(url,fresh.clone()).catch(()=>{});
  return fresh;
}
let warming=null;
function warmExtras(){
  if(!warming)warming=Promise.allSettled([...EXTRAS].map(asset)).finally(()=>{warming=null;});
  return warming;
}
self.addEventListener("message",event=>{
  const op=event.data?.type;
  if(!["CECA_LOCAL_CHECK","CECA_LOCAL_REPAIR","CECA_LOCAL_EXTRAS"].includes(op))return;
  if(op==="CECA_LOCAL_EXTRAS"){event.waitUntil(warmExtras());return;}
  const port=event.ports[0];
  if(!port)return;
  event.waitUntil((async()=>{
    try{
      const html=op==="CECA_LOCAL_REPAIR"?await prepare():await localCopy();
      port.postMessage({build:BUILD,ready:valid(html),path:BASE.pathname});
    }catch{port.postMessage({build:BUILD,ready:false,path:BASE.pathname});}
  })());
});
function help(){
  return documentResponse(`<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Observatorio Monarca</title><style>body{max-width:26rem;margin:12vh auto;padding:1.5rem;background:#fbfbf4;color:#113e33;font:17px/1.5 system-ui}h1{font:700 29px Georgia}button{font:inherit;padding:12px 20px;background:#0b503b;border:none;border-radius:12px;color:white}</style>
  <h1>Falta la copia de la aplicación</h1><p>Conéctate y pulsa Reintentar desde este mismo acceso para recuperar el cuaderno. Esta pantalla no borra tus jornadas.</p>
  <button onclick="location.reload()">Reintentar</button></html>`);
}
async function launch(){
  // Nunca esperar a la señal para abrir una copia válida.
  const html=await localCopy();
  if(html)return documentResponse(html);
  try{return documentResponse(await prepare());}catch{return help();}
}
self.addEventListener("fetch",event=>{
  const r=event.request;
  if(r.method!=="GET")return;
  const u=new URL(r.url);
  u.search="";u.hash="";
  if(r.mode==="navigate" && STARTS.has(u.href)){
    event.respondWith(launch());
  }else if(EXTRAS.has(u.href)){
    event.respondWith(asset(u.href).catch(()=>new Response("",{status:503})));
  }
});

