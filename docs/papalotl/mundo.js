'use strict';
const Scene=(()=>{
const cv=document.getElementById('world'),g=cv.getContext('2d',{alpha:true}),cl=Flight.limit,PI=Math.PI,TAU=2*PI,
cos=Math.cos,sin=Math.sin,mix=(a,b,f)=>a+(b-a)*f,sat=x=>cl(x,0,1),smooth=x=>sat(x)**2*(3-2*sat(x));
let W,H,U,A,B,Y,V,ratio,portrait,shading;
const img={},reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const dust=[];
let seed=143;
const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
const ambient=Array.from({length:102},()=>[rand(),rand(),rand(),rand(),rand()]);
function resize(){
 W=cv.clientWidth;H=cv.clientHeight;U=Math.min(H,W/1.12);
 portrait=W<H*1.2;A=Math.min(W*.387,H*.79);B=H*(H<480?.22:.225);Y=H*(portrait?.593:.60);V=H*.355;
 ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1340000/(W*H)));cv.width=Math.round(W*ratio);cv.height=Math.round(H*ratio);g.setTransform(ratio,0,0,ratio,0,0);
 shading=g.createRadialGradient(W*.5,H*.47,U*.20,W*.5,H*.50,Math.hypot(W,H)*.55);shading.addColorStop(0,'rgba(0,23,29,0)');shading.addColorStop(.68,'rgba(0,18,21,.19)');shading.addColorStop(1,'rgba(0,14,18,.77)');
}
resize();window.addEventListener('resize',resize);
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function sprite(a,x,y,w,h,alpha=0,high=220){
 let c=surface(w,h),p=c.getContext('2d');p.drawImage(a,x,y,w,h,0,0,w,h);
 if(alpha){let pix=p.getImageData(0,0,w,h),d=pix.data;for(let i=3;i<d.length;i+=4)d[i]=255*smooth((d[i]-alpha)/(high-alpha));p.putImageData(pix,0,0)}
 return c
}
function prepare(){
 let a=img.fauna,b=img.flora,c=img.leaf;
 ['ferns','rock','bush','cosmos','sage','flower'].forEach((k,i)=>img[k]=sprite(b,i%3*512,i<3?0:512,512,512,23,157));
 img.mantis=sprite(a,633,616,625,578,120,209);img.spider=sprite(a,45,612,548,610,142,225);
 img.host=sprite(c,0,0,590,623,34,178);img.leaf=sprite(c,620,0,630,610,40,179);
 img.wing=sprite(a,321,72,311,457,134,220);
 const p=img.wing.getContext('2d');
 p.globalCompositeOperation='destination-out';p.beginPath();p.moveTo(0,0);p.lineTo(140,0);p.lineTo(140,46);p.lineTo(110,63);p.lineTo(53,111);p.lineTo(17,160);p.lineTo(0,174);p.fill();
 img.thumb=sprite(b,1033,537,480,331,15,150);
 let count=document.querySelector('#tally canvas');count.getContext('2d').drawImage(img.thumb,0,5,86,60);
 delete img.flora;delete img.fauna;
}
function load(){
 return Promise.all([Twin.load(),...['fauna','flora','leaf'].map(k=>new Promise((resolve,reject)=>{
 const el=new Image();el.onload=()=>{img[k]=el;resolve()};el.onerror=reject;el.src='art/'+k+'.webp';
 }))]).then(prepare)
}
function orb(x,y,r,color){g.beginPath();g.arc(x,y,Math.max(.1,r),0,TAU);g.fillStyle=color;g.fill()}
function glow(x,y,r,col,alpha=1){
 if(!(r>0)||x+r<0||x-r>W||y+r<0||y-r>H)return;
 const key='glow'+col;
 if(!img[key]){
 let buf=surface(160,160),ctx=buf.getContext('2d'),gr=ctx.createRadialGradient(80,80,1,80,80,80);
 gr.addColorStop(0,col);gr.addColorStop(.29,col+'a2');gr.addColorStop(1,col+'00');ctx.fillStyle=gr;ctx.fillRect(0,0,160,160);img[key]=buf;
 }
 let a=g.globalAlpha;g.globalAlpha*=sat(alpha);g.drawImage(img[key],x-r,y-r,r*2,r*2);g.globalAlpha=a;
}
function star(x,y,r,color){
 g.fillStyle=color;g.beginPath();g.moveTo(x,y-r*1.43);g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r*1.43);g.quadraticCurveTo(x,y,x-r,y);g.quadraticCurveTo(x,y,x,y-r*1.43);g.fill()
}
let menuYaw=0;
function label(x,y,name,color,small=false){
 const fs=small?12:cl(W/94,13,16);
 g.font='700 '+fs+'px Sol, sans-serif';
 let w=g.measureText(name).width+22,h=fs+14;
 if(x<w*.5+3||x>W-w*.5-3||y<h+18)return null;
 let dx=x-w*.5,dy=y-h-21;
 g.strokeStyle=color;g.lineWidth=1.5;g.beginPath();g.moveTo(x,y-3);g.lineTo(x,y-24);g.stroke();
 orb(x,y,5,'#092321');orb(x,y,3.3,color);
 g.fillStyle='#062b2be6';g.beginPath();g.roundRect(dx,dy,w,h,h*.5);g.fill();g.strokeStyle='#fbf4c251';g.lineWidth=1;g.stroke();
 g.fillStyle='#fff7de';g.textAlign='center';g.textBaseline='middle';g.fillText(name,x,dy+h*.5);
 return [dx,dy,w,h+20]
}
function menu(t){
 g.clearRect(0,0,W,H);
 const m=Twin.title(W,H,menuYaw);
 if(m){
   let phone=W/H<=.8;
   g.save();g.lineCap=g.lineJoin='round';g.lineWidth=phone?1.45:2.2;
   for(let i of [0,2,4]){
    const [name,x,z,h]=Canada.marks[i],p=m.project(x,h,z);
    if(phone||H<550){orb(p[0],p[1],5.1,'#103435');orb(p[0],p[1],3.6,'#ffd57d')}
    else label(p[0],p[1],i===0?'Acceso':name,'#ffdb83',true)
   }
   if(img.wing){

    const fx=phone?W*.73:W*.825,fy=phone?H*.37:H*.245;
    const radius=phone?Math.min(W*.255,H*.134):U*.214;
    const ax=fx+sin(.63*t)*radius*.1,ay=fy+cos(1.2*t)*radius*.05;
    glow(ax,ay,radius*.86,'#ffe091',.23);
    for(let i=0;i<23;i++){
     let r=i/23,f=t*1.7;
     let x=ax-radius*(r*.99+sin(2.2*r)*.33),y=ay+radius*(r*.61+sin(r*4)*.26);
     g.globalAlpha=(1-r)*.85;orb(x,y+6*cos(i*81+f),1+sin(i+f)*.72,'#fff2aa')
    }
    g.globalAlpha=1;
    butterfly(null,ax,ay,radius,.52,.24+.47*sin(t*4.7),.84)
   }
   g.restore()
 }
 for(const [a,b,c,d,e] of ambient){
  let x=W*((a+t*.008*(1+c))%1),y=H*((b+2-t*.011*d%1+sin(c*38+t*.65)*.02)%1);
  let w=(sin(t*(1.1+d*1.25)+e*70)*.5+.5)**2;
  if(!portrait&&x<W*.47&&y>H*.25&&y<H*.74)w*=.22;
  g.globalAlpha=.87*w;let r=.55+e*1.1;
  glow(x,y,r*7,'#ffc446',.54);orb(x,y,r,'#fff1aa');if(e>.92)star(x,y,r*2.9,'#fff6c0')
 }
 g.globalAlpha=1
}
function place(a,x,y,w,ax=.5,ay=.5,mirror=false){
 let h=w*a.height/a.width;if(x+w<0||x-w>W||y+h<0||y-h>H)return;
 if(mirror){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(a,-w*ax,-h*ay,w,h);g.restore()}
 else g.drawImage(a,x-w*ax,y-h*ay,w,h);
}
function butterfly(s,x,y,size,bank,open,pitch=.68){
 g.save();g.translate(x,y);g.rotate(bank);
 let m=size/634;g.scale(m,m);
 for(const j of [-1,1]){
  const theta=open+j*(s?s.lean*.62:0);
  g.save();g.translate(5*j,0);
  g.transform(j*cos(theta),-sin(theta)*Math.sqrt(1-pitch*pitch),0,pitch,0,0);
  g.drawImage(img.wing,-2,-190,311,457);g.restore();
 }
 g.lineCap='round';g.strokeStyle='#2e1818';g.lineWidth=5;
 for(let j of [-1,1]){g.beginPath();g.moveTo(5*j,-48);g.quadraticCurveTo(41*j,-144,82*j,-157);g.stroke();orb(82*j,-157,6,'#241512')}
 g.fillStyle='#20141b';g.beginPath();g.ellipse(0,50,16,94,0,0,TAU);g.fill();
 for(let k=0;k<5;k++){g.strokeStyle='#976544';g.lineWidth=2.5;g.beginPath();g.moveTo(-12,58+k*15);g.quadraticCurveTo(0,66+k*15,12,58+k*15);g.stroke()}
 orb(0,-48,19,'#14101a');g.fillStyle='#180f14';g.beginPath();g.ellipse(0,-2,22,51,0,0,TAU);g.fill();
 for(let j of [-1,1]){orb(j*11,-52,5,'#fff2be');orb(j*14,-20,4,'#f9e5bb');orb(j*12,12,3,'#ffdbad')}
 g.restore()
}
const picks=[],prizes=[];
const unit=(f,z)=>f.r*cl(f.dist/z,.17,2.4);
function pick(x,y){
 let best=Infinity,target=null;
 for(let a of picks){
  const d=Math.hypot(x-a.x,y-a.y);
  const score=d+(a.p.green?30:0);if(d<a.rad&&score<best){target=a.p;best=score}
 }
 return target||Twin.worldAt(x,y)
}
// Leaf clusters in clearings, placed against the footprint of the CECA mesh.
const understory=[[67.8,60.5,1.23,0],[64.6,54.2,1.3,0],[66.4,51.2,2.19,2],[62.48,57.75,1.4,1],[60.3,56,1.16,0],[72.61,53.88,1.69,2],[63.59,62.89,1.82,2],[-38,15,0.83,2],[47.6,2.5,1.84,0],[-58,4.5,1.96,0],[33.1,15.2,1.13,2],[-51.7,8.7,1.28,0],[24.8,5.9,1.98,0],[-70.2,-60.8,0.72,0],[33,29.3,1.15,2],[15.8,-28.3,2.8,0],[21.5,-27,1.61,0],[-75.1,-58.8,0.72,0],[-54,6.6,0.87,0],[48.4,7.8,0.76,0],[-77.5,-67.5,0.72,0],[39.5,57.3,2.64,2],[-66.7,-48.6,0.84,0],[-1,-11.6,0.73,0],[-57.1,-62.2,0.78,2],[-29.7,20.6,0.87,0],[-70.9,-47.3,2.2,1],[9.6,-18.7,2.03,0],[-74.7,-48,0.8,0],[12.4,11.3,2.4,0],[-39.4,5.2,0.86,0],[7,-19.2,1.22,2],[-41.9,0.8,1.58,2],[61.1,46.1,0.8,1],[-4.1,16.3,0.77,0],[52.5,42.6,2.23,2],[38.2,53.7,2.39,2],[50,44.5,1.65,0],[52.2,59.7,0.9,2],[52.4,12.4,1.78,1],[26.2,-1.5,1.03,0],[-26.3,23.5,1.84,2],[70.4,39.1,1.37,0],[58.3,38.3,1.46,2],[49.3,59.9,2.85,1],[32.3,34.2,0.75,0],[-57.7,-58.5,1.31,0],[-75.8,-53,2.37,0],[73.4,42.3,1.31,2],[-1.3,17.6,1.39,0],[49.9,6.2,2.7,2],[2.1,21.5,0.75,0],[-70.5,-42.7,2.9,2],[-76.4,-64.6,1.91,0],[-41.3,15.1,1.83,2],[-38.8,-42.9,0.86,0],[59.1,42.6,2.31,2],[16.1,-17.8,0.85,1],[31.4,49.2,0.72,0],[-35.7,13.2,0.73,0],[-1.1,22.5,2.36,2],[33,-1.6,0.73,2],[67.8,28.8,0.96,0],[47.7,9.2,0.78,0],[-43.7,9.1,1.79,2],[23.7,15.2,0.74,1],[-36.9,5.8,2.93,0],[-74.4,-66.1,1.15,0],[-24.3,17.1,0.78,0],[61,60.6,1.01,0],[-47.4,8.9,0.72,0],[-76.8,-59.9,1.97,2],[35,31.8,1.35,0],[-76.3,-57.6,1.22,0],[-53.5,-56.4,0.74,1],[-54.4,-50.9,0.98,1],[52.4,6.5,0.72,2],[-56.8,-9.6,2.26,2],[20.2,-12.7,0.81,0],[41.2,52.5,2.32,0],[32.7,5.9,0.72,0],[43.9,-0.7,1.57,0],[40.2,13.8,0.73,2],[50.3,31,0.72,0],[-47.9,-27.7,1.17,0],[61,48.4,1.33,2],[55.7,36.3,1.61,2],[45.7,58.5,2.04,0],[59.7,51,2.82,0],[-63.6,-62.7,2.7,2],[37.9,-7.4,0.74,2],[-60.3,-35,1.55,0],[-68,-65.1,1.88,0],[-2,33,0.95,0],[21.2,-9.9,2.68,2],[31.1,41.1,0.78,2],[28,-1.6,1.26,1],[51.5,38.2,1.16,2],[30.9,33,1.88,0],[-71.7,-50.3,0.74,0],[-72.7,-55.6,0.74,0],[-69.1,-45.2,0.73,2],[21.2,-32.3,1.52,0],[-52.6,5.3,0.73,0],[10.5,-6.5,2.19,0],[3.6,18.7,1.34,0],[-43.2,-40.9,1.65,0],[31.3,3.8,0.86,0],[-57.7,-47.7,0.95,1],[-34.8,-43.8,1.47,2],[35.5,39,0.81,0],[43,48.2,1.06,2],[-73.1,-49.1,1.91,2],[-63.1,-41.8,0.87,1],[-29.6,5.2,1.01,0],[-21.8,18.7,1.32,2],[28.8,-27.8,2.41,0],[37.6,9.1,0.94,0],[50.2,56.2,2.24,0],[1.6,31.2,2.53,1],[42.5,55.2,0.72,0],[-32.7,18.3,0.72,2],[11.8,-10.4,1.16,0],[-73.6,-44.3,1.21,0],[-17.1,13.9,2.41,0],[34.9,44.4,2.34,0],[-25.4,-38.9,1.69,0],[-11.4,14.9,2.62,0],[-30.4,14,1.78,0],[51.5,20.5,1.65,0],[61.7,63.4,0.73,0],[6.5,-16.9,1.3,0],[8.4,12.2,1.89,0],[47.6,5.2,1.23,0],[20,-36.5,0.72,2],[39.3,-13,1.31,2],[41,27.8,1.8,0],[64.8,27.5,0.76,0],[-63.3,-54.5,0.89,0],[51.5,18,1.02,0],[54.1,34.6,1.68,0],[18.9,16.1,0.77,2],[30,-37.7,0.77,0],[-46.3,-1.4,1.61,2],[-58.9,-51.5,1.6,2],[-67.2,-59.1,1.99,0],[-8.7,31.3,0.83,2],[-29.8,10.7,0.84,0],[18.6,-17.2,1.91,0],[31.1,50.8,0.72,0],[14.5,-8.8,2.11,2],[-72.8,-52.9,0.75,2],[56.9,8.4,1.97,0],[-72.3,-58.8,2.27,0],[-60.7,-56.7,0.79,1],[54.5,12.8,1.53,0],[22.4,-37.8,2.57,0],[37.6,1.7,1.95,0],[44.8,49,1.76,0],[31.6,12,0.73,2],[-14.7,15.4,0.79,0],[-39.1,-45.7,0.95,0],[37.8,-16.3,0.73,0],[-0.7,30.9,1.02,0],[-34.1,6.1,0.78,2],[54.1,27.8,0.76,2],[33.1,36.8,0.85,2],[15.6,-37.8,1.8,1],[-1.1,19.2,0.72,0],[3.1,-0.7,1.25,2],[-47.3,0.7,1.94,0],[-51.4,11,2.17,0],[9.2,-30.3,0.83,2],[4.4,37.6,1.47,0],[56.2,49.1,1.3,0],[-47.6,6.3,2.95,0],[33.7,0,1.13,0],[34.6,36.6,1.15,0],[17.6,-36.8,0.72,2],[32.2,-34.8,0.99,2],[15.6,-14.8,1.26,2],[33.9,-20.3,0.86,2],[1,25.5,0.74,0],[-48.3,13,0.72,1],[38.3,50.5,1.62,0],[-62.2,1,0.72,2],[54.2,22.6,1.11,0],[-0.2,34.5,1.48,0],[-60.4,-53,1.15,0],[18.8,-26.5,1.81,0],[58.5,32.1,1.54,0],[45.6,54.8,0.91,2],[23.4,2.6,0.84,0],[45.7,6.8,1.36,2],[60.4,22.6,0.72,0],[35.4,25.4,0.72,0],[56.8,13.2,0.85,1],[-60.7,-46.7,0.72,0],[-51.6,-24.9,0.73,2],[60.6,40.7,0.9,0],[20.8,-23.6,1.03,0],[55.7,39.4,0.86,0],[13.3,-5.1,0.72,1],[-70.7,-63.1,2.64,2],[0.4,17,0.85,0],[50.2,40.3,0.92,2],[-52.5,0.7,1.46,2],[52.9,24.3,0.78,0],[21.2,0.3,1.79,0],[7.9,26.2,0.74,0],[37.1,-14,2.01,0],[2.9,11.3,2.73,0],[61.5,39.7,0.74,0],[-60.2,4.6,1.42,0],[-28.4,7.8,1.34,0],[32.4,-26.2,1.2,0],[3,-3.3,0.75,0],[-42.5,10.7,0.86,2],[-31.3,18,1.05,0],[16.4,-4.6,1.16,2],[34.4,28,1.43,0],[28.3,-34.8,0.93,0],[53.7,58,2.78,0],[-44.8,-33.3,1.62,0],[-41,12.2,2.05,2],[-63.2,3.4,0.94,1],[40.6,5.9,2.06,2],[-50.8,-59,1.48,0],[-45.8,14,1.25,2],[53.7,53.8,0.81,0],[-61,-58.7,0.72,2],[-24.8,7.6,0.73,0],[43.8,4.9,1.95,0],[29.2,13,0.75,0],[40.9,32.2,0.77,0],[-61.5,-60.9,0.72,0],[5.4,-1.5,0.92,0],[33.2,24.1,1.29,0],[-47.4,-30.5,2.76,2],[38.3,28.2,0.81,1],[-8,20.3,3,0],[-24,5.8,0.78,0],[-66.1,-44.2,1.04,2],[-74.3,-46.2,0.91,2],[-19.5,14.1,0.73,2],[-71.4,-40.3,0.73,1],[24.7,-18.4,2.31,0],[32.8,26.6,1.14,2],[22,15.3,0.74,2],[27.4,-23.1,1.2,0],[27.3,8.7,3,0],[24.5,-10.6,0.84,0],[44.8,28.4,1.76,0],[3.5,9,1.15,1],[12.9,-15,0.77,2],[-26.5,11.2,2.81,0],[-67.2,-61.7,1.62,2],[-59.2,2.1,0.84,2],[24.7,-36.9,0.76,2],[-71.5,-54.8,0.72,0],[-65.5,-54.3,2.19,0],[42.9,57.2,1.76,0],[1.6,23.1,1.03,2],[-55.1,3.8,1.06,2],[-27.6,19.1,1.48,2],[-44.3,3.4,0.72,2],[-50.9,4.1,1.02,1],[60.3,37.1,1.17,2],[4.9,-9.2,0.73,0],[72.3,38.2,1.11,0],[34.6,51.8,1.49,0],[62.9,16.5,0.87,0],[-70.1,-51.2,1.73,0],[27.1,1.6,0.78,2],[-69.6,-54.8,1.36,0],[37.1,12.3,1.12,2],[56.2,29,2.45,2],[16.4,-24.8,0.79,2],[-65.3,-42.5,1.73,0],[29.7,-40.4,0.82,0],[19,-23,0.74,2],[-37.8,-44.4,1.07,2],[-15.7,-18.6,0.72,0],[78,55.8,1.48,0],[-58.9,-48.9,0.88,2],[-79.4,-67.3,1.93,2],[35.8,-25.4,0.75,0],[38.5,46.9,0.88,2],[-68.8,-39.4,2.68,0],[35,49.5,0.73,2],[-34.6,7.5,0.94,0],[-45.1,-35.8,0.74,0],[44,53,1.15,1],[40.8,-3.1,1.28,0],[78.9,58.6,1.07,0],[32,-13.8,0.88,0],[-72.6,-66,0.77,2],[17.1,-19.7,0.73,1],[-54.1,10.3,0.81,2],[28.8,-17.5,1.02,0],[32.3,9.6,1.99,1],[3,-8,1.53,2],[35.8,-18.3,1.05,1],[20.7,17.3,1,0],[21.1,-13.7,0.77,0],[12,-26.6,1.58,1],[-44,11.5,0.79,1],[23.8,-20.3,0.72,2],[23.9,-1.4,1.93,0],[14,-23.7,0.94,2],[32.7,43.3,0.79,0],[-26.3,21.1,1,1],[-62.4,-57.4,1.67,1],[58,61.5,1.66,2],[3.9,22.3,0.78,0],[21.4,-19.9,0.92,0],[-35.3,15.5,1.54,2],[-25.4,8.7,0.74,0],[61.9,43.4,0.77,1],[14.6,-18.7,0.72,0],[-70.2,-57.9,0.95,0],[-33,13.7,2.12,0],[-28.8,14.8,0.75,0],[5.1,17.7,0.96,2],[-61.2,-63.4,1.35,2],[-14.1,0,0.92,2],[-39.1,16.9,1.06,1],[52.8,51.6,1.13,2],[49.5,27.7,0.74,1],[50.9,10.9,1.51,2],[32.8,-33.1,0.8,0],[54.5,50.5,2.04,1],[59.4,63.8,2.04,0],[28.7,3.3,2.74,1],[-14.7,12.9,1.66,0],[-60.2,-0.8,2.05,0],[-79,-64,1.46,0],[6.3,12.5,0.76,0],[-10.9,20.1,0.78,2],[27,-29.7,1.65,2],[6.1,1.1,2.96,0],[-47.1,-20.6,0.72,2],[39.1,12.2,1.78,0],[49.8,18.8,0.96,0],[6.8,7.8,0.98,2],[-23.7,20.3,0.81,0],[1.6,35.2,0.74,2],[-62.1,-49.5,1.86,0],[-37.3,18.5,0.92,2],[33.8,8.1,1.2,2],[30.5,46.6,1.18,0],[38,34.7,0.86,2],[11,-48.2,1.34,0],[-75.7,-55.6,0.82,2],[10.6,-13.4,1.01,2],[-20.7,8.4,0.99,2],[-34.1,-23.6,0.75,0],[-31.1,20.5,0.78,0],[57.7,59.2,0.84,2],[-25.9,18.9,0.72,0],[-63.2,-36.9,1.73,1],[67.1,26.1,1.48,0],[9.7,9.8,1.23,0],[63.1,41,0.72,0],[9.1,-16.6,0.82,0],[30.5,14.9,1.26,2],[-4.1,23.9,1.76,2],[-21.5,12.4,0.84,1],[-13,17.3,1.11,0],[-55.4,-60.7,1.56,0],[-55.9,-51,1,0],[-28.3,21.9,1.54,2],[-55.8,-56.1,2.81,0],[-40.8,-42.6,0.92,2],[-57.9,-61,0.85,0],[62.8,48.3,0.93,0],[-64.4,-40,0.75,0],[-68.4,-52.8,1.4,0],[-28.4,-40,1.26,0],[16.5,-6.4,0.81,0],[-59.2,7.2,2.23,1],[41.2,12.2,0.95,0],[47.3,27.9,1.1,2],[53.9,6.9,0.73,1],[4.1,14.9,2.17,1],[-23.9,13.8,1.39,0],[4.7,32.9,1.05,0],[-59.6,-63.3,0.81,0],[-44.9,6.9,1.29,2],[-66.9,-46.1,0.76,0],[-36.6,11.1,0.77,1],[57.9,34.6,2.87,0],[17.7,-13.9,0.96,2],[48.7,17.5,0.82,0],[49.2,20.6,1.93,2]];
const leaves=understory.map(([x,z,reach,k],i)=>k!==1&&reach>=.8&&Canada.height(x,z)<.58?
 {x,z,h:cl(.62*reach,.65,2.25),id:'fronda'+i,green:true}:null);
