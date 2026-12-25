import * as THREE from 'three';
import {toon,makeTex} from './player.js';
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const B=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});
export function world(){
  const S=new THREE.Scene();S.background=new THREE.Color('#0b0a1a');S.fog=new THREE.Fog('#1a1230',60,230);
  S.add(new THREE.HemisphereLight('#e6e4ff','#6d6a4c',1.5));
  const sun=new THREE.DirectionalLight('#fff6e6',2.6);sun.position.set(-14,30,24);sun.target.position.set(0,0,10);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:90});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;S.add(sun,sun.target);const fill=new THREE.DirectionalLight('#cfd8ff',.9);fill.position.set(10,12,-24);S.add(fill);
  // pitch: 1 texel = 1/36 m in the painted zone
  const PX=36,W=76,H=60,r=rng(7);
  const t=makeTex(W*PX,H*PX,(x,w,h)=>{x.scale(PX,PX);
    for(let i=0;i<H/5.5;i++){x.fillStyle=i%2?'#2c6e1f':'#347d25';x.fillRect(0,i*5.5+4,W,5.5)}x.fillStyle='#347d25';x.fillRect(0,0,W,4);
    for(let i=0;i<16000;i++){x.fillStyle=r()<.5?'rgba(20,70,10,.13)':'rgba(170,220,90,.10)';x.fillRect(r()*W,r()*H,.03,.12+r()*.22)}
    for(let i=0;i<70;i++){const X=r()*W,Y=r()*H,g=x.createRadialGradient(X,Y,0,X,Y,3);g.addColorStop(0,'rgba(20,70,14,.12)');g.addColorStop(1,'rgba(20,70,14,0)');x.fillStyle=g;x.fillRect(X-3,Y-3,6,6)}
    x.translate(W/2,4);x.strokeStyle='#f3f7ec';x.lineWidth=.13;x.fillStyle='#f3f7ec';
    x.beginPath();x.moveTo(-34,60);x.lineTo(-34,0);x.lineTo(34,0);x.lineTo(34,60);x.stroke();
    x.strokeRect(-20.16,0,40.32,16.5);x.strokeRect(-9.16,0,18.32,5.5);x.beginPath();x.arc(0,11,.13,0,7);x.fill();
    x.beginPath();const a=Math.asin(5.5/9.15);x.arc(0,11,9.15,a,Math.PI-a);x.stroke();x.beginPath();x.moveTo(-34,52.5);x.lineTo(34,52.5);x.stroke();x.beginPath();x.arc(0,52.5,9.15,Math.PI,0);x.stroke()});
  t.anisotropy=16;const p=new THREE.Mesh(new THREE.PlaneGeometry(W,H),toon('#fff',{map:t}));p.rotation.x=-Math.PI/2;p.position.set(0,0,H/2-4);p.receiveShadow=true;S.add(p);
  const far=new THREE.Mesh(new THREE.PlaneGeometry(400,400),toon('#33761d'));far.rotation.x=-Math.PI/2;far.position.y=-.05;S.add(far);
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
  const led=(len,seed)=>{const tx=makeTex(4096,128,(x,W0,h)=>{x.fillStyle='#17123f';x.fillRect(0,0,W0,h);const it=[['PİVOT','#ffffff'],['MAÇI SAYILARLA OKU','#ffb43a'],['PİVOT','#ffffff'],['GALATASARAY – BARCELONA','#c9dcea']];let X=40,i=seed;x.font='800 84px Arc';x.fontStretch='semi-condensed';while(X<W0){const[a,c]=it[i++%4];x.fillStyle=c;x.fillText(a,X,94);X+=x.measureText(a).width+90}});tx.wrapS=THREE.RepeatWrapping;tx.repeat.x=len/34;return B('#fff',{map:tx})};
  const board=(len,x,z,ry,s)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(len,1,.12),[B('#17123f'),B('#17123f'),B('#2a2360'),B('#17123f'),led(len,s),B('#17123f')]);m.position.set(x,.5,z);m.rotation.y=ry;S.add(m)};
  board(80,0,-5.2,0,0);board(110,-38.5,50,Math.PI/2,1);board(110,38.5,50,-Math.PI/2,2);board(80,0,110,Math.PI,3);
  // crowd: drawn fans, one texture per tier so repeats don't line up
  const crowd=(sd,dark)=>{const q=rng(sd);return makeTex(2048,1024,(x,W0,h)=>{x.fillStyle='#3a0d16';x.fillRect(0,0,W0,h);const cs=['#d5222e','#a3131f','#ff9d1c','#ffb743','#c21a26','#7c0f1a','#f2ece2','#2a2230','#e06b1c'],sk=['#e0a981','#c98d62','#d79a72','#a86f4b'];
    x.scale(1,1.9);h/=1.9;const R=6;for(let j=0;j<=R;j++)for(let i=0;i<38;i++){const X=(i+(j%2)*.5)*54+q()*16-8,Y=j*h/R+q()*10,c=cs[q()*cs.length|0],s=sk[q()*4|0],up=q()<.28;x.fillStyle=s;
      if(up){x.lineWidth=11;x.strokeStyle=c;x.lineCap='round';x.beginPath();x.moveTo(X-14,Y+44);x.lineTo(X-24,Y-6-q()*10);x.moveTo(X+14,Y+44);x.lineTo(X+24,Y-6-q()*10);x.stroke();x.beginPath();x.arc(X-24,Y-12,6,0,7);x.arc(X+24,Y-12,6,0,7);x.fill()}
      x.fillStyle=c;x.beginPath();x.roundRect(X-20,Y+34,40,60,14);x.fill();if(q()<.25){x.fillStyle='#ffb02e';x.fillRect(X-15,Y+32,30,9)}
      x.fillStyle=s;x.beginPath();x.ellipse(X,Y+18,12,15,0,0,7);x.fill();x.fillStyle=['#1c1513','#2e1d14','#0f0d0d'][q()*3|0];x.beginPath();x.ellipse(X,Y+11,13,11,0,Math.PI,0);x.fill()}
    x.fillStyle=`rgba(24,8,40,${dark})`;x.fillRect(0,0,W0,h)})};
  const tier=(len,cx,cz,ry,d0,y0,dep,hgt,sd,dark)=>{const tx=crowd(sd,dark);tx.wrapS=THREE.RepeatWrapping;const L=Math.hypot(dep,hgt);tx.repeat.set(len/(L*2),1);const m=new THREE.Mesh(new THREE.PlaneGeometry(len,L),B('#fff',{map:tx}));m.rotation.x=-Math.atan2(dep,hgt);m.position.set(0,y0+hgt/2,-d0-dep/2);const g=new THREE.Group();g.add(m);
    const f=new THREE.Mesh(new THREE.BoxGeometry(len,1.1,.3),B('#7d1020'));f.position.set(0,y0-.4,-d0+.1);g.add(f);const f2=new THREE.Mesh(new THREE.BoxGeometry(len,.22,.32),B('#ffab2e'));f2.position.set(0,y0+.22,-d0+.12);g.add(f2);g.position.set(cx,0,cz);g.rotation.y=ry;S.add(g)};
  [[96,0,-6.5,0],[130,-41,48,Math.PI/2],[130,41,48,-Math.PI/2],[96,0,112,Math.PI]].forEach(([l,x,z,r0],i)=>{tier(l,x,z,r0,1.5,1.6,13,7,11+i,.1);tier(l+24,x,z,r0,15,10.5,12,8,21+i,.28);tier(l+44,x,z,r0,27,20,12,9.5,31+i,.45)});
  // roof ring
  const roof=new THREE.Shape();roof.absellipse(0,0,110,140,0,7);const ho=new THREE.Path();ho.absellipse(0,0,46,66,0,7);roof.holes.push(ho);const rf=new THREE.Mesh(new THREE.ShapeGeometry(roof,80),B('#191432',{side:2,fog:false}));rf.rotation.x=Math.PI/2;rf.position.set(0,33,52);S.add(rf);
  const e=new THREE.EllipseCurve(0,0,46,66,0,Math.PI*2),ep=e.getPoints(160).map(a=>new THREE.Vector3(a.x,32.8,a.y+52));S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ep,true),240,.28,6,true),B('#eef0ff',{fog:false})));
  const lamp=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,.25,.6),B('#fff',{fog:false}),56);for(let i=0;i<56;i++){const a=i/56*Math.PI*2;lamp.setMatrixAt(i,new THREE.Matrix4().makeRotationY(-a+Math.PI/2).setPosition(Math.cos(a)*50,32.2,52+Math.sin(a)*70))}S.add(lamp);
  return{S,sun,bulge(k,x,y){nets.forEach(({g,base},n)=>{if(n>1)return;const a=g.attributes.position.array;for(let i=0;i<base.length;i++){const b=base[i],d=((b[0]-x)**2+((b[1]-y)*1.2)**2)/(n?.5:.7);const e=k*Math.exp(-d);a[i*3]=b[0]-(n?e*.0:0);a[i*3+2]=b[2]-(n?0:e)}g.attributes.position.needsUpdate=true})}};
}
export const ballTex=()=>makeTex(512,256,(x,w,h)=>{x.fillStyle='#f7f7f7';x.fillRect(0,0,w,h);const r=rng(3);for(let j=0;j<4;j++)for(let i=0;i<7;i++){const X=(i+(j%2)*.5)*w/7+10,Y=(j+.5)*h/4;x.fillStyle=(i+j)%2?'#24306e':'#6b3fd0';x.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5,R=k%2?11:27;x.lineTo(X+R*Math.sin(a),Y+R*Math.cos(a))}x.fill()}});
