(() => {
  'use strict';
  const root=document.getElementById('wind-tunnel-exhibit');if(!root)return;
  const $=id=>document.getElementById(id);
  const data=[
    {id:'airfoil',nodes:[729,730,731],name:'NACA 4412 test article',category:'AERODYNAMICS',material:"Not specified in build documentation; satin-steel CAD appearance.",description:"The NACA 4412 test article is a cambered airfoil. Air flowing around its upper and lower surfaces produces a pressure distribution and aerodynamic forces. Its mounting hardware connects it to the measurement and rotation system.",purpose:'AERODYNAMIC TESTING',move:[.1,2.8,.1]},
    {id:'inlet',nodes:[727],name:'Inlet',category:'AIRFLOW CONTROL',material:"Plastic appearance in CAD (translucent blue); polymer not specified.",description:"The inlet guides incoming air into the flow-conditioning section, helping establish the flow path before the air reaches the test article.",purpose:'GUIDE INCOMING AIR',move:[2.5,.15,0]},
    {id:'straws',nodes:[5],name:'Straw flow straightener',category:'AIRFLOW CONTROL',material:"Drinking straws; exact polymer not specified.",description:"The bundle of parallel straws reduces transverse flow and swirl, helping align air with the tunnel axis. The first press-fit bundle fell apart, so the team glued each straw individually to form a stable assembly.",purpose:'REDUCE FLOW SWIRL',move:[.85,.25,-1.85]},
    {id:'acrylic',nodes:[2],name:'Acrylic viewing panel',category:'OBSERVATION',material:"Plexiglass (acrylic / PMMA).",description:"The clear viewing panel allows the team to observe the test article and smoke flow patterns without opening the tunnel. The panel is translucent in this viewer for inspection.",purpose:'VISUAL ACCESS',move:[0,.15,3.0]},
    {id:'top',nodes:[3],name:'Top panel',category:'STRUCTURE',material:"Foam board (documented shell material).",description:"The top panel closes the upper part of the tunnel passage, helping keep airflow within the intended test section.",purpose:'ENCLOSURE',move:[.15,2.0,-.7]},
    {id:'walls',nodes:[4],name:'Tunnel walls',category:'STRUCTURE',material:"Foam board (documented shell material).",description:"The lightweight walls form the tunnel enclosure and define its airflow passage. Foam board was selected as a readily obtainable construction material for the portable project.",purpose:'CONTAIN AND GUIDE AIRFLOW',move:[0,.6,-2.8]},
    {id:'diffuser',nodes:[6],name:'Diffuser',category:'AIRFLOW CONTROL',material:"Black PLA appearance in CAD; fabricated material not confirmed.",description:"The expanding passage connects the test section to the fan. A diffuser slows the flow and can recover static pressure when the expansion is sufficiently gradual.",purpose:'FLOW TRANSITION',move:[-1.65,.8,-.4]},
    {id:'rotor',nodes:[14],name:'Fan rotor',category:'AIRFLOW GENERATION',material:"Plastic and satin-steel appearances in CAD; exact materials not specified.",description:"The rotating fan blades transfer energy to the air, drawing it through the wind tunnel and across the test article.",purpose:'GENERATE AIRFLOW',move:[-3.2,.55,.95]},
    {id:'housing',nodes:[15],name:'Fan housing',category:'STRUCTURE',material:"Matte black plastic appearance in CAD; polymer not specified.",description:"The housing surrounds the fan rotor, provides mounting structure and helps guide airflow through the fan.",purpose:'SUPPORT AND GUIDE FAN FLOW',move:[-2.6,-.25,-1.2]},
    {id:'supports',nodes:[7],name:'Support stands',category:'STRUCTURE',material:"Black PLA appearance in CAD; fabricated material not confirmed.",description:"The support stands position the enclosure and associated components above the base, maintaining their relative alignment and supporting the assembly.",purpose:'STRUCTURAL SUPPORT',move:[0,-1.35,-.8]},
    {id:'base',nodes:[16],name:'Base',category:'STRUCTURE',material:"Unfinished pine appearance in CAD; wood species not confirmed in the build writeup.",description:"The base provides a stable mounting platform for the wind tunnel, keeping the structural and test-rig components positioned relative to one another.",purpose:'STABLE FOUNDATION',move:[0,-2.4,.15]},
    {id:'load1',nodes:[18],name:'Load cell 1',category:'MEASUREMENT',material:"Aluminum, plastic and metal appearances in CAD; exact alloy not specified.",description:"This load cell is one of two force sensors in the test rig. Applied force produces a small change in its strain-gauge electrical signal, which is read through an HX711 module.",purpose:'FORCE SENSING',move:[-.45,-.8,2.1]},
    {id:'load2',nodes:[21],name:'Load cell 2',category:'MEASUREMENT',material:"Aluminum, plastic and metal appearances in CAD; exact alloy not specified.",description:"The second load cell provides another force-measurement input for the test rig. Its signal is conditioned and digitized by the load-cell interface.",purpose:'FORCE SENSING',move:[.55,-1.2,2.8]},
    {id:'servo',nodes:[24],name:'MG90S servo motor',category:'ACTUATION',material:"Mixed electronic and mechanical materials; exact grades not specified.",description:"The modeled MG90S servo rotates the test article to change its orientation relative to the incoming airflow. It allows the control system to set different test angles.",purpose:'TEST-ARTICLE ROTATION',move:[-.8,.35,2.5]},
    {id:'rig',nodes:[30,31,32,33],name:'Test-rig hardware',category:'STRUCTURE',material:"Black PLA and satin-steel CAD appearances; fabricated materials not confirmed.",description:"The test-rig hardware connects and supports the airfoil, load cells and servo. It transfers forces to the sensing system while maintaining the test article's mounting geometry.",purpose:'SUPPORT TEST-RIG COMPONENTS',move:[.35,-1.15,-2.1]},
    {id:'smoke',nodes:[34],name:'Smoke generator',category:'FLOW VISUALIZATION',material:"Mixed metal and plastic appearances in CAD; exact materials not specified.",description:"The smoke generator supplies visible tracer smoke upstream of the test article. The resulting smoke patterns help show how air travels around the model; they are qualitative flow visualization, not direct force measurements.",purpose:'VISUALIZE AIRFLOW',move:[1.3,-.1,3.0]},
    {id:'brackets',nodes:[37],name:'Corner brackets',category:'STRUCTURE',material:"Black PLA appearance in CAD; fabricated material not confirmed.",description:"The corner brackets connect and reinforce sections of the enclosure, helping the structure retain its intended shape and alignment.",purpose:'STRUCTURAL CONNECTION',move:[0,1.4,-3.4]},
    {id:'breadboard',nodes:[46],name:'Breadboard',category:'ELECTRONICS',material:"Plastic housing and conductive metal contacts; exact grades not specified.",description:"The breadboard allows circuit connections to be prototyped without permanent soldering. It provides an organized interface between the microcontroller, sensors and control wiring.",purpose:'CIRCUIT PROTOTYPING',move:[-.15,-2.1,2.2]},
    {id:'uno',nodes:[49],name:'Arduino UNO R4 WiFi',category:'CONTROL SYSTEM',material:"Printed circuit board, electronic components and metal connectors; exact grades not specified.",description:"The Arduino UNO R4 WiFi is the programmable controller represented in the assembly. It coordinates the actuator and communicates with the sensor interfaces.",purpose:'PROGRAMMABLE CONTROL',move:[-1.35,-1.9,3.2]},
    {id:'hx1',nodes:[621],name:'HX711 module 1',category:'SIGNAL PROCESSING',material:"Printed circuit board, electronic components and metal pins; exact grades not specified.",description:"The first HX711 interface amplifies the small differential output from a load cell and converts it to a digital measurement for the Arduino.",purpose:'LOAD-CELL SIGNAL INTERFACE',move:[1.55,-1.85,2.5]},
    {id:'hx2',nodes:[660],name:'HX711 module 2',category:'SIGNAL PROCESSING',material:"Printed circuit board, electronic components and metal pins; exact grades not specified.",description:"The second HX711 interface provides a separate digital readout channel for the second load cell.",purpose:'LOAD-CELL SIGNAL INTERFACE',move:[2.25,-1.25,2.8]},
    {id:'fasteners',nodes:[699],name:'Fasteners',category:'STRUCTURE',material:"Steel hardware identified in the CAD part names; exact grades vary by fastener.",description:"Screws and other fasteners mechanically secure the structural and test-rig components, allowing the parts to remain aligned and attached during operation.",purpose:'SECURE COMPONENTS',move:[-.25,-1.55,-3.0]},
    {id:'wires',nodes:[726],name:'Wiring',category:'ELECTRONICS',material:"Conductive metal and insulating jackets; exact conductor and insulation materials not specified.",description:"The wiring carries power and signals between the microcontroller, servo and measurement electronics.",purpose:'ELECTRICAL CONNECTION',move:[.9,.85,2.6]}
  ];
  const byId=Object.fromEntries(data.map((p,i)=>[p.id,{...p,index:i}]));
  const controls=['wt-progress','wt-assemble','wt-explode','wt-left','wt-right','wt-reset'].map($);
  const fallback=$('wt-fallback'), status=$('wt-load-status'), preview=$('wt-preview-label'), local=$('wt-local-file');
  const viewport=$('wt-viewport'),stage=$('wt-stage'),range=$('wt-progress'),marker=$('wt-marker');
  let selected='airfoil',refresh=()=>{},busy=false,ready=false;
  const num=n=>String(n).padStart(2,'0');
  function select(id){
    const p=byId[id];if(!p)return;
    selected=id;$('wt-detail-id').textContent='COMPONENT '+num(p.index+1);$('wt-tag').textContent=p.category;
    $('wt-name').textContent=p.name;$('wt-description').textContent=p.description;$('wt-material').textContent=p.material;$('wt-purpose').textContent='FUNCTION / '+p.purpose;
    root.querySelectorAll('.wt-part').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===id)));refresh();
  }
  for(const p of data){
    const b=document.createElement('button');b.type='button';b.className='wt-part';b.dataset.part=p.id;
    const n=document.createElement('span');n.className='wt-num';n.textContent=num(byId[p.id].index+1);
    b.append(n,document.createTextNode(p.name));b.addEventListener('click',()=>select(p.id));$('wt-part-list').append(b);
  }
  select('airfoil');
  function fail(message){status.textContent=message;preview.hidden=false;fallback.hidden=false;controls.forEach(c=>c.disabled=true);root.classList.remove('is-ready');}
  async function getBytes(blob){
    const first=new Uint8Array(await blob.slice(0,2).arrayBuffer());
    if(first[0]===31&&first[1]===139){
      if(!('DecompressionStream' in window))throw Error('This browser cannot decompress the CAD asset.');
      return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    return blob.arrayBuffer();
  }
  async function load(blob){
    if(busy||ready)return;busy=true;preview.hidden=true;status.textContent='Reading original CAD geometry…';
    let renderer;
    try{
      const [T,mod,bytes]=await Promise.all([import('https://esm.sh/three@0.159.0'),import('https://esm.sh/three@0.159.0/examples/jsm/loaders/GLTFLoader.js'),getBytes(blob)]);
      const gltf=await new mod.GLTFLoader().parseAsync(bytes,'');
      const actual=gltf.scene;actual.updateMatrixWorld(true);
      const indices=new Map();
      actual.traverse(o=>{const a=gltf.parser.associations.get(o);if(a&&Number.isInteger(a.nodes))indices.set(a.nodes,o);});
      // Confirm the supplied CAD export's original hierarchy and every selected node.
      if(!indices.has(0)||indices.get(0).name.indexOf('Wind_Tunnel')<0&&indices.get(0).name.indexOf('Wind Tunnel')<0)throw Error('This is not the expected Wind Tunnel CAD export.');
      for(const p of data)for(const i of p.nodes)if(!indices.has(i))throw Error('Missing CAD component '+i);
      const scene=new T.Scene(),assembly=new T.Group();scene.add(assembly);assembly.add(actual);
      actual.rotation.y=Math.PI/2;
      actual.updateMatrixWorld(true);
      const initial=new T.Box3().setFromObject(actual),extent=initial.getSize(new T.Vector3());
      actual.scale.multiplyScalar(10/Math.max(extent.x,extent.y,extent.z));
      actual.updateMatrixWorld(true);
      const modelCenter=new T.Box3().setFromObject(actual).getCenter(new T.Vector3());actual.position.sub(modelCenter);
      actual.updateMatrixWorld(true);
      const groups={},bounds={},materials=[],pickable=[],moves={};
      for(const p of data){
        const group=new T.Group();group.name=p.name;group.userData.part=p.id;assembly.add(group);
        scene.updateMatrixWorld(true);
        for(const index of p.nodes){group.attach(indices.get(index));}
        const clones=new Map();
        group.traverse(o=>{
          if(!o.isMesh)return;
          o.userData.part=p.id;pickable.push(o);
          const clone=m=>{
            if(clones.has(m))return clones.get(m);
            const q=m.clone();
            // Preserve exported colors and make the original acrylic panel transparent.
            if(q.isMeshStandardMaterial){q.metalness=Math.min(q.metalness,.3);q.roughness=Math.max(q.roughness,.45);}
            if(p.id==='acrylic'){q.transparent=true;q.opacity=.24;q.depthWrite=false;}
            clones.set(m,q);materials.push({id:p.id,m:q,color:q.color&&q.color.clone(),emissive:q.emissive&&q.emissive.clone()});return q;
          };
          o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
        });
        group.updateMatrixWorld(true);groups[p.id]=group;bounds[p.id]=new T.Box3().setFromObject(group);moves[p.id]=new T.Vector3(...p.move);
      }
      // Verify every rendered CAD mesh belongs to a selectable functional group.
      let remaining=0;actual.traverse(o=>{if(o.isMesh)remaining++;});
      if(remaining)throw Error('Unassigned CAD meshes: '+remaining);
      renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setClearColor(0x10130f,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
      renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
      viewport.append(renderer.domElement);
      const canvas=renderer.domElement;canvas.setAttribute('aria-label','Original Fusion 360 wind tunnel CAD. Select a component or drag horizontally to rotate.');
      scene.add(new T.HemisphereLight(0xf1f6df,0x4d5949,2.35));
      const key=new T.DirectionalLight(0xffffff,3.4);key.position.set(4,9,8);scene.add(key);
      const fill=new T.DirectionalLight(0xc1d1b8,1.8);fill.position.set(-7,5,-5);scene.add(fill);
      const camera=new T.OrthographicCamera(-8,8,5,-5,.1,120),ray=new T.Raycaster(),pointer=new T.Vector2();
      const center=new T.Vector3(),tmp=new T.Vector3(),highlight=new T.Color(0xc9ed64);
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
      let progress=0,target=0,yaw=.46,goalYaw=.46,frame=0,hover=null,drag=null,suppressClick=false,prior='',lastW=0,lastH=0,lost=false;
      function queue(){if(!frame&&!lost)frame=requestAnimationFrame(render);}
      refresh=queue;
      function updateHighlight(){
        const state=selected+'|'+(hover||'');if(state===prior)return;prior=state;
        for(const m of materials){
          const on=m.id===selected,over=m.id===hover&&!on;
          if(m.color){m.m.color.copy(m.color);if(on||over)m.m.color.lerp(highlight,on?.38:.20);}
          if(m.emissive){m.m.emissive.copy(m.emissive);if(on||over)m.m.emissive.copy(highlight).multiplyScalar(on?.16:.065);}
        }
      }
      function render(){
        frame=0;if(lost)return;
        progress=reduced.matches?target:progress+(target-progress)*.17;yaw=reduced.matches?goalYaw:yaw+(goalYaw-yaw)*.18;
        if(Math.abs(target-progress)<.0007)progress=target;if(Math.abs(goalYaw-yaw)<.0007)yaw=goalYaw;
        const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;
        const world=new T.Box3();
        for(const p of data){groups[p.id].position.copy(moves[p.id]).multiplyScalar(progress);world.union(bounds[p.id].clone().translate(groups[p.id].position));}
        world.getCenter(center);camera.position.set(center.x+Math.sin(yaw)*18,center.y+8.9,center.z+Math.cos(yaw)*18);camera.lookAt(center);camera.updateMatrixWorld(true);
        let mx=0,my=0;
        for(const p of data){const b=bounds[p.id].clone().translate(groups[p.id].position);
          for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
            tmp.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);mx=Math.max(mx,Math.abs(tmp.x));my=Math.max(my,Math.abs(tmp.y));
          }
        }
        const aspect=w/h,half=Math.max(my*1.23,mx/aspect*1.15,1);
        camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
        if(lastW!==w||lastH!==h){renderer.setSize(w,h,false);lastW=w;lastH=h;}
        updateHighlight();renderer.render(scene,camera);
        const b=bounds[selected];b.getCenter(tmp).add(groups[selected].position);tmp.y=b.max.y+groups[selected].position.y+.06;tmp.project(camera);
        marker.hidden=Math.abs(tmp.x)>1||Math.abs(tmp.y)>1;
        if(!marker.hidden){marker.textContent=num(byId[selected].index+1)+' / '+byId[selected].name.toUpperCase();
          const halfW=Math.min(w/2-12,marker.offsetWidth/2+10);marker.style.left=Math.max(halfW,Math.min(w-halfW,(tmp.x+1)*w/2))+'px';marker.style.top=Math.max(43,Math.min(h-22,(1-tmp.y)*h/2-7))+'px';
        }
        if(progress!==target||yaw!==goalYaw)queue();
      }
      function setProgress(value,scroll){
        target=Math.max(0,Math.min(1,value));range.value=Math.round(target*100);$('wt-percent').textContent=Math.round(target*100)+'%';
        $('wt-stage-state').textContent=target<.02?'ASSEMBLED':target>.98?'FULLY EXPLODED':'EXPLODED VIEW';
        if(scroll)stage.scrollTop=target*(stage.scrollHeight-stage.clientHeight);queue();
      }
      function pick(e){
        const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
        ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(pickable,false);
        // Allow selection of internal components through the translucent acrylic.
        return (hits.find(h=>h.object.userData.part!=='acrylic')||hits[0])?.object.userData.part||null;
      }
      canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType!=='touch')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,moved:false};suppressClick=false;});
      canvas.addEventListener('pointermove',e=>{
        if(drag&&drag.id===e.pointerId){
          const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
          if(!drag.moved&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)*1.25){drag.moved=true;try{canvas.setPointerCapture(e.pointerId);}catch(_){}canvas.classList.add('is-dragging');}
          if(drag.moved){goalYaw-=(e.clientX-drag.last)*.009;drag.last=e.clientX;queue();return;}
        }
        if(e.pointerType==='touch')return;const id=pick(e);if(id!==hover){hover=id;canvas.style.cursor=id?'pointer':'grab';queue();}
      });
      const end=e=>{if(drag&&drag.id===e.pointerId){suppressClick=drag.moved;drag=null;canvas.classList.remove('is-dragging');}};
      canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
      canvas.addEventListener('pointerleave',()=>{hover=null;queue();});
      canvas.addEventListener('click',e=>{if(suppressClick){suppressClick=false;return;}const id=pick(e);if(id)select(id);});
      stage.addEventListener('scroll',()=>{const max=stage.scrollHeight-stage.clientHeight;if(max>0)setProgress(stage.scrollTop/max,false);},{passive:true});
      range.addEventListener('input',()=>setProgress(Number(range.value)/100,true));$('wt-assemble').addEventListener('click',()=>setProgress(0,true));
      $('wt-explode').addEventListener('click',()=>setProgress(1,true));$('wt-left').addEventListener('click',()=>{goalYaw-=Math.PI/4;queue();});
      $('wt-right').addEventListener('click',()=>{goalYaw+=Math.PI/4;queue();});$('wt-reset').addEventListener('click',()=>{goalYaw=.46;queue();});
      if('ResizeObserver' in window)new ResizeObserver(queue).observe(viewport);else window.addEventListener('resize',queue);
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);canvas.hidden=true;marker.hidden=true;fail('The graphics context was lost. Reload the page to retry the CAD viewer.');preview.hidden=true;});
      fallback.hidden=true;root.classList.add('is-ready');controls.forEach(c=>c.disabled=false);ready=true;setProgress(0,true);queue();
    }catch(error){if(renderer)renderer.dispose();console.error('Wind tunnel CAD:',error);fail('The original CAD model could not be loaded. Select the converted wind-tunnel-cad.glb.gz file to preview it, or use the original CAD link below.');}
    finally{busy=false;}
  }
  local.addEventListener('change',()=>{if(local.files&&local.files[0])load(local.files[0]);});
  (async()=>{
    try{
      const url=new URL('../assets/models/wind-tunnel-cad.glb.gz',location.href);
      const res=await fetch(url);
      if(!res.ok)throw Error('CAD asset not published');
      await load(await res.blob());
    }catch(error){fail('Original CAD asset awaiting publication. Select the converted CAD file to preview it locally, or view the original CAD link below.');}
  })();
})();