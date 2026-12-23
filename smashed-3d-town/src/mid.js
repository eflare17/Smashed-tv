
// ---------- the slot machine and the vending machine: they stand wherever the game has them
{const g=P.slot=new THREE.Group();DYN.add(g);const c=cabinet(430,0,3.4,6.1,0x1f2433,'#38e0ff','SMASHED',(g2,w,h)=>{},0);LOB.remove(c);c.position.set(0,0,-1.12);g.add(c);
 P.slotCv=document.createElement('canvas');P.slotCv.width=192;P.slotCv.height=112;P.slotTex=new THREE.CanvasTexture(P.slotCv);P.slotTex.encoding=THREE.sRGBEncoding;P.slotTex.magFilter=THREE.NearestFilter;P.slotTex.minFilter=THREE.LinearFilter;P.slotTex.generateMipmaps=false;
 const sm=new THREE.MeshBasicMaterial({map:P.slotTex});sm.color.setRGB(1.5,1.5,1.5);const so=new THREE.Mesh(new THREE.PlaneGeometry(3.02,1.85),sm);so.position.set(0,6.1*.68,.62);so.rotation.x=-.215;c.add(so);
 const oo=P.slotSign=new THREE.Mesh(new THREE.PlaneGeometry(2.1,1.25),M({map:faceT(84,50,(g,w,h)=>{g.fillStyle='#c9a26a';g.fillRect(0,0,w,h);speck(g,w,h,200,.2);g.fillStyle='#e9dfc4';g.fillRect(-4,-2,18,8);g.fillRect(w-14,h-7,18,8);g.fillStyle='#2a1c10';g.font='bold 18px ui-sans-serif,sans-serif';g.textAlign='center';g.fillText('OUT OF',w/2,22);g.fillText('ORDER',w/2,41)}),emissive:0x40301a}));oo.position.set(.1,3.85,.95);oo.rotation.set(-.2,0,-.06);oo.castShadow=true;c.add(oo);
 beam(V(1.85,3,.2),V(2.15,4.3,.3),.1,m.steel,c,1);add(new THREE.SphereGeometry(.2,14,12),M({color:0xe0303a,roughness:.2,emissive:0x500008}),2.15,4.4,.3,c)}
{const g=P.vend=new THREE.Group();DYN.add(g);const w=4.1,h=7;box(w,h,2.2,M({color:0x5c1216,roughness:.5}),0,h/2,-1.12,g);box(w+.16,.3,2.36,m.dark,0,.15,-1.12,g);box(w+.16,.2,2.36,m.dark,0,h,-1.12,g);
 const im=k=>{const t=new THREE.Texture(VEND_IMG[k]);t.needsUpdate=true;t.encoding=THREE.sRGBEncoding;t.magFilter=THREE.NearestFilter;return t};P.vendT={idle_a:im('idle_a'),idle_b:im('idle_b'),sold:im('sold')};
 P.vendM=new THREE.MeshBasicMaterial({map:P.vendT.idle_a,transparent:true,alphaTest:.3});P.vendM.color.setRGB(1.15,1.15,1.15);const f=new THREE.Mesh(new THREE.PlaneGeometry(w,h),P.vendM);f.position.set(0,h/2,.01);g.add(f)}

