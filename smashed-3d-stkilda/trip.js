// SMASHED 3D: three mushrooms in the lobby. Eat one and it's first person for about a minute, on your own screen only.
//   red   the room breathes, melts, the floor turns to glass, the endless hallway, the shadow, and the room flips over
//   blue  the room comes apart in slabs, the tunnel, the city round the giant mushroom
//   gold  the walls crumble and you ride the rug to the palace
// Built from what real people said they saw (the notes and Gemini's pictures are in trip/). Nothing flashes more than 3 times a second.
// The room really bends: every bit of the lobby's put through trD() below, so walls bulge, the floor rolls and what stands on it rides along.
{
const PI = Math.PI, cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mixN = (a, b, k) => a + (b - a) * k;
// the parts: 0 it comes on, 1 melting, 2 glass floor, 3 hallway, 4 shadow and flip, 5 slabs, 6 tunnel, 7 mushroom city, 8 palace, 9 back again. Which ones each mushroom has, and for how many seconds
const TRIPS = { red: { n: 'RED', c: 0xe02034, e: 0xa00c20, at: { x: 52, y: 424 }, run: [[0, 9], [1, 9], [2, 16], [3, 15], [4, 17], [9, 1.4]] }, blue: { n: 'BLUE', c: 0x2f7ae0, e: 0x0c3aa0, at: { x: 52, y: 380 }, run: [[0, 7], [5, 9], [6, 14], [7, 22], [9, 1.4]] }, gold: { n: 'GOLD', c: 0xe8a820, e: 0x8a5400, at: { x: 52, y: 336 }, run: [[0, 7], [8, 38], [9, 1.4]] } };
const LEN = Array(10).fill(9), TX = { t: 0, st: -1, s: 0, roll: 0, eye: 3.7, yaw: 0, pit: 0, run: 0, heart: 0 };
V3.trip = TX; V3.tripLEN = LEN;
const U = V3.TU = { trG: { value: 0 }, trT: { value: 0 }, trA: { value: null }, trB: { value: null }, trC: { value: null }, trP: { value: null }, trH: { value: null }, trF: { value: null }, trK: { value: null } };
// trA: breathing, melting, waves, colour.  trB: the room.  trC: this breath (0-1), leaning x, z, the arcade machines' stare.
// trP: you (x, z), your height, how far the slabs have come apart.  trH: the hole in the wall (which wall, where along it, how big).  trF: the floor going (from x, z, how far), wet.
V3.tripGLSL = `uniform float trG,trT;uniform vec4 trA,trB,trC,trP,trH,trF,trK;
float trh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec3 trh3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float trn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(trh(i),trh(i+vec2(1,0)),f.x),mix(trh(i+vec2(0,1)),trh(i+vec2(1,1)),f.x),f.y);}
float trWave(vec2 p){float r=length(p-trP.xy);return trA.z*(sin(p.x*.5+trT*1.35)*.42+sin(p.y*.66-trT*1.05)*.36+sin(r*1.05-trT*2.7)*.5*exp(-r*.09));}
vec3 trD(vec3 w){vec3 d=vec3(0.);
 float wl=1.-smoothstep(.2,4.2,w.x-trB.x),wr=1.-smoothstep(.2,4.2,trB.y-w.x),wn=1.-smoothstep(.2,4.2,w.z-trB.z),ws=1.-smoothstep(.2,4.2,trB.w-w.z),wa=max(max(wl,wr),max(wn,ws));
 float hy=sin(clamp(w.y/8.4,0.,1.)*3.1416),nr=distance(w.xz,trP.xy),k=trA.x*hy*(.3+.95*trC.x)*smoothstep(1.4,7.,nr),Lz=pow(abs(sin(w.z*.36+.75)),1.4)*(.75+.25*sin(w.y*1.1+w.z*.9))-.12,Lx=pow(abs(sin(w.x*.31+.5)),1.4)*(.75+.25*sin(w.y*1.1+w.x*.9))-.12;
 d.x+=(wl-wr)*k*Lz;d.z+=(wn-ws)*k*Lx;
 float c=trn(vec2((w.x+w.z*1.37)*1.15,3.)),top=smoothstep(1.2,8.4,w.y);
 d.y-=trA.y*wa*top*(pow(c,2.4)*3.+.2);
 d.y-=trA.y*pow(trn(w.xz*.62+4.),4.)*smoothstep(7.6,8.4,w.y)*2.6;
 d.y-=trA.x*.45*trC.x*smoothstep(6.,8.4,w.y)*pow(abs(sin(w.x*.18)*sin(w.z*.24+1.)),1.3);
 d.y+=trWave(w.xz)*(1.-.75*smoothstep(0.,8.4,w.y));
 d.xz+=trC.yz*w.y*.12;
 float cb=smoothstep(.15,1.,w.z-trB.z)*(1.-smoothstep(3.9,4.4,w.z-trB.z))*smoothstep(trK.x-.3,trK.x,w.x)*(1.-smoothstep(trK.y,trK.y+.3,w.x));
 cb*=smoothstep(2.2,6.,nr);if(cb>0.&&trC.w>0.){float y2=pow(clamp(w.y/5.4,0.,1.3),2.);vec2 to=trP.xy-w.xz;d.xz+=normalize(to+vec2(.001))*y2*cb*trC.w*2.5;d.y-=y2*cb*trC.w*.7;}
 if(trP.w>0.){vec3 sz=vec3(8.6,4.7,7.4),q=w/sz+vec3(.31,.5,.17),id=floor(q),h=trh3(id+7.),ce=(id+.5-vec3(.31,.5,.17))*sz,o=ce-vec3(trP.x,4.2,trP.y);float a=trP.w;
  vec3 v=w-ce;float an=a*(h.z-.5)*2.6,cs=cos(an),sn=sin(an);v.xy=mat2(cs,-sn,sn,cs)*v.xy;an=a*(h.x-.5)*2.2;cs=cos(an);sn=sin(an);v.xz=mat2(cs,-sn,sn,cs)*v.xz;
  d+=v+ce-w+normalize(o+(h-.5)*4.)*a*a*(9.+26.*h.x)+vec3(0.,(h.y-.45)*a*9.,0.);}
 return d*trG;}
vec3 trHue(vec3 c,float a){const vec3 k=vec3(.57735);float cs=cos(a);return max(vec3(0.),c*cs+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cs));}`;
const FRAG = `varying vec3 vTW;
bool trCut(){if(trG<=0.)return false;
 if(trF.z>0.&&vTW.y<.07&&vTW.y>-.015){float e=distance(vTW.xz,trF.xy)+trn(vTW.xz*1.4)*2.2+trn(vTW.xz*5.)*.5;if(e<trF.z)return true;}
 if(trH.z>0.){float dw=trH.x<.5?vTW.x-trB.x:trH.x<1.5?trB.y-vTW.x:trH.x<2.5?vTW.z-trB.z:trB.w-vTW.z,al=trH.x<1.5?vTW.z:vTW.x;if(dw<4.4&&vTW.y>.07){float e=length(vec2(al-trH.y,(vTW.y-3.5)*1.12))+trn(vec2(al,vTW.y)*1.6+trT*.4)*.7;if(e<trH.z)return true;}}
 if(trK.z>0.){vec3 c=floor(vTW*1.55);float a=trh3(c+3.).x*.42+clamp((vTW.z-trB.z)/(trB.w-trB.z),0.,1.)*.55+(vTW.y<.2?.32:0.)-smoothstep(3.,8.4,vTW.y)*.22+.2;if(a<trK.z*1.5)return true;}
 if(trP.w>0.){vec3 q=vTW/vec3(8.6,4.7,7.4)+vec3(.31,.5,.17),f=fract(q);float g=min(.085,trP.w*.5)*(.75+.5*trn(vTW.xz*2.+vTW.y*2.3));vec3 e=min(f,1.-f)*vec3(1.,.62,1.);if(min(e.x,min(e.y,e.z))<g)return true;}
 return false;}
vec2 trU(){return trG*vec2(sin(vTW.y*1.7+trT*.9)*.012*trA.z,trA.y*(pow(trn(vec2((vTW.x+vTW.z*1.37)*2.3,1.)),2.)*.55+sin(vTW.x*3.+vTW.z*2.+trT)*.02)*smoothstep(0.,4.,vTW.y));}
vec3 trCol(vec3 c){if(trG<=0.)return c;float n=trn(vTW.xz*.35+vec2(vTW.y*.3,trT*.12))+.5*trn(vec2(vTW.x+vTW.y,vTW.z-vTW.y)*.9-trT*.1);c=trHue(c,(n-.75)*3.4*trA.w);
 float v=abs(fract(n*3.-trT*.16)-.5);c+=c*trHue(vec3(1.4,.25,.9),n*6.+trT*.5)*smoothstep(.07,0.,v)*trA.w*1.1;
 if(trK.z>0.){vec3 q=floor(vTW*1.55);float a=trh3(q+3.).x*.42+clamp((vTW.z-trB.z)/(trB.w-trB.z),0.,1.)*.55+(vTW.y<.2?.32:0.)-smoothstep(3.,8.4,vTW.y)*.22+.2-trK.z*1.5;c+=vec3(2.6,1.5,.5)*smoothstep(.07,0.,a);}
 float e=distance(vTW.xz,trF.xy)+trn(vTW.xz*1.4)*2.2+trn(vTW.xz*5.)*.5-trF.z;if(trF.z>0.&&vTW.y<.07&&vTW.y>-.015)c+=vec3(.9,.25,2.2)*smoothstep(1.1,0.,e);return c;}`;
V3.tripHook = (s, m) => { if (m.isShaderMaterial || !s.vertexShader.includes('#include <project_vertex>')) return; Object.assign(s.uniforms, U); const nor = s.vertexShader.includes('vNormal = normalize( transformedNormal )');
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW;\n' + V3.tripGLSL).replace('#include <project_vertex>', `#include <project_vertex>
{vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vec3 w=(modelMatrix*q).xyz;vTW=w;if(trG>0.){vec3 p0=w+trD(w);mvPosition=viewMatrix*vec4(p0,1.);gl_Position=projectionMatrix*mvPosition;
${nor ? `vec3 n0=normalize(mat3(modelMatrix)*objectNormal),a1=normalize(abs(n0.y)<.9?cross(n0,vec3(0.,1.,0.)):vec3(1.,0.,0.)),a2=cross(n0,a1),e1=w+a1*.22,e2=w+a2*.22;vec3 nn=normalize(cross(e1+trD(e1)-p0,e2+trD(e2)-p0));if(dot(nn,n0)<0.&&trP.w<=0.)nn=-nn;vNormal=normalize((viewMatrix*vec4(nn,0.)).xyz);` : ''}}}`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + V3.tripGLSL + '\n' + FRAG).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(trCut())discard;')
    .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('vUv', '(vUv+trU())')).replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=trCol(gl_FragColor.rgb);\n#include <tonemapping_fragment>'); };
// the same waves, for whoever's standing on them
const wave = (x, z) => { const t = U.trT.value, r = Math.hypot(x - U.trP.value.x, z - U.trP.value.y); return U.trA.value.z * (Math.sin(x * .5 + t * 1.35) * .42 + Math.sin(z * .66 - t * 1.05) * .36 + Math.sin(r * 1.05 - t * 2.7) * .5 * Math.exp(-r * .09)); };
V3.tripLift = p => { if (p.npc && V3.TK) TX.gd = Math.hypot(V3.TK.X(p.x) - V3.camPos.x, V3.TK.Z(p.y) - V3.camPos.z); return wave(V3.TK.X(p.x), V3.TK.Z(p.y) + .6); }; V3.tripTall = 1;

// ---------- eating it, and looking round
const NOW = () => performance.now() / 1000; let gone = 0;
V3.tripNear = p => { if (V3.fp || TX.after > 0 || !V3.tripReady || NOW() < gone || !p || !p.alive || p.dive || p.sit || p.lift || p.leg || p.air) return false; const w = net.role === 'client' ? net.view : world; if (!w || w.started || w.over) return false; let b = null, bd = 34; for (const k in TRIPS) { const d = Math.hypot(p.x - TRIPS[k].at.x, p.y - TRIPS[k].at.y); if (d < bd) { bd = d; b = k; } } return b; };
V3.tripLabel = p => { const k = V3.tripNear(p); return k && 'EAT ' + TRIPS[k].n; };
V3.tripAct = () => { if (V3.fp) return true; const me = localMe(), k = V3.tripNear(me); if (!k) return false; V3.tripStart(me, k); return true; };
let lookX = 0, lookY = 0, held = null, bail = 0;
const lock = () => { try { const c = document.getElementById('game'); if (LAST_POINTER === 'mouse' && document.pointerLockElement !== c && c.requestPointerLock) { const r = c.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } } catch (_) {} };
const locked = () => document.pointerLockElement === document.getElementById('game');
V3.tripStart = (me, kind) => { V3.fp = true; TX.kind = kind = kind || 'red'; TX.seq = TRIPS[kind].run; TX.ri = 0; TX.len = TX.seq.reduce((a, q) => a + q[1], 0); for (const [n, l] of TX.seq) LEN[n] = l; Object.assign(TX, { t: 0, st: -1, s: 0, total: 0, roll: 0, pit: 0, run: 0, inHall: 0, yaw0: V3.yaw, from: null, ep: null, beat: 0, creep: 0, quick: 0, flipped: 0, tapped: 0, seen: 0, end: 0 }); TX.yaw = V3.yaw; TX.yawT = Math.atan2(-Math.sign(430 - me.x || 1), .35); TX.auto = 2.6; bail = 0; lookX = lookY = 0; lock(); shroomMusic(true); if (SND.ctx && SND.on) { sTone(.18, 300, 120, .2, 'sine'); setTimeout(() => sTone(.3, 160, 60, .22, 'sine'), 170); } V3.tripStage(0); };
V3.tripEnd = () => { if (!V3.fp) return; V3.fp = false; shroomMusic(false); gone = NOW() + 20; U.trG.value = 0; try { if (locked()) document.exitPointerLock(); } catch (_) {} V3.tripClose(); };
addEventListener('mousemove', e => { if (!V3.fp || LAST_POINTER !== 'mouse') return; if (locked()) { lookX += e.movementX || 0; lookY += e.movementY || 0; } else TX.mx = (e.clientX / innerWidth - .5) * 2; });
const game = e => V3.fp && e.target && e.target.id === 'game';
addEventListener('pointerdown', e => { if (!game(e)) return; const q = V3.toHud(e); if (e.pointerType === 'mouse') { e.stopImmediatePropagation(); e.preventDefault(); lock(); return; } touchSeen = true; if (V3.tripBtn && Math.hypot(q.x - V3.tripBtn.x, q.y - V3.tripBtn.y) < V3.tripBtn.r + 8) { e.stopImmediatePropagation(); e.preventDefault(); TX.hold = e.pointerId; return; } if (q.x < 430) return; e.stopImmediatePropagation(); e.preventDefault(); if (!held) held = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, true);
addEventListener('pointermove', e => { if (!V3.fp || !held || held.id !== e.pointerId) return; e.stopImmediatePropagation(); lookX += (e.clientX - held.x) * 2.4; lookY += (e.clientY - held.y) * 2; held.x = e.clientX; held.y = e.clientY; }, true);
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (held && held.id === e.pointerId) { held = null; if (V3.fp) e.stopImmediatePropagation(); } if (TX.hold === e.pointerId) { TX.hold = null; if (V3.fp) e.stopImmediatePropagation(); } }, true);
const KEEP = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
addEventListener('keydown', e => { if (!V3.fp || (e.target.closest && e.target.closest('input, select, textarea'))) return; const k = e.key.toLowerCase(); if (k === 'x') TX.hold = 'x'; if (KEEP.has(k)) { if (!e.repeat) lock(); return; } if (['f5', 'f11', 'f12', 'escape'].includes(k) || e.ctrlKey || e.metaKey) return; e.stopImmediatePropagation(); e.preventDefault(); }, true);
addEventListener('keyup', e => { if (e.key.toLowerCase() === 'x' && TX.hold === 'x') TX.hold = null; }, true);
// walking: the way you're looking. He staggers a bit, which is all your mate sees
V3.tripInput = inp => { if (!V3.fp) return false; let mx = inp.mx, my = inp.my; TX.want = { x: mx, y: my }; if (Math.cos(TX.roll) < 0) mx = -mx; const st = TX.still ? 0 : 1, wob = Math.sin(TX.t * 1.7) * .22 + Math.sin(TX.t * 2.9 + 1) * .12, on = Math.hypot(mx, my) > .1 ? 1 : 0; mx = (mx * .62 + wob * on * .5) * st; my = my * .62 * st;
  const c = Math.cos(V3.yaw), s = Math.sin(V3.yaw); inp.mx = mx * c + my * s; inp.my = -mx * s + my * c; Object.assign(inp, { ax: -s * 100, ay: -c * 100, st: false, shoot: false, roll: false }); delete inp.lt; delete inp.tap; delete inp.wsel; return true; };

// ---------- every frame: where the eyes are, and what the room's doing
V3.tripCam = (w, dt) => { if (!V3.fp) return; const K = V3.TK, { cam, THREE } = K, me = localMe(); if (!me || !me.alive || w.started || w.over || V3.placeAt(me) !== 'lobby') { V3.tripEnd(); return; }
  if (!TX.from) TX.from = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov };
  dt = TX.freeze ? .0005 : Math.min(dt, .05); TX.t += dt; TX.s += dt; TX.total += dt; const px = K.X(me.x), pz = K.Z(me.y) + .4;
  // looking: the mouse or a thumb; before that, a slow turn to face the room
  const inv = Math.cos(TX.roll) < 0 ? -1 : 1; const looked = !!(lookX || lookY); if (looked) TX.auto = 0; if (!locked() && LAST_POINTER === 'mouse' && TX.mx !== undefined) { const q = Math.abs(TX.mx) > .3 ? (Math.abs(TX.mx) - .3) * Math.sign(TX.mx) : 0; if (q) { TX.yaw -= q * dt * 2.6 * inv; TX.auto = 0; } }
  TX.yaw -= lookX * .0026 * inv; TX.pit = cl(TX.pit - lookY * .0022 * inv, -1.15, 1.15); lookX = lookY = 0;
  if (TX.auto > 0) { TX.auto -= dt; let d = TX.yawT - TX.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); TX.yaw += d * (1 - Math.exp(-dt * 1.8)); }
  if (TX.turnTo !== undefined) { let d = TX.turnTo - TX.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); TX.yaw += d * (1 - Math.exp(-dt * 4)); TX.pit *= Math.exp(-dt * 3); if (Math.abs(d) < .05) TX.turnTo = undefined; }
  if (TX.guide) { TX.idle = looked ? 0 : (TX.idle || 0) + dt; const k = (1 - Math.exp(-dt * 1.6)) * cl((TX.idle - 1.2) / 1.5, 0, 1); let d = TX.guide[0] - TX.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); TX.yaw += d * k; TX.pit += (TX.guide[1] - TX.pit) * k; }
  V3.yaw = V3.yawT = TX.yaw;
  // the heart: it sets the breathing, and gets quicker as it goes
  const bpm = mixN(58, 104, cl(TX.total / 60, 0, 1)); TX.heart += dt * bpm / 60; const hb = Math.floor(TX.heart); if (hb !== TX.beat) { TX.kick = 1; TX.beat = hb; if (SND.ctx && SND.on && TX.st < 9) { sTone(.13, 62, 38, .3, 'sine'); setTimeout(() => sTone(.12, 52, 34, .22, 'sine'), 190); } }
  const hp = TX.heart % 1, thump = Math.exp(-hp * 7) + .6 * Math.exp(-Math.max(0, hp - .22) * 9) * (hp > .22 ? 1 : 0), breath = .5 + .5 * Math.sin(TX.t * 1.25); TX.thump = thump; TX.breath = breath;
  U.trT.value = TX.t; U.trC.value.x = breath; U.trP.value.set(px, pz, 0, U.trP.value.w);
  // the usual camera's just moved it, so what follows goes by where your eyes were last
  if (!TX.ep) TX.ep = new THREE.Vector3(px, TX.eye, pz); cam.position.copy(TX.ep); V3.camPos = cam.position;
  V3.tripTick(dt, me, px, pz);
  if (!V3.fp) return;
  // getting out early: hold X, or the button on a phone
  if (TX.hold) { bail += dt; if (bail > 1.1 && TX.st < 9) { bail = 0; TX.quick = 1; V3.tripStage(9); } } else bail = Math.max(0, bail - dt * 2); TX.bail = bail;
  const intro = ss(0, 2.4, TX.total), at = TX.at || [px, 0, pz], lift = wave(px, pz) * (TX.at ? 0 : 1), ey = (TX.abs ? at[1] : (TX.at ? at[1] : 0) + mixN(TX.eye, K.WH - TX.eye, TX.flipped) + lift * .85) + (TX.bob || 0);
  const cp = Math.cos(TX.pit), dir = new THREE.Vector3(-Math.sin(TX.yaw) * cp, Math.sin(TX.pit), -Math.cos(TX.yaw) * cp), pos = new THREE.Vector3(at[0], ey, at[2]); if (TX.sway) { pos.x += Math.sin(TX.t * .9) * .16 * TX.sway; pos.z += Math.cos(TX.t * .7) * .16 * TX.sway; }
  const upv = new THREE.Vector3(Math.sin(TX.roll) * Math.cos(TX.yaw), Math.cos(TX.roll), -Math.sin(TX.roll) * Math.sin(TX.yaw));
  cam.up.copy(upv); cam.position.copy(pos); cam.lookAt(pos.clone().add(dir)); cam.up.set(0, 1, 0);
  let fov = 76 + breath * 5 * (TX.st < 9 ? 1 : 0) + thump * 1.6 + (TX.fovAdd || 0); if (innerWidth < innerHeight) fov += 14;
  if (intro < 1) { const q = cam.quaternion.clone(), p2 = cam.position.clone(); cam.position.lerpVectors(TX.from.p, p2, intro * intro); cam.quaternion.copy(TX.from.q).slerp(q, intro); fov = mixN(TX.from.f, fov, intro * intro); }
  TX.ep.copy(cam.position); for (const o of V3.tripDomes || []) o.position.copy(cam.position);
  cam.near = .12; if (Math.abs(cam.fov - fov) > .01 || cam.nearWas !== .12) { cam.fov = fov; cam.nearWas = .12; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  K.root.fog.near = TX.fogN || 26; K.root.fog.far = TX.fogF || 105; V3.camPos = cam.position; K.mF.uniforms.rg.value = 400; };
V3.tripHud = g => { if (!V3.fp) return; const b = V3.tripBtn = { x: 820, y: 44, r: 18 }; g.save(); g.textAlign = 'center'; const a = touchSeen;
  if (V3.tripHand > 0) V3.drawHand(g);
  if (TX.total < 7) { g.globalAlpha = Math.min(1, (7 - TX.total), Math.max(0, TX.total - 1.5)); g.font = 'bold 13px ui-sans-serif, system-ui, sans-serif'; g.fillStyle = '#ffe7b0'; g.shadowColor = '#000'; g.shadowBlur = 6; g.fillText(a ? 'Left thumb walks, right thumb looks. Hold the button up top to come down early.' : 'Mouse to look, W A S D to walk. Hold X to come down early.', 430, 492); g.shadowBlur = 0; }
  g.globalAlpha = a || TX.bail > 0 ? 1 : 0; if (g.globalAlpha) { g.fillStyle = 'rgba(14,10,20,.7)'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.stroke(); g.strokeStyle = '#ffd25e'; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, b.r, -PI / 2, -PI / 2 + cl((TX.bail || 0) / 1.1, 0, 1) * 2 * PI); g.stroke(); g.font = 'bold 11px ui-sans-serif, sans-serif'; g.fillStyle = '#fff'; g.fillText(a ? 'OUT' : 'X', b.x, b.y + 4); }
  g.restore(); };
V3.TL = { cl, ss, mixN, TX, U, LEN, wave, TRIPS };
}
