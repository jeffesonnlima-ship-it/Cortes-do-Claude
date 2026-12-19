# Burgermaster — SFX do "primeiro vídeo" (Credicard v1), mesma biblioteca sintetizada, ganhos mais suaves
import numpy as np, wave
SR=44100; D=38.5; N=int(SR*D)
X=np.zeros((N,2))
exec(open(__file__.replace('gen.py','sfxlib.py')).read())
def wh(t0,dur,c0,c1,g=0.4,p0=-.6,p1=.6):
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
def tapS(t,pan=0.0,g=0.5): put(X,clickm(),t,g,pan); put(X,thud(),t,0.12)
# ---------- INTRO
wh(0.05,0.5,500,5000,0.3,0,0); put(X,pop(900,260,0.14),0.3,0.5); put(X,thud(),0.3,0.3); put(X,shimmer(0.6),0.45,0.2)
for i in range(12): put(X,pop(1100+i*40,500,0.05),0.87+i*0.045,0.12,-0.5+i*0.09)
put(X,chime([nt(84),nt(88),nt(91)],0.05),1.82,0.25)
put(X,riser(0.45,200,1800),2.5,0.3); wh(2.9,0.6,400,6000,0.42,-0.6,0.6)
# ---------- PHONE ENTRA
wh(3.25,0.6,300,4500,0.38,0,0); put(X,thud(),3.85,0.32); put(X,shimmer(0.6),3.9,0.18)
wh(3.7,0.3,2000,8000,0.16)
# cards saem do celular
wh(5.95,0.45,6000,800,0.22,0,0)
for i in range(4): wh(6.08+i*0.18,0.35,900,6000,0.2,-0.2,[-0.7,0.7,-0.6,0.6][i]); put(X,pop(780+i*110,330,0.1),6.35+i*0.18,0.34,[-0.6,0.6,-0.5,0.5][i])
put(X,chime([nt(79),nt(83),nt(86),nt(91)],0.06),6.9,0.22); wh(6.2,0.3,2000,8000,0.14)
# cards voltam
wh(8.95,0.55,6000,700,0.32,0,0); put(X,thud(),9.5,0.28)
for i in range(4): put(X,tick(2600-i*200,200),9.15+i*0.07,0.12,[-0.5,0.5,-0.4,0.4][i])
# ---------- DETALHE
wh(9.6,0.4,700,6500,0.3,0.6,-0.4); put(X,pop(900,300,0.1),9.95,0.32); put(X,shimmer(0.5),10.0,0.15); wh(9.8,0.3,2000,8000,0.13)
for k,tc in enumerate([10.75,11.55,12.15]):
    tapS(tc,0.1,0.48); put(X,pop(950+k*120,380,0.08),tc+0.02,0.3); put(X,chime([nt(84+k*3),nt(91+k*3)],0.04),tc+0.05,0.22)
put(X,beep(1800),10.78,0.14)
# ---------- SACOLA
wh(12.9,0.45,700,6500,0.32,0.6,-0.4); wh(13.0,0.3,2000,8000,0.13)
for i in range(3): put(X,tick(2400+i*300,220),13.2+i*0.15,0.16,-0.2+i*0.2)
put(X,shimmer(0.5),13.75,0.14)
tapS(15.1,0,0.55); put(X,pluck(nt(88)),15.12,0.16)
# ---------- PAGAMENTO
wh(15.9,0.45,700,6500,0.32,0.6,-0.4); wh(16.0,0.3,2000,8000,0.13)
for i in range(4): put(X,tick(2200+i*250,220),16.2+i*0.12,0.14,0.3)
for k,(tc,m) in enumerate([(16.9,76),(17.7,79),(18.5,83)]):
    tapS(tc,0.25,0.45); put(X,pluck(nt(m)),tc+0.03,0.24); put(X,bell([nt(m+12)],0.0,0.6,8.0),tc+0.03,0.12)
tapS(19.15,0,0.55); put(X,scratch(0.28),19.17,0.18)
put(X,beep(1800),19.45,0.32); put(X,beep(2400),19.56,0.32)
# ---------- CONFIRMADO
wh(19.65,0.5,300,5000,0.38,0,0)
put(X,pop(1000,300,0.14),20.0,0.5); put(X,thud(),20.0,0.38); put(X,impact(1.0,0.7),20.02,0.3)
put(X,chime([nt(81),nt(85),nt(88),nt(93)],0.06),20.4,0.38); put(X,shimmer(1.0),20.45,0.32)
for i in range(14): put(X,tick(2600+rng.random()*1500,260),20.45+i*0.045+rng.random()*0.02,0.12,-0.6+rng.random()*1.2)
# ---------- ACOMPANHAMENTO
wh(22.1,0.45,700,6500,0.32,0.6,-0.4); wh(22.2,0.3,2000,8000,0.13)
for k,tc in enumerate([22.6,23.5,24.5]):
    put(X,pop(850+k*140,360,0.1),tc,0.36); put(X,chime([nt(79+k*4),nt(86+k*4)],0.04),tc+0.05,0.2)
wh(22.4,2.3,300,1500,0.08,-0.2,0.2)
tapS(25.55,0,0.5)
# ---------- MAPA
wh(26.25,0.6,300,5000,0.4,0,0); put(X,thud(),26.85,0.3)
put(X,pop(900,300,0.1),26.75,0.28)
wh(26.8,0.9,600,4000,0.16,-0.5,0.5)
put(X,pop(800,300,0.1),26.95,0.26)  # sheet
put(X,pop(1200,500,0.07),27.35,0.3); put(X,bell([nt(88)],0.0,0.6,8.0),27.4,0.14)  # moto aparece
# moto andando: whoosh suave por trecho da rota + ticks do ETA
segs=[(27.6,28.5,-0.6,0.0),(28.5,29.6,0.0,0.0),(29.6,30.6,0.0,0.5),(30.6,31.8,0.5,0.5)]
for a,b,p0,p1 in segs: wh(a,b-a,500,2200,0.12,p0,p1)
prev=12
for k in range(200):
    tk=27.6+4.2*k/200; x=k/200; mq=4*x**3 if x<.5 else 1-(-2*x+2)**3/2; v=max(1,round(12*(1-mq)))
    if v!=prev: put(X,tick(2000+(12-v)*120,220),tk,0.16,0.3); prev=v
put(X,chime([nt(84),nt(88),nt(91),nt(96)],0.06),31.8,0.34)
wh(31.85,0.4,600,6000,0.3,0.6,0); put(X,beep(1500),32.0,0.3); put(X,beep(2000),32.12,0.3); put(X,pop(1000,400,0.08),32.15,0.3)
# ---------- FINAL
put(X,riser(0.55,180,2500),33.2,0.38); wh(33.65,0.8,300,6000,0.5,-0.5,0.5)
put(X,impact(1.3,1.0),34.4,0.6); put(X,crash(1.0),34.4,0.08); put(X,pop(1000,300,0.14),34.45,0.42)
put(X,shimmer(0.9),34.75,0.3); wh(34.7,0.4,2000,8000,0.18)
put(X,pop(850,320,0.1),35.3,0.34); put(X,chime([nt(79),nt(84),nt(88)],0.05),35.35,0.24)
tapS(36.4,0,0.5); put(X,chime([nt(84),nt(88),nt(91),nt(96)],0.06),36.45,0.3)
# master
X[int(37.9*SR):]*=np.linspace(1,0,N-int(37.9*SR))[:,None]
X/=np.abs(X).max()*1.12
w=wave.open(__file__.replace('gen.py','sfx.wav'),'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((X*32767).astype('<i2').tobytes());w.close()
print('ok')
