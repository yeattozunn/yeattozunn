import cv2,numpy as np
N=2048;l=np.load('atlas_lm.npy')
C0=(0xe2,0xaa,0x8a);SH=(0xc4,0x86,0x69);LT=(0xf3,0xc8,0xab);LN=(0xfb,0xdf,0xc8);DK=(0x9c,0x5c,0x47)
out=np.zeros((N,N,3));out[:]=np.array(C0[::-1],float)
def poly(ix):return l[ix]
def fill(pts,col,al=1,blur=1.6):
    global out
    k=np.zeros((N,N),np.uint8);
    # smooth closed curve
    P=np.r_[pts,pts[:1]];n=len(pts);T=np.arange(n+1);from_=np.linspace(0,n,n*14,endpoint=False)
    d=np.fft.fft(pts[:,0]+1j*pts[:,1]);z=np.zeros(n*14,complex);h=n//2;z[:h]=d[:h];z[-(n-h):]=d[h:];c=np.fft.ifft(z)*14
    cv2.fillPoly(k,[np.c_[c.real,c.imag].round().astype(np.int32)],255,cv2.LINE_AA);w=cv2.GaussianBlur(k,(0,0),blur)[...,None]/255.*al;out=out*(1-w)+np.array(col[::-1],float)*w
def stroke(pts,w0,w1,wm,col,al=1):
    n=len(pts);t=np.linspace(0,n-1,120);X=np.c_[np.interp(t,range(n),pts[:,0]),np.interp(t,range(n),pts[:,1])]
    for _ in range(30):X[1:-1]=(X[:-2]+X[2:]+2*X[1:-1])/4
    u=np.linspace(0,1,120);w=np.where(u<.5,w0+(wm-w0)*np.sin(u*np.pi),w1+(wm-w1)*np.sin(u*np.pi));d=np.gradient(X,axis=0);nn=np.c_[-d[:,1],d[:,0]]/np.linalg.norm(d,axis=1)[:,None]
    k=np.zeros((N,N),np.uint8);cv2.fillPoly(k,[np.r_[X+nn*w[:,None]/2,(X-nn*w[:,None]/2)[::-1]].round().astype(np.int32)],255,cv2.LINE_AA);kk=cv2.GaussianBlur(k,(0,0),1.3)[...,None]/255.*al
    global out;out=out*(1-kk)+np.array(col[::-1],float)*kk
def chaikin(P):
    for _ in range(3):Q=np.roll(P,-1,0);P=np.stack([P*.75+Q*.25,P*.25+Q*.75],1).reshape(-1,2)
    return P
def plane(ix,col,al=1,b=9):
    global out
    k=np.zeros((N,N),np.uint8);P=np.array([l[i] if np.isscalar(i) else i for i in ix]);P=chaikin(P);cv2.fillPoly(k,[P.round().astype(np.int32)],255,cv2.LINE_AA);k=cv2.GaussianBlur(k,(0,0),b).astype(float)/255;k=(np.clip((k-.5)*b*.9+.5,0,1)*al)[...,None];out=out*(1-k)+np.array(col[::-1],float)*k
off=lambda i,dx,dy:l[i]+[dx,dy]
# light planes, then shadow planes, then the light contour lines between them
plane([116,117,118,101,36,205,187,147,123],LT)
plane([50,101,36,205,207,187],(0xe6,0x9a,0x80),.38);plane([280,330,266,425,427,411],(0xdc,0x90,0x76),.38)
side=[333,301,383,345,352,411,434,430,262,369]
plane(side+[off(377,0,140),off(378,60,140),off(379,120,100),off(365,150,40),off(397,150,0),off(288,170,0),off(361,190,0),off(323,190,0),off(454,190,0),off(356,190,0),off(389,190,0),off(251,170,-40),off(284,100,-60),332],SH)
plane([55,65,52,53,46,130,247,30,29,27,28,56,190,243,244,193],SH,.75);plane([285,295,282,283,276,359,467,260,259,257,258,286,414,463,464,417],SH,.9)
plane([168,6,197,195,5,4,1,2,326,327,294,278,344,360,420,437,343,412,351,417],SH);plane([98,97,2,326,327,294,2,64],(0xa9,0x69,0x52),1,6)
plane([off(377,-20,0),off(152,0,-14),off(148,20,0),off(176,0,60),off(152,0,130),off(400,0,60)],SH)
stroke(l[side[2:-1]],3,3,8,LN,.75)
stroke(np.array([off(6,-16,0),off(197,-16,0),off(195,-16,0),off(5,-18,0),off(4,-22,-6)]),3,6,11,LN,.95)
stroke(np.array([off(17,-60,62),off(17,0,72),off(17,60,62)]),3,3,7,LN,.6)
for ix in([112,26,22,23,24,110],[341,256,252,253,254,339]):stroke(l[ix],2,2,7,DK,.55)
# brows: flat tapered shapes from the landmarks
for ix in([70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276]):plane(ix,(0x54,0x39,0x27),1,7)
# lips
up=[61,185,40,39,37,0,267,269,270,409,291,308,415,310,311,312,13,82,81,80,191,78];lo=[61,78,95,88,178,87,14,317,402,318,324,308,291,375,321,405,314,17,84,181,91,146]
def pfill(ix,col):
    global out
    k=np.zeros((N,N),np.uint8);cv2.fillPoly(k,[l[ix].round().astype(np.int32)],255,cv2.LINE_AA);k=cv2.GaussianBlur(k,(0,0),6).astype(float)/255;k=np.clip((k-.5)*7+.5,0,1)[...,None];out=out*(1-k)+np.array(col[::-1],float)*k
pfill(up,(0xb8,0x63,0x5a));pfill(lo,(0xd1,0x82,0x76))
stroke(l[[61,78,191,80,81,82,13,312,311,310,415,308,291]],5,5,9,(0x5c,0x2a,0x28))
fill(np.array([l[17]+[dx,18+dy] for dx,dy in((-62,6),(-30,0),(0,-2),(30,0),(62,6),(34,18),(0,22),(-34,18))]),(0xc0,0x84,0x69),.8,3)
# nose: nostrils, wings
for a,b in(([98,97],[60,99]),([327,326],[290,328])):
    c=l[a].mean(0);w=np.linalg.norm(l[a[0]]-l[a[1]])*.5;fill(np.array([c+[np.cos(t)*w,np.sin(t)*w*.42-4] for t in np.linspace(0,2*np.pi,10,endpoint=False)]),(0x5a,0x2b,0x25),1,2)
stroke(l[[129,64,98]],3,8,8,(0xa8,0x68,0x54));stroke(l[[358,294,327]],3,8,8,(0xa8,0x68,0x54))
# lids: crease + dark upper lash line
for up_,cr,low in(([33,246,161,160,159,158,157,173,133],[130,247,30,29,27,28,56,190,243],[33,7,163,144,145,153,154,155,133]),([263,466,388,387,386,385,384,398,362],[359,467,260,259,257,258,286,414,463],[263,249,390,373,374,380,381,382,362])):
    C=l[cr].copy();C[:,1]+=(l[up_][:,1]-C[:,1])*.35;stroke(C,4,4,11,(0x86,0x48,0x38));stroke(l[up_],20,9,22,(0x24,0x14,0x12));stroke(l[low],8,3,5,(0x8a,0x50,0x42))
cv2.imwrite('atlas.png',out.clip(0,255).astype(np.uint8))
cv2.imwrite('cmp.jpg',cv2.resize(out.clip(0,255).astype(np.uint8),(900,900),interpolation=cv2.INTER_AREA))
