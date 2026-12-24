// SMASHED 3D: High Street, Shepparton. Jared's house, Fusion Tinting's showroom, the GV and its pool tables.
// The buildings are Tyson's own Blender model of the street (street/strip.bin, exported light), lit like the lobby.
// Places are in metres in the model: x runs east along High St, z runs out towards the road.
// In the game a metre is 44 pixels (MU), and the strip sits far off to the side of the lobby at SX, SY (town.js carries on west from here).
{
const U = 2.2, MU = 44, SX = 20000, SY = 6000, FT = 12.6;
const px = m => SX + m * MU, py = m => SY + m * MU - FT;              // where someone whose feet are at x, z stands
const mx = x => (x - SX) / MU, mz = y => (y + FT - SY) / MU;
const A = (x0, z0, x1, z1) => [x0, z0, x1, z1];

// ---------- where you can walk (each box overlaps the next where there's a way through)
const WALK = {
  street: [A(-73, 7.7, 51, 16.8), A(-36.2, 4.7, -9.6, 9), A(-7.6, .6, .1, 9), A(.5, 1.5, 12.4, 9), A(12.6, .4, 15.6, 9), A(15.6, 2.8, 21.4, 9), A(21.3, 4.9, 33.7, 9), A(26.3, 2.2, 28.7, 6), A(33.6, -5.3, 50.4, 9)],
  shopdoor: [A(5.3, -1.6, 7.5, 3.2)], shop: [A(.9, -12.2, 12, .4)],
  gvdoor: [A(-52.6, 1.4, -49.8, 9.4)], gv: [A(-67.5, -15.7, -37.3, 3.2)],
};
const SOLID = [A(.7, 7.2, 6.2, 8.8), A(-18.3, 7.7, -13.7, 9.4),
  A(4.7, -10.7, 8.1, -9.9), A(9.4, -3.9, 10.5, -1.8), A(-56.7, -9.7, -48.3, -3.4),
  A(-65.35, -3.25, -62.45, -1.75), A(-65.35, -9.75, -62.45, -8.25),
  A(-60.7, -12.7, -60, -12), A(-60.7, -1, -60, -.3), A(-45, -12.7, -44.3, -12), A(-45, -1, -44.3, -.3), A(-55, -13.7, -49.2, -13),
  ...[[-61.8, -6.4], [-44, -6.4], [-52.9, -13.3], [-49.4, .2], [-42.4, 1.1], [-39.4, 1.1], [-42.4, -3.9], [-39.4, -7.9], [-42.4, -10.9], [-58.9, 1.3], [-55.4, 1.3]].map(([x, z]) => A(x, z + .1, x + .8, z + .8)),
  A(35, -1.2, 36.6, .2), A(47.4, -3.4, 49, -2)];
const LAMPS = [-66, -44, -22, -4, 18, 40], POSTS = LAMPS.map(x => ({ x, y: 7.2, z: 8, tx: x, tz: 8.6, c: 0xffbe78, i: 2.3 }));   // POSTS: every lamp the two shadow-casting lights can jump to
for (const x of LAMPS) SOLID.push(A(x - .1, 6.3, x + .1, 6.5));
const boxPx = a => ({ x0: px(a[0]), y0: py(a[1]), x1: px(a[2]), y1: py(a[3]) });
const AREAS = Object.values(WALK).flat().map(boxPx), SOLIDS = SOLID.map(boxPx);
const inA = (a, x, z) => x >= a[0] && x <= a[2] && z >= a[1] && z <= a[3];
const HOUSE = { x: 27.5, z: 2.5 }, LOBBY_DOOR = { x: 832, y: 440 };
const TABLES = [{ cx: -63.9, cz: -2.5 }, { cx: -63.9, cz: -9 }];

V3.streetAreas = r => AREAS.map(a => ({ x0: a.x0 + r, y0: a.y0 + r, x1: a.x1 - r, y1: a.y1 - r }));
V3.streetPush = (o, r) => { if (o.x > 3000) for (const s of SOLIDS) pushOutOfBox(o, r, s); };
V3.placeAt = o => { if (!o || o.x < 3000) return 'lobby'; if (o.x > 30000) return V3.kilda.placeAt(o); const x = mx(o.x), z = mz(o.y); return inA(A(.4, -13, 12.4, .75), x, z) ? 'shop' : inA(A(-68, -16, -37, 3.7), x, z) ? 'gv' : 'street'; };
// E at a door (the same answer on either screen)
V3.door = (w, p) => {
  if (!p || !p.alive || w.started || p.dive || p.sit || p.lift || p.leg || NPC_GOTH.carrier === p.id) return null;
  if (p.x > 3000 && V3.kilda) { const d = V3.kilda.door(w, p); if (d) return d; }   // the tram, and doors in St Kilda (kilda.js)
  if (Math.hypot(p.x - LOBBY_DOOR.x, p.y - LOBBY_DOOR.y) < 46) return { label: 'GO OUT', go: q => { q.x = px(HOUSE.x); q.y = py(4.2); q.fx = 0; q.fy = 1; } };
  if (p.x > 3000 && Math.abs(mx(p.x) - HOUSE.x) < 1.1 && mz(p.y) < 3.6 && mz(p.y) > 1.5) return { label: 'GO IN', go: q => { q.x = 790; q.y = 440; q.fx = -1; q.fy = 0; } };
  return null;
};
V3.doorAct = (w, p) => { const d = V3.door(w, p); if (!d) return false; d.go(p); p.vx = p.vy = 0; if (SND.ctx && SND.on) { sTone(0.09, 180, 120, 0.12, 'square'); sNoise(0.1, 700, 1, 0.12, 'lowpass', 200); } return true; };

// ---------- pool: E at a table. Point to aim, pull back for power, let go to shoot (notes from the best pool games: README)
// An 8 ft table, with balls and pockets a seventh bigger than the real thing so you can tell them apart. HX, HZ: the cushions' noses. CG, MG: how far each cushion stops short of a corner / middle pocket.
const R = .03, HX = 1.18, HZ = .585, FELT = .45, CG = .105, MG = .078, CUSH = .045, HOLE = .071;
const COL = ['#f6f2e4', '#ffc400', '#1546e0', '#e01018', '#ff62ae', '#ff5f00', '#0a8f3c', '#7d4220', '#0c0c0e'];   // the set they use on the telly: pink and tan where the old one had purple and maroon, which look like blue and red from across a pub
const rack = t => { t.balls = []; const add = (n, x, z) => t.balls.push({ n, x, z, vx: 0, vz: 0, sunk: false, drop: 0, rx: 0, rz: 0 }); add(0, -HX / 2, 0);
  const o = [1, 9, 2, 10, 8, 3, 11, 5, 12, 4, 6, 14, 7, 13, 15]; let k = 0; for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) add(o[k++], HX / 2 + r * R * 1.755 + (Math.random() - .5) * .0006, (i - r / 2) * R * 2.03 + (Math.random() - .5) * .0006); t.sunk = 0; };
