let rt,b=[];const HF=THREE.HalfFloatType,mk=(w,h,d)=>{const t=new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:HF,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:!!d});if(d){t.depthTexture=new THREE.DepthTexture(w|0,h|0);t.depthTexture.type=THREE.UnsignedIntType}return t};
api.size=()=>{const w=innerWidth,h=innerHeight,dpr=devicePixelRatio||1;let pr=full?Math.min(2,Math.max(1.5,dpr)):Math.min(1.25,dpr);if(full)pr=Math.min(pr,Math.sqrt(5.2e6/(w*h)));pr*=api.scale||1;R.setPixelRatio(pr);R.setSize(w,h,false);W=Math.floor(w*pr);H=Math.floor(h*pr);if(rt){rt.depthTexture.dispose();rt.dispose()}b.forEach(t=>t.dispose());rt=mk(W,H,1);b=[4,4,16,16].map(k=>mk(W/k,H/k));cam.aspect=w/h;cam.updateProjectionMatrix();pxs.value=H/(2*Math.tan(cam.fov*Math.PI/360));snap=true};
const draw=(mat,to)=>{quad.material=mat;R.setRenderTarget(to);R.render(qs,qc)};
const blur=(i,n)=>{for(let k=0;k<n;k++){mG.uniforms.a.value=b[i].texture;mG.uniforms.d.value.set((1+k*.7)/b[i].width,0);draw(mG,b[i+1]);mG.uniforms.a.value=b[i+1].texture;mG.uniforms.d.value.set(0,(1+k*.7)/b[i].height);draw(mG,b[i])}};
function render(){if(api.mirror)api.mirror(R,root,cam,full,W,H);mF.uniforms.nr.value=cam.near;R.setRenderTarget(rt);R.render(root,cam);const src=api.tripPost?api.tripPost(R,rt,W,H,draw,cam)||rt.texture:rt.texture;mB.uniforms.a.value=src;mB.uniforms.p.value.set(1/W,1/H);draw(mB,b[0]);blur(0,full?2:1);mG.uniforms.a.value=b[0].texture;mG.uniforms.d.value.set(0,0);draw(mG,b[2]);blur(2,2);
 const f=mF.uniforms;f.a.value=src;f.z.value=rt.depthTexture;f.b1.value=b[0].texture;f.b2.value=b[2].texture;f.px.value.set(H/900/W,H/900/H);f.asp.value=W/H;draw(mF,null)}
api.gfx=(v)=>{if(v!==undefined)full=v;try{localStorage.setItem('gfx',full?'full':'light')}catch(_){}sun.shadow.mapSize.set(full?4096:1536,full?4096:1536);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}lamp.castShadow=gym.castShadow=full;pts.forEach((l,i)=>l.visible=full||i<3);flash[1].visible=full;dust.visible=full;mF.uniforms.dof.value=full?1:0;api.size();return full};

// ---------- what renderBase3D() calls
let lastT=performance.now(),FLS=[0,0],boom=0;const seen={};
api.begin=w=>{api.turnBack();const now=performance.now(),dt=Math.min(.05,Math.max(0,(now-lastT)/1000));lastT=now;time.value=now/1000;api.dt=dt;
 {const me=w.players.find(q=>q.id===(net.role==='client'?1:0))||w.players[0],pl=w.started?'arena':api.streetReady?api.placeAt(me):'lobby';if(api.pool&&api.pool.t&&pl!=='gv')api.pool.t=null;lights(pl)}camera(w,dt);
 if(place==='lobby'||place==='arena')gox=goy=0;else{gox=Math.round(tgt.x/S);goy=Math.round(tgt.z/S)}api.floorY=place[0]==='k'&&api.kildaFloor?api.kildaFloor():0;gm.position.set(gox*S,.03+api.floorY,goy*S);
 G.setTransform(1,0,0,1,0,0);G.clearRect(0,0,gc.width,gc.height);G.setTransform(GS,0,0,GS,-gox*GS,-goy*GS);G.globalAlpha=1;G.imageSmoothingEnabled=false;
 closeCell();A.setTransform(1,0,0,1,0,0);A.clearRect(0,0,AW,AH);sx=sy=sh=0;EQ.n=FQ.n=0;nd=nb=0;ctx=G};
