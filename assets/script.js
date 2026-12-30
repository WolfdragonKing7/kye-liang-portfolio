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
    scene.background = new THREE.Color(0x17232d);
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
    softbox([0,5,0],[6,3],1.6);
    softbox([2,2,-5],[5,1.5],1.7);
    softbox([-3,2,4],[4,2],1.05);
    softbox([5,2,2],[2,4],1.2);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(studio,.035).texture;
    pmrem.dispose();
    scene.add(new THREE.HemisphereLight(0xf4f8fa, 0x697780, 1.25));
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(4, 8, -6); key.castShadow = true; key.shadow.mapSize.set(2048,2048);
    key.shadow.camera.left=-8; key.shadow.camera.right=8; key.shadow.camera.top=8; key.shadow.camera.bottom=-8;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xc9dce8, .8); fill.position.set(-5,4,-5); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 1.3); rim.position.set(-2,5,7); scene.add(rim);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200,200), new THREE.MeshStandardMaterial({color:0x1b2a35, roughness:.92}));
    floor.rotation.x=-Math.PI/2; floor.position.y=-.006; floor.receiveShadow=true; scene.add(floor);
    // Clean studio floor; no grid competing with the vehicle silhouette.

    const silver = new THREE.MeshPhysicalMaterial({color:0x33383e, metalness:.48, roughness:.35, clearcoat:.70, clearcoatRoughness:.26, side:THREE.DoubleSide});
    const darkPaint = new THREE.MeshPhysicalMaterial({color:0x202a30, metalness:.55, roughness:.32});
    const glass = new THREE.MeshPhysicalMaterial({color:0x1b232a, metalness:.03, roughness:.23, transparent:true, opacity:.78, clearcoat:.42, clearcoatRoughness:.24, depthWrite:false, side:THREE.DoubleSide});
    const rubber = new THREE.MeshStandardMaterial({color:0x111214, roughness:.85, side:THREE.DoubleSide});
    const alloy = new THREE.MeshStandardMaterial({color:0x9ca8ae, metalness:.9, roughness:.24});
    const black = new THREE.MeshStandardMaterial({color:0x11191e, metalness:.25, roughness:.48});
    const engineMetal = new THREE.MeshStandardMaterial({color:0x879094, metalness:.64, roughness:.46});
    const red = new THREE.MeshStandardMaterial({color:0xb72325, metalness:.25, roughness:.35});
    const lightMat = new THREE.MeshPhysicalMaterial({color:0xe8f4fa, emissive:0xc7e6f5, emissiveIntensity:.8, roughness:.15});
    const groups = {};
    const makeGroup = name => { const g=new THREE.Group(); g.name=name; scene.add(g); groups[name]=g; return g; };
    const body = makeGroup('body');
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

    function buildExterior(THREE, body, cabin, hoodPanel, frontBumper, rearBumper, deckLid, wheels, mesh, beam, cylinder, paint, carbon, black, glass, alloy, rubber, red, lightMat) {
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
    [-2.38,.855,.815,.838],[-2.23,.881,.865,.884],[-1.94,.925,.885,.918],
    [-1.56,.967,.894,.949],[-1.28,.980,.881,.953],[-.88,.977,.858,.915],
    [-.45,.962,.843,.891],[.00,.953,.842,.891],[.49,.957,.861,.904],
    [.85,.974,.878,.925],[1.26,.982,.898,.948],[1.53,.964,.902,.949],
    [1.90,.923,.884,.919],[2.14,.891,.850,.880],[2.38,.857,.810,.846]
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
  const wheelX=[-1.427,1.427], wheelY=.348;
  function lower(x){
    const rocker=.218+.024*Math.pow(Math.abs(x)/2.38,3);
    const d=Math.min(...wheelX.map(w=>Math.abs(x-w)));
    const r=.389;
    if(d<=r)return wheelY+Math.sqrt(Math.max(0,r*r-d*d));
    if(d<r+.043)return smooth(wheelY,rocker,(d-r)/.043);
    return rocker;
  }
  function endX(x,z){
    const edge=Math.pow(clamp((Math.abs(x)-1.93)/.45,0,1),2);
    return x-Math.sign(x)*.223*edge*Math.pow(Math.abs(z)/.88,2);
  }
  function sidePoint(x,t,s){
    const top=belt(x), y=smooth(lower(x),top,t);
    const shape=.78+.22*Math.sin(Math.PI*Math.pow(t,.87));
    const bottom=flank(x)-.045;
    let z=smooth(bottom,shoulder(x),t)+(flank(x)-Math.min(bottom,shoulder(x)))*Math.sin(Math.PI*t)*shape;
    z=Math.min(flank(x)+.007,z);
    // Shallow concavity through the door, rather than added rectangular panels.
    z-=.025*Math.exp(-Math.pow((x-.02)/.78,4))*Math.sin(Math.PI*t)*Math.sin(Math.PI*t);
    return [endX(x,z),y,s*z];
  }
  function surface(parent,nu,nv,fn,mat){
    const pos=[],idx=[];
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)pos.push(...fn(i/nu,j/nv));
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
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
    surface(body,220,18,(u,v)=>sidePoint(smooth(-2.38,2.38,u),v,s),paint);
    for(const x0 of wheelX){
      surface(body,64,3,(u,v)=>{
        const x=x0+smooth(-.431,.431,u),p=sidePoint(x,0,s);
        p[1]-=v*.013;p[2]-=s*v*.057;return p;
      },satin);
      // Wheel-house return: a dark recessed lining, not a raised wheel-arch ornament.
      surface(body,48,2,(u,v)=>{
        const a=Math.PI*u, x=x0+.389*Math.cos(a),y=wheelY+.389*Math.sin(a);
        const z=Math.abs(sideAt(x,y,s,0)[2]);return [x,y-.005,s*(z-.055-v*.10)];
      },dark);
    }
    // Low gloss-black sill follows the actual rocker contour.
    surface(body,56,4,(u,v)=>{
      const x=smooth(-1.02,1.02,u),z=s*(.855+.057*Math.sin(Math.PI*v));
      return [x,.207+.022*Math.sin(Math.PI*v)+.040*v,z];
    },carbon);
    // Thin shut lines inset into the flank. A single long coupe door per side.
    const door=[[-.86,.942],[-.79,.83],[-.70,.62],[-.63,.305],[-.45,.285],[.73,.285],[.83,.35],[.91,.64],[.82,.83],[.71,.954]];
    path(body,door.map(([x,y])=>sideAt(x,y,s,.002)),.0028,dark);
    const handle=ellipsoid(body,[.087,.017,.009],sideAt(-.51,.882,s,.007),satin);
    handle.rotation.z=.03;
    // Small M side gill behind the front wheel, aligned with the panel.
    const gill=[ [.94,.815],[.84,.810],[.83,.770],[.94,.778] ];
    surface(body,12,3,(u,v)=>{const x=smooth(.84,.96,u),y=.784+.026*v+.011*u;return sideAt(x,y,s,.003);},dark);
    path(body,[sideAt(.85,.799,s,.004),sideAt(.91,.805,s,.004),sideAt(.96,.81,s,.004)],.003,bright);
    // Sculpted aerodynamic mirror, with a dark mount and rear-facing glass.
    beam(body,[.57,1.005,s*.742],[.64,1.024,s*.927],.024,carbon);
    const cap=ellipsoid(body,[.112,.055,.103],[.64,1.052,s*.944],paint);cap.rotation.y=s*.24;
    const mirror=ellipsoid(body,[.006,.040,.076],[.535,1.051,s*.947],bright);mirror.rotation.y=s*.24;
  }
  function topPoint(x,k,kind){
    const z=shoulder(x)*k;
    let rise=(1-k*k)*(.038+.007*Math.cos(x));
    if(kind==='hood'){
      // Pressed-in creases and a subtle centre crown, all one continuous skin.
      rise+=(1-k*k)*.018*Math.exp(-Math.pow((x-1.37)/.7,4));
      rise-=.008*Math.exp(-Math.pow((Math.abs(k)-.48)/.07,2))*Math.sin(Math.PI*clamp((x-.65)/1.73,0,1));
    }
    return [endX(x,z),belt(x)+rise,z];
  }
  // Separate hood with a continuous curved panel. Unlike an extruded side profile it is centred on Z.
  surface(hoodPanel,86,48,(u,v)=>topPoint(smooth(.665,2.38,u),2*v-1,'hood'),paint);
  surface(hoodPanel,40,2,(u,v)=>{
    const p=topPoint(.665,2*u-1,'hood');p[1]-=.012*v;return p;
  },satin);
  // Return flange follows the outer hood edge; its underside is not an infinitely thin sheet.
  for(const side of [-1,1])surface(hoodPanel,64,3,(u,v)=>{
    const x=smooth(.665,2.38,u),p=topPoint(x,side,'hood');
    p[1]-=.021*v;p[2]-=side*.008*v;return p;
  },satin);
  surface(hoodPanel,40,3,(u,v)=>{const p=topPoint(2.38,2*u-1,'hood');p[1]-=.019*v;p[0]-=.009*v;return p;},satin);
  // Rear deck lid and shoulder rails around the greenhouse.
  surface(deckLid,52,38,(u,v)=>topPoint(smooth(-2.38,-1.45,u),2*v-1,'deck'),paint);
  for(const s of [-1,1]){
    surface(body,85,10,(u,v)=>{
      const x=smooth(-1.45,.665,u),k=s*(.83+.17*v);
      return topPoint(x,k,'deck');
    },paint);
  }
  // Dark tub below the passenger compartment; the cabin is not a solid extrusion.
  surface(body,34,20,(u,v)=>[smooth(-1.44,.66,u),.885,-.75+1.50*v],dark);
  const roofRows=[[-1.49,.990,.755],[-1.29,1.095,.711],[-1.06,1.265,.619],[-.82,1.370,.557],[-.54,1.394,.545],[-.12,1.383,.550],[.10,1.353,.576],[.33,1.205,.645],[.65,.990,.760]];
  const roofY=x=>sample(roofRows,x,1);
  const roofW=x=>sample(roofRows,x,2);
  function crown(x,k){return [x,roofY(x)+.019*(1-k*k),roofW(x)*k];}
  function windowSide(x,v,s){
    const y=smooth(belt(x)+.013,roofY(x),v),z=s*smooth(shoulder(x)*.885,roofW(x),v);
    return [x,y,z];
  }
  // Full curved windshield and rear glass, with a dark carbon roof between them.
  surface(cabin,48,36,(u,v)=>crown(smooth(.10,.65,u),2*v-1),glass);
  surface(cabin,52,36,(u,v)=>crown(smooth(-1.49,-.82,u),2*v-1),glass);
  surface(cabin,52,38,(u,v)=>crown(smooth(-.82,.10,u),2*v-1),carbon);
  for(const s of [-1,1]){
    surface(cabin,65,20,(u,v)=>windowSide(smooth(-1.49,-.43,u),v,s),glass);
    surface(cabin,65,20,(u,v)=>windowSide(smooth(-.385,.65,u),v,s),glass);
    // B pillar, painted A/C pillars, black rubber perimeter.
    surface(cabin,10,20,(u,v)=>windowSide(smooth(-.45,-.375,u),v,s),carbon);
    surface(cabin,12,20,(u,v)=>windowSide(smooth(-1.49,-1.36,u),v,s),paint);
    surface(cabin,11,20,(u,v)=>windowSide(smooth(.55,.65,u),v,s),paint);
    const rail=[],base=[];
    for(let i=0;i<=48;i++){
      const x=smooth(-1.49,.65,i/48);
      rail.push(windowSide(x,1,s));base.push(windowSide(x,0,s));
    }
    path(cabin,rail,.012,carbon);path(cabin,base,.009,carbon);
  }
  // Front/rear fascia in the YZ plane, curved around the corners, with genuine cutouts.
  const frontX=(z,y)=>2.38-.223*Math.pow(Math.abs(z)/.88,2)-.046*Math.pow(clamp((.856-y)/.66,0,1),2);
  const rearX=(z,y)=>-2.38+.223*Math.pow(Math.abs(z)/.88,2)+.044*Math.pow(clamp((.855-y)/.65,0,1),2);
  function face(parent,contour,holes,mat,front=true,offset=0){
    const c=contour.map(([z,y])=>new THREE.Vector2(z,y)),hs=holes.map(h=>h.map(([z,y])=>new THREE.Vector2(z,y)));
    const tris=THREE.ShapeUtils.triangulateShape(c,hs),pts=c.concat(...hs),pos=[];
    const f=front?frontX:rearX,sg=front?1:-1;
    // Subdivision gives the fascia soft curvature while retaining exact opening edges.
    function point(a,b,c,i,j,n){const u=i/n,v=j/n;return [a.x*(1-u-v)+b.x*u+c.x*v,a.y*(1-u-v)+b.y*u+c.y*v];}
    function vertex(p){pos.push(f(p[0],p[1])+sg*offset,p[1],p[0]);}
    for(const [ia,ib,ic] of tris){
      const a=pts[ia],b=pts[ib],c=pts[ic],n=4;
      for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
        const p=point(a,b,c,i,j,n),q=point(a,b,c,i+1,j,n),r=point(a,b,c,i,j+1,n);
        vertex(p);vertex(q);vertex(r);
        if(i+j<n-1){vertex(q);vertex(point(a,b,c,i+1,j+1,n));vertex(r);}
      }
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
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
  const kidney=[[.025,.845],[.108,.875],[.220,.863],[.278,.813],[.295,.710],[.283,.530],[.248,.325],[.203,.275],[.113,.270],[.059,.307],[.025,.442]];
  const intake=[[.340,.645],[.612,.692],[.793,.627],[.812,.490],[.752,.316],[.536,.273],[.363,.290],[.325,.366]];
  const lamp=[[.322,.806],[.475,.845],[.691,.855],[.791,.830],[.780,.794],[.697,.750],[.489,.747],[.362,.774]];
  const holes=[];
  for(const s of [-1,1])holes.push(mirrorPoly(kidney,s),mirrorPoly(intake,s),mirrorPoly(lamp,s));
  const fascia=[[-.825,.244],[-.883,.340],[-.895,.490],[-.867,.695],[-.832,.852],[-.64,.881],[-.37,.886],[0,.895],[.37,.886],[.64,.881],[.832,.852],[.867,.695],[.895,.490],[.883,.340],[.825,.244],[.45,.228],[0,.225],[-.45,.228]];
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
    const k=mirrorPoly(kidney,s), ki=inset(k,.88);
    face(frontBumper,k,[ki],satin,true,.008);face(frontBumper,ki,[],dark,true,-.018);
    lineOnFace(frontBumper,k,.006,satin,true,.008);
    for(let y=.32;y<.849;y+=.062){
      const zz=intersects(ki,y);
      if(zz.length<2)continue;
      const a=zz[0]+.008,b=zz[zz.length-1]-.008;
      if(b-a>.018)lineOnFace(frontBumper,[[a,y],[smooth(a,b,.5),y+.002],[b,y]],.010,satin,true,-.003,false);
    }
    // Deep, black honeycomb cooling ducts, clipped to the opening silhouette.
    const duct=mirrorPoly(intake,s),di=inset(duct,.91);
    face(frontBumper,duct,[di],satin,true,.002);face(frontBumper,di,[],dark,true,-.018);
    const hexPos=[];
    for(let row=0;row<10;row++)for(let col=0;col<12;col++){
      const z=s*(.34+col*.043+(row%2)*.0215),y=.29+row*.043,r=.024,pts=[];
      for(let k=0;k<6;k++){const a=Math.PI/3*k;pts.push([z+r*Math.cos(a),y+r*Math.sin(a)]);}
      if(pts.every(p=>inside(di,p[0],p[1])))for(let k=0;k<6;k++){
        for(const p of [pts[k],pts[(k+1)%6]])hexPos.push(frontX(...p)-.005,p[1],p[0]);
      }
    }
    const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hexPos,3));
    frontBumper.add(new THREE.LineSegments(hg,new THREE.LineBasicMaterial({color:0x43484d})));
    // Tapered headlights: dark recess, separate projector chambers, angular LED accents, clear lens.
    const l=mirrorPoly(lamp,s),li=inset(l,.89);
    face(frontBumper,l,[li],satin,true,.005);face(frontBumper,li,[],dark,true,-.009);
    for(const z0 of [.46,.635]){
      const z=z0*s,y=.797;
      const projector=ellipsoid(frontBumper,[.012,.022,.038],[frontX(z,y)+.000,y,z],bright);
      const optic=ellipsoid(frontBumper,[.014,.014,.020],[frontX(z,y)+.012,y,z],dark);
      const strip=mirrorPoly([[z0-.043,.815],[z0-.020,.773],[z0+.003,.770],[z0+.038,.816]],s);
      lineOnFace(frontBumper,strip,.0055,led,true,.014,false);
    }
    face(frontBumper,li,[],lens,true,.023);
    // Small amber reflector by the outside front wheel.
    const refl=mirrorPoly([[.867,.523],[.870,.575],[.878,.576],[.880,.522]],s);
    face(frontBumper,refl,[],new THREE.MeshStandardMaterial({color:0xa96a25,roughness:.28,side:THREE.DoubleSide}),true,.008);
  }
  // Carbon lower lip and rear tail-light/diffuser assemblies.
  surface(frontBumper,80,5,(u,v)=>{
    const z=smooth(-.843,.843,u),y=.222+.014*Math.abs(z)/.84;
    return [frontX(z,y)+.029*v,y-.021*v,z];
  },carbon);
  const rearOutline=[[-.825,.244],[-.873,.37],[-.884,.54],[-.849,.844],[-.68,.873],[0,.893],[.68,.873],[.849,.844],[.884,.54],[.873,.37],[.825,.244],[0,.222]];
  const rearLight=[[.31,.806],[.42,.853],[.72,.850],[.81,.823],[.79,.776],[.48,.780]];
  const rearHoles=[mirrorPoly(rearLight,-1),mirrorPoly(rearLight,1)];
  face(rearBumper,rearOutline,rearHoles,paint,false);
  for(const s of [-1,1]){
    const l=mirrorPoly(rearLight,s);face(rearBumper,l,[],tail,false,.008);
    lineOnFace(rearBumper,mirrorPoly([[.34,.808],[.48,.825],[.71,.824],[.785,.806]],s),.006,tail,false,.013,false);
  }
  face(rearBumper,[[-.78,.265],[-.74,.39],[-.48,.40],[.48,.40],[.74,.39],[.78,.265],[.60,.235],[-.60,.235]],[],carbon,false,.012);
  for(const z of [-.63,-.48,.48,.63]){
    cylinder(rearBumper,.047,.047,.10,bright,[-2.325,.286,z],[0,0,Math.PI/2],32);
    cylinder(rearBumper,.036,.036,.104,dark,[-2.333,.286,z],[0,0,Math.PI/2],32);
  }
  for(const z of [-.28,-.14,0,.14,.28]){
    const fin=mesh(rearBumper,new THREE.BoxGeometry(.13,.059,.016),carbon,[-2.295,.252,z]);fin.rotation.z=-.08;
  }
  surface(deckLid,48,4,(u,v)=>{
    const z=smooth(-.73,.73,u),x=-2.27+.16*v;
    return [endX(x,z),belt(x)+.033*(1-v)+.012,z];
  },carbon);
  // Small blue/white roundel, flat against the hood rather than a raised ornament.
  const badgePos=topPoint(2.29,0,'hood');badgePos[1]+=.002;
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
    const w=new THREE.Group();wheels.add(w);w.position.set(x,wheelY,s*.815);wheelParts.push(w);
    const brake=new THREE.Group();wheels.add(brake);brake.position.copy(w.position);brakeParts.push(brake);
    const r=x<0?.349:.343, rw=x<0?.275:.263, half=x<0?.139:.132;
    const prof=[[rw,-half],[r-.023,-half],[r-.007,-half+.021],[r,-half+.040],[r,half-.040],[r-.007,half-.021],[r-.023,half],[rw,half],[rw,-half]];
    const tireGeo=new THREE.LatheGeometry(prof.map(a=>new THREE.Vector2(...a)),80);tireGeo.rotateX(Math.PI/2);mesh(w,tireGeo,rubber);
    for(const z of [-half-.001,half+.001]){
      ring(w,r-.029,.0027,satin,z);ring(w,rw+.011,.0022,dark,z);
    }
    // Rim barrel is hollow, and the rotor sits behind the spokes.
    const barrel=new THREE.CylinderGeometry(rw,rw,half*2,80,1,true);barrel.rotateX(Math.PI/2);mesh(w,barrel,satin);
    ring(w,rw-.007,.008,bright,s*(half+.003));
    ring(w,rw-.015,.006,satin,s*(half-.008));
    cylinder(brake,rw*.77,rw*.77,.023,alloy,[0,0,s*.046],[Math.PI/2,0,0],64);
    cylinder(brake,.091,.091,.042,engineRotorMaterial(),[0,0,s*.065],[Math.PI/2,0,0],40);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      mesh(brake,new THREE.CircleGeometry(.0055,8),dark,[Math.cos(a)*rw*.68,Math.sin(a)*rw*.68,s*.059],[0,s<0?Math.PI:0,0]);
    }
    const cal=mesh(brake,new THREE.BoxGeometry(.085,.136,.051),red,[.181,.036,s*.075]);cal.rotation.z=-.16;
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      for(const branch of [-1,1]){
        const p=[[.055,-.016],[.125,-.017],[rw-.015,branch*.060],[rw-.011,branch*.032],[.137,.012],[.055,.016]];
        const pts=p.map(([px,py])=>[px*Math.cos(a)-py*Math.sin(a),px*Math.sin(a)+py*Math.cos(a)]);
        spoke(w,pts,s,half-.024,bright);
      }
    }
    cylinder(w,.060,.060,.027,satin,[0,0,s*(half-.010)],[Math.PI/2,0,0],40);
    cylinder(w,.026,.026,.030,bright,[0,0,s*(half-.005)],[Math.PI/2,0,0],32);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      cylinder(w,.007,.007,.011,black,[Math.cos(a)*.041,Math.sin(a)*.041,s*(half+.009)],[Math.PI/2,0,0],12);
    }
    for(let q=0;q<4;q++)mesh(w,new THREE.CircleGeometry(.017,12,q*Math.PI/2,Math.PI/2),new THREE.MeshStandardMaterial({color:q%2?0xdfe5e7:0x246aa4}),[0,0,s*(half+.013)],[0,s<0?Math.PI:0,0]);
  }
  function engineRotorMaterial(){return satin;}
  return {wheelParts,brakeParts};
}
    const carbon = new THREE.MeshPhysicalMaterial({color:0x111418,metalness:.23,roughness:.42,clearcoat:.24,side:THREE.DoubleSide});
    const {wheelParts,brakeParts} = buildExterior(THREE, body, cabin, hoodPanel, frontBumper, rearBumper, deckLid, wheels, mesh, beam, cylinder, silver, carbon, black, glass, alloy, rubber, red, lightMat);

    // Chassis floor, rails, crossmembers.
    box(chassis,[4.05,.16,1.45],darkPaint,[0,.48,0]);
    for(const z of [-.62,.62]) box(chassis,[3.95,.18,.13],engineMetal,[0,.40,z]);
    for(const x of [-1.55,-.25,1.35]) box(chassis,[.14,.12,1.35],alloy,[x,.39,0]);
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
  // Six repeating cast bays: curved cylinder bosses, webs and flange fasteners.
  for(let i=0;i<6;i++){
    const x=.68+i*.151;
    for(const side of [-1,1]){
      const z=side*.205;
      loft(engine,'y',[[.383,x,z,.014,.013],[.42,x,z,.035,.041],[.49,x,z+side*.012,.043,.034],[.56,x,z,.030,.029],[.608,x,z,.012,.009]],cast,{power:.73,length:20,radial:20});
      const rib=[[x-.033,.392,z],[x-.03,.447,z+side*.038],[x,.522,z+side*.043],[x+.035,.596,z]];
      tube(engine,rib,.009,cast,false,24);
      bolt(engine,[x,.399,side*.242],'z',.009);bolt(engine,[x,.641,side*.249],'z',.009);
      // Machined circular ports, flanges and mounting bosses on both sides of the head.
      const p=[x,.644,side*.252];
      cylinder(engine,.036,.042,.025,machined,p,[Math.PI/2,0,0],24);
      tor(engine,.022,.004,iron,[x,.644,side*.267],'z');
      cylinder(engine,.020,.020,.006,iron,[x,.644,side*.268],[Math.PI/2,0,0],20);
      for(const dx of [-.037,.037])bolt(engine,[x+dx,.643,side*.264],'z',.006);
    }
    bolt(engine,[x,.706,.19],'y',.010);bolt(engine,[x,.706,-.19],'y',.010);
  }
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
    const detail=detailTools(THREE,mesh);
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
    fit(chassis,.48,.025,.94);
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
    // Technical exploded plate. Modelled assemblies retain scale and orientation.
    // Orthographic projection means the measured screen-plane bounds do not change with zoom.
    const normal=new THREE.Vector3(5.5,3.25,-7.4).normalize();
    const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),normal).normalize();
    const up=new THREE.Vector3().crossVectors(normal,right).normalize();
    const cornerNames=['rear left','rear right','front left','front right'];
    const entries=[];
    const part=(object,name)=>{const e={object,name,id:String(entries.length+1).padStart(2,'0')};entries.push(e);return e;};
    const exteriorRow=[part(body,'Body shell'),part(hoodPanel,'Hood'),part(cabin,'Glazing & roof'),part(deckLid,'Deck lid')];
    const frameRow=[part(rearBumper,'Rear bumper'),part(chassis,'Chassis'),part(frontBumper,'Front fascia'),part(exhaust,'Exhaust')];
    const powerRow=[part(rearSeats,'Rear bench'),part(frontSeats,'Front seats'),part(interior,'Dashboard'),part(engine,'Inline-six block & head'),part(engineCover,'Valve cover & ignition'),part(turboAssembly,'Twin turbochargers'),part(timingDrive,'Timing cover & belt'),part(gearbox,'Transmission'),part(transferCase,'Transfer case'),part(shaft,'Prop shaft'),part(differential,'Rear differential'),part(frontDiff,'Front differential')];
    const runningRow=[];
    wheelParts.forEach((w,i)=>{runningRow.push(part(w,'Wheel · '+cornerNames[i]),part(brakeParts[i],'Brake · '+cornerNames[i]),part(suspensionParts[i],'Suspension · '+cornerNames[i]));});
    const systemsRow=[part(cooling,'Radiator'),part(coolant,'Coolant circuit'),part(electrical,'Electrical'),part(intake,'Air intake'),part(accessories,'Accessories'),part(fuel,'Fuel system'),part(steeringRack,'Steering rack'),part(brakeHydraulics,'Brake lines'),part(hvac,'HVAC')];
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
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
    const rows=[exteriorRow,frameRow,powerRow,runningRow,systemsRow];
    let aspect=1,width=1,height=1,progress=0;
    // Responsive row packing: preserve component ordering while wrapping long rows.
    function makeLayout(gap){
      const rowGap=.29+gap*.40,labelBand=.17;
      const maxRowWidth=aspect<.85?6.0:aspect<1.25?8.6:12.7;
      const layoutRows=[];
      for(const row of rows){
        let current=[],w=0;
        for(const e of row){
          const cell=Math.max(e.bounds.w,.68);
          if(current.length&&w+gap+cell>maxRowWidth){layoutRows.push(current);current=[];w=0;}
          w+=cell+(current.length?gap:0);current.push(e);
        }
        if(current.length)layoutRows.push(current);
      }
      const sizes=layoutRows.map(row=>({row,w:row.reduce((v,e)=>v+Math.max(e.bounds.w,.68),0)+gap*(row.length-1),h:Math.max(...row.map(e=>e.bounds.h))+labelBand}));
      const totalW=Math.max(...sizes.map(a=>a.w));
      const totalH=sizes.reduce((v,r)=>v+r.h,0)+rowGap*(sizes.length-1);
      let top=totalH/2;
      for(const r of sizes){
        let x=-r.w/2;
        for(const e of r.row){
          const w=Math.max(e.bounds.w,.68);
          e.targetX=x+w/2;e.targetY=top-(r.h-labelBand)/2;
          e.labelY=top-r.h+labelBand*.44;e.cellWidth=w;
          x+=w+gap;
        }
        top-=r.h+rowGap;
      }
      return {totalW,totalH};
    }
    const assembledX0=Math.min(...entries.map(e=>e.bounds.x0)),assembledX1=Math.max(...entries.map(e=>e.bounds.x1));
    const assembledY0=Math.min(...entries.map(e=>e.bounds.y0)),assembledY1=Math.max(...entries.map(e=>e.bounds.y1));
    const assembledCX=(assembledX0+assembledX1)/2,assembledCY=(assembledY0+assembledY1)/2;
    function draw(){
      const rect=stage.getBoundingClientRect(),travel=Math.max(1,stage.offsetHeight-innerHeight);
      progress=clamp(-rect.top/travel,0,1);
      // Resolve the initial attached state into nonintersecting bays early in the scroll.
      // Once separated, all components stay in disjoint measured rectangles as clearance grows.
      const spread=ease(progress/.36),gap=.17+.22*ease((progress-.36)/.64);
      const layout=makeLayout(gap);
      for(const e of entries){
        const b=e.bounds;
        const dx=(e.targetX-b.cx)*spread,dy=(e.targetY-b.cy)*spread;
        e.object.position.copy(e.base).addScaledVector(right,dx).addScaledVector(up,dy);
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
      const viewH=Math.max((y1-y0)*1.10,(x1-x0)*1.10/aspect)+.18;
      const viewW=viewH*aspect;
      camera.left=-viewW/2;camera.right=viewW/2;camera.top=viewH/2;camera.bottom=-viewH/2;
      const target=new THREE.Vector3().addScaledVector(right,cx).addScaledVector(up,cy);
      camera.position.copy(target).addScaledVector(normal,32);
      camera.lookAt(target);camera.updateProjectionMatrix();
      // Floor is useful in the assembled view; remove it as the exploded diagram opens.
      floor.visible=progress<.035;
      const show=ease((progress-.36)/.10);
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
      if(step)step.textContent=progress<.02?'01 — ASSEMBLED':progress<.36?'02 — DISASSEMBLY':progress<.92?'03 — COMPONENT LAYOUT':'04 — EXPLODED ASSEMBLY';
      if(status)status.textContent=progress<.02?'ASSEMBLED':progress<.36?Math.round(spread*100)+'% SEPARATED':entries.length+' ASSEMBLIES · '+(progress>.92?'FULL CLEARANCE':'EXPLODED VIEW');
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