const [groundLeaves,grassSeed]=[[],0x798f23];
let leafRand=grassSeed;
function grassRandom(){leafRand=(Math.imul(leafRand,1664525)+1013904223)>>>0;return leafRand/4294967296}
function meadow(){
 const colors=['#50793d','#a4b340','#73954b','#385c37','#bad457','#448044'];
 for(let i=0;i<7;i++){
  const tile=surface(160,96),c=tile.getContext('2d');
  c.save();c.translate(80,72);c.scale(1,.27);
  let sh=c.createRadialGradient(0,0,0,0,0,71);sh.addColorStop(0,'#293c1f7a');sh.addColorStop(1,'#37482000');c.fillStyle=sh;c.fillRect(-75,-75,150,150);c.restore();
  for(let j=0;j<40;j++){
    const x=80+(grassRandom()-.5)*110,y=63+grassRandom()*19;
    const h=7+grassRandom()*32,dx=(grassRandom()-.5)*52;
    c.fillStyle=colors[Math.floor(grassRandom()*colors.length)];c.beginPath();c.moveTo(x-2,y);c.quadraticCurveTo(x+dx*.22,y-h*.79,x+dx,y-h);c.quadraticCurveTo(x+dx*.42,y-h*.68,x+2,y);c.fill();
    if(i%3===1&&j%6===0){
     c.fillStyle='#f4e8a6';c.beginPath();c.ellipse(x+dx,y-h,3.6,2.4,0,0,TAU);c.fill();
    }
  }
  groundLeaves.push(tile)
 }
}
function thicket(f,s){
 if(!groundLeaves.length)meadow();
 if(f.zoom>.83)return;
 const near=1-smooth((f.zoom-.37)*2);
 const visible=[],natural=[img.ferns,img.rock,img.bush];
 for(let i=0;i<understory.length;i++){
  const [x,z,reach,k]=understory[i];
  let dx=x-s.x,dz=z-s.z;
  const range=Math.sqrt(dx*dx+dz*dz);
  if(range>29+s.h)continue;
  const b=f.project(x,.05,z);
  if(b[2]<1)continue;
  const r=unit(f,b[2]),w=Math.min(r*reach,H*.57);
  if(b[0]<-w*1.34||b[0]>W+w*1.34||b[1]<-w*.5||b[1]>H+w*1.35)continue;
  visible.push([b[0],b[1],w,i,k,range,r]);
 }
 visible.sort((a,b)=>a[1]-b[1]);g.save();
 for(const [x,y,w,i,k,range,r] of visible){
   const alpha=near*(1-smooth((range-s.h-16)/13));
   const c=natural[k];
   const dir=i%2?1:-1;
   g.globalAlpha=alpha;
   g.save();g.translate(x,y);g.scale(1,.39);glow(w*.12,w*.03,w*.78,'#042e19',.68);g.restore();
   const wind=(!reduced?.021:0)*sin(s.t*1.26+i*10);
   if(leaves[i]&&w>23&&alpha>.55)picks.push({x:x+.36*w*wind,y:y-w*.45,rad:Math.max(19,w*.45),p:leaves[i]});
   const small=(i%5===2?img.bush:img.ferns);
   if(w>21)place(small,x+dir*w*.35,y+.01*w,w*.53,.5,.92,dir>0);
   g.save();g.translate(x,y);g.rotate(wind);place(c,0,0,w,.5,.91,dir===1);g.restore();
   if(r>24){
    g.globalAlpha=alpha*.87;
    place(groundLeaves[i%7],x-dir*.34*w,y+.055*w,w*.69,.5,.84);
    place(groundLeaves[(i+1)%7],x+dir*.6*w,y+.085*w,w*.48,.5,.79,true);
    if(i%3===0)place(groundLeaves[(i+2)%7],x-.68*w,y-.4*w,w*.54,.5,.77)
   }
 }
 g.restore()
}
function dew(x,y,w,k){
  if(w<32||!groundLeaves.length)return;
  g.save();g.globalAlpha*=.89;
  place(groundLeaves[k%7],x-.42*w,y+.03*w,.64*w,.5,.82);
  place(groundLeaves[(k+3)%7],x+.35*w,y+.08*w,.56*w,.5,.82,true);
  if(k%4!==2)place(img.ferns,x+.31*w,y-.04*w,w*.56,.5,.84,k%2!==0);
  g.restore();
}
function silk(x,y,w,t,perc){
 g.save();g.translate(x,y);g.scale(w,w);g.lineCap='round';
 const a=[[-.73,.17],[-.43,-.51],[.34,-.43],[.66,.15],[.21,.41],[-.37,.31]];
 const dx=.043*sin(t*3),dy=-.142+.175*perc;
 g.strokeStyle='#f5ffefbb';g.lineWidth=cl(1.08/w,.004,.023);
 for(let j=0;j<a.length;j++){
  const p=a[j],o=a[(j+1)%a.length];
  g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(dx,dy);g.stroke();
  for(let k=1;k<4;k++){
   const v=k*.236,x0=mix(dx,p[0],v),y0=mix(dy,p[1],v),x1=mix(dx,o[0],v),y1=mix(dy,o[1],v);
   g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo((x0+x1)/2,(y0+y1)/2+.038,x1,y1);g.stroke()
  }
 }
 g.restore();
}
function watch(s,p,x,y,w){
 const caught=s.trap?.p===p,aggro=s.danger===p||caught;
 const age=s.t-p.strike;
 const up=aggro?smooth((s.t-p.wake)*4.5):0;
 const attack=p.result==='caught'&&age<.35?sin(PI*age/.35):0;
 const away=p.hide>s.t?smooth(age*2.45)*smooth((p.hide-s.t)*2.5):0;
 const wave=reduced?0:sin(s.t*2.4+p.id)*.91;
 const raised=caught?1:up*(.54+.46*s.alert);
 const spider=p.hunter==='spider';
 const side=p.id%3===0?-1:1;
 g.save();
 if(spider){
   silk(x,y,w,s.t,up);
   const tx=x+w*(.2*side+.038*wave),ty=y+w*(-.22-.37*away+.31*raised+.31*attack+.028*wave);
   g.beginPath();g.moveTo(x+side*.33*w,y-w*.54);g.quadraticCurveTo(tx,y-.37*w,tx,ty);
   g.lineWidth=cl(.012*w,.7,2);g.strokeStyle='#ffffebd9';g.stroke();
   if(w>38)orb(x+side*.33*w,y-w*.54,w*.017,'#fffdeb');
   g.translate(tx,ty);g.rotate(.12*wave);
   g.globalAlpha*=1-.9*away;
   const u=w*(.445+.13*raised+.15*attack);
   glow(0,0,u*.59,'#2c0d06',.52);
   place(img.spider,0,0,u);
 }else{
   // Hind feet stay on the broad leaf as the head and forelegs lean towards the flower.
   const tip=x+w*side*.165;place(img.leaf,tip,y+.17*w,.94*w,.5,.5,side>0);
   const u=w*(.73+raised*.145+attack*.13-away*.25);
   g.translate(tip+side*w*(.007*wave+.24*away-.13*up-.33*attack),y+w*(.128+.13*away+.015*wave));
   g.scale(-side,1);g.rotate(-.145+.045*wave+.23*raised+.55*attack);
   g.globalAlpha*=1-.85*away;
   glow(0,-u*.32,u*.69,'#112e0f',.42);
   place(img.mantis,0,0,u,.5,.91);
   if(w>40){
     g.strokeStyle='#392815';g.lineWidth=cl(u*.007,.45,1.05);
     for(let j of [-1,1]){
       g.beginPath();g.moveTo(.19*u,-u*.74);
       g.quadraticCurveTo((.17+.08*j)*u,-.83*u,(.19+j*(.23+.05*wave))*u,(-.87+.027*j*wave)*u);g.stroke();
     }
   }
 }
 g.restore();
}
function flowerBed(s,f,o){
 const {p,x,y,w,base}=o,first=s.pollen>=Flight.goal,live=p.host?first:!p.visited;
 const phase=s.t*1.54+p.id*7, age=s.t-p.when;
 const z=p.host?'#4cfde3':'#ffbb34',light=p.host?'#cefff0':'#fff7aa';
 const threatened=p===s.danger||s.trap?.p===p;
 const wave=reduced?0:(sin(phase)*.034+(threatened?.052*sin(s.t*27):0))*w;
 const grow=1+(p.visited&&age<.68?.24*sin(PI*age/.68):0);
 g.save();
 g.save();g.translate(base[0],base[1]);g.scale(1,.31);glow(0,0,w*.79,'#0c2c17',.65);g.restore();
 dew(base[0],base[1],w,p.id);
 if(live)glow(x,y,w*(.97+.1*sin(phase)),threatened?'#ff993a':z,p.host?.88:threatened?.33:.58);
 const size=w*grow;
 if(p.host){
   if(!live)g.globalAlpha=.66;
   place(img.host,x+wave,y+size*.07,size*1.1);
   if(live){place(img.leaf,x+size*.18,y+size*.24,size*(s.perch===p?1:.74),.5,.5);glow(x,y+size*.07,w*.6,'#7dffe4',.38)}
 }else{
   if(!live)g.globalAlpha=.72;
   let plant=img[['flower','cosmos','sage'][p.kind]];
   place(plant,x+wave*.45-w*.35,y+w*.22,size*.55,.50,.46,true);
   place(plant,x+wave*.73+w*.34,y+w*.16,size*.60);
   if(p.visited){
    place(plant,x-w*.58,y+w*.13,size*.48);
    place(plant,x+w*.54,y+w*.29,size*.46,.5,.5,true)
   }
   place(plant,x+wave,y,size*.9,.5,p.kind===0?.34:.43);
   if(p.hunter&&w>13&&(!p.visited||s.t-p.strike<.55)){
     watch(s,p,x+wave*.42,y,w);
     if(!p.visited&&w>26){
       place(plant,x+(p.id%3===0?-.32:.32)*w,y+.31*w,size*.365,.5,.44,true);
     }
   }
 }
 if(live&&!threatened){
   const qty=(!first||p.host)?12:5;
   for(let j=0;j<qty;j++){
     let u=(s.t*.43+j*.753)%1,a=j*2.377+p.id+u*.65;
     const xx=x+w*.49*cos(a)*(.74+u*.4),yy=y+w*(.28+.245*sin(a)-u*.93);
     const r=cl(w*.037,.92,2.45)*(.6+.45*cos(a*5+phase));
     g.globalAlpha=Math.min(1,3.8*sin(PI*u));glow(xx,yy,r*4,z,.7);orb(xx,yy,r,light);
   }
   g.globalAlpha=1;
   const hi=cl(w*.133,3,11)*(.86+.22*cos(phase*2.4));
   star(x+(p.hunter?-.34:.17)*w+wave,y-.39*w,hi,light);
 }
 picks.push({p,x,y,rad:Math.max(25,w*.69)});
 g.restore()
}
function sign(s,f){
 const p=s.guide;
 if(s.danger||s.trap||!p||s.stage!=='play'||p.visited||s.hostFound)return;
 let [x,y,d]=f.project(p.x,p.mark==null?1.52:1,p.z);
 const a=p.mark!=null,col=a?'#fff4cc':p.host?'#a1fff0':'#ffe292';
 const limitY=H<520?66:Math.min(H*.225,125);
 const safe=d>1&&x>27&&x<W-27&&y>limitY&&y<H-42;
 if(safe){
  if(a)label(x,y,Canada.marks[p.mark][0],col,true);
  return
 }
 const vec=Canada.toScreen(p.x-s.x,p.z-s.z);
 const rot=Math.atan2(vec[1],vec[0])-s.view;
 const cx=W*.5,cy=H*.51,r=Math.min((W*.5-42)/Math.abs(cos(rot)),(H*.49-limitY)/Math.abs(sin(rot)));
 x=cx+r*cos(rot);y=cy+r*sin(rot);
 if(y>H-160&&(x<163||x>W-190))y=Math.max(limitY,H-167);
 picks.push({p,x,y,rad:33});g.save();g.translate(x,y);g.fillStyle='#062928df';
 g.beginPath();g.roundRect(-29,-14,58,28,14);g.fill();
 g.fillStyle=col;g.font='bold 13px Sol,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(Math.ceil(Flight.gap(p,s))+' m',0,0);
 g.rotate(rot);const l=17+14*Math.abs(cos(rot))+(reduced?0:2*sin(s.t*5));
 g.beginPath();g.moveTo(l,-6);g.lineTo(l+9,0);g.lineTo(l,6);g.closePath();g.fill();g.restore()
}
function burst(s,p,points){
 const color=p.host?'#aefce5':'#ffed93';
 prizes.push({x:p.x,z:p.z,h:Math.max(s.h,2.2),time:s.t,points,color,mult:p.host?0:s.streak});
 if(reduced)return;
 for(let j=0;j<32;j++){
   const a=TAU*rand(),u=rand()*3.2;
   dust.push({x:p.x,z:p.z,vx:cos(a)*u,vz:sin(a)*u,h:1.65+rand(),vy:rand()*4+2.5,t:s.t,life:.57+rand()*.67,color:j%3?color:'#fff8d5',w:rand()+.7});
 }
}
function sparkles(s,f){
 for(let i=dust.length-1;i>=0;i--){
  let b=dust[i],t=s.t-b.t;
  if(t>b.life){dust.splice(i,1);continue}
  let [x,y,d]=f.project(b.x+b.vx*t,b.h+t*(b.vy-2.3*t),b.z+b.vz*t);
  if(d<=1)continue;
  const r=cl(b.w*unit(f,d)*.083,1,5);
  g.globalAlpha=1-(t/b.life)**2;glow(x,y,r*4,b.color,.52);star(x,y,r,b.color)
 }
 g.globalAlpha=1;
 for(let j=prizes.length-1;j>=0;j--){
  const b=prizes[j],t=s.t-b.time;
  if(t>1.35){prizes.splice(j,1);continue}
  const [x,y,d]=f.project(b.x,b.h,b.z);if(d<=1)continue;
  const size=cl(U*.04,18,29);
  g.save();g.globalAlpha=sat(3.8*(1.35-t));g.textAlign='center';g.textBaseline='middle';
  g.font='bold '+size+'px Sol,sans-serif';g.fillStyle=b.color;g.lineWidth=4;g.strokeStyle='#0c2924bd';g.lineJoin='round';
  let txt='+'+b.points;
  g.strokeText(txt,x,y-size*(2.1+t*2.1));g.fillText(txt,x,y-size*(2.1+t*2.1));g.restore()
 }
}
function grip(tr,x,y,size){
 const n=tr.hits/tr.needed,easeOff=smooth(1-(tr.time-tr.last)*3.4);
 const side=tr.p.id%3===0?-1:1;
 g.save();g.translate(x,y);g.scale(size,size);g.lineCap='round';g.lineJoin='round';
 if(tr.p.hunter==='spider'){
   for(let i=tr.hits;i<tr.needed;i++){
     const a=-.72+i*.49+.08*sin(tr.time*4+i);
     g.save();g.rotate(a);g.beginPath();g.moveTo(-.85,.32-i*.16);
     g.quadraticCurveTo(-.26,.02,.02,.04*easeOff);g.quadraticCurveTo(.42,.03,.83,i*.17-.28);
     g.lineWidth=.028;g.strokeStyle='#213e4175';g.stroke();
     g.lineWidth=.015;g.strokeStyle='#ffffedee';g.stroke();
     for(const j of [-1,1])orb(.42*j,(i*.17-.29)*j*.23,.017,'#ffffff');
     g.restore()
   }
 }else{
   g.scale(side,1);
   const draw=(a,b,c,d,w)=>{
      g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineWidth=w+.019;g.strokeStyle='#354526';g.stroke();
      g.lineWidth=w;g.strokeStyle='#aabb46';g.stroke();
      g.lineWidth=w*.32;g.strokeStyle='#eced8d';g.stroke()
   };
   for(const j of [-1,1]){
     const delta=(.155+.19*n+.066*easeOff)*j;
     draw(.36,-.38,.49,delta,.042);
     draw(.49,delta,.023,delta*.54,.059);
     draw(.023,delta*.54,-.127,delta*.41,.026);
     for(let k=0;k<4;k++)draw(.12+k*.065,delta*(.64+.061*k),.09+k*.065,delta*(.43+.061*k),.009)
   }
 }
 g.restore()
}
function render(s){
 g.clearRect(0,0,W,H);
 const f=Twin.follow(s,W,H),low=s.stage==='egg',host=s.perch;
 const landing=low?smooth(s.landing*1.4)*smooth((2.8-s.landing)*1.57):0;
 g.save();g.globalAlpha=.68;g.fillStyle=shading;g.fillRect(0,0,W,H);g.restore();
 picks.length=0;
 thicket(f,s);
 let buds=[];
 for(const list of [s.patches,s.leaves])for(let p of list){
  let [x,y,d]=f.project(p.x,1.54,p.z);
  if(d<1||Flight.gap(s,p)>75+f.zoom*50)continue;
  const w=cl(unit(f,d)*(p.host?2.82:2.08),p.host?29:18,Math.min(H*.37,W*.59));
  if(x<-w||y<-w||x>W+w||y>H+w)continue;
  buds.push({p,x,y,w,base:f.project(p.x,.07,p.z)})
 }
 buds.sort((a,b)=>a.y-b.y);
 for(let o of buds)flowerBed(s,f,o);
 if(!reduced){
  for(let i=0;i<52;i++){
    const [a,b,c,d,e]=ambient[i],k=s.t*(.65+e);
    const x=W*((a*4+k*.016)%1),y=H*((2+b-k*.012%1+sin(k*.33+c*50)*.03)%1);
    const r=.55+e*1.1;g.globalAlpha=.72*(.5+.5*sin(k+e*50))**2;
    glow(x,y,r*5,'#ffeaa2',.6);orb(x,y,r,'#fff0aa')
  }
  g.globalAlpha=1
 }
 if(s.aim&&!s.aim.bed){
  const [x,y,d]=f.project(s.aim.x,.38,s.aim.z);
  if(d>1){glow(x,y,22,'#fff4b5',.62);star(x,y,7+sin(s.t*6),'#fff9d5')}
 }
 const size=cl(U*.148,74,132)*(1-.44*f.zoom)*(1-.19*sat((s.h-2)/20));
 let x=f.x,y=f.y+(reduced?0:sin(s.t*3.1)*size*.036*(1-s.settled)),turn=s.angle-s.view;
 const flinch=s.t-s.recoil,roll=smooth((s.t-s.swirl)/.51),sweep=sin(roll*PI);
 if(!reduced){
  if(flinch<.66)turn+=.88*sin(16*flinch)*(1-flinch/.66);
  if(sweep>0){x+=sweep*cos(turn)*size*.44;y+=sweep*sin(turn)*size*.44;turn+=.69*sin(roll*TAU)}
 }
 const [fx,fy,fd]=f.foot;
 if(fd>0){g.save();g.globalAlpha=.55/(1+.13*s.h);g.translate(fx,fy);g.scale(1,.44);glow(0,0,size*.48,'#041510');g.restore()}
 if(!reduced&&s.speed>1){
   for(let i=Math.min(s.trail.length-1,s.boost>0?21:10);i>=1;i--){
     const q=s.trail[i],p=f.project(q.x,q.h,q.z),k=sat(1-(s.t-q.t)/(s.boost>0?.86:.55));
     if(p[2]<1)continue;
     for(let j of [-1,1]){
       const a=p[0]+j*size*.24*cos(q.a-s.view),b=p[1]+j*size*.24*sin(q.a-s.view)+sin(q.t*24)*3;
       glow(a,b,size*.12*k,'#ffc159',.45*k);orb(a,b,2*k,'#fff3b0')
     }
   }
 }
 if(s.pollen>=3&&!low&&s.trail.length>12){
   const q=s.trail[12],p=f.project(q.x,q.h+.5,q.z);
   if(p[2]>1)butterfly(null,p[0]-size*(.66+.14*cos(s.t*2)),p[1]+size*(.24+.16*sin(s.t*2.7)),size*.39,q.a-s.view+.33*sin(s.t*3),.22+.73*sin(s.t*19),.82)
 }
 if(low){
   const [a,b,d]=f.project(host.x,1.54,host.z),r=cl(unit(f,d)*2.82,29,Math.min(H*.37,W*.59));
   const ex=a+.17*r,ey=b+.22*r;
   const lift=smooth((s.landing-1.02)*2.25);x=mix(x,ex-size*(.06+.38*lift),landing);y=mix(y,ey-size*(.17+.37*lift),landing);
   turn+=landing*Math.atan2(sin(.55-turn),cos(.55-turn));
   if(s.landing>1.03){
    glow(ex,ey,r*.23,'#fffad5',.86);
    g.fillStyle='#fffad9';g.beginPath();g.ellipse(ex,ey,r*.043,r*.058,-.1,0,TAU);g.fill();
    star(ex+r*.045,ey-r*.06,4,'#fffdf0')
   }
 }
 const rest=s.settled,trap=s.trap;
 let theta=low?.55+.35*sin(s.t*6):s.boost>0?.09+sweep*.87:(.21+(reduced?.26:.73)*sin(s.beat));
 if(s.landed){
   const seat=picks.find(a=>a.p===s.landed);
   if(seat){
     const sway=reduced||s.landed.green?0:.023*seat.rad*sin(s.t*1.54+s.landed.id*7);
     x=mix(x,seat.x+sway,rest);y=mix(y,seat.y-size*.06,rest)
   }
   g.save();g.globalAlpha=rest*.52;g.translate(x,y+size*.12);g.scale(1,.35);glow(0,0,size*.49,'#271909');g.restore();
   g.save();g.translate(x,y);g.rotate(turn);g.strokeStyle='#301911';g.lineWidth=1.35;
   for(const j of [-1,1])for(let i=0;i<3;i++){
     const dy=(.058*i-.025)*size;
     g.beginPath();g.moveTo(0,dy);g.lineTo(size*.056*j,dy-.026*size);g.lineTo(size*(.08+i*.022)*j,dy+.067*size);g.stroke()
   }
   g.restore();
 }
 const fold=reduced?1.13:1.29+.09*sin(s.t*2.31)-.83*Math.pow(.5+.5*cos(s.t*1.22),7);
 theta=mix(theta,fold,rest);
 if(trap){
   const jerk=reduced?0:Math.max(0,1-(trap.time-trap.last)*3.6);
   y-=jerk*size*.19;
   x+=(reduced?0:size*(.034+.07*jerk)*sin(trap.time*31));
   turn+=reduced?0:sin(trap.time*23)*(.1+.24*jerk);
   theta=.33+(reduced?0:.25+.48*jerk)*sin(s.beat);
 }
 glow(x,y,size*.67,trap?'#ff9d3f':'#ffbd51',.3+.54*s.boost);
 const span=size*(1+.22*landing+.24*rest+(trap?.17:0));
 butterfly(s,x,y,span,turn,theta,.79+.09*f.zoom-.13*rest);
 if(trap)grip(trap,x,y,span);
 const age=s.t-s.escape;
 if(age<.56&&!reduced){
   g.save();g.globalAlpha=1-age/.56;
   for(let i=0;i<16;i++){const a=TAU*i/16,r=size*(.47+age*(1.2+(i%4)*.35));star(x+cos(a)*r,y+sin(a)*r,3+i%3,'#fff5a6')}
   g.restore()
 }
 sparkles(s,f);sign(s,f);
}
function reset(){picks.length=0;prizes.length=0;dust.length=0;Twin.clear()}
return {render,load,reset,menu,pick,burst,resize,spin:v=>menuYaw+=v};
})();
