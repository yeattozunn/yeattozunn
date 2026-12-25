import * as THREE from 'three';
import {Player,POSE,run,mix,toon,loadBodies} from './player.js';
import {TR,BALL,GAP} from './tracks.js';
import {world,ballTex} from './world.js';
const VO=await(await fetch('vo.json')).json(),DUR=VO.dur,FPS=30;
const W=1080,H=1920,cv=document.getElementById('c'),x=cv.getContext('2d');
const FOOT=!new URLSearchParams(location.search).has('nofootage');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=p=>{p=clamp(p);return p*p*p*(p*(6*p-15)+10)},lerp=(a,b,k)=>a+(b-a)*k,out=p=>1-(1-clamp(p))**3,back=p=>{p=clamp(p);return 1+2.4*(p-1)**3+1.4*(p-1)**2};
// monotone cubic through [t, ...values]
function sp(K,t){const n=K.length;if(t<=K[0][0])return K[0].slice(1);if(t>=K[n-1][0])return K[n-1].slice(1);let i=0;while(t>K[i+1][0])i++;const h=K[i+1][0]-K[i][0],s=(t-K[i][0])/h;
  return K[i].slice(1).map((_,j)=>{j++;const d=m=>(K[m+1][j]-K[m][j])/(K[m+1][0]-K[m][0]),tg=m=>{if(m===0)return d(0);if(m===n-1)return d(n-2);const a=d(m-1),b=d(m);return a*b<=0?0:2*a*b/(a+b)};
    const a=K[i][j],b=K[i+1][j],s2=s*s,s3=s2*s;return a*(2*s3-3*s2+1)+tg(i)*h*(s3-2*s2+s)+b*(-2*s3+3*s2)+tg(i+1)*h*(s3-s2)})}
const lin=(K,t)=>{if(t<=K[0][0])return K[0].slice(1);for(let i=1;i<K.length;i++)if(t<=K[i][0]){const s=(t-K[i-1][0])/(K[i][0]-K[i-1][0]);return K[i].slice(1).map((v,j)=>lerp(K[i-1][j+1],v,s))}return K[K.length-1].slice(1)};
// film time -> clip frame
const TIME=[[0,231],[1.233,268],[1.25,267.2],[6.9,267.6],[7.7,268.9],[8.3,270.4],[8.6,270.8],[10.5,275.5],[10.9,275.7],[12.0,280.6],[12.3,281],[13.5,288.6],[14.1,294],[16.4,304]];
const fr=t=>lin(TIME,t)[0];
// keyed actions: [frame, pose|null(run/stand), yaw deg]. yaw 0 = towards the goal, 90 = viewer's right
const ACT={
  bat:[[226,0,52],[262,0,38],[267.4,'wind',20],[269,'strike',8],[269.8,'strike',2],[270.9,'follow',4],[275,'follow',10],[279,0,40],[300,0,60]],
  d1:[[226,'stand',215],[240,'ready',200],[266,'ready',190],[268,'ready',186],[273,'lunge',180],[276,'lunge',180],[281,'kneel',185],[300,'kneel',185]],
  d2:[[226,'ready',190],[238,'ready',200],[246,'slide',205],[269,'slide',205],[273.5,'astride',190],[290,'astride',185],[300,'stand',185]],
  gk:[[226,'ready',215],[240,0,130],[254,'gkSet',178],[275,'gkSet',182],[281,'gkDrop',184],[287,'gkFall',190],[294,'gkFall',190],[300,'gkKnee',185]],
  osi:[[226,'ready',250],[256,'ready',240],[268,'ready',255],[276,'stand',280],[286,'stand',320],[293,'joy',340],[300,'joy',340]],
  leao:[[226,'follow',60],[232,0,30],[300,'joy',60]],b24:[[226,0,70],[262,'stand',90],[300,'stand',100]],b3:[[226,0,70],[292,'stand',120],[300,'stand',130]],
  b16:[[226,0,40],[288,0,60],[300,'stand',70]],b8:[[226,0,5],[300,0,8]],b20:[[226,0,-5],[300,0,-5]],ref:[[226,0,-10],[300,0,-15]]};
