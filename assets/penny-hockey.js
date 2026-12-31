(() => {
  'use strict';
  const root=document.getElementById('penny-hockey-exhibit');if(!root)return;
  const $=id=>document.getElementById(id);
  const data=[
  {
    "id": "surface",
    "nodes": [
      0
    ],
    "name": "Playing surface",
    "category": "PLAYING FIELD",
    "description": "The 12.7 mm (½ in) playing board supports the penny as it slides. Two 22.225 mm (⅞ in) goal openings were enlarged to help the penny fall through smoothly. The graphic belongs on the top face and moves with the playing surface.",
    "purpose": "GAMEPLAY AND SCORING",
    "move": [
      0,
      -0.35,
      0.45
    ],
    "material": "Wood board (oak appearance in CAD); playing-surface sticker"
  },
  {
    "id": "frame",
    "nodes": [
      1
    ],
    "name": "Perimeter frame",
    "category": "STRUCTURE",
    "description": "The perimeter walls retain the penny inside the play area. The documented wall dimensions are ¾ in wide and 1¼ in tall; the CAD frame rises ¾ in above the playing surface.",
    "purpose": "CONTAIN THE PENNY",
    "move": [
      0,
      1.9,
      -2.55
    ],
    "material": "Wood (oak appearance in CAD; exact stock species not documented)"
  },
  {
    "name": "Obstacle peg 1",
    "id": "peg1",
    "nodes": [
      2
    ],
    "move": [
      -1.1,
      2.6,
      0
    ],
    "category": "GAMEPLAY",
    "description": "A 9.525 mm (⅜ in) diameter wooden obstacle extends 19.05 mm (¾ in) above the surface. The five pegs form a 1–3–1 arrangement inspired by a basketball zone defense, redirecting the penny and making shots more challenging.",
    "purpose": "REDIRECT THE PENNY",
    "material": "Wood dowel (oak appearance in CAD)"
  },
  {
    "name": "Obstacle peg 2",
    "id": "peg2",
    "nodes": [
      3
    ],
    "move": [
      -0.1,
      2.5,
      -1.25
    ],
    "category": "GAMEPLAY",
    "description": "A 9.525 mm (⅜ in) diameter wooden obstacle extends 19.05 mm (¾ in) above the surface. The five pegs form a 1–3–1 arrangement inspired by a basketball zone defense, redirecting the penny and making shots more challenging.",
    "purpose": "REDIRECT THE PENNY",
    "material": "Wood dowel (oak appearance in CAD)"
  },
  {
    "name": "Obstacle peg 3",
    "id": "peg3",
    "nodes": [
      4
    ],
    "move": [
      0,
      3.55,
      0
    ],
    "category": "GAMEPLAY",
    "description": "A 9.525 mm (⅜ in) diameter wooden obstacle extends 19.05 mm (¾ in) above the surface. The five pegs form a 1–3–1 arrangement inspired by a basketball zone defense, redirecting the penny and making shots more challenging.",
    "purpose": "REDIRECT THE PENNY",
    "material": "Wood dowel (oak appearance in CAD)"
  },
  {
    "name": "Obstacle peg 4",
    "id": "peg4",
    "nodes": [
      5
    ],
    "move": [
      0.1,
      2.5,
      1.3
    ],
    "category": "GAMEPLAY",
    "description": "A 9.525 mm (⅜ in) diameter wooden obstacle extends 19.05 mm (¾ in) above the surface. The five pegs form a 1–3–1 arrangement inspired by a basketball zone defense, redirecting the penny and making shots more challenging.",
    "purpose": "REDIRECT THE PENNY",
    "material": "Wood dowel (oak appearance in CAD)"
  },
  {
    "name": "Obstacle peg 5",
    "id": "peg5",
    "nodes": [
      6
    ],
    "move": [
      1.1,
      2.6,
      0
    ],
    "category": "GAMEPLAY",
    "description": "A 9.525 mm (⅜ in) diameter wooden obstacle extends 19.05 mm (¾ in) above the surface. The five pegs form a 1–3–1 arrangement inspired by a basketball zone defense, redirecting the penny and making shots more challenging.",
    "purpose": "REDIRECT THE PENNY",
    "material": "Wood dowel (oak appearance in CAD)"
  },
  {
    "name": "Support foot 1",
    "id": "foot1",
    "nodes": [
      7
    ],
    "move": [
      -1.4,
      -2,
      -1.15
    ],
    "category": "STRUCTURE",
    "description": "This corner support extends 25.4 mm (1 in) below the playing board. The four supports elevate the game board and provide a stable base.",
    "purpose": "SUPPORT AND ELEVATE THE BOARD",
    "material": "Wood (oak appearance in CAD; exact stock species not documented)"
  },
  {
    "name": "Support foot 2",
    "id": "foot2",
    "nodes": [
      8
    ],
    "move": [
      1.4,
      -2,
      -1.15
    ],
    "category": "STRUCTURE",
    "description": "This corner support extends 25.4 mm (1 in) below the playing board. The four supports elevate the game board and provide a stable base.",
    "purpose": "SUPPORT AND ELEVATE THE BOARD",
    "material": "Wood (oak appearance in CAD; exact stock species not documented)"
  },
  {
    "name": "Support foot 3",
    "id": "foot3",
    "nodes": [
      9
    ],
    "move": [
      1.4,
      -2,
      1.15
    ],
    "category": "STRUCTURE",
    "description": "This corner support extends 25.4 mm (1 in) below the playing board. The four supports elevate the game board and provide a stable base.",
    "purpose": "SUPPORT AND ELEVATE THE BOARD",
    "material": "Wood (oak appearance in CAD; exact stock species not documented)"
  },
  {
    "name": "Support foot 4",
    "id": "foot4",
    "nodes": [
      10
    ],
    "move": [
      -1.4,
      -2,
      1.15
    ],
    "category": "STRUCTURE",
    "description": "This corner support extends 25.4 mm (1 in) below the playing board. The four supports elevate the game board and provide a stable base.",
    "purpose": "SUPPORT AND ELEVATE THE BOARD",
    "material": "Wood (oak appearance in CAD; exact stock species not documented)"
  }
];
  const byId=Object.fromEntries(data.map((p,i)=>[p.id,{...p,index:i}]));
  const controls=['ph-progress','ph-assemble','ph-explode','ph-left','ph-right','ph-reset'].map($);
  const fallback=$('ph-fallback'), status=$('ph-load-status'), preview=$('ph-preview-label'), local=$('ph-local-file');
  const viewport=$('ph-viewport'),stage=$('ph-stage'),range=$('ph-progress'),marker=$('ph-marker');
  let selected='surface',refresh=()=>{},busy=false,ready=false;
  const num=n=>String(n).padStart(2,'0');
  function select(id){
    const p=byId[id];if(!p)return;
    selected=id;$('ph-detail-id').textContent='COMPONENT '+num(p.index+1);$('ph-tag').textContent=p.category;
    $('ph-name').textContent=p.name;$('ph-description').textContent=p.description;$('ph-material').textContent=p.material;$('ph-purpose').textContent='FUNCTION / '+p.purpose;
    root.querySelectorAll('.ph-part').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===id)));refresh();
  }
  for(const p of data){
    const b=document.createElement('button');b.type='button';b.className='ph-part';b.dataset.part=p.id;
    const n=document.createElement('span');n.className='ph-num';n.textContent=num(byId[p.id].index+1);
    b.append(n,document.createTextNode(p.name));b.addEventListener('click',()=>select(p.id));$('ph-part-list').append(b);
  }
  select('surface');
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
      // Match the names and node indices of the eleven verified CAD-derived sections.
      for(const p of data)for(const i of p.nodes){
        if(!indices.has(i)||gltf.parser.json.nodes[i]?.name!==p.name)throw Error('Unexpected CAD section '+i+': '+p.name);
      }
      const scene=new T.Scene(),assembly=new T.Group();scene.add(assembly);assembly.add(actual);
      actual.updateMatrixWorld(true);
      const initial=new T.Box3().setFromObject(actual),extent=initial.getSize(new T.Vector3());
      actual.scale.multiplyScalar(10/Math.max(extent.x,extent.y,extent.z));
      actual.updateMatrixWorld(true);
      const modelCenter=new T.Box3().setFromObject(actual).getCenter(new T.Vector3());actual.position.sub(modelCenter);
      actual.updateMatrixWorld(true);

      // STEP exports oak as black and omits appearance textures. Reconstruct a
      // neutral natural-oak finish without altering any CAD geometry.
      function makeOakTexture(){
        const size=384,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
        const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size);
        let seed=1937;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
        const rows=Array.from({length:size},()=>rng()-.5);
        for(let y=0;y<size;y++)for(let x=0;x<size;x++){
          const t=y+2.3*Math.sin(x*.017+y*.042)+1.1*Math.sin(x*.036+y*.018);
          const grain=Math.sin(t*.33)+.44*Math.sin(t*.78)+.23*Math.sin(t*1.64);
          const fine=rows[Math.max(0,Math.min(size-1,Math.floor(t)))]*4+(rng()-.5)*3;
          const variation=grain*4.8+Math.sin(t*.036)*3.2+fine;
          const i=(y*size+x)*4;
          image.data[i]=194+variation;image.data[i+1]=153+variation*.92;image.data[i+2]=107+variation*.77;image.data[i+3]=255;
        }
        ctx.putImageData(image,0,0);
        const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
      }
      const oak=makeOakTexture();
      // The original decal image is not embedded in STEP. An original,
      // full-playing-surface image placed at this path is mapped only to
      // the existing top CAD face, leaving the holes and all wood untouched.
      let decal=null;
      try{
        decal=await new T.TextureLoader().loadAsync(new URL('../assets/models/penny-hockey-playing-surface.webp',location.href).href);
        decal.colorSpace=T.SRGBColorSpace;decal.flipY=true;decal.anisotropy=4;
      }catch(_){/* The STEP has no image; leave the natural wood surface visible. */}
      const decalMinX=-.05588000178337109,decalMaxX=.24866600155364715,decalMinZ=-.03556000113487251,decalMaxZ=.1930399988651275;
      function applySurfaceUV(geometry,part,top){
        const pos=geometry.attributes.position,n=geometry.attributes.normal,uv=new Float32Array(pos.count*2);
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
          let u,v;
          if(top&&decal){u=(x-decalMinX)/(decalMaxX-decalMinX);v=1-(z-decalMinZ)/(decalMaxZ-decalMinZ);}
          else{
            const nx=n?Math.abs(n.getX(i)):0,ny=n?Math.abs(n.getY(i)):1,nz=n?Math.abs(n.getZ(i)):0;
            if(part.startsWith('peg')||part.startsWith('foot')){
              u=y/.10;v=(nx>nz?z:x)/.055;
            }else if(ny>=nx&&ny>=nz){u=x/.28;v=z/.12;}
            else if(nx>nz){u=z/.28;v=y/.10;}
            else{u=x/.28;v=y/.10;}
          }
          uv[2*i]=u;uv[2*i+1]=v;
        }
        geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
      }
      const groups={},bounds={},outlines=[],pickable=[],moves={};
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
            // The top face has a separate STEP appearance but its original
            // sticker image is missing. Use the original artwork if supplied.
            const top=p.id==='surface'&&q.name==='mat_1';
            q.color.set(0xffffff);q.map=top&&decal?decal:oak;
            q.metalness=0;q.roughness=top&&decal?.72:.84;q.needsUpdate=true;
            clones.set(m,q);return q;
          };
          const originalMaterial=o.material;
          const top=p.id==='surface'&&!Array.isArray(originalMaterial)&&originalMaterial.name==='mat_1';
          o.geometry=o.geometry.clone();applySurfaceUV(o.geometry,p.id,top);
          o.material=Array.isArray(originalMaterial)?originalMaterial.map(clone):clone(originalMaterial);
          // Separate outline, not a green tint: the CAD face colors never change.
          const edge=new T.LineSegments(new T.EdgesGeometry(o.geometry,24),new T.LineBasicMaterial({color:0xc9ed64,transparent:true,opacity:.95,depthTest:true,depthWrite:false}));
          edge.visible=false;edge.renderOrder=1;o.add(edge);outlines.push({id:p.id,edge});
        });
        group.updateMatrixWorld(true);groups[p.id]=group;bounds[p.id]=new T.Box3().setFromObject(group);moves[p.id]=new T.Vector3(...p.move);
      }
      // Verify every rendered CAD mesh belongs to a selectable functional group.
      let remaining=0;actual.traverse(o=>{if(o.isMesh)remaining++;});
      if(remaining)throw Error('Unassigned CAD meshes: '+remaining);
      renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setClearColor(0x454944,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
      renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;renderer.toneMappingExposure=1;
      viewport.append(renderer.domElement);
      const canvas=renderer.domElement;canvas.setAttribute('aria-label','Original Fusion 360 Penny Hockey CAD. Select a component or drag horizontally to rotate.');
      scene.add(new T.HemisphereLight(0xffffff,0x999999,1.5));
      const key=new T.DirectionalLight(0xffffff,1.9);key.position.set(4,9,8);scene.add(key);
      const fill=new T.DirectionalLight(0xffffff,1.0);fill.position.set(-7,5,-5);scene.add(fill);
      const camera=new T.OrthographicCamera(-8,8,5,-5,.1,120),ray=new T.Raycaster(),pointer=new T.Vector2();
      const center=new T.Vector3(),tmp=new T.Vector3();
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
      let progress=0,target=0,yaw=.46,goalYaw=.46,frame=0,hover=null,drag=null,suppressClick=false,prior='',lastW=0,lastH=0,lost=false;
      function queue(){if(!frame&&!lost)frame=requestAnimationFrame(render);}
      refresh=queue;
      function updateHighlight(){
        const state=selected+'|'+(hover||'');if(state===prior)return;prior=state;
        for(const {id,edge} of outlines){
          edge.visible=id===selected||id===hover;
          edge.material.opacity=id===selected?.95:.55;
        }
      }
      function render(){
        frame=0;if(lost)return;
        progress=reduced.matches?target:progress+(target-progress)*.17;yaw=reduced.matches?goalYaw:yaw+(goalYaw-yaw)*.18;
        if(Math.abs(target-progress)<.0007)progress=target;if(Math.abs(goalYaw-yaw)<.0007)yaw=goalYaw;
        const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;
        const world=new T.Box3();
        for(const p of data){groups[p.id].position.copy(moves[p.id]).multiplyScalar(progress);world.union(bounds[p.id].clone().translate(groups[p.id].position));}
        world.getCenter(center);camera.position.set(center.x+Math.sin(yaw)*18,center.y+13.0,center.z+Math.cos(yaw)*18);camera.lookAt(center);camera.updateMatrixWorld(true);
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
        target=Math.max(0,Math.min(1,value));range.value=Math.round(target*100);$('ph-percent').textContent=Math.round(target*100)+'%';
        $('ph-stage-state').textContent=target<.02?'ASSEMBLED':target>.98?'FULLY EXPLODED':'EXPLODED VIEW';
        if(scroll)stage.scrollTop=target*(stage.scrollHeight-stage.clientHeight);queue();
      }
      function pick(e){
        const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
        ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(pickable,false);
        // Select the nearest visible CAD component.
        return hits[0]?.object.userData.part||null;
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
      range.addEventListener('input',()=>setProgress(Number(range.value)/100,true));$('ph-assemble').addEventListener('click',()=>setProgress(0,true));
      $('ph-explode').addEventListener('click',()=>setProgress(1,true));$('ph-left').addEventListener('click',()=>{goalYaw-=Math.PI/4;queue();});
      $('ph-right').addEventListener('click',()=>{goalYaw+=Math.PI/4;queue();});$('ph-reset').addEventListener('click',()=>{goalYaw=.46;queue();});
      if('ResizeObserver' in window)new ResizeObserver(queue).observe(viewport);else window.addEventListener('resize',queue);
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);canvas.hidden=true;marker.hidden=true;fail('The graphics context was lost. Reload the page to retry the CAD viewer.');preview.hidden=true;});
      fallback.hidden=true;root.classList.add('is-ready');controls.forEach(c=>c.disabled=false);ready=true;setProgress(0,true);queue();
    }catch(error){if(renderer)renderer.dispose();console.error('Penny Hockey CAD:',error);fail('The original CAD model could not be loaded. Select the converted penny-hockey-cad.glb.gz file to preview it, or use the original CAD link below.');}
    finally{busy=false;}
  }
  local.addEventListener('change',()=>{if(local.files&&local.files[0])load(local.files[0]);});
  (async()=>{
    try{
      const url=new URL('../assets/models/penny-hockey-cad.glb.gz',location.href);
      const res=await fetch(url);
      if(!res.ok)throw Error('CAD asset not published');
      await load(await res.blob());
    }catch(error){fail('Original CAD asset awaiting publication. Select the converted CAD file to preview it locally, or view the original CAD link below.');}
  })();
})();