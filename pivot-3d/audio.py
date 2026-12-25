# /// script
# dependencies=["numpy","scipy"]
# ///
# Synthesised score + effects, cut to the film's timeline.
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io import wavfile
SR=48000;D=16.4;N=int(SR*D);T=np.arange(N)/SR;r=np.random.default_rng(5);M=np.zeros(N)
def bp(s,a,b):return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),s)
def lp(s,a):return sosfilt(butter(2,a,'low',fs=SR,output='sos'),s)
def put(s,t,g=1):
    i=int(t*SR);n=min(len(s),N-i)
    if n>0:M[i:i+n]+=s[:n]*g
def whoosh(d=.45):
    n=int(d*SR);t=np.linspace(0,1,n);s=r.normal(size=n);return (bp(s,300,1400)*(1-t)+bp(s,1200,6000)*t)*np.sin(np.pi*t)**2
def boom(f=52,d=.7):
    t=np.arange(int(d*SR))/SR;return np.sin(2*np.pi*(f*t+34*(1-np.exp(-t*26))/26*3))*np.exp(-t*6)
def click(d=.05):
    t=np.arange(int(d*SR))/SR;return bp(r.normal(size=len(t)),1500,7000)*np.exp(-t*90)
crowd=bp(r.normal(size=N),250,1700);crowd*=1+.35*lp(r.normal(size=N),3)*60
env=np.interp(T,[0,.9,1.35,8.4,13.3,13.6,14.6,16,16.4],[.9,.9,.16,.16,.22,1.5,1.3,.6,0]);M+=crowd*env*.3
# low pulse at 96 bpm + tension drone, out at the goal
b=60/96
for k in range(int((13.3-1.25)/b)+1):
    t0=1.25+k*b;put(boom(46,.4),t0,.42);put(boom(46,.3),t0+b*.3,.22)
    for j in range(4):put(click(.03),t0+j*b/4,.10 if j%2 else .18)
dr=sum(np.sin(2*np.pi*f*T+3*np.sin(2*np.pi*.13*T+f))/(i+1) for i,f in enumerate([55,82.4,110,164.8]))
M+=lp(dr,500)*np.interp(T,[0,1.2,1.6,8.4,10.8,13.4,13.5],[0,0,.06,.09,.15,.2,0])
for t in(.55,1.3,3.3,5.0,8.3,10.65,11.95,13.3):put(whoosh(),t,.75)
for t in(4.15,5.85):put(boom(70,.35),t,.7);put(click(.08),t,.8)
put(boom(88,.35),7.75,1.3);put(click(.09),7.75,1.4)            # strike
put(click(.07),10.83,1.1);put(boom(110,.2),10.83,.6)            # deflection
for i in range(12):put(click(.025),8.8+i*.14,.25)               # gap counter
put(boom(44,1.2),13.95,1.5);put(bp(r.normal(size=SR//2),900,5000)*np.exp(-np.arange(SR//2)/SR*9),13.72,.35)
for f in(220,277.2,329.6,440):
    n=N-int(13.95*SR);t=np.arange(n)/SR;put(lp(np.sign(np.sin(2*np.pi*f*t))+np.sign(np.sin(2*np.pi*f*1.004*t)),1800)*np.exp(-t*1.5),13.95,.07)
M*=np.interp(T,[0,.02,D-.35,D],[0,1,1,0]);M=np.tanh(M*1.1);M/=abs(M).max()/.89
d=int(.011*SR);R=np.r_[np.zeros(d),M[:-d]]*.35+M*.75
wavfile.write('out/audio.wav',SR,(np.c_[M,R]*32767).astype(np.int16))
