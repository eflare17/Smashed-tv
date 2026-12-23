// walks the whole town on the keys
(async()=>{const h=await require('./common').start();const ok=(n,c,x)=>console.log(c?'PASS':'FAIL',n,x===undefined?'':JSON.stringify(x));
const p=await h.open({viewport:{width:900,height:506}},'W');await p.waitForFunction(()=>V3.streetReady,null,{timeout:120000});await p.evaluate(()=>{V3.noMirror=true;V3.gfx(false);V3.scale=.6;V3.size();setZoom(1);const w=world.players[0];w.x=20000+27.5*44;w.y=6000+6*44});
const at=()=>p.evaluate(()=>{const w=world.players[0];return[+((w.x-20000)/44).toFixed(1),+((w.y+12.6-6000)/44).toFixed(1)]});
let held={};const keys=async s=>{for(const k of 'wasd'){const on=s.includes(k);if(on&&!held[k]){await p.keyboard.down(k);held[k]=1}if(!on&&held[k]){await p.keyboard.up(k);held[k]=0}}};
// steer towards a point with the keys only; says if it got there
const go=async(name,x,z,tm=60)=>{const t0=Date.now();let last=null,stuck=0;for(;;){const [a,b]=await at();const dx=x-a,dz=z-b;if(Math.hypot(dx,dz)<1.3){await keys('');ok('walk to '+name,true,[a,b]);return true}if(Date.now()-t0>tm*1000||stuck>14){await keys('');ok('walk to '+name,false,[a,b]);return false}if(last&&Math.hypot(a-last[0],b-last[1])<.05)stuck++;else stuck=0;last=[a,b];await keys((dz<-.6?'w':dz>.6?'s':'')+(dx<-.6?'a':dx>.6?'d':''));await p.waitForTimeout(120)}};
const R=JSON.parse(process.argv[2]);for(const r of R){if(!await go(...r)){await p.screenshot({path:`out/stuck_${r[0].replace(/ /g,'_')}.jpg`,type:'jpeg'});await p.evaluate(([x,z])=>{const w=world.players[0];w.x=20000+x*44;w.y=6000+z*44-12.6},[r[1],r[2]])}}
await h.stop()})()
