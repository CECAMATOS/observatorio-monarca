'use strict';
if(typeof module!=='undefined')globalThis.Canada=require('./canada.js');
const Flight=(()=>{
 const {hypot,min,max,exp,sin,cos,atan2,abs,PI}=Math;
 const limit=(x,a,b)=>max(a,min(b,x)), ease=(k,dt)=>1-exp(-k*dt);
 const duration=90,goal=6;
 // These are game objects in the CECA model, never field observations.
 const beds=[
  [65.57,58.27],[66.93,54],[62.36,53.15],[56.2,54.5],[63.3,46.2],[57.5,40.8],[49.7,51.2],[34,40.5],[58.52,47.61],[53.18,47.15],
  [39.2,32.2],[52.2,27.1],[57.7,15.3],[43.3,12.7],[29.9,28.1],[27.8,14.3],
  [19.8,12.7],[13,17.7],[4,26.6],[6.8,5.1],[18,-3.2],[34.9,1.5],
  [39.8,-5.7],[30.8,-15.8],[26,-33],[17.2,-22],[2.8,-10.4],[7,-21.2],
  [12.1,-39.8],[19,-38.3],[7.3,-29.3],[-44.2,-29.2],[-26.9,-41.5],
  [-41,-45.2],[-50.9,-30.4],[-59.2,-44.4],[-62.7,-52.5],[-50.7,-56.7],[-48.5,-24.1],
  [-56.4,-17.8],[-39,3.2],[-30.9,9.3],[-16.8,16.5],[-10.1,18.5],
  [-17.4,10.4],[-26.5,4.1],[27.8,46.4]
 ];
 const hosts=[[49.7,34.8],[6.7,-3.8],[-45.4,-38.3],[-23,9]];
 const gap=(p,q)=>hypot(p.x-q.x,p.z-q.z);
 function newRun(timed=false,gen=1){
  let patches=beds.map(([x,z],i)=>{
   const r=i<5||gen===1?0:.19;
   const hunter=hunters.get(i)||null;
   return {hunter,delay:(hunter==='mantis'?1.62:1.95)+(i===1?.65:0),hide:-1,strike:-100,wake:-100,result:'',bonus:false,x:x+r*sin(gen*47+i*3.7),z:z+r*cos(gen*29+i*5.19),id:i,kind:i===0?0:i===1?2:(i+gen+2)%3,visited:false,when:-100,host:false}
  });
  const leaves=hosts.map(([x,z],i)=>({x,z,id:beds.length+i,host:true,kind:3,when:-100}));
  return {timed,gen,stage:'play',t:0,elapsed:0,started:false,remaining:duration,
    x:69.4,z:59,h:1.88,alt:1.88,vx:0,vz:0,vy:0,speed:0,dist:0,angle:0,lean:0,beat:0,
    view:0,yawRate:0,landed:null,settled:0,still:0,departed:-10,trap:null,freed:0,escape:-10,
    boost:0,rest:0,high:false,focus:null,aim:null,place:0,seen:new Set([0]),danger:null,alert:0,dodged:0,missed:0,recoil:-10,swirl:-10,
    score:0,flowers:0,streak:0,record:0,last:-100,eggs:0,pollen:0,hold:0,flower:null,
    patches,leaves,near:null,guide:null,landing:0,lock:0,perch:null,wind:0,edge:-50,touch:0,
    trail:[],traceTick:0,hostFound:false};
 }
 function depart(s){
  if(!s.landed||s.stage!=='play')return false;
  s.landed=null;s.still=0;s.departed=s.t;s.alt=max(2.18,s.h+.43);
  s.hold=0;s.trail.length=0;s.rest=0;return true
 }
 function land(s,p,emit){
  s.landed=p;s.aim=null;s.settled=0;s.still=0;
  s.vx=s.vz=s.speed=s.vy=s.boost=s.rest=0;
  s.alt=p.green?p.h:1.63;
  s.trail.length=0;emit('land',p)
 }
 function steer(s,p){
  if(s.stage!=='play'||!p||s.trap||s.lock>0)return;
  if(s.landed){
    if(s.landed.id===p.id)return;
    depart(s)
  }
  s.aim={x:p.x,z:p.z,bed:p.id!=null?p:null};
  if(s.aim.bed)s.alt=p.green?p.h:1.68;
  s.started=true
 }
 // A perched hunter is part of its flower. A low approach starts a visible wind-up.
 // Nothing pursues the player beyond that plant.
 const hunters=new Map([[1,'mantis'],[3,'spider'],[6,'mantis'],[10,'spider'],[14,'mantis'],
  [19,'spider'],[23,'mantis'],[26,'spider'],[31,'mantis'],[35,'spider'],[39,'mantis'],[43,'spider']]);
 const awake=(s,p)=>!!p?.hunter&&!p.visited&&s.t>=p.hide;
 function retreat(s,p,reason){
   p.hide=s.t+(reason==='caught'?4.5:7);
   p.strike=s.t;p.result=reason;
   if(reason!=='caught'){s.dodged++;p.bonus=true}
   s.danger=null;s.alert=0
 }
 function snare(s,p,emit){
   s.trap={p,time:0,hits:0,needed:p.hunter==='spider'?4:3,limit:p.hunter==='spider'?5.4:4.8,last:-1};
   s.danger=null;s.aim=null;s.landed=null;s.high=false;
   s.alert=s.boost=s.rest=s.vx=s.vz=s.vy=s.speed=s.yawRate=0;
   s.hold=0;s.trail.length=0;emit('trap',p)
 }
 function release(s,won,emit){
   const {p,time}=s.trap;
   s.trap=null;retreat(s,p,won?'freed':'caught');
   s.alt=2.32;s.still=0;s.departed=s.t;s.lock=.26;s.rest=0;
   const speed=won?6.4:9.6;
   s.vx=p.normal[0]*speed;s.vz=p.normal[1]*speed;s.vy=3.8;s.h=max(s.h,2.15);
   if(won){
     s.last+=time;s.freed++;s.escape=s.t;s.swirl=s.t;emit('freed',p)
   }else{
     s.recoil=s.t;s.streak=0;s.last=-100;s.missed++;emit('caught',p)
   }
 }
 function flap(s,emit=()=>{}){
   const tr=s.trap;
   if(!tr||s.stage!=='play'||tr.time-tr.last<.075)return false;
   tr.last=tr.time;tr.hits++;
   emit('flap',tr.p,tr.hits);
   if(tr.hits===tr.needed)release(s,true,emit);
   return true
 }
 function dash(s,emit=()=>{}){
  if(s.trap)return flap(s,emit);
  if(depart(s)){s.boost=.23;s.swirl=s.t;emit('depart');return true}
  if(s.stage!=='play'||(s.rest>0&&!s.danger)||s.lock>0)return false;
  s.started=true;s.rest=1.85;
  const p=s.danger;
  if(p){
    retreat(s,p,'dash');
    s.boost=.36;s.swirl=s.t;
    s.alt=1.68;
    s.aim={x:p.x,z:p.z,bed:p};
    emit('escaped',p)
  }else s.boost=.51;
  return true
 }
 function encounter(s,p,dt,emit){
  if(s.danger){
   const a=s.danger,r=gap(s,a);
   if(r>3.2||s.h>3.95){
     retreat(s,a,'turn');emit('escaped',a);
   }else{
     s.alert+=dt/a.delay;
     if(s.alert>=1){
       if(r>.02)a.normal=[(s.x-a.x)/r,(s.z-a.z)/r];
       snare(s,a,emit);return
     }
   }
  }
  if(!s.danger&&p&&awake(s,p)&&s.lock===0&&s.h<3.42){
    const d=gap(p,s);
    if(d<2.55){
     if(s.boost>0){
      retreat(s,p,'dash');s.swirl=s.t;emit('escaped',p)
     }else{
      s.danger=p;s.alert=0;s.rest=0;p.wake=s.t;
      p.normal=d>.01?[(s.x-p.x)/d,(s.z-p.z)/d]:[Canada.si,Canada.co];
      if(s.aim?.bed===p){
        s.aim=null;s.vx*=.50;s.vz*=.50
      }
      emit('alert',p)
     }
    }
  }
 }

 function getClosest(s,list,skip=false){
  let near=null,d=1e5;
  for(const p of list){
   if(skip&&p.visited)continue;
   const r=gap(p,s);if(r<d){near=p;d=r}
  }
  return near
 }
 function collect(s,p,emit){
  p.visited=true;p.when=s.t;s.flowers++;s.pollen++;
  s.streak=s.t-s.last<5.8?min(5,s.streak+1):1;
  s.record=max(s.record,s.streak);s.last=s.t;s.rest=0;
  const points=(p.bonus?200:100)*s.streak;
  s.score+=points;
  if(s.aim?.bed===p){s.vx*=.43;s.vz*=.43;s.boost=0}
  if(s.focus?.id===p.id)s.focus=null;
  emit('flower',p,points);
  if(s.pollen===goal){s.focus=null;emit('ready')}
 }
 function step(s,dt,input,emit=()=>{}){
  if(s.stage==='lost'||s.stage==='win')return;
  s.t+=dt;
  if(s.stage==='egg'){
   s.landing+=dt;
   if(s.landing>2.8){
    if(s.timed){s.stage='win';emit('win')}
    else {s.stage='play';s.alt=2.25;s.pollen=0;s.hold=0;s.hostFound=false;s.perch=null;s.trail.length=0;s.focus=null;s.streak=0;s.last=-100;s.gen++;emit('cycle')}
   }
   return
  }
  const ax=s.lock?0:limit(input.ax||0,-1,1),ay=s.lock?0:limit(input.ay||0,-1,1),az=s.lock?0:input.az||0;
  const steering=abs(ax)>.045,thrust=abs(ay)>(steering?.12:.035);
  if(steering||thrust||az){s.aim=null;s.started=true}
  if(s.started){
   s.elapsed+=dt;
   if(s.timed){s.remaining=max(0,duration-s.elapsed);if(s.remaining<=0){s.trap=null;s.stage='lost';emit('lost');return}}
  }
  if(s.trap){
    const tr=s.trap,a=ease(10,dt);tr.time+=dt;
    s.x+=(tr.p.x-s.x)*a;s.z+=(tr.p.z-s.z)*a;s.h+=(1.7-s.h)*a;
    s.view+=(s.angle-s.view)*a;s.lean*=1-a;
    s.beat+=dt*(tr.time-tr.last<.23?42:10);
    if(tr.time>=tr.limit)release(s,false,emit);
    return
  }
  if(s.landed&&(thrust||az))depart(s);
  if(!s.timed)for(const p of s.patches)if(p.visited&&s.t-p.when>48&&gap(s,p)>8){p.visited=false;p.bonus=false}
  s.rest=max(0,s.rest-dt);s.boost=max(0,s.boost-dt);
  s.lock=max(0,s.lock-dt);
  // Heading stays unwrapped, including when the player crosses north.
  let strength=thrust?(ay<0?-ay:-ay*.64):0,tx=0,tz=0;
  if(s.aim){
    const dx=s.aim.x-s.x,dz=s.aim.z-s.z,r=hypot(dx,dz);
    s.yawRate=0;
    if(r<.18){
      s.vx*=.57;s.vz*=.57;
      if(!s.aim.bed)s.aim=null
    }else{
      const [a,b]=Canada.toScreen(dx,dz),diff=atan2(a,-b)-s.angle;
      const delta=atan2(sin(diff),cos(diff));
      s.angle+=limit(delta*ease(9,dt),-4.8*dt,4.8*dt);
      strength=min(1,r/1.65)*limit((cos(delta)+.08)*1.35,0,1);
      tx=dx/r*strength;tz=dz/r*strength;
    }
  }else{
    const target=steering?ax*(s.landed?1.8:2.25):0;
    s.yawRate+=(target-s.yawRate)*ease(steering?12:17,dt);
    if(abs(s.yawRate)<.001)s.yawRate=0;
    s.angle+=s.yawRate*dt;
    if(s.boost>0&&!thrust)strength=1;
    [tx,tz]=Canada.toWorld(sin(s.angle)*strength,-cos(s.angle)*strength)
  }
  s.view+=(s.angle-s.view)*ease(9.6,dt);
  s.lean+=(limit((s.angle-s.view)*1.85,-.55,.55)-s.lean)*ease(8,dt);
  s.settled+=((s.landed?1:0)-s.settled)*ease(s.landed?5:8,dt);
  if(s.landed){
    const blend=ease(9,dt),p=s.landed;
    s.x+=(p.x-s.x)*blend;s.z+=(p.z-s.z)*blend;
    s.h+=(s.alt-s.h)*blend;s.beat+=dt*2.4;return
  }
  const moving=abs(strength)>.001;
  const glide=limit((s.h-2)/6,0,1);
  const scale=(s.boost>0?12.5+6*glide:5.45+4.35*glide)/max(1,strength);
  const k=ease(s.lock?1.25:moving?9.7:5.9,dt);
  s.vx+=(tx*scale-s.vx)*k;s.vz+=(tz*scale-s.vz)*k;
  if(!moving&&hypot(s.vx,s.vz)<.04){s.vx=s.vz=0}
  let ox=s.x,oz=s.z;
  s.x+=s.vx*dt;s.z+=s.vz*dt;
  if(Canada.outside(s.x,s.z)){
   const p=Canada.edge(s.x,s.z);
   if(p.d>7.45){
    const nx=(s.x-p.x)/p.d,nz=(s.z-p.z)/p.d,dp=max(0,nx*s.vx+nz*s.vz);
    s.x=p.x+nx*7.44;s.z=p.z+nz*7.44;s.vx-=dp*nx;s.vz-=dp*nz;s.aim=null;
    if(s.t-s.edge>6){s.edge=s.t;emit('edge')}
   }
  }
  s.dist+=hypot(s.x-ox,s.z-oz);s.speed=hypot(s.vx,s.vz);
  s.alt=limit(s.alt+az*dt*(6.3+.32*s.alt),1.22,28);
  const y0=s.h,ground=Canada.height(s.x,s.z);
  const want=max(ground+.86,s.alt+.25*s.boost+max(1.24*limit(1-(s.t-s.recoil)/.56,0,1),1.36*limit(1-(s.t-s.escape)/.58,0,1)));
  s.h=max(ground+.54,y0+(want-y0)*ease(want>y0?11:6,dt));
  s.vy=(s.h-y0)/dt;
  s.beat+=dt*(s.boost>0?26:14+min(s.speed,12)*.27+max(0,s.vy*.28));
  if(s.t-s.traceTick>.035){
    s.trail.unshift({x:s.x,h:s.h,z:s.z,a:s.angle,t:s.t});
    if(s.trail.length>48)s.trail.pop();s.traceTick=s.t
  }
  let best=1e6,iNear=0;
  Canada.marks.forEach(([,x,z],i)=>{
   let d=hypot(s.x-x,s.z-z);
   if(d<best){best=d;iNear=i}
   if(d<6.9&&!s.seen.has(i)){s.seen.add(i);emit('find',i)}
  });
  s.place=iNear;
  let closest=getClosest(s,s.patches,true);
  const host=getClosest(s,s.leaves);
  s.guide=s.focus||(s.pollen>=goal?host:closest);
  if(s.focus&&s.focus.id==null&&gap(s,s.focus)<5){let mark=s.focus.mark;s.focus=null;emit('there',mark)}
  s.near=closest&&gap(closest,s)<3.65?closest:null;
  encounter(s,s.near,dt,emit);if(s.trap)return;
  if(s.near&&!s.danger&&!awake(s,s.near)&&!s.lock&&gap(s.near,s)<1.33&&s.h<3.42){
    collect(s,s.near,emit);s.guide=s.focus||(s.pollen>=goal?host:getClosest(s,s.patches,true))
  }
  if(!s.danger&&s.pollen>=goal&&gap(host,s)<1.94&&s.h<3.8){
    if(!s.hostFound){s.hostFound=true;emit('leaf')}
    s.hold=s.speed<3.75?min(1,s.hold+dt/.63):max(0,s.hold-dt*1.5);
    if(s.hold>=1){
      s.stage='egg';s.eggs++;s.landing=0;s.perch=host;s.aim=null;s.vx=s.vz=s.speed=0;s.boost=0;s.rest=0;
      const points=500+(s.timed?Math.ceil(s.remaining)*10:0);s.score+=points;emit('egg',host,points);
    }
  }else {
    s.hold=0;s.hostFound=false;
    const bed=s.aim?.bed,petal=bed||getClosest(s,s.patches);
    const seat=bed||(!petal||gap(s,host)<gap(s,petal)?host:petal);
    const canRest=seat&&!s.danger&&!awake(s,seat)&&!s.lock&&!s.boost&&!thrust&&!az&&
      (bed||(!s.aim&&s.t-s.departed>1.2))&&s.h<3.35&&gap(s,seat)<(bed?.64:1.02);
    s.still=canRest?s.still+dt:0;
    if(canRest&&(bed||s.speed<.6&&s.still>.38))land(s,seat,emit)
  }
 }
 return {goal,duration,limit,awake,newRun,steer,depart,flap,dash,step,getClosest,gap};
})();
if(typeof module!=='undefined')module.exports=Flight;
