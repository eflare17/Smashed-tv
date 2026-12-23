// node flash.js kind : plays the whole trip at a steady 20 pictures a second and counts flashes (WCAG: more than 3 in a second over more than about 3% of the screen is not on)
(async()=>{const h=await require('./common').start();const kind=process.argv[2];const p=await h.open({viewport:{width:384,height:216}},'F');await p.waitForFunction(()=>V3.tripReady,null,{timeout:240000});
await p.evaluate(kind=>{let fake=performance.now();performance.now=()=>fake;const C=48,Rw=27,c=document.createElement('canvas');c.width=C;c.height=Rw;const g=c.getContext('2d',{willReadFrequently:true}),v=document.getElementById('v3');const L=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};window.S=[];window.M=[];window.log=[];const e=V3.end;V3.chk=1e15;V3.end=w=>{e(w);if(V3.fp||V3.trip.after>18){g.drawImage(v,0,0,C,Rw);const d=g.getImageData(0,0,C,Rw).data,o=new Float32Array(C*Rw);let m=0;for(let i=0;i<o.length;i++){o[i]=.2126*L(d[i*4])+.7152*L(d[i*4+1])+.0722*L(d[i*4+2]);m+=o[i]}S.push(o);M.push(m/o.length);log.push([V3.trip.st,V3.trip.s])}else if(window.began)window.done=1};
const tick=()=>{fake+=50;requestAnimationFrame(tick)};requestAnimationFrame(tick);const w=world.players[0];w.x=330;w.y=300;V3.tripStart(w,kind);window.began=1;
 // a bit of looking about, like a person would
 setInterval(()=>{},1e9)},kind);
const t0=Date.now();await p.waitForFunction(()=>window.done,null,{timeout:1500000,polling:2000}).catch(()=>console.log('did not finish'));
console.log(kind,await p.evaluate(()=>{const n=S.length,N=S[0].length,fl=[];// for each cell, when each half-flash (a change of 10% or more, the other way from the last) happened
 for(let i=0;i<N;i++){const ev=[];let ext=S[0][i],dir=0;for(let t=1;t<n;t++){const v=S[t][i];if(dir>=0&&v>ext)ext=v;else if(dir<=0&&v<ext)ext=v;const d=v-ext;if((dir>=0&&d<=-.1&&v<.8)||(dir<=0&&d>=.1&&ext<.8)){ev.push(t);dir=d>0?1:-1;ext=v}}fl.push(ev)}
 const per=new Float32Array(n);let worst=0,wt=0;for(let t=0;t<n;t++){let c=0;for(const ev of fl){let k=0;for(const x of ev)if(x>t-20&&x<=t)k++;if(k>6)c++}per[t]=c/N;if(per[t]>worst){worst=per[t];wt=t}}
 // the whole picture's brightness, biggest jump in a quarter second
 let j=0,jt=0;for(let t=5;t<n;t++){const d=Math.abs(M[t]-M[t-5]);if(d>j){j=d;jt=t}}
 const by={};log.forEach(([st],t)=>{by[st]=Math.max(by[st]||0,per[t])});return JSON.stringify({frames:n,seconds:n/20,worstShareFlashingOver3perSec:+worst.toFixed(4),at:log[wt],byStage:by,biggestJump:+j.toFixed(3),jumpAt:log[jt]})}),'took',(Date.now()-t0)/1000|0,'s');await h.stop()})()
