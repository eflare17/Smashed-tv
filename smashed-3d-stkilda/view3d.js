// SMASHED 3D: draws the game in a lit 3D room, HD-2D style (flat sprites, 3D world).
// The game itself (index.html) is the 2D one, unchanged: rules, guns, enemies and co-op.
// Its renderBase() has been split into renderBase3D(), which calls V3 to say where each
// thing it draws belongs:
//   V3.ground()            flat on the floor (blood, cash, rings, bodies)
//   V3.ent(x, y, w, h, dz) an upright, lit cut-out standing at x,y that throws a shadow
//   V3.fx(...)             the same but unlit and see-through (flashes, blood spray, fire)
//   V3.over(x, y, dz)      crisp text and bars, on the HUD, pinned to a spot in the world
//   V3.dot / V3.bolt       sparks and bullets in the air
//   V3.nul()               not drawn (there's a real 3D model of it)
//   V3.hud()               the ordinary HUD
// Positions are the game's own pixels; 1 pixel = S units, and y runs down the floor (z).
const V3 = (() => {
const S = .05, X = x => (x - 430) * S, Z = y => (y - 260) * S;
const touch = matchMedia('(pointer:coarse)').matches;
let full = !touch; try { const s = localStorage.getItem('gfx'); if (s) full = s === 'full'; } catch (_) {}
const time = { value: 0 }, P = {}, api = { live: false, yaw: 0, yawT: 0, P };
let V, R, sceneRoot, LOB, ARN, DYN, cam, HUD, NUL, failed = false;
let K = 1, OX = 0, OY = 0, DPR = 1, W, H;                      // the HUD's 860x520 box on the screen
// p: where you stand (x, z), the height things are cut at, how much; d: the way to the camera (x, z), how far in front of you it starts
const CUT = { p: { value: null }, d: { value: null } };
// St Kilda: whatever's between the camera and you goes see-through, just around you, and so does anything looming right in front of the camera. xyz: the middle of you, w: how much
const PEEK = api.peek = { value: null, cam: { value: null } };          // cam: three.js only tells some materials where the camera is
const addPeek = s => { if (!s.fragmentShader.includes('#include <clipping_planes_fragment>')) return; s.uniforms.peekP = PEEK; s.uniforms.peekC = PEEK.cam;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPK;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvPK=(modelMatrix*q).xyz;}');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPK;uniform vec4 peekP;uniform vec3 peekC;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(peekP.w>0.){vec3 a=peekP.xyz-peekC,b=vPK-peekC;float L=length(a),t=dot(b,a)/L,k=0.;if(t>.1&&t<L-1.7){vec3 o=b*(L/t)-a;k=peekP.w*smoothstep(1.,.72,length(vec2(length(o.xz)/1.9,o.y/2.5)));}if(vPK.y>peekP.y-1.5)k=max(k,smoothstep(.42*L,.28*L,length(b)));if(k>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<k)discard;}'); };
api.addCut = (s, m) => { if (m.userData.peek && !m.isShaderMaterial) addPeek(s); if (m.userData.lob && api.tripHook) api.tripHook(s, m); if (m.userData.noCut || m.isShaderMaterial || m.isMeshDepthMaterial || !s.fragmentShader.includes('#include <clipping_planes_fragment>')) return; s.uniforms.cutP = CUT.p; s.uniforms.cutD = CUT.d;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCW;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvCW=(modelMatrix*q).xyz;}');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCW;uniform vec4 cutP;uniform vec3 cutD;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(cutP.w>0.&&vCW.y>cutP.z&&dot(vCW.xz-cutP.xy,cutD.xy)>cutD.z&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<cutP.w)discard;'); };
const FOOT = 12.6;                                              // a character's feet below its x,y

