import * as T from './three.mjs'
let renderer,scene,cam,root,last,gem
const metal=0xf9b543,trim=0xffdf83,iron=0x30374e,slate=0x65718a,oak=0x803f28
function init(){
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{renderer=software()}
 renderer.setSize(1080,1080,false)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 scene=new T.Scene()
 cam=new T.OrthographicCamera(-3,3,3,-3,.1,40)
 cam.position.set(0,5.7,13);cam.lookAt(0,2.28,0)
 scene.add(new T.HemisphereLight(0xfff6e1,0x9882ab,1.65))
 const sun=new T.DirectionalLight(0xffead1,2.55)
 sun.position.set(-5,9,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 sun.shadow.normalBias=.025;scene.add(sun)
 const rim=new T.DirectionalLight(0xa3deff,2.8);rim.position.set(3,4,-5);scene.add(rim)
}
function build(key,mode){
 if(root){scene.remove(root);root.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})}
 root=new T.Group();scene.add(root)
 const [paint,light]=({ember:[0xaf3020,0xff8c1b],frost:[0x187da8,0x56ebff],magic:[0x6632a4,0xe07aff]})[mode]
 function mesh(geo,color,x,y,z,parent=root){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:color===metal?.32:.68,metalness:color===metal?.42:.05,flatShading:true}))
 m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 const ring=(y,b,t,h,c,n=8)=>mesh(new T.CylinderGeometry(t,b,h,n),c,0,y,0)
 const box=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z)
 function glow(m){m.material.emissive.setHex(light);m.material.emissiveIntensity=.65;return m}
 function jewel(x,y,z,r){return glow(mesh(new T.OctahedronGeometry(r),light,x,y,z))}
 function studs(y,r,n){for(let i=0;i<n;i++){let a=i*2*Math.PI/n;mesh(new T.DodecahedronGeometry(.092),trim,r*Math.cos(a),y,r*Math.sin(a))}}
 ring(.08,1.93,2,.16,iron,12);ring(.22,2,1.96,.12,metal,12);ring(.34,1.96,1.83,.15,slate,12);ring(.43,1.78,1.78,.04,iron,12)
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box(1.59*Math.sin(a),.46,1.59*Math.cos(a),.13,.04,.27,metal).rotation.y=a}
 if(key==='tower'){
 ring(.75,1.42,1.2,.6,slate);ring(1.15,1.23,1.03,.35,iron);ring(1.39,1.38,1.38,.2,metal)
 studs(1.4,1.31,8)
 ring(1.62,1.23,1.12,.27,oak);ring(1.8,1,1.06,.14,trim)
 glow(ring(2.52,.76,.88,1.36,light,8))
 for(const x of [-1,1])for(const z of [-1,1]){
 const p=box(x*.75,2.5,z*.75,.24,1.78,.24,oak);p.rotation.z=x*.08
 box(x*.79,2.94,z*.77,.31,.18,.32,metal)
 }
 ring(3.26,1.42,1.39,.24,metal);ring(3.73,1.55,.49,.82,paint);ring(4.19,.59,.46,.15,metal)
 ring(4.39,.24,.18,.29,iron);gem=jewel(0,4.79,0,.34)
 for(let i=0;i<8;i++){const a=i*Math.PI/4;const beam=box(.925*Math.sin(a),3.74,.925*Math.cos(a),.095,.105,1.36,metal);beam.rotation.order='YXZ';beam.rotation.y=a;beam.rotation.x=.66}
 }else if(key==='flask'){
 ring(.7,.88,1.15,.34,metal,10);ring(1.28,1.15,1.51,.84,paint,10)
 glow(ring(2.06,1.51,1.45,.75,light,10));ring(2.78,1.45,.62,.72,paint,10)
 ring(3.25,.64,.64,.27,iron,10);ring(3.58,.68,.67,.45,metal,10);studs(3.58,.68,10)
 ring(3.94,.48,.55,.32,oak,10);ring(4.15,.58,.48,.12,trim,10)
 gem=jewel(0,4.65,0,.34)
 for(let i=0;i<5;i++){const a=i*Math.PI*.4;const band=box(1.46*Math.sin(a),2.04,1.46*Math.cos(a),.21,.93,.14,metal);band.rotation.y=a}
 }else{
 for(const side of [-1,1]){
 box(side*.53,.76,.14,.87,.57,1.2,iron);box(side*.53,1.25,0,.67,.58,.75,slate)
 box(side*.53,1.04,.12,.83,.14,.97,metal)
 mesh(new T.DodecahedronGeometry(.7),paint,side*1.31,2.79,0)
 box(side*1.55,2.21,0,.7,.32,.84,metal)
 mesh(new T.DodecahedronGeometry(.61),slate,side*1.57,1.73,.22)
 }
 ring(1.68,.84,1,.29,metal);ring(2.37,.94,1.33,1.11,slate);ring(2.98,1.26,.95,.21,iron)
 box(0,3.61,0,1.56,1.09,1.37,iron);ring(4.14,1.16,.78,.43,paint)
 ring(4.01,1.14,1.14,.13,metal)
 for(const side of [-1,1])glow(box(side*.32,3.64,.7,.43,.14,.09,light)).rotation.z=side*.15
 box(0,3.32,.69,.83,.27,.19,slate)
 gem=jewel(0,2.51,1.12,.39)
 }
}
export function modelFrame(key,mode,t,angle,pulse){
 if(!renderer)init()
 if(last!==key+mode){build(key,mode);last=key+mode}
 root.rotation.y=angle*Math.PI/180+t*.49
 gem.rotation.y=t*1.7;gem.material.emissiveIntensity=.52+.22*Math.sin(t*3)+pulse*.45
 cam.zoom=1+.025*Math.sin(t*1.4);cam.updateProjectionMatrix()
 renderer.render(scene,cam)
 return renderer.domElement
}
function software(){
 const domElement=document.createElement('canvas');domElement.width=domElement.height=1080
 const ctx=domElement.getContext('2d'),sun=new T.Vector3(-.5,.8,.6).normalize()
 return {domElement,shadowMap:{},setSize(){},render(scene,cam){
 scene.updateMatrixWorld();cam.updateMatrixWorld()
 const faces=[]
 root.traverse(m=>{
 if(!m.isMesh)return
 const a=m.geometry.attributes.position,idx=m.geometry.index,points=[]
 for(let i=0;i<a.count;i++)points.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld))
 for(let k=0;k<(idx?idx.count:a.count);k+=3){
 const v=[0,1,2].map(j=>points[idx?idx.getX(k+j):k+j]),normal=new T.Triangle(...v).getNormal(new T.Vector3())
 const p=v.map(q=>q.clone().project(cam))
 if((p[1].x-p[0].x)*(p[2].y-p[0].y)<=(p[2].x-p[0].x)*(p[1].y-p[0].y))continue
 const shade=m.material.color.clone().multiplyScalar(.32+.9*Math.max(0,normal.dot(sun))).add(m.material.emissive.clone().multiplyScalar(m.material.emissiveIntensity))
 faces.push({p,z:p.reduce((n,x)=>n+x.z,0),fill:shade.getStyle()})
 }
 })
 ctx.clearRect(0,0,1080,1080)
 for(const f of faces.sort((a,b)=>b.z-a.z)){
 ctx.beginPath();for(const v of f.p)ctx.lineTo(540+540*v.x,540-540*v.y)
 ctx.closePath();ctx.fillStyle=ctx.strokeStyle=f.fill;ctx.fill();ctx.lineWidth=.6;ctx.stroke()
 }
 }}
}
