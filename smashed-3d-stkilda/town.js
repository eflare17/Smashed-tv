// SMASHED 3D: the rest of Shepparton, shrunk so you can walk it. High Street carries on west past the GV to
// the Maude Street Mall (up the screen, north) and Wyndham Street (down, south) to Victoria Park Lake: the skate
// park on its east side, the pool centre and its back lane on the west, boat sheds to the north. Directions are
// the real ones, distances are not. Everything here is drawn in code; other people's names and logos are made up.
// Metres, in the same space as street.js: x east, z south (towards the camera), the ground at y = F.
{
const F = -.4, PI = Math.PI;
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), mixN = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
let sd = 91; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

// ---------- the lake's edge: an oval with a wobble in it
const LK = { x: -194, z: 101, a: 25, b: 47 };
const wob = t => 1 + .07 * Math.sin(2 * t + .6) + .05 * Math.sin(3 * t - 1) + .03 * Math.sin(5 * t);
const shore = (t, off = 0) => { const at = t => { const w = wob(t); return [LK.x + LK.a * w * Math.cos(t), LK.z + LK.b * w * Math.sin(t)]; }, p = at(t); if (!off) return p; const a = at(t - .01), b = at(t + .01), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [p[0] + dz / l * off, p[1] - dx / l * off]; };
const rho = (x, z) => { const u = (x - LK.x) / LK.a, v = (z - LK.z) / LK.b; return Math.hypot(u, v) / wob(Math.atan2(v, u)); };
const inLake = (x, z, m) => { const u = x - LK.x, v = z - LK.z, d = Math.hypot(u, v) || 1; return rho(x - u / d * m, z - v / d * m) < 1; };
const DECKS = [[-178, 96, -165.5, 99.4], [-223, 108, -207, 111]];                          // the jetties: x0, z0, x1, z1

// ---------- the skate park: one height for every spot, used for the concrete and for your feet
const SK = { x: -161, z: 60, w: 21, d: 38 };
const curve = (d, h, r) => d <= 0 ? h : d >= r ? 0 : h - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))) * h / r;   // a quarter pipe: deck height h, r along the floor
const box4 = (u, v, x0, z0, x1, z1) => Math.max(x0 - u, u - x1, z0 - v, v - z1);
const skate = (u, v) => { if (u < 0 || v < 0 || u > SK.w || v > SK.d) return 0; let h = 0; const up = q => { if (q > h) h = q; };
  if (u < 10) up(curve(v - 1.5, 1.6, 2.6));                                                   // back wall quarter
  { const d = Math.hypot(u - 15.6, v - 5.4), q = (d - 1.8) / 1.9; if (d > 1.8 && d < 5.4) up(q < 1 ? 1.3 * (1 - Math.sqrt(1 - q * q)) : d < 4.4 ? 1.3 : 1.3 * (5.4 - d)); }   // the raised bowl: run up the outside, drop in
  up(cl((3 - u) / 2.2, 0, 1) * 1.05 * ss(8.4, 9.2, v) * (1 - ss(21.4, 22.2, v)));              // west bank
  { const e = box4(u, v, 7, 14, 11.2, 18); up(.85 * cl(1 - Math.max(0, Math.max(14 - v, v - 18)) / 2, 0, 1) * (u > 7 && u < 11.2 ? 1 : 0)); }   // fun box
  up(.95 - Math.max(Math.abs(u - 8.6), Math.abs(v - 29)) * .42 > 0 ? Math.min(.8, .95 - Math.max(Math.abs(u - 8.6), Math.abs(v - 29)) * .42) : 0);   // pyramid
  if (v > 22 && v < 28) up(curve(Math.abs(u - 16.6) - .12, 1.1, 1.9));                         // spine
  if (u > 14.2 && u < 18.2 && v > 31.4 && v < 32.8) up(.2);                                    // manual pad
  up(cl((v - 34.6) / 2.4, 0, 1) * 1.1 * (u > 2 && u < 12 ? 1 : 0));                            // front bank
  return h; };
V3.groundAt = (x, z) => skate(x - SK.x, z - SK.z);
// how far off the floor someone is: up the ramps with them, and off the top if they were quick
const HOP = {};
V3.hop = p => { if (!p || p.x < 3000 || !V3.SM) return 0; const st = V3.seats && V3.seats[p.id]; if (st) { HOP[p.id] = { h: st.h, v: 0 }; return st.h * 2.2; } const g = p.x > 30000 ? V3.kilda.heightAt(V3.KM.mx(p.x), V3.KM.mz(p.y)) : V3.groundAt(V3.SM.mx(p.x), V3.SM.mz(p.y)), dt = V3.dt || .016, o = HOP[p.id] || (HOP[p.id] = { h: 0, v: 0 });
  if (g < o.h - .015) { o.v -= 13 * dt; o.h += o.v * dt; if (o.h <= g) { o.h = g; o.v = 0; } } else { const n = Math.min(g, o.h + 9 * dt); o.v = dt > 0 ? cl((n - o.h) / dt, 0, 5.2) * .4 + o.v * .6 : 0; o.h = n; }
  return o.h * 2.2; };

