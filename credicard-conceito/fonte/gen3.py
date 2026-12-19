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

K='/tmp/claude-0/-home-user-Cortes-do-Claude/7739e4ec-c747-5810-b7a4-c9472a50b538/scratchpad/dl_sfx/kenney/'
def loadk(p): return load('../kenney/'+p)
W='water-splash-slime-sfx/'
S={n:load(p) for n,p in {'b1':W+'bubble_01.ogg','b2':W+'bubble_02.ogg','b3':W+'bubble_03.ogg','s1':'bubbles-single1.wav','s3':'bubbles-single3.wav','p1':'pop1.ogg','p3':'pop3.ogg','p5':'pop5.ogg'}.items()}
IA='interface-sounds/Audio/';CA='casino-audio/Audio/';IM='impact-sounds/Audio/'
for f in ['maximize_004','maximize_005','maximize_006','minimize_004','minimize_005','minimize_007','scratch_001','scratch_002','confirmation_001','confirmation_002','confirmation_003','confirmation_004','glass_001','glass_002','glass_004','glass_005','tick_002','tick_004','toggle_001','switch_003','click_001','click_002','click_003','click_004','click_005','select_003','bong_001','pluck_002']: S[f]=loadk(IA+f+'.ogg')
for f in ['card-slide-3','card-place-1','card-place-2','card-place-3','card-place-4','card-shove-2','card-fan-1','chips-stack-3','chips-stack-1','chip-lay-1','chips-handle-5']: S[f]=loadk(CA+f+'.ogg')
for f in ['impactSoft_heavy_002','impactSoft_heavy_000','impactMetal_light_001']: S[f]=loadk(IM+f+'.ogg')
X=np.zeros((N,2)); rng=np.random.default_rng(11)
def rs(x,rate): idx=np.arange(0,len(x)-1,rate); return np.interp(idx,np.arange(len(x)),x)
def put(sig,t,g=1.0,pan=0.0):
    i=int(t*SR); pan=np.array(np.broadcast_to(pan,(len(sig),)))
    if i<0: sig=sig[-i:]; pan=pan[-i:]; i=0
    n=min(len(sig),N-i)
    if n<=0: return
    pan=pan[:n]; X[i:i+n,0]+=sig[:n]*g*np.sqrt((1-pan)/2); X[i:i+n,1]+=sig[:n]*g*np.sqrt((1+pan)/2)
def P(name,to,g=0.5,pan=0.0,st=0): put(rs(S[name],2**(st/12)) if st else S[name],m(to),g,pan)
BUB=['b1','b2','b3','s1','s3','p3','p5']
def mv(to,g=0.32,pan=None):  # movimento = uma bolha
    P(rng.choice(BUB),to,g,rng.uniform(-.4,.4) if pan is None else pan,rng.uniform(-2,4))
def cluster(to,up=True,g=0.4,n=4):  # transição grande = cacho de bolhas subindo
    for i in range(n): P(BUB[i%len(BUB)],to-0.04*(n-i)*k(to),g*(0.6+0.4*i/n),-0.5+i/n,(i*3 if up else 9-i*3))