const cast={
  bat:{kit:'gs',num:'83',name:'BATRAKOV',skin:'#dca283',hair:'#5a4028',tip:'#e6c88f',iris:'#6d8796',body:'bat'},osi:{kit:'gs',num:'45',name:'OSIMHEN',skin:'#6b4330',hair:'#e0cd92',style:'flat',body:'b',beard:.5,h:1.03},leao:{kit:'gs',num:'',name:'LEAO',skin:'#7a4c35',hair:'#17110f',style:'dread',body:'b',beard:.5,boot:'#e6ff3a',h:1.05},
  d1:{kit:'fcb',num:'',skin:'#d9a27a',hair:'#2a1a12',beard:.35,h:1.02},d2:{kit:'fcb',num:'',skin:'#9c6646',hair:'#120d0b',style:'afro',body:'b',h:1.03},b24:{kit:'fcb',num:'24',skin:'#d59b74',hair:'#15100e',beard:.5},b3:{kit:'fcb',num:'',skin:'#d59b74',hair:'#1c1310'},b16:{kit:'fcb',num:'16',skin:'#b9805a',hair:'#120d0b',body:'b'},
  b8:{kit:'fcb',num:'8',skin:'#d59b74',hair:'#1c1310'},b20:{kit:'fcb',num:'20',skin:'#e2ae88',hair:'#2a1a12'},gk:{kit:'gk',num:'',skin:'#e0a982',hair:'#2a1a12',beard:.3,h:1.07},ref:{kit:'ref',num:'',skin:'#c98d62',hair:'#2a2422'}};
let R,wd,P={},ball,cam,LEN={},shot={},trail,BC,foot={};
const v3=(...a)=>new THREE.Vector3(...a);
function flat(color,op=1){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(600*3),3));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,side:2,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));m.frustumCulled=false;m.renderOrder=2;wd.S.add(m);return m}
function poly(m,tris){const a=m.geometry.attributes.position;tris.flat().forEach((p,i)=>a.setXYZ(i,p[0],p[1],p[2]));m.geometry.setDrawRange(0,tris.length*3);a.needsUpdate=true;m.visible=tris.length>0}
const ribbon=(m,pts,w,y=.03)=>{const T=[];for(let i=1;i<pts.length;i++){const[a,b]=[pts[i-1],pts[i]],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w;const p=(q,s)=>[q[0]+s*nx,q[1]??y,q[2]+s*nz];T.push([p(a,1),p(a,-1),p(b,1)],[p(b,1),p(a,-1),p(b,-1)])}poly(m,T)};
async function init(){
  await Promise.all(['900 40px Arc','800 40px Arc','700 40px Arc','700 40px Cap'].map(f=>document.fonts.load(f,'PİVOTğşı')));
  R=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;
  await loadBodies();wd=world();cam=new THREE.PerspectiveCamera(40,W/H,.05,600);
  for(const k in cast){P[k]=new Player(cast[k]);wd.S.add(P[k].g);let d=0;LEN[k]=[[226,0]];for(let f=227;f<=305;f++){const a=sp(TR[k],f-1),b=sp(TR[k],f);d+=Math.hypot(b[0]-a[0],b[1]-a[1]);LEN[k].push([f,d])}}
  ball=new THREE.Mesh(new THREE.SphereGeometry(.115,28,20),toon('#fff',{map:ballTex(),emissive:'#333'}));ball.castShadow=true;wd.S.add(ball);
  shot.u={B:{value:v3()},L:{value:v3()},Q:{value:v3()},p:{value:0}};const lm=(wall)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:shot.u,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:wall?`varying vec3 w;uniform vec3 B,L,Q;uniform float p;void main(){float d=min(min(w.x-L.x,Q.x-w.x),2.44-w.y);float k=1.-smoothstep(.02,.10,d);gl_FragColor=vec4(mix(vec3(.95,.10,.16),vec3(1.,.90,.82),k),p*mix(.42,.95,k));}`:`varying vec3 w;uniform vec3 B,L,Q;uniform float p;float e(vec2 a,vec2 q){vec2 d=normalize(a-B.xz),v=q-B.xz;return abs(v.x*d.y-v.y*d.x);}void main(){vec2 q=w.xz;float d=min(e(L.xz,q),e(Q.xz,q)),k=1.-smoothstep(.035,.11,d),g=exp(-d*3.2);float z=(B.z-q.y)/B.z,f=(1.-smoothstep(p-.16,p,z)*step(p,.985));vec3 c=mix(mix(vec3(.80,.05,.12),vec3(1.,.27,.30),g),vec3(1.,.92,.84),k);gl_FragColor=vec4(c,f*mix(.70,1.,k));}`});
  for(const k of['red','wall']){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(1800),3));shot[k]=new THREE.Mesh(g,lm(k==='wall'));shot[k].frustumCulled=false;shot[k].renderOrder=2;wd.S.add(shot[k])}shot.gap=flat('#ffd23a',.75);shot.gapE=flat('#fff3b8',1);trail=flat('#ffd23a',.95);
  BC=await(await fetch('broadcast.json')).json();
  if(FOOT)for(let f=231;f<=268;f++){const im=new Image();im.src=`footage/f${f}.jpg`;await im.decode();foot[f]=im}
  window.ready=true}