// ---------- the arena: the same floor space, stripped back to a concrete pit
{const sv=sc.children.length;
 const pit=cv(824,484,(g,w,h)=>{g.fillStyle='#33363f';g.fillRect(0,0,w,h);
  for(let i=0;i<520;i++){g.fillStyle=`rgba(${rnd()<.5?'12,14,20':'104,110,124'},${.03+rnd()*.07})`;g.fillRect(rnd()*w-20|0,rnd()*h-20|0,10+rnd()*60|0,6+rnd()*34|0)}
  speck(g,w,h,9000,.2);
  for(let x=0;x<=w;x+=40){g.fillStyle='rgba(8,9,13,.62)';g.fillRect(x,0,1,h);g.fillStyle='rgba(180,190,210,.10)';g.fillRect(x+1,0,1,h)}
  for(let y=0;y<=h;y+=40){g.fillStyle='rgba(8,9,13,.62)';g.fillRect(0,y,w,1);g.fillStyle='rgba(180,190,210,.10)';g.fillRect(0,y+1,w,1)}
  for(let i=0;i<26;i++){let x=rnd()*w,y=rnd()*h,a=rnd()*6.28;g.fillStyle='rgba(6,7,10,.5)';for(let k=0;k<30+rnd()*50;k++){a+=(rnd()-.5)*.9;x+=Math.cos(a)*1.5;y+=Math.sin(a)*1.5;g.fillRect(x|0,y|0,1,1)}}
  g.save();g.beginPath();g.rect(0,0,w,h);g.rect(9,9,w-18,h-18);g.clip('evenodd');for(let i=-h;i<w+h;i+=22){g.fillStyle='#17181c';g.fillRect(i,0,22,h);}g.fillStyle='#b98a1c';for(let i=-h;i<w+h;i+=22){g.beginPath();g.moveTo(i,0);g.lineTo(i+11,0);g.lineTo(i+11+h,h);g.lineTo(i+h,h);g.fill()}g.restore();
  g.save();g.globalAlpha=.15;g.fillStyle='#e0473f';g.font='900 118px Impact,ui-sans-serif,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('SMASHED',w/2,h/2+26);g.restore();g.fillStyle='#33363f';for(let i=0;i<900;i++)g.fillRect(150+rnd()*520|0,200+rnd()*130|0,1+rnd()*3|0,1)});
 const pt=tex(pit),pb=tex(pit);pb.encoding=THREE.LinearEncoding;for(const t of [pt,pb])t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
 const f=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),M({map:pt,bumpMap:pb,bumpScale:.05,roughness:.5,metalness:.12}));f.rotation.x=-Math.PI/2;f.position.set((x0+x1)/2,0,(z0+z1)/2);f.receiveShadow=true;ARN.add(f);
 const cm=(w,h)=>M({map:rep(conc,w,h,128,128),bumpMap:rep(conc,w,h,128,128),bumpScale:.05,color:0x9a9aa8,roughness:.85});
 const kids0=sc.children.length;
 wall(x1-x0,cm(x1-x0,WH),(x0+x1)/2,z0,0);wall(z1-z0,cm(z1-z0,WH),x0,(z0+z1)/2,Math.PI/2);wall(z1-z0,cm(z1-z0,WH),x1,(z0+z1)/2,-Math.PI/2);
 for(const [w,d,x,z] of [[x1-x0+1.2,.6,0,z0-.34],[.6,z1-z0,x0-.34,(z0+z1)/2],[.6,z1-z0,x1+.34,(z0+z1)/2]]){const b=box(w,WH+.3,d,top,x,(WH+.3)/2-.01,z);b.castShadow=false}
 box(x1-x0+1.2,.5,.6,top,0,0,z1+.3).castShadow=false;
 // steel ribs, a padded kerb, and red strip lights
 const strip=new THREE.MeshBasicMaterial({color:0xff3a30});strip.color.multiplyScalar(2.6);P.strip=strip;
 for(let i=0;i<=6;i++){const x=x0+(x1-x0)*i/6;if(i%6)box(.42,WH,.34,m.dark,x,WH/2,z0+.17)}
 for(let i=1;i<4;i++)for(const s of [x0+.17,x1-.17])box(.34,WH,.42,m.dark,s,WH/2,z0+(z1-z0)*i/4);
 const nl=(w,d,x,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,.12,d),strip);b.position.set(x,5.3,z);sc.add(b)};
 for(let i=0;i<6;i++)nl((x1-x0)/6-1.1,.08,x0+(x1-x0)*(i+.5)/6,z0+.1);for(let i=0;i<4;i++)for(const s of [x0+.1,x1-.1])nl(.08,(z1-z0)/4-1.1,s,z0+(z1-z0)*(i+.5)/4);
 box(x1-x0,.5,.35,m.rub,0,.25,z0+.2);box(.35,.5,z1-z0,m.rub,x0+.2,.25,(z0+z1)/2);box(.35,.5,z1-z0,m.rub,x1-.2,.25,(z0+z1)/2);
 // the wall behind the camera
 const SA=P.southA=new THREE.Group();sc.add(SA);{SA.add(wall(x1-x0,cm(x1-x0,WH),(x0+x1)/2,z1,Math.PI));box(x1-x0+1.2,WH+.3,.6,top,0,(WH+.3)/2-.01,z1+.34,SA).castShadow=false;for(let i=1;i<6;i++)box(.42,WH,.34,m.dark,x0+(x1-x0)*i/6,WH/2,z1-.17,SA);for(let i=0;i<6;i++){const b=new THREE.Mesh(new THREE.BoxGeometry((x1-x0)/6-1.1,.12,.08),strip);b.position.set(x0+(x1-x0)*(i+.5)/6,5.3,z1-.1);SA.add(b)}box(x1-x0,.5,.35,m.rub,0,.25,z1-.2,SA)}
 // floodlights on the back wall, and their beams
 P.beams=[];for(const [x,ry] of [[-13,.35],[13,-.35]]){const g=group(x,7.5,z0+.5);box(1.5,.8,.4,m.dark,0,0,0,g);const l=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.55),new THREE.MeshBasicMaterial({color:0xffffff}));l.material.color.setRGB(3.2,3,2.6);l.position.z=.21;g.add(l);g.rotation.set(.6,ry,0);
  const q=new THREE.PlaneGeometry(1,1),a=q.attributes.position;a.setXYZ(0,-.6,0,0);a.setXYZ(1,.6,0,0);a.setXYZ(2,-5,-7.4,13);a.setXYZ(3,3.6,-7.4,13);const s=new THREE.Mesh(q,shaftM(0xfff0d0,.13));s.position.set(x,7.5,z0+.6);s.rotation.y=ry;sc.add(s)}
 for(const o of sc.children.slice(kids0))ARN.add(o)}

