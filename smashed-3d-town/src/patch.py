import re
s=open('src/Smashed-b332.html',encoding='utf-8').read()
def r(a,b,n=1,scope=None):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
r("const ctx = canvas.getContext('2d');","let ctx = canvas.getContext('2d');   // 3D: V3 points this at whichever layer is being drawn")
# --- canvas fills the window, HUD box centred in it
i=s.index("function resize() {");j=s.index("window.addEventListener('resize', resize);",i)
s=s[:i]+"function resize() { V3.layout(canvas, ctx); }\n"+s[j:]
i=s.index("function toArena(e) {");j=s.index("function calPick(pt)",i)
s=s[:i]+"function toArena(e) { return V3.toHud(e); }\n\n"+s[j:]
i=s.index("function screenToWorld(x, y) {");j=s.index("\n",i)
s=s[:i]+"function screenToWorld(x, y, air) { return V3.live ? V3.pick(x, y, air) : { x, y }; }"+s[j:]
r("const m = screenToWorld(mouse.x, mouse.y); shoot = mouse.down || rt;","const m = screenToWorld(mouse.x, mouse.y, !(localHasLauncher() || localHasLob())); shoot = mouse.down || rt;")
r("  shroomInput(inp);                                                  // tripping","  V3.input(inp);                                                     // the camera's turned: walk relative to it\n  shroomInput(inp);                                                  // tripping")
r("'smashed-zoom'","'smashed3d-zoom'",2)
s=re.sub(r"CAM\.lvl = Math\.max\(0, Math\.min\(2, \+localStorage\.getItem\('smashed3d-zoom'\) \|\| 0\)\);","CAM.lvl = Math.max(0, Math.min(2, +(localStorage.getItem('smashed3d-zoom') ?? 1)));",s);assert "?? 1" in s
r("let lvl","let lvl",s.count("let lvl"))
r("lvl: 0, z: 1, x: 430","lvl: 1, z: 1, x: 430")
r("b.textContent = 'Zoom: ' + ['1x', ZOOM_IN + 'x', ZOOM_LOBBY + 'x'][CAM.lvl] + ' (Z)'","b.textContent = 'View: ' + ['whole room', 'follow', 'close'][CAM.lvl] + ' (Z)'")
# --- one room: no bedroom or backyard in this version, no first person, no mushroom
i=s.index("function lobbyAreas(r, shut) {");j=s.index("function lobbyInside(x, y)",i)
s=s[:i]+"function lobbyAreas(r, shut) {                       // 3D: the lobby, and High Street (street.js); no bedroom or backyard\n  const a = [{ x0: ARENA.wall + r, y0: ARENA.wall + r, x1: ARENA.w - ARENA.wall - r, y1: ARENA.h - ARENA.wall - r }];\n  return shut ? a : a.concat(V3.streetAreas(r));\n}\n"+s[j:]
r("  o.x = bx; o.y = by;\n  return hit;","  o.x = bx; o.y = by; V3.streetPush(o, r);\n  return hit;")
r("  if (p.air) return null;\n  { const bq","  if (p.air) return null;\n  if (V3.tripNear && V3.tripNear(p)) return V3.tripLabel(p); if (V3.streetReady) { const d = V3.door(w, p); if (d) return d.label; if (V3.pool.t) return 'LEAVE'; if (V3.poolNear(p)) return 'PLAY POOL'; const tl = V3.townLabel && V3.townLabel(p); if (tl) return tl; }\n  { const bq")
r("  if (bbqAction(w, p)) return;","  if (V3.doorAct(w, p)) return;                           // 3D: a front door\n  if (bbqAction(w, p)) return;")
r("!mirrorTryLook()","!mirrorTryLook() && !V3.poolTry()",2);r("|| mirrorTryLook())","|| mirrorTryLook() || V3.poolTry())")
r("function fpShown() { return ","function fpShown() { return false && ")
r("function toggleFirstPerson() {","function toggleFirstPerson() { return;")
r("function shroomTryEat() {","function shroomTryEat() { return false;")
r("  if (shroomNear(p) && shroomHere()) return 'EAT';\n","")
r("  if (bedNear(w, p)) return 'LIE DOWN';\n","");r("  if (trampNear(p)) return 'CLIMB ON';\n","")
r("  if (mirrorNear(p)) return mirrorLook ? 'BACK' : 'LOOK';\n","");r("  if (wardNear(p)) return WARD.open ? 'CLOSE' : 'OPEN';\n","")
# --- split the renderer
i=s.index("function renderBase(w, hudRight) {");j=s.index("// =================================================================== LOOP ===",i)
flat=s[i:j]
t=flat
def q(a,b,n=1):
    global t
    c=t.count(a)
    assert c==n,(c,a[:100])
    t=t.replace(a,b)
