(async()=>{const ok=(n,c,x)=>console.log(c?'PASS':'FAIL',n,x===undefined?'':JSON.stringify(x));const {spawn}=require('child_process');const ps=spawn('node',['peer-server.js'],{stdio:'inherit'});await new Promise(r=>setTimeout(r,1500));
const h=await require('./common').start();const o={viewport:{width:560,height:315}};const A=await h.open(o,'HOST'),B=await h.open(o,'GUEST');
for(const p of [A,B]){await p.waitForFunction(()=>V3.streetReady,null,{timeout:120000});await p.evaluate(()=>{Object.assign(PEER_OPTS,{host:'127.0.0.1',port:9000,path:'/',secure:false});PEER_OPTS.config.iceServers=[];V3.gfx(false);V3.scale=.6;V3.size()})}
await A.click('#hostBtn');await A.waitForFunction(()=>net&&net.code,null,{timeout:60000}).catch(()=>{});await A.waitForTimeout(2500);const code=await A.evaluate(()=>net.code);await B.fill('#codeIn',code);await B.click('#joinBtn');await A.waitForFunction(()=>world.players.length===2,null,{timeout:60000}).catch(()=>{});await B.waitForTimeout(5000);ok('connected',await A.evaluate(()=>world.players.length)===2);
await A.evaluate(()=>{world.players.forEach((q,i)=>{q.x=20000+(-166+i*2.4)*44;q.y=6000+110.6*44})});await A.waitForTimeout(2500);
const pos=()=>A.evaluate(()=>[Math.round(world.players[1].x),Math.round(world.players[1].y)]);await B.evaluate(()=>document.activeElement.blur());
for(const [k,dx,dy] of [['a',-1,0],['w',0,-1],['s',0,1],['d',1,0]]){const a=await pos();await B.keyboard.down(k);await B.waitForTimeout(900);await B.keyboard.up(k);await B.waitForTimeout(500);const b=await pos();ok('guest walks '+k+' at the lake',(b[0]-a[0])*dx+(b[1]-a[1])*dy>40,[a,b])}
const g=await B.evaluate(()=>net.view.players.map(p=>[Math.round(p.x),Math.round(p.y)]));const hh=await A.evaluate(()=>world.players.map(p=>[Math.round(p.x),Math.round(p.y)]));ok('both see each other in the same place',g.every((q,i)=>Math.hypot(q[0]-hh[i][0],q[1]-hh[i][1])<25),[g,hh]);
await A.evaluate(()=>{const q=world.players[1];q.x=20000-163.4*44;q.y=6000+109*44-12.6});await B.waitForTimeout(1500);ok('guest sees the cow prompt',await B.evaluate(()=>lobbyLabel(net.view,localMe()))==='MOO');
// guest on a ramp
await A.evaluate(()=>{const q=world.players[1];q.x=20000+(-152)*44;q.y=6000+76*44-12.6});await B.waitForTimeout(1500);ok('guest stands up on the ramp on both screens',await A.evaluate(()=>V3.hop(world.players[1])/2.2>.6)&&await B.evaluate(()=>V3.hop(net.view.players[1])/2.2>.6));
await B.screenshot({path:'out/c_g.jpg',type:'jpeg'});await A.screenshot({path:'out/c_h.jpg',type:'jpeg'});
await A.click('#startBtn');await A.waitForTimeout(2500);ok('Start from the lake puts both in the arena',await A.evaluate(()=>world.started&&world.players.every(p=>p.x<900))&&await B.evaluate(()=>net.view.started&&net.view.players.every(p=>p.x<900)));
await h.stop();ps.kill();
process.exit()})()
