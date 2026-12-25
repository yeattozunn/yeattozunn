import * as THREE from 'three';
import {toon,makeTex} from './player.js';
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const B=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});
export function world(){
  const S=new THREE.Scene();S.background=new THREE.Color('#0a0a1c');S.fog=new THREE.Fog('#1b1840',60,230);
  S.add(new THREE.HemisphereLight('#c6caff','#565c8c',1.75));
  const sun=new THREE.DirectionalLight('#fff4e4',2.25);sun.position.set(-14,30,24);sun.target.position.set(0,0,10);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:90});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;S.add(sun,sun.target);const fill=new THREE.DirectionalLight('#cfd8ff',.9);fill.position.set(10,12,-24);S.add(fill);
  // pitch: 1 texel = 1/36 m in the painted zone
  const PX=36,W=76,H=60,r=rng(7);
  const t=makeTex(W*PX,H*PX,(x,w,h)=>{x.scale(PX,PX);
    for(let i=0;i<H/5.5;i++){x.fillStyle=i%2?'#1a481d':'#205524';x.fillRect(0,i*5.5+4,W,5.5)}x.fillStyle='#205524';x.fillRect(0,0,W,4);
    for(let i=0;i<60000;i++){x.fillStyle=r()<.5?'rgba(6,40,22,.22)':'rgba(120,190,80,.13)';x.fillRect(r()*W,r()*H,.03,.12+r()*.22)}
    for(let i=0;i<70;i++){const X=r()*W,Y=r()*H,g=x.createRadialGradient(X,Y,0,X,Y,3);g.addColorStop(0,'rgba(20,70,14,.12)');g.addColorStop(1,'rgba(20,70,14,0)');x.fillStyle=g;x.fillRect(X-3,Y-3,6,6)}
    x.translate(W/2,4);x.strokeStyle='#f3f7ec';x.lineWidth=.13;x.fillStyle='#f3f7ec';
    x.beginPath();x.moveTo(-34,60);x.lineTo(-34,0);x.lineTo(34,0);x.lineTo(34,60);x.stroke();
    x.strokeRect(-20.16,0,40.32,16.5);x.strokeRect(-9.16,0,18.32,5.5);x.beginPath();x.arc(0,11,.13,0,7);x.fill();
    x.beginPath();const a=Math.asin(5.5/9.15);x.arc(0,11,9.15,a,Math.PI-a);x.stroke();x.beginPath();x.moveTo(-34,52.5);x.lineTo(34,52.5);x.stroke();x.beginPath();x.arc(0,52.5,9.15,Math.PI,0);x.stroke()});
  t.anisotropy=16;const p=new THREE.Mesh(new THREE.PlaneGeometry(W,H),toon('#fff',{map:t}));p.rotation.x=-Math.PI/2;p.position.set(0,0,H/2-4);p.receiveShadow=true;S.add(p);
  const far=new THREE.Mesh(new THREE.PlaneGeometry(400,400),toon('#1e5022'));far.rotation.x=-Math.PI/2;far.position.y=-.05;S.add(far);
  // grass blades: one field that wraps around the camera, so it is dense where the lens is
  const GN=70000,gq=rng(21),bg=new THREE.InstancedBufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,0,1,0],3));bg.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));bg.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,0,0,0],2));
  const ga=new Float32Array(GN*4);for(let i=0;i<GN*4;i++)ga[i]=gq();bg.setAttribute('aG',new THREE.InstancedBufferAttribute(ga,4));bg.instanceCount=GN;
  const gu={uC:{value:new THREE.Vector2()},uR:{value:7}},gm_=toon('#fff',{map:t,side:2});gm_.onBeforeCompile=s=>{Object.assign(s.uniforms,gu);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aG;uniform vec2 uC;uniform float uR;varying float vT;')
    .replace('#include <begin_vertex>',`vec2 gp=(aG.xy-.5)*2.*uR;gp+=2.*uR*floor((uC-gp)/(2.*uR)+.5);float gd=length(gp-uC)/uR,gh=(.016+.024*aG.z)*(1.-smoothstep(.55,1.,gd));float an=aG.w*6.283;vec3 transformed=vec3(gp.x,-.004,gp.y)+vec3(cos(an),0.,sin(an))*position.x*.0042*(1.+gd*1.6)+vec3(sin(an*7.)*.6,1.,cos(an*5.)*.6)*position.y*gh;vT=position.y*(.6+.8*aG.z);vMapUv=vec2((gp.x+${W/2}.)/${W}.,1.-(gp.y+4.)/${H}.);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vT;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(.62,1.75,vT);').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')};
  const grass=new THREE.Mesh(bg,gm_);grass.frustumCulled=false;grass.receiveShadow=true;S.add(grass);
  // goal
  const w=toon('#ffffff',{emissive:'#777'}),cyl=(a,b,rad=.06,m=w)=>{const d=b.clone().sub(a),o=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,d.length(),12),m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());o.castShadow=true;S.add(o)};
  const v=(...a)=>new THREE.Vector3(...a);
  cyl(v(-3.72,0,0),v(-3.72,2.5,0));cyl(v(3.72,0,0),v(3.72,2.5,0));cyl(v(-3.78,2.5,0),v(3.78,2.5,0));
  for(const s of[-3.72,3.72]){cyl(v(s,.03,0),v(s,.03,-2.1),.035);cyl(v(s*1.06,0,-2.6),v(s*1.06,3.1,-2.6),.05,toon('#22242c'))}cyl(v(-3.72,.03,-2.1),v(3.72,.03,-2.1),.035);
  // hex net
  const nets=[];const hex=(U,VV,map)=>{const s=.085,pts=[];const hx=s*Math.sqrt(3),hy=s*1.5;
    for(let j=0;j*hy<VV;j++)for(let i=0;i*hx<U;i++){const cx=i*hx+(j%2?hx/2:0),cy=j*hy;const P=k=>[cx+s*Math.sin(k*Math.PI/3),cy+s*Math.cos(k*Math.PI/3)];
      for(const k of[0,1,2]){const a=P(k),b=P(k+1);if(Math.max(a[0],b[0])<=U&&Math.min(a[0],b[0])>=0&&Math.max(a[1],b[1])<=VV&&Math.min(a[1],b[1])>=0)pts.push(a,b)}}
    const g=new THREE.BufferGeometry(),base=pts.map(a=>map(...a));g.setAttribute('position',new THREE.Float32BufferAttribute(base.flat(),3));
    const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#f4f6ff',transparent:true,opacity:.62}));l.frustumCulled=false;S.add(l);nets.push({g,base})};
  const back=(u,y)=>[u-3.72,y,-2.1+Math.max(0,y/2.5)**2*.6+.1*Math.sin(Math.PI*y/2.5)];
  hex(7.44,2.45,back);hex(2,2.45,(u,y)=>[-3.72,y,-u*(1-.24*(y/2.5)**2)]);hex(2,2.45,(u,y)=>[3.72,y,-u*(1-.24*(y/2.5)**2)]);hex(7.44,1.5,(u,y)=>[u-3.72,2.48-.05*Math.sin(Math.PI*y/1.5),-y]);
  // boards
  const led=(len,seed,gold)=>{const tx=makeTex(4096,128,(x,W0,h)=>{x.fillStyle='#0d0e1c';x.fillRect(0,0,W0,h);const it=gold?[['GALATASARAY – BARCELONA','#f4efe0',0],['PİVOT','#1a1408',1],['MAÇI SAYILARLA OKU','#ffc24a',0],['PİVOT','#1a1408',1]]:[['PİVOT','#ffffff',0],['MAÇI SAYILARLA OKU','#ffb43a',0],['PİVOT','#ffffff',0],['GALATASARAY – BARCELONA','#c9dcea',0]];let X=30,i=seed;x.font='850 84px Arc';while(X<W0){const[a,c,b]=it[i++%4],w=x.measureText(a).width;if(b){x.fillStyle='#f2b23c';x.fillRect(X-10,14,w+420,h-28);x.fillStyle=c;x.fillText(a,X+190,94);X+=w+470}else{x.fillStyle=c;x.fillText(a,X,94);X+=w+80}x.fillStyle='#d9642a';if(gold){x.fillRect(X-44,34,44,60);X+=36}}});tx.wrapS=THREE.RepeatWrapping;tx.repeat.x=len/34;return B('#fff',{map:tx})};
  const board=(len,x,z,ry,s)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(len,1,.12),[B('#0d0e1c'),B('#0d0e1c'),B('#1b1c33'),B('#0d0e1c'),led(len,s),B('#0d0e1c')]);m.position.set(x,.5,z);m.rotation.y=ry;S.add(m)};
  board(80,0,-5.2,0,0);board(110,-38.5,50,Math.PI/2,1);board(110,38.5,50,-Math.PI/2,2);board(80,0,110,Math.PI,3);
  // crowd: drawn fans, one texture per tier so repeats don't line up
  const crowd=(sd,dark)=>{const q=rng(sd);return makeTex(2048,1024,(x,W0,h)=>{x.fillStyle='#4a2f4a';x.fillRect(0,0,W0,h);const cs=['#c8323f','#a3303f','#f0a24a','#f3bf6a','#d9d2e6','#8a3148','#f2ece8','#3a3350','#c9c0de','#b8485a'],sk=['#e0a981','#c98d62','#d79a72','#a86f4b'];
    x.save();x.scale(.42,.78);h/=1.9;const R=15;for(let j=0;j<=R;j++)for(let i=0;i<92;i++){const X=((i+(j%2)*.5)*54+q()*16-8),Y=j*h*2.45/R+q()*10,c=cs[q()*cs.length|0],s=sk[q()*4|0],up=q()<.28;x.fillStyle=s;
      if(up){x.lineWidth=11;x.strokeStyle=c;x.lineCap='round';x.beginPath();x.moveTo(X-14,Y+44);x.lineTo(X-24,Y-6-q()*10);x.moveTo(X+14,Y+44);x.lineTo(X+24,Y-6-q()*10);x.stroke();x.beginPath();x.arc(X-24,Y-12,6,0,7);x.arc(X+24,Y-12,6,0,7);x.fill()}
      x.fillStyle=c;x.beginPath();x.roundRect(X-19,Y+36,38,50,12);x.fill();if(q()<.25){x.fillStyle='#ffb02e';x.fillRect(X-15,Y+32,30,9)}
      x.fillStyle=s;x.beginPath();x.ellipse(X,Y+18,15,18,0,0,7);x.fill();x.fillStyle=['#1c1513','#2e1d14','#0f0d0d'][q()*3|0];x.beginPath();x.ellipse(X,Y+12,16,14,0,Math.PI,0);x.fill()}
    x.restore();h*=1.9;for(let i=0;i<3;i++){const X=230+i*690,Y=h*.42;x.fillStyle='#6d5630';x.fillRect(X-52,Y-16,104,150);x.fillStyle='#17131f';x.fillRect(X-38,Y,76,134);x.fillStyle='rgba(30,22,50,.55)';x.fillRect(X-16,Y+134,32,h);x.fillStyle='rgba(235,225,255,.25)';for(let k=0;k<14;k++)x.fillRect(X-16,Y+140+k*34,32,5)}x.fillStyle='rgba(112,100,176,.36)';x.fillRect(0,0,W0,h);
    x.fillStyle=`rgba(20,16,58,${dark})`;x.fillRect(0,0,W0,h)})};
  const tier=(len,cx,cz,ry,d0,y0,dep,hgt,sd,dark)=>{const tx=crowd(sd,dark);tx.wrapS=THREE.RepeatWrapping;const L=Math.hypot(dep,hgt);tx.repeat.set(len/(L*2),1);const m=new THREE.Mesh(new THREE.PlaneGeometry(len,L),B('#fff',{map:tx}));m.rotation.x=-Math.atan2(dep,hgt);m.position.set(0,y0+hgt/2,-d0-dep/2);const g=new THREE.Group();g.add(m);
    const f=new THREE.Mesh(new THREE.BoxGeometry(len,1.25,.3),[B('#0d0e1c'),B('#0d0e1c'),B('#23243c'),B('#0d0e1c'),led(len,sd%4,1),B('#0d0e1c')]);f.position.set(0,y0-.4,-d0+.1);g.add(f);const f2=new THREE.Mesh(new THREE.BoxGeometry(len,.22,.32),B('#8a7fb8'));f2.position.set(0,y0+.22,-d0+.12);g.add(f2);g.position.set(cx,0,cz);g.rotation.y=ry;S.add(g)};
  [[96,0,-6.5,0],[130,-41,48,Math.PI/2],[130,41,48,-Math.PI/2],[96,0,112,Math.PI]].forEach(([l,x,z,r0],i)=>{tier(l,x,z,r0,1.5,1.6,13,7,11+i,.1);tier(l+24,x,z,r0,15,10.5,12,8,21+i,.28);tier(l+44,x,z,r0,27,20,12,9.5,31+i,.45)});
  // roof ring
  const roof=new THREE.Shape();roof.absellipse(0,0,110,140,0,7);const ho=new THREE.Path();ho.absellipse(0,0,46,66,0,7);roof.holes.push(ho);const rf=new THREE.Mesh(new THREE.ShapeGeometry(roof,80),B('#15153a',{side:2,fog:false}));rf.rotation.x=Math.PI/2;rf.position.set(0,33,52);S.add(rf);
  {const P=[],Z=(a,k,y)=>new THREE.Vector3(Math.cos(a)*(46+k*56),y,52+Math.sin(a)*(66+k*66));const n=84;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,m=(a+b)/2;for(const[k0,k1]of[[.02,.3],[.3,.62],[.62,1]]){P.push(Z(a,k0,32.6),Z(m,k1,32.4),Z(m,k1,32.4),Z(b,k0,32.6))}P.push(Z(a,.3,32.5),Z(b,.3,32.5),Z(a,.62,32.5),Z(b,.62,32.5));P.push(Z(a,.05,32),Z(m,.05,27.5),Z(m,.05,27.5),Z(b,.05,32),Z(a,.05,27.5),Z(b,.05,27.5))}
   const tr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.09,1,5),B('#45457c',{fog:false}),P.length/2),M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);for(let i=0;i<P.length;i+=2){const d=P[i+1].clone().sub(P[i]),l=d.length();q.setFromUnitVectors(up,d.normalize());M.compose(P[i].clone().add(P[i+1]).multiplyScalar(.5),q,new THREE.Vector3(1,l,1));tr.setMatrixAt(i/2,M)}tr.frustumCulled=false;S.add(tr)}
  const sbTex=g=>makeTex(1024,512,(x,w,h)=>{x.fillStyle='#8c1230';x.fillRect(0,0,w,h);x.fillStyle='#b01a3c';x.fillRect(0,0,w,18);x.textAlign='center';x.fillStyle='#fff';x.font='900 250px Arc';x.fillText(g+' - 0',w/2,250);x.font='850 96px Arc';x.fillText('GS',150,250);x.fillText('BAR',w-150,250);for(const[X,a,b]of[[150,'#ffa30f','#a01228'],[w-150,'#23408f','#a3123a']]){x.fillStyle=a;x.fillRect(X-70,70,70,84);x.fillStyle=b;x.fillRect(X,70,70,84)}x.fillStyle='#fff';x.fillRect(60,320,w-120,130);x.fillStyle='#8c1230';x.font='850 100px Arc';x.fillText('PİVOT',w/2,420)});
  const sb=[sbTex(0),sbTex(1)],sbM=B('#fff',{map:sb[0],fog:false}),sbB=B('#0d0e1c',{fog:false});for(const[X,Y,Z_,ry,k]of[[-13,21.5,-14,.12,1],[13,21.5,-14,-.12,1],[-34,22,30,1.35,1],[34,22,30,-1.35,1],[-14,22,112,Math.PI-.1,1.4],[14,22,112,Math.PI+.1,1.4]]){const m=new THREE.Mesh(new THREE.BoxGeometry(11*k,5.5*k,.6),[sbB,sbB,sbB,sbB,sbM,sbB]);m.position.set(X,Y,Z_);m.rotation.y=ry;S.add(m)}
  const e=new THREE.EllipseCurve(0,0,46,66,0,Math.PI*2),ep=e.getPoints(160).map(a=>new THREE.Vector3(a.x,32.8,a.y+52));S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ep,true),240,.28,6,true),B('#eef0ff',{fog:false})));
  const lamp=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,.25,.6),B('#fff',{fog:false}),56);for(let i=0;i<56;i++){const a=i/56*Math.PI*2;lamp.setMatrixAt(i,new THREE.Matrix4().makeRotationY(-a+Math.PI/2).setPosition(Math.cos(a)*50,32.2,52+Math.sin(a)*70))}S.add(lamp);
  return{S,sun,grass(X,Z,R){gu.uC.value.set(X,Z);gu.uR.value=R},score(g){sbM.map=sb[g]},bulge(k,x,y){nets.forEach(({g,base},n)=>{if(n>1)return;const a=g.attributes.position.array;for(let i=0;i<base.length;i++){const b=base[i],d=((b[0]-x)**2+((b[1]-y)*1.2)**2)/(n?.5:.7);const e=k*Math.exp(-d);a[i*3]=b[0]-(n?e*.0:0);a[i*3+2]=b[2]-(n?0:e)}g.attributes.position.needsUpdate=true})}};
}
export const ballTex=()=>makeTex(512,256,(x,w,h)=>{x.fillStyle='#f7f7f7';x.fillRect(0,0,w,h);const r=rng(3);for(let j=0;j<4;j++)for(let i=0;i<7;i++){const X=(i+(j%2)*.5)*w/7+10,Y=(j+.5)*h/4;x.fillStyle=(i+j)%2?'#24306e':'#6b3fd0';x.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5,R=k%2?11:27;x.lineTo(X+R*Math.sin(a),Y+R*Math.cos(a))}x.fill()}});
