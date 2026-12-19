import numpy as np, wave, subprocess, sys
SR=44100
R='/tmp/claude-0/-home-user-Cortes-do-Claude/7739e4ec-c747-5810-b7a4-c9472a50b538/scratchpad/dl_sfx/raw/'
OLD=[0,1.35,2.75,4.62,6.15,7.75,9.35,11.12,12.75,14.35,15.95,17.45,19.30,21.0,22.70,25.0,26.35,30.0]
LEN=[3.0,2.3,2.8,2.3,2.4,2.3,2.7,2.1,2.4,2.2,2.0,2.8,2.2,2.2,2.8,1.9,4.2]
NEW=np.concatenate([[0],np.cumsum(LEN)]); D=float(NEW[-1]); N=int(D*SR)
def m(t): return float(np.interp(t,OLD,NEW))
def k(t): i=min(np.searchsorted(OLD,t,side='right')-1,len(LEN)-1); return LEN[i]/(OLD[i+1]-OLD[i])
def load(p):
    r=subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',R+p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
    x=np.frombuffer(r.stdout,np.float32).astype(float); return x/(np.abs(x).max()+1e-9)
W='water-splash-slime-sfx/'
S={n:load(p) for n,p in {'b1':W+'bubble_01.ogg','b2':W+'bubble_02.ogg','b3':W+'bubble_03.ogg','s1':'bubbles-single1.wav','s3':'bubbles-single3.wav',
 'lb1':W+'loop_bubbles_1.ogg','lb2':W+'loop_bubbles_02.ogg','lw1':W+'loop_water_01.ogg','lw3':W+'loop_water_03.ogg','bl1':'bubbles-loop1-amp.wav','bl2':'bubbles-loop2-amp.wav',
 'sp1':W+'splash_01.ogg','sp4':W+'splash_04.ogg','sp5':W+'splash_05.ogg','sp7':W+'splash_07.ogg','sp11':W+'splash_11.ogg','sp9':W+'splash_09.ogg','sp10':W+'splash_10.ogg',
 'pop':'pop.ogg','p1':'pop1.ogg','p3':'pop3.ogg','p5':'pop5.ogg','p6':'pop6.ogg','p7':'pop7.ogg','p9':'pop9.ogg','p10':'pop10.ogg','sl2':W+'slime_02.ogg','sl12':W+'slime_12.ogg'}.items()}
X=np.zeros((N,2)); rng=np.random.default_rng(7)
def rs(x,rate): idx=np.arange(0,len(x)-1,rate); return np.interp(idx,np.arange(len(x)),x)
def onep(x,cut):  # filtro passa-baixa de 1 polo vetorizado por blocos
    from scipy.signal import lfilter
    a=np.exp(-2*np.pi*cut/SR); return lfilter([1-a],[1,-a],x)
def hp(x,cut): return x-onep(x,cut)
def put(sig,t,g=1.0,pan=0.0):
    i=int(t*SR); pan=np.array(np.broadcast_to(pan,(len(sig),)))
    if i<0: sig=sig[-i:]; pan=pan[-i:]; i=0
    n=min(len(sig),N-i)
    if n<=0: return
    pan=np.broadcast_to(pan,(len(sig),))[:n]
    X[i:i+n,0]+=sig[:n]*g*np.sqrt((1-pan)/2); X[i:i+n,1]+=sig[:n]*g*np.sqrt((1+pan)/2)
def seg(name,dur,off=None):
    x=S[name]; L=int(dur*SR)
    while len(x)<L+10: x=np.concatenate([x,x])
    o=int(rng.random()*(len(x)-L)) if off is None else int(off*SR); return x[o:o+L]
# whoosh aquático: segmento de bolhas com filtro que abre e fecha + envelope suave
def bw(to,dur,g=0.5,p0=-.6,p1=.6,bright=6000,src='lb2'):
    t=m(to); d=dur*k(to); x=seg(src,d)+0.6*seg('bl2',d); L=len(x); u=np.linspace(0,1,L)
    env=np.sin(np.pi*u)**2
    lo=onep(x,600); mid=onep(x,bright)
    y=(lo*(1-np.sin(np.pi*u))+mid*np.sin(np.pi*u))*env
    put(y/ (np.abs(y).max()+1e-9),t-d*0.45,g,np.linspace(p0,p1,L))
def impact(to,g=0.7,name='sp4'):
    t=m(to); x=S[name]; put(x,t-0.02,g*0.7); put(onep(rs(x,0.55),500)*1.6,t-0.02,g*0.6); put(onep(seg('lw1',1.4),300)*np.exp(-np.linspace(0,5,int(1.4*SR))),t,g*0.5)
def rise(to_end,dur=0.9,g=0.45):
    t=m(to_end); x=np.concatenate([S['sp7'][::-1],]); x=x[-int(dur*SR):] if len(x)>dur*SR else x
    y=x*np.linspace(0.2,1,len(x))**2; put(y,t-len(y)/SR,g)
    b=seg('bl1',dur)*np.linspace(0,1,int(dur*SR))**3; put(hp(b,1500),t-dur,g*0.5)
def pling(to,st=0,g=0.4,name='b1',pan=0):
    put(rs(S[name],2**(st/12)),m(to),g,pan)
def tick(to,g=0.18,rate=1.3,pan=0): put(rs(S[rng.choice(['p9','p10','p5'])],rate),m(to),g,pan)
def tap(to,g=0.55): put(S['pop'],m(to),g); put(rs(S['s1'],1.2),m(to)+0.01,g*0.5)
def shimmer(to,dur=0.8,g=0.3):
    d=dur*k(to); y=hp(seg('bl1',d),2500); y*=np.sin(np.pi*np.linspace(0,1,len(y))); put(y,m(to),g)