api.ground=()=>{closeCell();ctx=G};
api.nul=()=>{closeCell();ctx=NUL};
api.ent=(x,y,w,h,dz,front)=>put(EQ,x,y,w,h,dz||0,1,front);
api.fx=(x,y,w,h,dz,glow,front)=>put(FQ,x,y,w,h,dz||0,glow||1,front===undefined?3:front);
api.dot=(x,y,h,c,size,a,glow)=>{if(nd>=ND)return;const o=col3(c),g=glow||1;DPOS.setXYZ(nd,X(x),Math.max(.05,h*S),Z(y));DCOL.setXYZW(nd,o.r*g,o.g*g,o.b*g,a===undefined?1:a);DSZ.setX(nd,(size||3)*S);nd++};
api.bolt=(x,y,h,vx,vy,len,wd,c,glow)=>{if(nb>=NB)return;const a=Math.atan2(-vy,vx),L=len*S;_p.set(X(x)-Math.cos(a)*L/2,h*S,Z(y)+Math.sin(a)*L/2);_q.setFromAxisAngle(up,a);_s.set(L,wd*S,wd*S);bolts.setMatrixAt(nb,_m.compose(_p,_q,_s));const o=col3(c);bolts.setColorAt(nb,_c.setRGB(o.r*glow,o.g*glow,o.b*glow));nb++};
const proj=(x,y,h)=>{const v=V(X(x),h*S+(api.lift||0),Z(y)).project(cam);if(api.fp&&(v.z>1||api.away))return{x:-9999,y:-9999-h};return{x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight}};
api.proj=proj;
api.over=(x,y,dz)=>{closeCell();ctx=HUD;HUD.lineJoin='round';const p=proj(x,y,dz||0),q=proj(x,y,(dz||0)+60),k=Math.max(K*.8,(p.y-q.y)/60);HUD.setTransform(k*DPR,0,0,k*DPR,(p.x-x*k)*DPR,(p.y-(y-(dz||0))*k-(dz||0)*k)*DPR);
 // the caller lifts things by dz itself, so the anchor is the floor point
 const f=proj(x,y,0);HUD.setTransform(k*DPR,0,0,k*DPR,(p.x-x*k)*DPR,(p.y-(y-(dz||0))*k)*DPR)};
