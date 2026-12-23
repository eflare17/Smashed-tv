// two players: getting off a ride somewhere else (V.moveMe) works for the host and the guest, and won't throw anyone out of bounds
(async()=>{const PP=+(process.env.PEER||9000);const ok=(n,c,x)=>console.log(c?'PASS':'FAIL',n,x===undefined?'':JSON.stringify(x));const {PeerServer}=require('peer');PeerServer({port:PP,host:'127.0.0.1',path:'/'});
process.env.ONLY=process.env.ONLY||'none';const K=require('./kilda-common'),h=await K.start(),o={viewport:{width:480,height:270}};const [A,B]=await Promise.all([h.go(o,'HOST'),h.go(o,'GUEST')]);for(const p of [A,B]){await p.evaluate(P=>{Object.assign(PEER_OPTS,{host:'127.0.0.1',port:P,path:'/',secure:false});PEER_OPTS.config.iceServers=[]},PP);await K.light(p)}
await A.click('#hostBtn');await A.waitForTimeout(2500);await B.fill('#codeIn',await A.evaluate(()=>net.code));await B.click('#joinBtn');await A.waitForFunction(()=>world.players.length===2,null,{timeout:30000});await K.put(A,20,12,0);await K.put(A,24,12,1);await B.waitForTimeout(1500);
const mv=(p,x,z)=>p.evaluate(([x,z])=>V3.kilda.moveMe(x,z),[x,z]),near=(a,x,z)=>Math.hypot(a[0]-x,a[1]-z)<.6;let a;
await mv(A,30,14);await A.waitForTimeout(600);a=await K.at(A,0);ok('host moves',near(a,30,14),a);
await mv(B,10,18);await A.waitForTimeout(900);a=await K.at(A,1);ok('guest moves',near(a,10,18),a);
await mv(B,100,18);await A.waitForTimeout(900);a=await K.at(A,1);ok('too far is refused',near(a,10,18),a);
await mv(B,10,-6);await A.waitForTimeout(900);a=await K.at(A,1);ok('into a building lands on the footpath instead',a[1]>3.4,a);
await h.stop();process.exit()})().catch(e=>{console.log('STOPPED',e.message);process.exit(1)})