// ---------- lights: one fixed set, moved between the lobby and the arena so nothing has to recompile
const lt=(l)=>{root.add(l);if(l.target)root.add(l.target);return l};
const hemi=lt(new THREE.HemisphereLight(0x9fb0e0,0x6a4a38,.62));
const sun=lt(new THREE.DirectionalLight(0xffd0a4,.95));sun.position.set(13,24,-15);sun.target.position.set(1,0,1);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-27,right:27,top:21,bottom:-21,near:4,far:62});sun.shadow.bias=-.0003;sun.shadow.normalBias=.02;sun.shadow.radius=3;
const fill=lt(new THREE.DirectionalLight(0xaebcff,.26));fill.position.set(-6,14,24);
const spot=()=>{const l=lt(new THREE.SpotLight(0xffffff,1,26,1,.75,1.4));l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0008;l.shadow.normalBias=.04;l.shadow.camera.near=1;l.shadow.radius=4;return l};
const lamp=spot(),gym=spot(),pts=[];for(let i=0;i<8;i++){const l=lt(new THREE.PointLight(0xffffff,1,14,1.6));pts.push(l)}
const flash=[0,1].map(()=>lt(new THREE.PointLight(0xffb060,0,13,1.7)));
const setS=(l,c,i,x,y,z,tx,tz,an,d)=>{l.color.set(c);l.intensity=i;l.position.set(x,y,z);l.target.position.set(tx,0,tz);l.angle=an;l.distance=d};
const setP=(l,c,i,x,y,z,d)=>{l.color.set(c);l.userData.i=l.intensity=i;l.position.set(x,y,z);l.distance=d};
let place='';const OUT=p=>p==='street'||p==='kilda',ROOM=p=>p==='gv'||p==='kbar',STR3=p=>OUT(p)||ROOM(p)||p==='shop';   // outside places, big rooms, and everywhere that isn't the lobby or the arena
const LT={hemi,sun,fill,lamp,gym,pts},sunCam=(k)=>{Object.assign(sun.shadow.camera,{left:-k,right:k});sun.shadow.camera.updateProjectionMatrix()};let dip=0;
function lights(p){if(p===place)return;if(place)dip=1;snap=true;const st=STR3(p);place=p;LOB.visible=p==='lobby';ARN.visible=p==='arena';const sg=api.streetGroup;if(sg)sg.visible=st&&p[0]!=='k';if(api.kildaGroup)api.kildaGroup.visible=p[0]==='k';dust.position.set(0,0,0);
 root.fog.color.set(OUT(p)?0x3a2446:0x0d0a14);root.background.copy(root.fog.color);if(!OUT(p))root.background.set(0x07060b);
 for(const l of [lamp,gym])l.shadow.autoUpdate=true;                     // (St Kilda has them take turns: see lampTurns in kilda.js)
 if(st){sunCam(38);api.streetEnter(p,LT);return}
 sunCam(27);sun.position.set(13,24,-15);sun.target.position.set(1,0,1);hemi.color.set(0x9fb0e0);hemi.groundColor.set(0x6a4a38);fill.color.set(0xaebcff);
 if(p==='lobby'){hemi.intensity=.62;sun.intensity=.95;sun.color.set(0xffd0a4);fill.intensity=.26;
  setS(lamp,0xffb468,3.6,L0.x,L0.y+.1,L0.z,L0.x,L0.z,1.12,26);setS(gym,0xdfeaff,1.7,X(440),11,Z(170),X(440),Z(150),.75,26);
  [[0x35c8ff,2.6,fx(703),1.1,fz(140),14],[0xff3f8a,2,X(160),6.2,z0+1.6,15],[0xffd05a,1.2,X(172),2.9,zc+2.3,7],[0xe58aff,1.3,X(242),2.9,zc+2.3,7],[0x4fdcff,1.1,X(90),3.4,zc+2.4,7],[0xff3448,1.6,X(48),1.3,Z(425)+.5,7],[0xffa050,1.7,X(430),4.4,Z(440),16],[0xffb066,1.4,X(800),4.5,Z(420),14]].forEach((a,i)=>setP(pts[i],...a))}
 else{hemi.intensity=.62;sun.intensity=.62;sun.color.set(0xc8d6ff);fill.intensity=.42;
  setS(lamp,0xffe0b0,2.5,-9,11.5,1,-7,3,.95,30);setS(gym,0xdfeaff,2.3,9,11.5,1,7,3,.95,30);
  [[0xff3a30,1.9,-14,4.8,z0+1.4,14],[0xff3a30,1.9,14,4.8,z0+1.4,14],[0xff3a30,1.4,x0+1.4,4.8,3,13],[0xff3a30,1.4,x1-1.4,4.8,3,13],[0x4fdcff,1.6,0,3.4,Z(116)+1.6,9],[0xffb060,1.2,X(705),3,Z(172)+1.6,9],[0xffa050,.7,-8,3,11,14],[0x6a8cff,.8,9,3,11,14]].forEach((a,i)=>setP(pts[i],...a))}
 sun.shadow.needsUpdate=true}