api.hud=()=>{closeCell();ctx=HUD;HUD.setTransform(K*DPR,0,0,K*DPR,OX*DPR,OY*DPR)};
api.slotScreen=(x,y,w,h)=>{closeCell();const g=P.slotG||(P.slotG=P.slotCv.getContext('2d'));g.setTransform(P.slotCv.width/w,0,0,P.slotCv.height/h,-x*P.slotCv.width/w,-y*P.slotCv.height/h);ctx=g;P.slotLive=true};
api.flash=(x,y,h,i,c)=>{const k=FLS[0]<=FLS[1]?0:1,l=flash[k];if(c)l.color.set(c);else l.color.set(0xffb060);l.position.set(X(x),h*S,Z(y)+.4);FLS[k]=Math.max(FLS[k],i)};
const ray=new THREE.Raycaster(),pl=new THREE.Plane(up,0),hit=V(0,0,0);
// where the pointer (in HUD pixels) is in the game: on the floor, or at gun height so bullets go through the cursor
api.pick=(hx,hy,air)=>{ray.setFromCamera({x:(hx*K+OX)/innerWidth*2-1,y:1-(hy*K+OY)/innerHeight*2},cam);const h=air?26:0;pl.constant=-h*S-(api.floorY||0);const o=ray.ray.intersectPlane(pl,hit);if(!o)return{x:430,y:260};return{x:hit.x/S+430,y:hit.z/S+260-(air?22:0)}};
api.end=w=>{closeCell();api.turnBack();api.lift=0;api.tall=1;ctx=HUD;const now=time.value,dt=api.dt;
 for(const Q of [EQ,FQ]){Q.g.setDrawRange(0,Q.n*6);for(const k of ['position','uv','color'])Q.g.attributes[k].needsUpdate=true;Q.o.visible=Q.n>0}
 dgeo.setDrawRange(0,nd);DPOS.needsUpdate=DCOL.needsUpdate=DSZ.needsUpdate=true;bolts.count=nb;bolts.instanceMatrix.needsUpdate=true;if(bolts.instanceColor)bolts.instanceColor.needsUpdate=true;gt.needsUpdate=at.needsUpdate=true;
 // the machines
 const s=w.slot;if(s){P.slot.visible=true;P.slot.position.set(X(s.x),0,Z(s.y+4));P.slotSign.visible=w.sign==='stand'||(!!s.broken&&w.sign!=='floor'&&w.sign!=='gone');
  if(!P.slotLive){const g=P.slotG||(P.slotG=P.slotCv.getContext('2d'));g.setTransform(1,0,0,1,0,0);g.fillStyle='#0a0c14';g.fillRect(0,0,192,112);const n=Math.floor(now*3);for(let i=0;i<3;i++){g.fillStyle='#141a2a';g.fillRect(12+i*60,18,48,76);if(!s.broken){g.fillStyle=['#ff5c8a','#f6d17a','#8fd3ff'][(i+n)%3];g.fillRect(24+i*60,44,24,24)}}if(s.broken){g.strokeStyle='#4a5a78';g.lineWidth=2;g.beginPath();g.moveTo(40,0);g.lineTo(76,48);g.lineTo(58,90);g.moveTo(76,48);g.lineTo(140,66);g.stroke()}}
  P.slotTex.needsUpdate=true;P.slotLive=false;if(place==='arena'){pts[4].position.set(X(s.x),3.4,Z(s.y)+1.8);pts[4].intensity=s.broken?.5:1.6+(s.flash>0?3:0)}}
 P.vend.visible=vendHere(w);if(P.vend.visible){const v=vendPos(w);P.vend.position.set(X(v.x),0,Z(v.y+4));P.vendM.map=P.vendT[w.vendSold?'sold':Math.floor(w.t*2.5)%2?'idle_b':'idle_a'];pts[5].position.set(X(v.x),3.4,Z(v.y)+2)}
 // the lobby's own things
 if(place==='lobby'){P.table.visible=!api.sat;P.bench.visible=!api.benchArt;P.leg.visible=!api.legArt;
  DUCKS.forEach((d,i)=>{const k=P.ducks[i];if(!k)return;k.g.position.set(X(d.x),-.2+Math.sin(d.ph)*.04,Z(d.y));const want=d.flip?Math.PI-.4:-.4;k.g.rotation.y+=(want-k.g.rotation.y)*.08;k.g.rotation.z=Math.sin(d.ph*3)*.3*d.wob});
  (w.dummies||[]).forEach((d,i)=>{const g=P.targets[i];if(!g)return;g.position.set(X(d.x),0,Z(d.y+16));g.rotation.z=d.down>0?-1.35:Math.sin(w.t*26)*d.wob*.35});
  P.rope.rotation.z=Math.sin(now*1.6)*.03;P.rope.position.y=9.2-(ROPE.pull>0?Math.sin(ROPE.pull/.45*Math.PI)*.8:0);
  const fk=Math.sin(now*17)*Math.sin(now*3.1)>.93?.55:1;P.signM.color.setRGB(2.4*fk,1.4*fk,1.8*fk);pts[1].intensity=2*fk;pts[0].intensity=2.5+Math.sin(now*1.9)*.25}
 else if(place!=='arena')api.streetTick(place,tgt,LT,now,dt);
 else{const k=1+.12*Math.sin(now*2.2)+(w.over?-.6:0);P.strip.color.setRGB(2.6*k,.12*k,.09*k);for(let i=0;i<4;i++)pts[i].intensity=pts[i].userData.i*k}
 for(let i=0;i<2;i++){flash[i].intensity=FLS[i];FLS[i]*=Math.exp(-dt*22);if(FLS[i]<.02)FLS[i]=0}
 dust.visible=full&&!OUT(place);   // floating dust is for indoors: outside it's just specks on the picture
 dust.position.y=Math.sin(now*.15)*.5;if(place==='lobby'||place==='arena')dust.position.x=Math.sin(now*.1)*.6;
 dip=Math.max(0,dip-dt*2.6);mF.uniforms.dk.value=dip*dip*(3-2*dip);if(api.townHud)api.townHud(HUD);if(api.tripHud)api.tripHud(HUD);if(api.pool&&api.pool.t)api.poolHud(HUD);if(api.kildaHud&&place[0]==='k')api.kildaHud(HUD);
 render();
 // too slow on this machine: draw it a bit smaller, a step at a time
 const f=api.fps=api.fps?api.fps+(1/Math.max(.004,dt)-api.fps)*.02:60;if(now-(api.chk||(api.chk=now+4))>3){api.chk=now;if(f<42&&(api.scale||1)>.6&&!document.hidden){api.scale=(api.scale||1)*.85;api.size();api.fps=0}}};
