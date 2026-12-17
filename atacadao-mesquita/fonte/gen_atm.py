import numpy as np, wave, json, sys, re
d=sys.argv[1]; SR=44100; D=46.0; N=int(SR*D)
TL=json.load(open(d+'/timeline.json'))
def W(i,k):
    l=TL[i]
    if isinstance(k,int): return l['wt'][k]
    for j,w in enumerate(l['words']):
        if re.sub(r'[^a-zà-ú]','',w.lower()).startswith(k): return l['wt'][j]
    raise Exception(k)
M=np.zeros((N,2)); X=np.zeros((N,2)); V=np.zeros(N)
rng=np.random.default_rng(3)
def tt(dur): return np.arange(int(dur*SR))/SR
def put(buf,sig,t0,g=1.0,pan=0.0):
    i=int(t0*SR)
    if i<0: sig=sig[-i:]; i=0
    n=min(len(sig),N-i)
    if n<=0: return
    pan=np.broadcast_to(pan,(len(sig),))[:n]
    buf[i:i+n,0]+=sig[:n]*g*np.sqrt((1-pan)/2); buf[i:i+n,1]+=sig[:n]*g*np.sqrt((1+pan)/2)
def lp(x,cut):
    cut=np.broadcast_to(cut,x.shape); a=1-np.exp(-2*np.pi*cut/SR); y=np.empty_like(x); s=0.0
    for i in range(len(x)): s+=a[i]*(x[i]-s); y[i]=s
    return y
def kick(dur=0.4,f0=120,f1=42):
    t=tt(dur); f=f1+(f0-f1)*np.exp(-t*28); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8)+0.25*rng.standard_normal(len(t))*np.exp(-t*300)
def hat(dur=0.05,dec=90):
    t=tt(dur); n=rng.standard_normal(len(t)); return (n-lp(n,7000))*np.exp(-t*dec)
def clap():
    t=tt(0.22); n=rng.standard_normal(len(t)); return (lp(n,3500)-lp(n,800))*np.exp(-t*22)*1.6
def whoosh(dur,c0,c1,p0=-.7,p1=.7):
    t=tt(dur); x=t/dur; n=rng.standard_normal(len(t)); c=c0*(c1/c0)**x
    return (lp(n,c)-lp(n,c*0.25))*np.sin(np.pi*x)**2*2.4, p0+(p1-p0)*x
def pop(f0=900,f1=280,dur=0.12):
    t=tt(dur); f=f1+(f0-f1)*np.exp(-t*60); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*30)
def tick(f=2200,dec=160):
    t=tt(0.04); return np.sin(2*np.pi*f*t)*np.exp(-t*dec)
def bell(freqs,step=0.06,dur=1.3,dec=4.0):
    out=np.zeros(int((dur+step*len(freqs))*SR))
    for k,f in enumerate(freqs):
        t=tt(dur); s=(np.sin(2*np.pi*f*t)+0.35*np.sin(2*np.pi*2.01*f*t)+0.1*np.sin(2*np.pi*3*f*t))*np.exp(-t*dec)
        i=int(k*step*SR); out[i:i+len(s)]+=s
    return out/len(freqs)*2
def impact(dur=1.4,sub=1.2):
    t=tt(dur); f=32+80*np.exp(-t*10)
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.8)*sub+lp(rng.standard_normal(len(t)),2200)*np.exp(-t*9)*0.9
def thud():
    t=tt(0.35); f=70+140*np.exp(-t*40); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*14)+lp(rng.standard_normal(len(t)),1200)*np.exp(-t*40)*0.8
def riser(dur,f0=180,f1=1400):
    t=tt(dur); x=t/dur; f=f0*(f1/f0)**x
    return (np.sin(2*np.pi*np.cumsum(f)/SR)*0.35+lp(rng.standard_normal(len(t)),400+8000*x**2)*0.9)*x**2
def fall(dur=0.3,f0=1800,f1=300):
    t=tt(dur); x=t/dur; f=f0*(f1/f0)**x; return np.sin(2*np.pi*np.cumsum(f)/SR)*0.5*(1-x*0.3)