TABLES.forEach(rack);
const POCK = [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]].map(([a, b]) => [a * (HX + .027), b * (HZ + (a ? .027 : .041))]);
const NOSE = []; for (const a of [-1, 1]) for (const b of [-1, 1]) NOSE.push([a * (HX - CG), b * HZ], [a * HX, b * (HZ - CG)], [a * MG, b * HZ]);
const P = V3.pool = { t: null, power: 0, wind: false, ax: 1, az: 0, strike: 0, ptr: null, mode: '', off: 0, last: 0, ff: false, msg: '', msgT: 0, shot: null };
let quiet = false; const tock = v => { if (!quiet && SND.ctx && SND.on && v > .03) sTone(.045, 1700 + Math.random() * 500, 900, Math.min(.22, .03 + v * .1), 'triangle'); };
const rolling = t => t.balls.some(b => !b.sunk && Math.abs(b.vx) + Math.abs(b.vz) > .003);
function physics(t, h) {
  const B = t.balls;
  for (const b of B) { if (b.sunk) continue; b.x += b.vx * h; b.z += b.vz * h; b.rx += b.vx * h / R; b.rz += b.vz * h / R;
    const s = Math.hypot(b.vx, b.vz); if (s > 0) { const n = Math.max(0, s - .26 * h) * (1 - .14 * h); b.vx *= n / s; b.vz *= n / s; if (n < .006) b.vx = b.vz = 0; }
    const ax = Math.abs(b.x), az = Math.abs(b.z), X = HX - R, Zz = HZ - R; if (ax < X - .1 && az < Zz - .02) continue;
    let k = -1; POCK.forEach(([x, z], i) => { if (Math.hypot(b.x - x, b.z - z) < (x ? .0775 : .064)) k = i; });
    if (k < 0 && (ax > HX || az > HZ)) k = POCK.reduce((m, q, i) => Math.hypot(b.x - q[0], b.z - q[1]) < Math.hypot(b.x - POCK[m][0], b.z - POCK[m][1]) ? i : m, 0);   // past the cushions is in
    if (k >= 0) { b.sunk = true; b.drop = .001; b.x = POCK[k][0]; b.z = POCK[k][1]; b.vx = b.vz = 0; if (b.n) t.sunk++; if (t.sh) { if (b.n) { t.sh.n++; t.sh.pots.push(b.n); } else t.sh.off = true; } if (!quiet && SND.ctx && SND.on) { sTone(.18, 210, 85, .22, 'sine'); sNoise(.16, 420, 1, .1, 'lowpass', 160); } continue; }
    if (ax > X && az < HZ - CG) { const q = Math.sign(b.x); b.x = q * X; if (b.vx * q > 0) { tock(Math.abs(b.vx) * .3); b.vx *= -.8; b.vz *= .97; } }
    if (az > Zz && ax > MG && ax < HX - CG) { const q = Math.sign(b.z); b.z = q * Zz; if (b.vz * q > 0) { tock(Math.abs(b.vz) * .3); b.vz *= -.8; b.vx *= .97; } }
    for (const [x, z] of NOSE) { const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d >= R || d < 1e-6) continue; const nx = dx / d, nz = dz / d, v = b.vx * nx + b.vz * nz; b.x = x + nx * R; b.z = z + nz * R; if (v < 0) { b.vx -= 1.7 * v * nx; b.vz -= 1.7 * v * nz; tock(-v * .3); } } }
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], c = B[j]; if (a.sunk || c.sunk || (!a.vx && !a.vz && !c.vx && !c.vz)) continue; const dx = c.x - a.x, dz = c.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * R * R || d2 < 1e-12) continue;
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, o = (2 * R - d) / 2; a.x -= nx * o; a.z -= nz * o; c.x += nx * o; c.z += nz * o; const rv = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz; if (rv > 0) { if (!a.n && t.sh && t.sh.first === null) t.sh.first = c.n; const m = rv * .975; a.vx -= m * nx; a.vz -= m * nz; c.vx += m * nx; c.vz += m * nz; tock(rv); } }
}
const say = (m, s = 2.2) => { P.msg = m; P.msgT = s; };
function poolStep(dt) {
  if (P.strike > 0) { P.strike -= dt; if (P.strike <= 0) { P.strike = 0; const t = P.t, c = t && t.balls[0]; if (c && !c.sunk) { const s = SPEED(P.hit); c.vx = P.ax * s; c.vz = P.az * s; t.sh = { n: 0, off: false, first: null, pots: [], left: P.left ? P.left(t) : 0 }; if (P.started) P.started(t); tock(.5 + P.hit * 1.2); } } }
  if (!P.t) P.ff = false;
  for (const t of TABLES) { if (rolling(t)) { const q = dt * (P.ff && t === P.t ? 3 : 1), n = Math.ceil(q * 1000); for (let s = 0; s < n; s++) physics(t, q / n); }
    for (const b of t.balls) if (b.sunk && b.drop < 1) b.drop = Math.min(1, b.drop + dt * 4);
    if (!rolling(t)) { const c = t.balls[0];
      if (t.sh) { const q = t.sh; t.sh = null; if (P.ended && P.ended(t, q)) { } else if (t === P.t) { if (q.off) say('Cue ball went in. Back it goes.'); else if (q.n > 1) say(q.n + ' in one shot!'); else if (q.n) say('Got one!', 1.5); } }
      if (c.sunk && c.drop >= 1) { let x = -HX / 2; while (t.balls.some(b => b.n && !b.sunk && Math.hypot(b.x - x, b.z) < R * 2.1)) x -= R; Object.assign(c, { sunk: false, drop: 0, x, z: 0 }); }
      if (t.sunk >= 15 && !(P.busy && P.busy(t))) { rack(t); if (t === P.t) say('Cleared the table! Racked up again.', 4); } } }
  P.msgT = Math.max(0, P.msgT - dt); if (P.tick) P.tick(dt * (P.ff ? 3 : 1));
  if (P.t && P.wind && P.mode === 'key') { P.kt = (P.kt || 0) + dt / 1.3; const q = P.kt % 2; P.power = q < 1 ? q : 2 - q; }   // on the keys the power climbs, then comes back down
}
const SPEED = p => .35 + 6.8 * Math.pow(p, 1.5);
V3.poolNear = p => { if (!p || p.x < 3000) return null; const x = mx(p.x), z = mz(p.y); return TABLES.find(t => Math.abs(x - t.cx) < 2.75 && Math.abs(z - t.cz) < 2.05) || null; };
V3.poolTry = () => { if (!P.t && V3.tripAct && V3.tripAct()) return true; if (!P.t && V3.townAct && V3.townAct()) return true; if (P.t) { if (P.leaving && !P.leaving()) return true; P.t = null; P.wind = false; P.strike = 0; return true; } const w = net.role === 'client' ? net.view : world, p = localMe(); if (!w || w.started || !V3.streetReady) return false; const t = V3.poolNear(p); if (!t) return false; P.t = t; P.wind = false; P.power = 0; P.off = 0; P.msgT = 0; if (P.sat) P.sat(t); return true; };
const ready = () => P.t && (!P.mine || P.mine()) && !P.strike && !rolling(P.t) && !P.t.balls[0].sunk;
const setA = a => { P.ax = Math.cos(a); P.az = Math.sin(a); }, getA = () => Math.atan2(P.az, P.ax), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const shoot = () => { if (!P.t || !P.wind) return; P.wind = false; if (!ready() || P.power < .04) { P.power = 0; return; } P.hit = P.power; P.strike = P.stk = .055 + .05 * (1 - P.power); };
const windUp = m => { if (ready()) { P.wind = true; P.mode = m; P.power = 0; P.kt = 0; } };
// aim at the pointer. Shift: the cue only moves a tenth as far. A wheel notch or a fine nudge is kept until you swing well away
const aimAt = (e, fine) => { const q = V3.toHud(e), g = V3.pickAt && V3.pickAt(q.x, q.y, (FELT + R + .3) * MU); if (!g || !ready() || P.wind) return; const c = P.t.balls[0], x = mx(g.x) - P.t.cx - c.x, z = (g.y - SY) / MU - P.t.cz - c.z; if (Math.hypot(x, z) < .04) return;
  const a = Math.atan2(z, x), d = wrap(a - P.last); P.last = a; if (fine) { P.off = wrap(getA() + d * .1 - a); } else P.off *= Math.max(0, 1 - Math.abs(d) * 5); setA(a + P.off); };
const nudge = d => { if (!ready() || P.wind) return; P.off += d; setA(getA() + d); };
// how far back you've pulled, along the cue as it looks on screen
const pull = e => { const c = P.t.balls[0], y = .3 + FELT + R, at = (x, z) => V3.projW(X0() + (P.t.cx + x) * 2.2, y * 2.2, Z0() + (P.t.cz + z) * 2.2), a = at(c.x, c.z), b = at(c.x + P.ax * .2, c.z + P.az * .2), l = Math.hypot(b.x - a.x, b.y - a.y) || 1, q = V3.toHud(e); P.power = Math.max(0, Math.min(1, -((q.x - P.px) * (b.x - a.x) + (q.y - P.py) * (b.y - a.y)) / l / 165)); };
const X0 = () => V3.streetGroup.position.x, Z0 = () => V3.streetGroup.position.z;
// a phone's two strips: pull the left one down for power, slide the right one for fine aim
const strips = () => { const l = V3.toHud({ clientX: 0, clientY: 0 }).x, rr = V3.toHud({ clientX: innerWidth, clientY: 0 }).x; return { pw: { x: Math.max(l + 34, -70), y: 130, w: 46, h: 270 }, fa: { x: Math.min(rr - 80, 884), y: 150, w: 46, h: 250 } }; };
P.strips = strips;
const inR = (q, b, m = 14) => q.x > b.x - m && q.x < b.x + b.w + m && q.y > b.y - m && q.y < b.y + b.h + m;
const onGame = e => P.t && e.target && e.target.id === 'game';
addEventListener('pointerdown', e => { if (!onGame(e)) return; const q = V3.toHud(e); e.stopImmediatePropagation(); e.preventDefault(); if (P.ptr !== null) return; P.overBtn = null; if (P.btn && P.btn.some(b => { if (inR(q, b, 2)) { b.f(); return true; } })) return;
  if (e.pointerType !== 'mouse') touchSeen = true; P.ptr = e.pointerId; try { e.target.setPointerCapture(e.pointerId); } catch (_) {} P.px = q.x; P.py = q.y; P.grab = '';
  if (rolling(P.t) || (P.theirs && P.theirs())) { P.ff = true; return; }
  if (P.down && P.down(q, e)) return;
  if (e.pointerType === 'mouse') { if (e.button === 0) { P.grab = 'pull'; windUp('pull'); } return; }
  const s = strips(); if (inR(q, s.pw)) { P.grab = 'bar'; windUp('bar'); } else if (inR(q, s.fa)) P.grab = 'fine'; else { P.grab = 'aim'; aimAt(e); } }, true);
