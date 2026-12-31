(() => {
'use strict';
const root=document.getElementById('lego-build-exhibit');if(!root)return;
const $=id=>document.getElementById(id);
const stage=$('lg-stage'),viewport=$('lg-viewport'),slider=$('lg-progress');
const phases=[
 {name:'Foundation',start:0,end:2,description:'Two original 20×20 baseplates establish the footprint of the football field.'},
 {name:'Field perimeter',start:2,end:16,description:'Fourteen white 8×2 bricks establish the outer boundary of the field.'},
 {name:'Playing field and markings',start:16,end:54,description:'The remaining 8×2 bricks and four 8×1 bricks form the green playing area and white field markings.'},
 {name:'Goalposts',start:54,end:74,description:'Twenty yellow components form the two goalposts. Each is assembled from the original CAD brick instances.'},
 {name:'Separate tile',start:74,end:75,description:'The original CAD file also contains a gold-colored 1×1 flat tile beside the field. Its exported position is retained.'}
];
const expected=[1,2,...Array.from({length:52},(_,i)=>i+4),...Array.from({length:10},(_,i)=>i+57),...Array.from({length:10},(_,i)=>i+68),3];
const total=75;const ease=t=>t*t*(3-2*t);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let T,GLTFLoader,renderer,scene,camera,assembly,parts=[],fitBounds,observer,raf=0,visible=true;
let renderWidth=0,renderHeight=0;
let target=0,current=0,playing=false,ready=false,loading=false,lastFrame=0,scrollIntent=null,yaw=.68,manual=false,dirty=true,lastUI='';
const buttons=['lg-play','lg-restart','lg-prev','lg-next','lg-left','lg-right','lg-reset'];
const stages=phases.map((p,i)=>{
 const b=document.createElement('button');b.type='button';b.className='lg-part';b.disabled=true;b.setAttribute('aria-pressed','false');
 const n=document.createElement('span');n.className='lg-num';n.textContent=String(i+1).padStart(2,'0');
 const title=document.createElement('span');title.textContent=p.name;
 const count=document.createElement('span');count.className='lg-stage-count';count.textContent=(p.end-p.start)+' PCS';
 b.append(n,title,count);b.addEventListener('click',()=>{stop();setTarget(p.end,true);});$('lg-stages').append(b);return b;
});
function syncScroll(value){const max=stage.scrollHeight-stage.clientHeight;if(max>0){scrollIntent=value/total*max;stage.scrollTop=scrollIntent;}}
function setTarget(value,sync){target=clamp(value,0,total);slider.value=String(target);if(sync)syncScroll(target);dirty=true;requestRender();}
function stop(){playing=false;$('lg-play').textContent='Play build';}
function phaseIndex(value){return Math.min(phases.length-1,phases.findIndex(p=>value<p.end)===-1?phases.length-1:phases.findIndex(p=>value<p.end));}
function displayUI(){
 const placed=Math.min(total,Math.floor(current+1e-5));const idx=Math.min(total-1,placed);
 const phase=phaseIndex(current);const key=[placed,phase,current>=total-.001].join('|');if(key===lastUI)return;lastUI=key;
 $('lg-count').textContent=String(placed).padStart(2,'0');
 $('lg-percent').textContent=Math.round(current/total*100)+'%';
 $('lg-stage-state').textContent=current>=total-.001?'ASSEMBLY COMPLETE':current<=.001?'READY TO BUILD':phases[phase].name.toUpperCase();
 $('lg-detail-id').textContent='STAGE '+String(phase+1).padStart(2,'0')+' / 05';
 $('lg-name').textContent=phases[phase].name;$('lg-description').textContent=phases[phase].description;
 const part=parts[idx];
 if(part){$('lg-piece').textContent=part.label;$('lg-appearance').textContent=part.appearance;}
 $('lg-purpose').textContent=placed+' / '+total+' PIECES PLACED';
 stages.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===phase)));
 $('lg-prev').disabled=target<=.0001;$('lg-next').disabled=target>=total-.0001;
}
function fitCamera(){
 if(!renderer||!fitBounds)return;
 const width=Math.max(1,viewport.clientWidth),height=Math.max(1,viewport.clientHeight),aspect=width/height;
 if(width!==renderWidth||height!==renderHeight){renderer.setSize(width,height,false);renderWidth=width;renderHeight=height;}
 const box=fitBounds;
 const centre=box.getCenter(new T.Vector3());
 const angle=manual?yaw:.68+.42*ease(current/total);
 const dist=23;
 camera.position.set(centre.x+Math.sin(angle)*dist,centre.y+dist*.73,centre.z+Math.cos(angle)*dist);
 camera.lookAt(centre);camera.updateMatrixWorld(true);
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const p=new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
  xmin=Math.min(xmin,p.x);xmax=Math.max(xmax,p.x);ymin=Math.min(ymin,p.y);ymax=Math.max(ymax,p.y);
 }
 const cx=(xmin+xmax)/2,cy=(ymin+ymax)/2;
 const h=Math.max((ymax-ymin)*1.17,(xmax-xmin)*1.15/aspect);
 camera.left=cx-h*aspect/2;camera.right=cx+h*aspect/2;camera.bottom=cy-h/2;camera.top=cy+h/2;camera.updateProjectionMatrix();
}
function updateAssembly(){
 for(let i=0;i<parts.length;i++){
  const p=parts[i],t=clamp(current-i);
  p.object.visible=t>0;
  p.object.position.copy(p.final);
  p.object.position.z+=(1-ease(t))*(i<2?.042:.047);
 }
 displayUI();
}
function requestRender(){if(!raf&&ready&&visible&&!document.hidden)raf=requestAnimationFrame(render);}
function render(now){
 raf=0;if(!ready||!visible||document.hidden){lastFrame=0;return;}
 const dt=lastFrame?Math.min(.06,(now-lastFrame)/1000):.016;lastFrame=now;
 if(playing){setTarget(target+dt*5.2,true);if(target>=total){stop();}}
 const before=current;current=reduced?target:current+(target-current)*(1-Math.exp(-dt*16));
 if(Math.abs(target-current)<.002)current=target;
 if(dirty||current!==before){updateAssembly();fitCamera();renderer.render(scene,camera);dirty=false;}
 if(playing||Math.abs(target-current)>.001)requestRender();else lastFrame=0;
}
stage.addEventListener('scroll',()=>{
 if(!ready)return;const max=stage.scrollHeight-stage.clientHeight;if(max<=0)return;
 if(scrollIntent!==null&&Math.abs(stage.scrollTop-scrollIntent)<=2){scrollIntent=null;return;}
 scrollIntent=null;stop();setTarget(stage.scrollTop/max*total,false);
},{passive:true});
slider.addEventListener('input',()=>{stop();setTarget(Number(slider.value),true);});
$('lg-play').addEventListener('click',()=>{if(!ready)return;if(playing){stop();return;}if(target>=total-.001)setTarget(0,true);playing=true;$('lg-play').textContent='Pause build';requestRender();});
$('lg-restart').addEventListener('click',()=>{stop();setTarget(0,true);});
$('lg-prev').addEventListener('click',()=>{stop();setTarget(Math.ceil(target)-1,true);});
$('lg-next').addEventListener('click',()=>{stop();setTarget(Math.floor(target)+1,true);});
function rotate(delta){if(!manual){yaw=.68+.42*ease(current/total);manual=true;}yaw+=delta;dirty=true;requestRender();}
$('lg-left').addEventListener('click',()=>rotate(-Math.PI/8));
$('lg-right').addEventListener('click',()=>rotate(Math.PI/8));
$('lg-reset').addEventListener('click',()=>{manual=false;yaw=.68;dirty=true;requestRender();});
stage.addEventListener('keydown',e=>{
 if(!ready||e.target!==stage)return;
 const offsets={ArrowUp:-1,ArrowDown:1,PageUp:-10,PageDown:10};
 if(e.key in offsets){e.preventDefault();stop();setTarget(target+offsets[e.key],true);}
 else if(e.key==='Home'||e.key==='End'){e.preventDefault();stop();setTarget(e.key==='Home'?0:total,true);}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();lastFrame=0;}else{dirty=true;requestRender();}});
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
 visible=entries[0].isIntersecting;if(visible){if(!ready&&!loading)loadPublished();dirty=true;requestRender();}else{stop();lastFrame=0;}
},{rootMargin:'250px 0px'}).observe(root);else loadPublished();
async function unpack(buffer){
 const bytes=new Uint8Array(buffer);
 if(bytes[0]===0x1f&&bytes[1]===0x8b){
  if(typeof DecompressionStream==='function')return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const {gunzipSync}=await import('https://esm.sh/fflate@0.8.2');const out=gunzipSync(bytes);return out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength);
 }
 return buffer;
}
async function loadPublished(){
 loading=true;$('lg-load-status').textContent='Loading original Fusion 360 CAD assembly…';
 try{
  const response=await fetch(new URL('../assets/models/lego-football-field.glb.gz',location.href));
  if(!response.ok)throw new Error('Model file unavailable ('+response.status+')');
  await start(await response.arrayBuffer());
 }catch(err){showError(err);}
 finally{loading=false;}
}
function showError(err){
 console.warn('LEGO CAD viewer:',err);$('lg-load-status').textContent='CAD model unavailable. Select the converted GLB or GLB.GZ file to preview it here.';$('lg-preview-label').hidden=false;
}
$('lg-local-file').addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file||ready||loading)return;
 loading=true;$('lg-load-status').textContent='Opening CAD model…';
 try{await start(await file.arrayBuffer());}catch(err){showError(err);}finally{loading=false;}
});
async function start(buffer){
 const raw=await unpack(buffer);
 if(new DataView(raw).getUint32(0,true)!==0x46546c67)throw new Error('Not a GLB file');
 [T,{GLTFLoader}]=await Promise.all([import('https://esm.sh/three@0.159.0'),import('https://esm.sh/three@0.159.0/examples/jsm/loaders/GLTFLoader.js')]);
 const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(raw,'',resolve,reject));
 const nodes=gltf.parser.json.nodes||[];
 if(nodes.length!==78||nodes[0]?.name!=='Assembly v20')throw new Error('Unexpected CAD assembly');
 // glTF node indices map directly to the original STEP assembly occurrences.
 const objects=new Map();
 gltf.scene.traverse(o=>{const a=gltf.parser.associations.get(o);if(Number.isInteger(a?.nodes))objects.set(a.nodes,o);});
 if(expected.length!==75||new Set(expected).size!==75||expected.some(i=>!objects.has(i)||!nodes[i]?.extras?.appearance))throw new Error('Missing individual CAD pieces or instance colors');
 const goalIndices=expected.slice(54,74);
 gltf.scene.updateMatrixWorld(true);
 goalIndices.sort((a,b)=>{const aPos=objects.get(a).getWorldPosition(new T.Vector3()),bPos=objects.get(b).getWorldPosition(new T.Vector3());return aPos.z-bPos.z||a-b;});
 const order=[...expected.slice(0,54),...goalIndices,3];
 parts=order.map(i=>({object:objects.get(i),final:objects.get(i).position.clone(),label:nodes[i].name.replace(/ v\d+:\d+$/i,'').replace('Lego','LEGO'),appearance:nodes[i].extras.appearance}));
 // Rotate the Z-up CAD export to a Y-up presentation without altering relative geometry.
 scene=new T.Scene();assembly=new T.Group();assembly.add(gltf.scene);gltf.scene.rotation.x=-Math.PI/2;
 scene.add(assembly);assembly.updateMatrixWorld(true);
 let box=new T.Box3().setFromObject(assembly);
 const size=box.getSize(new T.Vector3());assembly.scale.setScalar(10/Math.max(size.x,size.y,size.z));assembly.updateMatrixWorld(true);
 box.setFromObject(assembly);const centre=box.getCenter(new T.Vector3());
 assembly.position.set(-centre.x,-box.min.y,-centre.z);assembly.updateMatrixWorld(true);
 box.setFromObject(assembly);fitBounds=box.clone();fitBounds.max.y+=1.55;
 const grid=new T.GridHelper(16,32,0x46533c,0x283326);grid.position.y=-.035;grid.material.transparent=true;grid.material.opacity=.43;scene.add(grid);
 scene.add(new T.HemisphereLight(0xffffff,0x777777,1.35));
 const key=new T.DirectionalLight(0xffffff,1.5);key.position.set(6,10,4);scene.add(key);
 const fill=new T.DirectionalLight(0xffffff,.65);fill.position.set(-5,4,-6);scene.add(fill);
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.setClearColor(0x10130f,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;
 camera=new T.OrthographicCamera(-8,8,6,-6,.1,100);
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','Drag horizontally to rotate the assembled football field');viewport.append(canvas);
 let pointer=null,startX=0,startY=0,lastX=0,drag=false;
 canvas.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;startX=lastX=e.clientX;startY=e.clientY;drag=false;});
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer)return;
  if(!drag){const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(dy))return;drag=true;lastX=startX;canvas.classList.add('is-dragging');try{canvas.setPointerCapture(pointer);}catch(_){}}
  rotate((e.clientX-lastX)*.009);lastX=e.clientX;
 });
 function release(e){if(e.pointerId===pointer){pointer=null;drag=false;canvas.classList.remove('is-dragging');}}
 for(const type of ['pointerup','pointercancel','lostpointercapture','pointerleave'])canvas.addEventListener(type,release);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;stop();$('lg-fallback').hidden=false;$('lg-load-status').textContent='Graphics context lost. Reload the page to restart the viewer.';});
 $('lg-fallback').hidden=true;root.classList.add('is-ready');ready=true;
 slider.disabled=false;buttons.forEach(id=>$(id).disabled=false);stages.forEach(b=>b.disabled=false);
 if('ResizeObserver' in window){observer=new ResizeObserver(()=>{dirty=true;requestRender();});observer.observe(viewport);}else window.addEventListener('resize',()=>{dirty=true;requestRender();});
 updateAssembly();fitCamera();renderer.render(scene,camera);requestRender();
}
})();