function setup(lounge){
const sH=THREE.Color.prototype.setHex;THREE.Color.prototype.setHex=function(h){sH.call(this,h);return this.convertSRGBToLinear()};
V=(x,y,z)=>new THREE.Vector3(x,y,z);
CUT.p.value=new THREE.Vector4(0,0,1,0);CUT.d.value=new THREE.Vector3(0,1,1.4);PEEK.value=new THREE.Vector4();PEEK.cam.value=new THREE.Vector3();THREE.Material.prototype.onBeforeCompile=function(s){api.addCut(s,this)};THREE.Material.prototype.customProgramCacheKey=function(){return(this.userData.noCut?'n':'c')+(this.userData.peek?'p':'')+(this.userData.lob?'t':'')+this.onBeforeCompile.toString()};
R=new THREE.WebGLRenderer({canvas:document.getElementById('v3'),powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
LOB=new THREE.Group();ARN=new THREE.Group();DYN=new THREE.Group();cam=new THREE.PerspectiveCamera(28,1,4,260);
const root=new THREE.Scene();sceneRoot=root;const sc=LOB;root.add(LOB,ARN,DYN);root.background=new THREE.Color(0x07060b);root.fog=new THREE.Fog(0x0d0a14,48,110);


// ---------- pixel textures, drawn at the same 1px = 1 game pixel as the 2D floor
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const tex=(c,rx=1,ry=1)=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t};
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const speck=(g,w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=rnd()<.5?`rgba(0,0,0,${a*rnd()})`:`rgba(255,240,220,${a*rnd()*.7})`;g.fillRect(rnd()*w|0,rnd()*h|0,1+rnd()*3|0,1)}};
const brick=cv(128,128,(g,w,h)=>{g.fillStyle='#2b2023';g.fillRect(0,0,w,h);for(let r=0;r<16;r++)for(let c=-1;c<9;c++){const x=c*16+(r%2)*8,l=rnd();g.fillStyle=`hsl(${8+l*10},${26+l*16}%,${25+l*9}%)`;g.fillRect(x,r*8,15,7);g.fillStyle='rgba(255,220,190,.10)';g.fillRect(x,r*8,15,1);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x,r*8+6,15,1)}speck(g,w,h,900,.22)});
const conc=cv(128,128,(g,w,h)=>{g.fillStyle='#74777c';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){g.fillStyle=`rgba(${rnd()<.5?'40,44,52':'170,172,176'},.10)`;g.fillRect(rnd()*w|0,rnd()*h|0,8+rnd()*26|0,4+rnd()*14|0)}speck(g,w,h,1500,.18);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,0,w,1);g.fillRect(0,0,1,h);g.fillStyle='rgba(255,255,255,.13)';g.fillRect(1,1,w,1)});
const panel=cv(64,96,(g,w,h)=>{g.fillStyle='#5b3219';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){g.fillStyle=['#643819','#54300f','#6b3d1f','#5a3115'][x/16];g.fillRect(x,0,15,h);g.fillStyle='rgba(255,200,140,.16)';g.fillRect(x,0,1,h);for(let i=0;i<22;i++){g.fillStyle='rgba(30,12,4,.28)';g.fillRect(x+2+rnd()*12|0,rnd()*h|0,1,4+rnd()*16|0)}g.fillStyle='#24120a';g.fillRect(x+15,0,1,h)}});
const woodC=cv(48,48,(g,w,h)=>{g.fillStyle='#8a5a2b';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=2){g.fillStyle=`rgba(${rnd()<.5?'60,30,10':'190,130,70'},${.12+rnd()*.2})`;g.fillRect(rnd()*30|0,y,14+rnd()*30|0,1)}});
const steel=cv(32,32,(g,w,h)=>{g.fillStyle='#8f959c';g.fillRect(0,0,w,h);speck(g,w,h,420,.28)});
const leather=cv(32,32,(g,w,h)=>{g.fillStyle='#a8202c';g.fillRect(0,0,w,h);speck(g,w,h,240,.3);g.fillStyle='rgba(255,170,160,.25)';g.fillRect(1,1,30,1);g.fillStyle='rgba(50,0,8,.5)';g.strokeStyle='rgba(60,0,8,.6)';g.strokeRect(2.5,2.5,27,27)});
const tileC=cv(64,32,(g,w,h)=>{for(let y=0;y<2;y++)for(let x=0;x<4;x++){const l=rnd()*8;g.fillStyle=`hsl(203,78%,${30+l}%)`;g.fillRect(x*16,y*16,15,15);g.fillStyle='rgba(180,235,255,.25)';g.fillRect(x*16,y*16,15,1)}});
const M=(o)=>new THREE.MeshStandardMaterial(Object.assign({roughness:.75,metalness:0},o));
const m={steel:M({map:tex(steel),roughness:.42,metalness:.45}),dark:M({color:0x202228,roughness:.5,metalness:.3}),rub:M({color:0x15161a,roughness:.85}),red:M({map:tex(leather),roughness:.45}),wood:M({map:tex(woodC),roughness:.55}),woodD:M({map:tex(woodC),color:0x8a6a55,roughness:.6}),white:M({color:0xdfe5ea,roughness:.4,metalness:.1}),stone:M({color:0xc9c0ac,roughness:.8})};
const add=(g,mat,x=0,y=0,z=0,p=sc)=>{const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d,mat,x,y,z,p)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,p);
const cyl=(r,h,mat,x,y,z,p,r2=r,n=20)=>add(new THREE.CylinderGeometry(r2,r,h,n),mat,x,y,z,p);
const up=V(0,1,0);
const beam=(a,b,t,mat,p,round)=>{const d=b.clone().sub(a),L=d.length(),o=round?cyl(t/2,L,mat,0,0,0,p,t/2,12):box(t,L,t,mat,0,0,0,p);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,d.normalize());return o};
const group=(x,y,z,ry=0)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;sc.add(g);return g};

// ---------- floor: his own floor art, with a real hole cut for the pool
const LW=824,LH=484,fl=tex(lounge);fl.wrapS=fl.wrapT=THREE.ClampToEdgeWrapping;
const bump=tex(lounge);bump.encoding=THREE.LinearEncoding;bump.wrapS=bump.wrapT=THREE.ClampToEdgeWrapping;bump.magFilter=THREE.LinearFilter;
const fx=x=>(x+18-430)*S,fz=y=>(y+18-260)*S;
const floorPart=(pts,hole,mat)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1])));if(hole)s.holes.push(new THREE.Path(hole.map(p=>new THREE.Vector2(p[0],-p[1]))));
 const g=new THREE.ShapeGeometry(s),a=g.attributes;for(let i=0;i<a.position.count;i++){const x=a.position.getX(i),y=-a.position.getY(i);a.uv.setXY(i,x/LW,1-y/LH);a.position.setXYZ(i,fx(x),0,fz(y));a.normal.setXYZ(i,0,1,0)}
 const o=new THREE.Mesh(g,mat);o.receiveShadow=true;sc.add(o)};
