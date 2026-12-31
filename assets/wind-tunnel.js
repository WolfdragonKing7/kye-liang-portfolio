(() => {
  'use strict';
  const root = document.getElementById('wind-tunnel-exhibit');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const data = [
    {id:'base',name:'Structural base',category:'STRUCTURE',description:'Supports the wind tunnel assembly and provides a stable foundation for the test section and its mounted components.',purpose:'STRUCTURAL SUPPORT',move:[0,-1.35,0]},
    {id:'shell',name:'Foam-board shell',category:'STRUCTURE',description:'Foam board forms the tunnel enclosure, helping guide airflow through the test section and housing the internal components.',purpose:'ENCLOSURE / AIRFLOW GUIDANCE',move:[0,2.4,-1.1]},
    {id:'straws',name:'Flow straightener',category:'AIRFLOW CONTROL',description:'Parallel straws help straighten incoming air and reduce swirl before it reaches the test article. During construction, our team glued the straws individually after the initial assembly fell apart.',purpose:'REDUCE FLOW SWIRL',move:[-2.1,0.35,0]},
    {id:'window',name:'Plexiglass window',category:'OBSERVATION',description:'The transparent viewing panel lets observers see the test article and smoke patterns inside the wind tunnel.',purpose:'VISUAL ACCESS TO THE TEST SECTION',move:[0,0.25,2.9]},
    {id:'object',name:'Aircraft test object',category:'AERODYNAMICS',description:'The test article is placed in the airflow to study aerodynamic behavior. The project included a Boeing X-48 model as its second test object; this silhouette is a simplified representation.',purpose:'AERODYNAMIC TESTING',move:[0.3,3.2,0.8]},
    {id:'fan',name:'Outlet fan',category:'AIRFLOW GENERATION',description:'The fan draws air and smoke through the tunnel and produces airflow across the test section.',purpose:'GENERATE AIRFLOW',move:[2.5,0.4,0]},
    {id:'servo',name:'Servo motor',category:'ACTUATION',description:'The servo motor rotates the test object so the team can observe its behavior at different orientations.',purpose:'TEST-OBJECT ROTATION',move:[-0.5,-0.1,2.5]},
    {id:'load',name:'Load cells',category:'MEASUREMENT',description:'Load cells convert applied mechanical force into a small electrical signal. They are used to obtain force measurements from the test-object mounting system.',purpose:'FORCE SENSING',move:[2.1,-1.25,2.15]},
    {id:'arduino',name:'Arduino board',category:'CONTROL SYSTEM',description:'The Arduino is the programmable microcontroller used to control the servo motors and interface with electronic components.',purpose:'MICROCONTROLLER',move:[-2.2,-0.65,2.6]},
    {id:'hx711',name:'HX711 module',category:'SIGNAL PROCESSING',description:'The HX711 amplifies and digitizes the small electrical signals from the load cells so a microcontroller can read them.',purpose:'LOAD-CELL SIGNAL INTERFACE',move:[2.7,-0.2,3.05]},
    {id:'smoke',name:'Smoke generator',category:'FLOW VISUALIZATION',description:'Introduces visible smoke into the airflow, allowing the team to observe flow patterns around the test article.',purpose:'VISUALIZE AIRFLOW',move:[-2.2,-0.45,-2.5]}
  ];
  const byId = Object.fromEntries(data.map((p,i)=>[p.id,{...p,index:i}]));
  const controls = ['wt-progress','wt-assemble','wt-explode','wt-left','wt-right','wt-reset'].map($);
  let selected='straws', refresh=()=>{};
  const number = n => String(n).padStart(2,'0');
  const select = id => {
    const p=byId[id]; if(!p)return;
    selected=id;
    $('wt-detail-id').textContent='COMPONENT '+number(p.index+1);
    $('wt-tag').textContent=p.category;
    $('wt-name').textContent=p.name;
    $('wt-description').textContent=p.description;
    $('wt-purpose').textContent='FUNCTION / '+p.purpose;
    root.querySelectorAll('.wt-part').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===id)));
    refresh();
  };
  for(const p of data){
    const button=document.createElement('button');button.type='button';button.className='wt-part';button.dataset.part=p.id;
    const num=document.createElement('span');num.className='wt-num';num.textContent=number(byId[p.id].index+1);
    button.append(num,document.createTextNode(p.name));button.addEventListener('click',()=>select(p.id));$('wt-part-list').append(button);
  }
  select('straws');
  const fallback=$('wt-fallback');
  const fail=()=>{fallback.querySelector('span').textContent='3D rendering is unavailable on this device. Explore the component descriptions below or view the original CAD model.';};
  const T=window.THREE;
  if(!T){fail();return;}
  let renderer;
  try {renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}
  catch(error){fail();return;}
  const viewport=$('wt-viewport'),stage=$('wt-stage'),range=$('wt-progress'),marker=$('wt-marker');
  const scene=new T.Scene();
  renderer.setClearColor(0x10130f,0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  renderer.domElement.setAttribute('aria-label','Three-dimensional wind tunnel. Select a component or drag horizontally to rotate.');
  viewport.append(renderer.domElement);
  const canvas=renderer.domElement;
  scene.add(new T.HemisphereLight(0xf1f6df,0x363c32,2.15));
  const key=new T.DirectionalLight(0xffffff,3.1);key.position.set(4,9,8);scene.add(key);
  const fill=new T.DirectionalLight(0xb9d1ae,1.5);fill.position.set(-7,5,-5);scene.add(fill);
  const camera=new T.OrthographicCamera(-8,8,5,-5,.1,120);
  const assembly=new T.Group();scene.add(assembly);
  const groups={},move={},pickable=[],materials=[];
  for(const p of data){
    const group=new T.Group();group.name=p.name;group.userData.part=p.id;
    assembly.add(group);groups[p.id]=group;move[p.id]=new T.Vector3(...p.move);
  }
  const mat=(id,color,opts={})=>{
    const m=new T.MeshStandardMaterial({color,roughness:.66,metalness:.12,...opts});
    materials.push({id,m,base:m.color.clone(),emissive:m.emissive.clone()});
    return m;
  };
  const m={
    base:mat('base',0x687661),baseEdge:mat('base',0x404d3c),
    foam:mat('shell',0xc9c8b7,{roughness:.95}),foamEdge:mat('shell',0x9caa90,{roughness:.9}),
    straw:mat('straws',0xd3d0b3,{roughness:.9}),strawFrame:mat('straws',0x78846a),
    glass:mat('window',0xa1d0c4,{transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide,roughness:.14,metalness:.05}),
    glassEdge:mat('window',0x82b7aa,{transparent:true,opacity:.78,roughness:.26}),
    aircraft:mat('object',0xa3b97e,{roughness:.5,metalness:.3}),aircraftTop:mat('object',0xc5d3a5,{roughness:.52}),
    fan:mat('fan',0x454f48,{roughness:.62,metalness:.2}),blade:mat('fan',0x8e9c95,{roughness:.48,metalness:.3}),hub:mat('fan',0x303b34,{metalness:.3}),
    servo:mat('servo',0x607e94),servoCap:mat('servo',0x93a9b6),servoShaft:mat('servo',0xd1d6cf,{metalness:.65,roughness:.28}),
    load:mat('load',0xb3bfc1,{metalness:.65,roughness:.3}),loadInset:mat('load',0x596965),loadBolt:mat('load',0x4f5956,{metalness:.6}),
    arduino:mat('arduino',0x277f75,{roughness:.55}),arduinoChip:mat('arduino',0x252e2b),arduinoMetal:mat('arduino',0xc6cbc3,{metalness:.65,roughness:.28}),arduinoPin:mat('arduino',0xbeb287,{metalness:.55}),
    hx:mat('hx711',0x60844a),hxChip:mat('hx711',0x262e26),hxPin:mat('hx711',0xc5b990,{metalness:.6}),
    smoke:mat('smoke',0x63736c),smokeCap:mat('smoke',0x9daaa1),smokePipe:mat('smoke',0xc0cbc4,{metalness:.4,roughness:.36}),smokeDark:mat('smoke',0x343e37)
  };
  function mesh(id,geometry,material,x,y,z,rotation){
    const obj=new T.Mesh(geometry,material);obj.position.set(x,y,z);
    if(rotation)obj.rotation.set(...rotation);
    obj.userData.part=id;groups[id].add(obj);pickable.push(obj);return obj;
  }
  function box(id,x,y,z,sx,sy,sz,material){return mesh(id,new T.BoxGeometry(sx,sy,sz),material,x,y,z);}
  function cylinder(id,x,y,z,r,length,material,axis='y',segments=24,open=false){
    return mesh(id,new T.CylinderGeometry(r,r,length,segments,1,open),material,x,y,z,axis==='x'?[0,0,Math.PI/2]:axis==='z'?[Math.PI/2,0,0]:null);
  }
  function ring(id,x,y,z,outer,inner,material,axis='x',segments=24){
    return mesh(id,new T.RingGeometry(inner,outer,segments),material,x,y,z,axis==='x'?[0,Math.PI/2,0]:axis==='y'?[Math.PI/2,0,0]:null);
  }
  function flatShape(id,points,y,depth,material,x=0,z=0){
    const shape=new T.Shape();points.forEach((p,i)=>i?shape.lineTo(p[0],p[1]):shape.moveTo(p[0],p[1]));shape.closePath();
    return mesh(id,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1}),material,x,y,z,[-Math.PI/2,0,0]);
  }
  function fanBlade(angle){
    const shape=new T.Shape();
    shape.moveTo(.23,-.08);shape.quadraticCurveTo(.61,-.26,1.03,-.18);
    shape.quadraticCurveTo(1.15,.02,1.0,.21);
    shape.quadraticCurveTo(.62,.30,.25,.09);shape.closePath();
    const blade=mesh('fan',new T.ExtrudeGeometry(shape,{depth:.06,bevelEnabled:false}),m.blade,4.57,1.28,0,[0,Math.PI/2,angle]);
    return blade;
  }
  // Structural base and raised electronics platform.
  box('base',0,-.14,0,9.0,.24,3.25,m.base);
  box('base',-.3,-.15,2.0,3.8,.14,1.35,m.baseEdge);
  for(const x of [-3.8,3.8])for(const z of [-1.2,1.2])box('base',x,-.35,z,.55,.18,.46,m.baseEdge);
  // Foam-board enclosure is shown as a cutaway: rear panel, roof rails, end frames.
  box('shell',0,1.25,-1.49,8.6,2.5,.16,m.foam);
  box('shell',0,2.5,-1.16,8.6,.15,.68,m.foam);
  box('shell',0,2.5,1.39,8.6,.15,.28,m.foam);
  box('shell',0,.07,1.49,8.6,.14,.14,m.foamEdge);
  for(const x of [-4.22,4.22]){
    for(const z of [-1.44,1.44])box('shell',x,1.28,z,.18,2.53,.18,m.foam);
    box('shell',x,2.5,0,.19,.17,3.04,m.foam);
    box('shell',x,.05,0,.19,.16,3.04,m.foamEdge);
  }
  // Transparent viewing panel with a thin frame.
  box('window',.16,1.28,1.54,6.55,2.12,.035,m.glass);
  for(const y of [.22,2.34])box('window',.16,y,1.56,6.6,.055,.055,m.glassEdge);
  for(const x of [-3.12,3.44])box('window',x,1.28,1.56,.055,2.16,.055,m.glassEdge);
  // Open-ended tubes, representing the documented straw flow straightener.
  const strawOuter=new T.CylinderGeometry(.205,.205,.82,14,1,true);
  const strawRim=new T.RingGeometry(.155,.205,14);
  const strawSide=mat('straws',0xd3d0b3,{side:T.DoubleSide,roughness:.95});
  const rimMat=mat('straws',0xe0ddc2,{side:T.DoubleSide,roughness:.9});
  for(let row=0;row<5;row++)for(let col=0;col<6;col++){
    const y=.33+row*.46,z=-1.13+col*.45,x=-3.25;
    mesh('straws',strawOuter,strawSide,x,y,z,[0,0,Math.PI/2]);
    for(const dx of [-.41,.41])mesh('straws',strawRim,rimMat,x+dx,y,z,[0,Math.PI/2,0]);
  }
  for(const z of [-1.40,1.40])box('straws',-3.25,1.25,z,.9,2.5,.09,m.strawFrame);
  for(const y of [.04,2.47])box('straws',-3.25,y,0,.9,.09,2.85,m.strawFrame);
  // Blended-wing silhouette inspired by the project's second test article.
  flatShape('object',[[-1.12,0],[-.34,-.33],[.55,-1.18],[.9,-1.10],[.61,-.31],[1.03,-.22],[1.12,0],[1.03,.22],[.61,.31],[.9,1.10],[.55,1.18],[-.34,.33]],1.48,.10,m.aircraft);
  flatShape('object',[[-1.08,0],[-.47,-.19],[.57,-.15],[.95,0],[.57,.15],[-.47,.19]],1.58,.12,m.aircraftTop);
  for(const z of [-.25,.25])box('object',.55,1.72,z,.45,.1,.14,m.aircraft);
  // Outlet fan frame, blades, annular shroud and hub.
  for(const y of [.03,2.53])box('fan',4.43,y,0,.54,.16,2.76,m.fan);
  for(const z of [-1.3,1.3])box('fan',4.43,1.28,z,.54,2.5,.16,m.fan);
  const fanShell=mat('fan',0x545f57,{side:T.DoubleSide,roughness:.57});
  cylinder('fan',4.43,1.28,0,1.19,.50,fanShell,'x',36,true);
  const fanRing=mat('fan',0x46524b,{side:T.DoubleSide});
  for(const x of [4.18,4.68])ring('fan',x,1.28,0,1.19,1.06,fanRing,'x',40);
  for(let i=0;i<7;i++)fanBlade(i*Math.PI*2/7);
  cylinder('fan',4.61,1.28,0,.26,.28,m.hub,'x',24);
  // Servo housing, flange, shaft and mount.
  box('servo',0,.70,0,.71,.70,.72,m.servo);
  box('servo',0,1.05,0,.82,.12,.82,m.servoCap);
  cylinder('servo',0,1.22,0,.08,.31,m.servoShaft);
  box('servo',0,1.4,0,.86,.06,.14,m.servoShaft);
  // Two load cells with strain-gauge region and mounting bolts.
  for(const z of [-.43,.43]){
    box('load',0,.22,z,1.15,.19,.29,m.load);
    box('load',-.06,.325,z,.37,.022,.2,m.loadInset);
    for(const x of [-.39,.40])cylinder('load',x,.345,z,.055,.035,m.loadBolt,'y',12);
  }
  // Arduino-like PCB with USB connector, microcontroller, headers and pins.
  box('arduino',-1.2,.05,1.99,1.34,.085,.83,m.arduino);
  box('arduino',-1.17,.14,1.92,.42,.10,.39,m.arduinoChip);
  box('arduino',-1.78,.19,1.99,.23,.19,.28,m.arduinoMetal);
  box('arduino',-.7,.16,2.20,.31,.16,.13,m.arduinoChip);
  for(const z of [1.63,2.35])for(let i=0;i<10;i++){
    box('arduino',-1.75+i*.114,.15,z,.073,.13,.09,m.arduinoChip);
    box('arduino',-1.75+i*.114,.24,z,.035,.06,.035,m.arduinoPin);
  }
  for(const x of [-1.52,-.88])box('arduino',x,.12,2.11,.10,.07,.13,m.arduinoMetal);
  // HX711 interface PCB and terminal pins.
  box('hx711',.85,.055,2.01,.77,.078,.47,m.hx);
  box('hx711',.85,.13,2.01,.26,.09,.2,m.hxChip);
  for(const x of [.53,1.17])for(let i=0;i<4;i++)box('hx711',x,.15,1.85+i*.105,.05,.13,.05,m.hxPin);
  // Smoke generator enclosure, vent and outlet nozzle.
  box('smoke',-5.23,.62,0,1.12,1.23,1.15,m.smoke);
  box('smoke',-5.23,1.25,0,1.05,.09,1.08,m.smokeCap);
  cylinder('smoke',-4.51,1.0,0,.115,.54,m.smokePipe,'x',20,true);
  const nozzle=mat('smoke',0xb4c4ba,{side:T.DoubleSide,metalness:.3});
  ring('smoke',-4.22,1.0,0,.115,.075,nozzle,'x',20);
  for(let i=0;i<4;i++)box('smoke',-5.795,.38+i*.15,0,.035,.045,.50,m.smokeDark);

  let progress=0,target=0,yaw=.56,goalYaw=.56,frame=0,hover=null,drag=null;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const ray=new T.Raycaster(),pointer=new T.Vector2();
  const bounds=Object.fromEntries(data.map(p=>[p.id,new T.Box3().setFromObject(groups[p.id])]));
  const center=new T.Vector3(),size=new T.Vector3(),tmp=new T.Vector3();
  const highlight=new T.Color(0xc9ed64);
  let priorHighlight='';
  function highlightParts(){
    const key=selected+'|'+(hover||'');if(key===priorHighlight)return;priorHighlight=key;
    for(const {id,m:material,base,emissive} of materials){
      const on=id===selected, over=id===hover&&!on;
      material.color.copy(base);material.emissive.copy(emissive);
      if(on||over){material.color.lerp(highlight,on?.34:.18);material.emissive.copy(highlight).multiplyScalar(on?.10:.045);}
    }
  }
  function projectMarker(){
    const b=bounds[selected];if(!b){marker.hidden=true;return;}
    b.getCenter(tmp).add(groups[selected].position);tmp.y=b.max.y+groups[selected].position.y+.08;
    tmp.project(camera);
    if(Math.abs(tmp.x)>1||Math.abs(tmp.y)>1){marker.hidden=true;return;}
    const w=viewport.clientWidth,h=viewport.clientHeight;
    marker.hidden=false;marker.textContent=number(byId[selected].index+1)+' / '+byId[selected].name.toUpperCase();
    const half=Math.min(w/2-12,marker.offsetWidth/2+10);
    marker.style.left=Math.max(half,Math.min(w-half,(tmp.x+1)*w/2))+'px';
    marker.style.top=Math.max(44,Math.min(h-22,(1-tmp.y)*h/2-9))+'px';
  }
  function render(){
    frame=0;
    progress=reduced.matches?target:progress+(target-progress)*.16;
    yaw=reduced.matches?goalYaw:yaw+(goalYaw-yaw)*.18;
    if(Math.abs(target-progress)<.0007)progress=target;
    if(Math.abs(goalYaw-yaw)<.0007)yaw=goalYaw;
    const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;
    const world=new T.Box3();
    for(const p of data){groups[p.id].position.copy(move[p.id]).multiplyScalar(progress);world.union(bounds[p.id].clone().translate(groups[p.id].position));}
    world.getCenter(center);world.getSize(size);
    camera.position.set(center.x+Math.sin(yaw)*18,center.y+10.3,center.z+Math.cos(yaw)*18);
    camera.lookAt(center);
    camera.updateMatrixWorld(true);
    // Fit visible group bounds in camera space, avoiding clipping at full separation.
    let mx=0,my=0;
    for(const p of data){
      const b=bounds[p.id].clone().translate(groups[p.id].position);
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
        tmp.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);mx=Math.max(mx,Math.abs(tmp.x));my=Math.max(my,Math.abs(tmp.y));
      }
    }
    const aspect=w/h,half=Math.max(my*1.21,mx/aspect*1.14,1);
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
    if(canvas.clientWidth!==w||canvas.clientHeight!==h||renderer.getSize(new T.Vector2()).x!==w||renderer.getSize(new T.Vector2()).y!==h)renderer.setSize(w,h,false);
    highlightParts();renderer.render(scene,camera);projectMarker();
    if(progress!==target||yaw!==goalYaw)queue();
  }
  function queue(){if(!frame)frame=requestAnimationFrame(render);}
  refresh=queue;
  function setProgress(value,scroll){
    target=Math.max(0,Math.min(1,value));
    range.value=Math.round(target*100);
    $('wt-percent').textContent=Math.round(target*100)+'%';
    $('wt-stage-state').textContent=target<.02?'ASSEMBLED':target>.98?'FULLY EXPLODED':'EXPLODED VIEW';
    if(scroll){const max=stage.scrollHeight-stage.clientHeight;stage.scrollTop=target*max;}
    queue();
  }
  function pick(event){
    const r=canvas.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(pickable,false);
    return hits.length?hits[0].object.userData.part:null;
  }
  let suppressClick=false;
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType!=='touch')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,moved:false};suppressClick=false;});
  canvas.addEventListener('pointermove',e=>{
    if(drag&&drag.id===e.pointerId){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)*1.25){drag.moved=true;try{canvas.setPointerCapture(e.pointerId);}catch(_){}canvas.classList.add('is-dragging');}
      if(drag.moved){goalYaw-=(e.clientX-drag.last)*.009;drag.last=e.clientX;queue();return;}
    }
    if(e.pointerType==='touch')return;
    const id=pick(e);if(id!==hover){hover=id;canvas.style.cursor=id?'pointer':'grab';queue();}
  });
  const endDrag=e=>{if(drag&&drag.id===e.pointerId){suppressClick=drag.moved;drag=null;canvas.classList.remove('is-dragging');}};
  canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
  canvas.addEventListener('pointerleave',()=>{hover=null;queue();});
  canvas.addEventListener('click',e=>{if(suppressClick){suppressClick=false;return;}const id=pick(e);if(id)select(id);});
  stage.addEventListener('scroll',()=>{const max=stage.scrollHeight-stage.clientHeight;if(max>0)setProgress(stage.scrollTop/max,false);},{passive:true});
  range.addEventListener('input',()=>setProgress(Number(range.value)/100,true));
  $('wt-assemble').addEventListener('click',()=>setProgress(0,true));
  $('wt-explode').addEventListener('click',()=>setProgress(1,true));
  $('wt-left').addEventListener('click',()=>{goalYaw-=Math.PI/4;queue();});
  $('wt-right').addEventListener('click',()=>{goalYaw+=Math.PI/4;queue();});
  $('wt-reset').addEventListener('click',()=>{goalYaw=.56;queue();});
  if('ResizeObserver' in window)new ResizeObserver(queue).observe(viewport);
  else window.addEventListener('resize',queue);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();cancelAnimationFrame(frame);frame=0;canvas.hidden=true;fallback.hidden=false;fail();root.classList.remove('is-ready');controls.forEach(c=>c.disabled=true);marker.hidden=true;});
  fallback.hidden=true;root.classList.add('is-ready');controls.forEach(c=>c.disabled=false);
  setProgress(0,true);queue();
})();