api.stats=()=>({ents:EQ.n,fx:FQ.n,dots:nd,bolts:nb,atlas:sy+sh,calls:R.info.render.calls,fps:api.fps,scale:api.scale||1,size:[W,H]});
api.projW=(x,y,z)=>{const v=V(x,y,z).project(cam);return{x:((v.x+1)/2*innerWidth-OX)/K,y:((1-v.y)/2*innerHeight-OY)/K}};
api.pickAt=(hx,hy,h)=>{ray.setFromCamera({x:(hx*K+OX)/innerWidth*2-1,y:1-(hy*K+OY)/innerHeight*2},cam);pl.constant=-h*S;const o=ray.ray.intersectPlane(pl,hit);return o&&{x:hit.x/S+430,y:hit.z/S+260}};
api.R3=R;api.resnap=()=>{snap=true};api.gfx();api.live=true;
if(api.buildTrip)api.buildTrip({THREE,R,root,LOB,DYN,cam,M,box,cyl,beam,add,group,faceT,cv,tex,rnd,speck,m,X,Z,V,S,x0,x1,xm,z0,z1,WH,P,hemi,sun,fill,lamp,gym,pts,mF,mB,shafts,water,cone,pass,mk,brick,panel,conc,woodC,fl,lounge,fx,fz,relight:()=>{const p=place;place='';lights(p);dip=0},snap:()=>{snap=true},isFull:()=>full});
if(api.buildStreet)api.buildStreet({THREE,root,M,box,cyl,beam,add,group,faceT,cv,tex,rnd,speck,m,X,Z,V,LOB,S,cone,x1}).catch(e=>console.error('High Street did not load',e));
}

// ---------- page glue: works before the 3D is up, and if it never is
api.isFull=()=>full;
api.layout=(c,h)=>{HUD=HUD||h;if(!NUL){const n=document.createElement('canvas');n.width=n.height=1;NUL=n.getContext('2d')}DPR=Math.min(2,devicePixelRatio||1);const w=innerWidth,ht=innerHeight;K=Math.min(w/860,ht/520);OX=(w-860*K)/2;OY=(ht-520*K)/2;api.top=18+Math.max(0,(46-OY)/K-14);c.style.width=w+'px';c.style.height=ht+'px';c.width=Math.round(w*DPR);c.height=Math.round(ht*DPR);HUD.setTransform(K*DPR,0,0,K*DPR,OX*DPR,OY*DPR);HUD.imageSmoothingEnabled=false;if(api.live)api.size()};
api.toHud=e=>({x:(e.clientX-OX)/K,y:(e.clientY-OY)/K});
api.clear=()=>{HUD.save();HUD.setTransform(1,0,0,1,0,0);HUD.clearRect(0,0,HUD.canvas.width,HUD.canvas.height);HUD.restore()};
// is the 3D drawing this frame? (starts it the first time the art's ready)
api.on=w=>{if(failed||cal.on||secretActive(w))return false;if(api.live)return true;if(!window.THREE){failed=true;return false}
 if(!(LOUNGE_IMG.complete&&LOUNGE_IMG.naturalWidth&&VEND_IMG.idle_a&&VEND_IMG.idle_a.naturalWidth&&VEND_IMG.sold.naturalWidth))return false;
 try{setup(LOUNGE_IMG);document.getElementById('v3').hidden=false;return true}catch(e){console.error(e);failed=true;setStatus('3D would not start on this device, so this is the flat view','bad');return false}};