const pool=[[622,73],[799,73],[799,216],[607,216],[607,105],[622,105]];
floorPart([[0,0],[290,0],[290,484],[0,484]],null,M({map:fl,bumpMap:bump,bumpScale:.05,roughness:.5}));
floorPart([[290,0],[824,0],[824,484],[290,484]],pool,M({map:fl,bumpMap:bump,bumpScale:.04,roughness:.62}));
const tl=M({map:tex(tileC,.32,.32),roughness:.3,emissive:0x0a4a78,emissiveIntensity:.5,side:THREE.DoubleSide});
for(let i=0;i<pool.length;i++){const a=pool[i],b=pool[(i+1)%pool.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])*S,g=new THREE.PlaneGeometry(L,2.4);const u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,u.getX(k)*L,u.getY(k)*2.4);const o=new THREE.Mesh(g,tl);o.position.set((fx(a[0])+fx(b[0]))/2,-1.2,(fz(a[1])+fz(b[1]))/2);o.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);sc.add(o)}
// raised coping round the edge
for(const [x0,y0,x1,y1] of [[622,62,810,72],[800,72,810,228],[596,217,800,228],[596,106,606,217]]){const w=(x1-x0)*S,d=(y1-y0)*S,n=Math.max(1,Math.round(Math.max(w,d)/.95));for(let i=0;i<n;i++){const c=M({color:new THREE.Color().setHSL(.11,.2,.36+rnd()*.1),roughness:.8});w>d?box(w/n-.05,.2,d,c,fx(x0)+w*(i+.5)/n,.1,fz((y0+y1)/2)):box(w,.2,d/n-.05,c,fx((x0+x1)/2),.1,fz(y0)+d*(i+.5)/n)}}

const water=new THREE.Mesh(new THREE.PlaneGeometry(193*S,144*S),new THREE.ShaderMaterial({transparent:true,uniforms:{t:time,map:{value:fl}},vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
fragmentShader:`uniform float t;uniform sampler2D map;varying vec2 u;varying vec3 w;
vec2 h(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
float vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=.5+.5*sin(t*.9+6.28*h(i+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
void main(){vec2 q=floor(w.xz*20.)/20.;vec2 d=vec2(sin(q.y*2.+t*1.3),cos(q.x*1.7+t))*.006;
vec2 a=vec2(612.+u.x*180.,80.+(1.-u.y)*130.);if(a.x<628.&&a.y<112.)a.x=628.;vec3 c=texture2D(map,vec2(a.x/824.,1.-a.y/484.)+d).rgb;c=pow(c,vec3(2.2));
float v=vor(q*.95+d*30.);float l=smoothstep(.09,.0,v);float l2=smoothstep(.05,.0,vor(q*1.9+7.));
c=c*1.35+vec3(.25,.75,1.)*l*.55+vec3(.7,.95,1.)*l2*.18;
float e=min(min(u.x,1.-u.x)*9.6,min(u.y,1.-u.y)*7.2);c+=vec3(.05,.22,.3)*smoothstep(.5,0.,e);
gl_FragColor=vec4(c,.9);}`}));
water.rotation.x=-Math.PI/2;water.position.set(fx(703),-.22,fz(144.5));sc.add(water);
// the slab corner sits over the water, as in the art
box(15*S,2.4,33*S,M({map:tex(tileC),emissive:0x0a4a78,emissiveIntensity:.3}),fx(614.4),-1.23,fz(88.7));