q("function renderBase(w, hudRight) {","function renderBase3D(w, hudRight) {\n  V3.clear(); V3.hud();\n  V3.sat = !w.started && w.players.some(p => p.sit);\n  V3.benchArt = !w.started && (w.players.some(p => p.lift) || GYM.bar.L.length + GYM.bar.R.length > 0);\n  V3.legArt = !w.started && (w.players.some(p => p.leg) || LEG.horn.L.length + LEG.horn.R.length > 0);\n  const foot = o => o.y + T.radius * 0.9;")
q("  if (shakeAmt) ctx.translate(shx, shy);\n","")
q("  ctx.save(); camApply();                          // the world, through the camera\n","  ctx.save(); V3.begin(w);\n")
# the camera turns: people are drawn facing the way the camera sees them
q("cast.slice().sort((a, b) => a.y - b.y) : cast;\n","cast.slice().sort((a, b) => a.y - b.y) : cast;\n  V3.seatCast(byDepth); V3.turnCast(byDepth);\n")
q("  for (const p of byDepth) {\n","  for (const p of byDepth) {\n    V3.lift = V3.fp ? V3.tripLift(p) : V3.hop ? V3.hop(p) : 0; V3.tall = V3.fp && p.npc ? V3.tripTall : 1;\n")
q("  // enemies\n  for (const e of (cal.on ? [] : w.enemies)) {\n","  // enemies\n  V3.turnCast(w.enemies);\n  for (const e of (cal.on ? [] : w.enemies)) {\n")
q("  drawZoomButton();\n","  drawZoomButton(); V3.drawCamBtn();\n")
a=t.index("  ctx.fillStyle = '#1b1e26';");b=t.index("  if (w.slotSecret?.room) drawMachineFloor(w);")
t=t[:a]+"  if (!w.started && T.loungeFloor) { V3.nul(); drawPoolWater(w); drawDucks(w); drawRope(w); V3.ground(); }\n\n"+t[b:]
q("  if (w.slotSecret?.room) drawMachineFloor(w);\n","")
q("    const im = enemyFrame(set, 'front', c.odo) || (set && set.idle);\n","    const im = enemyFrame(set, 'front', c.odo) || (set && set.idle);\n    if (c.part >= 0 && c.part < 6) V3.ent(c.x, c.y + 26, 70, 60, c.z || 0); else V3.ground();\n")
q("  for (let i = GORE_FX.length - 1; i >= 0; i--) {","  V3.ground();\n  for (let i = GORE_FX.length - 1; i >= 0; i--) {")
q("    ctx.fillStyle = q.life > 0.3 ? '#c21a2e' : '#8e1022';\n    ctx.fillRect(Math.round(q.x), Math.round(q.y - q.z), 2, q.vz < 0 ? 3 : 2);","    V3.dot(q.x, q.y, q.z, q.life > 0.3 ? '#c21a2e' : '#8e1022', 3);")
q("    const jn = w.janitor;\n    let key;","    const jn = w.janitor;\n    V3.ent(jn.x, foot(jn), 150, 120);\n    let key;")
q("    if (jn.phase === 'gripe') {","    V3.over(jn.x, foot(jn), 0);\n    if (jn.phase === 'gripe') {")
q("    const r = T.enemyRadius * ty.r;\n    if (e.spawn > 0) {","    const r = T.enemyRadius * ty.r;\n    V3.ground();\n    if (e.spawn > 0) {")
q("    const set = EIMG[ty.key];\n    const pose = enemyPose(e);","    const set = EIMG[ty.key];\n    const pose = enemyPose(e);\n    V3.ent(e.x, e.y + r * 0.8, r * T.enemyScale * 1.9 + 16, r * T.enemyScale * 1.35 + 10);")
q("  // particles\n","  // particles\n  V3.ground();\n")
q("""    ctx.globalAlpha = Math.max(0, q.life / q.max);
    ctx.fillStyle = q.colour;
    ctx.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 3, 3);""","    V3.dot(q.x, q.y + 20, 20 + 10 * (q.life / q.max), q.colour, 3.4, Math.max(0, q.life / q.max), 1.7);")