// ---------- the cows: [x, z, facing, pattern, name]
const COWS = [[-141.5, 53.5, 2.6, 'fusion', 'TINTED MOO'], [-163.4, 107, -.5, 'disco', 'DISCOW'], [-161, 126, .4, 'lava', 'LAVA LAMOO'], [-189, 158.6, .2, 'surf', 'COWABUNGA'], [-222, 142.5, .5, 'stars', 'MILKY WAY'], [-226.4, 99.6, -.4, 'melon', 'WATERMOOLON'], [-222.6, 62, .5, 'check', 'MOO KHANA'], [-172, 46.6, .3, 'fruit', 'FRUIT SALAD'], [-88.6, -9, .5, 'pop', 'MOO-SEUM PIECE']];
let moo = { i: -1, t: 0 };
const cowNear = p => { if (!V3.SM || !p || p.x < 3000) return -1; const x = V3.SM.mx(p.x), z = V3.SM.mz(p.y); return COWS.findIndex(c => Math.hypot(c[0] - x, c[1] - z) < 2.6); };
V3.townLabel = p => { if (p && p.x > 30000) return V3.kilda.label(p); const i = cowNear(p); return i < 0 ? '' : 'MOO'; };
V3.townAct = () => { if (V3.kilda && V3.kilda.act()) return true; const w = net.role === 'client' ? net.view : world; if (!w || w.started) return false; const i = cowNear(localMe()); if (i < 0) return false; moo = { i, t: 1.6 }; if (SND.ctx && SND.on) { sTone(.95, 175 + i * 9, 118 + i * 6, .16, 'sawtooth'); sTone(.95, 88 + i * 4, 62 + i * 3, .12, 'triangle'); } return true; };

// ---------- where you are, for the camera and the name that comes up
const ZONES = [['MAUDE STREET MALL', (x, z) => x < -82 && x > -102 && z < 2], ['BEHIND THE POOL CENTRE', (x, z) => x < -250.4 && z > 50 && z < 95], ['AQUAGROOVES', (x, z) => x < -227 && z > 92 && z < 113], ['THE PLAYGROUND', (x, z) => x < -227 && z >= 115], ['SKATE PARK', (x, z) => x > SK.x - 1 && x < SK.x + SK.w + 1 && z > SK.z - 1 && z < SK.z + SK.d + 1], ['VICTORIA PARK LAKE', (x, z) => x < -138 && z > 40], ['WYNDHAM STREET', (x, z) => x < -118 && x > -139 && z > 19], ['HIGH STREET', (x, z) => z < 17]];
const sign = { n: '', t: 0 };
V3.townCam = (x, z, zm, lvl) => { if (x > -72) return null; const X0 = V3.SM.X0, Z0 = V3.SM.Z0, U = 2.2, ff = cl((Math.abs(V3.yaw) - .5) / .7, 0, 1), q = (cx, cz, y, D, p, rg) => ({ x: X0 + cx * U, y, z: Z0 + cz * U - 1.5, D: D * zm, p, rg: lvl === 0 ? rg + 6 : rg });
  if (z < 4 && x > -103 && x < -81) return q(cl(x, -95.5 - 3.5 * ff, -88.5 + 3.5 * ff), cl(z, -52 - 3 * ff, 12), 4.6, 43, .36, 8);                                    // up the mall
  if (z > 19 && x > -139) return q(cl(x, -134 - 3 * ff, -126 + 5 * ff), Math.min(z, 148), 4.2, 45, .37, 9);                                             // down Wyndham St
  if (z > 36) { const a = x < -250.4 && z < 95 ? 1 : 0, s = x > SK.x - 1 && z < SK.z + SK.d + 2 ? 1 : 0; return q(cl(x, -258, -130), cl(z, 42, 152), 4, a ? 40 : s ? 47 : 52, a ? .42 : s ? .42 : .31, a ? 7 : 11); }
  const bk = Math.max(0, -Math.cos(V3.yaw)); return q(cl(x, -146, 45), cl(z, 1, 14), 4.2, 42 + 8 * bk, .4 - .11 * bk, 8); };

