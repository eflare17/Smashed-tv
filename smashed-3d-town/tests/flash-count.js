// counts flashes. S: one array per picture, 20 pictures a second, each the brightness (0 to 1) of every little square of the screen.
// A flash is a pair of changes, up then down or down then up, of 10% or more, where the darker side is under 80%. The rule: never more than 3 a second.
// The first version of this (inside flash.js) could never count anything: before the first change its marker followed the brightness both ways, so the change was always nothing.
const count=(S,C)=>{const n=S.length,N=S[0].length,fl=[];for(let i=0;i<N;i++){const ev=[];let hi=S[0][i],lo=hi,ext=hi,dir=0;for(let t=1;t<n;t++){const v=S[t][i];
 if(!dir){hi=Math.max(hi,v);lo=Math.min(lo,v);if(v<=hi-.1&&v<.8){ev.push(t);dir=-1;ext=v}else if(v>=lo+.1&&lo<.8){ev.push(t);dir=1;ext=v}continue}
 if(dir>0&&v>ext)ext=v;else if(dir<0&&v<ext)ext=v;const d=v-ext;if((dir>0&&d<=-.1&&v<.8)||(dir<0&&d>=.1&&ext<.8)){ev.push(t);dir=d>0?1:-1;ext=v}}fl.push(ev)}
 const per=new Array(n).fill(0),where={};let most=0,worst=0,at=0;for(let t=0;t<n;t++){let c=0;for(let i=0;i<N;i++){let k=0;for(const x of fl[i])if(x>t-20&&x<=t)k++;if(k>most)most=k;if(k>6){c++;where[(i%C)+','+(i/C|0)]=1}}per[t]=c/N;if(per[t]>worst){worst=per[t];at=t}}
 return{pictures:n,share:+worst.toFixed(4),at,per,mostInASecond:most/2,where:Object.keys(where)}};
if(typeof module!=='undefined'){module.exports=count;
 // node flash-count.js : checks the counter itself on made-up pictures
 if(require.main===module){const mk=(hz,a,b,n=80)=>Array.from({length:n},(_,t)=>[Math.floor(t*hz/10+1e-9)%2?a:b,.5]);const T=[['5 a second, black and white',mk(5,0,1),5,.5],['4 a second, faint but over 10%',mk(4,.3,.45),4,.5],['2 a second is allowed',mk(2,0,1),2,0],['5 a second but under 10%: not a flash',mk(5,.5,.56),0,0],['a slow fade',Array.from({length:80},(_,t)=>[t/80,.5]),.5,0],['still',mk(5,.4,.4),0,0]];let bad=0;for(const [n,S,m,sh] of T){const r=count(S,2),ok=Math.abs(r.mostInASecond-m)<=.5&&r.share===sh;if(!ok)bad++;console.log(ok?'PASS':'FAIL',n,r.mostInASecond,'a second, share',r.share)}process.exit(bad?1:0)}}
