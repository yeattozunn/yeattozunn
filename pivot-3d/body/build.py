# /// script
# dependencies=["numpy","scipy"]
# ///
# Builds the rigged footballer mesh (skin, hair, eyes, shirt, shorts, socks, boots) from the CC0 MakeHuman/MPFB2 data
# that ships in the `anny` wheel.  usage: uv run body/build.py <.../anny/data/mpfb2>
import sys,json,gzip,numpy as np
from scipy.sparse import coo_matrix,diags
D=sys.argv[1];nrm=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
V0=[];F=[];g=''
for l in open(f'{D}/3dobjs/base.obj'):
    if l[:2]=='v ':V0.append([float(q) for q in l.split()[1:4]])
    elif l[:2]=='g ':g=l[2:].strip()
    elif l[:2]=='f ':F.append((g,[int(q.split('/')[0])-1 for q in l.split()[1:]]))
V0=np.array(V0)
def target(p,k):
    d=np.zeros_like(V0)
    for l in gzip.open(f'{D}/targets/{p}.target.gz','rt'):
        if l[0]!='#' and l.strip():a=l.split();d[int(a[0])]=[float(q) for q in a[1:4]]
    return d*k
W=json.load(open(f'{D}/rigs/standard/weights.mixamo.json'))['weights'];RIG=json.load(open(f'{D}/rigs/standard/rig.mixamo.json'))['bones']
GR=json.load(open(f'{D}/mesh_metadata/basemesh_vertex_groups.json'))
idx=lambda n:np.concatenate([np.arange(a,b+1) for a,b in GR[n]])
B=['Hips','Spine','Spine1','Spine2','Neck','Head']+[s+b for s in('Left','Right') for b in('Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase')]
def build(eth,name,warp=None):
    M='macrodetails/';V=V0.copy()
    for e,k in eth.items():V+=target(M+f'{e}-male-young',k)
    for m,w,k in[('maxmuscle','averageweight',.30),('averagemuscle','averageweight',.30),('maxmuscle','minweight',.25),('averagemuscle','minweight',.15)]:
        V+=target(M+f'universal-male-young-{m}-{w}',k)+target(M+f'proportions/male-young-{m}-{w}-idealproportions',k*.7)
    body=idx('body');lo=V[body,1].min();s=1.80/(V[body,1].max()-lo);V=(V-[0,lo,0])*s
    if warp:  # bend the head in x/y so its face landmarks land on the measured ones
        from scipy.interpolate import RBFInterpolator
        k=np.load(warp);a=np.array([(x,y) for y in(1.40,1.46,1.52) for x in(-.2,-.08,0,.08,.2)]+[(-.05,1.86),(0,1.88),(.05,1.86)]);S_=np.r_[k['src'],a];D_=np.r_[k['dst']-k['src'],a*0]
        S_,i=np.unique(S_.round(5),axis=0,return_index=True);R_=RBFInterpolator(S_,D_[i],kernel='thin_plate_spline',smoothing=2e-6)
        m=np.where((V[:,1]>1.46)&(np.abs(V[:,0])<.12))[0];V[m,:2]+=R_(V[m,:2])*np.clip((V[m,1]-1.46)/.05,0,1)[:,None]
        for e in('l','r'):  # eyeballs stay round: move them as a whole
            g_=idx(f'helper-{e}-eye');b0=(V0+(V-V0))[g_];c=b0.mean(0);d=b0-c;q=np.linalg.norm(d,axis=1).max();V[g_]=c+nrm(d)*np.linalg.norm(d[:,2]).max()/np.sqrt(len(d))*0+nrm(d)*np.abs(d[:,2]).max()
    J=lambda e:V[idx(e['cube_name'])].mean(0) if e['strategy']=='CUBE' else V[e['vertex_indices']].mean(0)
    H={k.split(':')[1]:J(b['head']) for k,b in RIG.items()};TL={k.split(':')[1]:J(b['tail']) for k,b in RIG.items()}
    w=np.zeros((len(V),len(B)));
    fing={}
    for k,L in W.items():
        b=k.split(':')[1];n=b
        if b not in B:n=b[:b.index('Hand')]+'Hand';fing[b]=np.zeros(len(V));
        for i,q in L:
            w[i,B.index(n)]+=q
            if b in fing:fing[b][i]=q
    # relaxed finger curl baked into the rest pose
    for s in('Left','Right'):
        fd=nrm(TL[s+'HandMiddle3']-H[s+'HandMiddle1']);ax=nrm(H[s+'HandIndex1']-H[s+'HandPinky1'])
        for f,an in(('Index',(18,26,16)),('Middle',(24,32,20)),('Ring',(30,36,22)),('Pinky',(34,38,24)),('Thumb',(8,12,10))):
            piv=[H[f'{s}Hand{f}{i}'].copy() for i in(1,2,3)]
            for i in(0,1,2):
                a=np.radians(an[i]);A=ax if f!='Thumb' else nrm(np.cross(fd,[0,-1,0]))*(1 if s=='Left' else 1)
                if np.cross(A,fd)[1]>0:A=-A   # bend downwards (palm faces the ground in the T-pose)
                c,q=np.cos(a),np.sin(a);R=lambda p:p*c+np.cross(A,p)*q+A*(p@A)[...,None]*(1-c)
                ww=sum(fing[f'{s}Hand{f}{j+1}'] for j in range(i,3))[:,None]
                V=V*(1-ww)+(R(V-piv[i])+piv[i])*ww
                for j in range(i+1,3):piv[j]=R(piv[j][None]-piv[i])[0]+piv[i]
    w/=np.maximum(w.sum(1,keepdims=True),1e-9)
    # continuous limb coordinates: 0..1 upper segment, 1..2 lower
    def seg(p,a,b):d=b-a;return (p-a)@d/(d@d)
    x=V[:,0]>0;arm=np.zeros(len(V));leg=np.zeros(len(V))
    for s,m in(('Left',x),('Right',~x)):
        a=seg(V,H[s+'Arm'],H[s+'ForeArm']);b=seg(V,H[s+'ForeArm'],H[s+'Hand']);v=np.where(b>0,1+b,np.minimum(a,1));aw=w[:,[B.index(s+k) for k in('Arm','ForeArm','Hand')]].sum(1);v=np.where(aw>.5,v,np.minimum(v,.12));arm[m]=v[m]
        a=seg(V,H[s+'UpLeg'],H[s+'Leg']);b=seg(V,H[s+'Leg'],H[s+'Foot']);v=np.where(b>0,1+b,np.minimum(a,1));leg[m]=np.where(aw>.5,-1,v)[m]
    BF=np.array([f for g,f in F if g=='body']);tri=lambda q:np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
    n0=len(V);E=np.concatenate([BF[:,[a,(a+1)%4]] for a in range(4)]);E=np.concatenate([E,E[:,::-1]])
    A=(coo_matrix((np.ones(len(E)),E.T),(n0,n0)).tocsr()>0).astype(float)
    def normals(P,q):
        t=tri(q);c=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);N=np.zeros_like(P)
        for i in range(3):np.add.at(N,t[:,i],c)
        return nrm(N)
    def smooth(P,q,it,lam=.6):
        e=np.concatenate([q[:,[a,(a+1)%4]] for a in range(4)]);e=np.concatenate([e,e[:,::-1]]);S=(coo_matrix((np.ones(len(e)),e.T),(n0,n0)).tocsr()>0).astype(float)
        d=np.asarray(S.sum(1)).ravel();S=diags(1/np.maximum(d,1))@S
        for _ in range(it):P=P+lam*((S@P)-P)*(d>0)[:,None]
        return P
    N=normals(V,BF);hy=H['Hips'][1];parts=[]
    Aw=lambda *k:w[:,[B.index(s+b) for s in('Left','Right') for b in k]].sum(1)
    def add(pid,P,q,Nn=None,extra=None,ww=None):
        u=np.unique(q);r=np.full(len(P),-1);r[u]=np.arange(len(u));Nn=normals(P,q) if Nn is None else Nn
        parts.append(dict(pid=pid,P=P[u],N=Nn[u],R=V[u],W=(w if ww is None else ww)[u],arm=arm[u],leg=leg[u],ex=(extra if extra is not None else np.zeros(len(P)))[u],T=r[tri(q)]))
    # hair line: metres above the line, by azimuth round the head
    eL=V[idx('helper-l-eye')].mean(0);eR=V[idx('helper-r-eye')].mean(0);ey=(eL+eR)/2;hc=np.array([0,ey[1],H['Head'][2]+.005]);az=np.degrees(np.arctan2(np.abs(V[:,0]),V[:,2]-hc[2]))
    line=np.interp(az,[0,22,40,55,68,84,100,118,150,180],[.066,.068,.060,.035,-.012,-.004,.022,-.03,-.058,-.062]);hair=V[:,1]-ey[1]-line
    if warp:line=np.interp(az,[0,22,36,50,64,78,92,112,150,180],[.082,.078,.066,.036,-.004,-.02,.012,-.03,-.058,-.062])+.004*np.sin(V[:,0]*60)
    hair=V[:,1]-ey[1]-line
    ha=np.where((w[:,B.index('Head')]+w[:,B.index('Neck')]>.6)&(V[:,1]>ey[1]-.12),hair,-1)
    nk=H['Neck'];hem=hy-.150;collar=lambda p:p[:,1]-(nk[1]+.012+.55*(-(p[:,2]-nk[2]))*.6)
    cov=((V[:,1]>hem+.03)&(arm<.74)&(collar(V)<-.03)&(Aw('Hand')<.1))|((V[:,1]<=hem+.04)&(leg>-.5)&(leg<.80)&(Aw('Hand','ForeArm','Arm')<.1))
    add(0,V,BF,N,np.where(cov,-3,ha))
    # hair shell
    q=BF[(ha[BF]>-.012).all(1)];off=np.interp(hair,[-.012,0,.03,.06,.1],[-.002,.0015,.006,.016,.021])+.004*np.exp(-(az/45)**2)*(hair>0)
    if warp:off=np.interp(hair,[-.012,0,.03,.06,.1],[-.002,.001,.004,.010,.014])
    ph=smooth(V,q,3,.5);parts_h=ph+N*off[:,None];add(1,parts_h,q,None,ha)
    if warp:
        for e in('l','r'):
            q=np.array([f for g,f in F if g==f'helper-{e}-eyelashes-2']);add(9,V,q)
        # swept fringe: tapered locks walking over the scalp away from a parting on his left
        from scipy.spatial import cKDTree
        sk=np.where(ha>-.03)[0];hcn=np.array([0,ey[1]+.045,H['Head'][2]+.012]);dirs=nrm(V[sk]-hcn);rad=np.linalg.norm(V[sk]-hcn,axis=1);kd=cKDTree(dirs)
        def surf(d):
            ds,i=kd.query(d,k=6);ww=1/(ds+.02)**2;return (rad[i]*ww).sum()/ww.sum()
        rg=np.random.default_rng(4);LP=[];LQ=[];LS=[];LT=[]
        def lock(p0,dr,ln,wd,lift,shade,curl=0,nseg=9):
            d=nrm(p0-hcn);t=np.array(dr,float);C=[];step=ln/nseg
            for i in range(nseg+1):
                R0=surf(d);u=i/nseg;C.append(hcn+d*(R0+.004+lift*np.sin(np.pi*min(1,u*.92+.12))**.8));t=nrm(t-d*(t@d));sd=np.cross(d,t);t=nrm(t+sd*curl*step*10-np.array([0,.25,0])*u*.35);d=nrm(d*R0+t*step)
            C=np.array(C);o=len(LP);b=sum(len(a) for a in LP);rows=[]
            for i in range(nseg+1):
                u=i/nseg;tg=nrm(C[min(i+1,nseg)]-C[max(i-1,0)]);nn=nrm(C[i]-hcn);nn=nrm(nn-tg*(nn@tg));sd=np.cross(tg,nn);w_=wd*(np.sin(np.pi*(.03+.90*u**.75))**.7)*(1-u**5*.9);
                rows.append([C[i]+sd*np.cos(a)*w_+nn*np.sin(a)*w_*.42 for a in np.linspace(0,2*np.pi,8,endpoint=False)])
            LP.append(np.array(rows).reshape(-1,3));LS.append(np.full((nseg+1)*8,shade));LT.append(np.repeat(np.linspace(0,1,nseg+1),8))
            LQ.append(np.array([[b+i*8+j,b+i*8+(j+1)%8,b+(i+1)*8+(j+1)%8,b+(i+1)*8+j] for i in range(nseg) for j in range(8)]))
        top=ey[1]+.10
        for row,zz in enumerate(np.linspace(.090,-.080,26)):      # front to crown, relative to head centre
            for xx in np.linspace(.040,-.050,14):
                x_=xx+rg.normal()*.004;z_=zz+rg.normal()*.005;y_=np.sqrt(max(.0009,1-(x_/.082)**2-(z_/.105)**2))*.085 if (x_/.082)**2+(z_/.105)**2<1 else .03
                fr=np.clip((zz+.02)/.11,0,1);dv=[-1+rg.normal()*.12,.1,.10+.42*fr-.55*(1-fr)+rg.normal()*.12]
                lock(hcn+np.array([x_,y_,z_]),dv,(.055+.03*rg.random()+.018*fr)*np.clip((xx+.095)/.085,.42,1),.0044+.0026*rg.random(),.009+.013*fr+.006*rg.random(),rg.random(),curl=rg.normal()*.25)
        for zz in np.linspace(.080,-.06,24):                      # short side beyond the parting
            for k_ in range(3):lock(hcn+np.array([.043+.010*k_,.066-.012*k_,zz+rg.normal()*.004]),[1,-.5,.15+rg.normal()*.2],.034+.01*rg.random(),.0038,.003,rg.random()*.6,nseg=6)
        for a in np.linspace(-1.5,1.5,34):                        # crown to nape
            for k_ in range(3):lock(hcn+np.array([np.sin(a)*.055,.055-.02*k_,-np.cos(a)*.075-.01*k_]),[np.sin(a)*.5,-1,-np.cos(a)*.6],.027,.0046,.0025,rg.random()*.7,nseg=6)
        lp=np.concatenate(LP);lq=np.concatenate(LQ)[:,::-1];c_=np.cross(lp[lq[:,1]]-lp[lq[:,0]],lp[lq[:,3]]-lp[lq[:,0]]);ln_=np.zeros_like(lp)
        for i in range(4):np.add.at(ln_,lq[:,i],c_)
        lw=np.zeros((len(lp),len(B)));lw[:,B.index('Head')]=1
        parts.append(dict(pid=8,P=lp,N=nrm(lp-hcn),R=lp,W=lw,arm=np.concatenate(LT),leg=np.zeros(len(lp)),ex=np.concatenate(LS),T=tri(lq)))
    # eyes
    for e in('l','r'):
        q=np.array([f for g,f in F if g==f'helper-{e}-eye']);c=V[idx(f'helper-{e}-eye')].mean(0);ww=np.zeros_like(w);ww[:,B.index('Head')]=1
        z=nrm(V-c);add(2,V,q,z,np.hypot(z[:,0],z[:,1])*np.where(z[:,2]>0,1,9),ww)
    # shirt
    sel=(V[:,1]>hem-.05)&(arm<.995)&(collar(V)<.03)&(Aw('Hand')<.6);q=BF[sel[BF].all(1)]
    P=V+N*.004;P=smooth(P,q,14,.6);Nn=normals(P,q);dn=np.clip((nk[1]-.12-V[:,1])/(nk[1]-.12-hem),0,1)
    o=.016+.030*dn**1.2+.022*np.clip((arm-.15)/.6,0,1);P=P+Nn*o[:,None];P[:,2]+=-.010*dn*(V[:,2]<0)
    for s,m in(('Left',x),('Right',~x)): # rounder, looser sleeve
        a,b=H[s+'Arm'],H[s+'ForeArm'];d=nrm(b-a);k=np.clip((arm-.25)/.4,0,1)*m;c=a+((P-a)@d)[:,None]*d;r=P-c;R=np.linalg.norm(r,axis=1,keepdims=True);P=np.where(k[:,None]>0,c+r/np.maximum(R,1e-6)*(R*(1-.6*k[:,None])+.6*k[:,None]*(.086+.026*np.clip((arm-.3)/.5,0,1))[:,None]),P)
    P=smooth(P,q,3,.4);ex=np.minimum(V[:,1]-hem,-collar(V));add(3,P,q,None,ex)
    # long keeper sleeve
    q=BF[((arm>.45)&(arm<2.04))[BF].all(1)];P=smooth(V,q,10,.6);P=P+normals(P,q)*(.014+.006*np.exp(-((arm-1.05)/.2)**2))[:,None];add(7,P,q)
    # shorts
    top=hy+.09;sel=(V[:,1]<top)&(leg<1.0)&(Aw('Hand','ForeArm','Arm')<.1);q=BF[sel[BF].all(1)]
    P=smooth(V+N*.004,q,12,.6);Nn=normals(P,q);k=np.clip(leg/.8,0,1);P=P+Nn*(.008+.012*k)[:,None]
    for s,m in(('Left',x),('Right',~x)):
        a,b=H[s+'UpLeg'],H[s+'Leg'];d=nrm(b-a);kk=np.clip((leg-.12)/.5,0,1)*m;c=a+((P-a)@d)[:,None]*d+np.array([.012 if s=='Left' else -.012,0,-.004])*kk[:,None];r=P-c;R=np.linalg.norm(r,axis=1,keepdims=True);P=np.where(kk[:,None]>0,c+r/np.maximum(R,1e-6)*(R*(1-.7*kk[:,None])+.7*kk[:,None]*(.118+.016*k[:,None])),P)
    P=smooth(P,q,4,.4);add(4,P,q,None,V[:,1]-top)
    # socks and boots
    q=BF[((leg>1.10)&(leg<2.05))[BF].all(1)];P=smooth(V,q,3,.5);P=P+normals(P,q)*(.005+.004*np.exp(-((leg-1.24)/.05)**2))[:,None];add(5,P,q)
    fy=V[:,1];q=BF[((leg>1.80)&(fy<H['LeftFoot'][1]+.055))[BF].all(1)];P=smooth(V+N*.003,q,26,.6);Nn=normals(P,q);P=P+Nn*.013
    for s,m in(('Left',x),('Right',~x)):
        a=H[s+'Foot'];zz=(P[:,2]-a[2]);P[:,0]=np.where(m,P[:,0]+0,P[:,0])
    P[:,1]=np.where(P[:,1]<.02,.02-(.02-P[:,1])*.35,P[:,1]);P[:,1]-=P[np.unique(q),1].min();add(6,P,q,None,P[:,1])
    # pack
    off=0;o={k:[] for k in'P N R W arm leg ex pid T'.split()}
    for p in parts:
        for k in'P N R W arm leg ex'.split():o[k].append(p[k])
        o['pid'].append(np.full(len(p['P']),p['pid']));o['T'].append(p['T']+off);off+=len(p['P'])
    c={k:np.concatenate(v) for k,v in o.items()};t=np.argsort(-c['W'],1)[:,:4];tw=np.take_along_axis(c['W'],t,1);tw/=np.maximum(tw.sum(1,keepdims=True),1e-9)
    buf=b'';meta={'n':int(off),'t':int(len(c['T'])),'bones':B,'eye':eL.tolist(),'attrs':[]}
    for nme,a,ty,sz in[('position',c['P'],'f4',3),('normal',c['N'],'f4',3),('rest',c['R'],'f4',3),('prm',np.c_[c['arm'],c['leg'],c['ex'],c['pid']],'f4',4),('skinIndex',t,'u2',4),('skinWeight',tw,'f4',4),('index',c['T'],'u4',3)]:
        a=np.ascontiguousarray(a.astype('<'+ty));meta['attrs'].append([nme,ty,sz,len(buf),a.size]);buf+=a.tobytes();buf+=b'\0'*(-len(buf)%4)
    meta['joints']={b:[H[b].tolist(),TL[b].tolist()] for b in B};mo=V[idx('helper-upper-teeth')].mean(0);meta['mouth']=[0,float(mo[1]),float(V[body][np.abs(V[body][:,1]-mo[1])<.01][:,2].max())]
    open(f'body/{name}.bin','wb').write(buf);json.dump(meta,open(f'body/{name}.json','w'))
    print(name,off,len(c['T']),{b:np.round(H[b],3).tolist() for b in('Hips','Head','LeftArm','LeftForeArm','LeftHand','LeftUpLeg','LeftLeg','LeftFoot')},'eye',eL.round(3),'mouth',meta['mouth'])
WARP=sys.argv[2] if len(sys.argv)>2 else 'body/bat_warp.npz'
if __name__=='__main__':build({'caucasian':1.0},'bat',WARP)
build({'caucasian':1.0},'a');build({'african':.85,'caucasian':.15},'b')