// ---------- the tools for building a place, drawn into the group T. q: solid, fx, POSTS, PL (the place's name for its lights), rn (its own dice), X0, Z0 (its origin in three.js), sh (another kit to share materials with)
V3.townKit = (K, T, q) => {
  const { THREE, grain, words, M, FIX, U, cv, tex, lens } = K, { solid, fx, POSTS, PL, rn } = q, q0 = q, sh = q.sh || {};
  // ---------- lots of small parts, stuck together into a few big meshes
  const col = (c, k = 1) => { const q = Array.isArray(c) ? { r: c[0], g: c[1], b: c[2] } : new THREE.Color(c); return [q.r * k, q.g * k, q.b * k]; };
  const GEO = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cone: new THREE.CylinderGeometry(0, 1, 1, 10), roof: new THREE.CylinderGeometry(0, Math.SQRT1_2, 1, 4), ball: new THREE.SphereGeometry(1, 14, 10), ico: new THREE.IcosahedronGeometry(1, 0), tor: new THREE.TorusGeometry(1, .12, 7, 18) }; GEO.roof.rotateY(PI / 4); GEO.disc = new THREE.CylinderGeometry(1, 1, 1, 30); GEO.cab = new THREE.BoxGeometry(1, 1, 1); { const P = GEO.cab.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * .74 - .03); P.setZ(i, P.getZ(i) * .86); } GEO.cab.computeVertexNormals(); } GEO.wedge = new THREE.BoxGeometry(1, 1, 1); { const P = GEO.wedge.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * .95); P.setZ(i, P.getZ(i) * .92); } GEO.wedge.computeVertexNormals(); }
  const mm = new THREE.Matrix4(), mq = new THREE.Quaternion(), me = new THREE.Euler(), mv = new THREE.Vector3(), ms = new THREE.Vector3(), nm = new THREE.Matrix3();
  class Bag { constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
    put(g, c, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0, f) { me.set(rx, ry, rz, 'YXZ'); mm.compose(mv.set(x, y, z), mq.setFromEuler(me), ms.set(sx, sy, sz)); nm.getNormalMatrix(mm); const P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, v = new THREE.Vector3(), C = f ? null : col(c);
      for (let i = 0; i < P.count; i++) { const lx = P.getX(i), ly = P.getY(i), lz = P.getZ(i); v.set(lx, ly, lz).applyMatrix4(mm); this.p.push(v.x, v.y, v.z); v.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); const q = f ? f(lx, ly, lz) : C, k = f ? 1 : ly < -.2 ? .78 : 1; this.c.push(q[0] * k, q[1] * k, q[2] * k); }
      if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this; }
    // a box standing on y
    box(c, x, y, z, w, h, d, ry = 0) { return this.put(GEO.box, c, x, y + h / 2, z, w, h, d, ry); }
    cyl(c, x, y, z, r, h, g = GEO.cyl) { return this.put(g, c, x, y + h / 2, z, r, h, r); }
    // a bar from one point to another
    bar(c, a, b, r, g = GEO.cyl6) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); return this.put(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, L, r, e.y, e.x, e.z); }
    mesh(mat, p = T, cast = true) { if (!this.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i.length > 65000 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); const o = new THREE.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; } }
  const RAW = sh.RAW || grain(M({ vertexColors: true, roughness: .88 }), .34), PAINT = sh.PAINT || grain(M({ vertexColors: true, roughness: .5 }), .16), GLOW = sh.GLOW || new THREE.MeshBasicMaterial({ vertexColors: true });
  // each place has a bag for rough things, painted things and glowing things
  const place = n => ({ n, raw: new Bag(), pt: new Bag(), gl: new Bag(), done() { this.raw.mesh(RAW); this.pt.mesh(PAINT); this.gl.mesh(GLOW, T, false); } });
  const pic = (w, h, f, near = true) => { const c = cv(w, h, f), t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.magFilter = near ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t; };
  const board = (w, h, t, x, y, z, k = 1, ry = 0, p = T, two = false) => { const q = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05, side: two ? THREE.DoubleSide : THREE.FrontSide }); q.color.setRGB(k, k, k); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), q); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
  const lay = (pts, mat, y, holes, uv = .25) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); if (holes) for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); const g = new THREE.ShapeGeometry(s), P = g.attributes.position, V2 = g.attributes.uv; for (let i = 0; i < P.count; i++) V2.setXY(i, P.getX(i) * uv, P.getY(i) * uv); g.rotateX(-PI / 2); const o = new THREE.Mesh(g, mat); o.position.y = y; o.receiveShadow = true; T.add(o); return o; };
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ring = (off, n = 140) => Array.from({ length: n }, (_, i) => shore(i / n * 2 * PI, off));

  // things that get out of the way when they'd be between you and the camera
  const HIDE = []; const hide = (o, x0, z0, x1, z1, h) => { HIDE.push({ o, x0, z0, x1, z1, h, k: 1 }); return o; };
  // trees and reeds: cut-outs that turn with the camera
  const TURN = [];
  const leaf = (w, h, f) => { const t = pic(w, h, f); return { m: new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide }), d: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5, side: THREE.DoubleSide }), r: w / h }; };
  const crown = (g, blobs, n, pal) => { for (let i = 0; i < n; i++) { const a = rn() * 6.28, r = Math.sqrt(rn()), [cx, cy, rx, ry] = blobs[i % blobs.length], x = cx + Math.cos(a) * r * rx, y = cy + Math.sin(a) * r * ry, l = .5 - (y - cy) / ry * .32 + rn() * .3; g.fillStyle = `rgb(${pal[0] * l + 10 | 0},${pal[1] * l + 14 | 0},${pal[2] * l + 12 | 0})`; g.fillRect(x | 0, y | 0, 2 + rn() * 3 | 0, 2); } };
  const RED = sh.RED || [0, 1].map(k => leaf(128, 160, (g, w, h) => { for (let y = h; y > 40; y--) { const x = 60 + Math.sin(y * .04 + k * 2.4) * 6, q = 4 + (y - 40) / 18; g.fillStyle = y % 7 < 2 ? '#a89a88' : '#8f8272'; g.fillRect(x - q / 2 | 0, y, q | 0, 1); g.fillStyle = '#c4b8a4'; g.fillRect(x - q / 2 | 0, y, 1, 1); } g.fillStyle = '#8a7d6e'; for (let i = 0; i < 46; i++) { g.fillRect(62 + i * .8 | 0, 92 - i | 0, 3, 2); g.fillRect(58 - i * .85 | 0, 84 - i * .8 | 0, 3, 2); } crown(g, [[62, 30, 34, 24], [30, 50, 26, 16], [98, 48, 26, 17], [64, 54, 34, 13], [20, 66, 14, 9], [108, 68, 15, 9]], 2900, k ? [96, 124, 74] : [82, 112, 72]); }));
  const PLANE = sh.PLANE || [0, 1].map(k => leaf(112, 144, (g, w, h) => { for (let y = h; y > 60; y--) { g.fillStyle = (y * 7 + 3) % 11 < 5 ? '#9a8f7c' : '#6f6656'; g.fillRect(53, y, 6, 1); } crown(g, [[56, 40, 42, 34], [30, 54, 24, 20], [82, 54, 24, 20]], 3300, k ? [172, 128, 44] : [104, 138, 52]); }));
  const BUSH = sh.BUSH || leaf(64, 40, (g, w, h) => crown(g, [[32, 22, 29, 16], [16, 28, 14, 11], [48, 28, 14, 11]], 900, [84, 116, 60]));
  const REED = sh.REED || leaf(48, 48, (g, w, h) => { for (let i = 0; i < 30; i++) { const x = 3 + rn() * 42, l = 20 + rn() * 26, b = (rn() - .5) * 8; for (let y = 0; y < l; y++) { const s = .5 + y / l * .6; g.fillStyle = `rgb(${88 * s | 0},${108 * s | 0},${50 * s | 0})`; g.fillRect(x + b * (y / l) ** 2 | 0, h - 1 - y, 1, 1); } if (rn() < .3) { g.fillStyle = '#6a4326'; g.fillRect(x + b | 0, h - l | 0, 2, 7); } } });
  BUSH.many = REED.many = true;
  const upG = new THREE.PlaneGeometry(1, 1); upG.translate(0, .5, 0);
  const MANY = new Map();                                                                   // bushes and reeds: one draw for each kind
  const plant = (k, x, z, h, o = {}) => { if (k.many) { if (!MANY.has(k)) MANY.set(k, []); MANY.get(k).push([x, o.y === undefined ? F - .03 : o.y, z, h * k.r * (rn() < .5 ? -1 : 1), h]); return null; } const m = new THREE.Mesh(upG, k.m); m.scale.set(h * k.r * (rn() < .5 ? -1 : 1), h, 1); m.position.set(x, o.y === undefined ? F - .03 : o.y, z); if (o.cast !== false) { m.castShadow = true; m.customDepthMaterial = k.d; } T.add(m); TURN.push(m); if (o.hide !== false && h > 3) hide(m, x - h * .3, z - .5, x + h * .3, z + .5, h); return m; };
  const gumTree = (x, z, h) => plant(RED[rn() * 2 | 0], x, z, h);

  // ---------- lamps
  const lampHead = [4.2, 2.8, 1.35], coolHead = [2.6, 3.1, 4];
  const lampPost = (b, x, z, o = {}) => { const h = o.h || 4.2; b.raw.cyl(0x2c3038, x, F, z, .06, h); b.raw.cyl(0x22262c, x, F, z, .14, .35); b.raw.box(0x22262c, x, F + h, z, .34, .06, .34); b.gl.box(o.cool ? coolHead : lampHead, x, F + h - .22, z, .2, .2, .2); fx(PL, x, F + h - .3, z + .1, o.cool ? 0xbfd6ff : 0xffb064, o.i || 2, o.d || 15); POSTS.push({ x, y: h + 1.6, z, tx: x, tz: z + .6, c: o.cool ? 0xcfe0ff : 0xffbe78, i: o.s || 1.9 }); };
  const bench = (b, x, z, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry), P = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c]; for (let i = 0; i < 3; i++) { const [a, d] = P(0, -.16 + i * .16); b.raw.box(0x8a5a30, a, F + .42, d, 1.7, .05, .13, ry); } for (let i = 0; i < 2; i++) { const [a, d] = P(0, -.3); b.raw.box(0x8a5a30, a, F + .6 + i * .18, d, 1.7, .13, .05, ry); } for (const q of [-.7, .7]) { const [a, d] = P(q, -.05); b.raw.box(0x24282e, a, F, d, .07, .45, .5, ry); } solid(x - .8, z - .3, x + .8, z + .3); };
  const bin = (b, x, z, c = 0x1f5a3a) => { b.raw.cyl(c, x, F, z, .27, .95); b.raw.cyl(0x15181c, x, F + .95, z, .29, .07); solid(x - .25, z - .25, x + .25, z + .25); };

  // ---------- cars: a rounded-off box car, any colour
  const car = (b, x, z, ry, c, o = {}) => { const s = Math.sin(ry), k = Math.cos(ry), P = (dx, dz) => [x + dx * k + dz * s, z - dx * s + dz * k], put = (cc, dx, y, dz, w, h, d, bag = b.pt) => { const [a, e] = P(dx, dz); bag.box(cc, a, F + y, e, w, h, d, ry); }, H = o.van ? 1.1 : .62;
    const sh = (g, cc, dx, y, dz, w, h, d) => { const [a, e] = P(dx, dz); b.pt.put(g, cc, a, F + y + h / 2, e, w, h, d, ry); }; sh(GEO.wedge, c, 0, .3, 0, 4.4, .56, 1.78); put(0x1a1c20, 0, .26, 0, 4.5, .18, 1.7); if (o.van) { sh(GEO.wedge, c, -.3, .84, 0, 3.7, H, 1.7); put(0x0d1218, 1.5, .98, 0, .2, H - .4, 1.4); put(0x0d1218, .9, .98, 0, .7, H - .45, 1.72); } else { sh(GEO.cab, 0x0f151c, -.15, .84, 0, 2.7, H, 1.6); put(c, -.23, .84 + H - .03, 0, 1.95, .06, 1.4); for (const q of [-1, -.2, .62]) for (const s2 of [-.74, .74]) put(c, q * .86 - .2, .84, s2 * .98, .09, H, .05); }
    for (const dx of [-1.35, 1.35]) for (const dz of [-.8, .8]) { const [a, e] = P(dx, dz); b.raw.put(GEO.cyl, 0x111216, a, F + .33, e, .33, .22, .33, ry, PI / 2, 0); b.pt.put(GEO.cyl, 0x9aa0a8, a, F + .33, e, .17, .235, .17, ry, PI / 2, 0); }
    for (const dz of [-.6, .6]) { put(o.on ? [6, 5, 3.4] : [.8, .78, .7], 2.18, .55, dz, .06, .14, .32, b.gl); put(o.on ? [4, .25, .12] : [.5, .03, .02], -2.18, .55, dz, .06, .14, .32, b.gl); }
    const hx = Math.abs(k) * 2.2 + Math.abs(s) * .9, hz = Math.abs(s) * 2.2 + Math.abs(k) * .9; solid(x - hx, z - hz, x + hx, z + hz); };

  // ---------- shops and houses
  const face = (w, h, o) => { const W = Math.round(w * 14), H = Math.round(h * 14), draw = lit => (g => { const wall = '#' + new THREE.Color().setHSL(0, 0, 0).getHexString(); g.fillStyle = lit ? '#000' : o.wall; g.fillRect(0, 0, W, H); if (!lit) for (let y = 0; y < H; y += 4) { g.fillStyle = `rgba(0,0,0,${.05 + (y % 8 ? .05 : 0)})`; g.fillRect(0, y, W, 1); }
      const gy = H - 40, n = o.n || Math.max(2, Math.round(w / 2.6)), dw = 16, door = o.door === undefined ? (n / 2 | 0) : o.door, pw = (W - 10) / n;
      for (let i = 0; i < n; i++) { const x = 5 + i * pw, isD = i === door, x0 = Math.round(x + (isD ? pw / 2 - dw / 2 : 2)), x1 = Math.round(x + (isD ? pw / 2 + dw / 2 : pw - 2)), y0 = gy + (isD ? 6 : 6), y1 = H - (isD ? 1 : 8); if (!lit) { g.fillStyle = o.trim || '#2a2622'; g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 3); }
        const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, o.lit || '#ffd08a'); gr.addColorStop(1, o.lit2 || '#c8742e'); g.fillStyle = o.shut ? (lit ? '#050608' : '#1a1f28') : gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        if (!o.shut) { g.fillStyle = 'rgba(40,20,14,.75)'; if (!isD) for (let q = x0 + 2; q < x1 - 3; q += 5) { const t = o.kind === 'food' ? 5 : 6 + (q * 7 % 9); if (o.kind === 'food') { g.fillStyle = ['#b03a24', '#e0b040', '#5a7a30', '#8a4a20'][(q / 5 | 0) % 4]; g.fillRect(q, y1 - 9, 4, 5); g.fillRect(q, y1 - 17, 4, 4); } else { g.fillStyle = ['#7a2a3a', '#2a4a6a', '#5a5a2a', '#8a5a2a', '#3a2a4a'][(q * 3 / 5 | 0) % 5]; g.fillRect(q, y1 - t - 3, 4, t + 2); } } else { g.fillStyle = '#4a2a1a'; g.fillRect((x0 + x1) / 2 | 0, y0, 1, y1 - y0); } g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x0 + 2, y0 + 1, 1, y1 - y0 - 3); }
        else if (!lit) { g.fillStyle = 'rgba(150,170,210,.14)'; g.fillRect(x0 + 1, y0 + 1, 3, y1 - y0 - 2); } }
      if (h > 5.4) { const m = Math.max(2, Math.round(w / 3)); for (let i = 0; i < m; i++) { const x = Math.round((i + .5) * W / m - 8), y = H - 86, on = (i * 5 + (o.seed || 0)) % 3 === 0; if (y < 4) continue; if (!lit) { g.fillStyle = o.trim || '#e8dcc8'; g.fillRect(x - 2, y - 2, 20, 26); } g.fillStyle = on ? '#ffcb7a' : lit ? '#020304' : '#161c28'; g.fillRect(x, y, 16, 22); if (!lit) { g.fillStyle = o.trim || '#e8dcc8'; g.fillRect(x + 7, y, 2, 22); g.fillRect(x, y + 10, 16, 1); } } } }); return M({ map: pic(W, H, draw(false)), emissive: 0xffffff, emissiveMap: pic(W, H, draw(true)), emissiveIntensity: 1.05, roughness: .8 }); };
  // o: x, z the middle of its front; ry which way it faces (0 south); w, d, h; name, wall, sign, ink, awn
  const shop = o => { const g = new THREE.Group(); g.position.set(o.x, F, o.z); g.rotation.y = o.ry || 0; T.add(g); const b = new Bag(), p = new Bag(), e = new Bag(), { w, d, h } = o;
    b.box(o.wall, 0, 0, -d / 2 - .02, w, h, d); b.box(col(o.wall, 1.12), 0, h, -d / 2, w + .1, .35, d + .1); b.box(0x2a2a30, 0, h + .02, -d / 2, w - .5, .1, d - .5); if (o.tank !== false) { b.box(0x6a6e74, w * .22, h + .1, -d * .55, 1.4, .9, 1.1); b.cyl(0x55585e, -w * .28, h + .1, -d * .4, .28, .8); }
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face(w, h, o)); f.position.set(0, h / 2, .012); f.receiveShadow = true; g.add(f);
    if (o.awn !== null) { const aw = o.awn || 0x7a2a2a, n = Math.round(w / .7); for (let i = 0; i < n; i++) p.put(GEO.box, i % 2 && o.plain !== true ? 0xe8e0d0 : aw, -w / 2 + (i + .5) * w / n, 3.12, 1.15, w / n, .07, 2.5, 0, .13, 0); b.box(0x2a2a2e, 0, 2.86, 2.36, w, .24, .06); for (const x of [-w / 2 + .15, w / 2 - .15]) b.cyl(0x34383e, x, 0, 2.3, .05, 3); e.box([3, 2.4, 1.5], -w * .25, 2.92, 1, .9, .04, .14); e.box([3, 2.4, 1.5], w * .25, 2.92, 1, .9, .04, .14); }
    if (o.name) { const sw = Math.min(w - .8, o.name.length * .46 + .8); board(sw, .74, words(o.name, Math.round(sw * 44), 33, 28, o.sign || '#1c2430', o.ink || '#ffe2a0'), 0, 3.95, .1, 1.45, 0, g);
      if (o.ry && Math.abs(o.ry) < 3) { const t = words(o.name, 128, 40, 25, o.sign || '#1c2430', o.ink || '#ffe2a0'); board(2, .62, t, .03 * Math.sign(-o.ry), 2.45, 1.3, 1.4, -o.ry, g); board(2, .62, t, -.03 * Math.sign(-o.ry), 2.45, 1.3, 1.4, PI - o.ry, g); } }
    b.mesh(RAW, g); p.mesh(PAINT, g); e.mesh(GLOW, g, false);
    const nth = Math.abs(o.ry || 0) > 3, s = o.ry && !nth ? Math.sign(o.ry) : 0, bb = s ? [Math.min(o.x, o.x - s * d), o.z - w / 2, Math.max(o.x, o.x - s * d), o.z + w / 2] : nth ? [o.x - w / 2, o.z, o.x + w / 2, o.z + d] : [o.x - w / 2, o.z - d, o.x + w / 2, o.z]; solid(...bb); hide(g, ...bb, h);
    if (!o.shut) { const k = s ? [o.x + s * 1.6, o.z] : [o.x, o.z + (nth ? -1.6 : 1.6)]; fx(PL, k[0], 2.1, k[1], o.glow || 0xffb868, 1.5, 11); } return g; };
  const house = o => { const g = new THREE.Group(); g.position.set(o.x, F, o.z); g.rotation.y = o.ry || 0; T.add(g); const b = new Bag(), e = new Bag(), { w, d } = o, h = 2.9; b.box(o.wall, 0, 0, -d / 2, w, h, d); b.put(GEO.roof, o.roof, 0, h + 1.05, -d / 2, w + 1.4, 2.1, d + 1.4); b.box(col(o.wall, .8), -w * .22, 0, .9, w * .5, .16, 1.8); b.put(GEO.box, o.roof, -w * .22, h - .1, .9, w * .54, .1, 2.1, 0, .16, 0); for (const x of [-w * .46, .02 * w]) b.box(0xe8e0d2, x, 0, 1.7, .12, h - .2, .12); b.box(0x5a2a20, -w * .22, .1, .02, 1, 2.1, .08); b.box(0xe8e0d2, w * .27, .8, .02, w * .3, 1.4, .08); e.box(o.on === false ? [.03, .04, .07] : [2.1, 1.25, .5], w * .27, .9, .05, w * .27, 1.2, .06); if (o.on !== false) e.box([2.6, 1.7, .8], -w * .22, 2.35, .3, .2, .2, .2);
    for (let i = 0; i < w / .5; i++) b.box(o.fence || 0xcfc6b4, -w / 2 + i * .5, 0, 4.6, .09, .85, .05); b.box(o.fence || 0xcfc6b4, 0, .55, 4.57, w, .07, .05); b.mesh(RAW, g); e.mesh(GLOW, g, false); const s = o.ry ? Math.sign(o.ry) : 0, bb = s ? [Math.min(o.x + s * 4.7, o.x - s * d), o.z - w / 2, Math.max(o.x + s * 4.7, o.x - s * d), o.z + w / 2] : [o.x - w / 2, o.z - d, o.x + w / 2, o.z + 4.7]; solid(...bb); hide(g, ...bb, 5); if (o.on !== false) fx(PL, o.x + (s ? s * 2 : 0), 2, o.z + (s ? 0 : 2), 0xffa850, 1.1, 9); return g; };
  const V = { MANY, THREE, T, K, F, PI, rn, cl, ss, solid, hide, HIDE, TURN, Bag, GEO, RAW, PAINT, GLOW, place, pic, board, lay, rect, ring, leaf, plant, gumTree, RED, PLANE, BUSH, REED, lampPost, bench, bin, car, shop, house, col, shore, rho, LK, SK, skate, DECKS, COWS, M, grain, words, fx, POSTS, FIX, U, tex, cv, lens };
  let yaw = 9, crops = () => {};
  V.finish = () => {
    T.traverse(o => { if (o.material) o.material.userData.noCut = true; });                     // these get out of the way by sinking instead
    const CROPS = []; for (const [k, L] of MANY) { const o = new THREE.InstancedMesh(upG, k.m, L.length); o.frustumCulled = false; o.castShadow = k === BUSH; o.customDepthMaterial = k.d; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); T.add(o); CROPS.push([o, L]); }
    crops = yw => { mq.setFromEuler(me.set(0, yw, 0)); for (const [o, L] of CROPS) { L.forEach(([x, y, z, w, h], i) => o.setMatrixAt(i, mm.compose(mv.set(x, y, z), mq, ms.set(w, h, 1)))); o.instanceMatrix.needsUpdate = true; } }; crops(0);
  };
  // every frame: what turns with the camera, and what gets out of its way
  V.follow = (px, pz, dt) => { const c = V3.camPos; if (yaw !== V3.yaw) { yaw = V3.yaw; for (const o of TURN) o.rotation.y = yaw; crops(yaw); }
    if (c) { const cx = (c.x - q0.X0) / U, cy = c.y / U - .4, cz = (c.z - q0.Z0) / U; const ll = Math.hypot(cx - px, cz - pz) || 1, sx = -(cz - pz) / ll, sz = (cx - px) / ll;
      const cuts = (q, x, z) => { let a = 0, b = 1; const dx = cx - x, dz = cz - z; for (const [p, d, lo, hi] of [[x, dx, q.x0, q.x1], [z, dz, q.z0, q.z1]]) { if (Math.abs(d) < 1e-5) { if (p < lo || p > hi) a = 2; continue; } const u = (lo - p) / d, v = (hi - p) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } return a < b && a > .004 && .6 + a * (cy - .6) < q.h; };
      for (const q of HIDE) { const wide = !q.o.geometry && Math.abs(V3.yaw) > .2;                // a building: also when it would cover the ground either side of you
        const on = cuts(q, px, pz) || (wide && (cuts(q, px + sx * 4.5, pz + sz * 4.5) || cuts(q, px - sx * 4.5, pz - sz * 4.5) || cuts(q, px + (cx - px) / ll * 3, pz + (cz - pz) / ll * 3))), k = on ? .07 : 1; if (q.k !== k) { q.k += Math.sign(k - q.k) * Math.min(Math.abs(k - q.k), dt * 4.5); if (q.s === undefined) q.s = q.o.scale.y; q.o.scale.y = q.s * q.k; q.o.visible = !(q.o.geometry && q.k < .1); } } } };
  return V;
};

