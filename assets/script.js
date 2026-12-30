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
    const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 100);
    camera.position.set(5.5, 2.9, -7.4);
    camera.lookAt(0, 0.72, 0);
    const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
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
    softbox([0,5,0],[7,4],3.5);
    softbox([2,2,-5],[5,2],3.0);
    softbox([-3,2,4],[4,2],2.2);
    softbox([5,2,2],[2,4],2.6);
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

    const silver = new THREE.MeshPhysicalMaterial({color:0x34383f, metalness:.66, roughness:.24, clearcoat:1, clearcoatRoughness:.13, side:THREE.DoubleSide});
    const darkPaint = new THREE.MeshPhysicalMaterial({color:0x202a30, metalness:.55, roughness:.32});
    const glass = new THREE.MeshPhysicalMaterial({color:0x20262d, metalness:.20, roughness:.16, transparent:true, opacity:.67, clearcoat:1, depthWrite:false, side:THREE.DoubleSide});
    const rubber = new THREE.MeshStandardMaterial({color:0x111214, roughness:.85, side:THREE.DoubleSide});
    const alloy = new THREE.MeshStandardMaterial({color:0x9ca8ae, metalness:.9, roughness:.24});
    const black = new THREE.MeshStandardMaterial({color:0x11191e, metalness:.25, roughness:.48});
    const engineMetal = new THREE.MeshStandardMaterial({color:0x687780, metalness:.78, roughness:.3});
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

    function mesh(parent, geometry, material, pos, rot) {
      const m=new THREE.Mesh(geometry,material);
      if(pos)m.position.set(...pos); if(rot)m.rotation.set(...rot);
      m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
    }
    function box(parent, size, material, pos, bevel=0) {
      let geo=new THREE.BoxGeometry(...size);
      if(bevel){ geo.dispose(); geo=new THREE.BoxGeometry(...size); }
      return mesh(parent,geo,material,pos);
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

    function buildExterior(THREE, body, cabin, hoodPanel, wheels, mesh, beam, cylinder, paint, carbon, black, glass, alloy, rubber, red, lightMat) {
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
  // Rear deck lid and shoulder rails around the greenhouse.
  surface(body,52,38,(u,v)=>topPoint(smooth(-2.38,-1.45,u),2*v-1,'deck'),paint);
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
  face(body,fascia,holes,paint);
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
    face(body,k,[ki],satin,true,.008);face(body,ki,[],dark,true,-.018);
    lineOnFace(body,k,.006,satin,true,.008);
    for(let y=.32;y<.849;y+=.062){
      const zz=intersects(ki,y);
      if(zz.length<2)continue;
      const a=zz[0]+.008,b=zz[zz.length-1]-.008;
      if(b-a>.018)lineOnFace(body,[[a,y],[smooth(a,b,.5),y+.002],[b,y]],.010,satin,true,-.003,false);
    }
    // Deep, black honeycomb cooling ducts, clipped to the opening silhouette.
    const duct=mirrorPoly(intake,s),di=inset(duct,.91);
    face(body,duct,[di],satin,true,.002);face(body,di,[],dark,true,-.018);
    const hexPos=[];
    for(let row=0;row<10;row++)for(let col=0;col<12;col++){
      const z=s*(.34+col*.043+(row%2)*.0215),y=.29+row*.043,r=.024,pts=[];
      for(let k=0;k<6;k++){const a=Math.PI/3*k;pts.push([z+r*Math.cos(a),y+r*Math.sin(a)]);}
      if(pts.every(p=>inside(di,p[0],p[1])))for(let k=0;k<6;k++){
        for(const p of [pts[k],pts[(k+1)%6]])hexPos.push(frontX(...p)-.005,p[1],p[0]);
      }
    }
    const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hexPos,3));
    body.add(new THREE.LineSegments(hg,new THREE.LineBasicMaterial({color:0x43484d})));
    // Tapered headlights: dark recess, separate projector chambers, angular LED accents, clear lens.
    const l=mirrorPoly(lamp,s),li=inset(l,.89);
    face(body,l,[li],satin,true,.005);face(body,li,[],dark,true,-.009);
    for(const z0 of [.46,.635]){
      const z=z0*s,y=.797;
      const projector=ellipsoid(body,[.012,.022,.038],[frontX(z,y)+.000,y,z],bright);
      const optic=ellipsoid(body,[.014,.014,.020],[frontX(z,y)+.012,y,z],dark);
      const strip=mirrorPoly([[z0-.043,.815],[z0-.020,.773],[z0+.003,.770],[z0+.038,.816]],s);
      lineOnFace(body,strip,.0055,led,true,.014,false);
    }
    face(body,li,[],lens,true,.023);
    // Small amber reflector by the outside front wheel.
    const refl=mirrorPoly([[.867,.523],[.870,.575],[.878,.576],[.880,.522]],s);
    face(body,refl,[],new THREE.MeshStandardMaterial({color:0xa96a25,roughness:.28,side:THREE.DoubleSide}),true,.008);
  }
  // Carbon lower lip and rear tail-light/diffuser assemblies.
  surface(body,80,5,(u,v)=>{
    const z=smooth(-.843,.843,u),y=.222+.014*Math.abs(z)/.84;
    return [frontX(z,y)+.029*v,y-.021*v,z];
  },carbon);
  const rearOutline=[[-.825,.244],[-.873,.37],[-.884,.54],[-.849,.844],[-.68,.873],[0,.893],[.68,.873],[.849,.844],[.884,.54],[.873,.37],[.825,.244],[0,.222]];
  const rearLight=[[.31,.806],[.42,.853],[.72,.850],[.81,.823],[.79,.776],[.48,.780]];
  const rearHoles=[mirrorPoly(rearLight,-1),mirrorPoly(rearLight,1)];
  face(body,rearOutline,rearHoles,paint,false);
  for(const s of [-1,1]){
    const l=mirrorPoly(rearLight,s);face(body,l,[],tail,false,.008);
    lineOnFace(body,mirrorPoly([[.34,.808],[.48,.825],[.71,.824],[.785,.806]],s),.006,tail,false,.013,false);
  }
  face(body,[[-.78,.265],[-.74,.39],[-.48,.40],[.48,.40],[.74,.39],[.78,.265],[.60,.235],[-.60,.235]],[],carbon,false,.012);
  for(const z of [-.63,-.48,.48,.63]){
    cylinder(body,.047,.047,.10,bright,[-2.325,.286,z],[0,0,Math.PI/2],32);
    cylinder(body,.036,.036,.104,dark,[-2.333,.286,z],[0,0,Math.PI/2],32);
  }
  for(const z of [-.28,-.14,0,.14,.28]){
    const fin=mesh(body,new THREE.BoxGeometry(.13,.059,.016),carbon,[-2.295,.252,z]);fin.rotation.z=-.08;
  }
  surface(body,48,4,(u,v)=>{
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
  const wheelParts=[];
  for(const x of wheelX)for(const s of [-1,1]){
    const w=new THREE.Group();wheels.add(w);w.position.set(x,wheelY,s*.815);wheelParts.push(w);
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
    cylinder(w,rw*.77,rw*.77,.023,alloy,[0,0,s*.046],[Math.PI/2,0,0],64);
    cylinder(w,.091,.091,.042,engineRotorMaterial(),[0,0,s*.065],[Math.PI/2,0,0],40);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      mesh(w,new THREE.CircleGeometry(.0055,8),dark,[Math.cos(a)*rw*.68,Math.sin(a)*rw*.68,s*.059],[0,s<0?Math.PI:0,0]);
    }
    const cal=mesh(w,new THREE.BoxGeometry(.085,.136,.051),red,[.181,.036,s*.075]);cal.rotation.z=-.16;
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
  return wheelParts;
}
    const carbon = new THREE.MeshPhysicalMaterial({color:0x111418,metalness:.48,roughness:.29,clearcoat:.45,side:THREE.DoubleSide});
    const wheelParts = buildExterior(THREE, body, cabin, hoodPanel, wheels, mesh, beam, cylinder, silver, carbon, black, glass, alloy, rubber, red, lightMat);

    // Chassis floor, rails, crossmembers.
    box(chassis,[4.05,.16,1.45],darkPaint,[0,.48,0]);
    for(const z of [-.62,.62]) box(chassis,[3.95,.18,.13],engineMetal,[0,.40,z]);
    for(const x of [-1.55,-.25,1.35]) box(chassis,[.14,.12,1.35],alloy,[x,.39,0]);
    // Interior seats, dashboard and steering wheel.
    box(interior,[1.15,.14,1.12],black,[-.05,1.23,0]);
    for(const z of [-.39,.39]){
      box(interior,[.48,.62,.38],darkPaint,[-.48,1.55,z]);
      box(interior,[.42,.12,.4],black,[-.47,1.88,z]);
    }
    box(interior,[.36,.24,1.12],black,[.82,1.43,0]);
    const steering=cylinder(interior,.16,.16,.035,black,[.45,1.48,-.38],[Math.PI/2,0,0],32);
    // Engine block with intake plenum, head, six coil details.
    box(engine,[1.30,.43,.72],engineMetal,[.72,.91,0]);
    // Separate cylinder head, valve cover, front timing case and oil pan.
    box(engine,[1.25,.15,.68],darkPaint,[.72,1.205,0]);
    box(engine,[.78,.13,.59],alloy,[.72,1.335,0]);
    box(engine,[.36,.42,.73],black,[1.36,.91,0]);
    box(engine,[1.08,.16,.62],black,[.72,.66,0]);
    // Six individual coil packs, plug wells and intake runners.
    for(let i=0;i<6;i++){
      const x=.27+i*.18;
      box(engine,[.10,.075,.14],black,[x,1.43,0]);
      cylinder(engine,.027,.027,.10,red,[x,1.40,.34],[Math.PI/2,0,0],12);
      beam(engine,[x,1.31,-.18],[x+.025,1.19,-.29],.025,alloy);
    }
    // Turbo housings and intake pipes.
    for(const z of [-.34,.34]){
      cylinder(engine,.15,.15,.13,alloy,[1.18,.88,z],[Math.PI/2,0,0],24);
      beam(engine,[.35,1.28,z],[.2,1.52,z],.045,black);
    }
    // Transmission, prop shaft, differential and axle shafts.
    box(gearbox,[.72,.38,.55],engineMetal,[ -.18,.83,0]);
    cylinder(gearbox,.16,.16,.20,alloy,[-.56,.83,0],[0,0,Math.PI/2],24);
    beam(shaft,[-.56,.78,0],[-1.45,.72,0],.055,alloy);
    box(differential,[.52,.36,.48],engineMetal,[-1.72,.73,0]);
    cylinder(differential,.21,.21,.12,alloy,[-1.72,.73,0],[Math.PI/2,0,0],24);
    for(const z of [-.88,.88]) beam(differential,[-1.72,.72,0],[-1.38,.58,z],.045,alloy);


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

    // Suspension links and struts.
    for(const x of [-1.42,1.42]) for(const z of [-.78,.78]){
      beam(suspension,[x,.52,z*.55],[x,.57,z*1.0],.045,alloy);
      beam(suspension,[x-.28,.42,z*.52],[x+.18,.55,z*1.0],.035,engineMetal);
      beam(suspension,[x,.48,z*.72],[x,.94,z*.78],.055,black);
      cylinder(suspension,.08,.08,.16,red,[x,.68,z*.78],[0,0,0],20);
    }
    // Exhaust pipes and mufflers.
    for(const z of [-.43,.43]){
      beam(chassis,[-.65,.42,z],[-1.9,.42,z],.055,alloy);
      cylinder(chassis,.17,.17,.36,engineMetal,[-1.83,.42,z],[0,0,Math.PI/2],24);
    }

    // Additional vehicle systems: cooling, fuel, electrical, steering, braking and exhaust.
    const systems = makeGroup('systems');

    // Front cooling pack: radiator core, end tanks, twin electric fans and shroud.
    box(systems,[.16,.62,1.22],black,[1.92,.78,0]);
    box(systems,[.18,.66,.12],alloy,[1.92,.78,-.67]);
    box(systems,[.18,.66,.12],alloy,[1.92,.78,.67]);
    for(const z of [-.31,.31]){
      cylinder(systems,.22,.22,.09,engineMetal,[1.80,.78,z],[0,0,Math.PI/2],32);
      cylinder(systems,.17,.17,.10,black,[1.74,.78,z],[0,0,Math.PI/2],24);
      for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7;
        beam(systems,[1.73,.78,z],[1.73,.78+Math.cos(a)*.15,z+Math.sin(a)*.15],.012,alloy);
      }
    }
    // Coolant expansion tank, hoses and thermostat housing.
    box(systems,[.28,.28,.24],glass,[1.24,1.28,.48]);
    beam(systems,[1.24,1.18,.48],[1.58,.98,.34],.035,red);
    beam(systems,[1.58,.98,.34],[1.82,.98,.31],.035,black);
    cylinder(systems,.12,.12,.16,alloy,[1.25,1.04,-.32],[0,0,Math.PI/2],20);

    // Battery, fuse box, ECU and wiring harness.
    box(systems,[.42,.25,.28],black,[-.83,.82,.59]);
    box(systems,[.18,.08,.22],red,[-.83,.99,.59]);
    box(systems,[.27,.20,.25],darkPaint,[-.35,.83,.59]);
    box(systems,[.24,.10,.30],engineMetal,[-.08,.78,-.58]);
    beam(systems,[-.75,.96,.59],[-.32,.93,.55],.018,red);
    beam(systems,[-.35,.87,.59],[.18,.96,.38],.018,black);
    beam(systems,[-.08,.86,-.58],[.30,1.02,-.32],.018,alloy);

    // Intake tract, air filter housing, throttle body and intake runners.
    box(systems,[.48,.32,.40],black,[1.22,1.38,-.49]);
    cylinder(systems,.13,.13,.26,alloy,[.88,1.30,-.49],[0,0,Math.PI/2],24);
    beam(systems,[1.02,1.34,-.49],[.88,1.14,-.34],.055,black);
    for(let i=0;i<6;i++){
      beam(systems,[.35+i*.14,1.36,-.22],[.46+i*.12,1.24,-.15],.025,alloy);
    }

    // Alternator, A/C compressor, pulleys and serpentine belt.
    cylinder(systems,.13,.13,.18,alloy,[.30,.79,.48],[Math.PI/2,0,0],24);
    cylinder(systems,.10,.10,.16,engineMetal,[.70,.70,.47],[Math.PI/2,0,0],24);
    cylinder(systems,.075,.075,.13,black,[.94,.72,.46],[Math.PI/2,0,0],24);
    beam(systems,[.30,.79,.58],[.70,.70,.58],.018,black);
    beam(systems,[.70,.70,.58],[.94,.72,.58],.018,black);

    // Fuel tank, pump module, filter and feed/return lines.
    const tankMat = new THREE.MeshStandardMaterial({color:0x59656a,metalness:.55,roughness:.48});
    box(systems,[.72,.25,.86],tankMat,[-1.72,.28,0]);
    cylinder(systems,.10,.10,.12,black,[-1.72,.43,.20],[0,0,0],20);
    beam(systems,[-1.65,.42,.20],[-.85,.62,.25],.022,red);
    beam(systems,[-1.65,.40,-.20],[-.88,.60,-.25],.018,alloy);
    box(systems,[.18,.12,.20],engineMetal,[-1.05,.38,.44]);

    // Exhaust manifolds, catalytic converters, oxygen sensors and tail routing.
    for(const z of [-.34,.34]){
      for(let i=0;i<3;i++){
        beam(systems,[.48+i*.12,1.00,z],[.20+i*.12,.75,z*1.12],.027,alloy);
      }
      beam(systems,[.28,.76,z*1.12],[-.25,.48,z],.045,alloy);
      cylinder(systems,.095,.095,.42,engineMetal,[-.72,.43,z],[0,0,Math.PI/2],24);
      beam(systems,[-.92,.43,z],[-1.78,.43,z],.045,alloy);
      cylinder(systems,.035,.035,.12,black,[-.45,.55,z],[Math.PI/2,0,0],12);
    }

    // Steering rack, tie rods, steering column and universal joints.
    box(systems,[.72,.12,.16],engineMetal,[1.08,.48,0]);
    for(const z of [-.58,.58]){
      beam(systems,[1.08,.48,0],[1.38,.52,z],.025,alloy);
      beam(systems,[1.38,.52,z],[1.42,.56,z*1.18],.022,black);
    }
    beam(systems,[.48,1.47,-.38],[.92,.72,-.10],.035,alloy);
    cylinder(systems,.055,.055,.12,black,[.66,1.08,-.24],[0,0,Math.PI/4],16);

    // Brake hydraulics: master cylinder, ABS module, hard lines and flexible hoses.
    box(systems,[.28,.16,.22],engineMetal,[1.12,1.12,-.52]);
    box(systems,[.20,.15,.18],black,[1.34,1.08,-.52]);
    for(const z of [-.72,.72]){
      beam(systems,[1.22,.54,0],[1.38,.48,z],.014,red);
      beam(systems,[-1.18,.48,0],[-1.40,.49,z],.014,red);
    }
    for(const x of [-1.42,1.42]) for(const z of [-.90,.90]){
      beam(systems,[x,.50,z*.70],[x,.56,z*.92],.018,black);
    }

    // HVAC case and under-dash electronics.
    box(systems,[.38,.25,.50],black,[.72,1.12,.02]);
    box(systems,[.22,.08,.30],engineMetal,[.45,1.04,.02]);
    beam(systems,[.78,1.04,.24],[.94,.90,.38],.018,black);

    // Fit the previously modelled mechanical assemblies inside the new, lower body.
    // Nested groups keep their fitting transforms independent of the scroll animation.
    function fit(g,sy,dy,sz=1,sx=1){
      const inner=new THREE.Group();
      for(const child of [...g.children])inner.add(child);
      inner.scale.set(sx,sy,sz);inner.position.y=dy;g.add(inner);
    }
    fit(chassis,.48,.025,.94);
    fit(engine,.46,.055,.89);
    fit(gearbox,.50,.035,.9);
    fit(shaft,.51,.025);
    fit(differential,.50,.025,.86);
    fit(transferCase,.50,.025);
    fit(frontDiff,.52,.025,.86);
    fit(suspension,.58,.015,.86);
    fit(interior,.60,.085,.91);
    fit(systems,.48,.045,.85);
    // Understated callouts are anchored to the viewport, not the model.
    const resize=()=>{
      const w=Math.max(320,mount.clientWidth||window.innerWidth), h=Math.max(360,mount.clientHeight||520);
      renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); draw();
    };
    const render=()=>renderer.render(scene,camera);
    const baseWheelPositions=wheelParts.map(w=>({x:w.position.x,z:w.position.z,y:w.position.y}));
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const ease=v=>v*v*(3-2*v);
    let progress=0;
    function draw(){
      const rect=stage.getBoundingClientRect();
      const travel=Math.max(1,stage.offsetHeight-innerHeight);
      progress=clamp(-rect.top/travel,0,1);
      const p=ease(progress);
      // All groups start at their fitted assembly position. No offset is applied at zero scroll.
      body.position.set(0,p*.20,0);
      cabin.position.set(-p*.12,p*.79,0);
      hoodPanel.position.set(p*.23,p*.63,0);
      chassis.position.set(0,0,0);
      interior.position.set(-p*.08,p*.27,-p*.48);
      systems.position.set(p*.10,p*.04,p*.65);
      engine.position.set(p*.53,p*.29,0);
      gearbox.position.set(-p*.42,p*.06,-p*.18);
      shaft.position.set(-p*.45,p*.035,p*.22);
      differential.position.set(-p*.47,p*.08,0);
      transferCase.position.set(p*.18,p*.08,-p*.44);
      frontDiff.position.set(p*.39,p*.06,p*.15);
      suspension.position.set(0,0,0);suspension.scale.set(1,1,1+p*.29);
      wheelParts.forEach((w,i)=>{
        const q=baseWheelPositions[i];
        w.position.set(q.x,q.y,q.z+Math.sign(q.z)*p*.63);
      });
      const aspect=Math.max(.55,camera.aspect);
      const dist=(1+p*.19)*Math.max(1,1.24/aspect);
      camera.position.set(5.5*dist,2.9*dist+p*.35,-7.4*dist);
      camera.lookAt(0,.71+p*.32,0);
      el('progress').textContent=progress<.02?'ASSEMBLED':progress>.97?'FULL EXPLODED VIEW':Math.round(progress*100)+'% DISASSEMBLED';
      el('step').textContent=progress<.16?'01 — ASSEMBLED':progress<.45?'02 — BODY & CABIN':progress<.78?'03 — POWERTRAIN & CHASSIS':'04 — COMPONENT BREAKDOWN';
      render();
    }
    function el(id){return document.getElementById(id);}
    resize(); draw();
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