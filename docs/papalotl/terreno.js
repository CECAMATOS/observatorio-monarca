'use strict';
// The original La Cañada mesh, the survey coordinates, and the events share one camera.
// Only scenery outside the CECA parcel. The original mesh and coordinates are unchanged.
function bosqueExterior(){
 const p=[],c=[],{hypot,cos,sin,PI,round,max,min}=Math;
 let seed=5634;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function tri(a,b,d,r,g,k){
   p.push(...a,...b,...d);
   for(let j=0;j<3;j++)c.push(round(r),round(g),round(k),255)
 }
 const elevation=(x,z)=>-2.15-2*(1+sin(x*.093+z*.018)*cos(z*.073));
 const pt=(x,z)=>[x,elevation(x,z),z];
 for(let x=-225;x<225;x+=10)for(let z=-225;z<225;z+=10){
  const a=pt(x,z),b=pt(x+10,z),d=pt(x,z+10),e=pt(x+10,z+10),h=random()*12;
  tri(a,b,d,54+h,112+h,85+h);tri(b,d,e,57+h,109+h,84+h)
 }
 for(let i=0;i<2350;i++){
  let x=random()*328-164,z=random()*328-164;
  if(!Canada.outside(x,z))continue;
  const dr=Canada.edge(x,z).d;
  if(dr<10.5)continue;
  const rad=min(dr*.28,3.3+random()*4.5),a=pt(x,z),h=rad*(.9+random()*1),az=random()*6;
  const t=25+random()*44,m=random()*27,cl=[t,75+random()*45,66+m];
  const high=[x-.6,a[1]+h,z],base=[x,a[1]-1,z],rim=[];
  for(let j=0;j<7;j++){
   let q=az+j*2*PI/7;rim.push([x+rad*cos(q),a[1]+h*(.37+.19*random()),z+rad*sin(q)])
  }
  for(let j=0;j<7;j++){
   let q=rim[j],r=rim[(j+1)%7],l=1.1+.22*cos(az+j*2*PI/7)+.07*random();
   tri(q,r,high,...cl.map(v=>v*l));tri(q,r,base,...cl.map(v=>v*.78))
  }
 }
 return {p:new Float32Array(p),c:new Uint8Array(c),name:'Entorno',count:p.length/3}
}


