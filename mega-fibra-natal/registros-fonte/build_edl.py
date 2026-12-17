import json, glob, os
from PIL import Image
P=lambda n:{'k':'img','src':f'ph/{n}.jpg','land':Image.open(f'ph/{n}.jpg').width>Image.open(f'ph/{n}.jpg').height}
V=lambda name,frames,land=False,off=0:{'k':'seq','src':f'seg/{name}','n':frames,'land':land,'off':off}
# cuts at the middle of real silences (no word clipped)
NAR={'N1':(0.0,3.74),'N2':(3.74,9.30),'N3':(9.30,15.64),'N4':(15.64,21.85),'N5':(21.85,27.89),'N6':(27.89,32.41),'N7':(32.41,39.85),'N8':(39.85,47.85),'N9':(47.85,57.59),'N10':(57.59,66.71),'N11':(66.71,68.13)}
segs=[]; nar=[]; clips=[]; t=0.0
def add(dur,items,kind='b',**kw):
    global t; segs.append({'t0':round(t,3),'t1':round(t+dur,3),'items':items,'kind':kind,**kw}); t+=dur
def vo(names,lead=0.3,gap=0.55,tail=0.6):
    global t; tt=t+lead; out=[]
    for n in names:
        a,b=NAR[n]; nar.append({'t':round(tt,3),'a':a,'b':b}); out.append((n,tt,tt+(b-a))); tt+=(b-a)+gap
    return out,tt-gap-t+tail
add(4.2,[V('store',261,True)],'intro')
o,d=vo(['N1','N2']); add(d,[P('0088'),P('0130'),P('0094'),P('0132'),P('0137'),P('0104')],'b',tx=[['O Natal é muito mais','que presentes',o[0][1]],['compartilhar amor','e espalhar alegria',o[1][1]+0.4]])
clips.append({'t':round(t,3),'src':'VID-20261217-WA0044','ss':2.0,'dur':13.2}); add(13.2,[V('apres',397)],'clip',lab='Ao vivo no Natal Solidário')
o,d=vo(['N3']); add(d,[V('gifts',246)],'b',tx=[['Natal Solidário','2026',o[0][1]+2.6]])
o,d=vo(['N4']); add(d,[P('0197'),P('0202'),P('0192'),P('0199')],'b',tx=[['sorrisos, abraços','e muita emoção',o[0][1]+1.6]])
clips.append({'t':round(t,3),'src':'VID-20261217-WA0084','ss':0.0,'dur':8.4}); add(8.4,[V('doce',252)],'clip',lab='Tudo de graça pra criançada!')
o,d=vo(['N5','N6']); add(d,[V('face',279),P('0210'),P('0211'),P('0212'),P('0157')],'b',tx=[['cada gesto','cada sorriso',o[0][1]+0.2],['fazer o bem','transforma vidas',o[1][1]+1.8]])
clips.append({'t':round(t,3),'src':'VID-20261217-WA0048','ss':0.8,'dur':9.0}); add(9.0,[V('sorteio',270)],'clip',lab='Hora do sorteio!')
o,d=vo(['N7']); add(d,[V('dist',438)],'spons',tx=[])
o,d=vo(['N8']); add(d,[P('0179'),P('0188'),P('0213'),P('0215')],'b',tx=[['o nosso mais sincero','agradecimento',o[0][1]+4.6]])
clips.append({'t':round(t,3),'src':'VID-20261217-WA0074','ss':0.0,'dur':2.36}); add(2.36,[V('toys',71)],'clip',lab='')
o,d=vo(['N9']); add(d,[V('dist',438,False,150),P('0185'),P('0201'),P('0207')],'b',tx=[['esperança, amor','e felicidade compartilhada',o[0][1]+5.8]])
o,d=vo(['N10','N11'],gap=0.45); add(d+1.6,[V('store2',178,True)],'end',feliz=round(o[1][1],3),mega=round(o[0][1],3))
json.dump({'segs':segs,'nar':nar,'clips':clips,'END':round(t,3)},open('edl.json','w'),indent=1)
open('edl.js','w').write('window.EDL='+json.dumps({'segs':segs,'END':round(t,3)})+';')
# verify: no narration overlaps a clip, gaps listed
for c in clips:
    for n in nar:
        ne=n['t']+(n['b']-n['a'])
        if n['t']<c['t']+c['dur'] and ne>c['t']: print('OVERLAP',n,c)
prev=None
for s in segs: print(f"{s['kind']:6s} {s['t0']:7.2f} {s['t1']:7.2f}")
for n in nar: print('nar',n['t'],round(n['t']+n['b']-n['a'],2))
print('END',round(t,2))
