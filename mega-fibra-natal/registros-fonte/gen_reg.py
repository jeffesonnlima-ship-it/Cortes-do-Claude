import numpy as np, wave, json, sys, re
d=sys.argv[1]; SR=44100; D=112.0; N=int(SR*D)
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
WD=[(a+0.6,b+0.6,w) for a,b,w in json.load(open(d+'/words.json'))]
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
def celesta(f,dur=1.4):
    t=tt(dur); return (np.sin(2*np.pi*f*t)+0.35*np.sin(2*np.pi*4*f*t)*np.exp(-t*6)+0.2*np.sin(2*np.pi*2*f*t))*np.exp(-t*3.2)*np.minimum(1,t/0.003)
def sleigh():
    t=tt(0.12); n=rng.standard_normal(len(t)); hp=n-lp(n,6000)
    return (hp*0.6+0.15*np.sin(2*np.pi*5200*t))*np.exp(-t*30)
E=json.load(open(d+'/edl.json')); END=E['END']
bpm=96; b=60/bpm; bar=4*b
G=[55,59,62]; C=[48,52,55]; Em=[52,55,59]; D_=[50,54,57]; Am=[45,48,52]
prog=[G,D_,Em,C, G,D_,C,D_]
mel=[[67,71,74,71],[69,74,72,69],[71,67,71,74],[72,71,69,67],[67,71,74,79],[78,76,74,69],[76,74,72,71],[69,71,69,67]]
k=0; t0=0.2
while t0+k*bar<END-2.5:
    tb=t0+k*bar; ch=prog[k%8]; L=bar+0.6
    put(M,padc([nt(m+12) for m in ch],L,0.4,0.7,0.22),tb,0.36)
    put(M,bassn(nt(ch[0]-12),b*1.8),tb,0.4); put(M,bassn(nt(ch[2]-12),b*1.5),tb+2*b,0.3)
    for j in range(4):
        ts=tb+j*b
        put(M,piano(nt(ch[j%3]+12),1.2),ts,0.1,-0.3); put(M,piano(nt(ch[(j+1)%3]+24),0.9),ts+b/2,0.06,0.3)
        put(M,celesta(nt(mel[k%8][j]+12)),ts,0.08,0.2)
        if tb>4: 
            put(M,kick(0.32,100,45),ts,0.22 if j in (0,2) else 0)
            if j in (1,3): put(M,clap(),ts,0.08)
            for e in range(2): put(M,sleigh(),ts+e*b/2,0.06 if e else 0.08,0.4)
    k+=1
put(M,padc([nt(m) for m in [55,62,67,71,74]],3.0,0.05,2.5,0.3),END-3.0,0.5); put(M,bassn(nt(43),2.8),END-3.0,0.5)
# narration pieces
w=wave.open(d+'/vo.wav'); va=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
for n in E['nar']:
    seg=va[int(n['a']*SR):int(n['b']*SR)].copy(); f=int(0.02*SR); seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    s=int(n['t']*SR); V[s:s+len(seg)]+=seg[:N-s]
# clip audio
C=np.zeros(N)
for i,c in enumerate(E['clips']):
    w=wave.open(f"{d}/ca/c{i}.wav"); a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
    f=int(0.12*SR); a[:f]*=np.linspace(0,1,f); a[-f:]*=np.linspace(1,0,f)
    s=int(c['t']*SR); C[s:s+len(a)]+=a[:N-s]*0.9
# sfx: soft whoosh at segment starts, chime on intro/end
for sg in E['segs'][1:]:
    w_,pn=whoosh(0.5,600,5000,-0.6,0.6); put(X,w_,sg['t0']-0.3,0.18,pn)
put(X,bell([1174.7,1568,1975.5,2349.3],0.07,2.0,2.0),0.4,0.3)
endseg=E['segs'][-1]; put(X,bell([1568,1975.5,2349.3,3136],0.06,2.4,1.6),endseg['feliz'],0.35)
# ducking: music low under narration, lower under clips
act=np.clip(np.convolve(np.abs(V),np.ones(int(0.15*SR))/(0.15*SR),'same')/0.02,0,1)
cact=np.zeros(N)
for c in E['clips']: cact[int(c['t']*SR):int((c['t']+c['dur'])*SR)]=1
k3=int(0.3*SR); duck=np.convolve(np.maximum(act*0.55,cact*0.75),np.ones(k3)/k3,'same')
M*=(1-duck)[:,None]
mix=M*0.75+X*0.6+np.stack([V,V],1)*1.25+np.stack([C,C],1)*1.1
fi=int(0.4*SR); mix[:fi]*=np.linspace(0,1,fi)[:,None]
fo=int(1.0*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=np.tanh(mix*1.03); mix=mix/np.max(np.abs(mix))*0.9
with wave.open(d+'/audio.wav','wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix*32767).astype('<i2').tobytes())
print('ok')