// ---------- walls
const WH=8.4,wall=(w,mat,x,z,ry,h=WH)=>{const g=new THREE.PlaneGeometry(w,h),o=new THREE.Mesh(g,mat);o.position.set(x,h/2,z);o.rotation.y=ry;o.receiveShadow=true;sc.add(o);return o};
const rep=(c,w,h,pw,ph)=>tex(c,w/(pw*S),h/(ph*S));
const x0=fx(0),x1=fx(824),xm=fx(290),z0=fz(0),z1=fz(484);
wall(xm-x0,M({map:rep(brick,xm-x0,WH,128,128),bumpMap:rep(brick,xm-x0,WH,128,128),bumpScale:.06}),(x0+xm)/2,z0,0);
wall(x1-xm,M({map:rep(conc,x1-xm,WH,128,128),roughness:.85}),(x1+xm)/2,z0,0);
wall(z1-z0,M({map:rep(brick,z1-z0,WH,128,128),bumpMap:rep(brick,z1-z0,WH,128,128),bumpScale:.06}),x0,(z0+z1)/2,Math.PI/2);
wall(z1-z0,M({map:rep(conc,z1-z0,WH,128,128),roughness:.85}),x1,(z0+z1)/2,-Math.PI/2);
wall(xm-x0,M({map:rep(panel,xm-x0,2.6,64,52)}),(x0+xm)/2,z0+.06,0,2.6);wall(z1-z0,M({map:rep(panel,z1-z0,2.6,64,52)}),x0+.06,(z0+z1)/2,Math.PI/2,2.6);
box(xm-x0,.16,.24,m.woodD,(x0+xm)/2,2.66,z0+.1);box(.24,.16,z1-z0,m.woodD,x0+.1,2.66,(z0+z1)/2);
P.side=[];const top=M({color:0x17131b});for(const [w,d,x,z] of [[x1-x0+1.2,.6,0,z0-.34],[.6,z1-z0,x0-.34,(z0+z1)/2],[.6,z1-z0,x1+.34,(z0+z1)/2]]){const b=box(w,WH+.3,d,top,x,(WH+.3)/2-.01,z);b.castShadow=false;P.side.push(b)}
box(x1-x0+1.2,.5,.6,top,0,.0,z1+.3).castShadow=false;
// the wall behind the camera: you only see it from inside the room
const SW=P.southL=new THREE.Group();sc.add(SW);
{const w=(...a)=>SW.add(wall(...a));w(xm-x0,M({map:rep(brick,xm-x0,WH,128,128),bumpMap:rep(brick,xm-x0,WH,128,128),bumpScale:.06}),(x0+xm)/2,z1,Math.PI);w(x1-xm,M({map:rep(conc,x1-xm,WH,128,128),roughness:.85}),(x1+xm)/2,z1,Math.PI);w(xm-x0,M({map:rep(panel,xm-x0,2.6,64,52)}),(x0+xm)/2,z1-.06,Math.PI,2.6);box(xm-x0,.16,.24,m.woodD,(x0+xm)/2,2.66,z1-.1,SW);box(x1-x0+1.2,WH+.3,.6,top,0,(WH+.3)/2-.01,z1+.34,SW).castShadow=false;
 const post=(t,s,bg,a,b)=>cv(64,88,(g,W,H)=>{const k=g.createLinearGradient(0,0,0,H);k.addColorStop(0,bg);k.addColorStop(1,'#120a16');g.fillStyle=k;g.fillRect(0,0,W,H);g.fillStyle=a;g.beginPath();g.arc(32,40,17,0,7);g.fill();g.fillStyle='#140c18';for(let x=6;x<60;x+=6){const h=8+(x*7%17);g.fillRect(x,62-h,6,h)}g.fillStyle=b;g.textAlign='center';g.font='900 13px Impact,sans-serif';g.fillText(t,32,17,54);g.font='bold 7px sans-serif';g.fillText(s,32,76,54);g.strokeStyle='#e8d8b0';g.lineWidth=2;g.strokeRect(1,1,62,86)});
 [[60,'MOO-LAN','NOW SHOWING','#7a2a5a','#ffb04a','#ffe9b8'],[145,'TINTIANS','THEY LIKE IT DARK','#1f4f7a','#7af0d0','#ffffff'],[230,'SHEPP 3630','WISH YOU WERE HERE','#c8562a','#ffe07a','#ffffff']].forEach(([x,...a])=>{const o=add(new THREE.PlaneGeometry(2.7,3.7),M({map:tex(post(...a)),emissive:0xffffff,emissiveMap:tex(post(...a)),emissiveIntensity:.25}),X(x),5,z1-.05,SW);o.rotation.y=Math.PI;o.castShadow=false});}
box(.7,WH,.7,M({map:tex(conc,.3,2)}),xm,WH/2,z0+.35);
// windows over the gym and pool, with the evening coming through
const winC=cv(48,64,(g,w,h)=>{const k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,'#5f8fd8');k.addColorStop(.6,'#c9b7d8');k.addColorStop(1,'#ffcf96');g.fillStyle=k;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.35)';for(const y of [14,17,30])g.fillRect(4+y%7*3,y,22,2);g.fillStyle='#15161c';for(const x of [0,23,45])g.fillRect(x,0,3,h);for(const y of [0,20,41,61])g.fillRect(0,y,w,3)});
const wm=new THREE.MeshBasicMaterial({map:tex(winC)});wm.color.setScalar(1.7);
const shaftM=(c,a)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(c)},a:{value:a},t:time},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float a,t;varying vec2 u;void main(){float e=smoothstep(0.,.3,u.x)*smoothstep(1.,.7,u.x);float n=.8+.2*sin(u.x*23.+t*.3)*sin(u.x*9.-t*.2);gl_FragColor=vec4(c*a*e*n*pow(u.y,1.4),1.);}'});
const shafts=[];
for(const x of [390,520,650,760]){const p=add(new THREE.PlaneGeometry(2.9,3.7),wm,X(x),5.7,z1-.04,P.southL);p.rotation.y=Math.PI;p.castShadow=false;box(3.3,.2,.5,m.dark,X(x),3.75,z1-.2,P.southL);box(3.3,.18,.25,m.dark,X(x),7.62,z1-.1,P.southL)}
for(const x of [380,480,620,725]){const p=add(new THREE.PlaneGeometry(2.9,3.7),wm,X(x),5.7,z0+.04);p.castShadow=false;box(3.3,.2,.5,m.dark,X(x),3.75,z0+.2);box(3.3,.18,.25,m.dark,X(x),7.62,z0+.1);
 const g=new THREE.PlaneGeometry(2.9,11,1,1),q=g.attributes.position;q.setXYZ(0,-1.4,7.4,.1);q.setXYZ(1,1.4,7.4,.1);q.setXYZ(2,-3.4,.05,9);q.setXYZ(3,.4,.05,9);const s=new THREE.Mesh(g,shaftM(0xffc78f,.17));s.position.set(X(x),0,z0);sc.add(s);shafts.push(s)}