const dg=new THREE.BufferGeometry(),dn=240,dp=new Float32Array(dn*3);for(let i=0;i<dn;i++){dp[i*3]=x0+rnd()*(x1-x0);dp[i*3+1]=rnd()*8;dp[i*3+2]=z0+rnd()*(z1-z0)}dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xffd9a8,size:.075,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));root.add(dust);

// ---------- the layers the game draws into
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const live=(c,near)=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.generateMipmaps=false;t.magFilter=near?THREE.NearestFilter:THREE.LinearFilter;t.minFilter=THREE.LinearFilter;return t};
const GS=full?2:1.25,gc=mkc(860*GS,520*GS),G=gc.getContext('2d'),gt=live(gc);
const gm=new THREE.Mesh(new THREE.PlaneGeometry(860*S,520*S),new THREE.MeshLambertMaterial({map:gt,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,emissiveMap:gt,emissive:0xffffff,emissiveIntensity:.12}));
gm.rotation.x=-Math.PI/2;gm.position.set(0,.03,0);gm.receiveShadow=true;gm.renderOrder=1;DYN.add(gm);
const AS=full?2:1.5,AW=2048,AH=full?2048:1024,ac=mkc(AW,AH),A=ac.getContext('2d'),at=live(ac,true);
const NQ=220;
const quads=(mat)=>{const g=new THREE.BufferGeometry(),idx=[];for(let i=0;i<NQ;i++){const k=i*4;idx.push(k,k+2,k+1,k+2,k+3,k+1)}g.setIndex(idx);
 const f=(n)=>{const a=new THREE.BufferAttribute(new Float32Array(NQ*4*n),n);a.setUsage(THREE.DynamicDrawUsage);return a};g.setAttribute('position',f(3));g.setAttribute('uv',f(2));g.setAttribute('normal',f(3));g.setAttribute('color',f(3));for(let i=0;i<NQ*4;i++)g.attributes.normal.setXYZ(i,0,.62,.78);
 const o=new THREE.Mesh(g,mat);o.frustumCulled=false;DYN.add(o);return{o,g,n:0}};
