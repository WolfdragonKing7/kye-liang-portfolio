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

    // Sculpted lower body and separate upper greenhouse.
    const shellShape=new THREE.Shape();
    shellShape.moveTo(-2.35,.66);
    shellShape.lineTo(-2.18,1.02);
    shellShape.lineTo(-1.55,1.18);
    shellShape.lineTo(-.9,1.22);
    shellShape.lineTo(.65,1.22);
    shellShape.lineTo(1.55,1.12);
    shellShape.lineTo(2.18,.94);
    shellShape.lineTo(2.34,.72);
    shellShape.lineTo(2.20,.56);
    shellShape.lineTo(1.92,.56);
    shellShape.quadraticCurveTo(1.84,1.12,1.42,1.12);
    shellShape.quadraticCurveTo(1.00,1.12,.92,.56);
    shellShape.lineTo(-.96,.56);
    shellShape.quadraticCurveTo(-1.04,1.12,-1.43,1.12);
    shellShape.quadraticCurveTo(-1.83,1.12,-1.92,.56);
    shellShape.lineTo(-2.20,.56);
    shellShape.closePath();
    const shellGeo=new THREE.ExtrudeGeometry(shellShape,{depth:1.86,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.055,bevelThickness:.055,curveSegments:24});
    shellGeo.translate(0,0,-.93);
    mesh(body,shellGeo,silver,[0,0,0]);
    // Front/rear fascia and hood/trunk surfacing.
    box(body,[1.28,.07,1.72],silver,[1.42,1.18,0]);
    box(body,[.72,.06,1.72],silver,[-1.83,1.12,0]);
    box(body,[.34,.28,1.86],darkPaint,[2.22,.76,0]);
    box(body,[.26,.24,1.86],darkPaint,[-2.24,.78,0]);
    // Side skirts and rocker panels.
    for(const z of [-.91,.91]) box(body,[2.95,.12,.09],darkPaint,[0,.56,z]);
    // Cabin silhouette, roof and tinted glazing.
    profile(cabin,[[-1.48,1.16],[-1.05,1.78],[-.7,1.96],[.55,1.96],[1.2,1.2]],1.48,silver,0,.035);
    profile(cabin,[[-1.27,1.29],[-.91,1.72],[-.65,1.83],[-.05,1.83],[-.05,1.3]],1.50,glass,0,.015);
    profile(cabin,[ [.05,1.3],[.05,1.83],[.5,1.83],[1.02,1.29] ],1.50,glass,0,.015);
    // Window pillars and roof trim.
    for(const z of [-.77,.77]){
      beam(cabin,[-1.28,1.28,z],[-.94,1.75,z],.035,darkPaint);
      beam(cabin,[-.02,1.29,z],[-.02,1.88,z],.035,darkPaint);
      beam(cabin,[.98,1.28,z],[.55,1.88,z],.035,darkPaint);
      beam(cabin,[-.65,1.94,z],[.53,1.94,z],.025,alloy);
    }
    // Mirrors, door handles, front lamps and rear lamps.
    for(const z of [-.98,.98]){
      beam(body,[-.78,1.24,z],[-.7,1.42,z*1.1],.035,darkPaint);
      mesh(body,new THREE.SphereGeometry(.12,20,12),silver,[-.69,1.43,z*1.1]);
      box(body,[.23,.025,.025],darkPaint,[-.38,1.12,z*1.01]);
    }
    box(body,[.36,.075,.06],lightMat,[2.15,.99,-.72]);
    box(body,[.36,.075,.06],lightMat,[2.15,.99,.72]);
    box(body,[.30,.075,.06],red,[-2.17,.98,-.72]);
    box(body,[.30,.075,.06],red,[-2.17,.98,.72]);
    // Front grille and lower intake detail.
    box(body,[.12,.36,.62],black,[2.36,.76,0]);
    for(let i=0;i<7;i++) box(body,[.018,.31,.012],alloy,[2.43,.76,-.27+i*.09]);
    box(body,[.08,.11,1.15],black,[2.37,.57,0]);
    // Rear diffuser and exhaust outlets.
    box(body,[.16,.13,1.34],black,[-2.34,.57,0]);



    // G82 M4 Competition xDrive exterior details: twin kidney grille, sculpted hood,
    // bumper intakes, fender arches, side gills, rear lamps and diffuser.
    const grilleMat = new THREE.MeshStandardMaterial({color:0x080d11,metalness:.35,roughness:.42});
    const carbon = new THREE.MeshStandardMaterial({color:0x10171b,metalness:.62,roughness:.31});
    const trim = new THREE.MeshStandardMaterial({color:0x65747c,metalness:.88,roughness:.2});
    function kidney(zc){
      const sh=new THREE.Shape();
      sh.moveTo(-.13,-.24); sh.quadraticCurveTo(-.22,-.20,-.20,-.08);
      sh.lineTo(-.17,.17); sh.quadraticCurveTo(-.15,.27,-.05,.28);
      sh.lineTo(.05,.28); sh.quadraticCurveTo(.15,.27,.17,.17);
      sh.lineTo(.20,-.08); sh.quadraticCurveTo(.22,-.20,.13,-.24); sh.closePath();
      const m=mesh(body,new THREE.ShapeGeometry(sh,24),grilleMat,[2.455,.80,zc],[0,Math.PI/2,0]);
      m.scale.set(1.02,1.02,1);
      for(let i=0;i<5;i++) beam(body,[2.47,.62+i*.085,zc-.15],[2.47,.62+i*.085,zc+.15],.009,trim);
    }
    kidney(-.225); kidney(.225);
    // Deep front air curtains and broad lower intake.
    for(const z of [-.72,.72]){
      box(body,[.11,.31,.36],grilleMat,[2.39,.69,z]);
      for(let i=0;i<4;i++) beam(body,[2.45,.57+i*.07,z-.13],[2.45,.57+i*.07,z+.13],.008,trim);
      box(body,[.12,.23,.045],carbon,[2.40,.84,z*1.17]);
    }
    box(body,[.16,.09,1.60],carbon,[2.43,.48,0]);
    box(body,[.10,.045,1.78],carbon,[2.47,.43,0]);
    // Hood power dome, outer creases and functional-looking heat-extractor vents.
    box(body,[1.05,.055,.66],silver,[1.58,1.245,0]);
    for(const z of [-.53,.53]){
      beam(body,[2.16,1.22,z],[.88,1.27,z*.82],.018,alloy);
      box(body,[.36,.025,.12],carbon,[1.05,1.29,z*.72]);
      for(let j=0;j<3;j++) box(body,[.23,.012,.012],trim,[1.05,1.307,z*.72-.035+j*.035]);
    }
    // Headlamp housings with twin LED signatures.
    for(const z of [-.69,.69]){
      const lamp=box(body,[.09,.16,.43],black,[2.40,1.03,z]);
      lamp.rotation.x=z<0?-.12:.12;
      for(let j=0;j<2;j++){
        const led=box(body,[.025,.035,.31],lightMat,[2.455,1.045,z-.075+j*.15]);
        led.rotation.x=z<0?-.12:.12;
      }
    }
    // Front wheel-arch lips and muscular rear-quarter flares.
    function arch(parent,x,z,r,material){
      const pts=[];
      for(let i=0;i<=24;i++){
        const a=Math.PI*i/24;
        pts.push(new THREE.Vector3(x+Math.cos(a)*r,.57+Math.sin(a)*r,z));
      }
      const curve=new THREE.CatmullRomCurve3(pts);
      return mesh(parent,new THREE.TubeGeometry(curve,48,.035,8,false),material);
    }
    for(const x of [-1.42,1.42]) for(const z of [-.96,.96]){
      arch(body,x,z,.57,darkPaint);
      arch(body,x,z*1.015,.535,silver);
    }
    // M side gills, door shut-lines and flush handles.
    for(const z of [-.96,.96]){
      box(body,[.40,.30,.045],carbon,[.94,.98,z]);
      for(let j=0;j<3;j++) box(body,[.25,.018,.05],trim,[.94,.91+j*.065,z*1.025]);
      beam(body,[.18,.62,z*1.015],[-.72,.62,z*1.015],.009,trim);
      box(body,[.18,.025,.025],alloy,[-.34,1.08,z*1.015]);
      box(body,[2.15,.07,.10],carbon,[.05,.52,z*1.01]);
    }
    // Rear LED light bars, trunk lip spoiler and sculpted bumper details.
    for(const z of [-.68,.68]){
      box(body,[.10,.13,.40],red,[-2.36,1.00,z]);
      box(body,[.035,.035,.34],lightMat,[-2.42,1.04,z]);
    }
    box(body,[.28,.055,1.22],silver,[-1.94,1.16,0]);
    box(body,[.12,.07,1.58],carbon,[-2.35,.52,0]);
    for(let i=0;i<7;i++) box(body,[.20,.13,.035],carbon,[-2.28,.48,-.50+i*.167]);
    // Quad exhaust outlets (two per side), finished in dark stainless steel.
    for(const z of [-.57,-.39,.39,.57]){
      cylinder(body,.068,.068,.14,trim,[-2.45,.66,z],[Math.PI/2,0,0],28);
      cylinder(body,.050,.050,.145,black,[-2.46,.66,z],[Math.PI/2,0,0],28);
    }
    // Carbon-fibre roof panel, mirror caps and rear-view glass.
    box(cabin,[1.02,.045,1.36],carbon,[-.12,1.96,0]);
    for(const z of [-1.02,1.02]){
      box(body,[.30,.10,.18],carbon,[-.70,1.43,z]);
    }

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
    box(engine,[1.25,.48,.72],engineMetal,[.72,.94,0]);
    box(engine,[1.12,.15,.65],darkPaint,[.72,1.25,0]);
    box(engine,[.68,.12,.56],alloy,[.72,1.36,0]);
    for(let i=0;i<6;i++){
      box(engine,[.11,.08,.12],black,[.28+i*.17,1.45,0]);
      cylinder(engine,.035,.035,.12,red,[.28+i*.17,1.43,.33],[Math.PI/2,0,0],12);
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
      cylinder(w,rimR*.92,rimR*.92,.025,engineMetal,[0,0,side*.17],[Math.PI/2,0,0],48);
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
      body.position.y=p*1.22; body.position.z=0;
      cabin.position.y=p*1.95;
      chassis.position.y=-p*.62;
      interior.position.y=p*1.85;
      systems.position.y=-p*.82;
      systems.position.x=p*.10;
      engine.position.y=-p*1.25; engine.position.x=.72*p;
      gearbox.position.y=-p*1.42; gearbox.position.x=-.18-p*.22;
      shaft.position.y=-p*1.7; shaft.position.z=p*.55;
      differential.position.y=-p*1.35; differential.position.x=-1.72-p*.45;
      transferCase.position.y=-p*1.48; transferCase.position.x=p*.18;
      frontDiff.position.y=-p*1.32; frontDiff.position.x=p*.34;
      suspension.position.y=-p*.9;
      wheelParts.forEach((w,i)=>{const q=baseWheelPositions[i]; w.position.x=q.x+(q.x<0?-1:1)*p*.22; w.position.z=q.z+(q.z<0?-1:1)*p*.92; w.position.y=q.y-p*.45;});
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