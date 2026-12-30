(() => {
  document.querySelectorAll('.year').forEach(el => el.textContent = new Date().getFullYear());
  const menu = document.querySelector('.menu-toggle'), nav = document.querySelector('nav');
  if (menu && nav) menu.addEventListener('click', () => nav.classList.toggle('open'));
  const stage = document.querySelector('.machine-stage'), mount = document.getElementById('machine-render');
  if (!stage || !mount) return;

  (async () => {
    const THREE = await new Promise((resolve,reject)=>{
      if(window.THREE){resolve(window.THREE);return;}
      const script=document.createElement('script');
      script.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/0.159.0/three.min.js';
      script.onload=()=>window.THREE?resolve(window.THREE):reject(new Error('Three.js did not initialize'));
      script.onerror=()=>reject(new Error('Could not load the 3D library'));
      document.head.appendChild(script);
    });
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x10141a);
    const camera = new THREE.OrthographicCamera(-4,4,2.5,-2.5,.1,150);
    camera.position.set(5.5, 2.9, -7.4);
    camera.lookAt(0, 0.72, 0);
    const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    // A procedural studio reflection environment, without external assets.
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x555d68);
    function softbox(position,size,intensity){
      const panel=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({color:new THREE.Color(intensity,intensity,intensity),side:THREE.DoubleSide}));
      panel.position.set(...position); panel.lookAt(0,.65,0); studio.add(panel);
    }
    softbox([0,5,0],[7,2.2],1.25);
    softbox([1.8,2.2,-5],[6,1.3],1.50);
    softbox([-3,2,4],[5,1.6],1.15);
    softbox([5,2,2],[2,4],1.2);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(studio,.035).texture;
    pmrem.dispose();
    scene.add(new THREE.HemisphereLight(0xf4f8fa, 0x697780, 1.55));
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(4, 8, -6); key.castShadow = true; key.shadow.mapSize.set(2048,2048);
    key.shadow.camera.left=-12; key.shadow.camera.right=12; key.shadow.camera.top=10; key.shadow.camera.bottom=-10; key.shadow.bias=-.00015; key.shadow.normalBias=.008;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xc9dce8, .8); fill.position.set(-5,4,-5); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 1.3); rim.position.set(-2,5,7); scene.add(rim);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200,200), new THREE.MeshStandardMaterial({color:0x151b22, roughness:.92}));
    floor.rotation.x=-Math.PI/2; floor.position.y=-.006; floor.receiveShadow=true; scene.add(floor);
    // Clean studio floor; no grid competing with the vehicle silhouette.

    const silver = new THREE.MeshPhysicalMaterial({color:0x34363b,metalness:.57,roughness:.28,clearcoat:.82,clearcoatRoughness:.18,side:THREE.DoubleSide});
    const flakeSize=128,flake=new Uint8Array(flakeSize*flakeSize*4);
    let seed=27103;
    for(let i=0;i<flake.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const v=126+((seed>>>24)%9)-4;flake[i]=flake[i+1]=flake[i+2]=v;flake[i+3]=255;
    }
    const flakeMap=new THREE.DataTexture(flake,flakeSize,flakeSize,THREE.RGBAFormat);
    flakeMap.wrapS=flakeMap.wrapT=THREE.RepeatWrapping;flakeMap.repeat.set(14,14);flakeMap.magFilter=THREE.LinearFilter;flakeMap.minFilter=THREE.LinearMipmapLinearFilter;flakeMap.generateMipmaps=true;flakeMap.needsUpdate=true;
    silver.bumpMap=flakeMap;silver.bumpScale=.00011;
    const darkPaint = new THREE.MeshPhysicalMaterial({color:0x202a30, metalness:.55, roughness:.32});
    const glass = new THREE.MeshPhysicalMaterial({color:0x172029,metalness:.02,roughness:.19,transparent:true,opacity:.84,clearcoat:.32,clearcoatRoughness:.25,depthWrite:false,side:THREE.DoubleSide});
    const rubber = new THREE.MeshStandardMaterial({color:0x111214, roughness:.85, side:THREE.DoubleSide});
    const alloy = new THREE.MeshStandardMaterial({color:0x9ca8ae, metalness:.9, roughness:.24});
    const black = new THREE.MeshStandardMaterial({color:0x11191e, metalness:.25, roughness:.48});
    const engineMetal = new THREE.MeshStandardMaterial({color:0x879094, metalness:.64, roughness:.46});
    const red = new THREE.MeshStandardMaterial({color:0xb72325, metalness:.25, roughness:.35});
    const lightMat = new THREE.MeshPhysicalMaterial({color:0xe8f4fa, emissive:0xc7e6f5, emissiveIntensity:.8, roughness:.15});
    const groups = {};
    const makeGroup = name => { const g=new THREE.Group(); g.name=name; scene.add(g); groups[name]=g; return g; };
    const body = makeGroup('body-in-white');
    const leftSkin=makeGroup('left-fenders'),rightSkin=makeGroup('right-fenders');
    const leftDoor=makeGroup('left-door'),rightDoor=makeGroup('right-door');
    const roofPanel=makeGroup('carbon-roof'),frontSubframe=makeGroup('front-subframe'),rearSubframe=makeGroup('rear-subframe');
    const cabin = makeGroup('cabin');
    const chassis = makeGroup('chassis');
    const engine = makeGroup('engine');
    const gearbox = makeGroup('gearbox');
    const shaft = makeGroup('shaft');
    const differential = makeGroup('differential');
    const wheels = makeGroup('wheels');
    const suspension = makeGroup('suspension');
    const interior = makeGroup('interior');
    const hoodPanel = makeGroup('hood-panel');
    const frontBumper = makeGroup('front-bumper');
    const rearBumper = makeGroup('rear-bumper');
    const deckLid = makeGroup('deck-lid');
    const frontSeats = makeGroup('front-seats');
    const rearSeats = makeGroup('rear-seats');
    const exhaust = makeGroup('exhaust');
    const engineCover=makeGroup('engine-cover'), turboAssembly=makeGroup('twin-turbo'), timingDrive=makeGroup('timing-drive');

    function mesh(parent, geometry, material, pos, rot) {
      const m=new THREE.Mesh(geometry,material);
      if(pos)m.position.set(...pos); if(rot)m.rotation.set(...rot);
      m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
    }
    function box(parent, size, material, pos, bevel=.12) {
      const [w,h,d]=size,r=Math.min(w,h,d)*bevel;
      if(r<.003)return mesh(parent,new THREE.BoxGeometry(w,h,d),material,pos);
      const sh=new THREE.Shape(),a=w/2-r,b=h/2-r;
      sh.moveTo(-a,-b);sh.lineTo(a,-b);sh.lineTo(a,b);sh.lineTo(-a,b);sh.closePath();
      const geo=new THREE.ExtrudeGeometry(sh,{depth:d-2*r,bevelEnabled:true,bevelSegments:3,bevelThickness:r,bevelSize:r,steps:1});
      geo.translate(0,0,-(d-2*r)/2);
      return mesh(parent,geo,material,pos);
    }
    function oval(parent,size,material,pos,rotation){
      const m=mesh(parent,new THREE.SphereGeometry(1,24,16),material,pos,rotation);
      m.scale.set(...size);return m;
    }
    function cylinder(parent,r1,r2,len,material,pos,rot=[0,0,0],segments=32) {
      return mesh(parent,new THREE.CylinderGeometry(r1,r2,len,segments),material,pos,rot);
    }
    function beam(parent,a,b,r,material) {
      const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b), dir=end.clone().sub(start);
      const obj=cylinder(parent,r,r,dir.length(),material,start.clone().add(end).multiplyScalar(.5).toArray(),[0,0,0],16);
      obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()); return obj;
    }
    function profile(parent, points, depth, material, z=0, bevel=.08) {
      const s=new THREE.Shape(); s.moveTo(points[0][0],points[0][1]);
      points.slice(1).forEach(p=>s.lineTo(p[0],p[1])); s.closePath();
      const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSegments:3,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:12});
      g.translate(0,0,-depth/2);
      return mesh(parent,g,material,[0,0,z]);
    }

    function buildExterior(THREE, body, leftSkin, rightSkin, leftDoor, rightDoor, roofPanel, cabin, hoodPanel, frontBumper, rearBumper, deckLid, wheels, mesh, beam, cylinder, paint, carbon, black, glass, alloy, rubber, red, lightMat) {
  // Coordinate system: X = length (nose +X), Y = height, Z = width.
  // Sculpted G82-inspired coachwork, in approximately metre-scale proportions.
  const smooth=(a,b,t)=>a+(b-a)*t;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
  const dark=new THREE.MeshStandardMaterial({color:0x080b0e,metalness:.14,roughness:.54,side:THREE.DoubleSide});
  const satin=new THREE.MeshPhysicalMaterial({color:0x24282c,metalness:.72,roughness:.29,clearcoat:.6,side:THREE.DoubleSide});
  const bright=new THREE.MeshPhysicalMaterial({color:0xbac1c5,metalness:.88,roughness:.24,side:THREE.DoubleSide});
  const lens=new THREE.MeshPhysicalMaterial({color:0xadb8c2,metalness:.15,roughness:.09,transparent:true,opacity:.30,clearcoat:1,depthWrite:false,side:THREE.DoubleSide});
  const led=new THREE.MeshPhysicalMaterial({color:0xe5ecf3,emissive:0xe0eeff,emissiveIntensity:.32,roughness:.16});
  const tail=new THREE.MeshPhysicalMaterial({color:0x9e1020,metalness:.12,roughness:.16,clearcoat:1,emissive:0x6a0811,emissiveIntensity:.24,side:THREE.DoubleSide});
  // Each station specifies longitudinal position, shoulder height, shoulder width and maximum flank width.
  const stations=[
    [-2.402,.827,.752,.780],[-2.31,.855,.817,.838],[-2.18,.902,.866,.899],
    [-1.91,.945,.877,.927],[-1.68,.961,.894,.944],[-1.43,.978,.898,.943],
    [-1.17,.980,.876,.930],[-.90,.974,.842,.896],[-.52,.959,.820,.870],
    [-.10,.951,.816,.863],[.27,.952,.823,.870],[.62,.964,.841,.890],
    [.90,.978,.863,.913],[1.18,.984,.887,.936],[1.43,.973,.892,.943],
    [1.68,.955,.892,.941],[1.90,.936,.880,.929],[2.10,.907,.863,.908],
    [2.26,.874,.842,.890],[2.402,.845,.815,.868]
  ];
  function sample(rows,x,col) {
    let i=0; while(i<rows.length-2&&x>rows[i+1][0])i++;
    const a=rows[i],b=rows[i+1],t=clamp((x-a[0])/(b[0]-a[0]),0,1);
    const p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)];
    const m0=(b[col]-p[col])/(b[0]-p[0])*(b[0]-a[0]);
    const m1=(q[col]-a[col])/(q[0]-a[0])*(b[0]-a[0]);
    return (2*t*t*t-3*t*t+1)*a[col]+(t*t*t-2*t*t+t)*m0+(-2*t*t*t+3*t*t)*b[col]+(t*t*t-t*t)*m1;
  }
  const belt=x=>sample(stations,x,1);
  const shoulder=x=>sample(stations,x,2);
  const flank=x=>sample(stations,x,3);
  const wheelX=[-1.4285,1.4285], wheelY=.340;
  function lower(x){
    const rocker=.175+.040*Math.pow(Math.abs(x)/2.402,4);
    const axle=wheelX.reduce((a,b)=>Math.abs(x-a)<Math.abs(x-b)?a:b);
    const d=Math.abs(x-axle),r=axle<0?.369:.365;
    if(d<=r)return wheelY+Math.sqrt(Math.max(0,r*r-d*d));
    if(d<r+.027){const t=(d-r)/.027;return smooth(wheelY,rocker,t*t*(3-2*t));}
    return rocker;
  }
  // Tapered nose/rear corners, with the wraparound lamp line pulling the fender back.
  const cornerTaper=(z,front=true)=>front?.292*Math.pow(Math.abs(z)/.91,2.3)+.058*Math.pow(Math.abs(z)/.91,6):.258*Math.pow(Math.abs(z)/.91,2.35);
  function endX(x,z){
    const a=Math.abs(x),w=clamp((a-1.90)/.502,0,1);
    return x-Math.sign(x)*cornerTaper(z,x>0)*w*w;
  }
  function sidePoint(x,t,s){
    const lo=lower(x),top=belt(x),y=smooth(lo,top,t);
    // The sill is inset, the door has a hollow lower scallop, and the wheel shoulders flare.
    const wheelDist=Math.min(...wheelX.map(w=>Math.abs(x-w)));
    const archFlare=Math.exp(-Math.pow((wheelDist-.29)/.26,2));
    const sill=flank(x)-.091+.038*Math.exp(-Math.pow(wheelDist/.58,2));
    const w=shoulder(x),maxW=flank(x);
    const section=[
      [0,sill],[.10,sill+.010],[.22,maxW-.057],[.40,maxW-.044],
      [.56,maxW-.024],[.70,maxW-.013],[.84,maxW-.008],[.94,w+.010],[1,w]
    ];
    let k=0;while(k<section.length-2&&t>section[k+1][0])k++;
    const a=section[k],b=section[k+1],q=clamp((t-a[0])/(b[0]-a[0]),0,1);
    const p=section[Math.max(0,k-1)],r=section[Math.min(section.length-1,k+2)];
    const m0=(b[1]-p[1])/(b[0]-p[0])*(b[0]-a[0]),m1=(r[1]-a[1])/(r[0]-a[0])*(b[0]-a[0]);
    let z=(2*q*q*q-3*q*q+1)*a[1]+(q*q*q-2*q*q+q)*m0+(-2*q*q*q+3*q*q)*b[1]+(q*q*q-q*q)*m1;
    const doorWeight=Math.exp(-Math.pow((x+.05)/.93,6));
    z-=.040*doorWeight*Math.exp(-Math.pow((t-.36)/.21,2));
    z+=.010*doorWeight*Math.exp(-Math.pow((t-.72)/.075,2));
    z+=.006*archFlare*Math.sin(Math.PI*t);
    return [endX(x,z),y,s*z];
  }
  function surface(parent,nu,nv,fn,mat){
    const pos=[],idx=[],uv=[];
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){pos.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv);}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    return mesh(parent,g,mat);
  }
  function path(parent,points,r,mat,closed=false){
    const p=points.map(a=>v3(...a));
    const curve=new THREE.CatmullRomCurve3(p,closed,'centripetal');
    return mesh(parent,new THREE.TubeGeometry(curve,Math.max(12,points.length*3),r,6,closed),mat);
  }
  function sideAt(x,y,s,offset=.0015){
    const t=clamp((y-lower(x))/(belt(x)-lower(x)),0,1),p=sidePoint(x,t,s);
    p[2]+=s*offset;return p;
  }
  function ellipsoid(parent,size,pos,mat){
    const m=mesh(parent,new THREE.SphereGeometry(1,32,20),mat,pos);m.scale.set(...size);return m;
  }
  // Continuous left/right skins with actual openings for each wheel.
  for(const s of [-1,1]){
    const skin=s<0?leftSkin:rightSkin,doorPanel=s<0?leftDoor:rightDoor;
    // Each door is a separate tapered surface with a real 4 mm shut gap.
    const rearSeam=t=>-.89-.18*t,frontSeam=t=>.77+.065*t;
    surface(skin,80,22,(u,v)=>sidePoint(smooth(-2.402,rearSeam(v)-.005,u),v,s),paint);
    // The bumper has its own side return, joining the fender at a tapered shut line.
    const bumperSeam=t=>1.915+.485*Math.pow(clamp((t-.56)/.44,0,1),1.35);
    surface(skin,84,30,(u,v)=>sidePoint(smooth(frontSeam(v)+.005,bumperSeam(v)-.003,u),v,s),paint);
    surface(frontBumper,46,30,(u,v)=>sidePoint(smooth(bumperSeam(v),2.402,u),v,s),paint);
    surface(frontBumper,32,3,(u,v)=>{const p=sidePoint(bumperSeam(u),u,s);p[2]-=s*.015*v;return p;},satin);
    surface(doorPanel,88,26,(u,v)=>sidePoint(smooth(rearSeam(v),frontSeam(v),u),v,s),paint);
    // Hemmed door edges form a visible return rather than a single paper-thin surface.
    for(const edge of [rearSeam,frontSeam]){
      surface(doorPanel,30,3,(u,v)=>{const p=sidePoint(edge(u),u,s);p[2]-=s*.024*v;return p;},satin);
    }
    surface(doorPanel,60,3,(u,v)=>{const p=sidePoint(smooth(rearSeam(0),frontSeam(0),u),0,s);p[2]-=s*.022*v;return p;},satin);
    surface(doorPanel,60,3,(u,v)=>{const p=sidePoint(smooth(rearSeam(1),frontSeam(1),u),1,s);p[2]-=s*.022*v;return p;},satin);
    for(const x0 of wheelX){
      surface(skin,64,3,(u,v)=>{
        const x=x0+smooth(-.397,.397,u),p=sidePoint(x,0,s);
        p[1]-=v*.013;p[2]-=s*v*.057;return p;
      },satin);
      // Wheel-house return: a dark recessed lining, not a raised wheel-arch ornament.
      surface(skin,48,2,(u,v)=>{
        const a=Math.PI*u,r=x0<0?.369:.365,x=x0+r*Math.cos(a),y=wheelY+r*Math.sin(a);
        const z=Math.abs(sideAt(x,y,s,0)[2]);return [x,y-.005,s*(z-.055-v*.10)];
      },dark);
    }
    // Low gloss-black sill follows the actual rocker contour.
    surface(skin,56,4,(u,v)=>{
      const x=smooth(-1.06,1.05,u),base=flank(x)-.052;
      const kick=.028*Math.pow(Math.abs(x)/1.06,2);
      return [x,.157+kick+.032*Math.sin(Math.PI*v)+.046*v,s*(base+.026*Math.sin(Math.PI*v))];
    },carbon);
    // Thin shut lines inset into the flank. A single long coupe door per side.
    // Shut lines are the gaps between the separately modelled door and fenders.
    const handle=ellipsoid(doorPanel,[.087,.017,.009],sideAt(-.51,.882,s,.007),satin);
    handle.rotation.z=.03;
    // The M gill is an angular recessed front-fender applique with a tapered vertical section.
    surface(skin,34,9,(u,v)=>{
      const x=smooth(.854,1.020,u),h=.743+.144*Math.pow(1-u,.47),y=smooth(h-.036-.043*Math.sin(Math.PI*u),h,v);
      return sideAt(x,y,s,.005);
    },dark);
    path(skin,[sideAt(.860,.876,s,.006),sideAt(.915,.852,s,.007),sideAt(.983,.815,s,.007)],.0032,satin);
    for(const y of [.804,.824,.844])path(skin,[sideAt(.873,y,s,.008),sideAt(.918,y-.012,s,.008)],.0026,bright);
    // Wing-shaped M mirror with a separate upper cap, lower aero support and rear-facing reflective glass.
    const base=[.62,1.014,s*.75];
    beam(doorPanel,base,[.65,1.033,s*.882],.020,carbon);
    const mirrorRows=[
      [.549,1.050,.940,.023,.064],[.583,1.063,.944,.049,.093],[.632,1.073,.947,.051,.099],
      [.686,1.064,.941,.042,.084],[.725,1.042,.917,.023,.047]
    ];
    surface(doorPanel,44,38,(u,v)=>{
      const x=smooth(.549,.725,u),y=sample(mirrorRows,x,1),z=sample(mirrorRows,x,2),ry=sample(mirrorRows,x,3),rz=sample(mirrorRows,x,4),a=v*2*Math.PI;
      return [x,y+ry*Math.sin(a),s*(z+rz*Math.cos(a))];
    },paint);
    const mirror=ellipsoid(doorPanel,[.006,.037,.075],[.553,1.055,s*.945],dark);mirror.rotation.y=s*.16;
    const mglass=ellipsoid(doorPanel,[.006,.031,.066],[.547,1.055,s*.945],bright);mglass.rotation.y=s*.16;
    // M mirror's narrow upper bridge sweeps inward toward its mounting triangle.
    path(doorPanel,[[.62,1.112,s*.945],[.648,1.105,s*.881],[.679,1.074,s*.807],[.680,1.032,s*.758]],.012,carbon);
  }
  function topPoint(x,k,kind){
    const z=shoulder(x)*k,ak=Math.abs(k);
    const widthCrown=.036*(1-k*k)+.005*Math.sin(Math.PI*(x+2.4)/4.8);
    let rise=widthCrown;
    if(kind==='hood'){
      const f=clamp((x-.665)/1.737,0,1);
      const active=Math.pow(Math.sin(Math.PI*f),.72);
      const crease=.47-.10*f;
      rise+=.013*active*(1-Math.pow(ak,2));
      rise+=.012*active*Math.exp(-Math.pow((ak-crease)/.055,2));
      rise-=.011*active*Math.exp(-Math.pow((ak-crease-.085)/.055,2));
      rise+=.008*active*Math.exp(-Math.pow((ak-.83)/.10,2));
    }
    if(kind==='deck')rise+=.008*(1-k*k)*Math.exp(-Math.pow((x+2.12)/.21,2));
    return [endX(x,z),belt(x)+rise,z];
  }
  // The hood ends inside the front fender shoulders; the hem and gap are modelled.
  const hoodWidth=x=>.83+.10*Math.sin(Math.PI*clamp((x-.665)/1.737,0,1));
  surface(hoodPanel,112,64,(u,v)=>{
    const x=smooth(.672,2.402,u);
    return topPoint(x,(2*v-1)*hoodWidth(x),'hood');
  },paint);
  for(const side of [-1,1]){
    const skin=side<0?leftSkin:rightSkin;
    surface(skin,105,13,(u,v)=>{
      const x=smooth(.665,2.402,u);
      return topPoint(x,side*smooth(hoodWidth(x)+.007,1,v),'hood');
    },paint);
    surface(hoodPanel,90,4,(u,v)=>{
      const x=smooth(.672,2.402,u),p=topPoint(x,side*hoodWidth(x),'hood');p[1]-=.021*v;p[2]-=side*.006*v;return p;
    },satin);
    surface(skin,80,12,(u,v)=>{
      const x=smooth(-2.402,-1.45,u);
      return topPoint(x,side*smooth(.84,1,v),'deck');
    },paint);
    surface(skin,85,12,(u,v)=>{
      const x=smooth(-1.45,.665,u),k=side*(.86+.14*v);
      return topPoint(x,k,'deck');
    },paint);
  }
  surface(hoodPanel,60,3,(u,v)=>{const p=topPoint(.672,(2*u-1)*hoodWidth(.672),'hood');p[1]-=.016*v;return p;},satin);
  surface(hoodPanel,60,3,(u,v)=>{const p=topPoint(2.402,(2*u-1)*hoodWidth(2.402),'hood');p[1]-=.017*v;p[0]-=.008*v;return p;},satin);
  surface(deckLid,70,48,(u,v)=>topPoint(smooth(-2.402,-1.458,u),(2*v-1)*.834,'deck'),paint);
  for(const side of [-1,1])surface(deckLid,60,3,(u,v)=>{
    const x=smooth(-2.402,-1.458,u),p=topPoint(x,side*.834,'deck');p[1]-=.016*v;p[2]-=side*.006*v;return p;
  },satin);
  // Dark tub below the passenger compartment; the cabin is not a solid extrusion.
  // The passenger compartment is open; its stamped floor and pillars are built separately.
  const roofRows=[[-1.56,.976,.728],[-1.39,1.029,.698],[-1.21,1.127,.659],[-1.02,1.246,.614],[-.83,1.331,.575],[-.62,1.371,.555],[-.39,1.378,.553],[-.13,1.371,.558],[.10,1.338,.586],[.30,1.227,.647],[.48,1.105,.705],[.665,.976,.750]];
  const roofY=x=>sample(roofRows,x,1);
  const roofW=x=>sample(roofRows,x,2);
  function crown(x,k){return [x,roofY(x)+.020*(1-k*k)+.004*Math.cos(x*2)*(1-k*k),roofW(x)*k];}
  function windowSide(x,v,s){
    const base=belt(x)+.017+.025*Math.exp(-Math.pow((x+1.32)/.21,2)),y=smooth(base,roofY(x),v),z=s*(smooth(shoulder(x)*.900,roofW(x),v)+.012*Math.sin(Math.PI*v));
    return [x,y,z];
  }
  // Swept glazing with narrow gloss-black seals rather than oversized silver outlines.
  surface(cabin,56,48,(u,v)=>crown(smooth(.10,.665,u),2*v-1),glass);
  surface(cabin,64,48,(u,v)=>crown(smooth(-1.56,-.83,u),2*v-1),glass);
  surface(roofPanel,65,52,(u,v)=>crown(smooth(-.83,.10,u),2*v-1),carbon);
  for(const k of [-1,1])surface(roofPanel,50,3,(u,v)=>{const p=crown(smooth(-.83,.10,u),k);p[1]-=.010*v;return p;},carbon);
  for(const s of [-1,1]){
    const rearBoundary=v=>smooth(-1.32,-1.18,v)-.07*Math.sin(Math.PI*v);
    surface(cabin,72,25,(u,v)=>windowSide(smooth(rearBoundary(v),-.468,u),v,s),glass);
    surface(cabin,72,25,(u,v)=>windowSide(smooth(-.400,.665-.085*v,u),v,s),glass);
    surface(cabin,18,25,(u,v)=>windowSide(smooth(-.468,-.400,u),v,s),carbon);
    surface(cabin,20,25,(u,v)=>windowSide(smooth(-1.56,rearBoundary(v),u),v,s),paint);
    surface(cabin,15,25,(u,v)=>windowSide(smooth(.665-.085*v,.665,u),v,s),paint);
    const rail=[],base=[],rearEdge=[],frontEdge=[];
    for(let i=0;i<=54;i++){
      const t=i/54,x=smooth(-1.56,.665,t);
      rail.push(windowSide(x,1,s));base.push(windowSide(x,0,s));
      rearEdge.push(windowSide(rearBoundary(t),t,s));frontEdge.push(windowSide(.665-.085*t,t,s));
    }
    path(cabin,rail,.0055,carbon);path(cabin,base,.0055,carbon);
    path(cabin,rearEdge,.004,carbon);path(cabin,frontEdge,.004,carbon);
  }
  // Structural clearance envelope, calculated from the actual exterior and glazing sections.
  // It is used to fit body-in-white and floor meshes in their assembled coordinates.
  function interiorEnvelope(x,y,z,margin=.030){
    x=clamp(x,-2.402,2.402);
    const b=belt(x),lo=lower(x),ax=Math.abs(z);
    let safeY=y,safeZ=ax;
    const inCabin=x>=-1.55&&x<=.665;
    if(inCabin&&y>b-.004){
      const rw=roofW(x),ry=roofY(x);
      // Keep the roof rail and pillar thickness below the painted skin and glass.
      safeY=Math.min(y,ry+.020*Math.max(0,1-Math.pow(ax/Math.max(.1,rw),2))-margin);
      const base=b+.017+.025*Math.exp(-Math.pow((x+1.32)/.21,2));
      const v=clamp((safeY-base)/Math.max(.015,ry-base),0,1);
      const glassWidth=Math.abs(windowSide(x,v,1)[2]);
      safeZ=Math.min(ax,Math.max(.07,glassWidth-margin));
    }else{
      const roofOfPanel=topPoint(x,clamp(ax/Math.max(.1,shoulder(x)),0,1),x>=.665?'hood':'deck')[1];
      safeY=Math.min(y,roofOfPanel-margin);
      const t=clamp((safeY-lo)/Math.max(.02,b-lo),0,1);
      const sideWidth=Math.abs(sidePoint(x,t,1)[2]);
      safeZ=Math.min(ax,Math.max(.07,sideWidth-margin));
      // Under the sill, maintain an additional inset so the floor flange cannot emerge.
      if(safeY<.225)safeZ=Math.min(safeZ,flank(x)-.125);
    }
    return [x,safeY,Math.sign(z)*safeZ];
  }
  // Front/rear fascia in the YZ plane, curved around the corners, with genuine cutouts.
  const frontX=(z,y)=>{
    const a=Math.abs(z),low=clamp((.878-y)/.67,0,1);
    const edgeBlend=1-clamp((a-.76)/.105,0,1);
    // Distinct painted cheek, angular inlet valley, and a broad centre section.
    const valley=.073*Math.exp(-Math.pow((a-.58)/.235,4))*Math.exp(-Math.pow((y-.383)/.125,4));
    const foldLine=.59+.28*(y-.40);
    const crease=.026*Math.exp(-Math.pow((a-foldLine)/.075,2))*Math.exp(-Math.pow((y-.54)/.20,4));
    const corner=.018*Math.exp(-Math.pow((a-.77)/.11,2))*Math.exp(-Math.pow((y-.64)/.18,2));
    return 2.402-cornerTaper(z,true)+edgeBlend*(-.043*low*low-valley+crease-corner);
  };
  const rearX=(z,y)=>-2.402+cornerTaper(z,false)+.035*Math.pow(clamp((.85-y)/.65,0,1),2);
  function face(parent,contour,holes,mat,front=true,offset=0){
    const c=contour.map(([z,y])=>new THREE.Vector2(z,y)),hs=holes.map(h=>h.map(([z,y])=>new THREE.Vector2(z,y)));
    const tris=THREE.ShapeUtils.triangulateShape(c,hs),pts=c.concat(...hs),pos=[],idx=[],cache=new Map();
    const f=front?frontX:rearX,sg=front?1:-1;
    // Subdivision gives the fascia soft curvature while retaining exact opening edges.
    function point(a,b,c,i,j,n){const u=i/n,v=j/n;return [a.x*(1-u-v)+b.x*u+c.x*v,a.y*(1-u-v)+b.y*u+c.y*v];}
    function vertex(p){const key=Math.round(p[0]*1e6)+':'+Math.round(p[1]*1e6);let i=cache.get(key);if(i===undefined){i=pos.length/3;cache.set(key,i);pos.push(f(p[0],p[1])+sg*offset,p[1],p[0]);}idx.push(i);}
    for(const [ia,ib,ic] of tris){
      const a=pts[ia],b=pts[ib],c=pts[ic],n=9;
      for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
        const p=point(a,b,c,i,j,n),q=point(a,b,c,i+1,j,n),r=point(a,b,c,i,j+1,n);
        vertex(p);vertex(q);vertex(r);
        if(i+j<n-1){vertex(q);vertex(point(a,b,c,i+1,j+1,n));vertex(r);}
      }
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    return mesh(parent,geo,mat);
  }
  const mirrorPoly=(p,s)=>p.map(([z,y])=>[z*s,y]);
  function inset(p,scale){
    const z=p.reduce((n,a)=>n+a[0],0)/p.length,y=p.reduce((n,a)=>n+a[1],0)/p.length;
    return p.map(a=>[smooth(z,a[0],scale),smooth(y,a[1],scale)]);
  }
  function lineOnFace(parent,poly,r,mat,front=true,off=.007,closed=true){
    const f=front?frontX:rearX,sign=front?1:-1;
    return path(parent,poly.map(([z,y])=>[f(z,y)+sign*off,y,z]),r,mat,closed);
  }
  const rounded=(points,n=54)=>new THREE.CatmullRomCurve3(points.map(([z,y])=>new THREE.Vector3(z,y,0)),true,'centripetal').getPoints(n).slice(0,-1).map(p=>[p.x,p.y]);
  // Small-radius fillets preserve the M4's sharp edges while avoiding low-poly corners.
  function filletPoly(points,amount=.11,steps=5){
    const result=[];
    for(let i=0;i<points.length;i++){
      const p=points[i],a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
      const q=[smooth(p[0],a[0],amount),smooth(p[1],a[1],amount)];
      const r=[smooth(p[0],b[0],amount),smooth(p[1],b[1],amount)];
      for(let j=0;j<=steps;j++){const t=j/steps,v=1-t;result.push([v*v*q[0]+2*v*t*p[0]+t*t*r[0],v*v*q[1]+2*v*t*p[1]+t*t*r[1]]);}
    }
    return result;
  }
  // Broad, near-full-height G82 kidneys, separated by a narrow body-coloured centre bridge.
  const kidney=filletPoly([[.024,.826],[.072,.861],[.235,.862],[.303,.831],[.340,.770],[.353,.615],[.341,.443],[.307,.293],[.265,.240],[.111,.239],[.061,.277],[.032,.387],[.024,.591]],.23,5);
  // Lower cooling openings are wide and angular, not circular or bean-shaped.
  const intake=filletPoly([[.374,.247],[.684,.247],[.756,.289],[.742,.345],[.684,.411],[.612,.477],[.488,.472],[.405,.422],[.368,.352]],.10,4);
  // Slim headlight extending diagonally across the fender, with a pointed outer corner.
  const lamp=filletPoly([[.362,.786],[.397,.814],[.501,.842],[.637,.854],[.748,.845],[.819,.819],[.795,.790],[.728,.757],[.638,.739],[.506,.742],[.414,.758]],.15,5);
  const curtain=filletPoly([[.778,.435],[.803,.469],[.830,.584],[.840,.610],[.849,.567],[.833,.471],[.806,.409]],.16,4);
  const holes=[];
  for(const side of [-1,1])holes.push(mirrorPoly(kidney,side),mirrorPoly(intake,side),mirrorPoly(lamp,side),mirrorPoly(curtain,side));
  // The outer perimeter is sampled from the very same fender nose and hood edges.
  // This avoids an oversized front slab floating over the side bodywork.
  const fascia=[];
  for(let i=0;i<=30;i++){const p=sidePoint(2.402,i/30,-1);fascia.push([p[2],p[1]]);}
  for(let i=1;i<50;i++){const p=topPoint(2.402,smooth(-1,1,i/50),'hood');fascia.push([p[2],p[1]]);}
  for(let i=30;i>=0;i--){const p=sidePoint(2.402,i/30,1);fascia.push([p[2],p[1]]);}
  // A gently lowered centre edge at the splitter, between the two side returns.
  const bottom=lower(2.402),bottomRight=fascia[fascia.length-1][0],bottomLeft=fascia[0][0];
  for(let i=1;i<24;i++){const t=i/24,z=smooth(bottomRight,bottomLeft,t);fascia.push([z,bottom-.016*Math.sin(Math.PI*t)]);}
  face(frontBumper,fascia,holes,paint);
  const intersects=(poly,y)=>{
    const z=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length];
      if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))z.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
    }
    return z.sort((a,b)=>a-b);
  };
  const inside=(p,z,y)=>{const a=intersects(p,y);for(let i=0;i<a.length;i+=2)if(z>a[i]&&z<a[i+1])return true;return false;};
  for(const s of [-1,1]){
    const k=mirrorPoly(kidney,s),ki=inset(k,.91),kr=inset(k,.955);
    const grilleEdge=new THREE.MeshPhysicalMaterial({color:0x202225,metalness:.60,roughness:.29,clearcoat:.48,side:THREE.DoubleSide});
    const grilleSlat=new THREE.MeshPhysicalMaterial({color:0x111315,metalness:.28,roughness:.33,clearcoat:.28,side:THREE.DoubleSide});
    // Surround, inner bevel and recessed radiator plane. The trim is dark, not chrome.
    face(frontBumper,k,[kr],grilleEdge,true,.006);
    face(frontBumper,kr,[ki],satin,true,-.001);
    face(frontBumper,ki,[],dark,true,-.042);
    lineOnFace(frontBumper,k,.0042,grilleEdge,true,.007);
    // Broad, paired horizontal slats with rounded leading edges and deep lower recess.
    for(let row=0;row<7;row++){
      const y=.291+row*.079;
      for(const yy of [y,y+.026]){
        const zz=intersects(ki,yy);
        if(zz.length<2)continue;
        const a=zz[0]+.007,b=zz[zz.length-1]-.007;
        if(b-a>.025){
          surface(frontBumper,42,7,(u,v)=>{
            const z=smooth(a,b,u),theta=2*Math.PI*v,h=yy+.008*Math.sin(theta);
            return [frontX(z,h)-.013+.010*Math.cos(theta),h,z];
          },grilleSlat);
          path(frontBumper,[[frontX(a,yy)+.000,yy+.004,a],[frontX((a+b)/2,yy)+.000,yy+.004,(a+b)/2],[frontX(b,yy)+.000,yy+.004,b]],.0015,grilleEdge);
        }
      }
    }
    // The crash/number-plate carrier crosses the lower-middle grille as on the photographed car.
    const carrier=mirrorPoly(filletPoly([[.050,.481],[.335,.481],[.335,.518],[.049,.518]],.08,3),s);
    face(frontBumper,carrier,[],grilleSlat,true,-.001);
    // Fine, three-dimensional honeycomb web inside the angular outer cooling duct.
    const duct=mirrorPoly(intake,s),di=inset(duct,.94);
    face(frontBumper,duct,[di],satin,true,.001);face(frontBumper,di,[],dark,true,-.032);
    const hexPos=[],hexIndices=[];
    const webMat=new THREE.MeshStandardMaterial({color:0x242629,metalness:.16,roughness:.57,side:THREE.DoubleSide});
    for(let row=0;row<14;row++)for(let col=0;col<16;col++){
      const z=s*(.350+col*.032+(row%2)*.016),y=.235+row*.0277,r=.0185,pts=[];
      for(let j=0;j<6;j++){const a=Math.PI/3*j;pts.push([z+r*Math.cos(a),y+r*Math.sin(a)]);}
      if(!pts.every(p=>inside(di,p[0],p[1])))continue;
      for(let j=0;j<6;j++){
        const a=pts[j],b=pts[(j+1)%6],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),w=.00155;
        const dz=-dy/len*w,dh=dx/len*w,offset=hexPos.length/3;
        for(const p of [[a[0]+dz,a[1]+dh],[b[0]+dz,b[1]+dh],[b[0]-dz,b[1]-dh],[a[0]-dz,a[1]-dh]])hexPos.push(frontX(p[0],p[1])-.014,p[1],p[0]);
        hexIndices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
      }
    }
    const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hexPos,3));hg.setIndex(hexIndices);hg.computeVertexNormals();mesh(frontBumper,hg,webMat);
    // A distinct vertical air-curtain slot at the outer bumper edge, with a genuine cutout.
    const slot=mirrorPoly(curtain,s),innerSlot=inset(slot,.77);
    face(frontBumper,slot,[innerSlot],grilleEdge,true,.001);face(frontBumper,innerSlot,[],dark,true,-.021);
    // Broad sculpted bumper cheek, with a restrained ridge separating its painted and intake regions.
    const ridge=mirrorPoly([[.420,.486],[.510,.503],[.624,.485],[.714,.429],[.764,.365]],s);
    lineOnFace(frontBumper,ridge,.0026,paint,true,.002,false);
    // Slim, swept-back G82 headlight: deep black housing, faceted reflectors, and clear outer lens.
    const l=mirrorPoly(lamp,s),li=inset(l,.935);
    const headliner=new THREE.MeshPhysicalMaterial({color:0x121619,metalness:.2,roughness:.30,side:THREE.DoubleSide});
    const chromeReflector=new THREE.MeshPhysicalMaterial({color:0x839099,metalness:.78,roughness:.22,side:THREE.DoubleSide});
    face(frontBumper,l,[li],headliner,true,.004);
    face(frontBumper,li,[],dark,true,-.032);
    const projectorGlass=new THREE.MeshPhysicalMaterial({color:0x8a9ca9,metalness:.23,roughness:.10,clearcoat:1,side:THREE.DoubleSide});
    const arrowMat=new THREE.MeshPhysicalMaterial({color:0xf7fbff,emissive:0xe6f3ff,emissiveIntensity:.64,roughness:.22,side:THREE.DoubleSide});
    for(const [z0,y] of [[.480,.786],[.655,.798]]){
      const z=z0*s;
      const surround=mirrorPoly(filletPoly([[z0-.055,y+.021],[z0+.057,y+.024],[z0+.066,y-.016],[z0-.048,y-.023]],.15,4),s);
      const insideSurround=inset(surround,.78);
      face(frontBumper,surround,[insideSurround],chromeReflector,true,-.011);
      face(frontBumper,insideSurround,[],headliner,true,-.013);
      const proj=ellipsoid(frontBumper,[.013,.019,.029],[frontX(z,y)-.003,y,z],headliner);proj.rotation.y=-s*.42;
      const optic=ellipsoid(frontBumper,[.009,.013,.021],[frontX(z,y)+.006,y,z],projectorGlass);optic.rotation.y=-s*.42;
      const arrow=mirrorPoly(filletPoly([[z0-.063,y+.038],[z0-.050,y+.035],[z0-.030,y-.013],[z0-.007,y-.006],[z0-.022,y-.031],[z0-.042,y-.028]],.08,3),s);
      face(frontBumper,arrow,[],arrowMat,true,.014);
      // Bright internal edge on the tapered light guide.
      lineOnFace(frontBumper,mirrorPoly([[z0-.058,y+.035],[z0-.036,y-.019],[z0-.014,y-.009]],s),.0021,led,true,.017,false);
    }
    const brow=mirrorPoly([[.382,.797],[.477,.829],[.603,.843],[.727,.836],[.799,.819]],s);
    lineOnFace(frontBumper,brow,.0026,chromeReflector,true,.013,false);
    const lowerLight=mirrorPoly([[.408,.765],[.510,.750],[.640,.748],[.731,.765]],s);
    lineOnFace(frontBumper,lowerLight,.002,chromeReflector,true,.009,false);
    // A slightly convex, clear lens preserves the appearance of the actual optics.
    const clearLens=new THREE.MeshPhysicalMaterial({color:0xb3c4d1,metalness:.02,roughness:.12,transparent:true,opacity:.17,clearcoat:1,clearcoatRoughness:.10,depthWrite:false,side:THREE.DoubleSide});
    face(frontBumper,li,[],clearLens,true,.025);
    // Small amber reflector by the outside front wheel.
    const refl=mirrorPoly([[.850,.524],[.854,.581],[.859,.581],[.856,.524]],s);
    face(frontBumper,refl,[],new THREE.MeshStandardMaterial({color:0xa96a25,roughness:.28,side:THREE.DoubleSide}),true,.008);
  }
  // Carbon lower lip and rear tail-light/diffuser assemblies.
  surface(frontBumper,80,5,(u,v)=>{
    const z=smooth(-.828,.828,u),y=.202+.018*Math.pow(Math.abs(z)/.828,4);
    return [frontX(z,y)+(.026+.020*Math.pow(Math.abs(z)/.828,5))*v,y-.019*v,z];
  },carbon);
  const rearOutline=[[-.825,.244],[-.873,.37],[-.884,.54],[-.849,.844],[-.68,.873],[0,.893],[.68,.873],[.849,.844],[.884,.54],[.873,.37],[.825,.244],[0,.222]];
  const rearLight=rounded([[.235,.805],[.395,.835],[.638,.846],[.767,.838],[.807,.815],[.789,.786],[.631,.768],[.414,.778]],54);
  const rearHoles=[mirrorPoly(rearLight,-1),mirrorPoly(rearLight,1)];
  face(rearBumper,rearOutline,rearHoles,paint,false);
  for(const s of [-1,1]){
    const l=mirrorPoly(rearLight,s);face(rearBumper,l,[],tail,false,.008);
    const laserTail=new THREE.MeshPhysicalMaterial({color:0xdb2837,emissive:0xc31723,emissiveIntensity:.55,roughness:.22,side:THREE.DoubleSide});
    for(const dy of [-.010,.003,.015])lineOnFace(rearBumper,mirrorPoly([[.28,.805+dy],[.45,.805+dy],[.65,.811+dy],[.758,.811+dy]],s),.0025,laserTail,false,.012,false);
  }
  face(rearBumper,[[-.78,.265],[-.74,.39],[-.48,.40],[.48,.40],[.74,.39],[.78,.265],[.60,.235],[-.60,.235]],[],carbon,false,.012);
  for(const z of [-.63,-.48,.48,.63]){
    const tip=new THREE.LatheGeometry([[.034,-.061],[.044,-.061],[.047,-.042],[.047,.047],[.044,.060],[.036,.060],[.034,.044],[.034,-.061]].map(p=>new THREE.Vector2(...p)),48);
    tip.rotateZ(Math.PI/2);mesh(rearBumper,tip,satin,[-2.345,.270,z]);
    cylinder(rearBumper,.033,.033,.005,dark,[-2.300,.270,z],[0,0,Math.PI/2],32);
  }
  for(const z of [-.28,-.14,0,.14,.28]){
    const fin=mesh(rearBumper,new THREE.BoxGeometry(.13,.059,.016),carbon,[-2.295,.252,z]);fin.rotation.z=-.08;
  }
  surface(deckLid,48,4,(u,v)=>{
    const z=smooth(-.73,.73,u),x=-2.27+.16*v;
    return [endX(x,z),belt(x)+.033*(1-v)+.012,z];
  },carbon);
  // Small blue/white roundel, flat against the hood rather than a raised ornament.
  const badgePos=topPoint(2.31,0,'hood');badgePos[1]+=.0025;
  const badge=mesh(hoodPanel,new THREE.CircleGeometry(.026,32),dark,badgePos,[-Math.PI/2,0,0]);
  for(let q=0;q<4;q++){
    const m=mesh(hoodPanel,new THREE.CircleGeometry(.019,12,q*Math.PI/2,Math.PI/2),new THREE.MeshStandardMaterial({color:q%2?0xe7e9e8:0x246aa4,metalness:.25,roughness:.25}),[badgePos[0],badgePos[1]+.001,badgePos[2]],[-Math.PI/2,0,0]);
  }
  // Actual open alloy wheels with split spokes, disc brakes and low-profile tires.
  function ring(parent,r,t,mat,z){
    return mesh(parent,new THREE.TorusGeometry(r,t,10,80),mat,[0,0,z]);
  }
  function spoke(parent,pts,side,z,mat){
    const sh=new THREE.Shape();sh.moveTo(...pts[0]);pts.slice(1).forEach(p=>sh.lineTo(...p));sh.closePath();
    const g=new THREE.ExtrudeGeometry(sh,{depth:.018,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.0035,bevelThickness:.0035});
    const m=mesh(parent,g,mat,[0,0,side*z]);if(side<0)m.rotation.y=Math.PI;return m;
  }
  const wheelParts=[],brakeParts=[];
  for(const x of wheelX)for(const s of [-1,1]){
    const w=new THREE.Group();wheels.add(w);w.position.set(x,wheelY,s*(x<0?.8025:.8085));wheelParts.push(w);
    const brake=new THREE.Group();wheels.add(brake);brake.position.copy(w.position);brakeParts.push(brake);
    const r=x<0?.3395:.33755, rw=x<0?.263:.250, half=x<0?.1425:.1375;
    const prof=[[rw,-half+.008],[r-.036,-half+.004],[r-.018,-half],[r-.007,-half+.015],[r-.001,-half+.029],[r,-half+.047],[r,half-.047],[r-.001,half-.029],[r-.007,half-.015],[r-.018,half],[r-.036,half-.004],[rw,half-.008],[rw,-half+.008]];
    const tireGeo=new THREE.LatheGeometry(prof.map(a=>new THREE.Vector2(...a)),112);tireGeo.rotateX(Math.PI/2);mesh(w,tireGeo,rubber);
    // Fine circumferential tread channels and short diagonal tread cuts.
    const treadMat=new THREE.MeshStandardMaterial({color:0x08090a,roughness:.96});
    for(const z of [-half*.53,-half*.17,half*.17,half*.53])ring(w,r-.001,.0016,treadMat,z);
    const treadPos=[];
    for(let i=0;i<68;i++)for(const side of [-1,1]){
      const a=i*Math.PI*2/68;
      for(const [theta,zz] of [[a,side*.038],[a+.018,side*.10]])treadPos.push((r+.0003)*Math.cos(theta),(r+.0003)*Math.sin(theta),zz);
    }
    const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(treadPos,3));
    w.add(new THREE.LineSegments(tg,new THREE.LineBasicMaterial({color:0x08090a})));
    for(const z of [-half-.001,half+.001]){
      ring(w,r-.029,.0027,satin,z);ring(w,rw+.011,.0022,dark,z);
    }
    // Rim barrel is hollow, and the rotor sits behind the spokes.
    const barrel=new THREE.CylinderGeometry(rw,rw,half*2,80,1,true);barrel.rotateX(Math.PI/2);mesh(w,barrel,satin);
    ring(w,rw-.004,.0045,bright,s*(half+.001));
    ring(w,rw-.012,.004,satin,s*(half-.008));
    cylinder(brake,rw*.77,rw*.77,.023,alloy,[0,0,s*.046],[Math.PI/2,0,0],64);
    cylinder(brake,.091,.091,.042,engineRotorMaterial(),[0,0,s*.065],[Math.PI/2,0,0],40);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      mesh(brake,new THREE.CircleGeometry(.0055,8),dark,[Math.cos(a)*rw*.68,Math.sin(a)*rw*.68,s*.059],[0,s<0?Math.PI:0,0]);
    }
    // Sculpted brake caliper with curved bridge, piston bulges and a recessed pad channel.
    const caliperShape=new THREE.Shape();
    caliperShape.moveTo(.159,-.066);caliperShape.quadraticCurveTo(.196,-.080,.216,-.046);
    caliperShape.quadraticCurveTo(.236,.0,.221,.060);caliperShape.quadraticCurveTo(.202,.091,.168,.075);
    caliperShape.lineTo(.154,.050);caliperShape.quadraticCurveTo(.174,.0,.150,-.041);caliperShape.closePath();
    const calGeo=new THREE.ExtrudeGeometry(caliperShape,{depth:.035,bevelEnabled:true,bevelSize:.006,bevelThickness:.005,bevelSegments:3,steps:1});
    mesh(brake,calGeo,red,[0,0,s*.075],[0,s<0?Math.PI:0,0]);
    // Ten forked, machined-face spokes with narrow split ends and three-dimensional concavity.
    // The curved face and edge bevel are independent indexed surfaces; not flat bars.
    const gunmetal=new THREE.MeshPhysicalMaterial({color:0x2d3135,metalness:.84,roughness:.28,clearcoat:.36,side:THREE.DoubleSide});
    const machinedFace=new THREE.MeshPhysicalMaterial({color:0xaeb3b7,metalness:.88,roughness:.29,clearcoat:.18,side:THREE.DoubleSide});
    function forgedBranch(a,branch){
      const pts=[],idx=[],midx=[];
      const rows=31,N=8;
      for(let i=0;i<=rows;i++){
        const t=i/rows,r=.062+(rw-.071)*t;
        const curve=branch*(.012+.115*Math.pow(t,.88));
        const theta=a+curve;
        const width=(.012-.007*t)+.0025*Math.sin(Math.PI*t);
        const z=s*(half-.052+.044*Math.pow(t,.72));
        for(let j=0;j<N;j++){
          const q=j*2*Math.PI/N,rr=r+.003*Math.cos(q),offset=width*Math.sin(q);
          pts.push(rr*Math.cos(theta)-offset*Math.sin(theta),rr*Math.sin(theta)+offset*Math.cos(theta),z+s*.008*Math.cos(q));
        }
      }
      for(let i=0;i<rows;i++)for(let j=0;j<N;j++){
        const a=i*N+j,b=i*N+(j+1)%N,c=(i+1)*N+j,d=(i+1)*N+(j+1)%N;
        const k=(j===0||j===N-1)?midx:idx;k.push(a,c,b,b,c,d);
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.setIndex(idx.concat(midx));g.addGroup(0,idx.length,0);g.addGroup(idx.length,midx.length,1);g.computeVertexNormals();
      mesh(w,g,[gunmetal,machinedFace]);
    }
    for(let i=0;i<10;i++){
      const a=i*Math.PI*2/10+.045;
      for(const branch of [-1,1])forgedBranch(a,branch);
    }
    cylinder(w,.053,.060,.021,satin,[0,0,s*(half-.036)],[Math.PI/2,0,0],48);
    cylinder(w,.024,.024,.018,bright,[0,0,s*(half-.024)],[Math.PI/2,0,0],32);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      cylinder(w,.007,.007,.011,black,[Math.cos(a)*.041,Math.sin(a)*.041,s*(half-.018)],[Math.PI/2,0,0],12);
    }
    for(let q=0;q<4;q++)mesh(w,new THREE.CircleGeometry(.017,12,q*Math.PI/2,Math.PI/2),new THREE.MeshStandardMaterial({color:q%2?0xdfe5e7:0x246aa4}),[0,0,s*(half-.014)],[0,s<0?Math.PI:0,0]);
  }
  function engineRotorMaterial(){return satin;}
  return {wheelParts,brakeParts,interiorEnvelope};
}
    const carbon = new THREE.MeshPhysicalMaterial({color:0x111418,metalness:.23,roughness:.42,clearcoat:.24,side:THREE.DoubleSide});
    const {wheelParts,brakeParts,interiorEnvelope} = buildExterior(THREE, body, leftSkin, rightSkin, leftDoor, rightDoor, roofPanel, cabin, hoodPanel, frontBumper, rearBumper, deckLid, wheels, mesh, beam, cylinder, silver, carbon, black, glass, alloy, rubber, red, lightMat);

    // Body-in-white and underbody are built after the contour utilities are defined.
    function detailTools(THREE,mesh){
  const V=(a)=>new THREE.Vector3(...a);
  function indexed(parent,positions,indices,uv,material){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();return mesh(parent,g,material);
  }
  const interp=(a,b,t)=>a+(b-a)*t;
  function sample(stations,t){
    const i=Math.min(stations.length-2,Math.floor(t*(stations.length-1)));
    const u=t*(stations.length-1)-i,a=stations[i],b=stations[i+1],p=stations[Math.max(0,i-1)],q=stations[Math.min(stations.length-1,i+2)];
    return a.map((x,j)=>{
      if(j===0)return interp(x,b[j],u);
      const m0=(b[j]-p[j])*.5,m1=(q[j]-x)*.5;
      return (2*u*u*u-3*u*u+1)*x+(u*u*u-2*u*u+u)*m0+(-2*u*u*u+3*u*u)*b[j]+(u*u*u-u*u)*m1;
    });
  }
  // A closed variable cross-section surface, not a sequence of scaled primitives.
  // Each station is [axis position, centre A, centre B, radius A, radius B].
  function loft(parent,axis,stations,material,{power=1,radial=40,length=64}={}){
    const pts=[],uv=[],ix=[];
    const transform=(t,a,b)=>axis==='x'?[t,a,b]:axis==='y'?[a,t,b]:[a,b,t];
    for(let i=0;i<=length;i++){
      const [t,a,b,ra,rb]=sample(stations,i/length);
      for(let j=0;j<=radial;j++){
        const ang=2*Math.PI*j/radial,c=Math.cos(ang),d=Math.sin(ang);
        pts.push(...transform(t,a+Math.max(.0001,ra)*Math.sign(c)*Math.pow(Math.abs(c),power),b+Math.max(.0001,rb)*Math.sign(d)*Math.pow(Math.abs(d),power)));
        uv.push(i/length,j/radial);
      }
    }
    for(let i=0;i<length;i++)for(let j=0;j<radial;j++){
      const a=i*(radial+1)+j,b=a+radial+1;
      if(axis==='y')ix.push(a,a+1,b,b,a+1,b+1);else ix.push(a,b,a+1,b,b+1,a+1);
    }
    // Close both ends with a separate cap, so no open geometry is left behind.
    for(const end of [0,1]){
      const row=end?length:0,[t,a,b]=stations[end?stations.length-1:0],center=pts.length/3;
      pts.push(...transform(t,a,b));uv.push(.5,.5);
      for(let j=0;j<radial;j++){
        const k=row*(radial+1)+j;
        if(Boolean(end)===(axis==='y'))ix.push(center,k,k+1);else ix.push(center,k+1,k);
      }
    }
    return indexed(parent,pts,ix,uv,material);
  }
  function tube(parent,points,r,mat,closed=false,segments=48){
    const curve=new THREE.CatmullRomCurve3(points.map(V),closed,'centripetal');
    return mesh(parent,new THREE.TubeGeometry(curve,segments,r,12,closed),mat);
  }
  function sweep(parent,points,radii,material,segments=72,radial=20){
    const curve=new THREE.CatmullRomCurve3(points.map(V),false,'centripetal');
    const frames=curve.computeFrenetFrames(segments,false),pos=[],uv=[],ix=[];
    for(let i=0;i<=segments;i++){
      const p=curve.getPointAt(i/segments),k=i/segments*(radii.length-1),j=Math.min(radii.length-2,Math.floor(k)),r=interp(radii[j],radii[j+1],k-j);
      for(let q=0;q<=radial;q++){
        const a=q*2*Math.PI/radial;
        pos.push(...p.clone().addScaledVector(frames.normals[i],r*Math.cos(a)).addScaledVector(frames.binormals[i],r*Math.sin(a)).toArray());
        uv.push(i/segments,q/radial);
      }
    }
    for(let i=0;i<segments;i++)for(let j=0;j<radial;j++){const a=i*(radial+1)+j,b=a+radial+1;ix.push(a,b,a+1,a+1,b,b+1);}
    return indexed(parent,pos,ix,uv,material);
  }
  // Map a planar contour with real holes to curved front and back faces, and bridge the edge walls.
  function mould(parent,outline,holes,map,thickness,material){
    const toV=p=>new THREE.Vector2(...p);
    const c=outline.map(toV),hs=holes.map(h=>h.map(toV));
    const triangles=THREE.ShapeUtils.triangulateShape(c,hs),points=c.concat(...hs);
    const pos=[],uv=[],ix=[],cache=new Map();
    function vert(z,h,side){
      const key=[Math.round(z*100000),Math.round(h*100000),side].join(':');
      if(cache.has(key))return cache.get(key);
      const id=pos.length/3;pos.push(...map(z,h,side*thickness));uv.push(z*2.8+.5,h*1.5);cache.set(key,id);return id;
    }
    const n=6;
    for(const [ia,ib,ic] of triangles){
      const a=points[ia],b=points[ib],c=points[ic];
      function pt(i,j,side){const u=i/n,v=j/n;return vert(a.x+(b.x-a.x)*u+(c.x-a.x)*v,a.y+(b.y-a.y)*u+(c.y-a.y)*v,side);}
      for(const side of [0,1])for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
        const p=pt(i,j,side),q=pt(i+1,j,side),r=pt(i,j+1,side);
        if(side)ix.push(p,r,q);else ix.push(p,q,r);
        if(i+j<n-1){const t=pt(i+1,j+1,side);if(side)ix.push(q,r,t);else ix.push(q,t,r);}
      }
    }
    for(const ring of [outline,...holes])for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      for(let k=0;k<n;k++){
        const za=interp(a[0],b[0],k/n),ha=interp(a[1],b[1],k/n),zb=interp(a[0],b[0],(k+1)/n),hb=interp(a[1],b[1],(k+1)/n);
        const p=vert(za,ha,0),q=vert(zb,hb,0),r=vert(za,ha,1),t=vert(zb,hb,1);
        ix.push(p,r,q,q,r,t);
      }
    }
    return indexed(parent,pos,ix,uv,material);
  }
  function contour(points,segments=60){
    const curve=new THREE.CatmullRomCurve3(points.map(([z,h])=>new THREE.Vector3(z,h,0)),true,'centripetal');
    return curve.getPoints(segments).slice(0,-1).map(p=>[p.x,p.y]);
  }
  function texture(kind){
    const size=64,data=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=4*(y*size+x);let v;
      if(kind==='carbon'){
        const band=(Math.floor(x/4)+Math.floor(y/4))%4;
        v=(band<2?145:95)+((band<2?x:y)%4)*11;
      }else{
        v=178+((x%4===0||y%4===0)?-18:10)+((x*13+y*7)%11)-5;
      }
      data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
    }
    const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='carbon'?8:12,kind==='carbon'?8:12);
    t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
    t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  return {loft,tube,sweep,mould,contour,texture};
}
    function modelSeats(THREE,tools,frontSeats,leather,insert,accent,carbon,stitch,alloy,mesh,beam){
  const {loft,tube,mould,contour}=tools;
  // Integrated head restraint and flared shoulder wings, with two through-holes.
  const outline=contour([[0,-.015],[-.15,0],[-.197,.10],[-.186,.24],[-.213,.39],[-.222,.47],[-.177,.50],[-.122,.535],[-.109,.665],[-.079,.705],[.079,.705],[.109,.665],[.122,.535],[.177,.50],[.222,.47],[.213,.39],[.186,.24],[.197,.10],[.15,0]],96);
  const holeBase=[[.072,.434],[.094,.477],[.155,.483],[.184,.462],[.16,.427],[.109,.419]];
  const holes=[-1,1].map(s=>contour(holeBase.map(([z,h])=>[z*s,h]),30));
  for(const z0 of [-.39,.39]){
    const baseY=1.245;
    const map=(z,h,depth=0)=>[-.36-.23*h+.075*Math.pow(Math.abs(z)/.22,2)+.019*Math.sin(Math.PI*h/.705)-depth,baseY+h,z0+z];
    mould(frontSeats,outline,holes,map,.043,carbon);
    // Rounded return edge and satin rings around genuine shoulder harness openings.
    tube(frontSeats,outline.map(([z,h])=>map(z,h,.012)),.007,leather,true,112);
    for(const hole of holes)tube(frontSeats,hole.map(([z,h])=>map(z,h,-.002)),.006,stitch,true,40);
    // Textured lumbar panel, waist support and integrated headrest pad.
    loft(frontSeats,'y',[
      [1.265,-.323,z0,.009,.09],[1.292,-.326,z0,.034,.123],[1.38,-.347,z0,.045,.122],
      [1.50,-.374,z0,.039,.108],[1.605,-.398,z0,.026,.09],[1.650,-.410,z0,.009,.065]
    ],insert,{power:.58,length:52});
    loft(frontSeats,'y',[
      [1.752,-.465,z0,.006,.061],[1.785,-.468,z0,.028,.082],[1.874,-.487,z0,.030,.085],
      [1.924,-.501,z0,.022,.067],[1.942,-.511,z0,.005,.034]
    ],insert,{power:.64,length:38});
    for(const side of [-1,1]){
      // Deep curved shoulder/lumbar bolster: the red panel is an inset, not an applied stripe.
      const b=[
        [1.27,-.306,z0+side*.119,.018,.029],[1.32,-.277,z0+side*.142,.056,.045],
        [1.43,-.299,z0+side*.150,.065,.044],[1.55,-.344,z0+side*.154,.055,.039],
        [1.632,-.365,z0+side*.177,.041,.029],[1.66,-.392,z0+side*.185,.009,.017]
      ];
      loft(frontSeats,'y',b,leather,{power:.78,length:42});
      loft(frontSeats,'y',[
        [1.29,-.272,z0+side*.148,.007,.012],[1.35,-.232,z0+side*.151,.015,.027],
        [1.44,-.245,z0+side*.159,.018,.025],[1.54,-.298,z0+side*.164,.014,.020],
        [1.61,-.340,z0+side*.179,.005,.010]
      ],accent,{power:.72,length:42});
      tube(frontSeats,[
        [-.302,1.28,z0+side*.167],[-.275,1.38,z0+side*.183],[-.31,1.50,z0+side*.185],
        [-.35,1.59,z0+side*.196],[-.392,1.66,z0+side*.204]
      ],.0025,stitch,false,40);
      // Long raised thigh bolsters follow the cushion and rise at the knees.
      loft(frontSeats,'x',[
        [-.39,1.23,z0+side*.14,.016,.029],[-.32,1.28,z0+side*.151,.052,.046],
        [-.17,1.298,z0+side*.164,.065,.041],[.005,1.315,z0+side*.164,.075,.038],
        [.12,1.289,z0+side*.149,.048,.032],[.15,1.25,z0+side*.13,.012,.018]
      ],leather,{power:.72,length:50});
      loft(frontSeats,'x',[
        [-.25,1.325,z0+side*.164,.009,.015],[-.17,1.348,z0+side*.165,.013,.024],
        [-.02,1.374,z0+side*.163,.014,.024],[.07,1.346,z0+side*.152,.008,.014]
      ],accent,{power:.7,length:32});
      tube(frontSeats,[[-.33,1.302,z0+side*.181],[-.16,1.345,z0+side*.199],[.01,1.36,z0+side*.195],[.12,1.303,z0+side*.175]],.0025,stitch,false,36);
      // Real mounting runners remain visible when the seat assembly is lifted away.
      beam(frontSeats,[-.37,1.17,z0+side*.12],[.12,1.17,z0+side*.12],.014,alloy);
      for(const x of [-.31,.07])beam(frontSeats,[x,1.17,z0+side*.12],[x,1.23,z0+side*.12],.013,carbon);
    }
    loft(frontSeats,'x',[
      [-.405,1.245,z0,.016,.105],[-.35,1.25,z0,.049,.15],[-.21,1.252,z0,.059,.153],
      [-.05,1.266,z0,.062,.149],[.10,1.26,z0,.055,.138],[.155,1.239,z0,.022,.097]
    ],leather,{power:.64,length:54});
    loft(frontSeats,'x',[
      [-.335,1.293,z0,.005,.085],[-.25,1.307,z0,.020,.103],[-.06,1.320,z0,.020,.108],
      [.085,1.310,z0,.015,.10],[.133,1.284,z0,.004,.071]
    ],insert,{power:.62,length:48});
  }
}
    function modelEngine(THREE,tools,parts,mats,mesh,cylinder,beam){
  const {loft,tube,sweep}=tools;
  const {engine,engineCover,turboAssembly,timingDrive,intake}=parts;
  const {cast,machined,iron,polymer,rubber,red,brass}=mats;
  // Dimensions are in the car's final coordinate system; do not flatten the engine during fitting.
  const boltMat=machined;
  function bolt(parent,p,axis='x',radius=.009){
    const rot=axis==='x'?[0,0,Math.PI/2]:axis==='z'?[Math.PI/2,0,0]:[0,0,0];
    cylinder(parent,radius*1.28,radius*1.28,.004,iron,p,rot,14);
    cylinder(parent,radius,radius,.009,boltMat,p,rot,6);
  }
  function tor(parent,r,t,mat,p,axis='x'){
    return mesh(parent,new THREE.TorusGeometry(r,t,12,48),mat,p,axis==='x'?[0,Math.PI/2,0]:axis==='y'?[Math.PI/2,0,0]:[0,0,0]);
  }
  // One long six-cylinder block, a cast lower crankcase and a scalloped oil pan.
  loft(engine,'x',[[.56,.48,0,.095,.15],[.61,.48,0,.137,.225],[.70,.48,0,.145,.24],[1.43,.48,0,.145,.24],[1.53,.48,0,.13,.225],[1.56,.48,0,.094,.17]],cast,{power:.42,length:70});
  loft(engine,'x',[[.61,.326,0,.025,.13],[.67,.31,0,.066,.196],[.89,.30,0,.078,.213],[1.38,.31,0,.06,.209],[1.51,.34,0,.022,.17]],iron,{power:.45,length:52});
  loft(engine,'x',[[.59,.615,0,.023,.18],[.63,.63,0,.067,.246],[.72,.635,0,.073,.253],[1.44,.635,0,.073,.251],[1.54,.63,0,.059,.221],[1.58,.627,0,.018,.16]],machined,{power:.43,length:68});
  loft(engine,'x',[[.61,.379,0,.011,.185],[.68,.379,0,.015,.244],[1.47,.379,0,.015,.243],[1.53,.379,0,.009,.18]],machined,{power:.35,length:48});
  // S58-style continuous head port flange, with six real openings rather than painted-on circles.
  const portOutline=tools.contour([[.605,.605],[.627,.575],[1.49,.575],[1.57,.602],[1.57,.686],[1.49,.711],[.627,.711],[.605,.681]],56);
  const circle=(x,y,rx,ry,n=28)=>Array.from({length:n},(_,i)=>[x+rx*Math.cos(2*Math.PI*i/n),y+ry*Math.sin(2*Math.PI*i/n)]);
  for(const side of [-1,1]){
    const openings=Array.from({length:6},(_,i)=>circle(.68+i*.151,.644,.040,.037));
    tools.mould(engine,portOutline,openings,(x,y,t)=>[x,y,side*(.269+t)],.014,machined);
    // Recessed cast passages behind each machined opening.
    for(let i=0;i<6;i++){
      const x=.68+i*.151;
      tor(engine,.036,.004,cast,[x,.644,side*.266],'z');
      for(const dx of [-.052,.052])bolt(engine,[x+dx,.644,side*.286],'z',.006);
    }
  }
  // Six repeating cast bays: curved cylinder bosses, webs and flange fasteners.
  for(let i=0;i<6;i++){
    const x=.68+i*.151;
    for(const side of [-1,1]){
      const z=side*.205;
      loft(engine,'y',[[.383,x,z,.014,.013],[.42,x,z,.035,.041],[.49,x,z+side*.012,.043,.034],[.56,x,z,.030,.029],[.608,x,z,.012,.009]],cast,{power:.73,length:20,radial:20});
      const rib=[[x-.033,.392,z],[x-.03,.447,z+side*.038],[x,.522,z+side*.043],[x+.035,.596,z]];
      tube(engine,rib,.009,cast,false,24);
      bolt(engine,[x,.399,side*.242],'z',.009);bolt(engine,[x,.641,side*.249],'z',.009);
      // Diagonal cast webs give each cylinder bay the reference engine's triangular ribs.
      const web=[ [x-.071,.393],[x-.054,.424],[x+.061,.555],[x+.065,.58],[x+.039,.595],[x-.026,.52],[x-.077,.447] ];
      tools.mould(engine,web,[],(xx,yy,t)=>[xx,yy,side*(.24+t+.012*Math.sin((yy-.39)*11))],.017,cast);
      const boss=[x+.045,.441,side*.257];
      cylinder(engine,.023,.026,.028,cast,boss,[Math.PI/2,0,0],24);
      bolt(engine,[boss[0],boss[1],side*.275],'z',.009);
    }
    bolt(engine,[x,.706,.19],'y',.010);bolt(engine,[x,.706,-.19],'y',.010);
  }
  // The reference has a lower scalloped casting, longitudinal reinforcing rib and prominent oil-filter assembly.
  for(const side of [-1,1]){
    tube(engine,[[.60,.385,side*.19],[.70,.382,side*.241],[1.38,.382,side*.241],[1.54,.386,side*.18]],.010,machined,false,48);
    for(let i=0;i<5;i++){
      const x=.75+i*.15;
      const rib=[[x-.07,.37,side*.215],[x-.035,.42,side*.25],[x+.034,.50,side*.25]];
      tube(engine,rib,.009,cast,false,18);
    }
  }
  // Angled oil-filter canister with cast mounting neck and hex cap.
  const filter=new THREE.Group();engine.add(filter);filter.position.set(1.29,.527,.283);filter.rotation.x=.68;filter.rotation.z=-.20;
  loft(filter,'y',[[-.068,0,0,.028,.028],[-.039,0,0,.048,.048],[.03,0,0,.051,.051],[.068,0,0,.045,.045],[.078,0,0,.040,.040]],cast,{radial:36,length:30});
  cylinder(filter,.046,.046,.016,polymer,[0,.082,0],[0,0,0],36);
  cylinder(filter,.026,.026,.017,polymer,[0,.094,0],[0,0,0],6);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;tube(filter,[[.046*Math.cos(a),.076,.046*Math.sin(a)],[.045*Math.cos(a),.087,.045*Math.sin(a)]],.0025,iron,false,5);}
  sweep(engine,[[1.30,.48,.22],[1.32,.48,.30],[1.30,.52,.35]],[.027,.034,.028],cast,20,20);
  // Sculpted black valve cover, gasket line, ignition coil wells and oil filler.
  loft(engineCover,'x',[[.59,.722,0,.014,.135],[.63,.741,0,.041,.197],[.75,.754,0,.052,.205],[1.38,.754,0,.05,.204],[1.51,.738,0,.036,.185],[1.55,.723,0,.011,.134]],polymer,{power:.45,length:66});
  for(const side of [-1,1]){
    tube(engineCover,[[.63,.727,side*.17],[.75,.72,side*.195],[1.39,.72,side*.195],[1.51,.727,side*.165]],.006,iron,false,40);
    for(let i=0;i<7;i++)bolt(engineCover,[.66+i*.135,.762,side*.177],'y',.008);
  }
  for(let i=0;i<6;i++){
    const x=.70+i*.145;
    loft(engineCover,'x',[[x-.042,.793,0,.006,.038],[x-.03,.803,0,.016,.052],[x+.026,.803,0,.017,.051],[x+.039,.793,0,.005,.038]],polymer,{power:.43,length:16,radial:20});
    cylinder(engineCover,.014,.014,.021,machined,[x,.807,.044],[0,0,0],14);
    tube(engineCover,[[x,.800,-.036],[x,.807,-.070],[x-.02,.789,-.105]],.005,rubber,false,12);
  }
  cylinder(engineCover,.049,.049,.019,polymer,[1.36,.815,.118],[0,0,0],36);
  for(let i=0;i<18;i++){const a=i*Math.PI*2/18;bolt(engineCover,[1.36+.045*Math.cos(a),.823,.118+.045*Math.sin(a)],'y',.003);}
  // Raised longitudinal reinforcing ridge and two rounded service/cam housings, as visible in the S58 reference.
  loft(engineCover,'x',[[.65,.779,-.103,.012,.027],[.73,.795,-.103,.027,.029],[1.35,.795,-.103,.027,.029],[1.50,.777,-.103,.012,.025]],polymer,{power:.40,length:45});
  for(const x of [.81,1.22]){
    loft(engineCover,'y',[[.759,x,-.122,.036,.041],[.785,x,-.122,.051,.047],[.825,x,-.122,.046,.044],[.839,x,-.122,.037,.038]],polymer,{power:.9,length:24});
    tor(engineCover,.034,.005,machined,[x,.842,-.122],'y');
    cylinder(engineCover,.026,.026,.008,iron,[x,.842,-.122],[0,0,0],32);
    for(const dx of [-.052,.052])bolt(engineCover,[x+dx,.795,-.122],'y',.007);
  }
  // Curved intake manifold with individual equal-looking runners and a shaped plenum.
  loft(intake,'x',[[.60,.69,.375,.018,.052],[.66,.69,.391,.054,.083],[.77,.69,.400,.071,.086],[1.44,.69,.40,.071,.086],[1.52,.69,.379,.035,.071]],polymer,{power:.57,length:55});
  for(let i=0;i<6;i++){
    const x=.68+i*.151;
    sweep(intake,[[x,.644,.269],[x,.665,.299],[x,.735,.311],[x,.775,.36],[x,.743,.41]],[.024,.031,.037,.034,.030],polymer,36,16);
    tor(intake,.026,.005,machined,[x,.645,.274],'z');
    bolt(intake,[x+.034,.66,.281],'z',.006);
  }
  cylinder(intake,.055,.055,.050,machined,[1.548,.69,.379],[0,0,Math.PI/2],40);
  tor(intake,.044,.006,iron,[1.577,.69,.379]);
  const plate=mesh(intake,new THREE.CircleGeometry(.042,32),brass,[1.580,.69,.379],[0,Math.PI/2,0]);plate.material.side=THREE.DoubleSide;
  beam(intake,[1.581,.649,.379],[1.581,.731,.379],.003,iron);
  // Two individual snail-shaped compressor/turbine housings with proper curved exhaust runners.
  for(let i=0;i<2;i++){
    const x=.83+i*.47,y=.498,z=-.352;
    const volute=[],radii=[];
    for(let j=0;j<=24;j++){
      const t=j/24,a=.22+Math.PI*1.87*t,r=.041+.043*t;
      volute.push([x+.033,y+Math.cos(a)*r,z+Math.sin(a)*r]);radii.push(.016+.023*t);
    }
    sweep(turboAssembly,volute,radii,machined,72,20);
    const housing=new THREE.LatheGeometry([
      [.028,-.031],[.044,-.031],[.058,-.015],[.062,.015],[.054,.036],[.039,.052],[.029,.052],[.029,-.031]
    ].map(a=>new THREE.Vector2(...a)),48);
    housing.rotateZ(-Math.PI/2);
    mesh(turboAssembly,housing,machined,[x+.055,y,z]);
    tor(turboAssembly,.035,.005,iron,[x+.109,y,z]);
    for(let j=0;j<9;j++){
      const a=j*Math.PI*2/9;
      tube(turboAssembly,[[x+.109,y+.008*Math.cos(a),z+.008*Math.sin(a)],[x+.106,y+.023*Math.cos(a+.25),z+.023*Math.sin(a+.25)],[x+.103,y+.028*Math.cos(a+.5),z+.028*Math.sin(a+.5)]],.0026,machined,false,10);
    }
    cylinder(turboAssembly,.009,.009,.010,iron,[x+.109,y,z],[0,0,Math.PI/2],16);
    tor(turboAssembly,.061,.015,cast,[x-.032,y,z]);
    for(let j=0;j<3;j++){
      const port=.68+(i*3+j)*.151;
      sweep(turboAssembly,[[port,.645,-.268],[port,.627,-.31],[port,.58,-.36],[x-.05,.542,-.363]],[.021,.024,.027,.028],iron,36,16);
    }
    const last=volute[volute.length-1];
    sweep(turboAssembly,[last,[x+.04,.58,-.44],[x+.10,.62,-.47],[x+.14,.66,-.45]],[.032,.031,.031,.029],machined,38,16);
    tube(turboAssembly,[[x-.025,y+.036,z],[x-.048,y+.104,z+.02],[x+.04,y+.145,z+.04]],.008,red,false,24);
    for(let j=0;j<6;j++){const a=j*Math.PI/3;bolt(turboAssembly,[x-.04,y+.061*Math.cos(a),z+.061*Math.sin(a)],'x',.006);}
  }
  // Front coolant pump casting and sculpted branching outlet; separate machined necks.
  loft(timingDrive,'x',[[1.49,.43,.147,.036,.036],[1.54,.44,.152,.063,.067],[1.61,.44,.155,.056,.058],[1.65,.44,.155,.034,.036]],cast,{power:.67,length:28});
  sweep(timingDrive,[[1.57,.46,.18],[1.61,.49,.23],[1.67,.51,.24],[1.70,.51,.24]],[.031,.030,.026,.025],cast,28,20);
  tor(timingDrive,.025,.004,machined,[1.701,.51,.24],'x');
  for(const y of [.405,.466])bolt(timingDrive,[1.645,y,.172],'x',.008);
  // Front cast timing cover, accessory pulleys and continuous ribbed belt.
  loft(timingDrive,'x',[[1.51,.495,0,.11,.145],[1.55,.497,0,.155,.208],[1.59,.499,0,.157,.202],[1.62,.496,0,.125,.155]],cast,{power:.53,length:32});
  const pulleys=[{y:.36,z:0,r:.064},{y:.55,z:-.121,r:.042},{y:.64,z:.016,r:.039},{y:.53,z:.132,r:.047}];
  for(const p of pulleys){
    cylinder(timingDrive,p.r*.94,p.r*.94,.027,iron,[1.638,p.y,p.z],[0,0,Math.PI/2],44);
    for(let j=0;j<3;j++)tor(timingDrive,p.r*.93,.0026,machined,[1.631+j*.008,p.y,p.z]);
    cylinder(timingDrive,p.r*.37,p.r*.37,.010,machined,[1.657,p.y,p.z],[0,0,Math.PI/2],20);
    bolt(timingDrive,[1.665,p.y,p.z],'x',.011);
  }
  const belt=[[1.647,.296,0],[1.647,.34,-.054],[1.647,.53,-.16],[1.647,.58,-.15],[1.647,.678,.016],[1.647,.655,.05],[1.647,.568,.16],[1.647,.51,.178],[1.647,.34,.064]];
  for(let j=0;j<3;j++)tube(timingDrive,belt.map(p=>[p[0]-.006+j*.006,p[1],p[2]]),.0033,rubber,true,100);
  for(const p of [[.50,-.18],[.50,.18],[.62,-.13],[.62,.13],[.385,-.12],[.385,.12]])bolt(timingDrive,[1.622,p[0],p[1]],'x',.009);
}
    function buildStructure(THREE,d,parts,materials,mesh,cylinder){
  const {body,chassis,frontSubframe,rearSubframe}=parts;
  const {steel,stamped,edge,fastener,dark}=materials;
  const {loft,tube,mould,contour}=d;
  const vector=p=>new THREE.Vector3(...p);
  const lerp=(a,b,t)=>a+(b-a)*t;
  function param(parent,nu,nv,fn,mat){
    const pos=[],uv=[],ix=[];
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){pos.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv);}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return mesh(parent,g,mat);
  }
  // Rounded, closed hat section with a variable rectangular cross section.
  // Local section orientation follows the rail tangent; widths vary at crash and suspension mounts.
  function rail(parent,points,sections,mat=steel,steps=44){
    const curve=new THREE.CatmullRomCurve3(points.map(vector),false,'centripetal');
    const frames=curve.computeFrenetFrames(steps,false),N=16,vertices=[],indices=[];
    for(let i=0;i<=steps;i++){
      const t=i/steps,k=t*(sections.length-1),j=Math.min(sections.length-2,Math.floor(k)),u=k-j;
      const w=lerp(sections[j][0],sections[j+1][0],u),h=lerp(sections[j][1],sections[j+1][1],u),p=curve.getPointAt(t);
      const tangent=curve.getTangentAt(t),ref=new THREE.Vector3(0,1,0);
      let side=new THREE.Vector3().crossVectors(ref,tangent);
      if(side.lengthSq()<1e-6)side.copy(frames.binormals[i]);else side.normalize();
      const top=new THREE.Vector3().crossVectors(tangent,side).normalize();
      for(let k=0;k<N;k++){
        const a=k*2*Math.PI/N,x=Math.cos(a),y=Math.sin(a);
        vertices.push(...p.clone().addScaledVector(side,w*.5*Math.sign(x)*Math.pow(Math.abs(x),.38)).addScaledVector(top,h*.5*Math.sign(y)*Math.pow(Math.abs(y),.38)).toArray());
      }
    }
    for(let i=0;i<steps;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N,c=(i+1)*N+j,e=(i+1)*N+(j+1)%N;indices.push(a,c,b,b,c,e);}
    for(let j=1;j<N-1;j++){indices.push(0,j,j+1);indices.push(steps*N,steps*N+j+1,steps*N+j);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return mesh(parent,g,mat);
  }
  const ellipse=(x,y,rx,ry,n=24)=>Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*2*Math.PI/n),y+ry*Math.sin(i*2*Math.PI/n)]);
  function washer(parent,p,r=.026){
    const g=new THREE.RingGeometry(r*.52,r,24);
    mesh(parent,g,edge,p,[-Math.PI/2,0,0]);
    cylinder(parent,r*.36,r*.36,.009,fastener,[p[0],p[1]+.005,p[2]],[0,0,0],6);
  }
  // Pressed floor panels: longitudinal raised ribs, shaped footwells and inspection apertures.
  const sideOutline=[[-2.03,.19],[-2.13,.37],[-1.95,.64],[-1.62,.70],[-1.30,.67],[-1.02,.78],[.79,.78],[1.07,.66],[1.25,.57],[1.46,.50],[1.87,.48],[2.08,.34],[1.98,.18]];
  const panOutline=contour(sideOutline,72);
  for(const side of [-1,1]){
    const holes=[ellipse(-1.74,.45,.085,.06),ellipse(-.78,.48,.052,.045),ellipse(.48,.48,.052,.045),ellipse(1.54,.32,.06,.04)];
    function panY(x,z){
      const front=.048*Math.exp(-Math.pow((x-.79)/.30,2)),rear=.085*Math.exp(-Math.pow((x+1.41)/.43,2));
      const rib=.012*Math.pow(Math.max(0,Math.cos(z*38)),4);
      return .255+front+rear+rib+.018*Math.pow(z/.78,4);
    }
    mould(chassis,panOutline,holes,(x,z,t)=>[x,panY(x,z)-t,side*z],.014,stamped);
    // Hemmed perimeter and weld seams.
    tube(chassis,panOutline.map(([x,z])=>[x,panY(x,z)+.003,side*z]),.006,edge,true,96);
    for(let i=0;i<5;i++){
      const z=.29+i*.085;
      rail(chassis,[[-.95,.273,side*z],[-.61,.267,side*z],[-.12,.264,side*z],[.42,.267,side*z],[.71,.288,side*z]],[[.022,.016],[.026,.021],[.022,.016]],edge,36);
    }
    for(const x of [-1.96,-1.58,-.91,-.43,.19,.76,1.28,1.8])washer(chassis,[x,panY(x,.25)+.015,side*.25],.016);
    // Side sills are multi-section stamped rails, not a rectangular floor slab.
    rail(chassis,[[-1.55,.30,side*.65],[-1.03,.28,side*.75],[.05,.28,side*.77],[.85,.28,side*.76],[1.14,.31,side*.64]],[[.11,.10],[.13,.13],[.14,.12],[.10,.10]],steel,60);
    rail(chassis,[[-2.02,.31,side*.46],[-1.67,.35,side*.51],[-1.14,.32,side*.55],[-.87,.29,side*.57]],[[.10,.085],[.11,.13],[.09,.09]],steel);
    rail(chassis,[[.78,.32,side*.55],[1.16,.32,side*.53],[1.53,.33,side*.51],[2.13,.30,side*.43]],[[.12,.12],[.12,.14],[.10,.12],[.09,.08]],steel);
    for(const x of [-.66,.25])rail(chassis,[[x,.31,side*.23],[x+.02,.32,side*.48],[x,.34,side*.73]],[[.075,.06],[.08,.07],[.09,.06]],steel,24);
  }
  // Arched transmission tunnel: open underneath, curved stamped sheet above.
  param(chassis,85,40,(u,v)=>{
    const x=lerp(-1.68,.94,u),a=Math.PI*v,wide=.13+.095*Math.exp(-Math.pow((x-.25)/.78,2));
    return [x,.257+(.105+.07*Math.exp(-Math.pow((x-.28)/.65,2)))*Math.sin(a),wide*Math.cos(a)];
  },stamped);
  for(const x of [-1.04,-.28,.50])rail(chassis,[[x,.28,-.68],[x,.29,-.28],[x,.40,0],[x,.29,.28],[x,.28,.68]],[[.07,.045],[.07,.055],[.06,.035]],steel,40);
  // Front and rear bulkhead crossmembers.
  for(const x of [-1.98,1.98])rail(chassis,[[x,.31,-.50],[x,.32,-.28],[x,.32,.28],[x,.31,.50]],[[.11,.09],[.11,.11],[.11,.09]],steel,32);
  // Body-in-white: sills, roof rails, A/B/C pillars, inner wheel houses, apron rails.
  for(const side of [-1,1]){
    const z=side;
    rail(body,[[-1.19,.38,z*.73],[-.77,.35,z*.80],[.18,.35,z*.80],[.85,.39,z*.76]],[[.10,.10],[.095,.095],[.10,.10]],steel,48);
    // A pillar has the same swept contour as the windscreen.
    rail(body,[[.78,.39,z*.75],[.69,.83,z*.75],[.50,1.07,z*.69],[.28,1.27,z*.61],[.09,1.305,z*.568]],[[.095,.11],[.085,.093],[.061,.065],[.048,.045]],steel,48);
    // Rear pillar / sail structure follows the fastback; no solid side-wall infill.
    rail(body,[[-1.62,.55,z*.69],[-1.43,.91,z*.73],[-1.22,1.13,z*.67],[-.99,1.29,z*.60],[-.82,1.306,z*.555]],[[.12,.13],[.12,.11],[.087,.077],[.052,.055]],steel,48);
    rail(body,[[-.43,.39,z*.78],[-.43,.77,z*.77],[-.43,1.02,z*.70],[-.43,1.30,z*.55],[-.43,1.352,z*.55]],[[.085,.10],[.085,.09],[.055,.057],[.043,.046]],steel,40);
    rail(body,[[-.85,1.305,z*.55],[-.57,1.345,z*.54],[-.19,1.347,z*.55],[.12,1.304,z*.57]],[[.064,.055],[.056,.05],[.06,.053]],steel,42);
    // Door opening flange and belt line have distinct stamped returns.
    rail(body,[[-1.45,.95,z*.755],[-.89,.954,z*.78],[-.4,.947,z*.78]],[[.045,.042],[.044,.045],[.042,.04]],stamped,30);
    rail(body,[[.55,.92,z*.76],[.88,.93,z*.79],[1.34,.927,z*.78],[1.84,.866,z*.70]],[[.075,.06],[.085,.065],[.065,.05]],steel,48);
    rail(body,[[-2.06,.80,z*.67],[-1.76,.91,z*.76],[-1.34,.93,z*.79]],[[.065,.06],[.085,.075],[.065,.06]],steel,32);
    // Curved, double-walled wheel tubs follow the tyre arc.
    for(const xc of [-1.427,1.427]){
      param(body,60,14,(u,v)=>{
        const a=Math.PI*u,r=.379+.034*Math.sin(Math.PI*v);
        return [xc+r*Math.cos(a),.347+r*Math.sin(a),z*(.54+.235*v)];
      },stamped);
      const lip=Array.from({length:31},(_,i)=>{const a=i*Math.PI/30;return [xc+.385*Math.cos(a),.347+.385*Math.sin(a),z*.772];});
      tube(body,lip,.008,edge,false,60);
      for(let j=0;j<5;j++){const a=(.13+j*.18)*Math.PI;washer(body,[xc+.38*Math.cos(a),.35+.38*Math.sin(a),z*.735],.009);}
    }
    // Front strut towers have a stamped cup, ring opening and three mounting bolts.
    for(const xc of [-1.41,1.41]){
      const tower=new THREE.LatheGeometry([[.125,-.145],[.119,-.11],[.104,-.045],[.082,.01],[.074,.043],[.054,.043],[.052,.017],[.074,.01],[.10,-.05],[.116,-.145]].map(p=>new THREE.Vector2(...p)),48);
      mesh(body,tower,stamped,[xc,.78,z*.56]);
      for(let i=0;i<3;i++){const a=2*Math.PI*i/3;washer(body,[xc+.062*Math.cos(a),.824,z*.56+.062*Math.sin(a)],.013);}
    }
    // Formed apron-to-sill diagonal brace.
    rail(body,[[1.16,.32,z*.51],[1.32,.53,z*.59],[1.57,.75,z*.66]],[[.06,.065],[.058,.075],[.05,.045]],steel,28);
  }
  // Roof bows and windscreen headers; the roof skin and glass are independent panels.
  for(const x of [-.76,-.30,.07]){
    const h=x<-.5?1.313:x>.0?1.320:1.352;
    rail(body,[[x,h,-.53],[x,h+.012,-.27],[x,h+.017,0],[x,h+.012,.27],[x,h,.53]],[[.055,.028],[.064,.031],[.055,.028]],stamped,32);
  }
  // Firewall and rear seat bulkhead, each with real service/cable openings.
  const bulk=contour([[-.74,.36],[-.69,.83],[-.51,.91],[-.20,.92],[.20,.92],[.51,.91],[.69,.83],[.74,.36],[.25,.30],[-.25,.30]],64);
  const bulkHoles=[ellipse(-.43,.58,.075,.065),ellipse(.43,.58,.075,.065),ellipse(0,.48,.10,.095)];
  mould(body,bulk,bulkHoles,(z,y,t)=>[.71-.065*(y-.35)+t,y,z],.022,stamped);
  for(const side of [-1,1])tube(body,[[.694,.39,side*.67],[.688,.57,side*.57],[.67,.77,side*.48],[.669,.87,side*.36]],.009,edge,false,35);
  mould(body,contour([[-.63,.35],[-.66,.73],[-.47,.89],[.47,.89],[.66,.73],[.63,.35]],48),[ellipse(0,.61,.17,.12)],(z,y,t)=>[-1.10-.17*(y-.35)-t,y,z],.018,stamped);
  // Subframes: forged curving rails, integral mounting lugs, triangulated cross braces.
  for(const [frame,xc,sign] of [[frontSubframe,1.39,1],[rearSubframe,-1.41,-1]]){
    for(const side of [-1,1]){
      rail(frame,[[xc-sign*.37,.25,side*.38],[xc-sign*.16,.235,side*.57],[xc+sign*.20,.23,side*.60],[xc+sign*.39,.27,side*.43]],[[.085,.075],[.10,.08],[.095,.08],[.078,.069]],steel,40);
      rail(frame,[[xc-sign*.34,.245,side*.42],[xc-sign*.10,.23,side*.25],[xc+sign*.23,.26,side*.42]],[[.061,.058],[.077,.067],[.06,.055]],edge,32);
      for(const dx of [-.31,.32]){
        const px=xc+dx,pz=side*.48;
        const lug=new THREE.LatheGeometry([[.032,-.032],[.065,-.032],[.069,-.018],[.066,.026],[.051,.035],[.034,.035],[.034,-.032]].map(a=>new THREE.Vector2(...a)),36);
        mesh(frame,lug,steel,[px,.275,pz]);washer(frame,[px,.311,pz],.029);
      }
      // Control arm pickup brackets with apertures.
      const ear=contour([[-.07,-.04],[.073,-.04],[.085,.025],[.045,.072],[-.033,.065],[-.073,.027]],30);
      for(const dx of [-.16,.21])mould(frame,ear,[ellipse(0,.018,.024,.023,18)],(x,y,t)=>[xc+dx+x,.24+y,side*(.59+t)],.021,edge);
    }
    for(const dx of [-.30,.30])rail(frame,[[xc+dx,.27,-.47],[xc+dx,.24,-.23],[xc+dx,.22,.23],[xc+dx,.27,.47]],[[.075,.065],[.092,.07],[.075,.065]],steel,35);
    rail(frame,[[xc-.30,.237,-.43],[xc,.22,0],[xc+.30,.237,.43]],[[.045,.04],[.055,.05],[.045,.04]],edge,30);
    rail(frame,[[xc-.30,.237,.43],[xc,.218,0],[xc+.30,.237,-.43]],[[.045,.04],[.055,.05],[.045,.04]],edge,30);
  }
}
    const detail=detailTools(THREE,mesh);
    const structuralSteel=new THREE.MeshStandardMaterial({color:0x50565c,metalness:.72,roughness:.42,side:THREE.DoubleSide});
    const sheetSteel=new THREE.MeshStandardMaterial({color:0x3b4249,metalness:.63,roughness:.49,side:THREE.DoubleSide});
    const flangeSteel=new THREE.MeshStandardMaterial({color:0x858b8e,metalness:.76,roughness:.45,side:THREE.DoubleSide});
    buildStructure(THREE,detail,{body,chassis,frontSubframe,rearSubframe},{steel:structuralSteel,stamped:sheetSteel,edge:flangeSteel,fastener:alloy,dark:black},mesh,cylinder);
    // Sculpted leather bucket seats with independently modelled cushions, bolsters and headrests.
    const leather=new THREE.MeshPhysicalMaterial({color:0x292b2d,roughness:.81,clearcoat:.10,side:THREE.DoubleSide});
    const insert=new THREE.MeshStandardMaterial({color:0x44474b,map:detail.texture('fabric'),roughness:.94,side:THREE.DoubleSide});
    const seatCarbon=new THREE.MeshPhysicalMaterial({color:0x2b2e32,map:detail.texture('carbon'),metalness:.28,roughness:.43,clearcoat:.4,side:THREE.DoubleSide});
    const seatAccent=new THREE.MeshPhysicalMaterial({color:0x9a2229,roughness:.66,clearcoat:.13,side:THREE.DoubleSide});
    const stitch=new THREE.MeshStandardMaterial({color:0x6f8495,roughness:.9,side:THREE.DoubleSide});
    modelSeats(THREE,detail,frontSeats,leather,insert,seatAccent,seatCarbon,stitch,alloy,mesh,beam);
    box(rearSeats,[.43,.12,1.05],leather,[-.98,1.21,0],.22);
    const rearBack=box(rearSeats,[.13,.39,1.03],leather,[-1.20,1.40,0],.21);rearBack.rotation.z=.20;
    for(const z of [-.29,.29])oval(rearSeats,[.075,.08,.13],leather,[-1.24,1.64,z]);
    box(interior,[.27,.23,1.13],darkPaint,[.63,1.40,0],.20);
    box(interior,[.20,.12,.80],black,[.48,1.51,0],.19);
    box(interior,[.70,.15,.22],leather,[.09,1.23,0],.17);
    box(interior,[.21,.025,.14],alloy,[.25,1.315,0],.13);
    const display=box(interior,[.032,.108,.56],black,[.48,1.58,-.16],.12);display.rotation.z=-.19;
    const screen=box(interior,[.008,.086,.52],new THREE.MeshStandardMaterial({color:0x304457,roughness:.32,emissive:0x142333,emissiveIntensity:.28}),[.459,1.58,-.16]);screen.rotation.z=-.19;
    const hub=[.37,1.46,-.37];
    mesh(interior,new THREE.TorusGeometry(.145,.017,12,48),leather,hub,[0,Math.PI/2,0]);
    cylinder(interior,.051,.051,.043,black,hub,[0,0,Math.PI/2],32);
    for(const a of [-Math.PI/4,Math.PI/4,Math.PI]){
      beam(interior,hub,[hub[0],hub[1]+Math.sin(a)*.129,hub[2]+Math.cos(a)*.129],.011,alloy);
    }
    // Engine is modelled after a cast-metal assembly rather than solid cuboids.
    const cast=new THREE.MeshStandardMaterial({color:0x81878b,metalness:.66,roughness:.52,side:THREE.DoubleSide});
    const machined=new THREE.MeshStandardMaterial({color:0xb7bec1,metalness:.84,roughness:.34,side:THREE.DoubleSide});
    const iron=new THREE.MeshStandardMaterial({color:0x41464b,metalness:.61,roughness:.56,side:THREE.DoubleSide});
    const polymer=new THREE.MeshPhysicalMaterial({color:0x202326,metalness:.05,roughness:.53,clearcoat:.12,side:THREE.DoubleSide});
    const brass=new THREE.MeshStandardMaterial({color:0xa08a53,metalness:.73,roughness:.38,side:THREE.DoubleSide});
    // Tapered bell housing, ribbed transmission casing and flanged output shaft.
    detail.loft(gearbox,'x',[
      [-.66,.83,0,.11,.11],[-.59,.83,0,.145,.15],[-.50,.83,0,.155,.17],[-.41,.83,0,.19,.19],
      [-.19,.83,0,.205,.235],[.025,.83,0,.22,.245],[.12,.83,0,.27,.285],[.30,.83,0,.29,.302],[.34,.83,0,.26,.275]
    ],engineMetal,{power:.67,length:62});
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      detail.tube(gearbox,[[.25,.83+.28*Math.cos(a),.29*Math.sin(a)],[.08,.83+.22*Math.cos(a),.245*Math.sin(a)],[-.20,.83+.205*Math.cos(a),.23*Math.sin(a)],[-.48,.83+.15*Math.cos(a),.16*Math.sin(a)]],.014,alloy,false,28);
      cylinder(gearbox,.012,.012,.026,alloy,[.345,.83+.25*Math.cos(a),.26*Math.sin(a)],[0,0,Math.PI/2],6);
    }
    cylinder(gearbox,.125,.125,.05,alloy,[-.675,.83,0],[0,0,Math.PI/2],28);
    beam(shaft,[-.65,.78,0],[-1.39,.72,0],.043,alloy);
    for(const x of [-.68,-1.38]){
      cylinder(shaft,.085,.085,.06,engineMetal,[x,.75,0],[0,0,Math.PI/2],28);
      for(let i=0;i<4;i++){const a=i*Math.PI/2;cylinder(shaft,.012,.012,.065,alloy,[x,.75+.06*Math.cos(a),.06*Math.sin(a)],[0,0,Math.PI/2],8);}
    }
    detail.loft(differential,'x',[[-2.0,.72,0,.06,.09],[-1.92,.73,0,.16,.19],[-1.76,.73,0,.20,.235],[-1.60,.73,0,.17,.215],[-1.49,.73,0,.085,.105],[-1.40,.73,0,.069,.08]],engineMetal,{power:.72,length:52});
    for(const side of [-1,1]){
      cylinder(differential,.112,.12,.07,alloy,[-1.73,.72,side*.235],[Math.PI/2,0,0],28);
      detail.sweep(differential,[[-1.73,.72,side*.24],[-1.68,.68,side*.42],[-1.46,.59,side*.82]],[.052,.036,.038],alloy,32,16);
      for(let j=0;j<4;j++)cylinder(differential,.057-.004*j,.057-.004*j,.025,black,[-1.68+.048*j,.68-.022*j,side*(.37+.035*j)],[Math.PI/2,0,0],20);
    }
    // M xDrive hardware: transfer case, front differential and front half-shafts.
    const transferCase=makeGroup('transfer-case');
    const frontDiff=makeGroup('front-differential');
    box(transferCase,[.38,.30,.34],engineMetal,[.02,.72,0]);
    cylinder(transferCase,.13,.13,.22,alloy,[.18,.72,0],[0,0,Math.PI/2],24);
    beam(transferCase,[.18,.72,0],[.72,.69,0],.045,alloy);
    box(frontDiff,[.42,.30,.42],engineMetal,[1.72,.57,0]);
    cylinder(frontDiff,.18,.18,.12,alloy,[1.72,.57,0],[Math.PI/2,0,0],24);
    for(const z of [-.92,.92]){
      beam(frontDiff,[1.72,.57,0],[1.48,.55,z],.042,alloy);
      cylinder(frontDiff,.06,.06,.10,black,[1.47,.55,z],[Math.PI/2,0,0],16);
    }

    // Each wheel has its own suspension corner and physical coil spring.
    const suspensionParts=[];
    for(const x of [-1.42,1.42])for(const z of [-.78,.78]){
      const corner=makeGroup('suspension-'+(x<0?'rear':'front')+(z<0?'-left':'-right'));
      suspensionParts.push(corner);
      beam(corner,[x,.52,z*.55],[x,.57,z],.036,alloy);
      beam(corner,[x-.28,.42,z*.52],[x+.18,.55,z],.028,engineMetal);
      beam(corner,[x+.21,.42,z*.53],[x,.57,z],.027,alloy);
      beam(corner,[x,.48,z*.72],[x,.94,z*.78],.035,black);
      cylinder(corner,.043,.043,.15,alloy,[x,.86,z*.78],[0,0,0],20);
      const pts=[];
      for(let i=0;i<=100;i++){
        const t=i/100,a=t*Math.PI*2*5.25;
        pts.push(new THREE.Vector3(x+Math.cos(a)*.068,.58+t*.29,z*.78+Math.sin(a)*.068));
      }
      mesh(corner,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),104,.012,8,false),red);
      cylinder(corner,.078,.078,.025,black,[x,.57,z*.78]);
      cylinder(corner,.078,.078,.025,black,[x,.88,z*.78]);
    }
    // Exhaust pipes and mufflers.
    for(const z of [-.43,.43]){
      beam(exhaust,[-.65,.42,z],[-1.9,.42,z],.055,alloy);
      cylinder(exhaust,.17,.17,.36,engineMetal,[-1.83,.42,z],[0,0,Math.PI/2],24);
    }

    // Additional vehicle systems: cooling, fuel, electrical, steering, braking and exhaust.
    const cooling=makeGroup('cooling'), coolant=makeGroup('coolant'), electrical=makeGroup('electrical');
    const intake=makeGroup('intake'), accessories=makeGroup('accessories'), fuel=makeGroup('fuel');
    const steeringRack=makeGroup('steering-rack'), brakeHydraulics=makeGroup('brake-hydraulics'), hvac=makeGroup('hvac');

    // Front cooling pack: radiator core, end tanks, twin electric fans and shroud.
    box(cooling,[.16,.62,1.22],black,[1.92,.78,0]);
    // Exposed radiator fins on the front face.
    for(let i=0;i<31;i++)box(cooling,[.013,.007,1.15],engineMetal,[2.005,.494+i*.019,0]);
    for(let i=0;i<11;i++)box(cooling,[.017,.59,.008],alloy,[2.01,.78,-.55+i*.11]);
    box(cooling,[.18,.66,.12],alloy,[1.92,.78,-.67]);
    box(cooling,[.18,.66,.12],alloy,[1.92,.78,.67]);
    for(const z of [-.31,.31]){
      cylinder(cooling,.22,.22,.09,engineMetal,[1.80,.78,z],[0,0,Math.PI/2],32);
      cylinder(cooling,.17,.17,.10,black,[1.74,.78,z],[0,0,Math.PI/2],24);
      for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7;
        beam(cooling,[1.73,.78,z],[1.73,.78+Math.cos(a)*.15,z+Math.sin(a)*.15],.012,alloy);
      }
    }
    // Coolant expansion tank, hoses and thermostat housing.
    box(coolant,[.28,.28,.24],glass,[1.24,1.28,.48]);
    beam(coolant,[1.24,1.18,.48],[1.58,.98,.34],.035,red);
    beam(coolant,[1.58,.98,.34],[1.82,.98,.31],.035,black);
    cylinder(coolant,.12,.12,.16,alloy,[1.25,1.04,-.32],[0,0,Math.PI/2],20);

    // Battery, fuse box, ECU and wiring harness.
    box(electrical,[.42,.25,.28],black,[-.83,.82,.59]);
    box(electrical,[.18,.08,.22],red,[-.83,.99,.59]);
    box(electrical,[.27,.20,.25],darkPaint,[-.35,.83,.59]);
    box(electrical,[.24,.10,.30],engineMetal,[-.08,.78,-.58]);
    beam(electrical,[-.75,.96,.59],[-.32,.93,.55],.018,red);
    beam(electrical,[-.35,.87,.59],[.18,.96,.38],.018,black);
    beam(electrical,[-.08,.86,-.58],[.30,1.02,-.32],.018,alloy);

    modelEngine(THREE,detail,{engine,engineCover,turboAssembly,timingDrive,intake},{cast,machined,iron,polymer,rubber,red,brass},mesh,cylinder,beam);
    // Alternator, A/C compressor, pulleys and serpentine belt.
    cylinder(accessories,.13,.13,.18,alloy,[.30,.79,.48],[Math.PI/2,0,0],24);
    cylinder(accessories,.10,.10,.16,engineMetal,[.70,.70,.47],[Math.PI/2,0,0],24);
    cylinder(accessories,.075,.075,.13,black,[.94,.72,.46],[Math.PI/2,0,0],24);
    beam(accessories,[.30,.79,.58],[.70,.70,.58],.018,black);
    beam(accessories,[.70,.70,.58],[.94,.72,.58],.018,black);

    // Fuel tank, pump module, filter and feed/return lines.
    const tankMat = new THREE.MeshStandardMaterial({color:0x59656a,metalness:.55,roughness:.48});
    box(fuel,[.72,.25,.86],tankMat,[-1.72,.28,0]);
    cylinder(fuel,.10,.10,.12,black,[-1.72,.43,.20],[0,0,0],20);
    beam(fuel,[-1.65,.42,.20],[-.85,.62,.25],.022,red);
    beam(fuel,[-1.65,.40,-.20],[-.88,.60,-.25],.018,alloy);
    box(fuel,[.18,.12,.20],engineMetal,[-1.05,.38,.44]);

    // Exhaust manifolds, catalytic converters, oxygen sensors and tail routing.
    for(const z of [-.34,.34]){
      for(let i=0;i<3;i++){
        beam(exhaust,[.48+i*.12,1.00,z],[.20+i*.12,.75,z*1.12],.027,alloy);
      }
      beam(exhaust,[.28,.76,z*1.12],[-.25,.48,z],.045,alloy);
      cylinder(exhaust,.095,.095,.42,engineMetal,[-.72,.43,z],[0,0,Math.PI/2],24);
      beam(exhaust,[-.92,.43,z],[-1.78,.43,z],.045,alloy);
      cylinder(exhaust,.035,.035,.12,black,[-.45,.55,z],[Math.PI/2,0,0],12);
    }

    // Steering rack, tie rods, steering column and universal joints.
    box(steeringRack,[.72,.12,.16],engineMetal,[1.08,.48,0]);
    for(const z of [-.58,.58]){
      beam(steeringRack,[1.08,.48,0],[1.38,.52,z],.025,alloy);
      beam(steeringRack,[1.38,.52,z],[1.42,.56,z*1.18],.022,black);
    }
    beam(steeringRack,[.48,1.47,-.38],[.92,.72,-.10],.035,alloy);
    cylinder(steeringRack,.055,.055,.12,black,[.66,1.08,-.24],[0,0,Math.PI/4],16);

    // Brake hydraulics: master cylinder, ABS module, hard lines and flexible hoses.
    box(brakeHydraulics,[.28,.16,.22],engineMetal,[1.12,1.12,-.52]);
    box(brakeHydraulics,[.20,.15,.18],black,[1.34,1.08,-.52]);
    for(const z of [-.72,.72]){
      beam(brakeHydraulics,[1.22,.54,0],[1.38,.48,z],.014,red);
      beam(brakeHydraulics,[-1.18,.48,0],[-1.40,.49,z],.014,red);
    }
    for(const x of [-1.42,1.42]) for(const z of [-.90,.90]){
      beam(brakeHydraulics,[x,.50,z*.70],[x,.56,z*.92],.018,black);
    }

    // HVAC case and under-dash electronics.
    box(hvac,[.38,.25,.50],black,[.72,1.12,.02]);
    box(hvac,[.22,.08,.30],engineMetal,[.45,1.04,.02]);
    beam(hvac,[.78,1.04,.24],[.94,.90,.38],.018,black);

    // Fit the previously modelled mechanical assemblies inside the new, lower body.
    // Nested groups keep their fitting transforms independent of the scroll animation.
    function fit(g,sy,dy,sz=1,sx=1){
      const inner=new THREE.Group();
      for(const child of [...g.children])inner.add(child);
      inner.scale.set(sx,sy,sz);inner.position.y=dy;g.add(inner);
    }
    // Fit the structural frame to the real outer surface. The earlier nominal rail widths
    // caused the sills and B pillars to emerge through the sculpted door skin.
    function fitStructuralEnvelope(group,scaleZ,margin,roofDrop=0){
      group.updateMatrixWorld(true);
      const point=new THREE.Vector3(),inverse=new THREE.Matrix4();
      group.traverse(m=>{
        if(!m.isMesh||!m.geometry)return;
        // Never modify a shared primitive geometry in place.
        m.geometry=m.geometry.clone();
        inverse.copy(m.matrixWorld).invert();
        const p=m.geometry.attributes.position;
        for(let i=0;i<p.count;i++){
          point.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
          point.z*=scaleZ;
          if(point.y>.96)point.y-=roofDrop*Math.min(1,(point.y-.96)/.28);
          const safe=interiorEnvelope(point.x,point.y,point.z,margin);
          point.set(...safe).applyMatrix4(inverse);
          p.setXYZ(i,point.x,point.y,point.z);
        }
        p.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
      });
    }
    fitStructuralEnvelope(body,.875,.033,.022);
    fitStructuralEnvelope(chassis,.89,.040,0);
    fitStructuralEnvelope(frontSubframe,.95,.035,0);
    fitStructuralEnvelope(rearSubframe,.95,.035,0);
    // Roof/frame structure remains real geometry for the exploded view.
    // Detailed engine, cover, turbos, timing drive and intake already use final vehicle coordinates.
    fit(gearbox,.50,.035,.9);
    fit(shaft,.51,.025);
    fit(differential,.50,.025,.86);
    fit(transferCase,.50,.025);
    fit(frontDiff,.52,.025,.86);
    for(const corner of suspensionParts)fit(corner,.58,.015,.86);
    fit(interior,.60,.085,.91);
    fit(frontSeats,.60,.085,.91);
    fit(rearSeats,.60,.085,.91);
    fit(exhaust,.48,.025,.94);
    for(const part of [cooling,coolant,electrical,accessories,fuel,steeringRack,brakeHydraulics,hvac])fit(part,.48,.045,.85);
    async function importM4(THREE,parts,paint){
  const {GLTFLoader}=await import('https://esm.sh/three@0.159.0/examples/jsm/loaders/GLTFLoader.js');
  const {MeshoptDecoder}=await import('https://esm.sh/three@0.159.0/examples/jsm/libs/meshopt_decoder.module.js');
  await MeshoptDecoder.ready;
  const chunks=await Promise.all(Array.from({length:13},(_,i)=>fetch('assets/models/m4-'+String(i).padStart(2,'0')+'.bin').then(r=>{if(!r.ok)throw new Error('M4 mesh segment '+i+' unavailable');return r.arrayBuffer();})));
  const length=chunks.reduce((n,b)=>n+b.byteLength,0);
  if(length!==5790016)throw new Error('M4 asset size mismatch: '+length);
  const all=new Uint8Array(length);let offset=0;
  for(const b of chunks){all.set(new Uint8Array(b),offset);offset+=b.byteLength;}
  const header=new DataView(all.buffer);
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(8,true)!==length)throw new Error('Invalid model asset');
  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf=await new Promise((resolve,reject)=>loader.parse(all.buffer,'',resolve,reject));
  gltf.scene.updateMatrixWorld(true);
  // Asset axes: +Z is the nose, +Y is up. Align the real exterior to the existing X-forward drivetrain.
  const b=new THREE.Box3().setFromObject(gltf.scene);
  const c=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()),factor=4.804/size.z;
  if(!Number.isFinite(factor)||factor<.01||factor>10)throw new Error('Unexpected M4 asset dimensions');
  const {leftSkin,rightSkin,leftDoor,rightDoor,roofPanel,cabin,hoodPanel,frontBumper,rearBumper,deckLid,wheelParts,brakeParts,frontSeats,rearSeats,interior}=parts;
  const replacement=[leftSkin,rightSkin,leftDoor,rightDoor,roofPanel,cabin,hoodPanel,frontBumper,rearBumper,deckLid,...wheelParts,...brakeParts];
  const pending=new Map(replacement.map(p=>[p,[]]));
  const point=new THREE.Vector3(),normal=new THREE.Vector3(),worldNormal=new THREE.Matrix3();
  const importedPaint=new THREE.MeshPhysicalMaterial({color:0x35383d,metalness:.58,roughness:.28,clearcoat:.82,clearcoatRoughness:.19,side:THREE.DoubleSide});
  const importedRoof=new THREE.MeshPhysicalMaterial({color:0x17191c,metalness:.28,roughness:.32,clearcoat:.52,side:THREE.DoubleSide});
  const rearTrim=new THREE.MeshPhysicalMaterial({color:0x141619,metalness:.35,roughness:.32,clearcoat:.48,side:THREE.DoubleSide});
  const rearUndertray=new THREE.MeshStandardMaterial({color:0x141719,metalness:.18,roughness:.64,side:THREE.DoubleSide});
  const exhaustMetal=new THREE.MeshPhysicalMaterial({color:0x777b80,metalness:.88,roughness:.24,clearcoat:.2,side:THREE.DoubleSide});
  // Read actual donor surface and wheel coordinates before replacing the incomplete rear shell.
  const shellSamples=[],glassSamples=[];
  const rearWheelBounds=[new THREE.Box3(),new THREE.Box3()];
  let removedWingTriangles=0,removedRearTriangles=0;
  const isBodyPaint=name=>/body151|zx1|livery/.test(name);
  const xform=p=>[(p.z-c.z)*factor,(p.y-b.min.y)*factor,-(p.x-c.x)*factor];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const matName=m=>String(m?.name||'').toLowerCase();
  // Geometry-level measurement. The source uses arbitrary units and quantized vertices;
  // all measurements below are in the final metre-scale vehicle coordinates.
  gltf.scene.traverse(node=>{
    if(!node.isMesh||!node.geometry)return;
    const a=node.geometry.getAttribute('position');
    if(!a)return;
    const material=Array.isArray(node.material)?node.material[0]:node.material;
    const name=matName(material);
    if(!isBodyPaint(name)&&!/windows|rim/.test(name))return;
    for(let i=0;i<a.count;i++){
      point.fromBufferAttribute(a,i).applyMatrix4(node.matrixWorld);
      const p=xform(point);
      if(!p.every(Number.isFinite))continue;
      if(/rim/.test(name)&&p[0]<-.55)rearWheelBounds[p[2]>=0?1:0].expandByPoint(new THREE.Vector3(...p));
      else if(/windows/.test(name))glassSamples.push(p);
      else if(isBodyPaint(name)&&p[1]>.14&&p[1]<1.11&&Math.abs(p[2])>.44)shellSamples.push(p);
    }
  });
  const validWheels=rearWheelBounds.filter(a=>!a.isEmpty());
  const mean=(a,f)=>a.length?a.reduce((n,x)=>n+x,0)/a.length:f;
  const axleX=clamp(mean(validWheels.map(a=>(a.min.x+a.max.x)/2),-1.43),-1.58,-1.17);
  const axleY=clamp(mean(validWheels.map(a=>(a.min.y+a.max.y)/2),.34),.30,.40);
  const tyreRadiusX=clamp(mean(validWheels.map(a=>(a.max.x-a.min.x)/2),.34),.30,.40);
  const tyreRadiusY=clamp(mean(validWheels.map(a=>(a.max.y-a.min.y)/2),.34),.30,.40);
  const archRadiusX=tyreRadiusX+.032,archRadiusY=tyreRadiusY+.036;
  const wheelOuter=clamp(Math.max(.88,...validWheels.map(a=>Math.max(Math.abs(a.min.z),Math.abs(a.max.z)))),.88,1.015);
  const quarterSeam=clamp(axleX+archRadiusX+.075,-1.02,-.70);
  const rearNose=-2.392;
  // Use the base of the actual rear windshield, not the wing, to define the front of the deck.
  const glassRear=glassSamples.filter(p=>p[0]<-1.05&&Math.abs(p[2])<.38);
  const deckFront=clamp(glassRear.length?Math.min(...glassRear.map(p=>p[0])):-1.63,-1.89,-1.42);
  const glassBase=glassRear.filter(p=>Math.abs(p[0]-deckFront)<.075);
  const deckFrontY=clamp(mean(glassBase.map(p=>p[1]),.99),.87,1.06);
  // Preserve original glazing, headlamps, taillamps, badges and rolling gear;
  // all rear paint/trim below the beltline is rebuilt as a continuous quarter shell.
  const keepRearDetail=name=>/windows|redlight|headlight|rim|caliper|logo11|led111/.test(name);
  function replaceRearShell(x,y,z,name){
    if(keepRearDetail(name)||x>=quarterSeam+.002)return false;
    if(x<deckFront-.035)return true; // trunk and rear apron, including wing/posts
    return y<1.035&&Math.abs(z)>.40; // rear quarter below the rear window
  }
  // Keep original triangle topology, normals, UVs, and materials. A connected-region split
  // is used first; only material-wide connected panels need spatial separation.
  const componentIndex=(x,z)=> (x>=0?2:0)+(z>=0?1:0);
  function target(p,name,nodeName){
    const [x,y,z]=p,az=Math.abs(z),side=z<0?leftSkin:rightSkin,door=z<0?leftDoor:rightDoor;
    if(/caliper/.test(name))return brakeParts[componentIndex(x,z)];
    if(/rim/.test(name))return wheelParts[componentIndex(x,z)];
    if(/windows/.test(name))return cabin;
    if(/redlight/.test(name))return rearBumper;
    if(/headlight|led/.test(name))return x>=0?frontBumper:rearBumper;
    if(/piggrill/.test(name)&&x>1.57)return frontBumper;
    if(/piggrill/.test(name)&&x< -1.76)return rearBumper;
    if(x>1.94||(x>1.60&&y<.61))return frontBumper;
    if(x< -2.00||(x< -1.73&&y<.59))return rearBumper;
    if(y>1.17&&x>-.95&&x<.29&&az<.69)return roofPanel;
    if(y>1.01&&x> -1.55&&x<.77)return cabin;
    if(x>.69&&y>.80&&az<.76)return hoodPanel;
    if(x< -1.44&&y>.76&&az<.77)return deckLid;
    if(x> -1.00&&x<.76&&az>.57&&y<1.10&&y>.24)return door;
    return side;
  }
  // Skip original interior, engine and underside materials: the independently modelled
  // mechanical parts already exist and must not be duplicated by the donor asset.
  // Keep the donor paint, trim, glazing, badges, lights, grilles, calipers and rims.
  const allowed=/body151|livery|black161|pillars|piggrill|headlight|redlight|led111|logo11|white41|zx1|chrome51|windows|caliper|rim/;
  let triangles=0;
  gltf.scene.traverse(node=>{
    if(!node.isMesh||!node.geometry)return;
    const geo=node.geometry,attr=geo.getAttribute('position'),norm=geo.getAttribute('normal'),uv=geo.getAttribute('uv'),uv1=geo.getAttribute('uv1'),idx=geo.index;
    const original=Array.isArray(node.material)?node.material[0]:node.material,name=matName(original);
    if(!allowed.test(name)||!attr)return;
    // Exclude material meshes known from source metadata to be interior-only or duplicate decals.
    const nd=node.name||'';
    if(['Object_8','Object_10','Object_12','Object_15','Object_16','Object_18','Object_19','Object_21','Object_22','Object_28'].includes(nd))return;
    // Object_24 includes original rear fascia/trim. Recover the rear portion only;
    // the donor interior and front underbonnet meshes remain excluded.
    worldNormal.getNormalMatrix(node.matrixWorld);
    const count=idx?idx.count:attr.count;
    const verts=new Float32Array(attr.count*3),norms=new Float32Array(attr.count*3);
    for(let i=0;i<attr.count;i++){
      point.fromBufferAttribute(attr,i).applyMatrix4(node.matrixWorld);
      verts.set(xform(point),i*3);
      if(norm){normal.fromBufferAttribute(norm,i).applyMatrix3(worldNormal).normalize();norms.set([normal.z,normal.y,-normal.x],i*3);}
    }
    const batches=new Map();
    for(let i=0;i+2<count;i+=3){
      const indices=[idx?idx.getX(i):i,idx?idx.getX(i+1):i+1,idx?idx.getX(i+2):i+2];
      const center=[0,0,0];for(const k of indices)for(let a=0;a<3;a++)center[a]+=verts[3*k+a]/3;
      const [x,y,z]=center;
      if(nd==='Object_24'&&(x> -1.22||y>1.01))continue;
      if(replaceRearShell(x,y,z,name)){
        removedRearTriangles++;
        if(x<deckFront-.035&&y>deckFrontY+.02)removedWingTriangles++;
        continue;
      }
      // Exclude donor seats, floor and engine bay trim which would otherwise obscure
      // the independent structural/mechanical models. Keep exposed shell trim.
      if(!/rim|caliper|body151|zx1|windows|headlight|redlight|led111|logo11|piggrill/.test(name)){
        if(Math.abs(z)<.57&&y<.76&&x> -1.56&&x<1.82)continue;
      }
      const dest=target(center,name,nd);
      if(!pending.has(dest))continue;
      if(!batches.has(dest))batches.set(dest,{p:[],n:[],uv:[],uv1:[]});
      const a=batches.get(dest);
      for(const k of indices){
        a.p.push(verts[k*3],verts[k*3+1],verts[k*3+2]);
        if(norm)a.n.push(norms[k*3],norms[k*3+1],norms[k*3+2]);
        if(uv)a.uv.push(uv.getX(k),uv.getY(k));
        if(uv1)a.uv1.push(uv1.getX(k),uv1.getY(k));
      }
      triangles++;
    }
    for(const [dest,a] of batches){
      if(!a.p.length)continue;
      const geom=new THREE.BufferGeometry();
      geom.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));
      if(a.n.length)geom.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));else geom.computeVertexNormals();
      if(a.uv.length)geom.setAttribute('uv',new THREE.Float32BufferAttribute(a.uv,2));
      if(a.uv1.length)geom.setAttribute('uv1',new THREE.Float32BufferAttribute(a.uv1,2));
      let mat=original;
      if(isBodyPaint(name))mat=dest===roofPanel?importedRoof:importedPaint;
      else if(nd==='Object_29')mat=rearTrim;
      else if(/windows/.test(name)){mat=original.clone();mat.transparent=true;mat.opacity=Math.min(.87,mat.opacity??1);mat.depthWrite=false;}
      else if(/caliper/.test(name)){mat=new THREE.MeshStandardMaterial({color:0xc8a32c,metalness:.32,roughness:.34});}
      const m=new THREE.Mesh(geom,mat);m.castShadow=!/windows/.test(name);m.receiveShadow=true;
      pending.get(dest).push(m);
    }
  });
  // Continuous rear-quarter, deck and bumper assembly. Shared boundary curves avoid
  // the large open gap in the former model between the wheel arch and rear fascia.
  function addSurface(group,nu,nv,fn,mat){
    const p=[],ix=[],uv=[];
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
      const q=fn(i/nu,j/nv);if(!q.every(Number.isFinite))throw new Error('Invalid rear panel vertex');
      p.push(...q);uv.push(i/nu,j/nv);
    }
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
    const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;pending.get(group).push(m);return m;
  }
  function quantile(values,p,fallback){
    if(!values.length)return fallback;
    values.sort((a,b)=>a-b);return values[Math.floor((values.length-1)*p)];
  }
  // The rebuilt panel meets the original rear edge of each door. Sample its
  // vertical profile at multiple heights instead of guessing a single width.
  const seamProfiles=[];
  for(const side of [-1,1]){
    const pts=shellSamples.filter(p=>Math.abs(p[0]-quarterSeam)<.15&&p[2]*side>.49);
    const profile=[];
    for(let i=0;i<=12;i++){
      const y=.205+i*.065;
      const vals=pts.filter(p=>Math.abs(p[1]-y)<.060).map(p=>Math.abs(p[2]));
      const fallback=.80+.055*Math.sin(Math.PI*clamp((y-.20)/.82,0,1));
      profile.push([y,clamp(quantile(vals,.86,fallback),.69,.98)]);
    }
    seamProfiles.push(profile);
  }
  function seamWidth(y,side){
    const profile=seamProfiles[side>0?1:0],t=clamp((y-profile[0][0])/.065,0,12);
    const i=Math.min(11,Math.floor(t));return mix(profile[i][1],profile[i+1][1],smooth(t-i));
  }
  const rearEdgeWidth=clamp(wheelOuter-.105,.755,.865);
  const rearShoulderWidth=rearEdgeWidth-.013;
  const rearCorner=rearNose+.205;
  const rearTop=clamp(deckFrontY-.065,.835,.955);
  const seamTop=clamp(deckFrontY+.015,.93,1.035);
  // Wheel opening uses measured centre and radius. The curved arch leaves a
  // consistent physical clearance around both actual imported rear tires.
  function archBottom(x){
    const dx=Math.abs(x-axleX),sill=.203;
    if(dx<=archRadiusX)return axleY+archRadiusY*Math.sqrt(Math.max(0,1-(dx/archRadiusX)**2));
    if(dx<archRadiusX+.047)return mix(axleY,sill,smooth((dx-archRadiusX)/.047));
    return sill;
  }
  function beltY(x){
    const t=clamp((x-rearCorner)/(quarterSeam-rearCorner),0,1);
    return mix(rearTop,seamTop,smooth(t))+.021*Math.sin(Math.PI*t);
  }
  function sectionWidth(x,y,side){
    const t=clamp((x-rearCorner)/(quarterSeam-rearCorner),0,1);
    const h=clamp((y-.20)/Math.max(.12,beltY(x)-.20),0,1);
    const atAxle=Math.exp(-Math.pow((x-axleX)/.49,4));
    const flank=rearEdgeWidth+(wheelOuter+.018-rearEdgeWidth)*atAxle;
    const form=flank-.058*Math.pow(1-h,2)-.037*Math.pow(h,5)+.011*Math.sin(Math.PI*h);
    const blend=smooth((t-.67)/.33);
    return mix(form,seamWidth(y,side),blend);
  }
  function rearX(z,y){
    const h=clamp((y-.20)/(rearTop-.20),0,1);
    const corner=.205*Math.pow(Math.abs(z)/rearEdgeWidth,2.35);
    return rearNose+corner+.025*Math.pow(1-h,2);
  }
  // Identical at u=0 to the edge of the rear face. At u=1 the new panel
  // follows the sampled original door contour, with an intentional fine shut line.
  function quarterPoint(u,v,side){
    const nominal=mix(rearCorner,quarterSeam-.002,u);
    const y=mix(archBottom(nominal),beltY(nominal),v);
    const z=sectionWidth(nominal,y,side);
    const cornerBlend=1-smooth(u/.20);
    const x=nominal+cornerBlend*(rearX(z,y)-rearCorner);
    return [x,y,side*z];
  }
  for(const side of [-1,1]){
    const qgroup=side<0?leftSkin:rightSkin;
    // Main painted rear quarter: from the back corner to the door and over the wheel.
    addSurface(qgroup,128,46,(u,v)=>quarterPoint(u,v,side),importedPaint);
    // Thin folded wheel-arch return and black inner wheel-house liner.
    const archStart=clamp((axleX-archRadiusX-.047-rearCorner)/(quarterSeam-rearCorner),0,1);
    const archEnd=clamp((axleX+archRadiusX+.047-rearCorner)/(quarterSeam-rearCorner),0,1);
    addSurface(qgroup,112,8,(u,v)=>{
      const p=quarterPoint(mix(archStart,archEnd,u),0,side);
      p[2]-=side*.050*v;p[1]-=.010*v;return p;
    },rearTrim);
    addSurface(qgroup,92,12,(u,v)=>{
      const p=quarterPoint(mix(archStart,archEnd,u),0,side);
      p[2]-=side*(.050+.115*v);p[1]-=.012*v;return p;
    },rearUndertray);
    // Door-side edge is a closed return, not an exposed paper-thin mesh.
    addSurface(qgroup,40,5,(u,v)=>{
      const p=quarterPoint(1,u,side);p[0]-=.009*v;p[2]-=side*.028*v;return p;
    },importedPaint);
    // Upper shoulder seamlessly links quarter and trunk/glazing. The shoulder's
    // outermost edge is precisely the same set of coordinates as the side skin.
    addSurface(qgroup,108,20,(u,v)=>{
      const p=quarterPoint(u,1,side),x=p[0],y=p[1],z=Math.abs(p[2]);
      const inboard=Math.min(z-.004,x<=deckFront?.705:.688+.028*smooth((x-deckFront)/Math.max(.1,quarterSeam-deckFront)));
      return [x,y+.016*Math.sin(Math.PI*v),side*mix(z,inboard,v)];
    },importedPaint);
    // At the lower door, a fitted inner skin fills donor mesh holes without
    // replacing the imported outer door or its sculpted character lines.
    const door=side<0?leftDoor:rightDoor;
    const doorProfiles=[];
    for(let j=0;j<=16;j++){
      const x=mix(quarterSeam+.013,.73,j/16),samples=shellSamples.filter(p=>Math.abs(p[0]-x)<.12&&p[2]*side>.52);
      const row=[];
      for(let k=0;k<=10;k++){
        const y=.21+.071*k,values=samples.filter(p=>Math.abs(p[1]-y)<.065).map(p=>Math.abs(p[2]));
        row.push(clamp(quantile(values,.64,seamWidth(y,side)),.66,.92)-.021);
      }
      doorProfiles.push(row);
    }
    addSurface(door,76,30,(u,v)=>{
      const x=mix(quarterSeam+.013,.73,u),y=.213+.708*v;
      const a=u*16,i=Math.min(15,Math.floor(a)),b=v*10,j=Math.min(9,Math.floor(b));
      const z=mix(mix(doorProfiles[i][j],doorProfiles[i+1][j],a-i),mix(doorProfiles[i][j+1],doorProfiles[i+1][j+1],a-i),b-j);
      return [x,y,side*z];
    },importedPaint);
  }
  // Rear face is continuous from its bottom edge to the trunk lid. For each
  // height, its lateral edge is sampled directly from the adjoining quarter.
  addSurface(rearBumper,112,55,(u,v)=>{
    const p=quarterPoint(0,v,1),y=p[1],z=(2*u-1)*p[2];
    return [rearX(z,y),y,z];
  },importedPaint);
  // Wheel-side lower return and underside, connecting the rear shell across its full width.
  addSurface(rearBumper,70,40,(u,v)=>{
    const x=mix(rearCorner,axleX-.05,u),w=mix(rearEdgeWidth-.055,wheelOuter-.18,u),z=(2*v-1)*w;
    return [x,.195+.015*Math.sin(Math.PI*u),z];
  },rearUndertray);
  addSurface(rearBumper,90,14,(u,v)=>{
    const p=quarterPoint(0,0,1),z=(2*u-1)*p[2],y=p[1]-.011*v;
    return [rearX(z,p[1])+.12*v,y,z];
  },rearUndertray);
  // Full trunk surface, with a smooth crown. Its trailing edge touches the rear face,
  // and both outer boundaries meet the matching quarter shoulder strips.
  const deckBackX=rearNose+.205*Math.pow(.705/rearEdgeWidth,2.35);
  addSurface(deckLid,86,62,(u,v)=>{
    const z=.705*(2*v-1),a=Math.abs(z)/.705;
    const x0=rearX(z,rearTop),x=mix(x0,deckFront+.005,u);
    const y=mix(rearTop,deckFrontY,smooth(u))+.020*(1-a*a)*Math.sin(Math.PI*u);
    return [x,y,z];
  },importedPaint);
  // Lower black diffuser panel with a low, OEM-style contoured lip.
  const diffuserWidth=Math.min(.735,rearEdgeWidth-.033);
  addSurface(rearBumper,100,32,(u,v)=>{
    const z=(2*u-1)*diffuserWidth,a=Math.abs(z)/diffuserWidth;
    const y=mix(.190+.022*Math.pow(a,3),.341+.059*Math.pow(a,1.8),v);
    return [rearX(z,y)-.016-.008*Math.sin(Math.PI*v),y,z];
  },rearTrim);
  for(const z0 of [-.30,-.15,0,.15,.30])for(const side of [-1,1]){
    addSurface(rearBumper,22,12,(u,v)=>{
      const x=mix(rearNose+.19,rearNose-.032,u),y=.201-.032*Math.sin(Math.PI*u)*v;
      return [x,y,z0+side*(.005+.006*v)];
    },rearTrim);
  }
  // Factory-style paired hollow exhaust tips recessed into the lower diffuser.
  for(const z of [-.625,-.492,.492,.625]){
    const tip=new THREE.LatheGeometry([[.040,-.060],[.047,-.060],[.049,-.044],[.049,.045],[.045,.054],[.041,.053],[.040,-.060]].map(p=>new THREE.Vector2(...p)),48);
    tip.rotateZ(Math.PI/2);
    const x=rearX(z,.265)-.026,m=new THREE.Mesh(tip,exhaustMetal);
    m.position.set(x,.265,z);m.castShadow=true;pending.get(rearBumper).push(m);
    const inside=new THREE.Mesh(new THREE.CircleGeometry(.039,36),rearUndertray);
    inside.rotation.y=-Math.PI/2;inside.position.set(x+.051,.265,z);pending.get(rearBumper).push(inside);
  }
  // Compact trunk-lip spoiler; no raised wing, wing supports or uncovered mounting holes.
  addSurface(deckLid,90,15,(u,v)=>{
    const z=.698*(2*u-1),a=Math.abs(z)/.698;
    const x=rearX(z,rearTop)+.044+.067*v;
    const y=rearTop+.008+.018*(1-a*a)*Math.sin(Math.PI*v)+.007*(1-v);
    return [x,y,z];
  },rearTrim);
  // Check the critical seam and arch coverage before changing any live mesh.
  let maxSeamError=0,minArchClearance=Infinity;
  for(const side of [-1,1]){
    for(let i=0;i<=40;i++){
      const p=quarterPoint(0,i/40,side);maxSeamError=Math.max(maxSeamError,Math.abs(p[0]-rearX(p[2],p[1])));
    }
    const u=clamp((axleX-rearCorner)/(quarterSeam-rearCorner),0,1),p=quarterPoint(u,0,side);
    minArchClearance=Math.min(minArchClearance,p[1]-axleY-tyreRadiusY);
  }
  if(maxSeamError>.00001||minArchClearance<.025)throw new Error('Rear quarter fit validation failed');
  if(triangles<50000||pending.get(frontBumper).length===0||pending.get(hoodPanel).length===0||wheelParts.some(p=>!pending.get(p).length))throw new Error('Imported mesh did not contain expected exterior and wheels');
  // Atomic replacement: do not remove the functional procedural fallback until the full asset is ready.
  for(const [group,meshes] of pending){
    if(!meshes.length)continue;
    // Wheel/brake groups originally use their hub as a local pivot. Imported geometry uses world axes.
    const base=group.position.clone();
    if(brakeParts.includes(group)){
      // Keep the independently modelled brake disc and replace only the caliper exterior.
      for(const ch of [...group.children])if(ch.geometry?.type==='ExtrudeGeometry')group.remove(ch);
    }else group.clear();
    for(const m of meshes){m.position.sub(base);group.add(m);}
  }
  return {triangles,removedWingTriangles,removedRearTriangles,stockRearApron:true,rearQuarterPanels:true,maxSeamError,minArchClearance,quarterSeam,axleX,wheelOuter,source:'BMW M4 Competition M Package · CC BY 4.0'};
}
    // Load the locally hosted real mesh before measuring any assembly extents.
    let importedM4=false;
    try{
      const imported=await importM4(THREE,{leftSkin,rightSkin,leftDoor,rightDoor,roofPanel,cabin,hoodPanel,frontBumper,rearBumper,deckLid,wheelParts,brakeParts,frontSeats,rearSeats,interior},silver);
      importedM4=true;console.info('M4 exterior:',imported);
      // The donor has different inner contours from the procedural car. Fit its
      // enclosed structures again instead of assuming both shells share the same envelope.
      function fitEnclosedPart(group,scaleZ,roofClearance){
        group.updateMatrixWorld(true);
        const p=new THREE.Vector3(),inverse=new THREE.Matrix4();
        group.traverse(m=>{
          if(!m.isMesh||!m.geometry)return;
          m.geometry=m.geometry.clone();inverse.copy(m.matrixWorld).invert();
          const a=m.geometry.attributes.position;
          for(let i=0;i<a.count;i++){
            p.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);
            const x=Math.max(-2.13,Math.min(2.13,p.x));
            let y=p.y;
            if(x>.69)y=Math.min(y,.850-.075*Math.max(0,(x-.9)/1.23));
            if(x< -1.43)y=Math.min(y,.79);
            if(y>.98&&roofClearance)y-=roofClearance*Math.min(1,(y-.98)/.23);
            // The actual donor has inset sills and narrow upper pillars.
            const width=y<.37?.64:y<.87?.67:y<1.03?.62:.51;
            const z=Math.sign(p.z)*Math.min(Math.abs(p.z)*scaleZ,width);
            p.set(x,y,z).applyMatrix4(inverse);a.setXYZ(i,p.x,p.y,p.z);
          }
          a.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
        });
      }
      for(const g of [body,chassis,frontSubframe,rearSubframe])fitEnclosedPart(g,.86,.045);
      for(const g of [engine,engineCover,turboAssembly,timingDrive,intake,gearbox,shaft,differential,transferCase,frontDiff,exhaust,cooling,coolant,electrical,accessories,fuel,steeringRack,brakeHydraulics,hvac])fitEnclosedPart(g,.93,0);
      // Preserve the cockpit through the windows and the donor wheels/calipers.
      // The structural and powertrain meshes remain present and independently animated.
    }catch(error){console.warn('Imported M4 unavailable; preserving original working model.',error);}
    // Technical exploded plate. Modelled assemblies retain scale and orientation.
    // Orthographic projection means the measured screen-plane bounds do not change with zoom.
    // Reference image uses an elevated front-right three-quarter view, nose facing right.
    const normal=new THREE.Vector3(6.1,4.0,7.6).normalize();
    const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),normal).normalize();
    const up=new THREE.Vector3().crossVectors(normal,right).normalize();
    const cornerNames=['rear left','rear right','front left','front right'];
    const entries=[];
    const part=(object,name)=>{const e={object,name,id:String(entries.length+1).padStart(2,'0')};entries.push(e);return e;};
    // Central exploded architecture: body-in-white and floor at the centre, panels above,
    // powertrain toward the nose (screen left), running gear around the corners.
    const core=part(body,'Body-in-white'),floorPan=part(chassis,'Stamped floor pan');
    const exteriorRow=[part(roofPanel,'Carbon roof'),part(cabin,'Glazing'),part(hoodPanel,'Hood'),part(deckLid,'Deck lid'),part(leftDoor,'Left door'),part(rightDoor,'Right door'),part(leftSkin,'Left fenders'),part(rightSkin,'Right fenders'),part(frontBumper,'Front fascia'),part(rearBumper,'Rear fascia')];
    const frameRow=[part(frontSubframe,'Front subframe'),part(rearSubframe,'Rear subframe'),part(exhaust,'Exhaust')];
    const powerRow=[part(engine,'S58 block & head'),part(engineCover,'Valve cover'),part(turboAssembly,'Twin turbochargers'),part(timingDrive,'Timing drive'),part(gearbox,'Transmission'),part(transferCase,'Transfer case'),part(shaft,'Prop shaft'),part(differential,'Rear differential'),part(frontDiff,'Front differential'),part(frontSeats,'Front bucket seats'),part(rearSeats,'Rear bench'),part(interior,'Cockpit')];
    const runningRow=[];
    wheelParts.forEach((w,i)=>{runningRow.push(part(w,'Wheel · '+cornerNames[i]),part(brakeParts[i],'Brake · '+cornerNames[i]),part(suspensionParts[i],'Suspension · '+cornerNames[i]));});
    const systemsRow=[part(cooling,'Radiator'),part(coolant,'Coolant circuit'),part(electrical,'Electrical'),part(intake,'Intake manifold'),part(accessories,'Accessories'),part(fuel,'Fuel system'),part(steeringRack,'Steering rack'),part(brakeHydraulics,'Brake lines'),part(hvac,'HVAC')];
    // Preserve the assembled local positions of the four wheel and brake groups.
    scene.updateMatrixWorld(true);
    function projectedBounds(object){
      let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
      const p=new THREE.Vector3();
      object.traverse(m=>{
        if(!m.geometry)return;
        if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
        const b=m.geometry.boundingBox;
        if(!b||b.isEmpty())return;
        for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
          p.set(x,y,z).applyMatrix4(m.matrixWorld);
          const xx=p.dot(right),yy=p.dot(up);
          x0=Math.min(x0,xx);x1=Math.max(x1,xx);y0=Math.min(y0,yy);y1=Math.max(y1,yy);
        }
      });
      if(!Number.isFinite(x0))throw new Error('Empty component: '+object.name);
      return {x0,x1,y0,y1,w:x1-x0,h:y1-y0,cx:(x0+x1)/2,cy:(y0+y1)/2};
    }
    // Plain, restrained CAD-style part identifiers, visible only in the clear exploded view.
    const overlay=document.createElement('div');
    Object.assign(overlay.style,{position:'absolute',inset:'0',pointerEvents:'none',overflow:'hidden',fontFamily:'"IBM Plex Mono",monospace'});
    mount.appendChild(overlay);
    entries.forEach(e=>{
      e.base=e.object.position.clone();e.bounds=projectedBounds(e.object);
      const label=document.createElement('div');label.textContent=e.id+'  '+e.name;label.title=e.name;
      Object.assign(label.style,{position:'absolute',transform:'translateX(-50%)',fontSize:'10px',lineHeight:'1.15',color:'#c1cbd3',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',textAlign:'center',opacity:'0',fontWeight:'400'});
      overlay.appendChild(label);e.label=label;
    });
    if(importedM4){
      const credit=document.createElement('a');
      credit.href='https://sketchfab.com/3d-models/bmw-m4-competition-m-package-5c0a2dafb1ad408d9fc9eeef9aee531b';
      credit.target='_blank';credit.rel='noopener noreferrer';
      credit.textContent='Exterior mesh: SRT Performance · CC BY 4.0 · adapted';
      Object.assign(credit.style,{position:'absolute',right:'12px',bottom:'7px',fontSize:'9px',color:'#8d99a4',zIndex:'3',textDecoration:'none'});
      credit.title='Source: BMW M4 Competition M Package, Creative Commons Attribution 4.0';
      mount.appendChild(credit);
    }
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
    let aspect=1,width=1,height=1,progress=0,lastLayoutAspect=0;
    // A clearance-constrained exploded diagram, not a table of components.
    // Pack into independent projected rectangles near engineering-relevant anchor points.
    function makeLayout(gap){
      const placed=[],labelBand=.015;
      const rect=(e,x,y)=>({e,x,y,x0:x-e.bounds.w/2-gap/2,x1:x+e.bounds.w/2+gap/2,y0:y-e.bounds.h/2-gap/2-labelBand,y1:y+e.bounds.h/2+gap/2});
      function place(e,tx,ty){
        const halfW=e.bounds.w/2+gap/2,halfH=e.bounds.h/2+gap/2;
        const xs=[tx],ys=[ty];
        for(const r of placed){
          xs.push(r.x0-halfW-.001,r.x1+halfW+.001,r.x);
          ys.push(r.y0-halfH-.001,r.y1+halfH+labelBand+.001,r.y);
        }
        let best=null,cost=Infinity;
        for(const x of xs)for(const y of ys){
          const r=rect(e,x,y);
          if(placed.some(p=>r.x0<p.x1&&r.x1>p.x0&&r.y0<p.y1&&r.y1>p.y0))continue;
          const d=(x-tx)*(x-tx)+(y-ty)*(y-ty)*1.08;
          if(d<cost){cost=d;best=r;}
        }
        if(!best){
          const top=Math.max(ty,...placed.map(p=>p.y1))+halfH+labelBand+.01;
          best=rect(e,tx,top);
        }
        placed.push(best);e.targetX=best.x;e.targetY=best.y;e.labelY=best.y-e.bounds.h/2-labelBand*.33;e.cellWidth=Math.max(e.bounds.w,.42);
      }
      const stretch=aspect<.85?.84:1;
      const anchor=(e,x,y)=>place(e,x*stretch,y);
      // Reference composition: bare unibody at centre; roof and hood lift upward,
      // rear panels/exhaust left, front bumper right, four corner assemblies below.
      anchor(core,0,.55);anchor(floorPan,0,-1.18);
      const ex=exteriorRow;
      anchor(ex[0],-.22,2.76);anchor(ex[1],.10,2.12);anchor(ex[2],2.04,2.23);anchor(ex[3],-2.23,2.07);
      anchor(ex[4],-2.65,.80);anchor(ex[5],.86,.54);anchor(ex[6],-2.98,1.58);anchor(ex[7],2.82,1.05);
      anchor(ex[8],3.35,-.27);anchor(ex[9],-3.34,.08);
      anchor(frameRow[0],1.4,-1.82);anchor(frameRow[1],-1.38,-1.82);anchor(frameRow[2],-2.60,-2.12);
      const p=powerRow;
      anchor(p[0],2.04,.03);anchor(p[1],2.05,.80);anchor(p[2],2.90,-.76);anchor(p[3],3.00,.38);
      anchor(p[4],.76,-1.73);anchor(p[5],.54,-2.22);anchor(p[6],-.35,-2.55);
      anchor(p[7],-1.81,-2.26);anchor(p[8],1.72,-2.30);
      anchor(p[9],-.62,.68);anchor(p[10],-1.76,.46);anchor(p[11],.50,1.42);
      for(let i=0;i<4;i++){
        const front=i>=2,near=i%2===1,side=front?1:-1;
        const y=near?-3.00:-1.78,x=side*(near?2.85:3.65);
        anchor(runningRow[i*3],x,y);
        anchor(runningRow[i*3+1],x-side*.55,y+.08);
        anchor(runningRow[i*3+2],x-side*.90,y+.55);
      }
      const a=systemsRow;
      anchor(a[0],3.62,-.75);anchor(a[1],2.85,1.43);anchor(a[2],-2.24,.94);
      anchor(a[3],2.26,1.18);anchor(a[4],3.16,-1.16);anchor(a[5],-2.01,-2.89);
      anchor(a[6],1.12,-2.91);anchor(a[7],-3.05,-2.57);anchor(a[8],.95,1.53);
      // Assert measured disjointness for every detached assembly.
      for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++){
        const a=placed[i],b=placed[j];
        if(a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0)throw new Error('Exploded clearance failed');
      }
      return {totalW:Math.max(...placed.map(r=>r.x1))-Math.min(...placed.map(r=>r.x0)),totalH:Math.max(...placed.map(r=>r.y1))-Math.min(...placed.map(r=>r.y0))};
    }
    const assembledX0=Math.min(...entries.map(e=>e.bounds.x0)),assembledX1=Math.max(...entries.map(e=>e.bounds.x1));
    const assembledY0=Math.min(...entries.map(e=>e.bounds.y0)),assembledY1=Math.max(...entries.map(e=>e.bounds.y1));
    const assembledCX=(assembledX0+assembledX1)/2,assembledCY=(assembledY0+assembledY1)/2;
    function draw(){
      const rect=stage.getBoundingClientRect(),travel=Math.max(1,stage.offsetHeight-innerHeight);
      progress=clamp(-rect.top/travel,0,1);
      // Resolve the initial attached state into nonintersecting bays early in the scroll.
      // Once separated, all components stay in disjoint measured rectangles as clearance grows.
      const spread=ease(progress/.70),gap=.12+.10*ease((progress-.70)/.30);
      if(lastLayoutAspect!==aspect){makeLayout(.085);lastLayoutAspect=aspect;}
      for(const e of entries){
        const b=e.bounds;
        const dx=(e.targetX-b.cx)*spread,dy=(e.targetY-b.cy)*spread;
        e.object.position.copy(e.base).addScaledVector(right,dx).addScaledVector(up,dy);
      }
      // Fully enclosed mechanisms cannot be seen on the closed real vehicle.
      // Reveal them after the first small panel separation, retaining every
      // complete assembly throughout the exploded animation.
      if(importedM4){
        const enclosed=[body,chassis,frontSubframe,rearSubframe,engine,engineCover,turboAssembly,timingDrive,intake,gearbox,shaft,differential,transferCase,frontDiff,exhaust,cooling,coolant,electrical,accessories,fuel,steeringRack,brakeHydraulics,hvac,...suspensionParts];
        for(const g of enclosed)g.visible=spread>.045;
      }
      // Fit every assembly throughout the transition, rather than allowing outer pieces to clip.
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
      for(const e of entries){
        const b=e.bounds,dx=(e.targetX-b.cx)*spread,dy=(e.targetY-b.cy)*spread;
        x0=Math.min(x0,b.x0+dx);x1=Math.max(x1,b.x1+dx);
        y0=Math.min(y0,b.y0+dy,e.labelY*spread+(b.cy-b.h/2)*(1-spread));
        y1=Math.max(y1,b.y1+dy);
      }
      const cx=(x0+x1)/2,cy=(y0+y1)/2;
      const viewH=Math.max((y1-y0)*1.15,(x1-x0)*1.15/aspect)+.22;
      const viewW=viewH*aspect;
      camera.left=-viewW/2;camera.right=viewW/2;camera.top=viewH/2;camera.bottom=-viewH/2;
      const target=new THREE.Vector3().addScaledVector(right,cx).addScaledVector(up,cy);
      camera.position.copy(target).addScaledVector(normal,32);
      camera.lookAt(target);camera.updateProjectionMatrix();
      // Floor is useful in the assembled view; remove it as the exploded diagram opens.
      floor.visible=progress<.035;
      const show=0; // Image reference: vehicle and components only, no part-list text.
      for(const e of entries){
        const label=e.label;
        label.style.left=((e.targetX-cx)/viewW+.5)*100+'%';
        label.style.top=(.5-(e.labelY-cy)/viewH)*100+'%';
        label.style.maxWidth=Math.max(14,e.cellWidth/viewW*width-3)+'px';
        label.style.fontSize=width<650?'8px':'10px';
        label.textContent=width<650?e.id:e.id+'  '+e.name;
        label.style.opacity=String(show);
      }
      const step=document.getElementById('step'),status=document.getElementById('progress');
      if(step)step.textContent=progress<.02?'01 — ASSEMBLED':progress<.42?'02 — BODY & CHASSIS':progress<.70?'03 — SYSTEMS IN MOTION':'04 — TECHNICAL BREAKDOWN';
      if(status)status.textContent=progress<.02?'ASSEMBLED':progress<.70?Math.round(spread*100)+'% SEPARATED':entries.length+' ASSEMBLIES · TECHNICAL BREAKDOWN';
      renderer.render(scene,camera);
    }
    function resize(){
      width=Math.max(320,mount.clientWidth||window.innerWidth);height=Math.max(360,mount.clientHeight||520);
      aspect=width/height;renderer.setSize(width,height,false);draw();
    }
    resize();
    let pending=false;
    addEventListener('scroll',()=>{if(!pending){requestAnimationFrame(()=>{draw();pending=false});pending=true}},{passive:true});
    addEventListener('resize',resize);
    const observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){resize();draw()}},{threshold:.01});
    observer.observe(stage);
  })().catch(err=>{
    console.error('3D car scene failed to load:',err);
    mount.innerHTML='<p class="render-fallback">The 3D viewer could not load in this browser.</p>';
  });
})();