// neon sign with the game's own name
const signC=cv(200,44,(g,w,h)=>{g.font='bold 34px ui-monospace,monospace';g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.strokeStyle='#ff2f7d';g.strokeText('SMASHED',w/2,h/2);g.fillStyle='#ffb3d0';g.fillText('SMASHED',w/2,h/2)});
const signM=P.signM=new THREE.MeshBasicMaterial({map:tex(signC),transparent:true,alphaTest:.05});signM.color.setRGB(2.4,1.5,1.9);const sign=add(new THREE.PlaneGeometry(8.4,1.85),signM,X(160),6.7,z0+.25);sign.castShadow=false;

// ---------- arcade
const faceT=(w,h,f)=>{const t=tex(cv(w,h,f));t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t};
const glow=(t,k)=>{const b=new THREE.MeshBasicMaterial({map:t});b.color.setScalar(k);return b};
function cabinet(x,z,W,H,body,trim,label,draw,ry=0){const g=group(X(x),0,z,ry),D=2.2,b=M({color:body,roughness:.5}),t=new THREE.MeshBasicMaterial({color:trim});t.color.multiplyScalar(1.5);
 const s=new THREE.Shape([[0,0],[D,0],[D,H*.36],[D+.3,H*.43],[D-.35,H*.5],[D-.75,H*.86],[D-.1,H*.88],[D-.1,H],[0,H]].map(p=>new THREE.Vector2(...p)));
 for(const sx of [-W/2,W/2-.12]){const o=add(new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false}),b,0,0,0,g);o.rotation.y=-Math.PI/2;o.position.set(sx+.12,0,-D/2)}
 const pts=[[D,0],[D,H*.36],[D+.3,H*.43],[D-.35,H*.5],[D-.75,H*.86],[D-.1,H*.88],[D-.1,H]];
 for(let i=1;i<pts.length;i++)for(const sx of [-W/2-.01,W/2+.01]){const a=pts[i-1],c=pts[i];beam(V(sx,a[1],a[0]-D/2),V(sx,c[1],c[0]-D/2),.07,t,g)}
 const w=W-.24;box(w,H*.36,D-.1,b,0,H*.18,-.08,g);box(w,H*.4,D-1,M({color:0x0c0c12}),0,H*.6,-.5,g);box(w,.1,D-.2,b,0,H-.05,-.1,g);
 const cp=box(w,.1,.78,M({color:0x26262e,roughness:.4}),0,H*.465,D/2-.04,g);cp.rotation.x=.52;
 cyl(.04,.34,m.steel,-W*.25,H*.53,D/2-.02,g);const j=add(new THREE.SphereGeometry(.12,12,10),M({color:0xe0473f,roughness:.25}),-W*.25,H*.565,D/2-.02,g);
 [[.05,0xf6d17a],[.32,0x8fd3ff],[.6,0xff5c8a]].forEach(([px,c])=>{const q=cyl(.09,.08,M({color:c,emissive:c,emissiveIntensity:.5}),px,H*.485,D/2+.04,g);q.rotation.x=.52});
 const sm=new THREE.PlaneGeometry(w-.16,H*.31),so=new THREE.Mesh(sm,glow(faceT(88,68,draw),1.6));so.position.set(0,H*.68,D/2-.52);so.rotation.x=-.215;g.add(so);
 const mt=new THREE.Mesh(new THREE.PlaneGeometry(w,H*.12),glow(faceT(110,26,(c,cw,ch)=>{c.fillStyle='#0c0c12';c.fillRect(0,0,cw,ch);c.fillStyle=trim;c.globalAlpha=.35;c.fillRect(2,2,cw-4,ch-4);c.globalAlpha=1;c.font='bold 16px ui-monospace,monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(label,cw/2,ch/2+1)}),1.7));mt.position.set(0,H*.94,D/2-.08);g.add(mt);
 const cd=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshStandardMaterial({map:faceT(18,18,c=>{c.fillStyle='#16161c';c.fillRect(0,0,18,18);c.fillStyle='#3a3a44';c.strokeStyle='#3a3a44';c.strokeRect(.5,.5,17,17);c.fillStyle=trim;c.fillRect(4,4,2,6);c.fillRect(12,4,2,6)}),emissive:0x332211}));cd.position.set(0,H*.18,D/2-.02);g.add(cd);return g}
const zc=Z(cabY())-1.12;
cabinet(172,zc,2.5,5.2,0x4a2f1a,'#f6c945','SAND MINER',(g,w,h)=>{g.fillStyle='#7fc4ff';g.fillRect(0,0,w,h*.4);g.fillStyle='#5aa648';g.fillRect(0,h*.4,w,h*.1);g.fillStyle='#8a5a34';g.fillRect(0,h*.5,w,h*.5);for(let i=0;i<60;i++){g.fillStyle=['#6b4226','#a06a3c','#5a5a60'][i%3];g.fillRect(rnd()*w|0,h*.52+rnd()*h*.45|0,3,2)}for(const [x,y,c] of [[20,50,'#ff5c8a'],[60,44,'#ffd24a'],[72,58,'#8fe3ff'],[38,60,'#ffd24a']]){g.fillStyle=c;g.fillRect(x,y,4,4)}g.fillStyle='#2a1a10';g.fillRect(12,34,14,12);g.fillStyle='#ffd24a';g.fillRect(16,30,6,8)});
cabinet(242,zc,2.5,5.2,0x3b1846,'#ff8ad8','SNES',(g,w,h)=>{g.fillStyle='#120818';g.fillRect(0,0,w,h);['#ff5c8a','#c77bff','#8fd3ff'].forEach((c,r)=>{g.fillStyle=c;for(let i=0;i<8;i++)g.fillRect(4+i*10,8+r*7,9,5)});g.fillStyle='#fff';g.fillRect(50,44,3,3);g.fillStyle='#f6d17a';g.fillRect(36,58,20,3)});
// ---------- table, chairs, bong and mug
{const g=group(X(165),0,Z(300));P.table=g;cyl(1.5,.16,m.wood,0,1.55,0,g,1.5,28);cyl(1.42,.1,m.woodD,0,1.43,0,g,1.42,28);cyl(.2,1.4,m.woodD,0,.7,0,g,.16);cyl(.75,.14,m.woodD,0,.07,0,g,.55);
 for(const s of [-1,1]){const c=new THREE.Group();c.position.set(s*2.3,0,-.1);c.rotation.y=-s*Math.PI/2+s*.25;g.add(c);box(1.15,.14,1.1,m.wood,0,.95,0,c);for(const a of [-.48,.48])for(const b of [-.45,.45])box(.13,b<0?2.3:.95,.13,m.woodD,a,b<0?1.15:.47,b,c);for(const y of [1.45,1.8,2.15])box(1,.2,.08,m.wood,0,y,-.45,c)}
 const gl=M({color:0x7fe4ff,transparent:true,opacity:.55,roughness:.05,emissive:0x1b86a8,emissiveIntensity:.7});const lathe=add(new THREE.LatheGeometry([[0,0],[.3,0],[.34,.1],[.3,.32],[.12,.5],[.1,1.25],[.15,1.32]].map(p=>new THREE.Vector2(...p)),20),gl,-.45,1.64,.1,g);beam(V(-.25,1.85,.1),V(.05,2.25,.1),.07,gl,g,1);
 cyl(.15,.3,M({color:0xe8e2d2,roughness:.35}),.55,1.78,.35,g);cyl(.12,.02,M({color:0x2f1a0b,roughness:.1}),.55,1.935,.35,g);const h=add(new THREE.TorusGeometry(.09,.025,8,14),M({color:0xe8e2d2}),.72,1.78,.35,g)}
// pendant lamp
P.kLamp=sc.children.length;const L0=V(X(165),6.3,Z(300));beam(V(L0.x,12,L0.z),V(L0.x,6.8,L0.z),.05,m.dark,sc,1);
{const s=add(new THREE.CylinderGeometry(.28,1.15,.75,24,1,true),M({color:0x1f5a43,roughness:.35,side:THREE.DoubleSide,emissive:0x2a1c08}),L0.x,L0.y+.4,L0.z);s.castShadow=false;const b=new THREE.Mesh(new THREE.SphereGeometry(.3,14,12),new THREE.MeshBasicMaterial({color:0xffd9a0}));b.material.color.multiplyScalar(3.4);b.position.copy(L0).y+=.12;sc.add(b)}
const cone=new THREE.Mesh(new THREE.CylinderGeometry(1,5.2,6.2,40,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:'varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 u;varying float f;void main(){gl_FragColor=vec4(vec3(1.,.66,.32)*.085*pow(u.y,1.6)*pow(f,1.6),1.);}'}));cone.position.set(L0.x,3.2,L0.z);sc.add(cone);

// ---------- gym
{const g=group(X(420),0,Z(118));P.bench=g;for(const s of [-1,1]){box(.2,2.9,.2,m.steel,s*1.45,1.45,-.7,g);box(.32,.16,1.1,m.steel,s*1.45,.08,-.6,g);box(.36,.24,.2,m.rub,s*1.45,.12,0,g);box(.1,.3,.34,m.dark,s*1.45,2.65,-.5,g)}box(2.8,.18,.16,m.steel,0,1.1,-.8,g);
 box(.95,.24,3.1,m.red,0,1.15,.55,g);box(.6,.1,2.8,m.dark,0,1,.55,g);box(.2,1,.2,m.steel,0,.5,1.7,g);box(1.4,.18,.22,m.steel,0,.09,1.8,g);for(const s of [-1,1])box(.2,.24,.28,m.rub,s*.75,.12,1.8,g);
 beam(V(-2.75,2.72,-.45),V(2.75,2.72,-.45),.11,m.steel,g,1);for(const s of [-1,1]){beam(V(s*1.85,2.72,-.45),V(s*2.8,2.72,-.45),.17,m.steel,g,1);beam(V(s*1.8,2.72,-.45),V(s*1.9,2.72,-.45),.34,m.dark,g,1)}}
{const g=group(X(528),0,Z(100),.5);box(.36,3.7,.36,m.steel,0,1.85,0,g);box(2,.2,.3,m.steel,0,.1,0,g);box(.3,.2,2,m.steel,0,.1,0,g);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])box(.36,.28,.36,m.rub,a,.14,b,g);
 [[.9,.8],[2,.62],[3.05,.48]].forEach(([y,r])=>{for(const s of [-1,1]){beam(V(0,y,0),V(s*1.15,y,0),.12,m.steel,g,1);beam(V(s*.42,y,0),V(s*.64,y,0),r*2,m.rub,g,1);beam(V(s*.64,y,0),V(s*.66,y,0),r*1.1,m.dark,g,1);beam(V(s*.65,y,0),V(s*.7,y,0),.3,m.steel,g,1)}})}
{const g=group(X(470),0,Z(222),.32);P.leg=g;for(const s of [-1,1]){const z=s*.95;beam(V(-2.4,.14,z),V(2.4,.14,z),.24,m.steel,g);beam(V(-.9,.2,z),V(2,3.7,z),.22,m.steel,g);beam(V(2.1,.1,z),V(2.1,3.7,z),.22,m.steel,g);beam(V(.6,.2,z),V(2.05,2.1,z),.15,m.steel,g);for(const x of [-2.4,2.4])box(.34,.3,.34,m.rub,x,.15,z,g)}
 for(const [x,y] of [[-2.2,.14],[2.1,.14],[2.05,3.65]])beam(V(x,y,-1),V(x,y,1),.2,m.steel,g);
 const sl=new THREE.Group();sl.position.set(.95,2.55,0);sl.rotation.z=.88;g.add(sl);box(.16,1.7,1.7,m.rub,-.15,0,0,sl);box(.2,.2,2.2,m.steel,.1,0,0,sl);beam(V(1.05,2.55,-1.75),V(1.05,2.55,1.75),.14,m.steel,g,1);
 const st=box(1.25,.26,1.05,m.red,-1,.85,0,g);st.rotation.z=.14;const bk=box(.26,1.9,1.05,m.red,-1.95,1.6,0,g);bk.rotation.z=.5;beam(V(-1.2,.2,0),V(-1.2,.8,0),.25,m.steel,g);beam(V(-2.2,.2,0),V(-2,1.2,0),.18,m.steel,g)}