const em=new THREE.MeshLambertMaterial({map:at,emissiveMap:at,emissive:0xffffff,emissiveIntensity:.24,alphaTest:.45,side:THREE.DoubleSide});
em.userData.noCut=true;const EQ=quads(em);EQ.o.castShadow=true;EQ.o.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:at,alphaTest:.45,side:THREE.DoubleSide});
const FQ=quads(new THREE.MeshBasicMaterial({map:at,transparent:true,depthWrite:false,vertexColors:true,side:THREE.DoubleSide}));FQ.o.material.userData.noCut=true;FQ.o.renderOrder=6;
// sparks, flecks and smoke
const ND=900,dgeo=new THREE.BufferGeometry();const DPOS=new THREE.BufferAttribute(new Float32Array(ND*3),3),DCOL=new THREE.BufferAttribute(new Float32Array(ND*4),4),DSZ=new THREE.BufferAttribute(new Float32Array(ND),1);for(const a of [DPOS,DCOL,DSZ])a.setUsage(THREE.DynamicDrawUsage);dgeo.setAttribute('position',DPOS);dgeo.setAttribute('col',DCOL);dgeo.setAttribute('sz',DSZ);
const pxs={value:20};const dots=new THREE.Points(dgeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:pxs},vertexShader:'attribute vec4 col;attribute float sz;uniform float k;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=max(1.5,sz*k/-p.z);}',fragmentShader:'varying vec4 c;void main(){gl_FragColor=c;}'}));dots.frustumCulled=false;dots.renderOrder=5;DYN.add(dots);let nd=0;
const COLS={};const col3=c=>{let o=COLS[c];if(!o){try{o=new THREE.Color(c)}catch(_){o=new THREE.Color(0xffffff)}COLS[c]=o}return o};
// bullets: glowing streaks
const NB=260,bolts=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff}),NB);bolts.frustumCulled=false;bolts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);const _c=new THREE.Color();for(let i=0;i<NB;i++)bolts.setColorAt(i,_c.setRGB(1,1,1));DYN.add(bolts);let nb=0;const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_p=V(0,0,0),_s=V(0,0,0);

// a flat oval drawn at someone's feet (shadow, team ring, ripples) belongs on the floor, not on the cut-out
let cell=null,pend=null,gox=0,goy=0;
{const P0=CanvasRenderingContext2D.prototype;
 A.beginPath=function(){pend=null;P0.beginPath.call(this)};
 A.ellipse=function(...a){pend={a,m:this.getTransform()};P0.ellipse.apply(this,a)};
 const flat=(kind)=>{const{a,m}=pend;G.save();G.setTransform(new DOMMatrix([GS,0,0,GS,-gox*GS,-goy*GS]).multiply(cell.inv.multiply(m)));G.globalAlpha=A.globalAlpha*(kind==='fill'?.8:1);G.beginPath();G.ellipse(...a);if(kind==='fill'){G.fillStyle=A.fillStyle;G.fill()}else{G.strokeStyle=A.strokeStyle;G.lineWidth=A.lineWidth;G.stroke()}G.restore()};
 A.fill=function(...a){pend&&cell?flat('fill'):P0.fill.apply(this,a)};A.stroke=function(...a){pend&&cell?flat('stroke'):P0.stroke.apply(this,a)}}
