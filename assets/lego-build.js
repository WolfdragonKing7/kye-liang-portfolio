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
let renderer,camera,parts=[],fitBounds,observer,raf=0,visible=true;
let attempted=false;
let target=0,current=0,playing=false,ready=false,loading=false,lastFrame=0,scrollIntent=null,yaw=.68,manual=false,dirty=true,lastUI='';
const buttons=['lg-play','lg-restart','lg-prev','lg-next','lg-left','lg-right','lg-reset'];
const stages=phases.map((p,i)=>{
 const b=document.createElement('button');b.type='button';b.className='lg-part';b.disabled=true;b.setAttribute('aria-pressed','false');
 const n=document.createElement('span');n.className='lg-num';n.textContent=String(i+1).padStart(2,'0');
 const title=document.createElement('span');title.textContent=p.name;
 const count=document.createElement('span');count.className='lg-stage-count';count.textContent=(p.end-p.start)+' PCS';
 b.append(n,title,count);b.addEventListener('click',()=>{stop();setTarget(p.end,true);});$('lg-stages').append(b);return b;
});
// Snap the last brick to its exact final position even when scroll offsets
// are rounded to device pixels.
function scrollProgress(top,max){
 if(max<=0)return 0;
 const edge=Math.max(2,Math.ceil(max/total)+1);
 if(top<=2)return 0;
 if(max-top<=edge)return total;
 return clamp(top/max*total,0,total);
}
function syncScroll(value){const max=stage.scrollHeight-stage.clientHeight;if(max>0){scrollIntent=value/total*max;stage.scrollTop=scrollIntent;scrollIntent=stage.scrollTop;}}
function setTarget(value,sync){target=clamp(value,0,total);slider.value=String(target);if(sync)syncScroll(target);dirty=true;requestRender();}
function stop(){playing=false;$('lg-play').textContent='Play build';}
function phaseIndex(value){return Math.min(phases.length-1,phases.findIndex(p=>value<p.end)===-1?phases.length-1:phases.findIndex(p=>value<p.end));}
function displayUI(){
 const placed=Math.min(total,Math.floor(current+1e-5));const idx=Math.min(total-1,placed);
 const percent=placed===total?100:Math.min(99,Math.round(current/total*100));
 const phase=phaseIndex(current);const key=[placed,phase,percent,placed===total].join('|');if(key===lastUI)return;lastUI=key;
 $('lg-count').textContent=String(placed).padStart(2,'0');
 $('lg-percent').textContent=percent+'%';
 $('lg-stage-state').textContent=current>=total-.001?'ASSEMBLY COMPLETE':current<=.001?'READY TO BUILD':phases[phase].name.toUpperCase();
 $('lg-detail-id').textContent='STAGE '+String(phase+1).padStart(2,'0')+' / 05';
 $('lg-name').textContent=phases[phase].name;$('lg-description').textContent=phases[phase].description;
 const part=parts[idx];
 if(part){$('lg-piece').textContent=part.label;$('lg-appearance').textContent=part.appearance;}
 $('lg-purpose').textContent=placed+' / '+total+' PIECES PLACED';
 stages.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===phase)));
 $('lg-prev').disabled=target<=.0001;$('lg-next').disabled=target>=total-.0001;
}
// Native WebGL viewer: preserve original indexed CAD triangles, colors and node transforms.
const ident=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){
 const c=new Array(16).fill(0);
 for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)c[col*4+row]+=a[k*4+row]*b[col*4+k];
 return c;
}
function transform(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];}
function nodeMatrix(n){
 if(n.matrix)return n.matrix.slice();
 const [x,y,z,w]=n.rotation||[0,0,0,1],[a,b,c]=n.scale||[1,1,1],[tx,ty,tz]=n.translation||[0,0,0];
 return [(1-2*(y*y+z*z))*a,2*(x*y+w*z)*a,2*(x*z-w*y)*a,0,2*(x*y-w*z)*b,(1-2*(x*x+z*z))*b,2*(y*z+w*x)*b,0,2*(x*z+w*y)*c,2*(y*z-w*x)*c,(1-2*(x*x+y*y))*c,0,tx,ty,tz,1];
}
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
function viewMatrix(angle){
 const back=unit([Math.sin(angle),.73,Math.cos(angle)]),right=unit(cross([0,1,0],back)),up=cross(back,right),eye=back.map(x=>x*25);
 return [right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,eye),-dot(up,eye),-dot(back,eye),1];
}
function corners(min,max,fn){for(const x of [min[0],max[0]])for(const y of [min[1],max[1]])for(const z of [min[2],max[2]])fn([x,y,z]);}
function orthographic(l,r,b,t,n,f){return [2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1];}
function fitCamera(){
 if(!renderer||!fitBounds)return;
 const width=Math.max(1,viewport.clientWidth),height=Math.max(1,viewport.clientHeight);
 renderer.setSize(width,height);
 const angle=manual?yaw:.68+.42*ease(current/total),view=viewMatrix(angle);
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
 corners(fitBounds.min,fitBounds.max,p=>{const v=transform(view,p);xmin=Math.min(xmin,v[0]);xmax=Math.max(xmax,v[0]);ymin=Math.min(ymin,v[1]);ymax=Math.max(ymax,v[1]);});
 const aspect=width/height,cx=(xmin+xmax)/2,cy=(ymin+ymax)/2,h=Math.max((ymax-ymin)*1.17,(xmax-xmin)*1.15/aspect);
 camera=mul(orthographic(cx-h*aspect/2,cx+h*aspect/2,cy-h/2,cy+h/2,.1,100),view);
}
function updateAssembly(){
 for(let i=0;i<parts.length;i++){const p=parts[i],t=clamp(current-i);p.visible=t>0;p.model=p.final.slice();p.model[13]+=(1-ease(t))*1.38;}
 displayUI();
}
function parseCAD(raw){
 const v=new DataView(raw);
 if(raw.byteLength<28||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==raw.byteLength)throw new Error('Invalid GLB header');
 const n=v.getUint32(12,true);
 if(v.getUint32(16,true)!==0x4e4f534a||20+n+8>raw.byteLength)throw new Error('Invalid GLB metadata');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,n)).trim()),bin=28+n;
 if(v.getUint32(24+n,true)!==0x004e4942||bin+v.getUint32(20+n,true)>raw.byteLength)throw new Error('Invalid GLB geometry buffer');
 const nodes=j.nodes||[];
 if(nodes.length!==78||nodes[0]?.name!=='Assembly v20')throw new Error('This file is not the original 75-piece LEGO football field');
 function accessor(i){
  const a=j.accessors[i],bv=j.bufferViews[a.bufferView],size=a.type==='VEC3'?3:a.type==='SCALAR'?1:0,C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
  if(!size||!C||bv.buffer!==0||a.sparse)throw new Error('Unsupported CAD accessor');
  const off=(bv.byteOffset||0)+(a.byteOffset||0),step=size*C.BYTES_PER_ELEMENT,len=a.count*step;
  if((bv.byteStride&&bv.byteStride!==step)||off%C.BYTES_PER_ELEMENT||len+(a.byteOffset||0)>bv.byteLength||bin+off+len>raw.byteLength)throw new Error('Invalid CAD geometry layout');
  return new C(raw,bin+off,a.count*size);
 }
 const world=new Map();
 function visit(i,parent){const m=mul(parent,nodeMatrix(nodes[i]));world.set(i,m);for(const child of nodes[i].children||[])visit(child,m);}
 for(const i of j.scenes[j.scene||0].nodes)visit(i,ident());
 if(expected.length!==75||new Set(expected).size!==75||expected.some(i=>!world.has(i)||!nodes[i].extras?.appearance||!Number.isInteger(nodes[i].mesh)))throw new Error('Missing original CAD component or instance color');
 const axis=[1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const i of expected){
  const m=mul(axis,world.get(i));
  for(const p of j.meshes[nodes[i].mesh].primitives){const a=j.accessors[p.attributes.POSITION];corners(a.min,a.max,point=>{const q=transform(m,point);for(let k=0;k<3;k++){min[k]=Math.min(min[k],q[k]);max[k]=Math.max(max[k],q[k]);}});}
 }
 const scale=10/Math.max(...max.map((x,i)=>x-min[i]));
 if(!Number.isFinite(scale)||scale<=0)throw new Error('Invalid CAD dimensions');
 const normalization=[scale,0,0,0,0,scale,0,0,0,0,scale,0,-(min[0]+max[0])*scale/2,-min[1]*scale,-(min[2]+max[2])*scale/2,1];
 const goals=expected.slice(54,74).sort((a,b)=>world.get(a)[14]-world.get(b)[14]||a-b);
 const order=[...expected.slice(0,54),...goals,3];
 const data=order.map(i=>{const final=mul(normalization,mul(axis,world.get(i)));return {mesh:nodes[i].mesh,final,model:final.slice(),visible:false,label:nodes[i].name.replace(/ v\d+:\d+$/i,'').replace('Lego','LEGO'),appearance:nodes[i].extras.appearance};});
 const bounds={min:transform(normalization,min),max:transform(normalization,max)};bounds.max[1]+=1.5;
 return {j,accessor,data,bounds};
}
function createRenderer(cad){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'})||canvas.getContext('experimental-webgl',{alpha:true,antialias:true});
 if(!gl)throw new Error('WebGL is disabled or unavailable on this device');
 const uint32=gl.getExtension('OES_element_index_uint');
 const vs='attribute vec3 aPosition;attribute vec3 aNormal;uniform mat4 uVP;uniform mat4 uModel;varying vec3 vNormal;void main(){vNormal=mat3(uModel)*aNormal;gl_Position=uVP*uModel*vec4(aPosition,1.0);}';
 const fs='precision mediump float;varying vec3 vNormal;uniform vec3 uColor;void main(){vec3 n=normalize(vNormal);float light=.45+.49*max(dot(n,normalize(vec3(.55,.85,.42))),0.0)+.19*max(dot(n,normalize(vec3(-.6,.45,-.7))),0.0);vec3 c=clamp(uColor*light,0.0,1.0);gl_FragColor=vec4(pow(c,vec3(1.0/2.2)),1.0);}';
 function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error('Graphics shader: '+gl.getShaderInfoLog(sh));return sh;}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Graphics program: '+gl.getProgramInfoLog(program));
 const posLoc=gl.getAttribLocation(program,'aPosition'),normalLoc=gl.getAttribLocation(program,'aNormal'),vpLoc=gl.getUniformLocation(program,'uVP'),modelLoc=gl.getUniformLocation(program,'uModel'),colorLoc=gl.getUniformLocation(program,'uColor');
 function buffer(target,data){const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);return b;}
 const meshes=cad.j.meshes.map(m=>m.primitives.map(p=>{
  if(p.mode!==undefined&&p.mode!==4)throw new Error('Unsupported CAD primitive');
  let pos=cad.accessor(p.attributes.POSITION),normal=cad.accessor(p.attributes.NORMAL),index=cad.accessor(p.indices);
  const count=index.length;let indexType=index instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;
  if(index instanceof Uint32Array&&!uint32){const vp=new Float32Array(count*3),vn=new Float32Array(count*3);for(let i=0;i<count;i++){const off=index[i]*3;vp.set(pos.subarray(off,off+3),i*3);vn.set(normal.subarray(off,off+3),i*3);}pos=vp;normal=vn;index=null;}
  const color=cad.j.materials[p.material]?.pbrMetallicRoughness?.baseColorFactor?.slice(0,3)||[.65,.65,.65];
  return {pos:buffer(gl.ARRAY_BUFFER,pos),normal:buffer(gl.ARRAY_BUFFER,normal),index:index?buffer(gl.ELEMENT_ARRAY_BUFFER,index):null,indexType,count,color};
 }));
 gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(program);gl.enableVertexAttribArray(posLoc);gl.enableVertexAttribArray(normalLoc);
 function setSize(w,h){const ratio=Math.min(window.devicePixelRatio||1,1.75),pw=Math.max(1,Math.round(w*ratio)),ph=Math.max(1,Math.round(h*ratio));if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}gl.viewport(0,0,pw,ph);}
 function render(){
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniformMatrix4fv(vpLoc,false,new Float32Array(camera));
  for(const part of parts){if(!part.visible)continue;gl.uniformMatrix4fv(modelLoc,false,new Float32Array(part.model));for(const p of meshes[part.mesh]){gl.uniform3fv(colorLoc,p.color);gl.bindBuffer(gl.ARRAY_BUFFER,p.pos);gl.vertexAttribPointer(posLoc,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,p.normal);gl.vertexAttribPointer(normalLoc,3,gl.FLOAT,false,0,0);if(p.index){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.index);gl.drawElements(gl.TRIANGLES,p.count,p.indexType,0);}else gl.drawArrays(gl.TRIANGLES,0,p.count);}}
 }
 return {domElement:canvas,setSize,render};
}
function requestRender(){if(!raf&&ready&&visible&&!document.hidden)raf=requestAnimationFrame(render);}
function render(now){
 raf=0;if(!ready||!visible||document.hidden){lastFrame=0;return;}
 const dt=lastFrame?Math.min(.06,(now-lastFrame)/1000):.016;lastFrame=now;
 if(playing){setTarget(target+dt*5.2,true);if(target>=total){stop();}}
 const before=current;current=reduced?target:current+(target-current)*(1-Math.exp(-dt*16));
 if(Math.abs(target-current)<.002)current=target;
 if(dirty||current!==before){updateAssembly();fitCamera();renderer.render();dirty=false;}
 if(playing||Math.abs(target-current)>.001)requestRender();else lastFrame=0;
}
stage.addEventListener('scroll',()=>{
 if(!ready)return;const max=stage.scrollHeight-stage.clientHeight;if(max<=0)return;
 if(scrollIntent!==null&&Math.abs(stage.scrollTop-scrollIntent)<=2){scrollIntent=null;return;}
 scrollIntent=null;stop();setTarget(scrollProgress(stage.scrollTop,max),false);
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
 visible=entries[0].isIntersecting;if(visible){if(!ready&&!loading&&!attempted){attempted=true;loadPublished();}dirty=true;requestRender();}else{stop();lastFrame=0;}
},{rootMargin:'250px 0px'}).observe(root);else loadPublished();
async function unpack(buffer){
 const bytes=new Uint8Array(buffer);
 if(bytes[0]===0x1f&&bytes[1]===0x8b){
  if(typeof DecompressionStream==='function')return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  throw new Error('This browser cannot decompress .gz files. Use an uncompressed .glb file.');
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
 console.warn('LEGO CAD viewer:',err);$('lg-load-status').textContent='Unable to load CAD: '+(err?.message||String(err))+' — select the converted GLB or GLB.GZ to retry.';$('lg-preview-label').hidden=false;
}
$('lg-local-file').addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file||ready||loading)return;
 loading=true;$('lg-load-status').textContent='Opening CAD model…';
 try{await start(await file.arrayBuffer());}catch(err){showError(err);}finally{loading=false;}
});
async function start(buffer){
 const raw=await unpack(buffer),cad=parseCAD(raw);
 parts=cad.data;fitBounds=cad.bounds;renderer=createRenderer(cad);
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','Drag horizontally to rotate the original LEGO football field');viewport.append(canvas);
 let pointer=null,startX=0,startY=0,lastX=0,drag=false;
 canvas.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;startX=lastX=e.clientX;startY=e.clientY;drag=false;});
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer)return;
  if(!drag){const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(dy))return;drag=true;lastX=startX;canvas.classList.add('is-dragging');try{canvas.setPointerCapture(pointer);}catch(_){}}
  rotate((e.clientX-lastX)*.009);lastX=e.clientX;
 });
 function release(e){if(e.pointerId===pointer){pointer=null;drag=false;canvas.classList.remove('is-dragging');}}
 for(const type of ['pointerup','pointercancel','lostpointercapture','pointerleave'])canvas.addEventListener(type,release);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;stop();canvas.remove();root.classList.remove('is-ready');$('lg-fallback').hidden=false;$('lg-load-status').textContent='Graphics context lost. Reload the page to restart the viewer.';});
 $('lg-fallback').hidden=true;root.classList.add('is-ready');ready=true;
 slider.disabled=false;buttons.forEach(id=>$(id).disabled=false);stages.forEach(b=>b.disabled=false);
 if('ResizeObserver' in window){observer=new ResizeObserver(()=>{dirty=true;requestRender();});observer.observe(viewport);}else window.addEventListener('resize',()=>{dirty=true;requestRender();});
 updateAssembly();fitCamera();renderer.render();requestRender();
}
})();