import numpy as np, wave, json, sys, re
d=sys.argv[1]; SR=44100; D=29.0; N=int(SR*D)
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
EMB=T('embracon'); EMB2=T('embracon',19); END=29.0
b=60/110; prog=[[48,52,55],[55,59,62],[57,60,64],[53,57,60]]
k=0; t0=0.3
while t0+k*b<END-1.8:
    tb=t0+k*b; beat=k%4; ch=prog[(k//4)%4]
    if beat==0:
        put(M,padc([nt(m+12) for m in ch],b*4+0.3,0.3,0.6,0.25),tb,0.38)
        put(M,bassn(nt(ch[0]-12),b*1.8),tb,0.45); put(M,bassn(nt(ch[0]-12),b*1.2),tb+b*2.5,0.35)
    put(M,piano(nt(ch[beat%3]+24),1.2),tb,0.13,-0.25); put(M,piano(nt(ch[(beat+1)%3]+24),1.0),tb+b/2,0.08,0.25)
    if tb>=EMB-0.1:
        put(M,kick(0.35,110,45),tb,0.4 if beat in (0,2) else 0)
        if beat in (1,3): put(M,clap(),tb,0.15)
        put(M,shaker(),tb+b/2,0.08,0.4); put(M,shaker(),tb+b/4,0.04,-0.4)
        put(M,pluck(nt(ch[(beat*2)%3]+36)),tb+b/4,0.05,0.5)
    k+=1
put(M,padc([nt(m) for m in [60,64,67,72,76]],2.6,0.05,2.2,0.3),END-2.6,0.55); put(M,bassn(nt(36),2.4),END-2.6,0.5)
def wh(t0,dur,c0,c1,g=0.5,p0=-.7,p1=.7):
    w_,pn=whoosh(dur,c0,c1,p0,p1); put(X,w_,t0,g,pn)
for s in [EMB-0.05,EMB2-0.05]: wh(s-0.45,0.9,300,8000,0.6,-0.8,0.8); put(X,impact(0.9,0.5),s+0.3,0.4); put(X,bell([1046.5,1318.5,1568,2093],0.05,1.6,2.4),s+0.35,0.3)
wh(T('carro')-0.35,0.5,600,5000,0.35,0.8,-0.2); put(X,pop(900,350,0.12),T('casa')-0.05,0.45)
put(X,pop(1000,420,0.1),T('sem')-0.1,0.35)
sc_=tt(0.3); put(X,lp(rng.standard_normal(len(sc_)),3000)*np.sin(np.pi*sc_/0.3)*0.6,T('juros')+0.05,0.4)
put(X,riser(0.5,300,1500),T('papel')-0.55,0.2); put(X,pop(700,260,0.16),T('papel')+0.05,0.6); put(X,bell([1568,2093],0.06,1.2,3),T('papel')+0.1,0.25)
wh(T('planos')-0.35,0.5,500,5000,0.35)
for k_,a_ in [('moto',0),('imóvel',0)]: wh(T(k_)-0.25,0.35,1000,7000,0.35,0.6,-0.6); put(X,tick(2000,150),T(k_)+0.1,0.3)
for i in range(4): put(X,pop(1100+i*100,500,0.07),T('planejamento')-0.1+i*0.2,0.25)
put(X,pop(800,300,0.14),T('parcelas')-0.15,0.45)
for i in range(6): put(X,bell([2637+i*80,3520],0.02,0.4,10),T('parcelas')+0.45+i*0.15,0.12)
put(X,pop(900,350,0.12),T('não',17)-0.2,0.4)
for i in range(6): put(X,tick(1800,200),T('não',17)+i*(T('depois')-T('não',17))/6,0.18)
put(X,lp(rng.standard_normal(len(sc_)),3000)*np.sin(np.pi*sc_/0.3)*0.6,T('depois')+0.1,0.4)
put(X,riser(1.4,250,1800),T('caminho')-0.2,0.18); put(X,pop(900,400,0.12),T('conquistar',22),0.45); put(X,bell([1318.5,1760],0.08,1.0,4),T('conquistar',22)+0.05,0.25)
put(X,pop(900,320,0.14),T('contato')-0.25,0.5); put(X,tick(1800,120),T('comece')-0.05,0.55)
put(X,bell([1046.5,1318.5,1568,2093],0.06,2.2,1.8),T('hoje')+0.2,0.3)
w=wave.open(d+'/vo.wav'); a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
s0=int(0.5*SR); V[s0:s0+len(a)]+=a[:N-s0]
env=np.abs(V); k2=int(0.15*SR); env=np.convolve(env,np.ones(k2)/k2,'same'); act=np.clip(env/0.02,0,1)
k3=int(0.2*SR); duck=np.convolve(act,np.ones(k3)/k3,'same'); M*=(1-0.6*duck)[:,None]
mix=M*0.72+X*0.6+np.stack([V,V],1)*1.25
fo=int(0.6*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=np.tanh(mix*1.02); mix=mix/np.max(np.abs(mix))*0.9
with wave.open(d+'/audio.wav','wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix*32767).astype('<i2').tobytes())
print('ok')