let sx=0,sy=0,sh=0,full_=false;
function closeCell(){if(cell){A.restore();cell=null;pend=null}}
function put(Q,x,y,w,h,dz,glow,front){
 closeCell();if(Q.n>=NQ){ctx=NUL;return}
 const s=Math.min(AS,500/Math.max(w,h)),pw=Math.ceil(w*s),ph=Math.ceil(h*s);
 if(sx+pw+2>AW){sx=0;sy+=sh+2;sh=0}if(sy+ph>AH){ctx=NUL;return}
 const u0=sx,v0=sy;sx+=pw+2;sh=Math.max(sh,ph);
 A.save();A.setTransform(1,0,0,1,0,0);A.beginPath();A.rect(u0,v0,pw,ph);A.clip();A.beginPath();A.globalAlpha=1;A.filter='none';A.imageSmoothingEnabled=false;
 const base=new DOMMatrix([s,0,0,s,u0+pw/2-x*s,v0+ph-(y-dz)*s]);A.setTransform(base);cell={inv:base.inverse()};ctx=A;
 // the quad: feet on the floor, facing the camera, leaning back a touch
 const c=Math.cos(api.yaw),n=Math.sin(api.yaw),lean=api.fp?0:.16,hw=w/2*S*(api.wide||1),hh=h*S*(api.tall||1),i=Q.n*4,px=X(x)+n*(front||0)*S+n*Q.n*.0009,pz=Z(y)+c*(front||0)*S+c*Q.n*.0009,b0=dz*S+.02+(api.lift||0);
 const p=Q.g.attributes.position,t=Q.g.attributes.uv,k=Q.g.attributes.color;
 for(let j=0;j<4;j++){const r=j&1?1:-1,up=j<2?1:0,back=up*hh*Math.sin(lean);p.setXYZ(i+j,px+r*hw*c-back*n,b0+up*hh*Math.cos(lean),pz-r*hw*n-back*c);t.setXY(i+j,(u0+(j&1?pw:0))/AW,1-(v0+(up?0:ph))/AH);const g=glow||1;k.setXYZ(i+j,g,g,g)}
 Q.n++}