function players(f){
  for(const k in P){const[px,pz]=sp(TR[k],f),d=lin(LEN[k],f)[0],e=.75,v=(lin(LEN[k],f+e)[0]-lin(LEN[k],Math.max(226,f-e))[0])/(2*e)*30;
    const base=v<.7?POSE.stand:mix(POSE.stand,run(d/lerp(1.7,3.4,clamp(v/7)),clamp(v/6.5)),clamp((v-.7)/1.2));
    const A=ACT[k];let i=0;while(i<A.length-2&&f>A[i+1][0])i++;const a=A[i],b=A[i+1],s=clamp((f-a[0])/(b[0]-a[0])),ss=s*s*(3-2*s),po=q=>q[1]?POSE[q[1]]:base;
    P[k].set(px,pz,lerp(a[2],b[2],ss)*Math.PI/180,mix(po(a),po(b),ss))}
  const b=lin(BALL,f);ball.position.set(b[0],Math.max(.115,b[1]),b[2]);ball.rotation.set(-f*.55,0,f*.2);return b}
// cameras: [t, px,py,pz, tx,ty,tz, fov]
const CAMS=[
  {a:0,b:1.25,broadcast:1},
  {a:1.25,b:2.5,face:1},
  {a:2.5,b:6.9,k:[[2.5,2.62,1.32,22.0,2.0,.95,10,44],[3.35,2.55,1.2,21.3,2.0,.95,10,44],[4.0,4.3,2.7,21.6,.9,.5,8,46],[5.05,4.2,2.7,21.3,.9,.5,8,46],[5.7,.1,2.7,21.6,3.0,.5,8,47],[6.9,.2,2.65,21.3,3.1,.5,8,46]]},
  {a:6.9,b:8.45,k:[[6.9,4.3,.4,12.2,2.15,.85,16.4,40],[7.8,3.9,.34,12.0,2.2,.8,16.2,40],[8.45,3.5,.3,11.6,2.3,.75,15.6,44]]},
  {a:8.45,b:10.8,k:[[8.45,2.0,15.5,15.5,1.9,0,8.9,34],[10.8,2.0,10.2,12.6,2.0,0,8.7,34]]},
  {a:10.8,b:12.1,k:[[10.8,2.75,.4,5.6,2.0,.42,10,54],[11.3,2.3,.45,4.4,1.9,.45,9.4,54],[12.1,1.0,.6,2.6,1.5,.6,8.6,56]]},
  {a:12.1,b:13.45,k:[[12.1,-2.4,1.2,7.6,.35,.85,.6,46],[13.45,-2.9,1.0,6.8,-.35,.75,.2,48]]},
  {a:13.45,b:16.5,k:[[13.45,-3.0,.9,-3.9,-.9,1.0,8,52],[14.5,-2.6,1.15,-4.8,-.7,1.3,8,52],[16.5,-2.2,1.3,-5.1,-.5,1.6,8,52]]}];