// climbing rope on a wall bracket
const rope=P.rope=new THREE.Group();rope.position.set(X(345),9.2,Z(140));sc.add(rope);
{const rm=M({map:tex(cv(8,16,(g)=>{g.fillStyle='#b08a52';g.fillRect(0,0,8,16);g.fillStyle='#7a5a30';for(let i=0;i<16;i+=4){g.fillRect(0,i,4,2);g.fillRect(4,i+1,4,2)}}),1,24)});cyl(.13,7.6,rm,0,-3.8,0,rope,.13,10);const k=add(new THREE.SphereGeometry(.32,14,12),rm,0,-7.7,0,rope);k.scale.y=1.4;beam(V(X(345),9.2,z0),V(X(345),9.2,Z(140)+.3),.22,m.dark)}

// ---------- dive tower
{const tg=towerGeo(),g=group(X(T.towerX),0,Z(186)),w=m.white,H=tg.deckH*S-.1;for(const a of [-.95,.95])for(const b of [-.95,.95]){cyl(.13,H+(b<0||a<0?1.3:1.3),w,a,(H+1.3)/2,b,g);cyl(.24,.14,m.dark,a,.07,b,g)}
 for(const y of [1.4,2.9]){for(const b of [-.95,.95])beam(V(-.95,y,b),V(.95,y,b),.1,w,g,1);for(const a of [-.95,.95])beam(V(a,y,-.95),V(a,y,.95),.1,w,g,1)}
 box(2.3,.2,2.3,m.stone,0,H,0,g);for(const y of [H+.65,H+1.25]){beam(V(-.95,y,-.95),V(.95,y,-.95),.1,w,g,1);beam(V(-.95,y,-.95),V(-.95,y,.95),.1,w,g,1)}
 for(const a of [-.42,.42])beam(V(a,.05,1.75),V(a,H+1.2,1.05),.12,w,g,1);for(let i=1;i<10;i++){const f=i/10.5,z=1.75-.7*f*H/(H+1.2)*1.1;beam(V(-.42,H*f+.1,z),V(.42,H*f+.1,z),.1,w,g,1)}
 const bd=M({color:0x2a8fe6,roughness:.35,emissive:0x0a3560});box(4.2,.14,.9,bd,2.05,H+.3,.72,g);box(4.2,.18,.1,w,2.05,H+.32,1.2,g);box(4.2,.18,.1,w,2.05,H+.32,.24,g)}