const Twin=(()=>{
 const {sin,cos,sqrt,max,min,hypot,round,abs,PI}=Math;
 const clamp=(v,a,b)=>min(b,max(a,v)), terrain=document.getElementById('terrain');
 let scene=[],gl,ctx,cam,ready=false,loaded,quality,ratio,titleCam,cacheTitle='',cacheView='',view,mapCache,overview=0;
 let colorCanvas=terrain;
 const tinyMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
 function setup(){
  try{gl=makeGL(terrain,scene)}catch{gl=null}
  if(!gl){
   ctx=terrain.getContext('2d',{alpha:true});
   if(!ctx){
    colorCanvas=document.createElement('canvas');colorCanvas.id='terrain';terrain.replaceWith(colorCanvas);ctx=colorCanvas.getContext('2d',{alpha:true})
   }
  }
  colorCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cacheTitle='';cacheView=''});
  colorCanvas.addEventListener('webglcontextrestored',()=>{gl=makeGL(terrain,scene);cacheTitle='';cacheView=''});
  ready=true
 }
 async function load(){
  if(ready)return;
  if(loaded)return loaded;
  loaded=(async()=>{
   let data;
   if(typeof embeddedGLB!=='undefined'){
    const binary=atob(embeddedGLB),a=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)a[i]=binary.charCodeAt(i);
    data=a.buffer;
   }else{
    const resp=await fetch('CECA_Matos_3D.glb');if(!resp.ok)throw Error('No se pudo abrir la maqueta');
    data=await resp.arrayBuffer()
   }
   scene=decodeGLB(data);scene.push(bosqueExterior());
   setup();
  })();
  try{await loaded}catch(e){loaded=null;throw e}
 }
 function fit(w,h,a,t,lens,fillW,fillH,cx,cy){
  const base={x:0,y:1,z:0,angle:a,tilt:t,dist:350,lens};
  const corners=[...mapa.boundary.flatMap(([x,z])=>[[x,-4,z],[x,x<-1?11:5,z]]),[87.5,0,75.2],[30,0,-48]];
  const bounds=()=>{
   let c=camera(base,w,h),p=corners.map(v=>c.project(...v)),xx=p.map(q=>q[0]),yy=p.map(q=>q[1]);
   return [min(...xx),min(...yy),max(...xx),max(...yy)]
  };
  let lo=98,hi=3000;
  for(let i=0;i<18;i++){
   base.dist=(lo+hi)*.5;
   let [x,y,X,Y]=bounds();
   if(X-x>w*fillW||Y-y>h*fillH)lo=base.dist;else hi=base.dist
  }
  base.dist=hi;let [x,y,X,Y]=bounds();
  return {base,dx:cx*w-(x+X)/2,dy:cy*h-(y+Y)/2}
 }
 function dims(w,h,cover){
  quality=gl?(cover?2300000:1260000):(cover?1520000:1080000);
  ratio=min(devicePixelRatio||1,2,sqrt(quality/w/h));
  const wt=round(w*ratio),ht=round(h*ratio);

  if(colorCanvas.width!==wt||colorCanvas.height!==ht){colorCanvas.width=wt;colorCanvas.height=ht;cacheView='';cacheTitle=''}

 }
 function draw(c,extra,cut){
  const W=colorCanvas.width,H=colorCanvas.height,fx=W/c.width,fy=H/c.height;
  const sceneCam={...c,width:W,height:H,focal:c.focal*fy,cx:c.cx*fx,cy:c.cy*fy,fog:extra,corte:cut};
  if(gl){gl(sceneCam,cut?'vuelo':'modelo');return}
  ctx.putImageData(new ImageData(raster(scene,sceneCam),W,H),0,0)
 }
 function title(w,h,angle=0){
  if(!ready)return null;
  const key=w+' '+h+' '+angle.toFixed(3);
  if(cacheTitle!==key){
   dims(w,h,true);
   const portrait=w/h<=.8;
   const f=fit(w,h,portrait?-.14+angle:-.105+angle,portrait?.89:.835,1.56,portrait?.91:.524,portrait?.336:.70,portrait?.5:.715,portrait?.482:.523);
   titleCam=camera(f.base,w,h,f.dy,f.dx);
   cacheTitle=key;cacheView='';draw(titleCam,.00004,0)
  }
  return titleCam
 }
 // Devices without WebGL cache an oblique, parallel projection of the same triangles.
 // Moving the camera remains responsive even when JavaScript acceleration is unavailable.
 let landscape=null,refCam,refScale,dt0,eye,closeUp=0;
 function bake(){
  if(landscape||gl)return;
  const w=2544,h=2720;refScale=10.6;
  const d=140000;
  refCam=camera({x:0,y:0,z:0,angle:Canada.yaw,tilt:PI/2,dist:d,lens:refScale*d/h},w,h);
  refCam.fog=1e-12;refCam.fast=true;
  const buffer=raster(scene,refCam,null,'vuelo');
  landscape=document.createElement('canvas');landscape.width=w;landscape.height=h;
  landscape.getContext('2d').putImageData(new ImageData(buffer,w,h),0,0)
 }
 // When WebGL isn't available, rasterize only the visible patches of the GLB
 // at close range. Tiles share an exact projection, with a bleed for filtering.
 const tiles=new Map(),pixels=38,block=456,border=2;
 let grid=null;
 function makeIndex(){
   grid=new Map();
   const factor=pixels/refScale;
   for(const part of scene){
    const points=part.p;
    for(let i=0;i<points.length;i+=9){
     let x1=Infinity,x2=-Infinity,y1=Infinity,y2=-Infinity;
     for(let k=i;k<i+9;k+=3){
       const q=refCam.project(points[k],points[k+1],points[k+2]);
       const x=(q[0]-refCam.cx)*factor,y=(q[1]-refCam.cy)*factor;
       x1=min(x1,x);x2=max(x2,x);y1=min(y1,y);y2=max(y2,y)
     }
     if(x1>pixels*126||x2<-pixels*126||y1>pixels*133||y2<-pixels*133)continue;
     for(let j=Math.floor((y1-border)/block);j<=Math.floor((y2+border)/block);j++)
      for(let l=Math.floor((x1-border)/block);l<=Math.floor((x2+border)/block);l++){
        const code=128*j+l;
        let list=grid.get(code);
        if(!list){list=new Map();grid.set(code,list)}
        let array=list.get(part);if(!array){array=[];list.set(part,array)}
        array.push(i)
      }
    }
   }
 }
 function tile(i,j){
   const id=128*j+i,list=grid.get(id);
   if(!list)return null;
   if(tiles.has(id)){const hit=tiles.get(id);tiles.delete(id);tiles.set(id,hit);return hit}
   const dim=block+2*border;
   const sub={...refCam,fast:true,focal:pixels*refCam.d,width:dim,height:dim,cx:border-block*i,cy:border-block*j};
   const pieces=[];
   for(const [part,arr] of list){
    const p=new Float32Array(9*arr.length),c=new Uint8Array(12*arr.length);
    let k=0,b=0;
    for(const a of arr){
      for(let x=a;x<a+9;x++)p[k++]=part.p[x];
      const y=a/3*4;
      for(let x=y;x<y+12;x++)c[b++]=part.c[x]
    }
    pieces.push({name:part.name,p,c,count:p.length/3})
   }
   const tile=document.createElement('canvas');tile.width=tile.height=dim;
   const result=raster(pieces,sub,null,'vuelo');
   tile.getContext('2d').putImageData(new ImageData(result,dim,dim),0,0);
   if(tiles.size>=24){const key=tiles.keys().next().value,old=tiles.get(key);tiles.delete(key);old.width=old.height=1}
   tiles.set(id,tile);
   return tile
 }
 function drawDetail(x,y,r,w,h){
   if(r<21||w*h/(r*r)>1730)return;
   if(!grid)makeIndex();
   const f=r/pixels,d=f*block,bleed=f*border;
   ctx.globalAlpha=clamp((r-21)*.125,0,1);
   for(let i=Math.floor(-x/d);i<=Math.floor((w-x)/d);i++){
    for(let j=Math.floor(-y/d);j<=Math.floor((h-y)/d);j++){
     const a=tile(i,j);
     if(a)ctx.drawImage(a,x+i*d-bleed,y+j*d-bleed,d+2*bleed,d+2*bleed)
    }
   }
   ctx.globalAlpha=1;
 }

 function follow(s,w,h){
  const t=s.t,dt=Math.min(.25,Math.max(0,t-(dt0||0)));dt0=t;
  const k=tinyMotion?1:1-Math.exp(-6.8*dt),mobile=w/h<.81;
  overview+=((s.high?1:0)-overview)*k;
  const scale=mobile?min(.616,1.14*w/h):.91;
  closeUp+=((s.trap?1:s.landed?.78:0)-closeUp)*k;
  const close=closeUp*(1-overview);
  const height=s.h,dist=((mobile?7.32:7.9)+height*.83)*(1-.32*close)+overview*34;
  const lens=scale*(1-(tinyMotion?0:.08*s.boost));
  const tilt=gl?min(1.39,.493+height*.016+overview*.37+.18*close):.79+overview*.43;
  const ahead=tinyMotion?0:.27;
  const nextX=s.x+s.vx*ahead,nextZ=s.z+s.vz*ahead;
  if(!eye)eye={x:s.x,z:s.z,h:s.h};
  eye.x+=(nextX-eye.x)*k;eye.z+=(nextZ-eye.z)*k;eye.h+=(s.h-eye.h)*k;
  const el=s.stage==='egg'?Math.min(s.landing*2,1)*Math.min(1,Math.max(0,(2.8-s.landing)*1.4)):0;
  const a=Canada.yaw-s.view,off=(.103-.046*overview-.081*el-.036*close)*h;
  let v={x:eye.x+el*((s.perch?.x??eye.x)-eye.x),z:eye.z+el*((s.perch?.z??eye.z)-eye.z),y:eye.h*(.63-.15*overview),angle:a,tilt,dist:dist*(1-(.35+.47*overview)*el),lens};
  if(!gl)bake();
  dims(w,h,false);
  cam=camera(v,w,h,off);
  const r=cam.focal/v.dist;
  if(gl){
   const key=[v.x,v.z,v.y,v.dist,tilt,a,w,h,lens].map(f=>f.toFixed(4)).join();
   if(cacheView!==key||cacheTitle)draw(cam,.0043+Math.max(0,.0035-overview*.0035),v.dist*.69)
   cacheView=key;
  }else{
   const center=refCam.project(v.x,v.y,v.z),factor=r/refScale,cx=cam.cx,cy=cam.cy;
   const key=[center[0],center[1],factor,a,tilt,cy,w,h].map(f=>f.toFixed(4)).join();
   if(cacheView!==key||cacheTitle){
    ctx.setTransform(colorCanvas.width/w,0,0,colorCanvas.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    const st=sin(tilt),oy=cy+v.y*cos(tilt)*r,cs=cos(s.view),sn=sin(s.view);
    ctx.translate(cx,oy);ctx.scale(1,st);ctx.rotate(-s.view);
    ctx.drawImage(landscape,-center[0]*factor,-center[1]*factor,landscape.width*factor,landscape.height*factor);
    const bw=abs(cs)*w+abs(sn)*h/st,bh=abs(sn)*w+abs(cs)*h/st;
    const shift=(h*.5-oy)/st,left=-sn*shift-bw*.5,top=cs*shift-bh*.5;
    ctx.translate(left,top);
    drawDetail((refCam.cx-center[0])*factor-left,(refCam.cy-center[1])*factor-top,r,bw,bh);
    ctx.resetTransform();cacheView=key
   }
   const ca=cos(a),sa=sin(a),ct=cos(tilt),st=sin(tilt);
   cam.project=(x,y,z)=>[cx+((x-v.x)*ca-(z-v.z)*sa)*r,cy+(((x-v.x)*sa+(z-v.z)*ca)*st-(y-v.y)*ct)*r,v.dist];
  }
  cacheTitle='';view=v;
  const [x,y]=cam.project(s.x,s.h,s.z);
  return {cam,x,y,project:cam.project,foot:cam.project(s.x,Canada.height(s.x,s.z)+.08,s.z),tilt,r,dist:v.dist,zoom:overview}
 }
 function worldAt(px,py){
  if(!cam||!view)return null;
  const slope=(py-cam.cy)/cam.focal;
  let offset=(slope*view.dist-view.y*(cos(view.tilt)-slope*(gl?sin(view.tilt):0)))/max(.18,sin(view.tilt)+(gl?slope*cos(view.tilt):0));
  offset=clamp(offset,-96,96);
  const sep=gl?view.dist-offset*cos(view.tilt)+view.y*sin(view.tilt):view.dist;
  const side=(px-cam.cx)*sep/cam.focal,ca=cos(view.angle),sa=sin(view.angle);
  return {x:view.x+side*ca+offset*sa,z:view.z-side*sa+offset*ca}
 }
 function atlas(el,s){
  if(!ready)return [];
  const w=el.width,h=el.height,c=el.getContext('2d');
  if(!mapCache){
   const f=fit(w,h,-.34,1.19,2.45,.89,.81,.5,.5);
   const v=camera(f.base,w,h,f.dy,f.dx);v.fog=.0001;
   mapCache={view:v,im:new ImageData(raster(scene,v),w,h)}
  }
  const {view:v,im}=mapCache;c.putImageData(im,0,0);
  if(s){
    for(let p of s.pollen>=Flight.goal?s.leaves:s.patches){
      if(p.visited)continue;
      const [x,y]=v.project(p.x,1,p.z);
      c.beginPath();c.arc(x,y,p.host?11:5.4,0,PI*2);c.fillStyle=p.host?'#91fff0':'#ffe17b';c.fill();c.lineWidth=2;c.strokeStyle='#364421';c.stroke()
    }
  }
  const dots=Canada.marks.map(([n,X,Z,H],i)=>{
    const [x,y]=v.project(X,H,Z);
    c.beginPath();c.arc(x,y,19,0,PI*2);c.fillStyle=s?.seen.has(i)?'#166c57':'#082c2b';c.fill();c.strokeStyle=s?.focus?.mark===i?'#94fff1':'#ffe8a7';c.lineWidth=3;c.stroke();c.fillStyle='#fff6de';c.font='bold 23px Sol,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i+1,x,y+.4)
    return [x,y]
  });
  if(s){
    const [x,y]=v.project(s.x,.7,s.z);
    c.save();c.translate(x,y);c.rotate(s.angle-Canada.yaw-.34);
    c.beginPath();c.moveTo(0,-21);c.lineTo(13,15);c.lineTo(0,9);c.lineTo(-13,15);c.closePath();c.fillStyle='#ff7436';c.fill();c.strokeStyle='#fffdf1';c.lineWidth=3;c.stroke();c.restore()
  }
  return dots
 }
 function clear(){cacheView='';cacheTitle='';overview=0;dt0=0;eye=null;closeUp=0}
 return {load,title,follow,worldAt,atlas,clear,bake,get ready(){return ready},get gl(){return !!gl}};
})();
