// A run starts while you're halfway through the laughing clowns: you're off the game, and no money goes into the run.  node kilda-runpay.js
(async () => {
  const K = require('./kilda-common'), h = await K.start(), p = await h.go({ viewport: { width: 768, height: 432 } }, 'PAY');
  await K.put(p, 48.5, -8.8);
  const r = await p.evaluate(async () => { const wait = ms => new Promise(f => setTimeout(f, ms)), me = world.players[0]; me.coins = 20; const c = V3.kilda.rides.clowns; c.open(); await wait(300); c.play(); await wait(300); const paid = me.coins, was = !!V3.busy; startGame(); await wait(2500); return { paid, was, started: world.started, after: me.coins, busy: !!V3.busy, normal: typeof T.testCash === 'number' ? T.testCash : 0 }; });
  const ok = r.paid === 15 && r.was && r.started && r.after === r.normal && !r.busy;
  console.log((ok ? 'PASS' : 'FAIL') + ' a run starting mid-game: ' + JSON.stringify(r)); await h.stop(); process.exit(ok ? 0 : 1);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