def sad():
    t=tt(0.7); f=330*np.exp(-t*0.9); return (np.sin(2*np.pi*np.cumsum(f)/SR)+0.3*np.sin(4*np.pi*np.cumsum(f)/SR))*np.exp(-t*3)*np.minimum(1,t/0.02)
def pluck(f,dur=0.35):
    t=tt(dur); s=np.sign(np.sin(2*np.pi*f*t))*0.5+np.sin(2*np.pi*f*t); return lp(s*np.exp(-t*9),2500)
def padc(freqs,dur,att=0.4,rel=0.8,bright=0.25):
    t=tt(dur); s=np.zeros(len(t))
    for f in freqs:
        for det in (-0.7,0.7): s+=np.sin(2*np.pi*(f+det)*t)+bright*np.sin(2*np.pi*2*(f+det)*t)
    return s/len(freqs)*np.minimum(1,t/att)*np.clip((dur-t)/rel,0,1)*0.3
def bassn(f,dur):
    t=tt(dur); return (np.sin(2*np.pi*f*t)+0.3*np.sin(4*np.pi*f*t))*np.minimum(1,t/0.01)*np.exp(-t*2.5)
nt=lambda m:440*2**((m-69)/12)
WD=[(a+0.5,b+0.5,w) for a,b,w in json.load(open(d+'/words.json'))]
def T(pref,after=0):
    for a,b,w in WD:
        if a>=after and re.sub(r'[^a-z0-9à-ú]','',w.lower()).startswith(pref): return a
    raise Exception(pref)
def piano(f,dur=1.6):
    t=tt(dur); s=sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(2.2+k*1.6))/k for k in range(1,6)); return s*np.minimum(1,t/0.004)*0.6
def shaker():
    t=tt(0.08); n=rng.standard_normal(len(t)); return (n-lp(n,5000))*np.sin(np.pi*t/0.08)**2
def drop(f0=600,f1=1700):
    t=tt(0.3); f=f0+(f1-f0)*(1-np.exp(-t*45)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*16)
def splash(g=1.0):
    t=tt(0.9); n=rng.standard_normal(len(t)); s=(lp(n,2500)-lp(n,300))*np.exp(-t*7)*1.6
    for j in range(7):
        o=int((0.03+rng.random()*0.45)*SR); b=drop(400+rng.random()*500,1200+rng.random()*900)*0.35
        s[o:o+len(b)]+=b[:len(s)-o]
    return s*g
def crash(dur=2.5):
    t=tt(dur); n=rng.standard_normal(len(t)); return (n-lp(n,5000))*np.exp(-t*1.6)*0.8
def kaching():
    t=tt(1.0); s=np.zeros(len(t))
    for f in [2093,2637,3136,4186]: s+=np.sin(2*np.pi*f*t)*np.exp(-t*5)
    n=rng.standard_normal(len(t)); s+=(n-lp(n,5000))*np.exp(-t*30)*0.8; return s*0.35
def roll(dur=1.3):
    t=tt(dur); n=lp(rng.standard_normal(len(t)),250)*2.5; cl_=np.zeros(len(t))
    for j in range(int(dur*14)): o=int(j/14*SR); cl_[o:o+200]+=np.exp(-np.arange(200)/30)*0.4
    return (n+cl_)*np.sin(np.pi*t/dur)