// ---------- camera
const tgt=V(0,1,0),cs={v:50,p:.7};let snap=true,shake=0;
function camera(w,dt){if(api.turnKeys)api.turnKeys(dt);camera0(w,dt);if(api.tripCam)api.tripCam(w,dt);if(api.kildaCam&&place[0]==='k')api.kildaCam(cam,root,mF,dt);api.camPos=cam.position;const g=api.dbg;if(g){cam.position.set(...g.p);cam.lookAt(...g.t);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();root.fog.near=900;root.fog.far=1000;mF.uniforms.rg.value=400}}
let ny=null;
// the rooms: whatever's on a wall goes when the camera's on the far side of it
const WALLS=new Map();function wallSets(G){let q=WALLS.get(G);if(q&&q.len===G.children.length)return q;if(q)for(const k of 'nwe')for(const o of q[k])o.visible=true;q={n:[],w:[],e:[],len:G.children.length};const b=new THREE.Box3(),ok=P.southL===undefined?[]:[P.southL,P.southA];for(const o of G.children){if(ok.includes(o))continue;if(shafts.includes(o)||(P.beams&&o.material&&o.material.isShaderMaterial&&o.position.z<z0+2)){q.n.push(o);continue}b.setFromObject(o);if(b.isEmpty()||b.max.y<1.4)continue;if(b.max.z<z0+3.7)q.n.push(o);else if(b.max.x<x0+3.4)q.w.push(o);else if(b.min.x>x1-2.6)q.e.push(o)}WALLS.set(G,q);return q}
function room(G,south){const q=wallSets(G),p=cam.position;for(const o of q.n)o.visible=p.z>z0;for(const o of q.w)o.visible=p.x>x0;for(const o of q.e)o.visible=p.x<x1;south.visible=p.z<z1}
let cutA=0;
// outside and in the shops: how much is cut away, and from where
function cutaway(me,dt){const a=Math.abs(api.yaw),st=STR3(place),on=st&&a>(place==='shop'?.35:ROOM(place)?.8:1)?1:0;cutA+=Math.sign(on-cutA)*Math.min(Math.abs(on-cutA),dt*5);const f=api.poolView&&api.poolView();CUT.p.value.set(f?f.x:X(me.x),f?f.z:Z(me.y),f||!OUT(place)?2.75:.95,cutA);CUT.d.value.set(Math.sin(api.yaw),Math.cos(api.yaw),f?2.2:1.5)}
function camera0(w,dt){
 // turned by the player, all the way round
 {const k=1-Math.exp(-dt*9),T=2*Math.PI;if(api.yawT>Math.PI){api.yawT-=T;api.yaw-=T}else if(api.yawT<-Math.PI){api.yawT+=T;api.yaw+=T}api.yaw+=(api.yawT-api.yaw)*k;if(!api.yawT&&Math.abs(api.yaw)<.002)api.yaw=0;
  const c=Math.cos(api.yaw),n=Math.sin(api.yaw);fill.position.set(-6*c+24*n,14,24*c+6*n);   // the soft light stays behind the camera, so faces are never in the dark
  if(ny!==api.yaw){ny=api.yaw;for(const Q of [EQ,FQ]){const N=Q.g.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,.78*n,.62,.78*c);N.needsUpdate=true}}}
 const me=w.players.find(q=>q.id===(net.role==='client'?1:0))||w.players[0],a=W/H,t14=Math.tan(.2443),fit=Math.max(26/t14/1.72,23/t14/a);
 if(STR3(place)){const q=api.streetCam(place,me,CAM.lvl);if(Math.hypot(q.x-tgt.x,q.z-tgt.z)>30)snap=true;const k=snap?1:1-Math.exp(-dt*(q.k||5)),D=q.D*Math.max(1,1.15/a);cs.v+=(D-cs.v)*k;cs.p+=(q.p-cs.p)*k;tgt.x+=(q.x-tgt.x)*k;tgt.y+=(q.y-tgt.y)*k;tgt.z+=(q.z-tgt.z)*k;snap=false;const cp=cs.p;
  cam.position.set(tgt.x+Math.sin(api.yaw)*Math.cos(cp)*cs.v,tgt.y+Math.sin(cp)*cs.v,tgt.z+Math.cos(api.yaw)*Math.cos(cp)*cs.v);cam.lookAt(tgt);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  root.fog.near=cs.v+(OUT(place)?16:10);root.fog.far=cs.v+(OUT(place)?150:70);const f=api.poolView&&api.poolView();mF.uniforms.fd.value=-(f?V(f.x,f.y,f.z):V(X(me.x),1.6,Z(me.y))).applyMatrix4(cam.matrixWorldInverse).z;mF.uniforms.rg.value=q.rg;
  const tx=sun.shadow.mapSize.x/76,sx=Math.round(tgt.x*tx)/tx,sz=Math.round(tgt.z*tx)/tx;sun.target.position.set(sx,0,sz);sun.position.set(sx-15,17,sz+20);dust.position.set(tgt.x,0,tgt.z);cutaway(me,dt);return}
 const lvl=me&&me.sit&&!w.started?2:CAM.lvl,D=lvl===0?fit:lvl===1?Math.min(fit*.92,Math.max(36,30/Math.min(1.4,a)*1.2)):Math.max(25,24/Math.min(1,a)),wide=lvl===0;
 const k=snap?1:1-Math.exp(-dt*5);cs.v+=(D*(wide?1+.62*Math.sin(api.yaw)**2+.1*Math.max(0,-Math.cos(api.yaw)):1)-cs.v)*k;cs.p+=((wide?.76:lvl===1?.68:.56)-cs.p)*k;
 const hw=t14*cs.v*a,mx=Math.max(0,21.5-hw*.86);
 const ff=Math.min(1,Math.max(0,(Math.abs(api.yaw)-.5)/.7)),mix=(a,b)=>a+(b-a)*ff;   // turned round, it follows him closer to the walls
 const gx=wide||!me?0:mix(Math.max(-mx,Math.min(mx,X(me.x))),Math.max(-17,Math.min(17,X(me.x)))),gz=wide||!me?-1.1:Math.max(z0+6,Math.min(z1-5.5,Z(me.y)));
 tgt.x+=(gx-tgt.x)*k;tgt.y+=((wide?1.2:1.8)+(me&&!wide?(me.dz||0)*S*.7:0)-tgt.y)*k;tgt.z+=(gz-tgt.z)*k;snap=false;
 shake=Math.min(1.2,(w.shake||0)*.035);const jx=(Math.random()-.5)*shake,jy=(Math.random()-.5)*shake;
 const cp=cs.p;
 cam.position.set(tgt.x+Math.sin(api.yaw)*Math.cos(cp)*cs.v+jx,tgt.y+Math.sin(cp)*cs.v+jy,tgt.z+Math.cos(api.yaw)*Math.cos(cp)*cs.v);cam.lookAt(tgt.x+jx,tgt.y+jy,tgt.z);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
 CUT.p.value.w=0;cutA=0;room(place==='arena'?ARN:LOB,place==='arena'?P.southA:P.southL);
 root.fog.near=cs.v+8;root.fog.far=cs.v+75;mF.uniforms.fd.value=wide||!me?cs.v:-V(X(me.x),1.6,Z(me.y)).applyMatrix4(cam.matrixWorldInverse).z;mF.uniforms.rg.value=wide?9:lvl===1?7:4}
