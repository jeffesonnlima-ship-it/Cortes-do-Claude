import numpy as np, wave
SR=44100; D=30.0; N=int(SR*D)
X=np.zeros((N,2))
exec(open(__file__.replace('gen.py','sfxlib.py')).read())
def wh(t0,dur,c0,c1,g=0.5,p0=-.6,p1=.6):
    w_,pn=whoosh(dur,c0,c1,p0,p1); put(X,w_,t0,g,pn)
def shimmer(dur=0.7):
    t=tt(dur); s=np.zeros(len(t))
    for k in range(10):
        f=3000+rng.random()*5000; o=int(rng.random()*dur*0.6*SR); n=len(t)-o; tl=np.arange(n)/SR
        s[o:]+=np.sin(2*np.pi*f*tl)*np.exp(-tl*14)*0.25
    return s
def scratch(dur=0.45):
    t=tt(dur); n=rng.standard_normal(len(t)); m=0.6+0.4*np.sin(2*np.pi*22*t); return (lp(n,6000)-lp(n,1500))*m*np.sin(np.pi*t/dur)*0.6
def chime(fs,step=0.07): return bell(fs,step,1.0,6.0)
def beep(f=1800,dur=0.09): t=tt(dur); return np.sin(2*np.pi*f*t)*np.minimum(1,t/0.004)*np.clip((dur-t)/0.01,0,1)*0.6
def clickm(): return tick(3200,220)*0.8+tick(1400,120)*0.6
nt=lambda m:440*2**((m-69)/12)
# ---- ato 1
wh(0.0,0.45,600,7000,0.35); put(X,scratch(),0.3,0.35,0.3); wh(0.85,0.3,3000,9000,0.25,0.3,-0.3)
put(X,pop(1000,300,0.14),1.38,0.55); put(X,thud(),1.38,0.25); put(X,shimmer(0.6),1.5,0.25)
put(X,riser(0.5,200,2000),2.27,0.45); wh(2.3,0.5,300,6000,0.5,0,0); put(X,impact(1.0,0.8),2.75,0.55)
for i in range(9): put(X,tick(2600+i*120,200),2.8+i*0.035,0.18,-0.4+i*0.1)
wh(3.0,0.5,500,7000,0.5,-0.7,0.7); put(X,thud(),3.5,0.45); put(X,shimmer(0.8),3.55,0.3)
wh(4.15,0.45,8000,700,0.5,0.6,-0.6); put(X,impact(1.2,1.0),4.6,0.7); put(X,crash(0.8),4.6,0.12)
put(X,pop(900,250,0.14),4.65,0.5); wh(4.7,1.0,400,2500,0.3,-0.8,0.8); wh(4.98,0.35,2000,8000,0.25)
wh(6.05,0.3,1500,8000,0.3); 
for i in range(4): put(X,pop(700+i*90,350,0.08),6.25+i*0.13,0.3,-0.3+i*0.2)
put(X,clickm(),7.1,0.6,0.3); put(X,chime([nt(84),nt(88),nt(91)],0.05),7.12,0.35); wh(7.55,0.25,1000,9000,0.4,0,0)
wh(7.72,0.4,600,7000,0.4)
prev=0
for k in range(60):
    tk=8.0+0.9*k/60; v=int(1250*(lambda x:4*x**3 if x<.5 else 1-(-2*x+2)**3/2)(k/60))
    if v!=prev: put(X,tick(3000,260),tk,0.12,0.2); prev=v
wh(9.15,0.3,7000,1500,0.35)
wh(9.32,0.35,800,7000,0.35)
for i in range(3): put(X,pop(800,300,0.1),9.55+i*0.3,0.35); put(X,chime([nt(79+i*4),nt(86+i*4)],0.04),9.9+i*0.3,0.28)
put(X,fall(0.4,1800,200),10.72,0.25); put(X,impact(1.3,1.2),11.12,0.75)
# ---- ato 2 (escuro)
wh(11.1,0.45,300,6000,0.6,-0.8,0.2); put(X,clickm(),11.85,0.5); wh(12.55,0.25,2000,9000,0.3)
wh(12.75,0.4,500,6000,0.4); wh(12.95,0.55,5000,600,0.45,0,0); put(X,thud(),13.45,0.4)
put(X,beep(1800),13.45,0.5); put(X,beep(2400),13.56,0.5); put(X,chime([nt(81),nt(85),nt(88),nt(93)],0.05),13.62,0.4); wh(14.15,0.25,2000,9000,0.3)
wh(14.4,0.55,300,5000,0.5,0,0); put(X,clickm(),15.1,0.55,0.4); put(X,pluck(nt(88)),15.12,0.2); put(X,shimmer(0.5),15.25,0.3); wh(15.72,0.3,5000,500,0.4,0,0)
put(X,pop(1000,300,0.14),16.0,0.5); put(X,thud(),16.0,0.3)
put(X,tick(1800,90)*1.2,16.55,0.5); put(X,tick(4200,300),16.58,0.3); put(X,chime([nt(84),nt(88),nt(91),nt(96)],0.06),16.72,0.4); wh(17.25,0.25,2000,9000,0.3)
for i in range(4):
    t0=17.5+i*0.42; wh(t0-0.05,0.3,1500,7000,0.22,-0.4,0.4); put(X,pluck(nt([76,79,83,88][i])),t0+0.12,0.32); put(X,bell([nt([76,79,83,88][i]+12)],0.0,0.6,8.0),t0+0.12,0.2)
put(X,riser(0.5,200,3000),18.82,0.5); put(X,impact(1.4,1.1),19.31,0.8); put(X,crash(1.2),19.31,0.15)
# ---- ato 3
wh(19.4,0.4,600,7000,0.4)
prev=0
for k in range(40):
    tk=19.45+0.8*k/40; v=max(1,round(12*(lambda x:4*x**3 if x<.5 else 1-(-2*x+2)**3/2)(k/40)))
    if v!=prev: put(X,tick(2200+v*90,200),tk,0.25); prev=v
put(X,thud(),20.26,0.4); wh(20.75,0.3,800,9000,0.4,0,0)
wh(21.02,0.4,600,7000,0.4)
for k in range(30): put(X,tick(3400,280),21.2+0.9*k/30,0.08,-0.2)
put(X,riser(0.5,150,2500),22.2,0.55); put(X,impact(1.5,1.2),22.72,0.85); put(X,crash(1.3),22.72,0.14)
wh(22.75,0.6,400,6000,0.45,-0.7,0.7); put(X,shimmer(0.9),23.6,0.35); wh(24.8,0.3,6000,800,0.4,0,0)
put(X,pop(900,250,0.14),25.05,0.5); put(X,clickm(),25.65,0.65); put(X,thud(),25.65,0.35); wh(25.66,0.6,200,2500,0.25,0,0); wh(26.15,0.3,2000,9000,0.3)
put(X,impact(1.6,1.0),26.45,0.7); wh(26.3,0.35,500,7000,0.4); put(X,pop(1100,400,0.1),26.9,0.4)
for i in range(13): put(X,tick(2500+rng.random()*900,240),27.2+i*0.055,0.22,-0.3+rng.random()*0.6)
put(X,shimmer(0.9),28.2,0.45)
# master
X[int(29.55*SR):]*=np.linspace(1,0,N-int(29.55*SR))[:,None]
X/=np.abs(X).max()*1.12
w=wave.open(__file__.replace('gen.py','sfx.wav'),'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((X*32767).astype('<i2').tobytes());w.close()
print('ok')