function camera(t,f){const s=CAMS.find(c=>t<c.b)||CAMS[CAMS.length-1];cam.clearViewOffset();wd.S.fog.near=s.broadcast||t<2.4?900:60;wd.S.fog.far=s.broadcast||t<2.4?1000:230;cam.up.set(0,1,0);let cr=null;
  if(s.broadcast){const f0=Math.floor(clamp(f,227,298)),q=BC.f[f0],q2=BC.f[f0+1],k=f-f0,[yaw,pit,rol,fl]=q.map((v,i)=>lerp(v,q2[i],k));cam.position.set(...BC.pos);const d=v3(Math.sin(yaw)*Math.cos(pit),Math.sin(pit),-Math.cos(yaw)*Math.cos(pit));cam.fov=2*Math.atan(478/fl)*180/Math.PI;cam.aspect=2096/956;cam.lookAt(cam.position.clone().add(d));cam.rotateZ(-rol*-1);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const[bx]=sp(TR.bat,f),[,bz]=sp(TR.bat,f);const p=v3(bx,1,bz).project(cam);const wpx=956*W/H;const cx=clamp((p.x*.5+.5)*2096-wpx*lerp(.36,.42,t),12,2096-wpx);cr=[cx,0,wpx,956];cam.setViewOffset(2096,956,...cr);return cr}
  if(s.face){const b=P.bat,g=b.g;g.updateMatrixWorld(true);const h=b.fr.Head,q=(X,Y,Z)=>v3(X,Y,Z).applyQuaternion(h.R).add(h.p).applyMatrix4(g.matrixWorld),k=sm((t-s.a)/(s.b-s.a));const p=q(lerp(.40,.24,k),0,lerp(1.05,.84,k)),l=q(0,lerp(.045,.065,k),.08);p.y=l.y+.04;cam.fov=34;cam.aspect=W/H;cam.position.copy(p);cam.lookAt(l);cam.updateProjectionMatrix();return null}
  const c=sp(s.k.map(a=>a),t);cam.fov=c[6];cam.aspect=W/H;cam.position.set(c[0],c[1],c[2]);cam.lookAt(c[3],c[4],c[5]);cam.updateProjectionMatrix();return null}
const proj=p=>{const q=v3(...p).project(cam);return[(q.x*.5+.5)*W,(.5-q.y*.5)*H]};
// ---- 2-D ----
const font=(s,w=900,st='62%')=>{x.font=`${w} ${s}px Arc`;x.fontStretch=st==='62%'?'extra-condensed':'normal'};
function txt(s,X,Y,size,col='#fff',o={}){x.save();x.translate(X,Y);if(o.rot)x.rotate(o.rot);if(o.sc!=null)x.scale(o.sc,o.sc);if(o.skew)x.transform(1,0,-.16,1,0,0);o.cap?x.font=`700 ${size}px Cap`:font(size,o.w||900,o.st);x.textAlign=o.al||'center';x.globalAlpha=o.a??1;x.shadowColor='rgba(0,0,0,.65)';x.shadowBlur=size*.16;x.shadowOffsetY=size*.05;x.fillStyle=col;x.fillText(s,0,0);if(o.cap){x.shadowColor='transparent';x.strokeStyle=col;x.lineWidth=size*.032;x.lineJoin='round';x.strokeText(s,0,0)}x.restore()}
// captions: [start, end, [words], accent index]
function captions(t){for(const p of VO.phrases){if(!p.show)continue;const a=p.at-.04,nx=VO.phrases.find(q=>q.at>p.at),b=Math.min(p.end+.22,nx.at-.03);if(t<a||t>b)continue;const size=78;x.font=`700 ${size}px Cap`;const sp0=size*.24;let lines=[[]],w=0;p.words.forEach(([s,ts],i)=>{const l=x.measureText(s).width;if(w+l>900){lines.push([]);w=0}lines[lines.length-1].push([s,l,i,ts]);w+=l+sp0});
  lines.forEach((L,j)=>{const tot=L.reduce((s,q)=>s+q[1]+sp0,-sp0);let X=540-tot/2;for(const[s,l,i,ts]of L){const k=(t-ts+.04)/.12;if(k>0)txt(s,X+l/2,(p.at>3.9&&p.at<7?490:1575)+j*size*1.25+(1-out(k))*24,size,i===p.accent?'#ffcf5a':'#fff3d6',{cap:1,a:clamp(k*2)*clamp((b-t)/.06)});X+=l+sp0}})}}
