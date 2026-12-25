import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const gm=new THREE.DataTexture(new Uint8Array([96,176,255,255]),4,1,THREE.RedFormat);gm.minFilter=gm.magFilter=THREE.NearestFilter;gm.needsUpdate=true;
export const toon=(color,o={})=>new THREE.MeshToonMaterial({color,gradientMap:gm,...o});
const lathe=(p,n=18)=>new THREE.LatheGeometry(p.map(([r,y])=>new THREE.Vector2(r,y)),n);
const cap=(a,b,m=[])=>lathe([[.001,-a*.8],[a*.7,-a*.5],[a,0],...m,[b,1],[b*.7,1+b*.6],[.001,1+b*.9]]);
function loft(R){ // rings: [v, halfW, halfD, zOff]; u=0.5 is the middle of the back
  const n=28,p=[],uv=[],ix=[];
  R.forEach(([v,w,d,z=0])=>{for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,s=Math.sin(a),c=Math.cos(a);
    const q=.85;p.push(w*Math.sign(s)*Math.abs(s)**q,v,z+d*Math.sign(c)*Math.abs(c)**q);uv.push(i/n,v)}});
  for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;ix.push(a,a+1,b,b,a+1,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
const G={
  thigh:cap(.088,.06,[[.086,.35]]),shin:cap(.057,.04,[[.066,.28],[.05,.65]]),
  short:lathe([[.001,-.12],[.095,-.1],[.118,.05],[.12,.4],[.128,1],[.11,1.0],[.001,.98]]),
  upper:cap(.052,.042),fore:cap(.044,.032),sleeve:lathe([[.001,-.2],[.05,-.16],[.074,.02],[.076,.5],[.08,1],[.001,1]]),
  hand:new THREE.SphereGeometry(1,12,10),ball:new THREE.SphereGeometry(1,20,14),
  torso:loft([[-.1,.172,.134],[.05,.172,.132],[.18,.164,.124],[.35,.160,.116],[.6,.185,.125],[.78,.205,.125],[.88,.195,.108],[.95,.13,.085],[1,.066,.066],[1.02,.06,.06]]),
  pelvis:loft([[-.34,.02,.02],[-.28,.12,.09],[-.12,.168,.125],[.0,.160,.118],[.1,.14,.10],[.11,.01,.01]]),
  neck:cap(.058,.055),
};
export const makeTex=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
export const KIT={
  gs:{shorts:'#f6f2ec',sock:'#b3151f',boot:'#f4f4f4',sleeve:['#d9202a','#ff9d1c'],num:'#fff',body(x,w,h){x.fillStyle='#c0131f';x.fillRect(0,0,w,h);x.fillStyle='#ff9a17';x.fillRect(w*.5,0,w*.25,h);x.fillRect(0,0,w*.25,h)}},
  fcb:{shorts:'#4a2bb0',sock:'#17171c',boot:'#f7d9c8',sleeve:['#25252e','#25252e'],num:'#d9b56b',body(x,w,h){x.fillStyle='#25252e';x.fillRect(0,0,w,h);x.fillStyle='#4a2bb0';x.fillRect(0,h*.95,w,h*.05)}},
  gk:{shorts:'#8f98a3',sock:'#8f98a3',boot:'#fff3a8',sleeve:['#9aa4b0','#9aa4b0'],glove:'#fdf6d8',num:'#fff',body(x,w,h){x.fillStyle='#9aa4b0';x.fillRect(0,0,w,h)}},
  ref:{shorts:'#16181c',sock:'#23b5ee',boot:'#16181c',sleeve:['#23b5ee','#23b5ee'],num:null,body(x,w,h){x.fillStyle='#23b5ee';x.fillRect(0,0,w,h)}},
};
const Y=V(0,1,0),q=new THREE.Quaternion(),m4=new THREE.Matrix4();
export class Player{
  constructor({kit,num,name='',skin='#c98d62',hair='#1c1513',style='short',boot,h=1}){
    const K=KIT[kit];this.g=new THREE.Group();this.h=h;const p=this.p={};
    const sk=toon(skin),add=(k,g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;this.g.add(o);return p[k]=o};
    const tex=makeTex(1024,512,(x,w,h)=>{K.body(x,w,h);if(K.num){x.fillStyle=K.num;x.textAlign='center';x.save();x.translate(w/2,0);x.font='900 62px Arc';x.scale(.62,1);x.fillText(name,0,h*.24);x.restore();
      x.save();x.translate(w/2,h*.6);x.scale(.66,1);x.font='900 220px Arc';x.fillText(num,0,0);x.restore()}});
    add('torso',G.torso,toon('#fff',{map:tex,side:THREE.DoubleSide}));add('pelvis',G.pelvis,toon(K.shorts));add('neck',G.neck,sk);
    const head=p.head=new THREE.Group();this.g.add(head);const hm=(g,m,s,o)=>{const e=new THREE.Mesh(g,m);e.scale.set(...s);e.position.set(...o);e.castShadow=true;head.add(e);return e};
    hm(G.ball,sk,[.088,.118,.104],[0,0,0]);hm(G.ball,sk,[.062,.05,.07],[0,-.075,.028]);hm(G.ball,sk,[.015,.026,.02],[0,-.01,.104]);
    for(const s of[-1,1]){hm(G.ball,sk,[.014,.03,.02],[s*.088,-.01,-.005]);hm(G.ball,toon('#fff'),[.017,.009,.01],[s*.034,.018,.092]);hm(G.ball,toon('#15110f'),[.008,.009,.008],[s*.034,.018,.098]);hm(G.ball,toon(hair==='#e8d59a'?'#1c1513':hair),[.024,.006,.012],[s*.036,.04,.094])}
    hm(G.ball,toon('#7a3b32'),[.026,.006,.01],[0,-.062,.092]);
    const hr=toon(hair);const cg=new THREE.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI*.52);
    const c=hm(cg,hr,[.096,.112,.112],[0,.02,-.012]);c.rotation.x=-.32;hm(G.ball,hr,[.085,.075,.05],[0,.015,-.065]);
    if(style==='afro')hm(G.ball,hr,[.125,.12,.12],[0,.06,-.025]);
    if(style==='dread')for(let i=0;i<13;i++){const a=(i/12-.5)*3.6+Math.PI;hm(G.ball,hr,[.022,.085,.022],[Math.sin(a)*.1,-.03,Math.cos(a)*.095])}
    if(style==='flat')hm(G.ball,hr,[.09,.055,.095],[0,.1,-.005]);
    ['L','R'].forEach((s,i)=>{add('thigh'+s,G.thigh,sk);add('shin'+s,G.shin,toon(K.sock));add('short'+s,G.short,toon(K.shorts));add('upper'+s,G.upper,K.glove?toon(K.sleeve[0]):sk);add('fore'+s,G.fore,K.glove?toon(K.sleeve[0]):sk);
      add('sleeve'+s,G.sleeve,toon(K.sleeve[i]));add('hand'+s,G.hand,K.glove?toon(K.glove):sk);p['hand'+s].scale.setScalar(K.glove?.075:.045);
      const f=p['foot'+s]=new THREE.Group();this.g.add(f);const bm=toon(boot||K.boot);const e=new THREE.Mesh(G.ball,bm);e.scale.set(.05,.046,.135);e.position.set(0,-.03,.065);e.castShadow=true;f.add(e);const e2=new THREE.Mesh(G.ball,bm);e2.scale.set(.044,.06,.06);e2.position.set(0,-.01,-.01);f.add(e2)})
  }
  limb(o,a,b,f0=0,f1=1){const A=a.clone().lerp(b,f0),B=a.clone().lerp(b,f1),d=B.clone().sub(A),l=d.length();o.position.copy(A);o.scale.set(1,l,1);o.quaternion.setFromUnitVectors(Y,d.multiplyScalar(1/l))}
  set(x,z,yaw,P){ // P: pelvis [x,y,z], lean (fwd), side, twist, fL,fR,hL,hR ([right,up,fwd]), pL/pR foot pitch, look
    this.g.position.set(x,0,z);this.g.rotation.set(0,Math.PI-yaw,0);this.g.scale.setScalar(this.h); // local +z forward, local x mirrored (right = -x)
    const L=a=>V(-a[0],a[1],a[2]),p=this.p,pel=L(P.pel);
    const up=V(-Math.sin(P.side),Math.cos(P.lean)*Math.cos(P.side),Math.sin(P.lean)).normalize();
    const f0=V(-Math.sin(P.twist),0,Math.cos(P.twist)),xA=up.clone().cross(f0).normalize(),fw=xA.clone().cross(up).normalize();
    m4.makeBasis(xA,up,fw);q.setFromRotationMatrix(m4);
    const TL=.56,neck=pel.clone().addScaledVector(up,TL);
    p.torso.position.copy(pel);p.torso.quaternion.copy(q);p.torso.scale.set(1,TL,1);
    const hipX=V(1,0,0).lerp(xA,.35).normalize();const pq=new THREE.Quaternion().slerp(q,.6);p.pelvis.position.copy(pel);p.pelvis.quaternion.copy(pq);p.pelvis.scale.set(1,.56,1);
    const hu=up.clone().lerp(Y,.55).normalize();const hd=neck.clone().addScaledVector(hu,.178);this.limb(p.neck,neck.clone().addScaledVector(up,-.03),hd,0,.7);
    p.head.position.copy(hd);p.head.scale.setScalar(1.1);p.head.rotation.set(P.nod||0,-(P.look||0),0);
    for(const s of['L','R']){const k=s==='R'?-1:1; // right side = -x
      const hip=pel.clone().addScaledVector(hipX,k*.095).addScaledVector(up,-.07);const ft=L(P['f'+s]);
      const kn=this.ik(hip,ft,.445,.445,V(k*.18+(P.knee||0)*k,0.05,1));
      this.limb(p['thigh'+s],hip,kn);this.limb(p['short'+s],hip,kn,0,.72);this.limb(p['shin'+s],kn,ft);
      const f=p['foot'+s];f.position.copy(ft);f.rotation.set(P['p'+s]||0,k*.18,0);
      const sh=neck.clone().addScaledVector(up,-.085).addScaledVector(xA,k*.2);const hh=L(P['h'+s]).add(V(pel.x,pel.y+.0,pel.z));
      const el=this.ik(sh,hh,.3,.28,V(k*.7,-.35,-1));this.limb(p['upper'+s],sh,el);this.limb(p['sleeve'+s],sh,el,0,.62);this.limb(p['fore'+s],el,hh);p['hand'+s].position.copy(hh)}
  }
  ik(a,b,l1,l2,pole){const d=b.clone().sub(a);let D=d.length();const mx=(l1+l2)*.998;if(D>mx){b.copy(a).addScaledVector(d,mx/D);D=mx;d.copy(b).sub(a)}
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
