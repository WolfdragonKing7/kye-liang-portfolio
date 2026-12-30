(() => {
  document.querySelectorAll('.year').forEach(el => el.textContent = new Date().getFullYear());
  const menu = document.querySelector('.menu-toggle'), nav = document.querySelector('nav');
  if (menu && nav) menu.addEventListener('click', () => nav.classList.toggle('open'));
  const stage = document.querySelector('.machine-stage');
  if (!stage) return;
  const el = id => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  function draw(){
    const r=stage.getBoundingClientRect(), travel=Math.max(1,stage.offsetHeight-innerHeight);
    const p=reduce?0:clamp(-r.top/travel,0,1), e=p*p*(3-2*p);
    el('body-part').style.transform=`translateY(${-e*88}px) scale(${1-e*.035})`;
    el('chassis').style.transform=`translateY(${e*78}px)`;
    el('engine').style.transform=`translateY(${e*135}px) scale(${1-e*.04})`;
    const move=(id,x,y)=>{const n=el(id);if(n)n.style.transform=`translate(${x}px,${y}px)`};
    move('transmission',e*28,e*150);move('driveshaft',e*70,e*172);move('differential',e*130,e*145);
    el('wheel-a').style.transform=`translate(${-e*130}px,${e*110}px)`;
    el('wheel-b').style.transform=`translate(${e*130}px,${e*110}px)`;
    el('shadow').style.opacity=String(.35-e*.2); el('labels').style.opacity=String(.85*e);
    el('progress').textContent=`${Math.round(p*100)}% EXPLODED`;
    el('step').textContent=p<.18?'01 — ASSEMBLED':p<.48?'02 — SYSTEMS SEPARATING':p<.82?'03 — COMPONENT BREAKDOWN':'04 — EXPLODED VIEW';
  }
  let busy=false; addEventListener('scroll',()=>{if(!busy){requestAnimationFrame(()=>{draw();busy=false});busy=true}},{passive:true}); addEventListener('resize',draw); draw();
})();