function tag(t,a,b,s,col){if(t<a||t>b)return;const k=back((t-a)/.25);x.save();x.translate(540,330);x.scale(lerp(.7,1,k),lerp(.7,1,k));x.globalAlpha=clamp((t-a)/.1)*clamp((b-t)/.1);font(104);const w=x.measureText(s).width+84;x.transform(1,0,-.14,1,0,0);x.fillStyle=col;x.fillRect(-w/2,-92,w,124);x.fillStyle='#fff';x.textAlign='center';x.fillText(s,0,8);x.restore()}
function sticker(k,a,n,u,l){x.save();x.translate(540,470);x.scale(k,k);x.rotate(-.07);x.transform(1,0,-.16,1,0,0);const bar=(s,y,z)=>{font(z,850,'n');const w=x.measureText(s).width;x.fillStyle='#0d1a20';x.fillRect(-w/2-26,y-z*.92,w+52,z*1.24);x.fillStyle='#fff';x.textAlign='center';x.fillText(s,0,y)};font(300);const w1=x.measureText(n).width;font(120);const w2=x.measureText(u).width,X=-(w1+w2+14)/2;for(const[dx,dy,c]of[[9,11,'#0d1a20'],[0,0,'#ffe14a']]){x.fillStyle=c;x.textAlign='left';font(300);x.fillText(n,X+dx,40+dy);font(120);x.fillText(u,X+w1+14+dx,40+dy)}bar(a,-216,56);bar(l,128,56);x.restore()}
function mark(X,Y,s,ang,a=1){x.save();x.globalAlpha=a;x.translate(X,Y);x.lineCap='round';x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=s*.03;x.beginPath();x.moveTo(-s*.4,0);x.lineTo(s*.4,0);x.stroke();x.rotate(ang);x.strokeStyle='#c9dcea';x.lineWidth=s*.05;x.beginPath();x.moveTo(-s*.4,0);x.lineTo(s*.4,0);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(0,0,s*.11,0,7);x.fill();x.restore()}
function seek(T){const t=lin(VO.warp,T)[0];
  const f=fr(t),b=players(f);const cr=camera(t,f);
  // shooting lanes, on the grass from the ball
  const B=[b[0],.03,b[2]],lane=(xa,xb,p,stop)=>{const q=X=>[B[0]+(X-B[0])*p,.03,B[2]*(1-p)];if(p<=.01){poly(shot.red,[]);poly(shot.wall,[]);return}shot.u.B.value.set(...B);shot.u.L.value.set(xa,0,0);shot.u.Q.value.set(xb,0,0);const l=q(xa),r=q(xb);B[1]=l[1]=r[1]=.045;poly(shot.red,[[B,l,r]]);shot.u.p.value=p;poly(shot.wall,p>.98?[[[xa,.03,.02],[xb,.03,.02],[xa,2.44,.02]],[[xb,.03,.02],[xb,2.44,.02],[xa,2.44,.02]]]:[])};
  if(t>=3.55&&t<5.15)lane(-3.6,-.35,out((t-3.55)/.45));else if(t>=5.25&&t<6.9)lane(.8,3.6,out((t-5.25)/.45));else lane(0,0,0);
  // gap marker
  const top=t>=8.45&&t<10.8;const[gl,gr]=lin(GAP,f);
  if(top){const z=9.0,p=out((t-8.6)/.35);const c=(gl+gr)/2,hw=(gr-gl)/2*p;poly(shot.gap,[[[c-hw,.03,z-1.6],[c+hw,.03,z-1.6],[c-hw,.03,z+1.6]],[[c+hw,.03,z-1.6],[c+hw,.03,z+1.6],[c-hw,.03,z+1.6]]]);shot.gap.material.opacity=.42;
    const L=[];for(const X of[c-hw,c+hw])L.push([[X-.035,.04,z-1.6],[X+.035,.04,z-1.6],[X-.035,.04,z+1.6]],[[X+.035,.04,z-1.6],[X+.035,.04,z+1.6],[X-.035,.04,z+1.6]]);poly(shot.gapE,L)}else{poly(shot.gap,[]);poly(shot.gapE,[])}
  // ball trail
  if(f>269.2&&t<15.6){const T=[],n=18,f0=Math.max(269,f-(t>13.45?26:7));for(let i=0;i<=n;i++){const q=lin(BALL,lerp(f0,Math.min(f,294),i/n));T.push([q[0],Math.max(.05,q[1]),q[2]])}ribbon(trail,T,.045);trail.material.opacity=t>13.45?.85*clamp((15-t)/.6):.9}else poly(trail,[]);
  wd.bulge(f>291?.55*Math.exp(-(f-291)*.12)*Math.cos((f-291)*.45)+.12:0,-2.75,.4);
  const fl=(t>=1.25&&t<2.5)||(t>=6.9&&t<8.45);wd.sun.position.set(...(fl?[-17,19,-12]:[-14,30,24]));
  {const d=cam.getWorldDirection(v3()),hgt=Math.max(.2,cam.position.y),R0=clamp(hgt*3.2,5,9);wd.grass(cam.position.x+d.x*R0*.85,cam.position.z+d.z*R0*.85,R0)}wd.score(f>292?1:0);
  x.globalAlpha=1;const near=t>=1.25&&t<2.5;
  if(near){const vis=wd.S.children.map(o=>o.visible),me=P.bat.g,bgc=wd.S.background;me.visible=false;R.render(wd.S,cam);x.filter='blur(9px)';x.drawImage(R.domElement,-20,-36,W+40,H+72);x.filter='none';
    wd.S.children.forEach(o=>{if(!o.isLight&&o!==me)o.visible=false});me.visible=true;wd.S.background=null;R.setClearColor(0,0);R.render(wd.S,cam);x.drawImage(R.domElement,0,0,W,H);wd.S.background=bgc;wd.S.children.forEach((o,i)=>o.visible=vis[i])}
  else{R.render(wd.S,cam);x.drawImage(R.domElement,0,0,W,H)}
  x.save();x.globalCompositeOperation='screen';x.globalAlpha=.08;x.filter='blur(16px)';x.drawImage(cv,0,0);x.restore();
  // impact frame on the strike
  if(t>=7.72&&t<8.02){const q=proj([b[0],Math.max(.12,b[1]),b[2]]),k=(t-7.72)/.30,a=1-k*k;x.save();x.globalCompositeOperation='screen';let g=x.createRadialGradient(...q,0,...q,900);g.addColorStop(0,`rgba(255,250,200,${a})`);g.addColorStop(.18,`rgba(255,205,70,${.75*a})`);g.addColorStop(1,'rgba(255,170,30,0)');x.fillStyle=g;x.fillRect(0,0,W,H);x.globalCompositeOperation='source-over';for(let i=0;i<34;i++){const an=i*2.39996,w=.012+.02*((i*37)%10)/10,r0=130+((i*53)%10)*22+k*420;x.fillStyle=i%3?`rgba(255,214,84,${.9*a})`:`rgba(255,250,225,${a})`;x.beginPath();x.moveTo(q[0]+Math.cos(an)*r0,q[1]+Math.sin(an)*r0);x.lineTo(q[0]+Math.cos(an-w)*2400,q[1]+Math.sin(an-w)*2400);x.lineTo(q[0]+Math.cos(an+w)*2400,q[1]+Math.sin(an+w)*2400);x.fill()}x.restore()}
  // blue "what if" grade
  const wi=(t>=3.5&&t<5.17)||(t>=5.2&&t<6.9);
  if(wi){x.save();x.globalCompositeOperation='multiply';x.fillStyle='rgba(112,134,205,.72)';x.fillRect(0,0,W,H);x.restore()}
  // footage -> drawing wipe
  if(FOOT&&t<1.05){const im=foot[Math.round(clamp(f,231,268))],p=sm((t-.62)/.42),sl=360,X=-sl+(W+2*sl)*p;x.save();x.beginPath();x.moveTo(X+sl,0);x.lineTo(W+900,0);x.lineTo(W+900,H);x.lineTo(X-sl,H);x.closePath();if(p>0)x.clip();x.drawImage(im,...cr,0,0,W,H);x.restore();
    if(p>0&&p<1){x.save();x.strokeStyle='#ffd23a';x.lineWidth=16;x.shadowColor='#ffb000';x.shadowBlur=50;x.beginPath();x.moveTo(X+sl,-20);x.lineTo(X-sl,H+20);x.stroke();x.lineWidth=4;x.strokeStyle='#fff';for(let i=0;i<9;i++){const o=30+i*i*5;x.globalAlpha=.7-i*.07;x.beginPath();const y0=(i*431)%1500;const xx=y=>X+sl-(y/H)*2*sl+o;x.moveTo(xx(y0),y0);x.lineTo(xx(y0+260),y0+260);x.stroke()}x.restore()}}
  // vignette
  let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(6,5,18,.45)');g.addColorStop(.22,'rgba(6,5,18,0)');g.addColorStop(.66,'rgba(6,5,18,0)');g.addColorStop(1,'rgba(6,5,18,.6)');x.fillStyle=g;x.fillRect(0,0,W,H);
  tag(t,3.55,5.12,'SOLA VURURSAN','#d9202a');tag(t,5.25,6.88,'SAĞA VURURSAN','#d9202a');
  if(wi){const p=t<5.2?t-4.15:t-5.85;if(p>0){const k=t<5.2?'d1':'d2',q=proj([P[k].g.position.x,1.0,P[k].g.position.z]);const s=back(p/.22);x.save();x.translate(q[0],q[1]);x.scale(s,s);x.strokeStyle='#fff';x.lineCap='round';for(const[w,c]of[[34,'rgba(0,0,0,.45)'],[22,'#ff2b34']]){x.lineWidth=w;x.strokeStyle=c;x.beginPath();x.moveTo(-62,-62);x.lineTo(62,62);x.moveTo(62,-62);x.lineTo(-62,62);x.stroke()}x.restore()}}
  if(top&&t>8.75){const m=gr-gl,k=back((t-8.75)/.25),a=proj([gl,.05,7.2]),c=proj([gr,.05,7.2]);x.save();x.strokeStyle='#fff';x.lineWidth=7;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(c[0],c[1]);for(const q of[a,c]){x.moveTo(q[0],q[1]-20);x.lineTo(q[0],q[1]+20)}x.stroke();x.restore();
    const s=(m<.85?.8:m).toFixed(1).replace('.',','),mx=(a[0]+c[0])/2;sticker(k,'YAKLAŞIK',s,'m','İKİ AYAK ARASI')}
  if(t>10.8&&t<11.25){const k=(t-10.8)/.45,q=proj([2.1,.14,8.8]);x.save();x.translate(...q);x.strokeStyle='#ffd23a';x.lineCap='round';x.globalAlpha=1-k;for(let i=0;i<11;i++){const a=i/11*6.283+.2,r=70+out(k)*190;x.lineWidth=12*(1-k)+2;x.beginPath();x.moveTo(Math.cos(a)*r,Math.sin(a)*r);x.lineTo(Math.cos(a)*(r+70*(1-k)),Math.sin(a)*(r+70*(1-k)));x.stroke()}x.restore()}
  captions(T);
  if(t>13.95){const k=back((t-13.95)/.3);txt('GOL',540,520,430,'#ffc531',{sc:lerp(1.7,1,out((t-13.95)/.22)),skew:1,a:clamp((t-13.95)/.08)*clamp((14.95-t)/.12)})}
  if(t>15){const a=clamp((t-15)/.2);x.fillStyle=`rgba(10,8,24,${.74*a})`;x.fillRect(0,0,W,H);txt('80 SANTİM.',540,800,190,'#fff',{a,sc:lerp(1.12,1,out((t-15)/.3))});txt('SEN NEREYE VURURDUN?',540,900,82,'#ffc531',{a:clamp((t-15.2)/.2)});mark(540,1080,190,-.63*back((t-15.2)/.5),clamp((t-15.15)/.15));txt('PİVOT',540,1260,96,'#fff',{a:clamp((t-15.25)/.2)});txt('Konumlar maç görüntüsünden ölçüldü, yaklaşıktır',540,1680,38,'#c9dcea',{w:600,a:clamp((t-15.3)/.2),st:'n'})}
  else{mark(96,150,74,-.63);txt('PİVOT',150,166,46,'#fff',{al:'left',w:850,a:.95})}
}
window.seek=seek;window.info={DUR,FPS};init().catch(e=>{window.err=String(e.stack||e)});