q("  if (!cal.on) { drawSplashes(); drawDrips(w); }","  if (SPLASHES.length) { V3.fx(SPLASHES[0].x, SPLASHES[0].y + 40, 300, 240); drawSplashes(); }")
q("    ctx.save();\n    if (h.lob) {","    V3.ent(h.x, h.y + (h.lob ? 14 : 30), 44, 60, h.lob ? h.dz : 0);\n    ctx.save();\n    if (h.lob) {")
q("""      const rot = (b.rot || 0) + w.t * 14;""","""      V3.bolt(b.x, b.y + 22, 26, b.vx, b.vy, 9, 5.5, '#e8d3a0', 1.1);
      continue;
      const rot = (b.rot || 0) + w.t * 14;""")
q("""    ctx.lineWidth = b.size || T.bulletSize;
    ctx.strokeStyle = b.owner === 1 ? '#a8d8ff' : '#f6d17a';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
    ctx.stroke();""","    V3.bolt(b.x, b.y + 22, 26, b.vx, b.vy, Math.max(12, Math.hypot(b.vx, b.vy) * 0.03), (b.size || T.bulletSize) * 0.8, b.owner === 1 ? '#7cc4ff' : '#ffc24a', 4);")
q("  drawRope(w);\n  drawTable(w);\n  drawShroomPickup(w);\n","  if (!w.started) { if (V3.sat) V3.ent(T.tableX, T.tableY + 24, 170, 90); else V3.nul(); drawTable(w); }\n  V3.nul();\n")
q("  if (!cal.on) for (const pl of (w.plants || [])) {\n","  if (!cal.on) for (const pl of (w.plants || [])) {\n    V3.ent(pl.x, pl.y + 3, 40, 48);\n")
q("  drawRain();\n  drawLobMarkers(w);","  drawRain();\n  V3.ground(); drawLobMarkers(w);\n  V3.nul();")
q("    const vnear = w.players.find(","    V3.over(vp.x, vp.y, 0);\n    const vnear = w.players.find(")
q("  // the slot machine, on the floor behind everyone\n","  // the slot machine, on the floor behind everyone\n  V3.nul();\n")
q("        ctx.fillStyle = 'rgba(12,13,18,0.92)';\n","        V3.slotScreen(bx, cy - rh / 2 - padY, bw2, rh + padY * 2);\n        ctx.fillStyle = 'rgba(12,13,18,0.92)';\n")
q("    if (w.sign === 'stand') drawSign(w.slot.x + 4, w.slot.y - 44, false);\n","    V3.over(w.slot.x, w.slot.y + 4, 0);\n")
q("  // cash — loose notes","  V3.ground();\n  // cash — loose notes")
# shrapnel
a=t.index("    const a = Math.atan2(s.vy, s.vx);\n    ctx.save();");b=t.index("  // players, with the dive tower slotted in by depth")
t=t[:a]+"    V3.bolt(s.x, s.y + 22, 26, s.vx, s.vy, 15, 7, '#ff3a2a', 3.4);\n  }\n\n"+t[b:]
a=t.index("  const deep = towerOn ? [");b=t.index("  const speech = [];")
t=t[:a]+"""  const deep = [];
  towerDrawn = true;
  if (V3.benchArt) { V3.ent(T.benchX, T.benchY, 130, 110, 0, -12); drawBenchStation(w); }
  if (V3.legArt) { V3.ent(T.legX, T.legY, 150, 110, 0, -12); drawLegStation(w); }
"""+t[b:]
q("    if (p.npc) {                                       // no ring, tips or bars over her\n","    const dzp = p.dive === DIVE.SWIM ? 0 : (p.dz || 0);\n    if (p.npc) {                                       // no ring, tips or bars over her\n      V3.ent(p.x, foot(p), 140, 128, dzp, p.dive ? 16 : 0);\n")
q("          const y = p.y - T.radius * T.spriteScale * 1.25 + 4;","          V3.over(p.x, foot(p), 0);\n          const y = p.y - T.radius * T.spriteScale * 1.25 + 4;")
q("      } else if (NPC_GOTH.carrier < 0 && canCarry(w, localPlayer())) {\n","      } else if (NPC_GOTH.carrier < 0 && canCarry(w, localPlayer())) {\n        V3.over(p.x, foot(p), 0);\n")
q("    if (mirrorMe(p)) {","    V3.ent(p.x, foot(p), 150, 128, dzp, p.dive ? 16 : 0);\n    if (false && mirrorMe(p)) {")
q("    if (lobbyTall(w)) drawFarmHint(w, p);\n    // everything hung over his head rides up the tower with him\n    ctx.save();\n    ctx.translate(0, p.dive === DIVE.SWIM ? 36 : -(p.dz || 0));",
"""    V3.over(p.x, foot(p), dzp);
    if (p === localPlayer() && !w.started && !p.sit && !V3.pool.t && !V3.fp && !V3.busy) {            // what E does here
      const lab = lobbyLabel(w, p);
      if (lab) { const ty = p.y - 88 - dzp; ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(actKey() + ': ' + lab, p.x, ty); ctx.fillStyle = '#ffe7b0'; ctx.fillText(actKey() + ': ' + lab, p.x, ty); ctx.textAlign = 'left'; }
    }
    // everything hung over his head rides up the tower with him
    ctx.save();
    ctx.translate(0, p.dive === DIVE.SWIM ? 36 : -(p.dz || 0));""")
