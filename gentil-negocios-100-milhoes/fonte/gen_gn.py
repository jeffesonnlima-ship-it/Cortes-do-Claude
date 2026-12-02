import numpy as np, wave, json, sys, re
d=sys.argv[1]; SR=44100; D=63.0; N=int(SR*D)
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
CEM=T('100'); CEM2=T('100',49); END=59.95
Dm=[50,53,57]; Bb=[46,50,53]; F=[45,48,53]; C=[48,52,55]
D=[50,54,57]; A=[45,49,52]; Bm=[47,50,54]; G=[43,47,50]
def bar_chords(t0,t1,prog,blen,pad_g=0.4,str_g=0.0,piano_g=0.12,arps=True):
    k=0
    while t0+k*blen<t1-0.05:
        tb=t0+k*blen; ch=prog[k%len(prog)]; L=min(blen,t1-tb)+0.4
        put(M,padc([nt(m+12) for m in ch],L,0.4,0.6,0.25),tb,pad_g)
        if str_g: put(M,strings([nt(m) for m in ch],L,0.5,0.6),tb,str_g)
        put(M,bassn(nt(ch[0]-12),blen*0.9),tb,0.45)
        if arps:
            for j in range(8):
                ts=tb+j*blen/8
                if ts<t1: put(M,piano(nt(ch[j%3]+24+(12 if j%4==3 else 0)),1.0),ts,piano_g,(-0.3 if j%2 else 0.3))
        k+=1
# 0-3.85 dark intro
put(M,padc([nt(38),nt(45),nt(50)],4.4,1.6,0.8,0.1),0,0.7); put(M,strings([nt(38),nt(50)],4.2,2.0,0.6),0,0.6)
for tb in [0.6,1.8,3.0]: put(M,piano(nt(74),2.0),tb,0.14)
put(M,riser(1.2,150,1500),2.7,0.35)
# 3.85-12.4 build
bar_chords(3.85,12.4,[Dm,Bb,F,C],2.14,0.42,0.7,0.1)
# 12.4-17.6 drums enter
bar_chords(12.4,17.6,[Dm,Bb,F,C],1.3,0.45,0.8,0.11)
b=0.325
for k in range(int((17.6-12.4)/b)):
    tb=12.4+k*b; put(M,tom(75 if k%4==0 else 105,0.5),tb,0.32 if k%2==0 else 0.18)
    if k%4==0: put(M,kick(0.4,90,40),tb,0.45)
# 17.6-22.9 calendar build
put(M,strings([nt(50),nt(57),nt(62)],5.4,1.0,0.5),17.6,0.8); put(M,padc([nt(38),nt(50)],5.3,0.5,0.4,0.1),17.6,0.6)
for i in range(30): put(X,tick(2000+i*30,200),17.92+i*(T('capítulo')-0.4-17.92)/29,0.12)
put(M,riser(1.5,150,2500),21.4,0.25)
for k in range(8): put(M,tom(90,0.4),20.9+k*0.125,0.12+k*0.03)
# 22.9-25.7 CLIMAX
for i in range(12): put(X,tick(1800+i*90,250),22.95+i*(CEM-22.95)/12,0.18)
put(X,boom(),CEM,1.0); put(X,crash(3.0),CEM,0.5); put(X,timp(48),CEM,0.8)
put(M,choir([nt(62),nt(66),nt(69),nt(74)],2.9,0.08,0.9),CEM,0.95); put(M,strings([nt(50),nt(57),nt(62),nt(66)],2.9,0.08,0.8),CEM,0.8)
put(M,bassn(nt(38),2.6),CEM,0.7)
hit(T('milhões')+0.05,0.6)
# 25.7-35.9 anthem
bar_chords(25.7,35.9,[D,A,Bm,G],1.28,0.4,0.6,0.11)
b=0.32
for k in range(int((35.9-25.7)/b)):
    tb=25.7+k*b; beat=k%4
    if beat in (0,2): put(M,kick(),tb,0.5)
    if beat in (1,3): put(M,clap(),tb,0.2)
    put(M,hat(),tb+b/2,0.07,0.3)
    if k%8==7: put(M,tom(100,0.4),tb,0.2)