// ---------- ducks, targets, mushroom, plants
P.ducks=[[690,150,0xffc81e],[770,190,0xffc81e],[700,212,0x2a2432]].map(([x,y,c],i)=>{const g=group(X(x),-.2,Z(y),i*2),b=M({color:c,roughness:.3,emissive:c,emissiveIntensity:.12});const a=add(new THREE.SphereGeometry(.5,20,14),b,0,.2,0,g);a.scale.set(1.15,.72,.85);const t=add(new THREE.ConeGeometry(.22,.5,10),b,-.55,.42,0,g);t.rotation.z=.9;add(new THREE.SphereGeometry(.31,18,14),b,.32,.72,0,g);const k=add(new THREE.SphereGeometry(.14,10,8),M({color:c===0x2a2432?0x8a2ad0:0xff7a1a,roughness:.3}),.66,.68,0,g);k.scale.set(1.1,.4,.9);for(const s of [-1,1])add(new THREE.SphereGeometry(.05,8,8),M({color:0x0a0a0a,roughness:.1}),.53,.82,s*.18,g);
 const r=new THREE.Mesh(new THREE.RingGeometry(.72,.8,28),new THREE.MeshBasicMaterial({color:0xd8f4ff,transparent:true,opacity:.6}));r.rotation.x=-Math.PI/2;r.position.y=.02;g.add(r);return{g,x:g.position.x,z:g.position.z,i}});