q("    if (p.muzzle > 0) {\n","    if (p.muzzle > 0) {\n      V3.fx(p.x, foot(p), 190, 120, dzp, 2.6, 6); V3.flash(m.x, foot(p), 26, 3.4, p.weapon === 'spud' ? 0xffd8a0 : 0xffa040);\n")
q("    // spin progress: you're rooted while this closes\n","    V3.over(p.x, foot(p), dzp); ctx.translate(0, p.dive === DIVE.SWIM ? 36 : -(p.dz || 0));\n    // spin progress: you're rooted while this closes\n")
q("  if (!cal.on) { drawDripDrops(); drawSmoke(); }","  if (!cal.on && !w.started) { V3.fx(T.tableX, T.tableY + 30, 240, 200); drawSmoke(); }")
q("  for (const p of speech) drawSpeech(","  for (const p of speech) { V3.over(p.x, foot(p), 0); drawSpeech(")
q("? 1 : -1) : 0);\n","? 1 : -1) : 0); }\n  V3.ground();\n")
q("    const sc = (T.bloodSize * s.scale * (s.big ? 1.25 : 1)) / im.naturalWidth;","    V3.fx(s.x, s.y + 46, 130, 100, 0, 1, 6);\n    const sc = (T.bloodSize * s.scale * (s.big ? 1.25 : 1)) / im.naturalWidth;")
q("  ctx.restore();                                   // camera off: the HUD stays put","  V3.hud();\n  ctx.restore();                                   // camera off: the HUD stays put\n  V3.hud();")
q("  ctx.save(); camApply();                          // rockets, blasts, the nuke and floating numbers are in the world\n","  V3.hud(); ctx.save(); V3.ground();\n")
q("    if (n.phase === 'fall') {\n","    V3.ground();\n    if (n.phase === 'fall') {\n")
q("        ctx.imageSmoothingEnabled = false;\n        ctx.drawImage(im, Math.round(n.x - dw / 2), Math.round(by - h)","        V3.ent(n.x, n.y + 10, dw + 8, h + 6, Math.max(0, n.y + 10 - by));\n        ctx.imageSmoothingEnabled = false;\n        ctx.drawImage(im, Math.round(n.x - dw / 2), Math.round(by - h)")
q("        const dh = dw * (im.naturalHeight / im.naturalWidth);\n        ctx.imageSmoothingEnabled = false;\n        ctx.drawImage(im, Math.round(n.x - dw / 2), Math.round(n.y - dh / 2),","        const dh = dw * (im.naturalHeight / im.naturalWidth);\n        V3.fx(n.x, n.y + dh / 2, dw + 4, dh + 4, 0, 2.2, 10); V3.flash(n.x, n.y, 60, 9 * (1 - f), 0xff9040);\n        ctx.imageSmoothingEnabled = false;\n        ctx.drawImage(im, Math.round(n.x - dw / 2), Math.round(n.y - dh / 2),")
q("      if (f < 0.22) {\n","      if (f < 0.22) {\n        V3.hud();\n")
q("ctx.fillRect(0, 0, ARENA.w, ARENA.h);","ctx.fillRect(-2000, -2000, 5000, 5000);",2)
q("    const a = f.t < 0.6 ? 1 : 1 - (f.t - 0.6) / 0.3;","    V3.over(f.x, f.y + 34, 0);\n    const a = f.t < 0.6 ? 1 : 1 - (f.t - 0.6) / 0.3;")
q("  ctx.restore();                                   // camera off again","  V3.hud();\n  ctx.restore();                                   // camera off again\n  V3.hud();")
k=t.rindex("  ctx.restore();      // end the shake transform")
t=t[:k]+"  ctx.restore();      // end the shake transform\n  V3.end(w);\n}\n\n"
t=t.replace("'#6d7486'","'#c9cfdb'").replace("'#8b93a4'","'#c3cad8'")
for a,n in (("ARENA.wall + 8, ARENA.wall + 20",1),("ARENA.wall + 46 + i * 22",None)):
    assert a in t,a
    t=t.replace(a,a.replace("ARENA.wall + 20","V3.top + 20").replace("ARENA.wall + 46","V3.top + 46"))