# ---- cama de bolhas bem baixa (dá a sensação de água o tempo todo)
bed=onep(seg('lb1',D)+seg('lw3',D)*0.6,1400); env=np.ones(N)
tt=np.arange(N)/SR; dark=(tt>m(11.0))&(tt<m(19.3)); env=np.where(dark,1.6,1.0); env=onep(env,1.5)
env*=np.clip(tt/1.5,0,1)*np.clip((D-tt)/1.5,0,1); put(bed*env,0,0.07)
# ---- ATO 1
bw(0.1,0.5,0.45,-0.3,0.3); pling(0.32,0,0.22,'s3',0.3); pling(0.5,4,0.18,'b2',0.4); bw(1.15,0.35,0.3,0.3,-0.3,4000)
pling(1.38,0,0.55,'b1'); tap(1.4,0.3); shimmer(1.5,0.6,0.25)
rise(2.75,0.9,0.45); impact(2.75,0.6,'sp1')
for i in range(9): tick(2.8+i*0.035,0.16,1.0+i*0.08,-0.4+i*0.1)
bw(3.1,0.5,0.45,-0.7,0.7); pling(3.5,-5,0.4,'b3'); shimmer(3.6,0.8,0.3)
bw(4.3,0.4,0.45,0.6,-0.6,3000); impact(4.6,0.75,'sp4')
pling(4.65,0,0.45,'b2'); bw(4.75,0.9,0.3,-0.8,0.8,3500); bw(5.0,0.35,0.25)
for i in range(5): pling(4.8+i*0.05,3+i*2,0.15,'s1',-0.6+i*0.3)
bw(6.15,0.35,0.3)
for i in range(4): pling(6.25+i*0.13,i*2,0.28,'b2',-0.3+i*0.2)
tap(7.1,0.6); for_=[pling(7.13,7,0.35,'b1'),pling(7.2,12,0.25,'b3')]; bw(7.6,0.25,0.35,0,0,8000)
bw(7.8,0.4,0.4)
prev=0
for j in range(60):
    tk=8.0+0.9*j/60; v=int(1250*(lambda x:4*x**3 if x<.5 else 1-(-2*x+2)**3/2)(j/60))
    if v!=prev and j%4==0: tick(tk,0.12,1.4,0.2); prev=v
bw(9.2,0.3,0.3,0,0,3000)
bw(9.4,0.35,0.3)
for i in range(3): pling(9.55+i*0.3,0,0.3,'b2'); pling(9.9+i*0.3,5+i*4,0.3,'b1')
bw(10.8,0.4,0.35,0,0,1500); impact(11.12,0.8,'sp11')
# ---- ATO 2 (escuro)
bw(11.15,0.45,0.55,-0.8,0.2); tap(11.85,0.5); bw(12.6,0.25,0.3)
bw(12.8,0.4,0.35); bw(13.0,0.55,0.4,0,0,4000); pling(13.45,-7,0.45,'b3')
for j,st in enumerate([0,4,7]): pling(13.5+j*0.12,st+5,0.3,'s1')
pling(13.62,12,0.35,'b1'); bw(14.2,0.25,0.3)
bw(14.45,0.55,0.45,0,0,3500); tap(15.1,0.55); shimmer(15.25,0.5,0.3); bw(15.8,0.3,0.4,0,0,2500)
pling(16.0,0,0.5,'b2'); put(S['sl12'],m(16.58),0.35); pling(16.75,7,0.4,'b1'); pling(16.85,12,0.3,'b1'); bw(17.3,0.25,0.3)
for i in range(4):
    t0=17.5+i*0.42; bw(t0-0.02,0.3,0.25,-0.4,0.4,5000); pling(t0+0.12,[0,3,7,12][i],0.42,'b1',[-0.4,0.4,-0.2,0.2][i])
rise(19.31,1.1,0.55); impact(19.31,0.85,'sp5')
# ---- ATO 3
bw(19.42,0.4,0.4)
prev=0
for j in range(40):
    tk=19.45+0.8*j/40; v=max(1,round(12*(lambda x:4*x**3 if x<.5 else 1-(-2*x+2)**3/2)(j/40)))
    if v!=prev: pling(tk,v,0.16,'s1'); prev=v
pling(20.26,0,0.45,'b3'); bw(20.85,0.3,0.4,0,0,8000)
bw(21.05,0.4,0.4)
for j in range(10): tick(21.2+0.9*j/10*(1+j/20),0.1,1.4,-0.2)
rise(22.72,1.0,0.5); impact(22.72,0.85,'sp1')
bw(22.8,0.6,0.45,-0.7,0.7); shimmer(23.6,0.9,0.35); bw(24.85,0.3,0.4,0,0,3000)
pling(25.05,0,0.45,'b2'); tap(25.65,0.65); bw(25.7,0.6,0.25,0,0,2000); bw(26.2,0.25,0.3)
impact(26.45,0.7,'sp4'); bw(26.35,0.35,0.4); pling(26.9,5,0.4,'b1')
for i in range(13): tick(27.2+i*0.055,0.2,1.1+rng.random()*0.5,-0.3+rng.random()*0.6)
shimmer(28.2,0.9,0.45); pling(28.25,12,0.25,'b1')
# master
X[int((D-0.6)*SR):]*=np.linspace(1,0,N-int((D-0.6)*SR))[:,None]
X/=np.abs(X).max()*1.12
w=wave.open('sfx2.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((X*32767).astype('<i2').tobytes());w.close()
print('ok',D)