put(M,choir([nt(62),nt(66),nt(69)],10.2,1.5,1.5),25.7,0.35)
# 35.9-39.4 breakdown
bar_chords(35.9,39.4,[Bm,G],1.75,0.35,0.5,0.1)
put(M,riser(1.0,200,1800),38.4,0.3)
# 39.4-45.6 anthem 2
bar_chords(39.4,45.6,[D,A,Bm,G],1.28,0.42,0.7,0.11)
for k in range(int((45.6-39.4)/b)):
    tb=39.4+k*b; beat=k%4
    if beat in (0,2): put(M,kick(),tb,0.5)
    if beat in (1,3): put(M,clap(),tb,0.2)
    put(M,hat(),tb+b/2,0.07,0.3)
put(M,choir([nt(62),nt(66),nt(69)],6.2,0.5,1.2),39.4,0.4)
# 45.6-49.9 gratitude (soft)
bar_chords(45.6,49.9,[G,D,A,Bm],1.08,0.4,0.6,0.09)
put(M,riser(0.9,200,2000),49.0,0.3)
# 49.9-53.6 climax 2
put(X,boom(),CEM2-0.02,0.9); put(X,crash(2.5),CEM2,0.45)
put(M,choir([nt(62),nt(66),nt(69),nt(74)],3.8,0.1,1.0),CEM2,0.8); put(M,strings([nt(50),nt(57),nt(62),nt(66)],3.8,0.1,1.0),CEM2,0.7)
bar_chords(49.9,53.6,[D,G],1.85,0.35,0.0,0.1)
# 53.6-59.95 final build
bar_chords(53.6,59.95,[Bm,G,D,A],1.59,0.42,0.8,0.11)
for k in range(int((59.95-53.6)/0.32)):
    tb=53.6+k*0.32; beat=k%4; prog=(tb-53.6)/6.35
    if beat in (0,2) or prog>0.6: put(M,kick(),tb,0.3+0.3*prog)
    if beat in (1,3): put(M,clap(),tb,0.15+0.1*prog)
    put(M,tom(95 if k%2 else 75,0.4),tb,0.08+0.2*prog)
put(M,riser(2.0,150,3000),57.95,0.4)
# end
put(X,boom(),END,0.9); put(X,crash(3.0),END,0.45)
put(M,choir([nt(62),nt(66),nt(69),nt(74),nt(78)],3.05,0.05,2.0),END,0.9); put(M,strings([nt(38),nt(50),nt(57),nt(62),nt(66)],3.05,0.05,2.0),END,0.8)
put(X,bell([1174.7,1480,1760,2349.3],0.07,2.5,1.6),END+0.5,0.35)
# keyword hits & transitions
for key,after,g in [('dedicação',0,0.4),('compromisso',0,0.4),('superação',0,0.45),('pessoas',0,0.45),('juntas',0,0.5),('trabalho',0,0.45),('desafios',0,0.45),('metas',0,0.5),
                    ('colaborador',0,0.4),('força',0,0.4),('todos',0,0.5),('pessoas',39,0.45),('união',0,0.45),('time',0,0.5),('acontecer',0,0.45),('gratidão',0,0.4),('juntos',55,0.6)]:
    tk=T(key,after); hit(tk-0.05,g); w_,pn=whoosh(0.35,600,6000,-0.6,0.6); put(X,w_,tk-0.4,0.25,pn)
put(X,impact(1.0,0.7),T('capítulo')+0.05,0.55); put(X,thud(),T('capítulo')+0.05,0.5)
for tr in [3.85,17.6,25.7,30.9,35.9,45.6,53.6]: w_,pn=whoosh(0.6,300,7000,0,0); put(X,w_,tr-0.4,0.35,pn)
put(X,bell([1568,1975.5,2349.3],0.08,2.0,2.2),T('gratidão'),0.25)
# ---------- VOICE & MIX ----------
w=wave.open(d+'/vo.wav'); a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
s0=int(0.6*SR); V[s0:s0+len(a)]+=a[:N-s0]
env=np.abs(V); k2=int(0.15*SR); env=np.convolve(env,np.ones(k2)/k2,'same'); act=np.clip(env/0.02,0,1)
k3=int(0.25*SR); duck=np.convolve(act,np.ones(k3)/k3,'same'); M*=(1-0.5*duck)[:,None]; X*=(1-0.25*duck)[:,None]
mix=M*0.7+X*0.6+np.stack([V,V],1)*1.3
fo=int(0.8*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=np.tanh(mix*1.05); mix=mix/np.max(np.abs(mix))*0.9
with wave.open(d+'/audio.wav','wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix*32767).astype('<i2').tobytes())
print('ok')
