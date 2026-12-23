b=open('src/part_build.js',encoding='utf-8').read();p=open('src/part_post.js',encoding='utf-8').read()
setup='''
function setup(lounge){
const sH=THREE.Color.prototype.setHex;THREE.Color.prototype.setHex=function(h){sH.call(this,h);return this.convertSRGBToLinear()};
V=(x,y,z)=>new THREE.Vector3(x,y,z);
CUT.p.value=new THREE.Vector4(0,0,1,0);CUT.d.value=new THREE.Vector3(0,1,1.4);PEEK.value=new THREE.Vector4();PEEK.cam.value=new THREE.Vector3();THREE.Material.prototype.onBeforeCompile=function(s){api.addCut(s,this)};THREE.Material.prototype.customProgramCacheKey=function(){return(this.userData.noCut?'n':'c')+(this.userData.peek?'p':'')+(this.userData.lob?'t':'')+this.onBeforeCompile.toString()};
R=new THREE.WebGLRenderer({canvas:document.getElementById('v3'),powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
LOB=new THREE.Group();ARN=new THREE.Group();DYN=new THREE.Group();cam=new THREE.PerspectiveCamera(28,1,4,260);
'''
def r(a,b):
    global p
    assert p.count(a)==1,a
    p=p.replace(a,b)
r('uniform float dof,fd,rg,asp;','uniform float dof,fd,rg,asp,dk,fr,nr;');r('return 4.*140./(140.-d*136.);','return nr*fr/(fr-d*(fr-nr));');r('gl_FragColor=vec4(c,1.);}`','gl_FragColor=vec4(c*(1.-dk),1.);}`');r('asp:{value:1}','asp:{value:1},dk:{value:0},fr:{value:260},nr:{value:4}')
open('game/view3d.js','w',encoding='utf-8',newline='\n').write(open('src/head.js',encoding='utf-8').read()+setup+b+open('src/mid.js',encoding='utf-8').read()+'\n// ---------- post: bloom, tilt-shift blur, grade\n'+p+open('src/tail.js',encoding='utf-8').read())
