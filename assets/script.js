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
    camera.position.set(6.1, 3.5, 7.2);
    camera.lookAt(0, 0.95, 0);
    const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xf4f8fa, 0x697780, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 3.1);
    key.position.set(4, 8, 6); key.castShadow = true; key.shadow.mapSize.set(2048,2048);
    key.shadow.camera.left=-8; key.shadow.camera.right=8; key.shadow.camera.top=8; key.shadow.camera.bottom=-8;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xc9dce8, 1.8); fill.position.set(-5,4,-5); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 2.1); rim.position.set(-2,5,7); scene.add(rim);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200,200), new THREE.MeshStandardMaterial({color:0x1b2a35, roughness:.92}));
    floor.rotation.x=-Math.PI/2; floor.position.y=-.03; floor.receiveShadow=true; scene.add(floor);
    const grid = new THREE.GridHelper(30,60,0x415564,0x2a3c48); grid.position.y=-.018; scene.add(grid);

    const silver = new THREE.MeshPhysicalMaterial({color:0xb9c3c8, metalness:.82, roughness:.23, clearcoat:1, clearcoatRoughness:.12});
    const darkPaint = new THREE.MeshPhysicalMaterial({color:0x202a30, metalness:.55, roughness:.32});
    const glass = new THREE.MeshPhysicalMaterial({color:0x263c4b, metalness:.25, roughness:.12, transmission:.12, transparent:true, opacity:.88, clearcoat:1});
    const rubber = new THREE.MeshStandardMaterial({color:0x15191c, roughness:.82});
    const alloy = new THREE.MeshStandardMaterial({color:0x9ca8ae, metalness:.9, roughness:.24});
    const black = new THREE.MeshStandardMaterial({color:0x11191e, metalness:.25, roughness:.48});
    const engineMetal = new THREE.MeshStandardMaterial({color:0x687780, metalness:.78, roughness:.3});
    const red = new THREE.MeshStandardMaterial({color:0x8b2527, metalness:.3, roughness:.38});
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

    // G82 M4 coupe exterior: continuous low body, long hood, fastback roof and broad quarters.
    const grilleMat = new THREE.MeshStandardMaterial({color:0x080d11,metalness:.25,roughness:.38});
    const carbon = new THREE.MeshStandardMaterial({color:0x11191e,metalness:.48,roughness:.3});
    const trim = new THREE.MeshStandardMaterial({color:0x78858b,metalness:.85,roughness:.22});
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-2.34,.58);
    bodyShape.lineTo(-2.32,.91);
    bodyShape.quadraticCurveTo(-2.18,1.10,-1.78,1.14);
    bodyShape.lineTo(-1.52,1.16);
    bodyShape.quadraticCurveTo(-1.42,1.17,-1.34,.96);
    bodyShape.quadraticCurveTo(-1.24,.62,-.96,.62);
    bodyShape.quadraticCurveTo(-.68,.62,-.58,.96);
    bodyShape.quadraticCurveTo(-.50,1.18,-.30,1.18);
    bodyShape.lineTo(.94,1.18);
    bodyShape.quadraticCurveTo(1.10,1.18,1.18,.96);
    bodyShape.quadraticCurveTo(1.30,.62,1.58,.62);
    bodyShape.quadraticCurveTo(1.86,.62,1.98,.96);
    bodyShape.quadraticCurveTo(2.05,1.12,2.22,1.08);
    bodyShape.lineTo(2.36,.94);
    bodyShape.lineTo(2.31,.64);
    bodyShape.lineTo(2.02,.57);
    bodyShape.lineTo(-2.05,.57);
    bodyShape.closePath();
    const shell = new THREE.ExtrudeGeometry(bodyShape,{depth:1.92,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:.075,bevelThickness:.055,curveSegments:20});
    shell.translate(0,0,-.96);
    mesh(body,shell,silver,[0,0,0]);

    // Sculpted hood and rear deck surfaces follow the coupe's falling nose and tail.
    const hoodShape=new THREE.Shape();
    hoodShape.moveTo(.62,1.16); hoodShape.quadraticCurveTo(1.55,1.20,2.30,.94);
    hoodShape.lineTo(2.23,.99); hoodShape.quadraticCurveTo(1.50,1.25,.62,1.23); hoodShape.closePath();
    mesh(hoodPanel,new THREE.ExtrudeGeometry(hoodShape,{depth:1.72,bevelEnabled:true,bevelSegments:5,bevelSize:.045,bevelThickness:.035,curveSegments:20}),silver,[0,0,0]);
    // Raised M hood power dome and two crisp pressed character lines.
    const hoodDome=new THREE.Shape();
    hoodDome.moveTo(.92,1.19); hoodDome.quadraticCurveTo(1.52,1.31,2.22,.98);
    hoodDome.lineTo(2.17,1.015); hoodDome.quadraticCurveTo(1.52,1.345,.92,1.225); hoodDome.closePath();
    mesh(hoodPanel,new THREE.ExtrudeGeometry(hoodDome,{depth:.72,bevelEnabled:true,bevelSegments:4,bevelSize:.025,bevelThickness:.02}),silver,[0,0,0]);
    for(const z of [-.58,.58]) beam(hoodPanel,[2.16,1.035,z],[1.00,1.235,z*.88],.009,trim);
    // Low-profile heat extraction slots near the rear of the hood.
    for(const z of [-.38,.38]){
      box(hoodPanel,[.32,.018,.10],carbon,[1.02,1.245,z]);
      for(let i=0;i<3;i++) box(hoodPanel,[.22,.008,.012],trim,[1.02,1.258,z-.025+i*.025]);
    }
    const deckShape=new THREE.Shape();
    deckShape.moveTo(-2.30,.93); deckShape.quadraticCurveTo(-1.92,1.13,-1.25,1.15);
    deckShape.lineTo(-1.28,1.19); deckShape.quadraticCurveTo(-2.0,1.18,-2.30,.99); deckShape.closePath();
    mesh(body,new THREE.ExtrudeGeometry(deckShape,{depth:1.70,bevelEnabled:true,bevelSegments:3,bevelSize:.025,bevelThickness:.02}),silver);

    // Low, swept greenhouse with sloping A- and C-pillars.
    const greenhouseShape=new THREE.Shape();
    greenhouseShape.moveTo(-1.43,1.15);
    greenhouseShape.lineTo(-1.20,1.49);
    greenhouseShape.quadraticCurveTo(-.98,1.78,-.57,1.82);
    greenhouseShape.lineTo(.28,1.82);
    greenhouseShape.quadraticCurveTo(.72,1.80,.94,1.52);
    greenhouseShape.lineTo(1.15,1.17);
    greenhouseShape.closePath();
    const greenhouseGeo=new THREE.ExtrudeGeometry(greenhouseShape,{depth:1.50,bevelEnabled:true,bevelSegments:5,bevelSize:.045,bevelThickness:.035,curveSegments:24});
    greenhouseGeo.translate(0,0,-.75);
    mesh(cabin,greenhouseGeo,silver,[0,0,0]);
    profile(cabin,[[-1.27,1.25],[-.98,1.61],[-.66,1.74],[-.08,1.74],[-.08,1.27]],1.505,glass,0,.012);
    profile(cabin,[[.04,1.27],[.04,1.74],[.40,1.74],[.99,1.27]],1.505,glass,0,.012);
    for(const z of [-.765,.765]){
      beam(cabin,[-1.27,1.25,z],[-.98,1.62,z],.026,carbon);
      beam(cabin,[.99,1.25,z],[.40,1.78,z],.03,carbon);
      beam(cabin,[-.62,1.81,z],[.39,1.81,z],.022,carbon);
      beam(cabin,[-.03,1.27,z],[-.03,1.76,z],.018,carbon);
    }
    // Door glass divider, mirror housings and flush handles.
    for(const z of [-.98,.98]){
      beam(body,[-.78,1.18,z],[-.72,1.39,z*1.06],.035,carbon);
      mesh(body,new THREE.SphereGeometry(.105,20,12),silver,[-.70,1.40,z*1.06]);
      box(body,[.18,.025,.025],carbon,[-.36,1.10,z*1.012]);
      beam(body,[-.70,.68,z*1.005],[.64,.68,z*1.005],.008,trim);
      box(body,[.32,.18,.045],carbon,[.95,.93,z*1.005]);
      for(let j=0;j<3;j++) box(body,[.22,.012,.018],trim,[.95,.89+j*.045,z*1.03]);
      box(body,[2.55,.10,.10],carbon,[.02,.53,z*1.01]);
    }
    // Wide rear haunches and subtle wheel-arch lips.
    function arch(parent,x,z,r,material){
      const pts=[];
      for(let i=0;i<=28;i++){const a=Math.PI*i/28;pts.push(new THREE.Vector3(x+Math.cos(a)*r,.59+Math.sin(a)*r,z));}
      return mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),56,.025,8,false),material);
    }
    for(const x of [-1.42,1.42]) for(const z of [-.965,.965]) arch(body,x,z,.56,carbon);
    // BMW vertical kidney grille: two tall, close-set openings integrated into the nose.
    function kidney(zc){
      const sh=new THREE.Shape();
      sh.moveTo(-.15,-.30); sh.quadraticCurveTo(-.22,-.29,-.22,-.17);
      sh.lineTo(-.19,.21); sh.quadraticCurveTo(-.18,.31,-.08,.32);
      sh.lineTo(.08,.32); sh.quadraticCurveTo(.18,.31,.19,.21);
      sh.lineTo(.22,-.17); sh.quadraticCurveTo(.22,-.29,.15,-.30); sh.closePath();
      const g=new THREE.ShapeGeometry(sh,24);
      const m=mesh(body,g,grilleMat,[2.365,.78,zc],[0,Math.PI/2,0]);
      m.scale.set(1.08,1.0,1);
      for(let i=0;i<6;i++) beam(body,[2.39,.55+i*.085,zc-.14],[2.39,.55+i*.085,zc+.14],.008,trim);
    }
    kidney(-.205); kidney(.205);
    // Headlight assemblies sit outboard of the grille, narrow and swept back.
    for(const z of [-.70,.70]){
      const lamp=box(body,[.075,.13,.43],black,[2.32,.99,z]);
      lamp.rotation.x=z<0?-.13:.13;
      for(let j=0;j<2;j++){
        const led=box(body,[.018,.18,.045],lightMat,[2.372,1.005,z-.105+j*.17]);
        led.rotation.x=z<0?-.10:.10;
      }
      // Dark projector housings behind the vertical daytime-running-light blades.
      for(let j=0;j<2;j++) box(body,[.025,.12,.065],grilleMat,[2.35,.995,z-.105+j*.17]);
      box(body,[.10,.27,.30],carbon,[2.31,.70,z*1.12]);
      for(let j=0;j<3;j++) box(body,[.025,.018,.22],trim,[2.37,.61+j*.065,z*1.12]);
    }
    // Front splitter, side air curtains, rear diffuser and integrated quad outlets.
    box(body,[.12,.055,1.72],carbon,[2.38,.48,0]);
    for(const z of [-.57,-.39,.39,.57]){
      cylinder(body,.065,.065,.12,trim,[-2.39,.66,z],[Math.PI/2,0,0],28);
      cylinder(body,.047,.047,.125,black,[-2.40,.66,z],[Math.PI/2,0,0],28);
    }
    box(body,[.12,.10,1.48],carbon,[-2.31,.53,0]);
    for(let i=0;i<6;i++) box(body,[.18,.11,.025],black,[-2.25,.49,-.48+i*.192]);
    // Trunk lip, restrained hood creases, side skirts and carbon roof.
    box(body,[.22,.045,1.28],carbon,[-1.98,1.13,0]);
    for(const z of [-.53,.53]) beam(body,[2.17,1.02,z],[.80,1.20,z*.83],.012,trim);
    for(const z of [-.96,.96]) box(body,[2.65,.09,.09],carbon,[0,.54,z]);
    profile(cabin,[[-.62,1.79],[-.48,1.86],[.30,1.86],[.46,1.79]],1.32,carbon,0,.025);
    for(const z of [-.68,.68]){
      box(body,[.10,.11,.38],red,[-2.34,.99,z]);
      box(body,[.035,.025,.32],lightMat,[-2.39,1.02,z]);
    }

    // Refined exterior details: M4 fender gills, door shut lines, mirror caps and rear lighting.
    for(const z of [-.982,.982]){
      // Front-quarter M gill and its dark recessed backing.
      box(body,[.34,.25,.035],carbon,[1.10,.91,z*1.012]);
      for(let i=0;i<3;i++){
        const fin=box(body,[.20,.018,.018],trim,[1.10,.86+i*.055,z*1.035]);
        fin.rotation.z=-.12;
      }
      // Door perimeter and lower rocker sculpting.
      beam(body,[-.60,1.04,z*1.008],[-.53,.60,z*1.008],.009,trim);
      beam(body,[-.53,.60,z*1.008],[.72,.60,z*1.008],.009,trim);
      beam(body,[.72,.60,z*1.008],[.80,1.02,z*1.008],.009,trim);
      // Mirror stem and aerodynamic M mirror housing.
      beam(body,[.80,1.27,z*.88],[.94,1.35,z*1.08],.035,carbon);
      const mirror=mesh(body,new THREE.SphereGeometry(.105,24,16),silver,[.99,1.37,z*1.11]);
      mirror.scale.set(1.35,.58,.82);
      box(body,[.12,.018,.13],black,[1.00,1.32,z*1.12]);
      // Rear LED lamp signature and smoked lens.
      box(body,[.045,.13,.48],red,[-2.34,1.00,z*.70]);
      for(let i=0;i<3;i++) box(body,[.018,.018,.36],lightMat,[-2.37,1.02+i*.035,z*.70]);
    }
    // Front kidney grille surrounds and lower central intake detailing.
    for(const zc of [-.205,.205]){
      const corners=[[-.19,.50,zc-.17],[-.19,1.06,zc-.17],[-.19,1.06,zc+.17],[-.19,.50,zc+.17]];
      for(let i=0;i<4;i++){
        const a=corners[i], b=corners[(i+1)%4];
        beam(body,[2.405,a[1],a[2]],[2.405,b[1],b[2]],.018,trim);
      }
    }
    box(body,[.045,.12,.92],carbon,[2.385,.48,0]);
    for(let i=0;i<13;i++) box(body,[.018,.07,.012],trim,[2.412,.48,-.42+i*.07]);
    // Sculpted side air curtains and rear diffuser strakes.
    for(const z of [-.73,.73]){
      box(body,[.09,.30,.22],black,[2.31,.69,z]);
      for(let i=0;i<3;i++) box(body,[.025,.018,.17],trim,[2.36,.61+i*.075,z]);
    }
    for(let i=0;i<7;i++) box(body,[.20,.12,.025],carbon,[-2.27,.45,-.60+i*.20]);
    // Fuel filler door and subtle rear deck shut line.
    const fuelDoor=mesh(body,new THREE.CircleGeometry(.095,32),carbon,[-1.60,1.03,.986],[Math.PI/2,0,0]);
    fuelDoor.scale.set(1.0,.78,1.0);
    beam(body,[-2.12,1.07,-.70],[-2.12,1.07,.70],.008,trim);

    // G82 LCI front bumper: large outer cooling ducts and deep lower center intake.
    for(const z of [-.70,.70]){
      const duct=box(body,[.075,.34,.34],grilleMat,[2.365,.66,z]);
      duct.rotation.x=z<0?-.10:.10;
      for(let k=0;k<4;k++) box(body,[.025,.018,.27],trim,[2.405,.54+k*.075,z]);
      // Vertical outer air-curtain blade.
      beam(body,[2.39,.49,z*1.13],[2.39,.93,z*1.13],.022,carbon);
    }
    // Front bumper lower intake spans between the outer ducts.
    box(body,[.055,.19,.82],grilleMat,[2.39,.53,0]);
    for(let k=0;k<7;k++) box(body,[.018,.014,.76],trim,[2.425,.46+k*.024,0]);
    // M-specific side gill behind the front wheel and strong sill extension.
    for(const z of [-.985,.985]){
      box(body,[.23,.18,.045],carbon,[.98,.91,z*1.025]);
      for(let k=0;k<3;k++) beam(body,[1.06,.84+k*.055,z*1.05],[.91,.87+k*.055,z*1.05],.012,trim);
      box(body,[2.25,.075,.13],carbon,[0,.48,z*1.015]);
    }
    // Subtle black M rear lip spoiler and diffuser fins.
    box(body,[.18,.055,1.25],carbon,[-2.10,1.15,0]);
    for(let k=0;k<5;k++) box(body,[.20,.14,.025],carbon,[-2.28,.43,-.50+k*.25]);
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

    // Four detailed wheel/brake assemblies with tire sidewalls, rotors, calipers and spokes.
    function wheel(x,z,side){
      const w=new THREE.Group(); wheels.add(w); w.position.set(x,.57,z);
      const rot=side===-1?Math.PI/2:-Math.PI/2;
      const rear=x<0, tireR=rear?.515:.495, rimR=rear?.365:.35;
      cylinder(w,tireR,tireR,.30,rubber,[0,0,0],[rot,0,0],56);
      cylinder(w,rimR,rimR,.315,alloy,[0,0,0],[rot,0,0],56);
      cylinder(w,rimR*.84,rimR*.84,.325,black,[0,0,0],[rot,0,0],48);
      cylinder(w,.105,.105,.34,alloy,[0,0,0],[rot,0,0],32);
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        const spoke=box(w,[.045,.54,.035],alloy,[Math.cos(a)*.17,Math.sin(a)*.17,side*.17]);
        spoke.rotation.z=a;
      }
      cylinder(w,rimR*.92,rimR*.92,.025,engineMetal,[0,0,side*.17],[Math.PI/2,0,0],64);
      // Floating brake rotor, vented edge and drilled rotor face.
      cylinder(w,rimR*.77,rimR*.77,.035,alloy,[0,0,side*.205],[Math.PI/2,0,0],64);
      cylinder(w,rimR*.66,rimR*.66,.038,black,[0,0,side*.226],[Math.PI/2,0,0],64);
      for(let h=0;h<18;h++){
        const a=h*Math.PI/9, rr=rimR*.70;
        cylinder(w,.009,.009,.012,black,[Math.cos(a)*rr,Math.sin(a)*rr,side*.25],[Math.PI/2,0,0],8);
      }
      // Ten paired forged spokes with a machined outer lip.
      cylinder(w,rimR*.98,rimR*.98,.022,alloy,[0,0,side*.18],[Math.PI/2,0,0],64);
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        const spoke=box(w,[.026,.39,.026],alloy,[Math.cos(a)*.17,Math.sin(a)*.17,side*.205]);
        spoke.rotation.z=a;
      }
      box(w,[.09,.25,.07],red,[rimR*.88,.05,side*.20]);
      for(let k=0;k<5;k++) cylinder(w,.018,.018,.035,black,[Math.cos(k*Math.PI*2/5)*.13,Math.sin(k*Math.PI*2/5)*.13,side*.20],[Math.PI/2,0,0],10);
      return w;
    }
    const wheelParts=[];
    for(const x of [-1.42,1.42]) for(const z of [-1.00,1.00]) wheelParts.push(wheel(x,z,Math.sign(z)));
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

    // Understated callouts are anchored to the viewport, not the model.
    const resize=()=>{
      const w=Math.max(320,mount.clientWidth||window.innerWidth), h=Math.max(360,mount.clientHeight||520);
      renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); render();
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
      // Body and roof lift only modestly; all parts stay above the floor.
      body.position.y=p*.18; body.position.z=0;
      cabin.position.y=p*.72;
      chassis.position.y=-p*.10;
      interior.position.y=p*.78;
      systems.position.y=-p*.12;
      systems.position.x=p*.48;
      systems.position.z=p*.20;
      engine.position.y=p*.18; engine.position.x=.72*p; engine.position.z=0;
      hoodPanel.position.y=p*.56; hoodPanel.position.z=0;
      gearbox.position.y=0; gearbox.position.x=-.18-p*.62;
      shaft.position.y=0; shaft.position.x=-p*.72; shaft.position.z=p*.18;
      differential.position.y=0; differential.position.x=-1.72-p*.58;
      transferCase.position.y=0; transferCase.position.x=p*.58;
      frontDiff.position.y=0; frontDiff.position.x=p*.42;
      // Suspension travels laterally with the hubs instead of dropping through the floor.
      suspension.position.y=0; suspension.scale.set(1,1,1+p*.34);
      // Wheels move straight outboard along the axle axis (Z), never downward.
      wheelParts.forEach((w,i)=>{
        const q=baseWheelPositions[i];
        w.position.x=q.x;
        w.position.z=q.z+(q.z<0?-1:1)*p*.78;
        w.position.y=q.y;
      });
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