q("      ctx.beginPath(); ctx.arc(0, 0, len * 1.5, 0, Math.PI * 2); ctx.fill();","      // (3D: a real light does this, see V3.flash)")
q("ARENA.h / 2 - 10);","ARENA.h * 0.3);");q("ARENA.h / 2 + 16);","ARENA.h * 0.3 + 26);");q("ARENA.h / 2 + 38);","ARENA.h * 0.3 + 48);")
q("  // wallet, one line per player, in that player's colour\n","  // wallet, one line per player, in that player's colour\n  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 5;\n")
q("  if (cal.on) {\n    const p = w.players[0];","  ctx.restore();\n  if (cal.on) {\n    const p = w.players[0];")
# helpers called from it, that draw more than one kind of thing
flat=flat.replace("function renderBase(w, hudRight) {","function renderFlat(w, hudRight) {\n  V3.clear();",1).replace("ctx.save(); camApply();","ctx.save();")
disp="""// 3D: the lobby and the arena go through V3 (view3d.js); the slot machine's secret room is still the flat view
function renderBase(w, hudRight) {
  const on = V3.on(w), v = document.getElementById('v3');
  if (v) v.hidden = !on;
  (on ? renderBase3D : renderFlat)(w, hudRight);
}
"""
s=s[:i]+flat+t+disp+s[j:]
r("    if (d.delay > 0) continue;\n    const sf = Math.max(0.3, 1 - d.dz / 300), sq = d.squash || 0;","    if (d.delay > 0) continue;\n    if (V3.live) V3.ent(d.x, d.y + 14, 46, 40, d.dz);\n    const sf = Math.max(0.3, 1 - d.dz / 300), sq = d.squash || 0;")
# rockets
r("if (!last) SMOKE_LAST[r.id] = { x: tx, y: ty, t: now };","if (!last) SMOKE_LAST[r.id] = { x: tx, y: ty, t: now };")
r("                     c: SMOKE_COLS[Math.floor(Math.random() * 2)] });","                     c: SMOKE_COLS[Math.floor(Math.random() * 2)], gy: q.y });")
r("    const q = Math.max(2, Math.round(rad));\n    ctx.fillRect(","    const q = Math.max(2, Math.round(rad));\n    if (V3.live) { V3.dot(s.x, s.gy, s.gy - s.y, f > 0.5 ? SMOKE_COLS[3] : s.c, q * 2, 0.7 * (1 - f)); continue; }\n    ctx.fillRect(")
r("    const dw = im.naturalWidth / 2, dh = im.naturalHeight / 2;\n    ctx.save();\n    ctx.translate(Math.round(q.x), Math.round(q.y - q.h));","    const dw = im.naturalWidth / 2, dh = im.naturalHeight / 2;\n    if (V3.live) V3.ent(q.x, q.y + 40, 110, 80, q.h);\n    ctx.save();\n    ctx.translate(Math.round(q.x), Math.round(q.y - q.h));")
r("      const dh = dw * (im.naturalHeight / im.naturalWidth);\n      ctx.imageSmoothingEnabled = false;\n      ctx.drawImage(im, Math.round(b.x - dw / 2), Math.round(b.y - dh * 0.62)","      const dh = dw * (im.naturalHeight / im.naturalWidth);\n      if (V3.live) { V3.fx(b.x, b.y + dh * 0.38, dw + 4, dh + 4, 0, 2.2, 10); V3.flash(b.x, b.y, 50, 8 * (1 - f), 0xff9040); }\n      ctx.imageSmoothingEnabled = false;\n      ctx.drawImage(im, Math.round(b.x - dw / 2), Math.round(b.y - dh * 0.62)")
r("  for (const b of (cal.on ? [] : (w.blasts || []))) {\n    const f = Math.min(0.999, b.t / T.blastTime);","  for (const b of (cal.on ? [] : (w.blasts || []))) {\n    if (V3.live) V3.ground();\n    const f = Math.min(0.999, b.t / T.blastTime);")
r("    if (f < 0.15) {\n","    if (f < 0.15 && !V3.live) {\n")
r("function drawHotbar(w) {","function drawHotbar(w) {\n  if (V3.fp || V3.busy || (V3.pool && V3.pool.t)) return;")
r("function drawCarryButton() {","function drawCarryButton() {\n  if (V3.fp || V3.busy || (V3.pool && V3.pool.t)) return;")
r("function drawZoomButton() {","function drawZoomButton() {\n  if (V3.fp || V3.busy || (V3.pool && V3.pool.t)) return;")
r("    if (p.npc) {                                       // no ring, tips or bars over her\n      V3.ent(","    if ((V3.pool.t || V3.fp || (V3.busy && V3.busy.hideMe)) && p === localPlayer()) continue;   // leaning over the table, or looking out of his eyes\n    if (V3.busy && V3.busy.hideMate && !p.npc && p !== localPlayer()) continue;   // the other one's on the same seat in St Kilda\n    if (p.npc) {                                       // no ring, tips or bars over her\n      V3.ent(")
# --- St Kilda: bullets don't stop at the edge of the footpath, long words on the phone's button go on two lines, and who's on a ride
r("function lobbyInside(x, y) { return ","function lobbyInside(x, y) { if (x > 30000) return V3.kilda.air(x, y); return ")
r("  ctx.fillText(b.label, b.x, b.y);\n  ctx.textBaseline = 'alphabetic';","  { const W = b.label.split(' '), L = []; for (const q of W) { const k = L.length - 1; if (k >= 0 && (L[k] + ' ' + q).length <= 9) L[k] += ' ' + q; else L.push(q); } if (b.label.length <= 9) { L.length = 0; L.push(b.label); } if (L.length > 2) ctx.font = 'bold 10px ui-sans-serif, system-ui, sans-serif'; L.forEach((q, i) => ctx.fillText(q, b.x, b.y + (i - (L.length - 1) / 2) * (L.length > 2 ? 11 : 13))); }\n  ctx.textBaseline = 'alphabetic';")
r("  if (V3.tripNear && V3.tripNear(p)) return V3.tripLabel(p);","  if (V3.busy && p === localPlayer()) return null; if (V3.tripNear && V3.tripNear(p)) return V3.tripLabel(p);")
# --- what E does, big enough to read and hit on a phone (the writing over his head and the round button). V3.hs: 1 on a computer
r("function carryButton() {","V3.hs = () => { if (!touchSeen || Math.min(innerWidth, innerHeight) > 600) return 1; return innerWidth < innerHeight ? 2 : 1.3; };\nfunction carryButton() {")
r("return label ? { x: ARENA.w - 62, y: ARENA.h - ARENA.wall - 70 - 48, r: 34, label } : null;","const S = V3.hs(); return label ? { x: ARENA.w - 62 - (S - 1) * 30, y: ARENA.h - ARENA.wall - 70 - 48 - (S - 1) * 44, r: 34 * S, label, S } : null;")
r("const ty = p.y - 88 - dzp; ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3;","const S = V3.hs(), ty = p.y - 88 - dzp - (S - 1) * 6; ctx.font = `bold ${S > 1.5 ? 24 : 12 * S}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3 * S;")
r("  { const W = b.label.split(' '), L = [];","  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.S || 1, b.S || 1); ctx.translate(-b.x, -b.y); { const W = b.label.split(' '), L = [];")
r("ctx.fillText(q, b.x, b.y + (i - (L.length - 1) / 2) * (L.length > 2 ? 11 : 13))); }","ctx.fillText(q, b.x, b.y + (i - (L.length - 1) / 2) * (L.length > 2 ? 11 : 13))); } ctx.restore();")
# --- two players starting a run from outside: side by side, not one on top of the other
r("if (inYard(p)) { p.x = BACK_DOOR.x;","if (inYard(p)) { p.x = BACK_DOOR.x - (p === world.players[1] ? 46 : 0);")
# --- the help list
# --- page
r("  const stage = document.getElementById('stage');\n  const req = stage.requestFullscreen","  const stage = document.documentElement;\n  const req = stage.requestFullscreen")
r("<title>","<title>",1)
s=re.sub(r"<title>.*?</title>","<title>Smashed 3D</title>",s,1)
r("  <canvas id=\"game\"></canvas>","  <canvas id=\"v3\" hidden></canvas>\n  <canvas id=\"game\"></canvas>")
r('<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script>','<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script>\n<script src="three.min.js"></script>\n<script src="view3d.js"></script>\n<script src="town.js"></script>\n<script src="town2.js"></script>\n<script src="town3.js"></script>\n<script src="town4.js"></script>\n<script src="kilda.js"></script>\n<script src="kilda-park.js"></script>\n<script src="kilda-rides.js"></script>\n<script src="kilda-shore.js"></script>\n<script src="kilda-pier.js"></script>\n<script src="kilda-strip.js"></script>\n<script src="kilda-pub.js"></script>\n<script src="kilda-cakes.js"></script>\n<script src="kilda-life.js"></script>\n<script src="trip.js"></script>\n<script src="trip2.js"></script>\n<script src="trip3.js"></script>\n<script src="trip4.js"></script>\n<script src="street.js"></script>\n<script src="pool8.js"></script>')
css="""
  /* 3D: the game fills the window; the page's own controls float over it */
  html, body { height: 100%; overflow: hidden; overscroll-behavior: none; }
  body { background: #07060b; padding: 0; display: block; }
  #stage { position: fixed; inset: 0; width: 100%; height: 100%; }
  #v3, #game { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; border-radius: 0; touch-action: none; }
  #v3[hidden] { display: none; }
  #game { background: transparent; border: 0; box-shadow: none; }
  #bar3 { position: fixed; z-index: 20; left: max(10px, env(safe-area-inset-left)); right: max(10px, env(safe-area-inset-right)); top: max(8px, env(safe-area-inset-top)); display: flex; flex-wrap: wrap; gap: 6px; align-items: center; pointer-events: none; }
  #bar3 > * { pointer-events: auto; }
  #bar3 button, #bar3 input, #more3 button, #more3 select { min-height: 38px; }
  #bar3 #netStatus { background: rgba(10,9,14,.6); padding: 4px 8px; border-radius: 4px; }
  #bar3 #netStatus.idle { display: none; }
  #more3 { position: fixed; z-index: 21; left: max(10px, env(safe-area-inset-left)); top: 56px; width: min(560px, calc(100vw - 20px)); max-height: calc(100vh - 70px); overflow: auto; background: rgba(16,14,20,.95); border: 1px solid #3a3342; border-radius: 8px; padding: 14px; }
  #more3[hidden], #rest3[hidden] { display: none; }
  #rest3 { display: contents; }
  #more3 .net { width: 100%; margin: 0 0 10px; }
  #stage #fsBar { display: none !important; }
  @media (max-height: 480px), (max-width: 480px) { #bar3 { gap: 4px; } #bar3 button, #bar3 input { min-height: 34px; padding: 4px 8px; font-size: 13px; } }
</style>"""
k=s.index("</style>");s=s[:k]+css.lstrip('\n')+s[k+len("</style>"):]
glue="""
<script>
// 3D: move the page's controls into a bar over the game
{
  const $ = id => document.getElementById(id), mk = (t, id, txt) => { const e = document.createElement(t); if (id) e.id = id; if (txt) e.textContent = txt; return e; };
  const bar = mk('div', 'bar3'), rest = mk('span', 'rest3'), more = mk('div', 'more3'); more.hidden = true;
  const hide = mk('button', 'hide3', 'Hide'), menu = mk('button', 'menu3', 'Menu');
  for (const id of ['startBtn', 'hostBtn', 'codeIn', 'joinBtn', 'leaveBtn', 'netStatus']) rest.append($(id));
  rest.append($('restart'), $('fsBtn'), menu); bar.append(hide, rest);
  const gfx = mk('button', 'gfx3'); const lab = () => gfx.textContent = 'Lighting: ' + (V3.isFull() ? 'full' : 'lighter'); lab();
  gfx.onclick = () => { if (V3.live) { V3.scale = 1; V3.gfx(!V3.isFull()); lab(); } gfx.blur(); };
  document.body.append(bar, more);
  for (const n of [...document.body.querySelectorAll(':scope > .net, :scope > details')]) more.append(n);
  $('net').append(gfx); $('fpBtn').style.display = 'none';
  hide.onclick = () => { rest.hidden = !rest.hidden; hide.textContent = rest.hidden ? 'Buttons' : 'Hide'; more.hidden = true; hide.blur(); };
  menu.onclick = () => { more.hidden = !more.hidden; menu.blur(); };
  $('game').addEventListener('pointerdown', () => { more.hidden = true; });
  let was = false;                                          // on a phone, tuck the buttons away when a run starts
  setInterval(() => { if (world.started && !was && matchMedia('(pointer:coarse)').matches && !rest.hidden) hide.onclick(); was = world.started;
    const st = $('netStatus'), idle = net.role === 'local' && st.textContent.trim() === 'not connected'; st.classList.toggle('idle', idle); $('leaveBtn').style.display = net.role === 'local' ? 'none' : ''; for (const id of ['hostBtn', 'joinBtn', 'codeIn']) $(id).style.display = net.role === 'local' ? '' : 'none'; $('startBtn').style.display = world.started || net.role === 'client' ? 'none' : ''; $('restart').style.display = world.started && net.role !== 'client' ? '' : 'none'; $('codeIn').style.width = innerWidth < 700 ? '96px' : ''; }, 250);
}
</script>
</body>"""
k=s.rindex("</body>");s=s[:k]+glue.lstrip('\n')+s[k+7:]
z="['Z', 'Zoom'], "
assert s.count(z)==1
s=s.replace(z,z+"['K  /  L', 'Turn the camera  (or drag with right-click)'], ['X', 'Camera back to normal'], ")
h=s.index("const gfx = mk('button'");s=s[:h].replace('V3.live','V3.drawing')+s[h:]
s=s.replace("  if (v) v.hidden = !on;\n","  if (v) v.hidden = !on;\n  V3.drawing = on;\n")
bd="    if (d.t === 'beard' && net.role === 'host') {";assert s.count(bd)==1
s=s.replace(bd,"    if (d.t === 'ks') { V3.kilda.seatFrom(d); return; }                 // the other one's on a ride in St Kilda\n    if (d.t === 'pool' && net.role === 'host') { if (world.players[1] && !world.started) V3.pool.pay(world.players[1], d.d); return; }   // what the guest won or lost at the pool table\n"+bd)
open('game/index.html','w',encoding='utf-8',newline='\n').write(s);print('ok',len(s))