addEventListener('pointermove', e => { if (!onGame(e)) return; e.stopImmediatePropagation(); const mine = P.ptr === e.pointerId, q = V3.toHud(e); P.mouse = q; if (P.move && P.move(q, e, mine)) return;
  if (mine && P.wind && P.grab === 'pull') pull(e); else if (mine && P.wind && P.grab === 'bar') P.power = Math.max(0, Math.min(1, (q.y - P.py) / 200)); else if (mine && P.grab === 'fine') { nudge((q.y - P.py) * .0009); P.py = q.y; } else if (e.pointerType === 'mouse' || (mine && P.grab === 'aim')) aimAt(e, e.shiftKey); }, true);
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (P.ptr !== e.pointerId) return; P.ptr = null; P.ff = false; if (!P.t) return; e.stopImmediatePropagation(); if (P.up) P.up(e); if (P.wind && P.mode !== 'key' && P.mode !== 'ai') { if (k === 'pointerup') shoot(); else P.wind = false; } P.grab = ''; }, true);
addEventListener('wheel', e => { if (P.t && e.target && e.target.id === 'game') { e.preventDefault(); nudge(Math.sign(e.deltaY) * .0022); } }, { capture: true, passive: false });
addEventListener('keydown', e => { if (!P.t || (e.target.closest && e.target.closest('input, select, textarea'))) return; const k = e.key.toLowerCase(); if (k === 'tab' || k === 'f5' || k === 'x' || k === 'shift' || e.ctrlKey || e.metaKey) return; e.stopImmediatePropagation(); e.preventDefault();
  if (k === 'escape' && P.wind) { P.wind = false; P.power = 0; } else if (k === 'e' || k === 'escape') { if (!e.repeat) V3.poolTry(); } else if (k === 'r') { if (!e.repeat && !(P.busy && P.busy(P.t))) rack(P.t); } else if (P.key && P.key(k, e)) { } else if (k === ' ' || k === 'f') { if (!e.repeat) { if (rolling(P.t) || (P.theirs && P.theirs())) P.ff = true; else windUp('key'); } } else if (k === 'a' || k === 'arrowleft' || k === 'd' || k === 'arrowright') nudge((k === 'a' || k === 'arrowleft' ? -1 : 1) * (e.shiftKey ? .002 : .015)); }, true);
addEventListener('keyup', e => { if (P.t && (e.key === ' ' || e.key.toLowerCase() === 'f')) { P.ff = false; if (P.mode === 'key') shoot(); } }, true);
// clicked away with the cue drawn back, or a key down: let go of it, or you'd come back unable to aim
addEventListener('blur', () => { P.ptr = null; P.ff = false; P.grab = ''; if (P.wind && P.mode !== 'ai') { P.wind = false; P.power = 0; } });
P.kit = { R, HX, HZ, POCK, FELT, COL, TABLES, MU, SX, SY, rack, physics, rolling, say, setA, getA, wrap, SPEED, mx, mz, hush: v => { quiet = v; }, at: (t, x, z) => V3.projW(X0() + (t.cx + x) * 2.2, (.3 + FELT + R) * 2.2, Z0() + (t.cz + z) * 2.2), pick: q => { const g = V3.pickAt && V3.pickAt(q.x, q.y, (FELT + R + .3) * MU); return g && { x: mx(g.x) - P.t.cx, z: (g.y - SY) / MU - P.t.cz }; } };