END=46.0; IG0=39.6
b=60/124; prog=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]
k=0; t0=0.25
while t0+k*b<END-1.6:
    tb=t0+k*b; beat=k%4; ch=prog[(k//4)%4]; ig=tb>=IG0
    if beat==0:
        put(M,padc([nt(m+12) for m in ch],b*4+0.3,0.2,0.5,0.35),tb,0.32)
        put(M,bassn(nt(ch[0]-12),b*0.9),tb,0.5); put(M,bassn(nt(ch[0]-12),b*0.9),tb+b*1.5,0.4); put(M,bassn(nt(ch[0]-12),b*0.9),tb+b*2.5,0.45)
    put(M,kick(0.32,120,45),tb,0.5)
    if beat in (1,3): put(M,clap(),tb,0.22)
    put(M,hat(),tb+b/2,0.12,0.35); put(M,hat(0.03,200),tb+b/4,0.05,-0.35); put(M,hat(0.03,200),tb+3*b/4,0.05,-0.35)
    put(M,pluck(nt(ch[(beat*2)%3]+24)),tb,0.1,-0.4); put(M,pluck(nt(ch[(beat*2+1)%3]+24)),tb+b/2,0.08,0.4)
    k+=1
put(M,padc([nt(m) for m in [57,64,69,72,76]],2.0,0.05,1.6,0.3),END-2.0,0.5); put(M,bassn(nt(45),1.8),END-2.0,0.5)
def wh(t0,dur,c0,c1,g=0.5,p0=-.7,p1=.7):
    w_,pn=whoosh(dur,c0,c1,p0,p1); put(X,w_,t0,g,pn)
alo=T('alô'); put(X,impact(1.0,0.7),alo,0.6); put(X,crash(1.6),alo,0.25); put(X,pop(900,300,0.12),0.2,0.5)
put(X,splash(0.7),T('são')-0.05,0.5)
for w in [T('prepare')-0.15,T('isso')-0.15,T('estamos')-0.15,IG0]: wh(w-0.35,0.6,400,8000,0.55,-0.8,0.8)
put(X,impact(0.8,0.5),T('prepare'),0.4)
put(X,splash(0.8),T('grande')-0.1,0.45)
put(X,impact(1.2,0.8),T('mega'),0.6); put(X,crash(2.0),T('mega'),0.3)
put(X,pop(700,250,0.15),T('venha'),0.4)
ic=T('inauguração'); put(X,bell([1568,2093,2637],0.05,1.4,3),ic+0.2,0.3)
sn=tt(0.25); put(X,lp(rng.standard_normal(len(sn)),4000)*np.exp(-sn*14)*0.8,T('atacadão')-0.05,0.4)
for k_ in ['novo','muitas','preço']: put(X,splash(0.9),T(k_)-0.2,0.55); wh(T(k_)-0.35,0.4,800,6000,0.3)
put(X,kaching(),T('baixo')+0.05,0.6)
put(X,pop(900,350,0.12),T('anote')-0.1,0.4); put(X,impact(0.8,0.6),T('dia'),0.55); put(X,thud(),T('sábado'),0.45)
put(X,kaching(),T('economia')+0.05,0.5)
put(X,roll(1.6),T('avenida')-0.2,0.35); put(X,fall(0.3,1600,300),T('1298')+0.2,0.25); put(X,thud(),T('1298')+0.5,0.5)
put(X,splash(0.8),T('bairro')-0.1,0.45)
a2=T('atacadão',29); put(X,impact(1.2,0.8),a2,0.6); put(X,crash(2.0),a2,0.3)
put(X,pop(900,350,0.12),T('história')-0.3,0.35)
put(X,impact(0.9,0.6),T('atacadão',35),0.5); put(X,kaching(),T('pesso')-0.1,0.55); put(X,splash(0.8),T('pesso')-0.15,0.4)
for k_,a_ in [('grande',0),('preço',0),('economia',0),('atacadão',35)]:
    put(X,roll(1.3),T(k_,a_)-(0.4 if k_=='grande' else 0.25 if k_!='economia' else 0.3),0.3)
put(X,splash(0.7),IG0+0.15,0.4)
tap=IG0+2.0; put(X,tick(1800,120),tap,0.6); put(X,pop(1000,450,0.1),tap+0.02,0.35); put(X,bell([1318.5,1760,2093],0.06,1.2,3),tap+0.15,0.35)
put(X,drop(500,1400),tap+0.3,0.3)
w=wave.open(d+'/vo.wav'); a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
s0=int(0.5*SR); V[s0:s0+len(a)]+=a[:N-s0]
env=np.abs(V); k2=int(0.15*SR); env=np.convolve(env,np.ones(k2)/k2,'same'); act=np.clip(env/0.02,0,1)
k3=int(0.2*SR); duck=np.convolve(act,np.ones(k3)/k3,'same'); M*=(1-0.55*duck)[:,None]; X*=(1-0.2*duck)[:,None]
mix=M*0.72+X*0.62+np.stack([V,V],1)*1.25
fo=int(0.5*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=np.tanh(mix*1.03); mix=mix/np.max(np.abs(mix))*0.9
with wave.open(d+'/audio.wav','wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix*32767).astype('<i2').tobytes())
print('ok')
