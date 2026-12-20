/* All geometry is local, in metres. The same triangles drive WebGL and the portable depth buffer. */
'use strict';
function decodeGLB(buf) {
 const h=new DataView(buf), uint=o=>h.getUint32(o,true);
 if(uint(0)!==0x46546c67||uint(8)!==buf.byteLength||uint(4)!==2)throw Error('Archivo 3D incompleto');
 const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,uint(12)))),base=28+uint(12);
 function attr(k){const a=gltf.accessors[k],b=gltf.bufferViews[a.bufferView],start=base+(b.byteOffset||0)+(a.byteOffset||0);
  return a.componentType===5126 ?new Float32Array(buf,start,a.count*3):new Uint8Array(buf,start,a.count*4);}
 const lut=Uint8Array.from({length:256},(_,i)=>Math.round(255*(i/255<=.0031308 ?12.92*(i/255):1.055*Math.pow(i/255,1/2.4)-.055)));
 return gltf.meshes.map(m=>{const a=m.primitives[0].attributes,p=attr(a.POSITION),c=attr(a.COLOR_0).slice();
  for(let k=0;k<c.length;k++)c[k]=lut[c[k]];
  return {name:m.name,p,c,count:p.length/3};
 });
}
function camera(v,width,height,offset=0,shift=0) {
 const {x,y,z,angle:a,tilt:t,dist:d}=v,ca=Math.cos(a),sa=Math.sin(a),ct=Math.cos(t),st=Math.sin(t);
 const r=[ca,0,-sa],u=[-sa*st,ct,-ca*st],f=[ct*sa,st,ct*ca];
 const focal=height*(v.lens||1.0),cx=width*.5+shift,cy=height*.5+offset;
 const project=(X,Y,Z)=>{X-=x;Y-=y;Z-=z;const w=d-(f[0]*X+f[1]*Y+f[2]*Z);return [cx+(r[0]*X+r[2]*Z)*focal/w,cy-(u[0]*X+u[1]*Y+u[2]*Z)*focal/w,w]};
 return {r,u,f,x,y,z,d,focal,cx,cy,width,height,project};
}
function fitCamera(outline,w,h,mobile,flat=false) {
 let angle=mobile?.66:-.139,tilt=mobile?.987:.89;
 if(flat)tilt=1.569;
 const v={x:0,y:2,z:0,dist:400,angle,tilt,lens:flat?6:1.15};
 // Keep the ground plane in frame on both wide and portrait screens.
 const pts=outline.flatMap(([x,z])=>[[x,-5,z],[x,7,z]]);
 let lo=50,hi=4500;
 for(let i=0;i<22;i++){v.dist=(hi+lo)/2;let cam=camera(v,w,h);
   let ps=pts.map(q=>cam.project(...q)),X=ps.map(q=>q[0]),Y=ps.map(q=>q[1]);
   if(Math.max(...X)-Math.min(...X)>w*(mobile?.88:.84)||Math.max(...Y)-Math.min(...Y)>h*(mobile?.76:.88)||ps.some(q=>q[2]<.1))lo=v.dist;else hi=v.dist;
 }
 v.dist=hi;
 for(let i=0;i<4;i++){
  let cam=camera(v,w,h),ps=pts.map(q=>cam.project(...q)),X=ps.map(q=>q[0]),Y=ps.map(q=>q[1]),unit=v.dist/cam.focal;
  const offx=(Math.max(...X)+Math.min(...X)-w)*.5*unit,offy=-(Math.max(...Y)+Math.min(...Y)-h)*.5*unit/Math.sin(tilt);
  v.x+=offx*cam.r[0]+offy*cam.u[0]/Math.sin(tilt);v.z+=offx*cam.r[2]+offy*cam.u[2]/Math.sin(tilt);
 }
 return v;
}
function raster(parts,cam,dest,mode='modelo') {
 const {width:W,height:H,r,u,f,x,y,z,d,focal,cx,cy}=cam;
 const depths=new Float32Array(W*H),data=dest||new Uint8ClampedArray(4*W*H);let v=new Float64Array(9);
 const rx=r[0],rz=r[2],ux=u[0],uy=u[1],uz=u[2],fx=f[0],fy=f[1],fz=f[2];
// The non-WebGL path shades a triangle once while moving. Stationary views
// use the same GLB with the full colour interpolation from the original twin.
function paintMoving(v,i,c,mist) {
 const a=v[0],b=v[1],d=v[3],e=v[4],f=v[6],g=v[7];
 const xl=Math.max(0,Math.ceil(Math.min(a,d,f))),xr=Math.min(W-1,Math.floor(Math.max(a,d,f)));
 if(xl>xr)return;
 const yt=Math.max(0,Math.ceil(Math.min(b,e,g))),yb=Math.min(H-1,Math.floor(Math.max(b,e,g)));
 if(yt>yb)return;
 const dx=d-a,dy=e-b,ex=f-a,ey=g-b,det=dx*ey-dy*ex;
 if(Math.abs(det)<1e-7)return;
 const k=i*4,fade=(1-mist)/3;
 const fill=0xff000000|((c[k]+c[k+4]+c[k+8])*fade+186*mist+.5)|(((c[k+1]+c[k+5]+c[k+9])*fade+215*mist+.5)<<8)|(((c[k+2]+c[k+6]+c[k+10])*fade+210*mist+.5)<<16);
 const inv=1/det,ux=ey*inv,uy=-ex*inv,vx=-dy*inv,vy=dx*inv;
 const p=v[2],dp=v[5]-p,dq=v[8]-p;
 const wx=p+dp*ux*(xl-a)+dq*vx*(xl-a),wxStep=dp*ux+dq*vx,wyStep=dp*uy+dq*vy;
 for(let j=yt;j<=yb;j++){
   let u=ux*(xl-a)+uy*(j-b),v0=vx*(xl-a)+vy*(j-b),z0=wx+wyStep*(j-b);
   for(let m=W*j+xl,limit=m+xr-xl;m<=limit;m++,u+=ux,v0+=vx,z0+=wxStep){
    if(u<-.0001||v0<-.0001||u+v0>1.0001||z0<=depths[m])continue;
    depths[m]=z0;packed[m]=fill
   }
 }
}
const packed=new Uint32Array(data.buffer,data.byteOffset,W*H);
const paint=cam.fast&&new Uint8Array(new Uint16Array([1]).buffer)[0]===1?paintMoving:paintFull;

 function paintFull(v,i,c,mist=0){
     const x0=v[0],y0=v[1],ax=v[3]-x0,ay=v[4]-y0,bx=v[6]-x0,by=v[7]-y0,
      xmin=Math.max(0,Math.ceil(Math.min(x0,v[3],v[6]))),xmax=Math.min(W-1,Math.floor(Math.max(x0,v[3],v[6]))),
      ymin=Math.max(0,Math.ceil(Math.min(y0,v[4],v[7]))),ymax=Math.min(H-1,Math.floor(Math.max(y0,v[4],v[7])));
     if(xmax<xmin||ymax<ymin)return;
     const det=ax*by-ay*bx;if(Math.abs(det)<1e-7)return;
     const inv=1/det;
     for(let a=ymin;a<=ymax;a++)for(let b=xmin;b<=xmax;b++){
       const U=((b-x0)*by-(a-y0)*bx)*inv,V=((a-y0)*ax-(b-x0)*ay)*inv;
       if(U<-.0001||V<-.0001||U+V>1.0001)continue;
       const R=1-U-V,iz=v[2]*R+v[5]*U+v[8]*V,n=W*a+b;
       if(iz<=depths[n])continue;
       depths[n]=iz;
       for(let k=0;k<3;k++){let h=i*4+k;data[n*4+k]=(1-mist)*(R*c[h]+U*c[h+4]+V*c[h+8])+mist*(k===0?186:k===1?215:210)}
       data[n*4+3]=255;
     }
 }
 for(const part of parts) {
   if(!included(part.name,mode))continue;
   const {p,c,count}=part;
   if(part.name==='Ranger'){if(cam.lensMode)continue;depths.fill(0)}
   const den=(cam.fog||.009)*(part.name==='Ranger'?0:1);
   for(let i=0;i<count;i+=3) {
     let mask=0,far=0;
     for(let j=0;j<9;j+=3) {
       const k=i*3+j,A=p[k]-x,B=p[k+1]-y,C=p[k+2]-z,t=d-fx*A-fy*B-fz*C;
       if(t<.10){mask++;continue}far+=t;
       v[j]=cx+(rx*A+rz*C)*focal/t;v[j+1]=cy-(ux*A+uy*B+uz*C)*focal/t;v[j+2]=1/t;
     }
     if(mask===3||((part.name==='Arbolado'||part.name==='Jardines')&&far/3<(cam.corte||0)))continue;
     const mist=Math.min(.91,Math.max(0,(far/3-5)*den));
     if(!mask){
       if((v[0]<0&&v[3]<0&&v[6]<0)||(v[0]>W&&v[3]>W&&v[6]>W)||(v[1]<0&&v[4]<0&&v[7]<0)||(v[1]>H&&v[4]>H&&v[7]>H))continue;
       paint(v,i,c,mist);continue}
     // Clip triangles intersecting the near plane before perspective division.
     let poly=[];
     for(let j=0;j<3;j++){
       const k=(i+j)*3,A=p[k]-x,B=p[k+1]-y,C=p[k+2]-z;
       poly.push([rx*A+rz*C,ux*A+uy*B+uz*C,d-fx*A-fy*B-fz*C,c[4*(i+j)],c[4*(i+j)+1],c[4*(i+j)+2]]);
     }
     let pts=[];
     for(let j=0;j<3;j++){
       const a=poly[j],b=poly[(j+1)%3];
       if(a[2]>=.1)pts.push(a);
       if((a[2]<.1)!==(b[2]<.1)){const t=(.1-a[2])/(b[2]-a[2]);pts.push(a.map((r,k)=>r+t*(b[k]-r)))}
     }
     for(let j=2;j<pts.length;j++){
       let cols=new Float32Array(12),k=0;
       for(let pt of [pts[0],pts[j-1],pts[j]]){
         v[3*k]=cx+pt[0]*focal/pt[2];v[3*k+1]=cy-pt[1]*focal/pt[2];v[3*k+2]=1/pt[2];
         cols[k*4]=pt[3];cols[k*4+1]=pt[4];cols[k*4+2]=pt[5];k++;
       }
       paint(v,0,cols,mist);
     }
   }
 }
 return data;
}
function included(n,mode){if(n==='Entorno')return mode==='vuelo';return mode!=='plano'?n!=='Base':n==='Base'||n==='Lindero'||n==='Construcciones'||n==='Anexo'}
function makeGL(canvas,parts) {
 const g=canvas.getContext('webgl',{alpha:true,depth:true,antialias:true,stencil:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
 if(!g)return null;
 const vertex='attribute vec3 pos;attribute vec4 col;uniform vec3 rightV,upV,fore,origin;uniform vec4 projection;uniform float dist;uniform float slice;varying mediump float clipV;uniform float haze;varying lowp vec4 clr;void main(){vec3 v=pos-origin;float w=dist-dot(fore,v);clipV=w-slice;gl_Position=vec4(dot(v,rightV)*projection.x+projection.z*w,dot(v,upV)*projection.y+projection.w*w,w*1.00004-0.18,w);clr=mix(col,vec4(.73,.843,.824,1.),clamp((w-5.)*haze,0.,.91));}';
 const fragment='precision mediump float; varying mediump float clipV; varying lowp vec4 clr; void main(){if(clipV<0.)discard;gl_FragColor=clr;}';
 const shader=(type,src)=>{let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s};
 let pr=g.createProgram();g.attachShader(pr,shader(g.VERTEX_SHADER,vertex));g.attachShader(pr,shader(g.FRAGMENT_SHADER,fragment));g.linkProgram(pr);
 if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));g.useProgram(pr);
 const bf=a=>{let b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,a,g.STATIC_DRAW);return b};
 let buffers=parts.map(q=>({name:q.name,p:bf(q.p),c:bf(q.c),count:q.count}));
 const uniforms=Object.create(null),loc=s=>uniforms[s]??(uniforms[s]=g.getUniformLocation(pr,s)),pos=g.getAttribLocation(pr,'pos'),col=g.getAttribLocation(pr,'col');
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.disable(g.CULL_FACE);g.enableVertexAttribArray(pos);g.enableVertexAttribArray(col);
 g.clearColor(0,0,0,0);
 const render=(cam,mode)=>{
   let {width:w,height:h,focal:fo,cx,cy}=cam;
   g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
   g.uniform3fv(loc('rightV'),cam.r);g.uniform3fv(loc('upV'),cam.u);g.uniform3fv(loc('fore'),cam.f);
   g.uniform3f(loc('origin'),cam.x,cam.y,cam.z);g.uniform1f(loc('dist'),cam.d);
   g.uniform4f(loc('projection'),2*fo/w,2*fo/h,2*cx/w-1,1-2*cy/h);
   for(let b of buffers)if(included(b.name,mode)){
    if(b.name==='Ranger'&&cam.lensMode)continue;
    if(b.name==='Ranger')g.clear(g.DEPTH_BUFFER_BIT);
    g.uniform1f(loc('slice'),(b.name==='Arbolado'||b.name==='Jardines')?(cam.corte||0):0);g.uniform1f(loc('haze'),b.name==='Ranger'?0:(cam.fog||.009));
    g.bindBuffer(g.ARRAY_BUFFER,b.p);g.vertexAttribPointer(pos,3,g.FLOAT,false,0,0);
    g.bindBuffer(g.ARRAY_BUFFER,b.c);g.vertexAttribPointer(col,4,g.UNSIGNED_BYTE,true,0,0);
    g.drawArrays(g.TRIANGLES,0,b.count);
   }
 };
 render.refresh=()=>buffers.forEach((b,i)=>{if(parts[i].initial){g.bindBuffer(g.ARRAY_BUFFER,b.p);g.bufferData(g.ARRAY_BUFFER,parts[i].p,g.DYNAMIC_DRAW);g.bindBuffer(g.ARRAY_BUFFER,b.c);g.bufferData(g.ARRAY_BUFFER,parts[i].c,g.DYNAMIC_DRAW);b.count=parts[i].count}});
 return render;
}
if(typeof module!=='undefined')module.exports={decodeGLB,camera,raster,fitCamera};
