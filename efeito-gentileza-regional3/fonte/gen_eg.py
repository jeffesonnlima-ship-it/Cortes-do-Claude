import numpy as np, wave, json, sys, re
d=sys.argv[1]; SR=44100; D=65.0; N=int(SR*D)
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
def choir(freqs,dur,att=0.8,rel=1.2):
    t=tt(dur); s=np.zeros(len(t))
    for f in freqs:
        for det,ph in ((-1.2,0),(0,1.3),(1.1,2.1)):
            vib=1+0.004*np.sin(2*np.pi*5.2*t+ph)
            ph_=2*np.pi*np.cumsum((f+det)*vib)/SR
            s+=np.sin(ph_)+0.45*np.sin(2*ph_)+0.25*np.sin(3*ph_)+0.12*np.sin(4*ph_)
    s=lp(s,2600)
    return s/len(freqs)/3*np.minimum(1,t/att)*np.clip((dur-t)/rel,0,1)*0.45
def piano(f,dur=2.0):
    t=tt(dur); s=sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(2+k*1.5))/k for k in range(1,6))
    return s*np.minimum(1,t/0.004)*0.6
def tom(f=90,dur=0.7):
    t=tt(dur); fr=f*(1+0.6*np.exp(-t*25)); return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*5)+lp(rng.standard_normal(len(t)),900)*np.exp(-t*30)*0.6
def boom(): return impact(2.2,1.4)
WD=[(a+0.5,b+0.5,w) for a,b,w in json.load(open(d+'/words.json'))]
def T(pref,after=0):
    for a,b,w in WD:
        if a>=after and re.sub(r'[^a-z0-9à-ú]','',w.lower()).startswith(pref): return a
    raise Exception(pref)
def crash(dur=2.5):
    t=tt(dur); n=rng.standard_normal(len(t)); return (n-lp(n,5000))*np.exp(-t*1.6)*0.8
def strings(freqs,dur,att=1.0,rel=1.0):
    t=tt(dur); s=np.zeros(len(t))
    for f in freqs:
        for det in (-1.5,-0.5,0.5,1.5):
            ph=2*np.pi*np.cumsum((f+det)*(1+0.003*np.sin(2*np.pi*5*t)))/SR; s+=2*(ph/(2*np.pi)%1)-1
    s=lp(s,2200); return s/len(freqs)/4*np.minimum(1,t/att)*np.clip((dur-t)/rel,0,1)*0.35
def timp(f=60): 
    t=tt(1.2); fr=f*(1+0.15*np.exp(-t*20)); return (np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*3.2)+lp(rng.standard_normal(len(t)),700)*np.exp(-t*25)*0.7)
def hit(t0,g=0.7): put(X,timp(55),t0,g); put(X,impact(1.2,0.8),t0,g*0.6)
def drop(f0=700,f1=1600):
    t=tt(0.35); f=f0+(f1-f0)*(1-np.exp(-t*40)); s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*14)
    return s+0.4*np.concatenate([np.zeros(int(0.09*SR)),s[:-int(0.09*SR)]])*0.5
def marimba(f,dur=0.6):
    t=tt(dur); return (np.sin(2*np.pi*f*t)+0.3*np.sin(2*np.pi*4*f*t)*np.exp(-t*30))*np.exp(-t*7)*np.minimum(1,t/0.003)
END=64.6; CH=T('chegou'); EF=T('efeito'); EF2=T('efeito',52)
D=[50,54,57]; A=[45,49,52]; Bm=[47,50,54]; G=[43,47,50]
# Part 1: gentle (0 - CH)
prog=[D,Bm,G,A]; bl=2.4; k=0
while k*bl<CH-0.2:
    tb=0.3+k*bl; ch=prog[k%4]; L=min(bl,CH-tb)+0.5
    put(M,padc([nt(m+12) for m in ch],L,0.6,0.7,0.2),tb,0.4)
    put(M,bassn(nt(ch[0]-12),bl*0.9),tb,0.3 if tb>9 else 0.15)
    for j in range(4): put(M,piano(nt(ch[j%3]+24+(12 if j==3 else 0)),1.8),tb+j*bl/4,0.13,(-.3 if j%2 else .3))
    if tb>T('espalha')-0.5:
        for j in range(8): put(M,marimba(nt(ch[(j*2)%3]+36)),tb+j*bl/8,0.05,(-.5 if j%2 else .5))
    k+=1
