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
