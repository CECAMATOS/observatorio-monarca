'use strict';
if(typeof module!=='undefined')globalThis.mapa=require('./mapa.js');
// The flight model uses local coordinates in metres. The transect is just part of the landscape.
const Canada=(()=>{
 const yaw=.845,co=Math.cos(yaw),si=Math.sin(yaw);
 const toWorld=(a,b)=>[a*co+b*si,-a*si+b*co];
 const toScreen=(x,z)=>[x*co-z*si,x*si+z*co];
 const marks=[
 ['Acceso',72.2,65.8,3.8,'Pórtico de La Cañada'],
 ['Río de la India',60.1,6.8,.5,'Ribera'],
 ['P2 · Bosque',...mapa.p2,2.2,'Bosque mesófilo'],
 ['Huerto',-36.5,-33.2,1.3,'Huerto sintrópico'],
 ['P1 · Jardín',...mapa.p1,2.2,'Jardín de polinizadores'],
 ['Salvias',-32,11,1.8,'Salvias y cardos'],
 ['Vivero',16.6,4.8,3.1,'Vivero y composta'],
 ['Edificio',18.5,35.5,4.2,'Edificio principal'],
 ['Aula abierta',42.2,39.8,1.0,'Aula al aire libre']
 ];
 const rim=[...mapa.boundary,mapa.boundary[0]];
 function outside(x,z){
  let hit=false;
  for(let i=0;i<rim.length-1;i++){
   let a=rim[i],b=rim[i+1];
   if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit
  }
  return !hit
 }

 function edge(x,z){
  let d=Infinity,xx=x,zz=z;
  for(let i=1;i<rim.length;i++){
   let [a,b]=rim[i-1],du=rim[i][0]-a,dv=rim[i][1]-b;
   let t=Math.max(0,Math.min(1,((x-a)*du+(z-b)*dv)/(du*du+dv*dv)));
   let m=a+t*du,n=b+t*dv,gap=Math.hypot(x-m,z-n);
   if(gap<d){xx=m;zz=n;d=gap}
  }
  return {x:xx,z:zz,d}
 }
 function height(x,z){
  const roof=(a,b,c,d,h)=>{
   const t=Math.max(0,Math.min(1,1+Math.min(x-a,b-x,z-c,d-z)/4.5));
   return h*t*t*(3-2*t)
  };
  return Math.max(0,roof(12.4,24.8,23,50,4.25),roof(8.4,12.4,30.5,35.7,3.22),roof(10.6,17,.7,6,3.25),roof(25,29,19,24,3.2),roof(39,45,18,24,3.2),roof(69,75,64.5,67.1,4.1))
 }
 const loc=s=>({x:s.x,z:s.z,h:s.h,a:s.angle});
 return {marks,yaw,co,si,loc,height,edge,outside,toWorld,toScreen};
})();
if(typeof module!=='undefined')module.exports=Canada;