const sack=cv(32,32,(g)=>{g.fillStyle='#c4a066';g.fillRect(0,0,32,32);speck(g,32,32,320,.3)}),targ=faceT(64,64,(g)=>{g.clearRect(0,0,64,64);for(const [r,c] of [[29,'#5b4526'],[24,'#c4a066'],[17,'#5b4526'],[12,'#c4a066'],[6,'#a02a24']]){g.fillStyle=c;g.beginPath();g.arc(32,32,r,0,7);g.fill()}});
P.targets=[];for(const y of [334,406]){const g=group(X(730),0,Z(y),-.15);P.targets.push(g);cyl(.5,.16,m.woodD,0,.08,0,g);cyl(.12,1.2,m.wood,0,.7,0,g);const b=add(new THREE.SphereGeometry(.78,20,16),M({map:tex(sack,2,2),roughness:.95}),0,1.95,0,g);b.scale.set(1,1.15,.7);const f=add(new THREE.CircleGeometry(.55,24),M({map:targ,transparent:true,alphaTest:.4}),0,1.95,.57,g);f.castShadow=false;cyl(.62,.14,m.woodD,0,2.8,0,g)}
{const g=P.mush=group(X(48),0,Z(425));cyl(.17,.6,M({color:0xf0e2c4,emissive:0x40301a}),0,.3,0,g,.13);const c=add(new THREE.SphereGeometry(.52,22,12,0,7,0,1.6),M({color:0xe02034,roughness:.35,emissive:0xa00c20,emissiveIntensity:.9,side:THREE.DoubleSide}),0,.5,0,g);c.scale.y=.85;for(const [a,b] of [[0,.1],[1,.8],[2.3,.75],[3.6,.85],[5,.7]]){const s=add(new THREE.SphereGeometry(.09,8,8),M({color:0xffffff,emissive:0x887777}),Math.sin(b)*Math.cos(a)*.5,.5+Math.cos(b)*.43,Math.sin(b)*Math.sin(a)*.5,g);s.castShadow=false}}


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

// ---------- post: bloom, tilt-shift blur, grade
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
const pass=(fs,u)=>new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+fs});
const U=()=>({value:null});
const mB=pass('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(a,u+p*(vec2(mod(float(i),2.),floor(float(i)/2.))*2.-1.)).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.5,l),1.);}',{a:U(),p:{value:new THREE.Vector2()}});
const mG=pass('uniform sampler2D a;uniform vec2 d;void main(){vec4 c=texture2D(a,u)*.227;c+=(texture2D(a,u+d*1.385)+texture2D(a,u-d*1.385))*.316;c+=(texture2D(a,u+d*3.231)+texture2D(a,u-d*3.231))*.0703;gl_FragColor=c;}',{a:U(),d:{value:new THREE.Vector2()}});
const mF=pass(`uniform sampler2D a,z,b1,b2;uniform vec2 px;uniform float dof,fd,rg,asp,dk,fr,nr;
float D(vec2 p){float d=texture2D(z,p).x;return nr*fr/(fr-d*(fr-nr));}
float coc(vec2 p){float d=D(p)-fd;return clamp((abs(d)-rg)/(d>0.?15.:10.),0.,1.)*dof;}
void main(){float k=coc(u);vec3 c=texture2D(a,u).rgb;if(k>.03){float w=1.;for(int i=1;i<28;i++){float r=sqrt(float(i)/28.),an=float(i)*2.39996;vec2 q=u+vec2(cos(an),sin(an))*r*k*px*7.5;float s=coc(q);s=max(s,.02);vec3 t=min(texture2D(a,q).rgb,vec3(5.));c+=t*s;w+=s;}c/=w;}
c+=texture2D(b1,u).rgb*.42+texture2D(b2,u).rgb*.55;c*=.92;
c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c=mix(c*vec3(.93,.96,1.10),c*vec3(1.05,1.,.93),smoothstep(.05,.6,l));
c=pow(clamp(c,0.,1.),vec3(1./2.2));vec2 v=(u-.5)*vec2(min(asp,1.4),1.);c*=1.-.62*smoothstep(.35,.95,length(v));gl_FragColor=vec4(c*(1.-dk),1.);}`,{a:U(),z:U(),b1:U(),b2:U(),px:{value:new THREE.Vector2()},dof:{value:1},fd:{value:30},rg:{value:5},asp:{value:1},dk:{value:0},fr:{value:260},nr:{value:4}});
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