V3.buildTown = K => {
  const { THREE, STR, EX, G, grain, words, M, FIX, fx, POSTS, SOLIDS, AREAS, boxPx, A, X, Z, SX, SY, U, cv, tex, gum, lens } = K;
  V3.SM = { SX, SY, mx: K.mx, mz: K.mz, X0: X(SX), Z0: Z(SY) };
  V3.streetPush = wet(V3.streetPush);                                                        // (street.js loads after this file, so it's wrapped here)
  const T = new THREE.Group(); T.visible = false; STR.add(T); if (G.back) G.back.traverse(o => { o.scale.setScalar(1e-6); });
  V3.townShow = pl => { T.visible = pl !== 'gv'; };
  const solid = (x0, z0, x1, z1) => SOLIDS.push(boxPx(A(x0, z0, x1, z1)));
  for (const a of [A(-150, 4.9, -72, 16.8), A(-100.6, -56.5, -83.4, 6), A(-138.4, 5, -119.6, 153), A(-265, 43.4, -137.4, 159)]) AREAS.push(boxPx(a));

  const V = V3.townKit(K, T, { solid, fx, POSTS, PL: 'street', rn, X0: X(SX), Z0: Z(SY) });
  for (const f of V3.townParts) f(V);
  V.finish();

  // ---------- every frame
  const cam3 = V3.camAt = { x: 0, y: 0, z: 0 }; let yaw = 9;
  V3.townTick = (tgt, L, now, dt) => { V3.dt = dt; const w = net.role === 'client' ? net.view : world, me = localMe(); if (!me) return; const px = V3.SM.mx(me.x), pz = V3.SM.mz(me.y), c = V3.camPos; V.follow(px, pz, dt);
    for (const f of V3.townTicks) f(now, dt, px, pz, L);
    const z = ZONES.find(q => q[1](px, pz)); if (z && z[0] !== sign.n && (px < -72 || sign.n)) { sign.n = z[0]; sign.t = 3; } sign.t = Math.max(0, sign.t - dt); moo.t = Math.max(0, moo.t - dt); };
  V3.townHud = g => { if (!T.visible || !STR.visible || V3.placeAt(localMe()) !== 'street') return; g.save(); g.textAlign = 'center'; g.lineJoin = 'round';
    if (sign.t > 0) { g.globalAlpha = Math.min(1, sign.t, (3 - sign.t) * 3); g.font = '900 26px Impact, "Arial Narrow", ui-sans-serif, sans-serif'; g.lineWidth = 6; g.strokeStyle = 'rgba(10,6,14,.8)'; g.strokeText(sign.n, 430, 96); g.fillStyle = '#ffe0a0'; g.fillText(sign.n, 430, 96); g.globalAlpha = 1; }
    { const i = cowNear(localMe()); if (i >= 0 && moo.t <= 0 && V3.projW) { const q = COWS[i], p = V3.projW(X(SX) + q[0] * U, 3 * U, Z(SY) + q[1] * U); g.font = 'bold 13px ui-sans-serif, system-ui, sans-serif'; const w = g.measureText(q[4]).width + 14; g.fillStyle = 'rgba(20,14,26,.82)'; g.fillRect(p.x - w / 2, p.y - 13, w, 19); g.fillStyle = '#ffd98a'; g.fillText(q[4], p.x, p.y + 1); } }
    if (moo.t > 0 && V3.projW) { const q = COWS[moo.i], p = V3.projW(X(SX) + q[0] * U, (2.3 + (1.6 - moo.t) * .35 + .4) * U, Z(SY) + q[1] * U); g.globalAlpha = Math.min(1, moo.t * 3); g.font = '900 24px Impact, "Arial Narrow", sans-serif'; g.lineWidth = 5; g.strokeStyle = '#1a1420'; g.strokeText('MOOO!', p.x, p.y); g.fillStyle = '#fff'; g.fillText('MOOO!', p.x, p.y); }
    g.restore(); };
};
V3.townParts = []; V3.townTicks = [];

