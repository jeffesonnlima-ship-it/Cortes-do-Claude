import json,subprocess,os
R='/tmp/claude-0/-home-user-Cortes-do-Claude/7739e4ec-c747-5810-b7a4-c9472a50b538/scratchpad/reg2/'
old=json.load(open(R+'tl.json'))
V={'v1':(0.9,2.6),'v3':(11.5,13.0),'v7':(21.0,23.4),'v12':(42.3,43.95),'v15':(48.3,49.95),
   'v2':(8.5,11.0),'v11':(30.85,32.1),'v16':(51.3,53.0),'v18':(6.6,8.4),'v17':(53.0,54.4)}
order=['v1','0177','v3','0133','0141','v7','0193','0190','0088','v12','0169','0212','0172','v15','0210','0211',
       '0114','v18','0150','0121','0119','v11','0176','0192','0197','v2','v16','v17']
assert len(order)==28
land={'0190','0121','0192'}
cyc=['fadezoom','slideL','circle','slideU','wipe','zoomblur','slideR','flash']
P0,bar=old['P0'],old['bar']
items=[]
for k,n in enumerate(order):
  it={'t0':round(P0+k*bar,3),'t1':round(P0+(k+1)*bar,3),'tr':cyc[k%8],'kb':k%4}
  if n in V:
    a,b=V[n];d=R+'vid/'+n
    if not os.path.isdir(d):
      os.makedirs(d)
      subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-ss',str(a),'-t',str(b-a),'-i',R+'../re3/in.mp4','-an','-vf',
        'fps=30,scale=1152:1920:flags=lanczos,crop=1080:1920,unsharp=5:5:0.6,eq=saturation=1.08:contrast=1.03','-q:v','3',d+'/%04d.jpg'],check=True)
    nf=len(os.listdir(d));it.update(src='vid/%s/0001.jpg'%n,vid='vid/'+n,nf=nf,land=False)
  else: it.update(src='ph/%s.jpg'%n,land=n in land)
  items.append(it)
old['items']=items
json.dump(old,open(R+'tl.json','w'))
open(R+'tl.js','w').write('const TL='+json.dumps(old)+';')
print([(i['src'],i.get('nf')) for i in items if 'vid' in i])
