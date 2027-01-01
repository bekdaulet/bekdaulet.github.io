// Measuring and choosing scenes. No screen here, so that tests can run it in Node.
// Model: each answer shows one talent i. Chance to be picked as "most" ~ exp(A*x_i), as "least" ~ exp(-A*x_i) among the rest.
// x_i has the prior N(0,1). We take the most probable x and its error matrix; a scene that was swapped or left out adds nothing.
(function(){
const A=.9, TEMPER=.8; // TEMPER < 1: answers also have their own pull that we do not know, so each choice counts a little less. Set with tests/verify.mjs.
function parse(txt,n,keys){const out={};let k;for(const l of txt.trim().split('\n')){if(l[0]==='#'){k=l.split(' ').slice(1);continue}const p=l.split('|'),num=parseInt(p[0]);
  const t=k||keys[num];(out[num]??=[]).push({id:p[0],num,place:p[1],tags:p[2]?p[2].split(','):[],title:p[3],q:p[4],o:p.slice(5,5+n),end:p[5+n],t})}return out}
const inverse=H=>{const n=H.length,M=H.map((r,i)=>[...r,...Array.from({length:n},(_,j)=>+(i===j))]);for(let i=0;i<n;i++){const p=M[i][i];for(let c=i;c<2*n;c++)M[i][c]/=p;for(let r=0;r<n;r++)if(r!==i){const f=M[r][i];if(f)for(let c=i;c<2*n;c++)M[r][c]-=f*M[i][c]}}return M.map(r=>r.slice(n))};
// data: [{t:[indexes], b:index, w:index|null, m:index|null (the closer one of the two left over, third tap), o:[own pull of each answer]}]. The own pull comes from pull.js: answers that sound nobler than
// their neighbours get chosen a little more often for that reason alone, so choosing them counts a little less.
function fit(n,data){let x=Array(n).fill(0),C;for(let it=0;it<15;it++){const g=x.map(v=>-v),H=x.map((_,i)=>x.map((_,j)=>+(i===j)));
  const part=(set,ch,sg,o)=>{const e=set.map((i,k)=>Math.exp(sg*(A*x[i]+(o?o[k]:0)))),s=e.reduce((a,b)=>a+b),p=e.map(v=>v/s);set.forEach((i,a)=>{g[i]+=TEMPER*sg*A*((i===ch)-p[a]);set.forEach((j,b)=>H[i][j]+=TEMPER*A*A*p[a]*((a===b)-p[b]))})};
  for(const d of data){part(d.t,d.b,1,d.o);if(d.w!=null)part(d.t.filter(i=>i!==d.b),d.w,-1,d.o&&d.o.filter((_,k)=>d.t[k]!==d.b));if(d.m!=null){const r=i=>i!==d.b&&i!==d.w;part(d.t.filter(r),d.m,1,d.o&&d.o.filter((_,k)=>r(d.t[k])))}}
  C=inverse(H);let m=0;x=x.map((v,i)=>{let s=0;for(let j=0;j<n;j++)s+=C[i][j]*g[j];m=Math.max(m,Math.abs(s));return v+Math.max(-1,Math.min(1,s))});if(m<1e-4)break}
  return {x,C}}
function chol(C){const n=C.length,L=C.map(()=>Array(n).fill(0));for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let s=C[i][j];for(let k=0;k<j;k++)s-=L[i][k]*L[j][k];L[i][j]=i===j?Math.sqrt(Math.max(s,1e-9)):s/L[j][j]}return L}
const rng=s=>()=>{s=(s*1664525+1013904223)>>>0;return (s+.5)/4294967296};
// chance to be among the first k, and where the rank lies in 80 of 100 draws
function ranks(f,k,draws=1200){const n=f.x.length,L=chol(f.C),r=rng(11),inK=Array(n).fill(0),R=f.x.map(()=>[]);for(let d=0;d<draws;d++){const z=Array.from({length:n},()=>Math.sqrt(-2*Math.log(r()))*Math.cos(6.283185*r()));const v=f.x.map((m,i)=>{let s=m;for(let j=0;j<=i;j++)s+=L[i][j]*z[j];return s});[...v.keys()].sort((a,b)=>v[b]-v[a]).forEach((i,p)=>{R[i].push(p+1);if(p<k)inK[i]++})}
  return f.x.map((m,i)=>{const s=R[i].sort((a,b)=>a-b);return {i,x:m,se:Math.sqrt(f.C[i][i]),p:inK[i]/draws,lo:s[Math.floor(draws*.1)],hi:s[Math.floor(draws*.9)]}}).sort((a,b)=>b.x-a.x)}
// four talents for the next campfire question: wide open ones near the border of the first k, never two that met there before if it can be helped
function fire(f,k,used,met,rnd=Math.random){const n=f.x.length,so=[...f.x].sort((a,b)=>b-a),cut=(so[k-1]+so[k])/2;
  const w=f.x.map((m,i)=>{const v=f.C[i][i];return (used[i]||0)>=6?-1:v*Math.exp(-((m-cut)**2)/(2*(v+.12)))*(.85+.3*rnd())/(1+.25*(used[i]||0))});
  const pool=[...w.keys()].filter(i=>w[i]>=0).sort((a,b)=>w[b]-w[a]).slice(0,11);if(pool.length<4)return null;let best=null,bs=-1;
  for(let a=0;a<pool.length;a++)for(let b=a+1;b<pool.length;b++)for(let c=b+1;c<pool.length;c++)for(let d=c+1;d<pool.length;d++){const q=[pool[a],pool[b],pool[c],pool[d]];let s=q.reduce((z,i)=>z+w[i],0);for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(met[Math.min(q[i],q[j])+'-'+Math.max(q[i],q[j])])s*=.82;if(s>bs){bs=s;best=q}}
  return best}
const NEED=['j','s','k','p'];
// may this variant be shown to a person with this life and these switches?
const suits=(v,life,off)=>v.tags.every(t=>NEED.includes(t)?life.includes(t):!off.includes(t));
// variants of a number, best first: unseen before seen, those close to one's own life before general ones
function variants(list,life,off,seen,salt=0){return list.filter(v=>suits(v,life,off)).map((v,i)=>({v,s:(seen[v.id]||0)*100-(v.tags.some(t=>life.includes(t))?3:0)+((v.num*7+i*5+salt)%4)})).sort((a,b)=>a.s-b.s).map(o=>o.v)}
// do two halves of the game tell the same story? About 0 for blind tapping.
function agree(n,data){const half=[0,1].map(h=>{const a=Array(n).fill(0),c=Array(n).fill(0);data.forEach((d,k)=>{if(k%2===h){d.t.forEach(i=>c[i]++);a[d.b]++;if(d.w!=null)a[d.w]--}});return a.map((v,i)=>v/(c[i]+1))}),m=half.map(a=>a.reduce((x,y)=>x+y,0)/n);let q=0,r=0,t=0;for(let i=0;i<n;i++){const u=half[0][i]-m[0],v=half[1][i]-m[1];q+=u*v;r+=u*u;t+=v*v}return r&&t?q/Math.sqrt(r*t):0}
window.CORE={agree,A,TEMPER,parse,fit,ranks,fire,variants,suits,rng};
})();
