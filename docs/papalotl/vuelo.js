'use strict';
(()=>{
 const $=id=>document.getElementById(id), use=k=>'<svg aria-hidden="true"><use href="#'+k+'"/></svg>';
 const canvas=$('world'),panel=$('panel'),keys=new Set(),read=key=>{try{return JSON.parse(localStorage.getItem('ceca.papalotl.'+key))}catch{return null}},save=(key,v)=>{try{localStorage.setItem('ceca.papalotl.'+key,JSON.stringify(v))}catch{}};
 let muted=read('mute')===true,ctx,master,rain,beat=0,next=0;
 function audio(){
   try{
    if(muted)return;
    if(!ctx){
     ctx=new (window.AudioContext||window.webkitAudioContext)();
     master=ctx.createGain();master.gain.value=.33;master.connect(ctx.destination);
     const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),no=buf.getChannelData(0);let prev=0;
     for(let i=0;i<no.length;i++){prev=(prev+.069*(Math.random()-.5))*.966;no[i]=prev}
     const src=ctx.createBufferSource();rain=ctx.createGain();rain.gain.value=.07;src.buffer=buf;src.loop=true;src.connect(rain);rain.connect(master);src.start();
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
   }catch{}
 }
 function tone(f,len=.37,amp=.21,delay=0,end=f,wave='sine'){
   if(!ctx||muted||!master)return;
   const now=ctx.currentTime+delay,o=ctx.createOscillator(),v=ctx.createGain();o.type=wave;
   o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(end,now+len);
   v.gain.setValueAtTime(.0001,now);v.gain.exponentialRampToValueAtTime(amp,now+Math.min(.044,len/3));v.gain.exponentialRampToValueAtTime(.0001,now+len);
   o.connect(v);v.connect(master);o.start(now);o.stop(now+len+.01)
 }
 function chord(seq,delay=.11,vol=.19){seq.forEach((n,i)=>tone(n,1.05,vol,delay*i))}
 function soundtrack(s){
  if(!ctx||!rain||muted||s.t<next)return;next=s.t+.56;
  const notes=[293.66,440,587.33,659.25,783.99,880,739.98,493.88];
  let n=[0,2,4,1,3,4,5,4,7,3,4,6,4,5,3,1][beat%16];
  if(beat%4===0)tone([146.83,110,123.47,98][(beat%16)/4],3,.097);
  if(beat%3!==1)tone(notes[n],1.4,.062);
  if(beat%16===3){tone(1710,.19,.041,.05,2490);tone(2340,.2,.03,.25,1800)}
  rain.gain.setTargetAtTime(s.place===1?.33:s.boost>0?.26:.07,ctx.currentTime,.4);beat++
 }
 function soundButton(){
   $('sound').innerHTML=use(muted?'soundoff':'soundon');$('sound').setAttribute('aria-label',$('sound').title=muted?'Activar sonido':'Silenciar');
   if(master)master.gain.setTargetAtTime(muted?0:.33,ctx.currentTime,.02)
 }
 $('sound').onclick=()=>{muted=!muted;audio();soundButton();save('mute',muted);if(!muted)chord([587,880])};soundButton();
 const root=document.documentElement;
 if(!root.requestFullscreen&&!root.webkitRequestFullscreen)$('expand').hidden=true;
 $('expand').onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)}catch{$('expand').hidden=true}};
 function full(){let is=!!(document.fullscreenElement||document.webkitFullscreenElement);$('expand').innerHTML=use(is?'small':'full');$('expand').setAttribute('aria-label',$('expand').title=is?'Salir de pantalla completa':'Pantalla completa');Scene.resize()}
 document.addEventListener('fullscreenchange',full);document.addEventListener('webkitfullscreenchange',full);
 let loaded=false,loading;
 function load(){if(!loading)loading=Scene.load().then(()=>{loaded=true;setTimeout(()=>{if(!s&&!panel.open)Twin.bake()},700);$('spinHint').textContent='Arrastra para girar La Cañada';return true}).catch(()=>{loading=null;$('spinHint').textContent='Toca Vuelo libre para recargar';return false});return loading}
 load();
 let s=null,last=0,dialogType='',dismiss=null,drag=null,aim=null,msg='',toneColor='',until=0,prior=0,generation=read('legacy')||{number:1,patch:[]};
 const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
 const vertical=new Map();let stx=0,sty=0,joyX=0,joyY=0,stickRadius=36;
 function clear(){keys.clear();vertical.clear();stick();drag=null;aim=null;$('rise').classList.remove('active');$('sink').classList.remove('active')}
 function close(){
  if(panel.open)panel.close();dialogType='';dismiss=null;last=performance.now();clear();
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  if(ctx&&s&&!muted&&s.stage!=='lost'&&s.stage!=='win')ctx.resume().catch(()=>{})
 }
 function modal(type,eyebrow,title,html,buttons,onclose){
  clear();dialogType=type;dismiss=onclose;
  $('close').hidden=!onclose;$('overline').textContent=eyebrow;$('dialogtitle').textContent=title;$('content').innerHTML=html;
  $('atlasbox').hidden=type!=='map';$('buttons').replaceChildren();
  buttons.forEach(([text,cb,icon],i)=>{let b=document.createElement('button');b.className=i?'link':'primary';b.innerHTML=(icon?use(icon):'')+text;b.onclick=cb;$('buttons').append(b)});
  if(!panel.open)panel.showModal();panel.scrollTop=0;$('buttons').firstChild?.focus({preventScroll:true})
 }
 $('close').onclick=()=>dismiss?.();
 panel.addEventListener('cancel',e=>{e.preventDefault();dismiss?.()});
 panel.onclick=e=>{if(e.target===panel)dismiss?.()};
 function suspend(){if(ctx)ctx.suspend().catch(()=>{})}
 function resume(){close();audio()}
 function help(){
  if(s)suspend();
  const body='<p class="how"><strong>Gira 360°.</strong> Arrastra hacia los lados para girar, hacia arriba para avanzar o hacia abajo para retroceder. La cámara te sigue desde atrás.</p>'+
  '<p class="how"><strong>Toca una flor o una hoja.</strong> La monarca se posa y pliega las alas. Pulsa Despegar, avanza o toca otra planta para volver a volar.</p>'+
  '<p class="how"><strong>Esquiva con Impulso</strong> para ganar el doble. Si te atrapan, pulsa Aletear varias veces. Con tres aleteos abres las patas de la mantis y con cuatro rompes la telaraña. Si se acaba el tiempo, pierdes la racha y conservas el néctar.</p>'+
  '<p class="how"><strong>Visita seis flores.</strong> Después, pósate en un algodoncillo turquesa para dejar un huevo. En vuelo libre puedes seguir explorando.</p>'+
  '<p class="how"><strong>Reto de 90 s.</strong> El reloj comienza al moverte. Cada segundo que sobre vale 10 puntos.</p>'+
  (touch?'':'<p class="small">A y D para girar · W y S para avanzar y retroceder · E para subir · Q para bajar · Espacio para impulsarte, despegar o aletear · C para cambiar de vista · M para el mapa · P para pausar</p>');
  modal('help','CECA Matos · La Cañada','Cómo jugar',body,s?[['Seguir volando',resume,'play']]:[['Vuelo libre',()=>start(false),'play'],['Reto de 90 s',()=>start(true),'wind']],s?pause:close)
 }
 function home(){
  s=null;close();suspend();Scene.reset();
  $('app').dataset.screen='home';$('hud').hidden=true;$('elevate').hidden=$('stop').hidden=true;
  if(loaded)Scene.menu(performance.now()*.001)
 }
 function pause(){
  if(!s||['win','lost'].includes(s.stage))return;
  suspend();
  const txt='<p>Has visitado <strong>'+s.seen.size+' de 9</strong> lugares del CECA.</p><div class="numbers"><span><b>'+s.flowers+'</b>Flores</span><span><b>'+s.score+'</b>Puntos</span><span><b>'+Math.round(s.dist)+' m</b>Vuelo</span></div>';
  modal('pause',s.timed?'Reto · '+Math.ceil(s.remaining)+' s':'Vuelo libre · En pausa',Canada.marks[s.place][4],txt,[['Reanudar',resume,'play'],['Ver el mapa',map,'map'],['Cómo jugar',help,'book'],['Reiniciar',()=>confirmExit(false),'reset'],['Volver al inicio',()=>confirmExit(true),'homeicon']],resume)
 }
 function confirmExit(exit){
  if(!s.started){if(exit)home();else start(s.timed);return}
  modal('confirm','Vuelo en pausa',exit?'¿Salir del vuelo?':'¿Empezar de nuevo?','<p>Perderás el avance de esta partida.</p>',[[exit?'Salir':'Reiniciar',exit?home:()=>start(s.timed),exit?'homeicon':'reset'],['Cancelar',pause]],pause)
 }
 function finish(win){
  let best=read('mejor90v4')||0,record=win&&s.score>best;
  if(record){best=s.score;save('mejor90v4',best)}
  let txt=win?'<p>Dejaste un huevo en el algodoncillo. Tu vuelo duró <strong>'+s.elapsed.toFixed(1)+' s</strong>.</p>':'<p>'+(s.pollen<Flight.goal?'Toca las flores doradas para bajar hasta ellas. Cada visita te devuelve el impulso.':'Sigue la luz turquesa. Al llegar, suelta los controles un instante para dejar el huevo.')+'</p>';
  txt+='<div class="numbers"><span><b>'+s.flowers+'</b>Flores</span><span><b>×'+s.record+'</b>Mejor racha</span><span><b>'+s.score+'</b>Puntos</span></div>';
  if(s.dodged)txt+='<p>Escapaste de '+(s.dodged===1?'una emboscada':s.dodged+' emboscadas')+'.</p>';
  if(best)txt+='<p class="record">'+(record?'¡Nuevo récord!':'Mejor puntuación · '+best)+'</p>';
  modal('finish','Reto de 90 s',win?'Otra vida comienza':'Se acabó el tiempo',txt,[[win?'Superar mi marca':'Volver a intentar',()=>start(true),'reset'],['Vuelo libre',()=>start(false),'wind'],['Inicio',home,'homeicon']]);
  suspend()
 }
 let dots=[];
 async function map(){
  if(s)suspend();
  const b=[[s?'Seguir volando':'Vuelo libre',s?resume:()=>start(false),'play']];
  if(s?.focus)b.push(['Quitar referencia',()=>{s.focus=null;until=0;resume()},'cross']);
  modal('map','CECA Matos · Jilotepec','La Cañada','',b,s?resume:close);
  $('mapcaption').textContent='Abriendo el gemelo digital…';
  $('destinations').replaceChildren();$('atlas').dataset.live='true';dots=[];
  const ok=await load();
  if(dialogType!=='map')return;
  if(!ok){$('mapcaption').textContent='Vuelve a abrir el mapa para cargarlo.';return}
  dots=Twin.atlas($('atlas'),s);
  Canada.marks.forEach(([name],i)=>{
    const el=document.createElement('button');el.innerHTML='<b>'+(i+1)+'</b>'+name;
    if(s?.seen.has(i))el.className='seen';
    el.onclick=()=>mark(i);$('destinations').append(el)
  });
  $('mapcaption').textContent='Elige un lugar como referencia y vuela hasta allí a tu manera.'+(s?' Has descubierto '+s.seen.size+' de 9 lugares.':'')
 }
 function mark(i){
  if(!s)launch(false);else resume();
  const [name,x,z]=Canada.marks[i];s.focus={mark:i,x,z};
  prompt('Referencia · '+name,2.15);chord([440,660])
 }
 $('atlas').onclick=e=>{
   let el=$('atlas'),r=el.getBoundingClientRect(),x=(e.clientX-r.x)*el.width/r.width,y=(e.clientY-r.y)*el.height/r.height;
   let best=-1,dist=Math.max(40,el.width/r.width*19);
   dots.forEach(([a,b],i)=>{const d=Math.hypot(x-a,y-b);if(d<dist){best=i;dist=d}});
   if(best>=0)mark(best)
 };
 $('mapHome').onclick=$('route').onclick=$('mini').onclick=map;
 $('help').onclick=help;$('stop').onclick=pause;
 $('freeBtn').onclick=()=>start(false);$('start').onclick=()=>start(true);
 function launch(timed){
  close();audio();Scene.reset();s=Flight.newRun(timed,generation.number||1);
  $('app').dataset.screen='game';$('hud').hidden=false;$('stop').hidden=$('elevate').hidden=false;
  $('timer').hidden=!timed;$('elevate').setAttribute('aria-pressed','false');$('elevate').title='Vista aérea (C)';
  next=beat=until=prior=0;chord([293.66,440,587.33],.11,.12);
  Flight.step(s,1/120,{},event);Scene.render(s);ui();last=performance.now()
 }
 async function start(timed){
  audio();if(!loaded){
    $('freeBtn').disabled=$('start').disabled=true;
    let ok=await load();
    $('freeBtn').disabled=$('start').disabled=false;
    if(!ok){modal('retry','La Cañada','No se pudo abrir el modelo','<p>Comprueba tu conexión y vuelve a intentarlo.</p>',[['Cargar de nuevo',()=>start(timed),'reset']],close);return}
  }
  launch(timed)
 }
 function prompt(txt,sec=1.8,color=''){
  msg=txt;until=s.t+sec;toneColor=color
 }
 const notes=[440,554.37,659.25,880,1108.7];
 function event(type,p,n){
  switch(type){
   case 'land':
    tone(659,.62,.082);tone(988,.85,.054,.12);prior=-1;break;
   case 'depart':
    prompt('¡Al vuelo!',.8);break;
   case 'trap':
    clear();until=0;prior=-1;
    $('elevate').setAttribute('aria-pressed','false');$('elevate').title='Vista aérea (C)';
    tone(330,.46,.25,0,89,'triangle');tone(174,.64,.16,.12,98);break;
   case 'flap':
    tone(235+n*105,.24,.19,0,465+n*145);prior=-1;break;
   case 'freed':
    clear();chord([440,659,880,1318],.09,.17);
    prompt(s.streak?'¡Libre! Conservas tu racha':'¡Libre! Vuelve por el néctar',2,'safe');prior=-1;break;
   case 'alert':
    tone(p.hunter==='mantis'?710:940,.14,.14,0,300,'triangle');tone(490,.27,.18,.14,213,'triangle');break;
   case 'escaped':
    tone(620,.29,.15,0,1200);prompt(p.result==='turn'?'¡A salvo! Puedes volver por el néctar':'¡Esquiva!',1.5,'safe');break;
   case 'caught':
    clear();tone(385,.56,.21,0,87,'triangle');prompt('Fin de la racha · Conservas el néctar',2.1,'amber');break;
   case 'flower':{
    Scene.burst(s,p,n);const f=notes[s.streak-1];chord([f,f*1.5],.068,.18);
    if(s.flowers===1)prompt('¡Néctar! Enlaza flores para sumar más',2.2);
    if(s.pollen===3)prompt('Una monarca te sigue',2.1);
    if(p.bonus){chord([880,1108,1318],.08,.15);prompt('¡Esquiva! Puntos dobles',1.9,'safe')}
    break
   }
   case 'ready':prompt('Seis flores · Busca el brillo turquesa',3,'safe');chord([440,660,880,1318],.1);break;
   case 'leaf':prompt('Suelta para posarte en la hoja',1.65,'safe');break;
   case 'egg':Scene.burst(s,p,n);clear();generation.number=s.gen+1;save('legacy',generation);chord([329.6,493.9,659.3,987.77],.21);break;
   case 'cycle':prompt('Generación '+s.gen+' · El vuelo continúa',2.8,'safe');break;
   case 'lost':case 'win':finish(type==='win');break;
   case 'there':prompt('Llegaste a '+Canada.marks[p][0]);tone(783.99);break;
   case 'find':chord([329.6,493.9],.11,.11);if(until<s.t&&s.pollen<Flight.goal)prompt(Canada.marks[p][4]+' · '+s.seen.size+' de 9',1.6);break;
   case 'edge':prompt('Borde de La Cañada · Gira para volver',1.75);break
  }
 }
 const mini=$('mini').firstElementChild,pen=mini.getContext('2d');
 function minimap(){
  const w=mini.width,h=mini.height;
  pen.clearRect(0,0,w,h);
  function xy(x,z){const [a,b]=Canada.toScreen(x,z);return [w*.5+(a-3)*1.08,h*.5+b*1.08]}
  pen.beginPath();mapa.boundary.forEach(([x,z],i)=>{let pt=xy(x,z);if(i)pen.lineTo(...pt);else pen.moveTo(...pt)});pen.closePath();pen.fillStyle='#357258';pen.fill();pen.strokeStyle='#b0d292';pen.lineWidth=2;pen.stroke();
  const host=s.pollen>=Flight.goal;
  pen.fillStyle=host?'#7ffced':'#ffe59a';
  for(let p of host?s.leaves:s.patches){
    if(p.visited)continue;
    pen.beginPath();pen.arc(...xy(p.x,p.z),p.host?6:2.8,0,Math.PI*2);pen.fill()
  }
  if(s.focus){pen.beginPath();pen.arc(...xy(s.focus.x,s.focus.z),9,0,Math.PI*2);pen.lineWidth=3;pen.strokeStyle='white';pen.stroke()}
  pen.save();pen.translate(...xy(s.x,s.z));pen.rotate(s.angle);pen.fillStyle='#ff771d';pen.strokeStyle='#fff8e1';pen.lineWidth=2.6;
  pen.beginPath();pen.moveTo(0,-14);pen.lineTo(10,11);pen.lineTo(0,7);pen.lineTo(-10,11);pen.closePath();pen.fill();pen.stroke();pen.restore()
 }
 const put=(id,txt)=>{if($(id).textContent!==txt)$(id).textContent=txt};
 function ui(){
  prior=s.t;
  const ready=s.pollen>=Flight.goal;
  put('flowers',Math.min(s.pollen,Flight.goal)+' / '+Flight.goal);$('tally').classList.toggle('done',ready);
  put('score',s.score+' pts');put('zone',Canada.marks[s.place][0]);put('height',Math.round(s.h)+' m');
  if(s.timed){put('timer',Math.ceil(s.remaining)+' s');$('timer').classList.toggle('hurry',s.remaining<12)}
  let time=s.t-s.last,streak=time<5.8&&s.streak>0&&s.stage==='play'&&!ready;
  const tr=s.trap,perched=!!s.landed;
  $('struggle').hidden=!tr;
  $('hud').classList.toggle('trapped',!!tr);
  $('hud').classList.toggle('roost',perched);
  $('rise').disabled=$('sink').disabled=$('elevate').disabled=!!tr;
  if(tr){
    put('trapTitle',tr.p.hunter==='mantis'?'¡Te atrapó la mantis!':'¡En la telaraña!');
    put('beatCount',tr.hits+' / '+tr.needed);
    const bar=$('beats'),state=tr.hits+'-'+tr.needed;
    if(bar.dataset.step!==state){
      bar.innerHTML=Array.from({length:tr.needed},(_,i)=>'<i'+(i<tr.hits?' class="lit"':'')+'>'+use('wings')+'</i>').join('');
      bar.dataset.step=state
    }
    $('struggle').style.setProperty('--left',Math.max(0,1-tr.time/tr.limit))
  }
  $('note').hidden=!!tr||(!streak&&!s.danger);
  $('note').classList.toggle('danger',!!s.danger);$('dash').classList.toggle('ready',!!s.danger);
  if(s.danger){put('note',s.danger.hunter==='spider'?'¡Araña!':'¡Mantis!');$('note').style.setProperty('--progress',1-s.alert)}
  else if(streak){put('note',s.streak>1?'Racha ×'+s.streak:'Siguiente flor ×2');$('note').style.setProperty('--progress',1-time/5.8)}
  $('dash').classList.toggle('charging',s.rest>0);
  const name=tr?'Aletear':perched?'Despegar':'Impulso',button=$('dash');
  if(button.dataset.name!==name){
    button.innerHTML=use(tr||perched?'wings':'wind')+'<span>'+name+'</span>';
    button.dataset.name=name;button.title=name+' (Espacio)'
  }
  const dashText=s.rest>0?s.rest.toFixed(1)+' s':name;if(button.lastElementChild.textContent!==dashText)button.lastElementChild.textContent=dashText;
  let hint='',color='';
  if(s.stage==='egg'){hint=s.landing<1.1?'Sobre el algodoncillo…':'¡Dejaste un huevo!';color='safe'}
  else if(tr){hint=touch?'Toca Aletear varias veces':'Pulsa Aletear o Espacio varias veces';color='amber'}
  else if(s.danger){hint=touch?'Usa Impulso o sube':'Usa Impulso o pulsa Espacio';color='amber'}
  else if(s.hostFound){hint=s.hold>0?'Posándote…':'Suelta para posarte en la hoja';color='safe'}
  else if(perched){hint=ready?'En reposo · Busca el algodoncillo turquesa':s.t<until?msg:'En reposo · Toca otra planta o despega';color='safe'}
  else if(s.t<until){hint=msg;color=toneColor}
  else if(!s.started)hint='Toca una planta o arrastra para volar';
  else if(s.h>3.42&&s.near&&!ready)hint='Baja a la flor o tócala para tomar néctar';
  else if(s.focus)hint=Canada.marks[s.focus.mark][0]+' · '+Math.ceil(Flight.gap(s.focus,s))+' m';
  else if(ready){hint='Toca el algodoncillo turquesa para posarte';color='safe'}
  else if(s.flowers===0&&s.elapsed<12)hint=touch?'Arrastra hacia los lados para girar':'Gira con A y D · Avanza con W';
  put('bottom',hint);$('bottom').dataset.tone=color;
  minimap()
 }

 function stick(x=0,y=0){
  joyX=x;joyY=y;$('stick').lastElementChild.style.transform='translate('+x*75+'%,'+y*75+'%)'
 }
 function pointer(e,init=false){
  if(!s){
   if(!init)Scene.spin((e.clientX-stx)/219);
   stx=e.clientX;return
  }
  if(init){
    const r=$('stick').getBoundingClientRect();
    stickRadius=Math.max(1,r.width*.34);
    const cx=r.x+r.width*.5,cy=r.y+r.height*.5;
    aim=Math.hypot(e.clientX-cx,e.clientY-cy)>r.width*.56;
    stx=aim?e.clientX:cx;sty=aim?e.clientY:cy;
    if(!aim)s.aim=null
  }
  const dx=e.clientX-stx,dy=e.clientY-sty,m=Math.hypot(dx,dy),mag=Math.max(stickRadius,m);
  if(m>6){aim=false;s.aim=null;stick(dx/mag,dy/mag)}
  else stick()
 }
 canvas.onpointerdown=e=>{
  if(panel.open||drag!=null||e.button>0)return;
  if(s?.trap){e.preventDefault();dash();return}
  e.preventDefault();drag=e.pointerId;canvas.setPointerCapture(e.pointerId);pointer(e,true)
 };
 canvas.onpointermove=e=>{if(drag===e.pointerId)pointer(e)};
 for(let k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>{
  if(drag!==e.pointerId)return;
  if(k==='pointerup'&&s&&aim){
   const r=canvas.getBoundingClientRect(),p=Scene.pick(e.clientX-r.left,e.clientY-r.top);
   Flight.steer(s,p)
  }
  drag=null;aim=null;stick()
 });
 for(const [id,val] of [['rise',1],['sink',-1]]){
  const el=$(id);
  el.onpointerdown=e=>{
   if(!s||panel.open)return;
   e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('active');vertical.set(e.pointerId,{val,t:s.t});
  };
  for(const k of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,e=>{
    let entry=vertical.get(e.pointerId);
    if(s&&entry&&k==='pointerup'&&s.t-entry.t<.12)altitude(val);
    vertical.delete(e.pointerId);el.classList.remove('active')
  });
  el.onclick=e=>{if(e.detail===0&&s){altitude(val);el.blur()}}
 }
 function altitude(val){
  if(s.stage!=='play'||s.trap)return;
  Flight.depart(s);s.started=true;s.aim=null;s.alt=Flight.limit(s.alt+val*1.5,1.22,28)
 }
 function dash(){
  if(!s||panel.open)return;
  if(s.trap){Flight.flap(s,event);ui();return}
  if(Flight.dash(s,event)){ui();tone(235,.25,.14,0,648);tone(317,.47,.1,.03,902)}
 }
 $('dash').onpointerdown=e=>{e.preventDefault();dash()};
 $('dash').onclick=e=>{if(!e.detail)dash();$('dash').blur()};
 function view(){
  if(!s||panel.open)return;
  if(s.trap)return;
  s.high=!s.high;
  $('elevate').setAttribute('aria-pressed',String(s.high));$('elevate').title=s.high?'Acercar la vista (C)':'Vista aérea (C)';$('elevate').blur()
 }
 $('elevate').onclick=view;
 const controlCodes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','KeyQ','KeyE'];
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(panel.open){if(e.code==='KeyP'&&dialogType==='pause'&&!e.repeat)resume();return}
  if(!s)return;
  if(controlCodes.includes(e.code)){e.preventDefault();keys.add(e.code);return}
  if(e.repeat)return;
  if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();pause()}
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();dash()}
  if(e.code==='KeyC')view();
  if(e.code==='KeyM')map()
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 // A transient focus change is common on touch devices. Only the player
 // opens the pause sheet. Hidden pages suspend the clock independently.
 let background=document.hidden,raf=null;
 function schedule(){
   if(raf===null&&!background&&!document.hidden)raf=requestAnimationFrame(frame)
 }
 function sleep(){
   if(background)return;
   background=true;
   if(raf!==null)cancelAnimationFrame(raf);
   raf=null;last=0;clear();suspend()
 }
 function wake(){
   if(document.hidden)return;
   if(background){
     background=false;last=0;
     if(s&&!panel.open&&!muted&&ctx)audio()
   }
   schedule()
 }
 document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake());
 window.addEventListener('pagehide',sleep);
 window.addEventListener('pageshow',wake);
 document.addEventListener('freeze',sleep);
 document.addEventListener('resume',wake);
 window.addEventListener('blur',()=>{keys.clear();if(document.hidden)sleep()});
 window.addEventListener('focus',wake);
 // Safari can interrupt the audio context while switching apps.
 document.addEventListener('pointerdown',()=>{
   if(ctx&&ctx.state!=='running'&&!muted&&s&&!panel.open&&!background)audio()
 },{passive:true,capture:true});
 const down=(a,b)=>keys.has(a)||keys.has(b)?1:0;
 function frame(now){
  raf=null;
  if(background||document.hidden)return;
  const dt=last?Math.max(0,Math.min(.13,(now-last)*.001)):0;last=now;
  if(!panel.open&&!document.hidden){
    if(s){
     const input={ax:joyX+down('ArrowRight','KeyD')-down('ArrowLeft','KeyA'),ay:joyY+down('ArrowDown','KeyS')-down('ArrowUp','KeyW'),az:down('KeyE')-down('KeyQ')};
     for(const v of vertical.values())input.az+=v.val;
     const parts=Math.ceil(dt*90);
     for(let i=0;i<parts&&!panel.open;i++)Flight.step(s,dt/parts,input,event);
     if(!panel.open){Scene.render(s);soundtrack(s);if(s.t-prior>.064)ui()}
    }else if(loaded)Scene.menu(now*.001)
  }
  schedule()
 }
 schedule()
})();