// ---------- you can't walk on water, except along a jetty
const wet = push0 => (o, r) => { push0(o, r); if (o.x < 3000 || !V3.SM) return; const mr = r / 44, x = V3.SM.mx(o.x), z = V3.SM.mz(o.y); if (Math.abs(x - LK.x) > 32 || Math.abs(z - LK.z) > 58 || !inLake(x, z, mr + .5)) return;
  let best = null; const tryAt = (a, b) => { const d = Math.hypot(a - x, b - z); if (!best || d < best.d) best = { d, x: a, z: b }; };
  for (const [x0, z0, x1, z1] of DECKS) tryAt(cl(x, x0 + mr, x1 - mr), cl(z, z0 + mr, z1 - mr));
  let u = x - LK.x, v = z - LK.z; const l = Math.hypot(u, v) || 1; u /= l; v /= l; let a = l, b = l + 4; for (; inLake(LK.x + u * b, LK.z + v * b, mr + .5) && b < 90;) { a = b; b += 4; } for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (inLake(LK.x + u * m, LK.z + v * m, mr + .5)) a = m; else b = m; } tryAt(LK.x + u * b, LK.z + v * b);
  if (best.d > 1e-4) { o.x = V3.SM.SX + best.x * 44; o.y = V3.SM.SY + best.z * 44 - 12.6; } };
}