// ---------- building it, once the lobby's up
V3.buildStreet = async K => {
  const { THREE, root, M, box, cyl, beam, add, group, faceT, cv, tex, rnd, speck, m, X, Z, V, LOB, S } = K, loc = V3.streetBase || 'street/';
  const [man, bin] = await Promise.all([fetch(loc + 'strip.json').then(r => r.json()), fetch(loc + 'strip.bin').then(r => r.arrayBuffer())]);
  const ids = [...new Set(man.mats.map(q => q.t).filter(Boolean))], T3 = {};
  await Promise.all(ids.map(id => new Promise(ok => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.encoding = THREE.sRGBEncoding; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.magFilter = /FUSION|sign|lab|notice/.test(id) ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; T3[id] = t; ok(); }; i.onerror = ok; i.src = loc + id + '.webp'; })));
  // the same chunky pixel grain as the lobby's walls, over the model's plain colours
  const grain = (q, k, ad) => { q.onBeforeCompile = s => { V3.addCut(s, q); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;float hh(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}').replace('#include <color_fragment>', `#include <color_fragment>
{vec3 g=vWP+vec3(.013);float f=clamp(1.6-length(fwidth(vWP))*14.,0.,1.);float a=hh(floor(g*20.))-.5,b=hh(floor(g*vec3(5.,10.,5.))+7.)-.5,c=hh(floor(g*1.3)+3.)-.5;diffuseColor.rgb*=1.+(a*.8*f+b*.4*f+c*.2)*${k.toFixed(2)};${ad || ''}}`); }; q.customProgramCacheKey = () => (q.userData.noCut ? 'n' : 'c') + (q.userData.peek ? 'p' : '') + 'grain' + k + (ad || ''); return q; };
  const tint = { Mat_Brick: [.62, .5, .38], Mat_WallBrick: [.75, .7, .62], Mat_BrickPaintedOrange: [.86, .24, .03], Mat_Floor: [.33, .32, .31], BobJane_Wall: [.42, .33, .23], BobJane_NavyBand: [.02, .1, .1], BobJane_RedStripe: [.8, .26, .03], BobJane_Roof: [.09, .08, .1], GVI_WallExt: [.36, .34, .33], GV_Render: [.2, .19, .2], NextDoor_SideWall: [.34, .3, .26], NextDoor_Fascia: [.5, .43, .32], NextDoor_Sage: [.2, .33, .22], asphalt: [.62, .6, .68], gravel: [1.35, 1.22, 1.12], Median: [.34, .18, .13], GVI_M_BarCarpet: [.62, .44, .48], GVI_M_PoolFelt: [.7, 3.4, 1.9], GVI_M_StoneTop: [.5, .47, .44], GVI_M_WallCream: [.8, .66, .48], GVI_M_Mosaic: [1.1, 1, .95], GVI_M_TimberDark: [1.5, 1.2, 1] };
  const glowM = { GV_Glass: [1, .56, .2, 1.5], NextDoor_Glass: [1, .72, .36, 1.7], BobJane_Glass: [.5, .8, 1, .7], Mat_LEDStrip: [1, .35, .02, 2.6], Mat_PendantGlow: [1, .82, .5, 3], Mat_WhiteText: [1, .97, .9, 1.5], GVI_M_LEDWarm: [1, .75, .4, 2.6], GVI_M_GoldLetter: [1, .66, .22, 1.7], Mat_TrackBulb: [1, .9, .7, 2.6], GV_BalconyWhite: [1, .85, .65, .06] };
  const mats = man.mats.map(q => { const k = Object.keys(tint).find(k => q.n.startsWith(k)), c = k ? tint[k] : q.c, o = { roughness: /BlackGloss/.test(q.n) ? .75 : Math.max(.32, q.r), metalness: Math.min(.35, q.m) }; if (q.t && T3[q.t]) o.map = T3[q.t];
    if (q.b) { o.transparent = true; o.opacity = q.c[3]; if (o.map) o.alphaTest = .04; else o.depthWrite = false; }
    const mt = M(o); mt.color.setRGB(c[0], c[1], c[2]); const g = glowM[q.n];
    if (g) { mt.emissive.setRGB(g[0], g[1], g[2]); mt.emissiveIntensity = g[3]; if (o.map) mt.emissiveMap = o.map; }
    else if (q.e[0] + q.e[1] + q.e[2] > 0) { mt.emissive.setRGB(...q.e); mt.emissiveIntensity = /BlueTile/.test(q.n) ? 1.1 : /Fridge|TVScreen/.test(q.n) ? .9 : /LogoFinal/.test(q.n) ? 2.2 : /Bottle|Beer/.test(q.n) ? 1.5 : 1; if (o.map) mt.emissiveMap = o.map; }
    if (/Mural/.test(q.n)) { mt.emissive.setRGB(1, 1, 1); mt.emissiveMap = o.map; mt.emissiveIntensity = .16; }
    mt.name = q.n; if (!q.b && !/FUSION|sign|Lab|TV|Mural|Text|Glow/.test(q.n + (q.t || ''))) grain(mt, /Body|HX_|Chrome|Glass|Paint/.test(q.n) ? .12 : q.t ? .16 : .34, /BarCarpet/.test(q.n) ? 'diffuseColor.rgb+=vec3(.05,.012,.024);' : ''); return mt; });
  const STR = new THREE.Group(); STR.position.set(X(SX), 0, Z(SY)); STR.scale.setScalar(U); STR.visible = false; root.add(STR); V3.streetGroup = STR;
  const G = {}, noCast = /ground|back/, lampIx = [], tableLamps = [];
  for (const g in man.groups) { const o = G[g] = new THREE.Group(); STR.add(o); for (const q of man.groups[g]) { const n = q.v, P0 = new Uint16Array(bin, q.p, n * 3), N0 = new Int8Array(bin, q.n, n * 4), ps = new Float32Array(n * 3), ns = new Float32Array(n * 3), mt = mats[q.m];
      const road = /asphalt/.test(mt.name), line = /RoadLine/.test(mt.name);
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { ps[i * 3 + k] = P0[i * 3 + k] / 65535 * q.s[k] + q.mn[k]; ns[i * 3 + k] = N0[i * 4 + k] / 127; } if (g === 'ground') ps[i * 3 + 1] = line ? -.392 : road ? -.412 : Math.max(-.41, ps[i * 3 + 1]); if (g === 'ute' || g === 'vette') ps[i * 3 + 1] += .2; }
      let IX = q.w === 2 ? new Uint16Array(bin, q.x, q.i) : new Uint32Array(bin, q.x, q.i);
      if (g === 'gvin' && /PoolFelt|TimberMid|BlackGloss|LEDWarm/.test(mt.name)) { const keep = [], lamp = []; for (let i = 0; i < IX.length; i += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const v = IX[i + k] * 3; x += ps[v] / 3; y += ps[v + 1] / 3; z += ps[v + 2] / 3; } const t = TABLES.find(t => Math.abs(x - t.cx) < 1.45 && Math.abs(z - t.cz) < .85); (!t || y < .42 || (y > .56 && y < 1.6) ? keep : y > 1.6 ? lamp : []).push(IX[i], IX[i + 1], IX[i + 2]); } IX = new Uint32Array(keep); if (lamp.length) lampIx.push([o, ps, ns, mt, new Uint32Array(lamp)]); }
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(ps, 3)); b.setAttribute('normal', new THREE.BufferAttribute(ns, 3)); if (q.u >= 0) b.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, q.u, n * 2), 2)); else if (mt.map) b.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      b.setIndex(new THREE.BufferAttribute(IX, 1)); const e = new THREE.Mesh(b, mt); e.castShadow = !noCast.test(g) && !mt.transparent; e.receiveShadow = true; o.add(e); } }

  // the cars stay whole when the camera's behind them: only buildings are cut away
  { const own = new Set(), oth = new Set(); for (const g in man.groups) for (const q of man.groups[g]) (g === 'ute' || g === 'vette' ? own : oth).add(q.m); for (const g of ['ute', 'vette']) G[g].children.forEach((o, i) => { const k = man.groups[g][i].m; if (oth.has(k)) { const f = o.material.onBeforeCompile, key = o.material.customProgramCacheKey; o.material = o.material.clone(); o.material.onBeforeCompile = f; o.material.customProgramCacheKey = key; } o.material.userData.noCut = true; }); }

  // ---------- what the model doesn't have, in metres
  const EX = G.extra = new THREE.Group(); STR.add(EX); const y0 = -.4;
  const bx = (w, h, d, mt, x, y, z, p = EX) => { const o = box(w, h, d, mt, x, y, z, p); return o; };
  const flat = (w, h, t, x, y, z, k, p = EX) => { const q = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05 }); q.color.setRGB(k, k, k); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), q); o.position.set(x, y, z); p.add(o); return o; };
  const words = (t, w, h, fs, bg, fg, st) => faceT(w, h, (g, W, H) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } g.font = `900 ${fs}px Impact,"Arial Narrow",ui-sans-serif,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (st) { g.lineWidth = 4; g.strokeStyle = st; g.strokeText(t, W / 2, H / 2 + 1); } g.fillStyle = fg; g.fillText(t, W / 2, H / 2 + 1); });
  const dirt = grain(M({ roughness: .95 }), .5); dirt.color.setRGB(.05, .062, .042); const gp = new THREE.Mesh(new THREE.PlaneGeometry(420, 260), dirt); gp.rotation.x = -Math.PI / 2; gp.position.set(-10, -.45, -60); gp.receiveShadow = true; EX.add(gp);
  // street lights
  const pole = grain(M({ color: 0x3a3f46, metalness: .3, roughness: .5 }), .2), lens = new THREE.MeshBasicMaterial(); lens.color.setRGB(4, 2.7, 1.3); const coneM = K.cone.material;
  for (const x of LAMPS) { bx(.14, 7.4, .14, pole, x, 3.3, 6.4); bx(.34, .5, .34, pole, x, -.15, 6.4); bx(.1, .1, 1.7, pole, x, 6.95, 7.2); bx(.42, .12, .7, pole, x, 6.93, 8); const l = new THREE.Mesh(new THREE.BoxGeometry(.32, .06, .55), lens); l.position.set(x, 6.84, 8); EX.add(l); const c = new THREE.Mesh(new THREE.CylinderGeometry(.25, 3.1, 7.1, 28, 1, true), coneM); c.position.set(x, 3.3, 8); EX.add(c); }
  // Jared's place, in the empty lot
  { const h = new THREE.Group(); h.position.set(27.5, y0, 0); EX.add(h); const wb = tex(cv(64, 64, (g, w, q) => { g.fillStyle = '#c9b79a'; g.fillRect(0, 0, w, q); for (let y = 0; y < q; y += 8) { g.fillStyle = 'rgba(60,34,20,.55)'; g.fillRect(0, y + 7, w, 1); g.fillStyle = 'rgba(255,244,220,.35)'; g.fillRect(0, y, w, 1); } speck(g, w, q, 420, .22); })), wall = (w, q) => { const t = wb.clone(); t.needsUpdate = true; t.repeat.set(w / 1.5, q / 1.5); return M({ map: t, roughness: .85 }); };
    const tin = M({ map: tex(cv(32, 32, (g, w, q) => { g.fillStyle = '#7c2f22'; g.fillRect(0, 0, w, q); for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, 0, 1, q); g.fillStyle = 'rgba(255,200,170,.2)'; g.fillRect(x + 2, 0, 1, q); } speck(g, w, q, 160, .3); }), 8, 2), roughness: .6, metalness: .1 }), br = grain(M({ color: 0x7a4030 }), .4), trim = grain(M({ color: 0xe6dcc6 }), .16);
    bx(10.4, .5, 9.4, br, 0, .1, -5, h); bx(10, 2.9, 9, wall(10, 2.9), 0, 1.8, -5, h);
    for (const s of [-1, 1]) { const r = bx(10.9, .12, 5.6, tin, 0, 4.2, -5 + s * 2.45, h); r.rotation.x = s * .48; } const gb = new THREE.Shape([[-4.5, 0], [4.5, 0], [0, 2.3]].map(p => new THREE.Vector2(...p))); for (const x of [-5, 5]) { const o = add(new THREE.ShapeGeometry(gb), M({ map: wb, side: THREE.DoubleSide, roughness: .85 }), x, 3.2, -5, h); o.rotation.y = Math.PI / 2; }
    bx(10.6, .12, 2.6, tin, 0, 3.02, .55, h).rotation.x = .1; bx(10.4, .3, 2.2, br, 0, .12, .6, h); for (const x of [-5, -2.1, 2.1, 5]) bx(.14, 2.75, .14, trim, x, 1.55, 1.6, h); bx(2.4, .16, .8, br, 0, .06, 2, h);
    for (const x of [-3.55, 3.55]) { bx(2.8, .08, .08, trim, x, 1.1, 1.6, h); for (let i = 0; i < 9; i++) bx(.06, .8, .06, trim, x - 1.2 + i * .3, .7, 1.6, h); }
    const win = faceT(48, 40, (g, w, q) => { const k = g.createLinearGradient(0, 0, 0, q); k.addColorStop(0, '#ffcf7a'); k.addColorStop(1, '#ff9a48'); g.fillStyle = k; g.fillRect(0, 0, w, q); g.fillStyle = 'rgba(150,40,30,.75)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(15, 0); g.lineTo(6, q); g.lineTo(0, q); g.moveTo(w, 0); g.lineTo(w - 15, 0); g.lineTo(w - 6, q); g.lineTo(w, q); g.fill(); g.fillStyle = '#2a1a12'; g.fillRect(w / 2 - 1, 0, 2, q); g.fillRect(0, q / 2 - 1, w, 2); });
    for (const x of [-3.1, 3.1]) { bx(2.05, 1.65, .1, trim, x, 1.75, -.46, h); flat(1.85, 1.45, win, x, 1.75, -.4, 1.7, h); }
    bx(1.3, 2.35, .1, trim, 0, 1.45, -.46, h); bx(1.08, 2.1, .1, grain(M({ color: 0x9c2230, roughness: .5 }), .2), 0, 1.4, -.42, h); add(new THREE.SphereGeometry(.05, 10, 8), m.steel, .4, 1.35, -.33, h); flat(.5, .5, faceT(16, 16, g => { g.fillStyle = '#ffd48a'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#4a1016'; g.fillRect(7, 0, 2, 16); g.fillRect(0, 7, 16, 2); }), 0, 2.05, -.36, 1.5, h);
    const pl = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), lens); pl.position.set(0, 2.72, .5); h.add(pl);
    { const n = flat(3.2, .72, words('SMASHED', 200, 44, 34, null, '#ffb3d0', '#ff2f7d'), 0, 3.55, 1.95, 2.2, h); V3.houseNeon = n.material; }
    for (let i = 0; i < 26; i++) { const x = -6 + i * .48; if (Math.abs(x) < 1.1) continue; bx(.1, .95, .05, trim, x, .45, 4.75, h); } for (const x of [-3.6, 3.6]) for (const y of [.25, .7]) bx(4.9, .07, .05, trim, x, y, 4.7, h);
    bx(.12, 1.1, .12, trim, 1.7, .5, 4.95, h); bx(.42, .32, .5, grain(M({ color: 0x1d2430 }), .2), 1.7, 1.2, 4.95, h); const path = bx(1.7, .04, 3, grain(M({ color: 0x8a8076 }), .4), 0, .02, 3.3, h); path.castShadow = false;
    const lawn = grain(M({ color: 0x3f5a2a, roughness: 1 }), .7); for (const x of [-3.6, 3.6]) { const o = bx(5.2, .05, 3, lawn, x, .01, 3.2, h); o.castShadow = false; } }
  // the shops either side
  flat(4.4, .62, words('MILK BAR', 176, 28, 25, '#1f5a43', '#ffe9b8'), 18.35, 3.1, 4.63, 1.5);
  flat(2.4, 1.6, faceT(72, 48, (g, w, q) => { g.fillStyle = '#ffc873'; g.fillRect(0, 0, w, q); g.fillStyle = '#7a4a20'; for (const y of [15, 31, 46]) g.fillRect(0, y, w, 2); const c = ['#d9302c', '#2d7fd0', '#f3e24a', '#3aa655', '#f58ac0', '#ffffff']; for (const y of [15, 31, 46]) for (let x = 1; x < w; x += 5) { const h = 5 + rnd() * 7 | 0; g.fillStyle = c[rnd() * 6 | 0]; g.fillRect(x, y - h, 4, h); } }), 17.7, 1.45, 2.24, 1.25);
  flat(9, .74, words('TYRES + WHEELS', 330, 27, 24, null, '#ffb14a'), 42, 3.4, -6.08, 1.9);
  { const ty = grain(M({ color: 0x17171a, roughness: .9 }), .3); for (const [x, z, n] of [[35.4, -.5, 5], [36.2, -.7, 3], [48.2, -2.7, 6], [47.7, -3, 4]]) for (let i = 0; i < n; i++) { const o = add(new THREE.TorusGeometry(.27, .12, 10, 20), ty, x, y0 + .12 + i * .23, z, EX); o.rotation.x = Math.PI / 2; } }
  // town behind: dark blocks with a few lights on, and gum trees
  const blk = (c) => { const e = tex(cv(64, 32, (g, w, q) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, q); for (let x = 4; x < w; x += 10) for (let y = 6; y < q; y += 12) if (rnd() < .42) { g.fillStyle = ['#ffb45a', '#ffd9a0', '#8fb8ff'][rnd() * 3 | 0]; g.fillRect(x, y, 4, 5); } }), 1, 1); return grain(M({ color: c, emissive: 0xffffff, emissiveMap: e, emissiveIntensity: .9 }), .3); };
  const bm = [blk(0x4a3a42), blk(0x5a463c), blk(0x3c4150)]; for (let i = 0, x = -72; x < 120; i++) { const w = 9 + rnd() * 15, h = 4 + rnd() * 6, d = 10 + rnd() * 8, z = x > -9 && x < 34 ? -34 - rnd() * 14 : -60 - rnd() * 14; const o = bx(w, h, d, bm[i % 3], x + w / 2, h / 2 - .5, z); o.castShadow = false; x += w + 1 + rnd() * 5; }
  const gum = [0, 1].map(k => { const t = new THREE.CanvasTexture(cv(96, 128, (g, w, q) => { g.fillStyle = '#8d8578'; for (let y = q; y > 40; y--) { const x = 46 + Math.sin(y * .06 + k * 2) * 4; g.fillRect(x | 0, y, y > 90 ? 6 : 4, 1); } for (let y = 80; y > 44; y--) { g.fillRect(48 + (80 - y) * .55 | 0, y, 3, 1); g.fillRect(44 - (78 - y) * .6 | 0, y, 3, 1); } for (let i = 0; i < 1500; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()), [cx, cy, rx, ry] = [[48, 26, 28, 20], [26, 42, 19, 13], [70, 44, 19, 13], [48, 48, 26, 10]][i % 4], x = cx + Math.cos(a) * r * rx, y = cy + Math.sin(a) * r * ry; const l = .55 - (y - cy) / ry * .25 + rnd() * .3; g.fillStyle = `rgb(${70 * l + 14 | 0},${96 * l + 18 | 0},${56 * l + 14 | 0})`; g.fillRect(x | 0, y | 0, 2 + rnd() * 3 | 0, 2); } })); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.NearestFilter; return new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide }); });
  const tg = new THREE.PlaneGeometry(1, 1); tg.translate(0, .5, 0); const tree = (x, z, h, k) => { const o = new THREE.Mesh(tg, gum[k & 1]); o.scale.set(h * .75, h, 1); o.position.set(x, -.45, z); o.castShadow = true; o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: gum[k & 1].map, alphaTest: .5, side: THREE.DoubleSide }); EX.add(o); };
  [[22.6, -11.5, 9], [32.4, -13, 10.5], [27, -17, 12], [54, -9, 9], [60, -2, 10], [66, -13, 12], [14, -24, 9], [-4, -26, 10], [-9, -22, 8], [-2, -40, 11], [38, -46, 12], [10, -52, 12]].forEach(([x, z, h], i) => tree(x, z, h, i));
  // the showroom telly: Jared on the box
  { const c = cv(96, 54, () => {}), g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; const q = new THREE.MeshBasicMaterial({ map: t }); q.color.setRGB(1.7, 1.7, 1.7); const o = new THREE.Mesh(new THREE.PlaneGeometry(1.22, .69), q); o.position.set(11.93, 1.06, -2.67); o.rotation.y = -Math.PI / 2; G.shopin.add(o); let last = 0;
    V3.telly = now => { if (now - last < .12) return; last = now; const im = IMG.juicy && IMG.juicy.side_run, f = im && im[Math.floor(now * 9) % im.length]; g.imageSmoothingEnabled = false; g.fillStyle = '#e8743a'; g.fillRect(0, 0, 96, 54); g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(66, 28, 13, 0, 7); g.fill(); g.fillStyle = '#5b2a55'; for (let x = -(now * 9 % 22); x < 96; x += 22) g.fillRect(x, 26 - (x * 13 % 7 + 7) % 7, 15, 20); g.fillStyle = '#2a1a2e'; g.fillRect(0, 42, 96, 12); g.fillStyle = '#ffe7b0'; for (let x = -(now * 40 % 16); x < 96; x += 16) g.fillRect(x, 47, 8, 2); if (f && f.naturalWidth) g.drawImage(f, 24, 6, 40 * f.naturalWidth / f.naturalHeight, 40); t.needsUpdate = true; }; }
  // GV: festoon lights and a rug of light over the bar, the pool balls and the cue
  let fest; const GI = G.gvin; flat(4.3, .24, words('GOULBURN GOLD  ·  MOOROOPNA MIST  ·  SHEPP DRAUGHT', 430, 24, 17, null, '#ffcf70'), -52.55, 2.5, -5.36, 1.7, GI); { const bulb = lens.clone(); bulb.color.setRGB(3.2, 2, .9); const bg = new THREE.SphereGeometry(.055, 8, 6), im = new THREE.InstancedMesh(bg, bulb, 72), q = new THREE.Matrix4(); let n = 0; for (let l = 0; l < 4; l++) for (let i = 0; i < 18; i++) { const f = i / 17; q.makeTranslation(-60 + f * 15.5, 3.15 - Math.sin(f * Math.PI) * .42, -11.6 + l * 3.5); im.setMatrixAt(n++, q); } GI.add(im); fest = im; }
  // the pub's front wall, from the inside: you only see it looking out
  { const g = G.gvs = new THREE.Group(); STR.add(g); const w = 31, h = 3.3, W = 620, H = 66, draw = lit => faceT(W, H, g => { g.fillStyle = lit ? '#000' : '#a89070'; g.fillRect(0, 0, W, H); if (!lit) { for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '40,24,14' : '255,236,200'},.08)`; g.fillRect(rnd() * W | 0, rnd() * H | 0, 3, 1); } g.fillStyle = '#4a2a18'; g.fillRect(0, 44, W, 22); g.fillStyle = '#6a3e22'; for (let x = 2; x < W; x += 14) g.fillRect(x, 47, 11, 16); g.fillStyle = '#8a5a30'; g.fillRect(0, 43, W, 2); g.fillRect(0, 0, W, 3); }
      for (let i = 0; i < 9; i++) { const x = 22 + i * 66, d = i === 4; if (!lit) { g.fillStyle = '#3a1f12'; g.fillRect(x - 3, d ? 9 : 8, d ? 54 : 42, d ? 57 : 33); } const k = g.createLinearGradient(0, 8, 0, d ? 64 : 40); k.addColorStop(0, '#3a2c66'); k.addColorStop(.7, '#8a4a6a'); k.addColorStop(1, '#c8703a'); g.fillStyle = k; g.fillRect(x, 11, d ? 48 : 36, d ? 54 : 27); g.fillStyle = lit ? '#000' : '#3a1f12'; g.fillRect(x + (d ? 23 : 17), 11, 2, d ? 54 : 27); g.fillRect(x, 23, d ? 48 : 36, 2); } });
    const q = M({ map: draw(false), emissive: 0xffffff, emissiveMap: draw(true), emissiveIntensity: .9, roughness: .8 }), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), q); o.position.set(-52.5, -.35 + h / 2, 3.55); o.rotation.y = Math.PI; o.receiveShadow = true; g.add(o);
    for (const [x, t, bg, fg] of [[-61, 'MEAT RAFFLE FRIDAY', '#7a1a1a', '#ffe9b8'], [-44.6, 'PARMA + POT', '#1f4a3a', '#ffe14a']]) { const o = flat(3.4, .6, words(t, 190, 34, 21, bg, fg), x, 2.55, 3.5, 1.1, g); o.rotation.y = Math.PI; } }
  // the balls: a number on both sides, a wide band on the bigs, and a second set in plain reds and yellows
  const ballT = (n, plain) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), big = n > 8, col = plain && n && n !== 8 ? (big ? '#ffd000' : '#e0121c') : COL[big ? n - 8 : n]; g.fillStyle = big && !plain ? COL[0] : col; g.fillRect(0, 0, 256, 128); if (big && !plain) { g.fillStyle = col; g.fillRect(0, 40, 256, 48); } if (n && (!plain || n === 8)) for (const x of [64, 192]) { g.fillStyle = '#fffdf4'; g.beginPath(); g.ellipse(x, 64, 21, 21, 0, 0, 7); g.fill(); g.fillStyle = '#101014'; g.font = '900 ' + (n > 9 ? 25 : 32) + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, 66); } if (!n) { g.fillStyle = '#d01818'; for (const x of [64, 192]) { g.beginPath(); g.arc(x, 64, 5, 0, 7); g.fill(); } } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
  const ballM = [0, 1].map(pl => [...Array(16)].map((_, n) => { const t = ballT(n, pl); return M({ map: t, color: 0xc4c4c4, roughness: .3, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: n === 8 ? .02 : .05 }); }));
  for (const [o, ps, ns, mt, ix] of lampIx) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(ps, 3)); b.setAttribute('normal', new THREE.BufferAttribute(ns, 3)); if (mt.map) b.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ps.length / 3 * 2), 2)); b.setIndex(new THREE.BufferAttribute(ix, 1)); const e = new THREE.Mesh(b, mt); o.add(e); tableLamps.push(e); }
  { const bw = HX + CUSH, bd = HZ + CUSH, rim = []; for (let i = 0; i < 1440; i++) { const a = i / 1440 * 2 * Math.PI, c = Math.cos(a), n = Math.sin(a); let d = Math.min(bw / Math.max(1e-6, Math.abs(c)), bd / Math.max(1e-6, Math.abs(n))); for (const [x, z] of POCK) { const t = x * c + z * n, h = x * x + z * z - t * t; if (t > 0 && h < HOLE * HOLE) d = Math.max(d, t + Math.sqrt(HOLE * HOLE - h)); } rim.push(new THREE.Vector2(c * d, n * d)); }
    const lay = (sh, h) => { const q = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 6 }); q.rotateX(Math.PI / 2); q.translate(0, h, 0); return q; };
    const fr = new THREE.Shape(), ow = bw + .125, od = bd + .125, c = .05; fr.moveTo(-ow + c, -od); fr.lineTo(ow - c, -od); fr.quadraticCurveTo(ow, -od, ow, -od + c); fr.lineTo(ow, od - c); fr.quadraticCurveTo(ow, od, ow - c, od); fr.lineTo(-ow + c, od); fr.quadraticCurveTo(-ow, od, -ow, od - c); fr.lineTo(-ow, -od + c); fr.quadraticCurveTo(-ow, -od, -ow + c, -od); fr.holes.push(new THREE.Path(rim));
    const cu = pts => { const q = new THREE.Shape(); pts.forEach(([x, z], i) => i ? q.lineTo(x, z) : q.moveTo(x, z)); return lay(q, .036); }, cush = [], e = CUSH;
    for (const b of [-1, 1]) { for (const a of [-1, 1]) cush.push(cu([[a * MG, b * HZ], [a * (HX - CG), b * HZ], [a * (HX - CG + e), b * (HZ + e)], [a * (MG - .012), b * (HZ + e)]])); cush.push(cu([[b * HX, -(HZ - CG)], [b * HX, HZ - CG], [b * (HX + e), HZ - CG + e], [b * (HX + e), -(HZ - CG + e)]])); }
    const wood = grain(M({ color: 0x7c3a1a, roughness: .5 }), .3), felt = grain(M({ color: 0x0f5238, roughness: 1 }), .1), nose = grain(M({ color: 0x176a48, roughness: .95, side: THREE.DoubleSide }), .16), hole = new THREE.MeshBasicMaterial({ color: 0x030204 }), brass = M({ color: 0xc89a3c, metalness: .35, roughness: .3 }), dot = new THREE.MeshBasicMaterial({ color: 0xf4e7c4 });
    const fG = lay(fr, .058), pG = new THREE.CircleGeometry(HOLE + .001, 28), kG = (a, l) => new THREE.RingGeometry(HOLE - .002, HOLE + .012, 24, 1, a, l), dG = new THREE.CircleGeometry(.0085, 10);
    for (const t of TABLES) { const T = new THREE.Group(); T.position.set(t.cx, FELT, t.cz); GI.add(T); const put = (g, mt, x, y, z, flat) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); if (flat) o.rotation.x = -Math.PI / 2; o.receiveShadow = true; T.add(o); return o; };
      put(new THREE.PlaneGeometry(bw * 2 + .1, bd * 2 + .1), felt, 0, 0, 0, 1); put(fG, wood, 0, -.004, 0).castShadow = true; for (const q of cush) put(q, nose, 0, .001, 0).castShadow = true;
      for (const [x, z] of POCK) { put(pG, hole, x, .0014, z, 1); const a = Math.atan2(-z, x ? x * HZ / HX : 0), w = x ? 1.95 : 1.3; put(kG((x ? Math.atan2(-Math.sign(z), Math.sign(x)) : a) - w, w * 2), brass, x, .0552, z, 1); }
      for (const b of [-1, 1]) { for (const f of [-.75, -.5, -.25, .25, .5, .75]) put(dG, dot, f * HX, .0555, b * (bd + .06), 1); for (const f of [-.5, 0, .5]) put(dG, dot, b * (bw + .06), .0555, f * HZ, 1); } } }
  const bgG = new THREE.SphereGeometry(R, 22, 16); for (const t of TABLES) t.mesh = t.balls.map(b => { const o = new THREE.Mesh(bgG, ballM[0][b.n]); o.userData.p = [0, 0]; o.castShadow = true; GI.add(o); return o; });
  const cue = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(.0075, .016, 1.45, 12), M({ color: 0xd8a860, roughness: .35 })), b = new THREE.Mesh(new THREE.CylinderGeometry(.0165, .0185, .4, 12), M({ color: 0x3a1810, roughness: .3 })), t = new THREE.Mesh(new THREE.CylinderGeometry(.0078, .0078, .02, 10), M({ color: 0x2f6fd0 })); for (const [o, x] of [[c, -.735], [b, -1.3], [t, 0]]) { o.rotation.z = -Math.PI / 2; o.position.x = x; o.castShadow = true; cue.add(o); } } GI.add(cue); cue.visible = false;
  // the lobby's front door, on the right-hand wall
  { const d = new THREE.Group(); d.position.set(K.x1 - .02, 0, Z(LOBBY_DOOR.y)); d.rotation.y = -Math.PI / 2; LOB.add(d); box(3.1, 5.3, .3, m.woodD, 0, 2.65, .06, d); const pane = faceT(40, 72, (g, w, q) => { const k = g.createLinearGradient(0, 0, 0, q); k.addColorStop(0, '#5b4a9a'); k.addColorStop(.5, '#e07a5a'); k.addColorStop(.75, '#ffb45a'); k.addColorStop(1, '#3a2a30'); g.fillStyle = k; g.fillRect(0, 0, w, q); g.fillStyle = '#241a24'; for (let x = 0; x < w; x += 6) { const h = 8 + (x * 7 % 11); g.fillRect(x, q * .75 - h, 6, h); } g.fillStyle = '#ffd27a'; g.fillRect(9, 45, 2, 2); g.fillRect(26, 42, 2, 2); g.fillStyle = '#3e2712'; for (const x of [0, w - 3]) g.fillRect(x, 0, 3, q); for (const y of [0, 34, q - 3]) g.fillRect(0, y, w, 3); });
    const q = new THREE.MeshBasicMaterial({ map: pane }); q.color.setRGB(1.5, 1.5, 1.5); const o = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 4.75), q); o.position.set(0, 2.5, .24); d.add(o); add(new THREE.SphereGeometry(.12, 12, 10), m.steel, -.95, 2.4, .32, d); const sg = new THREE.MeshBasicMaterial({ map: words('HIGH ST', 120, 34, 26, '#0f5a3a', '#fff'), }); sg.color.setRGB(1.4, 1.4, 1.4); const s = new THREE.Mesh(new THREE.PlaneGeometry(3.1, .88), sg); s.position.set(0, 5.95, .2); d.add(s); const mat = box(1.6, .06, 3, M({ color: 0x4a2a1e, roughness: 1 }), 0, 0, 0); LOB.add(mat); mat.position.set(K.x1 - 1.3, .03, Z(LOBBY_DOOR.y)); mat.castShadow = false; }

  const rollQ = new THREE.Quaternion(), rollV = new THREE.Vector3();
  if (P.build) P.build(K, GI, { U, X, Z });

  // ---------- light: every lamp on the street, of which the nearest few are lit
  const FIX = { street: [], shop: [], gv: [] }, fx = (p, x, y, z, c, i, d) => FIX[p].push({ x: X(SX) + x * U, y: (y + .4) * U, z: Z(SY) + z * U, c: new THREE.Color(c), i, d });
  for (const x of LAMPS) fx('street', x, 5.6, 8.2, 0xffb064, 2.5, 21);
  fx('street', 6.4, 2.2, -1.2, 0xfff0d8, 1.8, 12); fx('street', 6.4, 4.1, 3, 0xff8a3a, 1.5, 10); fx('street', 18.3, 1.7, 4.4, 0xffc070, 1.6, 9); fx('street', 27.5, 2.2, 1.6, 0xffb060, 1.9, 10); fx('street', 27.5, 3.8, 3.4, 0xff3f8a, 1, 9); fx('street', 42, 2.6, -4, 0xffa040, 1.6, 13);
  fx('street', -51.2, 2.2, 5.6, 0xffa850, 2, 12); fx('street', -63, 2.4, 6, 0xffb060, 1.3, 12); fx('street', -41, 2.4, 6, 0xffb060, 1.3, 12); fx('street', -23, 2.4, 6, 0xffc080, 1, 11); fx('street', -3.6, 2.2, 1.2, 0xff6048, 1.1, 9);
  fx('shop', 6.4, 2.6, -9.2, 0xffc070, 1.9, 9); fx('shop', 6.4, .1, -9.2, 0xff6a10, 1.5, 6); fx('shop', 2, 2, -2.6, 0xfff0d0, 1.7, 8); fx('shop', 11.3, 1.2, -2.7, 0x6fb0ff, 1.5, 7); fx('shop', 9.4, 2.7, -7, 0xeaf2ff, 1, 12); fx('shop', 3.4, 2.7, -7, 0xeaf2ff, 1, 12); fx('shop', 6.4, 1.8, 2, 0xffa050, 1, 9);
  fx('gv', -63.9, 1.66, -2.5, 0xffeec0, 1.3, 7); fx('gv', -63.9, 1.66, -9, 0xffeec0, 1.3, 7); fx('gv', -52.5, 1.9, -4.4, 0x5aa0ff, 1.5, 12); fx('gv', -52.5, 1.9, -8.6, 0x5aa0ff, 1.6, 11); fx('gv', -52.5, 2.8, -2.2, 0xffb060, 1.5, 13); fx('gv', -41, 2.4, -3, 0xffb060, 1.5, 14); fx('gv', -41, 2.4, -11, 0xffa050, 1.3, 14); fx('gv', -59, 2.4, 0, 0xffb060, 1.3, 13); fx('gv', -59, 2.4, -13, 0xffa050, 1.3, 13); fx('gv', -66.8, 2.2, -5.7, 0xffc080, 1, 10);
  const tmp = [];
  V3.streetLights = (pl, tgt, L) => { const at = P.t && pl === 'gv' ? { x: X(SX) + P.t.cx * U, z: Z(SY) + P.t.cz * U } : tgt; tmp.length = 0; for (const f of FIX[pl]) { f.k = Math.hypot(f.x - at.x, (f.z - at.z) * .6); tmp.push(f); } tmp.sort((a, b) => a.k - b.k);
    const n = L.pts.filter(l => l.visible).length, cut = tmp.length > n ? tmp[n].k : 99; let j = 0; for (const l of L.pts) { if (!l.visible) continue; const f = tmp[j++]; if (!f) { l.intensity = 0; continue; } l.position.set(f.x, f.y, f.z); l.color.copy(f.c); l.distance = f.d; l.intensity = f.i * Math.min(1, Math.max(0, (cut - f.k) / 5)); } };
  const spotAt = (l, c, i, x, y, z, tx, tz, an, d, sh) => { l.color.set(c); l.intensity = i; l.position.set(X(SX) + x * U, y * U, Z(SY) + z * U); l.target.position.set(X(SX) + tx * U, 0, Z(SY) + tz * U); l.angle = an; l.distance = d; };
  // what's on show, and the mood, in each place
  V3.streetEnter = (pl, L) => { if (pl[0] === 'k') return V3.kilda.enter(pl, L); const inn = pl !== 'street'; STR.visible = true; STR.position.y = (inn ? .3 : .4) * U; for (const g in G) G[g].visible = true;
    if (V3.townShow) V3.townShow(pl); if (pl === 'street') G.gvin.visible = false; if (pl === 'shop') { for (const g of ['shoproof', 'shopfront', 'gvin']) G[g].visible = false; } if (pl === 'gv') for (const g in G) G[g].visible = g === 'gvin' || g === 'gvs';
    L.hemi.color.set(inn ? 0xc8bcc0 : 0x7f8cd4); L.hemi.groundColor.set(inn ? 0x7a563e : 0x5e4a40); L.hemi.intensity = pl === 'gv' ? .8 : inn ? .55 : .66; L.sun.color.set(0xffa566); L.sun.intensity = pl === 'gv' ? 0 : inn ? .3 : .95; L.fill.color.set(0x9fb0ff); L.fill.intensity = inn ? .22 : .3;
    if (pl === 'shop') { spotAt(L.lamp, 0xfff2e0, 2.2, 6.4, 5.4, -4, 6.4, -4.6, 1, 26); spotAt(L.gym, 0xffd9a8, 1.6, 6.4, 5, -9, 6.4, -9.4, .7, 20); }
    if (pl === 'gv') { spotAt(L.lamp, 0xffd9a8, 3.6, -60, 9.5, 3, -60, -5, 1, 48); spotAt(L.gym, 0xffcc98, 3.2, -46, 9.5, 3, -46, -6, 1, 48); } };
  V3.streetTick = (pl, tgt, L, now, dt) => {
    if (pl[0] === 'k') { V3.kilda.tick(pl, tgt, L, now, dt); V3.streetLights(pl, tgt, L); poolStep(dt); return; }
    if (pl === 'street') { const tx = (tgt.x - X(SX)) / U, tz = (tgt.z - Z(SY)) / U; for (const q of POSTS) q.d = Math.hypot(q.x - tx, (q.z - tz) * .8); POSTS.sort((a, b) => a.d - b.d); [L.lamp, L.gym].forEach((l, i) => { const q = POSTS[i]; spotAt(l, q.c, q.i * Math.min(1, Math.max(0, (24 - q.d) / 7)), q.x, q.y, q.z, q.tx, q.tz, .98, 26); }); if (V3.townTick) V3.townTick(tgt, L, now, dt); }
    V3.streetLights(pl, tgt, L); if (pl === 'shop') G.shopfront.visible = Math.abs(V3.yaw) > 1.3; G.gvs.visible = pl === 'gv' && Math.cos(V3.yaw) < .25;
    if (V3.houseNeon) { const k = Math.sin(now * 13) * Math.sin(now * 2.7) > .94 ? .5 : 1; V3.houseNeon.color.setRGB(2.3 * k, 1.3 * k, 1.7 * k); }
    if (pl === 'shop') V3.telly(now);
    poolStep(dt); if (pl !== 'gv') return;
    for (const t of TABLES) t.balls.forEach((b, i) => { const o = t.mesh[i]; o.visible = !(b.sunk && b.drop >= 1); o.position.set(t.cx + b.x, FELT + R - (b.sunk ? b.drop * .14 : 0), t.cz + b.z); const mt = ballM[P.plain ? 1 : 0][b.n]; if (o.material !== mt) o.material = mt;
      // it rolls the way it's going, and as it comes to rest the number comes round to the top
      const u = o.userData, dx = b.x - u.p[0], dz = b.z - u.p[1], l = Math.hypot(dx, dz), sp = Math.hypot(b.vx, b.vz); u.p[0] = b.x; u.p[1] = b.z; if (!u.rest) u.rest = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.25, 0, ((b.n * 37) % 11 - 5) * .06)); if (l > .5) o.quaternion.copy(u.rest); else if (l > 1e-6) o.quaternion.premultiply(rollQ.setFromAxisAngle(rollV.set(dz / l, 0, -dx / l), l / R)); if (sp < .3) o.quaternion.slerp(u.rest, 1 - Math.exp(-dt * (sp > 0 ? 3.5 : 7))); });
    const t = P.t, c = t && t.balls[0]; fest.visible = !t; for (const q of tableLamps) q.visible = !t; cue.visible = !!t && !c.sunk && !rolling(t) && !(P.noCue && P.noCue()); if (P.show) P.show(t, now, dt);
    if (t) { spotAt(L.gym, 0xffe6bd, 1.25, t.cx, 5.2, t.cz + .5, t.cx, t.cz, .5, 26); L.lamp.intensity = .7; P.lit = true; } else if (P.lit) { P.lit = false; V3.streetEnter('gv', L); }
    if (cue.visible) { const k = P.strike > 0 ? P.hit * P.strike / P.stk : P.wind ? P.power : 0, back = .012 + k * .3 + (P.strike || P.wind ? 0 : .012 + Math.sin(now * 2.2) * .008); cue.position.set(t.cx + c.x - P.ax * (R + back), FELT + R + .012, t.cz + c.z - P.az * (R + back)); cue.rotation.set(0, Math.atan2(-P.az, P.ax), -.075); } };
  V3.poolView = () => P.t && { x: X(SX) + P.t.cx * U, y: .3 * U + FELT * U, z: Z(SY) + P.t.cz * U };
  // aim lines, power and what to press, on the HUD
  V3.poolHud = g => { const t = P.t; if (!t) return; const c = t.balls[0], at = (x, z) => P.kit.at(t, x, z), F = 'ui-sans-serif, system-ui, sans-serif'; g.save(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); g.lineCap = 'round'; const bad = P.under ? P.under(g, t, at) : null;
    const edge = (x, z, dx, dz, L) => { for (const [v, p0, W] of [[dx, x, HX - R], [dz, z, HZ - R]]) if (Math.abs(v) > 1e-4) L = Math.min(L, ((v > 0 ? W : -W) - p0) / v); return Math.max(0, L); };
    const line = (x, z, dx, dz, a, b, col, w, dash) => { const p = at(x + dx * a, z + dz * a), q = at(x + dx * b, z + dz * b); for (const [cc, ww] of [['rgba(8,14,10,.55)', w + 2.2], [col, w]]) { g.strokeStyle = cc; g.lineWidth = ww; g.setLineDash(dash || []); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } g.setLineDash([]); };
    if (!rolling(t) && !c.sunk && !(P.noCue && P.noCue())) { let far = edge(c.x, c.z, P.ax, P.az, 9), hit = null; for (const b of t.balls) { if (!b.n || b.sunk) continue; const dx = b.x - c.x, dz = b.z - c.z, al = dx * P.ax + dz * P.az, pe = Math.abs(dx * P.az - dz * P.ax); if (al > 0 && pe < 2 * R) { const d = al - Math.sqrt(4 * R * R - pe * pe); if (d < far) { far = d; hit = b; } } }
      const gx = c.x + P.ax * far, gz = c.z + P.az * far; if (far > R * 1.2) line(c.x, c.z, P.ax, P.az, R * 1.2, far, 'rgba(255,255,255,.9)', 1.6, [6, 5]); const no = hit && bad && bad(hit);
      const e = at(gx, gz), q = at(gx + R, gz), r = Math.max(3, Math.hypot(q.x - e.x, q.y - e.y)); g.lineWidth = 1.6; g.strokeStyle = no ? '#ff4a3a' : '#fff'; g.beginPath(); g.arc(e.x, e.y, r, 0, 7); g.stroke(); if (no) { g.lineWidth = 3; g.beginPath(); g.moveTo(e.x - r, e.y - r); g.lineTo(e.x + r, e.y + r); g.moveTo(e.x + r, e.y - r); g.lineTo(e.x - r, e.y + r); g.stroke(); }
      if (hit) { let nx = hit.x - gx, nz = hit.z - gz; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const f = nx * P.ax + nz * P.az; line(hit.x, hit.z, nx, nz, R, R + edge(hit.x, hit.z, nx, nz, .14 + .5 * f), no ? '#ff4a3a' : '#ffd25e', 2.4);   // where that ball goes, and where yours goes after
        const vx = P.ax - f * nx, vz = P.az - f * nz, v = Math.hypot(vx, vz); if (v > .05) line(gx, gz, vx / v, vz / v, R, R + edge(gx, gz, vx / v, vz / v, .5 * v), 'rgba(190,225,255,.95)', 1.8, [3, 4]); } }
    const hue = p => p > .8 ? '#ff4a2e' : p > .45 ? '#ffae34' : '#ffe27a', box2 = (x, y, w, h) => { g.fillStyle = 'rgba(14,10,18,.86)'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.strokeStyle = '#8a6a4a'; g.lineWidth = 1.5; g.strokeRect(x - 4, y - 4, w + 8, h + 8); };
    g.textAlign = 'center';
    if (touchSeen && !(P.noCue && P.noCue())) { const s = strips(), a = s.pw, b = s.fa; box2(a.x, a.y, a.w, a.h); g.fillStyle = hue(P.power); g.fillRect(a.x, a.y, a.w, a.h * P.power); const ky = a.y + P.power * (a.h - 26); g.fillStyle = '#d8a860'; g.fillRect(a.x + a.w / 2 - 5, ky, 10, a.h - (ky - a.y)); g.fillStyle = '#2f6fd0'; g.fillRect(a.x + a.w / 2 - 5, ky, 10, 7);
      box2(b.x, b.y, b.w, b.h); g.strokeStyle = 'rgba(244,234,216,.55)'; g.lineWidth = 2; const o = ((getA() * 900) % 14 + 14) % 14; for (let y = b.y + o; y < b.y + b.h; y += 14) { g.beginPath(); g.moveTo(b.x + 9, y); g.lineTo(b.x + b.w - 9, y); g.stroke(); }
      g.fillStyle = '#f4ead8'; g.font = 'bold 12px ' + F; g.fillText('POWER', a.x + a.w / 2, a.y - 12); g.fillText('FINE AIM', b.x + b.w / 2, b.y - 12); }
    else if (!P.noCue || !P.noCue()) { const W = 240, x = 430 - W / 2; box2(x, 482, W, 10); g.fillStyle = hue(P.power); g.fillRect(x, 482, W * P.power, 10); }
    g.shadowColor = '#000'; g.shadowBlur = 5; g.fillStyle = '#ffe7b0'; g.font = 'bold 14px ' + F;
    const tip = P.tip && P.tip() || (rolling(t) ? (touchSeen ? 'Hold to speed it up' : 'Hold the button to speed it up') : P.wind ? (P.mode === 'key' ? 'Let go to shoot' : P.power < .04 ? 'Pull back for power' : P.mode === 'bar' ? 'Let go to shoot, or slide back up to cancel' : 'Let go to shoot, or push forward to cancel') : touchSeen ? 'Touch to aim, then pull POWER down and let go' : 'Point to aim, hold the button and pull back, let go to shoot');
    g.fillText(tip, 430, 468); g.font = '12.5px ' + F; g.fillStyle = '#e8dcc8'; g.fillText(P.sub ? P.sub(t) : (touchSeen ? '' : 'Shift or mouse wheel: fine aim   ·   ') + t.sunk + ' of 15 down', 430, touchSeen ? 488 : 511);
    if (P.msgT > 0) { g.globalAlpha = Math.min(1, P.msgT * 2); g.font = '900 30px Impact, "Arial Narrow", ' + F; g.lineWidth = 6; g.strokeStyle = 'rgba(10,6,14,.85)'; g.lineJoin = 'round'; g.strokeText(P.msg, 430, 236); g.fillStyle = '#ffd25e'; g.fillText(P.msg, 430, 236); g.globalAlpha = 1; }
    g.shadowBlur = 0; P.btn = P.buttons ? P.buttons(t) : []; if (P.over) P.over(g, t, at); for (const b of P.btn) { g.fillStyle = 'rgba(27,20,32,.88)'; g.fillRect(b.x, b.y, b.w, b.h); g.strokeStyle = '#8a6a4a'; g.lineWidth = 2; g.strokeRect(b.x, b.y, b.w, b.h); g.fillStyle = '#f4ead8'; g.font = 'bold 13px ' + F; g.fillText(b.t, b.x + b.w / 2, b.y + b.h / 2 + 5); } g.restore(); };
  // camera for each place
  V3.streetCam = (pl, me, lvl) => { if (pl[0] === 'k') return V3.kilda.cam(pl, me, lvl); const x = mx(me.x), z = mz(me.y), ff = Math.min(1, Math.max(0, (Math.abs(V3.yaw) - .5) / .7)), cl = (v, a, b, e = 0) => Math.max(a - e * ff, Math.min(b + e * ff, v)); if (P.t && pl === 'gv') { const q = V3.poolView(); return { x: q.x, y: q.y, z: q.z + .09 * Math.cos(V3.yaw), x: q.x + .09 * Math.sin(V3.yaw), D: 9.05 * (1 + .1 * Math.sin(V3.yaw) ** 2), p: 1.22, rg: 12, k: 4 }; }
    const zm = lvl === 0 ? 1.45 : lvl === 1 ? 1 : .72; if (pl === 'shop') return { x: X(SX) + cl(x, 4.6, 8.2, 1.5) * U, y: 1.6, z: Z(SY) + cl(z, -9, -2.6, 1.5) * U, D: 37 * zm, p: .63, rg: 9 }; if (pl === 'gv') return { x: X(SX) + cl(x, -62, -42.5, 3.5) * U, y: 1.4, z: Z(SY) + cl(z, -12, -.5, 1.5) * U, D: 40 * zm, p: .7, rg: 9 };
    if (V3.townCam) { const q = V3.townCam(x, z, zm, lvl); if (q) return q; }
    return { x: X(SX) + cl(x, -66, 45) * U, y: lvl === 0 ? 5 : 4.2, z: Z(SY) + cl(z, 1, 14) * U - 1.5, D: (42 + 8 * Math.max(0, -Math.cos(V3.yaw))) * zm, p: .4 - .11 * Math.max(0, -Math.cos(V3.yaw)), rg: lvl === 0 ? 14 : 8 }; };
  const KT = { ...K, STR, EX, G, grain, words, flat, bx, tree, gum, lens, mats, FIX, fx, POSTS, SOLIDS, AREAS, boxPx, A, px, py, mx, mz, SX, SY, U };
  if (V3.buildTown) V3.buildTown(KT);
  if (V3.buildKilda) V3.buildKilda(KT);
  V3.streetReady = true;
};
}
