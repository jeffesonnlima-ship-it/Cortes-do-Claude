import numpy as np, wave, json, sys
d=sys.argv[1]; SR=44100; N=int(SR*7.0); L=np.zeros((N,2)); rng=np.random.default_rng(5)
def lp(x,a):
    y=np.empty_like(x); s=0.0
    for i in range(len(x)): s+=a*(x[i]-s); y[i]=s
    return y
def put(sig,t0,g,pan):
    i=int(t0*SR); n=min(len(sig),N-i)
    if n<=0: return
    L[i:i+n,0]+=sig[:n]*g*np.sqrt((1-pan)/2); L[i:i+n,1]+=sig[:n]*g*np.sqrt((1+pan)/2)
ev=json.load(open(d+'/ev.json'))
# precomputed templates
t=np.arange(int(0.9*SR))/SR
whistle=np.sin(2*np.pi*np.cumsum(1400+900*t/0.9)/SR)*np.minimum(1,t/0.1)*np.exp(-t*1.2)*0.12
hiss=lp(rng.standard_normal(len(t)),0.25)*np.exp(-t*1.5)*0.25
tb=np.arange(int(2.2*SR))/SR
boomT=np.sin(2*np.pi*np.cumsum(45+90*np.exp(-tb*14))/SR)*np.exp(-tb*3.5)
noise=lp(rng.standard_normal(len(tb)),0.12)*np.exp(-tb*5)
for k,tt,x,size in ev:
    pan=(x/1080)*1.6-0.8
    if k=='l': put(whistle+hiss,tt,0.35+0.3*rng.random(),pan)
    else:
        g=0.35+0.4*size; put(boomT*1.0+noise*0.9,tt,g,pan)
        cr=np.zeros(int(1.8*SR))
        for j in range(int(60*size)):
            p=int((0.15+rng.random()*1.5)*SR); ln=int(0.006*SR)
            if p+ln<len(cr): cr[p:p+ln]+=rng.standard_normal(ln)*np.exp(-np.arange(ln)/40)*(1-p/len(cr))
        put(cr,tt,0.22*size,pan*0.7)
# soft pad
tp=np.arange(N)/SR
for f in [146.8,185,220,293.7]:
    L[:,0]+=np.sin(2*np.pi*f*tp)*0.03*np.minimum(1,tp/1.5); L[:,1]+=np.sin(2*np.pi*f*1.003*tp)*0.03*np.minimum(1,tp/1.5)
L[-int(0.5*SR):]*=np.linspace(1,0,int(0.5*SR))[:,None]
L=np.tanh(L*1.2); L=L/np.max(np.abs(L))*0.9
with wave.open(d+'/fwaudio.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((L*32767).astype('<i2').tobytes())
print('ok')
