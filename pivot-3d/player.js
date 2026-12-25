import * as THREE from 'three';
// Footballer: one skinned mesh (body/build.py) with every part painted in the shader from rest-pose coordinates,
// so collars, sleeve ends, hair lines and sock bands stay razor sharp at any distance.
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const steps=(f,n=64)=>{const d=new Uint8Array(n);for(let i=0;i<n;i++)d[i]=f((i+.5)/n*2-1);const t=new THREE.DataTexture(d,n,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t};
const gm=steps(d=>d<.12?104:255);
export const toon=(color,o={})=>new THREE.MeshToonMaterial({color,gradientMap:gm,...o});
export const makeTex=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
export const KIT={
  gs:{a:'#a01228',b:'#ffa30f',split:1,trim:'#a01228',shorts:'#f0ece6',shortTrim:'#a01228',sock:'#a01228',sockTrim:'#ffa30f',boot:'#f1f1ee',sole:'#d8232e',num:'#ffffff'},
  fcb:{a:'#1d1c26',b:'#1d1c26',split:0,trim:'#c9a24e',shorts:'#43279c',shortTrim:'#c9a24e',sock:'#1d1c26',sockTrim:'#43279c',boot:'#f0cdbd',sole:'#e0574a',num:'#d6b364'},
  gk:{a:'#8a95a3',b:'#8a95a3',split:0,trim:'#3d4654',shorts:'#76818f',shortTrim:'#3d4654',sock:'#8a95a3',sockTrim:'#3d4654',boot:'#f3e9a4',sole:'#2c2f38',num:'#1d222b',long:1,glove:'#f4efdd'},
  ref:{a:'#1f9fd4',b:'#1f9fd4',split:0,trim:'#16181c',shorts:'#1a1c22',shortTrim:'#1a1c22',sock:'#1f9fd4',sockTrim:'#16181c',boot:'#16181c',sole:'#33363d',num:'#16181c'},
};
const BODY={};
export async function loadBodies(){const L=new THREE.TextureLoader();for(const k of['a','b','bat']){const m=await(await fetch(`body/${k}.json`)).json(),b=await(await fetch(`body/${k}.bin`)).arrayBuffer();const g=new THREE.BufferGeometry(),T={f4:Float32Array,u2:Uint16Array,u4:Uint32Array};
  for(const[n,t,s,o,c]of m.attrs){const a=new T[t](b,o,c);n==='index'?g.setIndex(new THREE.BufferAttribute(a,1)):g.setAttribute(n,new THREE.BufferAttribute(a,s))}
  const J={};for(const n in m.joints)J[n]=m.joints[n].map(p=>V(...p));BODY[k]={g,m,J};if(k==='bat'){const t=await L.loadAsync('body/bat_face.png');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;BODY[k].face=t}}}
const C=c=>new THREE.Color(c),FRAG_HEAD=/*glsl*/`
varying vec3 vR,vNr;varying vec4 vP;uniform float uFace;uniform sampler2D uAtlas;uniform vec3 uIris;uniform vec3 uSkin,uHair,uA,uB,uTrim,uShort,uShortT,uSock,uSockT,uBoot,uSole,uGlove,uTip,uEye,uMouth;uniform vec4 uOpt;uniform sampler2D uNum;uniform vec4 uStyle;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fold(vec3 p){return n3(p)+.5*n3(p*2.1+3.7);}
`,FRAG_COL=/*glsl*/`
{int pid=int(vP.w+.5);vec3 r=vR;float arm=vP.x,leg=vP.y,ex=vP.z;vec3 c=uSkin;float sl=.88; // sleeve end
 vec2 e=vec2(abs(r.x)-uEye.x,r.y-uEye.y);
 if(pid==0){
   if(ex<-2.)discard;if(uOpt.x>.5){if(arm>1.90)c=uGlove;else if(arm>.13)discard;}
   if(ex>-.007)c=mix(uSkin,uHair,ex>.0?1.:.55);
   if(uFace>.5){float k=smoothstep(.10,.30,vNr.z)*step(ex,-.007)*smoothstep(1.535,1.56,r.y);c=mix(c,texture2D(uAtlas,vec2((r.x+.13)/.26,(r.y-1.53)/.26)).rgb,k);}
   else if(r.z>uEye.z-.03){ // face paint
     float bx=e.x/.022;float by=.0205-.0035*bx*bx+.0035*bx;float th=.0031*(1.-.55*clamp(bx,-1.,1.5));th*=smoothstep(-1.05,-.6,bx);if(abs(e.y-by)<th*.75&&bx<1.25)c=mix(uHair*.4,vec3(.02),.5);
     vec2 m=vec2(r.x,r.y-uMouth.y+.0125);float lw=.0245;float u=abs(m.x)/lw;if(u<1.){float top=.0062*(1.-u*u)*(1.-.25*exp(-u*u*60.)),bot=-.0078*(1.-u*u);if(m.y<top&&m.y>bot)c=uSkin*vec3(.80,.60,.58);if(abs(m.y-.0002)<.0011)c=uSkin*.38;}
     if(length(e*vec2(1.,1.5))<.0175&&e.y>-.004&&e.y<.012)c*=.86;
   }
   if(uStyle.y>0.&&ex<.0){float jaw=r.y-(uMouth.y+.004);float bl=step(jaw,.028*smoothstep(.02,.06,abs(r.x))+.006)*step(-.085,jaw)*step(uEye.z-.125,r.z);float mo=length(vec2(r.x/.03,(r.y-uMouth.y+.0125)/.0095));if(bl>.5&&mo>1.)c=mix(c,vec3(.035,.022,.018),uStyle.y);}
      if(leg>1.27&&leg<1.86)discard;if(leg>1.86&&r.y<.12)discard;
 }else if(pid==1){if(ex<.002)discard;c=uHair*(.86+.28*step(.5,n3(vec3(r.x*90.,r.y*14.,r.z*40.))));}
 else if(pid==2){c=ex<.20?vec3(.015):ex<.44?uIris*(ex>.38?.45:1.):vec3(.90,.88,.86);if(length(vNr.xy-vec2(-.13,.17))<.075&&ex<1.)c=vec3(1.);}
 else if(pid==9)c=vec3(.05,.025,.02);
 else if(pid==8){float w=.5+.5*sin(vNr.x*9.+ex*40.+arm*3.);c=mix(uHair,uTip,smoothstep(.0,.45,arm)*(.5+.5*ex)*smoothstep(-.045,.05,r.z-uEye.z+.10)*smoothstep(.03,.075,r.y-uEye.y));c*=mix(.80,1.,step(.30,ex))*mix(.90,1.04,step(.30,w));}
 else if(pid==3){if(ex<0.||arm>sl)discard;float s=r.x;c=uA;if(uOpt.y>.5){c=s<0.?uB:uA;if(arm>.24)c=s<0.?uA:uB;}
   float ct=ex;if(r.y>1.3&&ct<.022)c=uTrim;if(arm>sl-.05&&uOpt.x<.5)c=uTrim;
   if(gl_FrontFacing){float w=.17,yy=(r.y-1.06)/.42;if(r.z<.0&&abs(r.x)<w&&yy>0.&&yy<1.){vec4 t=texture2D(uNum,vec2(-r.x/w*.25+.25,yy));c=mix(c,t.rgb,t.a);}
     if(r.z>.0&&abs(r.x)<w&&yy>0.&&yy<1.){vec4 t=texture2D(uNum,vec2(r.x/w*.25+.75,yy));c=mix(c,t.rgb,t.a);}}}
 else if(pid==7){if(uOpt.x<.5||arm>1.96)discard;c=arm>1.86?uTrim:uA;}
 else if(pid==4){if(ex>-.0||leg>.905)discard;c=uShort;if(leg>.875)c=uShortT;if(abs(r.z-.005)<.012&&leg>.02&&abs(r.x)>.13)c=uShortT;}
 else if(pid==5){if(leg<1.17||leg>1.97)discard;c=uSock;if(leg<1.29&&leg>1.23)c=uSockT;}
 else if(pid==6){if(r.y>.118)discard;c=ex<.017?uSole:uBoot;if(ex>.02&&ex<.062&&r.z>.015&&r.z<.085&&fract((r.z+r.y*.55)*44.)<.34)c=uSole;if(ex>.017&&ex<.021)c*=.6;if(r.y>.108)c=uSole;}
 if(!gl_FrontFacing&&pid>2)c*=.42;
 diffuseColor.rgb=c;}
`,FRAG_N=/*glsl*/`
{int pid=int(vP.w+.5);if(pid==3||pid==4){vec3 p=pid==3?vR*vec3(8.,3.6,8.)+uStyle.w:vR*vec3(9.,3.6,9.)+uStyle.w;float e=.12;float a=fold(p);vec3 gr=vec3(fold(p+vec3(e,0,0))-a,fold(p+vec3(0,e,0))-a,fold(p+vec3(0,0,e))-a)/e;normal=normalize(normal-(viewMatrix*vec4(gr,0.)).xyz*.2);}}
`;
export class Player{
  constructor({kit,num='',name='',skin='#c98d62',hair='#1c1513',body='a',style='short',beard=0,tip='#fff',iris='#4a2c18',boot,h=1,seed=1}){
    const K=KIT[kit],B=this.B=BODY[body];this.g=new THREE.Group();this.h=h;this.K=K;
    const tex=makeTex(1024,1024,(x,w,hh)=>{x.fillStyle=K.num;x.textAlign='center';x.save();x.translate(256,hh*.21);x.font='900 74px Arc';x.scale(.62,1);x.fillText(name,0,0);x.restore();x.save();x.translate(256,hh*.66);x.scale(.70,1);x.font='900 400px Arc';x.fillText(num,0,0);x.restore();
      x.save();x.translate(768,hh*.40);x.scale(.66,1);x.font='900 200px Arc';if(kit!=='ref')x.fillText(num,0,0);x.restore();x.fillStyle=kit==='gs'?'#ffa30f':K.trim;x.beginPath();x.moveTo(836,hh*.165);x.lineTo(888,hh*.165);x.lineTo(888,hh*.21);x.quadraticCurveTo(884,hh*.235,862,hh*.25);x.quadraticCurveTo(840,hh*.235,836,hh*.21);x.fill()});
    const u={uSkin:C(skin),uHair:C(hair),uA:C(K.a),uB:C(K.b),uTrim:C(K.trim),uShort:C(K.shorts),uShortT:C(K.shortTrim),uSock:C(K.sock),uSockT:C(K.sockTrim),uBoot:C(boot||K.boot),uSole:C(K.sole),uGlove:C(K.glove||'#fff'),uTip:C(tip),uIris:C(iris),uFace:B.face?1:0,uAtlas:B.face||null,uEye:V(...B.m.eye),uMouth:V(...B.m.mouth),uOpt:new THREE.Vector4(K.long||0,K.split,0,0),uStyle:new THREE.Vector4({short:1,flat:1.5,afro:3.6,dread:1.6}[style],beard,0,seed*7.3),uNum:tex};
    const mk=(M,o)=>{const m=new M({side:THREE.DoubleSide,...o});m.onBeforeCompile=s=>{for(const k in u)s.uniforms[k]={value:u[k]};
      s.vertexShader='attribute vec3 rest;attribute vec4 prm;varying vec3 vR,vNr;varying vec4 vP;uniform vec4 uStyle;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=rest;vNr=normal;vP=prm;if(prm.w>.5&&prm.w<1.5)transformed+=normalize(normal)*(uStyle.x-1.)*.017*smoothstep(.0,.06,prm.z);');
      if(s.fragmentShader.includes('#include <map_fragment>'))s.fragmentShader=FRAG_HEAD+s.fragmentShader.replace('#include <map_fragment>',M===THREE.MeshDepthMaterial?'vec4 diffuseColorX=vec4(1.);':FRAG_COL);
      if(M!==THREE.MeshDepthMaterial)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',FRAG_N).replace('#include <opaque_fragment>',`{vec3 vd=normalize(vViewPosition);float rm=1.-max(dot(normal,vd),0.);float sd=dot(normal,normalize((viewMatrix*vec4(-.55,.55,-.6,0.)).xyz));outgoingLight+=diffuseColor.rgb*step(.66,rm)*step(.25,sd)*.38;
 if(vP.w>7.5&&vP.w<8.5){float hs=dot(normalize(vNormal)*(gl_FrontFacing?1.:-1.),directionalLights[0].direction);outgoingLight=diffuseColor.rgb*mix(vec3(.50,.47,.62),vec3(1.),step(.02,abs(hs)*sign(hs)));}
 float lm=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight=mix(vec3(lm),outgoingLight,1.02)*vec3(.88,.86,.90);}\n#include <opaque_fragment>`)};
      m.customProgramCacheKey=()=>'pl'+M.name;return m};
    const bones=this.bones=B.m.bones.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;return b});
    const mesh=new THREE.SkinnedMesh(B.g,mk(THREE.MeshToonMaterial,{gradientMap:gm}));bones.forEach(b=>mesh.add(b));mesh.bind(new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4())),new THREE.Matrix4());
    mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;this.mesh=mesh;this.g.add(mesh);
    if(style==='dread'){this.dr=[];const m=toon(hair),geo=new THREE.CapsuleGeometry(.011,.13,3,7);for(let i=0;i<34;i++){const a=(i/33-.5)*4.4+Math.PI,o=new THREE.Mesh(geo,m);o.castShadow=true;o.userData=[a,(i%3)*.022,(i*37%11)/11];o.matrixAutoUpdate=false;this.g.add(o);this.dr.push(o)}}
    const J=B.J;this.L={th:J.LeftUpLeg[0].distanceTo(J.LeftLeg[0]),sh:J.LeftLeg[0].distanceTo(J.LeftFoot[0]),ua:J.LeftArm[0].distanceTo(J.LeftForeArm[0]),fa:J.LeftForeArm[0].distanceTo(J.LeftHand[0])};this.ankle=J.LeftFoot[0].y;
  }
  bone(n,R,p){const i=this.B.m.bones.indexOf(n);this.bones[i].matrix.makeRotationFromQuaternion(R).setPosition(p.clone().sub(this.B.J[n][0].clone().applyQuaternion(R)));this.fr[n]={R,p}}
  static basis(d,pole){const y=d.clone().normalize(),x=y.clone().cross(pole).normalize(),z=x.clone().cross(y);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}
  aim(rd,rp,td,tp){return Player.basis(td,tp).multiply(Player.basis(rd,rp).invert())}
  set(x,z,yaw,P){ // P: pelvis [right,up,fwd], lean (fwd), side (right), twist (left shoulder fwd), feet = ankles, hands relative to pelvis
    const J=this.B.J,at=(n,p,m)=>m.clone().sub(J[n][0]).applyQuaternion(this.fr[n].R).add(this.fr[n].p);this.fr={};
    this.g.position.set(x,0,z);this.g.rotation.set(0,Math.PI-yaw,0);this.g.scale.setScalar(this.h);
    const L=a=>V(-a[0],a[1],a[2]),pel=L(P.pel),eu=(x,y,z)=>Q().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
    const Qc=eu(P.lean,-P.twist,P.side),Qp=eu(P.lean*.45+(P.tilt||0),P.twist*.35+(P.hip||0),P.side*.3),id=Q();pel.y+=.02;
    this.bone('Hips',Qp,pel);const S=(k)=>Q().slerpQuaternions(Qp,Qc,k);
    const chain=(n,par,R)=>this.bone(n,R,at(par,null,J[n][0]));chain('Spine','Hips',S(.3));chain('Spine1','Spine',S(.7));chain('Spine2','Spine1',Qc);
    const Qh=eu(P.lean*.35+(P.nod||0),(P.look||0)-P.twist*.25,P.side*.25);chain('Neck','Spine2',Q().slerpQuaternions(Qc,Qh,.5));chain('Head','Neck',Qh);
    const{th,sh,ua,fa}=this.L;
    for(const s of['L','R']){const k=s==='R'?-1:1,N=s==='R'?'Right':'Left',up=N+'UpLeg',lg=N+'Leg',ft=N+'Foot';
      const hip=at('Hips',null,J[up][0]),t=L(P['f'+s]);t.y+=this.ankle-.075;const pitch=P['p'+s]||0;
      const pole=V(k*(.16+(P.knee||0)),.05,1).applyQuaternion(eu(0,(P.hip||0)*.5,0));const kn=this.ik(hip,t,th,sh,pole);const rp=V(k*.05,0,1);
      this.bone(up,this.aim(J[lg][0].clone().sub(J[up][0]),rp,kn.clone().sub(hip),pole),hip);this.bone(lg,this.aim(J[ft][0].clone().sub(J[lg][0]),rp,t.clone().sub(kn),pole),kn);
      const splay=k*(.10+(P.knee||0)*.9);const shin=t.clone().sub(kn).normalize();let pf=pitch;this.bone(ft,eu(pf,splay-k*.12,0),t);chain(N+'ToeBase',ft,eu(pf>.25&&t.y<.26?pf*.35:pf,splay-k*.12,0));
      const cl=N+'Shoulder',ar=N+'Arm',fo=N+'ForeArm',ha=N+'Hand';const hh=L(P['h'+s]).add(pel);const lift=Math.max(0,Math.min(1,(hh.y-(pel.y+.42))/.4));
      this.bone(cl,Qc.clone().multiply(eu(0,0,k*(lift*.4))),at('Spine2',null,J[cl][0]));const sp=at(cl,null,J[ar][0]);
      const ep=V(k*(.38-(P.tuck||0)*.5),-.5,-1).applyQuaternion(Qc),el=this.ik(sp,hh,ua,fa,ep);const rl=J[ha][0].clone().sub(J[ar][0]).normalize(),re=J[fo][0].clone().sub(J[ar][0]),rq=re.clone().addScaledVector(rl,-re.dot(rl)).normalize();
      this.bone(ar,this.aim(re,rq,el.clone().sub(sp),ep),sp);const Rf=this.aim(J[ha][0].clone().sub(J[fo][0]),rq,hh.clone().sub(el),ep);this.bone(fo,Rf,el);this.bone(ha,Rf,hh)}
    if(this.dr){const hd=this.fr.Head,m=new THREE.Matrix4();for(const o of this.dr){const[a,y,q]=o.userData,p=V(Math.sin(a)*.082,.135-y,Math.cos(a)*.095-.0).applyQuaternion(hd.R).add(hd.p);const R=hd.R.clone().slerp(id,.5).multiply(eu(.5*Math.cos(a)*(-1),0,Math.sin(a)*.45*1));const d=V(0,-.055,0).applyQuaternion(R);m.compose(p.add(d),R,V(1,.8+q*.5,1));o.matrix.copy(m)}}
  }
  ik(a,b,l1,l2,pole){const d=b.clone().sub(a);let D=d.length();const mx=(l1+l2)*.995;if(D>mx){b.copy(a).addScaledVector(d,mx/D);D=mx;d.copy(b).sub(a)}
    const u=d.multiplyScalar(1/D),c=(l1*l1+D*D-l2*l2)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-c*c));const n=pole.clone().addScaledVector(u,-pole.dot(u)).normalize();return a.clone().addScaledVector(u,c).addScaledVector(n,h)}
}
// ---- poses ----  hands are relative to the pelvis
export const POSE={
  stand:{pel:[0,.93,0],lean:.06,side:0,twist:0,fL:[-.12,.075,.02],fR:[.12,.075,-.02],hL:[-.3,.02,.1],hR:[.3,.02,.1]},
  ready:{pel:[0,.76,-.08],lean:.5,side:0,twist:0,fL:[-.36,.075,.06],fR:[.36,.075,.06],hL:[-.48,.12,.4],hR:[.48,.12,.4],nod:-.2,knee:.2},
  gkSet:{pel:[0,.8,-.08],lean:.38,side:0,twist:0,fL:[-.33,.075,.05],fR:[.33,.075,.05],hL:[-.5,.05,.32],hR:[.5,.05,.32],knee:.2},
  gkDrop:{pel:[.05,.6,-.1],lean:.95,side:.25,twist:.1,fL:[-.4,.075,.1],fR:[.45,.075,-.05],hL:[-.2,-.05,.6],hR:[.55,-.2,.45],nod:.2,knee:.3},
  gkFall:{pel:[.05,.38,-.1],lean:.7,side:.75,twist:.25,fL:[-.42,.08,-.42],fR:[.42,.08,-.4],hL:[-.0,.22,.4],hR:[.75,.1,.35],pL:1.1,pR:1.1,nod:.1,knee:.35,look:.7},
  gkKnee:{pel:[0,.42,-.1],lean:.18,side:0,twist:0,fL:[-.24,.08,-.45],fR:[.24,.08,-.45],hL:[-.42,.0,.2],hR:[.42,.0,.2],pL:1.3,pR:1.3,nod:.45},
  wind:{pel:[-.02,.86,0],lean:.12,side:-.22,twist:.45,fL:[-.16,.075,.16],fR:[.26,.5,-.52],hL:[-.72,.42,.3],hR:[.5,.12,-.4],pR:1.1,nod:.35},
  strike:{pel:[0,.85,.02],lean:.2,side:-.2,twist:-.12,fL:[-.18,.075,.02],fR:[.4,.12,.42],hL:[-.68,.38,-.12],hR:[.5,.2,.22],pR:.25,nod:.4},
  follow:{pel:[0,.92,.08],lean:.0,side:-.1,twist:.35,fL:[-.12,.1,-.1],fR:[.12,.62,.66],hL:[-.5,.4,.42],hR:[.52,.2,-.32],pR:-.5,nod:.1},
  lunge:{pel:[-.12,.68,0],lean:.22,side:-.12,twist:.1,fL:[-.86,.1,.12],fR:[.36,.075,-.12],hL:[-.6,.3,.0],hR:[.56,.32,.05],pL:-.35,nod:.35,knee:.35},
  kneel:{pel:[-.05,.5,0],lean:.14,side:-.1,twist:.1,fL:[-.42,.075,.3],fR:[.2,.08,-.5],hL:[-.46,.05,.28],hR:[.4,.0,.0],pR:1.3,nod:.2,look:.9},
  slide:{pel:[.15,.24,-.15],lean:-.12,side:.32,twist:0,fL:[-.42,.13,.28],fR:[.5,.1,.62],hL:[-.34,.66,-.1],hR:[.42,-.13,-.12],pR:-.6,pL:.9,knee:.4},
  astride:{pel:[0,.76,-.04],lean:.4,side:.1,twist:.1,fL:[-.68,.08,.0],fR:[.56,.08,.08],hL:[-.5,.05,.32],hR:[.42,.1,.36],nod:.5,knee:.25},
  joy:{pel:[0,.93,0],lean:.0,side:0,twist:0,fL:[-.24,.075,.1],fR:[.24,.075,-.1],hL:[-.72,.75,.1],hR:[.72,.75,.1],nod:-.15},
};
export function run(ph,k){ // ph in cycles, k 0..1 intensity
  const leg=o=>{const p=((ph+o)%1+1)%1,a=.5*k;if(p<.42){const s=p/.42;return[a*(.85-1.9*s)*.95,.075+.10*Math.max(0,s-.7)/.3*k,.5*Math.max(0,s-.6)*k*2]}
    const s=(p-.42)/.58,e=.5-.5*Math.cos(Math.PI*s);return[a*(-1+1.82*e),.075+(.42*Math.sin(Math.PI*s)**1.1+.16*(1-s))*k,(1.25*(1-s)-.35*s)*k]};
  const l=leg(0),r=leg(.5),sw=Math.sin(ph*Math.PI*2+.5)*k;
  return{pel:[0,.93-.06*k+.035*k*Math.cos(ph*4*Math.PI),0],lean:.06+.2*k,side:0,twist:.28*sw,fL:[-.09,l[1],l[0]],fR:[.09,r[1],r[0]],hL:[-.33+.05*k,.05+.24*k*Math.max(0,sw)+.12*k,.1+.38*sw],hR:[.33-.05*k,.05+.24*k*Math.max(0,-sw)+.12*k,.1-.38*sw],pL:l[2],pR:r[2],nod:-.1*k}}
export function mix(a,b,k){const o={};for(const n of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[n]??(Array.isArray(b[n])?[0,0,0]:0),y=b[n]??(Array.isArray(a[n])?[0,0,0]:0);o[n]=Array.isArray(x)?x.map((v,i)=>v+(y[i]-v)*k):x+(y-x)*k}return o}
