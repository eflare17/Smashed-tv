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

