# photo landmarks + base-head landmarks -> warp control points (metres) and a flat-tone face atlas in rest-pose x/y
import cv2,numpy as np,sys
PH='/home/user/yeattozunn/pivot-video/public/photos/bat-arms.png'
b=np.load('base.npy')[:,:2];B=np.c_[(b[:,0]/1800-.5)*.36,1.68+(.5-b[:,1]/1500)*.30]
p=np.load('arms.npy')[:,:2];im=cv2.imread(PH,cv2.IMREAD_UNCHANGED)
# crop transform used in lm.py, to read hand-picked ear points off the 850px sheet
c=p.mean(0);R=(p.max(0)-p.min(0)).max()*.95;x0,y0=int(c[0]-R*.85),max(0,int(c[1]-R));sc=(int(c[1]+R*.8)-y0)/850
ear=lambda L:np.array(L,float)*sc+[x0,y0]
pe=ear([(150,385),(140,440),(185,560),(665,362),(682,420),(640,540)]);be=np.array([(1075,385),(1060,425),(1090,537),(1553,385),(1571,425),(1535,537)],float)
# base sheet: 1800x1500 shown 1020x850 at x offset 804
be=np.c_[(be[:,0]-804)/1020*1800,be[:,1]/850*1500];Be=np.c_[(be[:,0]/1800-.5)*.36,1.68+(.5-be[:,1]/1500)*.30]
# similarity photo->metres
P=np.c_[p[:,0],-p[:,1]];mp,mb=P.mean(0),B.mean(0);A=(P-mp).T@(B-mb);U,S,Vt=np.linalg.svd(A);Rm=(U@np.diag([1,np.sign(np.linalg.det(U@Vt))])@Vt).T;s=S.sum()/((P-mp)**2).sum()
# pin eye mid-line to x=0
T=lambda q:((np.c_[q[:,0],-q[:,1]]-mp)@Rm.T)*s+mb
t=T(p);cx=(t[[33,263,1,152,168],0]).mean();off=np.array([-cx+B[[33,263,1,152,168],0].mean(),0]);TT=lambda q:T(q)+off
t=TT(p);te=TT(pe)
# drawn style: open up the eyes a little
for ix in([33,246,161,160,159,158,157,173,133,7,163,144,145,153,154,155],[263,466,388,387,386,385,384,398,362,249,390,373,374,380,381,382]):
    c=t[ix].mean(0);t[ix]=c+(t[ix]-c)*[1.10,1.42];print('mean shift mm',np.abs(t-B).mean()*1000,'max',np.abs(t-B).max()*1000)
np.savez('warp.npz',src=np.r_[B,Be],dst=np.r_[t,te])
# atlas 2048: x -.13..+.13, y 1.53..1.79
N=2048;X0,X1,Y0,Y1=-.13,.13,1.53,1.79
u,v=np.meshgrid((np.arange(N)+.5)/N*(X1-X0)+X0,Y1-(np.arange(N)+.5)/N*(Y1-Y0));q=(np.c_[u.ravel(),v.ravel()]-off-mb)/s@Rm+mp
mx=q[:,0].reshape(N,N).astype(np.float32);my=(-q[:,1]).reshape(N,N).astype(np.float32)
a=im[...,3:]/255.;rgb=(im[...,:3]*a+np.array([120,150,205])*(1-a)).astype(np.uint8)
raw=cv2.remap(rgb,mx,my,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE);cv2.imwrite('raw.png',raw)
al=cv2.remap(im[...,3],mx,my,cv2.INTER_LINEAR);cv2.imwrite('alpha.png',al)
# landmarks in atlas px
l=np.c_[(t[:,0]-X0)/(X1-X0)*N,(Y1-t[:,1])/(Y1-Y0)*N];np.save('atlas_lm.npy',l)
