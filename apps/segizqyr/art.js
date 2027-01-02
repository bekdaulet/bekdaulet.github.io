// Pictures of the game.
(function(){
// Places in four seasons, the campfire, the players' animals and the signs of the eight sides are painted pictures in img/ (made with GPT, see art_src/). The year and the star are drawn here.
const PL='home kitchen yard street hall class office market mountain water road workshop garden online'.split(' ');
const pic=(n,alt)=>`<img class="pic" src="img/${n}.webp" width="1000" height="528" decoding="async" alt="${String(alt||'').replace(/"/g,'&quot;')}">`;
const file=(place,w)=>`${PL.includes(place)?place:'home'}-${w%4}`;
const scene=(place,w,alt)=>pic(file(place,w),alt),camp=alt=>pic('camp',alt);
const who=k=>`<img class="who" src="img/who-${k*3%8}.webp" width="56" height="56" alt="">`;
// signs of the eight sides
const icon=k=>`<img class="si" src="img/${k}.webp" width="40" height="40" alt="">`;
const pt=(a,r,c=150)=>[c+r*Math.cos(a),c+r*Math.sin(a)].map(v=>v.toFixed(1)).join(' ');
const SC=['#d6698c','#3f8f46','#d9762b','#5b86c4'];
// the year: one mark for every scene around an eight-sided stone; the stone gets more cut faces as the year goes on, whatever is chosen
function year(total,done,label){const per=total/4,part=done/total;let m='';for(let i=0;i<total;i++){const a=-Math.PI/2+2*Math.PI*(i+.5)/total,s=Math.floor(i/per);m+=`<path d="M${pt(a,118)}L${pt(a,i<done?134:128)}" stroke="${i<done?SC[s]:'var(--line)'}" stroke-width="${total>40?4:9}" stroke-linecap="round"/>`}
  const A=i=>-Math.PI/2+Math.PI/8+i*Math.PI/4;let g='';for(let i=0;i<8;i++){const on=part>=(i+1)/8-.001,hf=part>i/8;g+=`<path d="M${pt(A(i),100)}L${pt(A(i+1),100)}L${pt(A(i+1),58)}L${pt(A(i),58)}z" fill="${hf?['#7ccbd6','#4fb0bf','#2f96a8','#1f8194','#2f96a8','#4fb0bf','#7ccbd6','#a5dfe6'][i]:'var(--stone)'}" opacity="${hf&&!on?.55:1}" stroke="var(--bg)" stroke-width="2"/>`}
  g+=`<path d="M${[0,1,2,3,4,5,6,7].map(i=>pt(A(i),58)).join('L')}z" fill="${part>=1?'#d8f3f6':'var(--stone2)'}"/>`;
  return `<svg class="year" viewBox="0 0 300 300" role="img" aria-label="${done} ${label||total}">${g}${m}<text x="150" y="145" text-anchor="middle" class="yt ${part>=1?'dk':''}">${done}</text><text x="150" y="166" text-anchor="middle" class="ys ${part>=1?'dk':''}">${label||total}</text></svg>`}
// result: eight points, the longer the stronger inside this person. v: {side: 0..1}; only: sides to light up
function star(v,only){const k=Object.keys(v);let g='';[40,70,100].forEach(r=>g+=`<path d="M${k.map((_,i)=>pt(-Math.PI/2+i*Math.PI/4,r)).join('L')}z" fill="none" stroke="var(--line)" stroke-width="1.500"/>`);
  k.forEach((s,i)=>{const a=-Math.PI/2+i*Math.PI/4,r=34+66*v[s],c=window.SIDES.find(x=>x[0]===s)[4],on=!only||only.includes(s),L=pt(a-.36,24),R=pt(a+.36,24);g+=`<path d="M150 150L${L}L${pt(a,r)}L${R}z" fill="${on?c:'var(--stone)'}"/><path d="M150 150L${pt(a,r)}L${R}z" fill="#000" opacity=".16"/>`;const [x,y]=pt(a,124).split(' ');g+=`<g transform="translate(${x-12} ${y-12})" style="color:${on?c:'var(--soft)'}" class="sc"><image href="img/${s}.webp" x="-3" y="-7" width="30" height="30"${on?'':' opacity=".35"'}/><text x="12" y="37" text-anchor="middle" class="sn">${window.SIDES.find(z=>z[0]===s)[1]}</text></g>`});
  return `<svg class="star" viewBox="-8 8 316 304" role="img" aria-label="${window.SIDES.map(x=>x[1]).join(', ')}">${g}</svg>`}
window.ART={pic,scene,camp,icon,year,star,who,SC,places:PL};
})();