put(M,riser(1.6,200,2400),EF-1.6,0.3)
put(M,choir([nt(62),nt(66),nt(69),nt(74)],CH-EF+0.6,0.1,0.8),EF-0.05,0.6)
# Part 2: celebration groove 108bpm (CH - END)
b=60/108; k=0; t0=CH-0.05
prog2=[D,A,Bm,G]
while t0+k*b<END-1.0:
    tb=t0+k*b; beat=k%4; ch=prog2[(k//4)%4]
    calm=(T('confraternização')-0.6<tb<T('fortalecer')-0.2)
    if beat==0:
        put(M,padc([nt(m+12) for m in ch],b*4+0.3,0.2,0.5,0.3),tb,0.4)
        put(M,bassn(nt(ch[0]-12),b*1.8),tb,0.45); put(M,bassn(nt(ch[0]-12),b*1.2),tb+b*2.5,0.35)
    if not calm:
        put(M,kick(0.35,110,45),tb,0.42 if beat in (0,2) else 0.0)
        if beat in (1,3): put(M,clap(),tb,0.17)
        put(M,hat(),tb+b/2,0.08,0.35); put(M,shaker(),tb+b/4,0.05,-0.4) if False else None
    for j in range(2): put(M,marimba(nt(ch[(beat*2+j)%3]+24+(12 if (k+j)%3==0 else 0))),tb+j*b/2,0.09,(-.4 if j else .4))
    put(M,piano(nt(ch[beat%3]+24),1.0),tb,0.08)
    k+=1
put(M,choir([nt(62),nt(66),nt(69),nt(74)],END-EF2+0.2,0.2,1.8),EF2-0.05,0.45)
put(M,padc([nt(m) for m in [62,66,69,74,78]],2.6,0.05,2.0,0.3),END-2.4,0.5); put(M,bassn(nt(38),2.4),END-2.4,0.5)
put(M,riser(1.2,200,2000),T('chegou')-1.2,0.25)
# SFX
put(X,drop(),T('pequeno')-0.05,0.6)
for k_ in ['gesto','atitude','sorriso','palavra']: put(X,drop(800,1800),T(k_)-0.1,0.45); put(X,bell([1760,2349.3],0.05,1.0,4),T(k_)-0.08,0.12)
put(X,bell([1174.7,1480,1760],0.06,1.6,2.5),T('diferença')-0.15,0.3); put(X,drop(500,1200),T('diferença')-0.1,0.6)
put(X,drop(400,1000),T('espalha')-0.05,0.7); put(X,impact(1.0,0.5),T('espalha')-0.05,0.3)
for i,k_ in enumerate(['contagia','transforma']): put(X,bell([1318.5+i*200,1760+i*200],0.06,1.2,3),T(k_)-0.1,0.18)
for i in range(24): put(X,tick(2600+(i*170)%1400,150),T('cada')+i*0.045,0.07,((i*7)%10)/5-1)
put(X,riser(1.0,300,1800),T('resultado')-0.4,0.2); put(X,bell([1174.7,1480,1760,2349.3],0.07,2.2,1.8),T('resultado')+0.5,0.3)
put(X,impact(1.4,0.8),EF-0.05,0.7); w_,pn=whoosh(0.8,300,7000,0.7,-0.7); put(X,w_,EF-0.6,0.4,pn); put(X,bell([1568,1975.5,2349.3,3136],0.05,2.0,2.2),EF,0.35)
put(X,impact(0.9,0.6),T('celebrar')-0.05,0.55); put(X,crash(2.0),T('celebrar')-0.05,0.3)
for i in range(12): put(X,pop(1200+(i*90)%600,500,0.06),T('celebrar')+i*0.06,0.12,((i*7)%10)/5-1)
w_,pn=whoosh(0.5,400,6000,-0.6,0.6); put(X,w_,T('dia')-0.5,0.35,pn)
put(X,pop(800,300,0.14),T('dia')-0.05,0.5); put(X,thud(),T('6')-0.05,0.5)
put(X,bell([1318.5,1760],0.08,1.2,3),T('regional')-0.1,0.25)
w_,pn=whoosh(0.7,300,5000,0,0); put(X,w_,T('destino')-0.7,0.4,pn)
put(X,fall(0.35,1800,300),T('destino')-0.1,0.25); put(X,thud(),T('destino')+0.3,0.55)
put(X,bell([1568,1975.5,2349.3],0.06,1.6,2.4),T('carol')-0.1,0.35)
for k_ in ['alegria','descontração','integração','experiências']: put(X,pop(1000,420,0.1),T(k_)-0.12,0.42)
for i,k_ in enumerate(['confraternização','fortalecer','compartilhar']): w_,pn=whoosh(0.4,1500,400,0,0); put(X,w_,T(k_)-0.4,0.3,pn); put(X,thud(),T(k_)+0.05,0.35)
w_,pn=whoosh(0.4,1500,400,0,0); put(X,w_,T('celebrar',49)-0.4,0.3,pn); put(X,thud(),T('celebrar',49)+0.05,0.35)
put(X,impact(1.4,0.8),EF2-0.05,0.7); put(X,crash(2.5),EF2-0.05,0.3); put(X,bell([1568,1975.5,2349.3,3136],0.05,2.0,2.2),EF2,0.35)
put(X,pop(900,320,0.12),T('dia',55)-0.25,0.4)
put(X,drop(500,1200),T('gentileza',57)-0.15,0.6)
put(X,impact(1.2,0.6),T('diferença',60)-0.05,0.5); put(X,drop(400,1000),T('diferença',60)-0.05,0.6); put(X,bell([1174.7,1480,1760,2349.3],0.07,2.5,1.6),T('diferença',60)+0.7,0.4)
# VOICE & MIX
w=wave.open(d+'/vo.wav'); a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
s0=int(0.5*SR); V[s0:s0+len(a)]+=a[:N-s0]
env=np.abs(V); k2=int(0.15*SR); env=np.convolve(env,np.ones(k2)/k2,'same'); act=np.clip(env/0.02,0,1)
k3=int(0.25*SR); duck=np.convolve(act,np.ones(k3)/k3,'same'); M*=(1-0.55*duck)[:,None]; X*=(1-0.2*duck)[:,None]
mix=M*0.72+X*0.6+np.stack([V,V],1)*1.3
fo=int(0.8*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=np.tanh(mix*1.05); mix=mix/np.max(np.abs(mix))*0.9
with wave.open(d+'/audio.wav','wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix*32767).astype('<i2').tobytes())
print('ok')