api.input=inp=>{if(api.tripInput&&api.tripInput(inp))return;if(api.busy||(api.pool&&api.pool.t)){Object.assign(inp,{mx:0,my:0,ax:0,ay:0,shoot:false,roll:false,st:false});delete inp.lt;delete inp.tap;return}const c=Math.cos(api.yaw),s=Math.sin(api.yaw),t=(a,b)=>[a*c+b*s,-a*s+b*c];if(api.live&&api.yaw){[inp.mx,inp.my]=t(inp.mx,inp.my);if(inp.st)[inp.ax,inp.ay]=t(inp.ax,inp.ay)}};
// which way people face, as the camera sees it: turned while they're drawn, put back in V3.end
const TS=[],TF=[['fx','fy'],['ix','iy'],['vx','vy'],['rdx','rdy'],['mdx','mdy'],['adx','ady'],['sdx','sdy']];
api.turnBack=()=>{while(TS.length){const v=TS.pop(),k=TS.pop(),o=TS.pop();o[k]=v}};
// anyone on a ride is drawn where the ride is (put back with the rest)
api.seatCast=l=>{const q=api.seats;if(api.live&&q)for(const o of l){const s=!o.npc&&q[o.id];if(s)TS.push(o,'x',o.x,o,'y',o.y),o.x=s.px,o.y=s.py}};
api.turnCast=l=>{if(!api.live||Math.abs(api.yaw)<.01)return;const c=Math.cos(api.yaw),s=Math.sin(api.yaw);for(const o of l)for(const [a,b] of TF){const x=o[a],y=o[b];if(typeof x!=='number'||typeof y!=='number')continue;TS.push(o,a,x,o,b,y);o[a]=x*c-y*s;o[b]=x*s+y*c}};
// turn the camera: hold the right mouse button and drag, or drag the round button (a phone); X or a tap on the button puts it back
const turn=(dx,k)=>{api.yawT-=dx*k};   // round only, never up and down, as far as you like
api.recentre=()=>{api.yawT=0};
api.camBtn=()=>({x:ARENA.w-ARENA.wall-24,y:ARENA.wall+(api.pool&&api.pool.t?150:104),r:16});
const camOff=()=>api.fp||(api.busy&&api.busy.cam)||!api.drawing||cal.on||ARC.open||SHED.open||(typeof MD!=='undefined'&&MD.open);
api.drawCamBtn=()=>{if(camOff())return;const b=api.camBtn(),on=api.yawT,c=on?'#f6d17a':'#8b93a4';ctx.save();ctx.fillStyle='rgba(14,16,22,0.72)';ctx.lineWidth=2;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();ctx.stroke();
 // an arrow going round
 ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(b.x,b.y,7,-.5,Math.PI*1.45);ctx.stroke();ctx.fillStyle=c;ctx.beginPath();const ax=b.x+Math.cos(-.5)*7,ay=b.y+Math.sin(-.5)*7;ctx.moveTo(ax-5,ay+1.2);ctx.lineTo(ax+4.6,ay+1.6);ctx.lineTo(ax+1.4,ay-6);ctx.fill();ctx.restore()};
let cd=null;const stop=e=>{e.stopImmediatePropagation();e.preventDefault()};
addEventListener('pointerdown',e=>{if(e.target.id!=='game'||camOff())return;const p=api.toHud(e),b=api.camBtn();if(cd===null&&e.button===0&&Math.hypot(p.x-b.x,p.y-b.y)<b.r+7){cd={id:e.pointerId,x:e.clientX,y:e.clientY,m:0,k:e.pointerType==='mouse'?.005:.009};try{e.target.setPointerCapture(e.pointerId)}catch(_){}stop(e)}},true);
addEventListener('pointermove',e=>{if(!cd||cd.id!==e.pointerId)return;const dx=e.clientX-cd.x,dy=e.clientY-cd.y;cd.m+=Math.hypot(dx,dy);cd.x=e.clientX;cd.y=e.clientY;if(cd.m>6)turn(dx,cd.k);stop(e)},true);
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(!cd||cd.id!==e.pointerId)return;if(cd.m<=6&&n==='pointerup')api.recentre();cd=null;stop(e)},true);
addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='x'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||camOff()||(e.target.closest&&e.target.closest('input,select,textarea,[contenteditable]')))return;api.recentre()});
// K and L turn it too, for as long as you hold them
const tk={};addEventListener('keydown',e=>{const k=e.key.toLowerCase();if((k!=='k'&&k!=='l')||e.ctrlKey||e.metaKey||e.altKey||camOff()||(e.target.closest&&e.target.closest('input,select,textarea,[contenteditable]')))return;tk[k]=1});addEventListener('keyup',e=>{delete tk[e.key.toLowerCase()]});addEventListener('blur',()=>{delete tk.k;delete tk.l});
api.turnKeys=dt=>{const d=(tk.k?1:0)-(tk.l?1:0);if(d&&!camOff())api.yawT+=d*Math.min(dt,.05)*1.5};
let drag=null;addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===2&&e.target.id==='game'&&!camOff()){drag={x:e.clientX,y:e.clientY};e.stopImmediatePropagation();e.preventDefault()}},true);
addEventListener('pointermove',e=>{if(drag&&e.pointerType==='mouse'){if(!(e.buttons&2)){drag=null;return}turn(e.clientX-drag.x,.004);drag={x:e.clientX,y:e.clientY}}},true);
addEventListener('pointerup',e=>{if(e.button===2)drag=null},true);addEventListener('contextmenu',e=>{if(e.target.id==='game')e.preventDefault()});
return api;
})();