# ===== ATO 1
mv(0.1,0.3,0); P('maximize_004',0.12,0.18); P('scratch_002',0.32,0.5,0.3); mv(0.72,0.2,0.2); P('minimize_007',1.2,0.15)
P('b1',1.38,0.45); P('confirmation_001',1.42,0.3); P('glass_001',1.55,0.18*0.8)
cluster(2.5,True,0.35); P('maximize_005',2.35,0.25); P('impactSoft_heavy_002',2.75,0.35)
for i in range(9): P('tick_004',2.8+i*0.035,0.12,-0.4+i*0.1,i)
P('card-slide-3',3.05,0.6); P('card-place-1',3.5,0.45); P('glass_002',3.6,0.15,0.3)
P('minimize_005',4.25,0.25); cluster(4.6,True,0.35); P('impactSoft_heavy_000',4.6,0.4)
P('b2',4.65,0.4); P('chips-stack-3',4.7,0.4)
for i in range(5): P(BUB[i],4.8+i*0.05,0.18,-0.6+i*0.3,3+i*2)
mv(5.0,0.25)
mv(6.15,0.25)
for i in range(4): mv(6.25+i*0.13,0.22,-0.3+i*0.2)
P('click_001',7.1,0.5); P('chip-lay-1',7.12,0.45,0.3); P('confirmation_003',7.16,0.22); P('minimize_004',7.6,0.25)
mv(7.8,0.3); P('maximize_006',7.82,0.2)
for j in range(0,60,5): P('tick_002',8.0+0.9*j/60,0.12,0.2,j/5)
P('glass_005',8.9,0.25); mv(9.2,0.25)
mv(9.4,0.25)
for i in range(3): mv(9.55+i*0.3,0.25,0); P('glass_002',9.9+i*0.3,0.25,0,i*4)
P('minimize_005',10.8,0.3); cluster(11.0,False,0.3); P('impactSoft_heavy_002',11.12,0.45)
# ===== ATO 2
P('maximize_004',11.15,0.3,-0.5); mv(11.2,0.3,-0.5); P('toggle_001',11.85,0.4); mv(12.6,0.25)
mv(12.8,0.25); P('card-shove-2',13.0,0.55); P('card-place-2',13.42,0.5); P('bong_001',13.47,0.3); P('confirmation_002',13.6,0.3)
mv(14.2,0.25)
P('maximize_005',14.45,0.3); mv(14.5,0.3); P('switch_003',15.1,0.45); P('glass_001',15.25,0.15*0.8); P('minimize_005',15.8,0.3)
P('b3',16.0,0.45); P('impactMetal_light_001',16.58,0.3); P('confirmation_004',16.75,0.3); mv(17.3,0.25)
for i in range(4):
    t0=17.5+i*0.42; P(['card-place-1','card-place-2','card-place-3','card-place-4'][i],t0+0.05,0.45,[-0.4,0.4,-0.2,0.2][i]); P('pluck_002',t0+0.12,0.25,0,[0,3,7,12][i])
cluster(19.25,True,0.4,5); P('maximize_005',19.05,0.25); P('impactSoft_heavy_000',19.31,0.45); P('glass_001',19.33,0.2)
# ===== ATO 3
mv(19.42,0.3)
prev=0
for j in range(40):
    tk=19.45+0.8*j/40; v=max(1,round(12*(lambda x:4*x**3 if x<.5 else 1-(-2*x+2)**3/2)(j/40)))
    if v!=prev: P('tick_004',tk,0.13,0,v); prev=v
P('chips-stack-1',20.26,0.45); mv(20.85,0.25)
mv(21.05,0.3); P('chips-handle-5',21.25,0.35); P('chips-stack-3',22.1,0.4)
cluster(22.66,True,0.4,5); P('maximize_005',22.4,0.22); P('impactSoft_heavy_002',22.72,0.45)
P('card-fan-1',22.8,0.5); P('glass_001',23.65,0.22*0.8); P('minimize_004',24.85,0.25)
P('b2',25.05,0.4); P('click_001',25.65,0.5); P('select_003',25.67,0.3); mv(26.2,0.25)
cluster(26.45,True,0.35); P('impactSoft_heavy_000',26.45,0.35); P('glass_001',26.5,0.25); P('b1',26.9,0.35,0,5)
for i in range(13): P('click_00'+str(2+i%4),27.2+i*0.055,0.35,-0.3+rng.random()*0.6)
P('glass_001',28.2,0.3*0.8); P('confirmation_001',28.25,0.15,0,12)
X[int((D-0.6)*SR):]*=np.linspace(1,0,N-int((D-0.6)*SR))[:,None]
X/=np.abs(X).max()*1.12
w=wave.open('sfx3.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((X*32767).astype('<i2').tobytes());w.close()
print('ok',D)
