const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
const pass=(fs,u)=>new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+fs});
const U=()=>({value:null});
const mB=pass('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(a,u+p*(vec2(mod(float(i),2.),floor(float(i)/2.))*2.-1.)).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.5,l),1.);}',{a:U(),p:{value:new THREE.Vector2()}});
const mG=pass('uniform sampler2D a;uniform vec2 d;void main(){vec4 c=texture2D(a,u)*.227;c+=(texture2D(a,u+d*1.385)+texture2D(a,u-d*1.385))*.316;c+=(texture2D(a,u+d*3.231)+texture2D(a,u-d*3.231))*.0703;gl_FragColor=c;}',{a:U(),d:{value:new THREE.Vector2()}});
const mF=pass(`uniform sampler2D a,z,b1,b2;uniform vec2 px;uniform float dof,fd,rg,asp;
float D(vec2 p){float d=texture2D(z,p).x;return 4.*140./(140.-d*136.);}
float coc(vec2 p){float d=D(p)-fd;return clamp((abs(d)-rg)/(d>0.?15.:10.),0.,1.)*dof;}
void main(){float k=coc(u);vec3 c=texture2D(a,u).rgb;if(k>.03){float w=1.;for(int i=1;i<28;i++){float r=sqrt(float(i)/28.),an=float(i)*2.39996;vec2 q=u+vec2(cos(an),sin(an))*r*k*px*7.5;float s=coc(q);s=max(s,.02);vec3 t=min(texture2D(a,q).rgb,vec3(5.));c+=t*s;w+=s;}c/=w;}
c+=texture2D(b1,u).rgb*.42+texture2D(b2,u).rgb*.55;c*=.92;
c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c=mix(c*vec3(.93,.96,1.10),c*vec3(1.05,1.,.93),smoothstep(.05,.6,l));
c=pow(clamp(c,0.,1.),vec3(1./2.2));vec2 v=(u-.5)*vec2(min(asp,1.4),1.);c*=1.-.62*smoothstep(.35,.95,length(v));gl_FragColor=vec4(c,1.);}`,{a:U(),z:U(),b1:U(),b2:U(),px:{value:new THREE.Vector2()},dof:{value:1},fd:{value:30},rg:{value:5},asp:{value:1}});
